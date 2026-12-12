import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Surface } from '@/components/glass/Surface';
import { useTheme } from '@/contexts/ThemeContext';
import { formatCurrency, fromPaise } from '@/lib/money';

export interface TrendPoint {
  label: string;
  paidPaise: number;
}

export function ExpenseTrendChart({ data }: { data: TrendPoint[] }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const strokeColor = isDark ? '#2DD4BF' : '#0F9D9A';
  const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.22)';
  const tickColor = isDark ? '#9AA9C2' : '#5A6B82';

  const chartData = data.map((d) => ({
    label: d.label,
    rupees: fromPaise(d.paidPaise),
    paise: d.paidPaise,
  }));

  return (
    <Surface padding="md">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-display text-sm font-bold text-text">Spending Trend</h3>
          <p className="text-xs text-text-muted">Team expenses over recent months</p>
        </div>
      </div>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="expenseTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.32} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `₹${v}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#0E1729' : '#FFFFFF',
                borderColor: isDark ? 'rgba(148,163,184,0.2)' : '#E2E8F0',
                borderRadius: '10px',
                fontSize: '12px',
              }}
              formatter={(value) => [formatCurrency(Math.round(Number(value ?? 0) * 100)), 'Total']}
            />
            <Area
              type="monotone"
              dataKey="rupees"
              stroke={strokeColor}
              strokeWidth={2}
              fill="url(#expenseTrendGrad)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Surface>
  );
}
