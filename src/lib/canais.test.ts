import { describe, expect, it } from 'vitest';
import { lerNumero } from '@/components/canais/CampoNumero';
import type { CanalEmpresa, Configuracoes, CustoFixo, CustoVariavel, ProdutoServico } from '@/types';
import { calcularCustoTotalProduto, calcularPontoEquilibrio, calcularPrecoCanal, calcularResumoFinanceiro, gerarRelatorioCanais, gerarRelatorioTaxas } from './calculos';

const canal = (dados: Partial<CanalEmpresa>): CanalEmpresa => ({
  id: 'ifood', nome: 'iFood', comissao: 25, taxaPagamento: 3, outrasTaxas: 0, taxaFixa: 0, entrega: 0, outrosCustos: 0, usaEmbalagem: true, ...dados,
});
const config = (canais?: CanalEmpresa[]): Configuracoes => ({
  moeda: 'BRL', impostosPadrao: 0, taxaCartaoPadrao: 0, taxaPixPadrao: 0, taxaDeliveryPadrao: 0, encargosTrabalhistasPadrao: 0,
  tema: 'dark', arredondamentoPsicologico: false, ...(canais && { canais }),
});
const cv = (id: string, categoria: CustoVariavel['categoria'], valor: number, tipoCalculo: CustoVariavel['tipoCalculo'] = 'percentual_preco'): CustoVariavel =>
  ({ id, nome: id, valor, categoria, tipoCalculo, ativo: true, createdAt: '', updatedAt: '' });
const variaveis = [cv('cartao', 'taxa_maquininha', 4), cv('imposto', 'impostos_venda', 10), cv('emb', 'embalagem', 2, 'fixo_por_venda')];
const fixos = [{ id: 'f', nome: 'Aluguel', valor: 700, categoria: 'aluguel', ativo: true, createdAt: '', updatedAt: '' } as CustoFixo];
const produto = (dados: Partial<ProdutoServico>): ProdutoServico => ({
  id: 'p', nome: 'Pizza', categoria: 'produto', custoDireto: 10, ingredientes: [], custosVariaveisIds: ['cartao', 'imposto', 'emb'],
  precoVendaAtual: 40, margemLucroDesejada: 20, quantidadeVendidaMes: 100, canaisVenda: [], ativo: true, createdAt: '', updatedAt: '', ...dados,
});
const salao = canal({ id: 'salao', nome: 'Salão', comissao: 0, taxaPagamento: 2, usaEmbalagem: false });
const comVendas = produto({ vendasPorCanal: [{ canalId: 'ifood', preco: 50, quantidade: 40 }, { canalId: 'salao', preco: 0, quantidade: 10 }] });
const resumir = (p: ProdutoServico[], canais?: CanalEmpresa[]) => calcularResumoFinanceiro(p, variaveis, fixos, [], config(canais));

