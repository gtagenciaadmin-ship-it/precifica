import { describe, it, expect } from 'vitest';
import {
  calcularCMVIngredientes,
  calcularCMVProduto,
  calcularResumoFinanceiro,
  gerarRelatorioLucratividadeProduto,
  calcularPontoEquilibrio,
} from './calculos';
import type { CustoFixo, CustoVariavel, Configuracoes, ProdutoServico, Ingrediente } from '@/types';

const config: Configuracoes = {
  moeda: 'BRL',
  impostosPadrao: 0,
  taxaCartaoPadrao: 0,
  taxaPixPadrao: 0,
  taxaDeliveryPadrao: 0,
  encargosTrabalhistasPadrao: 0,
  tema: 'light',
  arredondamentoPsicologico: false,
};

const ing = (quantidade: number, custoUnitario: number, perda = 0): Ingrediente => ({
  id: `i-${quantidade}-${custoUnitario}`,
  nome: 'x',
  quantidade,
  unidade: 'kg',
  custoUnitario,
  perdaPercentual: perda,
  custoTotal: 0,
});

const produto = (over: Partial<ProdutoServico>): ProdutoServico => ({
  id: 'p1',
  nome: 'Hambúrguer',
  categoria: 'produto',
  custoDireto: 0,
  ingredientes: [],
  custosVariaveisIds: [],
  precoVendaAtual: 0,
  margemLucroDesejada: 0,
  quantidadeVendidaMes: 0,
  canaisVenda: [],
  ativo: true,
  createdAt: '',
  updatedAt: '',
  ...over,
});

const fixo = (valor: number): CustoFixo => ({
  id: `f-${valor}`,
  nome: 'Aluguel',
  valor,
  categoria: 'outros' as CustoFixo['categoria'],
  dataVencimento: 10,
  ativo: true,
  createdAt: '',
  updatedAt: '',
});

describe('CMV pela ficha técnica', () => {
  it('soma quantidade × custo unitário e aplica a perda', () => {
    // 0,2 kg × R$ 30 = 6,00 ; 0,1 kg × R$ 50 com 10% de perda = 5,50
    expect(calcularCMVIngredientes([ing(0.2, 30), ing(0.1, 50, 10)])).toBeCloseTo(11.5, 6);
  });

  it('usa a ficha quando existe e o custo direto salvo quando não existe', () => {
    expect(calcularCMVProduto(produto({ ingredientes: [ing(1, 10)], custoDireto: 99 }))).toBe(10);
    expect(calcularCMVProduto(produto({ custoDireto: 7 }))).toBe(7);
  });
});

describe('resumo financeiro (camada central)', () => {
  it('caso com valores conhecidos: faturamento, CMV, margem, rateio e resultado', () => {
    // A: 100 un × R$ 20 = 2000 ; CMV 100 × 8 = 800 ; sem variáveis → margem 1200
    // B: 50 un × R$ 40 = 2000 ; CMV 50 × 10 = 500 ; margem 1500
    // Faturamento 4000 ; margem de contribuição 2700 ; custos fixos 1000 → resultado 1700
    const produtos = [
      produto({ id: 'a', precoVendaAtual: 20, quantidadeVendidaMes: 100, ingredientes: [ing(1, 8)] }),
      produto({ id: 'b', precoVendaAtual: 40, quantidadeVendidaMes: 50, ingredientes: [ing(1, 10)] }),
    ];
    const r = calcularResumoFinanceiro(produtos, [], [fixo(1000)], [], config);

    expect(r.faturamentoBruto).toBe(4000);
    expect(r.cmv).toBe(1300);
    expect(r.margemContribuicao).toBe(2700);
    expect(r.custosOperacionais).toBe(1000);
    expect(r.resultadoOperacional).toBe(1700);
    expect(r.margemPercentual).toBeCloseTo(42.5, 6);
    expect(r.custosNaoAlocados).toBeCloseTo(0, 6);
  });

  it('o CMV entra no lucro (regressão do Dashboard, que antes não descontava)', () => {
    const produtos = [produto({ precoVendaAtual: 10, quantidadeVendidaMes: 10, ingredientes: [ing(1, 4)] })];
    const r = calcularResumoFinanceiro(produtos, [], [], [], config);
    expect(r.resultadoOperacional).toBe(60);
  });

  it('o rateio por produto soma exatamente os custos operacionais (sem duplicar nem perder)', () => {
    const produtos = [
      produto({ id: 'a', precoVendaAtual: 10, quantidadeVendidaMes: 30 }),
      produto({ id: 'b', precoVendaAtual: 5, quantidadeVendidaMes: 70 }),
    ];
    const r = calcularResumoFinanceiro(produtos, [], [fixo(1000)], [], config);
    const somaRateio = r.produtos.reduce((s, p) => s + p.rateioOperacional, 0);
    expect(somaRateio).toBeCloseTo(1000, 6);
    // Faturamento: a = 300, b = 350 → a recebe 300/650 dos 1000
    expect(r.produtos.find(p => p.id === 'a')!.rateioOperacional).toBeCloseTo((1000 * 300) / 650, 6);
    expect(r.custosNaoAlocados).toBeCloseTo(0, 6);
  });

  it('sem vendas no mês: custos operacionais continuam no resultado e aparecem como não alocados', () => {
    const produtos = [produto({ precoVendaAtual: 10, quantidadeVendidaMes: 0 })];
    const r = calcularResumoFinanceiro(produtos, [], [fixo(500)], [], config);
    expect(r.faturamentoBruto).toBe(0);
    expect(r.resultadoOperacional).toBe(-500);
    expect(r.custosNaoAlocados).toBe(500);
    expect(r.margemPercentual).toBe(0);
  });

  it('produtos inativos não entram em nenhum indicador', () => {
    const produtos = [produto({ ativo: false, precoVendaAtual: 10, quantidadeVendidaMes: 10 })];
    const r = calcularResumoFinanceiro(produtos, [], [], [], config);
    expect(r.faturamentoBruto).toBe(0);
    expect(r.produtos).toHaveLength(0);
  });

  it('custos variáveis por percentual são descontados uma única vez', () => {
    const cv: CustoVariavel = {
      id: 'cv1', nome: 'Cartão', valor: 10, categoria: 'taxa_cartao' as CustoVariavel['categoria'],
      tipoCalculo: 'percentual_preco', ativo: true, createdAt: '', updatedAt: '',
    };
    const produtos = [produto({ precoVendaAtual: 100, quantidadeVendidaMes: 10, custosVariaveisIds: ['cv1'] })];
    const r = calcularResumoFinanceiro(produtos, [cv], [], [], config);
    expect(r.custosVariaveis).toBeCloseTo(100, 6); // 10% de 100 × 10 vendas
    expect(r.margemContribuicao).toBeCloseTo(900, 6);
  });
});

