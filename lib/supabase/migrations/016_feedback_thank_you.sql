create table if not exists public.app_secrets (
  name  text primary key,
  value text not null
);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from public, anon, authenticated;

insert into public.app_secrets (name, value)
values ('mail_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (name) do nothing;

alter table public.feedback
  add column ack_status       text not null default 'pending' check (ack_status in ('pending', 'sent', 'failed', 'skipped')),
  add column ack_sent_at      timestamptz,
  add column ack_attempts     smallint not null default 0,
  add column ack_requested_at timestamptz;

update public.feedback set ack_status = 'skipped';

create index feedback_ack_pending_idx on public.feedback (created_at) where ack_status = 'pending';

create function public.feedback_pending_acks(p_secret text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
begin
  select value into v_secret from public.app_secrets where name = 'mail_secret';
  if v_secret is null or p_secret is distinct from v_secret then
    raise exception 'Not allowed.';
  end if;

  update public.feedback set ack_status = 'skipped'
  where ack_status = 'pending' and coalesce(ack_requested_at, created_at) < now() - interval '3 days';

  update public.feedback f set ack_status = 'skipped'
  where f.ack_status = 'pending'
    and (
      exists (select 1 from public.feedback s
              where s.user_id = f.user_id and s.ack_status = 'sent' and s.ack_sent_at > now() - interval '1 day')
      or exists (select 1 from public.feedback e
                 where e.user_id = f.user_id and e.ack_status = 'pending' and (e.created_at, e.id) < (f.created_at, f.id))
    );

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', f.id,
        'email', p.email,
        'name', coalesce(nullif(btrim(p.full_name), ''), split_part(p.email, '@', 1)),
        'category', f.category,
        'message', f.message
      ) order by f.created_at
    )
    from (select * from public.feedback where ack_status = 'pending' order by created_at limit 30) f
    join public.profiles p on p.id = f.user_id
    where p.email is not null
  ), '[]'::jsonb);
end;
$$;

create function public.feedback_ack_report(p_secret text, p_sent uuid[], p_failed uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
begin
  select value into v_secret from public.app_secrets where name = 'mail_secret';
  if v_secret is null or p_secret is distinct from v_secret then
    raise exception 'Not allowed.';
  end if;

  update public.feedback
  set ack_status = 'sent', ack_sent_at = now()
  where id = any(coalesce(p_sent, '{}'::uuid[])) and ack_status = 'pending';

  update public.feedback
  set ack_attempts = ack_attempts + 1,
      ack_status = case when ack_attempts + 1 >= 5 then 'failed' else 'pending' end
  where id = any(coalesce(p_failed, '{}'::uuid[])) and ack_status = 'pending';
end;
$$;

create function public.admin_resend_ack(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_site_admin() then raise exception 'Not allowed.'; end if;

  update public.feedback
  set ack_status = 'pending', ack_attempts = 0, ack_requested_at = now()
  where id = p_id and ack_status = 'failed';
  if not found then raise exception 'Only a failed email can be sent again.'; end if;
end;
$$;

create or replace function public.admin_list_feedback(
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
        'ackStatus', f.ack_status,
        'ackSentAt', f.ack_sent_at,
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

revoke all on function public.feedback_pending_acks(text) from public;
revoke all on function public.feedback_ack_report(text, uuid[], uuid[]) from public;
revoke all on function public.admin_resend_ack(uuid) from public, anon;
grant execute on function public.feedback_pending_acks(text) to anon, authenticated;
grant execute on function public.feedback_ack_report(text, uuid[], uuid[]) to anon, authenticated;
grant execute on function public.admin_resend_ack(uuid) to authenticated;
