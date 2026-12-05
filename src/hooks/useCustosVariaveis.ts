'use client';

import { useState, useEffect, useCallback } from 'react';
import type { CustoVariavel } from '@/types';
import { getCustosVariaveis, saveCustosVariaveis, gerarId } from '@/lib/utils';

export function useCustosVariaveis() {
  const [custos, setCustos] = useState<CustoVariavel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const data = getCustosVariaveis();
    setCustos(data);
    setLoading(false);
  }, []);

  const adicionar = useCallback((custo: Omit<CustoVariavel, 'id' | 'createdAt' | 'updatedAt'>) => {
    const novo: CustoVariavel = {
      ...custo,
      id: gerarId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const atualizados = [...custos, novo];
    setCustos(atualizados);
    saveCustosVariaveis(atualizados);
  }, [custos]);

  const editar = useCallback((id: string, dados: Partial<CustoVariavel>) => {
    const atualizados = custos.map(c =>
      c.id === id ? { ...c, ...dados, updatedAt: new Date().toISOString() } : c
    );
    setCustos(atualizados);
    saveCustosVariaveis(atualizados);
  }, [custos]);

  const remover = useCallback((id: string) => {
    const atualizados = custos.filter(c => c.id !== id);
    setCustos(atualizados);
    saveCustosVariaveis(atualizados);
  }, [custos]);

  const alternarAtivo = useCallback((id: string) => {
    const custo = custos.find(c => c.id === id);
    if (custo) {
      editar(id, { ativo: !custo.ativo });
    }
  }, [custos, editar]);

  return {
    custos,
    loading,
    adicionar,
    editar,
    remover,
    alternarAtivo,
  };
}