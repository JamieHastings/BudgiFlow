import { Budget, ChatMessage } from '../types';

// Web stub — Anthropic SDK is Node.js only and not bundled for web.
export function initAI(_apiKey: string) {}

export async function sendAIMessage(
  _userMessage: string,
  _history: ChatMessage[],
  _budget: Budget
): Promise<string> {
  return 'AI features are only available in the mobile app.';
}

export async function getAISuggestion(_budget: Budget): Promise<string> {
  return '';
}

export async function getRecoveryPlan(
  _budget: Budget,
  _overspendAmount: number
): Promise<string> {
  return '';
}
