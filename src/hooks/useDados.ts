'use client';

import { useCallback, useSyncExternalStore } from 'react';
import {
  assinarDados, estadoInicialDados, gravarDado, lerDado, obterEstadoDados,
  type ChaveColecao, type ChaveDados,
} from '@/lib/dados';
import { gerarId } from '@/lib/utils';

type Registro = { id: string; createdAt: string; updatedAt: string };
export type SemRegistro<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;

const VAZIO: never[] = [];

export function useEstadoDados() {
  return useSyncExternalStore(assinarDados, obterEstadoDados, estadoInicialDados);
}

/** `padrao` precisa ser uma referência estável (constante de módulo). */
export function useDado<T>(chave: ChaveDados, padrao: T): T {
  return useSyncExternalStore(assinarDados, () => lerDado(chave, padrao), () => padrao);
}

export function useColecao<T extends Registro>(chave: ChaveColecao) {
  const itens = useDado<T[]>(chave, VAZIO);
  const loading = useEstadoDados().status !== 'pronto';

  const adicionarVarios = useCallback((dados: SemRegistro<T>[]) => {
    const agora = new Date().toISOString();
    const novos = dados.map(item => ({ ...item, id: gerarId(), createdAt: agora, updatedAt: agora }) as T);
    return gravarDado(chave, [...lerDado<T[]>(chave, VAZIO), ...novos]) ? novos.length : 0;
  }, [chave]);

  const adicionar = useCallback((dados: SemRegistro<T>) => {
    adicionarVarios([dados]);
  }, [adicionarVarios]);

  const editar = useCallback((id: string, dados: Partial<T>) => {
    gravarDado(chave, lerDado<T[]>(chave, VAZIO).map(item =>
      item.id === id ? { ...item, ...dados, updatedAt: new Date().toISOString() } : item));
  }, [chave]);

  const remover = useCallback((id: string) => {
    gravarDado(chave, lerDado<T[]>(chave, VAZIO).filter(item => item.id !== id));
  }, [chave]);

  return { itens, loading, adicionar, adicionarVarios, editar, remover };
}
