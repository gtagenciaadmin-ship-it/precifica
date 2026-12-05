'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Empresa } from '@/types';
import { getEmpresa, saveEmpresa, inicializarDadosExemplo } from '@/lib/utils';

export function useEmpresa() {
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    inicializarDadosExemplo();
    const data = getEmpresa();
    setEmpresa(data);
    setLoading(false);
  }, []);

  const atualizarEmpresa = useCallback((dados: Partial<Empresa>) => {
    if (!empresa) return;
    const novaEmpresa = { ...empresa, ...dados, updatedAt: new Date().toISOString() };
    saveEmpresa(novaEmpresa);
    setEmpresa(novaEmpresa);
  }, [empresa]);

  const resetarEmpresa = useCallback(() => {
    saveEmpresa(null as unknown as Empresa);
    setEmpresa(null);
  }, []);

  return {
    empresa,
    loading,
    atualizarEmpresa,
    resetarEmpresa,
  };
}