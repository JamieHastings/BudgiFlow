import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Modal,
  FlatList,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useUserStore } from '../../store/userStore';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { UserPreferences } from '../../types';
import { updateUserEmail, updateUserPassword } from '../../utils/supabase';
import { COUNTRIES } from '../../constants/countries';
import { BudgieAvatar } from '../../components/BudgieAvatar';

// ─── Field row ────────────────────────────────────────────────────────────────

function InfoRow({
  label,
  value,
  placeholder,
  editing,
  onChangeText,
  keyboardType,
  autoCapitalize,
  secureTextEntry,
  onPress,
}: {
  label: string;
  value: string;
  placeholder?: string;
  editing: boolean;
  onChangeText?: (v: string) => void;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words';
  secureTextEntry?: boolean;
  onPress?: () => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {editing ? (
        onPress ? (
          <TouchableOpacity style={styles.rowInput} onPress={onPress} activeOpacity={0.8}>
            <Text style={{ color: value ? Colors.text : Colors.textMuted, fontSize: 16 }}>
              {value || placeholder || 'Tap to select'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TextInput
            style={styles.rowInput}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={Colors.textMuted}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize ?? 'sentences'}
            secureTextEntry={secureTextEntry}
          />
        )
      ) : (
        <Text style={[Typography.body, { color: value ? Colors.text : Colors.textMuted, flex: 1, textAlign: 'right' }]}>
          {value || '—'}
        </Text>
      )}
    </View>
  );
}

// ─── AccountInfoScreen ────────────────────────────────────────────────────────

