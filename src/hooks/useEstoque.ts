'use client';

import { useCallback, useEffect, useState } from 'react';
import { useEstadoDados } from '@/hooks/useDados';
import { aguardarEnvio } from '@/lib/dados';
import type { MovimentoEstoque, SaldoEstoque } from '@/lib/estoque';
import { createClient } from '@/lib/supabase/client';

const MOVIMENTOS = 'negocio_estoque_movimentos';
const VAZIO: SaldoEstoque[] = [];
const numero = (valor: unknown) => (valor === null || valor === undefined ? null : Number(valor));

export type NovoMovimento = Omit<MovimentoEstoque, 'id'>;

/** Estoque dos insumos da empresa, somado no banco a partir dos movimentos. */
export function useEstoque() {
  const { tenantId, gestor } = useEstadoDados();
  const [carga, setCarga] = useState<{ tenantId: string; saldos: SaldoEstoque[] | null } | null>(null);

  const buscar = useCallback(async (empresa: string) => {
    const { data, error } = await createClient().from('negocio_estoque_saldos')
      .select('insumo_id, unidade, saldo, ultima_compra, ultimo_custo, custo_anterior')
      .eq('tenant_id', empresa);
    if (error) console.error('Falha ao carregar o estoque:', error);
    return {
      tenantId: empresa,
      saldos: error ? null : (data as SaldoEstoque[]).map(linha => ({
        ...linha, saldo: Number(linha.saldo), ultimo_custo: numero(linha.ultimo_custo), custo_anterior: numero(linha.custo_anterior),
      })),
    };
  }, []);

  useEffect(() => {
    if (!tenantId) return;
    let ativo = true;
    void buscar(tenantId).then(resultado => { if (ativo) setCarga(resultado); });
    return () => { ativo = false; };
  }, [tenantId, buscar]);

  const registrar = async (insumoId: string, movimento: NovoMovimento): Promise<boolean> => {
    // O movimento aponta para o insumo: um cadastro recém-criado precisa chegar ao banco antes.
    if (!tenantId || !(await aguardarEnvio())) return false;
    const { error } = await createClient().from(MOVIMENTOS).insert({ tenant_id: tenantId, insumo_id: insumoId, ...movimento });
    if (error) { console.error('Falha ao registrar no estoque:', error); return false; }
    setCarga(await buscar(tenantId));
    return true;
  };

  const desfazer = async (id: string): Promise<boolean> => {
    if (!tenantId) return false;
    const { error } = await createClient().from(MOVIMENTOS).delete().eq('tenant_id', tenantId).eq('id', id);
    if (error) { console.error('Falha ao desfazer o movimento:', error); return false; }
    setCarga(await buscar(tenantId));
    return true;
  };

  /** Últimos 50 movimentos, do registro mais novo ao mais antigo. Null se falhar. */
  const listar = useCallback(async (insumoId: string): Promise<MovimentoEstoque[] | null> => {
    if (!tenantId) return null;
    const { data, error } = await createClient().from(MOVIMENTOS)
      .select('id, tipo, quantidade, unidade, valor_total, fornecedor, data')
      .eq('tenant_id', tenantId).eq('insumo_id', insumoId)
      .order('created_at', { ascending: false }).limit(50);
    if (error) { console.error('Falha ao carregar os movimentos:', error); return null; }
    return (data as MovimentoEstoque[]).map(m => ({ ...m, quantidade: Number(m.quantidade), valor_total: numero(m.valor_total) }));
  }, [tenantId]);

  const atual = carga?.tenantId === tenantId ? carga : null;
  return {
    status: !atual ? 'carregando' as const : atual.saldos ? 'pronto' as const : 'erro' as const,
    saldos: atual?.saldos ?? VAZIO,
    gestor, registrar, desfazer, listar,
  };
}
