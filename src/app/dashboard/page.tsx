'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, AlertTriangle, ArrowRight, CalendarCheck,  BarChart3, Building2, CheckCircle, CircleDollarSign, FileText, Package, Percent, Plus, Scale, Sparkles, Store, TrendingUp, Trophy, Wallet, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { CustosPorCategoriaChart, EvolucaoMensalChart } from '@/components/charts';
import { SalvarMes } from '@/components/historico/SalvarMes';
import { Layout } from '@/components/layout';
import { Button, Card } from '@/components/ui';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useEmpresa } from '@/hooks/useEmpresa';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { useHistorico } from '@/hooks/useHistorico';
import { useProdutos } from '@/hooks/useProdutos';
import { useEstoque } from '@/hooks/useEstoque';
import { useInsumos } from '@/hooks/useInsumos';
import { gerarAlertas } from '@/lib/alertas';
import {
  calcularPontoEquilibrio, calcularResumoFinanceiro, formatarMoeda, formatarNumero, formatarPercentual, gerarRelatorioCustosCategoria,
} from '@/lib/calculos';
import { chaveMes, mesPendente, nomeMes, somarMeses } from '@/lib/historico';
import { inicializarDadosExemplo } from '@/lib/utils';

const LINK_SECUNDARIO = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-100 dark:hover:bg-stone-800';
const LINK_PRIMARIO = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-700';
const TEXTO_FRACO = 'text-stone-500 dark:text-stone-400';

