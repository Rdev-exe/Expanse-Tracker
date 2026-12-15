import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Transaction } from '@/hooks/useTransactions';
import { formatINR, formatINRCompact } from '@/lib/format';
import {
  eachDayOfInterval,
  eachMonthOfInterval,
  eachWeekOfInterval,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns';

interface ExpenseChartsProps {
  transactions: Transaction[];
}

type Granularity = 'daily' | 'weekly' | 'monthly' | 'yearly';
type ChartKind = 'line' | 'bar';

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg p-3 shadow-card">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="text-sm font-medium tabular-nums" style={{ color: entry.color }}>
          {entry.name}: {formatINR(Number(entry.value ?? 0))}
        </p>
      ))}
    </div>
  );
};

const ExpenseCharts = ({ transactions }: ExpenseChartsProps) => {
  const [granularity, setGranularity] = useState<Granularity>('monthly');
  const [chartKind, setChartKind] = useState<ChartKind>('line');

  const chartData = useMemo(() => {
    const now = new Date();

    if (granularity === 'daily') {
      const days = eachDayOfInterval({ start: subDays(now, 13), end: now });
      return days.map((day) => {
        const key = format(day, 'yyyy-MM-dd');
        const dayTxs = transactions.filter((t) => t.date === key);
        return {
          label: format(day, 'MMM d'),
          income: dayTxs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
          expense: dayTxs
            .filter((t) => t.type === 'expense')
            .reduce((s, t) => s + Number(t.amount), 0),
        };
      });
    }

    if (granularity === 'weekly') {
      const weeks = eachWeekOfInterval(
        { start: subWeeks(now, 7), end: now },
        { weekStartsOn: 1 }
      );
      return weeks.map((weekStart) => {
        const wStart = startOfWeek(weekStart, { weekStartsOn: 1 });
        const wEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
        const weekTxs = transactions.filter((t) => {
          const d = parseISO(t.date);
          return d >= wStart && d <= wEnd;
        });
        return {
          label: format(wStart, 'MMM d'),
          income: weekTxs
            .filter((t) => t.type === 'income')
            .reduce((s, t) => s + Number(t.amount), 0),
          expense: weekTxs
            .filter((t) => t.type === 'expense')
            .reduce((s, t) => s + Number(t.amount), 0),
        };
      });
    }

    if (granularity === 'yearly') {
      const yearsSet = new Set<number>([now.getFullYear()]);
      transactions.forEach((t) => yearsSet.add(parseISO(t.date).getFullYear()));
      const years = Array.from(yearsSet).sort((a, b) => a - b);
      return years.map((yr) => {
        const yrTxs = transactions.filter((t) => parseISO(t.date).getFullYear() === yr);
        return {
          label: String(yr),
          income: yrTxs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
          expense: yrTxs
            .filter((t) => t.type === 'expense')
            .reduce((s, t) => s + Number(t.amount), 0),
        };
      });
    }

    const months = eachMonthOfInterval({
      start: startOfMonth(subMonths(now, 11)),
      end: startOfMonth(now),
    });
    return months.map((mDate) => {
      const m = mDate.getMonth();
      const y = mDate.getFullYear();
      const monthTxs = transactions.filter((t) => {
        const d = parseISO(t.date);
        return d.getMonth() === m && d.getFullYear() === y;
      });
      return {
        label: format(mDate, 'MMM yy'),
        income: monthTxs
          .filter((t) => t.type === 'income')
          .reduce((s, t) => s + Number(t.amount), 0),
        expense: monthTxs
          .filter((t) => t.type === 'expense')
          .reduce((s, t) => s + Number(t.amount), 0),
      };
    });
  }, [transactions, granularity]);

  return (
    <Card className="gradient-card border-border/50 shadow-card">
      <CardHeader className="pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <CardTitle className="text-base font-heading text-foreground">Analytics</CardTitle>

        <div className="flex items-center gap-2 flex-wrap">
          <Tabs value={granularity} onValueChange={(v) => setGranularity(v as Granularity)}>
            <TabsList className="bg-secondary/50 h-8">
              <TabsTrigger
                value="daily"
                className="text-xs px-2.5 h-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Daily
              </TabsTrigger>
              <TabsTrigger
                value="weekly"
                className="text-xs px-2.5 h-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Weekly
              </TabsTrigger>
              <TabsTrigger
                value="monthly"
                className="text-xs px-2.5 h-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Monthly
              </TabsTrigger>
              <TabsTrigger
                value="yearly"
                className="text-xs px-2.5 h-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Yearly
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Tabs value={chartKind} onValueChange={(v) => setChartKind(v as ChartKind)}>
            <TabsList className="bg-secondary/50 h-8">
              <TabsTrigger
                value="line"
                className="text-xs px-2.5 h-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Line
              </TabsTrigger>
              <TabsTrigger
                value="bar"
                className="text-xs px-2.5 h-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                Bar
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartKind === 'line' ? (
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 18%)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'hsl(220, 10%, 55%)', fontSize: 11 }}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: 'hsl(220, 10%, 55%)', fontSize: 11 }}
                  axisLine={false}
                  tickFormatter={(v: number) => formatINRCompact(v)}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="income"
                  stroke="hsl(142, 71%, 45%)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Income"
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  stroke="hsl(0, 72%, 51%)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Expense"
                />
              </LineChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 18%)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'hsl(220, 10%, 55%)', fontSize: 11 }}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: 'hsl(220, 10%, 55%)', fontSize: 11 }}
                  axisLine={false}
                  tickFormatter={(v: number) => formatINRCompact(v)}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar
                  dataKey="income"
                  fill="hsl(142, 71%, 45%)"
                  radius={[4, 4, 0, 0]}
                  name="Income"
                />
                <Bar
                  dataKey="expense"
                  fill="hsl(0, 72%, 51%)"
                  radius={[4, 4, 0, 0]}
                  name="Expense"
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default ExpenseCharts;
