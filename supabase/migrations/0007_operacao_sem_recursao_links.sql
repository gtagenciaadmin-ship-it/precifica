-- Operação sem dependência de políticas recursivas em tenant_members.

create or replace function public.current_user_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select tm.tenant_id
  from public.tenant_members tm
  where tm.user_id = auth.uid()
    and tm.is_active = true
  order by tm.created_at asc
  limit 1;
$$;

grant execute on function public.current_user_tenant_id() to authenticated;

create or replace function public.is_tenant_manager(target_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select public.is_super_admin()
    or exists (
      select 1
      from public.tenant_members tm
      where tm.tenant_id = target_tenant_id
        and tm.user_id = auth.uid()
        and tm.is_active = true
        and tm.role in ('gestor_empresa', 'admin_suporte')
    );
$$;

grant execute on function public.is_tenant_manager(uuid) to authenticated;

drop policy if exists tenant_members_member_or_admin on public.tenant_members;
create policy tenant_members_member_or_admin
on public.tenant_members
for select to authenticated
using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists operation_links_manager on public.operation_links;
create policy operation_links_manager on public.operation_links
for all to authenticated
using (public.is_tenant_manager(tenant_id))
with check (public.is_tenant_manager(tenant_id));
