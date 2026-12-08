import * as XLSX from 'xlsx';
import type { CustoVariavel, ProdutoServico } from '@/types';

/** Dados de um produto prontos para cadastrar (sem id e datas, como o cadastro manual). */
export type ProdutoImportado = Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>;

export interface LinhaImportacao {
  /** Número da linha na planilha (1 = cabeçalho). */
  linha: number;
  nome: string;
  dados: ProdutoImportado;
  erros: string[];
  avisos: string[];
  duplicado: boolean;
}

export interface ResultadoImportacao {
  linhas: LinhaImportacao[];
  validos: LinhaImportacao[];
  invalidos: LinhaImportacao[];
  duplicados: LinhaImportacao[];
}

/** Cabeçalhos do modelo de planilha, na ordem em que aparecem no arquivo. */
export const MODELO_CABECALHOS = [
  'Nome',
  'Categoria',
  'Custo direto (R$)',
  'Preço de venda (R$)',
  'Margem desejada (%)',
  'Quantidade vendida no mês',
  'Custos variáveis',
] as const;

const MAX_LINHAS = 1000;

/** Remove acentos, deixa minúsculo e normaliza espaços/pontuação para comparar cabeçalhos. */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

type CampoProduto =
  | 'nome'
  | 'categoria'
  | 'custoDireto'
  | 'precoVendaAtual'
  | 'margemLucroDesejada'
  | 'quantidadeVendidaMes'
  | 'custosVariaveis';

/** Variações comuns de cabeçalho aceitas para cada campo (já normalizadas). */
const ALIASES: Record<CampoProduto, string[]> = {
  nome: ['nome', 'produto', 'nome do produto', 'nome do item', 'item', 'descricao', 'produto servico', 'produto ou servico'],
  categoria: ['categoria', 'tipo', 'categoria do produto'],
  custoDireto: [
    'custo direto',
    'custo direto r',
    'custo',
    'custo de compra',
    'custo de producao',
    'custo unitario',
    'cmv',
    'valor de custo',
    'custo de aquisicao',
  ],
  precoVendaAtual: [
    'preco de venda',
    'preco',
    'preco atual',
    'preco venda',
    'valor de venda',
    'preco de venda atual',
    'preco de venda r',
    'valor',
  ],
  margemLucroDesejada: ['margem desejada', 'margem', 'margem de lucro', 'margem lucro', 'margem desejada %', 'margem %'],
  quantidadeVendidaMes: [
    'quantidade vendida',
    'quantidade',
    'qtd',
    'qtd mes',
    'quantidade vendida no mes',
    'vendas no mes',
    'quantidade vendida mes',
    'quantidade mensal',
  ],
  custosVariaveis: ['custos variaveis', 'custos variaveis aplicaveis', 'taxas', 'custos variaveis ids'],
};

/**
 * Converte um valor de célula em número, aceitando os formatos usados no
 * Brasil: 12,90 | R$ 12,90 | 1.234,56 | 12.90 | 30% | 30.
 * Retorna null quando o valor está vazio ou não é um número válido.
 */
export function parseNumero(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  const texto = String(valor).replace(/[R$\s%]/g, '').trim();
  if (!texto) return null;
  // Com ponto de milhar e vírgula decimal (1.234,56) -> 1234.56
  const semMilhar = texto.includes(',') ? texto.replace(/\./g, '') : texto;
  const numero = Number(semMilhar.replace(',', '.'));
  return Number.isFinite(numero) ? numero : null;
}

function parseInteiro(valor: unknown): number | null {
  const numero = parseNumero(valor);
  if (numero === null) return null;
  return Math.trunc(numero);
}

