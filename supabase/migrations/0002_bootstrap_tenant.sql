-- Inicialização segura do espaço de cada cliente após cadastro no Auth.
create or replace function public.bootstrap_tenant(tenant_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  existing_tenant uuid;
  new_tenant uuid;
  safe_name text := nullif(trim(tenant_name), '');
begin
  if current_user_id is null then
    raise exception 'Usuário não autenticado';
  end if;

  select tm.tenant_id into existing_tenant
  from public.tenant_members tm
  where tm.user_id = current_user_id and tm.is_active = true
  order by tm.created_at asc
  limit 1;

  if existing_tenant is not null then
    return existing_tenant;
  end if;

  if safe_name is null then
    safe_name := 'Minha empresa';
  end if;

  insert into public.tenants (name) values (safe_name) returning id into new_tenant;
  insert into public.tenant_members (tenant_id, user_id, role) values (new_tenant, current_user_id, 'gestor_empresa');
  insert into public.subscriptions (tenant_id, plan, status, trial_ends_at) values (new_tenant, 'trial', 'trialing', now() + interval '14 days');
  insert into public.audit_logs (tenant_id, actor_user_id, action, resource_type, resource_id) values (new_tenant, current_user_id, 'tenant.created', 'tenant', new_tenant::text);
  return new_tenant;
end;
$$;

revoke all on function public.bootstrap_tenant(text) from public;
grant execute on function public.bootstrap_tenant(text) to authenticated;
