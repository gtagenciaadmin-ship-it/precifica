'use client';

import { useState, useEffect } from 'react';
import type { Funcionario, Configuracoes } from '@/types';
import { Input, Select, Button } from '@/components/ui';
import { formatarMoeda, calcularCustoFuncionario } from '@/lib/calculos';

interface FuncionarioFormProps {
  funcionario?: Funcionario | null;
  configuracoes: Configuracoes;
  onSave: (dados: Omit<Funcionario, 'id' | 'createdAt' | 'updatedAt'>) => void;
  loading?: boolean;
}

export function FuncionarioForm({ funcionario, configuracoes, onSave, loading }: FuncionarioFormProps) {
  const [formData, setFormData] = useState<Omit<Funcionario, 'id' | 'createdAt' | 'updatedAt'>>({
    nome: '',
    cargo: '',
    salarioBruto: 0,
    horasTrabalhadas: 220,
    jornada: 44,
    beneficios: 0,
    encargosTrabalhistas: configuracoes.encargosTrabalhistasPadrao,
    comissoes: 0,
    valeTransporte: 0,
    valeAlimentacao: 0,
    inssPatronal: 20,
    fgts: 8,
    decimoTerceiro: 0,
    feriasProporcionais: 0,
    ativo: true,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof Funcionario, string>>>({});

// Populate form when editing
  useEffect(() => {
    if (funcionario) {
      setFormData({
        nome: funcionario.nome,
        cargo: funcionario.cargo,
        salarioBruto: funcionario.salarioBruto,
        horasTrabalhadas: funcionario.horasTrabalhadas,
        jornada: funcionario.jornada,
        beneficios: funcionario.beneficios,
        encargosTrabalhistas: funcionario.encargosTrabalhistas,
        comissoes: funcionario.comissoes,
        valeTransporte: funcionario.valeTransporte,
        valeAlimentacao: funcionario.valeAlimentacao,
        inssPatronal: funcionario.inssPatronal,
        fgts: funcionario.fgts,
        decimoTerceiro: funcionario.decimoTerceiro,
        feriasProporcionais: funcionario.feriasProporcionais,
        ativo: funcionario.ativo,
      });
    } else {
      setFormData({
        nome: '',
        cargo: '',
        salarioBruto: 0,
        horasTrabalhadas: 220,
        jornada: 44,
        beneficios: 0,
        encargosTrabalhistas: configuracoes.encargosTrabalhistasPadrao,
        comissoes: 0,
        valeTransporte: 0,
        valeAlimentacao: 0,
        inssPatronal: 20,
        fgts: 8,
        decimoTerceiro: 0,
        feriasProporcionais: 0,
        ativo: true,
      });
    }
  }, [funcionario, configuracoes.encargosTrabalhistasPadrao]);

  // Calcular custo total em tempo real
  const custoTotal = calcularCustoFuncionario(
    { ...formData, id: '', createdAt: '', updatedAt: '' } as Funcionario,
    configuracoes
  );

  const validate = () => {
    const newErrors: Partial<Record<keyof Funcionario, string>> = {};

    if (!formData.nome?.trim()) {
      newErrors.nome = 'Nome do funcionário é obrigatório';
    }
    if (!formData.cargo?.trim()) {
      newErrors.cargo = 'Cargo é obrigatório';
    }
    if (formData.salarioBruto <= 0) {
      newErrors.salarioBruto = 'Salário bruto deve ser maior que zero';
    }
    if (formData.horasTrabalhadas <= 0) {
      newErrors.horasTrabalhadas = 'Horas trabalhadas deve ser maior que zero';
    }
    if (formData.jornada <= 0) {
      newErrors.jornada = 'Jornada deve ser maior que zero';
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
    if (errors[field as keyof Funcionario]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Input
          label="Nome *"
          value={formData.nome}
          onChange={(e) => handleChange('nome', e.target.value)}
          error={errors.nome}
          placeholder="Ex: João Silva"
        />

        <Input
          label="Cargo *"
          value={formData.cargo}
          onChange={(e) => handleChange('cargo', e.target.value)}
          error={errors.cargo}
          placeholder="Ex: Gerente, Atendente, Cozinheiro"
        />

        <Input
          label="Salário Bruto (R$) *"
          type="number"
          step="0.01"
          min="0.01"
          value={formData.salarioBruto}
          onChange={(e) => handleChange('salarioBruto', parseFloat(e.target.value.replace(',', '.') || '0'))}
          error={errors.salarioBruto}
          placeholder="Ex: 3000"
        />

        <Input
          label="Horas Trabalhadas/Mês *"
          type="number"
          min="1"
          value={formData.horasTrabalhadas}
          onChange={(e) => handleChange('horasTrabalhadas', parseInt(e.target.value || '220', 10))}
          error={errors.horasTrabalhadas}
          placeholder="Ex: 220"
        />

        <Input
          label="Jornada Semanal (horas) *"
          type="number"
          min="1"
          max="44"
          value={formData.jornada}
          onChange={(e) => handleChange('jornada', parseInt(e.target.value || '44', 10))}
          error={errors.jornada}
          placeholder="Ex: 44"
        />

        <Input
          label="Benefícios (R$)"
          type="number"
          step="0.01"
          min="0"
          value={formData.beneficios}
          onChange={(e) => handleChange('beneficios', parseFloat(e.target.value.replace(',', '.') || '0'))}
          placeholder="Ex: 500"
          helperText="Plano de saúde, seguro de vida, etc."
        />

        <Input
          label="Encargos Trabalhistas (%)"
          type="number"
          step="0.1"
          min="0"
          max="100"
          value={formData.encargosTrabalhistas}
          onChange={(e) => handleChange('encargosTrabalhistas', parseFloat(e.target.value.replace(',', '.') || '0'))}
          placeholder="Ex: 20"
          helperText="Percentual sobre salário bruto"
        />

        <Input
          label="Comissões (R$)"
          type="number"
          step="0.01"
          min="0"
          value={formData.comissoes}
          onChange={(e) => handleChange('comissoes', parseFloat(e.target.value.replace(',', '.') || '0'))}
          placeholder="Ex: 500"
        />

        <Input
          label="Vale-Transporte (R$)"
          type="number"
          step="0.01"
          min="0"
          value={formData.valeTransporte}
          onChange={(e) => handleChange('valeTransporte', parseFloat(e.target.value.replace(',', '.') || '0'))}
          placeholder="Ex: 200"
        />

        <Input
          label="Vale-Alimentação/Refeição (R$)"
          type="number"
          step="0.01"
          min="0"
          value={formData.valeAlimentacao}
          onChange={(e) => handleChange('valeAlimentacao', parseFloat(e.target.value.replace(',', '.') || '0'))}
          placeholder="Ex: 600"
        />

        <Input
          label="INSS Patronal (%)"
          type="number"
          step="0.1"
          min="0"
          max="100"
          value={formData.inssPatronal}
          onChange={(e) => handleChange('inssPatronal', parseFloat(e.target.value.replace(',', '.') || '0'))}
          placeholder="Ex: 20"
        />

        <Input
          label="FGTS (%)"
          type="number"
          step="0.1"
          min="0"
          max="100"
          value={formData.fgts}
          onChange={(e) => handleChange('fgts', parseFloat(e.target.value.replace(',', '.') || '0'))}
          placeholder="Ex: 8"
        />
      </div>

      <div className="bg-teal-50 dark:bg-teal-900/20 rounded-lg p-4 border border-teal-200 dark:border-teal-800">
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold text-teal-900 dark:text-teal-100">
            Custo Total Estimado do Funcionário:
          </span>
          <span className="text-2xl font-bold text-teal-600 dark:text-teal-400">
            {formatarMoeda(custoTotal)}
          </span>
        </div>
        <p className="text-sm text-teal-700 dark:text-teal-300 mt-1">
          Inclui salário, encargos, benefícios, INSS patronal, FGTS, 13º e férias proporcionais provisionados.
        </p>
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
          Funcionário ativo
        </label>
      </div>

      <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => setFormData({
          nome: '', cargo: '', salarioBruto: 0, horasTrabalhadas: 220, jornada: 44,
          beneficios: 0, encargosTrabalhistas: configuracoes.encargosTrabalhistasPadrao,
          comissoes: 0, valeTransporte: 0, valeAlimentacao: 0, inssPatronal: 20, fgts: 8,
          decimoTerceiro: 0, feriasProporcionais: 0, ativo: true
        })}>
          Limpar
        </Button>
        <Button type="submit" loading={loading}>
          {funcionario ? 'Atualizar Funcionário' : 'Adicionar Funcionário'}
        </Button>
      </div>
    </form>
  );
}