import { Budget, Expense, IncomeSource } from '../types';

export function getTotalIncome(budget: Budget): number {
  return budget.incomeSources.reduce((sum, source) => {
    const monthly = toMonthlyAmount(source.amount, source.frequency);
    return sum + monthly;
  }, 0);
}

export function toMonthlyAmount(amount: number, frequency: IncomeSource['frequency']): number {
  switch (frequency) {
    case 'weekly': return amount * 52 / 12;
    case 'bi-weekly': return amount * 26 / 12;
    case 'annual': return amount / 12;
    case 'monthly': return amount;
    default: return amount;
  }
}

export function getTotalBudgeted(budget: Budget): number {
  return budget.expenses.reduce((sum, e) => sum + e.budgeted, 0);
}

export function getTotalSpent(budget: Budget): number {
  return budget.expenses.reduce((sum, e) => sum + e.spent, 0);
}

export function getRemainingToBudget(budget: Budget): number {
  return getTotalIncome(budget) - getTotalBudgeted(budget);
}

export function getRemainingToSpend(budget: Budget): number {
  return getTotalBudgeted(budget) - getTotalSpent(budget);
}

export function getExpenseRemaining(expense: Expense): number {
  return expense.budgeted - expense.spent;
}

export function getBudgetScore(budget: Budget): number {
  if (budget.expenses.length === 0) return 0;

  let score = 50; // base score

  // Bonus: every expense tracked (+2)
  const trackedExpenses = budget.expenses.filter(e => e.spent > 0).length;
  score += trackedExpenses * 2;

  // Bonus: zero-based (remaining < 5)
  const remaining = getRemainingToBudget(budget);
  if (Math.abs(remaining) < 5) score += 20;
  else if (remaining >= 0 && remaining < 50) score += 10;

  // Per-expense scoring
  budget.expenses.forEach(e => {
    if (e.budgeted > 0) {
      const pct = e.spent / e.budgeted;
      if (pct <= 1) score += 3; // under or at budget
      else score -= Math.min((pct - 1) * 5, 10); // overspending penalty
    }
  });

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function getMonthName(month: number): string {
  return new Date(2024, month, 1).toLocaleString('default', { month: 'long' });
}

export function formatCurrency(amount: number, currency: string = '£'): string {
  const formatted = Math.abs(amount).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${amount < 0 ? '-' : ''}${currency}${formatted}`;
}

export function getOverspentCategories(budget: Budget): Expense[] {
  return budget.expenses.filter(e => e.spent > e.budgeted);
}

export function getUnderspentCategories(budget: Budget): Expense[] {
  return budget.expenses.filter(e => e.spent < e.budgeted && e.spent > 0);
}

export function getSavingsRate(budget: Budget): number {
  const income = getTotalIncome(budget);
  if (income === 0) return 0;
  const savingsExpenses = budget.expenses.filter(e =>
    e.category === 'savings' || e.category === 'emergency'
  );
  const totalSavings = savingsExpenses.reduce((s, e) => s + e.budgeted, 0);
  return totalSavings / income;
}
