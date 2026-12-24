'use client';

import { useCallback, useEffect, useState } from 'react';
import { useEstadoDados } from '@/hooks/useDados';
import type { ResumoFinanceiro } from '@/lib/calculos';
import { montarResultado, resumoParaLinha, type LinhaResultado, type ResultadoMensal } from '@/lib/historico';
import { createClient } from '@/lib/supabase/client';

const TABELA = 'negocio_resultados_mensais';
const VAZIO: ResultadoMensal[] = [];

/** Resultados mensais salvos, do mais antigo ao mais novo. Só o gestor tem acesso (os totais incluem salários). */
export function useHistorico() {
  const { tenantId, gestor } = useEstadoDados();
  const [carga, setCarga] = useState<{ tenantId: string; meses: ResultadoMensal[] | null } | null>(null);

  const buscar = useCallback(async (empresa: string) => {
    const { data, error } = await createClient().from(TABELA)
      .select('mes, faturamento, cmv, custos_variaveis, custos_fixos, folha')
      .eq('tenant_id', empresa)
      .order('mes');
    if (error) console.error('Falha ao carregar o histórico mensal:', error);
    return { tenantId: empresa, meses: error ? null : (data as LinhaResultado[]).map(montarResultado) };
  }, []);

  useEffect(() => {
    if (!tenantId || !gestor) return;
    let ativo = true;
    void buscar(tenantId).then(resultado => { if (ativo) setCarga(resultado); });
    return () => { ativo = false; };
  }, [tenantId, gestor, buscar]);

  const salvar = async (mes: string, resumo: ResumoFinanceiro): Promise<boolean> => {
    if (!tenantId) return false;
    const { error } = await createClient().from(TABELA)
      .upsert({ tenant_id: tenantId, ...resumoParaLinha(mes, resumo) }, { onConflict: 'tenant_id,mes' });
    if (error) { console.error('Falha ao salvar o mês:', error); return false; }
    setCarga(await buscar(tenantId));
    return true;
  };

  const excluir = async (mes: string): Promise<boolean> => {
    if (!tenantId) return false;
    const { error } = await createClient().from(TABELA).delete().eq('tenant_id', tenantId).eq('mes', `${mes}-01`);
    if (error) { console.error('Falha ao excluir o mês:', error); return false; }
    setCarga(await buscar(tenantId));
    return true;
  };

  const atual = carga?.tenantId === tenantId ? carga : null;
  return {
    status: !gestor ? 'sem_acesso' as const : !atual ? 'carregando' as const : atual.meses ? 'pronto' as const : 'erro' as const,
    meses: atual?.meses ?? VAZIO,
    salvar,
    excluir,
  };
}
