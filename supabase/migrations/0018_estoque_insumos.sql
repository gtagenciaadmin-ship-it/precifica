-- Estoque e histórico de compras dos insumos.
-- Migração aditiva: não altera nem apaga nenhuma tabela existente (o estoque da Operação fica como está).
-- O estoque é a soma dos movimentos: duas pessoas podem registrar ao mesmo tempo sem perder nada.

create table public.negocio_estoque_movimentos (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  insumo_id text not null,
  tipo text not null check (tipo in ('compra', 'uso', 'perda', 'contagem')),
  -- Na unidade usada na ficha. Entrada é positiva, saída é negativa; contagem guarda a diferença.
  quantidade numeric(14,3) not null,
  unidade text not null check (unidade in ('g', 'ml', 'un')),
  valor_total numeric(14,2),
  fornecedor text check (char_length(fornecedor) <= 120),
  data date not null default current_date,
  criado_por uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, insumo_id) references public.negocio_insumos(tenant_id, id) on delete cascade,
  check (case tipo
    when 'compra' then quantidade > 0 and valor_total is not null and valor_total >= 0
    when 'contagem' then valor_total is null
    else quantidade < 0 and valor_total is null
  end)
);

create index negocio_estoque_movimentos_insumo_idx
  on public.negocio_estoque_movimentos (tenant_id, insumo_id, created_at desc);

alter table public.negocio_estoque_movimentos enable row level security;
revoke all on public.negocio_estoque_movimentos from anon, authenticated;
grant select, insert, delete on public.negocio_estoque_movimentos to authenticated;

-- Quem edita insumos (qualquer membro) registra movimentos em seu próprio nome. Só gestor desfaz. Ninguém altera.
create policy negocio_estoque_movimentos_select on public.negocio_estoque_movimentos
  for select to authenticated using (public.is_tenant_member(tenant_id));
create policy negocio_estoque_movimentos_insert on public.negocio_estoque_movimentos
  for insert to authenticated with check (public.is_tenant_member(tenant_id) and criado_por = auth.uid());
create policy negocio_estoque_movimentos_delete on public.negocio_estoque_movimentos
  for delete to authenticated using (public.is_tenant_manager(tenant_id));

-- security_invoker: a consulta respeita as políticas acima.
create view public.negocio_estoque_saldos with (security_invoker = true) as
select
  tenant_id, insumo_id, unidade,
  sum(quantidade) as saldo,
  max(data) filter (where tipo = 'compra') as ultima_compra,
  (array_agg(valor_total / quantidade order by data desc, created_at desc) filter (where tipo = 'compra' and valor_total > 0))[1] as ultimo_custo,
  (array_agg(valor_total / quantidade order by data desc, created_at desc) filter (where tipo = 'compra' and valor_total > 0))[2] as custo_anterior
from public.negocio_estoque_movimentos
group by tenant_id, insumo_id, unidade;

revoke all on public.negocio_estoque_saldos from anon, authenticated;
grant select on public.negocio_estoque_saldos to authenticated;
