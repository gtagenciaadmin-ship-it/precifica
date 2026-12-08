-- Reparo completo e idempotente da Operação.
-- Pode ser executado mesmo que 0003/0004 já tenham sido executadas.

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

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'super_admin' and is_active = true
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
  select public.is_super_admin() or exists (
    select 1 from public.tenant_members
    where tenant_id = target_tenant_id and user_id = auth.uid() and is_active = true
  );
$$;

-- Remover as políticas desta funcionalidade para permitir reexecução segura.
drop policy if exists operation_links_manager on public.operation_links;
drop policy if exists operation_links_public_read on public.operation_links;
drop policy if exists operation_submissions_manager_read on public.operation_submissions;
drop policy if exists operation_submissions_public_insert on public.operation_submissions;
drop policy if exists operation_submissions_manager_update on public.operation_submissions;
drop policy if exists stock_items_manager on public.stock_items;
drop policy if exists stock_movements_manager on public.stock_movements;

drop policy if exists tenant_members_member_or_admin on public.tenant_members;
create policy tenant_members_member_or_admin on public.tenant_members
for select to authenticated
using (user_id = auth.uid() or public.is_tenant_member(tenant_id));

create policy operation_links_manager on public.operation_links for all to authenticated
using (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = operation_links.tenant_id
    and tm.user_id = auth.uid()
    and tm.is_active = true
    and tm.role in ('gestor_empresa', 'admin_suporte')
))
with check (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = operation_links.tenant_id
    and tm.user_id = auth.uid()
    and tm.is_active = true
    and tm.role in ('gestor_empresa', 'admin_suporte')
));

create policy operation_links_public_read on public.operation_links for select to anon
using (active = true and (expires_at is null or expires_at > now()));

create policy operation_submissions_manager_read on public.operation_submissions for select to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id));

create policy operation_submissions_public_insert on public.operation_submissions for insert to anon
with check (exists (
  select 1 from public.operation_links l
  where l.id = link_id
    and l.tenant_id = operation_submissions.tenant_id
    and l.active = true
    and (l.expires_at is null or l.expires_at > now())
));

create policy operation_submissions_manager_update on public.operation_submissions for update to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id))
with check (public.is_super_admin() or public.is_tenant_member(tenant_id));

create policy stock_items_manager on public.stock_items for all to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id))
with check (public.is_super_admin() or public.is_tenant_member(tenant_id));

create policy stock_movements_manager on public.stock_movements for all to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id))
with check (public.is_super_admin() or public.is_tenant_member(tenant_id));
