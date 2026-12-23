import { describe, expect, it } from 'vitest';
import type { Configuracoes, CustoFixo, ProdutoServico } from '@/types';
import { gerarAlertas } from './alertas';
import { calcularResumoFinanceiro } from './calculos';

const produto = (id: string, dados: Partial<ProdutoServico> = {}): ProdutoServico => ({
  id, nome: id, categoria: 'produto', custoDireto: 10, ingredientes: [], custosVariaveisIds: [], precoVendaAtual: 20,
  margemLucroDesejada: 20, quantidadeVendidaMes: 100, canaisVenda: [], ativo: true, createdAt: '', updatedAt: '', ...dados,
});
const fixo = (valor: number) => [{ id: 'f', nome: 'Aluguel', valor, categoria: 'aluguel', dataVencimento: 1, ativo: true, createdAt: '', updatedAt: '' } as CustoFixo];
const ids = (produtos: ProdutoServico[], fixos: CustoFixo[], equilibrio = 0) =>
  gerarAlertas(calcularResumoFinanceiro(produtos, [], fixos, [], {} as Configuracoes), produtos, fixos, equilibrio).map(a => a.id);

describe('gerarAlertas', () => {
  it('não alerta quando está tudo certo', () => {
    expect(ids([produto('a')], fixo(100), 200)).toEqual([]);
  });
  it('separa prejuízo de margem baixa', () => {
    // a: 2000 − 1000 − rateio 100 = 45%; b: preço 11, custo 10, sobra menos de 9%; c: vende abaixo do custo
    expect(ids([produto('a'), produto('b', { precoVendaAtual: 11 }), produto('c', { precoVendaAtual: 8 })], fixo(100))).toEqual(['prejuizo', 'margem-baixa']);
  });
  it('avisa quando faltam vendas para o equilíbrio', () => {
    expect(ids([produto('a')], fixo(100), 5000)).toEqual(['equilibrio']);
  });
  it('avisa cadastro incompleto, sem cobrar custo de serviço nem item inativo', () => {
    expect(ids([produto('a', { custoDireto: 0 }), produto('s', { custoDireto: 0, categoria: 'servico' }), produto('x', { custoDireto: 0, ativo: false })], [])).toEqual(['sem-custo', 'sem-fixos']);
    expect(ids([produto('a', { quantidadeVendidaMes: 0 })], fixo(1))).toEqual(['sem-vendas']);
  });
});
