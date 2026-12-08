'use client';

import { useState } from 'react';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, Button, Input, Badge } from '@/components/ui';
import { useSimulador } from '@/hooks/useSimulador';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';
import { Calculator, AlertTriangle, CheckCircle, TrendingUp, Target, Info } from 'lucide-react';
import type { SimuladorInput } from '@/types';

export default function SimuladorPage() {
  const { config } = useConfiguracoes();
  const { input, resultado, calcular, resetar, setInput } = useSimulador();

  const [taxaCartaoPadrao, setTaxaCartaoPadrao] = useState(config.taxaCartaoPadrao);
  const [taxaPixPadrao, setTaxaPixPadrao] = useState(config.taxaPixPadrao);
  const [taxaDeliveryPadrao, setTaxaDeliveryPadrao] = useState(config.taxaDeliveryPadrao);
  const [impostosPadrao, setImpostosPadrao] = useState(config.impostosPadrao);
  const [valoresDigitados, setValoresDigitados] = useState<Partial<Record<keyof SimuladorInput, string>>>({});

  const valorExibido = (field: keyof SimuladorInput) => valoresDigitados[field] ?? String(input[field]);

  const handleNumericChange = (field: keyof SimuladorInput, value: string) => {
    setValoresDigitados(prev => ({ ...prev, [field]: value }));
    const normalizado = value.replace(',', '.').trim();
    const numero = normalizado === '' || normalizado === '.' ? 0 : Number(normalizado);
    if (!Number.isFinite(numero)) return;

    if (field === 'taxaCartao') setTaxaCartaoPadrao(numero);
    if (field === 'taxaPix') setTaxaPixPadrao(numero);
    if (field === 'taxaDelivery') setTaxaDeliveryPadrao(numero);
    if (field === 'impostos') setImpostosPadrao(numero);
    calcular({ [field]: numero });
  };

  const handleNumericBlur = (field: keyof SimuladorInput) => {
    const valor = valoresDigitados[field];
    if (valor === undefined) return;
    const numero = Number(valor.replace(',', '.'));
    setValoresDigitados(prev => {
      const proximo = { ...prev };
      delete proximo[field];
      return proximo;
    });
    if (Number.isFinite(numero)) calcular({ [field]: numero });
  };

  const usarPadroes = () => {
    const novosValores = {
      ...input,
      taxaCartao: taxaCartaoPadrao,
      taxaPix: taxaPixPadrao,
      taxaDelivery: taxaDeliveryPadrao,
      impostos: impostosPadrao,
    };
    setInput(novosValores);
    setValoresDigitados({});
    calcular(novosValores);
  };

  const preencherExemplo = (exemplo: 'restaurante' | 'loja' | 'servico') => {
    const exemplos = {
      restaurante: { precoVenda: 45, custoProduto: 15, taxaCartao: 3.5, taxaPix: 0.99, taxaDelivery: 27, impostos: 12.5, outrosCustos: 3.5 },
      loja: { precoVenda: 120, custoProduto: 60, taxaCartao: 3.5, taxaPix: 0.99, taxaDelivery: 0, impostos: 12.5, outrosCustos: 5 },
      servico: { precoVenda: 300, custoProduto: 50, taxaCartao: 3.5, taxaPix: 0.99, taxaDelivery: 0, impostos: 12.5, outrosCustos: 0 },
    };
    const ex = exemplos[exemplo];
    setInput(ex);
    setValoresDigitados({});
    calcular(ex);
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
            <Calculator className="w-6 h-6 text-teal-600" />
            Simulador de Preço
          </h1>
          <p className="text-stone-600 dark:text-stone-400 mt-1">
            Simule rapidamente o lucro e a margem de qualquer produto ou serviço informando preço, custos e taxas
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Formulário de Entrada */}
          <Card>
            <CardHeader>
              <CardTitle>Dados da Simulação</CardTitle>
              <CardDescription>
                Preencha os valores abaixo. O resultado é calculado em tempo real.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Preço de Venda (R$) *"
                  type="text"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={valorExibido('precoVenda')}
                  onChange={(e) => handleNumericChange('precoVenda', e.target.value)}
                  onBlur={() => handleNumericBlur('precoVenda')}
                  placeholder="Ex: 45,00"
                />

                <Input
                  label="Custo do Produto/Serviço (R$) *"
                  type="text"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={valorExibido('custoProduto')}
                  onChange={(e) => handleNumericChange('custoProduto', e.target.value)}
                  onBlur={() => handleNumericBlur('custoProduto')}
                  placeholder="Ex: 15,00"
                  helperText="Custo direto de compra ou produção"
                />
              </div>

              <div className="border-t border-stone-200 dark:border-stone-700 pt-6">
                <h4 className="font-medium text-stone-900 dark:text-white mb-4 flex items-center gap-2">
                  <Info className="w-4 h-4 text-teal-600" />
                  Taxas e Impostos (% sobre preço de venda)
                </h4>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Input
                    label="Taxa Cartão (%)"
                    type="text"
                  inputMode="decimal"
                    step="0.01"
                    min="0"
                    max="100"
                    value={valorExibido('taxaCartao')}
                    onChange={(e) => handleNumericChange('taxaCartao', e.target.value)}
                    onBlur={() => handleNumericBlur('taxaCartao')}
                    placeholder="Ex: 3,5"
                  />

                  <Input
                    label="Taxa Pix (%)"
                    type="text"
                  inputMode="decimal"
                    step="0.01"
                    min="0"
                    max="100"
                    value={valorExibido('taxaPix')}
                    onChange={(e) => handleNumericChange('taxaPix', e.target.value)}
                    onBlur={() => handleNumericBlur('taxaPix')}
                    placeholder="Ex: 0,99"
                  />

                  <Input
                    label="Taxa Delivery (%)"
                    type="text"
                  inputMode="decimal"
                    step="0.01"
                    min="0"
                    max="100"
                    value={valorExibido('taxaDelivery')}
                    onChange={(e) => handleNumericChange('taxaDelivery', e.target.value)}
                    onBlur={() => handleNumericBlur('taxaDelivery')}
                    placeholder="Ex: 27"
                    helperText="iFood, Rappi, 99, etc."
                  />

                  <Input
                    label="Impostos (%)"
                    type="text"
                  inputMode="decimal"
                    step="0.1"
                    min="0"
                    max="100"
                    value={valorExibido('impostos')}
                    onChange={(e) => handleNumericChange('impostos', e.target.value)}
                    onBlur={() => handleNumericBlur('impostos')}
                    placeholder="Ex: 12,5"
                    helperText="Simples, ICMS, etc."
                  />
                </div>
              </div>

              <Input
                label="Outros Custos Fixos por Venda (R$)"
                type="text"
                  inputMode="decimal"
                step="0.01"
                min="0"
                value={valorExibido('outrosCustos')}
                onChange={(e) => handleNumericChange('outrosCustos', e.target.value)}
                onBlur={() => handleNumericBlur('outrosCustos')}
                placeholder="Ex: 3,50"
                helperText="Embalagem, frete fixo, etc. (valor fixo por venda)"
              />

              <div className="flex flex-wrap gap-3 pt-4 border-t border-stone-200 dark:border-stone-700">
                <Button variant="secondary" onClick={usarPadroes}>
                  Usar Taxas Padrão
                </Button>
                <Button variant="outline" onClick={() => preencherExemplo('restaurante')}>
                  Ex: Restaurante
                </Button>
                <Button variant="outline" onClick={() => preencherExemplo('loja')}>
                  Ex: Loja
                </Button>
                <Button variant="outline" onClick={() => preencherExemplo('servico')}>
                  Ex: Serviço
                </Button>
                <Button variant="ghost" onClick={() => { resetar(); setValoresDigitados({}); }}>
                  Limpar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Resultado */}
          <Card>
            <CardHeader>
              <CardTitle>Resultado da Simulação</CardTitle>
            </CardHeader>
            <CardContent>
              {resultado ? (
                <div className="space-y-6">
                  {/* Cards principais */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className={clsx(
                      'min-w-0 overflow-hidden rounded-2xl p-4',
                      resultado.estaNoPrejuizo
                        ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                        : 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800'
                    )}>
                      <div className="flex items-center gap-2 mb-2">
                        {resultado.estaNoPrejuizo ? (
                          <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                        ) : (
                          <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        <span className="font-medium">
                          {resultado.estaNoPrejuizo ? 'PREJUÍZO' : 'LUCRATIVO'}
                        </span>
                      </div>
                      <p className={clsx('whitespace-nowrap text-2xl font-bold sm:text-3xl', resultado.estaNoPrejuizo ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400')}>
                        {formatarMoeda(resultado.lucroPorVenda)}
                      </p>
                      <p className="text-sm text-stone-600 dark:text-stone-400">Lucro por Venda</p>
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-2xl border border-teal-200 bg-teal-50 p-4 dark:border-teal-800 dark:bg-teal-900/20">
                      <p className="text-sm text-stone-600 dark:text-stone-400 mb-1">Margem de Lucro</p>
                      <p className="whitespace-nowrap text-2xl font-bold text-teal-600 dark:text-teal-400 sm:text-3xl">
                        {formatarPercentual(resultado.margemLucro)}
                      </p>
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
                      <p className="text-sm text-stone-600 dark:text-stone-400 mb-1">Receita Líquida</p>
                      <p className="whitespace-nowrap text-2xl font-bold text-amber-600 dark:text-amber-400 sm:text-3xl">
                        {formatarMoeda(resultado.receitaLiquida)}
                      </p>
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/20">
                      <p className="text-sm text-stone-600 dark:text-stone-400 mb-1">Preço Mínimo (30% margem)</p>
                      <p className="whitespace-nowrap text-2xl font-bold text-amber-600 dark:text-amber-400 sm:text-3xl">
                        {formatarMoeda(resultado.precoMinimo)}
                      </p>
                    </div>
                  </div>

                  {/* Detalhamento */}
                  <div className="border-t border-stone-200 dark:border-stone-700 pt-6">
                    <h4 className="font-medium text-stone-900 dark:text-white mb-4">Detalhamento da Venda</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between py-2 border-b border-stone-100 dark:border-stone-800">
                        <span className="text-stone-600 dark:text-stone-400">Preço de Venda</span>
                        <span className="font-medium text-stone-900 dark:text-white">{formatarMoeda(input.precoVenda)}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-stone-100 dark:border-stone-800">
                        <span className="text-stone-600 dark:text-stone-400">(-) Custo do Produto</span>
                        <span className="font-medium text-stone-900 dark:text-white">{formatarMoeda(input.custoProduto)}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-stone-100 dark:border-stone-800 text-red-600 dark:text-red-400">
                        <span className="text-stone-600 dark:text-stone-400">(-) Taxa Cartão ({formatarPercentual(input.taxaCartao)})</span>
                        <span className="font-medium">{formatarMoeda(input.precoVenda * input.taxaCartao / 100)}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-stone-100 dark:border-stone-800 text-red-600 dark:text-red-400">
                        <span className="text-stone-600 dark:text-stone-400">(-) Taxa Pix ({formatarPercentual(input.taxaPix)})</span>
                        <span className="font-medium">{formatarMoeda(input.precoVenda * input.taxaPix / 100)}</span>
                      </div>
                      {input.taxaDelivery > 0 && (
                        <div className="flex justify-between py-2 border-b border-stone-100 dark:border-stone-800 text-red-600 dark:text-red-400">
                          <span className="text-stone-600 dark:text-stone-400">(-) Taxa Delivery ({formatarPercentual(input.taxaDelivery)})</span>
                          <span className="font-medium">{formatarMoeda(input.precoVenda * input.taxaDelivery / 100)}</span>
                        </div>
                      )}
                      <div className="flex justify-between py-2 border-b border-stone-100 dark:border-stone-800 text-red-600 dark:text-red-400">
                        <span className="text-stone-600 dark:text-stone-400">(-) Impostos ({formatarPercentual(input.impostos)})</span>
                        <span className="font-medium">{formatarMoeda(input.precoVenda * input.impostos / 100)}</span>
                      </div>
                      {input.outrosCustos > 0 && (
                        <div className="flex justify-between py-2 border-b border-stone-100 dark:border-stone-800 text-red-600 dark:text-red-400">
                          <span className="text-stone-600 dark:text-stone-400">(-) Outros Custos Fixos</span>
                          <span className="font-medium">{formatarMoeda(input.outrosCustos)}</span>
                        </div>
                      )}
                      <div className="flex justify-between py-2 text-emerald-600 dark:text-emerald-400 font-bold">
                        <span>Receita Líquida</span>
                        <span>{formatarMoeda(resultado.receitaLiquida)}</span>
                      </div>
                      <div className="flex justify-between py-2 border-t-2 border-stone-200 dark:border-stone-700">
                        <span className="text-stone-600 dark:text-stone-400">(-) Custo do Produto</span>
                        <span>{formatarMoeda(input.custoProduto)}</span>
                      </div>
                      <div className="flex justify-between py-2 font-bold" style={{ color: resultado.lucroPorVenda >= 0 ? '#16a34a' : '#dc2626' }}>
                        <span>= Lucro por Venda</span>
                        <span>{formatarMoeda(resultado.lucroPorVenda)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Alertas */}
                  {resultado.estaNoPrejuizo && (
                    <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-red-800 dark:text-red-300">Atenção: Este item está dando prejuízo!</p>
                          <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                            Considere aumentar o preço de venda, reduzir o custo do produto ou negociar taxas menores.
                            O preço mínimo para ter 30% de margem seria <strong>{formatarMoeda(resultado.precoMinimo)}</strong>.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {resultado.margemLucro < 30 && !resultado.estaNoPrejuizo && (
                    <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                      <div className="flex items-start gap-3">
                        <Target className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-amber-800 dark:text-amber-300">Margem abaixo da meta (30%)</p>
                          <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                            A margem atual é de <strong>{formatarPercentual(resultado.margemLucro)}</strong>.
                            Para atingir 30%, o preço mínimo seria <strong>{formatarMoeda(resultado.precoMinimo)}</strong>.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Calculator className="w-16 h-16 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-stone-900 dark:text-white mb-1">
                    Preencha os dados ao lado
                  </h3>
                  <p className="text-stone-500 dark:text-stone-400">
                    O resultado será calculado automaticamente conforme você digita.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Dicas */}
        <Card className="bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5" />
              Dicas para Precificação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-900 dark:text-white flex items-center gap-2">
                  <Target className="w-4 h-4 text-teal-600" />
                  Margem Mínima
                </p>
                <p className="text-stone-600 dark:text-stone-400 mt-1">Mantenha pelo menos 30% de margem para cobrir imprevistos e investimentos.</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-900 dark:text-white flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-emerald-600" />
                  Custos Ocultos
                </p>
                <p className="text-stone-600 dark:text-stone-400 mt-1">Não esqueça: embalagem, frete, comissão de vendedor, taxa de marketplace, impostos.</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-600" />
                  Revisão Periódica
                </p>
                <p className="text-stone-600 dark:text-stone-400 mt-1">Revise preços mensalmente. Custos de insumos e taxas mudam frequentemente.</p>
              </div>
              <div className="p-3 bg-white dark:bg-stone-800 rounded-lg">
                <p className="font-medium text-stone-900 dark:text-white flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-600" />
                  Arredondamento
                </p>
                <p className="text-stone-600 dark:text-stone-400 mt-1">Use preços psicológicos: R$ 29,90 em vez de R$ 30,00; R$ 49,90 em vez de R$ 50,00.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

// Import necessário
import { clsx } from 'clsx';
