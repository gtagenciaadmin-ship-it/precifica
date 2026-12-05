'use client';

import { useState, useEffect, useCallback } from 'react';

type Tema = 'light' | 'dark' | 'system';

export function useTema() {
  const [tema, setTema] = useState<Tema>('system');
  const [temaResolvido, setTemaResolvido] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('tema') as Tema | null;
    if (saved) {
      setTema(saved);
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const resolverTema = (t: Tema): 'light' | 'dark' => {
      if (t === 'system') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      return t;
    };

    const resolvido = resolverTema(tema);
    setTemaResolvido(resolvido);
    document.documentElement.classList.toggle('dark', resolvido === 'dark');
    localStorage.setItem('tema', tema);
  }, [tema, mounted]);

  useEffect(() => {
    if (!mounted) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (tema === 'system') {
        const resolvido = mediaQuery.matches ? 'dark' : 'light';
        setTemaResolvido(resolvido);
        document.documentElement.classList.toggle('dark', resolvido === 'dark');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [tema, mounted]);

  const alternarTema = useCallback(() => {
    const temas: Tema[] = ['light', 'dark', 'system'];
    const indiceAtual = temas.indexOf(tema);
    const proximoIndice = (indiceAtual + 1) % temas.length;
    setTema(temas[proximoIndice]);
  }, [tema]);

  const definirTema = useCallback((novoTema: Tema) => {
    setTema(novoTema);
  }, []);

  return {
    tema,
    temaResolvido,
    mounted,
    alternarTema,
    definirTema,
  };
}