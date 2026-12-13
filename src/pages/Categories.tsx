import { useAuth } from '@/hooks/useAuth';
import { useTransactions } from '@/hooks/useTransactions';
import DashboardHeader from '@/components/DashboardHeader';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { Transaction } from '@/hooks/useTransactions';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const COLORS = [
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
  color: string;
  total: number;
  count: number;
}

function groupByCategory(transactions: Transaction[]): CategoryGroup[] {
  const map = new Map<string, CategoryGroup>();
  transactions.forEach(t => {
    const name = t.categories?.name ?? 'Other';
    const icon = t.categories?.icon ?? '📌';
    const color = t.categories?.color ?? '#6B7280';
    const existing = map.get(name);
    if (existing) {
      existing.total += Number(t.amount);
      existing.count++;
    } else {
      map.set(name, { name, icon, color, total: Number(t.amount), count: 1 });
    }
  });
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

const CategorySection = ({ transactions, type }: { transactions: Transaction[]; type: 'income' | 'expense' }) => {
  const filtered = transactions.filter(t => t.type === type);
  const groups = groupByCategory(filtered);
  const total = groups.reduce((s, g) => s + g.total, 0);
  const isIncome = type === 'income';

  const pieData = groups.map((g, i) => ({
    name: g.name,
    value: g.total,
    color: COLORS[i % COLORS.length],
  }));

  if (groups.length === 0) {
    return (
      <Card className="gradient-card border-border/50 shadow-card">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No {type} transactions yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary */}
      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-heading text-foreground flex items-center gap-2">
            {isIncome ? <TrendingUp className="w-5 h-5 text-success" /> : <TrendingDown className="w-5 h-5 text-destructive" />}
            Total {isIncome ? 'Income' : 'Expenses'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className={`text-3xl font-bold font-heading ${isIncome ? 'text-success' : 'text-destructive'}`}>
            ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-sm text-muted-foreground mt-1">{filtered.length} transactions across {groups.length} categories</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <Card className="gradient-card border-border/50 shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading text-foreground">Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={110}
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
                    backgroundColor: 'hsl(220, 18%, 12%)',
                    border: '1px solid hsl(220, 14%, 18%)',
                    borderRadius: '8px',
                    color: 'hsl(40, 20%, 92%)',
                  }}
                  formatter={(value: number) => [`₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, '']}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 mt-2 justify-center">
              {pieData.map((entry, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                  {entry.name}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Bar Chart */}
        <Card className="gradient-card border-border/50 shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading text-foreground">By Category</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={groups.map((g, i) => ({ ...g, fill: COLORS[i % COLORS.length] }))} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 14%, 18%)" horizontal={false} />
                <XAxis type="number" tick={{ fill: 'hsl(220, 10%, 50%)', fontSize: 11 }} tickFormatter={v => `₹${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fill: 'hsl(220, 10%, 50%)', fontSize: 11 }} width={90} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(220, 18%, 12%)',
                    border: '1px solid hsl(220, 14%, 18%)',
                    borderRadius: '8px',
                    color: 'hsl(40, 20%, 92%)',
                  }}
                  formatter={(value: number) => [`₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 'Amount']}
                />
                <Bar dataKey="total" radius={[0, 6, 6, 0]}>
                  {groups.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed breakdown */}
      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-heading text-foreground">Detailed Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {groups.map((cat, i) => {
            const pct = total > 0 ? (cat.total / total) * 100 : 0;
            return (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground/80 flex items-center gap-2">
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                    <span className="text-muted-foreground text-xs">({cat.count} txns)</span>
                  </span>
                  <span className="text-foreground font-medium">
                    ₹{cat.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="h-2 bg-secondary/50 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: COLORS[i % COLORS.length] }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground text-right">{pct.toFixed(1)}%</p>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};

const Categories = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: transactions = [], isLoading } = useTransactions();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-lg gradient-gold animate-pulse" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      <main className="container mx-auto px-4 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold font-heading text-foreground">Category Analysis</h1>
          <p className="text-sm text-muted-foreground">Deep dive into your spending and earnings</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-40 bg-secondary/30" />)}
          </div>
        ) : (
          <Tabs defaultValue="expense" className="space-y-6">
            <TabsList className="bg-secondary/50 border border-border/50">
              <TabsTrigger value="expense" className="data-[state=active]:bg-destructive/20 data-[state=active]:text-destructive">
                <TrendingDown className="w-4 h-4 mr-1.5" /> Expenses
              </TabsTrigger>
              <TabsTrigger value="income" className="data-[state=active]:bg-success/20 data-[state=active]:text-success">
                <TrendingUp className="w-4 h-4 mr-1.5" /> Income
              </TabsTrigger>
            </TabsList>
            <TabsContent value="expense">
              <CategorySection transactions={transactions} type="expense" />
            </TabsContent>
            <TabsContent value="income">
              <CategorySection transactions={transactions} type="income" />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
};

export default Categories;
