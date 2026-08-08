import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Dimensions,
  FlatList,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useUserStore } from '../../store/userStore';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { UserPreferences } from '../../types';
import { signUpWithEmail } from '../../utils/supabase';
import { COUNTRIES } from '../../constants/countries';
import { BudgieAvatar } from '../../components/BudgieAvatar';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    emoji: '💰',
    title: 'Zero-Based Budgeting',
    subtitle: 'Every pound has a purpose. Give each penny a job and watch your money work harder for you.',
    gradient: ['#6C63FF', '#4A43CC'] as [string, string],
  },
  {
    id: '2',
    emoji: '🎮',
    title: "Budgeting That's Fun",
    subtitle: 'Earn streaks, unlock badges, and level up your financial skills. Budgeting has never felt this good.',
    gradient: ['#FF6584', '#CC3366'] as [string, string],
  },
  {
    id: '3',
    emoji: '💬',
    title: 'Just Chat',
    subtitle: "Tell us \"Spent £45 on groceries\" and we'll handle the rest. No forms, no complexity.",
    gradient: ['#43D9AD', '#2DB08C'] as [string, string],
  },
  {
    id: '4',
    emoji: '🤖',
    title: 'Your AI Coach',
    subtitle: 'Premium AI that knows your budget, predicts overspending, and guides you to financial freedom.',
    gradient: ['#FFB347', '#FF8C00'] as [string, string],
  },
];

// ─── Budgie speech bubble ─────────────────────────────────────────────────────

function BudgieSpeech({ message }: { message: string }) {
  return (
    <View style={styles.budgieRow}>
      <View style={styles.budgieAvatar}>
        <BudgieAvatar size={56} />
      </View>
      <View style={styles.speechBubble}>
        <View style={styles.speechTail} />
        <Text style={[Typography.body, { color: Colors.text, lineHeight: 22 }]}>{message}</Text>
      </View>
    </View>
  );
}

// ─── Setup steps ─────────────────────────────────────────────────────────────

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <View style={styles.stepRow}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[styles.stepDot, i === current && styles.stepDotActive, i < current && styles.stepDotDone]} />
      ))}
    </View>
  );
}

interface SetupProps {
  onComplete: () => void;
}

