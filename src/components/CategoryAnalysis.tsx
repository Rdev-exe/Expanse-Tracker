import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Transaction } from '@/hooks/useTransactions';

interface CategoryAnalysisProps {
  transactions: Transaction[];
}

const CategoryAnalysis = ({ transactions }: CategoryAnalysisProps) => {
  const expenses = transactions.filter(t => t.type === 'expense');
  const totalExpense = expenses.reduce((s, t) => s + Number(t.amount), 0);

  // Group by category
  const categoryMap = new Map<string, { name: string; icon: string; color: string; total: number }>();
  expenses.forEach(t => {
    const name = t.categories?.name ?? 'Other';
    const icon = t.categories?.icon ?? '📌';
    const color = t.categories?.color ?? '#6B7280';
    const existing = categoryMap.get(name);
    if (existing) {
      existing.total += Number(t.amount);
    } else {
      categoryMap.set(name, { name, icon, color, total: Number(t.amount) });
    }
  });

  const sorted = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total);

  return (
    <Card className="gradient-card border-border/50 shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-heading text-foreground">Spending by Category</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {sorted.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">No expenses yet</p>
        )}
        {sorted.map(cat => {
          const pct = totalExpense > 0 ? (cat.total / totalExpense) * 100 : 0;
          return (
            <div key={cat.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground/80">
                  {cat.icon} {cat.name}
                </span>
                <span className="text-foreground font-medium">
                  ₹{cat.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="h-1.5 bg-secondary/50 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: cat.color }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground text-right">{pct.toFixed(1)}%</p>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default CategoryAnalysis;
