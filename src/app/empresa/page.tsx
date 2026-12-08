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
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-teal-600" />
            Cadastro da Empresa
          </h1>
          <p className="text-stone-600 dark:text-stone-400 mt-1">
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
          <Card className="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800">
            <CardContent className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-emerald-800 dark:text-emerald-300">
                  Empresa cadastrada com sucesso!
                </p>
                <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">
                  <strong>{empresa.nome}</strong> — {empresa.segmento} — {empresa.tipoPessoa} — {empresa.regimeTributario}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {!empresa && (
          <Card className="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
            <CardContent className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium text-amber-800 dark:text-amber-300">
                  Empresa não configurada
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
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