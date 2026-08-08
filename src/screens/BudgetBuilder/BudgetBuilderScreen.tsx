import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBudgetStore } from '../../store/budgetStore';
import { useGamificationStore } from '../../store/gamificationStore';
import { useUserStore } from '../../store/userStore';
import {
  getTotalBudgeted,
  formatCurrency,
} from '../../utils/budgetCalculations';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { ExpenseCategory, SavingsTimeRange } from '../../types';
import { CategoryColors, CategoryEmojis } from '../../constants/theme';
import { ProgressBar } from '../../components/ProgressBar';
import { LinearGradient } from 'expo-linear-gradient';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'housing', 'utilities', 'groceries', 'transport', 'entertainment',
  'savings', 'emergency', 'health', 'clothing', 'dining', 'personal', 'debt', 'other',
];

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function BudgetBuilderScreen() {
  const {
    currentBudget,
    addExpense,
    removeExpense,
    updateExpense,
    createBudget,
    replaceMonthlyIncome,
    savingsGoals,
    addSavingsGoal,
    addSavingsContribution,
  } = useBudgetStore();
  const { unlockBadge } = useGamificationStore();
  const { monthlyIncome, setMonthlyIncome, currency } = useUserStore();

  const cur = (currency ?? '£') as string;
  const totalBudgeted = currentBudget ? getTotalBudgeted(currentBudget) : 0;
  const remaining = monthlyIncome - totalBudgeted;
  const budgetedPercent = monthlyIncome > 0 ? Math.min(totalBudgeted / monthlyIncome, 1) : 0;
  const isBalanced = monthlyIncome > 0 && Math.abs(remaining) < 0.01;

  // Sync user income to budget income source on mount
  useEffect(() => {
    if (!currentBudget) return;
    if (monthlyIncome > 0) {
      replaceMonthlyIncome(monthlyIncome);
    }
  }, [currentBudget?.id]);

  // Income modal
  const [showEditIncome, setShowEditIncome] = useState(false);
  const [incomeInput, setIncomeInput] = useState('');

  // Savings modal
  const [showSavingsModal, setShowSavingsModal] = useState(false);
  const [savingsStep, setSavingsStep] = useState<'pick' | 'create'>('pick');
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalAmount, setNewGoalAmount] = useState('');
  const [newGoalTimeRange, setNewGoalTimeRange] = useState<SavingsTimeRange>('3months');
  const [newGoalEmoji, setNewGoalEmoji] = useState('🎯');

  // Expense modal
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expenseName, setExpenseName] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('other');
  const [expenseRecurring, setExpenseRecurring] = useState(true);
  const [expenseIsEstimate, setExpenseIsEstimate] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  if (!currentBudget) return null;

  const handleSaveIncome = () => {
    const amount = parseFloat(incomeInput);
    if (isNaN(amount) || amount <= 0) return;
    setMonthlyIncome(amount);
    replaceMonthlyIncome(amount);
    setShowEditIncome(false);
    setIncomeInput('');
  };

  const handleAddExpense = () => {
    const amount = parseFloat(expenseAmount);
    if (!expenseName.trim() || isNaN(amount) || amount <= 0) return;

    if (editingExpenseId) {
      updateExpense(editingExpenseId, {
        name: expenseName.trim(),
        budgeted: amount,
        category: expenseCategory,
        isRecurring: expenseRecurring,
        isEstimate: expenseIsEstimate,
      });
      setEditingExpenseId(null);
    } else {
      addExpense({
        name: expenseName.trim(),
        budgeted: amount,
        spent: 0,
        category: expenseCategory,
        isRecurring: expenseRecurring,
        isEstimate: expenseIsEstimate,
        isPaid: false,
        order: currentBudget.expenses.length,
      });

      const newRemaining = remaining - amount;
      if (Math.abs(newRemaining) < 0.01 && monthlyIncome > 0) {
        unlockBadge('zero_based_hero');
      }
    }

    setExpenseName('');
    setExpenseAmount('');
    setExpenseCategory('other');
    setExpenseRecurring(true);
    setExpenseIsEstimate(false);
    setShowAddExpense(false);
  };

  const handleEditExpense = (expense: typeof currentBudget.expenses[0]) => {
    setExpenseName(expense.name);
    setExpenseAmount(expense.budgeted.toString());
    setExpenseCategory(expense.category);
    setExpenseRecurring(expense.isRecurring);
    setExpenseIsEstimate(expense.isEstimate ?? false);
    setEditingExpenseId(expense.id);
    setShowAddExpense(true);
  };

  const openSavingsModal = () => {
    if (remaining <= 0) return;
    setSavingsStep('pick');
    setNewGoalName('');
    setNewGoalAmount(remaining.toFixed(2));
    setNewGoalTimeRange('3months');
    setNewGoalEmoji('🎯');
    setShowSavingsModal(true);
  };

  const addSavingsBudgetExpense = () => {
    addExpense({
      name: 'Savings',
      budgeted: parseFloat(remaining.toFixed(2)),
      spent: 0,
      category: 'savings',
      isRecurring: true,
      isEstimate: false,
      isPaid: false,
      order: currentBudget.expenses.length,
    });
    unlockBadge('savings_champion');
  };

  const handleAllocateToGoal = (goalId: string) => {
    addSavingsContribution(goalId, parseFloat(remaining.toFixed(2)));
    addSavingsBudgetExpense();
    setShowSavingsModal(false);
  };

  const handleCreateAndAllocate = () => {
    if (!newGoalName.trim()) return;
    const targetAmount = parseFloat(newGoalAmount);
    const validTarget = !isNaN(targetAmount) && targetAmount > 0 ? targetAmount : remaining;
    const now = new Date();
    const monthsMap: Record<SavingsTimeRange, number> = {
      '1month': 1, '3months': 3, '6months': 6, '1year': 12,
    };
    const deadline = new Date(now);
    deadline.setMonth(deadline.getMonth() + monthsMap[newGoalTimeRange]);
    addSavingsGoal({
      name: newGoalName.trim(),
      emoji: newGoalEmoji,
      targetAmount: validTarget,
      currentAmount: parseFloat(remaining.toFixed(2)),
      timeRange: newGoalTimeRange,
      deadline: deadline.toISOString(),
    });
    addSavingsBudgetExpense();
    unlockBadge('goal_achiever');
    setShowSavingsModal(false);
  };

  const handleNewMonth = () => {
    if (!isBalanced) {
      Alert.alert(
        'Budget Not Balanced',
        `You have ${formatCurrency(Math.abs(remaining), cur)} ${remaining > 0 ? 'unassigned' : 'over-assigned'}. Assign every ${cur === '£' ? 'pound' : 'dollar'} before starting a new month.`
      );
      return;
    }
    Alert.alert(
      'New Month',
      'Start a new month using this month\'s recurring expenses as a template?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start Fresh', onPress: () => createBudget(true) },
      ]
    );
  };

  const remainingGradient: [string, string] =
    remaining < 0
      ? [Colors.danger, Colors.dangerLight]
      : isBalanced
      ? [Colors.success, Colors.successLight]
      : [Colors.primary, Colors.primaryLight];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[Typography.h2, { color: Colors.text }]}>Budget Builder</Text>
          <TouchableOpacity style={styles.newMonthBtn} onPress={handleNewMonth}>
            <Text style={[Typography.bodySmall, { color: isBalanced ? Colors.primary : Colors.textMuted }]}>
              New Month
            </Text>
          </TouchableOpacity>
        </View>

        {/* Monthly Income Card */}
        <View style={styles.incomeCard}>
          <View style={styles.incomeRow}>
            <View>
              <Text style={[Typography.label, { color: Colors.textSecondary }]}>MONTHLY INCOME</Text>
              {monthlyIncome > 0 ? (
                <Text style={[Typography.h2, { color: Colors.accent }]}>
                  {formatCurrency(monthlyIncome, cur)}
                </Text>
              ) : (
                <Text style={[Typography.body, { color: Colors.textMuted, marginTop: 4 }]}>
                  No income set — tap Edit to add yours
                </Text>
              )}
            </View>
            <TouchableOpacity
              style={styles.editIncomeBtn}
              onPress={() => {
                setIncomeInput(monthlyIncome > 0 ? monthlyIncome.toString() : '');
                setShowEditIncome(true);
              }}
            >
              <Text style={[Typography.bodySmall, { color: Colors.primary, fontWeight: '700' }]}>
                {monthlyIncome > 0 ? 'Edit' : '+ Set Income'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Remaining to Budget */}
        {monthlyIncome > 0 && (
          <LinearGradient colors={remainingGradient} style={styles.remainingCard}>
            <Text style={[Typography.label, { color: 'rgba(255,255,255,0.8)' }]}>
              {remaining < 0 ? 'OVER ASSIGNED' : isBalanced ? 'BUDGET BALANCED ✅' : 'REMAINING TO BUDGET'}
            </Text>
            <Text style={[Typography.number, { color: Colors.white }]}>
              {formatCurrency(Math.abs(remaining), cur)}
            </Text>
            <ProgressBar
              progress={budgetedPercent}
              color="rgba(255,255,255,0.9)"
              backgroundColor="rgba(255,255,255,0.3)"
              height={8}
            />
            <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.8)', marginTop: 6 }]}>
              {formatCurrency(totalBudgeted, cur)} of {formatCurrency(monthlyIncome, cur)} assigned
            </Text>
          </LinearGradient>
        )}

        {/* Expenses Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[Typography.h4, { color: Colors.text }]}>📝 Expenses</Text>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => {
                setEditingExpenseId(null);
                setExpenseName('');
                setExpenseAmount('');
                setExpenseCategory('other');
                setExpenseRecurring(true);
                setExpenseIsEstimate(false);
                setShowAddExpense(true);
              }}
            >
              <Text style={[Typography.body, { color: Colors.primary }]}>+ Add</Text>
            </TouchableOpacity>
          </View>

          {currentBudget.expenses.length === 0 ? (
            <TouchableOpacity
              style={styles.emptyRow}
              onPress={() => setShowAddExpense(true)}
            >
              <Text style={[Typography.body, { color: Colors.textMuted }]}>
                Add your first expense
              </Text>
            </TouchableOpacity>
          ) : (
            currentBudget.expenses.map(expense => (
              <TouchableOpacity
                key={expense.id}
                style={styles.itemRow}
                onPress={() => handleEditExpense(expense)}
              >
                <Text style={{ fontSize: 22, marginRight: 12 }}>
                  {CategoryEmojis[expense.category] ?? '📦'}
                </Text>
                <View style={{ flex: 1 }}>
                  <View style={styles.itemNameRow}>
                    <Text style={[Typography.body, { color: Colors.text, flex: 1 }]} numberOfLines={1}>
                      {expense.name}
                    </Text>
                    <Text style={[Typography.body, { color: Colors.text, fontWeight: '700', marginLeft: 8 }]}>
                      {formatCurrency(expense.budgeted, cur)}
                    </Text>
                  </View>
                  <View style={styles.badgeRow}>
                    {expense.isEstimate && (
                      <View style={styles.estimateBadge}>
                        <Text style={styles.estimateBadgeText}>EST</Text>
                      </View>
                    )}
                    <View style={[styles.tag, { backgroundColor: CategoryColors[expense.category] + '33', borderColor: CategoryColors[expense.category] + '88' }]}>
                      <Text style={{ fontSize: 10, color: CategoryColors[expense.category], fontWeight: '600' }}>
                        {expense.category}
                      </Text>
                    </View>
                    {expense.isRecurring && (
                      <View style={[styles.tag, { backgroundColor: Colors.primary + '22', borderColor: Colors.primary + '55' }]}>
                        <Text style={{ fontSize: 10, color: Colors.primary, fontWeight: '600' }}>recurring</Text>
                      </View>
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => removeExpense(expense.id)}
                >
                  <Text style={{ color: Colors.danger, fontSize: 18 }}>✕</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          )}

          {currentBudget.expenses.length > 0 && (
            <View style={styles.totalRow}>
              <Text style={[Typography.body, { color: Colors.textSecondary }]}>Total Budgeted</Text>
              <Text style={[Typography.h5, { color: Colors.text }]}>
                {formatCurrency(totalBudgeted, cur)}
              </Text>
            </View>
          )}
        </View>

        {/* Add to Savings CTA */}
        {remaining > 0.01 && monthlyIncome > 0 && (
          <TouchableOpacity style={styles.savingsBtn} onPress={openSavingsModal}>
            <Text style={{ fontSize: 20 }}>💰</Text>
            <Text style={[Typography.h5, { color: Colors.white, marginLeft: 10 }]}>
              Add {formatCurrency(remaining, cur)} to Savings
            </Text>
          </TouchableOpacity>
        )}

        {/* Balanced confirmation */}
        {isBalanced && currentBudget.expenses.length > 0 && (
          <View style={styles.balancedBanner}>
            <Text style={[Typography.h5, { color: Colors.success }]}>
              ✅ Every {cur === '£' ? 'pound' : cur === '$' ? 'dollar' : 'euro'} has a purpose — budget balanced!
            </Text>
          </View>
        )}

        {/* Over-assigned warning */}
        {remaining < -0.01 && (
          <View style={styles.overBanner}>
            <Text style={[Typography.body, { color: Colors.danger }]}>
              ⚠️ You've assigned {formatCurrency(Math.abs(remaining), cur)} more than your income. Remove or reduce an expense.
            </Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Edit Income Modal */}
      <Modal visible={showEditIncome} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: 8 }]}>
              Monthly Income
            </Text>
            <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: Spacing.md }]}>
              Enter your total take-home income per month.
            </Text>
            <TextInput
              style={styles.input}
              placeholder={`Amount (${cur})`}
              placeholderTextColor={Colors.textMuted}
              value={incomeInput}
              onChangeText={setIncomeInput}
              keyboardType="decimal-pad"
              autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowEditIncome(false)}>
                <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveIncome}>
                <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add to Savings Modal */}
      <Modal visible={showSavingsModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalCard} keyboardShouldPersistTaps="handled">

            {savingsStep === 'pick' ? (
              <>
                <Text style={[Typography.h4, { color: Colors.text, marginBottom: 4 }]}>
                  Add {formatCurrency(remaining, cur)} to Savings
                </Text>
                <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: Spacing.md }]}>
                  Allocate your remaining budget to a savings goal.
                </Text>

                {savingsGoals.length > 0 && (
                  <>
                    <Text style={[Typography.label, { color: Colors.textSecondary, marginBottom: 10 }]}>
                      Existing Goals
                    </Text>
                    {savingsGoals.map(goal => {
                      const pct = goal.targetAmount > 0 ? Math.min(goal.currentAmount / goal.targetAmount, 1) : 0;
                      return (
                        <TouchableOpacity
                          key={goal.id}
                          style={styles.goalPickRow}
                          onPress={() => handleAllocateToGoal(goal.id)}
                        >
                          <Text style={{ fontSize: 24, marginRight: 12 }}>{goal.emoji}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={[Typography.body, { color: Colors.text }]}>{goal.name}</Text>
                            <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                              {formatCurrency(goal.currentAmount, cur)} / {formatCurrency(goal.targetAmount, cur)} · {Math.round(pct * 100)}%
                            </Text>
                          </View>
                          <Text style={[Typography.bodySmall, { color: Colors.primary }]}>Add ›</Text>
                        </TouchableOpacity>
                      );
                    })}
                    <View style={styles.divider} />
                  </>
                )}

                <TouchableOpacity
                  style={styles.newGoalRow}
                  onPress={() => setSavingsStep('create')}
                >
                  <Text style={{ fontSize: 24, marginRight: 12 }}>✨</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[Typography.body, { color: Colors.text }]}>Create a new savings goal</Text>
                    <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                      Set a target and start saving towards it
                    </Text>
                  </View>
                  <Text style={[Typography.bodySmall, { color: Colors.primary }]}>›</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.cancelBtn, { marginTop: 16 }]}
                  onPress={() => setShowSavingsModal(false)}
                >
                  <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity onPress={() => setSavingsStep('pick')} style={{ marginBottom: 12 }}>
                  <Text style={[Typography.bodySmall, { color: Colors.primary }]}>‹ Back</Text>
                </TouchableOpacity>
                <Text style={[Typography.h4, { color: Colors.text, marginBottom: 4 }]}>New Savings Goal</Text>
                <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: Spacing.md }]}>
                  {formatCurrency(remaining, cur)} will be added as your first contribution.
                </Text>

                {/* Emoji picker row */}
                <Text style={[Typography.label, { color: Colors.textSecondary, marginBottom: 8 }]}>Emoji</Text>
                <View style={[styles.categoryGrid, { marginBottom: 12 }]}>
                  {['🎯','🏠','✈️','🚗','💍','📚','🏋️','🎓','🌴','💻','🎸','🐾'].map(e => (
                    <TouchableOpacity
                      key={e}
                      style={[
                        styles.catBtn,
                        newGoalEmoji === e && { borderColor: Colors.primary, backgroundColor: Colors.primary + '33' },
                      ]}
                      onPress={() => setNewGoalEmoji(e)}
                    >
                      <Text style={{ fontSize: 22 }}>{e}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TextInput
                  style={styles.input}
                  placeholder="Goal name (e.g. Holiday, New Car)"
                  placeholderTextColor={Colors.textMuted}
                  value={newGoalName}
                  onChangeText={setNewGoalName}
                />
                <TextInput
                  style={styles.input}
                  placeholder={`Target amount (${cur})`}
                  placeholderTextColor={Colors.textMuted}
                  value={newGoalAmount}
                  onChangeText={text => setNewGoalAmount(text.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                />

                <Text style={[Typography.label, { color: Colors.textSecondary, marginBottom: 8 }]}>Time Range</Text>
                <View style={[styles.categoryGrid, { marginBottom: 16 }]}>
                  {([
                    { label: '1 Month', value: '1month' as SavingsTimeRange },
                    { label: '3 Months', value: '3months' as SavingsTimeRange },
                    { label: '6 Months', value: '6months' as SavingsTimeRange },
                    { label: '1 Year', value: '1year' as SavingsTimeRange },
                  ]).map(opt => (
                    <TouchableOpacity
                      key={opt.value}
                      style={[
                        styles.timeRangeBtn,
                        newGoalTimeRange === opt.value && { borderColor: Colors.primary, backgroundColor: Colors.primary + '33' },
                      ]}
                      onPress={() => setNewGoalTimeRange(opt.value)}
                    >
                      <Text style={[Typography.bodySmall, {
                        color: newGoalTimeRange === opt.value ? Colors.primary : Colors.textMuted,
                        fontWeight: '600',
                      }]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.modalBtns}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowSavingsModal(false)}>
                    <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.confirmBtn, !newGoalName.trim() && { opacity: 0.5 }]}
                    onPress={handleCreateAndAllocate}
                    disabled={!newGoalName.trim()}
                  >
                    <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>
                      Create & Save
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Add / Edit Expense Modal */}
      <Modal visible={showAddExpense} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalCard} keyboardShouldPersistTaps="handled">
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: Spacing.md }]}>
              {editingExpenseId ? 'Edit Expense' : 'Add Expense'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Name (e.g. Rent, Gas Bill, Haircut)"
              placeholderTextColor={Colors.textMuted}
              value={expenseName}
              onChangeText={setExpenseName}
            />
            <TextInput
              style={styles.input}
              placeholder={`Amount (${cur}) — numbers only`}
              placeholderTextColor={Colors.textMuted}
              value={expenseAmount}
              onChangeText={text => setExpenseAmount(text.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
            />

            {/* Estimate toggle */}
            <View style={styles.toggleRow}>
              <Switch
                value={expenseIsEstimate}
                onValueChange={setExpenseIsEstimate}
                trackColor={{ false: Colors.surfaceLighter, true: Colors.warning + '99' }}
                thumbColor={expenseIsEstimate ? Colors.warning : Colors.textMuted}
              />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={[Typography.body, { color: Colors.text }]}>Estimate amount</Text>
                <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                  For variable bills like utilities or gas
                </Text>
              </View>
              {expenseIsEstimate && (
                <View style={styles.estimateBadge}>
                  <Text style={styles.estimateBadgeText}>EST</Text>
                </View>
              )}
            </View>

            {/* Recurring toggle */}
            <View style={styles.toggleRow}>
              <Switch
                value={expenseRecurring}
                onValueChange={setExpenseRecurring}
                trackColor={{ false: Colors.surfaceLighter, true: Colors.primary + '99' }}
                thumbColor={expenseRecurring ? Colors.primary : Colors.textMuted}
              />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={[Typography.body, { color: Colors.text }]}>Recurring monthly</Text>
                <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                  Carries over automatically to new months
                </Text>
              </View>
            </View>

            {/* Category picker */}
            <Text style={[Typography.label, { color: Colors.textSecondary, marginBottom: 10 }]}>Category</Text>
            <View style={styles.categoryGrid}>
              {EXPENSE_CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.catBtn,
                    expenseCategory === cat && {
                      borderColor: CategoryColors[cat],
                      backgroundColor: CategoryColors[cat] + '33',
                    },
                  ]}
                  onPress={() => setExpenseCategory(cat)}
                >
                  <Text style={{ fontSize: 18 }}>{CategoryEmojis[cat]}</Text>
                  <Text style={{
                    fontSize: 9,
                    color: expenseCategory === cat ? CategoryColors[cat] : Colors.textMuted,
                    marginTop: 2,
                  }}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setShowAddExpense(false);
                  setEditingExpenseId(null);
                }}
              >
                <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleAddExpense}>
                <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>
                  {editingExpenseId ? 'Save Changes' : 'Add Expense'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: Spacing.md },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  newMonthBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.primary,
  },

  incomeCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.accent + '55',
  },
  incomeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editIncomeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.primary + '22',
    borderWidth: 1,
    borderColor: Colors.primary + '55',
  },

  remainingCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },

  section: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.primary + '22',
  },
  emptyRow: {
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderStyle: 'dashed',
    borderRadius: BorderRadius.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  itemNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  estimateBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.warning + '33',
    borderWidth: 1,
    borderColor: Colors.warning,
  },
  estimateBadgeText: {
    fontSize: 10,
    color: Colors.warning,
    fontWeight: '700',
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
  },
  deleteBtn: { padding: 6, marginLeft: 8 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
  },

  savingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.success,
    borderRadius: BorderRadius.round,
    padding: 16,
    marginBottom: Spacing.md,
  },
  balancedBanner: {
    backgroundColor: Colors.success + '22',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.success + '55',
    marginBottom: Spacing.md,
  },
  overBanner: {
    backgroundColor: Colors.danger + '18',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.danger + '55',
    marginBottom: Spacing.md,
  },

  goalPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  newGoalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.cardBorder,
    marginVertical: 8,
  },
  timeRangeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Modal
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
    marginBottom: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
    marginBottom: 12,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  catBtn: {
    width: '22%',
    alignItems: 'center',
    padding: 10,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.surfaceLight,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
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
