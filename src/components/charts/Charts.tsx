'use client';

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

const COLORS = [
  '#3B82F6', // blue
  '#22C55E', // green
  '#F59E0B', // amber
  '#EF4444', // red
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#06B6D4', // cyan
  '#84CC16', // lime
];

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

// Use any to avoid complex Recharts Formatter types
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const moedaFormatter: any = (value: any): [string, string] => [formatarMoeda(typeof value === 'number' ? value : 0), 'Total'];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const moedaFormatterWithName: any = (value: any, name: string): [string, string] => [formatarMoeda(typeof value === 'number' ? value : 0), name];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const percentFormatter: any = (value: any): [string, string] => [formatarMoeda(typeof value === 'number' ? value : 0), 'Total'];

export function CustosPorCategoriaChart({ data }: { data: BarChartData[] }) {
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
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
          <XAxis type="number" tickFormatter={formatarMoeda} tick={{ fill: '#6B7280', fontSize: 12 }} />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: '#6B7280', fontSize: 12 }}
            width={120}
          />
          <Tooltip
            formatter={moedaFormatter}
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            }}
          />
          <Legend />
          <Bar
            dataKey="value"
            name="Total"
            fill="#3B82F6"
            radius={[0, 4, 4, 0]}
            maxBarSize={40}
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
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

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 12 }} />
          <YAxis tickFormatter={formatarMoeda} tick={{ fill: '#6B7280', fontSize: 12 }} />
          <Tooltip
            formatter={moedaFormatterWithName}
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            }}
          />
          <Legend />
          {keys.map((key, index) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              name={key}
              stroke={COLORS[index % COLORS.length]}
              strokeWidth={2}
              dot={{ r: 4, fill: COLORS[index % COLORS.length] }}
              activeDot={{ r: 6 }}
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
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={percentFormatter}
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            }}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LucratividadeProdutosChart({ data }: { data: BarChartData[] }) {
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
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
          <XAxis type="number" tickFormatter={formatarMoeda} tick={{ fill: '#6B7280', fontSize: 12 }} />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: '#6B7280', fontSize: 12 }}
            width={140}
          />
          <Tooltip
            formatter={moedaFormatterWithName}
            contentStyle={{
              backgroundColor: '#fff',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            }}
          />
          <Legend />
          <Bar
            dataKey="faturamento"
            name="Faturamento"
            fill="#3B82F6"
            radius={[0, 4, 4, 0]}
            maxBarSize={30}
          />
          <Bar
            dataKey="lucro"
            name="Lucro"
            fill="#22C55E"
            radius={[0, 4, 4, 0]}
            maxBarSize={30}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}