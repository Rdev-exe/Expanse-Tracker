import { useMemo, useState } from 'react';
import { parseISO } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import AppShell from '@/components/AppShell';
import DateRangeFilter from '@/components/DateRangeFilter';
import TransactionDialog from '@/components/TransactionDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Transaction, useTransactions } from '@/hooks/useTransactions';
import { formatINR, formatINRCompact } from '@/lib/format';

const CHART_PALETTE = [
  'hsl(43, 96%, 56%)',
  'hsl(200, 80%, 55%)',
  'hsl(280, 70%, 60%)',
  'hsl(160, 60%, 50%)',
  'hsl(330, 70%, 55%)',
  'hsl(20, 80%, 55%)',
  'hsl(100, 60%, 45%)',
  'hsl(250, 60%, 55%)',
];

interface CategoryGroup {
  name: string;
  icon: string;
  total: number;
  count: number;
}

function groupByCategory(transactions: Transaction[]): CategoryGroup[] {
  const map = new Map<string, CategoryGroup>();
  transactions.forEach((t) => {
    const name = t.categories?.name ?? 'Other';
    const icon = t.categories?.icon ?? '📌';
    const existing = map.get(name);
    if (existing) {
      existing.total += Number(t.amount);
      existing.count += 1;
    } else {
      map.set(name, { name, icon, total: Number(t.amount), count: 1 });
    }
  });
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

const CategorySection = ({
  transactions,
  type,
}: {
  transactions: Transaction[];
  type: 'income' | 'expense';
}) => {
  const filtered = transactions.filter((t) => t.type === type);
  const groups = useMemo(() => groupByCategory(filtered), [filtered]);
  const total = groups.reduce((s, g) => s + g.total, 0);
  const isIncome = type === 'income';

  const pieData = groups.map((g, i) => ({
    name: g.name,
    value: g.total,
    color: CHART_PALETTE[i % CHART_PALETTE.length],
  }));

  if (groups.length === 0) {
    return (
      <Card className="gradient-card border-border/50 shadow-card">
        <CardContent className="py-12 text-center">
          <p className="text-sm text-muted-foreground">
            No {type} transactions in the selected period.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold font-heading flex items-center gap-2">
            {isIncome ? (
              <TrendingUp className="w-4 h-4 text-success" />
            ) : (
              <TrendingDown className="w-4 h-4 text-destructive" />
            )}
            Total {isIncome ? 'Income' : 'Expenses'}
          </CardTitle>
          <CardDescription className="text-xs">
            {filtered.length} transactions across {groups.length} categories
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p
            className={`text-3xl font-bold font-heading font-mono-num ${
              isIncome ? 'text-success' : 'text-destructive'
            }`}
          >
            {formatINR(total)}
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="gradient-card border-border/50 shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold font-heading">Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={105}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      color: 'hsl(var(--popover-foreground))',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => [formatINR(value), 'Amount']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-3 mt-2 justify-center">
              {pieData.map((entry, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                  {entry.name}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="gradient-card border-border/50 shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold font-heading">By Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={groups} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                    tickFormatter={(v: number) => formatINRCompact(v)}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                    width={95}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      color: 'hsl(var(--popover-foreground))',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => [formatINR(value), 'Amount']}
                  />
                  <Bar dataKey="total" radius={[0, 6, 6, 0]} maxBarSize={28}>
                    {groups.map((_, i) => (
                      <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold font-heading">Detailed Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {groups.map((cat, i) => {
            const pct = total > 0 ? (cat.total / total) * 100 : 0;
            const barColor = CHART_PALETTE[i % CHART_PALETTE.length];
            return (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm gap-2">
                  <span className="text-foreground font-medium flex items-center gap-2 truncate">
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                    <span className="text-muted-foreground text-xs font-normal">
                      ({cat.count} {cat.count === 1 ? 'txn' : 'txns'})
                    </span>
                  </span>
                  <span className="font-mono-num font-semibold text-foreground shrink-0">
                    {formatINR(cat.total)}{' '}
                    <span className="text-xs text-muted-foreground font-normal">
                      ({pct.toFixed(1)}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};

const Categories = () => {
  const { data: transactions = [], isLoading } = useTransactions();
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    if (!startDate && !endDate) return transactions;
    return transactions.filter((t) => {
      const d = parseISO(t.date);
      if (startDate && d < startDate) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (d > end) return false;
      }
      return true;
    });
  }, [transactions, startDate, endDate]);

  return (
    <AppShell
      title="Category Analytics"
      subtitle="Analyze spending distribution and income sources by category"
      onQuickAdd={() => setAddOpen(true)}
    >
      <DateRangeFilter
        startDate={startDate}
        endDate={endDate}
        onStartChange={setStartDate}
        onEndChange={setEndDate}
      />

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : (
        <Tabs defaultValue="expense" className="space-y-6">
          <TabsList>
            <TabsTrigger value="expense" className="gap-1.5">
              <TrendingDown className="w-4 h-4" />
              Expenses
            </TabsTrigger>
            <TabsTrigger value="income" className="gap-1.5">
              <TrendingUp className="w-4 h-4" />
              Income
            </TabsTrigger>
          </TabsList>

          <TabsContent value="expense">
            <CategorySection transactions={filtered} type="expense" />
          </TabsContent>
          <TabsContent value="income">
            <CategorySection transactions={filtered} type="income" />
          </TabsContent>
        </Tabs>
      )}

      <TransactionDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
};

export default Categories;
