import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography, BorderRadius } from '../constants/theme';

interface Props {
  streak: number;
  compact?: boolean;
}

export function StreakWidget({ streak, compact = false }: Props) {
  const isActive = streak > 0;

  if (compact) {
    return (
      <View style={styles.compact}>
        <Text style={styles.fireSmall}>🔥</Text>
        <Text style={[Typography.h5, { color: Colors.warning }]}>{streak}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, isActive && styles.active]}>
      <Text style={styles.fire}>🔥</Text>
      <Text style={[Typography.h3, { color: Colors.warning }]}>{streak}</Text>
      <Text style={[Typography.bodySmall, { color: Colors.textSecondary }]}>
        {streak === 1 ? 'day streak' : 'day streak'}
      </Text>
      {streak >= 7 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>🏆 Week!</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 16,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  active: {
    borderColor: Colors.warning,
    borderWidth: 2,
  },
  fire: {
    fontSize: 36,
    marginBottom: 4,
  },
  fireSmall: {
    fontSize: 16,
  },
  badge: {
    marginTop: 6,
    backgroundColor: Colors.warning + '33',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
  },
  badgeText: {
    fontSize: 11,
    color: Colors.warning,
    fontWeight: '600',
  },
  compact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
