import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import AppShell from '@/components/AppShell';
import BudgetManager from '@/components/BudgetManager';
import TransactionDialog from '@/components/TransactionDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useBudgets } from '@/hooks/useBudgets';
import { useTransactions } from '@/hooks/useTransactions';
import { computeFinancialSummary, formatINR } from '@/lib/format';

const Budgets = () => {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [addOpen, setAddOpen] = useState(false);

  const { data: transactions = [] } = useTransactions();
  const { data: budgets = [] } = useBudgets(month, year);

  const summary = useMemo(
    () => computeFinancialSummary(transactions, budgets, new Date(year, month - 1, 1)),
    [transactions, budgets, month, year]
  );

  const goPrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const monthLabel = new Date(year, month - 1).toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const remaining = summary.totalBudget - summary.budgetSpent;
  const pct = Math.min(summary.budgetUtilization, 100);
  const isOver = summary.budgetSpent > summary.totalBudget && summary.totalBudget > 0;

  return (
    <AppShell
      title="Budgets"
      subtitle="Plan monthly category spending limits and monitor utilization"
      onQuickAdd={() => setAddOpen(true)}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goPrevMonth} aria-label="Previous month">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-semibold font-heading min-w-[140px] text-center">
            {monthLabel}
          </span>
          <Button variant="outline" size="icon" onClick={goNextMonth} aria-label="Next month">
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="gradient-card border-border/50 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Total Budgeted
            </p>
            <p className="text-2xl font-bold font-heading font-mono-num mt-2">
              {formatINR(summary.totalBudget)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Across {budgets.length} {budgets.length === 1 ? 'category' : 'categories'}
            </p>
          </CardContent>
        </Card>

        <Card className="gradient-card border-border/50 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Spent Against Budgets
            </p>
            <p className="text-2xl font-bold font-heading font-mono-num mt-2 text-destructive">
              {formatINR(summary.budgetSpent)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {summary.budgetUtilization.toFixed(1)}% of total budget used
            </p>
          </CardContent>
        </Card>

        <Card className="gradient-card border-border/50 shadow-card">
          <CardContent className="p-5 space-y-2.5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Remaining Budget
            </p>
            <p
              className={`text-2xl font-bold font-heading font-mono-num ${
                isOver ? 'text-destructive' : 'text-success'
              }`}
            >
              {isOver ? `-${formatINR(Math.abs(remaining))}` : formatINR(remaining)}
            </p>
            <Progress
              value={pct}
              className="h-2"
              indicatorClassName={isOver ? 'bg-destructive' : pct >= 80 ? 'bg-warning' : 'bg-success'}
            />
          </CardContent>
        </Card>
      </div>

      <BudgetManager transactions={transactions} month={month} year={year} />

      <TransactionDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
};

export default Budgets;
