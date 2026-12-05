'use client';

import { useCallback } from 'react';
import type { BackupData } from '@/types';
import { exportarBackup, importarBackup, gerarId } from '@/lib/utils';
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

  const importar = useCallback((arquivo: File) => {
    return new Promise<void>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string) as BackupData;
          importarBackup(data);
          addToast('success', 'Backup importado com sucesso!');
          resolve();
        } catch (error) {
          addToast('error', 'Arquivo de backup inválido');
          reject(error);
        }
      };
      reader.onerror = () => {
        addToast('error', 'Erro ao ler arquivo');
        reject(new Error('Erro ao ler arquivo'));
      };
      reader.readAsText(arquivo);
    });
  }, []);

  const limparTodosDados = useCallback(() => {
    if (confirm('Tem certeza que deseja apagar TODOS os dados? Esta ação não pode ser desfeita.')) {
      localStorage.clear();
      addToast('success', 'Todos os dados foram removidos');
      window.location.reload();
    }
  }, []);

  return {
    exportar,
    importar,
    limparTodosDados,
  };
}