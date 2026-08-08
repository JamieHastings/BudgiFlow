export type Currency = '£' | '$' | '€';

export interface IncomeSource {
  id: string;
  name: string;
  amount: number;
  frequency: 'monthly' | 'weekly' | 'bi-weekly' | 'annual';
  isRecurring: boolean;
}

export interface Expense {
  id: string;
  name: string;
  budgeted: number;
  spent: number;
  category: ExpenseCategory;
  isRecurring: boolean;
  isEstimate: boolean;
  isPaid: boolean;
  order: number;
  dueDate?: string;
  notes?: string;
}

export type ExpenseCategory =
  | 'housing'
  | 'utilities'
  | 'groceries'
  | 'transport'
  | 'entertainment'
  | 'savings'
  | 'emergency'
  | 'health'
  | 'clothing'
  | 'dining'
  | 'personal'
  | 'debt'
  | 'other';

export interface Budget {
  id: string;
  month: number; // 0-11
  year: number;
  incomeSources: IncomeSource[];
  expenses: Expense[];
  currency: Currency;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  actionType?: 'expense_update' | 'income_update' | 'question' | 'suggestion' | 'celebration';
  metadata?: Record<string, unknown>;
}

export interface Reminder {
  id: string;
  title: string;
  description: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
  customDays?: number;
  time: string; // HH:MM
  isEnabled: boolean;
  linkedExpenseId?: string;
  notificationId?: string;
}

export type BadgeId =
  | 'first_budget'
  | 'seven_day_streak'
  | 'thirty_day_streak'
  | 'under_budget'
  | 'savings_champion'
  | 'debt_destroyer'
  | 'grocery_master'
  | 'consistency_award'
  | 'first_checkin'
  | 'expense_tracker'
  | 'monthly_reviewer'
  | 'goal_achiever'
  | 'chat_budgeter'
  | 'zero_based_hero';

export interface Badge {
  id: BadgeId;
  title: string;
  description: string;
  emoji: string;
  unlockedAt?: string;
  isUnlocked: boolean;
}

export type SavingsTimeRange = '1month' | '3months' | '6months' | '1year';

export interface SavingsContribution {
  id: string;
  amount: number; // positive = deposit, negative = withdrawal
  date: string;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  emoji: string;
  targetAmount: number;
  currentAmount: number;
  timeRange: SavingsTimeRange;
  deadline: string; // ISO date string
  createdAt: string;
  contributions: SavingsContribution[];
}

export interface GamificationState {
  currentStreak: number;
  longestStreak: number;
  lastCheckInDate: string | null;
  budgetScore: number;
  totalPoints: number;
  level: number;
  badges: Badge[];
  weeklyReviewDone: boolean;
  lastWeeklyReviewDate: string | null;
}

export interface UserPreferences {
  currency: Currency;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  country: string;
  monthlyIncome: number;
  isPremium: boolean;
  onboardingComplete: boolean;
  notificationsEnabled: boolean;
  aiApiKey?: string;
  weekStartsOn: 0 | 1; // 0=Sunday, 1=Monday
}

export type LevelTitle =
  | 'Money Starter'
  | 'Money Planner'
  | 'Budget Builder'
  | 'Money Manager'
  | 'Financial Strategist'
  | 'Wealth Builder';

export interface Level {
  level: number;
  title: LevelTitle;
  minPoints: number;
  maxPoints: number;
  color: string;
  emoji: string;
}