function Titulo({ icone: Icone, texto, link }: { icone: LucideIcon; texto: string; link?: { href: string; texto: string } }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-base font-semibold text-stone-950 dark:text-stone-50">
        <Icone className="h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden="true" />
        {texto}
      </h2>
      {link && (
        <Link href={link.href} className="-my-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
          {link.texto}<ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

const TONS = {
  roxo: { card: 'from-violet-500/20 border-violet-500/30', icone: 'bg-violet-600' },
  azul: { card: 'from-sky-500/20 border-sky-500/30', icone: 'bg-sky-700' },
  rosa: { card: 'from-teal-500/20 border-teal-500/30', icone: 'bg-teal-600' },
  ambar: { card: 'from-amber-500/20 border-amber-500/30', icone: 'bg-amber-700' },
};

function Indicador({ titulo, valor, detalhe, comparacao, icone: Icone, tom, negativo }: {
  titulo: string; valor: string; detalhe: string; comparacao?: string; icone: LucideIcon; tom: keyof typeof TONS; negativo?: boolean;
}) {
  return (
    <div className={`rounded-2xl border bg-white bg-gradient-to-br to-transparent p-4 dark:bg-stone-900 ${TONS[tom].card}`}>
      <div className="flex items-center gap-2.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${TONS[tom].icone}`}>
          <Icone className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <p className="text-sm font-medium leading-tight text-stone-600 dark:text-stone-300">{titulo}</p>
      </div>
      <p className={`mt-3 whitespace-nowrap text-[clamp(1rem,4.6vw,1.5rem)] font-bold leading-tight tracking-tight lg:text-[clamp(1.1rem,1.9vw,1.6rem)] ${negativo ? 'text-red-600 dark:text-red-400' : 'text-stone-950 dark:text-stone-50'}`}>{valor}</p>
      <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">{detalhe}</p>
      {comparacao && <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-300">{comparacao}</p>}
    </div>
  );
}

function Barra({ percentual, cor = 'bg-teal-500' }: { percentual: number; cor?: string }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
      <div className={`h-full rounded-full ${cor}`} style={{ width: `${Math.max(0, Math.min(100, percentual))}%` }} />
    </div>
  );
}

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const { config } = useConfiguracoes();
  const { empresa, loading: loadingEmpresa } = useEmpresa();
  const { custos: custosFixos, loading: loadingCustosFixos } = useCustosFixos();
  const { funcionarios, loading: loadingFuncionarios } = useFuncionarios(config);
  const { custos: custosVariaveis, loading: loadingCustosVariaveis } = useCustosVariaveis();
  const { produtos, loading: loadingProdutos } = useProdutos(custosVariaveis, custosFixos, funcionarios, config);
  const historico = useHistorico();
  const { insumos } = useInsumos();
  const estoque = useEstoque();
  const [salvandoMes, setSalvandoMes] = useState(false);
  const [hoje] = useState(() => new Date());

  if (loadingEmpresa || loadingCustosFixos || loadingFuncionarios || loadingCustosVariaveis || loadingProdutos) {
    return (
      <Layout>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Carregando">
          {[...Array(4)].map((_, i) => <Card key={i} className="h-32 animate-pulse" />)}
        </div>
      </Layout>
    );
  }

  if (!empresa) {
    return (
      <Layout>
        <div className="mx-auto max-w-2xl py-8 sm:py-14">
          <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium uppercase tracking-wide text-teal-700 dark:bg-teal-500/10 dark:text-teal-400">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Bem-vindo ao Precifica
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-stone-950 dark:text-stone-50 sm:text-3xl">
            Vamos começar do zero
          </h1>
          <p className="mt-2 text-stone-600 dark:text-stone-400">
            Seu app ainda não tem dados. Cadastre sua empresa para liberar o painel e os cálculos de preço.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { href: '/empresa', titulo: 'Sua empresa', texto: 'Nome, regime e metas.', icone: Building2 },
              { href: '/custos-fixos', titulo: 'Custos', texto: 'Aluguel, folha e taxas.', icone: Wallet },
              { href: '/produtos', titulo: 'Produtos', texto: 'Preço e vendas do mês.', icone: Package },
            ].map((passo, indice) => (
              <Link
                key={passo.href}
                href={passo.href}
                className="group rounded-xl border border-stone-200 bg-white p-4 transition-colors hover:border-teal-300 dark:border-stone-700 dark:bg-stone-800"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-600 dark:bg-stone-700 dark:text-stone-300">
                    <passo.icone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-medium text-stone-400">Passo {indice + 1}</span>
                </div>
                <p className="mt-3 font-medium text-stone-950 dark:text-stone-50">{passo.titulo}</p>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{passo.texto}</p>
              </Link>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/empresa"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 touch-manipulation"
            >
              Cadastrar minha empresa
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                inicializarDadosExemplo();
              }}
              className="min-h-[48px] touch-manipulation"
            >
              Quero ver com dados de exemplo
            </Button>
          </div>
          <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
            Os dados de exemplo podem ser apagados depois em Configurações → Limpar todos os dados.
          </p>
        </div>
      </Layout>
    );
  }

  // Os indicadores vêm da camada central, a mesma dos Relatórios. Fórmulas em docs/regras-financeiras.md.
  const resumo = calcularResumoFinanceiro(produtos, custosVariaveis, custosFixos, funcionarios, config);
  const equilibrio = calcularPontoEquilibrio(empresa, custosFixos, funcionarios, produtos, custosVariaveis, config);
  const custosPorCategoria = gerarRelatorioCustosCategoria(custosFixos, funcionarios, config);

  const faturamento = resumo.faturamentoBruto;
  const custosTotais = resumo.cmv + resumo.custosVariaveis + resumo.custosOperacionais;
  const lucro = resumo.resultadoOperacional;
  const doFaturamento = (valor: number) => (faturamento > 0 ? (valor / faturamento) * 100 : 0);
  const metaLucro = empresa.metaFaturamentoMensal * (empresa.margemLucroDesejada / 100);

  const alertas = gerarAlertas(resumo, produtos, custosFixos, equilibrio.pontoEquilibrioReais, { insumos, saldos: estoque.saldos });
  const pendente = historico.status === 'pronto' && faturamento > 0 ? mesPendente(historico.meses, produtos.map(p => p.createdAt), hoje) : null;

  // Só compara quando o mês anterior foi salvo e tem base para o percentual.
  const mesAnterior = historico.meses.find(item => item.mes === somarMeses(chaveMes(hoje), -1));
  const sinal = (valor: number) => (valor > 0 ? '+' : '');
  const comparar = (agora: number, antes?: number) => {
    if (!mesAnterior || !antes || antes <= 0) return undefined;
    const variacao = ((agora - antes) / antes) * 100;
    return `${sinal(variacao)}${formatarPercentual(variacao)} vs. ${nomeMes(mesAnterior.mes, 'curto')}`;
  };
  const compararValor = (diferenca: string | undefined) => (mesAnterior ? `${diferenca} vs. ${nomeMes(mesAnterior.mes, 'curto')}` : undefined);

  const destinos = [
    { nome: 'Ingredientes e custo direto', valor: resumo.cmv },
    { nome: 'Custos variáveis e taxas', valor: resumo.custosVariaveis },
    { nome: 'Custos fixos', valor: resumo.custosFixos },
    { nome: 'Folha de pagamento', valor: resumo.folha },
  ];
  const porLucro = [...resumo.produtos].filter(p => p.faturamento > 0).sort((a, b) => b.lucro - a.lucro);
  const maisLucrativos = porLucro.filter(p => p.lucro > 0).slice(0, 5);

  // Sem margem de contribuição não existe volume de vendas que pague os custos.
  const temEquilibrio = resumo.margemContribuicao > 0;
  const atingido = !temEquilibrio ? 0 : equilibrio.pontoEquilibrioReais > 0 ? (faturamento / equilibrio.pontoEquilibrioReais) * 100 : 100;
  const falta = equilibrio.pontoEquilibrioReais - faturamento;

  const nome = (profile?.full_name || user?.user_metadata?.full_name || '').trim().split(' ')[0];

  return (
    <Layout>
      <div className="space-y-4 lg:space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-950 dark:text-stone-50 sm:text-3xl">Olá{nome && `, ${nome}`}!</h1>
            <p className={`mt-1 text-sm ${TEXTO_FRACO}`}>Resumo de um mês de {empresa.nome}, com base nos seus cadastros.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Link href="/relatorios" className={LINK_SECUNDARIO}><FileText className="h-4 w-4" aria-hidden="true" />Relatórios</Link>
            <Link href="/produtos" className={LINK_PRIMARIO}><Plus className="h-4 w-4" aria-hidden="true" />Produtos</Link>
          </div>
        </div>

        <section aria-label="Indicadores principais" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <Indicador titulo="Faturamento" comparacao={comparar(faturamento, mesAnterior?.faturamento)} valor={formatarMoeda(faturamento)} icone={TrendingUp} tom="roxo"
            detalhe={empresa.metaFaturamentoMensal > 0 ? `${formatarPercentual((faturamento / empresa.metaFaturamentoMensal) * 100)} da meta` : 'Sem meta cadastrada'} />
          <Indicador titulo="Custos totais" comparacao={comparar(custosTotais, mesAnterior?.custosTotais)} valor={formatarMoeda(custosTotais)} icone={Wallet} tom="azul"
            detalhe={faturamento > 0 ? `${formatarPercentual(doFaturamento(custosTotais))} do faturamento` : 'Sem vendas informadas'} />
          <Indicador titulo="Lucro líquido estimado" comparacao={mesAnterior && compararValor(`${sinal(lucro - mesAnterior.lucro)}${formatarMoeda(lucro - mesAnterior.lucro)}`)} valor={formatarMoeda(lucro)} icone={CircleDollarSign} tom="rosa" negativo={lucro < 0}
            detalhe={metaLucro > 0 ? `Meta: ${formatarMoeda(metaLucro)}` : 'Sem meta cadastrada'} />
          <Indicador titulo="Margem de lucro" comparacao={mesAnterior && faturamento > 0 && mesAnterior.faturamento > 0 ? compararValor(`${sinal(resumo.margemPercentual - mesAnterior.margem)}${formatarPercentual(resumo.margemPercentual - mesAnterior.margem).replace('%', ' pontos')}`) : undefined} valor={faturamento > 0 ? formatarPercentual(resumo.margemPercentual) : '—'} icone={Percent} tom="ambar" negativo={lucro < 0}
            detalhe={`Meta: ${formatarPercentual(empresa.margemLucroDesejada)}`} />
        </section>

        {historico.status !== 'sem_acesso' && (
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2.5 text-base font-semibold text-stone-950 dark:text-stone-50">
                <TrendingUp className="h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                Evolução mensal
              </h2>
              {historico.status === 'pronto' && faturamento > 0 && (
                <Button variant="outline" onClick={() => setSalvandoMes(true)}><CalendarCheck className="mr-2 h-4 w-4" aria-hidden="true" />Salvar mês</Button>
              )}
            </div>
            {pendente && (
              <p className="mb-4 flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                O resultado de {nomeMes(pendente)} ainda não foi salvo. Salve antes de trocar as quantidades vendidas para o mês novo.
              </p>
            )}
            {historico.status === 'erro' ? (
              <p className={`text-sm ${TEXTO_FRACO}`}>Não foi possível carregar o histórico. Atualize a página para tentar de novo.</p>
            ) : historico.status === 'carregando' ? (
              <div className="h-24 animate-pulse rounded-xl bg-stone-100 dark:bg-stone-800" role="status" aria-label="Carregando o histórico" />
            ) : historico.meses.length ? (
              <EvolucaoMensalChart meses={historico.meses} />
            ) : (
              <p className={`text-sm ${TEXTO_FRACO}`}>{faturamento > 0
                ? 'No fim de cada mês, confira as quantidades vendidas e clique em "Salvar mês". O gráfico começa com o primeiro mês salvo.'
                : 'Informe o preço e a quantidade vendida dos produtos para salvar o resultado do mês.'}</p>
            )}
          </Card>
        )}
        {salvandoMes && <SalvarMes resumo={resumo} meses={historico.meses} salvar={historico.salvar} onClose={() => setSalvandoMes(false)} />}

        <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
          <Card className="lg:col-span-2">
            <Titulo icone={BarChart3} texto="Para onde vai o faturamento" />
            <ul className="space-y-4">
              {destinos.map(item => (
                <li key={item.nome}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-stone-700 dark:text-stone-200">{item.nome}</span>
                    <span className="whitespace-nowrap font-semibold tabular-nums text-stone-950 dark:text-stone-50">
                      {formatarMoeda(item.valor)}
                      {faturamento > 0 && <span className={`ml-2 inline-block w-14 text-right font-normal ${TEXTO_FRACO}`}>{formatarPercentual(doFaturamento(item.valor))}</span>}
                    </span>
                  </div>
                  <Barra percentual={doFaturamento(item.valor)} cor="bg-violet-500" />
                </li>
              ))}
            </ul>
            <div className={`mt-5 flex items-center justify-between gap-3 rounded-xl p-3 text-sm font-semibold ${lucro >= 0 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-red-500/10 text-red-700 dark:text-red-400'}`}>
              <span className="flex items-center gap-2">
                {lucro >= 0 ? <CheckCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />}
                {lucro >= 0 ? 'Sobra como lucro' : 'Falta para pagar tudo'}
              </span>
              <span className="tabular-nums">{formatarMoeda(Math.abs(lucro))}</span>
            </div>
          </Card>

          <Card>
            <Titulo icone={Scale} texto="Ponto de equilíbrio" link={{ href: '/ponto-equilibrio', texto: 'Ver' }} />
            {temEquilibrio ? (
              <>
                <div className="flex items-center gap-5">
                  <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0" role="img" aria-label={`${formatarPercentual(atingido)} do ponto de equilíbrio atingido`}>
                    <circle cx="50" cy="50" r="42" fill="none" strokeWidth="10" className="stroke-stone-200 dark:stroke-stone-800" />
                    <circle cx="50" cy="50" r="42" fill="none" strokeWidth="10" pathLength="100" strokeLinecap="round" transform="rotate(-90 50 50)"
                      strokeDasharray={`${Math.min(100, atingido)} 100`} className={atingido >= 100 ? 'stroke-emerald-500' : 'stroke-amber-500'} />
                    <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="fill-stone-950 text-[19px] font-bold dark:fill-stone-50">{Math.floor(atingido)}%</text>
                  </svg>
                  <dl className="min-w-0 space-y-3 text-sm">
                    <div>
                      <dt className={TEXTO_FRACO}>Vendas necessárias</dt>
                      <dd className="text-lg font-bold text-stone-950 dark:text-stone-50">{formatarMoeda(equilibrio.pontoEquilibrioReais)}</dd>
                    </div>
                    <div>
                      <dt className={TEXTO_FRACO}>Equivale a</dt>
                      <dd className="font-semibold text-stone-950 dark:text-stone-50">{formatarNumero(Math.ceil(equilibrio.pontoEquilibrioUnidades))} unid.</dd>
                    </div>
                  </dl>
                </div>
                <p className={`mt-5 flex items-start gap-2 rounded-xl p-3 text-sm ${falta <= 0 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-800 dark:text-amber-300'}`}>
                  {falta <= 0 ? <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
                  {falta <= 0 ? 'Suas vendas pagam todos os custos do mês.' : `Faltam ${formatarMoeda(falta)} em vendas para pagar todos os custos.`}
                </p>
              </>
            ) : (
              <p className={`py-6 text-sm ${TEXTO_FRACO}`}>
                {faturamento > 0
                  ? 'Hoje os produtos não cobrem nem o próprio custo, então vender mais não paga as contas. Reveja preços e custos.'
                  : 'Informe o preço e a quantidade vendida dos produtos para calcular.'}
              </p>
            )}
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
          <Card>
            <Titulo icone={AlertTriangle} texto="Atenção necessária" />
            {alertas.length ? (
              <ul className="-mx-2 -my-1">
                {alertas.map(alerta => (
                  <li key={alerta.id}>
                    <Link href={alerta.href} className="flex min-h-[44px] items-start gap-3 rounded-xl p-2 transition-colors hover:bg-stone-100 dark:hover:bg-stone-800">
                      {alerta.nivel === 'critico'
                        ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-label="Crítico" />
                        : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-label="Atenção" />}
                      <span className="min-w-0 text-sm">
                        <span className="block font-medium text-stone-950 dark:text-stone-50">{alerta.titulo}</span>
                        <span className={`block text-xs ${TEXTO_FRACO}`}>{alerta.detalhe}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400"><CheckCircle className="h-4 w-4 shrink-0" aria-hidden="true" />Nenhum problema encontrado.</p>
            )}
          </Card>

          <Card>
            <Titulo icone={Trophy} texto="Mais lucrativos" link={{ href: '/produtos', texto: 'Ver todos' }} />
            {maisLucrativos.length ? (
              <ul className="space-y-4">
                {maisLucrativos.map(item => (
                  <li key={item.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-stone-700 dark:text-stone-200">{item.nome}</span>
                      <span className="whitespace-nowrap font-semibold tabular-nums text-stone-950 dark:text-stone-50">
                        {formatarMoeda(item.lucro)}<span className={`ml-2 font-normal ${TEXTO_FRACO}`}>{formatarPercentual(item.margemPercentual)}</span>
                      </span>
                    </div>
                    <Barra percentual={(item.lucro / maisLucrativos[0].lucro) * 100} />
                  </li>
                ))}
              </ul>
            ) : <p className={`text-sm ${TEXTO_FRACO}`}>{porLucro.length ? 'Nenhum item dá lucro depois de pagar todos os custos.' : 'Informe preço e quantidade vendida dos produtos.'}</p>}
          </Card>

          <Card>
            <Titulo icone={Wallet} texto="Custos fixos e folha" link={{ href: '/custos-fixos', texto: 'Ver' }} />
            <CustosPorCategoriaChart data={custosPorCategoria.map(c => ({ name: c.categoria, value: c.total }))} />
          </Card>
        </div>

        {resumo.canais.some(c => c.id && c.faturamento > 0) && (
          <Card>
            <Titulo icone={Store} texto="Desempenho por canal" link={{ href: '/canais', texto: 'Ver' }} />
            <ul className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
              {resumo.canais.filter(c => c.faturamento > 0).sort((a, b) => b.faturamento - a.faturamento).map(canal => (
                <li key={canal.id ?? 'sem-canal'}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate text-stone-700 dark:text-stone-200">{canal.nome}</span>
                    <span className="whitespace-nowrap font-semibold tabular-nums text-stone-950 dark:text-stone-50">{formatarMoeda(canal.faturamento)}</span>
                  </div>
                  <Barra percentual={doFaturamento(canal.faturamento)} cor="bg-violet-500" />
                  <p className={`mt-1 text-xs ${canal.lucro < 0 ? 'text-red-600 dark:text-red-400' : TEXTO_FRACO}`}>
                    {canal.lucro < 0 ? 'Prejuízo' : 'Lucro'} de {formatarMoeda(Math.abs(canal.lucro))}, margem de {formatarPercentual(canal.margemPercentual)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {porLucro.length > 0 && (
          <Card>
            <Titulo icone={Package} texto="Resultado por item" />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className={`border-b border-stone-200 text-left text-xs dark:border-stone-700 ${TEXTO_FRACO}`}>
                    <th className="py-2 pr-3 font-medium">Item</th>
                    <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Qtd.</th>
                    <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Faturamento</th>
                    <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Custo total</th>
                    <th className="px-3 py-2 text-right font-medium">Lucro</th>
                    <th className="py-2 pl-3 text-right font-medium">Margem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 tabular-nums dark:divide-stone-700/70">
                  {porLucro.map(item => {
                    const cor = item.lucro >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
                    return (
                      <tr key={item.id} className="text-stone-600 dark:text-stone-300">
                        <td className="py-3 pr-3 font-medium text-stone-950 dark:text-stone-50">{item.nome}</td>
                        <td className="hidden px-3 py-3 text-right sm:table-cell">{formatarNumero(item.quantidadeVendida)}</td>
                        <td className="hidden whitespace-nowrap px-3 py-3 text-right sm:table-cell">{formatarMoeda(item.faturamento)}</td>
                        <td className="hidden whitespace-nowrap px-3 py-3 text-right sm:table-cell">{formatarMoeda(item.faturamento - item.lucro)}</td>
                        <td className={`whitespace-nowrap px-3 py-3 text-right font-semibold ${cor}`}>{formatarMoeda(item.lucro)}</td>
                        <td className={`whitespace-nowrap py-3 pl-3 text-right font-semibold ${cor}`}>{formatarPercentual(item.margemPercentual)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className={`mt-3 text-xs ${TEXTO_FRACO}`}>O custo total inclui a parte de cada item nos custos fixos e na folha, proporcional ao faturamento.</p>
          </Card>
        )}
      </div>
    </Layout>
  );
}
