alter table public.profiles add column notify_activity boolean not null default true;
grant update (notify_activity) on public.profiles to authenticated;

alter table public.profiles alter column timezone set default 'Asia/Manila';
update public.profiles set timezone = 'Asia/Manila' where timezone = 'UTC';

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('task_assigned', 'task_added', 'task_comment', 'review_requested', 'review_result', 'ownership', 'member_joined')),
  title      text not null check (char_length(title) <= 200),
  body       text check (body is null or char_length(body) <= 300),
  group_id   uuid references public.groups (id) on delete cascade,
  task_id    uuid references public.tasks (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at    timestamptz
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;
create policy "notifications: read own" on public.notifications for select to authenticated using (user_id = auth.uid());
revoke all on public.notifications from public, anon, authenticated;
grant select on public.notifications to authenticated;

create function public.actor_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select coalesce(nullif(btrim(full_name), ''), split_part(email, '@', 1)) from public.profiles where id = auth.uid()), 'Someone');
$$;

create function public.user_today(p_user uuid)
returns date
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  tz text;
begin
  select timezone into tz from public.profiles where id = p_user;
  begin
    return (now() at time zone coalesce(nullif(tz, ''), 'Asia/Manila'))::date;
  exception when others then
    return (now() at time zone 'Asia/Manila')::date;
  end;
end;
$$;

