import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const KEYS = {
  BUDGETS: 'budgiflow:budgets',
  CURRENT_BUDGET_ID: 'budgiflow:currentBudgetId',
  GAMIFICATION: 'budgiflow:gamification',
  PREFERENCES: 'budgiflow:preferences',
  CHAT_HISTORY: 'budgiflow:chatHistory',
  REMINDERS: 'budgiflow:reminders',
  SAVINGS_GOALS: 'budgiflow:savingsGoals',
};

async function syncToSupabase(key: string, value: unknown): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('user_data').upsert(
      { user_id: user.id, key, data: value, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,key' }
    );
  } catch {
    // local storage is source of truth — Supabase sync is best-effort
  }
}

export async function saveData<T>(key: keyof typeof KEYS, value: T): Promise<void> {
  await AsyncStorage.setItem(KEYS[key], JSON.stringify(value));
  syncToSupabase(key, value); // fire-and-forget, does not block local saves
}

export async function loadData<T>(key: keyof typeof KEYS): Promise<T | null> {
  const raw = await AsyncStorage.getItem(KEYS[key]);
  if (!raw) return null;
  return JSON.parse(raw) as T;
}

export async function clearAll(): Promise<void> {
  await Promise.all(Object.values(KEYS).map(k => AsyncStorage.removeItem(k)));
}
