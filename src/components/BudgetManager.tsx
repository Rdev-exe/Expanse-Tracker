import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { parseISO } from 'date-fns';
import { toast } from 'sonner';
import { AlertTriangle, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Budget, useBudgets, useDeleteBudget, useSetBudget } from '@/hooks/useBudgets';
import { Transaction, useCategories } from '@/hooks/useTransactions';
import { filterCategoriesByType, formatINR } from '@/lib/format';
import ConfirmDialog from '@/components/ConfirmDialog';

interface BudgetManagerProps {
  transactions: Transaction[];
  compact?: boolean;
  month?: number;
  year?: number;
}

const BudgetManager = ({
  transactions,
  compact = false,
  month: propMonth,
  year: propYear,
}: BudgetManagerProps) => {
  const now = new Date();
  const month = propMonth ?? now.getMonth() + 1;
  const year = propYear ?? now.getFullYear();

  const { data: budgets = [] } = useBudgets(month, year);
  const { data: categories = [] } = useCategories();
  const setBudget = useSetBudget();
  const deleteBudget = useDeleteBudget();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [budgetAmount, setBudgetAmount] = useState('');
  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null);

  const expenseCategories = useMemo(
    () => filterCategoriesByType(categories, 'expense'),
    [categories]
  );

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach((t) => {
      if (t.type !== 'expense' || !t.category_id) return;
      const d = parseISO(t.date);
      if (d.getMonth() + 1 === month && d.getFullYear() === year) {
        map.set(t.category_id, (map.get(t.category_id) ?? 0) + Number(t.amount));
      }
    });
    return map;
  }, [transactions, month, year]);

  const availableCategories = useMemo(() => {
    if (editingBudget) return expenseCategories;
    return expenseCategories.filter((c) => !budgets.some((b) => b.category_id === c.id));
  }, [expenseCategories, budgets, editingBudget]);

  const openAddDialog = () => {
    setEditingBudget(null);
    setSelectedCategory('');
    setBudgetAmount('');
    setDialogOpen(true);
  };

  const openEditDialog = (budget: Budget) => {
    setEditingBudget(budget);
    setSelectedCategory(budget.category_id);
    setBudgetAmount(String(budget.amount));
    setDialogOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(budgetAmount);
    if (!selectedCategory || !Number.isFinite(parsed) || parsed <= 0) {
      toast.error('Select a category and enter a valid budget amount');
      return;
    }

    setBudget.mutate(
      { category_id: selectedCategory, amount: parsed, month, year },
      {
        onSuccess: () => {
          toast.success(editingBudget ? 'Budget updated' : 'Budget limit set');
          setDialogOpen(false);
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleConfirmDelete = () => {
    if (!deletingBudget) return;
    deleteBudget.mutate(deletingBudget.id, {
      onSuccess: () => {
        toast.success('Budget removed');
        setDeletingBudget(null);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const monthLabel = new Date(year, month - 1).toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const visibleBudgets = compact ? budgets.slice(0, 4) : budgets;

  return (
    <>
      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold font-heading text-foreground flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              Monthly Budgets
            </CardTitle>
            <CardDescription className="text-xs">{monthLabel}</CardDescription>
          </div>
          <div className="flex items-center gap-1.5">
            {compact && (
              <Button variant="ghost" size="sm" asChild className="text-xs h-8">
                <Link to="/budgets">Manage</Link>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={openAddDialog}
              disabled={!editingBudget && availableCategories.length === 0}
              className="h-8 gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              {!compact && <span>Set Budget</span>}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {visibleBudgets.length === 0 ? (
            <div className="py-6 text-center space-y-2 border border-dashed border-border rounded-lg">
              <p className="text-sm text-muted-foreground">No budgets configured for {monthLabel}.</p>
              <Button size="sm" variant="outline" onClick={openAddDialog}>
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add Budget Limit
              </Button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {visibleBudgets.map((budget) => {
                const cat = categories.find((c) => c.id === budget.category_id);
                const limit = Number(budget.amount);
                const spent = spentByCategory.get(budget.category_id) ?? 0;
                const rawPct = limit > 0 ? (spent / limit) * 100 : 0;
                const pct = Math.min(rawPct, 100);
                const isOver = spent > limit;
                const isWarning = !isOver && rawPct >= 80;
                const remaining = limit - spent;

                const indicatorClass = isOver
                  ? 'bg-destructive'
                  : isWarning
                  ? 'bg-warning'
                  : 'bg-success';

                return (
                  <div
                    key={budget.id}
                    className="p-3 rounded-lg border border-border/30 bg-secondary/20 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base">{cat?.icon || '📌'}</span>
                        <span className="text-sm font-medium text-foreground truncate">
                          {cat?.name ?? 'Category'}
                        </span>
                        {isOver && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-destructive bg-destructive/10 px-1.5 py-0.5 rounded">
                            <AlertTriangle className="w-3 h-3" />
                            Over
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(budget)}
                          aria-label={`Edit ${cat?.name ?? ''} budget`}
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingBudget(budget)}
                          aria-label={`Delete ${cat?.name ?? ''} budget`}
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    <Progress value={pct} className="h-2" indicatorClassName={indicatorClass} />

                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-mono-num">
                        {formatINR(spent, false)} / {formatINR(limit, false)}
                      </span>
                      <span
                        className={`font-mono-num font-medium ${
                          isOver ? 'text-destructive' : 'text-foreground'
                        }`}
                      >
                        {isOver
                          ? `${formatINR(Math.abs(remaining), false)} over`
                          : `${formatINR(remaining, false)} left (${rawPct.toFixed(0)}%)`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editingBudget ? 'Edit Budget Limit' : 'Set Budget Limit'}
            </DialogTitle>
            <DialogDescription>
              Monthly spending limit for {monthLabel}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="budget-category">Category</Label>
              <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
                disabled={Boolean(editingBudget)}
              >
                <SelectTrigger id="budget-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {availableCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.icon} {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget-amount">Monthly Limit (₹)</Label>
              <Input
                id="budget-amount"
                type="number"
                step="0.01"
                min="1"
                placeholder="e.g., 5000"
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                className="font-mono-num"
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={setBudget.isPending}>
                {setBudget.isPending ? 'Saving...' : 'Save Budget'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingBudget)}
        onOpenChange={(open) => {
          if (!open) setDeletingBudget(null);
        }}
        title="Remove budget limit?"
        description="This will remove the monthly spending limit for this category. Your transactions will not be affected."
        onConfirm={handleConfirmDelete}
        isLoading={deleteBudget.isPending}
      />
    </>
  );
};

export default BudgetManager;
