-- Sem login, só se leem os contactos dos vendedores e de quem é responsável por um imóvel publicado.
create function public.is_listed_seller(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.properties where seller_id=p_user and crm_visible);
$$;
revoke all on function public.is_listed_seller(uuid) from public;
grant execute on function public.is_listed_seller(uuid) to anon,authenticated,service_role;
drop policy if exists "Public seller contacts" on public.users;
create policy "Public seller contacts" on public.users for select to anon,authenticated using (role in ('vendedor','seller') or public.is_listed_seller(id));
