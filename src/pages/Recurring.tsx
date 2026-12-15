import { useMemo, useState } from 'react';
import AppShell from '@/components/AppShell';
import RecurringTransactions from '@/components/RecurringTransactions';
import TransactionDialog from '@/components/TransactionDialog';
import { Card, CardContent } from '@/components/ui/card';
import { useRecurringTransactions } from '@/hooks/useRecurringTransactions';
import { formatINR } from '@/lib/format';

const Recurring = () => {
  const { data: recurring = [] } = useRecurringTransactions();
  const [addOpen, setAddOpen] = useState(false);

  const stats = useMemo(() => {
    const active = recurring.filter((r) => r.is_active);
    const monthlyEquivalent = active.reduce((sum, r) => {
      const amt = Number(r.amount);
      const mult =
        r.frequency === 'daily'
          ? 30
          : r.frequency === 'weekly'
          ? 4.33
          : r.frequency === 'yearly'
          ? 1 / 12
          : 1;
      return sum + (r.type === 'income' ? amt * mult : -amt * mult);
    }, 0);
    return {
      total: recurring.length,
      activeCount: active.length,
      monthlyEquivalent,
    };
  }, [recurring]);

  return (
    <AppShell
      title="Recurring Transactions"
      subtitle="Automate repeating bills, subscriptions, and salary inflows"
      onQuickAdd={() => setAddOpen(true)}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="gradient-card border-border/50 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Active Rules
            </p>
            <p className="text-2xl font-bold font-heading font-mono-num mt-2">
              {stats.activeCount}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Out of {stats.total} total schedules
            </p>
          </CardContent>
        </Card>

        <Card className="surface-card sm:col-span-2">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Estimated Monthly Net Impact
            </p>
            <p
              className={`text-2xl font-bold font-heading font-mono-num mt-2 ${
                stats.monthlyEquivalent >= 0 ? 'text-success' : 'text-destructive'
              }`}
            >
              {stats.monthlyEquivalent >= 0 ? '+' : '-'}
              {formatINR(Math.abs(stats.monthlyEquivalent))}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Normalized monthly impact across all active recurring rules
            </p>
          </CardContent>
        </Card>
      </div>

      <RecurringTransactions />

      <TransactionDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
};

export default Recurring;
