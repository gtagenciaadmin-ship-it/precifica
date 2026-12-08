'use client';

import { useState } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, Button, Badge, Modal, Table } from '@/components/ui';
import { FuncionarioForm } from '@/components/forms';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { useEmpresa } from '@/hooks/useEmpresa';
import { formatarMoeda, formatarPercentual, calcularCustoFuncionario } from '@/lib/calculos';
import { Plus, Edit, Trash2, Users, Calculator, CreditCard } from 'lucide-react';

export default function FolhaPage() {
  const { config } = useConfiguracoes();
  const { funcionarios, loading, adicionar, editar, remover, alternarAtivo, total, getCustoFuncionario } = useFuncionarios(config);
  const { empresa } = useEmpresa();
  const [showModal, setShowModal] = useState(false);
  const [editingFunc, setEditingFunc] = useState<typeof funcionarios[0] | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleOpenModal = (func?: typeof funcionarios[0]) => {
    setEditingFunc(func || null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingFunc(null);
  };

  const handleSave = (dados: Parameters<typeof adicionar>[0]) => {
    if (editingFunc) {
      editar(editingFunc.id, dados);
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

  const funcionariosAtivos = funcionarios.filter(f => f.ativo);
  const funcionariosInativos = funcionarios.filter(f => !f.ativo);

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
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-teal-600" />
              Folha de Pagamento
            </h1>
            <p className="text-stone-600 dark:text-stone-400 mt-1">
              Cadastre seus funcionários e veja o custo real de cada um (incluindo encargos e benefícios)
            </p>
          </div>
          <Button onClick={() => handleOpenModal()} className="w-full sm:w-auto">
            <Plus className="w-4 h-4" />
            Novo Funcionário
          </Button>
        </div>

        {/* Resumo */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
                <Users className="w-6 h-6 text-teal-600 dark:text-teal-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Funcionários Ativos</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{funcionariosAtivos.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                <Calculator className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Total da Folha (com encargos)</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{formatarMoeda(total)}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <CreditCard className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Encargos Padrão</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">{formatarPercentual(config.encargosTrabalhistasPadrao)}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <CreditCard className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-stone-600 dark:text-stone-400">Média por Funcionário</p>
                <p className="text-2xl font-bold text-stone-900 dark:text-white">
                  {funcionariosAtivos.length > 0 ? formatarMoeda(total / funcionariosAtivos.length) : '—'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabela de Funcionários */}
        <Card>
          <CardContent>
            {funcionarios.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-stone-900 dark:text-white mb-1">
                  Nenhum funcionário cadastrado
                </h3>
                <p className="text-stone-500 dark:text-stone-400 mb-4">
                  Adicione seus funcionários para calcular o custo real da folha incluindo encargos, benefícios e provisões.
                </p>
                <Button onClick={() => handleOpenModal()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Primeiro Funcionário
                </Button>
              </div>
            ) : (
              <Table
                columns={[
                  { key: 'nome', header: 'Nome', className: 'font-medium' },
                  { key: 'cargo', header: 'Cargo' },
                  { key: 'salarioBruto', header: 'Salário Bruto', align: 'right', render: (row) => formatarMoeda(row.salarioBruto) },
                  { key: 'beneficios', header: 'Benefícios', align: 'right', render: (row) => formatarMoeda(row.beneficios + row.valeTransporte + row.valeAlimentacao) },
                  { key: 'encargos', header: 'Encargos (%)', align: 'center', render: (row) => formatarPercentual(row.encargosTrabalhistas + row.inssPatronal + row.fgts) },
                  { key: 'comissoes', header: 'Comissões', align: 'right', render: (row) => formatarMoeda(row.comissoes) },
                  { key: 'custoTotal', header: 'Custo Total', align: 'right', render: (row) => {
                    const custo = getCustoFuncionario(row.id);
                    return <span className="font-semibold">{formatarMoeda(custo)}</span>;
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
                data={funcionarios}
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
          title={editingFunc ? 'Editar Funcionário' : 'Novo Funcionário'}
          size="xl"
        >
          <FuncionarioForm funcionario={editingFunc} configuracoes={config} onSave={handleSave} loading={false} />
        </Modal>

        {/* Modal de Confirmação de Exclusão */}
        <Modal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          title="Excluir Funcionário"
          size="sm"
        >
          <p className="text-stone-600 dark:text-stone-300 mb-6">
            Tem certeza que deseja excluir este funcionário? Esta ação não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>Cancelar</Button>
            <Button variant="danger" onClick={confirmDelete}>Excluir</Button>
          </div>
        </Modal>

        {/* Detalhamento de encargos */}
        <Card className="bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="w-5 h-5" />
              Como é calculado o custo total do funcionário
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-900 dark:text-white">Salário Bruto</p>
                <p className="text-stone-600 dark:text-stone-400">Base para cálculo de todos os encargos</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-900 dark:text-white">Encargos Trabalhistas</p>
                <p className="text-stone-600 dark:text-stone-400">INSS Patronal + FGTS + Outros ({formatarPercentual(config.encargosTrabalhistasPadrao)}%)</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-900 dark:text-white">Benefícios</p>
                <p className="text-stone-600 dark:text-stone-400">Vale-transporte, Vale-alimentação, Plano de saúde, etc.</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-900 dark:text-white">Provisões</p>
                <p className="text-stone-600 dark:text-stone-400">13º salário (1/12) + Férias + 1/3 (1.33/12)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}