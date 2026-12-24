'use client';

import { useCallback } from 'react';
import type { BackupData } from '@/types';
import { exportarBackup, importarBackup } from '@/lib/utils';
import { CHAVES, aguardarEnvio, gravarDado, obterEstadoDados } from '@/lib/dados';
import { createClient } from '@/lib/supabase/client';
import { addToast } from '@/lib/utils';

export function useBackup() {
  const exportar = useCallback(() => {
    try {
      const data = exportarBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-pricing-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      addToast('success', 'Backup exportado com sucesso!');
    } catch (error) {
      addToast('error', 'Erro ao exportar backup');
      console.error(error);
    }
  }, []);

  const importar = useCallback(async (arquivo: File) => {
    try {
      if (!obterEstadoDados().gestor) throw new Error('Só o gestor da empresa pode importar um backup.');
      const data = JSON.parse(await arquivo.text()) as BackupData;
      // Importar substitui tudo: um JSON qualquer apagaria os cadastros da empresa.
      if (!data || !Array.isArray(data.produtosServicos) || !Array.isArray(data.custosFixos)) {
        throw new Error('Este arquivo não é um backup do Precifica.');
      }
      importarBackup(data);
      if (!(await aguardarEnvio())) throw new Error('O backup foi lido, mas não foi salvo na nuvem. Use "Tentar de novo".');
    } catch (error) {
      alert(error instanceof SyntaxError ? 'Arquivo de backup inválido.' : (error as Error).message);
      throw error;
    }
  }, []);

  const limparTodosDados = useCallback(async () => {
    if (!obterEstadoDados().gestor) {
      alert('Só o gestor da empresa pode apagar todos os dados.');
      return;
    }
    if (!confirm('Tem certeza que deseja apagar TODOS os dados da empresa, inclusive o histórico mensal, para toda a equipe? Esta ação não pode ser desfeita.')) return;
    CHAVES.forEach(chave => gravarDado(chave, null));
    // Só limpa o navegador depois que a nuvem confirmou.
    if (!(await aguardarEnvio())) return;
    const { error } = await createClient().from('negocio_resultados_mensais').delete().eq('tenant_id', obterEstadoDados().tenantId!);
    if (error) {
      alert('Os cadastros foram apagados, mas o histórico mensal não. Tente de novo.');
      return;
    }
    localStorage.clear();
    window.location.reload();
  }, []);

  return {
    exportar,
    importar,
    limparTodosDados,
  };
}