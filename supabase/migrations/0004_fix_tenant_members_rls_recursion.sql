-- Corrige recursão das políticas RLS em tenant_members.
-- As funções são security definer e executam a consulta interna sem reaplicar
-- as políticas da tabela que está sendo verificada.

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'super_admin'
      and is_active = true
  );
$$;

create or replace function public.is_tenant_member(target_tenant_id uuid)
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
      from public.tenant_members
      where tenant_id = target_tenant_id
        and user_id = auth.uid()
        and is_active = true
    );
$$;

-- Recria a política com a função corrigida. O usuário continua vendo apenas
-- seus próprios vínculos, membros da sua empresa ou tudo quando é superadmin.
drop policy if exists tenant_members_member_or_admin on public.tenant_members;
create policy tenant_members_member_or_admin
on public.tenant_members
for select
to authenticated
using (
  user_id = auth.uid()
  or public.is_tenant_member(tenant_id)
);
