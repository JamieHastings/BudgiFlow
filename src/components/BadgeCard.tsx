import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Badge } from '../types';
import { Colors, Typography, BorderRadius } from '../constants/theme';

interface Props {
  badge: Badge;
  size?: 'small' | 'medium' | 'large';
}

export function BadgeCard({ badge, size = 'medium' }: Props) {
  const isLarge = size === 'large';
  const isMedium = size === 'medium';
  const emojiSize = isLarge ? 48 : isMedium ? 36 : 24;
  const padSize = isLarge ? 20 : isMedium ? 14 : 10;

  return (
    <View style={[
      styles.container,
      { padding: padSize },
      !badge.isUnlocked && styles.locked,
    ]}>
      <Text style={[styles.emoji, { fontSize: emojiSize, opacity: badge.isUnlocked ? 1 : 0.35 }]}>
        {badge.emoji}
      </Text>
      {!badge.isUnlocked && <Text style={styles.lockIcon}>🔒</Text>}
      {size !== 'small' && (
        <>
          <Text style={[
            Typography.label,
            styles.title,
            { color: badge.isUnlocked ? Colors.text : Colors.textMuted },
          ]}>
            {badge.title}
          </Text>
          {isLarge && (
            <Text style={[Typography.bodySmall, { color: Colors.textSecondary, textAlign: 'center', marginTop: 4 }]}>
              {badge.description}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    margin: 4,
  },
  locked: {
    backgroundColor: Colors.surface + 'AA',
    borderColor: Colors.surfaceLighter,
  },
  emoji: {
    marginBottom: 6,
  },
  lockIcon: {
    position: 'absolute',
    top: 6,
    right: 6,
    fontSize: 10,
  },
  title: {
    textAlign: 'center',
    marginTop: 2,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    fontSize: 9,
  },
});
