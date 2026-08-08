import React, { useState, useMemo } from 'react';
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
import Svg, { Path, Line, Text as SvgText } from 'react-native-svg';
import { useBudgetStore } from '../../store/budgetStore';
import { useUserStore } from '../../store/userStore';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { SavingsGoal, SavingsTimeRange } from '../../types';
import { formatCurrency } from '../../utils/budgetCalculations';

const GOAL_COLORS = [
  Colors.primary,
  Colors.accent,
  Colors.secondary,
  Colors.warning,
  Colors.gold,
  '#A855F7',
  '#06B6D4',
  '#10B981',
];

const TIME_RANGES: { label: string; value: SavingsTimeRange; months: number }[] = [
  { label: '1 Month', value: '1month', months: 1 },
  { label: '3 Months', value: '3months', months: 3 },
  { label: '6 Months', value: '6months', months: 6 },
  { label: '1 Year', value: '1year', months: 12 },
];

const EMOJIS = ['🎯', '🏠', '🚗', '✈️', '💻', '💍', '🎓', '🏖️', '💰', '🛒', '🎮', '🌟'];

function getDeadline(timeRange: SavingsTimeRange): string {
  const now = new Date();
  const months = TIME_RANGES.find(t => t.value === timeRange)?.months ?? 1;
  now.setMonth(now.getMonth() + months);
  return now.toISOString();
}

function getMonthlyTarget(goal: SavingsGoal): number {
  const months = TIME_RANGES.find(t => t.value === goal.timeRange)?.months ?? 1;
  return goal.targetAmount / months;
}

function getExpectedByNow(goal: SavingsGoal): number {
  const createdAt = new Date(goal.createdAt).getTime();
  const deadline = new Date(goal.deadline).getTime();
  const now = Date.now();
  const totalDuration = deadline - createdAt;
  if (totalDuration <= 0) return goal.targetAmount;
  const elapsed = Math.max(0, now - createdAt);
  const fraction = Math.min(elapsed / totalDuration, 1);
  return goal.targetAmount * fraction;
}

function isOffTrack(goal: SavingsGoal): boolean {
  const expected = getExpectedByNow(goal);
  return goal.currentAmount < expected * 0.9; // 10% tolerance
}

function getDaysLeft(goal: SavingsGoal): number {
  const diff = new Date(goal.deadline).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

// Simple bar chart for contributions
function ContributionGraph({
  contributions,
  color,
  currency,
}: {
  contributions: SavingsGoal['contributions'];
  color: string;
  currency: string;
}) {
  const last12 = contributions.slice(-12);
  if (!last12.length) {
    return (
      <View style={styles.emptyGraph}>
        <Text style={[Typography.body, { color: Colors.textMuted }]}>No contributions yet</Text>
      </View>
    );
  }

  const maxAbs = Math.max(...last12.map(c => Math.abs(c.amount)), 1);
  const W = 280;
  const H = 100;
  const barW = Math.floor((W - (last12.length - 1) * 4) / last12.length);
  const midY = H / 2;

  return (
    <Svg width={W} height={H + 20}>
      {/* Mid line */}
      <Line x1={0} y1={midY} x2={W} y2={midY} stroke={Colors.cardBorder} strokeWidth={1} />
      {last12.map((c, i) => {
        const x = i * (barW + 4);
        const isPos = c.amount >= 0;
        const barH = Math.max(2, (Math.abs(c.amount) / maxAbs) * (H / 2 - 4));
        const barY = isPos ? midY - barH : midY;
        return (
          <React.Fragment key={c.id}>
            <Path
              d={`M ${x} ${barY} h ${barW} v ${barH} h ${-barW} Z`}
              fill={isPos ? color : Colors.danger}
              opacity={0.85}
            />
          </React.Fragment>
        );
      })}
      {/* Labels */}
      {last12.length > 0 && (
        <>
          <SvgText x={0} y={H + 16} fill={Colors.textMuted} fontSize={9}>
            {new Date(last12[0].date).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })}
          </SvgText>
          <SvgText x={W} y={H + 16} fill={Colors.textMuted} fontSize={9} textAnchor="end">
            {new Date(last12[last12.length - 1].date).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })}
          </SvgText>
        </>
      )}
    </Svg>
  );
}

