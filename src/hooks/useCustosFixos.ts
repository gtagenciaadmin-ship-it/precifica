'use client';

import { useState, useEffect, useCallback } from 'react';
import type { CustoFixo } from '@/types';
import { getCustosFixos, saveCustosFixos, gerarId } from '@/lib/utils';

export function useCustosFixos() {
  const [custos, setCustos] = useState<CustoFixo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const data = getCustosFixos();
    setCustos(data);
    setLoading(false);
  }, []);

  const adicionar = useCallback((custo: Omit<CustoFixo, 'id' | 'createdAt' | 'updatedAt'>) => {
    const novo: CustoFixo = {
      ...custo,
      id: gerarId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const atualizados = [...custos, novo];
    setCustos(atualizados);
    saveCustosFixos(atualizados);
  }, [custos]);

  const editar = useCallback((id: string, dados: Partial<CustoFixo>) => {
    const atualizados = custos.map(c =>
      c.id === id ? { ...c, ...dados, updatedAt: new Date().toISOString() } : c
    );
    setCustos(atualizados);
    saveCustosFixos(atualizados);
  }, [custos]);

  const remover = useCallback((id: string) => {
    const atualizados = custos.filter(c => c.id !== id);
    setCustos(atualizados);
    saveCustosFixos(atualizados);
  }, [custos]);

  const alternarAtivo = useCallback((id: string) => {
    const custo = custos.find(c => c.id === id);
    if (custo) {
      editar(id, { ativo: !custo.ativo });
    }
  }, [custos, editar]);

  const total = custos.filter(c => c.ativo).reduce((sum, c) => sum + c.valor, 0);

  return {
    custos,
    loading,
    adicionar,
    editar,
    remover,
    alternarAtivo,
    total,
  };
}