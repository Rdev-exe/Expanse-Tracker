import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  useRecurringTransactions,
  useAddRecurringTransaction,
  useToggleRecurring,
  useDeleteRecurring,
} from '@/hooks/useRecurringTransactions';
import { useCategories } from '@/hooks/useTransactions';
import { toast } from 'sonner';
import { RepeatIcon, Trash2, Plus, ChevronDown, ChevronUp } from 'lucide-react';

const RecurringTransactions = () => {
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState('monthly');
  const [nextDate, setNextDate] = useState(new Date().toISOString().split('T')[0]);

  const { data: recurring = [] } = useRecurringTransactions();
  const { data: categories } = useCategories();
  const addRecurring = useAddRecurringTransaction();
  const toggleRecurring = useToggleRecurring();
  const deleteRecurring = useDeleteRecurring();

  const incomeCategories = categories?.filter(c => ['Salary', 'Freelance', 'Investment'].includes(c.name));
  const expenseCategories = categories?.filter(c => !['Salary', 'Freelance', 'Investment'].includes(c.name));
  const filteredCategories = type === 'income' ? incomeCategories : expenseCategories;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !categoryId) {
      toast.error('Please fill all required fields');
      return;
    }
    addRecurring.mutate(
      { type, amount: parseFloat(amount), category_id: categoryId, description, frequency, next_date: nextDate },
      {
        onSuccess: () => {
          toast.success('Recurring transaction added!');
          setAmount('');
          setDescription('');
          setCategoryId('');
          setShowForm(false);
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const frequencyLabel = (f: string) => {
    const map: Record<string, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };
    return map[f] || f;
  };

  return (
    <Card className="gradient-card border-border/50 shadow-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-heading text-foreground flex items-center gap-2">
            <RepeatIcon className="w-4 h-4 text-primary" />
            Recurring
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowForm(!showForm)}
            className="text-muted-foreground hover:text-foreground"
          >
            {showForm ? <ChevronUp className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-3 p-3 rounded-lg bg-secondary/30 border border-border/30">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setType('expense'); setCategoryId(''); }}
                className={`py-1.5 rounded-lg text-xs font-medium transition-all ${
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
                className={`py-1.5 rounded-lg text-xs font-medium transition-all ${
                  type === 'income'
                    ? 'bg-success/20 text-success border border-success/30'
                    : 'bg-secondary/50 text-muted-foreground border border-transparent'
                }`}
              >
                Income
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Amount</Label>
                <Input type="number" step="0.01" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} className="bg-secondary/50 border-border/50 text-foreground text-sm h-8" required />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Frequency</Label>
                <Select value={frequency} onValueChange={setFrequency}>
                  <SelectTrigger className="bg-secondary/50 border-border/50 text-foreground text-sm h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="bg-secondary/50 border-border/50 text-foreground text-sm h-8">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border">
                  {filteredCategories?.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.icon} {cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Description</Label>
                <Input placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} className="bg-secondary/50 border-border/50 text-foreground text-sm h-8" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Start Date</Label>
                <Input type="date" value={nextDate} onChange={e => setNextDate(e.target.value)} className="bg-secondary/50 border-border/50 text-foreground text-sm h-8" />
              </div>
            </div>

            <Button type="submit" disabled={addRecurring.isPending} className="w-full gradient-gold text-primary-foreground font-semibold hover:opacity-90 shadow-gold text-sm h-8">
              {addRecurring.isPending ? 'Adding...' : 'Add Recurring'}
            </Button>
          </form>
        )}

        {recurring.length === 0 && !showForm && (
          <p className="text-xs text-muted-foreground text-center py-2">No recurring transactions yet</p>
        )}

        <div className="space-y-2 max-h-60 overflow-y-auto">
          {recurring.map(r => (
            <div key={r.id} className={`flex items-center justify-between p-2.5 rounded-lg border transition-all ${r.is_active ? 'bg-secondary/20 border-border/30' : 'bg-secondary/10 border-border/20 opacity-60'}`}>
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="text-sm">{r.categories?.icon || '📌'}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-foreground truncate">{r.description || r.categories?.name || 'Unnamed'}</span>
                    <Badge variant="outline" className="text-[10px] px-1 py-0 border-border/50">{frequencyLabel(r.frequency)}</Badge>
                  </div>
                  <span className={`text-xs font-semibold ${r.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                    {r.type === 'income' ? '+' : '-'}₹{Number(r.amount).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Switch
                  checked={r.is_active}
                  onCheckedChange={(checked) => toggleRecurring.mutate({ id: r.id, is_active: checked })}
                  className="scale-75"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteRecurring.mutate(r.id, { onSuccess: () => toast.success('Deleted!') })}
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default RecurringTransactions;