/** Lê o arquivo (.csv, .xlsx ou .xls) no navegador e devolve as linhas da primeira aba. */
export async function lerArquivoImportacao(file: File): Promise<Record<string, unknown>[]> {
  const extensao = file.name.split('.').pop()?.toLowerCase();
  if (extensao !== 'csv' && extensao !== 'xlsx' && extensao !== 'xls') {
    throw new Error('Formato não suportado. Envie um arquivo .csv, .xlsx ou .xls.');
  }
  if (file.size === 0) {
    throw new Error('O arquivo está vazio.');
  }

  let workbook: XLSX.WorkBook;
  try {
    if (extensao === 'csv') {
      const texto = await file.text();
      workbook = XLSX.read(texto, { type: 'string' });
    } else {
      const buffer = await file.arrayBuffer();
      workbook = XLSX.read(buffer, { type: 'array' });
    }
  } catch {
    throw new Error('Não consegui ler o arquivo. Verifique se ele não está corrompido e tente novamente.');
  }

  const primeiraAba = workbook.SheetNames[0];
  if (!primeiraAba) {
    throw new Error('O arquivo não tem nenhuma aba.');
  }
  const linhas = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[primeiraAba], {
    defval: '',
  });
  if (linhas.length === 0) {
    throw new Error('O arquivo não tem nenhuma linha de produto. Preencha a planilha e tente novamente.');
  }
  if (linhas.length > MAX_LINHAS) {
    throw new Error(`O arquivo tem mais de ${MAX_LINHAS} linhas. Divida a planilha em arquivos menores e importe um por vez.`);
  }
  return linhas;
}

/**
 * Mapeia as colunas da planilha para os campos do produto, valida cada linha
 * e separa válidas, inválidas e duplicadas (nome exato já cadastrado ou
 * repetido dentro do próprio arquivo).
 */
export function validarLinhasImportacao(
  linhas: Record<string, unknown>[],
  custosVariaveis: CustoVariavel[],
  nomesExistentes: string[],
): ResultadoImportacao {
  const cabecalhos = Object.keys(linhas[0] ?? {});
  const mapaColuna = new Map<CampoProduto, string>();
  for (const cabecalho of cabecalhos) {
    const normalizado = normalizar(cabecalho);
    for (const [campo, aliases] of Object.entries(ALIASES) as [CampoProduto, string[]][]) {
      if (!mapaColuna.has(campo) && aliases.includes(normalizado)) {
        mapaColuna.set(campo, cabecalho);
      }
    }
  }
  if (!mapaColuna.has('nome')) {
    throw new Error(
      'Não encontrei a coluna de nome na planilha. Baixe o modelo e use os cabeçalhos: Nome, Categoria, Custo direto (R$), Preço de venda (R$), Margem desejada (%), Quantidade vendida no mês e Custos variáveis.',
    );
  }

  const valor = (linha: Record<string, unknown>, campo: CampoProduto): unknown => {
    const coluna = mapaColuna.get(campo);
    return coluna === undefined ? '' : linha[coluna];
  };

  const nomesJaVistos = new Set(nomesExistentes);
  const resultado: LinhaImportacao[] = [];

  linhas.forEach((linha, indice) => {
    const numeroLinha = indice + 2; // linha 1 é o cabeçalho
    const erros: string[] = [];
    const avisos: string[] = [];

    // Ignora linhas totalmente vazias
    if (cabecalhos.every((c) => String(linha[c] ?? '').trim() === '')) {
      return;
    }

    const nome = String(valor(linha, 'nome') ?? '').trim();
    if (!nome) {
      erros.push('Nome vazio');
    }

    const categoriaTexto = normalizar(String(valor(linha, 'categoria') ?? ''));
    let categoria: 'produto' | 'servico' = 'produto';
    if (categoriaTexto === 'servico') {
      categoria = 'servico';
    } else if (categoriaTexto !== '' && categoriaTexto !== 'produto') {
      erros.push('Categoria inválida (use Produto ou Serviço)');
    }

    const custoDireto = parseNumero(valor(linha, 'custoDireto'));
    if (custoDireto !== null && custoDireto < 0) {
      erros.push('Custo direto inválido');
    }
    const precoVendaAtual = parseNumero(valor(linha, 'precoVendaAtual'));
    if (precoVendaAtual !== null && precoVendaAtual < 0) {
      erros.push('Preço de venda inválido');
    }
    const margemLucroDesejada = parseNumero(valor(linha, 'margemLucroDesejada'));
    if (margemLucroDesejada !== null && (margemLucroDesejada < 0 || margemLucroDesejada > 100)) {
      erros.push('Margem desejada deve estar entre 0% e 100%');
    }
    const quantidadeVendidaMes = parseInteiro(valor(linha, 'quantidadeVendidaMes'));
    if (quantidadeVendidaMes !== null && quantidadeVendidaMes < 0) {
      erros.push('Quantidade vendida inválida');
    }
    // Números que vieram como texto inválido (ex.: "abc" no preço)
    if (valor(linha, 'custoDireto') !== '' && custoDireto === null) {
      erros.push('Custo direto inválido');
    }
    if (valor(linha, 'precoVendaAtual') !== '' && precoVendaAtual === null) {
      erros.push('Preço de venda inválido');
    }
    if (valor(linha, 'margemLucroDesejada') !== '' && margemLucroDesejada === null) {
      erros.push('Margem desejada inválida');
    }
    if (valor(linha, 'quantidadeVendidaMes') !== '' && quantidadeVendidaMes === null) {
      erros.push('Quantidade vendida inválida');
    }

    // Custos variáveis: nomes separados por ";" ou ","; associa aos já cadastrados
    const custosVariaveisIds: string[] = [];
    const custosTexto = String(valor(linha, 'custosVariaveis') ?? '').trim();
    if (custosTexto) {
      const nomes = custosTexto.split(/[;]/).flatMap((parte) => parte.split(',')).map((n) => n.trim()).filter(Boolean);
      const naoEncontrados: string[] = [];
      for (const nomeCusto of nomes) {
        const encontrado = custosVariaveis.find(
          (c) => c.ativo && normalizar(c.nome) === normalizar(nomeCusto),
        );
        if (encontrado) {
          if (!custosVariaveisIds.includes(encontrado.id)) {
            custosVariaveisIds.push(encontrado.id);
          }
        } else {
          naoEncontrados.push(nomeCusto);
        }
      }
      if (naoEncontrados.length > 0) {
        avisos.push(`Custo variável não encontrado: ${naoEncontrados.join(', ')}`);
      }
    }

    const duplicado = nome !== '' && nomesJaVistos.has(nome);
    if (duplicado) {
      erros.push('Produto já cadastrado');
    } else if (nome !== '') {
      nomesJaVistos.add(nome);
    }

    resultado.push({
      linha: numeroLinha,
      nome: nome || '(sem nome)',
      dados: {
        nome,
        categoria,
        custoDireto: custoDireto ?? 0,
        ingredientes: [],
        custosVariaveisIds,
        precoVendaAtual: precoVendaAtual ?? 0,
        margemLucroDesejada: margemLucroDesejada ?? 30,
        quantidadeVendidaMes: quantidadeVendidaMes ?? 0,
        canaisVenda: [],
        ativo: true,
      },
      erros,
      avisos,
      duplicado,
    });
  });

  return {
    linhas: resultado,
    validos: resultado.filter((l) => l.erros.length === 0),
    invalidos: resultado.filter((l) => l.erros.length > 0 && !l.duplicado),
    duplicados: resultado.filter((l) => l.duplicado),
  };
}

