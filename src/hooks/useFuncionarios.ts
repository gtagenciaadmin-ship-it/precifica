'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Funcionario, Configuracoes } from '@/types';
import { getFuncionarios, saveFuncionarios, gerarId } from '@/lib/utils';
import { calcularCustoFuncionario, calcularTotalFolha } from '@/lib/calculos';

export function useFuncionarios(configuracoes: Configuracoes) {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const data = getFuncionarios();
    setFuncionarios(data);
    setLoading(false);
  }, []);

  const adicionar = useCallback((func: Omit<Funcionario, 'id' | 'createdAt' | 'updatedAt'>) => {
    const novo: Funcionario = {
      ...func,
      id: gerarId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const atualizados = [...funcionarios, novo];
    setFuncionarios(atualizados);
    saveFuncionarios(atualizados);
  }, [funcionarios]);

  const editar = useCallback((id: string, dados: Partial<Funcionario>) => {
    const atualizados = funcionarios.map(f =>
      f.id === id ? { ...f, ...dados, updatedAt: new Date().toISOString() } : f
    );
    setFuncionarios(atualizados);
    saveFuncionarios(atualizados);
  }, [funcionarios]);

  const remover = useCallback((id: string) => {
    const atualizados = funcionarios.filter(f => f.id !== id);
    setFuncionarios(atualizados);
    saveFuncionarios(atualizados);
  }, [funcionarios]);

  const alternarAtivo = useCallback((id: string) => {
    const func = funcionarios.find(f => f.id === id);
    if (func) {
      editar(id, { ativo: !func.ativo });
    }
  }, [funcionarios, editar]);

  const getCustoFuncionario = useCallback((id: string) => {
    const func = funcionarios.find(f => f.id === id);
    return func ? calcularCustoFuncionario(func, configuracoes) : 0;
  }, [funcionarios, configuracoes]);

  const total = calcularTotalFolha(funcionarios.filter(f => f.ativo), configuracoes);

  return {
    funcionarios,
    loading,
    adicionar,
    editar,
    remover,
    alternarAtivo,
    getCustoFuncionario,
    total,
  };
}