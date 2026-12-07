'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Empresa } from '@/types';
import { getEmpresa, saveEmpresa } from '@/lib/utils';

export function useEmpresa() {
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const data = getEmpresa();
    setEmpresa(data);
    setLoading(false);
  }, []);

  // Cria a empresa no primeiro acesso e atualiza nas próximas vezes.
  const atualizarEmpresa = useCallback((dados: Partial<Empresa>) => {
    setEmpresa((empresaAtual) => {
      const agora = new Date().toISOString();
      const novaEmpresa: Empresa = {
        id: empresaAtual?.id || '1',
        nome: '',
        segmento: 'restaurante',
        tipoPessoa: 'LTDA',
        regimeTributario: 'simples',
        estado: 'SP',
        cidade: '',
        metaFaturamentoMensal: 0,
        margemLucroDesejada: 30,
        ...empresaAtual,
        ...dados,
        createdAt: empresaAtual?.createdAt || agora,
        updatedAt: agora,
      };
      saveEmpresa(novaEmpresa);
      return novaEmpresa;
    });
  }, []);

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
