'use client';

import { useState, useEffect } from 'react';
import type {
  ProdutoServico,
  CategoriaProduto,
  CustoVariavel,
  Ingrediente,
  CanalVendaConfig,
  CanalVenda,
  Insumo,
} from '@/types';
import {
  CATEGORIA_PRODUTO_LABELS,
  UNIDADE_LABELS,
  CANAL_VENDA_LABELS,
} from '@/types';
import { Input, Select, Button, Badge } from '@/components/ui';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';
import { custoPorUnidadeBase } from '@/hooks/useInsumos';
import { Plus, Trash2, Edit2, X, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, AlertTriangle, CheckCircle } from 'lucide-react';

interface ProdutoFormProps {
  produto?: ProdutoServico | null;
  custosVariaveis: CustoVariavel[];
  insumos?: Insumo[];
  onSave: (dados: Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>) => void;
  loading?: boolean;
  onCancel: () => void;
}

const CATEGORIA_OPTIONS = Object.entries(CATEGORIA_PRODUTO_LABELS).map(([value, label]) => ({ value, label }));
const UNIDADE_OPTIONS = Object.entries(UNIDADE_LABELS).map(([value, label]) => ({ value, label }));
const CANAL_OPTIONS = Object.entries(CANAL_VENDA_LABELS).map(([value, label]) => ({ value, label }));

