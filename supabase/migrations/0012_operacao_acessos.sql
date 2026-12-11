-- Auditoria de acessos ao link operacional.
create table if not exists public.operation_link_accesses (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.operation_links(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_name text,
  user_agent text,
  accessed_at timestamptz not null default now()
);

create index if not exists operation_link_accesses_tenant_idx
  on public.operation_link_accesses (tenant_id, accessed_at desc);

alter table public.operation_link_accesses enable row level security;

grant usage on schema public to anon, authenticated;
grant insert on public.operation_link_accesses to anon, authenticated;
grant select on public.operation_link_accesses to authenticated;

drop policy if exists operation_link_accesses_public_insert on public.operation_link_accesses;
create policy operation_link_accesses_public_insert
on public.operation_link_accesses
for insert to anon, authenticated
with check (
  exists (
    select 1 from public.operation_links l
    where l.id = link_id
      and l.tenant_id = operation_link_accesses.tenant_id
      and l.active = true
      and (l.expires_at is null or l.expires_at > now())
  )
);

drop policy if exists operation_link_accesses_manager_read on public.operation_link_accesses;
create policy operation_link_accesses_manager_read
on public.operation_link_accesses
for select to authenticated
using (public.is_tenant_manager(tenant_id) or public.is_super_admin());
