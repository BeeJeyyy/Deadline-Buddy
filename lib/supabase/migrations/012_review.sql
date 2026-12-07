

create table public.task_submissions (
  id            uuid primary key default gen_random_uuid(),
  task_id       uuid not null references public.tasks (id) on delete cascade,
  group_id      uuid not null references public.groups (id) on delete cascade,
  author_id     uuid not null references public.profiles (id) on delete cascade,
  note          text check (note is null or char_length(note) <= 500),
  work_url      text check (work_url is null or (work_url like 'https://%' and char_length(work_url) <= 500)),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'changes_requested')),
  admin_comment text check (admin_comment is null or char_length(admin_comment) <= 500),
  created_at    timestamptz not null default now(),
  reviewed_at   timestamptz
);


create unique index task_submissions_one_pending on public.task_submissions (task_id) where status = 'pending';
create index task_submissions_group_status_idx on public.task_submissions (group_id, status);
create index task_submissions_author_idx on public.task_submissions (author_id, created_at);

alter table public.task_submissions enable row level security;

create policy "task_submissions: author or group owner can read"
  on public.task_submissions for select to authenticated
  using (author_id = auth.uid() or public.is_group_owner(group_id));

grant select on public.task_submissions to authenticated;

create or replace function public.track_task_completion()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  finisher uuid := coalesce(nullif(current_setting('app.completed_by', true), '')::uuid, auth.uid());
begin
  if tg_op = 'INSERT' then
    if new.status = 'done' then
      new.completed_at := now();
      new.completed_by := finisher;
    else
      new.completed_at := null;
      new.completed_by := null;
    end if;
  elsif new.status = 'done' and old.status is distinct from 'done' then
    new.completed_at := now();
    new.completed_by := finisher;
  elsif new.status = 'done' then
    new.completed_at := old.completed_at;
    new.completed_by := old.completed_by;
  else
    new.completed_at := null;
    new.completed_by := null;
  end if;
  return new;
end;
$$;

create function public.submit_for_review(p_task_id uuid, p_note text, p_work_url text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  t record;
  v_note text := nullif(btrim(p_note), '');
  v_url text := nullif(btrim(p_work_url), '');
  v_existing uuid;
  v_new_id uuid;
begin
  if uid is null then raise exception 'Please sign in again.'; end if;

  select id, group_id, assignee_id into t from public.tasks where id = p_task_id;
  if not found or t.assignee_id is distinct from uid then
    raise exception 'You can only send tasks that are assigned to you.';
  end if;

  if v_note is not null and char_length(v_note) > 500 then raise exception 'Your note is too long (500 characters at most).'; end if;
  if v_url is not null and (v_url !~ '^https://[^[:space:]]+$' or char_length(v_url) > 500) then
    raise exception 'The link must start with https:// and have no spaces.';
  end if;

  if (select count(*) from public.task_submissions where author_id = uid and created_at > now() - interval '1 minute') >= 10 then
    raise exception 'You are sending too quickly. Wait a minute and try again.';
  end if;

  select id into v_existing from public.task_submissions where task_id = p_task_id and status = 'pending';
  if v_existing is not null then
    update public.task_submissions set note = v_note, work_url = v_url, created_at = now() where id = v_existing;
    return v_existing;
  end if;

  insert into public.task_submissions (task_id, group_id, author_id, note, work_url)
  values (p_task_id, t.group_id, uid, v_note, v_url)
  returning id into v_new_id;
  return v_new_id;
end;
$$;

create function public.review_submission(p_id uuid, p_decision text, p_comment text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s record;
  v_comment text := nullif(btrim(p_comment), '');
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;

  select * into s from public.task_submissions where id = p_id;
  if not found or not public.is_group_owner(s.group_id) then
    raise exception 'Only the group owner can review this.';
  end if;
  if s.status <> 'pending' then raise exception 'This request was already reviewed.'; end if;
  if v_comment is not null and char_length(v_comment) > 500 then raise exception 'Your comment is too long (500 characters at most).'; end if;

  if p_decision = 'approve' then
    perform set_config('app.completed_by', s.author_id::text, true);
    update public.tasks set status = 'done' where id = s.task_id and status <> 'done';
    perform set_config('app.completed_by', '', true);
    update public.task_submissions set status = 'approved', admin_comment = v_comment, reviewed_at = now() where id = p_id;
  elsif p_decision = 'changes' then
    if v_comment is null then raise exception 'Tell them what to change.'; end if;
    update public.task_submissions set status = 'changes_requested', admin_comment = v_comment, reviewed_at = now() where id = p_id;
  else
    raise exception 'Unknown decision.';
  end if;
end;
$$;

create function public.pending_review_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.task_submissions s
  where s.status = 'pending' and public.is_group_owner(s.group_id);
$$;

revoke all on function public.submit_for_review(uuid, text, text) from public, anon;
revoke all on function public.review_submission(uuid, text, text) from public, anon;
revoke all on function public.pending_review_count() from public, anon;
grant execute on function public.submit_for_review(uuid, text, text) to authenticated;
grant execute on function public.review_submission(uuid, text, text) to authenticated;
grant execute on function public.pending_review_count() to authenticated;