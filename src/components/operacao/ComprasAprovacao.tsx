'use client';

import { useState, useMemo } from 'react';
import { Button, Input, Card, CardHeader, CardTitle, CardContent, Badge, Table, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Modal } from '@/components/ui';
import { CheckCircle, Truck, X, Eye, Loader2, Filter, Package, Download } from 'lucide-react';
import { ItemCompraOperacao, ItemCompraAgrupado, StatusItemCompra, PrioridadeItem } from '@/types/operacao';
import { formatarStatusItemCompra, formatarPrioridade, formatarUnidade, corStatusItemCompra, corPrioridade, agruparItensCompra } from '@/hooks/useOperacao';
import { clsx } from 'clsx';

interface ComprasAprovacaoProps {
  itens: ItemCompraOperacao[];
  onAtualizarStatus: (id: string, status: StatusItemCompra) => void;
  onVerDetalhes?: (item: ItemCompraOperacao) => void;
  filtro?: { status?: StatusItemCompra; prioridade?: PrioridadeItem; busca?: string };
  carregando?: boolean;
}

const STATUS_OPCOES: { value: StatusItemCompra; label: string }[] = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'comprado', label: 'Comprado' },
  { value: 'ignorado', label: 'Ignorado' },
];

const PRIORIDADE_OPCOES: { value: PrioridadeItem; label: string }[] = [
  { value: 'urgente', label: 'Urgente' },
  { value: 'normal', label: 'Normal' },
  { value: 'baixa', label: 'Baixa' },
];

