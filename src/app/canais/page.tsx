'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Store, Tags, Trash2 } from 'lucide-react';
import { CanalForm } from '@/components/canais/CanalForm';
import { PrecosCanal } from '@/components/canais/PrecosCanal';
import { Layout } from '@/components/layout';
import { Button, Card, ConfirmDialog } from '@/components/ui';
import { useCanais } from '@/hooks/useCanais';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { useProdutos } from '@/hooks/useProdutos';
import { calcularResumoFinanceiro, formatarMoeda, formatarNumero, formatarPercentual, type LinhaFinanceiraCanal } from '@/lib/calculos';
import { gerarId } from '@/lib/utils';
import type { CanalEmpresa, ProdutoServico } from '@/types';

/** Só nomes e o que muda em cada tipo de canal. As taxas vêm das configurações e a pessoa confere antes de salvar. */
const SUGESTOES = [
  { nome: 'Salão', aplicativo: false, embalagem: false },
  { nome: 'Delivery próprio', aplicativo: false, embalagem: true },
  { nome: 'WhatsApp', aplicativo: false, embalagem: true },
  { nome: 'Cardápio digital', aplicativo: false, embalagem: true },
  { nome: 'iFood', aplicativo: true, embalagem: true },
];

function Taxas({ canal }: { canal: CanalEmpresa }) {
  const partes = [
    canal.comissao > 0 && `comissão ${formatarPercentual(canal.comissao)}`,
    canal.taxaPagamento > 0 && `pagamento ${formatarPercentual(canal.taxaPagamento)}`,
    canal.outrasTaxas > 0 && `outras ${formatarPercentual(canal.outrasTaxas)}`,
    canal.taxaFixa > 0 && `fixa ${formatarMoeda(canal.taxaFixa)}`,
    canal.entrega > 0 && `entrega ${formatarMoeda(canal.entrega)}`,
    canal.outrosCustos > 0 && `outros ${formatarMoeda(canal.outrosCustos)}`,
    !canal.usaEmbalagem && 'sem embalagem',
  ].filter(Boolean).join(', ');
  return <p className="mt-0.5 text-sm text-stone-600 first-letter:uppercase dark:text-stone-300">{partes || 'Sem taxas'}</p>;
}

function Resultado({ linha }: { linha: LinhaFinanceiraCanal }) {
  const cor = linha.lucro < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400';
  const itens = [
    { nome: 'Faturamento', valor: formatarMoeda(linha.faturamento), detalhe: `${formatarNumero(linha.quantidadeVendida)} unid.` },
    { nome: linha.id ? 'Fica com o canal' : 'Taxas e variáveis', valor: formatarMoeda(linha.id ? linha.taxasCanal : linha.custosVariaveis) },
    { nome: linha.lucro < 0 ? 'Prejuízo' : 'Lucro', valor: formatarMoeda(linha.lucro), cor },
    { nome: 'Margem', valor: formatarPercentual(linha.margemPercentual), cor },
  ];
  return (
    <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
      {itens.map(item => (
        <div key={item.nome}>
          <dt className="text-xs text-stone-600 dark:text-stone-300">{item.nome}</dt>
          <dd className={`font-bold tabular-nums ${item.cor ?? 'text-stone-950 dark:text-stone-50'}`}>{item.valor}</dd>
          {item.detalhe && <dd className="text-xs text-stone-600 dark:text-stone-300">{item.detalhe}</dd>}
        </div>
      ))}
    </dl>
  );
}

