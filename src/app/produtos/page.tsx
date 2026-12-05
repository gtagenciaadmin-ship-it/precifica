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
import { CATEGORIA_PRODUTO_LABELS } from '@/types';
import { formatarMoeda, formatarPercentual, formatarNumero, calcularCustoVariavelPorVenda, calcularPrecoSugerido, calcularMargemLucro, calcularTotalCustosFixos, calcularTotalFolha, calcularRateioCustosFixosFolha } from '@/lib/calculos';
import { Plus, Edit, Trash2, Box, Calculator, TrendingUp, AlertTriangle, Target } from 'lucide-react';

export default function ProdutosPage() {
  const { custos: custosVariaveis } = useCustosVariaveis();
  const { custos: custosFixos } = useCustosFixos();
  const { funcionarios, total: totalFolha } = useFuncionarios(useConfiguracoes().config);
  const { config } = useConfiguracoes();
  const { empresa } = useEmpresa();
  const { produtos, loading, adicionar, editar, remover, alternarAtivo, calcularCustoTotal, calcularPrecoSugeridoProduto, calcularMargemAtual, getProdutoComCalculos } = useProdutos(
    custosVariaveis,
    custosFixos,
    funcionarios,
    config
  );

  const [showModal, setShowModal] = useState(false);
  const [editingProduto, setEditingProduto] = useState<typeof produtos[0] | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleOpenModal = (produto?: typeof produtos[0]) => {
    setEditingProduto(produto || null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProduto(null);
  };

  const handleSave = (dados: Parameters<typeof adicionar>[0]) => {
    if (editingProduto) {
      editar(editingProduto.id, dados);
    } else {
      adicionar(dados);
    }
    handleCloseModal();
  };

  const handleDelete = (id: string) => {
    setDeleteConfirm(id);
  };

  const confirmDelete = () => {
    if (deleteConfirm) {
      remover(deleteConfirm);
      setDeleteConfirm(null);
    }
  };

  const produtosAtivos = produtos.filter(p => p.ativo);
  const produtosInativos = produtos.filter(p => !p.ativo);

  // Calcular totais
  const totalFaturamento = produtosAtivos.reduce((sum, p) => sum + p.precoVendaAtual * p.quantidadeVendidaMes, 0);
  const totalCustoDireto = produtosAtivos.reduce((sum, p) => sum + p.custoDireto * p.quantidadeVendidaMes, 0);

  if (loading) {
    return (
      <Layout>
        <div className="max-w-6xl mx-auto space-y-6">
          <Card className="animate-pulse">
            <CardContent className="h-96" />
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Box className="w-6 h-6 text-blue-600" />
              Produtos e Serviços
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Cadastre seus itens, defina custos e veja o preço sugerido baseado na margem desejada
            </p>
          </div>
          <Button onClick={() => handleOpenModal()} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" />
            Novo Produto/Serviço
          </Button>
        </div>

        {/* Resumo */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Box className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Itens Ativos</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{produtosAtivos.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Faturamento Total</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatarMoeda(totalFaturamento)}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                <Calculator className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Custo Direto Total</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatarMoeda(totalCustoDireto)}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Target className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Margem Desejada Média</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {produtosAtivos.length > 0
                    ? formatarPercentual(produtosAtivos.reduce((s, p) => s + p.margemLucroDesejada, 0) / produtosAtivos.length)
                    : '—'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-cyan-100 dark:bg-cyan-900/30 rounded-lg">
                <Box className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Qtd. Total Vendida</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatarNumero(produtosAtivos.reduce((s, p) => s + p.quantidadeVendidaMes, 0))}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabela de Produtos */}
        <Card>
          <CardContent>
            {produtos.length === 0 ? (
              <div className="text-center py-12">
                <Box className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">
                  Nenhum produto/serviço cadastrado
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  Cadastre seus produtos ou serviços para calcular custos totais, preços sugeridos e lucratividade.
                </p>
                <Button onClick={() => handleOpenModal()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Primeiro Item
                </Button>
              </div>
            ) : (
              <Table
                columns={[
                  { key: 'nome', header: 'Produto/Serviço', className: 'font-medium', render: (row) => (
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{row.nome}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{CATEGORIA_PRODUTO_LABELS[row.categoria as keyof typeof CATEGORIA_PRODUTO_LABELS]}</p>
                    </div>
                  )},
                  { key: 'custoDireto', header: 'Custo Direto', align: 'right', render: (row) => formatarMoeda(row.custoDireto) },
                  { key: 'precoVendaAtual', header: 'Preço Atual', align: 'right', render: (row) => formatarMoeda(row.precoVendaAtual) },
                  { key: 'precoSugerido', header: 'Preço Sugerido', align: 'right', render: (row) => {
                    const item = getProdutoComCalculos(row);
                    return (
                      <span className="font-medium text-blue-600 dark:text-blue-400">
                        {formatarMoeda(item.precoSugerido)}
                      </span>
                    );
                  }},
                  { key: 'quantidadeVendidaMes', header: 'Qtd./Mês', align: 'center', render: (row) => formatarNumero(row.quantidadeVendidaMes) },
                  { key: 'margemAtual', header: 'Margem Atual', align: 'center', render: (row) => {
                    const item = getProdutoComCalculos(row);
                    const cor = item.margemAtual >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
                    return (
                      <span className={`font-medium ${cor}`}>
                        {formatarPercentual(item.margemAtual)}
                      </span>
                    );
                  }},
                  { key: 'margemDesejada', header: 'Margem Desejada', align: 'center', render: (row) => formatarPercentual(row.margemLucroDesejada) },
                  { key: 'lucro', header: 'Lucro/Unid.', align: 'right', render: (row) => {
                    const item = getProdutoComCalculos(row);
                    const lucroUnid = item.precoVendaAtual - item.custoTotal;
                    const cor = lucroUnid >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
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
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                        aria-label="Editar"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(row.id)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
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
            )}
          </CardContent>
        </Card>

        {/* Modal de Cadastro/Edição */}
        <Modal
          isOpen={showModal}
          onClose={handleCloseModal}
          title={editingProduto ? 'Editar Produto/Serviço' : 'Novo Produto/Serviço'}
          size="xl"
        >
          <ProdutoForm produto={editingProduto} custosVariaveis={custosVariaveis} onSave={handleSave} loading={false} />
        </Modal>

        {/* Modal de Confirmação de Exclusão */}
        <Modal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          title="Excluir Produto/Serviço"
          size="sm"
        >
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="danger" onClick={confirmDelete}>Excluir</Button>
          </div>
        </Modal>

        {/* Explicação dos cálculos */}
        <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="w-5 h-5" />
              Como são calculados os valores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div className="p-3 bg-white dark:bg-gray-800 rounded-lg">
                <p className="font-medium text-gray-900 dark:text-white">1. Custo Direto</p>
                <p className="text-gray-600 dark:text-gray-400">Custo de compra ou produção do item</p>
              </div>
              <div className="p-3 bg-white dark:bg-gray-800 rounded-lg">
                <p className="font-medium text-gray-900 dark:text-white">2. Custos Variáveis</p>
                <p className="text-gray-600 dark:text-gray-400">Taxas, embalagens, comissões aplicáveis ao item</p>
              </div>
              <div className="p-3 bg-white dark:bg-gray-800 rounded-lg">
                <p className="font-medium text-gray-900 dark:text-white">3. Rateio Fixos/Folha</p>
                <p className="text-gray-600 dark:text-gray-400">Proporcional ao faturamento do item</p>
              </div>
              <div className="p-3 bg-white dark:bg-gray-800 rounded-lg">
                <p className="font-medium text-gray-900 dark:text-white">4. Custo Total</p>
                <p className="text-gray-600 dark:text-gray-400">Soma de todos os custos acima</p>
              </div>
            </div>
            <div className="mt-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <p className="font-medium text-gray-900 dark:text-white mb-2">Fórmula do Preço Sugerido:</p>
              <p className="font-mono text-lg text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-3 py-2 rounded">
                Preço Sugerido = Custo Total ÷ (1 - Margem Desejada %)
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Exemplo: Custo Total R$ 20,00 + Margem Desejada 30% = R$ 20,00 ÷ 0,70 = R$ 28,57
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}