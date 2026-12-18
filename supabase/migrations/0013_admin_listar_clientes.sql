-- Lista todos os clientes cadastrados (inclusive quem ainda não tem empresa
-- criada ou não confirmou o e-mail), para o painel administrativo.
-- Somente super_admin pode executar.
create or replace function public.admin_listar_clientes()
returns table (
  user_id uuid,
  full_name text,
  email text,
  role public.app_role,
  is_active boolean,
  cadastrado_em timestamptz,
  email_confirmado_em timestamptz,
  ultimo_acesso timestamptz,
  tenant_id uuid,
  empresa_nome text,
  empresa_status public.account_status,
  trial_ends_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Acesso restrito ao administrador';
  end if;

  return query
  select
    p.id,
    p.full_name,
    coalesce(u.email::text, p.email),
    p.role,
    p.is_active,
    u.created_at,
    u.email_confirmed_at,
    u.last_sign_in_at,
    t.id,
    t.name,
    t.status,
    t.trial_ends_at
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join lateral (
    select tm.tenant_id
    from public.tenant_members tm
    where tm.user_id = p.id and tm.is_active = true
    order by tm.created_at asc
    limit 1
  ) m on true
  left join public.tenants t on t.id = m.tenant_id
  order by u.created_at desc nulls last;
end;
$$;

revoke all on function public.admin_listar_clientes() from public;
grant execute on function public.admin_listar_clientes() to authenticated;
