import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Transaction } from '@/hooks/useTransactions';
import { formatINR } from '@/lib/format';
import { PieChart } from 'lucide-react';

interface CategoryAnalysisProps {
  transactions: Transaction[];
}

const CategoryAnalysis = ({ transactions }: CategoryAnalysisProps) => {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const totalExpense = expenses.reduce((s, t) => s + Number(t.amount), 0);

  const categoryMap = new Map<string, { name: string; icon: string; color: string; total: number }>();
  expenses.forEach((t) => {
    const name = t.categories?.name ?? 'Other';
    const icon = t.categories?.icon ?? '📌';
    const color = t.categories?.color ?? '#0F766E';
    const existing = categoryMap.get(name);
    if (existing) {
      existing.total += Number(t.amount);
    } else {
      categoryMap.set(name, { name, icon, color, total: Number(t.amount) });
    }
  });

  const sorted = Array.from(categoryMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  return (
    <Card className="gradient-card border-border/50 shadow-card">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base font-semibold font-heading text-foreground flex items-center gap-2">
            <PieChart className="w-4 h-4 text-primary" />
            Top Spending
          </CardTitle>
          <CardDescription className="text-xs">Expense share by category</CardDescription>
        </div>
        <Button variant="ghost" size="sm" asChild className="text-xs h-8">
          <Link to="/categories">Explore</Link>
        </Button>
      </CardHeader>

      <CardContent className="space-y-3.5">
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No expense data in this period.
          </p>
        ) : (
          sorted.map((cat) => {
            const pct = totalExpense > 0 ? (cat.total / totalExpense) * 100 : 0;
            return (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm gap-2">
                  <span className="text-foreground font-medium truncate">
                    {cat.icon} {cat.name}
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-foreground shrink-0">
                    {formatINR(cat.total, false)}{' '}
                    <span className="text-muted-foreground font-normal">({pct.toFixed(0)}%)</span>
                  </span>
                </div>
                <div className="h-1.5 bg-secondary/50 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};

export default CategoryAnalysis;
