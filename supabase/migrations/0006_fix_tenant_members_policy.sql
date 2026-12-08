-- Correção definitiva da recursão em tenant_members.
-- A política da própria tabela não pode consultar tenant_members novamente.

drop policy if exists tenant_members_member_or_admin on public.tenant_members;

create policy tenant_members_member_or_admin
on public.tenant_members
for select
to authenticated
using (
  user_id = auth.uid()
  or public.is_super_admin()
);

-- Verificação rápida opcional após a execução:
-- select tablename from pg_tables where schemaname = 'public'
-- and tablename in ('operation_links', 'operation_submissions', 'stock_items', 'stock_movements');
