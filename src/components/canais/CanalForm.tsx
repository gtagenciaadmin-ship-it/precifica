'use client';

import { useState } from 'react';
import type { CanalEmpresa } from '@/types';
import { Button, Input, Modal } from '@/components/ui';
import { calcularTaxasCanal, formatarMoeda } from '@/lib/calculos';
import { CampoNumero } from './CampoNumero';

interface Props {
  canal: CanalEmpresa;
  novo: boolean;
  nomesUsados: string[];
  onSalvar: (canal: CanalEmpresa) => void;
  onClose: () => void;
}

const normalizar = (nome: string) => nome.trim().toLocaleLowerCase('pt-BR');

export function CanalForm({ canal, novo, nomesUsados, onSalvar, onClose }: Props) {
  const [dados, setDados] = useState(canal);
  const [tentou, setTentou] = useState(false);
  const mudar = (campos: Partial<CanalEmpresa>) => setDados(atual => ({ ...atual, ...campos }));

  const erroNome = !dados.nome.trim() ? 'Informe o nome do canal'
    : nomesUsados.some(nome => normalizar(nome) === normalizar(dados.nome)) ? 'Já existe um canal com este nome' : undefined;
  const percentual = dados.comissao + dados.taxaPagamento + dados.outrasTaxas;
  const erroTaxas = percentual >= 100 ? 'As taxas em % somam 100% ou mais do preço. Confira os valores.' : undefined;

  const salvar = (evento: React.FormEvent) => {
    evento.preventDefault();
    setTentou(true);
    if (!erroNome && !erroTaxas) onSalvar({ ...dados, nome: dados.nome.trim() });
  };

  return (
    <Modal isOpen onClose={onClose} title={novo ? 'Novo canal de venda' : `Taxas de ${canal.nome}`} size="lg" closeOnOverlayClick={false}>
      <form onSubmit={salvar} className="space-y-5" noValidate>
        <Input id="canal-nome" label="Nome do canal" value={dados.nome} onChange={evento => mudar({ nome: evento.target.value })} error={tentou ? erroNome : undefined} maxLength={40} />

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-stone-950 dark:text-stone-50">Taxas sobre o preço (%)</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <CampoNumero rotulo="Comissão do app" valor={dados.comissao} onChange={comissao => mudar({ comissao })} />
            <CampoNumero rotulo="Pagamento" valor={dados.taxaPagamento} onChange={taxaPagamento => mudar({ taxaPagamento })} />
            <CampoNumero rotulo="Outras taxas" valor={dados.outrasTaxas} onChange={outrasTaxas => mudar({ outrasTaxas })} />
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-300">Confira no seu contrato. Neste canal, estas taxas substituem as de cartão, Pix e aplicativo cadastradas no produto, para não descontar duas vezes.</p>
          {tentou && erroTaxas && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{erroTaxas}</p>}
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-stone-950 dark:text-stone-50">Custos por unidade vendida (R$)</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <CampoNumero rotulo="Taxa fixa" valor={dados.taxaFixa} onChange={taxaFixa => mudar({ taxaFixa })} />
            <CampoNumero rotulo="Entrega" valor={dados.entrega} onChange={entrega => mudar({ entrega })} />
            <CampoNumero rotulo="Outros custos" valor={dados.outrosCustos} onChange={outrosCustos => mudar({ outrosCustos })} />
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-300">Se a entrega custa R$ 8,00 e cada pedido leva 2 itens, informe 4. Não inclua a entrega que o cliente paga à parte.</p>
        </fieldset>

        <label className="flex min-h-[44px] items-center gap-3 text-sm text-stone-700 dark:text-stone-200">
          <input type="checkbox" checked={dados.usaEmbalagem} onChange={evento => mudar({ usaEmbalagem: evento.target.checked })} className="h-5 w-5 shrink-0 accent-teal-600" />
          Este canal usa a embalagem cadastrada em Custos Variáveis
        </label>

        <p className="rounded-xl bg-stone-100 p-3 text-sm text-stone-700 dark:bg-stone-900 dark:text-stone-200" role="status">
          Em uma venda de R$ 50,00, este canal fica com <strong>{formatarMoeda(calcularTaxasCanal(dados, 50))}</strong>.
        </p>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit">{novo ? 'Adicionar canal' : 'Salvar taxas'}</Button>
        </div>
      </form>
    </Modal>
  );
}
