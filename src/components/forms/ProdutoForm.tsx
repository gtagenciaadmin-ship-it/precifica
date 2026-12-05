'use client';

import { useState, useEffect } from 'react';
import type { ProdutoServico, CategoriaProduto, CustoVariavel } from '@/types';
import { CATEGORIA_PRODUTO_LABELS } from '@/types';
import { Input, Select, Button, Badge } from '@/components/ui';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';

interface ProdutoFormProps {
  produto?: ProdutoServico | null;
  custosVariaveis: CustoVariavel[];
  onSave: (dados: Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>) => void;
  loading?: boolean;
}

const CATEGORIA_OPTIONS = Object.entries(CATEGORIA_PRODUTO_LABELS).map(([value, label]) => ({ value, label }));

export function ProdutoForm({ produto, custosVariaveis, onSave, loading }: ProdutoFormProps) {
  const [formData, setFormData] = useState<Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>>({
    nome: '',
    categoria: 'produto',
    custoDireto: 0,
    custosVariaveisIds: [],
    precoVendaAtual: 0,
    margemLucroDesejada: 30,
    quantidadeVendidaMes: 0,
    ativo: true,
  });

  const [errors, setErrors] = useState<Partial<Record<keyof ProdutoServico, string>>>({});

  // Populate form when editing
  useEffect(() => {
    if (produto) {
      setFormData({
        nome: produto.nome,
        categoria: produto.categoria,
        custoDireto: produto.custoDireto,
        custosVariaveisIds: produto.custosVariaveisIds,
        precoVendaAtual: produto.precoVendaAtual,
        margemLucroDesejada: produto.margemLucroDesejada,
        quantidadeVendidaMes: produto.quantidadeVendidaMes,
        ativo: produto.ativo,
      });
    } else {
      setFormData({
        nome: '',
        categoria: 'produto',
        custoDireto: 0,
        custosVariaveisIds: [],
        precoVendaAtual: 0,
        margemLucroDesejada: 30,
        quantidadeVendidaMes: 0,
        ativo: true,
      });
    }
  }, [produto]);

  // Filtrar apenas custos variáveis ativos
  const custosAtivos = custosVariaveis.filter(c => c.ativo);

  const validate = () => {
    const newErrors: Partial<Record<keyof ProdutoServico, string>> = {};

    if (!formData.nome?.trim()) {
      newErrors.nome = 'Nome do produto/serviço é obrigatório';
    }
    if (formData.custoDireto < 0) {
      newErrors.custoDireto = 'Custo direto não pode ser negativo';
    }
    if (formData.precoVendaAtual < 0) {
      newErrors.precoVendaAtual = 'Preço de venda não pode ser negativo';
    }
    if (formData.margemLucroDesejada < 0 || formData.margemLucroDesejada > 100) {
      newErrors.margemLucroDesejada = 'Margem deve estar entre 0% e 100%';
    }
    if (formData.quantidadeVendidaMes < 0) {
      newErrors.quantidadeVendidaMes = 'Quantidade não pode ser negativa';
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

  const handleChange = (field: keyof typeof formData, value: string | number | boolean | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field as keyof ProdutoServico]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleCustoVariavelChange = (custoId: string, checked: boolean) => {
    const novosIds = checked
      ? [...formData.custosVariaveisIds, custoId]
      : formData.custosVariaveisIds.filter(id => id !== custoId);
    handleChange('custosVariaveisIds', novosIds);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Input
          label="Nome *"
          value={formData.nome}
          onChange={(e) => handleChange('nome', e.target.value)}
          error={errors.nome}
          placeholder="Ex: Prato Executivo, Hambúrguer Artesanal"
        />

        <Select
          label="Categoria *"
          value={formData.categoria}
          onChange={(e) => handleChange('categoria', e.target.value as CategoriaProduto)}
          options={CATEGORIA_OPTIONS}
        />

        <Input
          label="Custo Direto (R$) *"
          type="number"
          step="0.01"
          min="0"
          value={formData.custoDireto}
          onChange={(e) => handleChange('custoDireto', parseFloat(e.target.value.replace(',', '.') || '0'))}
          error={errors.custoDireto}
          placeholder="Ex: 15.00"
          helperText="Custo de compra ou produção do item"
        />

        <Input
          label="Preço de Venda Atual (R$) *"
          type="number"
          step="0.01"
          min="0"
          value={formData.precoVendaAtual}
          onChange={(e) => handleChange('precoVendaAtual', parseFloat(e.target.value.replace(',', '.') || '0'))}
          error={errors.precoVendaAtual}
          placeholder="Ex: 35.00"
        />

        <Input
          label="Margem de Lucro Desejada (%) *"
          type="number"
          step="0.1"
          min="0"
          max="100"
          value={formData.margemLucroDesejada}
          onChange={(e) => handleChange('margemLucroDesejada', parseFloat(e.target.value.replace(',', '.') || '0'))}
          error={errors.margemLucroDesejada}
          placeholder="Ex: 30"
        />

        <Input
          label="Quantidade Vendida no Mês *"
          type="number"
          min="0"
          value={formData.quantidadeVendidaMes}
          onChange={(e) => handleChange('quantidadeVendidaMes', parseInt(e.target.value || '0', 10))}
          error={errors.quantidadeVendidaMes}
          placeholder="Ex: 100"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Custos Variáveis Aplicáveis
        </label>
        {custosAtivos.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 italic">
            Nenhum custo variável cadastrado. Cadastre custos variáveis primeiro.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {custosAtivos.map((cv) => (
              <label
                key={cv.id}
                className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={formData.custosVariaveisIds.includes(cv.id)}
                  onChange={(e) => handleCustoVariavelChange(cv.id, e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate block">
                    {cv.nome}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" size="sm">
                      {cv.tipoCalculo === 'fixo_por_venda'
                        ? `R$ ${cv.valor.toFixed(2).replace('.', ',')}/venda`
                        : `${cv.valor.toFixed(1).replace('.', ',')}%`}
                    </Badge>
                    <Badge variant="outline" size="sm" className="text-xs">
                      {CATEGORIA_CUSTO_VARIAVEL_LABELS[cv.categoria]}
                    </Badge>
                  </div>
                </div>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="ativo"
          checked={formData.ativo}
          onChange={(e) => handleChange('ativo', e.target.checked)}
          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
        />
        <label htmlFor="ativo" className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
          Produto/Serviço ativo
        </label>
      </div>

      <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => setFormData({
          nome: '', categoria: 'produto', custoDireto: 0, custosVariaveisIds: [],
          precoVendaAtual: 0, margemLucroDesejada: 30, quantidadeVendidaMes: 0, ativo: true
        })}>
          Limpar
        </Button>
        <Button type="submit" loading={loading}>
          {produto ? 'Atualizar Produto/Serviço' : 'Adicionar Produto/Serviço'}
        </Button>
      </div>
    </form>
  );
}

// Import necessário para o Badge dentro do componente
import { CATEGORIA_CUSTO_VARIAVEL_LABELS } from '@/types';