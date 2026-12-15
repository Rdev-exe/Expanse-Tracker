import { useMemo, useState } from 'react';
import { parseISO } from 'date-fns';
import AppShell from '@/components/AppShell';
import StatsCards from '@/components/StatsCards';
import AddTransaction from '@/components/AddTransaction';
import ExpenseCharts from '@/components/ExpenseCharts';
import CategoryAnalysis from '@/components/CategoryAnalysis';
import TransactionList from '@/components/TransactionList';
import ReportDownload from '@/components/ReportDownload';
import RecurringTransactions from '@/components/RecurringTransactions';
import DateRangeFilter from '@/components/DateRangeFilter';
import BudgetManager from '@/components/BudgetManager';
import { useTransactions } from '@/hooks/useTransactions';
import { useBudgets } from '@/hooks/useBudgets';
import { Skeleton } from '@/components/ui/skeleton';

const Index = () => {
  const now = new Date();
  const { data: transactions = [], isLoading } = useTransactions();
  const { data: budgets = [] } = useBudgets(now.getMonth() + 1, now.getFullYear());

  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();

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
      title="Dashboard"
      subtitle="Track your finances"
      actions={
        <>
          <DateRangeFilter
            startDate={startDate}
            endDate={endDate}
            onStartChange={setStartDate}
            onEndChange={setEndDate}
          />
          <ReportDownload transactions={filtered} />
        </>
      }
    >
      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 bg-secondary/30" />
            ))}
          </div>
          <Skeleton className="h-80 bg-secondary/30" />
        </div>
      ) : (
        <>
          <StatsCards
            transactions={filtered}
            allTransactions={transactions}
            budgets={budgets}
          />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 space-y-6">
              <ExpenseCharts transactions={filtered} />
              <TransactionList transactions={filtered} compact />
            </div>
            <div className="space-y-6">
              <AddTransaction />
              <RecurringTransactions compact />
              <BudgetManager transactions={transactions} compact />
              <CategoryAnalysis transactions={filtered} />
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
};

export default Index;
