'use client';

import { useState } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Button, Input, Select, Badge, Modal } from '@/components/ui';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { useBackup } from '@/hooks/useBackup';
import { useEmpresa } from '@/hooks/useEmpresa';
import { useTema } from '@/hooks/useTema';
import { formatarMoeda, formatarNumero } from '@/lib/calculos';
import { Settings, Palette, Database, Shield, Bell, Moon, Sun, Monitor, Download, Upload, Trash2, AlertTriangle, CheckCircle } from 'lucide-react';

export default function ConfiguracoesPage() {
  const { config, loading, atualizar, resetar } = useConfiguracoes();
  const { exportar, importar, limparTodosDados } = useBackup();
  const { empresa } = useEmpresa();
  const { tema: temaAtual, definirTema } = useTema();

  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  const handleImport = async () => {
    if (!importFile) return;
    setImportLoading(true);
    try {
      await importar(importFile);
      setShowImportModal(false);
      setImportFile(null);
    } catch (error) {
      console.error(error);
    } finally {
      setImportLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setImportFile(e.target.files[0]);
    }
  };

  const temas = [
    { value: 'light', label: 'Claro', icon: Sun },
    { value: 'dark', label: 'Escuro', icon: Moon },
    { value: 'system', label: 'Sistema', icon: Monitor },
  ] as const;

  if (loading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto space-y-6">
          <Card className="animate-pulse">
            <CardContent className="h-96" />
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
            <Settings className="w-6 h-6 text-teal-600" />
            Configurações
          </h1>
          <p className="text-stone-600 dark:text-stone-400 mt-1">
            Personalize o comportamento do sistema, taxas padrão, tema e gerencie backups
          </p>
        </div>

        {/* Tema */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Aparência
            </CardTitle>
            <CardDescription>Escolha o tema visual do sistema</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-3">
              {temas.map((tema) => {
                const Icon = tema.icon;
                const isActive = temaAtual === tema.value;
                return (
                  <button
                    key={tema.value}
                    onClick={() => definirTema(tema.value)}
                    className={clsx(
                      'flex flex-col items-center gap-3 p-6 rounded-lg border-2 transition-all',
                      isActive
                        ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20'
                        : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:hover:border-stone-600'
                    )}
                  >
                    <div className={clsx(
                      'w-12 h-12 rounded-lg flex items-center justify-center',
                      isActive ? 'bg-teal-600' : 'bg-stone-100 dark:bg-stone-800'
                    )}>
                      <Icon className={clsx('w-6 h-6', isActive ? 'text-white' : 'text-stone-600 dark:text-stone-400')} />
                    </div>
                    <span className={clsx('font-medium', isActive ? 'text-teal-600 dark:text-teal-400' : 'text-stone-900 dark:text-white')}>
                      {tema.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Taxas e Percentuais Padrão */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Taxas e Percentuais Padrão
            </CardTitle>
            <CardDescription>
            Valores usados como sugestão nos formulários e no simulador. Podem ser alterados a qualquer momento.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Impostos Padrão (%)"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={config.impostosPadrao}
                onChange={(e) => atualizar({ impostosPadrao: parseFloat(e.target.value.replace(',', '.') || '0') })}
                placeholder="Ex: 12.5"
                helperText="Simples Nacional, Lucro Presumido, etc."
              />

              <Input
                label="Taxa Cartão Padrão (%)"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={config.taxaCartaoPadrao}
                onChange={(e) => atualizar({ taxaCartaoPadrao: parseFloat(e.target.value.replace(',', '.') || '0') })}
                placeholder="Ex: 3.5"
                helperText="Crédito à vista"
              />

              <Input
                label="Taxa Delivery Padrão (%)"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={config.taxaDeliveryPadrao}
                onChange={(e) => atualizar({ taxaDeliveryPadrao: parseFloat(e.target.value.replace(',', '.') || '0') })}
                placeholder="Ex: 25"
                helperText="iFood, Rappi, 99, etc."
              />

              <Input
                label="Encargos Trabalhistas Padrão (%)"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={config.encargosTrabalhistasPadrao}
                onChange={(e) => atualizar({ encargosTrabalhistasPadrao: parseFloat(e.target.value.replace(',', '.') || '0') })}
                placeholder="Ex: 35"
                helperText="INSS Patronal + FGTS + Outros"
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.arredondamentoPsicologico}
                  onChange={(e) => atualizar({ arredondamentoPsicologico: e.target.checked })}
                  className="w-4 h-4 text-teal-600 border-stone-300 rounded focus:ring-teal-500"
                />
                <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
                  Arredondamento Psicológico Automático
                </span>
              </label>
              <span className="text-sm text-stone-500 dark:text-stone-400">
                (Ex: 29,57 → 29,90 | 45,12 → 45,90)
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Moeda */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Moeda e Formato
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Moeda
                </label>
                <div className="px-4 py-3 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
                  <span className="font-mono text-stone-900 dark:text-white">BRL (Real Brasileiro - R$)</span>
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                  Formato: R$ 1.234,56 | Percentual: 12,5%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Backup e Restauração */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Backup e Restauração
            </CardTitle>
            <CardDescription>
              Exporte todos os dados para arquivo JSON ou importe um backup anterior
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={exportar} className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Exportar Backup (JSON)
              </Button>
              <Button variant="outline" onClick={() => setShowImportModal(true)} className="flex-1">
                <Upload className="w-4 h-4 mr-2" />
                Importar Backup
              </Button>
            </div>

            <div className="p-4 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700">
              <p className="text-sm text-stone-700 dark:text-stone-300">
                <strong>O backup inclui:</strong> Dados da empresa, custos fixos, funcionários, custos variáveis,
                produtos/serviços e configurações. O arquivo JSON pode ser usado para restaurar os dados
                em outra instalação ou após reinstalação. O histórico mensal não entra no arquivo.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Modal de Importação */}
        <Modal
          isOpen={showImportModal}
          onClose={() => { setShowImportModal(false); setImportFile(null); }}
          title="Importar Backup"
          size="md"
        >
          <div className="space-y-4">
            <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-amber-800 dark:text-amber-300">Atenção</p>
                  <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                    A importação substituirá TODOS os dados atuais. Faça um backup antes de continuar se quiser preservar os dados atuais.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
                Selecione o arquivo JSON de backup
              </label>
              <input
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="w-full px-4 py-3 border border-stone-300 dark:border-stone-600 rounded-lg bg-white dark:bg-stone-800 text-stone-900 dark:text-white focus:ring-2 focus:ring-teal-500"
              />
              {importFile && (
                <p className="mt-2 text-sm text-emerald-600 dark:text-emerald-400">
                  Selecionado: {importFile.name} ({formatarNumero(importFile.size)} bytes)
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-700">
              <Button variant="ghost" onClick={() => { setShowImportModal(false); setImportFile(null); }}>
                Cancelar
              </Button>
              <Button onClick={handleImport} loading={importLoading} disabled={!importFile}>
                Importar Backup
              </Button>
            </div>
          </div>
        </Modal>

        {/* Zona de Perigo */}
        <Card className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-400">
              <Shield className="w-5 h-5" />
              Zona de Perigo
            </CardTitle>
            <CardDescription>
              Ações irreversíveis. Use com extrema cautela.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="font-medium text-red-700 dark:text-red-400">Limpar Todos os Dados</p>
                <p className="text-sm text-red-600 dark:text-red-500 mt-1">
                  Remove permanentemente empresa, custos, funcionários, insumos com estoque e compras, produtos e configurações para toda a equipe, além dos dados deste navegador. Não pode ser desfeito.
                </p>
              </div>
              <Button variant="danger" onClick={limparTodosDados}>
                <Trash2 className="w-4 h-4 mr-2" />
                Apagar Tudo
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Informações do Sistema */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5" />
              Informações do Sistema
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                <p className="text-stone-500 dark:text-stone-400">Versão</p>
                <p className="font-medium text-stone-900 dark:text-white">2.0</p>
              </div>
              <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                <p className="text-stone-500 dark:text-stone-400">Tecnologia</p>
                <p className="font-medium text-stone-900 dark:text-white">Next.js 16 + React 19 + TypeScript</p>
              </div>
              <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                <p className="text-stone-500 dark:text-stone-400">Armazenamento</p>
                <p className="font-medium text-stone-900 dark:text-white">Nuvem (Supabase)</p>
              </div>
              <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-lg">
                <p className="text-stone-500 dark:text-stone-400">Idioma</p>
                <p className="font-medium text-stone-900 dark:text-white">Português (Brasil)</p>
              </div>
            </div>

            <div className="mt-6 p-4 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-lg">
              <h4 className="font-medium text-teal-800 dark:text-teal-300 mb-2">Sobre o Precifica</h4>
              <p className="text-sm text-teal-700 dark:text-teal-400">
                Sistema de precificação completo para pequenas empresas brasileiras.
                Calcula custos fixos, variáveis, folha de pagamento, ponto de equilíbrio e preços sugeridos.
                Os cadastros ficam na nuvem, separados por empresa. Notas fiscais e o tema ainda ficam só neste navegador.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

// Import necessário
import { clsx } from 'clsx';
import { Info } from 'lucide-react';
