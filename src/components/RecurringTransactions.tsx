import { useState } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { Pencil, Play, Plus, Repeat, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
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
import {
  RecurringTransaction,
  useAddRecurringTransaction,
  useDeleteRecurring,
  useProcessRecurring,
  useRecurringTransactions,
  useToggleRecurring,
  useUpdateRecurringTransaction,
} from '@/hooks/useRecurringTransactions';
import { useCategories } from '@/hooks/useTransactions';
import { filterCategoriesByType, formatINR } from '@/lib/format';
import ConfirmDialog from '@/components/ConfirmDialog';

interface RecurringTransactionsProps {
  compact?: boolean;
}

const FREQUENCY_LABELS: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

const RecurringTransactions = ({ compact = false }: RecurringTransactionsProps) => {
  const { data: recurring = [] } = useRecurringTransactions();
  const { data: categories } = useCategories();
  const addRecurring = useAddRecurringTransaction();
  const updateRecurring = useUpdateRecurringTransaction();
  const toggleRecurring = useToggleRecurring();
  const processRecurring = useProcessRecurring();
  const deleteRecurring = useDeleteRecurring();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RecurringTransaction | null>(null);
  const [deletingRule, setDeletingRule] = useState<RecurringTransaction | null>(null);

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState('monthly');
  const [nextDate, setNextDate] = useState(new Date().toISOString().split('T')[0]);

  const filteredCategories = filterCategoriesByType(categories, type);

  const openAddDialog = () => {
    setEditingRule(null);
    setType('expense');
    setAmount('');
    setCategoryId('');
    setDescription('');
    setFrequency('monthly');
    setNextDate(new Date().toISOString().split('T')[0]);
    setDialogOpen(true);
  };

  const openEditDialog = (rule: RecurringTransaction) => {
    setEditingRule(rule);
    setType(rule.type);
    setAmount(String(rule.amount));
    setCategoryId(rule.category_id ?? '');
    setDescription(rule.description ?? '');
    setFrequency(rule.frequency);
    setNextDate(rule.next_date);
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || !categoryId) {
      toast.error('Enter a valid amount and select a category');
      return;
    }

    const payload = {
      type,
      amount: parsedAmount,
      category_id: categoryId,
      description: description.trim(),
      frequency,
      next_date: nextDate,
    };

    if (editingRule) {
      updateRecurring.mutate(
        { id: editingRule.id, ...payload },
        {
          onSuccess: () => {
            toast.success('Recurring rule updated');
            setDialogOpen(false);
          },
          onError: (err) => toast.error(err.message),
        }
      );
    } else {
      addRecurring.mutate(payload, {
        onSuccess: () => {
          toast.success('Recurring rule added');
          setDialogOpen(false);
        },
        onError: (err) => toast.error(err.message),
      });
    }
  };

  const handleLogNow = (item: RecurringTransaction) => {
    processRecurring.mutate(item, {
      onSuccess: () => toast.success('Transaction logged & next date advanced'),
      onError: (err) => toast.error(err.message),
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingRule) return;
    deleteRecurring.mutate(deletingRule.id, {
      onSuccess: () => {
        toast.success('Recurring rule deleted');
        setDeletingRule(null);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const visibleItems = compact ? recurring.slice(0, 4) : recurring;
  const isPending = addRecurring.isPending || updateRecurring.isPending;

  return (
    <>
      <Card className="gradient-card border-border/50 shadow-card">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold font-heading text-foreground flex items-center gap-2">
              <Repeat className="w-4 h-4 text-primary" />
              Recurring Schedule
            </CardTitle>
            <CardDescription className="text-xs">
              {recurring.filter((r) => r.is_active).length} active rules
            </CardDescription>
          </div>
          <div className="flex items-center gap-1.5">
            {compact && (
              <Button variant="ghost" size="sm" asChild className="text-xs h-8">
                <Link to="/recurring">View all</Link>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={openAddDialog} className="h-8 gap-1">
              <Plus className="w-3.5 h-3.5" />
              {!compact && <span>Add Rule</span>}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {visibleItems.length === 0 ? (
            <div className="py-6 text-center space-y-2 border border-dashed border-border rounded-lg">
              <p className="text-sm text-muted-foreground">No recurring entries configured.</p>
              <Button size="sm" variant="outline" onClick={openAddDialog}>
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add Recurring Rule
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleItems.map((item) => {
                const isIncome = item.type === 'income';
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border transition-colors ${
                      item.is_active
                        ? 'bg-secondary/25 border-border/40'
                        : 'bg-secondary/10 border-border/20 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg shrink-0">{item.categories?.icon || '📌'}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-foreground truncate">
                            {item.description || item.categories?.name || 'Recurring item'}
                          </span>
                          <Badge variant="secondary" className="text-[11px] font-normal">
                            {FREQUENCY_LABELS[item.frequency] || item.frequency}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Next: {format(parseISO(item.next_date), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <span
                        className={`text-sm font-semibold font-mono-num ${
                          isIncome ? 'text-success' : 'text-foreground'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatINR(Number(item.amount))}
                      </span>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleLogNow(item)}
                          disabled={processRecurring.isPending}
                          title="Log transaction now & advance next date"
                          aria-label="Log recurring transaction now"
                          className="h-7 w-7 text-primary hover:bg-primary/10"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </Button>
                        <Switch
                          checked={item.is_active}
                          onCheckedChange={(checked) =>
                            toggleRecurring.mutate({ id: item.id, is_active: checked })
                          }
                          aria-label={`Toggle ${item.description || 'recurring rule'}`}
                        />
                        {!compact && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(item)}
                            aria-label="Edit recurring rule"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingRule(item)}
                          aria-label="Delete recurring rule"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {editingRule ? 'Edit Recurring Rule' : 'Add Recurring Rule'}
            </DialogTitle>
            <DialogDescription>
              Schedule repeating income or expenses and log them with one click.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-muted">
              <button
                type="button"
                onClick={() => {
                  setType('expense');
                  setCategoryId('');
                }}
                className={`py-2 rounded-md text-sm font-medium transition-colors ${
                  type === 'expense'
                    ? 'bg-card text-destructive shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('income');
                  setCategoryId('');
                }}
                className={`py-2 rounded-md text-sm font-medium transition-colors ${
                  type === 'income'
                    ? 'bg-card text-success shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Income
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rec-amount">Amount (₹)</Label>
                <Input
                  id="rec-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="font-mono-num"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-frequency">Frequency</Label>
                <Select value={frequency} onValueChange={setFrequency}>
                  <SelectTrigger id="rec-frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rec-category">Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger id="rec-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.icon} {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-next-date">Next Occurrence</Label>
                <Input
                  id="rec-next-date"
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-description">Description</Label>
              <Input
                id="rec-description"
                placeholder="e.g., Apartment rent, Salary, Internet bill"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Saving...' : editingRule ? 'Save Changes' : 'Add Rule'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingRule)}
        onOpenChange={(open) => {
          if (!open) setDeletingRule(null);
        }}
        title="Delete recurring rule?"
        description="This will remove the recurring schedule. Previously logged transactions remain intact."
        onConfirm={handleConfirmDelete}
        isLoading={deleteRecurring.isPending}
      />
    </>
  );
};

export default RecurringTransactions;
