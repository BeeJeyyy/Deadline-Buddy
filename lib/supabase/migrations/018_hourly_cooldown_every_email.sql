-- Two changes, run once in the Supabase SQL editor, AFTER 017_feedback_cooldown.sql:
--   1. The wait between two feedback messages goes from 5 minutes to 1 HOUR.
--   2. EVERY feedback now gets a thank-you email (before: only the first one each day).
--      The 1-hour wait is what keeps the number of emails under control now.
-- Safe to run again: every function below is "create or replace".
--
-- Still true: feedback older than 3 days is never emailed late, a failed email is retried up to 5 times,
-- and a normal Gmail account can send about 100 emails a day (so about 100 feedback messages a day).
--
-- TO CHANGE THE WAIT TIME AGAIN: edit the line marked "<<< change here" and run this file again.

-- ── 1. The wait between two feedback messages ──
create or replace function public.feedback_cooldown_seconds()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c_cooldown constant interval := interval '1 hour';   -- <<< change here
  v_last timestamptz;
begin
  if auth.uid() is null then return 0; end if;

  select max(created_at) into v_last from public.feedback where user_id = auth.uid();
  if v_last is null then return 0; end if;

  return greatest(0, ceil(extract(epoch from (v_last + c_cooldown - now())))::integer);
end;
$$;

-- ── 2. send_feedback: same as 017, but the "please wait" text shows hours when needed (1:00:00) ──
create or replace function public.send_feedback(p_category text, p_message text, p_page text, p_user_agent text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_message text := btrim(coalesce(p_message, ''));
  v_wait integer;
begin
  if uid is null then raise exception 'Please sign in again.'; end if;
  if p_category not in ('bug', 'idea', 'other') then raise exception 'Pick a type for your feedback.'; end if;
  if v_message = '' then raise exception 'Write a few words first.'; end if;
  if char_length(v_message) > 1000 then raise exception 'Your message is too long (1,000 characters at most).'; end if;

  -- One request at a time per person, so two quick taps can't both slip past the checks below.
  perform pg_advisory_xact_lock(hashtextextended('send_feedback:' || uid::text, 0));

  v_wait := public.feedback_cooldown_seconds();
  if v_wait > 0 then
    raise exception 'Please wait % before sending more feedback.',
      case when v_wait >= 3600
        then (v_wait / 3600)::text || ':' || lpad(((v_wait % 3600) / 60)::text, 2, '0') || ':' || lpad((v_wait % 60)::text, 2, '0')
        else (v_wait / 60)::text || ':' || lpad((v_wait % 60)::text, 2, '0')
      end;
  end if;

  if (select count(*) from public.feedback where user_id = uid and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'You''ve sent a lot of feedback just now. Please try again in a little while.';
  end if;
  if (select count(*) from public.feedback where user_id = uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'You''ve reached today''s feedback limit. Thank you, please try again tomorrow.';
  end if;

  insert into public.feedback (user_id, category, message, page, user_agent)
  values (uid, p_category, v_message, nullif(left(btrim(coalesce(p_page, '')), 200), ''), nullif(left(coalesce(p_user_agent, ''), 300), ''));
end;
$$;

-- ── 3. Who needs a thank-you: now EVERY feedback (016's "one per person per day" rule is gone) ──
create or replace function public.feedback_pending_acks(p_secret text)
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

  -- Too old: never send a thank-you days later.
  update public.feedback set ack_status = 'skipped'
  where ack_status = 'pending' and coalesce(ack_requested_at, created_at) < now() - interval '3 days';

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