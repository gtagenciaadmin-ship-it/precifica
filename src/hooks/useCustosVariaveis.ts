'use client';

import { useCallback } from 'react';
import type { CustoVariavel } from '@/types';
import { useColecao } from './useDados';

export function useCustosVariaveis() {
  const { itens: custos, loading, adicionar, editar, remover } = useColecao<CustoVariavel>('custosVariaveis');

  const alternarAtivo = useCallback((id: string) => {
    const custo = custos.find(c => c.id === id);
    if (custo) editar(id, { ativo: !custo.ativo });
  }, [custos, editar]);

  return { custos, loading, adicionar, editar, remover, alternarAtivo };
}
