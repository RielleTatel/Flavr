import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef, type Dispatch, type SetStateAction } from 'react';
import { ActivityIndicator, Animated, FlatList, Image, Modal, type NativeScrollEvent, type NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatRating, localDateString, formatDate, type Bite } from '../../shared/domain';
import { colors } from '../../shared/theme';
import { PrimaryButton } from '../../shared/PrimaryButton';
import { BitePhoto } from '../../shared/BitePhoto';
import { JournalIcon } from '../../shared/JournalIcon';
import { getBitesForMonth, getCalendarMonths, getCalendarWeeks, getMonthlyAwards, monthKey, getBitesForDate } from './queries';

export function HomeScreen({
  bites, loading, error, selectedMonth, setSelectedMonth, onProfile, startCamera, onSearch, onMap, onOpenBite,
}: {
  bites: Bite[];
  loading: boolean;
  error: string;
  selectedMonth: Date;
  setSelectedMonth: Dispatch<SetStateAction<Date>>;
  onProfile: () => void;
  startCamera: () => void;
  onSearch: () => void;
  onMap: () => void;
  onOpenBite: (bite: Bite) => void;
}) {
  const screenWidth = useWindowDimensions().width;
  const [journalHeight, setJournalHeight] = useState(0);
  const [galleryTop, setGalleryTop] = useState(0);
  const [monthPickerYear, setMonthPickerYear] = useState<number | null>(null);
  const [calendarDate, setCalendarDate] = useState<string | null>(null);
  const selectedMonthBites = getBitesForMonth(bites, selectedMonth);
  const currentMonth = monthKey(new Date());
  const monthlyAwards = monthKey(selectedMonth) === currentMonth ? getMonthlyAwards(bites, selectedMonth) : [];
  const calendarDateBites = calendarDate ? getBitesForDate(bites, calendarDate) : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View accessible accessibilityLabel="Flavr" style={styles.brand}>
          <Image source={require('../../../assets/journal/flavr-logo.png')} style={styles.brandImage} resizeMode="stretch" />
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Choose month, ${selectedMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}`}
            onPress={() => setMonthPickerYear(selectedMonth.getFullYear())}
            style={styles.monthPicker}
          >
            <Text style={styles.monthPickerText}>{selectedMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
            <JournalIcon name="down" />
          </Pressable>
          <Pressable onPress={onSearch} style={styles.searchButton} accessibilityRole="button" accessibilityLabel="Search your bites">
            <JournalIcon name="search" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Open Flavor Profile" onPress={onProfile} style={styles.profileButton}>
            <Text style={styles.profileLabel}>Profile</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.homeContent} onLayout={(event) => setJournalHeight(event.nativeEvent.layout.height)}>
        {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
        {loading ? (
          <ActivityIndicator color={colors.ube} style={{ marginTop: 70 }} />
        ) : bites.length === 0 ? (
          <View style={styles.emptyState}>
            <Image source={require('../../../assets/journal/calendar-mascot.png')} style={styles.emptyMascot} resizeMode="contain" />
            <Text style={styles.emptyTitle}>A good bite is worth remembering.</Text>
            <Text style={styles.emptyCopy}>Take a photo, give it a rating, and leave yourself a little note.</Text>
            <PrimaryButton label="Log your first bite" onPress={startCamera} />
          </View>
        ) : (
          selectedMonthBites.length === 0 ? (
            <>
              <View style={styles.monthEmptyState}>
                <Text style={styles.monthEmptyTitle}>No bites this month</Text>
                <Text style={styles.monthEmptyCopy}>Choose another month or add a bite today.</Text>
                <PrimaryButton label="Log a bite" onPress={startCamera} />
              </View>
              <CalendarPanel selectedMonth={selectedMonth} bites={bites} onSelectDate={setCalendarDate} />
            </>
          ) : (
            <>
              {monthlyAwards.length > 0 ? <MonthlyHighlights awards={monthlyAwards} onOpen={(bite) => onOpenBite(bite)} /> : null}
              <CalendarPanel selectedMonth={selectedMonth} bites={bites} onSelectDate={setCalendarDate} />
              <View onLayout={(event) => setGalleryTop(event.nativeEvent.layout.y)}>
                <BiteCarousel
                  bites={selectedMonthBites}
                  width={screenWidth}
                  availableHeight={journalHeight ? journalHeight - galleryTop : undefined}
                  onOpen={onOpenBite}
                />
              </View>
            </>
          )
        )}
      </ScrollView>

      {calendarDate ? (
        <Modal transparent animationType="slide" visible onRequestClose={() => setCalendarDate(null)}>
          <View style={styles.calendarModalBackdrop}>
            <View style={styles.calendarModal} accessibilityViewIsModal>
              <View style={styles.handle} />
              <View style={styles.calendarModalHeader}>
                <View>
                  <Text style={styles.calendarModalTitle}>{formatDate(calendarDate)}</Text>
                  <Text style={styles.calendarModalSubtitle}>{calendarDateBites.length} {calendarDateBites.length === 1 ? 'bite' : 'bites'}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Close calendar date" onPress={() => setCalendarDate(null)} style={styles.dismissButton}>
                  <Text style={styles.dismissText}>×</Text>
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={styles.biteList}>
                {calendarDateBites.map((bite) => (
                  <Pressable key={bite.id} onPress={() => { setCalendarDate(null); onOpenBite(bite); }} style={styles.biteRow}>
                    <Image source={{ uri: bite.photoUri }} style={styles.biteThumbnail} />
                    <View style={styles.biteSummary}>
                      <Text style={styles.biteName} numberOfLines={1}>{bite.dishName || 'Untitled bite'}</Text>
                      <Text style={styles.biteRating}>✦ {formatRating(bite.rating)}</Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      ) : null}

      {monthPickerYear !== null ? (
        <Modal transparent animationType="fade" visible onRequestClose={() => setMonthPickerYear(null)}>
          <View style={styles.monthBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close month picker" onPress={() => setMonthPickerYear(null)} />
            <View style={styles.monthDialog} accessibilityViewIsModal>
              <View style={styles.monthDialogHeader}>
                <Pressable style={styles.monthArrow} accessibilityRole="button" accessibilityLabel="Previous year" onPress={() => setMonthPickerYear(monthPickerYear - 1)}>
                  <Text style={styles.monthArrowText}>‹</Text>
                </Pressable>
                <Text style={styles.monthDialogTitle}>{monthPickerYear}</Text>
                <Pressable style={styles.monthArrow} accessibilityRole="button" accessibilityLabel="Next year" onPress={() => setMonthPickerYear(monthPickerYear + 1)}>
                  <Text style={styles.monthArrowText}>›</Text>
                </Pressable>
              </View>
              <View style={styles.monthGrid}>
                {Array.from({ length: 12 }, (_, index) => {
                  const month = new Date(monthPickerYear, index, 1);
                  const selected = monthKey(month) === monthKey(selectedMonth);
                  return (
                    <Pressable key={index} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => {
                      setSelectedMonth(month);
                      setMonthPickerYear(null);
                    }} style={[styles.monthChoice, selected && styles.monthSelected]}>
                      <Text style={styles.monthPickerText}>{month.toLocaleDateString(undefined, { month: 'short' })}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable style={styles.monthPicker} accessibilityRole="button" onPress={() => {
                setSelectedMonth(new Date());
                setMonthPickerYear(null);
              }}>
                <Text style={styles.monthPickerText}>This month</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}

      <View style={styles.bottomBar}>
        <View style={[styles.navItem, styles.navSelected]} accessibilityLabel="My Bites, current screen" accessible>
          <JournalIcon name="bites" />
          <Text style={styles.bottomLabel}>My Bites</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Add a bite" onPress={startCamera} style={[styles.navItem, styles.addButton]}>
          <JournalIcon name="plus" color={colors.white} />
          <Text style={styles.addButtonText}>Bite</Text>
        </Pressable>
        <Pressable onPress={onMap} style={styles.navItem} accessibilityRole="button">
          <JournalIcon name="map" color={colors.journalMuted} />
          <Text style={[styles.bottomLabel, styles.mapLabel]}>Map</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function BiteCarousel({ bites, width, availableHeight, onOpen }: {
  bites: Bite[];
  width: number;
  availableHeight?: number;
  onOpen: (bite: Bite) => void;
}) {
  const listRef = useRef<FlatList<Bite>>(null);
  const gutter = Math.max(6, Math.min(width * 0.02, 14));
  const trackWidth = Math.min(width - gutter * 2, 560);
  const heightForPhoto = availableHeight === undefined ? Infinity : availableHeight - (bites.some((bite) => bite.note) ? 45 : 10);
  const cardWidth = Math.min(trackWidth * 0.693, Math.max(185, heightForPhoto / 1.2));
  const gap = cardWidth * 0.065;
  const interval = cardWidth + gap;
  const data = bites.length > 1 ? [bites[bites.length - 1], ...bites, bites[0]] : [...bites];
  const firstIndex = bites.length > 1 ? 1 : 0;
  const [activeIndex, setActiveIndex] = useState(firstIndex);
  const scrollX = useRef(new Animated.Value(firstIndex * interval)).current;

  useEffect(() => {
    setActiveIndex(firstIndex);
    scrollX.setValue(interval * firstIndex);
    const frame = requestAnimationFrame(() => listRef.current?.scrollToOffset({
      offset: interval * firstIndex,
      animated: false,
    }));
    return () => cancelAnimationFrame(frame);
  }, [bites[0]?.date.slice(0, 7), bites.length, interval, firstIndex, scrollX]);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const rawIndex = Math.round(event.nativeEvent.contentOffset.x / interval);
    let nextIndex = rawIndex;
    if (bites.length > 1 && rawIndex === 0) {
      nextIndex = bites.length;
      requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset: nextIndex * interval, animated: false }));
    } else if (bites.length > 1 && rawIndex === bites.length + 1) {
      nextIndex = 1;
      requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset: interval, animated: false }));
    }
    setActiveIndex(nextIndex);
  };

  const onCardPress = (index: number, bite: Bite) => {
    if (index === activeIndex) {
      onOpen(bite);
      return;
    }
    listRef.current?.scrollToOffset({ offset: index * interval, animated: true });
  };

  return (
    <View style={[styles.carouselSection, { width: trackWidth }]}>
      <Animated.FlatList
        ref={listRef}
        horizontal
        data={data}
        keyExtractor={(bite, index) => `${bite.id}-${index}`}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingLeft: (trackWidth - cardWidth) / 2,
          paddingRight: Math.max(0, (trackWidth - cardWidth) / 2 - gap),
        }}
        removeClippedSubviews={false}
        scrollEnabled={bites.length > 1}
        snapToInterval={interval}
        decelerationRate="fast"
        getItemLayout={(_, index) => ({ length: interval, offset: interval * index, index })}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
        onMomentumScrollEnd={onScrollEnd}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.dishName || 'Untitled bite'}, ${formatDate(item.date)}, ${formatRating(item.rating)}`}
            accessibilityState={{ selected: index === activeIndex }}
            onPress={() => onCardPress(index, item)}
            style={{ width: cardWidth, marginRight: gap }}
          >
            <Animated.View style={[styles.carouselCard, { transform: [{ scale: scrollX.interpolate({
              inputRange: [(index - 1) * interval, index * interval, (index + 1) * interval],
              outputRange: [0.82, 1, 0.82],
              extrapolate: 'clamp',
            }) }] }]}>
              <BitePhoto bite={item} height={cardWidth * 1.2} />
              {item.note ? <Text style={styles.carouselNotePreview} numberOfLines={2} ellipsizeMode="tail">{item.note.replace(/\s+/g, ' ').trim()}</Text> : null}
            </Animated.View>
          </Pressable>
        )}
      />
    </View>
  );
}

