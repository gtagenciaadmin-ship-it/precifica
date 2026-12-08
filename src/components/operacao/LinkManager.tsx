'use client';

import { useState } from 'react';
import { Button, Input, Card, CardHeader, CardTitle, CardContent, Badge, Modal, Table, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui';
import { Plus, Copy, Trash2, Eye, AlertTriangle, Calendar, Link as LinkIcon, X, CheckCircle, Loader2, ExternalLink } from 'lucide-react';
import { LinkOperacional, ValidadeLink } from '@/types/operacao';
import { linkEstaValido, calcularDataExpiracao } from '@/lib/operacao';
import { formatarData, formatarDataHora } from '@/lib/calculos';
import { clsx } from 'clsx';
import { useToast } from '@/hooks/useToast';

interface LinkManagerProps {
  checklists: { id: string; nome: string }[];
  onCriar: (dados: any) => void;
  onAtualizar: (id: string, dados: any) => void;
  onRevogar: (id: string) => void;
  onCopiarLink: (url: string) => void;
  carregando?: boolean;
}

const VALIDADE_OPCOES: { value: ValidadeLink; label: string; descricao: string }[] = [
  { value: 'diaria', label: 'Diária (24h)', descricao: 'Expira ao final do dia' },
  { value: 'semanal', label: 'Semanal (7 dias)', descricao: 'Expira em 7 dias' },
  { value: 'mensal', label: 'Mensal (30 dias)', descricao: 'Expira em 30 dias' },
  { value: 'personalizada', label: 'Data personalizada', descricao: 'Você escolhe a data de expiração' },
  { value: 'ate_revogar', label: 'Até revogar', descricao: 'Não expira automaticamente' },
];

export function LinkManager({
  checklists,
  onCriar,
  onAtualizar,
  onRevogar,
  onCopiarLink,
  carregando,
}: LinkManagerProps) {
  const { showToast } = useToast();
  const [mostrarModal, setMostrarModal] = useState(false);
  const [editando, setEditando] = useState<LinkOperacional | null>(null);
  const [nome, setNome] = useState('');
  const [validade, setValidade] = useState<ValidadeLink>('diaria');
  const [dataExpiracao, setDataExpiracao] = useState('');
  const [checklistModeloId, setChecklistModeloId] = useState('');

  const abrirModalCriar = () => {
    setEditando(null);
    setNome('');
    setValidade('diaria');
    setDataExpiracao('');
    setChecklistModeloId('');
    setMostrarModal(true);
  };

  const abrirModalEditar = (link: LinkOperacional) => {
    setEditando(link);
    setNome(link.nome);
    setValidade(link.validade);
    setDataExpiracao(link.dataExpiracao ? link.dataExpiracao.split('T')[0] : '');
    setChecklistModeloId(link.checklistModeloId || '');
    setMostrarModal(true);
  };

  const fecharModal = () => {
    setMostrarModal(false);
    setEditando(null);
  };

  const handleSalvar = () => {
    if (!nome.trim()) return;

    const dados = {
      nome: nome.trim(),
      validade,
      dataExpiracaoPersonalizada: validade === 'personalizada' ? dataExpiracao : undefined,
      checklistModeloId: checklistModeloId || undefined,
    };

    if (editando) {
      onAtualizar(editando.id, dados);
    } else {
      onCriar(dados);
    }
    fecharModal();
  };

  const gerarUrlCompleta = (token: string) => {
    if (typeof window === 'undefined') return '';
    const base = window.location.origin;
    return `${base}/op/${token}`;
  };

  const copiarLink = (token: string) => {
    const url = gerarUrlCompleta(token);
    navigator.clipboard.writeText(url);
    onCopiarLink(url);
    showToast('success', 'Link copiado para a área de transferência!');
  };

  const confirmarRevogacao = (link: LinkOperacional) => {
    if (confirm(`Revogar o link "${link.nome}"? Os funcionários não poderão mais acessá-lo.`)) {
      onRevogar(link.id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-950 dark:text-stone-50 flex items-center gap-2">
            <LinkIcon className="w-6 h-6 text-teal-600" />
            Links Operacionais
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm mt-1">
            Crie links únicos para funcionários acessarem checklists e lista de compras sem login
          </p>
        </div>
        <Button onClick={abrirModalCriar} loading={carregando} className="min-h-[44px] touch-manipulation">
          <Plus className="w-4 h-4 mr-2" />
          Novo Link
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table
            columns={[
              { key: 'nome', header: 'Nome', className: 'font-medium', render: (row: LinkOperacional) => (
                <div>
                  <p className="font-medium">{row.nome}</p>
                  {row.checklistModeloId && (
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Checklist: {checklists.find(c => c.id === row.checklistModeloId)?.nome || 'Desconhecido'}
                    </p>
                  )}
                </div>
              )},
              { key: 'validade', header: 'Validade', align: 'center', render: (row: LinkOperacional) => {
                const opcao = VALIDADE_OPCOES.find(v => v.value === row.validade);
                return (
                  <Badge variant="info" size="sm" className="min-w-[100px]">
                    {opcao?.label || row.validade}
                  </Badge>
                );
              }},
              { key: 'expiracao', header: 'Expira em', align: 'center', render: (row: LinkOperacional) => {
                if (!row.dataExpiracao) return <span className="text-stone-500">Não expira</span>;
                const exp = new Date(row.dataExpiracao);
                const agora = new Date();
                const expirado = exp < agora;
                return (
                  <span className={clsx(expirado ? 'text-red-600' : 'text-stone-600 dark:text-stone-400')}>
                    {formatarDataHora(row.dataExpiracao)}
                    {expirado && <AlertTriangle className="w-3 h-3 ml-1 inline" />}
                  </span>
                );
              }},
              { key: 'status', header: 'Status', align: 'center', render: (row: LinkOperacional) => {
                const valido = linkEstaValido(row);
                return (
                  <Badge variant={valido ? 'success' : 'danger'} size="sm">
                    {valido ? 'Ativo' : row.revogadoEm ? 'Revogado' : 'Expirado'}
                  </Badge>
                );
              }},
              { key: 'acessos', header: 'Acessos', align: 'center', render: (row: LinkOperacional) => row.acessos },
              { key: 'ultimoAcesso', header: 'Último acesso', align: 'center', render: (row: LinkOperacional) =>
                row.ultimoAcesso ? formatarDataHora(row.ultimoAcesso) : '—'
              },
              { key: 'actions', header: 'Ações', align: 'center', render: (row: LinkOperacional) => (
                <div className="flex items-center justify-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copiarLink(row.token)}
                    className="min-h-[36px] min-w-[36px] touch-manipulation"
                    title="Copiar link"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const url = gerarUrlCompleta(row.token);
                      window.open(url, '_blank');
                    }}
                    disabled={!linkEstaValido(row)}
                    className="min-h-[36px] min-w-[36px] touch-manipulation"
                    title="Abrir link"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => abrirModalEditar(row)}
                    className="min-h-[36px] min-w-[36px] touch-manipulation"
                    title="Editar"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => confirmarRevogacao(row)}
                    disabled={!linkEstaValido(row)}
                    className="min-h-[36px] min-w-[36px] touch-manipulation text-red-500"
                    title="Revogar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              )},
            ]}
            data={[]}
            keyExtractor={(row: LinkOperacional) => row.id}
            striped
            hoverable
          />
        </CardContent>
      </Card>

      <Modal
        isOpen={mostrarModal}
        onClose={fecharModal}
        title={editando ? 'Editar Link Operacional' : 'Novo Link Operacional'}
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Nome do Link *
            </label>
            <Input
              value={nome}
              onChange={(value) => setNome(value)}
              placeholder="Ex: Checklist Fechamento - Diário"
              className="min-h-[44px]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Checklist Vinculado (opcional)
            </label>
            <Select value={checklistModeloId} onValueChange={setChecklistModeloId}>
              <SelectTrigger className="min-h-[44px]">
                <SelectValue placeholder="Nenhum (funcionário vê apenas Lista de Compras)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Nenhum - Apenas Lista de Compras</SelectItem>
                {checklists.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Se selecionado, o funcionário verá a aba "Afazeres" com este checklist
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Validade do Link *
            </label>
            <Select value={validade} onValueChange={(value) => setValidade(value as ValidadeLink)}>
              <SelectTrigger className="min-h-[44px]">
                <SelectValue placeholder="Selecione a validade" />
              </SelectTrigger>
              <SelectContent>
                {VALIDADE_OPCOES.map(v => (
                  <SelectItem key={v.value} value={v.value}>
                    <div>
                      <p className="font-medium">{v.label}</p>
                      <p className="text-xs text-stone-500">{v.descricao}</p>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {validade === 'personalizada' && (
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Data de Expiração *
              </label>
              <Input
                type="date"
                value={dataExpiracao}
                onChange={(value) => setDataExpiracao(value)}
                min={new Date().toISOString().split('T')[0]}
                className="min-h-[44px]"
              />
            </div>
          )}

          <div className="p-3 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-lg">
            <p className="text-sm text-teal-800 dark:text-teal-300">
              <strong>Como funciona:</strong> O link gerado será único (token de 64 caracteres) e não expõe o ID da empresa.
              O funcionário abre, informa o nome e executa as tarefas/adiciona compras. Você acompanha tudo aqui.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-700">
            <Button variant="outline" onClick={fecharModal} className="min-h-[44px]">
              Cancelar
            </Button>
            <Button onClick={handleSalvar} loading={carregando} className="min-h-[44px]">
              {editando ? 'Salvar alterações' : 'Criar Link'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}