export function ProdutoForm({ produto, custosVariaveis, insumos = [], onSave, loading, onCancel }: ProdutoFormProps) {
  const [formData, setFormData] = useState<Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>>({
    nome: '',
    categoria: 'produto',
    custoDireto: 0,
    ingredientes: [],
    custosVariaveisIds: [],
    precoVendaAtual: 0,
    margemLucroDesejada: 30,
    quantidadeVendidaMes: 0,
    canaisVenda: [],
    ativo: true,
  });

  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [activeSection, setActiveSection] = useState<'basico' | 'ingredientes' | 'canais'>('basico');
  const [editandoIngrediente, setEditandoIngrediente] = useState<Ingrediente | null>(null);
  const [editandoCanal, setEditandoCanal] = useState<CanalVendaConfig | null>(null);
  const [touched, setTouched] = useState<Partial<Record<string, boolean>>>({});

  // Populate form when editing
  useEffect(() => {
    if (produto) {
      setFormData({
        nome: produto.nome,
        categoria: produto.categoria,
        custoDireto: produto.custoDireto,
        ingredientes: produto.ingredientes || [],
        custosVariaveisIds: produto.custosVariaveisIds,
        precoVendaAtual: produto.precoVendaAtual,
        margemLucroDesejada: produto.margemLucroDesejada,
        quantidadeVendidaMes: produto.quantidadeVendidaMes,
        canaisVenda: produto.canaisVenda || [],
        ativo: produto.ativo,
      });
    } else {
      setFormData({
        nome: '',
        categoria: 'produto',
        custoDireto: 0,
        ingredientes: [],
        custosVariaveisIds: [],
        precoVendaAtual: 0,
        margemLucroDesejada: 30,
        quantidadeVendidaMes: 0,
        canaisVenda: [],
        ativo: true,
      });
    }
    setActiveSection('basico');
    setEditandoIngrediente(null);
    setEditandoCanal(null);
  }, [produto]);

  const custosAtivos = custosVariaveis.filter(c => c.ativo);

  // ===== CÁLCULOS LOCAIS PARA PREVIEW =====
  const calcularCMVIngredientes = (ingredientes: Ingrediente[]): number => {
    return ingredientes.reduce((total, ing) => {
      const perda = ing.custoUnitario * ing.quantidade * (ing.perdaPercentual / 100);
      return total + ing.custoUnitario * ing.quantidade + perda;
    }, 0);
  };

  const custoDiretoCalculado = formData.ingredientes.length > 0
    ? calcularCMVIngredientes(formData.ingredientes)
    : formData.custoDireto;

  const validate = () => {
    const newErrors: Partial<Record<string, string>> = {};

    if (!formData.nome?.trim()) {
      newErrors.nome = 'Nome do produto/serviço é obrigatório';
    }
    if (custoDiretoCalculado < 0) {
      newErrors.custoDireto = 'Custo não pode ser negativo';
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
      // Salvar com custo direto calculado dos ingredientes se houver
      const dadosParaSalvar = {
        ...formData,
        custoDireto: custoDiretoCalculado,
      };
      onSave(dadosParaSalvar);
    }
  };

  const handleChange = (field: string, value: string | number | boolean | string[] | Ingrediente[] | CanalVendaConfig[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleInputChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (field === 'custoDireto' || field === 'precoVendaAtual' || field === 'margemLucroDesejada') {
      const numValue = parseFloat(value.replace(',', '.') || '0');
      handleChange(field, isNaN(numValue) ? 0 : numValue);
    } else if (field === 'quantidadeVendidaMes') {
      const numValue = parseInt(value || '0', 10);
      handleChange(field, isNaN(numValue) ? 0 : numValue);
    } else {
      handleChange(field, value);
    }
  };

  const handleCustoVariavelChange = (custoId: string, checked: boolean) => {
    const novosIds = checked
      ? [...formData.custosVariaveisIds, custoId]
      : formData.custosVariaveisIds.filter(id => id !== custoId);
    handleChange('custosVariaveisIds', novosIds);
  };

  const limparFormulario = () => {
    setFormData({
      nome: '',
      categoria: 'produto',
      custoDireto: 0,
      ingredientes: [],
      custosVariaveisIds: [],
      precoVendaAtual: 0,
      margemLucroDesejada: 30,
      quantidadeVendidaMes: 0,
      canaisVenda: [],
      ativo: true,
    });
    setErrors({});
    setTouched({});
    setEditandoIngrediente(null);
    setEditandoCanal(null);
    setActiveSection('basico');
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const formValido = formData.nome?.trim() &&
    custoDiretoCalculado >= 0 &&
    formData.precoVendaAtual >= 0 &&
    formData.margemLucroDesejada >= 0 &&
    formData.margemLucroDesejada <= 100 &&
    formData.quantidadeVendidaMes >= 0;

  // ===== INGREDIENTES =====
  const handleIngredienteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editandoIngrediente) return;

    const custoTotal = editandoIngrediente.quantidade * editandoIngrediente.custoUnitario *
      (1 + editandoIngrediente.perdaPercentual / 100);

    if (formData.ingredientes.some(i => i.id === editandoIngrediente.id)) {
      handleChange('ingredientes', formData.ingredientes.map(i =>
        i.id === editandoIngrediente.id ? { ...editandoIngrediente, custoTotal } : i
      ));
    } else {
      handleChange('ingredientes', [...formData.ingredientes, { ...editandoIngrediente, custoTotal, id: crypto.randomUUID() }]);
    }
    setEditandoIngrediente(null);
  };

  const abrirEdicaoIngrediente = (ing: Ingrediente) => {
    setEditandoIngrediente({ ...ing });
  };

  const novoIngrediente = () => {
    setEditandoIngrediente({
      id: '',
      nome: '',
      quantidade: 0,
      unidade: 'g',
      custoUnitario: 0,
      perdaPercentual: 0,
      custoTotal: 0,
    });
  };

  const selecionarInsumo = (insumoId: string) => {
    const insumo = insumos.find(item => item.id === insumoId);
    if (!insumo || !editandoIngrediente) return;
    setEditandoIngrediente({
      ...editandoIngrediente,
      insumoId: insumo.id,
      nome: insumo.nome,
      unidade: insumo.unidadeBase,
      custoUnitario: custoPorUnidadeBase(insumo),
    });
  };

  const removerIngrediente = (id: string) => {
    handleChange('ingredientes', formData.ingredientes.filter(i => i.id !== id));
  };

  // ===== CANAIS DE VENDA =====
  const handleCanalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editandoCanal) return;

    if (formData.canaisVenda.some(c => c.id === editandoCanal.id)) {
      handleChange('canaisVenda', formData.canaisVenda.map(c =>
        c.id === editandoCanal.id ? editandoCanal : c
      ));
    } else {
      handleChange('canaisVenda', [...formData.canaisVenda, { ...editandoCanal, id: crypto.randomUUID() }]);
    }
    setEditandoCanal(null);
  };

  const abrirEdicaoCanal = (canal: CanalVendaConfig) => {
    setEditandoCanal({ ...canal });
  };

  const novoCanal = () => {
    setEditandoCanal({
      id: '',
      canal: 'proprio',
      precoVenda: 0,
      comissaoPlataforma: 0,
      taxaPublicidade: 0,
      desconto: 0,
      taxaMaquininha: 0,
      taxaPix: 0,
      taxaPagamentoOnline: 0,
      embalagem: 0,
      custoEntrega: 0,
      custoMotoboy: 0,
      impostos: 0,
      comissaoVendedor: 0,
    });
  };

  const removerCanal = (id: string) => {
    handleChange('canaisVenda', formData.canaisVenda.filter(c => c.id !== id));
  };

  // ===== SEÇÕES DO FORMULÁRIO =====
  const renderSecaoBasica = () => (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Input
          label="Nome *"
          value={formData.nome}
          onChange={handleInputChange('nome')}
          onBlur={() => handleBlur('nome')}
          error={touched.nome ? errors.nome : undefined}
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
          value={custoDiretoCalculado}
          onChange={handleInputChange('custoDireto')}
          onBlur={() => handleBlur('custoDireto')}
          error={touched.custoDireto ? errors.custoDireto : undefined}
          placeholder="Ex: 15.00"
          helperText={formData.ingredientes.length > 0
            ? `Calculado da ficha técnica: ${formatarMoeda(custoDiretoCalculado)}`
            : 'Custo de compra ou produção do item'}
          disabled={formData.ingredientes.length > 0}
        />

        <Input
          label="Preço de Venda Atual (R$) *"
          type="number"
          step="0.01"
          min="0"
          value={formData.precoVendaAtual}
          onChange={handleInputChange('precoVendaAtual')}
          onBlur={() => handleBlur('precoVendaAtual')}
          error={touched.precoVendaAtual ? errors.precoVendaAtual : undefined}
          placeholder="Ex: 35.00"
        />

        <Input
          label="Margem de Lucro Desejada (%) *"
          type="number"
          step="0.1"
          min="0"
          max="100"
          value={formData.margemLucroDesejada}
          onChange={handleInputChange('margemLucroDesejada')}
          onBlur={() => handleBlur('margemLucroDesejada')}
          error={touched.margemLucroDesejada ? errors.margemLucroDesejada : undefined}
          placeholder="Ex: 30"
        />

        <Input
          label="Quantidade Vendida no Mês *"
          type="number"
          min="0"
          value={formData.quantidadeVendidaMes}
          onChange={handleInputChange('quantidadeVendidaMes')}
          onBlur={() => handleBlur('quantidadeVendidaMes')}
          error={touched.quantidadeVendidaMes ? errors.quantidadeVendidaMes : undefined}
          placeholder="Ex: 100"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-3">
          Custos Variáveis Aplicáveis
        </label>
        {custosAtivos.length === 0 ? (
          <p className="text-sm text-stone-500 dark:text-stone-400 italic">
            Nenhum custo variável cadastrado. Cadastre custos variáveis primeiro.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-60 overflow-y-auto">
            {custosAtivos.map((cv) => (
              <label
                key={cv.id}
                className="flex items-center gap-2 p-3 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:border-teal-300 dark:hover:border-teal-600 transition-colors cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={formData.custosVariaveisIds.includes(cv.id)}
                  onChange={(e) => handleCustoVariavelChange(cv.id, e.target.checked)}
                  className="w-4 h-4 text-teal-600 border-stone-300 rounded focus:ring-teal-500"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate block">
                    {cv.nome}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" size="sm">
                      {cv.tipoCalculo === 'fixo_por_venda'
                        ? `R$ ${cv.valor.toFixed(2).replace('.', ',')}/venda`
                        : `${cv.valor.toFixed(1).replace('.', ',')}%`}
                    </Badge>
                    <Badge variant="outline" size="sm" className="text-xs">
                      {cv.categoria.replace(/_/g, ' ')}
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
          className="w-4 h-4 text-teal-600 border-stone-300 rounded focus:ring-teal-500"
        />
        <label htmlFor="ativo" className="text-sm font-medium text-stone-700 dark:text-stone-300 cursor-pointer">
          Produto/Serviço ativo
        </label>
      </div>

      {/* Navegação entre seções */}
      <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex justify-between">
        <Button type="button" variant="ghost" size="md" disabled={true} className="opacity-50 min-h-[44px]">
          Anterior
        </Button>
        <Button type="button" variant="primary" size="md" onClick={() => setActiveSection('ingredientes')} className="min-h-[44px] touch-manipulation">
          Próximo: Ficha Técnica <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );

  const renderSecaoIngredientes = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">Ficha Técnica / Ingredientes</h3>
        <Button variant="secondary" size="sm" onClick={novoIngrediente}>
          <Plus className="w-4 h-4 mr-1" /> Adicionar Ingrediente
        </Button>
      </div>

      {formData.ingredientes.length === 0 ? (
        <div className="text-center py-12 bg-stone-50 dark:bg-stone-800 rounded-lg border-2 border-dashed border-stone-200 dark:border-stone-700">
          <p className="text-stone-500 dark:text-stone-400 mb-4">Nenhum ingrediente cadastrado</p>
          <Button variant="outline" onClick={novoIngrediente}>
            <Plus className="w-4 h-4 mr-1" /> Adicionar primeiro ingrediente
          </Button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-700">
                  <th className="text-left pb-2 font-medium text-stone-500 dark:text-stone-400">Ingrediente</th>
                  <th className="text-right pb-2 font-medium text-stone-500 dark:text-stone-400 w-24">Qtd</th>
                  <th className="text-right pb-2 font-medium text-stone-500 dark:text-stone-400 w-28">Custo/Un</th>
                  <th className="text-right pb-2 font-medium text-stone-500 dark:text-stone-400 w-20">Perda</th>
                  <th className="text-right pb-2 font-medium text-stone-500 dark:text-stone-400 w-28">Total</th>
                  <th className="text-right pb-2 font-medium text-stone-500 dark:text-stone-400 w-16"></th>
                </tr>
              </thead>
              <tbody>
                {formData.ingredientes.map((ing) => (
                  <tr key={ing.id} className="border-b border-stone-100 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/50">
                    <td className="py-3 font-medium text-stone-900 dark:text-stone-100">{ing.nome}</td>
                    <td className="py-3 text-right text-stone-600 dark:text-stone-300">
                      {ing.quantidade} {UNIDADE_LABELS[ing.unidade] || ing.unidade}
                    </td>
                    <td className="py-3 text-right text-stone-600 dark:text-stone-300">
                      {formatarMoeda(ing.custoUnitario)}/{UNIDADE_LABELS[ing.unidade] || ing.unidade}
                    </td>
                    <td className="py-3 text-right text-stone-600 dark:text-stone-300">
                      {ing.perdaPercentual}%
                    </td>
                    <td className="py-3 text-right font-medium text-stone-900 dark:text-stone-100">
                      {formatarMoeda(ing.custoTotal)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => abrirEdicaoIngrediente(ing)} aria-label="Editar">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => removerIngrediente(ing.id)} aria-label="Remover">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="bg-stone-50 dark:bg-stone-800/50 font-semibold">
                  <td className="py-3 text-stone-900 dark:text-stone-100">Total CMV</td>
                  <td colSpan={3} className="py-3 text-right text-stone-600 dark:text-stone-300"></td>
                  <td className="py-3 text-right text-stone-900 dark:text-stone-100">{formatarMoeda(custoDiretoCalculado)}</td>
                  <td className="py-3"></td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Navegação entre seções */}
      <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex justify-between">
        <Button type="button" variant="secondary" size="md" onClick={() => setActiveSection('basico')} className="min-h-[44px] touch-manipulation">
          <ChevronLeft className="w-4 h-4 mr-1" /> Anterior: Básico
        </Button>
        <Button type="button" variant="primary" size="md" onClick={() => setActiveSection('canais')} className="min-h-[44px] touch-manipulation">
          Próximo: Canais de Venda <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>

      {/* Modal de ingrediente */}
      {editandoIngrediente && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setEditandoIngrediente(null)}>
          <div className="w-full max-w-md bg-white dark:bg-stone-800 rounded-xl shadow-xl p-6" onClick={e => e.stopPropagation()}>
            <h4 className="text-lg font-semibold mb-4">{editandoIngrediente.id ? 'Editar' : 'Novo'} Ingrediente</h4>
            <form onSubmit={handleIngredienteSubmit} className="space-y-4">
              {insumos.length > 0 && (
                <Select
                  label="Usar insumo cadastrado (opcional)"
                  value={editandoIngrediente.insumoId || ''}
                  onChange={(e) => selecionarInsumo(e.target.value)}
                  options={insumos.filter(i => i.ativo).map(i => ({ value: i.id, label: `${i.nome} — ${formatarMoeda(custoPorUnidadeBase(i))}/${i.unidadeBase}` }))}
                  placeholder="Escolha carne, queijo, embalagem..."
                />
              )}
              <Input
                label="Nome *"
                value={editandoIngrediente.nome}
                onChange={(e) => setEditandoIngrediente({ ...editandoIngrediente, nome: e.target.value })}
                placeholder="Ex: Carne bovina, Cebola, Farinha"
                autoFocus
              />
              <div className="grid gap-4 md:grid-cols-3">
                <Input
                  label="Quantidade *"
                  type="number"
                  step="0.001"
                  min="0"
                  value={editandoIngrediente.quantidade}
                  onChange={(e) => setEditandoIngrediente({ ...editandoIngrediente, quantidade: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Select
                  label="Unidade *"
                  value={editandoIngrediente.unidade}
                  onChange={(e) => setEditandoIngrediente({ ...editandoIngrediente, unidade: e.target.value })}
                  options={UNIDADE_OPTIONS}
                />
                <Input
                  label="Custo Unitário (R$) *"
                  type="number"
                  step="0.01"
                  min="0"
                  value={editandoIngrediente.custoUnitario}
                  onChange={(e) => setEditandoIngrediente({ ...editandoIngrediente, custoUnitario: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
              </div>
              <Input
                label="Perda (%) *"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={editandoIngrediente.perdaPercentual}
                onChange={(e) => setEditandoIngrediente({ ...editandoIngrediente, perdaPercentual: parseFloat(e.target.value.replace(',', '.') || '0') })}
                helperText="Ex: 10% para descarte/cozimento"
              />
              <div className="flex justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-700">
                <Button type="button" variant="secondary" onClick={() => setEditandoIngrediente(null)}>Cancelar</Button>
                <Button type="submit">{editandoIngrediente.id ? 'Salvar' : 'Adicionar'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  const renderSecaoCanais = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">Canais de Venda</h3>
        <Button variant="secondary" size="sm" onClick={novoCanal}>
          <Plus className="w-4 h-4 mr-1" /> Adicionar Canal
        </Button>
      </div>

      {formData.canaisVenda.length === 0 ? (
        <div className="text-center py-12 bg-stone-50 dark:bg-stone-800 rounded-lg border-2 border-dashed border-stone-200 dark:border-stone-700">
          <p className="text-stone-500 dark:text-stone-400 mb-4">Nenhum canal de venda configurado</p>
          <p className="text-sm text-stone-400 dark:text-stone-500 mb-4">
            Configure preços diferentes para iFood, 99Food, Próprio, WhatsApp, etc.
          </p>
          <Button variant="outline" onClick={novoCanal}>
            <Plus className="w-4 h-4 mr-1" /> Adicionar primeiro canal
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {formData.canaisVenda.map((canal) => (
            <div key={canal.id} className="bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 p-4">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-3">
                  <Badge variant={canal.alerta === 'PREJUÍZO' ? 'danger' : canal.alerta === 'BAIXA MARGEM' ? 'warning' : 'success'} size="md">
                    {CANAL_VENDA_LABELS[canal.canal] || canal.nomePersonalizado || canal.canal}
                  </Badge>
                  {canal.alerta && canal.alerta !== 'OK' && (
                    <Badge variant={canal.alerta === 'PREJUÍZO' ? 'danger' : 'warning'} size="sm">
                      {canal.alerta === 'PREJUÍZO' ? <AlertTriangle className="w-3 h-3 mr-1" /> : <AlertTriangle className="w-3 h-3 mr-1" />}
                      {canal.alerta}
                    </Badge>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => abrirEdicaoCanal(canal)} aria-label="Editar">
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => removerCanal(canal.id)} aria-label="Remover">
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-4 text-sm">
                <div>
                  <span className="text-stone-500 dark:text-stone-400">Preço Venda:</span>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">{formatarMoeda(canal.precoVenda)}</div>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400">Custo Total:</span>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">{formatarMoeda(canal.custoTotal || 0)}</div>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400">Margem Contrib.:</span>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">{formatarPercentual(canal.margemContribuicaoPercentual || 0)}</div>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400">Lucro/Unid.:</span>
                  <div className={`font-semibold ${(canal.lucro || 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {formatarMoeda(canal.lucro || 0)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de canal */}
      {editandoCanal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto" onClick={() => setEditandoCanal(null)}>
          <div className="w-full max-w-2xl bg-white dark:bg-stone-800 rounded-xl shadow-xl p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <h4 className="text-lg font-semibold mb-4">{editandoCanal.id ? 'Editar' : 'Novo'} Canal de Venda</h4>
            <form onSubmit={handleCanalSubmit} className="space-y-4">
              <Select
                label="Canal *"
                value={editandoCanal.canal}
                onChange={(e) => setEditandoCanal({ ...editandoCanal, canal: e.target.value as CanalVenda })}
                options={CANAL_OPTIONS}
              />
              {editandoCanal.canal === 'outro' && (
                <Input
                  label="Nome Personalizado *"
                  value={editandoCanal.nomePersonalizado || ''}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, nomePersonalizado: e.target.value })}
                  placeholder="Ex: Próprio Delivery"
                />
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Preço de Venda (R$) *"
                  type="number"
                  step="0.01"
                  min="0"
                  value={editandoCanal.precoVenda}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, precoVenda: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Comissão Plataforma (%)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={editandoCanal.comissaoPlataforma}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, comissaoPlataforma: parseFloat(e.target.value.replace(',', '.') || '0') })}
                  placeholder="iFood: 23-27%, 99: 18-22%"
                />
                <Input
                  label="Taxa Publicidade (%)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={editandoCanal.taxaPublicidade}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, taxaPublicidade: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Desconto (%)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={editandoCanal.desconto}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, desconto: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Taxa Maquininha (%)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={editandoCanal.taxaMaquininha}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, taxaMaquininha: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Taxa Pix (%)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={editandoCanal.taxaPix}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, taxaPix: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Taxa Pagamento Online (%)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={editandoCanal.taxaPagamentoOnline}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, taxaPagamentoOnline: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Embalagem (R$/venda)"
                  type="number"
                  step="0.01"
                  min="0"
                  value={editandoCanal.embalagem}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, embalagem: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Custo Entrega (R$/venda)"
                  type="number"
                  step="0.01"
                  min="0"
                  value={editandoCanal.custoEntrega}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, custoEntrega: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Custo Motoboy (R$/venda)"
                  type="number"
                  step="0.01"
                  min="0"
                  value={editandoCanal.custoMotoboy}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, custoMotoboy: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Impostos (%)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={editandoCanal.impostos}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, impostos: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
                <Input
                  label="Comissão Vendedor (%)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={editandoCanal.comissaoVendedor}
                  onChange={(e) => setEditandoCanal({ ...editandoCanal, comissaoVendedor: parseFloat(e.target.value.replace(',', '.') || '0') })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-700">
                <Button type="button" variant="secondary" onClick={() => setEditandoCanal(null)}>Cancelar</Button>
                <Button type="submit">{editandoCanal.id ? 'Salvar' : 'Adicionar'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Navegação entre seções */}
      <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex justify-between">
        <Button type="button" variant="secondary" size="md" onClick={() => setActiveSection('ingredientes')} className="min-h-[44px] touch-manipulation">
          <ChevronLeft className="w-4 h-4 mr-1" /> Anterior: Ficha Técnica
        </Button>
        <span className="flex items-center text-sm text-stone-500 dark:text-stone-400">
          Última etapa
        </span>
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Navigation Tabs - horizontally scrollable on mobile */}
      <div className="flex overflow-x-auto border-b border-stone-200 dark:border-stone-700 -mx-2 px-2" role="tablist">
        {[
          { id: 'basico', label: 'Básico', icon: null },
          { id: 'ingredientes', label: 'Ficha Técnica', icon: null },
          { id: 'canais', label: 'Canais de Venda', icon: null },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeSection === tab.id}
            onClick={() => setActiveSection(tab.id as typeof activeSection)}
            className={`flex-shrink-0 py-3 px-4 text-sm font-medium text-center transition-colors border-b-2 whitespace-nowrap touch-manipulation min-h-[44px] ${
              activeSection === tab.id
                ? 'border-teal-600 text-teal-600 dark:text-teal-400'
                : 'border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="space-y-6" role="tabpanel">
        {activeSection === 'basico' && renderSecaoBasica()}
        {activeSection === 'ingredientes' && renderSecaoIngredientes()}
        {activeSection === 'canais' && renderSecaoCanais()}
      </div>

      {/* Actions - sticky on mobile */}
      <div className="pt-4 border-t border-stone-200 dark:border-stone-700 flex flex-wrap justify-end gap-3 sticky bottom-0 bg-white dark:bg-stone-800 pb-4">
        <Button type="button" variant="secondary" onClick={onCancel} className="min-h-[44px] touch-manipulation">
          Cancelar
        </Button>
        <Button type="button" variant="outline" onClick={limparFormulario} className="min-h-[44px] touch-manipulation">
          <X className="w-4 h-4 mr-1" /> Limpar tudo
        </Button>
        <Button type="submit" loading={loading} disabled={!formValido} className="min-h-[44px] touch-manipulation">
          {produto ? 'Atualizar Produto/Serviço' : 'Adicionar Produto/Serviço'}
        </Button>
      </div>
    </form>
  );
}
