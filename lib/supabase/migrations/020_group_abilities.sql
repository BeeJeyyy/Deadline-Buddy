alter table public.groups add column members_can_add_tasks boolean not null default false;

create function public.member_may_add_task(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_group_member(p_group_id)
     and coalesce((select g.members_can_add_tasks from public.groups g where g.id = p_group_id), false);
$$;

create policy "tasks: members can create when the group allows it"
  on public.tasks for insert to authenticated
  with check (public.member_may_add_task(group_id));

create function public.enforce_member_task_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return new; end if;
  if public.is_group_owner(new.group_id) then return new; end if;

  if not public.member_may_add_task(new.group_id) then
    raise exception 'Only the group owner can add tasks in this group.';
  end if;
  if new.assignee_id is distinct from uid then
    raise exception 'Members can only add tasks for themselves.';
  end if;
  if (select count(*) from public.tasks where group_id = new.group_id and created_by = uid) >= 30 then
    raise exception 'You can add up to 30 tasks in this group. Ask the group owner for more.';
  end if;
  return new;
end;
$$;

create trigger tasks_member_rules
  before insert on public.tasks
  for each row execute function public.enforce_member_task_rules();

create function public.set_members_can_add_tasks(p_group_id uuid, p_value boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_group_owner(p_group_id) then
    raise exception 'Only the group owner can change this setting.';
  end if;
  update public.groups set members_can_add_tasks = coalesce(p_value, false) where id = p_group_id;
end;
$$;

create function public.transfer_group_ownership(p_group_id uuid, p_new_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Please sign in again.'; end if;

  perform 1 from public.groups where id = p_group_id for update;       -- one transfer at a time
  if not public.is_group_owner(p_group_id) then raise exception 'Only the group owner can transfer ownership.'; end if;
  if p_new_owner is null or p_new_owner = uid then raise exception 'Pick another member to become the owner.'; end if;
  if not exists (select 1 from public.group_members where group_id = p_group_id and user_id = p_new_owner) then
    raise exception 'That person is not in this group.';
  end if;
  if (select count(*) from public.groups where created_by = p_new_owner) >= 20 then
    raise exception 'That person already owns 20 groups, the most one account can own.';
  end if;

  update public.groups set created_by = p_new_owner where id = p_group_id;
end;
$$;

create function public.delete_task(p_task_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  t record;
begin
  if uid is null then raise exception 'Please sign in again.'; end if;

  select id, group_id, assignee_id, created_by, status into t from public.tasks where id = p_task_id;
  if not found then raise exception 'That task no longer exists.'; end if;

  if not public.is_group_owner(t.group_id) then
    if not (t.created_by = uid and t.assignee_id = uid) then
      raise exception 'Only the group owner, or the person who added a task for themselves, can delete it.';
    end if;
    if t.status = 'done' then
      raise exception 'A finished task stays in the group''s record. Ask the group owner to remove it.';
    end if;
  end if;

  delete from public.tasks where id = p_task_id;
end;
$$;

-- ── 4. Permissions ──
revoke all on function public.member_may_add_task(uuid) from public, anon;
revoke all on function public.enforce_member_task_rules() from public, anon, authenticated;
revoke all on function public.set_members_can_add_tasks(uuid, boolean) from public, anon;
revoke all on function public.transfer_group_ownership(uuid, uuid) from public, anon;
revoke all on function public.delete_task(uuid) from public, anon;

grant execute on function public.member_may_add_task(uuid) to authenticated;
grant execute on function public.set_members_can_add_tasks(uuid, boolean) to authenticated;
grant execute on function public.transfer_group_ownership(uuid, uuid) to authenticated;
grant execute on function public.delete_task(uuid) to authenticated;