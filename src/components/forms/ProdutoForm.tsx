'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CampoNumero } from '@/components/canais/CampoNumero';
import type {
  ProdutoServico,
  CategoriaProduto,
  CustoVariavel,
  Ingrediente,
  CanalVendaConfig,
  CanalVenda,
  CanalEmpresa,
  VendaCanal,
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
import type { RascunhoProduto } from '@/hooks/useProdutos';
import { Plus, Trash2, Edit2, X } from 'lucide-react';

interface ProdutoFormProps {
  produto?: ProdutoServico | null;
  /** Rascunho para criar um novo item a partir de outro (ex.: duplicar). Não é salvo até o usuário confirmar. */
  rascunho?: RascunhoProduto | null;
  custosVariaveis: CustoVariavel[];
  insumos?: Insumo[];
  canais?: CanalEmpresa[];
  onSave: (dados: Omit<ProdutoServico, 'id' | 'createdAt' | 'updatedAt'>) => void;
  loading?: boolean;
  onCancel: () => void;
}

const CATEGORIA_OPTIONS = Object.entries(CATEGORIA_PRODUTO_LABELS).map(([value, label]) => ({ value, label }));
const UNIDADE_OPTIONS = Object.entries(UNIDADE_LABELS).map(([value, label]) => ({ value, label }));
const CANAL_OPTIONS = Object.entries(CANAL_VENDA_LABELS).map(([value, label]) => ({ value, label }));

const celulaInput = 'w-full min-h-[40px] rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100';

const numeroDoCampo = (valor: string): number => {
  const n = parseFloat(valor.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export function ProdutoForm({ produto, rascunho, custosVariaveis, insumos = [], canais = [], onSave, loading, onCancel }: ProdutoFormProps) {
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
  const [focoIngredienteId, setFocoIngredienteId] = useState<string | null>(null);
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
        vendasPorCanal: produto.vendasPorCanal || [],
        ativo: produto.ativo,
      });
    } else if (rascunho) {
      setFormData({ ...rascunho });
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
    setEditandoCanal(null);
  }, [produto, rascunho]);

  const custosAtivos = custosVariaveis.filter(c => c.ativo);

  // ===== CÁLCULOS LOCAIS PARA PREVIEW =====
  const calcularCMVIngredientes = (ingredientes: Ingrediente[]): number => {
    return ingredientes.reduce((total, ing) => {
      const perda = ing.custoUnitario * ing.quantidade * (ing.perdaPercentual / 100);
      return total + ing.custoUnitario * ing.quantidade + perda;
    }, 0);
  };

  // Linhas sem nome não entram no cálculo nem são salvas
  const ingredientesValidos = formData.ingredientes.filter(i => i.nome.trim());
  const custoDiretoCalculado = ingredientesValidos.length > 0
    ? calcularCMVIngredientes(ingredientesValidos)
    : formData.custoDireto;
  const margemBrutaAtual = formData.precoVendaAtual > 0
    ? ((formData.precoVendaAtual - custoDiretoCalculado) / formData.precoVendaAtual) * 100
    : 0;

  // Canais excluídos da empresa e linhas vazias não são salvos
  const vendasValidas = (formData.vendasPorCanal ?? []).filter(v => canais.some(c => c.id === v.canalId) && (v.preco > 0 || v.quantidade > 0));
  const vendidoNosCanais = vendasValidas.reduce((soma, v) => soma + v.quantidade, 0);
  const mudarVenda = (canalId: string, campos: Partial<VendaCanal>) => {
    const vendas = formData.vendasPorCanal ?? [];
    const atual = vendas.find(v => v.canalId === canalId) ?? { canalId, preco: 0, quantidade: 0 };
    handleChange('vendasPorCanal', [...vendas.filter(v => v.canalId !== canalId), { ...atual, ...campos }]);
  };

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
        ingredientes: ingredientesValidos,
        custoDireto: custoDiretoCalculado,
        vendasPorCanal: vendasValidas,
        quantidadeVendidaMes: Math.max(formData.quantidadeVendidaMes, vendidoNosCanais),
      };
      onSave(dadosParaSalvar);
    }
  };

  const handleChange = (field: string, value: string | number | boolean | string[] | Ingrediente[] | CanalVendaConfig[] | VendaCanal[]) => {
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

  // ===== FICHA TÉCNICA (TABELA INLINE) =====
  const calcularCustoLinha = (ing: Pick<Ingrediente, 'quantidade' | 'custoUnitario' | 'perdaPercentual'>) =>
    ing.quantidade * ing.custoUnitario * (1 + ing.perdaPercentual / 100);

  const atualizarIngrediente = (id: string, campos: Partial<Ingrediente>) => {
    handleChange('ingredientes', formData.ingredientes.map(i => {
      if (i.id !== id) return i;
      const atualizado = { ...i, ...campos };
      return { ...atualizado, custoTotal: calcularCustoLinha(atualizado) };
    }));
  };

  const adicionarLinhaIngrediente = () => {
    const nova: Ingrediente = {
      id: crypto.randomUUID(),
      nome: '',
      quantidade: 0,
      unidade: 'g',
      custoUnitario: 0,
      perdaPercentual: 0,
      custoTotal: 0,
    };
    handleChange('ingredientes', [...formData.ingredientes, nova]);
    setFocoIngredienteId(nova.id);
  };

  // Se o nome digitado bater com um insumo do catálogo, preenche unidade e custo sozinho.
  const escolherNomeIngrediente = (id: string, nomeDigitado: string) => {
    const termo = nomeDigitado.trim().toLocaleLowerCase('pt-BR');
    const insumo = insumos.find(i => i.ativo && i.nome.trim().toLocaleLowerCase('pt-BR') === termo);
    if (insumo) {
      atualizarIngrediente(id, {
        nome: insumo.nome,
        insumoId: insumo.id,
        unidade: insumo.unidadeBase,
        custoUnitario: custoPorUnidadeBase(insumo),
      });
    } else {
      atualizarIngrediente(id, { nome: nomeDigitado, insumoId: undefined });
    }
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
    </div>
  );

  const renderSecaoIngredientes = () => (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">Ficha técnica</h3>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Digite direto na tabela. Nomes do catálogo de Insumos preenchem unidade e custo sozinhos.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={adicionarLinhaIngrediente} className="min-h-[44px] sm:min-h-0">
          <Plus className="w-4 h-4 mr-1" /> Adicionar linha
        </Button>
      </div>

      <datalist id="insumos-catalogo">
        {insumos.filter(i => i.ativo).map(i => (
          <option key={i.id} value={i.nome} />
        ))}
      </datalist>

      {formData.ingredientes.length === 0 ? (
        <div className="text-center py-10 bg-stone-50 dark:bg-stone-800 rounded-lg border-2 border-dashed border-stone-200 dark:border-stone-700">
          <p className="text-stone-500 dark:text-stone-400 mb-4">Nenhum ingrediente nesta ficha ainda</p>
          <Button type="button" variant="outline" onClick={adicionarLinhaIngrediente}>
            <Plus className="w-4 h-4 mr-1" /> Adicionar primeira linha
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-700">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 dark:bg-stone-800/60">
              <tr className="text-left text-stone-500 dark:text-stone-400">
                <th className="px-3 py-2 font-medium min-w-[200px]">Ingrediente / insumo</th>
                <th className="px-3 py-2 font-medium text-right w-24">Qtd</th>
                <th className="px-3 py-2 font-medium w-28">Unidade</th>
                <th className="px-3 py-2 font-medium text-right w-32">Custo/unid. (R$)</th>
                <th className="px-3 py-2 font-medium text-right w-24">Perda %</th>
                <th className="px-3 py-2 font-medium text-right w-28">Total</th>
                <th className="px-2 py-2 w-12"><span className="sr-only">Remover</span></th>
              </tr>
            </thead>
            <tbody>
              {formData.ingredientes.map((ing) => (
                <tr key={ing.id} className="border-t border-stone-100 dark:border-stone-800">
                  <td className="px-2 py-1.5">
                    <input
                      type="text"
                      list="insumos-catalogo"
                      value={ing.nome}
                      onChange={(e) => escolherNomeIngrediente(ing.id, e.target.value)}
                      placeholder="Ex: Carne 120 g"
                      aria-label="Nome do ingrediente"
                      autoFocus={ing.id === focoIngredienteId}
                      className={celulaInput}
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      value={ing.quantidade || ''}
                      onChange={(e) => atualizarIngrediente(ing.id, { quantidade: numeroDoCampo(e.target.value) })}
                      aria-label="Quantidade"
                      className={`${celulaInput} text-right`}
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={ing.unidade}
                      onChange={(e) => atualizarIngrediente(ing.id, { unidade: e.target.value })}
                      aria-label="Unidade"
                      className={celulaInput}
                    >
                      {UNIDADE_OPTIONS.map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      value={ing.custoUnitario || ''}
                      onChange={(e) => atualizarIngrediente(ing.id, { custoUnitario: numeroDoCampo(e.target.value) })}
                      aria-label="Custo por unidade"
                      className={`${celulaInput} text-right`}
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      max="100"
                      value={ing.perdaPercentual || ''}
                      onChange={(e) => atualizarIngrediente(ing.id, { perdaPercentual: numeroDoCampo(e.target.value) })}
                      aria-label="Perda em percentual"
                      className={`${celulaInput} text-right`}
                    />
                  </td>
                  <td className="px-3 py-1.5 text-right font-medium text-stone-900 dark:text-stone-100 whitespace-nowrap">
                    {formatarMoeda(calcularCustoLinha(ing))}
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => removerIngrediente(ing.id)}
                      aria-label="Remover linha"
                      className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-stone-50 dark:bg-stone-800/50 font-semibold">
                <td colSpan={5} className="px-3 py-2 text-stone-900 dark:text-stone-100">Total CMV da ficha</td>
                <td className="px-3 py-2 text-right text-stone-900 dark:text-stone-100 whitespace-nowrap">{formatarMoeda(custoDiretoCalculado)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <p className="text-xs text-stone-500 dark:text-stone-400">Linhas sem nome são ignoradas ao salvar.</p>
    </div>
  );

  const renderSecaoCanais = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">Canais de Venda</h3>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">As taxas de cada canal ficam em Canais de Venda. Aqui você informa só o preço e a quantidade.</p>
      </div>

      {canais.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-stone-200 bg-stone-50 px-4 py-8 text-center text-sm text-stone-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400">
          <p>Sua empresa ainda não tem canais de venda. Salve este produto e depois cadastre os canais.</p>
          <Link href="/canais" className="mt-2 inline-flex min-h-[44px] items-center font-medium text-teal-700 hover:underline dark:text-teal-400">Ir para Canais de Venda</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {canais.map(canal => {
            const venda = formData.vendasPorCanal?.find(v => v.canalId === canal.id);
            return (
              <div key={`${produto?.id ?? 'novo'}-${canal.id}`} className="grid grid-cols-2 items-end gap-3 rounded-lg border border-stone-200 p-3 dark:border-stone-700 sm:grid-cols-[1fr_9rem_9rem]">
                <p className="col-span-2 font-medium text-stone-900 dark:text-stone-100 sm:col-span-1 sm:self-center">{canal.nome}</p>
                <CampoNumero rotulo="Preço (R$)" nome={`Preço em ${canal.nome}`} valor={venda?.preco ?? 0} vazio={formatarMoeda(formData.precoVendaAtual)} onChange={preco => mudarVenda(canal.id, { preco })} />
                <CampoNumero rotulo="Qtd. no mês" nome={`Quantidade em ${canal.nome}`} inteiro valor={venda?.quantidade ?? 0} vazio="0" onChange={quantidade => mudarVenda(canal.id, { quantidade })} />
              </div>
            );
          })}
          <p className="text-sm text-stone-600 dark:text-stone-300" role="status">
            {vendidoNosCanais > formData.quantidadeVendidaMes
              ? `A soma dos canais (${vendidoNosCanais}) passa do total do mês (${formData.quantidadeVendidaMes}). Ao salvar, o total vira ${vendidoNosCanais}.`
              : `Total do mês: ${formData.quantidadeVendidaMes}. Sem canal: ${formData.quantidadeVendidaMes - vendidoNosCanais}.`}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">Preço vazio usa o preço normal do produto.</p>
        </div>
      )}

      {formData.canaisVenda.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Canais antigos deste produto</h4>
          <p className="text-xs text-stone-500 dark:text-stone-400">Têm taxas próprias, servem só para comparar e não entram no resultado da empresa.</p>
          {formData.canaisVenda.map(canal => (
            <div key={canal.id} className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 px-3 dark:border-stone-700">
              <span className="text-sm text-stone-700 dark:text-stone-200">
                {canal.nomePersonalizado || CANAL_VENDA_LABELS[canal.canal] || canal.canal}: {formatarMoeda(canal.precoVenda)}
              </span>
              <span className="flex">
                <Button type="button" variant="ghost" size="sm" onClick={() => abrirEdicaoCanal(canal)} aria-label="Editar"><Edit2 className="w-4 h-4" /></Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => removerCanal(canal.id)} aria-label="Remover"><Trash2 className="w-4 h-4 text-red-500" /></Button>
              </span>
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
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Resumo fixo: custo, preço e margem, visível em qualquer aba */}
      <div className="grid grid-cols-3 gap-2 rounded-xl bg-stone-50 dark:bg-stone-800 p-3 text-center">
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">CMV da ficha</p>
          <p className="font-semibold text-stone-900 dark:text-stone-100">{formatarMoeda(custoDiretoCalculado)}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">Preço de venda</p>
          <p className="font-semibold text-stone-900 dark:text-stone-100">{formatarMoeda(formData.precoVendaAtual)}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">Margem bruta</p>
          <p className="font-semibold text-stone-900 dark:text-stone-100">{formatarPercentual(margemBrutaAtual)}</p>
        </div>
      </div>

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
