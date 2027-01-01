-- A regra antiga consultava public.users dentro da própria regra de public.users e, com a leitura
-- restrita, dava erro de recursão ao mudar funções e perfis. A função faz a mesma verificação sem recursão.
alter policy "Full update for admins and configurators on users" on public.users using ((select private.crm_is_admin()) or id=(select auth.uid()));
