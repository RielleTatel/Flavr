import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BiteStar } from '../../shared/BitePhoto';
import { JournalIcon } from '../../shared/JournalIcon';
import { PrimaryButton } from '../../shared/PrimaryButton';
import { CATEGORIES, formatDate, formatRating, ratingLabel, type BiteRating } from '../../shared/domain';
import { colors } from '../../shared/theme';
import { isValidLocalDate, type BiteDraft } from './draft';

export function BiteEditor({ draft, isEditing, saving, error, onChange, onBack, onSave }: {
  draft: BiteDraft;
  isEditing: boolean;
  saving: boolean;
  error: string;
  onChange: (draft: BiteDraft) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [ratingWidth, setRatingWidth] = useState(0);
  const noteInput = useRef<ComponentRef<typeof TextInput>>(null);
  const set = <K extends keyof BiteDraft>(key: K, value: BiteDraft[K]) => onChange({ ...draft, [key]: value });
  const rate = (value: number) => {
    if (!saving) set('rating', Math.max(1, Math.min(10, value)) as BiteRating);
  };
  const rateAt = (x: number) => {
    if (ratingWidth > 0) rate(Math.floor(x * 10 / ratingWidth) + 1);
  };
  const validDate = isValidLocalDate(draft.date);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={isEditing ? 'Back to bite' : 'Discard draft'} onPress={onBack} disabled={saving} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>{isEditing ? 'Edit bite' : 'Rate your bite'}</Text>
        <View style={styles.headerSpacer} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.body}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Image accessibilityLabel="Bite photo" source={{ uri: draft.photoUri }} style={styles.photo} resizeMode="cover" />
          <View style={styles.ratingPanel}>
            <View style={styles.ratingHeading}>
              <Text style={styles.ratingTitle}>How was it?</Text>
              {draft.rating ? <Text style={styles.score}>{formatRating(draft.rating)}</Text> : null}
            </View>
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel="Bite Rating"
              accessibilityHint="Adjust in half-bite steps"
              accessibilityValue={{ min: 1, max: 10, now: draft.rating ?? 1, text: draft.rating ? `${formatRating(draft.rating)}. ${ratingLabel(draft.rating)}` : 'No rating selected' }}
              accessibilityState={{ disabled: saving }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={({ nativeEvent }) => rate((draft.rating ?? 0) + (nativeEvent.actionName === 'increment' ? 1 : -1))}
              onLayout={({ nativeEvent }) => setRatingWidth(nativeEvent.layout.width)}
              onStartShouldSetResponder={() => !saving}
              onResponderGrant={({ nativeEvent }) => rateAt(nativeEvent.locationX)}
              onResponderMove={({ nativeEvent }) => rateAt(nativeEvent.locationX)}
              onResponderTerminationRequest={() => false}
            >
              <View pointerEvents="none" style={styles.stars}>
                {Array.from({ length: 5 }, (_, index) => (
                  <View key={index} style={styles.starSlot}>
                    <BiteStar index={index} rating={draft.rating} size={Math.min(42, Math.max(24, ratingWidth / 5 - 8))} />
                  </View>
                ))}
              </View>
            </View>
            <Text style={styles.ratingPhrase}>{draft.rating ? ratingLabel(draft.rating) : 'Tap or slide to rate in half bites.'}</Text>
          </View>

          <Text style={styles.label}>Dish name <Text style={styles.optional}>Optional</Text></Text>
          <TextInput accessibilityLabel="Dish name" value={draft.dishName} editable={!saving} onChangeText={(value) => set('dishName', value)} placeholder="What did you have?" placeholderTextColor={colors.journalMuted} style={styles.input} returnKeyType="next" onSubmitEditing={() => noteInput.current?.focus()} />

          <Text style={styles.label}>Note <Text style={styles.optional}>Optional</Text></Text>
          <TextInput ref={noteInput} accessibilityLabel="Note" value={draft.note} editable={!saving} onChangeText={(value) => set('note', value)} placeholder="What would you like to remember?" placeholderTextColor={colors.journalMuted} style={[styles.input, styles.note]} multiline textAlignVertical="top" />

          <Pressable accessibilityRole="button" accessibilityState={{ expanded: detailsOpen }} onPress={() => setDetailsOpen(!detailsOpen)} style={styles.detailsToggle}>
            <View style={styles.detailsCopy}>
              <Text style={styles.label}>More details</Text>
              <Text style={styles.optional}>{validDate ? formatDate(draft.date) : 'Check bite date'}{draft.category ? ` · ${draft.category}` : ''}</Text>
            </View>
            <View style={detailsOpen && styles.up}><JournalIcon name="down" /></View>
          </Pressable>
          {detailsOpen ? (
            <View style={styles.details}>
              <Text style={styles.label}>Category <Text style={styles.optional}>Optional</Text></Text>
              <View style={styles.categories}>
                {CATEGORIES.map((category) => {
                  const selected = category === draft.category;
                  return (
                    <Pressable key={category} accessibilityRole="button" accessibilityState={{ selected }} disabled={saving} onPress={() => set('category', selected ? null : category)} style={[styles.chip, selected && styles.chipSelected]}>
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{category}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.label}>Bite date</Text>
              <TextInput value={draft.date} editable={!saving} onChangeText={(value) => set('date', value)} accessibilityLabel="Bite date, year-month-day" style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor={colors.journalMuted} />
            </View>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <PrimaryButton label={saving ? 'Saving…' : 'Save bite'} disabled={saving || !draft.rating} onPress={() => {
            if (!validDate) setDetailsOpen(true);
            onSave();
          }} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  body: { flex: 1 },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, justifyContent: 'space-between' },
  back: { width: 48, height: 48, justifyContent: 'center' },
  backText: { color: colors.ube, fontSize: 32 },
  title: { color: colors.ube, fontSize: 18, fontWeight: '800' },
  headerSpacer: { width: 48 },
  content: { paddingHorizontal: 18, paddingBottom: 16, width: '100%', maxWidth: 520, alignSelf: 'center' },
  photo: { width: '100%', height: 128, borderRadius: 18, backgroundColor: colors.paleUbe },
  ratingPanel: { marginTop: 12, marginBottom: 16, padding: 12, borderRadius: 18, backgroundColor: colors.paleUbe, gap: 4 },
  ratingHeading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  ratingTitle: { color: colors.ube, fontSize: 20, fontWeight: '900' },
  score: { color: colors.ink, backgroundColor: colors.yellow, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12, overflow: 'hidden', fontWeight: '800' },
  stars: { flexDirection: 'row' },
  starSlot: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  ratingPhrase: { color: colors.ube, fontSize: 14, lineHeight: 19 },
  label: { color: colors.ube, fontSize: 14, fontWeight: '800' },
  optional: { color: colors.journalMuted, fontSize: 12, fontWeight: '500' },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.journalLine, borderRadius: 12, paddingHorizontal: 12, color: colors.ink, fontSize: 16, marginTop: 5, marginBottom: 12, backgroundColor: colors.white },
  note: { minHeight: 76, paddingTop: 10 },
  detailsToggle: { minHeight: 54, borderTopWidth: 1, borderColor: colors.journalLine, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  detailsCopy: { gap: 3, flexShrink: 1 },
  up: { transform: [{ rotate: '180deg' }] },
  details: { paddingTop: 8 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 5, marginBottom: 12 },
  chip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.paleUbe },
  chipSelected: { backgroundColor: colors.ube },
  chipText: { color: colors.ube, fontSize: 13, fontWeight: '700' },
  chipTextSelected: { color: colors.white },
  footer: { borderTopWidth: 1, borderColor: colors.journalLine, paddingHorizontal: 18, paddingVertical: 8, gap: 4, backgroundColor: colors.paper },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
});
