'use client';

import { useState } from 'react';

interface Props {
  rotulo: string;
  /** Nome completo para leitores de tela, quando o rótulo se repete na página. */
  nome?: string;
  valor: number;
  vazio?: string;
  inteiro?: boolean;
  esconderRotulo?: boolean;
  onChange: (valor: number) => void;
}

/** Aceita "12,50" e "1.234,56". Valor vazio, inválido ou negativo vira zero. */
export function lerNumero(texto: string, inteiro = false): number {
  const limpo = inteiro ? texto.replace(/\D/g, '') : texto.includes(',') ? texto.replace(/\./g, '').replace(',', '.') : texto;
  const numero = parseFloat(limpo);
  return Number.isFinite(numero) && numero > 0 ? numero : 0;
}

export function CampoNumero({ rotulo, nome, valor, vazio = '0', inteiro, esconderRotulo, onChange }: Props) {
  // Guarda o texto digitado: converter a cada tecla apagaria a vírgula.
  const [texto, setTexto] = useState(valor ? String(valor).replace('.', ',') : '');
  return (
    <label className="block w-full">
      <span className={esconderRotulo ? 'sr-only' : 'mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300'}>{rotulo}</span>
      <input
        type="text"
        inputMode={inteiro ? 'numeric' : 'decimal'}
        value={texto}
        placeholder={vazio}
        aria-label={nome}
        onChange={evento => {
          const novo = evento.target.value.replace(inteiro ? /\D/g : /[^\d.,]/g, '');
          setTexto(novo);
          onChange(lerNumero(novo, inteiro));
        }}
        className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 text-right tabular-nums text-stone-950 placeholder:text-stone-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/70 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-50 dark:placeholder:text-stone-400"
      />
    </label>
  );
}