/** Gera e baixa o modelo de planilha (.xlsx) com os cabeçalhos certos e exemplos. */
export function baixarModeloImportacaoProdutos(): void {
  const linhasExemplo = [
    {
      Nome: 'Marmita Executiva',
      Categoria: 'Produto',
      'Custo direto (R$)': 10.9,
      'Preço de venda (R$)': 19.9,
      'Margem desejada (%)': 30,
      'Quantidade vendida no mês': 150,
      'Custos variáveis': '',
    },
    {
      Nome: 'Refrigerante Lata 350ml',
      Categoria: 'Produto',
      'Custo direto (R$)': 2.5,
      'Preço de venda (R$)': 5,
      'Margem desejada (%)': 30,
      'Quantidade vendida no mês': 200,
      'Custos variáveis': '',
    },
    {
      Nome: 'Taxa de entrega',
      Categoria: 'Serviço',
      'Custo direto (R$)': 0,
      'Preço de venda (R$)': 8,
      'Margem desejada (%)': 30,
      'Quantidade vendida no mês': 50,
      'Custos variáveis': '',
    },
  ];
  const planilha = XLSX.utils.json_to_sheet(linhasExemplo, { header: [...MODELO_CABECALHOS] });
  planilha['!cols'] = [
    { wch: 28 },
    { wch: 12 },
    { wch: 18 },
    { wch: 19 },
    { wch: 19 },
    { wch: 26 },
    { wch: 20 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, planilha, 'Produtos');
  XLSX.writeFile(workbook, 'modelo-importacao-produtos.xlsx');
}
