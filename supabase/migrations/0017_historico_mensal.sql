-- Histórico mensal: o resultado que o gestor confere e salva em cada mês.
-- Migração aditiva: não altera nem apaga nenhuma tabela existente.
-- Só gestor lê e edita, porque os totais incluem a folha de pagamento.

create table public.negocio_resultados_mensais (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  faturamento numeric(14,2) not null check (faturamento >= 0),
  cmv numeric(14,2) not null,
  custos_variaveis numeric(14,2) not null,
  custos_fixos numeric(14,2) not null,
  folha numeric(14,2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (tenant_id, mes)
);

alter table public.negocio_resultados_mensais enable row level security;
revoke all on public.negocio_resultados_mensais from anon, authenticated;
grant select, insert, update, delete on public.negocio_resultados_mensais to authenticated;

create policy negocio_resultados_mensais_gestor on public.negocio_resultados_mensais
  for all to authenticated
  using (public.is_tenant_manager(tenant_id))
  with check (public.is_tenant_manager(tenant_id));

create trigger negocio_resultados_mensais_updated_at
  before update on public.negocio_resultados_mensais
  for each row execute function public.negocio_set_updated_at();
