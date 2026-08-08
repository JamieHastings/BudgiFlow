import { create } from 'zustand';
import { UserPreferences } from '../types';
import { saveData, loadData } from '../utils/storage';
import { initAI } from '../utils/aiService';

const DEFAULT_PREFS: UserPreferences = {
  currency: '£',
  name: '',
  firstName: '',
  lastName: '',
  email: '',
  country: '',
  monthlyIncome: 0,
  isPremium: false,
  onboardingComplete: false,
  notificationsEnabled: true,
  weekStartsOn: 1,
};

interface AccountData {
  firstName: string;
  lastName: string;
  email: string;
  country: string;
  currency: UserPreferences['currency'];
}

interface UserStore extends UserPreferences {
  init: () => Promise<void>;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  completeOnboarding: (data: AccountData) => void;
  updateAccount: (updates: Partial<AccountData>) => void;
  setApiKey: (key: string) => void;
  setMonthlyIncome: (amount: number) => void;
}

export const useUserStore = create<UserStore>((set, get) => ({
  ...DEFAULT_PREFS,

  init: async () => {
    const saved = await loadData<UserPreferences>('PREFERENCES');
    if (saved) {
      set(saved);
      if (saved.aiApiKey) {
        initAI(saved.aiApiKey);
      }
    }
  },

  updatePreferences: (updates) => {
    set(updates);
    saveData('PREFERENCES', { ...get(), ...updates });
  },

  completeOnboarding: ({ firstName, lastName, email, country, currency }) => {
    const name = `${firstName} ${lastName}`.trim();
    const updates = { firstName, lastName, name, email, country, currency, onboardingComplete: true };
    set(updates);
    saveData('PREFERENCES', { ...get(), ...updates });
  },

  updateAccount: (updates) => {
    const current = get();
    const firstName = updates.firstName ?? current.firstName;
    const lastName = updates.lastName ?? current.lastName;
    const name = `${firstName} ${lastName}`.trim();
    const merged = { ...updates, name };
    set(merged);
    saveData('PREFERENCES', { ...get(), ...merged });
  },

  setApiKey: (key) => {
    initAI(key);
    set({ aiApiKey: key, isPremium: true });
    saveData('PREFERENCES', get());
  },

  setMonthlyIncome: (amount) => {
    set({ monthlyIncome: amount });
    saveData('PREFERENCES', { ...get(), monthlyIncome: amount });
  },
}));