export function SavingsScreen() {
  const { savingsGoals, addSavingsGoal, updateSavingsGoal, removeSavingsGoal, addSavingsContribution } =
    useBudgetStore();
  const { currency } = useUserStore();
  const cur = currency ?? '£';

  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showContributeModal, setShowContributeModal] = useState(false);

  // Create form
  const [formName, setFormName] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formTimeRange, setFormTimeRange] = useState<SavingsTimeRange>('3months');
  const [formEmoji, setFormEmoji] = useState('🎯');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Contribute form
  const [contributeAmount, setContributeAmount] = useState('');
  const [contributeNote, setContributeNote] = useState('');
  const [contributeType, setContributeType] = useState<'add' | 'withdraw'>('add');

  const selectedGoal = savingsGoals.find(g => g.id === selectedGoalId) ?? null;
  const goalColor = (id: string) => GOAL_COLORS[savingsGoals.findIndex(g => g.id === id) % GOAL_COLORS.length];

  const resetForm = () => {
    setFormName('');
    setFormAmount('');
    setFormTimeRange('3months');
    setFormEmoji('🎯');
    setShowEmojiPicker(false);
  };

  const handleCreateGoal = () => {
    const amount = parseFloat(formAmount);
    if (!formName.trim() || isNaN(amount) || amount <= 0) {
      Alert.alert('Missing info', 'Please enter a name and a valid target amount.');
      return;
    }
    addSavingsGoal({
      name: formName.trim(),
      emoji: formEmoji,
      targetAmount: amount,
      currentAmount: 0,
      timeRange: formTimeRange,
      deadline: getDeadline(formTimeRange),
    });
    resetForm();
    setShowCreateModal(false);
  };

  const handleContribute = () => {
    if (!selectedGoalId) return;
    const amount = parseFloat(contributeAmount);
    if (isNaN(amount) || amount <= 0) return;
    const signed = contributeType === 'withdraw' ? -amount : amount;
    addSavingsContribution(selectedGoalId, signed, contributeNote.trim() || undefined);
    setContributeAmount('');
    setContributeNote('');
    setContributeType('add');
    setShowContributeModal(false);
  };

  const handleDelete = (goal: SavingsGoal) => {
    Alert.alert(`Delete "${goal.name}"?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          removeSavingsGoal(goal.id);
          if (selectedGoalId === goal.id) setSelectedGoalId(null);
        },
      },
    ]);
  };

  const totalSaved = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[Typography.h2, { color: Colors.text }]}>Savings Goals</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowCreateModal(true)}>
            <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>+ New Goal</Text>
          </TouchableOpacity>
        </View>

        {/* Summary strip */}
        {savingsGoals.length > 0 && (
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[Typography.label, { color: Colors.textSecondary }]}>TOTAL SAVED</Text>
              <Text style={[Typography.h4, { color: Colors.accent }]}>{formatCurrency(totalSaved, cur)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[Typography.label, { color: Colors.textSecondary }]}>TOTAL TARGET</Text>
              <Text style={[Typography.h4, { color: Colors.text }]}>{formatCurrency(totalTarget, cur)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[Typography.label, { color: Colors.textSecondary }]}>GOALS</Text>
              <Text style={[Typography.h4, { color: Colors.text }]}>{savingsGoals.length}</Text>
            </View>
          </View>
        )}

        {/* Goal cards */}
        {savingsGoals.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 64 }}>🎯</Text>
            <Text style={[Typography.h3, { color: Colors.text, marginTop: 16, textAlign: 'center' }]}>
              Set your first saving goal
            </Text>
            <Text style={[Typography.body, { color: Colors.textSecondary, textAlign: 'center', marginTop: 8 }]}>
              Track progress, stay motivated, and reach your financial targets.
            </Text>
            <TouchableOpacity style={[styles.addBtn, { marginTop: 24 }]} onPress={() => setShowCreateModal(true)}>
              <Text style={[Typography.h5, { color: Colors.white }]}>Create a Goal 🚀</Text>
            </TouchableOpacity>
          </View>
        ) : (
          savingsGoals.map((goal, i) => {
            const color = GOAL_COLORS[i % GOAL_COLORS.length];
            const progress = goal.targetAmount > 0 ? goal.currentAmount / goal.targetAmount : 0;
            const expected = getExpectedByNow(goal);
            const offTrack = isOffTrack(goal);
            const daysLeft = getDaysLeft(goal);
            const monthlyTarget = getMonthlyTarget(goal);
            const isSelected = selectedGoalId === goal.id;
            const progressColor = offTrack ? Colors.danger : color;

            return (
              <TouchableOpacity
                key={goal.id}
                style={[styles.goalCard, offTrack && styles.offTrackCard, isSelected && styles.selectedCard]}
                onPress={() => setSelectedGoalId(isSelected ? null : goal.id)}
                activeOpacity={0.85}
              >
                {/* Card header */}
                <View style={styles.goalHeader}>
                  <View style={[styles.emojiBox, { backgroundColor: color + '22' }]}>
                    <Text style={{ fontSize: 28 }}>{goal.emoji}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.goalTitleRow}>
                      <Text style={[Typography.h5, { color: Colors.text, flex: 1 }]} numberOfLines={1}>
                        {goal.name}
                      </Text>
                      {offTrack && (
                        <View style={styles.alertBadge}>
                          <Text style={{ fontSize: 10, color: Colors.danger, fontWeight: '700' }}>⚠️ BEHIND</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                      {TIME_RANGES.find(t => t.value === goal.timeRange)?.label} · {daysLeft}d left
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => handleDelete(goal)} style={{ padding: 6 }}>
                    <Text style={{ color: Colors.textMuted, fontSize: 16 }}>✕</Text>
                  </TouchableOpacity>
                </View>

                {/* Progress */}
                <View style={styles.progressRow}>
                  <Text style={[Typography.h4, { color: progressColor }]}>
                    {formatCurrency(goal.currentAmount, cur)}
                  </Text>
                  <Text style={[Typography.body, { color: Colors.textSecondary }]}>
                    of {formatCurrency(goal.targetAmount, cur)}
                  </Text>
                </View>

                {/* Progress bar */}
                <View style={styles.trackBar}>
                  {/* Expected line */}
                  <View
                    style={[
                      styles.expectedLine,
                      { left: `${Math.min((expected / goal.targetAmount) * 100, 100)}%` as any },
                    ]}
                  />
                  <View
                    style={[
                      styles.fillBar,
                      {
                        width: `${Math.min(progress * 100, 100)}%` as any,
                        backgroundColor: progressColor,
                      },
                    ]}
                  />
                </View>

                {/* Track labels */}
                <View style={styles.trackLabels}>
                  <Text style={[Typography.caption, { color: Colors.textMuted }]}>
                    {Math.round(progress * 100)}% saved
                  </Text>
                  <Text style={[Typography.caption, { color: Colors.textMuted }]}>
                    {formatCurrency(monthlyTarget, cur)}/mo target
                  </Text>
                </View>

                {/* On-track / off-track message */}
                {offTrack ? (
                  <Text style={[Typography.bodySmall, { color: Colors.danger, marginTop: 6 }]}>
                    🔴 You should have {formatCurrency(expected, cur)} saved by now. You're{' '}
                    {formatCurrency(expected - goal.currentAmount, cur)} behind.
                  </Text>
                ) : progress < 1 ? (
                  <Text style={[Typography.bodySmall, { color: Colors.success, marginTop: 6 }]}>
                    ✅ On track! Keep it up.
                  </Text>
                ) : (
                  <Text style={[Typography.bodySmall, { color: Colors.gold, marginTop: 6 }]}>
                    🏆 Goal reached! Congratulations!
                  </Text>
                )}

                {/* Expanded: contribution graph + actions */}
                {isSelected && (
                  <View style={styles.expanded}>
                    <View style={styles.divider} />

                    <Text style={[Typography.label, { color: Colors.textSecondary, marginBottom: 10 }]}>
                      CONTRIBUTION HISTORY
                    </Text>
                    <ContributionGraph
                      contributions={goal.contributions}
                      color={color}
                      currency={cur}
                    />

                    {/* Match indicator */}
                    <View style={styles.matchRow}>
                      <View style={styles.matchItem}>
                        <Text style={[Typography.caption, { color: Colors.textSecondary }]}>Saved so far</Text>
                        <Text style={[Typography.h5, { color: progressColor }]}>
                          {formatCurrency(goal.currentAmount, cur)}
                        </Text>
                      </View>
                      <Text style={{ color: Colors.textMuted, fontSize: 20 }}>vs</Text>
                      <View style={styles.matchItem}>
                        <Text style={[Typography.caption, { color: Colors.textSecondary }]}>Expected by now</Text>
                        <Text style={[Typography.h5, { color: Colors.text }]}>
                          {formatCurrency(expected, cur)}
                        </Text>
                      </View>
                    </View>

                    {/* Action buttons */}
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: color }]}
                        onPress={() => {
                          setContributeType('add');
                          setShowContributeModal(true);
                        }}
                      >
                        <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>+ Add Money</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: Colors.surfaceLighter }]}
                        onPress={() => {
                          setContributeType('withdraw');
                          setShowContributeModal(true);
                        }}
                      >
                        <Text style={[Typography.body, { color: Colors.text }]}>− Withdraw</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Create Goal Modal */}
      <Modal visible={showCreateModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalCard} keyboardShouldPersistTaps="handled">
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: Spacing.md }]}>
              New Saving Goal
            </Text>

            {/* Emoji picker */}
            <TouchableOpacity
              style={styles.emojiPickerBtn}
              onPress={() => setShowEmojiPicker(v => !v)}
            >
              <Text style={{ fontSize: 36 }}>{formEmoji}</Text>
              <Text style={[Typography.bodySmall, { color: Colors.primary, marginTop: 4 }]}>
                {showEmojiPicker ? 'Close' : 'Change'}
              </Text>
            </TouchableOpacity>
            {showEmojiPicker && (
              <View style={styles.emojiGrid}>
                {EMOJIS.map(e => (
                  <TouchableOpacity
                    key={e}
                    style={[styles.emojiOption, formEmoji === e && { backgroundColor: Colors.primary + '33' }]}
                    onPress={() => { setFormEmoji(e); setShowEmojiPicker(false); }}
                  >
                    <Text style={{ fontSize: 28 }}>{e}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TextInput
              style={styles.input}
              placeholder="Goal name (e.g. Holiday, New Car)"
              placeholderTextColor={Colors.textMuted}
              value={formName}
              onChangeText={setFormName}
            />
            <TextInput
              style={styles.input}
              placeholder={`Target amount (${cur})`}
              placeholderTextColor={Colors.textMuted}
              value={formAmount}
              onChangeText={t => setFormAmount(t.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
            />

            {/* Time range picker */}
            <Text style={[Typography.label, { color: Colors.textSecondary, marginBottom: 10 }]}>TIME RANGE</Text>
            <View style={styles.timeRangeRow}>
              {TIME_RANGES.map(t => (
                <TouchableOpacity
                  key={t.value}
                  style={[styles.timeBtn, formTimeRange === t.value && styles.timeBtnActive]}
                  onPress={() => setFormTimeRange(t.value)}
                >
                  <Text
                    style={[
                      Typography.bodySmall,
                      { color: formTimeRange === t.value ? Colors.white : Colors.textSecondary, fontWeight: '600' },
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Preview */}
            {formAmount && !isNaN(parseFloat(formAmount)) && (
              <View style={styles.preview}>
                <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                  Monthly target:{' '}
                  <Text style={{ color: Colors.accent, fontWeight: '700' }}>
                    {formatCurrency(
                      parseFloat(formAmount) / (TIME_RANGES.find(t => t.value === formTimeRange)?.months ?? 1),
                      cur
                    )}
                  </Text>
                </Text>
              </View>
            )}

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => { resetForm(); setShowCreateModal(false); }}
              >
                <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleCreateGoal}>
                <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>Create Goal 🎯</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Contribute Modal */}
      <Modal visible={showContributeModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: 8 }]}>
              {contributeType === 'add' ? '+ Add Money' : '− Withdraw'}
            </Text>
            {selectedGoal && (
              <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: Spacing.md }]}>
                {selectedGoal.emoji} {selectedGoal.name} · Currently{' '}
                {formatCurrency(selectedGoal.currentAmount, cur)}
              </Text>
            )}
            <TextInput
              style={styles.input}
              placeholder={`Amount (${cur})`}
              placeholderTextColor={Colors.textMuted}
              value={contributeAmount}
              onChangeText={t => setContributeAmount(t.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              autoFocus
            />
            <TextInput
              style={styles.input}
              placeholder="Note (optional)"
              placeholderTextColor={Colors.textMuted}
              value={contributeNote}
              onChangeText={setContributeNote}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setContributeAmount('');
                  setContributeNote('');
                  setShowContributeModal(false);
                }}
              >
                <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleContribute}>
                <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>
                  {contributeType === 'add' ? 'Add' : 'Withdraw'}
                </Text>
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
  scroll: { flex: 1 },
  content: { padding: Spacing.md },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  addBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: BorderRadius.round,
  },

  summaryRow: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 8,
  },
  summaryItem: { flex: 1, alignItems: 'center' },

  empty: { alignItems: 'center', paddingVertical: 60 },

  goalCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  offTrackCard: {
    borderColor: Colors.danger + '66',
    backgroundColor: Colors.danger + '08',
  },
  selectedCard: {
    borderColor: Colors.primary + '66',
  },

  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  emojiBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertBadge: {
    backgroundColor: Colors.danger + '22',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.danger + '66',
  },

  progressRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 10,
  },
  trackBar: {
    height: 10,
    backgroundColor: Colors.surfaceLighter,
    borderRadius: BorderRadius.round,
    overflow: 'hidden',
    marginBottom: 6,
    position: 'relative',
  },
  fillBar: {
    height: 10,
    borderRadius: BorderRadius.round,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  expectedLine: {
    position: 'absolute',
    top: 0,
    width: 2,
    height: 10,
    backgroundColor: Colors.white,
    zIndex: 2,
    opacity: 0.7,
  },
  trackLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  expanded: { marginTop: 12 },
  divider: {
    height: 1,
    backgroundColor: Colors.cardBorder,
    marginBottom: 16,
  },

  emptyGraph: {
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },

  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: 12,
    marginTop: 12,
    marginBottom: 16,
  },
  matchItem: { alignItems: 'center', gap: 4 },

  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: BorderRadius.round,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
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
  emojiPickerBtn: {
    alignSelf: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
    justifyContent: 'center',
  },
  emojiOption: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.surfaceLight,
  },

  timeRangeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  timeBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.surfaceLight,
  },
  timeBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  preview: {
    backgroundColor: Colors.surfaceLighter,
    borderRadius: BorderRadius.md,
    padding: 12,
    marginBottom: 16,
  },

  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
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
