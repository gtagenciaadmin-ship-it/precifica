'use client';

import { useState, useEffect } from 'react';
import type { CustoVariavel, CategoriaCustoVariavel, TipoCalculoVariavel } from '@/types';
import {
  CATEGORIA_CUSTO_VARIAVEL_LABELS,
  TIPO_CALCULO_VARIAVEL_LABELS,
} from '@/types';
import { Input, Select, Button } from '@/components/ui';

interface CustoVariavelFormProps {
  custo?: CustoVariavel | null;
  onSave: (dados: Omit<CustoVariavel, 'id' | 'createdAt' | 'updatedAt'>) => void;
  loading?: boolean;
}

const CATEGORIA_OPTIONS = Object.entries(CATEGORIA_CUSTO_VARIAVEL_LABELS).map(([value, label]) => ({ value, label }));
const TIPO_CALCULO_OPTIONS = Object.entries(TIPO_CALCULO_VARIAVEL_LABELS).map(([value, label]) => ({ value, label }));

export function CustoVariavelForm({ custo, onSave, loading }: CustoVariavelFormProps) {
  const [formData, setFormData] = useState<Omit<CustoVariavel, 'id' | 'createdAt' | 'updatedAt'>>({
    nome: '',
    valor: 0,
    categoria: 'taxa_maquininha',
    tipoCalculo: 'percentual_preco',
    ativo: true,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof CustoVariavel, string>>>({});

  // Populate form when editing
  useEffect(() => {
    if (custo) {
      setFormData({
        nome: custo.nome,
        valor: custo.valor,
        categoria: custo.categoria,
        tipoCalculo: custo.tipoCalculo,
        ativo: custo.ativo,
      });
    } else {
      setFormData({
        nome: '',
        valor: 0,
        categoria: 'taxa_maquininha',
        tipoCalculo: 'percentual_preco',
        ativo: true,
      });
    }
  }, [custo]);

  const validate = () => {
    const newErrors: Partial<Record<keyof CustoVariavel, string>> = {};

    if (!formData.nome?.trim()) {
      newErrors.nome = 'Nome do custo é obrigatório';
    }
    if (formData.valor <= 0) {
      newErrors.valor = 'Valor deve ser maior que zero';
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
    if (errors[field as keyof CustoVariavel]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const getHelperText = (tipo: TipoCalculoVariavel, categoria: CategoriaCustoVariavel) => {
    if (tipo === 'fixo_por_venda') {
      return 'Valor fixo cobrado a cada venda (ex: R$ 3,50 por embalagem)';
    }
    if (tipo === 'percentual_preco') {
      return 'Percentual aplicado sobre o preço de venda do item';
    }
    return 'Percentual aplicado sobre o faturamento total';
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Input
          label="Nome do Custo *"
          value={formData.nome}
          onChange={(e) => handleChange('nome', e.target.value)}
          error={errors.nome}
          placeholder="Ex: Taxa maquininha crédito"
        />

        <Select
          label="Categoria *"
          value={formData.categoria}
          onChange={(e) => handleChange('categoria', e.target.value as CategoriaCustoVariavel)}
          options={CATEGORIA_OPTIONS}
        />

        <Select
          label="Tipo de Cálculo *"
          value={formData.tipoCalculo}
          onChange={(e) => handleChange('tipoCalculo', e.target.value as TipoCalculoVariavel)}
          options={TIPO_CALCULO_OPTIONS}
          helperText={getHelperText(formData.tipoCalculo, formData.categoria)}
        />

        <Input
          label={
            formData.tipoCalculo === 'fixo_por_venda'
              ? 'Valor por Venda (R$) *'
              : 'Percentual (%) *'
          }
          type="number"
          step="0.01"
          min="0.01"
          max={formData.tipoCalculo !== 'fixo_por_venda' ? 100 : undefined}
          value={formData.valor}
          onChange={(e) => handleChange('valor', parseFloat(e.target.value.replace(',', '.') || '0'))}
          error={errors.valor}
          placeholder={
            formData.tipoCalculo === 'fixo_por_venda'
              ? 'Ex: 3.50'
              : 'Ex: 3.5'
          }
        />
      </div>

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

      <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => setFormData({
          nome: '', valor: 0, categoria: 'taxa_maquininha', tipoCalculo: 'percentual_preco', ativo: true
        })}>
          Limpar
        </Button>
        <Button type="submit" loading={loading}>
          {custo ? 'Atualizar Custo Variável' : 'Adicionar Custo Variável'}
        </Button>
      </div>
    </form>
  );
}