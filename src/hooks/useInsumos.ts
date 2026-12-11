'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Insumo, UnidadeBase } from '@/types';
import { getInsumos, saveInsumos, gerarId } from '@/lib/utils';

type InsumoCalculo = Pick<Insumo, 'unidadeCompra' | 'quantidadeEmbalagem' | 'unidadesPorEmbalagem' | 'precoCompra'>;

export function quantidadeBase(insumo: InsumoCalculo): number {
  if (insumo.unidadeCompra === 'kg') return insumo.quantidadeEmbalagem * 1000;
  if (insumo.unidadeCompra === 'l') return insumo.quantidadeEmbalagem * 1000;
  if (insumo.unidadeCompra === 'g' || insumo.unidadeCompra === 'ml') return insumo.quantidadeEmbalagem;
  return insumo.unidadesPorEmbalagem || insumo.quantidadeEmbalagem;
}

export function custoPorUnidadeBase(insumo: InsumoCalculo): number {
  const base = quantidadeBase(insumo);
  return base > 0 ? insumo.precoCompra / base : 0;
}

export function converterCustoParaUnidade(insumo: Insumo & { unidadeBase: string }, unidade: string): number {
  const custo = custoPorUnidadeBase(insumo);
  if (unidade === 'kg' && insumo.unidadeBase === 'g') return custo * 1000;
  if (unidade === 'l' && insumo.unidadeBase === 'ml') return custo * 1000;
  return custo;
}

export function useInsumos() {
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [loading, setLoading] = useState(true);

  const recarregar = useCallback(() => {
    setInsumos(getInsumos());
    setLoading(false);
  }, []);

  useEffect(() => {
    recarregar();
    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key === 'pricing_insumos') recarregar();
    };
    window.addEventListener('precifica:dados-atualizados', onUpdate);
    return () => window.removeEventListener('precifica:dados-atualizados', onUpdate);
  }, [recarregar]);

  const adicionar = useCallback((dados: Omit<Insumo, 'id' | 'createdAt' | 'updatedAt'>) => {
    const agora = new Date().toISOString();
    const novo = { ...dados, id: gerarId(), createdAt: agora, updatedAt: agora };
    const atualizados = [...insumos, novo];
    setInsumos(atualizados);
    saveInsumos(atualizados);
  }, [insumos]);

  const editar = useCallback((id: string, dados: Partial<Insumo>) => {
    const atualizados = insumos.map(item => item.id === id ? { ...item, ...dados, updatedAt: new Date().toISOString() } : item);
    setInsumos(atualizados);
    saveInsumos(atualizados);
  }, [insumos]);

  const remover = useCallback((id: string) => {
    const atualizados = insumos.filter(item => item.id !== id);
    setInsumos(atualizados);
    saveInsumos(atualizados);
  }, [insumos]);

  const importar = useCallback((dados: Omit<Insumo, 'id' | 'createdAt' | 'updatedAt'>[]) => {
    const agora = new Date().toISOString();
    const novos = dados.map(item => ({ ...item, id: gerarId(), createdAt: agora, updatedAt: agora }));
    const atualizados = [...insumos, ...novos];
    setInsumos(atualizados);
    saveInsumos(atualizados);
    return novos.length;
  }, [insumos]);

  return { insumos, loading, adicionar, editar, remover, importar, recarregar };
}

export const UNIDADES_BASE_OPTIONS: { value: UnidadeBase; label: string }[] = [
  { value: 'g', label: 'grama (g)' },
  { value: 'ml', label: 'mililitro (ml)' },
  { value: 'un', label: 'unidade (un)' },
];
