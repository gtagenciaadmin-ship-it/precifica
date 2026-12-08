-- Precifica SaaS foundation
-- Execute this migration in a Supabase project after enabling Auth.

create extension if not exists "pgcrypto";

do $$ begin
  create type public.app_role as enum ('super_admin', 'admin_suporte', 'gestor_empresa', 'usuario_empresa', 'contador', 'visualizador');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.account_status as enum ('trialing', 'active', 'past_due', 'paused', 'blocked', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.ai_provider as enum ('gemini', 'openai', 'anthropic');
exception when duplicate_object then null;
end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role public.app_role not null default 'usuario_empresa',
  is_active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  document text,
  status public.account_status not null default 'trialing',
  plan text not null default 'trial',
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  current_period_ends_at timestamptz,
  notes_limit integer not null default 10 check (notes_limit >= 0),
  notes_used integer not null default 0 check (notes_used >= 0),
  storage_bytes bigint not null default 0 check (storage_bytes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null default 'usuario_empresa',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  provider text,
  external_id text,
  plan text not null,
  status public.account_status not null default 'trialing',
  amount_cents integer,
  currency text not null default 'BRL',
  trial_ends_at timestamptz,
  current_period_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, external_id)
);

create table public.ai_integrations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  provider public.ai_provider not null,
  model text,
  encrypted_api_key text not null,
  status text not null default 'active' check (status in ('active', 'disabled', 'error')),
  last_tested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, provider)
);

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default '{}',
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  provider public.ai_provider,
  operation text not null,
  status text not null check (status in ('success', 'error', 'blocked')),
  input_tokens integer,
  output_tokens integer,
  estimated_cost_cents integer,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  actor_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  resource_type text,
  resource_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index tenant_members_user_idx on public.tenant_members(user_id);
create index subscriptions_tenant_idx on public.subscriptions(tenant_id);
create index ai_usage_tenant_created_idx on public.ai_usage_events(tenant_id, created_at desc);
create index audit_tenant_created_idx on public.audit_logs(tenant_id, created_at desc);

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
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
as $$
  select public.is_super_admin() or exists (
    select 1 from public.tenant_members
    where tenant_id = target_tenant_id and user_id = auth.uid() and is_active = true
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_integrations enable row level security;
alter table public.api_keys enable row level security;
alter table public.ai_usage_events enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_self_or_admin on public.profiles for select to authenticated
using (id = auth.uid() or public.is_super_admin());
create policy profiles_update_self_or_admin on public.profiles for update to authenticated
using (id = auth.uid() or public.is_super_admin())
with check (id = auth.uid() or public.is_super_admin());

create policy tenants_member_or_admin on public.tenants for select to authenticated
using (public.is_tenant_member(id));
create policy tenants_admin_insert on public.tenants for insert to authenticated
with check (public.is_super_admin());
create policy tenants_manager_update on public.tenants for update to authenticated
using (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = id and tm.user_id = auth.uid()
    and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
))
with check (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = id and tm.user_id = auth.uid()
    and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
));

create policy tenant_members_member_or_admin on public.tenant_members for select to authenticated
using (user_id = auth.uid() or public.is_tenant_member(tenant_id));
create policy tenant_members_admin_write on public.tenant_members for all to authenticated
using (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = tenant_members.tenant_id and tm.user_id = auth.uid()
    and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
))
with check (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = tenant_members.tenant_id and tm.user_id = auth.uid()
    and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
));

create policy subscriptions_tenant_or_admin on public.subscriptions for select to authenticated
using (public.is_tenant_member(tenant_id));
create policy subscriptions_admin_write on public.subscriptions for all to authenticated
using (public.is_super_admin()) with check (public.is_super_admin());

create policy ai_integrations_tenant_manager on public.ai_integrations for all to authenticated
using (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = ai_integrations.tenant_id and tm.user_id = auth.uid()
    and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
))
with check (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = ai_integrations.tenant_id and tm.user_id = auth.uid()
    and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
));

create policy api_keys_tenant_manager on public.api_keys for all to authenticated
using (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = api_keys.tenant_id and tm.user_id = auth.uid()
    and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
))
with check (public.is_super_admin() or exists (
  select 1 from public.tenant_members tm
  where tm.tenant_id = api_keys.tenant_id and tm.user_id = auth.uid()
    and tm.is_active = true and tm.role in ('gestor_empresa', 'admin_suporte')
));

create policy usage_tenant_or_admin on public.ai_usage_events for select to authenticated
using (public.is_tenant_member(tenant_id));
create policy usage_insert_member on public.ai_usage_events for insert to authenticated
with check (public.is_tenant_member(tenant_id));

create policy audit_admin_or_tenant on public.audit_logs for select to authenticated
using (public.is_super_admin() or public.is_tenant_member(tenant_id));
create policy audit_insert_member on public.audit_logs for insert to authenticated
with check (public.is_super_admin() or public.is_tenant_member(tenant_id));

-- Never expose encrypted provider keys to the browser in a production API.
revoke all on table public.ai_integrations from anon;
revoke all on table public.api_keys from anon;
