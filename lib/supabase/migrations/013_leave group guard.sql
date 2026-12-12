create function public.protect_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null
     and old.user_id = auth.uid()
     and exists (select 1 from public.groups g where g.id = old.group_id and g.created_by = old.user_id) then
    raise exception 'The group owner can''t leave. Delete the group instead.';
  end if;
  return old;
end;
$$;

create trigger group_members_protect_owner
  before delete on public.group_members
  for each row execute function public.protect_owner_membership();