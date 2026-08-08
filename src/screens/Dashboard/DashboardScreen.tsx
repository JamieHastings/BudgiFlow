import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useBudgetStore } from '../../store/budgetStore';
import { useGamificationStore } from '../../store/gamificationStore';
import { useUserStore } from '../../store/userStore';
import {
  getTotalIncome,
  getTotalSpent,
  getTotalBudgeted,
  getRemainingToBudget,
  getBudgetScore,
  formatCurrency,
  getMonthName,
} from '../../utils/budgetCalculations';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { StreakWidget } from '../../components/StreakWidget';
import { ScoreRing } from '../../components/ScoreRing';
import { ProgressBar } from '../../components/ProgressBar';
import { CelebrationModal } from '../../components/CelebrationModal';
import { DonutChart, DonutSlice } from '../../components/DonutChart';
import { getLevelForPoints, getProgressToNextLevel } from '../../constants/levels';
import { CategoryColors, CategoryEmojis } from '../../constants/theme';
import { SavingsGoal } from '../../types';

const GOAL_COLORS = [
  Colors.primary, Colors.accent, Colors.secondary, Colors.warning,
  Colors.gold, '#A855F7', '#06B6D4', '#10B981',
];

function getExpectedByNow(goal: SavingsGoal): number {
  const now = Date.now();
  const start = new Date(goal.createdAt).getTime();
  const end = new Date(goal.deadline).getTime();
  const total = end - start;
  if (total <= 0) return goal.targetAmount;
  const elapsed = Math.max(0, Math.min(now - start, total));
  return goal.targetAmount * (elapsed / total);
}

function isOffTrack(goal: SavingsGoal): boolean {
  const expected = getExpectedByNow(goal);
  return goal.currentAmount < expected * 0.9;
}

