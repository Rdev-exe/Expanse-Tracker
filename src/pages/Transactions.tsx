import { useMemo, useState } from 'react';
import { parseISO } from 'date-fns';
import AppShell from '@/components/AppShell';
import DateRangeFilter from '@/components/DateRangeFilter';
import TransactionList from '@/components/TransactionList';
import TransactionDialog from '@/components/TransactionDialog';
import ReportDownload from '@/components/ReportDownload';
import { useTransactions } from '@/hooks/useTransactions';
import { computeFinancialSummary, formatINR } from '@/lib/format';
import { Skeleton } from '@/components/ui/skeleton';

const Transactions = () => {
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

  const summary = useMemo(() => computeFinancialSummary(filtered), [filtered]);

  return (
    <AppShell
      title="Transactions"
      subtitle="Search, filter, edit, and export your financial ledger"
      onQuickAdd={() => setAddOpen(true)}
      actions={<ReportDownload transactions={filtered} />}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onStartChange={setStartDate}
          onEndChange={setEndDate}
        />

        <div className="flex items-center gap-4 text-xs sm:text-sm flex-wrap">
          <span className="text-muted-foreground">
            Inflow:{' '}
            <strong className="font-mono-num text-success">{formatINR(summary.totalIncome)}</strong>
          </span>
          <span className="text-muted-foreground">
            Outflow:{' '}
            <strong className="font-mono-num text-destructive">
              {formatINR(summary.totalExpense)}
            </strong>
          </span>
          <span className="text-muted-foreground">
            Net:{' '}
            <strong className="font-mono-num text-foreground">{formatINR(summary.balance)}</strong>
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : (
        <TransactionList transactions={filtered} onAddNew={() => setAddOpen(true)} />
      )}

      <TransactionDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
};

export default Transactions;
