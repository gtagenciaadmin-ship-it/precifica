'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { EvolucaoMensalChart } from '@/components/charts';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';
import { nomeMes, type ResultadoMensal } from '@/lib/historico';

interface Props {
  status: 'sem_acesso' | 'carregando' | 'pronto' | 'erro';
  meses: ResultadoMensal[];
  excluir: (mes: string) => Promise<boolean>;
}

export function HistoricoTabela({ status, meses, excluir }: Props) {
  const [falhou, setFalhou] = useState(false);
  const aviso = status === 'sem_acesso' ? 'Só o gestor da empresa vê o histórico, porque ele inclui a folha de pagamento.'
    : status === 'carregando' ? 'Carregando o histórico…'
    : status === 'erro' ? 'Não foi possível carregar o histórico. Atualize a página para tentar de novo.'
    : !meses.length ? 'Nenhum mês salvo ainda. No Dashboard, use o botão "Salvar mês".' : null;
  if (aviso) return <p className="py-8 text-center text-sm text-stone-500 dark:text-stone-400">{aviso}</p>;

  const apagar = async (mes: string) => {
    if (!confirm(`Excluir o resultado salvo de ${nomeMes(mes)}? Esta ação não pode ser desfeita.`)) return;
    setFalhou(!(await excluir(mes)));
  };

  return (
    <div className="space-y-6">
      <EvolucaoMensalChart meses={meses} />
      {falhou && <p role="alert" className="text-sm text-red-700 dark:text-red-400">Não foi possível excluir. Tente de novo.</p>}
      <div className="relative overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-xs text-stone-500 dark:border-stone-700 dark:text-stone-400">
              <th className="py-2 pr-3 text-left font-medium">Mês</th>
              {['Faturamento', 'Ingredientes', 'Variáveis', 'Fixos', 'Folha', 'Lucro', 'Margem'].map(nome => (
                <th key={nome} className="px-3 py-2 text-right font-medium">{nome}</th>
              ))}
              <th className="w-11"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 tabular-nums dark:divide-stone-700/70">
            {[...meses].reverse().map(item => {
              const cor = item.lucro >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
              return (
                <tr key={item.mes} className="text-stone-600 dark:text-stone-300">
                  <td className="whitespace-nowrap py-2 pr-3 font-medium text-stone-950 dark:text-stone-50">{nomeMes(item.mes, 'curto')}</td>
                  {[item.faturamento, item.cmv, item.custosVariaveis, item.custosFixos, item.folha].map((valor, i) => (
                    <td key={i} className="whitespace-nowrap px-3 py-2 text-right">{formatarMoeda(valor)}</td>
                  ))}
                  <td className={`whitespace-nowrap px-3 py-2 text-right font-semibold ${cor}`}>{formatarMoeda(item.lucro)}</td>
                  <td className={`whitespace-nowrap px-3 py-2 text-right font-semibold ${cor}`}>{item.faturamento > 0 ? formatarPercentual(item.margem) : '—'}</td>
                  <td>
                    <button type="button" onClick={() => void apagar(item.mes)} aria-label={`Excluir ${nomeMes(item.mes)}`} className="flex h-11 w-11 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-red-600 dark:text-stone-400 dark:hover:bg-stone-800">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
