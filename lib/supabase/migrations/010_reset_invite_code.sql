
create function public.reset_invite_code(gid uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_code text := replace(gen_random_uuid()::text, '-', ''); 
begin
  if auth.uid() is null or not public.is_group_owner(gid) then
    raise exception 'Only the group owner can reset the invite link.';
  end if;

  update public.groups set invite_code = new_code where id = gid;
  return new_code;
end;
$$;

revoke all on function public.reset_invite_code(uuid) from public, anon;
grant execute on function public.reset_invite_code(uuid) to authenticated;