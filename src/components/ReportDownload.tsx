import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { Transaction } from '@/hooks/useTransactions';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ReportDownloadProps {
  transactions: Transaction[];
}

const ReportDownload = ({ transactions }: ReportDownloadProps) => {
  const downloadPDF = () => {
    if (transactions.length === 0) {
      toast.error('No transactions to export');
      return;
    }

    const doc = new jsPDF();
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    // Header
    doc.setFontSize(22);
    doc.setTextColor(40, 40, 40);
    doc.text('ExpenseTracker Report', 14, 22);
    doc.setFontSize(10);
    doc.setTextColor(120, 120, 120);
    doc.text(`Generated on ${today}`, 14, 30);

    // Summary
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    const balance = income - expense;

    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);
    doc.text('Summary', 14, 42);

    autoTable(doc, {
      startY: 46,
      head: [['Metric', 'Amount']],
      body: [
        ['Total Income', `₹${income.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
        ['Total Expenses', `₹${expense.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
        ['Net Balance', `₹${balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [43, 43, 43], textColor: [230, 190, 70] },
      styles: { fontSize: 10 },
      margin: { left: 14 },
    });

    // Category breakdown
    const expensesByCategory = new Map<string, number>();
    transactions.filter(t => t.type === 'expense').forEach(t => {
      const cat = t.categories?.name ?? 'Other';
      expensesByCategory.set(cat, (expensesByCategory.get(cat) ?? 0) + Number(t.amount));
    });

    if (expensesByCategory.size > 0) {
      const catY = (doc as any).lastAutoTable?.finalY ?? 80;
      doc.setFontSize(12);
      doc.text('Expense Categories', 14, catY + 10);

      autoTable(doc, {
        startY: catY + 14,
        head: [['Category', 'Amount', '% of Total']],
        body: Array.from(expensesByCategory.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([name, total]) => [
            name,
            `₹${total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
            `${((total / expense) * 100).toFixed(1)}%`,
          ]),
        theme: 'grid',
        headStyles: { fillColor: [43, 43, 43], textColor: [230, 190, 70] },
        styles: { fontSize: 10 },
        margin: { left: 14 },
      });
    }

    // Transactions table
    const txY = (doc as any).lastAutoTable?.finalY ?? 120;
    doc.setFontSize(12);
    doc.text('All Transactions', 14, txY + 10);

    autoTable(doc, {
      startY: txY + 14,
      head: [['Date', 'Type', 'Category', 'Description', 'Amount']],
      body: transactions.map(tx => [
        tx.date,
        tx.type.charAt(0).toUpperCase() + tx.type.slice(1),
        tx.categories?.name ?? 'Other',
        tx.description ?? '-',
        `₹${Number(tx.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [43, 43, 43], textColor: [230, 190, 70] },
      styles: { fontSize: 9 },
      margin: { left: 14 },
    });

    doc.save(`expense-report-${new Date().toISOString().split('T')[0]}.pdf`);
    toast.success('PDF report downloaded!');
  };

  return (
    <Button
      onClick={downloadPDF}
      variant="outline"
      className="border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
    >
      <Download className="w-4 h-4 mr-2" />
      Download PDF
    </Button>
  );
};

export default ReportDownload;
