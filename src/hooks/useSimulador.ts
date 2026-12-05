'use client';

import { useState, useCallback } from 'react';
import type { SimuladorInput, SimuladorResult } from '@/types';
import { simularPreco } from '@/lib/calculos';

export function useSimulador() {
  const [input, setInput] = useState<SimuladorInput>({
    precoVenda: 0,
    custoProduto: 0,
    taxaCartao: 3.5,
    taxaPix: 0.99,
    taxaDelivery: 0,
    impostos: 12.5,
    outrosCustos: 0,
  });

  const [resultado, setResultado] = useState<SimuladorResult | null>(null);

  const calcular = useCallback((dados?: Partial<SimuladorInput>) => {
    const novosDados = { ...input, ...dados };
    setInput(novosDados);
    const result = simularPreco(novosDados);
    setResultado(result);
  }, [input]);

  const resetar = useCallback(() => {
    const inicial: SimuladorInput = {
      precoVenda: 0,
      custoProduto: 0,
      taxaCartao: 3.5,
      taxaPix: 0.99,
      taxaDelivery: 0,
      impostos: 12.5,
      outrosCustos: 0,
    };
    setInput(inicial);
    setResultado(null);
  }, []);

  return {
    input,
    resultado,
    calcular,
    resetar,
    setInput,
  };
}