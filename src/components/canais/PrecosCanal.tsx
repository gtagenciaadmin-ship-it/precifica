'use client';

import { useMemo, useState } from 'react';
import type { CanalEmpresa, ProdutoServico } from '@/types';
import { Button, Modal } from '@/components/ui';
import {
  calcularCMVProduto, calcularPrecoCanal, calcularVendasProduto, formatarMoeda, formatarNumero, formatarPercentual, type ResumoFinanceiro,
} from '@/lib/calculos';
import type { CustoVariavel } from '@/types';
import { CampoNumero } from './CampoNumero';

interface Props {
  canal: CanalEmpresa;
  canais: CanalEmpresa[];
  produtos: ProdutoServico[];
  custosVariaveis: CustoVariavel[];
  calcularResumo: (produtos: ProdutoServico[]) => ResumoFinanceiro;
  onSalvar: (alterados: ProdutoServico[]) => void;
  onClose: () => void;
}

const COR = (valor: number) => (valor < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400');

/** Preço e vendas de cada produto no canal. O resultado muda enquanto a pessoa digita; nada é gravado antes de salvar. */
export function PrecosCanal({ canal, canais, produtos, custosVariaveis, calcularResumo, onSalvar, onClose }: Props) {
  const [mudancas, setMudancas] = useState<Record<string, { preco?: number; quantidade?: number }>>({});

  const rascunho = useMemo(() => produtos.map(produto => {
    const mudanca = mudancas[produto.id];
    if (!mudanca) return produto;
    const vendas = (produto.vendasPorCanal ?? []).filter(v => canais.some(c => c.id === v.canalId));
    const atual = { preco: 0, quantidade: 0, ...vendas.find(v => v.canalId === canal.id), ...mudanca, canalId: canal.id };
    const novas = [...vendas.filter(v => v.canalId !== canal.id), ...(atual.preco || atual.quantidade ? [atual] : [])];
    const soma = novas.reduce((total, v) => total + v.quantidade, 0);
    return { ...produto, vendasPorCanal: novas, quantidadeVendidaMes: Math.max(produto.quantidadeVendidaMes || 0, soma) };
  }), [produtos, mudancas, canais, canal.id]);

  const antes = useMemo(() => calcularResumo(produtos), [calcularResumo, produtos]);
  const depois = useMemo(() => calcularResumo(rascunho), [calcularResumo, rascunho]);
  const parteOperacional = depois.faturamentoBruto > 0 ? depois.custosOperacionais / depois.faturamentoBruto : 0;
  const linhaCanal = depois.canais.find(c => c.id === canal.id);
  const ativos = rascunho.filter(p => p.ativo);
  const alterados = rascunho.filter((p, i) => p !== produtos[i]);

  const mudar = (id: string, campos: { preco?: number; quantidade?: number }) =>
    setMudancas(atual => ({ ...atual, [id]: { ...atual[id], ...campos } }));

  return (
    <Modal isOpen onClose={onClose} title={`Preços e vendas: ${canal.nome}`} description="Teste preços à vontade. Nada muda até você salvar." size="full" closeOnOverlayClick={false}>
      <ul className="divide-y divide-stone-200 dark:divide-stone-700">
        {ativos.map(produto => {
          const venda = produto.vendasPorCanal?.find(v => v.canalId === canal.id);
          const vendas = calcularVendasProduto(produto, custosVariaveis, canais);
          const linha = vendas.linhas.find(l => l.canal?.id === canal.id)!;
          const semCanal = vendas.linhas[vendas.linhas.length - 1].quantidade;
          const original = produtos.find(p => p.id === produto.id)!.quantidadeVendidaMes || 0;
          const lucro = linha.preco - calcularCMVProduto(produto) - linha.custoVariavel - linha.preco * parteOperacional;
          const ideal = calcularPrecoCanal(produto, custosVariaveis, canal, parteOperacional, produto.margemLucroDesejada);
          // Sem volume para pagar fixos e folha, ao menos o preço que cobre ingredientes e taxas.
          const minimo = ideal ?? calcularPrecoCanal(produto, custosVariaveis, canal, 0, 0);
          return (
            <li key={produto.id} className="grid grid-cols-2 gap-x-3 gap-y-3 py-4 first:pt-0 md:grid-cols-[minmax(0,1.5fr)_8rem_7rem_minmax(0,1fr)_minmax(0,1fr)] md:items-center">
              <div className="col-span-2 min-w-0 md:col-span-1">
                <p className="font-medium text-stone-950 dark:text-stone-50">{produto.nome}</p>
                <p className="text-xs text-stone-600 dark:text-stone-300">
                  {produto.quantidadeVendidaMes > original
                    ? `Total do mês sobe de ${formatarNumero(original)} para ${formatarNumero(produto.quantidadeVendidaMes)}`
                    : `Total do mês: ${formatarNumero(original)}. Sem canal: ${formatarNumero(semCanal)}`}
                </p>
              </div>
              <CampoNumero rotulo="Preço (R$)" nome={`Preço de ${produto.nome}`} valor={venda?.preco ?? 0} vazio={formatarMoeda(produto.precoVendaAtual)} onChange={preco => mudar(produto.id, { preco })} />
              <CampoNumero rotulo="Qtd. no mês" nome={`Quantidade de ${produto.nome}`} inteiro valor={venda?.quantidade ?? 0} onChange={quantidade => mudar(produto.id, { quantidade })} />
              <div className="text-sm">
                <p className="text-xs text-stone-600 dark:text-stone-300">Lucro por unidade</p>
                <p className={`font-semibold tabular-nums ${COR(lucro)}`}>{formatarMoeda(lucro)}</p>
                <p className="text-xs tabular-nums text-stone-600 dark:text-stone-300">margem de {formatarPercentual(linha.preco > 0 ? (lucro / linha.preco) * 100 : 0)}</p>
              </div>
              <div className="text-sm">
                <p className="text-xs text-stone-600 dark:text-stone-300">{ideal === null ? 'Preço mínimo' : `Preço para margem de ${formatarPercentual(produto.margemLucroDesejada)}`}</p>
                <p className="font-semibold tabular-nums text-stone-950 dark:text-stone-50">{minimo === null ? 'Taxas acima de 100%' : formatarMoeda(minimo)}</p>
                {ideal === null && minimo !== null && <p className="text-xs text-stone-600 dark:text-stone-300">Cobre só ingredientes e taxas. Com as vendas de hoje, nenhum preço chega à margem de {formatarPercentual(produto.margemLucroDesejada)}.</p>}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-0 -mx-4 -mb-4 border-t border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800 sm:-mx-6 sm:-mb-6 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <dl className="grid grid-cols-2 gap-4 text-sm" role="status">
            <div>
              <dt className="text-xs text-stone-600 dark:text-stone-300">Lucro do canal no mês</dt>
              <dd className={`font-bold tabular-nums ${COR(linhaCanal?.lucro ?? 0)}`}>{formatarMoeda(linhaCanal?.lucro ?? 0)}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-600 dark:text-stone-300">Lucro da empresa</dt>
              <dd className={`font-bold tabular-nums ${COR(depois.resultadoOperacional)}`}>{formatarMoeda(depois.resultadoOperacional)}</dd>
              {alterados.length > 0 && <dd className="text-xs tabular-nums text-stone-600 dark:text-stone-300">hoje: {formatarMoeda(antes.resultadoOperacional)}</dd>}
            </div>
          </dl>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button disabled={!alterados.length} onClick={() => onSalvar(alterados)}>Salvar</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
