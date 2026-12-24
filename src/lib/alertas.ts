import type { CustoFixo, Insumo, ProdutoServico } from '@/types';
import { calcularCMVProduto, formatarMoeda, type ResumoFinanceiro } from '@/lib/calculos';
import { custoPorUnidadeBase } from '@/hooks/useInsumos';
import { insumosEmFalta, saldoDoInsumo, variacao, type SaldoEstoque } from '@/lib/estoque';

export interface Alerta {
  id: string;
  nivel: 'critico' | 'atencao';
  titulo: string;
  detalhe: string;
  href: string;
}

const listar = (nomes: string[]) =>
  nomes.length <= 3 ? nomes.join(', ') : `${nomes.slice(0, 3).join(', ')} e mais ${nomes.length - 3}`;
const contar = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`;

/** Alertas do Dashboard. Usam só os cadastros da empresa e os totais de calcularResumoFinanceiro. */
export function gerarAlertas(
  resumo: ResumoFinanceiro,
  produtos: ProdutoServico[],
  custosFixos: CustoFixo[],
  pontoEquilibrioReais: number,
  estoque?: { insumos: Insumo[]; saldos: SaldoEstoque[] },
): Alerta[] {
  const alertas: Alerta[] = [];
  const ativos = produtos.filter(p => p.ativo);
  const linhas = new Map(resumo.produtos.map(linha => [linha.id, linha]));
  const vendidos = ativos.filter(p => (linhas.get(p.id)?.faturamento ?? 0) > 0);

  const prejuizo = vendidos.filter(p => linhas.get(p.id)!.lucro < 0);
  if (prejuizo.length) alertas.push({
    id: 'prejuizo', nivel: 'critico', href: '/produtos',
    titulo: contar(prejuizo.length, 'item dá prejuízo', 'itens dão prejuízo'), detalhe: listar(prejuizo.map(p => p.nome)),
  });

  if (resumo.faturamentoBruto > 0 && resumo.margemContribuicao > 0 && resumo.faturamentoBruto < pontoEquilibrioReais) alertas.push({
    id: 'equilibrio', nivel: 'critico', href: '/ponto-equilibrio',
    titulo: 'Vendas abaixo do ponto de equilíbrio', detalhe: `Faltam ${formatarMoeda(pontoEquilibrioReais - resumo.faturamentoBruto)} no mês`,
  });

  const canaisPrejuizo = resumo.canais.filter(c => c.id && c.faturamento > 0 && c.lucro < 0);
  if (canaisPrejuizo.length) alertas.push({
    id: 'canal-prejuizo', nivel: 'critico', href: '/canais',
    titulo: contar(canaisPrejuizo.length, 'canal de venda dá prejuízo', 'canais de venda dão prejuízo'), detalhe: listar(canaisPrejuizo.map(c => c.nome)),
  });

  const semCusto = ativos.filter(p => p.categoria === 'produto' && calcularCMVProduto(p) === 0);
  if (semCusto.length) alertas.push({
    id: 'sem-custo', nivel: 'atencao', href: '/produtos',
    titulo: contar(semCusto.length, 'produto sem custo', 'produtos sem custo'), detalhe: `O lucro parece maior do que é: ${listar(semCusto.map(p => p.nome))}`,
  });

  if (estoque) {
    const falta = insumosEmFalta(estoque.insumos, estoque.saldos);
    if (falta.length) alertas.push({
      id: 'estoque-baixo', nivel: 'atencao', href: '/insumos?estoque=baixo',
      titulo: contar(falta.length, 'insumo com estoque baixo', 'insumos com estoque baixo'), detalhe: listar(falta.map(i => i.nome)),
    });

    // Compra mais cara do que o custo do cadastro: as fichas ainda usam o valor antigo.
    const custoAntigo = estoque.insumos.filter(i => i.ativo).flatMap(i => {
      const alta = variacao(saldoDoInsumo(i, estoque.saldos)?.ultimo_custo ?? 0, custoPorUnidadeBase(i));
      return alta !== null && alta >= 1 ? [`${i.nome} (+${Math.round(alta)}%)`] : [];
    });
    if (custoAntigo.length) alertas.push({
      id: 'custo-antigo', nivel: 'atencao', href: '/insumos',
      titulo: contar(custoAntigo.length, 'insumo subiu e o custo não foi atualizado', 'insumos subiram e o custo não foi atualizado'), detalhe: listar(custoAntigo),
    });
  }

  const margemBaixa = vendidos.filter(p => {
    const linha = linhas.get(p.id)!;
    return linha.lucro >= 0 && linha.margemPercentual < p.margemLucroDesejada;
  });
  if (margemBaixa.length) alertas.push({
    id: 'margem-baixa', nivel: 'atencao', href: '/produtos',
    titulo: contar(margemBaixa.length, 'item abaixo da margem desejada', 'itens abaixo da margem desejada'), detalhe: listar(margemBaixa.map(p => p.nome)),
  });

  const semVendas = ativos.filter(p => !(linhas.get(p.id)?.faturamento));
  if (semVendas.length) alertas.push({
    id: 'sem-vendas', nivel: 'atencao', href: '/produtos',
    titulo: contar(semVendas.length, 'item sem preço ou vendas no mês', 'itens sem preço ou vendas no mês'), detalhe: listar(semVendas.map(p => p.nome)),
  });

  if (!custosFixos.some(c => c.ativo)) alertas.push({
    id: 'sem-fixos', nivel: 'atencao', href: '/custos-fixos',
    titulo: 'Nenhum custo fixo cadastrado', detalhe: 'Sem aluguel, energia e outros, o lucro parece maior do que é',
  });

  return alertas;
}
