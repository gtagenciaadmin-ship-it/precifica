'use client';

import { useState, useCallback, useRef } from 'react';
import { Button, Input, Badge } from '@/components/ui';
import { Upload, FileText, X, CheckCircle, AlertTriangle, Loader2, Eye, Trash2 } from 'lucide-react';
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
  const [resultados, setResultados] = useState<Array<{
    file: File;
    status: 'pendente' | 'processando' | 'sucesso' | 'erro';
    nota?: any;
    erro?: string;
  }>>([]);
  const [dragActive, setDragActive] = useState(false);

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

  const processarTodos = useCallback(async () => {
    if (arquivos.length === 0) return;
    setProcessando(true);

    for (let i = 0; i < arquivos.length; i++) {
      const file = arquivos[i];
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
            erroMsg = 'Erro ao processar PDF. Verifique se a GOOGLE_AI_API_KEY está configurada no Vercel e tente novamente.';
          }
          setResultados(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'erro' as const, erro: erroMsg } : r));
        }
      } catch (error) {
        console.error('Erro ao processar arquivo:', error);
        setResultados(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'erro' as const, erro: error instanceof Error ? error.message : 'Erro desconhecido' } : r));
      }
    }

    setProcessando(false);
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

  const inputRef = useRef<HTMLInputElement>(null);

  const abrirSeletorArquivos = () => {
    inputRef.current?.click();
  };

  return (
    <div className="space-y-6">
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
          <Upload className={`w-12 h-12 mx-auto mb-4 ${dragActive ? 'text-blue-500' : 'text-stone-400'}`} />
          <p className="text-lg font-medium text-stone-900 dark:text-stone-100 mb-2">
            {dragActive ? 'Solte os arquivos aqui' : 'Enviar Nota Fiscal (XML, PDF ou Imagem)'}
          </p>
          <p className="text-stone-500 dark:text-stone-400 mb-4">
            {dragActive ? 'Ou clique para selecionar' : 'Arraste e solte ou clique para selecionar múltiplos arquivos'}
          </p>
          <Button variant="outline" size="lg" disabled={processando} onClick={abrirSeletorArquivos} type="button">
            <Upload className="w-4 h-4 mr-2" />
            Selecionar Arquivos
          </Button>
        </div>
      </div>

      {/* Lista de arquivos */}
      {resultados.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-stone-900 dark:text-stone-100">
            Arquivos ({resultados.filter(r => r.status === 'sucesso').length}/{resultados.length} processados)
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
                    <div className="mt-2 flex items-center gap-4 text-sm text-stone-600 dark:text-stone-400">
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

          {resultados.some(r => r.status === 'pendente') && !processando && (
            <div className="flex justify-end pt-4 border-t border-stone-200 dark:border-stone-700">
              <Button size="lg" onClick={processarTodos} disabled={processando} className="min-h-[44px] touch-manipulation">
                <Loader2 className="w-4 h-4 mr-2" />
                Processar Todos ({resultados.filter(r => r.status === 'pendente').length})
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
                  <div className="flex items-center gap-2">
                    <Badge variant={nota.status === 'processada' ? 'success' : 'warning'} size="md" className="min-h-[44px] touch-manipulation">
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