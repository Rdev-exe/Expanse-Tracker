import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAddTransaction, useCategories } from '@/hooks/useTransactions';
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
    if (!amount || !categoryId) {
      toast.error('Please fill all required fields');
      return;
    }

    addTransaction.mutate(
      { type, amount: parseFloat(amount), category_id: categoryId, description, date },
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

  const incomeCategories = categories?.filter(c => ['Salary', 'Freelance', 'Investment'].includes(c.name));
  const expenseCategories = categories?.filter(c => !['Salary', 'Freelance', 'Investment'].includes(c.name));
  const filteredCategories = type === 'income' ? incomeCategories : expenseCategories;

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
          {/* Type toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => { setType('expense'); setCategoryId(''); }}
              className={`py-2 rounded-lg text-sm font-medium transition-all ${
                type === 'expense'
                  ? 'bg-destructive/20 text-destructive border border-destructive/30'
                  : 'bg-secondary/50 text-muted-foreground border border-transparent'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => { setType('income'); setCategoryId(''); }}
              className={`py-2 rounded-lg text-sm font-medium transition-all ${
                type === 'income'
                  ? 'bg-success/20 text-success border border-success/30'
                  : 'bg-secondary/50 text-muted-foreground border border-transparent'
              }`}
            >
              Income
            </button>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Amount</Label>
            <Input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="bg-secondary/50 border-border/50 text-foreground"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="bg-secondary/50 border-border/50 text-foreground">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {filteredCategories?.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Description</Label>
            <Input
              placeholder="What was this for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-secondary/50 border-border/50 text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Date</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-secondary/50 border-border/50 text-foreground"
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
