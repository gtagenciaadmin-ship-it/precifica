'use client';

import { useCallback } from 'react';
import type { Configuracoes } from '@/types';
import { getConfiguracoes, saveConfiguracoes, CONFIGURACOES_PADRAO } from '@/lib/utils';
import { useDado, useEstadoDados } from './useDados';

export function useConfiguracoes() {
  const config = useDado<Configuracoes>('configuracoes', CONFIGURACOES_PADRAO);
  const loading = useEstadoDados().status !== 'pronto';

  const atualizar = useCallback((dados: Partial<Configuracoes>) => {
    saveConfiguracoes({ ...getConfiguracoes(), ...dados });
  }, []);

  const resetar = useCallback(() => {
    saveConfiguracoes(CONFIGURACOES_PADRAO);
  }, []);

  return { config, loading, atualizar, resetar };
}