export function DashboardScreen({ navigation }: any) {
  const budget = useBudgetStore(s => s.currentBudget);
  const savingsGoals = useBudgetStore(s => s.savingsGoals);
  const { checkIn, currentStreak, totalPoints, budgetScore, newlyUnlockedBadge, clearNewBadge, updateBudgetScore } = useGamificationStore();
  const { name, currency, monthlyIncome, setMonthlyIncome } = useUserStore();
  const [refreshing, setRefreshing] = useState(false);
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [incomeInput, setIncomeInput] = useState('');

  const cur = currency ?? '£';
  const income = budget ? getTotalIncome(budget) : 0;
  const spent = budget ? getTotalSpent(budget) : 0;
  const budgeted = budget ? getTotalBudgeted(budget) : 0;
  const remaining = budget ? getRemainingToBudget(budget) : 0;
  const score = budget ? getBudgetScore(budget) : 0;
  const level = getLevelForPoints(totalPoints);
  const levelProgress = getProgressToNextLevel(totalPoints);

  useEffect(() => {
    if (budget) {
      updateBudgetScore(score);
    }
  }, [budget, score, updateBudgetScore]);

  const handleCheckIn = useCallback(() => {
    const result = checkIn();
    if (result.streakContinued) {
      Alert.alert('🔥 Streak!', `You're on a ${result.newStreak}-day streak! Keep it up!`);
    } else {
      Alert.alert('✅ Checked In!', `Streak started! Come back tomorrow to keep it going.`);
    }
  }, [checkIn]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const handleSaveIncome = useCallback(() => {
    const amount = parseFloat(incomeInput);
    if (!isNaN(amount) && amount > 0) {
      setMonthlyIncome(amount);
    }
    setShowIncomeModal(false);
    setIncomeInput('');
  }, [incomeInput, setMonthlyIncome]);

  const unpaidExpenses = budget?.expenses.filter(e => !e.isPaid && e.isRecurring) ?? [];
  const spentPercent = budgeted > 0 ? spent / budgeted : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
              {getMonthName(budget?.month ?? new Date().getMonth())} {budget?.year ?? new Date().getFullYear()}
            </Text>
            <Text style={[Typography.h3, { color: Colors.text }]}>
              {name ? `Hey ${name} 👋` : 'Your Budget'}
            </Text>
          </View>
          <StreakWidget streak={currentStreak} compact />
        </View>

        {/* Monthly Income Row */}
        <TouchableOpacity
          style={styles.incomeRow}
          onPress={() => {
            setIncomeInput(monthlyIncome > 0 ? monthlyIncome.toString() : '');
            setShowIncomeModal(true);
          }}
        >
          <View>
            <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>Monthly Income</Text>
            <Text style={[Typography.h4, { color: Colors.accent }]}>
              {monthlyIncome > 0 ? formatCurrency(monthlyIncome, cur) : 'Tap to set income'}
            </Text>
          </View>
          <Text style={[Typography.bodySmall, { color: Colors.primary }]}>Edit ›</Text>
        </TouchableOpacity>

        {/* Main Budget Card */}
        <LinearGradient
          colors={remaining >= 0 ? Colors.gradientPrimary : Colors.gradientDanger}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.mainCard}
        >
          <Text style={[Typography.label, { color: 'rgba(255,255,255,0.75)' }]}>
            {remaining >= 0 ? 'REMAINING TO BUDGET' : 'OVER BUDGET'}
          </Text>
          <Text style={[Typography.numberLarge, { color: Colors.white }]}>
            {formatCurrency(Math.abs(remaining), cur)}
          </Text>
          <View style={styles.cardRow}>
            <View>
              <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)' }]}>Income</Text>
              <Text style={[Typography.h5, { color: Colors.white }]}>{formatCurrency(income, cur)}</Text>
            </View>
            <View>
              <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)' }]}>Budgeted</Text>
              <Text style={[Typography.h5, { color: Colors.white }]}>{formatCurrency(budgeted, cur)}</Text>
            </View>
            <View>
              <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)' }]}>Spent</Text>
              <Text style={[Typography.h5, { color: Colors.white }]}>{formatCurrency(spent, cur)}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Spending Progress */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={[Typography.h5, { color: Colors.text }]}>Spending Progress</Text>
            <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
              {Math.round(spentPercent * 100)}%
            </Text>
          </View>
          <ProgressBar
            progress={spentPercent}
            color={spentPercent > 1 ? Colors.danger : spentPercent > 0.8 ? Colors.warning : Colors.accent}
            height={12}
          />
          <Text style={[Typography.bodySmall, { color: Colors.textSecondary, marginTop: 8 }]}>
            {formatCurrency(spent, cur)} of {formatCurrency(budgeted, cur)} spent
          </Text>
        </View>

        {/* Score & Level Row */}
        <View style={styles.row}>
          <View style={[styles.card, { flex: 1, alignItems: 'center' }]}>
            <ScoreRing score={score} size={90} />
            <Text style={[Typography.label, { color: Colors.textSecondary, marginTop: 8 }]}>Budget Score</Text>
          </View>
          <View style={[styles.card, { flex: 1, alignItems: 'center' }]}>
            <Text style={{ fontSize: 36 }}>{level.emoji}</Text>
            <Text style={[Typography.h5, { color: level.color, textAlign: 'center' }]}>{level.title}</Text>
            <Text style={[Typography.label, { color: Colors.textSecondary }]}>Level {level.level}</Text>
            <ProgressBar progress={levelProgress} color={level.color} height={6} />
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
            onPress={() => navigation.navigate('Chat')}
          >
            <Text style={styles.actionEmoji}>💬</Text>
            <Text style={[Typography.bodySmall, { color: Colors.white }]}>Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.accent + 'CC' }]}
            onPress={() => navigation.navigate('Budget')}
          >
            <Text style={styles.actionEmoji}>📊</Text>
            <Text style={[Typography.bodySmall, { color: Colors.white }]}>Budget</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.secondary + 'CC' }]}
            onPress={() => navigation.navigate('Expenses')}
          >
            <Text style={styles.actionEmoji}>📝</Text>
            <Text style={[Typography.bodySmall, { color: Colors.white }]}>Expenses</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.warning + 'CC' }]}
            onPress={handleCheckIn}
          >
            <Text style={styles.actionEmoji}>🔥</Text>
            <Text style={[Typography.bodySmall, { color: Colors.white }]}>Check In</Text>
          </TouchableOpacity>
        </View>

        {/* Savings Goals Widget */}
        {savingsGoals.length > 0 && (() => {
          const totalSaved = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
          const slices: DonutSlice[] = savingsGoals.map((g, i) => ({
            id: g.id,
            label: g.name,
            value: g.currentAmount > 0 ? g.currentAmount : 0.001,
            color: GOAL_COLORS[i % GOAL_COLORS.length],
          }));
          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('More', { screen: 'Savings' })}
            >
              <View style={styles.cardHeader}>
                <Text style={[Typography.h5, { color: Colors.text }]}>Savings Goals</Text>
                <Text style={[Typography.bodySmall, { color: Colors.primary }]}>See all ›</Text>
              </View>
              <View style={{ alignItems: 'center', marginVertical: 8 }}>
                <DonutChart
                  slices={slices}
                  size={180}
                  thickness={34}
                  centerText={formatCurrency(totalSaved, cur)}
                  centerSubText="total saved"
                />
              </View>
              {savingsGoals.map((g, i) => {
                const pct = g.targetAmount > 0 ? Math.min(g.currentAmount / g.targetAmount, 1) : 0;
                const offTrack = isOffTrack(g);
                return (
                  <View key={g.id} style={styles.savingsGoalRow}>
                    <View style={[styles.goalDot, { backgroundColor: GOAL_COLORS[i % GOAL_COLORS.length] }]} />
                    <Text style={{ fontSize: 16, marginRight: 6 }}>{g.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                        <Text style={[Typography.body, { color: offTrack ? Colors.danger : Colors.text }]}>{g.name}</Text>
                        <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                          {Math.round(pct * 100)}%
                        </Text>
                      </View>
                      <ProgressBar
                        progress={pct}
                        color={offTrack ? Colors.danger : GOAL_COLORS[i % GOAL_COLORS.length]}
                        height={5}
                      />
                      {offTrack && (
                        <Text style={[Typography.caption, { color: Colors.danger, marginTop: 2 }]}>Behind target</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </TouchableOpacity>
          );
        })()}

        {/* Unpaid Bills Prompt */}
        {unpaidExpenses.length > 0 && (
          <View style={styles.card}>
            <Text style={[Typography.h5, { color: Colors.text, marginBottom: 12 }]}>
              📋 Still to pay this month
            </Text>
            {unpaidExpenses.slice(0, 3).map(e => (
              <TouchableOpacity
                key={e.id}
                style={styles.unpaidRow}
                onPress={() => navigation.navigate('Expenses')}
              >
                <Text style={{ fontSize: 20 }}>{CategoryEmojis[e.category] ?? '📦'}</Text>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[Typography.body, { color: Colors.text }]}>{e.name}</Text>
                  <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                    {formatCurrency(e.budgeted, cur)}
                  </Text>
                </View>
                <View style={styles.unpaidBadge}>
                  <Text style={{ fontSize: 10, color: Colors.warning, fontWeight: '700' }}>UNPAID</Text>
                </View>
              </TouchableOpacity>
            ))}
            {unpaidExpenses.length > 3 && (
              <Text style={[Typography.bodySmall, { color: Colors.textSecondary, marginTop: 8 }]}>
                +{unpaidExpenses.length - 3} more
              </Text>
            )}
          </View>
        )}

        {/* Recent Expenses */}
        {budget && budget.expenses.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={[Typography.h5, { color: Colors.text }]}>Expense Categories</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Expenses')}>
                <Text style={[Typography.bodySmall, { color: Colors.primary }]}>See all</Text>
              </TouchableOpacity>
            </View>
            {budget.expenses.slice(0, 5).map(e => {
              const pct = e.budgeted > 0 ? e.spent / e.budgeted : 0;
              const barColor = pct > 1 ? Colors.danger : pct > 0.8 ? Colors.warning : CategoryColors[e.category] ?? Colors.primary;
              return (
                <View key={e.id} style={styles.expenseRow}>
                  <Text style={{ fontSize: 18, width: 28 }}>{CategoryEmojis[e.category] ?? '📦'}</Text>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <View style={styles.expenseTop}>
                      <Text style={[Typography.body, { color: Colors.text }]}>{e.name}</Text>
                      <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                        {formatCurrency(e.spent, cur)} / {formatCurrency(e.budgeted, cur)}
                      </Text>
                    </View>
                    <ProgressBar progress={pct} color={barColor} height={5} />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Empty state */}
        {(!budget || budget.expenses.length === 0) && (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 64 }}>💰</Text>
            <Text style={[Typography.h3, { color: Colors.text, textAlign: 'center', marginTop: 16 }]}>
              Let's build your budget!
            </Text>
            <Text style={[Typography.body, { color: Colors.textSecondary, textAlign: 'center', marginTop: 8 }]}>
              Assign every pound a purpose and take control of your money.
            </Text>
            <TouchableOpacity
              style={[styles.ctaBtn, { marginTop: 24 }]}
              onPress={() => navigation.navigate('Budget')}
            >
              <Text style={[Typography.h5, { color: Colors.white }]}>Start Building 🚀</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <Modal visible={showIncomeModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: 8 }]}>
              Monthly Income
            </Text>
            <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: 16 }]}>
              Your total take-home pay per month.
            </Text>
            <TextInput
              style={styles.input}
              placeholder={`Amount (${cur})`}
              placeholderTextColor={Colors.textMuted}
              value={incomeInput}
              onChangeText={text => setIncomeInput(text.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              autoFocus
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowIncomeModal(false)}>
                <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveIncome}>
                <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <CelebrationModal
        visible={!!newlyUnlockedBadge}
        badge={newlyUnlockedBadge}
        onDismiss={clearNewBadge}
      />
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
  mainCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  quickActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    borderRadius: BorderRadius.lg,
  },
  actionEmoji: { fontSize: 24, marginBottom: 4 },
  unpaidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  unpaidBadge: {
    backgroundColor: Colors.warning + '22',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.warning,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  savingsGoalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  goalDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  expenseTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  emptyState: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  ctaBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: BorderRadius.round,
  },
  incomeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.accent + '44',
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
