'use client';

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatarMoeda } from '@/lib/calculos';
import { nomeMes, serieMensal, type ResultadoMensal } from '@/lib/historico';

export const ESTILO_TOOLTIP = {
  contentStyle: {
    backgroundColor: 'var(--surface-bg-elevated)',
    border: '1px solid var(--surface-border-strong)',
    borderRadius: 12,
    color: 'var(--foreground)',
  },
  itemStyle: { color: 'var(--foreground)' },
  cursor: { fill: 'var(--surface-border)', opacity: 0.4 },
};

const MAXIMO = 8;

/** Uma cor só: o que se compara é o tamanho. Da 8ª categoria em diante, soma em "Outros". */
export function CustosPorCategoriaChart({ data }: { data: { name: string; value: number }[] }) {
  const ordenado = data.filter(item => item.value > 0).sort((a, b) => b.value - a.value);
  if (!ordenado.length) {
    return <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">Cadastre custos fixos ou funcionários para ver este gráfico.</p>;
  }
  const visiveis = ordenado.length <= MAXIMO ? ordenado : [
    ...ordenado.slice(0, MAXIMO - 1),
    { name: 'Outros', value: ordenado.slice(MAXIMO - 1).reduce((soma, item) => soma + item.value, 0) },
  ];

  return (
    <div style={{ height: visiveis.length * 36 + 8 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={visiveis} layout="vertical" margin={{ top: 0, right: 92, left: 0, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={118}
            tick={{ fill: 'var(--chart-text)', fontSize: 12 }}
            tickFormatter={(valor: string) => (valor.length > 17 ? `${valor.slice(0, 16)}…` : valor)}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip formatter={valor => [formatarMoeda(Number(valor)), 'Total no mês']} {...ESTILO_TOOLTIP} />
          <Bar
            dataKey="value"
            fill="var(--chart-1)"
            radius={[0, 4, 4, 0]}
            barSize={14}
            isAnimationActive={false}
            label={{ position: 'right', fill: 'var(--foreground)', fontSize: 12, formatter: (valor: unknown) => formatarMoeda(Number(valor)) }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const SERIES = [
  { campo: 'faturamento', nome: 'Faturamento', cor: 'var(--chart-2)' },
  // Tracejado: distingue de faturamento sem depender só da cor.
  { campo: 'custosTotais', nome: 'Custos totais', cor: 'var(--chart-3)', tracejado: '6 4' },
  { campo: 'lucro', nome: 'Lucro', cor: 'var(--chart-1)' },
];

export function EvolucaoMensalChart({ meses }: { meses: ResultadoMensal[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={serieMensal(meses)} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--surface-border)" />
          <XAxis dataKey="mes" tickFormatter={(mes: string) => nomeMes(mes, 'curto')} tick={{ fill: 'var(--chart-text)', fontSize: 12 }} tickLine={false} axisLine={false} padding={{ left: 16, right: 16 }} />
          <YAxis width={52} tickFormatter={(valor: number) => valor.toLocaleString('pt-BR', { notation: 'compact' })} tick={{ fill: 'var(--chart-text)', fontSize: 12 }} tickLine={false} axisLine={false} />
          <Tooltip
            labelFormatter={mes => nomeMes(String(mes))}
            formatter={(valor, nome) => [formatarMoeda(Number(valor)), nome]}
            contentStyle={ESTILO_TOOLTIP.contentStyle}
            itemStyle={ESTILO_TOOLTIP.itemStyle}
            cursor={{ stroke: 'var(--surface-border-strong)' }}
          />
          <Legend iconType="plainline" formatter={nome => <span className="text-xs text-stone-600 dark:text-stone-300">{nome}</span>} />
          {SERIES.map(({ campo, nome, cor, tracejado }) => (
            <Line key={campo} dataKey={campo} name={nome} stroke={cor} strokeWidth={2} strokeDasharray={tracejado}
              dot={{ r: 4, fill: cor, strokeWidth: 0, strokeDasharray: '0' }} activeDot={{ r: 6 }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
