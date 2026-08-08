import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Reminder } from '../../types';
import { Colors, Typography, Spacing, BorderRadius } from '../../constants/theme';
import { loadData, saveData } from '../../utils/storage';

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const PRESET_REMINDERS: Omit<Reminder, 'id' | 'notificationId'>[] = [
  { title: 'Payday!', description: 'Your income arrived — update your budget', frequency: 'monthly', time: '09:00', isEnabled: false },
  { title: 'Rent Due', description: 'Have you paid your rent this month?', frequency: 'monthly', time: '08:00', isEnabled: false },
  { title: 'Weekly Budget Check', description: 'Review your spending for the week', frequency: 'weekly', time: '18:00', isEnabled: false },
  { title: 'Savings Transfer', description: 'Time to move money into savings!', frequency: 'monthly', time: '10:00', isEnabled: false },
  { title: 'Grocery Shopping', description: 'Weekly grocery reminder', frequency: 'weekly', time: '09:00', isEnabled: false },
  { title: 'Credit Card Payment', description: 'Pay your credit card before the deadline', frequency: 'monthly', time: '09:00', isEnabled: false },
];

export function RemindersScreen() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [time, setTime] = useState('09:00');
  const [frequency, setFrequency] = useState<Reminder['frequency']>('monthly');

  useEffect(() => {
    loadData<Reminder[]>('REMINDERS').then(saved => {
      if (saved && saved.length > 0) {
        setReminders(saved);
      } else {
        // Load presets (disabled by default)
        const presets = PRESET_REMINDERS.map(r => ({ ...r, id: generateId() }));
        setReminders(presets);
        saveData('REMINDERS', presets);
      }
    });
  }, []);

  const save = (updated: Reminder[]) => {
    setReminders(updated);
    saveData('REMINDERS', updated);
  };

  const toggleReminder = (id: string) => {
    const updated = reminders.map(r =>
      r.id === id ? { ...r, isEnabled: !r.isEnabled } : r
    );
    save(updated);
  };

  const handleAddOrEdit = () => {
    if (!title.trim()) return;

    if (editing) {
      const updated = reminders.map(r =>
        r.id === editing.id ? { ...r, title, description, time, frequency } : r
      );
      save(updated);
    } else {
      const newReminder: Reminder = {
        id: generateId(),
        title,
        description,
        frequency,
        time,
        isEnabled: true,
      };
      save([...reminders, newReminder]);
    }

    setTitle('');
    setDescription('');
    setTime('09:00');
    setFrequency('monthly');
    setEditing(null);
    setShowModal(false);
  };

  const handleEdit = (r: Reminder) => {
    setEditing(r);
    setTitle(r.title);
    setDescription(r.description);
    setTime(r.time);
    setFrequency(r.frequency);
    setShowModal(true);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Reminder', 'Are you sure you want to remove this reminder?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => save(reminders.filter(r => r.id !== id)) },
    ]);
  };

  const FREQ_LABELS: Record<Reminder['frequency'], string> = {
    daily: '📅 Daily',
    weekly: '📆 Weekly',
    monthly: '🗓️ Monthly',
    custom: '⚙️ Custom',
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[Typography.h2, { color: Colors.text }]}>🔔 Reminders</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setEditing(null);
              setTitle('');
              setDescription('');
              setTime('09:00');
              setFrequency('monthly');
              setShowModal(true);
            }}
          >
            <Text style={[Typography.body, { color: Colors.primary }]}>+ New</Text>
          </TouchableOpacity>
        </View>

        <Text style={[Typography.body, { color: Colors.textSecondary, marginBottom: Spacing.md }]}>
          Toggle reminders to stay on top of your budget automatically.
        </Text>

        {reminders.map(r => (
          <TouchableOpacity key={r.id} style={styles.card} onPress={() => handleEdit(r)}>
            <View style={styles.cardContent}>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.h5, { color: Colors.text }]}>{r.title}</Text>
                {r.description ? (
                  <Text style={[Typography.bodySmall, { color: Colors.textSecondary, marginTop: 2 }]}>
                    {r.description}
                  </Text>
                ) : null}
                <View style={styles.tagsRow}>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>{FREQ_LABELS[r.frequency]}</Text>
                  </View>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>⏰ {r.time}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.cardActions}>
                <Switch
                  value={r.isEnabled}
                  onValueChange={() => toggleReminder(r.id)}
                  trackColor={{ false: Colors.surfaceLighter, true: Colors.primary + '88' }}
                  thumbColor={r.isEnabled ? Colors.primary : Colors.textMuted}
                />
                <TouchableOpacity onPress={() => handleDelete(r.id)} style={styles.deleteBtn}>
                  <Text style={{ color: Colors.danger, fontSize: 16 }}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        <View style={{ height: 100 }} />
      </ScrollView>

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[Typography.h4, { color: Colors.text, marginBottom: Spacing.md }]}>
              {editing ? 'Edit Reminder' : 'New Reminder'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Reminder title"
              placeholderTextColor={Colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor={Colors.textMuted}
              value={description}
              onChangeText={setDescription}
            />
            <TextInput
              style={styles.input}
              placeholder="Time (HH:MM)"
              placeholderTextColor={Colors.textMuted}
              value={time}
              onChangeText={setTime}
            />

            <Text style={[Typography.label, { color: Colors.textSecondary, marginBottom: 10 }]}>Frequency</Text>
            <View style={styles.freqRow}>
              {(['daily', 'weekly', 'monthly', 'custom'] as Reminder['frequency'][]).map(f => (
                <TouchableOpacity
                  key={f}
                  style={[styles.freqBtn, frequency === f && styles.freqBtnActive]}
                  onPress={() => setFrequency(f)}
                >
                  <Text style={[Typography.caption, { color: frequency === f ? Colors.white : Colors.textSecondary }]}>
                    {f}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={[Typography.body, { color: Colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleAddOrEdit}>
                <Text style={[Typography.body, { color: Colors.white, fontWeight: '700' }]}>
                  {editing ? 'Save' : 'Add Reminder'}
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
    marginBottom: 8,
  },
  addBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.primary + '22',
    borderWidth: 1,
    borderColor: Colors.primary + '55',
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.surfaceLight,
  },
  tagText: { fontSize: 11, color: Colors.textSecondary },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteBtn: {
    padding: 6,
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
    marginBottom: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  freqRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  freqBtn: {
    flex: 1,
    padding: 10,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
  },
  freqBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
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
