import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Bite } from '../../shared/domain';
import { colors } from '../../shared/theme';
import { ShareBite } from '../export/ShareBite';
import { PrimaryButton } from '../../shared/PrimaryButton';
import { BitePhoto } from '../../shared/BitePhoto';
import { JournalIcon } from '../../shared/JournalIcon';

export function BiteDetail({
  bite,
  placeName,
  fullPhoto,
  error,
  backLabel,
  onBack,
  onEdit,
  onTogglePhoto,
  onDelete,
  onChangePlace,
  onToggleMarker,
  saving,
}: {
  bite: Bite;
  placeName: string;
  fullPhoto: boolean;
  error: string;
  backLabel: string;
  onBack: () => void;
  onEdit: () => void;
  onTogglePhoto: () => void;
  onDelete: () => void;
  onChangePlace: () => void;
  onToggleMarker: (marker: 'surprise' | 'memorable') => void;
  saving: boolean;
}) {
  const { width } = useWindowDimensions();
  const [shareOpen, setShareOpen] = useState(false);
  const [highlightsOpen, setHighlightsOpen] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.editorHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} style={styles.backButton}>
          <Text style={styles.backGlyph}>‹</Text>
          <Text style={styles.backLabel}>{backLabel}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: highlightsOpen, disabled: saving }}
          disabled={saving}
          onPress={() => setHighlightsOpen(true)}
          style={styles.headerHighlights}
        >
          <Text style={styles.actionLabel}>Bite highlights</Text>
          <JournalIcon name="down" />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.detailContent}>
        <Pressable accessibilityRole="button" accessibilityLabel={fullPhoto ? 'Show portrait crop' : 'View full photo'} onPress={onTogglePhoto}>
          <BitePhoto bite={bite} height={Math.min((width - 42) * 1.2, 460)} fullPhoto={fullPhoto} showRatingLabel />
        </Pressable>
        {placeName || bite.category ? (
          <View style={styles.context}>
            {placeName ? <Text style={styles.metadata}>{placeName}</Text> : null}
            {bite.category ? <Text style={styles.category}>{bite.category}</Text> : null}
          </View>
        ) : null}
        {bite.note ? <Text style={styles.detailNote}>{bite.note}</Text> : null}
        {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
        <View style={styles.detailActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share bite"
            accessibilityHint="Preview photo overlays and stickers"
            onPress={() => setShareOpen(true)}
            style={({ pressed }) => [styles.shareCard, pressed && styles.sharePressed]}
          >
            <View style={styles.shareCopy}>
              <Text style={styles.shareTitle}>Share bite</Text>
              <Text style={styles.shareSubtitle}>Preview photo overlays and stickers</Text>
            </View>
            <View style={styles.shareBadge} importantForAccessibility="no">
              <View style={styles.shareArrow}>
                <View style={styles.arrowStem} />
                <View style={styles.arrowHead} />
              </View>
            </View>
          </Pressable>
          <View style={styles.secondaryActions}>
            <Pressable accessibilityRole="button" disabled={saving} onPress={onEdit} style={({ pressed }) => [styles.labeledButton, (pressed || saving) && styles.iconDisabled]}>
              <Text style={styles.actionLabel}>Edit bite</Text>
            </Pressable>
            <DetailAction icon="map" label={placeName ? 'Change place' : 'Add place'} caption={placeName ? 'Change place' : 'Add place'} disabled={saving} onPress={onChangePlace} />
          </View>
          <Pressable accessibilityRole="button" disabled={saving} onPress={onDelete} style={[styles.deleteAction, saving && styles.iconDisabled]}>
            <Text style={styles.deleteText}>Delete bite</Text>
          </Pressable>
        </View>
      </ScrollView>
      {shareOpen ? <ShareBite bite={bite} placeName={placeName} onClose={() => setShareOpen(false)} /> : null}
      <Modal visible={highlightsOpen} transparent animationType="fade" onRequestClose={() => setHighlightsOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close bite highlights" onPress={() => setHighlightsOpen(false)} />
          <View style={styles.highlightMenu} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.menuTitle}>Bite highlights</Text>
            {([
              ['surprise', 'Surprise', 'surprise'],
              ['memorable', 'Worth remembering', 'bookmark'],
            ] as const).map(([marker, label, icon]) => (
              <Pressable key={marker} accessibilityRole="checkbox" accessibilityState={{ checked: bite[marker], disabled: saving }} disabled={saving} onPress={() => onToggleMarker(marker)} style={styles.highlightOption}>
                <JournalIcon name={icon} />
                <Text style={[styles.actionLabel, styles.optionLabel]}>{label}</Text>
                <View style={[styles.checkbox, bite[marker] && styles.checkboxChecked]}>
                  {bite[marker] ? <Text style={styles.checkmark}>✓</Text> : null}
                </View>
              </Pressable>
            ))}
            {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
            <PrimaryButton label="Done" onPress={() => setHighlightsOpen(false)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function DetailAction({ icon, label, caption, active, disabled, onPress }: {
  icon: Parameters<typeof JournalIcon>[0]['name'];
  label: string;
  caption?: string;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={active === undefined ? 'button' : 'togglebutton'}
      accessibilityLabel={label}
      accessibilityState={{ checked: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [caption ? styles.labeledButton : styles.iconButton, active && styles.iconActive, (disabled || pressed) && styles.iconDisabled]}
    >
      <JournalIcon name={icon} />
      {caption ? <Text style={styles.actionLabel}>{caption}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.paper },
  editorHeader: { height: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 8, justifyContent: 'space-between' },
  backButton: { flexShrink: 1, minWidth: 48, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6 },
  backGlyph: { color: colors.ube, fontSize: 29, lineHeight: 34 },
  headerHighlights: { flexShrink: 1, minHeight: 48, paddingHorizontal: 8, gap: 2, flexDirection: 'row', alignItems: 'center' },
  backLabel: { flexShrink: 1, color: colors.ube, fontSize: 14, fontWeight: '800' },
  detailContent: { width: '100%', maxWidth: 510, alignSelf: 'center', paddingHorizontal: 21, paddingBottom: 30 },
  metadata: { color: colors.journalMuted, fontSize: 14, lineHeight: 20 },
  context: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8 },
  category: { color: colors.ube, backgroundColor: colors.paleUbe, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, fontSize: 12, fontWeight: '700' },
  detailNote: { color: colors.ink, fontSize: 16, lineHeight: 24, marginTop: 16 },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 19, marginVertical: 11 },
  detailActions: { gap: 10, marginTop: 22 },
  shareCard: { minHeight: 82, paddingHorizontal: 16, paddingVertical: 13, borderRadius: 21, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.ube },
  sharePressed: { opacity: 0.86 },
  shareCopy: { flex: 1, gap: 4 },
  shareTitle: { color: colors.white, fontSize: 19, fontWeight: '900', letterSpacing: -0.25 },
  shareSubtitle: { color: colors.paleUbe, fontSize: 13, lineHeight: 18 },
  shareBadge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.yellow },
  shareArrow: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  arrowStem: { width: 2, height: 15, borderRadius: 1, backgroundColor: colors.ube },
  arrowHead: { position: 'absolute', top: 1, width: 9, height: 9, borderTopWidth: 2, borderLeftWidth: 2, borderColor: colors.ube, transform: [{ rotate: '45deg' }] },
  secondaryActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  labeledButton: { flexGrow: 1, flexBasis: 132, minHeight: 48, backgroundColor: colors.paleUbe, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  actionLabel: { flexShrink: 1, color: colors.ube, fontSize: 13, fontWeight: '700' },
  deleteAction: { alignSelf: 'flex-end', minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(39,19,63,0.45)' },
  highlightMenu: { width: '100%', maxWidth: 360, alignSelf: 'center', padding: 16, gap: 8, borderRadius: 20, backgroundColor: colors.paper },
  menuTitle: { color: colors.ube, fontWeight: '800', fontSize: 18, marginBottom: 4 },
  highlightOption: { minHeight: 48, paddingHorizontal: 8, flexDirection: 'row', gap: 8, alignItems: 'center' },
  optionLabel: { flex: 1 },
  checkbox: { width: 22, height: 22, borderWidth: 1, borderColor: colors.ube, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: colors.ube },
  checkmark: { color: colors.white, fontWeight: '800' },
  deleteText: { color: colors.danger, fontSize: 13, fontWeight: '700' },
  iconButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paleUbe },
  iconActive: { backgroundColor: colors.yellow },
  iconDisabled: { opacity: 0.45 },
});
