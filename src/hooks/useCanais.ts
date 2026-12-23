'use client';

import { useCallback } from 'react';
import type { CanalEmpresa } from '@/types';
import { getConfiguracoes } from '@/lib/utils';
import { podeEditar } from '@/lib/dados';
import { useConfiguracoes } from './useConfiguracoes';

const VAZIO: CanalEmpresa[] = [];

/** Canais da empresa. Ficam nas configurações, que só o gestor altera. */
export function useCanais() {
  const { config, loading, atualizar } = useConfiguracoes();

  const salvar = useCallback((canal: CanalEmpresa) => {
    const atuais = getConfiguracoes().canais ?? VAZIO;
    atualizar({ canais: atuais.some(c => c.id === canal.id) ? atuais.map(c => (c.id === canal.id ? canal : c)) : [...atuais, canal] });
  }, [atualizar]);

  const remover = useCallback((id: string) => {
    atualizar({ canais: (getConfiguracoes().canais ?? VAZIO).filter(c => c.id !== id) });
  }, [atualizar]);

  return { canais: config.canais ?? VAZIO, config, loading, salvar, remover, podeEditar: podeEditar('configuracoes') };
}
