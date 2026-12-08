'use client';

import { useEffect, useRef, useState } from 'react';
import type { CustoVariavel } from '@/types';
import { Modal, Button, Badge } from '@/components/ui';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';
import {
  baixarModeloImportacaoProdutos,
  lerArquivoImportacao,
  validarLinhasImportacao,
  type LinhaImportacao,
  type ProdutoImportado,
} from '@/lib/importarProdutos';
import { Upload, FileDown, FileSpreadsheet, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface ImportarProdutosModalProps {
  isOpen: boolean;
  onClose: () => void;
  custosVariaveis: CustoVariavel[];
  nomesExistentes: string[];
  onConfirmar: (produtos: ProdutoImportado[], duplicados: number) => void;
}

const MAX_PREVIA = 100;

export function ImportarProdutosModal({
  isOpen,
  onClose,
  custosVariaveis,
  nomesExistentes,
  onConfirmar,
}: ImportarProdutosModalProps) {
  const [arquivoNome, setArquivoNome] = useState('');
  const [linhas, setLinhas] = useState<LinhaImportacao[]>([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const inputArquivoRef = useRef<HTMLInputElement>(null);

  // Limpa o estado sempre que o modal é fechado
  useEffect(() => {
    if (!isOpen) {
      setArquivoNome('');
      setLinhas([]);
      setErro('');
      setCarregando(false);
      if (inputArquivoRef.current) {
        inputArquivoRef.current.value = '';
      }
    }
  }, [isOpen]);

  const validos = linhas.filter((l) => l.erros.length === 0);
  const invalidos = linhas.filter((l) => l.erros.length > 0 && !l.duplicado);
  const duplicados = linhas.filter((l) => l.duplicado);
  const previa = linhas.slice(0, MAX_PREVIA);

  const handleArquivo = async (file: File | undefined) => {
    if (!file) return;
    setCarregando(true);
    setErro('');
    setArquivoNome(file.name);
    try {
      const linhasLidas = await lerArquivoImportacao(file);
      const resultado = validarLinhasImportacao(linhasLidas, custosVariaveis, nomesExistentes);
      if (resultado.linhas.length === 0) {
        setErro('O arquivo não tem nenhuma linha de produto. Preencha a planilha e tente novamente.');
        setLinhas([]);
      } else {
        setLinhas(resultado.linhas);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui ler o arquivo. Tente novamente.');
      setLinhas([]);
    } finally {
      setCarregando(false);
    }
  };

  const handleConfirmar = () => {
    if (validos.length === 0) return;
    onConfirmar(
      validos.map((l) => l.dados),
      duplicados.length,
    );
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Importar produtos por planilha"
      description="Envie um arquivo .csv ou .xlsx com seus produtos e cadastre todos de uma vez."
      size="lg"
      closeOnOverlayClick={true}
      closeOnEscape={true}
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            ref={inputArquivoRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => handleArquivo(e.target.files?.[0])}
          />
          <Button
            variant="outline"
            onClick={() => inputArquivoRef.current?.click()}
            disabled={carregando}
            className="w-full sm:w-auto"
          >
            <Upload className="w-4 h-4" />
            {carregando ? 'Lendo arquivo...' : 'Escolher arquivo .csv ou .xlsx'}
          </Button>
          <Button
            variant="ghost"
            onClick={baixarModeloImportacaoProdutos}
            className="w-full sm:w-auto"
          >
            <FileDown className="w-4 h-4" />
            Baixar modelo (.xlsx)
          </Button>
        </div>

        <p className="text-sm text-stone-500 dark:text-stone-400">
          A planilha precisa ter a coluna <strong>Nome</strong>. As outras colunas são opcionais: Categoria
          (Produto ou Serviço), Custo direto (R$), Preço de venda (R$), Margem desejada (%), Quantidade
          vendida no mês e Custos variáveis (nomes separados por ponto e vírgula).
        </p>

        {arquivoNome && (
          <p className="text-sm text-stone-600 dark:text-stone-300 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            Arquivo: <span className="font-medium truncate">{arquivoNome}</span>
          </p>
        )}

        {erro && (
          <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-300">{erro}</p>
          </div>
        )}

        {linhas.length > 0 && (
          <>
            <div className="flex flex-wrap gap-2">
              <Badge variant="success" size="sm">
                <CheckCircle className="w-3 h-3" /> {validos.length} válido(s)
              </Badge>
              {invalidos.length > 0 && (
                <Badge variant="danger" size="sm">
                  <XCircle className="w-3 h-3" /> {invalidos.length} inválido(s)
                </Badge>
              )}
              {duplicados.length > 0 && (
                <Badge variant="warning" size="sm">
                  {duplicados.length} duplicado(s) — não serão importados
                </Badge>
              )}
            </div>

            {validos.length === 0 && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  Nenhuma linha válida para importar. Corrija as linhas marcadas na prévia e envie o arquivo
                  novamente.
                </p>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-700">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="bg-stone-50 dark:bg-stone-800 text-left">
                    <th className="px-3 py-2 font-semibold text-stone-600 dark:text-stone-300">Linha</th>
                    <th className="px-3 py-2 font-semibold text-stone-600 dark:text-stone-300">Nome</th>
                    <th className="px-3 py-2 font-semibold text-stone-600 dark:text-stone-300 text-right">Custo direto</th>
                    <th className="px-3 py-2 font-semibold text-stone-600 dark:text-stone-300 text-right">Preço de venda</th>
                    <th className="px-3 py-2 font-semibold text-stone-600 dark:text-stone-300 text-center">Margem</th>
                    <th className="px-3 py-2 font-semibold text-stone-600 dark:text-stone-300">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                  {previa.map((linha) => (
                    <tr
                      key={linha.linha}
                      className={
                        linha.erros.length > 0
                          ? 'bg-red-50 dark:bg-red-900/10'
                          : 'bg-white dark:bg-stone-900'
                      }
                    >
                      <td className="px-3 py-2 text-stone-500 dark:text-stone-400">{linha.linha}</td>
                      <td className="px-3 py-2 font-medium text-stone-950 dark:text-stone-50">
                        {linha.nome}
                        {linha.avisos.length > 0 && (
                          <span className="block text-xs font-normal text-amber-600 dark:text-amber-400">
                            {linha.avisos.join('; ')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right text-stone-700 dark:text-stone-300">
                        {formatarMoeda(linha.dados.custoDireto)}
                      </td>
                      <td className="px-3 py-2 text-right text-stone-700 dark:text-stone-300">
                        {formatarMoeda(linha.dados.precoVendaAtual)}
                      </td>
                      <td className="px-3 py-2 text-center text-stone-700 dark:text-stone-300">
                        {formatarPercentual(linha.dados.margemLucroDesejada)}
                      </td>
                      <td className="px-3 py-2">
                        {linha.erros.length === 0 ? (
                          <Badge variant="success" size="sm">Válido</Badge>
                        ) : (
                          <span className="text-xs text-red-700 dark:text-red-300">
                            {linha.duplicado ? 'Duplicado' : linha.erros.join('; ')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {linhas.length > MAX_PREVIA && (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Mostrando as {MAX_PREVIA} primeiras linhas de {linhas.length}. Todas serão conferidas na importação.
              </p>
            )}
          </>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} className="w-full sm:w-auto">
            Cancelar
          </Button>
          <Button
            onClick={handleConfirmar}
            disabled={validos.length === 0 || carregando}
            className="w-full sm:w-auto"
          >
            Importar {validos.length} {validos.length === 1 ? 'produto' : 'produtos'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
