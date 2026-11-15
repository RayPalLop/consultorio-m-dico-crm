create or replace function public.list_staff()
returns table (id uuid, full_name text, email text, roles app_role[])
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.email,
    coalesce(array_agg(r.role) filter (where r.role is not null), '{}')
  from public.profiles p left join public.user_roles r on r.user_id = p.id
  where public.is_staff(auth.uid())
  group by p.id, p.full_name, p.email
  order by p.full_name
$$;
grant execute on function public.list_staff() to authenticated;