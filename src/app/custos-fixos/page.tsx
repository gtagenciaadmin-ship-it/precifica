'use client';

import { useState } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, Button, Badge, Input, Modal, Table } from '@/components/ui';
import { CustoFixoForm } from '@/components/forms';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useEmpresa } from '@/hooks/useEmpresa';
import { formatarMoeda } from '@/lib/calculos';
import { CATEGORIA_CUSTO_FIXO_LABELS } from '@/types';
import { Plus, Edit, Trash2, Calendar, DollarSign } from 'lucide-react';

export default function CustosFixosPage() {
  const { custos, loading, adicionar, editar, remover, alternarAtivo, total } = useCustosFixos();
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
              <DollarSign className="w-6 h-6 text-teal-600" />
              Custos Fixos Mensais
            </h1>
            <p className="text-stone-600 dark:text-stone-400 mt-1">
              Cadastre todos os custos fixos do seu negócio (aluguel, contas, empréstimos, etc.)
            </p>
          </div>
          <Button onClick={() => handleOpenModal()} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" />
            Novo Custo Fixo
          </Button>
        </div>

        {/* Resumo */}
        <Card>
          <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-2">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
                <DollarSign className="w-6 h-6 text-teal-600 dark:text-teal-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Total de Custos Fixos Ativos</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{formatarMoeda(total)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
              <Calendar className="w-4 h-4" />
              <span>{custosAtivos.length} custos ativos de {custos.length} total</span>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Custos Fixos */}
        <Card>
          <CardContent>
            {custos.length === 0 ? (
              <div className="text-center py-12">
                <DollarSign className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-stone-900 dark:text-white mb-1">
                  Nenhum custo fixo cadastrado
                </h3>
                <p className="text-stone-500 dark:text-stone-400 mb-4">
                  Comece adicionando seus custos fixos mensais como aluguel, contas, contador, etc.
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
                    <Badge variant="outline" size="sm">{CATEGORIA_CUSTO_FIXO_LABELS[row.categoria as keyof typeof CATEGORIA_CUSTO_FIXO_LABELS]}</Badge>
                  )},
                  { key: 'valor', header: 'Valor', align: 'right', render: (row) => formatarMoeda(row.valor) },
                  { key: 'dataVencimento', header: 'Vencimento', align: 'center', render: (row) => `Dia ${row.dataVencimento}` },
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
          title={editingCusto ? 'Editar Custo Fixo' : 'Novo Custo Fixo'}
          size="lg"
        >
          <CustoFixoForm custo={editingCusto} onSave={handleSave} loading={false} />
        </Modal>

        {/* Modal de Confirmação de Exclusão */}
        <Modal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          title="Excluir Custo Fixo"
          size="sm"
        >
          <p className="text-stone-600 dark:text-stone-300 mb-6">
            Tem certeza que deseja excluir este custo fixo? Esta ação não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="danger" onClick={confirmDelete}>Excluir</Button>
          </div>
        </Modal>

        {/* Dica */}
        <Card className="bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800">
          <CardContent className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <p className="font-medium text-teal-800 dark:text-teal-300">Dica</p>
              <p className="text-sm text-teal-700 dark:text-teal-400 mt-1">
                Custos fixos são aqueles que não variam com o volume de vendas, como aluguel, salários da administração,
                contador, software de gestão, empréstimos e contas de consumo (água, luz, internet).
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}