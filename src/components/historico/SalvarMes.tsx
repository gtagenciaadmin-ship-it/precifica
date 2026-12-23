'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Modal, Select } from '@/components/ui';
import { formatarMoeda, type ResumoFinanceiro } from '@/lib/calculos';
import { chaveMes, mesSugerido, montarResultado, nomeMes, resumoParaLinha, somarMeses, type ResultadoMensal } from '@/lib/historico';

interface Props {
  resumo: ResumoFinanceiro;
  meses: ResultadoMensal[];
  salvar: (mes: string, resumo: ResumoFinanceiro) => Promise<boolean>;
  onClose: () => void;
}

/** Mostra os números antes de gravar. Só o mês atual e o anterior: os cadastros não representam meses mais antigos. */
export function SalvarMes({ resumo, meses, salvar, onClose }: Props) {
  const [hoje] = useState(() => new Date());
  const [mes, setMes] = useState(() => mesSugerido(hoje));
  const [enviando, setEnviando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const atual = chaveMes(hoje);
  const anterior = meses.find(item => item.mes === mes);
  const novo = montarResultado(resumoParaLinha(mes, resumo));

  const confirmar = async () => {
    setEnviando(true);
    setFalhou(false);
    if (await salvar(mes, resumo)) onClose();
    else { setFalhou(true); setEnviando(false); }
  };

  return (
    <Modal isOpen onClose={onClose} title="Salvar resultado do mês" size="sm">
      <div className="space-y-4 text-sm text-stone-700 dark:text-stone-200">
        <Select
          label="Mês"
          value={mes}
          onChange={evento => setMes(evento.target.value)}
          options={[atual, somarMeses(atual, -1)].map(valor => ({ value: valor, label: nomeMes(valor) }))}
        />
        <dl className="divide-y divide-stone-200 rounded-xl border border-stone-200 dark:divide-stone-700 dark:border-stone-700">
          {([['Faturamento', novo.faturamento], ['Custos totais', novo.custosTotais], ['Lucro líquido estimado', novo.lucro]] as const).map(([nome, valor]) => (
            <div key={nome} className="flex justify-between gap-3 px-4 py-2.5">
              <dt>{nome}</dt>
              <dd className="font-semibold tabular-nums text-stone-950 dark:text-stone-50">{formatarMoeda(valor)}</dd>
            </div>
          ))}
        </dl>
        <p>São os números de agora. Antes de salvar, confira se as quantidades vendidas dos produtos são de {nomeMes(mes)}.</p>
        {anterior && (
          <p className="flex gap-2 rounded-xl bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Este mês já foi salvo com faturamento de {formatarMoeda(anterior.faturamento)} e lucro de {formatarMoeda(anterior.lucro)}. Salvar de novo substitui esses valores.
          </p>
        )}
        {falhou && <p role="alert" className="text-red-700 dark:text-red-400">Não foi possível salvar. Verifique a conexão e tente de novo.</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={enviando}>Cancelar</Button>
          <Button onClick={confirmar} loading={enviando}>{anterior ? 'Substituir' : 'Salvar mês'}</Button>
        </div>
      </div>
    </Modal>
  );
}
