-- Operação: um link por empresa com abas de afazeres e compras.
create table if not exists public.operation_links (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  token text not null unique,
  name text not null default 'Link operacional',
  tasks jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  expires_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id)
);

create table if not exists public.operation_submissions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  link_id uuid not null references public.operation_links(id) on delete cascade,
  employee_name text not null,
  completed_tasks jsonb not null default '[]'::jsonb,
  purchase_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  unit text not null default 'un',
  quantity numeric(14,3) not null default 0,
  minimum_quantity numeric(14,3) not null default 0,
  average_cost numeric(14,4) not null default 0,
  updated_at timestamptz not null default now(),
  unique (tenant_id, name, unit)
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  stock_item_id uuid not null references public.stock_items(id) on delete cascade,
  movement_type text not null check (movement_type in ('entrada', 'saida', 'perda', 'ajuste')),
  quantity numeric(14,3) not null,
  unit_cost numeric(14,4) not null default 0,
  source text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists operation_submissions_tenant_idx on public.operation_submissions(tenant_id, created_at desc);
create index if not exists stock_movements_tenant_idx on public.stock_movements(tenant_id, created_at desc);

alter table public.operation_links enable row level security;
alter table public.operation_submissions enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_movements enable row level security;

-- O dono/gestor administra o link e lê os envios da própria empresa.
create policy operation_links_manager on public.operation_links for all to authenticated
using (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm where tm.tenant_id = operation_links.tenant_id
  and tm.user_id = auth.uid() and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
))
with check (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm where tm.tenant_id = operation_links.tenant_id
  and tm.user_id = auth.uid() and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
));

-- O link público só pode ser lido enquanto ativo e dentro da validade.
create policy operation_links_public_read on public.operation_links for select to anon
using (active = true and (expires_at is null or expires_at > now()));

create policy operation_submissions_manager_read on public.operation_submissions for select to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id));
create policy operation_submissions_public_insert on public.operation_submissions for insert to anon
with check (exists (select 1 from public.operation_links l where l.id = link_id and l.tenant_id = operation_submissions.tenant_id and l.active = true and (l.expires_at is null or l.expires_at > now())));

create policy operation_submissions_manager_update on public.operation_submissions for update to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id))
with check (public.is_super_admin() or public.is_tenant_member(tenant_id));

create policy stock_items_manager on public.stock_items for all to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id))
with check (public.is_super_admin() or public.is_tenant_member(tenant_id));
create policy stock_movements_manager on public.stock_movements for all to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id))
with check (public.is_super_admin() or public.is_tenant_member(tenant_id));
