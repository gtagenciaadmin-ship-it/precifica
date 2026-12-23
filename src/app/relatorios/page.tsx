'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CustosPorCategoriaChart, ESTILO_TOOLTIP } from '@/components/charts';
import { Layout } from '@/components/layout';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, Button, Badge, Select, Table } from '@/components/ui';
import { useEmpresa } from '@/hooks/useEmpresa';
import { useCustosFixos } from '@/hooks/useCustosFixos';
import { useFuncionarios } from '@/hooks/useFuncionarios';
import { HistoricoTabela } from '@/components/historico/HistoricoTabela';
import { useHistorico } from '@/hooks/useHistorico';
import { useProdutos } from '@/hooks/useProdutos';
import { nomeMes } from '@/lib/historico';
import { useCustosVariaveis } from '@/hooks/useCustosVariaveis';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import {
  formatarMoeda,
  formatarPercentual,
  formatarNumero,
  gerarRelatorioCustosCategoria,
  gerarRelatorioLucratividadeProduto,
  calcularResumoFinanceiro,
  gerarRelatorioFolhaPagamento,
  gerarRelatorioTaxas,
  gerarRelatorioCanais,
} from '@/lib/calculos';
import { exportarBackup } from '@/lib/utils';
import { FileText, Download, Table as TableIcon, Users, DollarSign, Package, BarChart3, AlertTriangle, Calendar, Store, TrendingUp } from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { clsx } from 'clsx';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const corResultado = (valor: number) => (valor >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400');

export default function RelatoriosPage() {
  const { empresa } = useEmpresa();
  const { custos: custosFixos } = useCustosFixos();
  const { funcionarios, total: totalFolha } = useFuncionarios(useConfiguracoes().config);
  const { custos: custosVariaveis } = useCustosVariaveis();
  const { produtos } = useProdutos(custosVariaveis, custosFixos, funcionarios, useConfiguracoes().config);
  const { config } = useConfiguracoes();

  const historico = useHistorico();
  const [activeTab, setActiveTab] = useState<'custos' | 'lucratividade' | 'folha' | 'taxas' | 'canais' | 'historico'>('custos');
  const [exportFormat, setExportFormat] = useState<'pdf' | 'excel'>('pdf');

  // Gerar relatórios
  const relatorioCustos = gerarRelatorioCustosCategoria(custosFixos, funcionarios, config);
  const relatorioLucratividade = gerarRelatorioLucratividadeProduto(
    produtos, custosVariaveis, custosFixos, funcionarios, config
  );
  const relatorioFolha = gerarRelatorioFolhaPagamento(funcionarios, config);
  const relatorioTaxas = gerarRelatorioTaxas(produtos, custosVariaveis, config.canais);

  const resumo = calcularResumoFinanceiro(produtos, custosVariaveis, custosFixos, funcionarios, config);
  const relatorioCanais = gerarRelatorioCanais(resumo, produtos, custosVariaveis, config.canais);
  const semMoeda = (valor: number) => valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleExport = () => {
    if (exportFormat === 'pdf') {
      exportarPDF();
    } else {
      exportarExcel();
    }
  };

  const exportarPDF = () => {
    const doc = new jsPDF();
    const dataAtual = new Date().toLocaleDateString('pt-BR');

    // Cabeçalho
    doc.setFontSize(20);
    doc.setTextColor(211, 28, 111); // rosa da marca
    doc.text('Relatório de Precificação', 14, 22);

    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139); // stone-500
    doc.text(`${empresa?.nome || 'Empresa não configurada'} - ${dataAtual}`, 14, 30);

    let yPos = 40;

    const addSection = (title: string, headers: string[], data: (string | number)[][], totals?: { label: string; value: string }) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFontSize(14);
      doc.setTextColor(211, 28, 111);
      doc.text(title, 14, yPos);
      yPos += 8;

      autoTable(doc, {
        startY: yPos,
        head: [headers],
        body: data,
        theme: 'striped',
        headStyles: { fillColor: [211, 28, 111] },
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: 14, right: 14 },
        didDrawPage: ({ cursor }) => {
          if (cursor) yPos = cursor.y;
        },
      });

      if (totals) {
        yPos += 4;
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.text(`${totals.label}: ${totals.value}`, 14, yPos);
      }

      yPos += 10;
    };

    // Relatório de Custos por Categoria
    addSection(
      '1. Custos por Categoria',
      ['Categoria', 'Total (R$)', 'Quantidade', '% do Total'],
      relatorioCustos.map(c => [
        c.categoria,
        formatarMoeda(c.total),
        formatarNumero(c.quantidade),
        formatarPercentual(c.percentual),
      ]),
      { label: 'Total Geral', value: formatarMoeda(relatorioCustos.reduce((s, c) => s + c.total, 0)) }
    );

    // Relatório de Lucratividade
    addSection(
      '2. Lucratividade por Produto/Serviço',
      ['Produto', 'Categoria', 'Qtd.', 'Faturamento', 'Custo Total', 'Lucro', 'Margem'],
      relatorioLucratividade.map(p => [
        p.nome,
        p.categoria === 'produto' ? 'Produto' : 'Serviço',
        formatarNumero(p.quantidadeVendida),
        formatarMoeda(p.faturamento),
        formatarMoeda(p.custoTotal),
        formatarMoeda(p.lucro),
        formatarPercentual(p.margemLucro),
      ]),
      { label: 'Lucro Total', value: formatarMoeda(relatorioLucratividade.reduce((s, p) => s + p.lucro, 0)) }
    );

    // Relatório de Folha
    addSection(
      '3. Folha de Pagamento',
      ['Funcionário', 'Cargo', 'Salário Bruto', 'Encargos', 'Benefícios', 'Comissões', 'Custo Total'],
      relatorioFolha.map(f => [
        f.nome,
        f.cargo,
        formatarMoeda(f.salarioBruto),
        formatarMoeda(f.encargos),
        formatarMoeda(f.beneficios),
        formatarMoeda(f.comissoes),
        formatarMoeda(f.custoTotal),
      ]),
      { label: 'Total Folha', value: formatarMoeda(relatorioFolha.reduce((s, f) => s + f.custoTotal, 0)) }
    );

    // Relatório de Taxas
    if (relatorioTaxas.length > 0) {
      addSection(
        '4. Taxas de Pagamento e Apps',
        ['Tipo', 'Total (R$)', 'Transações', '% do Faturamento'],
        relatorioTaxas.map(t => [
          t.tipo,
          formatarMoeda(t.total),
          formatarNumero(t.quantidadeTransacoes),
          formatarPercentual(t.percentualFaturamento),
        ])
      );
    }

    if (relatorioCanais.canais.length > 0) {
      addSection(
        'Canais de Venda (R$)',
        ['Canal', 'Qtd.', 'Faturam.', 'Ingred.', 'Taxas', 'Outros var.', 'Fixos/folha', 'Lucro', 'Margem'],
        relatorioCanais.canais.map(c => [
          c.nome, formatarNumero(c.quantidadeVendida),
          ...[c.faturamento, c.cmv, c.taxasCanal, c.custosVariaveis - c.taxasCanal, c.rateioOperacional, c.lucro].map(semMoeda),
          formatarPercentual(c.margemPercentual),
        ]),
        { label: 'Resultado da empresa', value: formatarMoeda(resumo.resultadoOperacional) }
      );
      addSection(
        'Produtos em cada canal (R$)',
        ['Canal', 'Produto', 'Qtd.', 'Preço', 'Faturamento', 'Lucro', 'Margem'],
        relatorioCanais.produtos.map(l => [
          l.canal, l.produto, formatarNumero(l.quantidade), semMoeda(l.preco), semMoeda(l.faturamento), semMoeda(l.lucro), formatarPercentual(l.margemPercentual),
        ])
      );
    }

    if (historico.meses.length > 0) {
      addSection(
        'Histórico Mensal (R$)',
        ['Mês', 'Faturamento', 'Ingredientes', 'Variáveis', 'Fixos', 'Folha', 'Lucro', 'Margem'],
        historico.meses.map(m => [
          nomeMes(m.mes, 'curto'),
          ...[m.faturamento, m.cmv, m.custosVariaveis, m.custosFixos, m.folha, m.lucro].map(semMoeda),
          formatarPercentual(m.margem),
        ])
      );
    }

    doc.save(`relatorio-precificacao-${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportarExcel = () => {
    const wb = XLSX.utils.book_new();

    // Aba 1: Custos por Categoria
    const ws1 = XLSX.utils.json_to_sheet(relatorioCustos.map(c => ({
      Categoria: c.categoria,
      'Total (R$)': c.total,
      Quantidade: c.quantidade,
      '% do Total': c.percentual / 100,
    })));
    XLSX.utils.book_append_sheet(wb, ws1, 'Custos por Categoria');

    // Aba 2: Lucratividade
    const ws2 = XLSX.utils.json_to_sheet(relatorioLucratividade.map(p => ({
      Produto: p.nome,
      Categoria: p.categoria === 'produto' ? 'Produto' : 'Serviço',
      Quantidade: p.quantidadeVendida,
      Faturamento: p.faturamento,
      'Custo Total': p.custoTotal,
      Lucro: p.lucro,
      'Margem (%)': p.margemLucro / 100,
    })));
    XLSX.utils.book_append_sheet(wb, ws2, 'Lucratividade');

    // Aba 3: Folha
    const ws3 = XLSX.utils.json_to_sheet(relatorioFolha.map(f => ({
      Funcionário: f.nome,
      Cargo: f.cargo,
      'Salário Bruto': f.salarioBruto,
      Encargos: f.encargos,
      Benefícios: f.beneficios,
      Comissões: f.comissoes,
      'Custo Total': f.custoTotal,
    })));
    XLSX.utils.book_append_sheet(wb, ws3, 'Folha Pagamento');

    // Aba 4: Taxas
    if (relatorioTaxas.length > 0) {
      const ws4 = XLSX.utils.json_to_sheet(relatorioTaxas.map(t => ({
        Tipo: t.tipo,
        'Total (R$)': t.total,
        Transações: t.quantidadeTransacoes,
        '% Faturamento': t.percentualFaturamento / 100,
      })));
      XLSX.utils.book_append_sheet(wb, ws4, 'Taxas');
    }

    if (relatorioCanais.canais.length > 0) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(relatorioCanais.canais.map(c => ({
        Canal: c.nome, Quantidade: c.quantidadeVendida, Faturamento: c.faturamento, Ingredientes: c.cmv, 'Taxas do Canal': c.taxasCanal,
        'Outros Variáveis': c.custosVariaveis - c.taxasCanal, 'Fixos e Folha': c.rateioOperacional, Lucro: c.lucro, Margem: c.margemPercentual / 100,
      }))), 'Canais');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(relatorioCanais.produtos.map(l => ({
        Canal: l.canal, Produto: l.produto, Quantidade: l.quantidade, Preço: l.preco, Faturamento: l.faturamento, Lucro: l.lucro, Margem: l.margemPercentual / 100,
      }))), 'Produtos por Canal');
    }

    if (historico.meses.length > 0) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(historico.meses.map(m => ({
        Mês: nomeMes(m.mes, 'curto'), Faturamento: m.faturamento, Ingredientes: m.cmv, 'Custos Variáveis': m.custosVariaveis,
        'Custos Fixos': m.custosFixos, Folha: m.folha, Lucro: m.lucro, Margem: m.margem / 100,
      }))), 'Histórico Mensal');
    }

    // Sem formato, o Excel mostraria a margem como 0,123 e os valores com muitas casas.
    Object.values(wb.Sheets).forEach(aba => {
      if (!aba['!ref']) return;
      const area = XLSX.utils.decode_range(aba['!ref']);
      for (let coluna = area.s.c; coluna <= area.e.c; coluna++) {
        const titulo = String(aba[XLSX.utils.encode_cell({ r: 0, c: coluna })]?.v ?? '');
        const formato = /%|Margem/.test(titulo) ? '0.0%' : /Quantidade|Transações/.test(titulo) ? '#,##0' : '#,##0.00';
        for (let linha = 1; linha <= area.e.r; linha++) {
          const celula = aba[XLSX.utils.encode_cell({ r: linha, c: coluna })];
          if (celula?.t === 'n') celula.z = formato;
        }
      }
    });

    XLSX.writeFile(wb, `relatorio-precificacao-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  if (!empresa) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto text-center py-16">
          <AlertTriangle className="w-12 h-12 text-stone-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white mb-2">
            Configure sua empresa primeiro
          </h1>
          <p className="text-stone-600 dark:text-stone-400 mb-6">
            Para gerar relatórios, você precisa cadastrar as informações da empresa.
          </p>
          <a href="/empresa" className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">
            Ir para Cadastro da Empresa
          </a>
        </div>
      </Layout>
    );
  }

  const tabs = [
    { id: 'custos', label: 'Custos por Categoria', icon: DollarSign },
    { id: 'lucratividade', label: 'Lucratividade', icon: TrendingUp },
    { id: 'folha', label: 'Folha de Pagamento', icon: Users },
    { id: 'taxas', label: 'Taxas e Apps', icon: Package },
    { id: 'canais', label: 'Canais de Venda', icon: Store },
    { id: 'historico', label: 'Histórico Mensal', icon: TrendingUp },
  ] as const;
  // Totais vêm da mesma camada central usada pelo Dashboard. O lucro da empresa
  // inclui custos fixos e folha mesmo sem vendas no mês (ver custosNaoAlocados).
  const totalFaturamentoDashboard = resumo.faturamentoBruto;
  const totalLucroDashboard = resumo.resultadoOperacional;
  // Composição completa (CMV + variáveis + fixos + folha): Faturamento − Custos = Lucro.
  const totalCustosDashboard = totalFaturamentoDashboard - totalLucroDashboard;
  const margemDashboard = totalFaturamentoDashboard > 0 ? (totalLucroDashboard / totalFaturamentoDashboard) * 100 : 0;
  const melhorProduto = [...relatorioLucratividade].sort((a, b) => b.lucro - a.lucro)[0];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <FileText className="w-6 h-6 text-teal-600" />
              Relatórios
            </h1>
            <p className="text-stone-600 dark:text-stone-400 mt-1">
              Visualize e exporte relatórios detalhados da sua precificação
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'pdf' | 'excel')}
              options={[
                { value: 'pdf', label: 'PDF' },
                { value: 'excel', label: 'Excel' },
              ]}
              className="w-36"
            />
            <Button onClick={handleExport} className="whitespace-nowrap">
              <Download className="w-4 h-4 mr-2" />
              Exportar {exportFormat.toUpperCase()}
            </Button>
          </div>
        </div>

        {/* Abas */}
        <div className="border-b border-stone-200 dark:border-stone-700">
          <nav className="flex gap-1 overflow-x-auto" aria-label="Abas de relatórios">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                  activeTab === tab.id
                    ? 'border-teal-600 text-teal-600 dark:text-teal-400'
                    : 'border-transparent text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200'
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <section aria-label="Resumo executivo" className="space-y-4">
          <div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold text-stone-900 dark:text-white">Visão geral do negócio</h2><p className="text-sm text-stone-500 dark:text-stone-400">Resumo rápido para decidir onde ajustar sua precificação.</p></div><Badge variant={totalLucroDashboard >= 0 ? 'success' : 'danger'}>{totalLucroDashboard >= 0 ? 'Operação positiva' : 'Atenção ao prejuízo'}</Badge></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Card className="overflow-hidden border-emerald-100 dark:border-emerald-900/40"><CardContent className="relative"><div className="absolute right-4 top-4 rounded-xl bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"><TrendingUp className="w-4 h-4" /></div><p className="text-sm text-stone-500 dark:text-stone-400">Faturamento estimado</p><p className="mt-2 text-2xl font-bold text-stone-900 dark:text-white">{formatarMoeda(totalFaturamentoDashboard)}</p><p className="mt-1 text-xs text-stone-500">com base nas quantidades mensais</p></CardContent></Card>
            <Card className="overflow-hidden border-amber-100 dark:border-amber-900/40"><CardContent className="relative"><div className="absolute right-4 top-4 rounded-xl bg-amber-100 p-2 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"><DollarSign className="w-4 h-4" /></div><p className="text-sm text-stone-500 dark:text-stone-400">Custos mapeados</p><p className="mt-2 text-2xl font-bold text-stone-900 dark:text-white">{formatarMoeda(totalCustosDashboard)}</p><p className="mt-1 text-xs text-stone-500">CMV, variáveis, fixos e folha</p></CardContent></Card>
            <Card className="overflow-hidden border-teal-100 dark:border-teal-900/40"><CardContent className="relative"><div className="absolute right-4 top-4 rounded-xl bg-teal-100 p-2 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300"><BarChart3 className="w-4 h-4" /></div><p className="text-sm text-stone-500 dark:text-stone-400">Lucro estimado</p><p className={`mt-2 text-2xl font-bold ${totalLucroDashboard >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatarMoeda(totalLucroDashboard)}</p><p className="mt-1 text-xs text-stone-500">margem média {formatarPercentual(margemDashboard)}</p></CardContent></Card>
            <Card className="overflow-hidden border-violet-100 dark:border-violet-900/40"><CardContent className="relative"><div className="absolute right-4 top-4 rounded-xl bg-violet-100 p-2 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300"><Package className="w-4 h-4" /></div><p className="text-sm text-stone-500 dark:text-stone-400">Produto destaque</p><p className="mt-2 truncate text-lg font-bold text-stone-900 dark:text-white">{melhorProduto?.nome || '—'}</p><p className="mt-1 text-xs text-stone-500">{melhorProduto ? `${formatarMoeda(melhorProduto.lucro)} de lucro estimado` : 'Cadastre produtos para analisar'}</p></CardContent></Card>
          </div>
          <Card className="bg-stone-950 text-white dark:bg-stone-900"><CardContent><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm text-stone-400">Leitura rápida</p><p className="mt-1 text-base font-medium">{melhorProduto ? `${melhorProduto.nome} é o item com maior lucro estimado. Use a aba Lucratividade para comparar todos os produtos.` : 'Cadastre produtos e quantidades vendidas para liberar análises mais completas.'}</p></div><TrendingUp className="hidden h-8 w-8 text-teal-400 sm:block" /></div></CardContent></Card>
        </section>

        <section aria-label="Gráficos executivos" className="grid min-w-0 gap-4 xl:grid-cols-2">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader>
              <CardTitle>Lucro por produto</CardTitle>
              <CardDescription>Itens com maior resultado estimado no mês</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[280px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={relatorioLucratividade.slice(0, 8)} margin={{ top: 8, right: 8, left: 0, bottom: 42 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--surface-border)" />
                    <XAxis dataKey="nome" angle={-25} textAnchor="end" interval={0} height={58} tick={{ fontSize: 11, fill: 'var(--chart-text)' }} />
                    <YAxis tickFormatter={(value) => `R$ ${Number(value).toLocaleString('pt-BR', { notation: 'compact' })}`} tick={{ fontSize: 11, fill: 'var(--chart-text)' }} width={62} />
                    <Tooltip formatter={(value) => formatarMoeda(Number(value))} labelFormatter={(label) => `Produto: ${label}`} {...ESTILO_TOOLTIP} />
                    <Bar dataKey="lucro" name="Lucro" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0 overflow-hidden">
            <CardHeader>
              <CardTitle>Composição dos custos</CardTitle>
              <CardDescription>Custos fixos e folha por categoria</CardDescription>
            </CardHeader>
            <CardContent>
              <CustosPorCategoriaChart data={relatorioCustos.map(c => ({ name: c.categoria, value: c.total }))} />
            </CardContent>
          </Card>

        </section>

        {/* Conteúdo das Abas */}
        <div className="space-y-6">
          {activeTab === 'custos' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Custos por Categoria</CardTitle>
                  <CardDescription>Visão geral de todos os custos fixos e folha agrupados por categoria</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table
                    columns={[
                      { key: 'categoria', header: 'Categoria', className: 'font-medium' },
                      { key: 'total', header: 'Total (R$)', align: 'right', render: (row) => formatarMoeda(row.total) },
                      { key: 'quantidade', header: 'Itens', align: 'center', render: (row) => formatarNumero(row.quantidade) },
                      { key: 'percentual', header: '% do Total', align: 'right', render: (row) => formatarPercentual(row.percentual) },
                    ]}
                    data={relatorioCustos}
                    keyExtractor={(row) => row.categoria}
                    striped
                    hoverable
                  />
                  <div className="mt-4 flex justify-end">
                    <div className="font-semibold text-stone-900 dark:text-white">
                      Total: {formatarMoeda(relatorioCustos.reduce((s, c) => s + c.total, 0))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === 'lucratividade' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Lucratividade por Produto/Serviço</CardTitle>
                  <CardDescription>Análise detalhada de faturamento, custos, lucro e margem de cada item</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table
                    columns={[
                      { key: 'nome', header: 'Produto/Serviço', className: 'font-medium', render: (row) => (
                        <div>
                          <p className="font-medium text-stone-900 dark:text-white">{row.nome}</p>
                          <p className="text-xs text-stone-500 dark:text-stone-400 capitalize">{row.categoria}</p>
                        </div>
                      )},
                      { key: 'quantidadeVendida', header: 'Qtd.', align: 'center', render: (row) => formatarNumero(row.quantidadeVendida) },
                      { key: 'faturamento', header: 'Faturamento', align: 'right', render: (row) => formatarMoeda(row.faturamento) },
                      { key: 'custoTotal', header: 'Custo Total', align: 'right', render: (row) => formatarMoeda(row.custoTotal) },
                      { key: 'lucro', header: 'Lucro', align: 'right', render: (row) => (
                        <span className={row.lucro >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                          {formatarMoeda(row.lucro)}
                        </span>
                      )},
                      { key: 'margemLucro', header: 'Margem', align: 'right', render: (row) => (
                        <span className={row.margemLucro >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                          {formatarPercentual(row.margemLucro)}
                        </span>
                      )},
                    ]}
                    data={relatorioLucratividade}
                    keyExtractor={(row) => row.id}
                    striped
                    hoverable
                  />
                  <div className="mt-4 flex justify-end">
                    <div className="font-semibold text-stone-900 dark:text-white">
                      Lucro Total: {formatarMoeda(relatorioLucratividade.reduce((s, p) => s + p.lucro, 0))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === 'folha' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Folha de Pagamento</CardTitle>
                  <CardDescription>Detalhamento do custo total de cada funcionário incluindo encargos e benefícios</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table
                    columns={[
                      { key: 'nome', header: 'Funcionário', className: 'font-medium' },
                      { key: 'cargo', header: 'Cargo' },
                      { key: 'salarioBruto', header: 'Salário Bruto', align: 'right', render: (row) => formatarMoeda(row.salarioBruto) },
                      { key: 'encargos', header: 'Encargos', align: 'right', render: (row) => formatarMoeda(row.encargos) },
                      { key: 'beneficios', header: 'Benefícios', align: 'right', render: (row) => formatarMoeda(row.beneficios) },
                      { key: 'comissoes', header: 'Comissões', align: 'right', render: (row) => formatarMoeda(row.comissoes) },
                      { key: 'custoTotal', header: 'Custo Total', align: 'right', render: (row) => (
                        <span className="font-semibold">{formatarMoeda(row.custoTotal)}</span>
                      )},
                    ]}
                    data={relatorioFolha}
                    keyExtractor={(row) => row.id}
                    striped
                    hoverable
                  />
                  <div className="mt-4 flex justify-end">
                    <div className="font-semibold text-stone-900 dark:text-white">
                      Total Folha: {formatarMoeda(relatorioFolha.reduce((s, f) => s + f.custoTotal, 0))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === 'taxas' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Taxas de Pagamento e Apps de Delivery</CardTitle>
                  <CardDescription>Impacto das taxas de cartão, Pix, delivery e pagamento online no faturamento</CardDescription>
                </CardHeader>
                <CardContent>
                  {relatorioTaxas.length === 0 ? (
                    <div className="text-center py-8">
                      <Package className="w-12 h-12 text-stone-300 dark:text-stone-600 mx-auto mb-4" />
                      <p className="text-stone-500 dark:text-stone-400">
                        Nenhuma taxa configurada ou nenhum produto com custos variáveis de taxa ativo.
                      </p>
                    </div>
                  ) : (
                    <Table
                      columns={[
                        { key: 'tipo', header: 'Tipo de Taxa', className: 'font-medium' },
                        { key: 'total', header: 'Total (R$)', align: 'right', render: (row) => formatarMoeda(row.total) },
                        { key: 'quantidadeTransacoes', header: 'Transações', align: 'center', render: (row) => formatarNumero(row.quantidadeTransacoes) },
                        { key: 'percentualFaturamento', header: '% do Faturamento', align: 'right', render: (row) => formatarPercentual(row.percentualFaturamento) },
                      ]}
                      data={relatorioTaxas}
                      keyExtractor={(row) => row.tipo}
                      striped
                      hoverable
                    />
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === 'canais' && (relatorioCanais.canais.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-stone-600 dark:text-stone-300">
                <p>Informe quanto você vendeu em cada canal para comparar o lucro entre eles.</p>
                <Link href="/canais" className="mt-2 inline-flex min-h-[44px] items-center font-medium text-teal-700 hover:underline dark:text-teal-400">Ir para Canais de Venda</Link>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Resultado por canal</CardTitle>
                  <CardDescription>Fixos e folha são divididos conforme o faturamento de cada canal</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table
                    columns={[
                      { key: 'nome', header: 'Canal', className: 'font-medium' },
                      { key: 'quantidadeVendida', header: 'Qtd.', align: 'right', render: (row) => formatarNumero(row.quantidadeVendida) },
                      { key: 'faturamento', header: 'Faturamento', align: 'right', render: (row) => formatarMoeda(row.faturamento) },
                      { key: 'cmv', header: 'Ingredientes', align: 'right', render: (row) => formatarMoeda(row.cmv) },
                      { key: 'taxasCanal', header: 'Taxas do canal', align: 'right', render: (row) => formatarMoeda(row.taxasCanal) },
                      { key: 'outros', header: 'Outros variáveis', align: 'right', render: (row) => formatarMoeda(row.custosVariaveis - row.taxasCanal) },
                      { key: 'rateioOperacional', header: 'Fixos e folha', align: 'right', render: (row) => formatarMoeda(row.rateioOperacional) },
                      { key: 'lucro', header: 'Lucro', align: 'right', render: (row) => <span className={corResultado(row.lucro)}>{formatarMoeda(row.lucro)}</span> },
                      { key: 'margemPercentual', header: 'Margem', align: 'right', render: (row) => <span className={corResultado(row.lucro)}>{formatarPercentual(row.margemPercentual)}</span> },
                    ]}
                    data={relatorioCanais.canais}
                    keyExtractor={(row) => row.id ?? 'sem-canal'}
                  />
                  <p className="mt-4 text-right font-semibold text-stone-900 dark:text-white">Resultado da empresa: {formatarMoeda(resumo.resultadoOperacional)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Produtos em cada canal</CardTitle>
                  <CardDescription>Do maior para o menor lucro dentro de cada canal</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table
                    columns={[
                      { key: 'canal', header: 'Canal' },
                      { key: 'produto', header: 'Produto', className: 'font-medium' },
                      { key: 'quantidade', header: 'Qtd.', align: 'right', render: (row) => formatarNumero(row.quantidade) },
                      { key: 'preco', header: 'Preço', align: 'right', render: (row) => formatarMoeda(row.preco) },
                      { key: 'faturamento', header: 'Faturamento', align: 'right', render: (row) => formatarMoeda(row.faturamento) },
                      { key: 'lucro', header: 'Lucro', align: 'right', render: (row) => <span className={corResultado(row.lucro)}>{formatarMoeda(row.lucro)}</span> },
                      { key: 'margemPercentual', header: 'Margem', align: 'right', render: (row) => <span className={corResultado(row.lucro)}>{formatarPercentual(row.margemPercentual)}</span> },
                    ]}
                    data={relatorioCanais.produtos}
                    keyExtractor={(row) => row.chave}
                  />
                </CardContent>
              </Card>
            </>
          ))}

          {activeTab === 'historico' && (
            <Card>
              <CardHeader>
                <CardTitle>Histórico Mensal</CardTitle>
                <CardDescription>Resultados conferidos e salvos no Dashboard. O gráfico mostra os últimos 12 meses.</CardDescription>
              </CardHeader>
              <CardContent><HistoricoTabela status={historico.status} meses={historico.meses} excluir={historico.excluir} /></CardContent>
            </Card>
          )}
        </div>

        {/* Backup/Export completo */}
        <Card className="bg-teal-50 dark:bg-teal-900/20 border-teal-200 dark:border-teal-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="w-5 h-5" />
              Backup Completo dos Dados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <p className="text-stone-700 dark:text-stone-300">
                  Faça backup de todos os dados do sistema (empresa, custos, funcionários, produtos, configurações)
                  em formato JSON para restaurar posteriormente ou migrar para outra instalação. O histórico mensal e o estoque dos insumos não entram no backup.
                </p>
              </div>
              <Button onClick={() => {
                const data = exportarBackup();
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `backup-completo-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              }}>
                <Download className="w-4 h-4 mr-2" />
                Baixar Backup JSON
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
