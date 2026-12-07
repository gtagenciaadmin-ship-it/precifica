'use client';

import { useEffect, useState } from 'react';
import type { Empresa, Segmento, TipoPessoa, RegimeTributario } from '@/types';
import {
  SEGMENTO_LABELS,
  TIPO_PESSOA_LABELS,
  REGIME_TRIBUTARIO_LABELS,
} from '@/types';
import { Input, Select, Button } from '@/components/ui';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';

interface EmpresaFormProps {
  empresa: Empresa | null;
  onSave: (dados: Partial<Empresa>) => void;
  loading?: boolean;
}

const ESTADOS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

const SEGMENTO_OPTIONS = Object.entries(SEGMENTO_LABELS).map(([value, label]) => ({ value, label }));
const TIPO_PESSOA_OPTIONS = Object.entries(TIPO_PESSOA_LABELS).map(([value, label]) => ({ value, label }));
const REGIME_OPTIONS = Object.entries(REGIME_TRIBUTARIO_LABELS).map(([value, label]) => ({ value, label }));

const FORMULARIO_PADRAO: Partial<Empresa> = {
  nome: '',
  segmento: 'restaurante',
  tipoPessoa: 'LTDA',
  regimeTributario: 'simples',
  estado: 'SP',
  cidade: '',
  metaFaturamentoMensal: 100000,
  margemLucroDesejada: 30,
};

export function EmpresaForm({ empresa, onSave, loading }: EmpresaFormProps) {
  const [formData, setFormData] = useState<Partial<Empresa>>({ ...FORMULARIO_PADRAO, ...empresa });

  const [errors, setErrors] = useState<Partial<Record<keyof Empresa, string>>>({});

  // O hook carrega o localStorage depois da montagem. Sincronizar aqui evita
  // que os dados salvos desapareçam visualmente após um refresh ou no mobile.
  useEffect(() => {
    setFormData({ ...FORMULARIO_PADRAO, ...(empresa || {}) });
    setErrors({});
  }, [empresa]);

  const validate = () => {
    const newErrors: Partial<Record<keyof Empresa, string>> = {};

    if (!formData.nome?.trim()) {
      newErrors.nome = 'Nome da empresa é obrigatório';
    }
    if (!formData.cidade?.trim()) {
      newErrors.cidade = 'Cidade é obrigatória';
    }
    if ((formData.metaFaturamentoMensal ?? 0) <= 0) {
      newErrors.metaFaturamentoMensal = 'Meta de faturamento deve ser maior que zero';
    }
    if ((formData.margemLucroDesejada ?? 0) < 0 || (formData.margemLucroDesejada ?? 0) > 100) {
      newErrors.margemLucroDesejada = 'Margem deve estar entre 0% e 100%';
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

  const handleChange = (field: keyof Empresa, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Input
          label="Nome da Empresa *"
          value={formData.nome || ''}
          onChange={(e) => handleChange('nome', e.target.value)}
          error={errors.nome}
          placeholder="Ex: Minha Empresa Ltda"
        />

        <Select
          label="Segmento *"
          value={formData.segmento || 'restaurante'}
          onChange={(e) => handleChange('segmento', e.target.value as Segmento)}
          options={SEGMENTO_OPTIONS}
        />

        <Select
          label="Tipo de Pessoa *"
          value={formData.tipoPessoa || 'LTDA'}
          onChange={(e) => handleChange('tipoPessoa', e.target.value as TipoPessoa)}
          options={TIPO_PESSOA_OPTIONS}
        />

        <Select
          label="Regime Tributário *"
          value={formData.regimeTributario || 'simples'}
          onChange={(e) => handleChange('regimeTributario', e.target.value as RegimeTributario)}
          options={REGIME_OPTIONS}
        />

        <Select
          label="Estado *"
          value={formData.estado || 'SP'}
          onChange={(e) => handleChange('estado', e.target.value)}
          options={ESTADOS_BRASIL.map(e => ({ value: e, label: e }))}
        />

        <Input
          label="Cidade *"
          value={formData.cidade || ''}
          onChange={(e) => handleChange('cidade', e.target.value)}
          error={errors.cidade}
          placeholder="Ex: São Paulo"
        />

        <Input
          label="Meta de Faturamento Mensal *"
          type="number"
          step="100"
          min="0"
          value={formData.metaFaturamentoMensal || ''}
          onChange={(e) => handleChange('metaFaturamentoMensal', parseFloat(e.target.value.replace(',', '.') || '0'))}
          error={errors.metaFaturamentoMensal}
          placeholder="Ex: 100000"
          helperText="Valor em reais (R$)"
        />

        <Input
          label="Margem de Lucro Desejada (%) *"
          type="number"
          step="0.1"
          min="0"
          max="100"
          value={formData.margemLucroDesejada || ''}
          onChange={(e) => handleChange('margemLucroDesejada', parseFloat(e.target.value.replace(',', '.') || '0'))}
          error={errors.margemLucroDesejada}
          placeholder="Ex: 30"
          helperText="Percentual de margem desejada"
        />
      </div>

      <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => {
          setFormData({ ...FORMULARIO_PADRAO, ...(empresa || {}) });
          setErrors({});
        }}>
          Limpar
        </Button>
        <Button type="submit" loading={loading}>
          {empresa ? 'Atualizar Empresa' : 'Salvar Empresa'}
        </Button>
      </div>
    </form>
  );
}
