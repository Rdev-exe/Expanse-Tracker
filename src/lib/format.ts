import { addDays, addMonths, addWeeks, addYears, format, parseISO } from 'date-fns';
import type { Category, Transaction } from '@/hooks/useTransactions';
import type { Budget } from '@/hooks/useBudgets';

export const INCOME_CATEGORY_NAMES = ['Salary', 'Freelance', 'Investment', 'Bonus', 'Refund', 'Gift'];

export function isIncomeCategory(name: string): boolean {
  return INCOME_CATEGORY_NAMES.some((item) => item.toLowerCase() === name.toLowerCase());
}

export function filterCategoriesByType(
  categories: Category[] | undefined,
  type: 'income' | 'expense'
): Category[] {
  if (!categories) return [];
  if (type === 'income') {
    const incomeMatches = categories.filter((c) => isIncomeCategory(c.name));
    return incomeMatches.length > 0 ? incomeMatches : categories;
  }
  const expenseMatches = categories.filter((c) => !isIncomeCategory(c.name));
  return expenseMatches.length > 0 ? expenseMatches : categories;
}

export function formatINR(amount: number, showDecimals = true): string {
  const value = Number.isFinite(amount) ? amount : 0;
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  })}`;
}

export function formatINRCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)}Cr`;
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(2)}L`;
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
  return `${sign}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

/**
 * jsPDF's built-in Helvetica font does not include the Unicode Rupee glyph (₹),
 * so PDF exports use ASCII-safe "INR " formatting.
 */
export function formatPDFCurrency(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  const sign = value < 0 ? '-' : '';
  return `${sign}INR ${Math.abs(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function computeNextRecurrenceDate(currentDateStr: string, frequency: string): string {
  const base = parseISO(currentDateStr);
  let next: Date;
  switch (frequency) {
    case 'daily':
      next = addDays(base, 1);
      break;
    case 'weekly':
      next = addWeeks(base, 1);
      break;
    case 'yearly':
      next = addYears(base, 1);
      break;
    case 'monthly':
    default:
      next = addMonths(base, 1);
      break;
  }
  return format(next, 'yyyy-MM-dd');
}

export interface FinancialSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlySavings: number;
  savingsRate: number;
  totalBudget: number;
  budgetSpent: number;
  budgetUtilization: number;
}

export function computeFinancialSummary(
  transactions: Transaction[],
  budgets: Budget[] = [],
  referenceDate: Date = new Date()
): FinancialSummary {
  const refMonth = referenceDate.getMonth();
  const refYear = referenceDate.getFullYear();

  let totalIncome = 0;
  let totalExpense = 0;
  let monthlyIncome = 0;
  let monthlyExpense = 0;
  const monthlyExpenseByCat = new Map<string, number>();

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    const d = parseISO(tx.date);
    const inCurrentMonth = d.getMonth() === refMonth && d.getFullYear() === refYear;

    if (tx.type === 'income') {
      totalIncome += amt;
      if (inCurrentMonth) monthlyIncome += amt;
    } else {
      totalExpense += amt;
      if (inCurrentMonth) {
        monthlyExpense += amt;
        if (tx.category_id) {
          monthlyExpenseByCat.set(
            tx.category_id,
            (monthlyExpenseByCat.get(tx.category_id) ?? 0) + amt
          );
        }
      }
    }
  }

  const balance = totalIncome - totalExpense;
  const monthlySavings = monthlyIncome - monthlyExpense;
  const savingsRate = monthlyIncome > 0 ? (monthlySavings / monthlyIncome) * 100 : 0;

  const totalBudget = budgets.reduce((sum, b) => sum + Number(b.amount || 0), 0);
  const budgetSpent = budgets.reduce(
    (sum, b) => sum + (monthlyExpenseByCat.get(b.category_id) ?? 0),
    0
  );
  const budgetUtilization = totalBudget > 0 ? (budgetSpent / totalBudget) * 100 : 0;

  return {
    totalIncome,
    totalExpense,
    balance,
    monthlyIncome,
    monthlyExpense,
    monthlySavings,
    savingsRate,
    totalBudget,
    budgetSpent,
    budgetUtilization,
  };
}
