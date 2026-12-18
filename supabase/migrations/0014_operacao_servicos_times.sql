-- Operação: serviços pré-preenchidos pelo dono, times com link próprio e
-- evidências por tarefa (foto opcional). Migração aditiva: não altera as
-- tabelas existentes (operation_links, operation_submissions, stock_*).

create table if not exists public.operation_services (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  tasks jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.operation_teams (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  service_id uuid not null references public.operation_services(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  token text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.operation_task_evidence (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  team_id uuid not null references public.operation_teams(id) on delete cascade,
  service_id uuid not null references public.operation_services(id) on delete cascade,
  task_id text not null,
  completed_by text not null,
  note text,
  photo_path text,
  created_at timestamptz not null default now()
);

create index if not exists operation_task_evidence_tenant_idx
  on public.operation_task_evidence (tenant_id, created_at desc);
create index if not exists operation_task_evidence_team_idx
  on public.operation_task_evidence (team_id, created_at desc);

alter table public.operation_services enable row level security;
alter table public.operation_teams enable row level security;
alter table public.operation_task_evidence enable row level security;

grant select, insert, update, delete on public.operation_services to authenticated;
grant select, insert, update, delete on public.operation_teams to authenticated;
grant select on public.operation_task_evidence to authenticated;

drop policy if exists operation_services_tenant on public.operation_services;
create policy operation_services_tenant on public.operation_services for all to authenticated
using (public.is_tenant_member(tenant_id))
with check (public.is_tenant_member(tenant_id));

drop policy if exists operation_teams_tenant on public.operation_teams;
create policy operation_teams_tenant on public.operation_teams for all to authenticated
using (public.is_tenant_member(tenant_id))
with check (public.is_tenant_member(tenant_id));

drop policy if exists operation_task_evidence_tenant_read on public.operation_task_evidence;
create policy operation_task_evidence_tenant_read on public.operation_task_evidence for select to authenticated
using (public.is_tenant_member(tenant_id));

-- Leitura pública do time pelo token do link (sem login).
create or replace function public.operacao_equipe_publica(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
declare
  resultado jsonb;
begin
  select jsonb_build_object(
    'team', jsonb_build_object('id', t.id, 'name', t.name),
    'service', jsonb_build_object('id', s.id, 'name', s.name, 'tasks', s.tasks),
    'concluidas', coalesce((
      select jsonb_agg(distinct e.task_id)
      from public.operation_task_evidence e
      where e.team_id = t.id
        and e.created_at >= (date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
    ), '[]'::jsonb)
  )
  into resultado
  from public.operation_teams t
  join public.operation_services s on s.id = t.service_id
  where t.token = p_token and t.active = true and s.active = true;

  if resultado is null then
    raise exception 'Equipe não encontrada ou link revogado';
  end if;
  return resultado;
end;
$$;

-- Registra a conclusão de uma tarefa pelo time. Foto é opcional.
create or replace function public.operacao_concluir_tarefa(
  p_token text,
  p_task_id text,
  p_nome text,
  p_note text default null,
  p_photo_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_team_id uuid;
  v_tenant_id uuid;
  v_service_id uuid;
  v_tasks jsonb;
  v_id uuid;
begin
  select t.id, t.tenant_id, s.id, s.tasks
  into v_team_id, v_tenant_id, v_service_id, v_tasks
  from public.operation_teams t
  join public.operation_services s on s.id = t.service_id
  where t.token = p_token and t.active = true and s.active = true;

  if v_team_id is null then
    raise exception 'Equipe não encontrada ou link revogado';
  end if;

  if not exists (select 1 from jsonb_array_elements(v_tasks) x where x->>'id' = p_task_id) then
    raise exception 'Tarefa inválida para este serviço';
  end if;

  if nullif(trim(coalesce(p_nome, '')), '') is null or char_length(trim(p_nome)) > 80 then
    raise exception 'Informe seu nome (até 80 caracteres)';
  end if;

  if p_note is not null and char_length(p_note) > 500 then
    raise exception 'Observação muito longa (máximo 500 caracteres)';
  end if;

  if p_photo_path is not null and p_photo_path not like (p_token || '/%') then
    raise exception 'Foto inválida para este time';
  end if;

  insert into public.operation_task_evidence (tenant_id, team_id, service_id, task_id, completed_by, note, photo_path)
  values (v_tenant_id, v_team_id, v_service_id, p_task_id, trim(p_nome), nullif(trim(coalesce(p_note, '')), ''), p_photo_path)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.operacao_equipe_publica(text) from public;
revoke all on function public.operacao_concluir_tarefa(text, text, text, text, text) from public;
grant execute on function public.operacao_equipe_publica(text) to anon, authenticated;
grant execute on function public.operacao_concluir_tarefa(text, text, text, text, text) to anon, authenticated;

-- Fotos: bucket privado. O time (anon) envia somente para a pasta do próprio
-- token enquanto o time estiver ativo. O dono lê pelas suas empresas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('operacao-evidencias', 'operacao-evidencias', false, 2097152, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update
set public = false,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg', 'image/webp', 'image/png'];

-- A checagem roda em função security definer: o papel anon não tem leitura
-- direta em operation_teams, e a política precisa do resultado para autorizar.
create or replace function public.operacao_pasta_time_ativa(p_path text)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1 from public.operation_teams t
    where t.token = (storage.foldername(p_path))[1] and t.active = true
  );
$$;

revoke all on function public.operacao_pasta_time_ativa(text) from public;
grant execute on function public.operacao_pasta_time_ativa(text) to anon, authenticated;

drop policy if exists operacao_evidencias_team_upload on storage.objects;
create policy operacao_evidencias_team_upload on storage.objects for insert to anon
with check (bucket_id = 'operacao-evidencias' and public.operacao_pasta_time_ativa(name));

drop policy if exists operacao_evidencias_owner_read on storage.objects;
create policy operacao_evidencias_owner_read on storage.objects for select to authenticated
using (
  bucket_id = 'operacao-evidencias'
  and exists (
    select 1 from public.operation_teams t
    where t.token = (storage.foldername(name))[1] and public.is_tenant_member(t.tenant_id)
  )
);
