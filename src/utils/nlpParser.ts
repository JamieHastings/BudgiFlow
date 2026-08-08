import { Expense, ExpenseCategory } from '../types';

interface ParsedTransaction {
  amount: number;
  category: ExpenseCategory;
  expenseName: string;
  isConfirmation: boolean;
  isPaidConfirmation: boolean;
  confidence: number;
}

const CATEGORY_KEYWORDS: Record<ExpenseCategory, string[]> = {
  groceries: ['groceries', 'grocery', 'supermarket', 'shopping', 'food', 'tesco', 'sainsbury', 'asda', 'lidl', 'aldi', 'waitrose', 'morrisons'],
  dining: ['takeaway', 'restaurant', 'coffee', 'cafe', 'lunch', 'dinner', 'breakfast', 'mcdonald', 'pizza', 'uber eats', 'deliveroo', 'just eat'],
  transport: ['fuel', 'petrol', 'diesel', 'car', 'bus', 'train', 'taxi', 'uber', 'parking', 'transport', 'travel'],
  entertainment: ['netflix', 'cinema', 'movie', 'gym', 'spotify', 'games', 'entertainment', 'subscription', 'amazon prime'],
  housing: ['rent', 'mortgage', 'house', 'flat', 'apartment'],
  utilities: ['electric', 'gas', 'water', 'broadband', 'internet', 'phone', 'bill', 'utility', 'utilities'],
  health: ['doctor', 'pharmacy', 'medicine', 'health', 'dental', 'gym', 'fitness'],
  clothing: ['clothes', 'clothing', 'shoes', 'outfit', 'fashion'],
  savings: ['savings', 'save', 'saving', 'isa', 'pension', 'investment'],
  emergency: ['emergency', 'emergency fund'],
  personal: ['haircut', 'beauty', 'personal', 'hygiene'],
  debt: ['credit card', 'loan', 'debt', 'repayment', 'finance'],
  other: [],
};

const CONFIRMATION_PATTERNS = [
  /^yes$/i,
  /^yeah$/i,
  /^yep$/i,
  /^done$/i,
  /^paid$/i,
  /^confirmed$/i,
  /^correct$/i,
  /^that's right$/i,
];

export function parseUserMessage(
  message: string,
  expenses: Expense[]
): ParsedTransaction | null {
  const lower = message.toLowerCase().trim();

  // Check for simple confirmation
  const isConfirmation = CONFIRMATION_PATTERNS.some(p => p.test(lower));
  if (isConfirmation) {
    return {
      amount: 0,
      category: 'other',
      expenseName: '',
      isConfirmation: true,
      isPaidConfirmation: true,
      confidence: 0.95,
    };
  }

  // Extract monetary amount: £45, $20, 45.00, 45
  const amountMatch = lower.match(/[£$€]?\s?(\d+(?:\.\d{1,2})?)/);
  if (!amountMatch) return null;

  const amount = parseFloat(amountMatch[1]);
  if (amount <= 0) return null;

  // Detect category from keywords
  let bestCategory: ExpenseCategory = 'other';
  let bestScore = 0;

  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS) as [ExpenseCategory, string[]][]) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        const score = kw.length; // longer keyword = more specific
        if (score > bestScore) {
          bestScore = score;
          bestCategory = cat;
        }
      }
    }
  }

  // Try to match existing expense by name
  let expenseName: string = bestCategory;
  const matchedExpense = expenses.find(e => {
    const eName = e.name.toLowerCase();
    return lower.includes(eName) || keywordsFor(e.category).some(k => lower.includes(k));
  });
  if (matchedExpense) {
    expenseName = matchedExpense.name;
    bestCategory = matchedExpense.category;
  }

  return {
    amount,
    category: bestCategory,
    expenseName,
    isConfirmation: false,
    isPaidConfirmation: false,
    confidence: bestScore > 0 ? 0.8 : 0.5,
  };
}

function keywordsFor(category: ExpenseCategory): string[] {
  return CATEGORY_KEYWORDS[category] ?? [];
}

export function generateAssistantResponse(
  parsed: ParsedTransaction | null,
  expenseName: string,
  remaining: number,
  currency: string,
  wasUpdated: boolean
): string {
  if (!parsed) {
    return "I didn't quite catch that. You can say things like \"Spent £45 on groceries\" or \"Paid my rent\".";
  }

  if (parsed.isConfirmation) {
    return `✅ Got it! I've updated your budget accordingly.`;
  }

  if (wasUpdated) {
    const remainingText = remaining >= 0
      ? `${currency}${Math.abs(remaining).toFixed(2)} remaining this month.`
      : `⚠️ You're ${currency}${Math.abs(remaining).toFixed(2)} over budget for this category.`;
    return `✅ ${expenseName} budget updated.\n${remainingText}`;
  }

  return `I've noted ${currency}${parsed.amount.toFixed(2)} for ${expenseName}. Keep up the great work! 💪`;
}
