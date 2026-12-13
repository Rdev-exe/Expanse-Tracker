import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Transaction, useDeleteTransaction } from '@/hooks/useTransactions';
import { Trash2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';

interface TransactionListProps {
  transactions: Transaction[];
}

const TransactionList = ({ transactions }: TransactionListProps) => {
  const deleteTx = useDeleteTransaction();

  const handleDelete = (id: string) => {
    deleteTx.mutate(id, {
      onSuccess: () => toast.success('Transaction deleted'),
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <Card className="gradient-card border-border/50 shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-heading text-foreground">Recent Transactions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 max-h-[400px] overflow-y-auto">
        {transactions.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No transactions yet. Add one to get started!</p>
        )}
        {transactions.slice(0, 20).map(tx => (
          <div
            key={tx.id}
            className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                tx.type === 'income' ? 'bg-success/10' : 'bg-destructive/10'
              }`}>
                {tx.type === 'income' ? (
                  <ArrowUpRight className="w-4 h-4 text-success" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 text-destructive" />
                )}
              </div>
              <div>
                <p className="text-sm text-foreground font-medium">
                  {tx.categories?.icon} {tx.description || tx.categories?.name || 'Transaction'}
                </p>
                <p className="text-[11px] text-muted-foreground">{format(parseISO(tx.date), 'MMM d, yyyy')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                {tx.type === 'income' ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(tx.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive h-7 w-7 p-0"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default TransactionList;
