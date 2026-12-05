'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Configuracoes } from '@/types';
import { getConfiguracoes, saveConfiguracoes, CONFIGURACOES_PADRAO } from '@/lib/utils';

export function useConfiguracoes() {
  const [config, setConfig] = useState<Configuracoes>(CONFIGURACOES_PADRAO);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const data = getConfiguracoes();
    setConfig(data);
    setLoading(false);
  }, []);

  const atualizar = useCallback((dados: Partial<Configuracoes>) => {
    const novaConfig = { ...config, ...dados };
    setConfig(novaConfig);
    saveConfiguracoes(novaConfig);
  }, [config]);

  const resetar = useCallback(() => {
    setConfig(CONFIGURACOES_PADRAO);
    saveConfiguracoes(CONFIGURACOES_PADRAO);
  }, []);

  return {
    config,
    loading,
    atualizar,
    resetar,
  };
}