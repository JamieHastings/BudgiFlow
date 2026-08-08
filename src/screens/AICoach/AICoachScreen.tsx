import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '../../store/userStore';
import { useBudgetStore } from '../../store/budgetStore';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { ChatBudgetScreen } from '../ChatBudget/ChatBudgetScreen';

export function AICoachScreen() {
  const { isPremium, setApiKey, aiApiKey } = useUserStore();
  const { currentBudget } = useBudgetStore();
  const [showApiModal, setShowApiModal] = useState(false);
  const [keyInput, setKeyInput] = useState('');

  const handleSaveKey = () => {
    if (!keyInput.trim()) return;
    setApiKey(keyInput.trim());
    setShowApiModal(false);
    setKeyInput('');
  };

  if (isPremium && aiApiKey) {
    return <ChatBudgetScreen />;
  }

  const FEATURES = [
    { emoji: '🤖', title: 'AI Budget Coach', desc: 'Personalised advice based on your spending habits' },
    { emoji: '💡', title: 'Smart Suggestions', desc: 'Know exactly where to cut back before you overspend' },
    { emoji: '🔮', title: 'Predictive Budgeting', desc: 'See your end-of-month balance before month end' },
    { emoji: '💬', title: 'AI Chat Assistant', desc: 'Ask anything — "Can I afford this?" "Where am I wasting money?"' },
    { emoji: '🧠', title: 'Behaviour Analysis', desc: 'Discover hidden spending patterns you didn\'t know about' },
    { emoji: '🚨', title: 'Recovery Plans', desc: 'Overspent? Get a personalised 3-step recovery plan instantly' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <LinearGradient colors={['#6C63FF', '#A855F7']} style={styles.hero}>
          <Text style={{ fontSize: 64, textAlign: 'center' }}>🤖</Text>
          <Text style={[Typography.h2, { color: Colors.white, textAlign: 'center', marginTop: 12 }]}>
            AI Budget Coach
          </Text>
          <Text style={[Typography.body, { color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginTop: 8, lineHeight: 22 }]}>
            Your personal financial advisor that knows your budget inside and out. Powered by Claude AI.
          </Text>
        </LinearGradient>

        {/* Features */}
        <View style={styles.featuresGrid}>
          {FEATURES.map(f => (
            <View key={f.title} style={styles.featureCard}>
              <Text style={{ fontSize: 32, marginBottom: 8 }}>{f.emoji}</Text>
              <Text style={[Typography.h5, { color: Colors.text, marginBottom: 4 }]}>{f.title}</Text>
              <Text style={[Typography.bodySmall, { color: Colors.textSecondary, lineHeight: 18 }]}>{f.desc}</Text>
            </View>
          ))}
        </View>

        {/* Setup */}
        <View style={styles.setupCard}>
          <Text style={[Typography.h4, { color: Colors.text, marginBottom: 8 }]}>
            🔑 Unlock AI Features
          </Text>
          <Text style={[Typography.body, { color: Colors.textSecondary, lineHeight: 22, marginBottom: 16 }]}>
            BudgiFlow uses the Claude AI API to power its premium features. Add your own API key to unlock everything for free — or we'll add a subscription option soon.
          </Text>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setShowApiModal(true)}
          >
            <Text style={[Typography.h5, { color: Colors.white }]}>Enter API Key 🚀</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{ marginTop: 12, alignItems: 'center' }}
            onPress={() => Linking.openURL('https://console.anthropic.com')}
          >
            <Text style={[Typography.bodySmall, { color: Colors.primary }]}>
              Get a free Claude API key at console.anthropic.com
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* API Key Modal */}
      <Modal visible={showApiModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: 8 }]}>
              Add Claude API Key
            </Text>
            <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: 16 }]}>
              Your key is stored locally on your device and never shared.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="sk-ant-..."
              placeholderTextColor={Colors.textMuted}
              value={keyInput}
              onChangeText={setKeyInput}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowApiModal(false)}>
                <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleSaveKey}>
                <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>Unlock AI ✨</Text>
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
  content: { padding: Spacing.md },
  hero: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.md,
    alignItems: 'center',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  featureCard: {
    width: '47%',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  setupCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primary + '55',
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: BorderRadius.round,
    alignItems: 'center',
  },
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
    marginBottom: 16,
    fontSize: 15,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    fontFamily: 'monospace',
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
