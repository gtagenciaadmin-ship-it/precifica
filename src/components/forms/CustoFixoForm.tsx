'use client';

import { useState, useEffect } from 'react';
import type { CustoFixo, CategoriaCustoFixo } from '@/types';
import { CATEGORIA_CUSTO_FIXO_LABELS } from '@/types';
import { Input, Select, Button } from '@/components/ui';
import { formatarMoeda } from '@/lib/calculos';

interface CustoFixoFormProps {
  custo?: CustoFixo | null;
  onSave: (dados: Omit<CustoFixo, 'id' | 'createdAt' | 'updatedAt'>) => void;
  loading?: boolean;
}

const CATEGORIA_OPTIONS = Object.entries(CATEGORIA_CUSTO_FIXO_LABELS).map(([value, label]) => ({ value, label }));

export function CustoFixoForm({ custo, onSave, loading }: CustoFixoFormProps) {
  const [formData, setFormData] = useState<Omit<CustoFixo, 'id' | 'createdAt' | 'updatedAt'>>({
    nome: '',
    valor: 0,
    categoria: 'aluguel',
    dataVencimento: 1,
    ativo: true,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof CustoFixo, string>>>({});

  // Populate form when editing
  useEffect(() => {
    if (custo) {
      setFormData({
        nome: custo.nome,
        valor: custo.valor,
        categoria: custo.categoria,
        dataVencimento: custo.dataVencimento,
        ativo: custo.ativo,
      });
    } else {
      setFormData({
        nome: '',
        valor: 0,
        categoria: 'aluguel',
        dataVencimento: 1,
        ativo: true,
      });
    }
  }, [custo]);

  const validate = () => {
    const newErrors: Partial<Record<keyof CustoFixo, string>> = {};

    if (!formData.nome?.trim()) {
      newErrors.nome = 'Nome do custo é obrigatório';
    }
    if (formData.valor <= 0) {
      newErrors.valor = 'Valor deve ser maior que zero';
    }
    if (formData.dataVencimento < 1 || formData.dataVencimento > 31) {
      newErrors.dataVencimento = 'Dia de vencimento deve ser entre 1 e 31';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSave(formData);
    }
  };

  const handleChange = (field: keyof typeof formData, value: string | number | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field as keyof CustoFixo]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Input
          label="Nome do Custo *"
          value={formData.nome}
          onChange={(e) => handleChange('nome', e.target.value)}
          error={errors.nome}
          placeholder="Ex: Aluguel do ponto comercial"
        />

        <Select
          label="Categoria *"
          value={formData.categoria}
          onChange={(e) => handleChange('categoria', e.target.value as CategoriaCustoFixo)}
          options={CATEGORIA_OPTIONS}
        />

        <Input
          label="Valor Mensal (R$) *"
          type="number"
          step="0.01"
          min="0.01"
          value={formData.valor}
          onChange={(e) => handleChange('valor', parseFloat(e.target.value.replace(',', '.') || '0'))}
          error={errors.valor}
          placeholder="Ex: 5000"
        />

        <Input
          label="Dia do Vencimento *"
          type="number"
          min="1"
          max="31"
          value={formData.dataVencimento}
          onChange={(e) => handleChange('dataVencimento', parseInt(e.target.value || '1', 10))}
          error={errors.dataVencimento}
          placeholder="Ex: 5"
          helperText="Dia do mês (1 a 31)"
        />

        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="ativo"
            checked={formData.ativo}
            onChange={(e) => handleChange('ativo', e.target.checked)}
            className="w-4 h-4 text-teal-600 border-stone-300 rounded focus:ring-teal-500"
          />
          <label htmlFor="ativo" className="text-sm font-medium text-stone-700 dark:text-stone-300 cursor-pointer">
            Custo ativo
          </label>
        </div>
      </div>

      <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => setFormData({ nome: '', valor: 0, categoria: 'aluguel', dataVencimento: 1, ativo: true })}>
          Limpar
        </Button>
        <Button type="submit" loading={loading}>
          {custo ? 'Atualizar Custo' : 'Adicionar Custo'}
        </Button>
      </div>
    </form>
  );
}