import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAddTransaction, useCategories } from '@/hooks/useTransactions';
import { filterCategoriesByType } from '@/lib/format';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';

const AddTransaction = () => {
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const { data: categories } = useCategories();
  const addTransaction = useAddTransaction();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0 || !categoryId) {
      toast.error('Please enter a valid amount and select a category');
      return;
    }

    addTransaction.mutate(
      {
        type,
        amount: parsed,
        category_id: categoryId,
        description: description.trim(),
        date,
      },
      {
        onSuccess: () => {
          toast.success(`${type === 'income' ? 'Income' : 'Expense'} added!`);
          setAmount('');
          setDescription('');
          setCategoryId('');
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const filteredCategories = filterCategoriesByType(categories, type);

  return (
    <Card className="gradient-card border-border/50 shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-heading text-foreground flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" />
          Add Transaction
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setCategoryId('');
              }}
              className={`py-2 rounded-lg text-sm font-medium transition-all ${
                type === 'expense'
                  ? 'bg-destructive/20 text-destructive border border-destructive/30'
                  : 'bg-secondary/50 text-muted-foreground border border-transparent hover:text-foreground'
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
              className={`py-2 rounded-lg text-sm font-medium transition-all ${
                type === 'income'
                  ? 'bg-success/20 text-success border border-success/30'
                  : 'bg-secondary/50 text-muted-foreground border border-transparent hover:text-foreground'
              }`}
            >
              Income
            </button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-amount" className="text-xs text-muted-foreground">
              Amount (₹)
            </Label>
            <Input
              id="quick-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="bg-secondary/50 border-border/50 text-foreground tabular-nums"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-category" className="text-xs text-muted-foreground">
              Category
            </Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="quick-category" className="bg-secondary/50 border-border/50 text-foreground">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {filteredCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-description" className="text-xs text-muted-foreground">
              Description
            </Label>
            <Input
              id="quick-description"
              placeholder="What was this for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-secondary/50 border-border/50 text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-date" className="text-xs text-muted-foreground">
              Date
            </Label>
            <Input
              id="quick-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-secondary/50 border-border/50 text-foreground"
              required
            />
          </div>

          <Button
            type="submit"
            disabled={addTransaction.isPending}
            className="w-full gradient-gold text-primary-foreground font-semibold hover:opacity-90 shadow-gold"
          >
            {addTransaction.isPending ? 'Adding...' : 'Add Transaction'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default AddTransaction;
