import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGamificationStore } from '../../store/gamificationStore';
import { useUserStore } from '../../store/userStore';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { StreakWidget } from '../../components/StreakWidget';
import { BadgeCard } from '../../components/BadgeCard';
import { ScoreRing } from '../../components/ScoreRing';
import { ProgressBar } from '../../components/ProgressBar';
import { getLevelForPoints, getProgressToNextLevel, LEVELS } from '../../constants/levels';
import { LinearGradient } from 'expo-linear-gradient';

export function AchievementsScreen() {
  const { currentStreak, longestStreak, totalPoints, budgetScore, badges } = useGamificationStore();
  const { name } = useUserStore();

  const level = getLevelForPoints(totalPoints);
  const levelProgress = getProgressToNextLevel(totalPoints);
  const nextLevel = LEVELS.find(l => l.level === level.level + 1);

  const unlockedBadges = badges.filter(b => b.isUnlocked);
  const lockedBadges = badges.filter(b => !b.isUnlocked);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[Typography.h2, { color: Colors.text, marginBottom: Spacing.md }]}>
          Achievements
        </Text>

        {/* Level Card */}
        <LinearGradient colors={[level.color + 'CC', level.color + '44']} style={styles.levelCard}>
          <View style={styles.levelTop}>
            <Text style={{ fontSize: 48 }}>{level.emoji}</Text>
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={[Typography.label, { color: 'rgba(255,255,255,0.75)' }]}>LEVEL {level.level}</Text>
              <Text style={[Typography.h3, { color: Colors.white }]}>{level.title}</Text>
              <Text style={[Typography.bodySmall, { color: 'rgba(255,255,255,0.8)', marginTop: 4 }]}>
                {totalPoints.toLocaleString()} total points
              </Text>
            </View>
          </View>
          {nextLevel && (
            <>
              <ProgressBar
                progress={levelProgress}
                color={Colors.white}
                backgroundColor="rgba(255,255,255,0.3)"
                height={8}
              />
              <View style={styles.levelProgress}>
                <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)' }]}>
                  {totalPoints} pts
                </Text>
                <Text style={[Typography.caption, { color: 'rgba(255,255,255,0.7)' }]}>
                  Next: {nextLevel.title} ({nextLevel.minPoints} pts)
                </Text>
              </View>
            </>
          )}
          {!nextLevel && (
            <Text style={[Typography.body, { color: 'rgba(255,255,255,0.9)', marginTop: 8 }]}>
              👑 Maximum level reached!
            </Text>
          )}
        </LinearGradient>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <StreakWidget streak={currentStreak} />
          </View>
          <View style={[styles.statCard, { alignItems: 'center' }]}>
            <ScoreRing score={budgetScore} size={100} />
            <Text style={[Typography.label, { color: Colors.textSecondary, marginTop: 8 }]}>
              Budget Score
            </Text>
          </View>
          <View style={[styles.statCard, { alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: 32 }}>🔥</Text>
            <Text style={[Typography.h3, { color: Colors.warning }]}>{longestStreak}</Text>
            <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>Best Streak</Text>
          </View>
        </View>

        {/* Unlocked Badges */}
        <View style={styles.section}>
          <Text style={[Typography.h4, { color: Colors.text, marginBottom: 12 }]}>
            🏆 Unlocked ({unlockedBadges.length})
          </Text>
          {unlockedBadges.length === 0 ? (
            <View style={styles.emptyBadges}>
              <Text style={{ fontSize: 36 }}>🎯</Text>
              <Text style={[Typography.body, { color: Colors.textSecondary, textAlign: 'center', marginTop: 8 }]}>
                No badges yet! Keep using BudgiFlow to earn your first one.
              </Text>
            </View>
          ) : (
            <View style={styles.badgeGrid}>
              {unlockedBadges.map(badge => (
                <BadgeCard key={badge.id} badge={badge} size="medium" />
              ))}
            </View>
          )}
        </View>

        {/* Locked Badges */}
        <View style={styles.section}>
          <Text style={[Typography.h4, { color: Colors.text, marginBottom: 12 }]}>
            🔒 Still to Earn ({lockedBadges.length})
          </Text>
          <View style={styles.badgeGrid}>
            {lockedBadges.map(badge => (
              <BadgeCard key={badge.id} badge={badge} size="medium" />
            ))}
          </View>
        </View>

        {/* Level Roadmap */}
        <View style={styles.section}>
          <Text style={[Typography.h4, { color: Colors.text, marginBottom: 16 }]}>📈 Level Roadmap</Text>
          {LEVELS.map(l => {
            const isCurrentLevel = l.level === level.level;
            const isPastLevel = l.level < level.level;
            return (
              <View key={l.level} style={[styles.levelRow, isCurrentLevel && styles.currentLevelRow]}>
                <Text style={{ fontSize: 24, width: 36 }}>{l.emoji}</Text>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={[Typography.h5, {
                      color: isPastLevel ? Colors.textMuted : isCurrentLevel ? l.color : Colors.text,
                    }]}>
                      Level {l.level}
                    </Text>
                    {isCurrentLevel && (
                      <View style={[styles.currentBadge, { backgroundColor: l.color + '33', borderColor: l.color }]}>
                        <Text style={{ fontSize: 10, color: l.color, fontWeight: '700' }}>YOU ARE HERE</Text>
                      </View>
                    )}
                    {isPastLevel && (
                      <Text style={{ fontSize: 14 }}>✅</Text>
                    )}
                  </View>
                  <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
                    {l.title} · {l.minPoints === Infinity ? '∞' : `${l.minPoints.toLocaleString()}+ pts`}
                  </Text>
                </View>
              </View>
            );
          })}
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
  levelCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  levelTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  levelProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  section: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  emptyBadges: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  currentLevelRow: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 8,
    borderBottomWidth: 0,
    marginVertical: 2,
  },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
  },
});