export function AccountInfoScreen({ navigation }: any) {
  const {
    firstName, lastName, email, country, currency, updateAccount,
  } = useUserStore();

  const [editing, setEditing] = useState(false);

  // Editable local state
  const [draftFirst, setDraftFirst] = useState(firstName);
  const [draftLast, setDraftLast] = useState(lastName);
  const [draftEmail, setDraftEmail] = useState(email);
  const [draftCountry, setDraftCountry] = useState(country);
  const [draftCurrency, setDraftCurrency] = useState<UserPreferences['currency']>(currency);

  // Country modal
  const [showCountryModal, setShowCountryModal] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');

  // Password modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filteredCountries = COUNTRIES.filter(c =>
    c.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const startEditing = () => {
    setDraftFirst(firstName);
    setDraftLast(lastName);
    setDraftEmail(email);
    setDraftCountry(country);
    setDraftCurrency(currency);
    setError('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setError('');
  };

  const save = async () => {
    setError('');
    if (!draftFirst.trim() || !draftLast.trim()) {
      setError('First and last name are required.');
      return;
    }
    if (!draftEmail.trim() || !draftEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setSaving(true);

    // If email changed, update Supabase auth
    if (draftEmail.trim() !== email) {
      const { error: emailError } = await updateUserEmail(draftEmail.trim());
      if (emailError) {
        setError(`Email update failed: ${emailError}`);
        setSaving(false);
        return;
      }
    }

    updateAccount({
      firstName: draftFirst.trim(),
      lastName: draftLast.trim(),
      email: draftEmail.trim(),
      country: draftCountry,
      currency: draftCurrency,
    });

    setSaving(false);
    setEditing(false);
  };

  const changePassword = async () => {
    if (newPassword.length < 6) {
      Alert.alert('Password too short', 'Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    setPwLoading(true);
    const { error: pwError } = await updateUserPassword(newPassword);
    setPwLoading(false);
    if (pwError) {
      Alert.alert('Error', pwError);
    } else {
      Alert.alert('Success', 'Password updated successfully.');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordModal(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={{ color: Colors.primary, fontSize: 16 }}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={[Typography.h4, { color: Colors.text }]}>Account Info</Text>
        {editing ? (
          <TouchableOpacity onPress={cancelEditing}>
            <Text style={{ color: Colors.textMuted, fontSize: 16 }}>Cancel</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={startEditing}>
            <Text style={{ color: Colors.primary, fontSize: 16 }}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content}>
          {/* Budgie avatar */}
          <View style={styles.avatarSection}>
            <View style={styles.avatar}>
              <BudgieAvatar size={88} />
            </View>
            <Text style={[Typography.h4, { color: Colors.text, marginTop: 4 }]}>
              {firstName || lastName ? `${firstName} ${lastName}`.trim() : 'Your Account'}
            </Text>
            <Text style={[Typography.bodySmall, { color: Colors.textMuted, marginTop: 4 }]}>
              {email || 'No email set'}
            </Text>
          </View>

          {/* Personal info section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Personal</Text>
            <InfoRow
              label="First Name"
              value={editing ? draftFirst : firstName}
              placeholder="First name"
              editing={editing}
              onChangeText={setDraftFirst}
              autoCapitalize="words"
            />
            <InfoRow
              label="Last Name"
              value={editing ? draftLast : lastName}
              placeholder="Last name"
              editing={editing}
              onChangeText={setDraftLast}
              autoCapitalize="words"
            />
            <InfoRow
              label="Country"
              value={editing ? draftCountry : country}
              placeholder="Select country"
              editing={editing}
              onPress={() => { setCountrySearch(''); setShowCountryModal(true); }}
            />
          </View>

          {/* Account section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Account</Text>
            <InfoRow
              label="Email"
              value={editing ? draftEmail : email}
              placeholder="your@email.com"
              editing={editing}
              onChangeText={setDraftEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {!editing && (
              <TouchableOpacity
                style={styles.changePasswordBtn}
                onPress={() => {
                  setNewPassword('');
                  setConfirmPassword('');
                  setShowPasswordModal(true);
                }}
              >
                <Text style={{ color: Colors.primary, fontSize: 15 }}>Change Password</Text>
                <Text style={{ color: Colors.textMuted, fontSize: 16 }}>›</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Preferences section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preferences</Text>
            {editing ? (
              <View style={styles.currencyRow}>
                {(['£', '$', '€'] as UserPreferences['currency'][]).map(c => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.currencyBtn, draftCurrency === c && styles.currencyBtnActive]}
                    onPress={() => setDraftCurrency(c)}
                  >
                    <Text style={[Typography.h3, { color: draftCurrency === c ? Colors.white : Colors.textSecondary }]}>
                      {c}
                    </Text>
                    <Text style={[Typography.caption, { color: draftCurrency === c ? 'rgba(255,255,255,0.8)' : Colors.textMuted }]}>
                      {c === '£' ? 'GBP' : c === '$' ? 'USD' : 'EUR'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Currency</Text>
                <Text style={[Typography.body, { color: Colors.text }]}>
                  {currency} · {currency === '£' ? 'GBP' : currency === '$' ? 'USD' : 'EUR'}
                </Text>
              </View>
            )}
          </View>

          {/* Error */}
          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
            </View>
          )}

          {/* Save button */}
          {editing && (
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={save}
              disabled={saving}
            >
              <LinearGradient colors={Colors.gradientPrimary} style={styles.saveBtnInner}>
                {saving ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={[Typography.h4, { color: Colors.white }]}>Save Changes</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Country picker modal */}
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
                  setDraftCountry(item);
                  setShowCountryModal(false);
                }}
              >
                <Text style={[Typography.body, { color: Colors.text }]}>{item}</Text>
                {item === draftCountry && <Text style={{ color: Colors.primary }}>✓</Text>}
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>

      {/* Change password modal */}
      <Modal visible={showPasswordModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={[Typography.h4, { color: Colors.text }]}>Change Password</Text>
            <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
              <Text style={{ color: Colors.textMuted, fontSize: 16 }}>Cancel</Text>
            </TouchableOpacity>
          </View>
          <View style={{ padding: Spacing.lg, gap: Spacing.md }}>
            <View style={styles.budgieHint}>
              <Text style={{ fontSize: 24 }}>🦜</Text>
              <Text style={[Typography.bodySmall, { color: Colors.textSecondary, flex: 1, marginLeft: 12 }]}>
                Choose a strong password with at least 6 characters.
              </Text>
            </View>
            <Text style={styles.rowLabel}>New Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.rowInput, { flex: 1 }]}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Min. 6 characters"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!showPw}
                autoFocus
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPw(v => !v)}>
                <Text style={{ fontSize: 18 }}>{showPw ? '🙈' : '👁'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.rowLabel, { marginTop: Spacing.sm }]}>Confirm Password</Text>
            <TextInput
              style={styles.rowInput}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Repeat new password"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showPw}
            />
            <TouchableOpacity
              style={[styles.saveBtn, { marginTop: Spacing.md }, pwLoading && { opacity: 0.6 }]}
              onPress={changePassword}
              disabled={pwLoading}
            >
              <LinearGradient colors={Colors.gradientPrimary} style={styles.saveBtnInner}>
                {pwLoading ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={[Typography.h4, { color: Colors.white }]}>Update Password</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  backBtn: {
    minWidth: 60,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  avatar: {
    width: 88,
    height: 114, // 88 * 1.3
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  sectionTitle: {
    ...Typography.label,
    color: Colors.textMuted,
    padding: Spacing.md,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
  },
  rowLabel: {
    ...Typography.label,
    color: Colors.textSecondary,
    minWidth: 90,
  },
  rowInput: {
    flex: 1,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginLeft: 8,
  },
  changePasswordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 10,
    padding: Spacing.md,
    paddingTop: 0,
  },
  currencyBtn: {
    flex: 1,
    alignItems: 'center',
    padding: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.surfaceLight,
  },
  currencyBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  errorBox: {
    backgroundColor: Colors.danger + '22',
    borderWidth: 1,
    borderColor: Colors.danger + '66',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.bodySmall,
    color: Colors.danger,
  },
  saveBtn: {
    borderRadius: BorderRadius.round,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  saveBtnInner: {
    padding: 18,
    alignItems: 'center',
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

  // Password modal
  budgieHint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  passwordRow: {
    flexDirection: 'row',
    gap: 8,
  },
  eyeBtn: {
    padding: 12,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
});
