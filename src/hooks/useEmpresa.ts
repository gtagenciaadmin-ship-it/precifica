'use client';

import { useCallback } from 'react';
import type { Empresa } from '@/types';
import { getEmpresa, saveEmpresa } from '@/lib/utils';
import { useDado, useEstadoDados } from './useDados';

export function useEmpresa() {
  const empresa = useDado<Empresa | null>('empresa', null);
  const loading = useEstadoDados().status !== 'pronto';

  // Cria a empresa no primeiro acesso e atualiza nas próximas vezes.
  const atualizarEmpresa = useCallback((dados: Partial<Empresa>) => {
    const empresaAtual = getEmpresa();
    const agora = new Date().toISOString();
    saveEmpresa({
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
    });
  }, []);

  return {
    empresa,
    loading,
    atualizarEmpresa,
  };
}
