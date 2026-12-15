import { describe, expect, it } from 'vitest';
import {
  computeFinancialSummary,
  computeNextRecurrenceDate,
  filterCategoriesByType,
  formatINR,
  formatINRCompact,
  formatPDFCurrency,
  isIncomeCategory,
} from '@/lib/format';
import type { Category, Transaction } from '@/hooks/useTransactions';
import type { Budget } from '@/hooks/useBudgets';

describe('format utilities', () => {
  it('formats INR currency with Indian grouping', () => {
    expect(formatINR(125000)).toBe('₹1,25,000.00');
    expect(formatINR(500, false)).toBe('₹500');
  });

  it('formats compact INR values', () => {
    expect(formatINRCompact(1500)).toBe('₹1.5k');
    expect(formatINRCompact(250000)).toBe('₹2.50L');
    expect(formatINRCompact(15000000)).toBe('₹1.50Cr');
  });

  it('formats PDF-safe ASCII currency', () => {
    expect(formatPDFCurrency(1234.5)).toBe('INR 1,234.50');
    expect(formatPDFCurrency(-500)).toBe('-INR 500.00');
  });

  it('classifies income and expense categories', () => {
    const categories: Category[] = [
      { id: '1', name: 'Salary', icon: '💼', color: '#10b981' },
      { id: '2', name: 'Food', icon: '🍔', color: '#ef4444' },
      { id: '3', name: 'Freelance', icon: '💻', color: '#3b82f6' },
    ];
    expect(isIncomeCategory('Salary')).toBe(true);
    expect(isIncomeCategory('Food')).toBe(false);
    expect(filterCategoriesByType(categories, 'income').map((c) => c.name)).toEqual([
      'Salary',
      'Freelance',
    ]);
    expect(filterCategoriesByType(categories, 'expense').map((c) => c.name)).toEqual(['Food']);
  });

  it('advances recurring dates accurately', () => {
    expect(computeNextRecurrenceDate('2026-03-01', 'daily')).toBe('2026-03-02');
    expect(computeNextRecurrenceDate('2026-03-01', 'weekly')).toBe('2026-03-08');
    expect(computeNextRecurrenceDate('2026-03-01', 'monthly')).toBe('2026-04-01');
    expect(computeNextRecurrenceDate('2026-03-01', 'yearly')).toBe('2027-03-01');
  });

  it('computes financial summary and budget utilization', () => {
    const transactions: Transaction[] = [
      {
        id: 't1',
        user_id: 'u1',
        type: 'income',
        amount: 50000,
        category_id: 'c1',
        description: 'Salary',
        date: '2026-12-05',
        created_at: '2026-12-05T00:00:00Z',
      },
      {
        id: 't2',
        user_id: 'u1',
        type: 'expense',
        amount: 12000,
        category_id: 'c2',
        description: 'Rent',
        date: '2026-12-06',
        created_at: '2026-12-06T00:00:00Z',
      },
      {
        id: 't3',
        user_id: 'u1',
        type: 'expense',
        amount: 8000,
        category_id: 'c3',
        description: 'Old month expense',
        date: '2026-11-10',
        created_at: '2026-11-10T00:00:00Z',
      },
    ];

    const budgets: Budget[] = [
      {
        id: 'b1',
        user_id: 'u1',
        category_id: 'c2',
        amount: 15000,
        month: 12,
        year: 2026,
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-01T00:00:00Z',
      },
    ];

    const summary = computeFinancialSummary(transactions, budgets, new Date(2026, 11, 15));
    expect(summary.totalIncome).toBe(50000);
    expect(summary.totalExpense).toBe(20000);
    expect(summary.balance).toBe(30000);
    expect(summary.monthlyIncome).toBe(50000);
    expect(summary.monthlyExpense).toBe(12000);
    expect(summary.monthlySavings).toBe(38000);
    expect(summary.savingsRate).toBeCloseTo(76);
    expect(summary.totalBudget).toBe(15000);
    expect(summary.budgetSpent).toBe(12000);
    expect(summary.budgetUtilization).toBeCloseTo(80);
  });
});
