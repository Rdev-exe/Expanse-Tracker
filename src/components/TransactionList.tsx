import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Transaction, useCategories, useDeleteTransaction } from '@/hooks/useTransactions';
import { formatINR } from '@/lib/format';
import TransactionDialog from '@/components/TransactionDialog';
import ConfirmDialog from '@/components/ConfirmDialog';

interface TransactionListProps {
  transactions: Transaction[];
  compact?: boolean;
  onAddNew?: () => void;
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

const TransactionList = ({ transactions, compact = false, onAddNew }: TransactionListProps) => {
  const { data: categories = [] } = useCategories();
  const deleteTx = useDeleteTransaction();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  const visibleTransactions = useMemo(() => {
    let list = [...transactions];

    if (!compact) {
      if (typeFilter !== 'all') {
        list = list.filter((t) => t.type === typeFilter);
      }
      if (categoryFilter !== 'all') {
        list = list.filter((t) => t.category_id === categoryFilter);
      }
      const q = search.trim().toLowerCase();
      if (q) {
        list = list.filter(
          (t) =>
            (t.description ?? '').toLowerCase().includes(q) ||
            (t.categories?.name ?? '').toLowerCase().includes(q)
        );
      }
      list.sort((a, b) => {
        switch (sortBy) {
          case 'date-asc':
            return a.date.localeCompare(b.date);
          case 'amount-desc':
            return Number(b.amount) - Number(a.amount);
          case 'amount-asc':
            return Number(a.amount) - Number(b.amount);
          case 'date-desc':
          default:
            return b.date.localeCompare(a.date);
        }
      });
    }

    return compact ? list.slice(0, 12) : list;
  }, [transactions, compact, typeFilter, categoryFilter, search, sortBy]);

  const handleConfirmDelete = () => {
    if (!deletingTx) return;
    deleteTx.mutate(deletingTx.id, {
      onSuccess: () => {
        toast.success('Transaction deleted');
        setDeletingTx(null);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <>
      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base font-heading text-foreground">
            {compact ? 'Recent Transactions' : 'All Transactions'}
          </CardTitle>
          {compact ? (
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="text-xs text-primary hover:bg-primary/10 h-7"
            >
              <Link to="/transactions">View all</Link>
            </Button>
          ) : (
            onAddNew && (
              <Button
                size="sm"
                onClick={onAddNew}
                className="gradient-gold text-primary-foreground font-semibold hover:opacity-90 shadow-gold gap-1.5 h-8"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Transaction
              </Button>
            )
          )}
        </CardHeader>

        <CardContent className="space-y-3">
          {!compact && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search description or category..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9 text-sm bg-secondary/50 border-border/50"
                  aria-label="Search transactions"
                />
              </div>

              <Select
                value={typeFilter}
                onValueChange={(v) => setTypeFilter(v as 'all' | 'income' | 'expense')}
              >
                <SelectTrigger className="h-9 text-sm bg-secondary/50 border-border/50" aria-label="Filter by type">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border">
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="expense">Expenses only</SelectItem>
                  <SelectItem value="income">Income only</SelectItem>
                </SelectContent>
              </Select>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-9 text-sm bg-secondary/50 border-border/50" aria-label="Filter by category">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border">
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                <SelectTrigger className="h-9 text-sm bg-secondary/50 border-border/50" aria-label="Sort transactions">
                  <ArrowUpDown className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border">
                  <SelectItem value="date-desc">Newest first</SelectItem>
                  <SelectItem value="date-asc">Oldest first</SelectItem>
                  <SelectItem value="amount-desc">Highest amount</SelectItem>
                  <SelectItem value="amount-asc">Lowest amount</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className={compact ? 'space-y-2 max-h-[420px] overflow-y-auto pr-1' : 'space-y-2'}>
            {visibleTransactions.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                {transactions.length === 0
                  ? 'No transactions yet. Add one to get started!'
                  : 'No transactions match your current filters.'}
              </p>
            )}

            {visibleTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-2 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      tx.type === 'income' ? 'bg-success/10' : 'bg-destructive/10'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowUpRight className="w-4 h-4 text-success" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 text-destructive" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-foreground font-medium truncate">
                      {tx.categories?.icon} {tx.description || tx.categories?.name || 'Transaction'}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {format(parseISO(tx.date), 'MMM d, yyyy')}
                      {tx.categories?.name ? ` • ${tx.categories.name}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-sm font-semibold tabular-nums ${
                      tx.type === 'income' ? 'text-success' : 'text-destructive'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatINR(Number(tx.amount))}
                  </span>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingTx(tx)}
                    aria-label="Edit transaction"
                    className="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity text-muted-foreground hover:text-primary h-7 w-7 p-0"
                  >
                    <Pencil className="w-3 h-3" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeletingTx(tx)}
                    aria-label="Delete transaction"
                    className="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity text-muted-foreground hover:text-destructive h-7 w-7 p-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <TransactionDialog
        open={Boolean(editingTx)}
        onOpenChange={(open) => {
          if (!open) setEditingTx(null);
        }}
        transaction={editingTx}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onOpenChange={(open) => {
          if (!open) setDeletingTx(null);
        }}
        title="Delete transaction?"
        description={`This will permanently remove "${
          deletingTx?.description || deletingTx?.categories?.name || 'this transaction'
        }" (${deletingTx ? formatINR(Number(deletingTx.amount)) : ''}).`}
        onConfirm={handleConfirmDelete}
        isLoading={deleteTx.isPending}
      />
    </>
  );
};

export default TransactionList;
