'use client';

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { formatarMoeda, formatarPercentual } from '@/lib/calculos';
import {
  categoricalPalette,
  getCategoricalColor,
} from '@/lib/design-tokens';

interface BarChartData {
  name: string;
  value?: number;
  [key: string]: string | number | undefined;
}

interface LineChartData {
  name: string;
  [key: string]: string | number;
}

interface PieChartData {
  name: string;
  value: number;
}

const BAR_RADIUS: [number, number, number, number] = [0, 4, 4, 0];

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E7E5E4',
  borderRadius: 8,
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
};

const formatMoeda = (value: number | string | undefined): string => formatarMoeda(typeof value === 'number' ? value : 0);
const formatPct = (value: number | string | undefined): string => formatarPercentual(typeof value === 'number' ? value : 0);

// Largura do eixo de categorias nos gráficos de barras verticais: em telas
// estreitas o eixo fixo espremia as barras, então ele encolhe no celular.
function useIsNarrow() {
  const [isNarrow, setIsNarrow] = useState(false);
  useEffect(() => {
    const update = () => setIsNarrow(window.innerWidth < 640);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return isNarrow;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const moedaFormatter: any = (value: any): [string, string] => [formatMoeda(value), 'Total'];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const moedaFormatterWithName: any = (value: any, name: string): [string, string] => [formatMoeda(value), name];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const percentFormatter: any = (value: any): [string, string] => [formatarPercentual(typeof value === 'number' ? value * 100 : 0), 'Total'];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const percentFormatterValue: any = (value: any): [string, string] => [formatPct(value), 'Total'];

export function CustosPorCategoriaChart({ data }: { data: BarChartData[] }) {
  const isNarrow = useIsNarrow();

  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
        Sem dados para exibir
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
          <XAxis type="number" tickFormatter={formatMoeda} tick={{ fill: '#78716C', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: '#78716C', fontSize: 12 }}
            width={isNarrow ? 90 : 140}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={moedaFormatter}
            contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E7E5E4', borderRadius: 8, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            wrapperStyle={{ outline: 'none' }}
          />
          <Legend />
          <Bar
            dataKey="value"
            name="Total"
            fill="var(--brand-primary-500)"
            radius={BAR_RADIUS}
            maxBarSize={40}
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={getCategoricalColor(index)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EvolucaoFaturamentoChart({ data }: { data: LineChartData[] }) {
  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
        Sem dados para exibir
      </div>
    );
  }

  const keys = Object.keys(data[0]).filter(k => k !== 'name');
  const displayKeys = keys.filter(k => ['Faturamento', 'Lucro'].includes(k));

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} horizontal />
          <XAxis dataKey="name" tick={{ fill: '#78716C', fontSize: 12 }} tickLine={false} axisLine={{ stroke: '#E7E5E4' }} />
          <YAxis tickFormatter={formatMoeda} tick={{ fill: '#78716C', fontSize: 12 }} tickLine={false} axisLine={false} />
          <Tooltip
            formatter={moedaFormatterWithName}
            contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E7E5E4', borderRadius: 8, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            wrapperStyle={{ outline: 'none' }}
          />
          <Legend />
          {displayKeys.map((key, index) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              name={key}
              stroke={index === 0 ? 'var(--brand-primary-500)' : 'var(--brand-accent-500)'}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 6, fill: index === 0 ? 'var(--brand-primary-500)' : 'var(--brand-accent-500)' }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistribuicaoCustosChart({ data }: { data: PieChartData[] }) {
  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
        Sem dados para exibir
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
            nameKey="name"
            label={({ name, percent }) => `${name} ${formatarPercentual((percent ?? 0) * 100)}`}
            labelLine={false}
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={getCategoricalColor(index)} />
            ))}
          </Pie>
          <Tooltip
            formatter={percentFormatterValue}
            contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E7E5E4', borderRadius: 8, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            wrapperStyle={{ outline: 'none' }}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LucratividadeProdutosChart({ data }: { data: BarChartData[] }) {
  const isNarrow = useIsNarrow();

  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
        Sem dados para exibir
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
          <XAxis type="number" tickFormatter={formatMoeda} tick={{ fill: '#78716C', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: '#78716C', fontSize: 12 }}
            width={isNarrow ? 90 : 160}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={moedaFormatterWithName}
            contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E7E5E4', borderRadius: 8, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            wrapperStyle={{ outline: 'none' }}
          />
          <Legend />
          <Bar
            dataKey="faturamento"
            name="Faturamento"
            fill="var(--brand-primary-500)"
            radius={BAR_RADIUS}
            maxBarSize={40}
          />
          <Bar
            dataKey="lucro"
            name="Lucro"
            fill="var(--brand-accent-500)"
            radius={BAR_RADIUS}
            maxBarSize={40}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}