import { useMemo, useState } from 'react';
import { parseISO } from 'date-fns';
import { toast } from 'sonner';
import { FileSpreadsheet } from 'lucide-react';
import AppShell from '@/components/AppShell';
import DateRangeFilter from '@/components/DateRangeFilter';
import ReportDownload from '@/components/ReportDownload';
import TransactionDialog from '@/components/TransactionDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTransactions } from '@/hooks/useTransactions';
import { computeFinancialSummary, formatINR } from '@/lib/format';

const Reports = () => {
  const { data: transactions = [] } = useTransactions();
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      const d = parseISO(t.date);
      if (startDate && d < startDate) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (d > end) return false;
      }
      return true;
    });
  }, [transactions, startDate, endDate, typeFilter]);

  const summary = useMemo(() => computeFinancialSummary(filtered), [filtered]);

  const categoryRows = useMemo(() => {
    const map = new Map<string, { name: string; type: string; total: number; count: number }>();
    filtered.forEach((t) => {
      const cat = t.categories?.name ?? 'Other';
      const key = `${t.type}:${cat}`;
      const existing = map.get(key);
      if (existing) {
        existing.total += Number(t.amount);
        existing.count += 1;
      } else {
        map.set(key, { name: cat, type: t.type, total: Number(t.amount), count: 1 });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filtered]);

  const downloadCSV = () => {
    if (filtered.length === 0) {
      toast.error('No transactions to export');
      return;
    }
    const headers = ['Date', 'Type', 'Category', 'Description', 'Amount'];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = filtered.map((tx) =>
      [
        tx.date,
        tx.type,
        tx.categories?.name ?? 'Other',
        tx.description ?? '',
        String(tx.amount),
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledgerflow-transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported');
  };

  return (
    <AppShell
      title="Financial Reports"
      subtitle="Generate and download PDF or CSV statements for any date range"
      onQuickAdd={() => setAddOpen(true)}
    >
      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold font-heading">Report Filters</CardTitle>
          <CardDescription className="text-xs">
            Select a date range and transaction type before exporting
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <DateRangeFilter
              startDate={startDate}
              endDate={endDate}
              onStartChange={setStartDate}
              onEndChange={setEndDate}
            />
            <Tabs value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
              <TabsList className="h-9">
                <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
                <TabsTrigger value="expense" className="text-xs">Expenses</TabsTrigger>
                <TabsTrigger value="income" className="text-xs">Income</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={downloadCSV} className="gap-1.5">
              <FileSpreadsheet className="w-4 h-4" />
              Export CSV
            </Button>
            <ReportDownload transactions={filtered} label="Download PDF Report" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="gradient-card border-border/50 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Income Summary
            </p>
            <p className="text-2xl font-bold font-heading font-mono-num text-success mt-2">
              {formatINR(summary.totalIncome)}
            </p>
          </CardContent>
        </Card>
        <Card className="gradient-card border-border/50 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Expense Summary
            </p>
            <p className="text-2xl font-bold font-heading font-mono-num text-destructive mt-2">
              {formatINR(summary.totalExpense)}
            </p>
          </CardContent>
        </Card>
        <Card className="gradient-card border-border/50 shadow-card">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Net Position ({filtered.length} entries)
            </p>
            <p className="text-2xl font-bold font-heading font-mono-num mt-2">
              {formatINR(summary.balance)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold font-heading">Category Summary</CardTitle>
        </CardHeader>
        <CardContent>
          {categoryRows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No transactions match the current report filters.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
              {categoryRows.map((row) => (
                <div
                  key={`${row.type}-${row.name}`}
                  className="flex items-center justify-between px-4 py-3 text-sm bg-card"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{row.name}</span>
                    <span className="text-xs text-muted-foreground capitalize">
                      ({row.type} • {row.count})
                    </span>
                  </div>
                  <span
                    className={`font-mono-num font-semibold ${
                      row.type === 'income' ? 'text-success' : 'text-foreground'
                    }`}
                  >
                    {formatINR(row.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <TransactionDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
};

export default Reports;
