'use client';

import { useState, useEffect, useCallback } from 'react';
import type { NotaFiscal, ItemNotaFiscal, AlertaPreco, FiltroPeriodo, ResumoDespesasPeriodo, ProdutoServico } from '@/types';
import { getFromStorage, saveToStorage, gerarId, EVENTO_DADOS_ATUALIZADOS } from '@/lib/utils';

const STORAGE_KEY = 'precifica_notas_fiscais';
const ALERTAS_KEY = 'precifica_alertas_preco';

export function useNotasFiscais(produtos: ProdutoServico[] = []) {
  const [notas, setNotas] = useState<NotaFiscal[]>([]);
  const [alertas, setAlertas] = useState<AlertaPreco[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroPeriodo, setFiltroPeriodo] = useState<FiltroPeriodo>(() => {
    if (typeof window === 'undefined') {
      return { dataInicio: '', dataFim: '', preset: 'semana' };
    }
    const hoje = new Date();
    const inicio = new Date(hoje);
    inicio.setDate(inicio.getDate() - 7);
    return {
      dataInicio: inicio.toISOString().split('T')[0],
      dataFim: hoje.toISOString().split('T')[0],
      preset: 'semana',
    };
  });

  // Carregar do localStorage
  const recarregarDoStorage = useCallback(() => {
    setNotas(getFromStorage<NotaFiscal[]>(STORAGE_KEY, []));
    setAlertas(getFromStorage<AlertaPreco[]>(ALERTAS_KEY, []));
  }, []);

  useEffect(() => {
    recarregarDoStorage();
    setLoading(false);
  }, [recarregarDoStorage]);

  // Mantém a página sincronizada quando outra parte do app grava notas
  // (ex.: o modal de upload usa uma instância própria deste hook).
  useEffect(() => {
    const aoAtualizar = (evento: Event) => {
      const chave = (evento as CustomEvent<{ key?: string }>).detail?.key;
      if (!chave || chave === STORAGE_KEY || chave === ALERTAS_KEY) recarregarDoStorage();
    };
    window.addEventListener(EVENTO_DADOS_ATUALIZADOS, aoAtualizar);
    window.addEventListener('storage', recarregarDoStorage);
    return () => {
      window.removeEventListener(EVENTO_DADOS_ATUALIZADOS, aoAtualizar);
      window.removeEventListener('storage', recarregarDoStorage);
    };
  }, [recarregarDoStorage]);

  // Salvar notas
  const salvarNotas = useCallback((novasNotas: NotaFiscal[]) => {
    setNotas(novasNotas);
    saveToStorage(STORAGE_KEY, novasNotas);
  }, []);

  // Salvar alertas
  const salvarAlertas = useCallback((novosAlertas: AlertaPreco[]) => {
    setAlertas(novosAlertas);
    saveToStorage(ALERTAS_KEY, novosAlertas);
  }, []);

  // ===== PROCESSAMENTO DE XML NFE =====
  const processarXMLNFe = useCallback((xmlString: string): Partial<NotaFiscal> | null => {
    try {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlString, 'application/xml');

      // Verificar erros de parsing
      const parserError = xmlDoc.querySelector('parsererror');
      if (parserError) {
        throw new Error('XML inválido');
      }

      // NFe namespace
      const ns = 'http://www.portalfiscal.inf.br/nfe';
      const getText = (xpath: string, context: Document | Element | null = xmlDoc) => {
        if (!context) return '';
        // Use xmlDoc (Document) as the context for evaluate, pass context as the node to search from
        const nodes = xmlDoc.evaluate(xpath, context, null, XPathResult.ANY_TYPE, null);
        const node = nodes.iterateNext();
        return node?.textContent?.trim() || '';
      };

      // Extrair dados principais
      const infNFe = xmlDoc.evaluate(`//*[local-name()='infNFe']`, xmlDoc, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as Element;
      const ide = infNFe?.querySelector('ide') as Element | null;
      const emit = infNFe?.querySelector('emit') as Element | null;
      const dest = infNFe?.querySelector('dest') as Element | null;
      const total = infNFe?.querySelector('total') as Element | null;

      const chaveAcesso = infNFe?.getAttribute('Id')?.replace('NFe', '') || '';

      const enderEmit = emit?.querySelector('enderEmit') as Element | null;

      const nota: Partial<NotaFiscal> = {
        chaveAcesso,
        numero: getText('nNF', ide),
        serie: getText('serie', ide),
        dataEmissao: getText('dhEmi', ide) || getText('dEmi', ide),
        dataEntrada: getText('dhEnt', ide) || getText('dEnt', ide) || new Date().toISOString(),
        emitente: {
          cnpj: getText('CNPJ', emit) || getText('CPF', emit),
          nome: getText('xNome', emit),
          fantasia: getText('xFant', emit),
          endereco: [
            getText('xLgr', enderEmit),
            getText('nro', enderEmit),
            getText('xBairro', enderEmit),
            getText('xMun', enderEmit),
            getText('UF', enderEmit),
          ].filter(Boolean).join(', '),
        },
        destinatario: {
          cnpj: getText('CNPJ', dest) || getText('CPF', dest),
          nome: getText('xNome', dest),
        },
        itens: [],
        valorTotal: parseFloat(getText('vNF', total) || '0'),
        valorProdutos: parseFloat(getText('vProd', total) || '0'),
        valorFrete: parseFloat(getText('vFrete', total) || '0'),
        valorSeguro: parseFloat(getText('vSeg', total) || '0'),
        valorDesconto: parseFloat(getText('vDesc', total) || '0'),
        valorImpostos: parseFloat(getText('vTotTrib', total) || '0'),
        status: 'pendente',
      };

      // Extrair itens
      const detElements = xmlDoc.evaluate(`//*[local-name()='det']`, xmlDoc, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      const itens: ItemNotaFiscal[] = [];

      for (let i = 0; i < detElements.snapshotLength; i++) {
        const det = detElements.snapshotItem(i) as Element;
        const prod = det.querySelector('prod') as Element | null;

        const item: ItemNotaFiscal = {
          id: gerarId(),
          codigo: getText('cProd', prod),
          descricao: getText('xProd', prod),
          ncm: getText('NCM', prod),
          unidade: getText('uCom', prod) || getText('uTrib', prod),
          quantidade: parseFloat(getText('qCom', prod) || getText('qTrib', prod) || '0'),
          valorUnitario: parseFloat(getText('vUnCom', prod) || getText('vUnTrib', prod) || '0'),
          valorTotal: parseFloat(getText('vProd', prod) || '0'),
          cfop: getText('CFOP', prod),
        };
        itens.push(item);
      }

      nota.itens = itens;
      return nota;
    } catch (error) {
      console.error('Erro ao processar XML:', error);
      return null;
    }
  }, []);

  // ===== PROCESSAMENTO DE IMAGEM/PDF (OCR via IA - API Route) =====
  const processarArquivoComIA = useCallback(async (arquivo: File): Promise<Partial<NotaFiscal> | null> => {
    try {
      // Fotos de celular chegam com 3–8 MB; reduzimos antes de enviar para
      // acelerar a leitura da IA e evitar estourar o tempo da função no servidor.
      const file = await reduzirImagem(arquivo);
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/ia/processar-nota', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        console.error('Erro API IA:', error);
        throw new Error(error.error || 'Não foi possível processar o arquivo com a IA.');
      }

      const data = await response.json();
      if (!data.sucesso || !data.nota) {
        console.error('Erro no retorno da IA:', data);
        throw new Error(data.error || 'A IA não conseguiu identificar os dados da nota fiscal.');
      }

      return data.nota;
    } catch (error) {
      console.error('Erro ao processar com IA:', error);
      throw error instanceof Error
        ? error
        : new Error('Não foi possível processar o arquivo com a IA.');
    }
  }, []);

  // ===== ADICIONAR NOTA =====
  const adicionarNota = useCallback(async (notaParcial: Partial<NotaFiscal>, arquivo?: File) => {
    const novaNota: NotaFiscal = {
      id: gerarId(),
      chaveAcesso: notaParcial.chaveAcesso || '',
      numero: notaParcial.numero || '',
      serie: notaParcial.serie || '',
      dataEmissao: notaParcial.dataEmissao || new Date().toISOString(),
      dataEntrada: notaParcial.dataEntrada || new Date().toISOString(),
      emitente: notaParcial.emitente || { cnpj: '', nome: '', endereco: '' },
      destinatario: notaParcial.destinatario || { nome: '' },
      itens: notaParcial.itens || [],
      valorTotal: notaParcial.valorTotal || 0,
      valorProdutos: notaParcial.valorProdutos || 0,
      valorFrete: notaParcial.valorFrete || 0,
      valorSeguro: notaParcial.valorSeguro || 0,
      valorDesconto: notaParcial.valorDesconto || 0,
      valorImpostos: notaParcial.valorImpostos || 0,
      status: 'processada',
      // Não guardamos a foto/PDF em base64: arquivos de celular passam fácil de 5 MB
      // e estouram a cota do localStorage, quebrando o salvamento das notas.
      arquivoNome: arquivo?.name,
      processadaEm: new Date().toISOString(),
    };

    const novasNotas = [...notas, novaNota];
    salvarNotas(novasNotas);

    // Processar alertas de preço
    await processarAlertasPreco(novaNota);

    return novaNota;
  }, [notas, salvarNotas]);

  // ===== COMPARAR PREÇOS E GERAR ALERTAS =====
  const processarAlertasPreco = useCallback(async (nota: NotaFiscal) => {
    const novosAlertas: AlertaPreco[] = [];

    for (const item of nota.itens) {
      // Buscar produto correspondente (por código, descrição ou NCM)
      const produtoMatch = produtos.find(p =>
        p.ingredientes?.some(ing => ing.nome.toLowerCase().includes(item.descricao.toLowerCase())) ||
        item.descricao.toLowerCase().includes(p.nome.toLowerCase()) ||
        (item.codigo && p.id === item.codigo)
      );

      if (produtoMatch && produtoMatch.ingredientes?.length) {
        // Comparar com custo médio dos ingredientes
        const custoMedio = produtoMatch.ingredientes.reduce((sum, ing) => sum + ing.custoTotal, 0) / produtoMatch.ingredientes.length;

        if (item.valorUnitario > custoMedio) {
          const diferenca = item.valorUnitario - custoMedio;
          const percentual = (diferenca / custoMedio) * 100;

          let severidade: AlertaPreco['severidade'] = 'info';
          if (percentual > 20) severidade = 'critico';
          else if (percentual > 10) severidade = 'atencao';

          novosAlertas.push({
            id: gerarId(),
            itemNotaId: item.id,
            produtoId: produtoMatch.id,
            descricaoItem: item.descricao,
            precoNota: item.valorUnitario,
            precoCadastrado: custoMedio,
            diferenca,
            percentualDiferenca: percentual,
            severidade,
            data: nota.dataEmissao,
            resolvido: false,
          });
        }
      }
    }

    if (novosAlertas.length > 0) {
      const alertasAtualizados = [...alertas, ...novosAlertas];
      salvarAlertas(alertasAtualizados);
    }
  }, [produtos, alertas, salvarAlertas]);

  // ===== EDITAR NOTA =====
  const atualizarNota = useCallback((id: string, dados: Partial<NotaFiscal>) => {
    const atualizadas = notas.map(n => (n.id === id ? { ...n, ...dados } : n));
    salvarNotas(atualizadas);
  }, [notas, salvarNotas]);

  // ===== RESOLVER ALERTA =====
  const resolverAlerta = useCallback((alertaId: string, acao: AlertaPreco['acao']) => {
    const alertasAtualizados = alertas.map(a =>
      a.id === alertaId ? { ...a, resolvido: true, acao } : a
    );
    salvarAlertas(alertasAtualizados);
  }, [alertas, salvarAlertas]);

  // ===== FILTRO DE PERÍODO =====
  const atualizarFiltroPeriodo = useCallback((novoFiltro: Partial<FiltroPeriodo>) => {
    setFiltroPeriodo(prev => ({ ...prev, ...novoFiltro }));
  }, []);

  const aplicarPresetPeriodo = useCallback((preset: FiltroPeriodo['preset']) => {
    const hoje = new Date();
    let inicio: Date;

    switch (preset) {
      case 'hoje':
        inicio = new Date(hoje);
        break;
      case 'semana':
        inicio = new Date(hoje.setDate(hoje.getDate() - 7));
        break;
      case 'mes':
        inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
        break;
      case 'trimestre':
        inicio = new Date(hoje.getFullYear(), Math.floor(hoje.getMonth() / 3) * 3, 1);
        break;
      case 'ano':
        inicio = new Date(hoje.getFullYear(), 0, 1);
        break;
      default:
        return;
    }

    setFiltroPeriodo({
      dataInicio: inicio.toISOString().split('T')[0],
      dataFim: hoje.toISOString().split('T')[0],
      preset,
    });
  }, []);

  // ===== RESUMO DO PERÍODO =====
  const getResumoPeriodo = useCallback((): ResumoDespesasPeriodo => {
    const { dataInicio, dataFim } = filtroPeriodo;
    const dataInicioEfetiva = dataInicio || '1970-01-01';
    const dataFimEfetiva = dataFim || dataInicioEfetiva;
    const ini = new Date(`${dataInicioEfetiva}T00:00:00`);
    const fim = new Date(`${dataFimEfetiva}T23:59:59.999`);
    fim.setHours(23, 59, 59, 999);

    const notasPeriodo = notas.filter(n => {
      const data = new Date(n.dataEmissao);
      return data >= ini && data <= fim;
    });

    const alertasPeriodo = alertas.filter(a => {
      const data = new Date(a.data);
      return data >= ini && data <= fim;
    });

    // Total gasto
    const totalGasto = notasPeriodo.reduce((sum, n) => sum + n.valorTotal, 0);
    const totalItens = notasPeriodo.reduce((sum, n) => sum + n.itens.length, 0);

    // Compara o período selecionado com um período imediatamente anterior de
    // mesma duração. Os preços são médias ponderadas pela quantidade comprada.
    const duracaoPeriodo = fim.getTime() - ini.getTime() + 1;
    const fimAnterior = new Date(ini.getTime() - 1);
    const inicioAnterior = new Date(fimAnterior.getTime() - duracaoPeriodo + 1);
    const dataAnteriorInicio = inicioAnterior.toISOString().split('T')[0];
    const dataAnteriorFim = fimAnterior.toISOString().split('T')[0];
    const notasPeriodoAnterior = notas.filter(n => {
      const data = new Date(n.dataEmissao);
      return data >= inicioAnterior && data <= fimAnterior;
    });
    const totalAnterior = notasPeriodoAnterior.reduce((sum, n) => sum + n.valorTotal, 0);
    const normalizarDescricao = (descricao: string) => descricao.trim().toLowerCase().replace(/\s+/g, ' ');
    const precosPorItem = new Map<string, { descricao: string; unidade: string; atualValor: number; atualQuantidade: number; anteriorValor: number; anteriorQuantidade: number }>();
    const acumularItens = (lista: NotaFiscal[], periodo: 'atual' | 'anterior') => {
      lista.forEach(nota => nota.itens.forEach(item => {
        const chave = normalizarDescricao(item.descricao);
        if (!chave) return;
        const registro = precosPorItem.get(chave) || {
          descricao: item.descricao,
          unidade: item.unidade || 'un',
          atualValor: 0,
          atualQuantidade: 0,
          anteriorValor: 0,
          anteriorQuantidade: 0,
        };
        const quantidade = item.quantidade > 0 ? item.quantidade : 1;
        if (periodo === 'atual') {
          registro.atualValor += item.valorUnitario * quantidade;
          registro.atualQuantidade += quantidade;
        } else {
          registro.anteriorValor += item.valorUnitario * quantidade;
          registro.anteriorQuantidade += quantidade;
        }
        precosPorItem.set(chave, registro);
      }));
    };
    acumularItens(notasPeriodo, 'atual');
    acumularItens(notasPeriodoAnterior, 'anterior');
    const itensComparados = Array.from(precosPorItem.values())
      .filter(item => item.atualQuantidade > 0 && item.anteriorQuantidade > 0)
      .map(item => {
        const precoAtual = item.atualValor / item.atualQuantidade;
        const precoAnterior = item.anteriorValor / item.anteriorQuantidade;
        const diferenca = precoAtual - precoAnterior;
        return {
          descricao: item.descricao,
          unidade: item.unidade,
          precoAtual,
          precoAnterior,
          diferenca,
          variacaoPercentual: precoAnterior > 0 ? (diferenca / precoAnterior) * 100 : 0,
        };
      })
      .filter(item => Math.abs(item.diferenca) >= 0.01)
      .sort((a, b) => Math.abs(b.variacaoPercentual) - Math.abs(a.variacaoPercentual))
      .slice(0, 8);

    // Por categoria (usar NCM ou descrição para agrupar)
    const categoriaMap = new Map<string, { total: number; qtd: number }>();
    notasPeriodo.forEach(n => {
      n.itens.forEach(item => {
        const cat = item.categoria || item.ncm?.substring(0, 4) || 'Outros';
        const existing = categoriaMap.get(cat) || { total: 0, qtd: 0 };
        existing.total += item.valorTotal;
        existing.qtd += 1;
        categoriaMap.set(cat, existing);
      });
    });
    const gastosPorCategoria = Array.from(categoriaMap.entries()).map(([categoria, data]) => ({
      categoria,
      total: data.total,
      qtd: data.qtd,
    })).sort((a, b) => b.total - a.total);

    // Por fornecedor
    const fornecedorMap = new Map<string, { total: number; qtd: number }>();
    notasPeriodo.forEach(n => {
      const forn = n.emitente.nome;
      const existing = fornecedorMap.get(forn) || { total: 0, qtd: 0 };
      existing.total += n.valorTotal;
      existing.qtd += 1;
      fornecedorMap.set(forn, existing);
    });
    const gastosPorFornecedor = Array.from(fornecedorMap.entries()).map(([fornecedor, data]) => ({
      fornecedor,
      total: data.total,
      qtd: data.qtd,
    })).sort((a, b) => b.total - a.total);

    // Itens mais caros (com maior diferença)
    const itensComDiferenca = alertasPeriodo
      .filter(a => a.diferenca > 0)
      .sort((a, b) => b.diferenca - a.diferenca)
      .slice(0, 10)
      .map(a => {
        const nota = notas.find(n => n.itens.some(i => i.id === a.itemNotaId));
        const item = nota?.itens.find(i => i.id === a.itemNotaId);
        return {
          item: {
            ...item!,
            precoNota: a.precoNota,
            precoCadastrado: a.precoCadastrado,
            percentualDiferenca: a.percentualDiferenca
          },
          nota: nota!,
          diferenca: a.diferenca
        };
      });

    return {
      periodo: { inicio: dataInicioEfetiva, fim: dataFimEfetiva },
      totalGasto,
      totalItens,
      comparacaoPeriodo: {
        periodoAnterior: { inicio: dataAnteriorInicio, fim: dataAnteriorFim },
        totalAnterior,
        diferencaTotal: totalGasto - totalAnterior,
        variacaoPercentual: totalAnterior > 0 ? ((totalGasto - totalAnterior) / totalAnterior) * 100 : 0,
        notasAnterior: notasPeriodoAnterior.length,
        itens: itensComparados,
      },
      alertasPreco: alertasPeriodo,
      gastosPorCategoria,
      gastosPorFornecedor,
      itensMaisCaros: itensComDiferenca,
    };
  }, [notas, alertas, filtroPeriodo]);

  // ===== EXCLUIR NOTA =====
  const excluirNota = useCallback((id: string) => {
    const novasNotas = notas.filter(n => n.id !== id);
    salvarNotas(novasNotas);
  }, [notas, salvarNotas]);

  // ===== NOTAS FILTRADAS =====
  const notasFiltradas = notas.filter(n => {
    const data = new Date(n.dataEmissao);
    const ini = new Date(filtroPeriodo.dataInicio);
    const fim = new Date(filtroPeriodo.dataFim);
    fim.setHours(23, 59, 59, 999);
    return data >= ini && data <= fim;
  }).sort((a, b) => new Date(b.dataEmissao).getTime() - new Date(a.dataEmissao).getTime());

  return {
    notas,
    notasFiltradas,
    alertas,
    loading,
    filtroPeriodo,
    adicionarNota,
    processarXMLNFe,
    processarArquivoComIA,
    atualizarNota,
    resolverAlerta,
    excluirNota,
    atualizarFiltroPeriodo,
    aplicarPresetPeriodo,
    getResumoPeriodo,
  };
}

/**
 * Reduz fotos de celular antes de enviar para a IA (menos tempo e menos dados).
 */
async function reduzirImagem(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || typeof document === 'undefined') return file;

  const LADO_MAXIMO = 1600;
  try {
    const bitmap = await createImageBitmap(file);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
    if (escala === 1 && file.size < 900 * 1024) {
      bitmap.close();
      return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
