'use client';

import type { Insumo, UnidadeBase } from '@/types';
import { useColecao } from './useDados';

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
  const { itens: insumos, loading, adicionar, adicionarVarios: importar, editar, remover } = useColecao<Insumo>('insumos');
  return { insumos, loading, adicionar, editar, remover, importar };
}

export const UNIDADES_BASE_OPTIONS: { value: UnidadeBase; label: string }[] = [
  { value: 'g', label: 'grama (g)' },
  { value: 'ml', label: 'mililitro (ml)' },
  { value: 'un', label: 'unidade (un)' },
];
