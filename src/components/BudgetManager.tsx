import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { useBudgets, useSetBudget, useDeleteBudget } from '@/hooks/useBudgets';
import { useCategories, Transaction } from '@/hooks/useTransactions';
import { toast } from 'sonner';
import { Target, Trash2, Plus, AlertTriangle } from 'lucide-react';
import { parseISO } from 'date-fns';

interface BudgetManagerProps {
  transactions: Transaction[];
}

const BudgetManager = ({ transactions }: BudgetManagerProps) => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const { data: budgets = [] } = useBudgets(month, year);
  const { data: categories = [] } = useCategories();
  const setBudget = useSetBudget();
  const deleteBudget = useDeleteBudget();

  const [showForm, setShowForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [budgetAmount, setBudgetAmount] = useState('');

  const expenseCategories = categories.filter(c => !['Salary', 'Freelance', 'Investment'].includes(c.name));

  // Current month expenses by category
  const monthExpenses = transactions
    .filter(t => {
      if (t.type !== 'expense') return false;
      const d = parseISO(t.date);
      return d.getMonth() + 1 === month && d.getFullYear() === year;
    });

  const spentByCategory = new Map<string, number>();
  monthExpenses.forEach(t => {
    const catId = t.category_id ?? '';
    spentByCategory.set(catId, (spentByCategory.get(catId) ?? 0) + Number(t.amount));
  });

  const handleSubmit = () => {
    if (!selectedCategory || !budgetAmount) {
      toast.error('Select a category and enter amount');
      return;
    }
    setBudget.mutate(
      { category_id: selectedCategory, amount: parseFloat(budgetAmount), month, year },
      {
        onSuccess: () => {
          toast.success('Budget limit set!');
          setSelectedCategory('');
          setBudgetAmount('');
          setShowForm(false);
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const categoriesWithBudgets = expenseCategories.filter(c => !budgets.find(b => b.category_id === c.id));

  return (
    <Card className="gradient-card border-border/50 shadow-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-heading text-foreground flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Budget Limits
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowForm(!showForm)}
            className="text-primary hover:bg-primary/10 h-7"
          >
            <Plus className="w-3.5 h-3.5" />
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {new Date(year, month - 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {showForm && (
          <div className="space-y-2 p-3 rounded-lg bg-secondary/30 border border-border/30">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="bg-secondary/50 border-border/50 text-foreground text-sm">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {categoriesWithBudgets.map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              placeholder="Budget amount (₹)"
              value={budgetAmount}
              onChange={(e) => setBudgetAmount(e.target.value)}
              className="bg-secondary/50 border-border/50 text-foreground text-sm"
            />
            <Button
              onClick={handleSubmit}
              disabled={setBudget.isPending}
              size="sm"
              className="w-full gradient-gold text-primary-foreground text-sm"
            >
              {setBudget.isPending ? 'Saving...' : 'Set Budget'}
            </Button>
          </div>
        )}

        {budgets.length === 0 && !showForm && (
          <p className="text-sm text-muted-foreground text-center py-4">No budgets set. Click + to add one.</p>
        )}

        {budgets.map(budget => {
          const cat = categories.find(c => c.id === budget.category_id);
          const spent = spentByCategory.get(budget.category_id) ?? 0;
          const pct = Math.min((spent / Number(budget.amount)) * 100, 100);
          const isOver = spent > Number(budget.amount);

          return (
            <div key={budget.id} className="space-y-1.5 group">
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground/80 flex items-center gap-1.5">
                  {cat?.icon} {cat?.name ?? 'Unknown'}
                  {isOver && <AlertTriangle className="w-3 h-3 text-destructive" />}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium ${isOver ? 'text-destructive' : 'text-foreground'}`}>
                    ₹{spent.toLocaleString('en-IN')} / ₹{Number(budget.amount).toLocaleString('en-IN')}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteBudget.mutate(budget.id, {
                      onSuccess: () => toast.success('Budget removed'),
                    })}
                    className="opacity-0 group-hover:opacity-100 h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
              <Progress
                value={pct}
                className="h-1.5"
                style={{
                  // @ts-ignore
                  '--progress-color': isOver ? 'hsl(0, 72%, 51%)' : pct > 80 ? 'hsl(43, 96%, 56%)' : 'hsl(142, 71%, 45%)',
                }}
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default BudgetManager;
