import { StatusBar } from 'expo-status-bar';
import { FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CATEGORIES, formatRating, formatDate, type Bite, type BiteCategory, type Place } from '../../shared/domain';
import { colors } from '../../shared/theme';
import { searchBites } from './queries';

export function SearchScreen({
  bites,
  places,
  searchText,
  category,
  minimumRating,
  onChangeText,
  onCategoryChange,
  onMinimumRatingChange,
  onClose,
  onOpenBite,
}: {
  bites: Bite[];
  places: Place[];
  searchText: string;
  category: BiteCategory | null;
  minimumRating: number | null;
  onChangeText: (value: string) => void;
  onCategoryChange: (value: BiteCategory | null) => void;
  onMinimumRatingChange: (value: number | null) => void;
  onClose: () => void;
  onOpenBite: (bite: Bite) => void;
}) {
  const placeNames = new Map(places.map((place) => [place.id, place.name]));
  const matches = searchBites(bites, placeNames, searchText, category, minimumRating);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Dismiss search" onPress={onClose} />
        <View style={styles.dialog} accessibilityViewIsModal>
          <StatusBar style="dark" />
          <View style={styles.editorHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close search" onPress={onClose} style={styles.backButton}>
              <Text style={styles.backGlyph}>×</Text>
            </Pressable>
            <Text style={styles.editorTitle}>Search your bites</Text>
            <View style={styles.headerSpacer} />
          </View>
          <View style={styles.searchContent}>
            <TextInput
              autoFocus
              value={searchText}
              onChangeText={onChangeText}
              placeholder="Dish, place, or memory"
              placeholderTextColor={colors.muted}
              style={styles.searchInput}
              returnKeyType="search"
              accessibilityLabel="Search by dish, place, or note"
            />
            <Text style={styles.searchSectionLabel}>CATEGORY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow} style={styles.filterScroll}>
              <FilterChip label="Any" selected={category === null} onPress={() => onCategoryChange(null)} />
              {CATEGORIES.map((item) => (
                <FilterChip key={item} label={item} selected={category === item} onPress={() => onCategoryChange(category === item ? null : item)} />
              ))}
            </ScrollView>
            <Text style={styles.searchSectionLabel}>MINIMUM RATING</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow} style={styles.filterScroll}>
              <FilterChip label="Any" selected={minimumRating === null} onPress={() => onMinimumRatingChange(null)} />
              {Array.from({ length: 10 }, (_, index) => index + 1).map((rating) => (
                <FilterChip key={rating} label={`${(rating / 2).toFixed(1).replace('.0', '')}+`} selected={minimumRating === rating} onPress={() => onMinimumRatingChange(minimumRating === rating ? null : rating)} />
              ))}
            </ScrollView>
            <Text style={styles.resultCount}>{matches.length} {matches.length === 1 ? 'bite' : 'bites'}</Text>
            <FlatList
              style={styles.results}
              data={matches}
              keyExtractor={(bite) => bite.id}
              contentContainerStyle={styles.biteList}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={styles.searchEmpty}>No bites match yet.</Text>}
              renderItem={({ item: bite }) => (
                <Pressable onPress={() => onOpenBite(bite)} style={styles.biteRow} accessibilityRole="button">
                  <Image source={{ uri: bite.photoUri }} style={styles.biteThumbnail} />
                  <View style={styles.biteSummary}>
                    <Text style={styles.biteName} numberOfLines={1}>{bite.dishName || 'Untitled bite'}</Text>
                    <Text style={styles.biteDate}>{formatDate(bite.date)}{placeNames.get(bite.placeId ?? '') ? ` · ${placeNames.get(bite.placeId ?? '')}` : ''}</Text>
                    <Text style={styles.biteRating}>✦ {formatRating(bite.rating)}</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.filterChip, selected && styles.filterChipSelected]}>
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 12, backgroundColor: 'rgba(39,19,63,0.46)' },
  dialog: { width: '100%', maxWidth: 540, height: '94%', maxHeight: 740, alignSelf: 'center', borderRadius: 22, backgroundColor: colors.coconut, overflow: 'hidden' },
  editorHeader: { height: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, justifyContent: 'space-between' },
  backButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  backGlyph: { color: colors.ube, fontSize: 34, lineHeight: 37 },
  editorTitle: { color: colors.ube, fontSize: 17, fontWeight: '800' },
  headerSpacer: { width: 48 },
  searchContent: { flex: 1, paddingHorizontal: 21, paddingTop: 11 },
  searchInput: { height: 52, borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: 15, color: colors.ink, fontSize: 15 },
  searchSectionLabel: { color: colors.ube, fontSize: 9, fontWeight: '900', letterSpacing: 1.4, marginTop: 17, marginBottom: 8 },
  filterScroll: { flexGrow: 0 },
  filterRow: { gap: 7, paddingRight: 15, alignItems: 'center' },
  resultCount: { color: colors.muted, fontSize: 11, fontWeight: '700', marginTop: 19, marginBottom: 10 },
  results: { flex: 1 },
  biteList: { gap: 13 },
  biteRow: { minHeight: 112, padding: 10, borderRadius: 21, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', shadowColor: colors.ube, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 },
  biteThumbnail: { width: 91, height: 91, borderRadius: 15, backgroundColor: colors.paleUbe },
  biteSummary: { flex: 1, paddingLeft: 14 },
  biteName: { color: colors.ube, fontSize: 18, fontWeight: '800', marginTop: 5 },
  biteDate: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  biteRating: { color: colors.ube, fontSize: 13, fontWeight: '700', marginTop: 7 },
  chevron: { color: colors.muted, fontSize: 27, paddingHorizontal: 4 },
  searchEmpty: { color: colors.muted, fontSize: 14, textAlign: 'center', paddingVertical: 45 },
  filterChip: { minHeight: 48, justifyContent: 'center', borderRadius: 15, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.paleUbe },
  filterChipSelected: { backgroundColor: colors.ube },
  filterChipText: { color: colors.ube, fontSize: 11, fontWeight: '700' },
  filterChipTextSelected: { color: colors.white },
});
