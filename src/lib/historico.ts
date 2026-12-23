/**
 * Histórico mensal (tabela negocio_resultados_mensais).
 *
 * O mês só é gravado quando o gestor confere e salva. Gravar sozinho seria errado: a
 * quantidade vendida fica igual até alguém trocar, e o mês novo repetiria o anterior.
 */
import type { ResumoFinanceiro } from '@/lib/calculos';

export interface ResultadoMensal {
  /** 'AAAA-MM' */
  mes: string;
  faturamento: number;
  cmv: number;
  custosVariaveis: number;
  custosFixos: number;
  folha: number;
  custosTotais: number;
  lucro: number;
  margem: number;
}

export interface LinhaResultado {
  mes: string;
  faturamento: number | string;
  cmv: number | string;
  custos_variaveis: number | string;
  custos_fixos: number | string;
  folha: number | string;
}

const centavos = (valor: number) => Math.round(valor * 100) / 100;

export function chaveMes(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
}

/** Soma (ou subtrai) meses de 'AAAA-MM'. */
export function somarMeses(mes: string, quantidade: number): string {
  const [ano, numero] = mes.split('-').map(Number);
  return chaveMes(new Date(ano, numero - 1 + quantidade, 1));
}

export function nomeMes(mes: string, formato: 'curto' | 'longo' = 'longo'): string {
  const [ano, numero] = mes.split('-').map(Number);
  const data = new Date(ano, numero - 1, 1);
  if (formato === 'longo') return data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return `${data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}/${String(ano).slice(2)}`;
}

export function montarResultado(linha: LinhaResultado): ResultadoMensal {
  const [faturamento, cmv, custosVariaveis, custosFixos, folha] =
    [linha.faturamento, linha.cmv, linha.custos_variaveis, linha.custos_fixos, linha.folha].map(Number);
  const custosTotais = centavos(cmv + custosVariaveis + custosFixos + folha);
  const lucro = centavos(faturamento - custosTotais);
  return {
    mes: linha.mes.slice(0, 7), faturamento, cmv, custosVariaveis, custosFixos, folha, custosTotais, lucro,
    margem: faturamento > 0 ? (lucro / faturamento) * 100 : 0,
  };
}

export function resumoParaLinha(mes: string, resumo: ResumoFinanceiro): LinhaResultado {
  return {
    mes: `${mes}-01`,
    faturamento: centavos(resumo.faturamentoBruto),
    cmv: centavos(resumo.cmv),
    custos_variaveis: centavos(resumo.custosVariaveis),
    custos_fixos: centavos(resumo.custosFixos),
    folha: centavos(resumo.folha),
  };
}

/** Do primeiro ao último mês salvo (até 12). Mês não salvo entra vazio: o gráfico mostra a falha em vez de ligar os pontos. */
export function serieMensal(historico: ResultadoMensal[]): (Partial<ResultadoMensal> & { mes: string })[] {
  if (!historico.length) return [];
  const porMes = new Map(historico.map(item => [item.mes, item]));
  const meses = [...porMes.keys()].sort();
  const ultimo = meses[meses.length - 1];
  const limite = somarMeses(ultimo, -11);
  const serie = [];
  for (let mes = meses.find(item => item >= limite)!; mes <= ultimo; mes = somarMeses(mes, 1)) {
    serie.push(porMes.get(mes) ?? { mes });
  }
  return serie;
}

/** Até o dia 10, o mais provável é que a pessoa esteja fechando o mês que terminou. */
export function mesSugerido(hoje: Date): string {
  return hoje.getDate() <= 10 ? somarMeses(chaveMes(hoje), -1) : chaveMes(hoje);
}

/** Mês anterior ainda não salvo, na primeira quinzena. Depois disso os números já podem ser do mês novo. */
export function mesPendente(historico: ResultadoMensal[], criacoes: string[], hoje: Date): string | null {
  const atual = chaveMes(hoje);
  const anterior = somarMeses(atual, -1);
  const jaUsava = historico.length > 0 || criacoes.some(data => data && chaveMes(new Date(data)) < atual);
  return hoje.getDate() <= 15 && jaUsava && !historico.some(item => item.mes === anterior) ? anterior : null;
}