export default function CanaisPage() {
  const { canais, config, loading, salvar, remover, podeEditar } = useCanais();
  const { custos: custosFixos } = useCustosFixos();
  const { custos: custosVariaveis } = useCustosVariaveis();
  const { funcionarios } = useFuncionarios(config);
  const { produtos, editar } = useProdutos(custosVariaveis, custosFixos, funcionarios, config);
  const [editando, setEditando] = useState<CanalEmpresa | null>(null);
  const [precos, setPrecos] = useState<CanalEmpresa | null>(null);
  const [excluindo, setExcluindo] = useState<CanalEmpresa | null>(null);

  const calcularResumo = useCallback(
    (lista: ProdutoServico[]) => calcularResumoFinanceiro(lista, custosVariaveis, custosFixos, funcionarios, config),
    [custosVariaveis, custosFixos, funcionarios, config],
  );

  if (loading) return <Layout><Card className="h-64 animate-pulse" /></Layout>;

  const resumo = calcularResumo(produtos);
  const semCanal = resumo.canais.find(c => c.id === null);
  const temProdutos = produtos.some(p => p.ativo);
  const sugestoes = SUGESTOES.filter(s => !canais.some(c => c.nome.toLocaleLowerCase('pt-BR') === s.nome.toLocaleLowerCase('pt-BR')));

  const abrirNovo = (sugestao?: typeof SUGESTOES[number]) => setEditando({
    id: gerarId(), nome: sugestao?.nome ?? '',
    comissao: sugestao?.aplicativo ? config.taxaDeliveryPadrao : 0,
    taxaPagamento: config.taxaCartaoPadrao,
    outrasTaxas: 0, taxaFixa: 0, entrega: 0, outrosCustos: 0,
    usaEmbalagem: sugestao?.embalagem ?? true,
  });

  const botoesSugestao = podeEditar && sugestoes.length > 0 && (
    <div className="flex flex-wrap gap-2">
      {sugestoes.map(sugestao => (
        <Button key={sugestao.nome} variant="outline" onClick={() => abrirNovo(sugestao)}>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />{sugestao.nome}
        </Button>
      ))}
    </div>
  );

  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-950 dark:text-stone-50"><Store className="h-6 w-6 text-teal-600" aria-hidden="true" />Canais de Venda</h1>
            <p className="mt-1 text-stone-600 dark:text-stone-300">Veja quanto sobra de verdade em cada lugar onde você vende.</p>
          </div>
          {podeEditar && canais.length > 0 && <Button onClick={() => abrirNovo()}><Plus className="mr-2 h-4 w-4" aria-hidden="true" />Novo canal</Button>}
        </div>

        {canais.length === 0 ? (
          <Card className="space-y-4">
            <div>
              <h2 className="font-semibold text-stone-950 dark:text-stone-50">Por onde você vende?</h2>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
                {podeEditar
                  ? 'Escolha um canal e confira as taxas. Depois informe o preço e a quantidade vendida de cada produto nele.'
                  : 'Nenhum canal cadastrado. Peça ao gestor da empresa para cadastrar.'}
              </p>
            </div>
            {botoesSugestao}
            {podeEditar && <Button variant="ghost" onClick={() => abrirNovo()}>Outro canal</Button>}
          </Card>
        ) : (
          <>
            {!temProdutos && (
              <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
                Cadastre os produtos em <Link href="/produtos" className="font-semibold underline">Produtos e Serviços</Link> para informar preços e vendas por canal.
              </p>
            )}
            <ul className="space-y-4">
              {canais.map(canal => {
                const linha = resumo.canais.find(c => c.id === canal.id)!;
                return (
                  <li key={canal.id}>
                    <Card>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h2 className="text-lg font-semibold text-stone-950 dark:text-stone-50">{canal.nome}</h2>
                          <Taxas canal={canal} />
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <Button disabled={!temProdutos} onClick={() => setPrecos(canal)} aria-label={`Preços e vendas de ${canal.nome}`}><Tags className="mr-2 h-4 w-4" aria-hidden="true" />Preços e vendas</Button>
                          {podeEditar && <>
                            <Button variant="outline" onClick={() => setEditando(canal)} aria-label={`Editar taxas de ${canal.nome}`} title="Editar taxas"><Pencil className="h-4 w-4" aria-hidden="true" /></Button>
                            <Button variant="outline" onClick={() => setExcluindo(canal)} aria-label={`Excluir ${canal.nome}`} title="Excluir"><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>
                          </>}
                        </div>
                      </div>
                      {linha.quantidadeVendida > 0
                        ? <Resultado linha={linha} />
                        : <p className="mt-4 text-sm text-stone-600 dark:text-stone-300">Informe as vendas do mês em &quot;Preços e vendas&quot; para ver o lucro deste canal.</p>}
                    </Card>
                  </li>
                );
              })}
              {semCanal && semCanal.quantidadeVendida > 0 && (
                <li>
                  <Card className="border-dashed">
                    <h2 className="text-lg font-semibold text-stone-950 dark:text-stone-50">Sem canal</h2>
                    <p className="mt-0.5 text-sm text-stone-600 dark:text-stone-300">Vendas do mês que você ainda não dividiu. Usam o preço normal e as taxas cadastradas em cada produto.</p>
                    <Resultado linha={semCanal} />
                  </Card>
                </li>
              )}
            </ul>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              A soma dá o resultado da empresa: <strong className="tabular-nums text-stone-950 dark:text-stone-50">{formatarMoeda(resumo.resultadoOperacional)}</strong>. Custos fixos e folha são divididos conforme o faturamento de cada canal.
            </p>
            {botoesSugestao}
          </>
        )}
      </div>

      {editando && (
        <CanalForm
          canal={editando}
          novo={!canais.some(c => c.id === editando.id)}
          nomesUsados={canais.filter(c => c.id !== editando.id).map(c => c.nome)}
          onSalvar={canal => { salvar(canal); setEditando(null); }}
          onClose={() => setEditando(null)}
        />
      )}
      {precos && (
        <PrecosCanal
          canal={precos}
          canais={canais}
          produtos={produtos}
          custosVariaveis={custosVariaveis}
          calcularResumo={calcularResumo}
          onSalvar={alterados => {
            alterados.forEach(({ id, vendasPorCanal, quantidadeVendidaMes }) => editar(id, { vendasPorCanal, quantidadeVendidaMes }));
            setPrecos(null);
          }}
          onClose={() => setPrecos(null)}
        />
      )}
      <ConfirmDialog
        isOpen={!!excluindo}
        onClose={() => setExcluindo(null)}
        onConfirm={() => { if (excluindo) remover(excluindo.id); setExcluindo(null); }}
        title={`Excluir ${excluindo?.nome ?? ''}?`}
        message="As taxas e os preços deste canal deixam de valer. As vendas continuam no total do mês, como vendas sem canal, com o preço normal."
        confirmText="Excluir canal"
        variant="danger"
      />
    </Layout>
  );
}
