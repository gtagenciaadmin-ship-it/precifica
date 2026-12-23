import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { lerNumero, lerPlanilha } from './planilha';

const bytes = (texto: string, codificacao: BufferEncoding = 'utf-8') => new Uint8Array(Buffer.from(texto, codificacao)).buffer;

describe('lerNumero', () => {
  it.each([
    [28.5, 28.5], ['28.50', 28.5], ['28,50', 28.5], ['R$ 1.234,56', 1234.56], ['1.500', 1500],
    ['0.035', 0.035], ['0,2', 0.2], ['30%', 30], ['1.234.567', 1234567],
  ])('%s → %s', (entrada, esperado) => expect(lerNumero(entrada)).toBe(esperado));
  it('usa o padrão para vazio ou texto', () => {
    expect(lerNumero('', 30)).toBe(30);
    expect(lerNumero('abc', 1)).toBe(1);
  });
});

describe('lerPlanilha', () => {
  it('CSV: preço com vírgula ou ponto dá o mesmo valor', () => {
    const linhas = lerPlanilha('a.csv', bytes('nome,preco\nA,28.50\nB,"28,50"\n'));
    expect(linhas.map(l => lerNumero(l.preco))).toEqual([28.5, 28.5]);
  });
  it('CSV do Excel brasileiro: ponto e vírgula e acentos em Windows-1252', () => {
    expect(lerPlanilha('a.csv', bytes('nome;preco\nPão;28,50\n', 'latin1'))).toEqual([{ nome: 'Pão', preco: '28,50' }]);
  });
  it('Excel: células numéricas', () => {
    const pasta = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(pasta, XLSX.utils.json_to_sheet([{ nome: 'A', preco: 28.5 }]));
    expect(lerNumero(lerPlanilha('a.xlsx', XLSX.write(pasta, { type: 'array' }))[0].preco)).toBe(28.5);
  });
  it('lê os dois modelos oferecidos para baixar', () => {
    const modelo = (nome: string) => lerPlanilha(nome, new Uint8Array(readFileSync(`public/modelos/${nome}`)).buffer);
    const produtos = modelo('modelo-importacao-produtos.csv');
    expect(produtos[0]).toMatchObject({ nome: 'Hambúrguer simples', preco_venda: '28' });
    expect(String(produtos[0].ingredientes).split(';')).toHaveLength(5);
    expect(modelo('modelo-importacao-insumos.csv')[0]).toMatchObject({ nome: 'Carne de hambúrguer 120 g', preco_compra: '80' });
  });
});
