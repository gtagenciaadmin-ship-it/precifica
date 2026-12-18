'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@/components/ui';
import { createClient } from '@/lib/supabase/client';
import { Camera, Copy, Layers, Pencil, Plus, Trash2, Users } from 'lucide-react';

type Tarefa = { id: string; label: string; required: boolean };
type Servico = { id: string; name: string; tasks: Tarefa[]; active: boolean };
type Time = { id: string; service_id: string; name: string; token: string; active: boolean };
type Evidencia = {
  id: string;
  team_id: string;
  service_id: string;
  task_id: string;
  completed_by: string;
  note: string | null;
  photo_path: string | null;
  created_at: string;
};

const BUCKET = 'operacao-evidencias';

const novoId = () => crypto.randomUUID();
const gerarToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

export function ServicosTimes({ tenantId }: { tenantId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [times, setTimes] = useState<Time[]>([]);
  const [evidencias, setEvidencias] = useState<Evidencia[]>([]);
  const [fotos, setFotos] = useState<Record<string, string>>({});
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [rascunhoNome, setRascunhoNome] = useState('');
  const [rascunhoTarefas, setRascunhoTarefas] = useState<Tarefa[]>([{ id: novoId(), label: '', required: false }]);
  const [novoTimeNome, setNovoTimeNome] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState('');

  const carregar = useCallback(async () => {
    const [servicosRes, timesRes, evidenciasRes] = await Promise.all([
      supabase.from('operation_services').select('id, name, tasks, active').eq('tenant_id', tenantId).order('created_at'),
      supabase.from('operation_teams').select('id, service_id, name, token, active').eq('tenant_id', tenantId).order('created_at'),
      supabase.from('operation_task_evidence')
        .select('id, team_id, service_id, task_id, completed_by, note, photo_path, created_at')
        .eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(40),
    ]);
    const erro = servicosRes.error || timesRes.error || evidenciasRes.error;
    if (erro) {
      setMensagem(`Não foi possível carregar serviços e times: ${erro.message}`);
      return;
    }
    setServicos((servicosRes.data || []) as Servico[]);
    setTimes((timesRes.data || []) as Time[]);
    const lista = (evidenciasRes.data || []) as Evidencia[];
    setEvidencias(lista);

    const caminhos = lista.map((e) => e.photo_path).filter((p): p is string => Boolean(p));
    if (caminhos.length) {
      const { data } = await supabase.storage.from(BUCKET).createSignedUrls(caminhos, 3600);
      const mapa: Record<string, string> = {};
      data?.forEach((item) => { if (item.path && item.signedUrl) mapa[item.path] = item.signedUrl; });
      setFotos(mapa);
    }
  }, [supabase, tenantId]);

  useEffect(() => { carregar(); }, [carregar]);

  const limparRascunho = () => {
    setEditandoId(null);
    setRascunhoNome('');
    setRascunhoTarefas([{ id: novoId(), label: '', required: false }]);
  };

  const editarServico = (servico: Servico) => {
    setEditandoId(servico.id);
    setRascunhoNome(servico.name);
    setRascunhoTarefas(servico.tasks.length ? servico.tasks : [{ id: novoId(), label: '', required: false }]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const salvarServico = async () => {
    const nome = rascunhoNome.trim();
    const tarefas = rascunhoTarefas.map((t) => ({ ...t, label: t.label.trim() })).filter((t) => t.label);
    if (!nome || !tarefas.length) {
      setMensagem('Informe o nome do serviço e pelo menos uma tarefa.');
      return;
    }
    setSalvando(true);
    setMensagem('');
    const dados = { name: nome, tasks: tarefas, updated_at: new Date().toISOString() };
    const resultado = editandoId
      ? await supabase.from('operation_services').update(dados).eq('id', editandoId)
      : await supabase.from('operation_services').insert({ ...dados, tenant_id: tenantId });
    setSalvando(false);
    if (resultado.error) { setMensagem(resultado.error.message); return; }
    setMensagem(editandoId ? 'Serviço atualizado.' : 'Serviço criado. Agora adicione os times.');
    limparRascunho();
    await carregar();
  };

  const alternarServico = async (servico: Servico) => {
    const { error } = await supabase.from('operation_services').update({ active: !servico.active }).eq('id', servico.id);
    if (error) { setMensagem(error.message); return; }
    await carregar();
  };

  const criarTime = async (servico: Servico) => {
    const nome = (novoTimeNome[servico.id] || '').trim();
    if (!nome) { setMensagem('Dê um nome ao time.'); return; }
    const { error } = await supabase.from('operation_teams').insert({
      tenant_id: tenantId, service_id: servico.id, name: nome, token: gerarToken(),
    });
    if (error) { setMensagem(error.message); return; }
    setNovoTimeNome((atual) => ({ ...atual, [servico.id]: '' }));
    setMensagem(`Time "${nome}" criado. Copie o link e envie para o time.`);
    await carregar();
  };

  const alternarTime = async (time: Time) => {
    const { error } = await supabase.from('operation_teams').update({ active: !time.active }).eq('id', time.id);
    if (error) { setMensagem(error.message); return; }
    await carregar();
  };

  const copiarLink = async (token: string) => {
    const link = `${window.location.origin}/operacao/equipe/${token}`;
    try {
      await navigator.clipboard.writeText(link);
      setMensagem('Link do time copiado. Cole no WhatsApp do time.');
    } catch {
      window.prompt('Copie o link do time:', link);
    }
  };

  const atualizarTarefa = (id: string, campos: Partial<Tarefa>) =>
    setRascunhoTarefas((atual) => atual.map((t) => (t.id === id ? { ...t, ...campos } : t)));

  const nomeTarefa = (servico: Servico | undefined, taskId: string) =>
    servico?.tasks.find((t) => t.id === taskId)?.label || 'Tarefa removida';

  return (
    <div className="space-y-6">
      {mensagem && <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">{mensagem}</div>}

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Layers className="h-5 w-5 text-teal-600" />{editandoId ? 'Editar serviço' : 'Novo serviço'}</CardTitle>
            <CardDescription>Deixe o serviço pré-preenchido. O time só marca as tarefas feitas.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input aria-label="Nome do serviço" label="Nome do serviço" value={rascunhoNome} onChange={(e) => setRascunhoNome(e.target.value)} placeholder="Ex.: Limpeza da cozinha" />
            <div className="space-y-2">
              {rascunhoTarefas.map((tarefa, index) => (
                <div key={tarefa.id} className="flex items-center gap-2">
                  <span className="w-6 text-center text-xs text-stone-400">{index + 1}</span>
                  <Input aria-label={`Tarefa ${index + 1}`} value={tarefa.label} onChange={(e) => atualizarTarefa(tarefa.id, { label: e.target.value })} placeholder="Ex.: Limpar a chapa" />
                  <label className="flex shrink-0 items-center gap-1 text-xs text-stone-500">
                    <input type="checkbox" checked={tarefa.required} onChange={(e) => atualizarTarefa(tarefa.id, { required: e.target.checked })} />
                    Obrigatória
                  </label>
                  <button type="button" aria-label={`Remover tarefa ${index + 1}`} onClick={() => setRascunhoTarefas((atual) => atual.filter((t) => t.id !== tarefa.id))} className="rounded-lg p-2 text-stone-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="secondary" onClick={() => setRascunhoTarefas((atual) => [...atual, { id: novoId(), label: '', required: false }])}><Plus className="mr-1 h-4 w-4" />Adicionar tarefa</Button>
              <Button onClick={salvarServico} loading={salvando}>{editandoId ? 'Salvar alterações' : 'Criar serviço'}</Button>
              {editandoId && <Button variant="outline" onClick={limparRascunho}>Cancelar edição</Button>}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {servicos.length === 0 && <Card><CardContent className="p-6 text-sm text-stone-500">Nenhum serviço criado ainda. Crie o primeiro ao lado.</CardContent></Card>}
          {servicos.map((servico) => (
            <Card key={servico.id} className={servico.active ? '' : 'opacity-60'}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{servico.name}</CardTitle>
                    <CardDescription>{servico.tasks.length} tarefa(s) pré-preenchida(s)</CardDescription>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button variant="outline" size="sm" onClick={() => editarServico(servico)}><Pencil className="mr-1 h-3 w-3" />Editar</Button>
                    <Button variant="outline" size="sm" onClick={() => alternarServico(servico)}>{servico.active ? 'Desativar' : 'Ativar'}</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <ol className="list-decimal space-y-1 pl-5 text-sm text-stone-600 dark:text-stone-300">
                  {servico.tasks.map((t) => <li key={t.id}>{t.label}{t.required && <span className="ml-1 text-xs text-amber-600">(obrigatória)</span>}</li>)}
                </ol>

                <div className="space-y-2 border-t border-stone-200 pt-3 dark:border-stone-800">
                  <p className="flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4 text-teal-600" />Times</p>
                  {times.filter((t) => t.service_id === servico.id).map((time) => (
                    <div key={time.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50 p-3 dark:bg-stone-950">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{time.name}</span>
                        {!time.active && <Badge variant="outline">Revogado</Badge>}
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => copiarLink(time.token)} disabled={!time.active}><Copy className="mr-1 h-3 w-3" />Copiar link</Button>
                        <Button variant="outline" size="sm" onClick={() => alternarTime(time)}>{time.active ? 'Revogar' : 'Reativar'}</Button>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Input aria-label={`Nome do time de ${servico.name}`} value={novoTimeNome[servico.id] || ''} onChange={(e) => setNovoTimeNome((atual) => ({ ...atual, [servico.id]: e.target.value }))} placeholder="Ex.: Turno da manhã" />
                    <Button variant="secondary" onClick={() => criarTime(servico)}>Criar time</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Camera className="h-5 w-5 text-teal-600" />Últimas conclusões</CardTitle>
          <CardDescription>Cada tarefa concluída pelos times, com a foto quando o time enviou.</CardDescription>
        </CardHeader>
        <CardContent>
          {evidencias.length === 0 ? <p className="text-sm text-stone-500">Nenhuma tarefa concluída ainda.</p> : (
            <div className="grid gap-3 sm:grid-cols-2">
              {evidencias.map((e) => {
                const servico = servicos.find((s) => s.id === e.service_id);
                const time = times.find((t) => t.id === e.team_id);
                const url = e.photo_path ? fotos[e.photo_path] : undefined;
                return (
                  <div key={e.id} className="flex gap-3 rounded-xl border border-stone-200 p-3 dark:border-stone-800">
                    {url
                      ? <a href={url} target="_blank" rel="noreferrer" className="shrink-0"><img src={url} alt={`Foto de ${nomeTarefa(servico, e.task_id)}`} className="h-20 w-20 rounded-lg object-cover" /></a>
                      : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-xs text-stone-400 dark:bg-stone-800">Sem foto</div>}
                    <div className="min-w-0 text-sm">
                      <p className="font-medium">{nomeTarefa(servico, e.task_id)}</p>
                      <p className="text-stone-500">{servico?.name || 'Serviço'} · {time?.name || 'Time'}</p>
                      <p className="text-stone-500">Por {e.completed_by} · {new Date(e.created_at).toLocaleString('pt-BR')}</p>
                      {e.note && <p className="mt-1 text-stone-600 dark:text-stone-300">“{e.note}”</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
