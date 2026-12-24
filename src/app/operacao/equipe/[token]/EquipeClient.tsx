'use client';

import { use, useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@/components/ui';
import { createClientPublico } from '@/lib/supabase/client';
import { comprimirImagem } from '@/lib/imagem';
import { Camera, CheckCircle2, Circle, Warehouse, X } from 'lucide-react';

type Tarefa = { id: string; label: string; required: boolean };
type Dados = {
  team: { id: string; name: string };
  service: { id: string; name: string; tasks: Tarefa[] };
  concluidas: string[];
};

const BUCKET = 'operacao-evidencias';
const CHAVE_NOME = 'precifica-operacao-nome';

export default function EquipeClient({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const supabase = useMemo(() => createClientPublico(), []);
  const [dados, setDados] = useState<Dados | null>(null);
  const [erroCarga, setErroCarga] = useState('');
  const [tarefaAberta, setTarefaAberta] = useState<Tarefa | null>(null);
  const [nome, setNome] = useState('');
  const [observacao, setObservacao] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    try { setNome(localStorage.getItem(CHAVE_NOME) || ''); } catch { /* armazenamento indisponível */ }
  }, []);

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.rpc('operacao_equipe_publica', { p_token: token });
    if (error || !data) {
      setErroCarga('Este link não existe ou foi revogado. Peça um novo link ao responsável.');
      return;
    }
    setErroCarga('');
    setDados(data as Dados);
  }, [supabase, token]);

  useEffect(() => { carregar(); }, [carregar]);

  useEffect(() => {
    if (!foto) { setPrevia(null); return; }
    const url = URL.createObjectURL(foto);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [foto]);

  const abrirTarefa = (tarefa: Tarefa) => {
    setTarefaAberta(tarefa);
    setObservacao('');
    setFoto(null);
    setErro('');
  };

  const concluir = async () => {
    if (!tarefaAberta) return;
    if (!nome.trim()) { setErro('Informe seu nome.'); return; }
    setEnviando(true);
    setErro('');
    try {
      let caminho: string | null = null;
      if (foto) {
        const blob = await comprimirImagem(foto);
        caminho = `${token}/${crypto.randomUUID()}.jpg`;
        const envio = await supabase.storage.from(BUCKET).upload(caminho, blob, { contentType: 'image/jpeg', upsert: false });
        if (envio.error) throw new Error(`Não foi possível enviar a foto: ${envio.error.message}`);
      }
      const { error } = await supabase.rpc('operacao_concluir_tarefa', {
        p_token: token,
        p_task_id: tarefaAberta.id,
        p_nome: nome.trim(),
        p_note: observacao.trim() || null,
        p_photo_path: caminho,
      });
      if (error) throw new Error(error.message);
      try { localStorage.setItem(CHAVE_NOME, nome.trim()); } catch { /* opcional */ }
      setTarefaAberta(null);
      await carregar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível concluir a tarefa.');
    } finally {
      setEnviando(false);
    }
  };

  if (erroCarga) return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 p-4 text-stone-950 dark:bg-stone-950 dark:text-stone-50">
      <Card className="w-full max-w-md"><CardContent className="space-y-3 p-6 text-center">
        <Warehouse className="mx-auto h-10 w-10 text-stone-400" />
        <h1 className="text-xl font-bold">Link indisponível</h1>
        <p className="text-sm text-stone-500">{erroCarga}</p>
      </CardContent></Card>
    </main>
  );

  if (!dados) return <main className="flex min-h-screen items-center justify-center bg-stone-50 p-4 text-stone-950 dark:bg-stone-950 dark:text-stone-50">Carregando tarefas...</main>;

  const concluidas = new Set(dados.concluidas);
  const pendentes = dados.service.tasks.filter((t) => !concluidas.has(t.id)).length;

  return (
    <main className="min-h-screen bg-gradient-to-b from-teal-50 via-stone-50 to-white p-4 text-stone-950 dark:from-stone-900 dark:via-stone-950 dark:to-stone-950 dark:text-stone-50 sm:p-6">
      <div className="mx-auto max-w-xl space-y-4">
        <header className="rounded-3xl bg-gradient-to-br from-stone-950 via-teal-950 to-stone-900 p-6 text-white shadow-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-300">Precifica · Operação</p>
          <h1 className="mt-2 text-2xl font-bold">{dados.service.name}</h1>
          <p className="mt-1 text-sm text-stone-300">{dados.team.name} · {pendentes === 0 ? 'Tudo concluído hoje' : `${pendentes} tarefa(s) para fazer`}</p>
        </header>

        <Card>
          <CardContent className="space-y-2 p-4">
            {dados.service.tasks.map((tarefa) => {
              const feita = concluidas.has(tarefa.id);
              return (
                <div key={tarefa.id} className="flex min-h-[56px] items-center gap-3 rounded-xl border border-stone-200 p-3 dark:border-stone-700">
                  {feita ? <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" /> : <Circle className="h-6 w-6 shrink-0 text-stone-300" />}
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium ${feita ? 'text-stone-500 line-through dark:text-stone-400' : ''}`}>{tarefa.label}</p>
                    {tarefa.required && !feita && <p className="text-xs text-amber-700 dark:text-amber-400">Obrigatória</p>}
                  </div>
                  {feita
                    ? <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Feita</span>
                    : <Button size="sm" onClick={() => abrirTarefa(tarefa)}>Concluir</Button>}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {tarefaAberta && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Concluir ${tarefaAberta.label}`}>
          <div className="w-full max-w-md space-y-4 rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl dark:bg-stone-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-stone-600 dark:text-stone-400">Concluir tarefa</p>
                <h2 className="text-lg font-bold">{tarefaAberta.label}</h2>
              </div>
              <button type="button" aria-label="Fechar" onClick={() => setTarefaAberta(null)} className="flex h-11 w-11 items-center justify-center rounded-lg text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-100"><X className="h-5 w-5" /></button>
            </div>

            <Input label="Seu nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: João" autoComplete="name" />

            <div className="space-y-2">
              <p className="text-sm font-medium">Foto (opcional)</p>
              <label className="flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 p-3 text-sm text-stone-600 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800">
                <Camera className="h-5 w-5" />
                {foto ? 'Trocar foto' : 'Tirar ou escolher foto'}
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setFoto(e.target.files?.[0] || null)} />
              </label>
              {previa && <img src={previa} alt="Pré-visualização da foto" className="max-h-56 w-full rounded-xl object-cover" />}
            </div>

            <div className="space-y-1">
              <label htmlFor="observacao" className="text-sm font-medium">Observação (opcional)</label>
              <textarea id="observacao" value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={500} rows={2} className="w-full rounded-xl border border-stone-300 p-3 text-sm dark:border-stone-700 dark:bg-stone-950" placeholder="Ex.: faltou detergente" />
            </div>

            {erro && <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{erro}</div>}

            <Button className="w-full" onClick={concluir} loading={enviando}>Marcar como feita</Button>
          </div>
        </div>
      )}
    </main>
  );
}
