'use client';

import { useSyncExternalStore } from 'react';

export type Tema = 'light' | 'dark' | 'system';

const CHAVE = 'precifica_tema';
const ouvintes = new Set<() => void>();

/**
 * A chave antiga ('tema') era gravada como 'light' mesmo sem a pessoa escolher,
 * então só aproveitamos dela a opção 'system'.
 */
function lerTema(): Tema {
  const salvo = localStorage.getItem(CHAVE);
  if (salvo === 'light' || salvo === 'dark' || salvo === 'system') return salvo;
  return localStorage.getItem('tema') === 'system' ? 'system' : 'dark';
}

function aplicar() {
  const tema = lerTema();
  const escuro = tema === 'dark' || (tema === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', escuro);
  ouvintes.forEach(ouvinte => ouvinte());
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  const sistema = window.matchMedia('(prefers-color-scheme: dark)');
  sistema.addEventListener('change', aplicar);
  return () => {
    ouvintes.delete(ouvinte);
    sistema.removeEventListener('change', aplicar);
  };
}

function definirTema(tema: Tema) {
  localStorage.setItem(CHAVE, tema);
  aplicar();
}

/** Tema único para o app: o menu do usuário e as Configurações mudam o mesmo valor. */
export function useTema() {
  const tema = useSyncExternalStore(assinar, lerTema, () => 'dark' as Tema);
  const mounted = useSyncExternalStore(assinar, () => true, () => false);
  return { tema, mounted, definirTema };
}
