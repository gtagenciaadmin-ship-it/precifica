'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Button, Input, Textarea, Card, CardHeader, CardTitle, CardContent, Badge, Modal } from '@/components/ui';
import { Camera, Image as ImgIcon, X, CheckCircle2, Loader2, Save, AlertTriangle, WifiOff } from 'lucide-react';
import { ExecucaoChecklist, ExecucaoTarefa, StatusTarefa } from '@/types/operacao';
import { formatarStatusTarefa, corStatusTarefa } from '@/hooks/useOperacao';
import { clsx } from 'clsx';

interface ChecklistExecutorProps {
  checklist: { id: string; nome: string; tarefas: { id: string; descricao: string; obrigatoria: boolean }[] };
  funcionarioNome: string;
  linkToken: string;
  execucaoExistente?: Partial<ExecucaoChecklist> | null;
  onSalvar: (dados: Partial<ExecucaoChecklist>) => void;
  onFinalizar: (dados: Partial<ExecucaoChecklist>) => void;
  onFechar: () => void;
  carregando?: boolean;
}

const STATUS_OPCOES: { value: StatusTarefa; label: string }[] = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'concluida', label: 'Concluída' },
  { value: 'nao_realizada', label: 'Não realizada' },
];

export function ChecklistExecutor({
  checklist,
  funcionarioNome,
  linkToken,
  execucaoExistente,
  onSalvar,
  onFinalizar,
  onFechar,
  carregando,
}: ChecklistExecutorProps) {
  const [tarefas, setTarefas] = useState<ExecucaoTarefa[]>(
    execucaoExistente?.tarefas?.map(t => ({ ...t })) ||
    checklist.tarefas.map(t => ({
      tarefaId: t.id,
      status: 'pendente' as StatusTarefa,
      justificativa: '',
      observacao: '',
      foto: undefined,
    }))
  );
  const [observacoesGerais, setObservacoesGerais] = useState(execucaoExistente?.observacoesGerais || '');
  const [mostrarModalFoto, setMostrarModalFoto] = useState<string | null>(null);
  const [fotoBase64, setFotoBase64] = useState<string | null>(null);

  const atualizarTarefa = useCallback((tarefaId: string, campo: keyof ExecucaoTarefa, valor: any) => {
    setTarefas(prev => prev.map(t => t.tarefaId === tarefaId ? { ...t, [campo]: valor } : t));
  }, []);

  const handleFoto = (tarefaId: string) => {
    setMostrarModalFoto(tarefaId);
    setFotoBase64(null);
  };

  const handleFotoCapturada = (base64: string) => {
    if (mostrarModalFoto) {
      atualizarTarefa(mostrarModalFoto, 'foto', base64);
      setMostrarModalFoto(null);
      setFotoBase64(null);
    }
  };

  const handleArquivoSelecionado = (e: React.ChangeEvent<HTMLInputElement>, tarefaId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      atualizarTarefa(tarefaId, 'foto', reader.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removerFoto = (tarefaId: string) => {
    atualizarTarefa(tarefaId, 'foto', undefined);
  };

  const tarefasConcluidas = tarefas.filter(t => t.status === 'concluida').length;
  const tarefasObrigatorias = checklist.tarefas.filter(t => t.obrigatoria).length;
  const tarefasObrigatoriasConcluidas = tarefas.filter(t => {
    const original = checklist.tarefas.find(o => o.id === t.tarefaId);
    return original?.obrigatoria && t.status === 'concluida';
  }).length;

  const podeFinalizar = tarefasObrigatorias === 0 || tarefasObrigatoriasConcluidas === tarefasObrigatorias;

  const handleSalvar = () => {
    onSalvar({
      tarefas,
      observacoesGerais,
      statusGeral: 'em_andamento',
    });
  };

  const handleFinalizar = () => {
    if (!podeFinalizar) return;
    onFinalizar({
      tarefas,
      observacoesGerais,
      statusGeral: 'finalizada',
      finalizadaEm: new Date().toISOString(),
    });
  };

  const getStatusInicial = (tarefa: ExecucaoTarefa): StatusTarefa => {
    if (tarefa.status === 'em_andamento') return 'em_andamento';
    if (tarefa.status === 'concluida') return 'concluida';
    if (tarefa.status === 'nao_realizada') return 'nao_realizada';
    return 'pendente';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-950 dark:text-stone-50">{checklist.nome}</h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm">
            {funcionarioNome} • {tarefasConcluidas}/{checklist.tarefas.length} concluídas
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={podeFinalizar ? 'success' : 'warning'} className="min-h-[28px]">
            {podeFinalizar ? 'Pronto para finalizar' : `${tarefasObrigatoriasConcluidas}/${tarefasObrigatorias} obrigatórias`}
          </Badge>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="space-y-0">
            {checklist.tarefas.map((tarefaOriginal, index) => {
              const tarefa = tarefas.find(t => t.tarefaId === tarefaOriginal.id) || {
                tarefaId: tarefaOriginal.id,
                status: 'pendente' as StatusTarefa,
                justificativa: '',
                observacao: '',
                foto: undefined,
              };
              const statusAtual = getStatusInicial(tarefa);

              return (
                <div
                  key={tarefaOriginal.id}
                  className={`border-b border-stone-200 dark:border-stone-700 p-4 transition-colors ${
                    statusAtual === 'concluida' ? 'bg-emerald-50 dark:bg-emerald-900/10' :
                    statusAtual === 'nao_realizada' ? 'bg-red-50 dark:bg-red-900/10' :
                    statusAtual === 'em_andamento' ? 'bg-blue-50 dark:bg-blue-900/10' : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 mt-1">
                      <select
                        value={statusAtual}
                        onChange={(e) => atualizarTarefa(tarefaOriginal.id, 'status', e.target.value as StatusTarefa)}
                        className={clsx(
                          'px-3 py-2 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-teal-500 min-h-[44px]',
                          corStatusTarefa(statusAtual)
                        )}
                      >
                        {STATUS_OPCOES.map(op => (
                          <option key={op.value} value={op.value}>{op.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium text-stone-900 dark:text-stone-100">
                          {index + 1}. {tarefaOriginal.descricao}
                        </span>
                        {tarefaOriginal.obrigatoria && (
                          <Badge variant="warning" size="sm">Obrigatória</Badge>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Input
                          placeholder="Observação (opcional)"
                          value={tarefa.observacao}
                          onChange={(value) => atualizarTarefa(tarefaOriginal.id, 'observacao', value)}
                          className="min-h-[40px] text-sm"
                        />

                        {statusAtual === 'nao_realizada' && (
                          <Input
                            placeholder="Justificativa (obrigatória para 'Não realizada')"
                            value={tarefa.justificativa}
                            onChange={(value) => atualizarTarefa(tarefaOriginal.id, 'justificativa', value)}
                            className="min-h-[40px] text-sm border-red-300 dark:border-red-700"
                            required
                          />
                        )}

                        <div className="flex items-center gap-3">
                          {tarefa.foto && (
                            <div className="relative group">
                              <img
                                src={tarefa.foto}
                                alt="Foto da tarefa"
                                className="w-20 h-20 rounded-lg object-cover border border-stone-200 dark:border-stone-700"
                              />
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removerFoto(tarefaOriginal.id)}
                                className="absolute -top-2 -right-2 min-h-[28px] min-w-[28px] p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                                aria-label="Remover foto"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleFoto(tarefaOriginal.id)}
                            className="min-h-[40px] touch-manipulation"
                          >
                            <Camera className="w-4 h-4 mr-1" />
                            {tarefa.foto ? 'Trocar foto' : 'Adicionar foto'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Observações Gerais
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Observações gerais sobre esta execução..."
            value={observacoesGerais}
            onChange={(value) => setObservacoesGerais(value)}
            className="min-h-[44px]"
            rows={3}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          variant="outline"
          onClick={handleSalvar}
          loading={carregando}
          className="flex-1 min-h-[48px] touch-manipulation"
        >
          <Save className="w-4 h-4 mr-2" />
          Salvar Progresso
        </Button>
        <Button
          onClick={handleFinalizar}
          disabled={!podeFinalizar || carregando}
          loading={carregando}
          className="flex-1 min-h-[48px] touch-manipulation bg-amber-600 hover:bg-amber-700"
        >
          <CheckCircle2 className="w-4 h-4 mr-2" />
          Finalizar Checklist
        </Button>
      </div>

      {mostrarModalFoto && (
        <Modal
          isOpen={true}
          onClose={() => { setMostrarModalFoto(null); setFotoBase64(null); }}
          title="Adicionar Foto"
          size="md"
        >
          <div className="space-y-4">
            <p className="text-stone-600 dark:text-stone-400 text-sm">
              Tire uma foto ou selecione do galeria
            </p>
            <CameraCapture
              onCapturar={handleFotoCapturada}
              onArquivoSelecionado={(file) => {
                const reader = new FileReader();
                reader.onload = () => handleFotoCapturada(reader.result as string);
                reader.readAsDataURL(file);
              }}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}

function CameraCapture({ onCapturar, onArquivoSelecionado }: { onCapturar: (base64: string) => void; onArquivoSelecionado: (file: File) => void }) {
  const [usarCamera, setUsarCamera] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [httpsOk, setHttpsOk] = useState(true);

  useEffect(() => {
    setHttpsOk(window.location.protocol === 'https:' || window.location.hostname === 'localhost');
  }, []);

  const iniciarCamera = async () => {
    if (!httpsOk) {
      setErro('Câmera requer HTTPS. Use o link seguro ou abra a galeria.');
      return;
    }
    try {
      setErro(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }
      setUsarCamera(true);
    } catch (error) {
      setErro('Não foi possível acessar a câmera. Verifique as permissões.');
    }
  };

  const pararCamera = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      setStream(null);
    }
    setUsarCamera(false);
  };

  const capturar = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx?.drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      if (blob) {
        const reader = new FileReader();
        reader.onload = () => onCapturar(reader.result as string);
        reader.readAsDataURL(blob);
        pararCamera();
      }
    }, 'image/jpeg', 0.8);
  };

  useEffect(() => {
    return () => pararCamera();
  }, []);

  return (
    <div className="space-y-4">
      {!httpsOk && (
        <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-700 dark:text-amber-300 text-sm flex items-center gap-2">
          <WifiOff className="w-4 h-4" />
          <span>Câmera requer HTTPS. Funciona apenas em links seguros (https://) ou localhost.</span>
        </div>
      )}

      {erro && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{erro}</span>
        </div>
      )}

      {!usarCamera ? (
        <div className="space-y-3">
          <Button
            variant="secondary"
            onClick={iniciarCamera}
            disabled={!httpsOk}
            className="w-full min-h-[48px] touch-manipulation"
          >
            <Camera className="w-4 h-4 mr-2" />
            Abrir Câmera
          </Button>
          <div className="relative">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={e => { const f = e.target.files?.[0]; if (f) onArquivoSelecionado(f); }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Button variant="outline" className="w-full min-h-[48px] touch-manipulation">
              <ImgIcon className="w-4 h-4 mr-2" />
              Escolher da Galeria
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative bg-stone-900 rounded-lg overflow-hidden aspect-video">
            <video
              ref={videoRef as any}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <canvas ref={canvasRef as any} className="hidden" />
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={capturar} className="flex-1 min-h-[48px] touch-manipulation">
              <Camera className="w-4 h-4 mr-2" />
              Capturar
            </Button>
            <Button variant="outline" onClick={pararCamera} className="flex-1 min-h-[48px] touch-manipulation">
              <X className="w-4 h-4 mr-2" />
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}