describe('canais de venda', () => {
  it('sem canais, o resultado é o de sempre', () => {
    // 4000 - 1000 - (1,60 + 4 + 2) x 100 - 700
    const r = resumir([produto({})]);
    expect(r.resultadoOperacional).toBeCloseTo(1540);
    expect(r.canais).toHaveLength(1);
    // Cadastrar o canal sem informar vendas não muda nada.
    expect(resumir([produto({})], [canal({})]).resultadoOperacional).toBeCloseTo(1540);
  });

  it('caso calculado à mão, sem descontar o cartão duas vezes', () => {
    const r = resumir([comVendas], [canal({}), salao]);
    const [ifood, noSalao, sem] = r.canais;
    // iFood: 40 x 50. Por unidade: 14 do canal + 5 de imposto + 2 de embalagem. O cartão de 4% não entra.
    expect(ifood.faturamento).toBe(2000);
    expect(ifood.taxasCanal).toBeCloseTo(560);
    expect(ifood.custosVariaveis).toBeCloseTo(840);
    expect(ifood.margemContribuicao).toBeCloseTo(760);
    // Salão: 10 x 40 (preço normal), 0,80 do canal + 4 de imposto, sem embalagem.
    expect(noSalao.margemContribuicao).toBeCloseTo(400 - 100 - 48);
    // Sem canal: as outras 50, como antes.
    expect(sem.quantidadeVendida).toBe(50);
    expect(sem.margemContribuicao).toBeCloseTo(50 * (40 - 10 - 7.6));
  });

  it('a soma dos canais é igual ao total da empresa e ao dos produtos', () => {
    const r = resumir([comVendas, produto({ id: 'q', precoVendaAtual: 25 })], [canal({ taxaFixa: 1, entrega: 3 }), salao]);
    const soma = (campo: 'faturamento' | 'cmv' | 'custosVariaveis' | 'rateioOperacional' | 'lucro') => r.canais.reduce((t, c) => t + c[campo], 0);
    expect(soma('faturamento')).toBeCloseTo(r.faturamentoBruto);
    expect(soma('cmv')).toBeCloseTo(r.cmv);
    expect(soma('custosVariaveis')).toBeCloseTo(r.custosVariaveis);
    expect(soma('rateioOperacional')).toBeCloseTo(700);
    expect(soma('lucro')).toBeCloseTo(r.resultadoOperacional);
    expect(r.produtos.reduce((t, p) => t + p.lucro, 0)).toBeCloseTo(r.resultadoOperacional);
  });

  it('se os canais passam do total do mês, vale a soma', () => {
    const r = resumir([{ ...comVendas, quantidadeVendidaMes: 20 }], [canal({}), salao]);
    expect(r.produtos[0].quantidadeVendida).toBe(50);
    expect(r.canais[2].quantidadeVendida).toBe(0);
  });

  it('canal excluído: as vendas voltam para o preço normal', () => {
    expect(resumir([comVendas], []).resultadoOperacional).toBeCloseTo(1540);
  });

  it('entrega do canal substitui o frete do produto', () => {
    const p = produto({ custosVariaveisIds: ['frete'], quantidadeVendidaMes: 1, vendasPorCanal: [{ canalId: 'ifood', preco: 0, quantidade: 1 }] });
    const custo = (entrega: number) => calcularResumoFinanceiro([p], [cv('frete', 'frete', 6, 'fixo_por_venda')], [], [], config([canal({ comissao: 0, taxaPagamento: 0, entrega })])).custosVariaveis;
    expect(custo(0)).toBe(6);
    expect(custo(8)).toBe(8);
  });

  it('o preço para a margem desejada entrega essa margem', () => {
    const c = canal({ taxaFixa: 1 });
    const preco = calcularPrecoCanal(produto({}), variaveis, c, 0.1, 20)!;
    // Custos: 10 + 2 + 1 em reais; 25 + 3 + 10 + 10 em %
    expect(preco).toBeCloseTo(13 / (1 - 0.48 - 0.2));
    expect(preco - 13 - preco * 0.48).toBeCloseTo(preco * 0.2);
    expect(calcularPrecoCanal(produto({}), variaveis, canal({ comissao: 70 }), 0.1, 20)).toBeNull();
  });

  it('taxas, ponto de equilíbrio e custo do produto usam as mesmas vendas', () => {
    const canais = [canal({}), salao];
    const r = resumir([comVendas], canais);
    const taxas = gerarRelatorioTaxas([comVendas], variaveis, canais);
    expect(taxas.find(t => t.tipo === 'Taxas do canal iFood')!.total).toBeCloseTo(560);
    // Tudo menos a embalagem: 90 unidades x R$ 2 (o salão não usa).
    expect(taxas.reduce((t, x) => t + x.total, 0)).toBeCloseTo(r.custosVariaveis - 180);
    const pe = calcularPontoEquilibrio({ metaFaturamentoMensal: 0, margemLucroDesejada: 0 } as never, fixos, [], [comVendas], variaveis, config(canais));
    expect(pe.pontoEquilibrioReais).toBeCloseTo(700 / (r.margemContribuicao / r.faturamentoBruto));
    const unitario = calcularCustoTotalProduto(comVendas, variaveis, fixos, [], config(canais), [comVendas]);
    expect(unitario).toBeCloseTo(10 + 7.6 + 700 * (40 / r.faturamentoBruto));
  });

  it('relatório por canal soma o resultado da empresa, também por produto', () => {
    const canais = [canal({}), salao];
    const lista = [comVendas, produto({ id: 'q', nome: 'Suco', precoVendaAtual: 25 })];
    const r = resumir(lista, canais);
    const rel = gerarRelatorioCanais(r, lista, variaveis, canais);
    expect(rel.produtos.map(l => `${l.canal}/${l.produto}`)).toEqual(['iFood/Pizza', 'Salão/Pizza', 'Sem canal/Pizza', 'Sem canal/Suco']);
    expect(rel.produtos.reduce((t, l) => t + l.lucro, 0)).toBeCloseTo(r.resultadoOperacional);
    rel.canais.forEach(c => expect(rel.produtos.filter(l => l.canal === c.nome).reduce((t, l) => t + l.lucro, 0)).toBeCloseTo(c.lucro));
    // Sem vendas atribuídas a um canal, não há relatório.
    expect(gerarRelatorioCanais(resumir([produto({})], canais), [produto({})], variaveis, canais).canais).toEqual([]);
  });

  it('lê números no formato brasileiro', () => {
    expect(lerNumero('1.234,56')).toBe(1234.56);
    expect(lerNumero('12.5')).toBe(12.5);
    expect(lerNumero('')).toBe(0);
    expect(lerNumero('1.200', true)).toBe(1200);
  });
});
