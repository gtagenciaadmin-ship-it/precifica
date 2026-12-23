-- Aplicar ANTES do merge: sem registrar_uso_ia() a leitura de notas por IA fica indisponível.

-- 1. Limite de uso da IA: 10 leituras a cada 10 minutos por usuário e 100 por dia por empresa.
create table if not exists public.ia_uso (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists ia_uso_tenant_idx on public.ia_uso (tenant_id, created_at);

-- Sem policies: só a função abaixo lê e grava.
alter table public.ia_uso enable row level security;
revoke all on public.ia_uso from public, anon, authenticated;

create or replace function public.registrar_uso_ia()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_tenant uuid := public.current_user_tenant_id();
begin
  if v_user is null or v_tenant is null then
    return 'sem_empresa';
  end if;

  -- Uma chamada por vez por empresa: pedidos simultâneos não furam o limite.
  perform pg_advisory_xact_lock(hashtextextended('ia_uso:' || v_tenant::text, 0));
  delete from public.ia_uso where tenant_id = v_tenant and created_at < now() - interval '1 day';

  if (select count(*) from public.ia_uso
      where tenant_id = v_tenant and user_id = v_user and created_at > now() - interval '10 minutes') >= 10 then
    return 'aguarde';
  end if;
  if (select count(*) from public.ia_uso where tenant_id = v_tenant) >= 100 then
    return 'limite_diario';
  end if;

  insert into public.ia_uso (tenant_id, user_id) values (v_tenant, v_user);
  return 'ok';
end;
$$;
revoke all on function public.registrar_uso_ia() from public, anon;
grant execute on function public.registrar_uso_ia() to authenticated;

-- 2. Funções que só rodam por gatilho não precisam ser chamadas pela API.
-- Os gatilhos continuam funcionando: o Postgres não exige esta permissão ao dispará-los.
do $$
declare f text;
begin
  foreach f in array array['public.handle_new_user()', 'public.rls_auto_enable()'] loop
    if to_regprocedure(f) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', f);
    end if;
  end loop;
end;
$$;
