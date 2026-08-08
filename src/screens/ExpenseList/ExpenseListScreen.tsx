import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBudgetStore } from '../../store/budgetStore';
import { useGamificationStore } from '../../store/gamificationStore';
import {
  formatCurrency,
  getExpenseRemaining,
} from '../../utils/budgetCalculations';
import { Colors, Typography, Spacing, BorderRadius, CategoryColors, CategoryEmojis } from '../../constants/theme';
import { Expense } from '../../types';
import { ProgressBar } from '../../components/ProgressBar';

type FilterType = 'all' | 'unpaid' | 'overspent' | 'paid';

export function ExpenseListScreen() {
  const { currentBudget, logSpending, markAsPaid } = useBudgetStore();
  const { unlockBadge, addPoints } = useGamificationStore();

  const [filter, setFilter] = useState<FilterType>('all');
  const [showLogModal, setShowLogModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [spendAmount, setSpendAmount] = useState('');

  if (!currentBudget) return null;

  const currency = currentBudget.currency;

  const filteredExpenses = currentBudget.expenses.filter(e => {
    if (filter === 'unpaid') return !e.isPaid;
    if (filter === 'overspent') return e.spent > e.budgeted;
    if (filter === 'paid') return e.isPaid;
    return true;
  });

  const handleLogSpend = () => {
    if (!selectedExpense || !spendAmount) return;
    const amount = parseFloat(spendAmount);
    if (isNaN(amount) || amount <= 0) return;

    logSpending(selectedExpense.id, amount);
    addPoints(5);

    // Track expense logger badge
    const totalLogged = currentBudget.expenses.reduce((sum, e) => sum + (e.spent > 0 ? 1 : 0), 0);
    if (totalLogged >= 20) unlockBadge('expense_tracker');

    setSpendAmount('');
    setShowLogModal(false);
    setSelectedExpense(null);
  };

  const handleMarkPaid = (expense: Expense) => {
    Alert.alert(
      `Mark "${expense.name}" as paid?`,
      `This will set spent to ${formatCurrency(expense.budgeted, currency)} if no amount has been logged.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark as Paid ✅',
          onPress: () => {
            markAsPaid(expense.id);
            addPoints(10);
          },
        },
      ]
    );
  };

  const openLogModal = (expense: Expense) => {
    setSelectedExpense(expense);
    setSpendAmount('');
    setShowLogModal(true);
  };

  const FILTERS: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'unpaid', label: 'Unpaid' },
    { key: 'overspent', label: 'Overspent' },
    { key: 'paid', label: 'Paid' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[
              Typography.bodySmall,
              { color: filter === f.key ? Colors.white : Colors.textSecondary, fontWeight: filter === f.key ? '700' : '400' },
            ]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[Typography.h2, { color: Colors.text, marginBottom: Spacing.md }]}>Expenses</Text>

        {filteredExpenses.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>✅</Text>
            <Text style={[Typography.h4, { color: Colors.text, marginTop: 12 }]}>All caught up!</Text>
            <Text style={[Typography.body, { color: Colors.textSecondary, textAlign: 'center', marginTop: 8 }]}>
              No expenses match this filter.
            </Text>
          </View>
        ) : (
          filteredExpenses.map((expense) => {
            const remaining = getExpenseRemaining(expense);
            const pct = expense.budgeted > 0 ? expense.spent / expense.budgeted : 0;
            const isOverspent = pct > 1;
            const barColor = isOverspent ? Colors.danger : pct > 0.8 ? Colors.warning : CategoryColors[expense.category] ?? Colors.primary;

            return (
              <View key={expense.id} style={[styles.card, expense.isPaid && styles.paidCard]}>
                {/* Top row */}
                <View style={styles.cardTop}>
                  <View style={[styles.categoryIcon, { backgroundColor: (CategoryColors[expense.category] ?? Colors.primary) + '22' }]}>
                    <Text style={{ fontSize: 24 }}>{CategoryEmojis[expense.category] ?? '📦'}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.nameRow}>
                      <Text style={[Typography.h5, { color: Colors.text }]}>{expense.name}</Text>
                      {expense.isPaid && (
                        <View style={styles.paidBadge}>
                          <Text style={{ fontSize: 10, color: Colors.success, fontWeight: '700' }}>✅ PAID</Text>
                        </View>
                      )}
                      {isOverspent && (
                        <View style={[styles.paidBadge, { borderColor: Colors.danger, backgroundColor: Colors.danger + '22' }]}>
                          <Text style={{ fontSize: 10, color: Colors.danger, fontWeight: '700' }}>⚠️ OVER</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                      {formatCurrency(expense.spent, currency)} spent of {formatCurrency(expense.budgeted, currency)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[Typography.h5, { color: remaining >= 0 ? Colors.accent : Colors.danger }]}>
                      {remaining >= 0 ? '+' : ''}{formatCurrency(remaining, currency)}
                    </Text>
                    <Text style={[Typography.caption, { color: Colors.textMuted }]}>remaining</Text>
                  </View>
                </View>

                {/* Progress */}
                <ProgressBar progress={Math.min(pct, 1)} color={barColor} height={6} />
                <Text style={[Typography.caption, { color: Colors.textMuted, marginTop: 4 }]}>
                  {Math.round(pct * 100)}% used
                </Text>

                {/* Actions */}
                {!expense.isPaid && (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: Colors.primary + '22', borderColor: Colors.primary + '55' }]}
                      onPress={() => openLogModal(expense)}
                    >
                      <Text style={[Typography.bodySmall, { color: Colors.primary, fontWeight: '600' }]}>
                        + Log Spend
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: Colors.success + '22', borderColor: Colors.success + '55' }]}
                      onPress={() => handleMarkPaid(expense)}
                    >
                      <Text style={[Typography.bodySmall, { color: Colors.success, fontWeight: '600' }]}>
                        ✓ Mark Paid
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Log Spend Modal */}
      <Modal visible={showLogModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: 8 }]}>
              Log Spending
            </Text>
            {selectedExpense && (
              <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: Spacing.md }]}>
                {selectedExpense.name} — {formatCurrency(getExpenseRemaining(selectedExpense), currency)} remaining
              </Text>
            )}
            <TextInput
              style={styles.input}
              placeholder={`Amount (${currency})`}
              placeholderTextColor={Colors.textMuted}
              value={spendAmount}
              onChangeText={setSpendAmount}
              keyboardType="decimal-pad"
              autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowLogModal(false)}>
                <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleLogSpend}>
                <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>Add Spend</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  filterRow: {
    flexDirection: 'row',
    padding: Spacing.sm,
    gap: 8,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: BorderRadius.round,
  },
  filterTabActive: {
    backgroundColor: Colors.primary,
  },
  scroll: { flex: 1 },
  content: { padding: Spacing.md },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  paidCard: {
    opacity: 0.7,
    borderColor: Colors.success + '44',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paidBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.success,
    backgroundColor: Colors.success + '22',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  empty: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    padding: Spacing.lg,
    paddingBottom: 40,
  },
  input: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: 14,
    color: Colors.text,
    marginBottom: 16,
    fontSize: 18,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  modalBtns: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  confirmBtn: {
    flex: 2,
    padding: 14,
    alignItems: 'center',
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.primary,
  },
});
