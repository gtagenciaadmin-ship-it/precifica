'use client';

import { useCallback } from 'react';
import type { CustoFixo } from '@/types';
import { useColecao } from './useDados';

export function useCustosFixos() {
  const { itens: custos, loading, adicionar, editar, remover } = useColecao<CustoFixo>('custosFixos');

  const alternarAtivo = useCallback((id: string) => {
    const custo = custos.find(c => c.id === id);
    if (custo) editar(id, { ativo: !custo.ativo });
  }, [custos, editar]);

  const total = custos.filter(c => c.ativo).reduce((sum, c) => sum + c.valor, 0);

  return { custos, loading, adicionar, editar, remover, alternarAtivo, total };
}
