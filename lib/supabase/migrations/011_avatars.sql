

alter table public.profiles add column avatar_url text;

update public.profiles p
set avatar_url = picked.url
from (
  select u.id, coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture') as url
  from auth.users u
) picked
where picked.id = p.id
  and picked.url like 'https://%'
  and char_length(picked.url) <= 500;

alter table public.profiles
  add constraint profiles_avatar_url_check
  check (avatar_url is null or (avatar_url like 'https://%' and char_length(avatar_url) <= 500)) not valid;

create function public.sync_profile_avatar()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  url text := coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture');
begin
  if url like 'https://%' and char_length(url) <= 500 then
    update public.profiles set avatar_url = url where id = new.id and avatar_url is distinct from url;
  end if;
  return null;
end;
$$;

create trigger on_auth_user_created_avatar
  after insert on auth.users
  for each row execute function public.sync_profile_avatar();

create trigger on_auth_user_avatar_changed
  after update of raw_user_meta_data on auth.users
  for each row
  when (old.raw_user_meta_data is distinct from new.raw_user_meta_data)
  execute function public.sync_profile_avatar();