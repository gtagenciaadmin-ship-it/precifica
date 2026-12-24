'use client';

import { useSyncExternalStore } from 'react';

const CHAVE = 'precifica_menu_recolhido';
const ouvintes = new Set<() => void>();

const assinar = (ouvinte: () => void) => {
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); };
};
const alternar = () => {
  localStorage.setItem(CHAVE, localStorage.getItem(CHAVE) === '1' ? '0' : '1');
  ouvintes.forEach(ouvinte => ouvinte());
};

/** Menu lateral recolhido no computador. A escolha fica salva neste navegador. */
export function useMenuRecolhido() {
  const recolhido = useSyncExternalStore(assinar, () => localStorage.getItem(CHAVE) === '1', () => false);
  return { recolhido, alternar };
}
