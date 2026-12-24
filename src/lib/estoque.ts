import type { Insumo, ProdutoServico, UnidadeBase, UnidadeCompra } from '@/types';
import { custoPorUnidadeBase, quantidadeBase } from '@/hooks/useInsumos';
import { calcularCMVIngredientes } from '@/lib/calculos';

export type TipoMovimento = 'compra' | 'uso' | 'perda' | 'contagem';

export interface MovimentoEstoque {
  id: string;
  tipo: TipoMovimento;
  quantidade: number;
  unidade: UnidadeBase;
  valor_total: number | null;
  fornecedor: string | null;
  data: string;
}

/** Linha da consulta negocio_estoque_saldos. Custos por unidade da ficha (g, ml ou un). */
export interface SaldoEstoque {
  insumo_id: string;
  unidade: UnidadeBase;
  saldo: number;
  ultima_compra: string | null;
  ultimo_custo: number | null;
  custo_anterior: number | null;
}

/** Quem conta o estoque pensa em kg e litro; a ficha técnica usa g e ml. */
export const UNIDADE_ESTOQUE: Record<UnidadeBase, { nome: string; fator: number }> = {
  g: { nome: 'kg', fator: 1000 }, ml: { nome: 'l', fator: 1000 }, un: { nome: 'un', fator: 1 },
};

export function formatarQuantidade(valor: number, unidade: UnidadeBase): string {
  const { nome, fator } = UNIDADE_ESTOQUE[unidade];
  return `${(valor / fator).toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${nome}`;
}

/** Saldo na unidade atual do insumo. Se a unidade mudou, o saldo antigo não serve mais e o insumo volta a ficar sem contagem. */
export const saldoDoInsumo = (insumo: Insumo, saldos: SaldoEstoque[]) =>
  saldos.find(s => s.insumo_id === insumo.id && s.unidade === insumo.unidadeBase);

export type SituacaoEstoque = 'sem_contagem' | 'acabou' | 'baixo' | 'normal';

export function situacaoEstoque(insumo: Insumo, saldo?: SaldoEstoque): SituacaoEstoque {
  if (!saldo) return 'sem_contagem';
  if (saldo.saldo <= 0) return 'acabou';
  return insumo.estoqueMinimo && saldo.saldo <= insumo.estoqueMinimo ? 'baixo' : 'normal';
}

/** Insumos ativos que acabaram ou chegaram ao mínimo. Sem contagem não entra: não há o que comparar. */
export const insumosEmFalta = (insumos: Insumo[], saldos: SaldoEstoque[]) =>
  insumos.filter(i => i.ativo && ['acabou', 'baixo'].includes(situacaoEstoque(i, saldoDoInsumo(i, saldos))));

/** Diferença em %, ou null sem base para comparar. */
export const variacao = (novo: number, antigo: number) => (antigo > 0 ? ((novo - antigo) / antigo) * 100 : null);

/** Custo do insumo na unidade da linha da ficha, ou null quando não dá para converter (ex.: un para g). */
function custoNaUnidade(insumo: Insumo, unidade: string): number | null {
  if (unidade === insumo.unidadeBase) return custoPorUnidadeBase(insumo);
  const { nome, fator } = UNIDADE_ESTOQUE[insumo.unidadeBase];
  return unidade === nome ? custoPorUnidadeBase(insumo) * fator : null;
}

/** Produtos cuja ficha usa o insumo, já com o custo novo. O preço de venda nunca muda. */
export function produtosComNovoCusto(produtos: ProdutoServico[], insumo: Insumo): ProdutoServico[] {
  return produtos.flatMap(produto => {
    let mudou = false;
    const ingredientes = (produto.ingredientes ?? []).map(linha => {
      const custo = linha.insumoId === insumo.id ? custoNaUnidade(insumo, linha.unidade) : null;
      if (custo === null || Math.abs(custo - linha.custoUnitario) < 1e-9) return linha;
      mudou = true;
      return { ...linha, custoUnitario: custo, custoTotal: linha.quantidade * custo * (1 + linha.perdaPercentual / 100) };
    });
    return mudou ? [{ ...produto, ingredientes, custoDireto: calcularCMVIngredientes(ingredientes) }] : [];
  });
}

/** Compra de N embalagens: quanto entra no estoque e quanto custou cada uma. */
export function calcularCompra(insumo: Insumo, embalagens: number, valorTotal: number) {
  const quantidade = embalagens * quantidadeBase(insumo);
  const precoCompra = embalagens > 0 ? valorTotal / embalagens : 0;
  return { quantidade, precoCompra, variacao: precoCompra > 0 ? variacao(precoCompra, insumo.precoCompra) : null };
}

const normalizar = (texto: string) => texto.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const insumoPeloNome = (insumos: Insumo[], nome: string) =>
  insumos.find(i => i.ativo && normalizar(i.nome) === normalizar(nome));

const BASE_DA_COMPRA: Record<UnidadeCompra, UnidadeBase> = { kg: 'g', g: 'g', l: 'ml', ml: 'ml', cx: 'un', pct: 'un', un: 'un' };

/** Unidade informada na Operação, no formato do cadastro de insumos. */
export function unidadeParaInsumo(unidade: string): { unidadeCompra: UnidadeCompra; unidadeBase: UnidadeBase } {
  const chave = normalizar(unidade);
  const unidadeCompra = (chave in BASE_DA_COMPRA ? chave : 'un') as UnidadeCompra;
  return { unidadeCompra, unidadeBase: BASE_DA_COMPRA[unidadeCompra] };
}

/** Quantas embalagens do insumo equivalem ao informado. Zero quando não dá para saber: a pessoa preenche. */
export function embalagensDaCompra(insumo: Insumo, quantidade: number, unidade: string): number {
  const chave = normalizar(unidade);
  const { nome, fator } = UNIDADE_ESTOQUE[insumo.unidadeBase];
  const naBase = chave === nome ? quantidade * fator : chave === insumo.unidadeBase ? quantidade : null;
  if (naBase === null) return (chave === 'cx' || chave === 'pct') && chave === insumo.unidadeCompra ? quantidade : 0;
  const embalagens = naBase / quantidadeBase(insumo);
  // Sem conta exata (5 un de um pacote com 12), arredondar deixaria o estoque errado.
  return Math.abs(embalagens - Number(embalagens.toFixed(3))) < 1e-9 ? Number(embalagens.toFixed(3)) : 0;
}
