import { describe, expect, it } from 'vitest';
import type { Configuracoes, Insumo, ProdutoServico } from '@/types';
import { gerarAlertas } from './alertas';
import { calcularCMVProduto, calcularResumoFinanceiro } from './calculos';
import { calcularCompra, embalagensDaCompra, insumoPeloNome, unidadeParaInsumo, formatarQuantidade, insumosEmFalta, produtosComNovoCusto, situacaoEstoque, type SaldoEstoque } from './estoque';

const insumo = (dados: Partial<Insumo> = {}): Insumo => ({
  id: 'q', nome: 'Queijo', categoria: 'laticinio', unidadeCompra: 'kg', precoCompra: 40, quantidadeEmbalagem: 1,
  unidadeBase: 'g', estoqueMinimo: 2000, ativo: true, createdAt: '', updatedAt: '', ...dados,
});
const saldo = (dados: Partial<SaldoEstoque> = {}): SaldoEstoque => ({
  insumo_id: 'q', unidade: 'g', saldo: 5000, ultima_compra: null, ultimo_custo: null, custo_anterior: null, ...dados,
});
const linha = (insumoId: string | undefined, unidade: string, quantidade: number, custoUnitario: number) => ({
  id: `${insumoId}${unidade}`, nome: 'x', insumoId, unidade, quantidade, custoUnitario, perdaPercentual: 10, custoTotal: 0,
});
const produto = (ingredientes: ProdutoServico['ingredientes']): ProdutoServico => ({
  id: 'p', nome: 'Pizza', categoria: 'produto', custoDireto: 0, ingredientes, custosVariaveisIds: [], precoVendaAtual: 50,
  margemLucroDesejada: 0, quantidadeVendidaMes: 10, canaisVenda: [], ativo: true, createdAt: '', updatedAt: '',
});

describe('estoque', () => {
  it('classifica a situação e ignora saldo de unidade antiga', () => {
    expect(situacaoEstoque(insumo(), saldo())).toBe('normal');
    expect(situacaoEstoque(insumo(), saldo({ saldo: 2000 }))).toBe('baixo');
    expect(situacaoEstoque(insumo({ estoqueMinimo: undefined }), saldo({ saldo: 0 }))).toBe('acabou');
    expect(insumosEmFalta([insumo({ unidadeBase: 'un' }), insumo({ ativo: false })], [saldo({ saldo: 0 })])).toEqual([]);
  });

  it('mostra kg, litro e unidade', () => {
    expect([formatarQuantidade(2500, 'g'), formatarQuantidade(500, 'ml'), formatarQuantidade(1200, 'un')]).toEqual(['2,5 kg', '0,5 l', '1.200 un']);
  });

  it('calcula entrada e preço por embalagem', () => {
    expect(calcularCompra(insumo(), 3.5, 175)).toEqual({ quantidade: 3500, precoCompra: 50, variacao: 25 });
    expect(calcularCompra(insumo({ unidadeCompra: 'cx', unidadeBase: 'un', unidadesPorEmbalagem: 20 }), 2, 80).quantidade).toBe(40);
  });

  it('leva o custo novo à ficha, convertendo a unidade, sem tocar em preço nem em outros ingredientes', () => {
    const original = produto([linha('q', 'g', 100, 0.04), linha('q', 'kg', 0.1, 40), linha('q', 'un', 1, 9), linha(undefined, 'g', 1, 7)]);
    const [novo] = produtosComNovoCusto([original], insumo({ precoCompra: 50 }));
    expect(novo.ingredientes!.map(i => i.custoUnitario)).toEqual([0.05, 50, 9, 7]);
    expect(novo.ingredientes![0].custoTotal).toBeCloseTo(5.5);
    expect(novo.custoDireto).toBeCloseTo(calcularCMVProduto(novo));
    expect(novo.precoVendaAtual).toBe(50);
    expect(produtosComNovoCusto([original], insumo())).toEqual([]);
  });

  it('converte o que a Operação informou em embalagens do insumo', () => {
    const cx = insumo({ unidadeCompra: 'cx', unidadeBase: 'un', unidadesPorEmbalagem: 20 });
    expect([embalagensDaCompra(insumo(), 3, 'kg'), embalagensDaCompra(insumo(), 500, 'g'), embalagensDaCompra(cx, 2, 'cx'), embalagensDaCompra(cx, 5, 'un')]).toEqual([3, 0.5, 2, 0.25]);
    // Sem conversão segura, fica para a pessoa: un para kg, kg para un e fração que não fecha.
    expect([embalagensDaCompra(insumo(), 5, 'un'), embalagensDaCompra(cx, 1, 'kg'), embalagensDaCompra(insumo({ ...cx, unidadesPorEmbalagem: 12 }), 5, 'un')]).toEqual([0, 0, 0]);
    expect(insumoPeloNome([insumo({ nome: 'Muçarela' })], ' mucarela ')?.id).toBe('q');
    expect(unidadeParaInsumo('KG')).toEqual({ unidadeCompra: 'kg', unidadeBase: 'g' });
  });

  it('alerta estoque baixo e custo desatualizado', () => {
    const p = [produto([linha('q', 'g', 100, 0.04)])];
    const ids = (s: SaldoEstoque[]) => gerarAlertas(calcularResumoFinanceiro(p, [], [], [], {} as Configuracoes), p, [], 0, { insumos: [insumo()], saldos: s })
      .map(a => a.id).filter(id => ['estoque-baixo', 'custo-antigo'].includes(id));
    expect(ids([])).toEqual([]);
    expect(ids([saldo({ saldo: 100, ultimo_custo: 0.05 })])).toEqual(['estoque-baixo', 'custo-antigo']);
    expect(ids([saldo({ ultimo_custo: 0.04 })])).toEqual([]);
  });
});
