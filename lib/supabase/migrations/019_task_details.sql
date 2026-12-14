alter table public.tasks
  add column description text check (description is null or char_length(description) <= 2000),
  add column due_time    time;

create function public.protect_task_details()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then return new; end if;
  if (new.description is distinct from old.description or new.due_time is distinct from old.due_time)
     and not public.is_group_owner(old.group_id) then
    raise exception 'Only the group owner can change a task''s description or time.';
  end if;
  return new;
end;
$$;

create trigger tasks_protect_details
  before update on public.tasks
  for each row execute function public.protect_task_details();

create table public.task_checklist_items (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks (id) on delete cascade,
  group_id   uuid not null references public.groups (id) on delete cascade,
  text       text not null check (char_length(btrim(text)) between 1 and 200),
  done       boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.task_links (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks (id) on delete cascade,
  group_id   uuid not null references public.groups (id) on delete cascade,
  title      text check (title is null or char_length(title) <= 80),
  url        text not null check (url like 'https://%' and char_length(url) <= 500),
  created_at timestamptz not null default now()
);

create table public.task_comments (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks (id) on delete cascade,
  group_id   uuid not null references public.groups (id) on delete cascade,
  author_id  uuid references public.profiles (id) on delete set null,
  body       text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create index task_checklist_items_task_idx on public.task_checklist_items (task_id, position);
create index task_links_task_idx           on public.task_links (task_id, created_at);
create index task_comments_task_idx        on public.task_comments (task_id, created_at);
create index task_comments_author_idx      on public.task_comments (author_id, created_at);
create index task_checklist_items_group_idx on public.task_checklist_items (group_id);
create index task_links_group_idx           on public.task_links (group_id);
create index task_comments_group_idx        on public.task_comments (group_id);

alter table public.task_checklist_items enable row level security;
alter table public.task_links           enable row level security;
alter table public.task_comments        enable row level security;

create policy "task_checklist_items: members can read" on public.task_checklist_items for select to authenticated using (public.is_group_member(group_id));
create policy "task_links: members can read"           on public.task_links           for select to authenticated using (public.is_group_member(group_id));
create policy "task_comments: members can read"        on public.task_comments        for select to authenticated using (public.is_group_member(group_id));

revoke all on public.task_checklist_items, public.task_links, public.task_comments from public, anon, authenticated;
grant select on public.task_checklist_items, public.task_links, public.task_comments to authenticated;

create function public.can_manage_task(p_task_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tasks t
    join public.groups g on g.id = t.group_id
    where t.id = p_task_id and (g.created_by = auth.uid() or t.assignee_id = auth.uid())
  );
$$;

create function public.get_task_details(p_task_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t record;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;

  select id, group_id, description, due_time into t from public.tasks where id = p_task_id;
  if not found or not public.is_group_member(t.group_id) then
    raise exception 'You can''t open this task.';
  end if;

  return jsonb_build_object(
    'taskId', t.id,
    'description', t.description,
    'dueTime', to_char(t.due_time, 'HH24:MI'),
    'checklist', coalesce((
      select jsonb_agg(jsonb_build_object('id', i.id, 'text', i.text, 'done', i.done) order by i.position, i.created_at)
      from public.task_checklist_items i where i.task_id = t.id), '[]'::jsonb),
    'links', coalesce((
      select jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title, 'url', l.url) order by l.created_at)
      from public.task_links l where l.task_id = t.id), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'body', c.body, 'createdAt', c.created_at,
        'author', case when p.id is null then null else jsonb_build_object(
          'id', p.id,
          'name', coalesce(nullif(btrim(p.full_name), ''), split_part(p.email, '@', 1)),
          'avatarUrl', p.avatar_url) end
      ) order by c.created_at)
      from public.task_comments c left join public.profiles p on p.id = c.author_id
      where c.task_id = t.id), '[]'::jsonb)
  );
end;
$$;

