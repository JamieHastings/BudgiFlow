import { create } from 'zustand';
import { Budget, Expense, IncomeSource, SavingsGoal, SavingsTimeRange, SavingsContribution } from '../types';
import { saveData, loadData } from '../utils/storage';

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function getCurrentMonthBudget(): Omit<Budget, 'id' | 'createdAt' | 'updatedAt'> {
  const now = new Date();
  return {
    month: now.getMonth(),
    year: now.getFullYear(),
    incomeSources: [],
    expenses: [],
    currency: '£',
  };
}

interface BudgetStore {
  budgets: Budget[];
  currentBudgetId: string | null;
  savingsGoals: SavingsGoal[];
  isLoading: boolean;

  // Computed
  currentBudget: Budget | null;

  // Init
  init: () => Promise<void>;

  // Budget CRUD
  createBudget: (fromPreviousMonth?: boolean) => string;
  setCurrentBudget: (id: string) => void;

  // Income
  addIncomeSource: (source: Omit<IncomeSource, 'id'>) => void;
  updateIncomeSource: (id: string, updates: Partial<IncomeSource>) => void;
  removeIncomeSource: (id: string) => void;

  // Expenses
  addExpense: (expense: Omit<Expense, 'id'>) => void;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  removeExpense: (id: string) => void;
  reorderExpenses: (from: number, to: number) => void;
  logSpending: (expenseId: string, amount: number) => void;
  markAsPaid: (expenseId: string) => void;

  // Savings Goals
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt' | 'contributions'>) => void;
  updateSavingsGoal: (id: string, updates: Partial<SavingsGoal>) => void;
  removeSavingsGoal: (id: string) => void;
  addSavingsContribution: (goalId: string, amount: number, note?: string) => void;

  // Currency
  setCurrency: (currency: Budget['currency']) => void;

  // Income
  replaceMonthlyIncome: (amount: number) => void;

  persist: () => Promise<void>;
  _updateCurrentBudget: (updates: Partial<Budget>) => void;
}