function SetupFlow({ onComplete }: SetupProps) {
  const { completeOnboarding } = useUserStore();
  const [step, setStep] = useState(0);

  // Step 1 — Name
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  // Step 2 — Account
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 3 — Location & Currency
  const [country, setCountry] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [showCountryModal, setShowCountryModal] = useState(false);
  const [currency, setCurrency] = useState<UserPreferences['currency']>('£');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const filteredCountries = COUNTRIES.filter(c =>
    c.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const goNext = async () => {
    setError('');

    if (step === 0) {
      if (!firstName.trim() || !lastName.trim()) {
        setError('Please enter your first and last name.');
        return;
      }
      setStep(1);
      return;
    }

    if (step === 1) {
      if (!email.trim() || !email.includes('@')) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      setLoading(true);
      const { error: authError } = await signUpWithEmail(email.trim(), password);
      if (authError) {
        setError(authError);
        setLoading(false);
        return;
      }
      completeOnboarding({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        country,
        currency,
      });
      setLoading(false);
      onComplete();
    }
  };

  const budgieMessages = [
    `Hi there! I'm Budgie, your personal budget buddy! 🌟\n\nWhat's your name?`,
    `Great to meet you, ${firstName}! 👋\n\nLet's create your account so your budget is always safe.`,
    `Almost done, ${firstName}! 🎉\n\nWhere are you budgeting from, and which currency do you use?`,
  ];

  return (
    <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.setupContent}
            keyboardShouldPersistTaps="handled"
          >
            <StepIndicator current={step} total={3} />
            <BudgieSpeech message={budgieMessages[step]} />

            {/* ── Step 1: Name ── */}
            {step === 0 && (
              <View style={styles.fields}>
                <Text style={styles.fieldLabel}>First Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Alex"
                  placeholderTextColor={Colors.textMuted}
                  value={firstName}
                  onChangeText={setFirstName}
                  autoFocus
                  autoCapitalize="words"
                />
                <Text style={[styles.fieldLabel, { marginTop: Spacing.md }]}>Last Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Johnson"
                  placeholderTextColor={Colors.textMuted}
                  value={lastName}
                  onChangeText={setLastName}
                  autoCapitalize="words"
                />
              </View>
            )}

            {/* ── Step 2: Account ── */}
            {step === 1 && (
              <View style={styles.fields}>
                <Text style={styles.fieldLabel}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={Colors.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoFocus
                />
                <Text style={[styles.fieldLabel, { marginTop: Spacing.md }]}>Password</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Min. 6 characters"
                    placeholderTextColor={Colors.textMuted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword(v => !v)}
                  >
                    <Text style={{ fontSize: 18 }}>{showPassword ? '🙈' : '👁'}</Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.fieldLabel, { marginTop: Spacing.md }]}>Confirm Password</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Repeat your password"
                  placeholderTextColor={Colors.textMuted}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                />
              </View>
            )}

            {/* ── Step 3: Country + Currency ── */}
            {step === 2 && (
              <View style={styles.fields}>
                <Text style={styles.fieldLabel}>Country</Text>
                <TouchableOpacity
                  style={styles.input}
                  onPress={() => { setCountrySearch(''); setShowCountryModal(true); }}
                  activeOpacity={0.8}
                >
                  <Text style={{ color: country ? Colors.text : Colors.textMuted, fontSize: 17 }}>
                    {country || 'Select your country'}
                  </Text>
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { marginTop: Spacing.lg }]}>Currency</Text>
                <View style={styles.currencyRow}>
                  {(['£', '$', '€'] as UserPreferences['currency'][]).map(c => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.currencyBtn, currency === c && styles.currencyBtnActive]}
                      onPress={() => setCurrency(c)}
                    >
                      <Text style={[Typography.h3, { color: currency === c ? Colors.white : Colors.textSecondary }]}>
                        {c}
                      </Text>
                      <Text style={[Typography.caption, { color: currency === c ? 'rgba(255,255,255,0.8)' : Colors.textMuted }]}>
                        {c === '£' ? 'GBP' : c === '$' ? 'USD' : 'EUR'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* ── Error ── */}
            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>⚠️ {error}</Text>
              </View>
            )}

            {/* ── CTA Button ── */}
            <TouchableOpacity
              style={[styles.ctaBtn, loading && { opacity: 0.6 }]}
              onPress={goNext}
              disabled={loading}
            >
              <LinearGradient colors={Colors.gradientPrimary} style={styles.ctaBtnInner}>
                {loading ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={[Typography.h4, { color: Colors.white }]}>
                    {step === 2 ? 'Start Budgeting 🚀' : 'Continue →'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {step === 2 && (
              <Text style={styles.skipNote}>
                Country is optional — you can add it later in Account Info.
              </Text>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* ── Country picker modal ── */}
      <Modal visible={showCountryModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={[Typography.h4, { color: Colors.text }]}>Select Country</Text>
            <TouchableOpacity onPress={() => setShowCountryModal(false)}>
              <Text style={{ color: Colors.textMuted, fontSize: 16 }}>Done</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.modalSearch}
            placeholder="Search countries..."
            placeholderTextColor={Colors.textMuted}
            value={countrySearch}
            onChangeText={setCountrySearch}
            autoFocus
          />
          <FlatList
            data={filteredCountries}
            keyExtractor={item => item}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.countryItem}
                onPress={() => {
                  setCountry(item);
                  setShowCountryModal(false);
                }}
              >
                <Text style={[Typography.body, { color: Colors.text }]}>{item}</Text>
                {item === country && <Text style={{ color: Colors.primary }}>✓</Text>}
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </LinearGradient>
  );
}

// ─── Main OnboardingScreen ────────────────────────────────────────────────────