describe('relatório de lucratividade usa a mesma base do resumo', () => {
  it('lucro por produto bate com o resultado da camada central', () => {
    const produtos = [
      produto({ id: 'a', precoVendaAtual: 20, quantidadeVendidaMes: 100, ingredientes: [ing(1, 8)] }),
      produto({ id: 'b', precoVendaAtual: 40, quantidadeVendidaMes: 50, ingredientes: [ing(1, 10)] }),
    ];
    const resumo = calcularResumoFinanceiro(produtos, [], [fixo(1000)], [], config);
    const rel = gerarRelatorioLucratividadeProduto(produtos, [], [fixo(1000)], [], config);
    const somaLucros = rel.reduce((s, r) => s + r.lucro, 0);
    expect(somaLucros).toBeCloseTo(resumo.resultadoOperacional, 6);
  });
});

describe('ponto de equilíbrio usa a mesma margem de contribuição (inclui CMV)', () => {
  const empresa = { metaFaturamentoMensal: 0, margemLucroDesejada: 0 } as never;

  it('margem por unidade desconta CMV e custos variáveis', () => {
    // Preço 20, CMV 8, sem variáveis → margem de contribuição 12 por unidade (60%)
    const produtos = [produto({ precoVendaAtual: 20, quantidadeVendidaMes: 100, ingredientes: [ing(1, 8)] })];
    const r = calcularPontoEquilibrio(empresa, [fixo(600)], [], produtos, [], config);
    expect(r.margemContribuicao).toBeCloseTo(12, 6);
    expect(r.pontoEquilibrioUnidades).toBeCloseTo(50, 6); // 600 ÷ 12
    expect(r.pontoEquilibrioReais).toBeCloseTo(1000, 6);   // 50 × 20
  });

  it('o lucro atual do ponto de equilíbrio bate com o resultado da camada central', () => {
    const produtos = [
      produto({ id: 'a', precoVendaAtual: 20, quantidadeVendidaMes: 100, ingredientes: [ing(1, 8)] }),
      produto({ id: 'b', precoVendaAtual: 40, quantidadeVendidaMes: 50, ingredientes: [ing(1, 10)] }),
    ];
    const resumo = calcularResumoFinanceiro(produtos, [], [fixo(1000)], [], config);
    const pe = calcularPontoEquilibrio(empresa, [fixo(1000)], [], produtos, [], config);
    // 150 unidades × margem por unidade − custos fixos = resultado da empresa
    const unidades = 150;
    expect(pe.margemContribuicao * unidades - pe.custosFixosTotais).toBeCloseTo(resumo.resultadoOperacional, 6);
  });
});
