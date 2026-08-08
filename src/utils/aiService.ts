import Anthropic from '@anthropic-ai/sdk';
import { Budget, ChatMessage } from '../types';
import {
  formatCurrency,
  getTotalIncome,
  getTotalSpent,
  getTotalBudgeted,
  getRemainingToBudget,
  getOverspentCategories,
} from './budgetCalculations';

let client: Anthropic | null = null;

export function initAI(apiKey: string) {
  client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

function buildBudgetContext(budget: Budget): string {
  const income = getTotalIncome(budget);
  const budgeted = getTotalBudgeted(budget);
  const spent = getTotalSpent(budget);
  const remaining = getRemainingToBudget(budget);
  const currency = budget.currency;

  const incomeLines = budget.incomeSources
    .map(s => `  - ${s.name}: ${formatCurrency(s.amount, currency)}/${s.frequency}`)
    .join('\n');

  const expenseLines = budget.expenses
    .map(e =>
      `  - ${e.name} (${e.category}): budgeted ${formatCurrency(e.budgeted, currency)}, spent ${formatCurrency(e.spent, currency)}`
    )
    .join('\n');

  const overspent = getOverspentCategories(budget);
  const overspentText = overspent.length > 0
    ? `\nOverspent categories: ${overspent.map(e => e.name).join(', ')}`
    : '';

  return `
Current Budget Summary:
- Total Income: ${formatCurrency(income, currency)}
- Total Budgeted: ${formatCurrency(budgeted, currency)}
- Total Spent: ${formatCurrency(spent, currency)}
- Remaining to Budget: ${formatCurrency(remaining, currency)}

Income Sources:
${incomeLines}

Expenses:
${expenseLines}
${overspentText}
`.trim();
}

const SYSTEM_PROMPT = `You are BudgiFlow's friendly AI budget coach. You help users manage their zero-based budget with empathy, encouragement, and practical advice.

Your personality:
- Positive and encouraging (never judgmental about spending)
- Concise but warm (2-4 sentences max per response unless giving a plan)
- Uses emojis sparingly but effectively
- Focuses on "what to do next" not "where did money go"
- Gives specific, actionable advice

You can help with:
- Answering if users can afford something
- Explaining overspending patterns
- Suggesting cuts to recover from overspending
- Creating specific plans (holiday budgets, etc.)
- Celebrating wins and progress

Keep responses short and conversational. Always end with an encouraging note or actionable step.`;

export async function sendAIMessage(
  userMessage: string,
  history: ChatMessage[],
  budget: Budget
): Promise<string> {
  if (!client) {
    return "AI features require a premium subscription and API key. Set one up in Settings to unlock your personal budget coach!";
  }

  const budgetContext = buildBudgetContext(budget);
  const contextMessage = `Here is the user's current budget data:\n${budgetContext}`;

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: contextMessage },
    { role: 'assistant', content: "I have your budget data. I'm ready to help! What would you like to know?" },
    ...history
      .filter(m => m.role !== 'assistant' || !m.content.includes('AI features require'))
      .slice(-10)
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    { role: 'user', content: userMessage },
  ];

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 300,
    system: SYSTEM_PROMPT,
    messages,
  });

  const block = response.content[0];
  return block.type === 'text' ? block.text : 'Sorry, I had trouble responding. Please try again.';
}

export async function getAISuggestion(budget: Budget): Promise<string> {
  if (!client) return '';

  try {
    const budgetContext = buildBudgetContext(budget);

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 150,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Based on this budget, give ONE concise, specific suggestion (2 sentences max):\n${budgetContext}`,
        },
      ],
    });

    const block = response.content[0];
    return block.type === 'text' ? block.text : '';
  } catch {
    return '';
  }
}

export async function getRecoveryPlan(budget: Budget, overspendAmount: number): Promise<string> {
  if (!client) return '';

  try {
    const budgetContext = buildBudgetContext(budget);
    const currency = budget.currency;

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 200,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `The user is ${formatCurrency(overspendAmount, currency)} over budget. Create a quick 3-step recovery plan.\n${budgetContext}`,
        },
      ],
    });

    const block = response.content[0];
    return block.type === 'text' ? block.text : '';
  } catch {
    return '';
  }
}
