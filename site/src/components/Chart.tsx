import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { ChartDataPoint } from '../types';

interface ChartProps {
  data: ChartDataPoint[];
}

function getNiceTickInterval(maxValue: number): number {
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxValue)));
  const normalized = maxValue / magnitude;
  if (normalized <= 1.5) return magnitude / 5;
  if (normalized <= 3) return magnitude / 2;
  if (normalized <= 7) return magnitude;
  return magnitude * 2;
}

export function Chart({ data }: ChartProps) {
  const maxValue = Math.max(...data.map((d) => d.male + d.female), 0);
  const tickInterval = getNiceTickInterval(maxValue || 1);
  const topTick = Math.ceil(maxValue / tickInterval) * tickInterval;
  const ticks: number[] = [];
  for (let i = 0; i <= topTick; i += tickInterval) {
    ticks.push(i);
  }

  return (
    <div className="w-full h-[400px] mt-12">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis
            dataKey="year"
            tickFormatter={(year) => (year % 10 === 0 ? year : '')}
            interval={0}
          />
          <YAxis ticks={ticks} domain={[0, topTick]} allowDecimals={false} />
          <Tooltip />
          <Legend layout="vertical" align="right" verticalAlign="middle" />
          <Bar dataKey="male" stackId="a" fill="#4299e1" name="Male" />
          <Bar dataKey="female" stackId="a" fill="#ed8936" name="Female" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