export const useBudgetStore = create<BudgetStore>((set, get) => ({
  budgets: [],
  currentBudgetId: null,
  currentBudget: null,
  savingsGoals: [],
  isLoading: true,

  init: async () => {
    const budgets = await loadData<Budget[]>('BUDGETS');
    const currentBudgetId = await loadData<string>('CURRENT_BUDGET_ID');
    const savingsGoals = await loadData<SavingsGoal[]>('SAVINGS_GOALS');

    if (budgets && budgets.length > 0) {
      const resolvedId = currentBudgetId ?? budgets[budgets.length - 1].id;
      set({
        budgets,
        currentBudgetId: resolvedId,
        currentBudget: budgets.find(b => b.id === resolvedId) ?? null,
        savingsGoals: savingsGoals ?? [],
        isLoading: false,
      });
    } else {
      // Create first budget
      const id = generateId();
      const now = new Date().toISOString();
      const firstBudget: Budget = {
        id,
        ...getCurrentMonthBudget(),
        createdAt: now,
        updatedAt: now,
      };
      set({ budgets: [firstBudget], currentBudgetId: id, currentBudget: firstBudget, savingsGoals: [], isLoading: false });
      await saveData('BUDGETS', [firstBudget]);
      await saveData('CURRENT_BUDGET_ID', id);
    }
  },

  createBudget: (fromPreviousMonth = false) => {
    const { budgets, currentBudget } = get();
    const id = generateId();
    const now = new Date().toISOString();
    const base = getCurrentMonthBudget();

    const newBudget: Budget = {
      id,
      ...base,
      incomeSources: fromPreviousMonth && currentBudget
        ? currentBudget.incomeSources.map(s => ({ ...s, id: generateId() }))
        : [],
      expenses: fromPreviousMonth && currentBudget
        ? currentBudget.expenses
            .filter(e => e.isRecurring)
            .map(e => ({ ...e, id: generateId(), spent: 0, isPaid: false }))
        : [],
      currency: currentBudget?.currency ?? '£',
      createdAt: now,
      updatedAt: now,
    };

    set({ budgets: [...budgets, newBudget], currentBudgetId: id, currentBudget: newBudget });
    get().persist();
    return id;
  },

  setCurrentBudget: (id) => {
    const { budgets } = get();
    set({ currentBudgetId: id, currentBudget: budgets.find(b => b.id === id) ?? null });
    saveData('CURRENT_BUDGET_ID', id);
  },

  addIncomeSource: (source) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    const newSource: IncomeSource = { ...source, id: generateId() };
    get()._updateCurrentBudget({
      incomeSources: [...currentBudget.incomeSources, newSource],
    });
  },

  updateIncomeSource: (id, updates) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    get()._updateCurrentBudget({
      incomeSources: currentBudget.incomeSources.map(s => s.id === id ? { ...s, ...updates } : s),
    });
  },

  removeIncomeSource: (id) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    get()._updateCurrentBudget({
      incomeSources: currentBudget.incomeSources.filter(s => s.id !== id),
    });
  },

  addExpense: (expense) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    const newExpense: Expense = { ...expense, id: generateId() };
    get()._updateCurrentBudget({
      expenses: [...currentBudget.expenses, newExpense],
    });
  },

  updateExpense: (id, updates) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    get()._updateCurrentBudget({
      expenses: currentBudget.expenses.map(e => e.id === id ? { ...e, ...updates } : e),
    });
  },

  removeExpense: (id) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    get()._updateCurrentBudget({
      expenses: currentBudget.expenses.filter(e => e.id !== id),
    });
  },

  reorderExpenses: (from, to) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    const expenses = [...currentBudget.expenses];
    const [item] = expenses.splice(from, 1);
    expenses.splice(to, 0, item);
    const reordered = expenses.map((e, i) => ({ ...e, order: i }));
    get()._updateCurrentBudget({ expenses: reordered });
  },

  logSpending: (expenseId, amount) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    get()._updateCurrentBudget({
      expenses: currentBudget.expenses.map(e =>
        e.id === expenseId ? { ...e, spent: e.spent + amount } : e
      ),
    });
  },

  markAsPaid: (expenseId) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    get()._updateCurrentBudget({
      expenses: currentBudget.expenses.map(e =>
        e.id === expenseId ? { ...e, isPaid: true, spent: e.spent > 0 ? e.spent : e.budgeted } : e
      ),
    });
  },

  addSavingsGoal: (goal) => {
    const newGoal: SavingsGoal = { ...goal, id: generateId(), createdAt: new Date().toISOString(), contributions: [] };
    set(state => ({ savingsGoals: [...state.savingsGoals, newGoal] }));
    get().persist();
  },

  updateSavingsGoal: (id, updates) => {
    set(state => ({
      savingsGoals: state.savingsGoals.map(g => g.id === id ? { ...g, ...updates } : g),
    }));
    get().persist();
  },

  removeSavingsGoal: (id) => {
    set(state => ({ savingsGoals: state.savingsGoals.filter(g => g.id !== id) }));
    get().persist();
  },

  addSavingsContribution: (goalId, amount, note) => {
    const contribution: SavingsContribution = {
      id: generateId(),
      amount,
      date: new Date().toISOString(),
      note,
    };
    set(state => ({
      savingsGoals: state.savingsGoals.map(g =>
        g.id === goalId
          ? {
              ...g,
              currentAmount: Math.max(0, g.currentAmount + amount),
              contributions: [...g.contributions, contribution],
            }
          : g
      ),
    }));
    get().persist();
  },

  setCurrency: (currency) => {
    const { currentBudget } = get();
    if (!currentBudget) return;
    get()._updateCurrentBudget({ currency });
  },

  replaceMonthlyIncome: (amount) => {
    const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const incomeSources = amount > 0
      ? [{ id, name: 'Monthly Income', amount, frequency: 'monthly' as const, isRecurring: true }]
      : [];
    get()._updateCurrentBudget({ incomeSources });
  },

  _updateCurrentBudget: (updates: Partial<Budget>) => {
    const { budgets, currentBudgetId } = get();
    const now = new Date().toISOString();
    const updated = budgets.map(b =>
      b.id === currentBudgetId ? { ...b, ...updates, updatedAt: now } : b
    );
    const currentBudget = updated.find(b => b.id === currentBudgetId) ?? null;
    set({ budgets: updated, currentBudget });
    saveData('BUDGETS', updated);
    saveData('SAVINGS_GOALS', get().savingsGoals);
  },

  persist: async () => {
    const { budgets, savingsGoals, currentBudgetId } = get();
    await saveData('BUDGETS', budgets);
    await saveData('SAVINGS_GOALS', savingsGoals);
    await saveData('CURRENT_BUDGET_ID', currentBudgetId);
  },
} as BudgetStore));
