'use client';

import { useState } from 'react';
import { Button, Input, Card, CardHeader, CardTitle, CardContent, Badge, Modal } from '@/components/ui';
import { Plus, Trash2, GripVertical, X, CheckCircle2, Loader2 } from 'lucide-react';
import { ChecklistModelo, TarefaChecklist } from '@/types/operacao';
import { clsx } from 'clsx';

interface ChecklistBuilderProps {
  checklist?: ChecklistModelo | null;
  onSalvar: (dados: Omit<ChecklistModelo, 'id' | 'criadoEm' | 'atualizadoEm'>) => void;
  onFechar: () => void;
  carregando?: boolean;
}

export function ChecklistBuilder({ checklist, onSalvar, onFechar, carregando }: ChecklistBuilderProps) {
  const [nome, setNome] = useState(checklist?.nome || '');
  const [descricao, setDescricao] = useState(checklist?.descricao || '');
  const [tarefas, setTarefas] = useState<TarefaChecklist[]>(
    checklist?.tarefas?.map((t, i) => ({ ...t, ordem: i })) || []
  );
  const [novaTarefa, setNovaTarefa] = useState('');

  const adicionarTarefa = () => {
    if (!novaTarefa.trim()) return;
    setTarefas(prev => [...prev, {
      id: crypto.randomUUID(),
      descricao: novaTarefa.trim(),
      ordem: prev.length,
      obrigatoria: true,
    }]);
    setNovaTarefa('');
  };

  const removerTarefa = (id: string) => {
    setTarefas(prev => prev.filter(t => t.id !== id).map((t, i) => ({ ...t, ordem: i })));
  };

  const moverTarefa = (id: string, direcao: 'cima' | 'baixo') => {
    setTarefas(prev => {
      const idx = prev.findIndex(t => t.id === id);
      if (idx === -1) return prev;
      const novoIdx = direcao === 'cima' ? idx - 1 : idx + 1;
      if (novoIdx < 0 || novoIdx >= prev.length) return prev;
      const nova = [...prev];
      [nova[idx], nova[novoIdx]] = [nova[novoIdx], nova[idx]];
      return nova.map((t, i) => ({ ...t, ordem: i }));
    });
  };

  const toggleObrigatoria = (id: string) => {
    setTarefas(prev => prev.map(t => t.id === id ? { ...t, obrigatoria: !t.obrigatoria } : t));
  };

  const handleSalvar = () => {
    if (!nome.trim()) return;
    onSalvar({
      nome: nome.trim(),
      descricao: descricao.trim() || undefined,
      tarefas: tarefas.map((t, i) => ({ ...t, ordem: i })),
      ativo: true,
    });
  };

  return (
    <Modal
      isOpen={true}
      onClose={onFechar}
      title={checklist ? 'Editar Checklist' : 'Novo Checklist'}
      size="lg"
      showCloseButton
      closeOnOverlayClick={false}
      closeOnEscape={false}
    >
      <div className="space-y-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Nome do Checklist *
            </label>
            <Input
              value={nome}
              onChange={(value) => setNome(value)}
              placeholder="Ex: Checklist de Fechamento"
              className="min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Descrição (opcional)
            </label>
            <Input
              value={descricao}
              onChange={(value) => setDescricao(value)}
              placeholder="Descrição do que este checklist cobre"
              className="min-h-[44px]"
            />
          </div>
        </div>

        <div className="border-t border-stone-200 dark:border-stone-700 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-stone-900 dark:text-stone-100">
              Tarefas ({tarefas.length})
            </h3>
          </div>

          <div className="flex gap-2 mb-4">
            <Input
              value={novaTarefa}
              onChange={(value) => setNovaTarefa(value)}
              onKeyDown={e => e.key === 'Enter' && adicionarTarefa()}
              placeholder="Adicionar nova tarefa..."
              className="flex-1 min-h-[44px]"
            />
            <Button onClick={adicionarTarefa} disabled={!novaTarefa.trim()} className="min-h-[44px]">
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          {tarefas.length === 0 ? (
            <div className="text-center py-8 text-stone-500 dark:text-stone-400">
              <p>Nenhuma tarefa adicionada</p>
              <p className="text-sm">Adicione as tarefas que o funcionário deve executar</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {tarefas.map((tarefa, index) => (
                <div
                  key={tarefa.id}
                  className="flex items-center gap-3 p-3 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700"
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => moverTarefa(tarefa.id, 'cima')}
                    disabled={index === 0}
                    className="min-h-[40px] min-w-[40px] p-1 text-stone-400 hover:text-stone-600"
                    aria-label="Mover para cima"
                  >
                    <GripVertical className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => moverTarefa(tarefa.id, 'baixo')}
                    disabled={index === tarefas.length - 1}
                    className="min-h-[40px] min-w-[40px] p-1 text-stone-400 hover:text-stone-600"
                    aria-label="Mover para baixo"
                  >
                    <GripVertical className="w-4 h-4" />
                  </Button>
                  <div className="flex-1 min-w-0">
                    <Input
                      value={tarefa.descricao}
                      onChange={(value) => setTarefas(prev => prev.map(t => t.id === tarefa.id ? { ...t, descricao: value } : t))}
                      placeholder="Descrição da tarefa"
                      className="min-h-[44px] text-sm"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleObrigatoria(tarefa.id)}
                    className={clsx(
                      'min-h-[40px] min-w-[40px] p-1 rounded-lg transition-colors',
                      tarefa.obrigatoria
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                        : 'text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-700'
                    )}
                    aria-label={tarefa.obrigatoria ? 'Tornar opcional' : 'Tornar obrigatória'}
                    title={tarefa.obrigatoria ? 'Obrigatória' : 'Opcional'}
                  >
                    <CheckCircle2 className={clsx('w-4 h-4', tarefa.obrigatoria ? 'fill-current' : '')} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removerTarefa(tarefa.id)}
                    className="min-h-[40px] min-w-[40px] p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                    aria-label="Remover tarefa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-stone-200 dark:border-stone-700 pt-4">
          <Button variant="outline" onClick={onFechar} className="min-h-[44px]">
            Cancelar
          </Button>
          <Button onClick={handleSalvar} loading={carregando} className="min-h-[44px]">
            {carregando ? <Loader2 className="w-4 h-4 animate-spin" /> : (checklist ? 'Salvar alterações' : 'Criar checklist')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}