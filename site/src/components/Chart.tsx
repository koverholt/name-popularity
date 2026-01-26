import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { MultiNameChartDataPoint } from '../types';

interface ChartProps {
  data: MultiNameChartDataPoint[];
  names: string[];
  showGenderSplit?: boolean;
}

const NAME_COLORS = ['#4299e1', '#ed8936', '#48bb78'];
const GENDER_COLORS = { male: '#4299e1', female: '#ed8936' };

function getNiceTickInterval(maxValue: number): number {
  if (maxValue <= 0) return 1;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxValue)));
  const normalized = maxValue / magnitude;
  if (normalized <= 1.5) return magnitude / 5;
  if (normalized <= 3) return magnitude / 2;
  if (normalized <= 7) return magnitude;
  return magnitude * 2;
}

export function Chart({ data, names, showGenderSplit = false }: ChartProps) {
  const maxValue = showGenderSplit
    ? Math.max(...data.map((d) => (d.male || 0) + (d.female || 0)), 0)
    : Math.max(...data.map((d) => names.reduce((sum, name) => sum + (d[name] || 0), 0)), 0);

  const tickInterval = getNiceTickInterval(maxValue || 1);
  const topTick = Math.ceil(maxValue / tickInterval) * tickInterval;
  const ticks: number[] = [];
  for (let i = 0; i <= topTick; i += tickInterval) {
    ticks.push(i);
  }

  return (
    <div className="w-full h-[400px] mt-8">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis
            dataKey="year"
            tickFormatter={(year) => (year % 10 === 0 ? year : '')}
            interval={0}
          />
          <YAxis ticks={ticks} domain={[0, topTick]} allowDecimals={false} />
          <Tooltip />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            wrapperStyle={{ paddingLeft: '20px' }}
          />
          {showGenderSplit ? (
            <>
              <Bar dataKey="male" stackId="a" fill={GENDER_COLORS.male} name="Male" />
              <Bar dataKey="female" stackId="a" fill={GENDER_COLORS.female} name="Female" />
            </>
          ) : (
            names.map((name, index) => (
              <Bar
                key={name}
                dataKey={name}
                fill={NAME_COLORS[index % NAME_COLORS.length]}
                name={name}
              />
            ))
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
