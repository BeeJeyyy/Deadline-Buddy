create table public.site_admins (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;   -- no policies: closed to everyone through the API
revoke all on public.site_admins from public, anon, authenticated;

create function public.is_site_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.site_admins where user_id = auth.uid());
$$;

alter table public.feedback
  add column status     text not null default 'new' check (status in ('new', 'in_progress', 'done')),
  add column admin_note text check (admin_note is null or char_length(admin_note) <= 1000);

create index feedback_status_created_idx on public.feedback (status, created_at desc);

create function public.admin_overview()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Manila')::date;
begin
  if not public.is_site_admin() then raise exception 'Not allowed.'; end if;

  return jsonb_build_object(
    'totalUsers',      (select count(*) from auth.users),
    'newUsers7d',      (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'newUsers30d',     (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'signedIn24h',     (select count(*) from auth.users where last_sign_in_at > now() - interval '1 day'),
    'signedIn7d',      (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'signedIn30d',     (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'totalGroups',     (select count(*) from public.groups),
    'totalTasks',      (select count(*) from public.tasks),
    'tasksDone',       (select count(*) from public.tasks where status = 'done'),
    'tasksOverdue',    (select count(*) from public.tasks where status <> 'done' and due_date < today),
    'pendingReviews',  (select count(*) from public.task_submissions where status = 'pending'),
    'feedbackNew',     (select count(*) from public.feedback where status = 'new'),
    'feedbackTotal',   (select count(*) from public.feedback),
    'openBugs',        (select count(*) from public.feedback where category = 'bug' and status <> 'done'),
    'signupsByDay',    (
      select jsonb_agg(
        jsonb_build_object(
          'day', s.day,
          'count', (select count(*) from auth.users u where (u.created_at at time zone 'Asia/Manila')::date = s.day)
        ) order by s.day
      )
      from (select today - g as day from generate_series(0, 13) g) s
    )
  );
end;
$$;

create function public.admin_list_users(p_search text default null, p_limit integer default 25, p_offset integer default 0)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
  v_limit  integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_total  integer;
  v_rows   jsonb;
begin
  if not public.is_site_admin() then raise exception 'Not allowed.'; end if;

  select count(*) into v_total
  from public.profiles p
  where v_search is null or p.email ilike '%' || v_search || '%' or coalesce(p.full_name, '') ilike '%' || v_search || '%';

  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into v_rows
  from (
    select u.created_at,
      jsonb_build_object(
        'id', p.id,
        'name', coalesce(nullif(btrim(p.full_name), ''), split_part(p.email, '@', 1)),
        'email', p.email,
        'avatarUrl', p.avatar_url,
        'createdAt', u.created_at,
        'lastSignInAt', u.last_sign_in_at,
        'groupsOwned', (select count(*) from public.groups g where g.created_by = p.id),
        'groupsJoined', (select count(*) from public.group_members m where m.user_id = p.id),
        'tasksAssigned', (select count(*) from public.tasks t where t.assignee_id = p.id),
        'tasksDone', (select count(*) from public.tasks t where t.assignee_id = p.id and t.status = 'done')
      ) as j
    from public.profiles p
    join auth.users u on u.id = p.id
    where v_search is null or p.email ilike '%' || v_search || '%' or coalesce(p.full_name, '') ilike '%' || v_search || '%'
    order by u.created_at desc
    limit v_limit offset v_offset
  ) x;

  return jsonb_build_object('total', v_total, 'users', v_rows);
end;
$$;

create function public.admin_list_groups(p_limit integer default 25, p_offset integer default 0)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_limit  integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_today  date := (now() at time zone 'Asia/Manila')::date;
  v_total  integer;
  v_rows   jsonb;
begin
  if not public.is_site_admin() then raise exception 'Not allowed.'; end if;

  select count(*) into v_total from public.groups;

  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into v_rows
  from (
    select g.created_at,
      jsonb_build_object(
        'id', g.id,
        'name', g.name,
        'createdAt', g.created_at,
        'ownerName', coalesce(nullif(btrim(o.full_name), ''), split_part(o.email, '@', 1)),
        'ownerEmail', o.email,
        'members', (select count(*) from public.group_members m where m.group_id = g.id),
        'tasks', (select count(*) from public.tasks t where t.group_id = g.id),
        'tasksDone', (select count(*) from public.tasks t where t.group_id = g.id and t.status = 'done'),
        'tasksOverdue', (select count(*) from public.tasks t where t.group_id = g.id and t.status <> 'done' and t.due_date < v_today)
      ) as j
    from public.groups g
    left join public.profiles o on o.id = g.created_by
    order by g.created_at desc
    limit v_limit offset v_offset
  ) x;

  return jsonb_build_object('total', v_total, 'groups', v_rows);
end;
$$;

create function public.admin_list_feedback(
  p_status text default null, p_category text default null, p_limit integer default 20, p_offset integer default 0
)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_limit  integer := least(greatest(coalesce(p_limit, 20), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_total  integer;
  v_rows   jsonb;
begin
  if not public.is_site_admin() then raise exception 'Not allowed.'; end if;

  select count(*) into v_total
  from public.feedback f
  where (p_status is null or f.status = p_status) and (p_category is null or f.category = p_category);

  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into v_rows
  from (
    select f.created_at,
      jsonb_build_object(
        'id', f.id,
        'category', f.category,
        'message', f.message,
        'page', f.page,
        'userAgent', f.user_agent,
        'createdAt', f.created_at,
        'status', f.status,
        'adminNote', f.admin_note,
        'user', case when p.id is null then null else jsonb_build_object(
          'id', p.id,
          'name', coalesce(nullif(btrim(p.full_name), ''), split_part(p.email, '@', 1)),
          'email', p.email,
          'avatarUrl', p.avatar_url
        ) end
      ) as j
    from public.feedback f
    left join public.profiles p on p.id = f.user_id
    where (p_status is null or f.status = p_status) and (p_category is null or f.category = p_category)
    order by f.created_at desc
    limit v_limit offset v_offset
  ) x;

  return jsonb_build_object('total', v_total, 'items', v_rows);
end;
$$;

create function public.admin_update_feedback(p_id uuid, p_status text, p_note text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if not public.is_site_admin() then raise exception 'Not allowed.'; end if;
  if p_status not in ('new', 'in_progress', 'done') then raise exception 'Unknown status.'; end if;
  if v_note is not null and char_length(v_note) > 1000 then raise exception 'The note is too long (1,000 characters at most).'; end if;

  update public.feedback set status = p_status, admin_note = v_note where id = p_id;
  if not found then raise exception 'That feedback no longer exists.'; end if;
end;
$$;

create function public.admin_delete_feedback(p_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_site_admin() then raise exception 'Not allowed.'; end if;
  delete from public.feedback where id = p_id;
end;
$$;

revoke all on function public.is_site_admin() from public, anon;
revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_list_users(text, integer, integer) from public, anon;
revoke all on function public.admin_list_groups(integer, integer) from public, anon;
revoke all on function public.admin_list_feedback(text, text, integer, integer) from public, anon;
revoke all on function public.admin_update_feedback(uuid, text, text) from public, anon;
revoke all on function public.admin_delete_feedback(uuid) from public, anon;

grant execute on function public.is_site_admin() to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_list_users(text, integer, integer) to authenticated;
grant execute on function public.admin_list_groups(integer, integer) to authenticated;
grant execute on function public.admin_list_feedback(text, text, integer, integer) to authenticated;
grant execute on function public.admin_update_feedback(uuid, text, text) to authenticated;
grant execute on function public.admin_delete_feedback(uuid) to authenticated;
