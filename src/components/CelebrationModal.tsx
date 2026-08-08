import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Badge } from '../types';
import { Colors, Typography, BorderRadius, Spacing } from '../constants/theme';
import { BadgeCard } from './BadgeCard';

const { width } = Dimensions.get('window');

interface Props {
  visible: boolean;
  badge?: Badge | null;
  title?: string;
  message?: string;
  onDismiss: () => void;
}

export function CelebrationModal({ visible, badge, title, message, onDismiss }: Props) {
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 5,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.5);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  const displayTitle = title ?? (badge ? `Badge Unlocked!` : '🎉 Achievement!');
  const displayMessage = message ?? (badge ? badge.description : '');

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onDismiss}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }], opacity: opacityAnim }]}>
          <Text style={styles.sparkles}>✨✨✨</Text>
          {badge && <BadgeCard badge={badge} size="large" />}
          {!badge && <Text style={styles.bigEmoji}>🎉</Text>}
          <Text style={[Typography.h3, { color: Colors.text, textAlign: 'center', marginTop: Spacing.md }]}>
            {displayTitle}
          </Text>
          <Text style={[Typography.body, { color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm }]}>
            {displayMessage}
          </Text>
          <TouchableOpacity style={styles.button} onPress={onDismiss}>
            <Text style={[Typography.h5, { color: Colors.white }]}>Awesome! 🎉</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    width: width * 0.85,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  sparkles: {
    fontSize: 28,
    marginBottom: Spacing.sm,
  },
  bigEmoji: {
    fontSize: 64,
    marginVertical: Spacing.md,
  },
  button: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: BorderRadius.round,
  },
});