create function public.group_task_meta(p_group_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_group_member(p_group_id) then return '{}'::jsonb; end if;

  return coalesce((
    select jsonb_object_agg(m.task_id, jsonb_build_object(
      'checklistTotal', m.total, 'checklistDone', m.done, 'commentCount', m.comments, 'linkCount', m.links))
    from (
      select t.id as task_id,
        (select count(*) from public.task_checklist_items i where i.task_id = t.id) as total,
        (select count(*) from public.task_checklist_items i where i.task_id = t.id and i.done) as done,
        (select count(*) from public.task_comments c where c.task_id = t.id) as comments,
        (select count(*) from public.task_links l where l.task_id = t.id) as links
      from public.tasks t where t.group_id = p_group_id
    ) m
    where m.total > 0 or m.comments > 0 or m.links > 0
  ), '{}'::jsonb);
end;
$$;

create function public.set_task_details(p_task_id uuid, p_description text, p_due_time text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  v_description text := nullif(btrim(coalesce(p_description, '')), '');
  v_time text := nullif(btrim(coalesce(p_due_time, '')), '');
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;

  select id, group_id into t from public.tasks where id = p_task_id;
  if not found or not public.is_group_owner(t.group_id) then
    raise exception 'Only the group owner can change this.';
  end if;
  if v_description is not null and char_length(v_description) > 2000 then
    raise exception 'The description is too long (2,000 characters at most).';
  end if;
  if v_time is not null and v_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Use a time like 23:59.';
  end if;

  update public.tasks set description = v_description, due_time = v_time::time where id = p_task_id;
  return public.get_task_details(p_task_id);
end;
$$;

create function public.add_checklist_item(p_task_id uuid, p_text text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  v_text text := btrim(coalesce(p_text, ''));
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  select id, group_id into t from public.tasks where id = p_task_id;
  if not found or not public.can_manage_task(p_task_id) then
    raise exception 'Only the group owner or the person assigned can change the checklist.';
  end if;
  if v_text = '' then raise exception 'Write the checklist item first.'; end if;
  if char_length(v_text) > 200 then raise exception 'That item is too long (200 characters at most).'; end if;
  if (select count(*) from public.task_checklist_items where task_id = p_task_id) >= 20 then
    raise exception 'A checklist can have up to 20 items.';
  end if;

  insert into public.task_checklist_items (task_id, group_id, text, position)
  values (p_task_id, t.group_id, v_text,
          coalesce((select max(position) from public.task_checklist_items where task_id = p_task_id), 0) + 1);
  return public.get_task_details(p_task_id);
end;
$$;

create function public.toggle_checklist_item(p_item_id uuid, p_done boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  select task_id into v_task from public.task_checklist_items where id = p_item_id;
  if v_task is null or not public.can_manage_task(v_task) then
    raise exception 'Only the group owner or the person assigned can change the checklist.';
  end if;
  update public.task_checklist_items set done = coalesce(p_done, false) where id = p_item_id;
  return public.get_task_details(v_task);
end;
$$;

create function public.delete_checklist_item(p_item_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  select task_id into v_task from public.task_checklist_items where id = p_item_id;
  if v_task is null or not public.can_manage_task(v_task) then
    raise exception 'Only the group owner or the person assigned can change the checklist.';
  end if;
  delete from public.task_checklist_items where id = p_item_id;
  return public.get_task_details(v_task);
end;
$$;

create function public.add_task_link(p_task_id uuid, p_title text, p_url text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  v_url text := btrim(coalesce(p_url, ''));
  v_title text := nullif(btrim(coalesce(p_title, '')), '');
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  select id, group_id into t from public.tasks where id = p_task_id;
  if not found or not public.can_manage_task(p_task_id) then
    raise exception 'Only the group owner or the person assigned can add links.';
  end if;
  if v_url !~ '^https://[^[:space:]]+$' or char_length(v_url) > 500 then
    raise exception 'The link must start with https:// and have no spaces.';
  end if;
  if v_title is not null and char_length(v_title) > 80 then raise exception 'The link name is too long (80 characters at most).'; end if;
  if (select count(*) from public.task_links where task_id = p_task_id) >= 5 then
    raise exception 'A task can have up to 5 links.';
  end if;

  insert into public.task_links (task_id, group_id, title, url) values (p_task_id, t.group_id, v_title, v_url);
  return public.get_task_details(p_task_id);
end;
$$;

create function public.delete_task_link(p_link_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  select task_id into v_task from public.task_links where id = p_link_id;
  if v_task is null or not public.can_manage_task(v_task) then
    raise exception 'Only the group owner or the person assigned can remove links.';
  end if;
  delete from public.task_links where id = p_link_id;
  return public.get_task_details(v_task);
end;
$$;

create function public.add_task_comment(p_task_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  t record;
  v_body text := btrim(coalesce(p_body, ''));
begin
  if uid is null then raise exception 'Please sign in again.'; end if;
  select id, group_id into t from public.tasks where id = p_task_id;
  if not found or not public.is_group_member(t.group_id) then
    raise exception 'You can''t comment on this task.';
  end if;
  if v_body = '' then raise exception 'Write your comment first.'; end if;
  if char_length(v_body) > 500 then raise exception 'Your comment is too long (500 characters at most).'; end if;

  if (select count(*) from public.task_comments where author_id = uid and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'You are commenting too quickly. Wait a minute and try again.';
  end if;
  if (select count(*) from public.task_comments where author_id = uid and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'You are commenting too quickly. Try again in a little while.';
  end if;
  if (select count(*) from public.task_comments where task_id = p_task_id) >= 100 then
    raise exception 'This task has reached 100 comments.';
  end if;

  insert into public.task_comments (task_id, group_id, author_id, body) values (p_task_id, t.group_id, uid, v_body);
  return public.get_task_details(p_task_id);
end;
$$;

create function public.delete_task_comment(p_comment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  select task_id, group_id, author_id into c from public.task_comments where id = p_comment_id;
  if not found or not (c.author_id = auth.uid() or public.is_group_owner(c.group_id)) then
    raise exception 'You can only delete your own comments.';
  end if;
  delete from public.task_comments where id = p_comment_id;
  return public.get_task_details(c.task_id);
end;
$$;

-- ── 10. Permissions: signed-in only (every function still checks the person itself) ──
revoke all on function public.protect_task_details() from public, anon, authenticated;
revoke all on function public.can_manage_task(uuid) from public, anon;
revoke all on function public.get_task_details(uuid) from public, anon;
revoke all on function public.group_task_meta(uuid) from public, anon;
revoke all on function public.set_task_details(uuid, text, text) from public, anon;
revoke all on function public.add_checklist_item(uuid, text) from public, anon;
revoke all on function public.toggle_checklist_item(uuid, boolean) from public, anon;
revoke all on function public.delete_checklist_item(uuid) from public, anon;
revoke all on function public.add_task_link(uuid, text, text) from public, anon;
revoke all on function public.delete_task_link(uuid) from public, anon;
revoke all on function public.add_task_comment(uuid, text) from public, anon;
revoke all on function public.delete_task_comment(uuid) from public, anon;

grant execute on function public.can_manage_task(uuid) to authenticated;
grant execute on function public.get_task_details(uuid) to authenticated;
grant execute on function public.group_task_meta(uuid) to authenticated;
grant execute on function public.set_task_details(uuid, text, text) to authenticated;
grant execute on function public.add_checklist_item(uuid, text) to authenticated;
grant execute on function public.toggle_checklist_item(uuid, boolean) to authenticated;
grant execute on function public.delete_checklist_item(uuid) to authenticated;
grant execute on function public.add_task_link(uuid, text, text) to authenticated;
grant execute on function public.delete_task_link(uuid) to authenticated;
grant execute on function public.add_task_comment(uuid, text) to authenticated;
grant execute on function public.delete_task_comment(uuid) to authenticated;