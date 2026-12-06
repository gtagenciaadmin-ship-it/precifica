'use client';

import { useState } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, Button, Badge, Modal, Table } from '@/components/ui';
import { CustoVariavelForm } from '@/components/forms';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useEmpresa } from '@/hooks/useEmpresa';
import { CATEGORIA_CUSTO_VARIAVEL_LABELS, TIPO_CALCULO_VARIAVEL_LABELS } from '@/types';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';
import { Plus, Edit, Trash2, Package, Percent, Tag } from 'lucide-react';

export default function CustosVariaveisPage() {
  const { custos, loading, adicionar, editar, remover, alternarAtivo } = useCustosVariaveis();
  const { empresa } = useEmpresa();
  const [showModal, setShowModal] = useState(false);
  const [editingCusto, setEditingCusto] = useState<typeof custos[0] | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleOpenModal = (custo?: typeof custos[0]) => {
    setEditingCusto(custo || null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCusto(null);
  };

  const handleSave = (dados: Parameters<typeof adicionar>[0]) => {
    if (editingCusto) {
      editar(editingCusto.id, dados);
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

  const custosAtivos = custos.filter(c => c.ativo);
  const custosInativos = custos.filter(c => !c.ativo);

  if (loading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto space-y-6">
          <Card className="animate-pulse">
            <CardContent className="h-96" />
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Package className="w-6 h-6 text-teal-600" />
              Custos Variáveis
            </h1>
            <p className="text-stone-600 dark:text-stone-400 mt-1">
              Cadastre custos que variam conforme as vendas (taxas, comissões, embalagens, frete, impostos)
            </p>
          </div>
          <Button onClick={() => handleOpenModal()} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" />
            Novo Custo Variável
          </Button>
        </div>

        {/* Resumo */}
        <Card>
          <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-2">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
                <Package className="w-6 h-6 text-teal-600 dark:text-teal-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Custos Variáveis Cadastrados</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{custosAtivos.length} ativos de {custos.length}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
              <Tag className="w-4 h-4" />
              <span>Aplicados aos produtos/serviços no cadastro</span>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Custos Variáveis */}
        <Card>
          <CardContent>
            {custos.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-stone-900 dark:text-white mb-1">
                  Nenhum custo variável cadastrado
                </h3>
                <p className="text-stone-500 dark:text-stone-400 mb-4">
                  Adicione custos que variam com as vendas: taxas de cartão, delivery, embalagens, comissões, impostos.
                </p>
                <Button onClick={() => handleOpenModal()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Primeiro Custo
                </Button>
              </div>
            ) : (
              <Table
                columns={[
                  { key: 'nome', header: 'Nome', className: 'font-medium' },
                  { key: 'categoria', header: 'Categoria', render: (row) => (
                    <Badge variant="outline" size="sm">{CATEGORIA_CUSTO_VARIAVEL_LABELS[row.categoria as keyof typeof CATEGORIA_CUSTO_VARIAVEL_LABELS]}</Badge>
                  )},
                  { key: 'tipoCalculo', header: 'Tipo de Cálculo', render: (row) => (
                    <Badge variant="info" size="sm">{TIPO_CALCULO_VARIAVEL_LABELS[row.tipoCalculo as keyof typeof TIPO_CALCULO_VARIAVEL_LABELS]}</Badge>
                  )},
                  { key: 'valor', header: 'Valor', align: 'right', render: (row) => (
                    row.tipoCalculo === 'fixo_por_venda'
                      ? formatarMoeda(row.valor)
                      : formatarPercentual(row.valor)
                  )},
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
                data={custos}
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
          title={editingCusto ? 'Editar Custo Variável' : 'Novo Custo Variável'}
          size="lg"
        >
          <CustoVariavelForm custo={editingCusto} onSave={handleSave} loading={false} />
        </Modal>

        {/* Modal de Confirmação de Exclusão */}
        <Modal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          title="Excluir Custo Variável"
          size="sm"
        >
          <p className="text-stone-600 dark:text-stone-300 mb-6">
            Tem certeza que deseja excluir este custo variável? Esta ação não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="danger" onClick={confirmDelete}>Excluir</Button>
          </div>
        </Modal>

        {/* Explicação dos tipos de cálculo */}
        <Card className="bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="w-5 h-5" />
              Tipos de Cálculo de Custos Variáveis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                    <Tag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h4 className="font-semibold text-stone-900 dark:text-white">Valor Fixo por Venda</h4>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  Valor fixo cobrado a cada unidade vendida. Ex: R$ 3,50 de embalagem por prato.
                </p>
              </div>
              <div className="p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
                    <Percent className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  </div>
                  <h4 className="font-semibold text-stone-900 dark:text-white">% sobre Preço de Venda</h4>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  Percentual aplicado sobre o preço de venda do item. Ex: 3,5% de taxa de cartão.
                </p>
              </div>
              <div className="p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                    <Percent className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <h4 className="font-semibold text-stone-900 dark:text-white">% sobre Faturamento</h4>
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  Percentual aplicado sobre o faturamento total. Ex: 2% de taxa de plataforma sobre faturamento.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Exemplos de custos variáveis comuns */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              Exemplos de Custos Variáveis Comuns
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { nome: 'Taxa de Cartão (Crédito)', categoria: 'taxa_maquininha', tipo: 'percentual_preco', valor: '3,5%', desc: 'Taxa da maquininha para vendas no crédito à vista' },
                { nome: 'Taxa de Cartão (Parcelado)', categoria: 'taxa_maquininha', tipo: 'percentual_preco', valor: '4,5% a 6%', desc: 'Taxa maior para vendas parceladas' },
                { nome: 'Taxa de Débito', categoria: 'taxa_maquininha', tipo: 'percentual_preco', valor: '1,9%', desc: 'Taxa da maquininha para vendas no débito' },
                { nome: 'Taxa Pix', categoria: 'taxa_pix', tipo: 'percentual_preco', valor: '0,99%', desc: 'Taxa do Pix (varia por instituição)' },
                { nome: 'Taxa iFood/Rappi', categoria: 'taxa_delivery', tipo: 'percentual_preco', valor: '27% a 30%', desc: 'Comissão dos apps de delivery' },
                { nome: 'Embalagem Delivery', categoria: 'embalagem', tipo: 'fixo_por_venda', valor: 'R$ 3,50', desc: 'Caixa, sacola, talheres, guardanapo' },
                { nome: 'Frete Próprio', categoria: 'frete', tipo: 'fixo_por_venda', valor: 'R$ 5,00', desc: 'Custo de entrega com frota própria' },
                { nome: 'Comissão Vendedor', categoria: 'comissao_vendedor', tipo: 'percentual_preco', valor: '5% a 10%', desc: 'Comissão sobre vendas de vendedores' },
                { nome: 'Impostos (Simples)', categoria: 'impostos_venda', tipo: 'percentual_preco', valor: '4% a 16%', desc: 'Alíquota do Simples Nacional conforme anexo' },
              ].map((item, i) => (
                <div key={i} className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-stone-900 dark:text-white">{item.nome}</p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">{item.desc}</p>
                    </div>
                    <span className="text-sm font-semibold text-teal-600 dark:text-teal-400 whitespace-nowrap">{item.valor}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}