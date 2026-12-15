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
  it('formats INR currency with Indian grouping and handles non-finite numbers', () => {
    expect(formatINR(125000)).toBe('₹1,25,000.00');
    expect(formatINR(500, false)).toBe('₹500');
    expect(formatINR(Number.NaN)).toBe('₹0.00');
  });

  it('formats compact INR values including negatives', () => {
    expect(formatINRCompact(1500)).toBe('₹1.5k');
    expect(formatINRCompact(250000)).toBe('₹2.50L');
    expect(formatINRCompact(15000000)).toBe('₹1.50Cr');
    expect(formatINRCompact(-2500)).toBe('-₹2.5k');
  });

  it('formats PDF-safe ASCII currency', () => {
    expect(formatPDFCurrency(1234.5)).toBe('INR 1,234.50');
    expect(formatPDFCurrency(-500)).toBe('-INR 500.00');
  });

  it('classifies income and expense categories with fallback', () => {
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
    expect(filterCategoriesByType(undefined, 'expense')).toEqual([]);
  });

  it('advances recurring dates accurately including month-end and year boundaries', () => {
    expect(computeNextRecurrenceDate('2026-03-01', 'daily')).toBe('2026-03-02');
    expect(computeNextRecurrenceDate('2026-03-01', 'weekly')).toBe('2026-03-08');
    expect(computeNextRecurrenceDate('2026-03-01', 'monthly')).toBe('2026-04-01');
    expect(computeNextRecurrenceDate('2026-01-31', 'monthly')).toBe('2026-02-28');
    expect(computeNextRecurrenceDate('2024-01-31', 'monthly')).toBe('2024-02-29');
    expect(computeNextRecurrenceDate('2026-12-31', 'daily')).toBe('2027-01-01');
    expect(computeNextRecurrenceDate('2026-03-01', 'yearly')).toBe('2027-03-01');
  });

  it('computes financial summary for empty data', () => {
    const summary = computeFinancialSummary([], [], new Date(2026, 11, 15));
    expect(summary).toEqual({
      totalIncome: 0,
      totalExpense: 0,
      balance: 0,
      monthlyIncome: 0,
      monthlyExpense: 0,
      monthlySavings: 0,
      savingsRate: 0,
      totalBudget: 0,
      budgetSpent: 0,
      budgetUtilization: 0,
    });
  });

  it('computes negative balance and over-budget utilization accurately', () => {
    const transactions: Transaction[] = [
      {
        id: 't1',
        user_id: 'u1',
        type: 'income',
        amount: 10000,
        category_id: 'c1',
        description: 'Freelance',
        date: '2026-12-05',
        created_at: '2026-12-05T00:00:00Z',
      },
      {
        id: 't2',
        user_id: 'u1',
        type: 'expense',
        amount: 18000,
        category_id: 'c2',
        description: 'Rent',
        date: '2026-12-06',
        created_at: '2026-12-06T00:00:00Z',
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
    expect(summary.balance).toBe(-8000);
    expect(summary.monthlySavings).toBe(-8000);
    expect(summary.savingsRate).toBeCloseTo(-80);
    expect(summary.budgetSpent).toBe(18000);
    expect(summary.budgetUtilization).toBeCloseTo(120);
  });

  it('computes financial summary and budget utilization for normal month', () => {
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
