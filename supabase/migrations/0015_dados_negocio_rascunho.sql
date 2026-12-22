-- RASCUNHO, NÃO APLICADO. Aguarda aprovação antes de rodar no projeto.
-- Move os dados de negócio do localStorage para o Supabase, isolados por empresa (tenant).
-- Não altera nem apaga nenhuma tabela existente.

-- Empresa e configurações: um registro por empresa.
create table if not exists public.negocio_empresa (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.negocio_configuracoes (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Coleções: uma linha por item. O conteúdo fica em `data` com o mesmo formato
-- TypeScript do app, para não mudar as telas nesta fase.
create table if not exists public.negocio_custos_fixos (
  id text primary key,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  data jsonb not null,
  ativo boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.negocio_funcionarios (
  id text primary key,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  data jsonb not null,
  ativo boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.negocio_custos_variaveis (
  id text primary key,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  data jsonb not null,
  ativo boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.negocio_insumos (
  id text primary key,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  data jsonb not null,
  ativo boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.negocio_produtos (
  id text primary key,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  data jsonb not null,
  ativo boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists negocio_custos_fixos_tenant on public.negocio_custos_fixos (tenant_id);
create index if not exists negocio_funcionarios_tenant on public.negocio_funcionarios (tenant_id);
create index if not exists negocio_custos_variaveis_tenant on public.negocio_custos_variaveis (tenant_id);
create index if not exists negocio_insumos_tenant on public.negocio_insumos (tenant_id);
create index if not exists negocio_produtos_tenant on public.negocio_produtos (tenant_id);

-- RLS: somente membros da empresa leem e escrevem os próprios dados.
alter table public.negocio_empresa enable row level security;
alter table public.negocio_configuracoes enable row level security;
alter table public.negocio_custos_fixos enable row level security;
alter table public.negocio_funcionarios enable row level security;
alter table public.negocio_custos_variaveis enable row level security;
alter table public.negocio_insumos enable row level security;
alter table public.negocio_produtos enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'negocio_empresa','negocio_configuracoes','negocio_custos_fixos',
    'negocio_funcionarios','negocio_custos_variaveis','negocio_insumos','negocio_produtos'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (public.is_tenant_member(tenant_id) or public.is_super_admin())
         with check (public.is_tenant_member(tenant_id) or public.is_super_admin())',
      t || '_tenant_all', t);
  end loop;
end $$;
