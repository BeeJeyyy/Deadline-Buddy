-- Feedback cooldown: after someone sends feedback, they must wait a few minutes before sending another.
-- Run once in the Supabase SQL editor, AFTER 016_feedback_thank_you.sql.
--
-- The rule lives in the database, so it can't be skipped by calling the Supabase API directly.
-- The app can ask "how many seconds are left?" (feedback_cooldown_seconds) to show a countdown.
-- The existing limits from 014 stay as they are: 5 per hour and 20 per day for each person.
--
-- TO CHANGE THE WAIT TIME: edit the one line marked "<<< change here" below, then run this file's
-- "create or replace function public.feedback_cooldown_seconds" part again.

-- ── 1. Faster lookups of "this person's latest feedback" ──
create index feedback_user_created_idx on public.feedback (user_id, created_at desc);

-- ── 2. How many seconds until this person may send again (0 = they can send now) ──
create function public.feedback_cooldown_seconds()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c_cooldown constant interval := interval '5 minutes';   -- <<< change here
  v_last timestamptz;
begin
  if auth.uid() is null then return 0; end if;

  select max(created_at) into v_last from public.feedback where user_id = auth.uid();
  if v_last is null then return 0; end if;

  return greatest(0, ceil(extract(epoch from (v_last + c_cooldown - now())))::integer);
end;
$$;

revoke all on function public.feedback_cooldown_seconds() from public, anon;
grant execute on function public.feedback_cooldown_seconds() to authenticated;

-- ── 3. send_feedback (from 014) with the cooldown added ──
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
      (v_wait / 60)::text || ':' || lpad((v_wait % 60)::text, 2, '0');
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