function MonthlyHighlights({ awards, onOpen }: { awards: ReturnType<typeof getMonthlyAwards>; onOpen: (bite: Bite) => void }) {
  return (
    <View style={styles.highlightsSection}>
      <Text style={styles.sectionTitle}>This Month in Bites</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.awardsRow}>
        {awards.map((award) => (
          <Pressable key={award.key} onPress={() => onOpen(award.bite)} style={styles.awardCard} accessibilityRole="button" accessibilityLabel={`${award.title}, ${award.bite.dishName || 'Untitled bite'}`}>
            <View style={[styles.awardPhotoRing, award.key === 'best' ? styles.awardBest : award.key === 'surprise' ? styles.awardSurprise : styles.awardRemember]}>
              <Image source={{ uri: award.bite.photoUri }} style={styles.awardPhoto} />
            </View>
            <Text style={styles.awardTitle}>{award.title}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function CalendarPanel({
  selectedMonth,
  bites,
  onSelectDate,
}: {
  selectedMonth: Date;
  bites: Bite[];
  onSelectDate: (date: string) => void;
}) {
  const months = getCalendarMonths(selectedMonth);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const initializedMonth = useRef<string | null>(null);
  const selectedKey = monthKey(selectedMonth);

  return (
    <View style={styles.calendarSection}>
      <View style={styles.calendarBrand}>
        <Text style={styles.calendarTitle}>Bite calendar</Text>
        <Image source={require('../../../assets/journal/calendar-mascot.png')} style={styles.calendarMascot} resizeMode="contain" />
      </View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.calendarScroll}
        contentContainerStyle={styles.calendarMonths}
        onContentSizeChange={() => {
          if (initializedMonth.current === selectedKey) return;
          initializedMonth.current = selectedKey;
          scrollRef.current?.scrollToEnd({ animated: false });
        }}
        key={selectedKey}
      >
        {months.map((month) => (
          <View key={monthKey(month)} style={styles.calendarGrid}>
            {getCalendarWeeks(month, bites).map((cell, index) => {
              if (!cell) return <View key={index} style={styles.calendarCell} />;
              const cellStyle = cell.count === 0 ? styles.calendarCellEmpty
                : cell.count === 1 ? styles.calendarCellOne
                : cell.count === 2 ? styles.calendarCellTwo
                : styles.calendarCellMany;
              return (
                <Pressable
                  key={cell.date}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDate(cell.date)}, ${cell.count} ${cell.count === 1 ? 'bite' : 'bites'}`}
                  disabled={cell.count === 0}
                  onPress={() => onSelectDate(cell.date)}
                  style={[styles.calendarCell, cellStyle, cell.date === localDateString() && styles.calendarCellToday]}
                />
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.coconut },
  header: { width: '90%', maxWidth: 530, alignSelf: 'center', minHeight: 62, paddingTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brand: { width: 35, height: 36, marginLeft: 4, overflow: 'hidden' },
  brandImage: { position: 'absolute', width: 128.3, height: 64.15, left: -7.5, top: -14.5 },
  headerActions: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  searchButton: { flexShrink: 0, width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  homeContent: { flexGrow: 1, paddingTop: 6, paddingBottom: 6 },
  monthPicker: { minHeight: 48, flexShrink: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, gap: 1 },
  monthPickerText: { color: colors.ube, fontSize: 13, fontWeight: '800', flexShrink: 1 },
  monthBackdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(35,22,47,0.45)' },
  monthDialog: { width: '100%', maxWidth: 400, alignSelf: 'center', borderRadius: 24, padding: 14, backgroundColor: colors.coconut },
  monthDialogHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  monthDialogTitle: { color: colors.ube, fontSize: 20, fontWeight: '900' },
  monthArrow: { minWidth: 48, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paleUbe },
  monthArrowText: { color: colors.ube, fontSize: 29 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthChoice: { width: '33.33%', minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  monthSelected: { backgroundColor: colors.paleUbe },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 19, marginVertical: 11 },
  emptyState: { flex: 1, width: '100%', maxWidth: 375, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 22 },
  emptyMascot: { width: 104, height: 104, alignSelf: 'center', marginBottom: 14 },
  emptyTitle: { alignSelf: 'center', color: colors.ube, fontSize: 23, lineHeight: 29, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5, maxWidth: 310 },
  emptyCopy: { alignSelf: 'center', color: colors.muted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 9, marginBottom: 25, maxWidth: 300 },
  monthEmptyState: { paddingHorizontal: 22, alignItems: 'center', paddingTop: 40, paddingBottom: 28 },
  monthEmptyTitle: { color: colors.ube, fontSize: 20, fontWeight: '800' },
  monthEmptyCopy: { color: colors.muted, fontSize: 13, marginTop: 6, marginBottom: 20 },
  calendarModalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(35, 22, 47, 0.35)' },
  calendarModal: { maxHeight: '72%', borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 22, paddingTop: 13, paddingBottom: 30, backgroundColor: colors.coconut },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: '#D8CDDE', marginBottom: 17 },
  calendarModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  calendarModalTitle: { color: colors.ube, fontSize: 21, fontWeight: '800' },
  calendarModalSubtitle: { color: colors.muted, fontSize: 12, marginTop: 4 },
  dismissButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paleUbe },
  dismissText: { color: colors.ube, fontSize: 25, lineHeight: 29 },
  biteList: { gap: 13 },
  biteRow: { minHeight: 112, padding: 10, borderRadius: 21, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', shadowColor: colors.ube, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 },
  biteThumbnail: { width: 91, height: 91, borderRadius: 15, backgroundColor: colors.paleUbe },
  biteSummary: { flex: 1, paddingLeft: 14 },
  biteName: { color: colors.ube, fontSize: 18, fontWeight: '800', marginTop: 5 },
  biteRating: { color: colors.ube, fontSize: 13, fontWeight: '700', marginTop: 7 },
  chevron: { color: colors.muted, fontSize: 27, paddingHorizontal: 4 },
  bottomBar: { width: '92%', maxWidth: 326, alignSelf: 'center', marginTop: 6, marginBottom: 14, minHeight: 58, padding: 4, gap: 4, borderWidth: 1, borderColor: colors.journalLine, borderRadius: 32, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, elevation: 2 },
  navItem: { flex: 1, minHeight: 48, borderRadius: 26, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  navSelected: { backgroundColor: colors.paleUbe },
  bottomLabel: { color: colors.ube, fontSize: 13, fontWeight: '800', flexShrink: 1 },
  mapLabel: { color: colors.journalMuted },
  addButton: { backgroundColor: colors.ube },
  addButtonText: { color: colors.white, fontSize: 15, fontWeight: '900', flexShrink: 1 },
  profileButton: { flexShrink: 0, minHeight: 48, justifyContent: 'center', paddingHorizontal: 9 },
  profileLabel: { color: colors.ube, fontSize: 13, fontWeight: '800' },
  carouselSection: { alignSelf: 'center', paddingTop: 2, paddingBottom: 5 },
  carouselCard: { transformOrigin: 'center top' },
  carouselNotePreview: { color: colors.ube, fontSize: 12, lineHeight: 16, marginHorizontal: 12, marginTop: 10, borderWidth: 1, borderColor: colors.journalLine, borderRadius: 12, backgroundColor: colors.paper, paddingHorizontal: 10, paddingVertical: 8 },
  highlightsSection: { width: '90%', maxWidth: 530, alignSelf: 'center', marginBottom: 8 },
  sectionTitle: { color: colors.ube, fontSize: 21, lineHeight: 25, fontWeight: '900', letterSpacing: -0.55, marginBottom: 6 },
  awardsRow: { gap: 4, alignItems: 'flex-start' },
  awardCard: { width: 72, padding: 1, alignItems: 'center' },
  awardPhotoRing: { width: 58, height: 58, borderRadius: 29, padding: 3, borderWidth: 2 },
  awardBest: { borderColor: colors.yellow },
  awardSurprise: { borderColor: colors.coral },
  awardRemember: { borderColor: colors.teal },
  awardPhoto: { width: '100%', height: '100%', borderRadius: 24, backgroundColor: colors.paleUbe },
  awardTitle: { color: colors.ube, fontSize: 11, lineHeight: 13, fontWeight: '700', textAlign: 'center', marginTop: 3 },
  calendarSection: { width: '90%', maxWidth: 530, alignSelf: 'center', minHeight: 118, marginBottom: 14, paddingVertical: 7, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.journalLine, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.paper },
  calendarBrand: { width: '29%', minWidth: 76 },
  calendarTitle: { color: colors.ube, fontSize: 18, lineHeight: 21, letterSpacing: -0.4, fontWeight: '900', maxWidth: 82 },
  calendarMascot: { width: '100%', maxWidth: 82, height: 78, marginTop: 4 },
  calendarScroll: { flex: 1 },
  calendarMonths: { gap: 12, padding: 3, alignItems: 'flex-start' },
  calendarGrid: { width: 102, flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  calendarCell: { width: 12, height: 12, borderRadius: 4 },
  calendarCellEmpty: { backgroundColor: colors.paleUbe },
  calendarCellOne: { backgroundColor: '#FFF0AE' },
  calendarCellTwo: { backgroundColor: colors.yellow },
  calendarCellMany: { backgroundColor: colors.ube },
  calendarCellToday: { borderWidth: 1, borderColor: colors.ube },
});
