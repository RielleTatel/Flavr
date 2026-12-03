import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from './theme';

export function PrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.primaryButton, disabled && styles.primaryButtonDisabled]}>
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primaryButton: { alignSelf: 'stretch', minHeight: 54, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.coral, borderRadius: 17, paddingHorizontal: 20 },
  primaryButtonDisabled: { opacity: 0.65 },
  primaryButtonText: { color: colors.ink, fontSize: 16, fontWeight: '800' },
});
