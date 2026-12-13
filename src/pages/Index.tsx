import { useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useTransactions } from '@/hooks/useTransactions';
import DashboardHeader from '@/components/DashboardHeader';
import StatsCards from '@/components/StatsCards';
import AddTransaction from '@/components/AddTransaction';
import ExpenseCharts from '@/components/ExpenseCharts';
import CategoryAnalysis from '@/components/CategoryAnalysis';
import TransactionList from '@/components/TransactionList';
import ReportDownload from '@/components/ReportDownload';
import RecurringTransactions from '@/components/RecurringTransactions';
import DateRangeFilter from '@/components/DateRangeFilter';
import BudgetManager from '@/components/BudgetManager';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui/skeleton';
import { parseISO } from 'date-fns';

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const { data: transactions = [], isLoading } = useTransactions();

  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();

  const filtered = useMemo(() => {
    if (!startDate && !endDate) return transactions;
    return transactions.filter(t => {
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-lg gradient-gold animate-pulse-gold" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      <main className="container mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold font-heading text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Track your finances</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <DateRangeFilter
              startDate={startDate}
              endDate={endDate}
              onStartChange={setStartDate}
              onEndChange={setEndDate}
            />
            <ReportDownload transactions={filtered} />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 bg-secondary/30" />)}
            </div>
            <Skeleton className="h-80 bg-secondary/30" />
          </div>
        ) : (
          <>
            <StatsCards transactions={filtered} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <ExpenseCharts transactions={filtered} />
                <TransactionList transactions={filtered} />
              </div>
              <div className="space-y-6">
                <AddTransaction />
                <RecurringTransactions />
                <BudgetManager transactions={transactions} />
                <CategoryAnalysis transactions={filtered} />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Index;
