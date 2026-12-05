'use client';

import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui';
import { EmpresaForm } from '@/components/forms';
import { useEmpresa } from '@/hooks/useEmpresa';
import { Building2, CheckCircle, AlertCircle } from 'lucide-react';
import type { Empresa } from '@/types';

export default function EmpresaPage() {
  const { empresa, loading, atualizarEmpresa } = useEmpresa();

  const handleSave = (dados: Partial<Empresa>) => {
    atualizarEmpresa(dados);
  };

  if (loading) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto">
          <Card className="animate-pulse">
            <CardContent className="h-96" />
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-blue-600" />
            Cadastro da Empresa
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Configure as informações básicas da sua empresa para cálculos precisos
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Informações da Empresa</CardTitle>
            <CardDescription>
              Preencha os dados abaixo. Todos os campos marcados com * são obrigatórios.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmpresaForm empresa={empresa} onSave={handleSave} />
          </CardContent>
        </Card>

        {empresa && (
          <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
            <CardContent className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-green-800 dark:text-green-300">
                  Empresa cadastrada com sucesso!
                </p>
                <p className="text-sm text-green-700 dark:text-green-400 mt-1">
                  <strong>{empresa.nome}</strong> — {empresa.segmento} — {empresa.tipoPessoa} — {empresa.regimeTributario}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {!empresa && (
          <Card className="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
            <CardContent className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-yellow-800 dark:text-yellow-300">
                  Empresa não configurada
                </p>
                <p className="text-sm text-yellow-700 dark:text-yellow-400 mt-1">
                  Preencha o formulário acima para começar a usar o sistema de precificação.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}