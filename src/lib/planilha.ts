import * as XLSX from 'xlsx';

export type LinhaPlanilha = Record<string, unknown>;

/** Excel em português costuma salvar CSV em Windows-1252; os demais programas, em UTF-8. */
function decodificar(conteudo: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(conteudo);
  } catch {
    return new TextDecoder('windows-1252').decode(conteudo);
  }
}

/** Lê a primeira aba de um CSV ou Excel. */
export function lerPlanilha(nomeArquivo: string, conteudo: ArrayBuffer): LinhaPlanilha[] {
  // `raw` mantém o texto do CSV: sem ele a biblioteca lê "28,50" no padrão americano, como 2850.
  const pasta = nomeArquivo.toLowerCase().endsWith('.csv')
    ? XLSX.read(decodificar(conteudo), { type: 'string', raw: true })
    : XLSX.read(conteudo, { type: 'array' });
  return XLSX.utils.sheet_to_json<LinhaPlanilha>(pasta.Sheets[pasta.SheetNames[0]], { defval: '' });
}

/**
 * Converte "28,50", "28.50", "R$ 1.234,56" ou uma célula numérica.
 * Só pontos separando grupos de três ("1.500") são milhares, como no uso brasileiro.
 */
export function lerNumero(valor: unknown, padrao = 0): number {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : padrao;
  let texto = String(valor ?? '').replace(/R\$|%|\s/g, '');
  if (!texto) return padrao;
  if (texto.includes(',')) texto = texto.replace(/\./g, '').replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(texto)) texto = texto.replace(/\./g, '');
  const numero = Number(texto);
  return Number.isFinite(numero) ? numero : padrao;
}
