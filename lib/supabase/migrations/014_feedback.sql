create table public.feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles (id) on delete set null,
  category    text not null check (category in ('bug', 'idea', 'other')),
  message     text not null check (char_length(message) between 1 and 1000),
  page        text check (page is null or char_length(page) <= 200),
  user_agent  text check (user_agent is null or char_length(user_agent) <= 300),
  created_at  timestamptz not null default now()
);

create index feedback_created_at_idx on public.feedback (created_at desc);

alter table public.feedback enable row level security;
revoke all on public.feedback from public, anon, authenticated;

create function public.send_feedback(p_category text, p_message text, p_page text, p_user_agent text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_message text := btrim(coalesce(p_message, ''));
begin
  if uid is null then raise exception 'Please sign in again.'; end if;
  if p_category not in ('bug', 'idea', 'other') then raise exception 'Pick a type for your feedback.'; end if;
  if v_message = '' then raise exception 'Write a few words first.'; end if;
  if char_length(v_message) > 1000 then raise exception 'Your message is too long (1,000 characters at most).'; end if;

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

revoke all on function public.send_feedback(text, text, text, text) from public, anon;
grant execute on function public.send_feedback(text, text, text, text) to authenticated;