export function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showSetup, setShowSetup] = useState(false);
  const flatRef = useRef<FlatList>(null);

  const goToNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      flatRef.current?.scrollToIndex({ index: currentSlide + 1 });
      setCurrentSlide(currentSlide + 1);
    } else {
      setShowSetup(true);
    }
  };

  if (showSetup) {
    return <SetupFlow onComplete={() => {}} />;
  }

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={item => item.id}
        onMomentumScrollEnd={e => {
          setCurrentSlide(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
        renderItem={({ item }) => (
          <LinearGradient colors={item.gradient} style={[styles.slide, { width }]}>
            <SafeAreaView style={styles.slideContent}>
              <Text style={{ fontSize: 80, textAlign: 'center', marginBottom: 24 }}>{item.emoji}</Text>
              <Text style={[Typography.h2, { color: Colors.white, textAlign: 'center' }]}>{item.title}</Text>
              <Text style={[Typography.body, {
                color: 'rgba(255,255,255,0.85)',
                textAlign: 'center',
                marginTop: 16,
                lineHeight: 24,
                paddingHorizontal: 20,
              }]}>
                {item.subtitle}
              </Text>
            </SafeAreaView>
          </LinearGradient>
        )}
      />

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === currentSlide && styles.dotActive]} />
        ))}
      </View>

      <SafeAreaView style={styles.navBar} edges={['bottom']}>
        <TouchableOpacity style={styles.nextBtn} onPress={goToNext}>
          <Text style={[Typography.h5, { color: Colors.white }]}>
            {currentSlide === SLIDES.length - 1 ? "Let's Go! 🎉" : 'Next →'}
          </Text>
        </TouchableOpacity>
        {currentSlide < SLIDES.length - 1 && (
          <TouchableOpacity onPress={() => setShowSetup(true)}>
            <Text style={[Typography.body, { color: 'rgba(255,255,255,0.6)' }]}>Skip</Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  slide: { flex: 1 },
  slideContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    position: 'absolute',
    bottom: 130,
    width: '100%',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dotActive: {
    backgroundColor: Colors.white,
    width: 24,
  },
  navBar: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: 12,
  },
  nextBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: BorderRadius.round,
    width: '100%',
    alignItems: 'center',
  },

  // Setup flow
  setupContent: {
    padding: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: Spacing.lg,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.cardBorder,
  },
  stepDotActive: {
    backgroundColor: Colors.primary,
    width: 28,
    borderRadius: 5,
  },
  stepDotDone: {
    backgroundColor: Colors.accent,
  },

  // Budgie
  budgieRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.xl,
    gap: 12,
  },
  budgieAvatar: {
    width: 56,
    height: 73, // 56 * 1.3
    alignItems: 'center',
    justifyContent: 'center',
  },
  speechBubble: {
    flex: 1,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.lg,
    borderTopLeftRadius: 4,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  speechTail: {
    position: 'absolute',
    left: -8,
    top: 14,
    width: 0,
    height: 0,
    borderTopWidth: 8,
    borderTopColor: 'transparent',
    borderBottomWidth: 8,
    borderBottomColor: 'transparent',
    borderRightWidth: 8,
    borderRightColor: Colors.surfaceLight,
  },

  // Fields
  fields: {
    gap: 0,
  },
  fieldLabel: {
    ...Typography.label,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: 16,
    color: Colors.text,
    fontSize: 17,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyeBtn: {
    padding: 14,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  currencyBtn: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.card,
  },
  currencyBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  // CTA
  ctaBtn: {
    marginTop: Spacing.xl,
    borderRadius: BorderRadius.round,
    overflow: 'hidden',
  },
  ctaBtnInner: {
    padding: 18,
    alignItems: 'center',
  },
  skipNote: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.md,
  },

  // Error
  errorBox: {
    marginTop: Spacing.md,
    backgroundColor: Colors.danger + '22',
    borderWidth: 1,
    borderColor: Colors.danger + '66',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  errorText: {
    ...Typography.bodySmall,
    color: Colors.danger,
  },

  // Country modal
  modal: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  modalSearch: {
    margin: Spacing.md,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: 14,
    color: Colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  countryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
});
