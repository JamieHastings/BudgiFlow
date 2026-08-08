import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BudgieAvatar } from '../../components/BudgieAvatar';
import { useBudgetStore } from '../../store/budgetStore';
import { useGamificationStore } from '../../store/gamificationStore';
import { useUserStore } from '../../store/userStore';
import { parseUserMessage, generateAssistantResponse } from '../../utils/nlpParser';
import { sendAIMessage } from '../../utils/aiService';
import { getExpenseRemaining, formatCurrency } from '../../utils/budgetCalculations';
import { ChatMessage } from '../../types';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { saveData, loadData } from '../../utils/storage';

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const QUICK_REPLIES = [
  'Spent £20 on groceries',
  'Paid my rent',
  'Can I afford a £50 treat?',
  'Where am I overspending?',
  'How much can I save?',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: "👋 Hey! I'm your BudgiFlow assistant.\n\nTell me what you've spent, ask if you can afford something, or just say \"Paid my rent\" — I'll keep your budget updated in real-time! 💬",
  timestamp: new Date().toISOString(),
  actionType: 'suggestion',
};

export function ChatBudgetScreen() {
  const { currentBudget, logSpending, markAsPaid } = useBudgetStore();
  const { addPoints, unlockBadge } = useGamificationStore();
  const { isPremium } = useUserStore();

  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [chatCount, setChatCount] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const [pendingExpenseId, setPendingExpenseId] = useState<string | null>(null);

  useEffect(() => {
    loadData<ChatMessage[]>('CHAT_HISTORY').then(history => {
      if (history && history.length > 0) {
        setMessages([INITIAL_MESSAGE, ...history.slice(-20)]);
      }
    });
  }, []);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const addMessage = useCallback((msg: ChatMessage) => {
    setMessages(prev => {
      const updated = [...prev, msg];
      saveData('CHAT_HISTORY', updated.slice(-50));
      return updated;
    });
    scrollToBottom();
  }, [scrollToBottom]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || !currentBudget) return;

    setInput('');

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    addMessage(userMsg);
    setIsTyping(true);

    const newCount = chatCount + 1;
    setChatCount(newCount);
    if (newCount >= 10) unlockBadge('chat_budgeter');
    addPoints(3);

    // If AI premium, use Claude
    if (isPremium) {
      try {
        const aiResponse = await sendAIMessage(text, messages, currentBudget);
        const assistantMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: aiResponse,
          timestamp: new Date().toISOString(),
          actionType: 'suggestion',
        };
        addMessage(assistantMsg);
      } catch {
        const errorMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: "I had trouble connecting. Let me handle this locally instead.",
          timestamp: new Date().toISOString(),
        };
        addMessage(errorMsg);
        handleLocalParsing(text, userMsg);
      }
      setIsTyping(false);
      return;
    }

    // Local NLP parsing
    handleLocalParsing(text, userMsg);
    setIsTyping(false);
  }, [input, currentBudget, messages, isPremium, chatCount]);

  const handleLocalParsing = useCallback((text: string, userMsg: ChatMessage) => {
    if (!currentBudget) return;

    // Check for confirmation (yes/paid etc.)
    const lowerText = text.toLowerCase();
    const isConfirmation = ['yes', 'yeah', 'yep', 'done', 'paid', 'confirmed'].some(w => lowerText === w);

    if (isConfirmation && pendingExpenseId) {
      markAsPaid(pendingExpenseId);
      setPendingExpenseId(null);
      const expense = currentBudget.expenses.find(e => e.id === pendingExpenseId);
      const response: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: `✅ ${expense?.name ?? 'Expense'} marked as paid! Great job staying on top of it 💪`,
        timestamp: new Date().toISOString(),
        actionType: 'expense_update',
      };
      addMessage(response);
      addPoints(10);
      return;
    }

    // Check if asking about a specific bill
    const askingAboutBill = currentBudget.expenses.find(e => {
      const lower = e.name.toLowerCase();
      return lowerText.includes(lower) && (lowerText.includes('paid') || lowerText.includes('pay'));
    });

    if (askingAboutBill) {
      markAsPaid(askingAboutBill.id);
      const remaining = getExpenseRemaining(askingAboutBill);
      const response: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: `✅ ${askingAboutBill.name} marked as paid!\n${formatCurrency(Math.abs(remaining), currentBudget.currency)} ${remaining >= 0 ? 'remaining in that category.' : 'was already over budget.'}`,
        timestamp: new Date().toISOString(),
        actionType: 'expense_update',
      };
      addMessage(response);
      addPoints(10);
      return;
    }

    const parsed = parseUserMessage(text, currentBudget.expenses);

    if (!parsed) {
      // Check for specific proactive questions
      let responseText = "I didn't quite catch that. Try saying things like:\n• \"Spent £45 on groceries\"\n• \"Paid my rent\"\n• \"Can I afford £50 for dinner?\"";

      if (lowerText.includes('afford')) {
        // Rough affordability check
        const amountMatch = text.match(/[£$€]?\s?(\d+(?:\.\d{1,2})?)/);
        if (amountMatch) {
          const amount = parseFloat(amountMatch[1]);
          // Find entertainment or dining budget
          const entertainment = currentBudget.expenses.find(e =>
            e.category === 'entertainment' || e.category === 'dining' || e.category === 'personal'
          );
          if (entertainment) {
            const rem = getExpenseRemaining(entertainment);
            if (rem >= amount) {
              responseText = `✅ Yes! You have ${formatCurrency(rem, currentBudget.currency)} left in your ${entertainment.name} budget. A ${formatCurrency(amount, currentBudget.currency)} purchase leaves you with ${formatCurrency(rem - amount, currentBudget.currency)}.`;
            } else {
              responseText = `⚠️ Tight! You only have ${formatCurrency(rem, currentBudget.currency)} left in your ${entertainment.name} budget. That ${formatCurrency(amount, currentBudget.currency)} would put you ${formatCurrency(amount - rem, currentBudget.currency)} over.`;
            }
          }
        }
      }

      const fallbackMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: responseText,
        timestamp: new Date().toISOString(),
      };
      addMessage(fallbackMsg);
      return;
    }

    // Find matching expense
    const matchedExpense = currentBudget.expenses.find(e => {
      const eName = e.name.toLowerCase();
      const msgLower = text.toLowerCase();
      return msgLower.includes(eName) || e.category === parsed.category;
    });

    if (matchedExpense && parsed.amount > 0) {
      logSpending(matchedExpense.id, parsed.amount);
      const newRemaining = getExpenseRemaining(matchedExpense) - parsed.amount;
      const response: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: generateAssistantResponse(
          parsed,
          matchedExpense.name,
          newRemaining,
          currentBudget.currency,
          true
        ),
        timestamp: new Date().toISOString(),
        actionType: 'expense_update',
      };
      addMessage(response);
      addPoints(5);
    } else {
      const response: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: `I logged ${formatCurrency(parsed.amount, currentBudget.currency)} for ${parsed.expenseName || parsed.category}. 📝\n\nTip: Add this as an expense in your budget builder to track it automatically next time!`,
        timestamp: new Date().toISOString(),
      };
      addMessage(response);
    }

    // Proactively ask about unpaid bills
    const unpaid = currentBudget.expenses.filter(e => e.isRecurring && !e.isPaid);
    if (unpaid.length > 0 && Math.random() > 0.6) {
      setTimeout(() => {
        const bill = unpaid[Math.floor(Math.random() * unpaid.length)];
        setPendingExpenseId(bill.id);
        const proactiveMsg: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: `By the way — have you paid your ${bill.name} (${formatCurrency(bill.budgeted, currentBudget.currency)}) yet this month?`,
          timestamp: new Date().toISOString(),
          actionType: 'question',
        };
        addMessage(proactiveMsg);
      }, 1500);
    }
  }, [currentBudget, pendingExpenseId, addMessage, logSpending, markAsPaid, addPoints]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={[Typography.h3, { color: Colors.text }]}>💬 Chat Budget</Text>
        <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
          {isPremium ? '✨ AI Powered' : 'Smart Assistant'}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.messages}
          contentContainerStyle={{ padding: Spacing.md, paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        >
          {messages.map(msg => (
            <View
              key={msg.id}
              style={[
                styles.bubble,
                msg.role === 'user' ? styles.userBubble : styles.aiBubble,
              ]}
            >
              {msg.role === 'assistant' && (
                <View style={styles.avatar}>
                  <BudgieAvatar size={32} />
                </View>
              )}
              <View style={[
                styles.bubbleInner,
                msg.role === 'user' ? styles.userBubbleInner : styles.aiBubbleInner,
              ]}>
                <Text style={[
                  Typography.body,
                  { color: msg.role === 'user' ? Colors.white : Colors.text, lineHeight: 22 },
                ]}>
                  {msg.content}
                </Text>
              </View>
            </View>
          ))}

          {isTyping && (
            <View style={[styles.bubble, styles.aiBubble]}>
              <View style={styles.avatar}>
                <BudgieAvatar size={32} />
              </View>
              <View style={styles.aiBubbleInner}>
                <ActivityIndicator color={Colors.primary} size="small" />
              </View>
            </View>
          )}
        </ScrollView>

        {/* Quick Replies */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.quickReplies}
          contentContainerStyle={{ paddingHorizontal: Spacing.md, gap: 8 }}
        >
          {QUICK_REPLIES.map(reply => (
            <TouchableOpacity
              key={reply}
              style={styles.quickReply}
              onPress={() => setInput(reply)}
            >
              <Text style={[Typography.bodySmall, { color: Colors.primary }]}>{reply}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Input */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Say anything about your spending..."
            placeholderTextColor={Colors.textMuted}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || !currentBudget) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || !currentBudget}
          >
            <Text style={{ fontSize: 22 }}>▶</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  messages: { flex: 1 },
  bubble: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
    alignItems: 'flex-end',
  },
  userBubble: { justifyContent: 'flex-end' },
  aiBubble: { justifyContent: 'flex-start' },
  bubbleInner: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: BorderRadius.lg,
  },
  userBubbleInner: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  aiBubbleInner: {
    backgroundColor: Colors.surfaceLight,
    borderBottomLeftRadius: 4,
    minWidth: 60,
    minHeight: 40,
    justifyContent: 'center',
  },
  avatar: { width: 32, height: 42, marginRight: 8, alignSelf: 'flex-end' },
  quickReplies: {
    maxHeight: 48,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
  },
  quickReply: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.primary + '66',
    backgroundColor: Colors.primary + '11',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: Colors.text,
    fontSize: 15,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: Colors.surfaceLighter },
});
