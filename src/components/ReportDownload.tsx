import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { Transaction } from '@/hooks/useTransactions';
import { formatPDFCurrency } from '@/lib/format';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ReportDownloadProps {
  transactions: Transaction[];
  label?: string;
}

type JsPDFWithAutoTable = jsPDF & {
  lastAutoTable?: { finalY: number };
};

const ReportDownload = ({ transactions, label = 'Export PDF' }: ReportDownloadProps) => {
  const downloadPDF = () => {
    if (transactions.length === 0) {
      toast.error('No transactions to export');
      return;
    }

    const doc = new jsPDF() as JsPDFWithAutoTable;
    const today = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    // Header
    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42);
    doc.text('LedgerFlow Financial Report', 14, 22);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on ${today} • ${transactions.length} transactions`, 14, 29);

    // Summary
    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + Number(t.amount), 0);
    const expense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount), 0);
    const balance = income - expense;

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Executive Summary', 14, 41);

    autoTable(doc, {
      startY: 45,
      head: [['Metric', 'Amount']],
      body: [
        ['Total Income', formatPDFCurrency(income)],
        ['Total Expenses', formatPDFCurrency(expense)],
        ['Net Balance', formatPDFCurrency(balance)],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
      styles: { fontSize: 10 },
      margin: { left: 14 },
    });

    // Category breakdown
    const expensesByCategory = new Map<string, number>();
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const cat = t.categories?.name ?? 'Other';
        expensesByCategory.set(cat, (expensesByCategory.get(cat) ?? 0) + Number(t.amount));
      });

    if (expensesByCategory.size > 0 && expense > 0) {
      const catY = doc.lastAutoTable?.finalY ?? 80;
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('Expense Breakdown by Category', 14, catY + 12);

      autoTable(doc, {
        startY: catY + 16,
        head: [['Category', 'Amount', '% of Total']],
        body: Array.from(expensesByCategory.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([name, total]) => [
            name,
            formatPDFCurrency(total),
            `${((total / expense) * 100).toFixed(1)}%`,
          ]),
        theme: 'grid',
        headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
        styles: { fontSize: 10 },
        margin: { left: 14 },
      });
    }

    // Transactions table
    const txY = doc.lastAutoTable?.finalY ?? 120;
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Transaction Ledger', 14, txY + 12);

    autoTable(doc, {
      startY: txY + 16,
      head: [['Date', 'Type', 'Category', 'Description', 'Amount']],
      body: transactions.map((tx) => [
        tx.date,
        tx.type.charAt(0).toUpperCase() + tx.type.slice(1),
        tx.categories?.name ?? 'Other',
        tx.description || '-',
        formatPDFCurrency(Number(tx.amount)),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
      styles: { fontSize: 9 },
      margin: { left: 14 },
    });

    doc.save(`ledgerflow-report-${new Date().toISOString().split('T')[0]}.pdf`);
    toast.success('PDF report downloaded');
  };

  return (
    <Button
      onClick={downloadPDF}
      variant="outline"
      size="sm"
      className="border-primary/30 text-primary hover:bg-primary/10 hover:text-primary gap-1.5"
    >
      <Download className="w-4 h-4" />
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
};

export default ReportDownload;
