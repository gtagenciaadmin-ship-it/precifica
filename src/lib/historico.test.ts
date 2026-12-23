import { describe, expect, it } from 'vitest';
import type { ResumoFinanceiro } from './calculos';
import { mesPendente, mesSugerido, montarResultado, nomeMes, resumoParaLinha, serieMensal, somarMeses } from './historico';

const linha = (mes: string, faturamento = 1000) =>
  montarResultado({ mes: `${mes}-01`, faturamento: String(faturamento), cmv: '300.10', custos_variaveis: '99.90', custos_fixos: '200', folha: '150' });

describe('histórico mensal', () => {
  it('calcula custos, lucro e margem a partir do que foi salvo (numeric chega como texto)', () => {
    expect(linha('2026-12')).toMatchObject({ mes: '2026-12', custosTotais: 750, lucro: 250, margem: 25 });
    expect(linha('2026-12', 0)).toMatchObject({ lucro: -750, margem: 0 });
  });
  it('grava com centavos, sem sobras de ponto flutuante', () => {
    const resumo = { faturamentoBruto: 0.1 + 0.2, cmv: 1.005, custosVariaveis: 2, custosFixos: 3, folha: 4 } as ResumoFinanceiro;
    expect(resumoParaLinha('2026-12', resumo)).toMatchObject({ mes: '2026-12-01', faturamento: 0.3, folha: 4 });
  });
  it('vira o ano nos dois sentidos', () => {
    expect(somarMeses('2026-12', 1)).toBe('2027-01');
    expect(somarMeses('2027-01', -1)).toBe('2026-12');
    expect(nomeMes('2026-12')).toBe('dezembro de 2026');
    expect(nomeMes('2026-12', 'curto')).toBe('dez/26');
  });
  it('mantém o buraco de um mês não salvo e limita a 12 meses', () => {
    expect(serieMensal([linha('2027-01'), linha('2026-11')]).map(m => [m.mes, m.lucro])).toEqual([['2026-11', 250], ['2026-12', undefined], ['2027-01', 250]]);
    const longa = serieMensal(Array.from({ length: 20 }, (_, i) => linha(somarMeses('2025-01', i))));
    expect([longa.length, longa[0].mes, longa[11].mes]).toEqual([12, '2025-09', '2026-08']);
    expect(serieMensal([])).toEqual([]);
  });
  it('sugere o mês que terminou só no começo do mês', () => {
    expect(mesSugerido(new Date(2027, 0, 10))).toBe('2026-12');
    expect(mesSugerido(new Date(2027, 0, 11))).toBe('2027-01');
  });
  it('lembra do mês anterior só na primeira quinzena e só para quem já usava', () => {
    const dia5 = new Date(2027, 0, 5);
    expect(mesPendente([], ['2026-12-20T12:00:00Z'], dia5)).toBe('2026-12');
    expect(mesPendente([], ['2027-01-03T12:00:00Z'], dia5)).toBeNull();
    expect(mesPendente([linha('2026-12')], ['2026-12-20T12:00:00Z'], dia5)).toBeNull();
    expect(mesPendente([linha('2026-11')], [], new Date(2027, 0, 16))).toBeNull();
  });
});
