import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBudgetStore } from '../../store/budgetStore';
import { useGamificationStore } from '../../store/gamificationStore';
import {
  getTotalIncome,
  getTotalSpent,
  getTotalBudgeted,
  getOverspentCategories,
  getUnderspentCategories,
  getSavingsRate,
  getBudgetScore,
  formatCurrency,
  getMonthName,
} from '../../utils/budgetCalculations';
import { getAISuggestion, getRecoveryPlan } from '../../utils/aiService';
import { Colors, Typography, Spacing, BorderRadius, CategoryColors, CategoryEmojis } from '../../constants/theme';
import { ScoreRing } from '../../components/ScoreRing';
import { ProgressBar } from '../../components/ProgressBar';
import { LinearGradient } from 'expo-linear-gradient';
import { useUserStore } from '../../store/userStore';

export function MonthlySummaryScreen() {
  const { currentBudget, createBudget } = useBudgetStore();
  const { completeWeeklyReview, unlockBadge, budgetScore } = useGamificationStore();
  const { isPremium } = useUserStore();

  const [aiSuggestion, setAiSuggestion] = useState('');
  const [recoveryPlan, setRecoveryPlan] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);

  if (!currentBudget) return null;

  const currency = currentBudget.currency;
  const income = getTotalIncome(currentBudget);
  const spent = getTotalSpent(currentBudget);
  const budgeted = getTotalBudgeted(currentBudget);
  const score = getBudgetScore(currentBudget);
  const savingsRate = getSavingsRate(currentBudget);
  const overspent = getOverspentCategories(currentBudget);
  const underspent = getUnderspentCategories(currentBudget);
  const totalOverspend = overspent.reduce((s, e) => s + (e.spent - e.budgeted), 0);
  const isUnderBudget = spent <= budgeted;

  useEffect(() => {
    if (isPremium && currentBudget) {
      setLoadingAI(true);
      getAISuggestion(currentBudget).then(s => {
        setAiSuggestion(s);
        setLoadingAI(false);
      });

      if (totalOverspend > 0) {
        getRecoveryPlan(currentBudget, totalOverspend).then(plan => {
          setRecoveryPlan(plan);
        });
      }
    }
  }, [isPremium, currentBudget, totalOverspend]);

  const handleCompleteReview = () => {
    completeWeeklyReview();
    unlockBadge('monthly_reviewer');
    if (isUnderBudget) unlockBadge('under_budget');
    Alert.alert('🎉 Review Complete!', 'You earned 50 points for completing your monthly review!');
  };

  const handleStartNewMonth = () => {
    Alert.alert(
      'Start New Month?',
      'This will create a new budget using your recurring expenses as a template.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start Fresh', onPress: () => createBudget(true) },
      ]
    );
  };

  const getScoreMessage = () => {
    if (score >= 80) return "Outstanding! You nailed this month's budget! 🏆";
    if (score >= 60) return "Great work! A few tweaks next month will be perfect. 💪";
    if (score >= 40) return "Good effort! Let's look at where we can improve. 📈";
    return "This was a tough month. Let's make a plan for next month! 💡";
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[Typography.h2, { color: Colors.text }]}>
          {getMonthName(currentBudget.month)} Summary
        </Text>
        <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: Spacing.md }]}>
          {currentBudget.year}
        </Text>

        {/* Score Card */}
        <LinearGradient
          colors={isUnderBudget ? Colors.gradientSuccess : Colors.gradientWarning}
          style={styles.scoreCard}
        >
          <View style={styles.scoreTop}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: Colors.white }]}>
                {isUnderBudget ? '🎉 Under Budget!' : '⚠️ Went Over'}
              </Text>
              <Text style={[Typography.body, { color: 'rgba(255,255,255,0.85)', marginTop: 6 }]}>
                {getScoreMessage()}
              </Text>
            </View>
            <ScoreRing score={score} size={90} />
          </View>
        </LinearGradient>

        {/* Financial Summary */}
        <View style={styles.card}>
          <Text style={[Typography.h4, { color: Colors.text, marginBottom: 16 }]}>💼 Financial Summary</Text>

          <View style={styles.summaryRow}>
            <Text style={[Typography.body, { color: Colors.textSecondary }]}>Total Income</Text>
            <Text style={[Typography.h5, { color: Colors.accent }]}>{formatCurrency(income, currency)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[Typography.body, { color: Colors.textSecondary }]}>Total Budgeted</Text>
            <Text style={[Typography.h5, { color: Colors.text }]}>{formatCurrency(budgeted, currency)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[Typography.body, { color: Colors.textSecondary }]}>Total Spent</Text>
            <Text style={[Typography.h5, { color: spent > budgeted ? Colors.danger : Colors.text }]}>
              {formatCurrency(spent, currency)}
            </Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryHighlight]}>
            <Text style={[Typography.h5, { color: Colors.text }]}>
              {isUnderBudget ? 'Saved' : 'Over Budget'}
            </Text>
            <Text style={[Typography.h4, { color: isUnderBudget ? Colors.success : Colors.danger }]}>
              {formatCurrency(Math.abs(budgeted - spent), currency)}
            </Text>
          </View>

          <View style={styles.savingsRate}>
            <Text style={[Typography.body, { color: Colors.textSecondary }]}>Savings Rate</Text>
            <Text style={[Typography.h5, { color: Colors.gold }]}>
              {Math.round(savingsRate * 100)}%
            </Text>
          </View>
          <ProgressBar progress={savingsRate} color={Colors.gold} height={8} />
        </View>

        {/* AI Suggestion (Premium) */}
        {isPremium && (
          <View style={[styles.card, { borderColor: Colors.primary + '66' }]}>
            <View style={styles.aiHeader}>
              <Text style={[Typography.h4, { color: Colors.text }]}>🤖 AI Insights</Text>
              <View style={styles.premiumBadge}>
                <Text style={{ fontSize: 10, color: Colors.gold, fontWeight: '700' }}>PREMIUM</Text>
              </View>
            </View>
            {loadingAI ? (
              <Text style={[Typography.body, { color: Colors.textSecondary }]}>Analysing your budget...</Text>
            ) : (
              <>
                {aiSuggestion ? (
                  <Text style={[Typography.body, { color: Colors.text, lineHeight: 22 }]}>{aiSuggestion}</Text>
                ) : null}
                {recoveryPlan && totalOverspend > 0 && (
                  <View style={[styles.recoveryBox, { marginTop: 12 }]}>
                    <Text style={[Typography.label, { color: Colors.warning, marginBottom: 8 }]}>
                      RECOVERY PLAN — {formatCurrency(totalOverspend, currency)} over
                    </Text>
                    <Text style={[Typography.body, { color: Colors.text, lineHeight: 22 }]}>{recoveryPlan}</Text>
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* Overspent Categories */}
        {overspent.length > 0 && (
          <View style={styles.card}>
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: 12 }]}>
              ⚠️ Overspent
            </Text>
            {overspent.map(e => {
              const over = e.spent - e.budgeted;
              return (
                <View key={e.id} style={styles.categoryRow}>
                  <Text style={{ fontSize: 22 }}>{CategoryEmojis[e.category]}</Text>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.catRowTop}>
                      <Text style={[Typography.body, { color: Colors.text }]}>{e.name}</Text>
                      <Text style={[Typography.body, { color: Colors.danger, fontWeight: '700' }]}>
                        +{formatCurrency(over, currency)}
                      </Text>
                    </View>
                    <ProgressBar progress={e.spent / e.budgeted} color={Colors.danger} height={5} />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Underspent (Wins) */}
        {underspent.length > 0 && (
          <View style={styles.card}>
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: 12 }]}>
              ✅ Wins This Month
            </Text>
            {underspent.map(e => {
              const saved = e.budgeted - e.spent;
              return (
                <View key={e.id} style={styles.categoryRow}>
                  <Text style={{ fontSize: 22 }}>{CategoryEmojis[e.category]}</Text>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.catRowTop}>
                      <Text style={[Typography.body, { color: Colors.text }]}>{e.name}</Text>
                      <Text style={[Typography.body, { color: Colors.success, fontWeight: '700' }]}>
                        -{formatCurrency(saved, currency)}
                      </Text>
                    </View>
                    <ProgressBar
                      progress={e.spent / e.budgeted}
                      color={CategoryColors[e.category] ?? Colors.accent}
                      height={5}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Expense Breakdown */}
        <View style={styles.card}>
          <Text style={[Typography.h4, { color: Colors.text, marginBottom: 16 }]}>📊 All Categories</Text>
          {currentBudget.expenses.map(e => {
            const pct = e.budgeted > 0 ? e.spent / e.budgeted : 0;
            const color = pct > 1 ? Colors.danger : pct > 0.8 ? Colors.warning : CategoryColors[e.category] ?? Colors.primary;
            return (
              <View key={e.id} style={styles.categoryRow}>
                <Text style={{ fontSize: 20, width: 28 }}>{CategoryEmojis[e.category]}</Text>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <View style={styles.catRowTop}>
                    <Text style={[Typography.bodySmall, { color: Colors.text }]}>{e.name}</Text>
                    <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                      {formatCurrency(e.spent, currency)} / {formatCurrency(e.budgeted, currency)}
                    </Text>
                  </View>
                  <ProgressBar progress={Math.min(pct, 1)} color={color} height={4} />
                </View>
              </View>
            );
          })}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.accent }]} onPress={handleCompleteReview}>
            <Text style={[Typography.h5, { color: Colors.white }]}>✅ Complete Review (+50pts)</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.primary, marginTop: 12 }]} onPress={handleStartNewMonth}>
            <Text style={[Typography.h5, { color: Colors.white }]}>🚀 Start New Month</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: Spacing.md },
  scoreCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  scoreTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  summaryHighlight: {
    paddingTop: 12,
    borderBottomWidth: 0,
    marginBottom: 8,
  },
  savingsRate: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginTop: 8,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  premiumBadge: {
    backgroundColor: Colors.gold + '33',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  recoveryBox: {
    backgroundColor: Colors.warning + '11',
    borderRadius: BorderRadius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.warning + '44',
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  catRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  actions: {
    marginVertical: Spacing.md,
  },
  actionBtn: {
    padding: 16,
    borderRadius: BorderRadius.round,
    alignItems: 'center',
  },
});
