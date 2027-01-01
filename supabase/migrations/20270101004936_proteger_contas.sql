-- Antes: qualquer visitante, sem login, podia ler nome, e-mail e telefone de todas as contas.
-- Depois: cada pessoa lê a sua conta, a equipa lê todas, e o público só lê os contactos dos vendedores.
drop policy if exists "Anyone can read users" on public.users;
drop policy if exists "Anyone authenticated can read users" on public.users;
drop policy if exists "Anyone can read basic seller info" on public.users;
alter table public.users enable row level security;
create policy "Public seller contacts" on public.users for select to anon,authenticated using (role in ('vendedor','seller','admin','configurador','configurator'));
create policy "Own account or staff" on public.users for select to authenticated using (id=(select auth.uid()) or (select private.crm_has_access()));
-- As colunas sensíveis deixam de estar acessíveis sem login, mesmo nas contas dos vendedores.
revoke select on public.users from anon;
grant select(id,name,email,phone,role,avatar_url,created_at) on public.users to anon;
