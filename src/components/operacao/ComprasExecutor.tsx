'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Button, Input, Card, CardHeader, CardTitle, CardContent, Badge, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui';
import { Plus, Trash2, Camera, Image as ImgIcon, X, Loader2, Save, Package, WifiOff, AlertTriangle } from 'lucide-react';
import { ItemCompraOperacao, PrioridadeItem, UnidadeMedida } from '@/types/operacao';
import { formatarPrioridade, formatarUnidade, corPrioridade } from '@/hooks/useOperacao';
import { clsx } from 'clsx';

interface ComprasExecutorProps {
  funcionarioNome: string;
  linkToken: string;
  itensExistentes?: Partial<ItemCompraOperacao>[];
  onSalvar: (itens: Partial<ItemCompraOperacao>[]) => void;
  onFechar: () => void;
  carregando?: boolean;
}

const PRIORIDADES: { value: PrioridadeItem; label: string }[] = [
  { value: 'urgente', label: 'Urgente' },
  { value: 'normal', label: 'Normal' },
  { value: 'baixa', label: 'Baixa' },
];

const UNIDADES: { value: UnidadeMedida; label: string }[] = [
  { value: 'kg', label: 'Kg' },
  { value: 'g', label: 'g' },
  { value: 'l', label: 'L' },
  { value: 'ml', label: 'ml' },
  { value: 'caixa', label: 'Caixa' },
  { value: 'pacote', label: 'Pacote' },
  { value: 'unidade', label: 'Unidade' },
];

