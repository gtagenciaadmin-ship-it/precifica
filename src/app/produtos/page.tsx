'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, Button, Badge, Modal, Table, Input } from '@/components/ui';
import { ProdutoForm } from '@/components/forms';
import { useProdutos } from '@/hooks/useProdutos';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { useEmpresa } from '@/hooks/useEmpresa';
import { useInsumos } from '@/hooks/useInsumos';
import { useToast } from '@/hooks/useToast';
import { CATEGORIA_PRODUTO_LABELS } from '@/types';
import { formatarMoeda, formatarPercentual, formatarNumero } from '@/lib/calculos';
import { Plus, Edit, Trash2, Box, Calculator, TrendingUp, Target, AlertTriangle, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';

export default function ProdutosPage() {
  const { custos: custosVariaveis } = useCustosVariaveis();
  const { custos: custosFixos } = useCustosFixos();
  const { config } = useConfiguracoes();
  const { funcionarios, total: totalFolha } = useFuncionarios(config);
  const { empresa } = useEmpresa();
  const { insumos } = useInsumos();
  const { produtos, loading, adicionar, editar, remover, alternarAtivo, getProdutoComCalculos } = useProdutos(
    custosVariaveis,
    custosFixos,
    funcionarios,
    config
  );
  const { showToast } = useToast();

  const [showModal, setShowModal] = useState(false);
  const [editingProduto, setEditingProduto] = useState<typeof produtos[0] | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const handleOpenModal = (produto?: typeof produtos[0]) => {
    setEditingProduto(produto || null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProduto(null);
  };

  const handleSave = (dados: Parameters<typeof adicionar>[0]) => {
    try {
      if (editingProduto) {
        editar(editingProduto.id, dados);
        showToast('success', 'Produto atualizado com sucesso!');
      } else {
        adicionar(dados);
        showToast('success', 'Produto cadastrado com sucesso!');
      }
      handleCloseModal();
    } catch (error) {
      showToast('error', 'Erro ao salvar produto. Tente novamente.');
    }
  };

  const handleDelete = (id: string) => {
    setDeleteConfirm(id);
  };

  const confirmDelete = () => {
    if (deleteConfirm) {
      remover(deleteConfirm);
      showToast('success', 'Produto excluído com sucesso!');
      setDeleteConfirm(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const produtosAtivos = produtos.filter(p => p.ativo);
  const produtosInativos = produtos.filter(p => !p.ativo);

  // Calcular totais
  const totalFaturamento = produtosAtivos.reduce((sum, p) => sum + p.precoVendaAtual * p.quantidadeVendidaMes, 0);
  const totalCustoDireto = produtosAtivos.reduce((sum, p) => {
    const item = getProdutoComCalculos(p);
    return sum + (item.custoDiretoCalculado || 0) * p.quantidadeVendidaMes;
  }, 0);
  const totalLucro = produtosAtivos.reduce((sum, p) => {
    const item = getProdutoComCalculos(p);
    return sum + (item.lucro || 0);
  }, 0);

  if (loading) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6">
          <Card className="animate-pulse">
            <CardContent className="h-96" />
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6 p-4 sm:p-6">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-6 text-slate-950 shadow-[0_20px_55px_-30px_rgba(15,23,42,0.28)] sm:p-8 dark:border-stone-800 dark:bg-stone-900 dark:text-white">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-cyan-200/60 blur-2xl dark:bg-teal-900/30" />
          <div className="pointer-events-none absolute right-16 bottom-[-90px] h-40 w-40 rounded-full border-[22px] border-teal-100/80 dark:border-teal-900/30" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-teal-600 dark:text-teal-300"><span className="h-2 w-2 rounded-full bg-cyan-400" /> Centro de precificação</p>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              <Box className="h-6 w-6 text-teal-600 dark:text-teal-300" />
              Produtos e Serviços
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-stone-300">
              Cadastre seus itens, defina ficha técnica, canais de venda e veja preços sugeridos por canal
            </p>
          </div>
          <Button variant="secondary" onClick={() => handleOpenModal()} className="w-full rounded-full !bg-slate-950 !text-white shadow-lg shadow-slate-950/20 hover:!bg-teal-700 sm:w-auto dark:!bg-teal-500 dark:!text-slate-950 dark:hover:!bg-teal-400">
            <Plus className="w-4 h-4" />
            Novo Produto/Serviço
          </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card className="overflow-hidden">
            <CardContent className="flex items-center gap-4 p-4 min-w-0 h-[104px]">
              <div className="p-3 w-12 h-12 shrink-0 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
                <Box className="w-6 h-6 text-teal-600 dark:text-teal-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-500 dark:text-stone-400">Itens Ativos</p>
                <p className="text-xl font-bold leading-none text-stone-950 dark:text-stone-50 whitespace-nowrap">{produtosAtivos.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardContent className="flex items-center gap-4 p-4 min-w-0 h-[104px]">
              <div className="p-3 w-12 h-12 shrink-0 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-500 dark:text-stone-400">Faturamento Total</p>
                <p className="text-xl font-bold leading-none text-stone-950 dark:text-stone-50 whitespace-nowrap">{formatarMoeda(totalFaturamento)}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardContent className="flex items-center gap-4 p-4 min-w-0 h-[104px]">
              <div className="p-3 w-12 h-12 shrink-0 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <Calculator className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-500 dark:text-stone-400">Custo Direto Total</p>
                <p className="text-xl font-bold leading-none text-stone-950 dark:text-stone-50 whitespace-nowrap">{formatarMoeda(totalCustoDireto)}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardContent className="flex items-center gap-4 p-4 min-w-0 h-[104px]">
              <div className="p-3 w-12 h-12 shrink-0 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-500 dark:text-stone-400">Lucro Total/Mês</p>
                <p className="text-xl font-bold leading-none text-stone-950 dark:text-stone-50 whitespace-nowrap">
                  {totalLucro >= 0 ? formatarMoeda(totalLucro) : `- ${formatarMoeda(Math.abs(totalLucro))}`}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardContent className="flex items-center gap-4 p-4 min-w-0 h-[104px]">
              <div className="p-3 w-12 h-12 shrink-0 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <Target className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-500 dark:text-stone-400">Margem Desejada Média</p>
                <p className="text-xl font-bold leading-none text-stone-950 dark:text-stone-50 whitespace-nowrap">
                  {produtosAtivos.length > 0
                    ? formatarPercentual(produtosAtivos.reduce((s, p) => s + p.margemLucroDesejada, 0) / produtosAtivos.length)
                    : '—'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardContent className="flex items-center gap-4 p-4 min-w-0 h-[104px]">
              <div className="p-3 w-12 h-12 shrink-0 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
                <Box className="w-6 h-6 text-teal-600 dark:text-teal-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-500 dark:text-stone-400">Qtd. Total Vendida</p>
                <p className="text-xl font-bold leading-none text-stone-950 dark:text-stone-50 whitespace-nowrap">
                  {formatarNumero(produtosAtivos.reduce((s, p) => s + p.quantidadeVendidaMes, 0))}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabela de Produtos - Desktop */}
        <Card className="hidden lg:block">
          <CardContent>
            {produtos.length === 0 ? (
              <div className="text-center py-12">
                <Box className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-1">
                  Nenhum produto/serviço cadastrado
                </h3>
                <p className="text-stone-500 dark:text-stone-400 mb-4">
                  Cadastre seus produtos ou serviços para calcular custos totais, preços sugeridos e lucratividade.
                </p>
                <Button onClick={() => handleOpenModal()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Primeiro Item
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table
                  columns={[
                    {
                      key: 'nome',
                      header: 'Produto/Serviço',
                      className: 'font-medium w-48',
                      render: (row) => {
                        const item = getProdutoComCalculos(row);
                        const hasIngredientes = row.ingredientes && row.ingredientes.length > 0;
                        const hasCanais = row.canaisVenda && row.canaisVenda.length > 0;
                        return (
                          <div>
                            <p className="font-medium text-stone-950 dark:text-stone-50">{row.nome}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" size="sm" className="text-xs">
                                {CATEGORIA_PRODUTO_LABELS[row.categoria as keyof typeof CATEGORIA_PRODUTO_LABELS]}
                              </Badge>
                              {hasIngredientes && (
                                <Badge variant="info" size="sm" className="text-xs">
                                  Ficha Técnica
                                </Badge>
                              )}
                              {hasCanais && (
                                <Badge variant="success" size="sm" className="text-xs">
                                  {row.canaisVenda.length} Canal(is)
                                </Badge>
                              )}
                            </div>
                          </div>
                        );
                      }
                    },
                    { key: 'custoDireto', header: 'Custo Direto', align: 'right', render: (row) => formatarMoeda(row.custoDireto) },
                    { key: 'precoVendaAtual', header: 'Preço Atual', align: 'right', render: (row) => formatarMoeda(row.precoVendaAtual) },
                    { key: 'precoSugerido', header: 'Preço Sugerido', align: 'right', render: (row) => {
                      const item = getProdutoComCalculos(row);
                      return (
                        <span className="font-medium text-teal-600 dark:text-teal-400">
                          {formatarMoeda(item.precoSugerido)}
                        </span>
                      );
                    }},
                    { key: 'quantidadeVendidaMes', header: 'Qtd./Mês', align: 'center', render: (row) => formatarNumero(row.quantidadeVendidaMes) },
                    { key: 'margemAtual', header: 'Margem Atual', align: 'center', render: (row) => {
                      const item = getProdutoComCalculos(row);
                      const cor = item.margemAtual >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
                      return (
                        <span className={`font-medium ${cor}`}>
                          {formatarPercentual(item.margemAtual)}
                        </span>
                      );
                    }},
                    { key: 'margemDesejada', header: 'Margem Desejada', align: 'center', render: (row) => formatarPercentual(row.margemLucroDesejada) },
                    { key: 'lucro', header: 'Lucro/Unid.', align: 'right', render: (row) => {
                      const item = getProdutoComCalculos(row);
                      const lucroUnid = item.lucroUnitario ?? (row.precoVendaAtual - item.custoTotal);
                      const cor = lucroUnid >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
                      return <span className={`font-medium ${cor}`}>{formatarMoeda(lucroUnid)}</span>;
                    }},
                    { key: 'ativo', header: 'Status', align: 'center', render: (row) => (
                      <Badge variant={row.ativo ? 'success' : 'default'} size="sm">
                        {row.ativo ? 'Ativo' : 'Inativo'}
                      </Badge>
                    )},
                    { key: 'actions', header: '', align: 'center', render: (row) => (
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenModal(row)}
                          className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/20 rounded-lg transition-colors touch-manipulation"
                          aria-label="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(row.id)}
                          className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors touch-manipulation"
                          aria-label="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )},
                  ]}
                  data={produtos}
                  keyExtractor={(row) => row.id}
                  striped
                  hoverable
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cards Mobile */}
        <div className="lg:hidden space-y-4">
          {produtos.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Box className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-1">
                  Nenhum produto/serviço cadastrado
                </h3>
                <p className="text-stone-500 dark:text-stone-400 mb-4">
                  Cadastre seus produtos ou serviços para calcular custos totais, preços sugeridos e lucratividade.
                </p>
                <Button onClick={() => handleOpenModal()} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Primeiro Item
                </Button>
              </CardContent>
            </Card>
          ) : (
            produtos.map((row) => {
              const item = getProdutoComCalculos(row);
              const hasIngredientes = row.ingredientes && row.ingredientes.length > 0;
              const hasCanais = row.canaisVenda && row.canaisVenda.length > 0;
              const isExpanded = expandedRows.has(row.id);
              const lucroUnid = item.lucroUnitario ?? (row.precoVendaAtual - item.custoTotal);
              const corLucro = lucroUnid >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';
              const corMargem = item.margemAtual >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400';

              return (
                <Card key={row.id} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <h3 className="font-semibold text-stone-950 dark:text-stone-50 truncate">{row.nome}</h3>
                          <Badge variant="outline" size="sm" className="text-xs shrink-0">
                            {CATEGORIA_PRODUTO_LABELS[row.categoria as keyof typeof CATEGORIA_PRODUTO_LABELS]}
                          </Badge>
                          {hasIngredientes && (
                            <Badge variant="info" size="sm" className="text-xs shrink-0">Ficha Técnica</Badge>
                          )}
                          {hasCanais && (
                            <Badge variant="success" size="sm" className="text-xs shrink-0">{row.canaisVenda.length} Canal(is)</Badge>
                          )}
                          <Badge variant={row.ativo ? 'success' : 'default'} size="sm" className="text-xs shrink-0">
                            {row.ativo ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleOpenModal(row)}
                          className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/20 rounded-lg transition-colors touch-manipulation"
                          aria-label="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(row.id)}
                          className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors touch-manipulation"
                          aria-label="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleExpand(row.id)}
                          className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors touch-manipulation"
                          aria-label={isExpanded ? 'Recolher' : 'Expandir'}
                        >
                          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>

                    {/* Resumo Principal */}
                    <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                      <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                        <p className="text-stone-500 dark:text-stone-400 text-xs">Preço Atual</p>
                        <p className="font-semibold text-stone-950 dark:text-stone-50">{formatarMoeda(row.precoVendaAtual)}</p>
                      </div>
                      <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                        <p className="text-stone-500 dark:text-stone-400 text-xs">Preço Sugerido</p>
                        <p className="font-semibold text-teal-600 dark:text-teal-400">{formatarMoeda(item.precoSugerido)}</p>
                      </div>
                      <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                        <p className="text-stone-500 dark:text-stone-400 text-xs">Margem Atual</p>
                        <p className={`font-semibold ${corMargem}`}>{formatarPercentual(item.margemAtual)}</p>
                      </div>
                      <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                        <p className="text-stone-500 dark:text-stone-400 text-xs">Lucro/Unid.</p>
                        <p className={`font-semibold ${corLucro}`}>{formatarMoeda(lucroUnid)}</p>
                      </div>
                    </div>

                    {/* Expansão - Detalhes e Canais */}
                    {isExpanded && (
                      <div className="border-t border-stone-200 dark:border-stone-700 pt-4 space-y-4 animate-slide-down">
                        {/* Detalhes */}
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                            <p className="text-stone-500 dark:text-stone-400 text-xs">Custo Direto</p>
                            <p className="font-medium text-stone-950 dark:text-stone-50">{formatarMoeda(item.custoDiretoCalculado || row.custoDireto)}</p>
                          </div>
                          <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                            <p className="text-stone-500 dark:text-stone-400 text-xs">Custo Total</p>
                            <p className="font-medium text-stone-950 dark:text-stone-50">{formatarMoeda(item.custoTotal)}</p>
                          </div>
                          <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                            <p className="text-stone-500 dark:text-stone-400 text-xs">Margem Desejada</p>
                            <p className="font-medium text-stone-950 dark:text-stone-50">{formatarPercentual(row.margemLucroDesejada)}</p>
                          </div>
                          <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                            <p className="text-stone-500 dark:text-stone-400 text-xs">Qtd./Mês</p>
                            <p className="font-medium text-stone-950 dark:text-stone-50">{formatarNumero(row.quantidadeVendidaMes)}</p>
                          </div>
                          <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3 col-span-2">
                            <p className="text-stone-500 dark:text-stone-400 text-xs">Faturamento Mensal</p>
                            <p className="font-semibold text-stone-950 dark:text-stone-50">{formatarMoeda(row.precoVendaAtual * row.quantidadeVendidaMes)}</p>
                          </div>
                          <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3 col-span-2">
                            <p className="text-stone-500 dark:text-stone-400 text-xs">Lucro Mensal</p>
                            <p className={`font-semibold ${corLucro}`}>{formatarMoeda(lucroUnid * row.quantidadeVendidaMes)}</p>
                          </div>
                        </div>

                        {/* Canais de Venda */}
                        {hasCanais && (
                          <div>
                            <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-2 flex items-center gap-2">
                              <Target className="w-4 h-4 text-amber-600" />
                              Canais de Venda
                            </h4>
                            <div className="space-y-2">
                              {row.canaisVenda.map((canal) => {
                                const alerta = canal.alerta || 'OK';
                                const custoTotal = canal.custoTotal || 0;
                                const margemContribuicaoPercentual = canal.margemContribuicaoPercentual || 0;
                                const lucro = canal.lucro || 0;
                                return (
                                <div key={canal.id} className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3">
                                  <div className="flex items-center justify-between mb-2">
                                    <Badge variant="outline" size="sm">
                                      {canal.nomePersonalizado || canal.canal}
                                    </Badge>
                                    {alerta !== 'OK' && (
                                      <Badge variant={alerta === 'PREJUÍZO' ? 'danger' : 'warning'} size="sm">
                                        {alerta}
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="grid grid-cols-4 gap-2 text-xs">
                                    <div>
                                      <p className="text-stone-500 dark:text-stone-400">Preço</p>
                                      <p className="font-medium text-stone-950 dark:text-stone-50">{formatarMoeda(canal.precoVenda)}</p>
                                    </div>
                                    <div>
                                      <p className="text-stone-500 dark:text-stone-400">Margem C.</p>
                                      <p className="font-medium text-stone-950 dark:text-stone-50">{formatarPercentual(margemContribuicaoPercentual)}</p>
                                    </div>
                                    <div>
                                      <p className="text-stone-500 dark:text-stone-400">Custo</p>
                                      <p className="font-medium text-stone-950 dark:text-stone-50">{formatarMoeda(custoTotal)}</p>
                                    </div>
                                    <div>
                                      <p className="text-stone-500 dark:text-stone-400">Lucro</p>
                                      <p className={`font-semibold ${lucro >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                                        {formatarMoeda(lucro)}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Ingredientes */}
                        {hasIngredientes && (
                          <div>
                            <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-2 flex items-center gap-2">
                              <Calculator className="w-4 h-4 text-amber-600" />
                              Ficha Técnica ({row.ingredientes.length} itens)
                            </h4>
                            <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3 text-sm">
                              <div className="space-y-1">
                                {row.ingredientes.map((ing) => (
                                  <div key={ing.id} className="flex items-center justify-between text-xs">
                                    <span className="text-stone-600 dark:text-stone-300">{ing.nome} ({ing.quantidade} {ing.unidade})</span>
                                    <span className="font-medium text-stone-950 dark:text-stone-50">{formatarMoeda(ing.custoTotal)}</span>
                                  </div>
                                ))}
                                <div className="border-t border-stone-200 dark:border-stone-700 pt-2 flex items-center justify-between font-semibold">
                                  <span className="text-stone-950 dark:text-stone-50">Total CMV</span>
                                  <span className="text-stone-950 dark:text-stone-50">{formatarMoeda(item.custoDiretoCalculado || 0)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Modal de Cadastro/Edição */}
        <Modal
          isOpen={showModal}
          onClose={handleCloseModal}
          title={editingProduto ? 'Editar Produto/Serviço' : 'Novo Produto/Serviço'}
          size="full"
          closeOnOverlayClick={true}
          closeOnEscape={true}
        >
          <ProdutoForm
            produto={editingProduto}
            custosVariaveis={custosVariaveis}
            insumos={insumos}
            onSave={handleSave}
            loading={false}
            onCancel={handleCloseModal}
          />
        </Modal>

        {/* Modal de Confirmação de Exclusão */}
        <Modal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          title="Excluir Produto/Serviço"
          size="sm"
        >
          <p className="text-stone-600 dark:text-stone-300 mb-6">
            Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="danger" onClick={confirmDelete}>Excluir</Button>
          </div>
        </Modal>

        {/* Explicação dos cálculos */}
        <Card className="bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="w-5 h-5" />
              Como são calculados os valores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-sm">
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-950 dark:text-stone-50">1. CMV (Ficha Técnica)</p>
                <p className="text-stone-600 dark:text-stone-400">Soma dos ingredientes × custo × (1 + perda%)</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-950 dark:text-stone-50">2. Custos Variáveis</p>
                <p className="text-stone-600 dark:text-stone-400">Taxas, embalagens, comissões por venda</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-950 dark:text-stone-50">3. Rateio Fixos/Folha</p>
                <p className="text-stone-600 dark:text-stone-400">Proporcional ao faturamento do item</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-950 dark:text-stone-50">4. Custo Total</p>
                <p className="text-stone-600 dark:text-stone-400">CMV + Variáveis + Rateio</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-950 dark:text-stone-50">5. Por Canal</p>
                <p className="text-stone-600 dark:text-stone-400">Preço, taxas e lucro específicos</p>
              </div>
            </div>
            <div className="mt-4 p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
              <p className="font-medium text-stone-950 dark:text-stone-50 mb-2">Fórmula do Preço Sugerido:</p>
              <p className="font-mono text-lg text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 px-3 py-2 rounded">
                Preço Sugerido = Custo Total ÷ (1 - Margem Desejada %)
              </p>
              <p className="text-sm text-stone-500 dark:text-stone-400 mt-2">
                Exemplo: Custo Total R$ 20,00 + Margem Desejada 30% = R$ 20,00 ÷ 0,70 = R$ 28,57
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