export function ComprasAprovacao({
  itens,
  onAtualizarStatus,
  onVerDetalhes,
  filtro,
  carregando,
}: ComprasAprovacaoProps) {
  const [verAgrupado, setVerAgrupado] = useState(true);
  const [itemDetalhes, setItemDetalhes] = useState<ItemCompraOperacao | null>(null);

  const itensFiltrados = useMemo(() => {
    let resultado = [...itens];
    if (filtro?.status) resultado = resultado.filter(i => i.status === filtro.status);
    if (filtro?.prioridade) resultado = resultado.filter(i => i.prioridade === filtro.prioridade);
    if (filtro?.busca) {
      const busca = filtro.busca.toLowerCase();
      resultado = resultado.filter(i =>
        i.produto.toLowerCase().includes(busca) ||
        i.funcionarioNome.toLowerCase().includes(busca)
      );
    }
    return resultado;
  }, [itens, filtro]);

  const itensAgrupados = useMemo(() => agruparItensCompra(itensFiltrados), [itensFiltrados]);

  const handleVerDetalhes = (item: ItemCompraOperacao) => {
    setItemDetalhes(item);
    onVerDetalhes?.(item);
  };

  const handleMudarStatus = (item: ItemCompraOperacao, novoStatus: StatusItemCompra) => {
    onAtualizarStatus(item.id, novoStatus);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant={verAgrupado ? 'secondary' : 'outline'}
            onClick={() => setVerAgrupado(true)}
            className="min-h-[44px] touch-manipulation"
          >
            <Package className="w-4 h-4 mr-2" />
            Agrupado ({itensAgrupados.length})
          </Button>
          <Button
            variant={!verAgrupado ? 'secondary' : 'outline'}
            onClick={() => setVerAgrupado(false)}
            className="min-h-[44px] touch-manipulation"
          >
            <Eye className="w-4 h-4 mr-2" />
            Individual ({itensFiltrados.length})
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Select value={filtro?.status || 'todos'} onValueChange={v => { /* filtro handled by parent */ }}>
            <SelectTrigger className="w-48 min-h-[44px]">
              <SelectValue placeholder="Todos status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              {STATUS_OPCOES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filtro?.prioridade || 'todas'} onValueChange={v => { /* filtro handled by parent */ }}>
            <SelectTrigger className="w-40 min-h-[44px]">
              <SelectValue placeholder="Prioridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas</SelectItem>
              {PRIORIDADE_OPCOES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {verAgrupado ? (
        <Card>
          <CardContent className="p-0">
            {itensAgrupados.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                <p className="text-stone-500 dark:text-stone-400">Nenhum item encontrado</p>
              </div>
            ) : (
              <div className="divide-y divide-stone-200 dark:divide-stone-700">
                {itensAgrupados.map((grupo, idx) => (
                  <div key={idx} className="p-4 hover:bg-stone-50 dark:hover:bg-stone-800/50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                          <Package className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div>
                          <p className="font-semibold text-stone-900 dark:text-stone-100">{grupo.produto}</p>
                          <p className="text-sm text-stone-500 dark:text-stone-400">
                            {grupo.quantidadeTotal} {grupo.unidade} • {grupo.funcionarios.length} funcionário{grupo.funcionarios.length !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={corPrioridade(grupo.prioridadeMaxima)}>{formatarPrioridade(grupo.prioridadeMaxima)}</Badge>
                        <Badge className={corStatusItemCompra(grupo.itens[0].status)}>{formatarStatusItemCompra(grupo.itens[0].status)}</Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                      <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                        <p className="text-stone-500 dark:text-stone-400">Total</p>
                        <p className="font-semibold">{grupo.quantidadeTotal} {grupo.unidade}</p>
                      </div>
                      <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                        <p className="text-stone-500 dark:text-stone-400">Itens</p>
                        <p className="font-semibold">{grupo.itens.length}</p>
                      </div>
                      <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                        <p className="text-stone-500 dark:text-stone-400">Funcionários</p>
                        <p className="font-semibold">{grupo.funcionarios.join(', ')}</p>
                      </div>
                      <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg flex items-center justify-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMudarStatus(grupo.itens[0], grupo.itens[0].status === 'pendente' ? 'aprovado' : 'pendente')}
                          className="min-h-[40px] touch-manipulation"
                        >
                          {grupo.itens[0].status === 'pendente' ? (
                            <>
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Aprovar todos
                            </>
                          ) : (
                            <>
                              <Truck className="w-4 h-4 mr-1" />
                              Marcar comprados
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1">
                        <Eye className="w-4 h-4" />
                        Ver detalhes ({grupo.itens.length})
                      </summary>
                      <div className="mt-2 space-y-2">
                        {grupo.itens.map((item, i) => (
                          <div key={i} className="flex items-center justify-between p-2 bg-stone-50 dark:bg-stone-800 rounded text-sm">
                            <div className="flex items-center gap-3">
                              <span>{item.quantidade} {formatarUnidade(item.unidade)}</span>
                              <Badge variant={item.prioridade === 'urgente' ? 'danger' : item.prioridade === 'normal' ? 'warning' : 'info'} size="sm">
                                {formatarPrioridade(item.prioridade)}
                              </Badge>
                              <Badge className={corStatusItemCompra(item.status)} size="sm">
                                {formatarStatusItemCompra(item.status)}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 text-stone-500 dark:text-stone-400">
                              <span>{item.funcionarioNome}</span>
                              <Button variant="ghost" size="sm" onClick={() => handleMudarStatus(item, item.status === 'pendente' ? 'aprovado' : item.status === 'aprovado' ? 'comprado' : 'pendente')} className="min-h-[32px]">
                                {item.status === 'pendente' ? <CheckCircle className="w-4 h-4" /> : item.status === 'aprovado' ? <Truck className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table
              columns={[
                { key: 'produto', header: 'Produto', className: 'font-medium' },
                { key: 'qtdUnidade', header: 'Qtd/Un', align: 'center', render: (row) => `${row.quantidade} ${formatarUnidade(row.unidade)}` },
                { key: 'prioridade', header: 'Prioridade', align: 'center', render: (row) => (
                  <Badge className={corPrioridade(row.prioridade)} size="sm">{formatarPrioridade(row.prioridade)}</Badge>
                )},
                { key: 'status', header: 'Status', align: 'center', render: (row) => (
                  <Badge className={corStatusItemCompra(row.status)} size="sm">{formatarStatusItemCompra(row.status)}</Badge>
                )},
                { key: 'funcionario', header: 'Funcionário', render: (row) => row.funcionarioNome },
                { key: 'data', header: 'Data', align: 'center', render: (row) => new Date(row.criadoEm).toLocaleDateString('pt-BR') },
                { key: 'actions', header: '', align: 'center', render: (row) => (
                  <div className="flex items-center justify-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => handleMudarStatus(row, row.status === 'pendente' ? 'aprovado' : row.status === 'aprovado' ? 'comprado' : 'pendente')} className="min-h-[36px] min-w-[36px]">
                      {row.status === 'pendente' && <CheckCircle className="w-4 h-4" />}
                      {row.status === 'aprovado' && <Truck className="w-4 h-4" />}
                      {row.status === 'comprado' && <CheckCircle className="w-4 h-4" />}
                      {row.status === 'ignorado' && <X className="w-4 h-4" />}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleVerDetalhes(row)} className="min-h-[36px] min-w-[36px]">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                )},
              ]}
              data={itensFiltrados}
              keyExtractor={(row) => row.id}
              striped
              hoverable
            />
          </CardContent>
        </Card>
      )}

      {itemDetalhes && (
        <Modal
          isOpen={true}
          onClose={() => setItemDetalhes(null)}
          title="Detalhes do Item"
          size="md"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-stone-500 dark:text-stone-400">Produto</p>
                <p className="font-medium">{itemDetalhes.produto}</p>
              </div>
              <div>
                <p className="text-sm text-stone-500 dark:text-stone-400">Quantidade</p>
                <p className="font-medium">{itemDetalhes.quantidade} {formatarUnidade(itemDetalhes.unidade)}</p>
              </div>
              <div>
                <p className="text-sm text-stone-500 dark:text-stone-400">Prioridade</p>
                <Badge className={corPrioridade(itemDetalhes.prioridade)}>{formatarPrioridade(itemDetalhes.prioridade)}</Badge>
              </div>
              <div>
                <p className="text-sm text-stone-500 dark:text-stone-400">Status</p>
                <Badge className={corStatusItemCompra(itemDetalhes.status)}>{formatarStatusItemCompra(itemDetalhes.status)}</Badge>
              </div>
              <div>
                <p className="text-sm text-stone-500 dark:text-stone-400">Funcionário</p>
                <p className="font-medium">{itemDetalhes.funcionarioNome}</p>
              </div>
              <div>
                <p className="text-sm text-stone-500 dark:text-stone-400">Data</p>
                <p className="font-medium">{new Date(itemDetalhes.criadoEm).toLocaleString('pt-BR')}</p>
              </div>
            </div>

            {itemDetalhes.observacao && (
              <div>
                <p className="text-sm text-stone-500 dark:text-stone-400">Observação</p>
                <p>{itemDetalhes.observacao}</p>
              </div>
            )}

            {itemDetalhes.foto && (
              <div>
                <p className="text-sm text-stone-500 dark:text-stone-400">Foto</p>
                <img src={itemDetalhes.foto} alt="Foto do produto" className="w-full max-w-xs rounded-lg border border-stone-200 dark:border-stone-700" />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-stone-200 dark:border-stone-700">
              <Button variant="outline" onClick={() => setItemDetalhes(null)} className="min-h-[44px]">
                Fechar
              </Button>
              <Button
                onClick={() => handleMudarStatus(itemDetalhes, itemDetalhes.status === 'pendente' ? 'aprovado' : itemDetalhes.status === 'aprovado' ? 'comprado' : 'pendente')}
                className="min-h-[44px]"
              >
                {itemDetalhes.status === 'pendente' && <CheckCircle className="w-4 h-4 mr-1" />}
                {itemDetalhes.status === 'pendente' && 'Aprovar'}
                {itemDetalhes.status === 'aprovado' && <Truck className="w-4 h-4 mr-1" />}
                {itemDetalhes.status === 'aprovado' && 'Marcar comprado'}
                {itemDetalhes.status === 'comprado' && 'Reabrir'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}