export function ComprasExecutor({
  funcionarioNome,
  linkToken,
  itensExistentes,
  onSalvar,
  onFechar,
  carregando,
}: ComprasExecutorProps) {
  const [itens, setItens] = useState<Array<Partial<ItemCompraOperacao> & { id: string }>>(
    itensExistentes?.map((i, idx) => ({ ...i, id: i.id || crypto.randomUUID() })) || [
      { id: crypto.randomUUID(), produto: '', quantidade: 1, unidade: 'unidade', prioridade: 'normal', observacao: '' }
    ]
  );
  const [mostrarModalFoto, setMostrarModalFoto] = useState<string | null>(null);

  const atualizarItem = useCallback((id: string, campo: string, valor: any) => {
    setItens(prev => prev.map(item => item.id === id ? { ...item, [campo]: valor } : item));
  }, []);

  const adicionarItem = () => {
    setItens(prev => [...prev, {
      id: crypto.randomUUID(),
      produto: '',
      quantidade: 1,
      unidade: 'unidade',
      prioridade: 'normal',
      observacao: '',
    }]);
  };

  const removerItem = (id: string) => {
    if (itens.length <= 1) return;
    setItens(prev => prev.filter(item => item.id !== id));
  };

  const handleFoto = (itemId: string) => {
    setMostrarModalFoto(itemId);
  };

  const handleFotoCapturada = (base64: string) => {
    if (mostrarModalFoto) {
      atualizarItem(mostrarModalFoto, 'foto', base64);
      setMostrarModalFoto(null);
    }
  };

  const handleArquivoSelecionado = (e: React.ChangeEvent<HTMLInputElement>, itemId: string) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => atualizarItem(itemId, 'foto', reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removerFoto = (itemId: string) => {
    atualizarItem(itemId, 'foto', undefined);
  };

  const itensValidos = itens.filter(i => i.produto && i.produto.trim());

  const handleSalvar = () => {
    if (itensValidos.length === 0) return;
    onSalvar(itensValidos.map(({ id, ...item }) => item));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-950 dark:text-stone-50 flex items-center gap-2">
            <Package className="w-6 h-6 text-amber-600" />
            Lista de Compras
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm">
            {funcionarioNome} • {itensValidos.length} item{itensValidos.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="space-y-0">
            {itens.map((item, index) => (
              <div
                key={item.id}
                className="border-b border-stone-200 dark:border-stone-700 p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="text-stone-400 mt-1 text-sm font-medium w-8 text-center">
                    {index + 1}.
                  </span>

                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                          Produto *
                        </label>
                        <Input
                          value={item.produto || ''}
                          onChange={(value) => atualizarItem(item.id, 'produto', value)}
                          placeholder="Ex: Carne de hambúrguer 120g"
                          className="min-h-[44px] text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                            Quantidade *
                          </label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.quantidade || 1}
                            onChange={(value) => atualizarItem(item.id, 'quantidade', parseFloat(value) || 0)}
                            className="min-h-[44px] text-sm"
                          />
                        </div>
                        <div className="w-36">
                          <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                            Unidade
                          </label>
                          <Select value={item.unidade || 'unidade'} onValueChange={v => atualizarItem(item.id, 'unidade', v as UnidadeMedida)}>
                            <SelectTrigger className="min-h-[44px]">
                              <SelectValue placeholder="Un" />
                            </SelectTrigger>
                            <SelectContent>
                              {UNIDADES.map(u => (
                                <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                          Prioridade
                        </label>
                        <Select value={item.prioridade || 'normal'} onValueChange={v => atualizarItem(item.id, 'prioridade', v as PrioridadeItem)}>
                          <SelectTrigger className={clsx('min-h-[44px]', corPrioridade(item.prioridade || 'normal'))}>
                            <SelectValue placeholder="Prioridade" />
                          </SelectTrigger>
                          <SelectContent>
                            {PRIORIDADES.map(p => (
                              <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removerItem(item.id)}
                          disabled={itens.length <= 1}
                          className="min-h-[44px] touch-manipulation text-red-500 p-2"
                          aria-label="Remover item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <Input
                      placeholder="Observação (opcional)"
                      value={item.observacao || ''}
                      onChange={(value) => atualizarItem(item.id, 'observacao', value)}
                      className="min-h-[40px] text-sm"
                    />

                    <div className="flex items-center gap-3">
                      {item.foto && (
                        <div className="relative group">
                          <img
                            src={item.foto}
                            alt="Foto do produto"
                            className="w-16 h-16 rounded-lg object-cover border border-stone-200 dark:border-stone-700"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removerFoto(item.id)}
                            className="absolute -top-2 -right-2 min-h-[24px] min-w-[24px] p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                            aria-label="Remover foto"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleFoto(item.id)}
                        className="min-h-[40px] touch-manipulation"
                      >
                        <Camera className="w-4 h-4 mr-1" />
                        {item.foto ? 'Trocar foto' : 'Adicionar foto'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button
          variant="outline"
          onClick={adicionarItem}
          className="flex-1 min-h-[48px] touch-manipulation"
        >
          <Plus className="w-4 h-4 mr-2" />
          Adicionar Item
        </Button>
        <Button
          onClick={handleSalvar}
          disabled={itensValidos.length === 0 || carregando}
          loading={carregando}
          className="flex-1 min-h-[48px] touch-manipulation bg-amber-600 hover:bg-amber-700"
        >
          <Save className="w-4 h-4 mr-2" />
          Salvar Lista
        </Button>
      </div>

      {mostrarModalFoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
             onClick={() => setMostrarModalFoto(null)}
        >
          <div className="bg-white dark:bg-stone-800 rounded-xl p-6 w-full max-w-md"
               onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">Adicionar Foto</h3>
            <CameraCaptureSimples
              onCapturar={handleFotoCapturada}
              onArquivoSelecionado={handleArquivoSelecionado}
              onFechar={() => setMostrarModalFoto(null)}
              itemId={mostrarModalFoto}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function CameraCaptureSimples({
  onCapturar,
  onArquivoSelecionado,
  onFechar,
  itemId
}: {
  onCapturar: (base64: string) => void;
  onArquivoSelecionado: (e: React.ChangeEvent<HTMLInputElement>, itemId: string) => void;
  onFechar: () => void;
  itemId: string;
}) {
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
              onChange={e => onArquivoSelecionado(e, itemId)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Button variant="outline" className="w-full min-h-[48px] touch-manipulation">
              <ImgIcon className="w-4 h-4 mr-2" />
              Escolher da Galeria
            </Button>
          </div>
          <Button variant="ghost" onClick={onFechar} className="w-full min-h-[44px]">
            Cancelar
          </Button>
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