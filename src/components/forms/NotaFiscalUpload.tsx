'use client';

import { useState, useCallback } from 'react';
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

  const handleArquivosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const novosArquivos = files.filter(f =>
      f.type === 'application/xml' ||
      f.type === 'text/xml' ||
      f.type === 'application/pdf' ||
      f.type.startsWith('image/')
    );
    setArquivos(prev => [...prev, ...novosArquivos]);
    setResultados(prev => [...prev, ...novosArquivos.map(f => ({ file: f, status: 'pendente' as const }))]);
    e.target.value = '';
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
          setResultados(prev => prev.map((r, idx) => idx === i ? { ...r, status: 'erro' as const, erro: 'Não foi possível processar o arquivo' } : r));
        }
      } catch (error) {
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

  return (
    <div className="space-y-6">
      {/* Upload Area */}
      <div className="border-2 border-dashed border-stone-300 dark:border-stone-700 rounded-xl p-8 text-center hover:border-blue-400 dark:hover:border-blue-600 transition-colors">
        <input
          type="file"
          id="nota-upload"
          multiple
          accept=".xml,application/xml,text/xml,.pdf,image/*"
          onChange={handleArquivosChange}
          className="hidden"
          disabled={processando}
        />
        <label htmlFor="nota-upload" className="cursor-pointer">
          <Upload className="w-12 h-12 text-stone-400 mx-auto mb-4" />
          <p className="text-lg font-medium text-stone-900 dark:text-stone-100 mb-2">
            Enviar Nota Fiscal (XML, PDF ou Imagem)
          </p>
          <p className="text-stone-500 dark:text-stone-400 mb-4">
            Arraste e solte ou clique para selecionar múltiplos arquivos
          </p>
          <Button variant="outline" size="lg" disabled={processando}>
            <Upload className="w-4 h-4 mr-2" />
            Selecionar Arquivos
          </Button>
        </label>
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
                    <Button variant="ghost" size="sm" className="text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20">
                      <Eye className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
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
              <Button size="lg" onClick={processarTodos} disabled={processando}>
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
                <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => {}}>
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