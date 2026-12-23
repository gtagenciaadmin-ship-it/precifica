-- Dados de negócio (antes só no localStorage do navegador), isolados por empresa.
-- Migração aditiva: não altera nem apaga nenhuma tabela existente.
--
-- `data` guarda o objeto no mesmo formato TypeScript do app (src/types/index.ts).
-- A chave das coleções é (tenant_id, id): o id é gerado no navegador e pode se
-- repetir entre empresas (os dados de exemplo usam '1', '2', ...).

create table public.negocio_empresa (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

create table public.negocio_configuracoes (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array[
    'negocio_custos_fixos', 'negocio_funcionarios', 'negocio_custos_variaveis',
    'negocio_insumos', 'negocio_produtos'
  ] loop
    execute format(
      'create table public.%I (
         tenant_id uuid not null references public.tenants(id) on delete cascade,
         id text not null check (char_length(id) between 1 and 100),
         data jsonb not null check (jsonb_typeof(data) = ''object''),
         posicao integer not null default 0,
         updated_at timestamptz not null default now(),
         primary key (tenant_id, id)
       )', t);
  end loop;
end $$;

create or replace function public.negocio_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.negocio_set_updated_at() from public, anon, authenticated;

-- Permissões:
--   produtos, insumos, custos variáveis: qualquer membro lê e edita.
--   empresa, configurações, custos fixos: qualquer membro lê, só gestor edita.
--   funcionarios (salários): só gestor lê e edita.
do $$
declare
  t text;
  leitura text;
  escrita text;
begin
  foreach t in array array[
    'negocio_empresa', 'negocio_configuracoes', 'negocio_custos_fixos', 'negocio_funcionarios',
    'negocio_custos_variaveis', 'negocio_insumos', 'negocio_produtos'
  ] loop
    leitura := case when t = 'negocio_funcionarios'
      then 'public.is_tenant_manager(tenant_id)' else 'public.is_tenant_member(tenant_id)' end;
    escrita := case when t in ('negocio_custos_variaveis', 'negocio_insumos', 'negocio_produtos')
      then 'public.is_tenant_member(tenant_id)' else 'public.is_tenant_manager(tenant_id)' end;

    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (%s)', t || '_select', t, leitura);
    execute format('create policy %I on public.%I for insert to authenticated with check (%s)', t || '_insert', t, escrita);
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)', t || '_update', t, escrita, escrita);
    execute format('create policy %I on public.%I for delete to authenticated using (%s)', t || '_delete', t, escrita);
    execute format('create trigger %I before update on public.%I for each row execute function public.negocio_set_updated_at()', t || '_updated_at', t);
  end loop;
end $$;
