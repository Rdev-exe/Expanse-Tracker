import { Card, CardContent } from '@/components/ui/card';
import { Transaction } from '@/hooks/useTransactions';
import { Budget } from '@/hooks/useBudgets';
import { computeFinancialSummary, formatINR } from '@/lib/format';
import { PiggyBank, TrendingDown, TrendingUp, Wallet } from 'lucide-react';

interface StatsCardsProps {
  transactions: Transaction[];
  allTransactions?: Transaction[];
  budgets?: Budget[];
}

const StatsCards = ({ transactions, allTransactions, budgets = [] }: StatsCardsProps) => {
  const filteredSummary = computeFinancialSummary(transactions, budgets);
  const monthlySummary = computeFinancialSummary(allTransactions ?? transactions, budgets);

  const stats = [
    {
      label: 'Balance',
      value: formatINR(filteredSummary.balance),
      sub: filteredSummary.balance >= 0 ? 'Net cash position' : 'Deficit in selected range',
      icon: Wallet,
      color: filteredSummary.balance >= 0 ? 'text-primary' : 'text-destructive',
      bg: 'bg-primary/10',
    },
    {
      label: 'Income',
      value: formatINR(filteredSummary.totalIncome),
      sub: `This month: ${formatINR(monthlySummary.monthlyIncome, false)}`,
      icon: TrendingUp,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      label: 'Expenses',
      value: formatINR(filteredSummary.totalExpense),
      sub: `This month: ${formatINR(monthlySummary.monthlyExpense, false)}`,
      icon: TrendingDown,
      color: 'text-destructive',
      bg: 'bg-destructive/10',
    },
    {
      label: 'Monthly Savings',
      value: formatINR(monthlySummary.monthlySavings),
      sub:
        monthlySummary.totalBudget > 0
          ? `${monthlySummary.savingsRate.toFixed(0)}% saved • ${monthlySummary.budgetUtilization.toFixed(0)}% budget used`
          : `Savings rate: ${monthlySummary.savingsRate.toFixed(1)}%`,
      icon: PiggyBank,
      color: monthlySummary.monthlySavings >= 0 ? 'text-primary' : 'text-destructive',
      bg: 'bg-primary/10',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map(({ label, value, sub, icon: Icon, color, bg }) => (
        <Card
          key={label}
          className="gradient-card border-border/50 shadow-card overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
              <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
            </div>
            <p className={`text-2xl font-bold font-heading tabular-nums ${color}`}>{value}</p>
            <p className="text-[11px] text-muted-foreground mt-1 truncate">{sub}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default StatsCards;
