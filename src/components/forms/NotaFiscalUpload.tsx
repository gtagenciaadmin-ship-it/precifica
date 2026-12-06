'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Button, Input, Badge, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui';
import { Upload, FileText, X, CheckCircle, AlertTriangle, Loader2, Eye, Trash2, Camera, Image, RefreshCw } from 'lucide-react';
import { useNotasFiscais } from '@/hooks/useNotasFiscais';
import { formatarMoeda, formatarData } from '@/lib/calculos';

interface NotaFiscalUploadProps {
  produtos: any[];
  onNotaProcessada?: () => void;
}

export function NotaFiscalUpload({ produtos, onNotaProcessada }: NotaFiscalUploadProps) {
  const {
    adicionarNota,
    processarXMLNFe,
    processarArquivoComIA,
    notas,
    loading,
  } = useNotasFiscais(produtos);

  const [arquivos, setArquivos] = useState<File[]>([]);
  const [processando, setProcessando] = useState(false);
  const cancelarRef = useRef(false);
  const [progresso, setProgresso] = useState({ atual: 0, total: 0 });
  const [resultados, setResultados] = useState<Array<{
    file: File;
    status: 'pendente' | 'processando' | 'sucesso' | 'erro';
    nota?: any;
    erro?: string;
  }>>([]);
  const [dragActive, setDragActive] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'camera'>('upload');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validarArquivo = (file: File) => {
    const tiposValidos = [
      'application/xml',
      'text/xml',
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ];
    return tiposValidos.includes(file.type) || file.name.endsWith('.xml');
  };

  const adicionarArquivos = useCallback((files: FileList | File[]) => {
    const filesArray = Array.from(files);
    const validos = filesArray.filter(validarArquivo);
    const invalidos = filesArray.filter(f => !validarArquivo(f));

    if (invalidos.length > 0) {
      console.warn('Arquivos ignorados (tipo não suportado):', invalidos.map(f => f.name));
    }

    if (validos.length > 0) {
      setArquivos(prev => [...prev, ...validos]);
      setResultados(prev => [...prev, ...validos.map(f => ({ file: f, status: 'pendente' as const }))]);
    }
  }, []);

  const handleArquivosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    adicionarArquivos(e.target.files || []);
    e.target.value = '';
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      adicionarArquivos(e.dataTransfer.files);
    }
  };

  const removerArquivo = (index: number) => {
    setArquivos(prev => prev.filter((_, i) => i !== index));
    setResultados(prev => prev.filter((_, i) => i !== index));
  };

  // Camera functions
  const iniciarCamera = useCallback(async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
      cameraStreamRef.current = stream;
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (error) {
      console.error('Erro ao acessar câmera:', error);
      setCameraError('Não foi possível acessar a câmera. Verifique as permissões.');
    }
  }, []);

  const pararCamera = useCallback(() => {
    const stream = cameraStreamRef.current;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      cameraStreamRef.current = null;
      setCameraStream(null);
    }
  }, []);

  const capturarFoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !cameraStream) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context?.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `nota-fiscal-${Date.now()}.jpg`, { type: 'image/jpeg' });
        adicionarArquivos([file]);
        setActiveTab('upload'); // Volta para aba de upload após capturar
      }
    }, 'image/jpeg', 0.9);
  }, [cameraStream, adicionarArquivos]);

  // Cleanup camera on unmount or tab change
  useEffect(() => {
    if (activeTab !== 'camera') {
      pararCamera();
    } else {
      iniciarCamera();
    }
    return () => pararCamera();
  }, [activeTab, iniciarCamera, pararCamera]);

  const abrirSeletorArquivos = () => {
    inputRef.current?.click();
  };

  const processarTodos = useCallback(async () => {
    if (arquivos.length === 0) return;
    setProcessando(true);
    cancelarRef.current = false;
    setProgresso({ atual: 0, total: arquivos.length });

    for (let i = 0; i < arquivos.length; i++) {
      // Verifica se foi cancelado
      if (cancelarRef.current) break;

      const file = arquivos[i];
      setProgresso({ atual: i + 1, total: arquivos.length });
      setResultados(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'processando' as const } : r));

      try {
        let notaParcial: any = null;

        if (file.type === 'application/xml' || file.type === 'text/xml' || file.name.endsWith('.xml')) {
          const text = await file.text();
          notaParcial = processarXMLNFe(text);
        } else if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
          notaParcial = await processarArquivoComIA(file);
        }

        if (notaParcial) {
          const nota = await adicionarNota(notaParcial, file);
          setResultados(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'sucesso' as const, nota } : r));
        } else {
          let erroMsg = 'Não foi possível processar o arquivo';
          if (file.type === 'application/pdf') {
            erroMsg = 'Não foi possível processar o PDF. Verifique o arquivo e tente novamente.';
          }
          setResultados(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'erro' as const, erro: erroMsg } : r));
        }
      } catch (error) {
        console.error('Erro ao processar arquivo:', error);
        setResultados(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'erro' as const, erro: error instanceof Error ? error.message : 'Erro desconhecido' } : r));
      }

      // Yield to main thread to keep UI responsive
      await new Promise(resolve => setTimeout(resolve, 0));
    }

    setProcessando(false);
    cancelarRef.current = false;
    setProgresso({ atual: 0, total: 0 });
    setArquivos([]);
    onNotaProcessada?.();
  }, [arquivos, processarXMLNFe, processarArquivoComIA, adicionarNota, onNotaProcessada]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processando': return <Loader2 className="w-5 h-5 animate-spin text-blue-600" />;
      case 'sucesso': return <CheckCircle className="w-5 h-5 text-emerald-600" />;
      case 'erro': return <AlertTriangle className="w-5 h-5 text-red-600" />;
      default: return <FileText className="w-5 h-5 text-stone-400" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'processando': return 'Processando...';
      case 'sucesso': return 'Processado';
      case 'erro': return 'Erro';
      default: return 'Pendente';
    }
  };

  const hasPending = resultados.some(r => r.status === 'pendente');
  const hasProcessing = resultados.some(r => r.status === 'processando');

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-stone-100 dark:bg-stone-800 p-1 rounded-lg">
          <TabsTrigger value="upload" className="min-h-[48px] touch-manipulation flex items-center justify-center gap-2">
            <Upload className="w-4 h-4" />
            <span>Enviar Arquivo</span>
          </TabsTrigger>
          <TabsTrigger value="camera" className="min-h-[48px] touch-manipulation flex items-center justify-center gap-2">
            <Camera className="w-4 h-4" />
            <span>Tirar Foto</span>
          </TabsTrigger>
        </TabsList>

        {/* UPLOAD TAB */}
        <TabsContent value="upload" className="space-y-6 pt-4">
          {/* Upload Area */}
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              dragActive
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : 'border-stone-300 dark:border-stone-700 hover:border-blue-400 dark:hover:border-blue-600'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              id="nota-upload"
              multiple
              accept=".xml,application/xml,text/xml,.pdf,image/*"
              onChange={handleArquivosChange}
              className="hidden"
              disabled={processando}
            />
            <div className="cursor-pointer" onClick={abrirSeletorArquivos}>
              <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                dragActive ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'bg-stone-100 dark:bg-stone-800 text-stone-400'
              }`}>
                <Upload className="w-8 h-8" />
              </div>
              <p className="text-lg font-medium text-stone-900 dark:text-stone-100 mb-2">
                {dragActive ? 'Solte os arquivos aqui' : 'Enviar Nota Fiscal'}
              </p>
              <p className="text-stone-500 dark:text-stone-400 mb-4 text-sm">
                {dragActive ? 'Ou toque para selecionar' : 'Arraste, toque ou selecione XML, PDF, JPG, PNG'}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button variant="outline" size="lg" disabled={processando} onClick={(e) => { e.stopPropagation(); abrirSeletorArquivos(); }} type="button" className="min-h-[48px] touch-manipulation">
                  <Upload className="w-4 h-4 mr-2" />
                  Selecionar Arquivos
                </Button>
                <Button variant="ghost" size="lg" onClick={() => setActiveTab('camera')} disabled={processando} className="min-h-[48px] touch-manipulation">
                  <Camera className="w-4 h-4 mr-2" />
                  Ou Tirar Foto
                </Button>
              </div>
            </div>
          </div>

          {/* Tipos aceitos */}
          <div className="text-center text-xs text-stone-500 dark:text-stone-400">
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-stone-100 dark:bg-stone-800 rounded">XML</span>
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-stone-100 dark:bg-stone-800 rounded">PDF</span>
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-stone-100 dark:bg-stone-800 rounded">JPG</span>
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-stone-100 dark:bg-stone-800 rounded">PNG</span>
          </div>
        </TabsContent>

        {/* CAMERA TAB */}
        <TabsContent value="camera" className="space-y-6 pt-4">
          {cameraError && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              <span>{cameraError}</span>
              <Button variant="ghost" size="sm" onClick={iniciarCamera} className="ml-2">
                <RefreshCw className="w-4 h-4" /> Tentar novamente
              </Button>
            </div>
          )}

          {!cameraError && (
            <div className="relative bg-stone-900 rounded-xl overflow-hidden aspect-video">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {cameraStream && (
                <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row gap-3 justify-center">
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={capturarFoto}
                    disabled={processando}
                    className="min-h-[56px] touch-manipulation flex-1 flex items-center justify-center gap-2 text-lg"
                  >
                    <Camera className="w-5 h-5" />
                    Capturar Nota Fiscal
                  </Button>
                  <Button
                    variant="ghost"
                    size="lg"
                    onClick={() => { pararCamera(); setActiveTab('upload'); }}
                    disabled={processando}
                    className="min-h-[56px] touch-manipulation flex-1"
                  >
                    <X className="w-5 h-5 mr-2" />
                    Cancelar
                  </Button>
                </div>
              )}
              {!cameraStream && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={iniciarCamera}
                    className="min-h-[56px] touch-manipulation"
                  >
                    <Camera className="w-5 h-5 mr-2" />
                    Iniciar Câmera
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="text-center text-sm text-stone-500 dark:text-stone-400 p-4">
            <p className="font-medium mb-1">Dicas para boa foto:</p>
            <ul className="text-left max-w-xs mx-auto space-y-1">
              <li>• Coloque a nota fiscal sobre superfície plana e contrastante</li>
              <li>• Use boa iluminação (evite sombras e reflexos)</li>
              <li>• Enquadre toda a nota, mantenha o celular paralelo</li>
              <li>• Toque na tela para focar antes de capturar</li>
            </ul>
          </div>
        </TabsContent>
      </Tabs>

      {/* Arquivos selecionados */}
      {arquivos.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100">
              Arquivos ({arquivos.length})
            </h3>
            <Button variant="ghost" size="sm" onClick={() => { setArquivos([]); setResultados([]); }} className="min-h-[44px] touch-manipulation">
              <X className="w-4 h-4 mr-1" /> Limpar tudo
            </Button>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {arquivos.map((file, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-stone-100 dark:bg-stone-700 flex items-center justify-center">
                  {file.type.startsWith('image/') ? <Image className="w-5 h-5 text-stone-600" /> : file.name.endsWith('.xml') ? <FileText className="w-5 h-5 text-blue-600" /> : <FileText className="w-5 h-5 text-red-600" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-stone-900 dark:text-stone-100 truncate">{file.name}</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setArquivos(a => a.filter((_, i) => i !== index)); setResultados(r => r.filter((_, i) => i !== index)); }}
                  disabled={processando}
                  className="text-red-600 min-h-[44px] touch-manipulation p-2"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resultados do processamento */}
      {resultados.length > 0 && (
        <div className="space-y-3 border-t border-stone-200 dark:border-stone-700 pt-6">
          <h3 className="font-semibold text-stone-900 dark:text-stone-100">
            Resultados ({resultados.filter(r => r.status === 'sucesso').length}/{resultados.length} processados)
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {resultados.map((resultado, index) => (
              <div key={index} className="flex items-center gap-4 p-4 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="flex-shrink-0">{getStatusIcon(resultado.status)}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-stone-900 dark:text-stone-100 truncate">{resultado.file.name}</p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    {(resultado.file.size / 1024).toFixed(1)} KB • {getStatusLabel(resultado.status)}
                  </p>
                  {resultado.nota && (
                    <div className="mt-2 flex items-center gap-4 text-sm text-stone-600 dark:text-stone-400 flex-wrap">
                      <span>{resultado.nota.itens?.length || 0} itens</span>
                      <span>{formatarMoeda(resultado.nota.valorTotal || 0)}</span>
                      <span>{formatarData(resultado.nota.dataEmissao || '')}</span>
                    </div>
                  )}
                  {resultado.erro && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{resultado.erro}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {resultado.nota && (
                    <Button variant="ghost" size="md" className="text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 min-h-[44px] touch-manipulation">
                      <Eye className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="md"
                    className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 min-h-[44px] touch-manipulation"
                    onClick={() => removerArquivo(index)}
                    disabled={processando}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {hasPending && !hasProcessing && !processando && (
            <div className="flex justify-end pt-4 border-t border-stone-200 dark:border-stone-700">
              <Button size="lg" onClick={processarTodos} disabled={processando} className="min-h-[48px] touch-manipulation">
                <Loader2 className="w-4 h-4 mr-2" />
                Processar Todos ({resultados.filter(r => r.status === 'pendente').length})
              </Button>
            </div>
          )}

          {processando && (
            <div className="flex justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-700">
              <div className="flex items-center gap-3 text-sm text-stone-600 dark:text-stone-400">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span aria-live="polite">Processando arquivo {progresso.atual} de {progresso.total}...</span>
              </div>
              <Button
                variant="outline"
                size="lg"
                onClick={() => { cancelarRef.current = true; }}
                className="min-h-[48px] touch-manipulation"
              >
                <X className="w-4 h-4 mr-2" />
                Cancelar
              </Button>
            </div>
          )}

          {resultados.every(r => r.status === 'sucesso') && (
            <div className="text-center py-4 text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="w-6 h-6 mx-auto mb-2" />
              <p className="font-medium">Todos os arquivos processados com sucesso!</p>
            </div>
          )}
        </div>
      )}

      {/* Notas recentes */}
      {notas.length > 0 && (
        <div className="border-t border-stone-200 dark:border-stone-700 pt-6">
          <h3 className="font-semibold text-stone-900 dark:text-stone-100 mb-4">Notas Recentes</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {notas.slice(0, 10).map((nota) => (
              <div key={nota.id} className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={nota.status === 'processada' ? 'success' : 'warning'} size="sm">
                      {nota.status}
                    </Badge>
                    <span className="font-medium text-stone-900 dark:text-stone-100 truncate">
                      {nota.emitente.nome} - NF {nota.numero}/{nota.serie}
                    </span>
                  </div>
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    {formatarData(nota.dataEmissao)} • {nota.itens.length} itens • {formatarMoeda(nota.valorTotal)}
                  </p>
                </div>
                <Button variant="ghost" size="md" className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 min-h-[44px] touch-manipulation" onClick={() => {}}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
