'use client';

import { useCallback } from 'react';
import type { Funcionario, Configuracoes } from '@/types';
import { calcularCustoFuncionario, calcularTotalFolha } from '@/lib/calculos';
import { useColecao } from './useDados';

export function useFuncionarios(configuracoes: Configuracoes) {
  const { itens: funcionarios, loading, adicionar, editar, remover } = useColecao<Funcionario>('funcionarios');

  const alternarAtivo = useCallback((id: string) => {
    const func = funcionarios.find(f => f.id === id);
    if (func) editar(id, { ativo: !func.ativo });
  }, [funcionarios, editar]);

  const getCustoFuncionario = useCallback((id: string) => {
    const func = funcionarios.find(f => f.id === id);
    return func ? calcularCustoFuncionario(func, configuracoes) : 0;
  }, [funcionarios, configuracoes]);

  const total = calcularTotalFolha(funcionarios.filter(f => f.ativo), configuracoes);

  return { funcionarios, loading, adicionar, editar, remover, alternarAtivo, getCustoFuncionario, total };
}
