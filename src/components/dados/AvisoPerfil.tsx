'use client';

import { usePathname } from 'next/navigation';
import { useEstadoDados } from '@/hooks/useDados';

const COM_LUCRO = ['/dashboard', '/relatorios', '/ponto-equilibrio', '/produtos', '/canais', '/simulador'];
const SO_GESTOR = ['/custos-fixos', '/empresa', '/configuracoes'];

/** Quem não é gestor não vê salários: sem este aviso o lucro pareceria maior do que é. */
export function AvisoPerfil() {
  const rota = usePathname();
  const { status, gestor } = useEstadoDados();
  if (status !== 'pronto' || gestor) return null;

  const texto = rota === '/folha' ? 'Só o gestor da empresa vê e edita a folha de pagamento.'
    : COM_LUCRO.includes(rota) ? 'Seu perfil não vê a folha de pagamento. Lucro, margem, preço sugerido e ponto de equilíbrio não incluem os salários.'
    : SO_GESTOR.includes(rota) ? 'Você pode consultar esta página, mas só o gestor da empresa pode alterar.'
    : null;
  if (!texto) return null;
  return <p role="note" className="mb-4 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-300">{texto}</p>;
}