create function public.notify(p_user uuid, p_kind text, p_title text, p_body text, p_group uuid, p_task uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is null or p_user is not distinct from auth.uid() then return; end if;
  if not coalesce((select notify_activity from public.profiles where id = p_user), false) then return; end if;

  insert into public.notifications (user_id, kind, title, body, group_id, task_id)
  values (p_user, p_kind, left(p_title, 200), left(nullif(btrim(coalesce(p_body, '')), ''), 300), p_group, p_task);

  delete from public.notifications where user_id = p_user and created_at < now() - interval '60 days';
  delete from public.notifications
  where user_id = p_user and id in (select id from public.notifications where user_id = p_user order by created_at desc offset 200);
end;
$$;

create function public.notify_task_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  g record;
  actor text := public.actor_name();
begin
  select name, created_by into g from public.groups where id = new.group_id;
  if new.assignee_id is not null then
    perform public.notify(new.assignee_id, 'task_assigned', actor || ' assigned you “' || new.title || '”', g.name, new.group_id, new.id);
  end if;
  if auth.uid() is not null and new.created_by is not distinct from auth.uid() and g.created_by is distinct from auth.uid() then
    perform public.notify(g.created_by, 'task_added', actor || ' added “' || new.title || '”', g.name, new.group_id, new.id);
  end if;
  return null;
end;
$$;
create trigger tasks_notify_created after insert on public.tasks for each row execute function public.notify_task_created();

create function public.notify_task_reassigned()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  group_name text;
begin
  select name into group_name from public.groups where id = new.group_id;
  perform public.notify(new.assignee_id, 'task_assigned', public.actor_name() || ' assigned you “' || new.title || '”', group_name, new.group_id, new.id);
  return null;
end;
$$;
create trigger tasks_notify_reassigned after update of assignee_id on public.tasks
  for each row when (new.assignee_id is not null and new.assignee_id is distinct from old.assignee_id)
  execute function public.notify_task_reassigned();

create function public.notify_comment_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  g record;
  actor text := public.actor_name();
begin
  select title, assignee_id into t from public.tasks where id = new.task_id;
  select created_by into g from public.groups where id = new.group_id;
  if t.title is null then return null; end if;
  perform public.notify(t.assignee_id, 'task_comment', actor || ' commented on “' || t.title || '”', new.body, new.group_id, new.task_id);
  if g.created_by is distinct from t.assignee_id then
    perform public.notify(g.created_by, 'task_comment', actor || ' commented on “' || t.title || '”', new.body, new.group_id, new.task_id);
  end if;
  return null;
end;
$$;
create trigger task_comments_notify after insert on public.task_comments for each row execute function public.notify_comment_added();

create function public.notify_review_requested()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t_title text;
  owner_id uuid;
begin
  select title into t_title from public.tasks where id = new.task_id;
  select created_by into owner_id from public.groups where id = new.group_id;
  perform public.notify(owner_id, 'review_requested', public.actor_name() || ' sent “' || coalesce(t_title, 'a task') || '” for review', new.note, new.group_id, new.task_id);
  return null;
end;
$$;
create trigger task_submissions_notify_new after insert on public.task_submissions
  for each row when (new.status = 'pending') execute function public.notify_review_requested();
create trigger task_submissions_notify_resent after update of created_at on public.task_submissions
  for each row when (new.status = 'pending' and new.created_at is distinct from old.created_at) execute function public.notify_review_requested();

create function public.notify_review_result()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t_title text;
begin
  select title into t_title from public.tasks where id = new.task_id;
  if new.status = 'approved' then
    perform public.notify(new.author_id, 'review_result', '“' || coalesce(t_title, 'Your task') || '” was approved', new.admin_comment, new.group_id, new.task_id);
  else
    perform public.notify(new.author_id, 'review_result', 'Changes requested on “' || coalesce(t_title, 'your task') || '”', new.admin_comment, new.group_id, new.task_id);
  end if;
  return null;
end;
$$;
create trigger task_submissions_notify_result after update of status on public.task_submissions
  for each row when (old.status = 'pending' and new.status in ('approved', 'changes_requested')) execute function public.notify_review_result();

create function public.notify_new_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify(new.created_by, 'ownership', 'You are now the owner of “' || new.name || '”', public.actor_name() || ' handed the group to you.', new.id, null);
  return null;
end;
$$;
create trigger groups_notify_new_owner after update of created_by on public.groups
  for each row when (new.created_by is distinct from old.created_by) execute function public.notify_new_owner();

create function public.notify_member_joined()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  g record;
  joiner text;
begin
  select name, created_by into g from public.groups where id = new.group_id;
  if g.created_by is null or new.user_id = g.created_by then return null; end if;      -- the owner's own membership
  select coalesce(nullif(btrim(full_name), ''), split_part(email, '@', 1)) into joiner from public.profiles where id = new.user_id;
  perform public.notify(g.created_by, 'member_joined', coalesce(joiner, 'Someone') || ' joined “' || g.name || '”', null, new.group_id, null);
  return null;
end;
$$;
create trigger group_members_notify_joined after insert on public.group_members for each row execute function public.notify_member_joined();

create function public.my_notification_feed(p_limit integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 100);
  today date;
  prefs record;
  v_overdue jsonb;
  v_today jsonb;
  v_tomorrow jsonb;
begin
  if uid is null then raise exception 'Please sign in again.'; end if;
  today := public.user_today(uid);
  select notify_overdue, notify_due_today, notify_due_tomorrow into prefs from public.profiles where id = uid;

  select
    coalesce(jsonb_agg(m.j order by m.due_date, m.due_time nulls last, m.title) filter (where m.due_date < today), '[]'::jsonb),
    coalesce(jsonb_agg(m.j order by m.due_time nulls last, m.title) filter (where m.due_date = today), '[]'::jsonb),
    coalesce(jsonb_agg(m.j order by m.due_time nulls last, m.title) filter (where m.due_date = today + 1), '[]'::jsonb)
  into v_overdue, v_today, v_tomorrow
  from (
    select t.due_date, t.due_time, t.title,
      jsonb_build_object('taskId', t.id, 'groupId', t.group_id, 'groupName', g.name, 'title', t.title,
                         'dueDate', t.due_date, 'dueTime', to_char(t.due_time, 'HH24:MI')) as j
    from public.tasks t
    join public.groups g on g.id = t.group_id
    where t.assignee_id = uid and t.status <> 'done' and t.due_date is not null and t.due_date <= today + 1
    order by t.due_date, t.due_time nulls last
    limit 100
  ) m;

  return jsonb_build_object(
    'unread', (select count(*) from public.notifications where user_id = uid and read_at is null),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id, 'kind', n.kind, 'title', n.title, 'body', n.body,
        'groupId', n.group_id, 'taskId', n.task_id, 'createdAt', n.created_at, 'read', n.read_at is not null
      ) order by n.created_at desc)
      from (select * from public.notifications where user_id = uid order by created_at desc limit v_limit) n
    ), '[]'::jsonb),
    'reminders', jsonb_build_object(
      'overdue',  case when coalesce(prefs.notify_overdue, true) then v_overdue else '[]'::jsonb end,
      'today',    case when coalesce(prefs.notify_due_today, true) then v_today else '[]'::jsonb end,
      'tomorrow', case when coalesce(prefs.notify_due_tomorrow, true) then v_tomorrow else '[]'::jsonb end
    )
  );
end;
$$;

create function public.mark_notifications_read(p_ids uuid[] default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null and (p_ids is null or id = any(p_ids));
end;
$$;

revoke all on function public.actor_name() from public, anon, authenticated;
revoke all on function public.user_today(uuid) from public, anon, authenticated;
revoke all on function public.notify(uuid, text, text, text, uuid, uuid) from public, anon, authenticated;
revoke all on function public.notify_task_created() from public, anon, authenticated;
revoke all on function public.notify_task_reassigned() from public, anon, authenticated;
revoke all on function public.notify_comment_added() from public, anon, authenticated;
revoke all on function public.notify_review_requested() from public, anon, authenticated;
revoke all on function public.notify_review_result() from public, anon, authenticated;
revoke all on function public.notify_new_owner() from public, anon, authenticated;
revoke all on function public.notify_member_joined() from public, anon, authenticated;
revoke all on function public.my_notification_feed(integer) from public, anon;
revoke all on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.my_notification_feed(integer) to authenticated;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;