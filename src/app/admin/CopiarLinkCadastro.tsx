'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function CopiarLinkCadastro() {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    const link = `${window.location.origin}/register`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copie o link de cadastro:', link);
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
    >
      {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copiado ? 'Link copiado' : 'Copiar link de cadastro'}
    </button>
  );
}
