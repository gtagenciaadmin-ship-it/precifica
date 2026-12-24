'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';
import { Search } from 'lucide-react';
import { useDado } from '@/hooks/useDados';
import type { Insumo, ProdutoServico } from '@/types';
import { NAVEGACAO } from './navegacao';

const VAZIO: never[] = [];
const normalizar = (texto: string) => texto.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Busca por páginas, produtos e insumos. Atalho: Ctrl+K ou ⌘K. */
export function Busca() {
  const router = useRouter();
  const lista = useId();
  const campo = useRef<HTMLInputElement>(null);
  const produtos = useDado<ProdutoServico[]>('produtosServicos', VAZIO);
  const insumos = useDado<Insumo[]>('insumos', VAZIO);
  const [termo, setTermo] = useState('');
  const [aberta, setAberta] = useState(false);
  const [marcado, setMarcado] = useState(0);

  useEffect(() => {
    const atalho = (evento: KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault();
        campo.current?.focus();
      }
    };
    document.addEventListener('keydown', atalho);
    return () => document.removeEventListener('keydown', atalho);
  }, []);

  const procurado = normalizar(termo.trim());
  const resultados = !procurado ? [] : [
    ...NAVEGACAO.map(p => ({ id: p.href, nome: p.nome, tipo: 'Página', href: p.href })),
    ...produtos.map(p => ({ id: p.id, nome: p.nome, tipo: p.categoria === 'servico' ? 'Serviço' : 'Produto', href: `/produtos?busca=${encodeURIComponent(p.nome)}` })),
    ...insumos.map(i => ({ id: i.id, nome: i.nome, tipo: 'Insumo', href: `/insumos?busca=${encodeURIComponent(i.nome)}` })),
  ].filter(item => normalizar(item.nome).includes(procurado)).slice(0, 8);

  const abrir = (href: string) => {
    setTermo('');
    setAberta(false);
    campo.current?.blur();
    router.push(href);
  };

  const aoTeclar = (evento: React.KeyboardEvent) => {
    if (evento.key === 'Escape') setAberta(false);
    if (!resultados.length) return;
    if (evento.key === 'ArrowDown') { evento.preventDefault(); setMarcado((marcado + 1) % resultados.length); }
    if (evento.key === 'ArrowUp') { evento.preventDefault(); setMarcado((marcado - 1 + resultados.length) % resultados.length); }
    if (evento.key === 'Enter') { evento.preventDefault(); abrir(resultados[marcado].href); }
  };

  const mostrar = aberta && procurado !== '';
  return (
    <div className="relative min-w-0 max-w-2xl flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500 dark:text-stone-400" aria-hidden="true" />
      <input
        ref={campo}
        value={termo}
        onChange={evento => { setTermo(evento.target.value); setMarcado(0); setAberta(true); }}
        onFocus={() => setAberta(true)}
        onBlur={() => setAberta(false)}
        onKeyDown={aoTeclar}
        role="combobox"
        aria-label="Buscar páginas, produtos e insumos"
        aria-expanded={mostrar}
        aria-controls={lista}
        aria-autocomplete="list"
        aria-activedescendant={mostrar && resultados.length ? `${lista}-${marcado}` : undefined}
        autoComplete="off"
        placeholder="Buscar produtos, insumos, páginas..."
        className="h-11 w-full truncate rounded-xl border border-stone-200 bg-white pl-10 pr-3 text-base text-stone-950 placeholder:text-stone-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/25 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-50 dark:placeholder:text-stone-400 sm:text-sm lg:pr-16"
      />
      <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-stone-200 px-1.5 py-0.5 font-sans text-[11px] text-stone-500 dark:border-stone-700 dark:text-stone-400 lg:block">Ctrl K</kbd>
      {mostrar && (
        <ul id={lista} role="listbox" aria-label="Resultados" className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-stone-200 bg-white p-1 shadow-xl dark:border-stone-700 dark:bg-stone-800">
          {resultados.map((item, indice) => (
            <li
              key={item.tipo + item.id}
              id={`${lista}-${indice}`}
              role="option"
              aria-selected={indice === marcado}
              onMouseDown={evento => evento.preventDefault()}
              onClick={() => abrir(item.href)}
              onMouseEnter={() => setMarcado(indice)}
              className={clsx('flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-sm text-stone-950 dark:text-stone-50', indice === marcado && 'bg-stone-100 dark:bg-stone-700')}
            >
              <span className="truncate">{item.nome}</span>
              <span className="shrink-0 text-xs text-stone-500 dark:text-stone-400">{item.tipo}</span>
            </li>
          ))}
          {!resultados.length && <li className="px-3 py-3 text-sm text-stone-500 dark:text-stone-400">Nada encontrado para “{termo.trim()}”.</li>}
        </ul>
      )}
    </div>
  );
}
