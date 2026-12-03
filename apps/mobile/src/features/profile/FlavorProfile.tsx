import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProfile, saveProfileAvatar, saveProfileName } from '../../data/storage';
import { BitePhoto } from '../../shared/BitePhoto';
import { JournalIcon } from '../../shared/JournalIcon';
import { PrimaryButton } from '../../shared/PrimaryButton';
import { CATEGORIES, formatDate, formatRating, type Bite } from '../../shared/domain';
import { colors } from '../../shared/theme';

const categoryColors = [colors.ube, colors.teal, colors.coral, colors.yellow];
const stickers = {
  mascot: require('../../../assets/profile/journal-mascot.png'),
  bitesLogged: require('../../../assets/profile/bites-logged.png'),
  averageRating: require('../../../assets/profile/average-rating.png'),
  emptyPlate: require('../../../assets/profile/empty-plate.png'),
};
const avatarChoices = [
  { id: 'mascot', label: 'Journal mascot' },
  { id: 'bitesLogged', label: 'Ube notebook' },
  { id: 'averageRating', label: 'Calamansi star' },
  { id: 'emptyPlate', label: 'Teal plate' },
] as const;
type AvatarId = (typeof avatarChoices)[number]['id'];
const countFormat = new Intl.NumberFormat();
const scoreFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });

function monthLabel(key: string) {
  const [year, month] = key.split('-').map(Number);
  return monthFormat.format(new Date(year, month - 1, 1));
}

export function FlavorProfile({ bites, loading, month, onMonthChange, onBack, onOpenBite }: {
  bites: Bite[];
  loading: boolean;
  month: string | null;
  onMonthChange: (month: string | null) => void;
  onBack: () => void;
  onOpenBite: (bite: Bite) => void;
}) {
  const { width } = useWindowDimensions();
  const cardWidth = (Math.min(width, 566) - 46) / 2;
  const [name, setName] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<AvatarId>('mascot');
  const [draftAvatar, setDraftAvatar] = useState<AvatarId | null>(null);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [draftName, setDraftName] = useState<string | null>(null);
  const [chooseMonth, setChooseMonth] = useState(false);
  const [nameSaving, setNameSaving] = useState(false);
  const [nameError, setNameError] = useState('');
  const saving = useRef(false);

  useEffect(() => {
    let active = true;
    void getProfile()
      .then((profile) => {
        if (!active) return;
        setName(profile.name);
        setAvatar(avatarChoices.find(({ id }) => id === profile.avatar)?.id ?? 'mascot');
      })
      .catch(() => { if (active) setNameError('Your profile settings couldn’t be loaded. Reopen Profile to try again.'); });
    return () => { active = false; };
  }, []);

  const summary = useMemo(() => {
    const counts = new Map<string, number>();
    const months = new Set<string>();
    let total = 0;
    for (const bite of bites) {
      total += bite.rating;
      if (bite.category) counts.set(bite.category, (counts.get(bite.category) ?? 0) + 1);
      months.add(bite.date.slice(0, 7));
    }
    const categories = CATEGORIES.flatMap((label, index) => {
      const count = counts.get(label) ?? 0;
      return count ? [{ label, count, color: categoryColors[index] }] : [];
    });
    return {
      average: bites.length ? scoreFormat.format(total / (2 * bites.length)) : null,
      categories,
      biggest: Math.max(1, ...categories.map(({ count }) => count)),
      months: [...months].sort().reverse(),
    };
  }, [bites]);
  const visibleBites = useMemo(() => month ? bites.filter((bite) => bite.date.startsWith(month)) : bites, [bites, month]);

  async function submitName() {
    if (draftName === null || saving.current) return;
    const next = draftName.trim();
    saving.current = true;
    setNameSaving(true);
    setNameError('');
    try {
      await saveProfileName(next);
      setName(next);
      setDraftName(null);
    } catch {
      setNameError('Couldn’t save your name. Try again.');
    } finally {
      saving.current = false;
      setNameSaving(false);
    }
  }

  async function submitAvatar() {
    if (draftAvatar === null || saving.current) return;
    saving.current = true;
    setAvatarSaving(true);
    setAvatarError('');
    try {
      await saveProfileAvatar(draftAvatar);
      setAvatar(draftAvatar);
      setDraftAvatar(null);
    } catch {
      setAvatarError('Couldn’t save your profile photo. Try again.');
    } finally {
      saving.current = false;
      setAvatarSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to Home" onPress={onBack} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
          <Text style={styles.link}>My bites</Text>
        </Pressable>
      </View>
      <FlatList
        data={visibleBites}
        keyExtractor={(bite) => bite.id}
        numColumns={2}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.gridRow}
        ListHeaderComponent={
          <>
            <View style={styles.profileHeader}>
              <View style={styles.profileTop}>
                <View style={styles.profileIdentity}>
                  <Text accessibilityRole="header" style={styles.title}>Flavor Profile</Text>
                  {name ? <Text style={styles.name}>{name}</Text> : null}
                  {name !== null ? (
                    <Pressable accessibilityRole="button" onPress={() => { setNameError(''); setDraftName(name); }} style={styles.nameButton}>
                      <Text style={styles.link}>{name ? 'Edit name' : 'Add a name'}</Text>
                    </Pressable>
                  ) : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Change profile photo"
                  accessibilityState={{ disabled: name === null }}
                  disabled={name === null}
                  onPress={() => { setAvatarError(''); setDraftAvatar(avatar); }}
                  style={styles.avatarButton}
                >
                  <View style={styles.avatarFrame}>
                    <Image accessible={false} source={stickers[avatar]} resizeMode="contain" style={styles.avatarImage} />
                  </View>
                  <Text style={styles.avatarLabel}>Edit photo</Text>
                </Pressable>
              </View>
              {nameError && draftName === null ? <Text accessibilityRole="alert" style={styles.error}>{nameError}</Text> : null}
            </View>

            {!loading && bites.length > 0 ? (
              <View style={styles.summary}>
                <View style={styles.stats}>
                  <View style={styles.stat}>
                    <View style={styles.statTop}>
                      <Image accessible={false} source={stickers.bitesLogged} resizeMode="contain" style={styles.statSticker} />
                      <Text style={styles.statValue}>{countFormat.format(bites.length)}</Text>
                    </View>
                    <Text style={styles.statLabel}>{bites.length === 1 ? 'Bite logged' : 'Bites logged'}</Text>
                  </View>
                  <View style={styles.stat}>
                    <View style={styles.statTop}>
                      <Image accessible={false} source={stickers.averageRating} resizeMode="contain" style={styles.statSticker} />
                      <Text style={styles.statValue}>{summary.average} <Text style={styles.statLabel}>/ 5</Text></Text>
                    </View>
                    <Text style={styles.statLabel}>Average rating</Text>
                  </View>
                </View>
                {summary.categories.length > 0 ? (
                  <View style={styles.categories}>
                    <Text style={styles.categoryHeading}>What you log</Text>
                    {summary.categories.map(({ label, count, color }) => (
                      <View key={label} accessible accessibilityLabel={`${label}: ${count} ${count === 1 ? 'bite' : 'bites'}`} style={styles.categoryRow}>
                        <Text style={styles.categoryLabel}>{label}</Text>
                        <View style={styles.track}>
                          <View style={[styles.bar, { width: `${(count / summary.biggest) * 100}%`, backgroundColor: color }]} />
                        </View>
                        <Text style={styles.categoryCount}>{count}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.gridHeader}>
              <Text accessibilityRole="header" style={styles.gridTitle}>All bites</Text>
              {summary.months.length || month ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Filter by month, ${month ? monthLabel(month) : 'all months'}`} onPress={() => setChooseMonth(true)} style={styles.monthButton}>
                  <Text style={styles.link}>{month ? monthLabel(month) : 'All months'}</Text>
                  <JournalIcon name="down" />
                </Pressable>
              ) : null}
            </View>
          </>
        }
        ListEmptyComponent={loading
          ? <ActivityIndicator color={colors.ube} />
          : (
            <View style={styles.empty}>
              {!bites.length ? (
                <Image accessible={false} source={stickers.emptyPlate} resizeMode="contain" style={styles.emptySticker} />
              ) : null}
              <Text style={styles.emptyText}>{month ? 'No bites in this month.' : 'Your saved bites will appear here.'}</Text>
            </View>
          )}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button"
            accessibilityLabel={`${item.dishName || 'Untitled bite'}, ${formatDate(item.date)}, ${formatRating(item.rating)}`}
            onPress={() => onOpenBite(item)}
            style={({ pressed }) => [{ width: cardWidth }, pressed && styles.pressed]}>
            <BitePhoto bite={item} height={cardWidth * 1.2} />
          </Pressable>
        )}
      />
      {draftAvatar !== null ? (
        <Modal transparent animationType="fade" onRequestClose={() => { if (!saving.current) setDraftAvatar(null); }}>
          <View style={styles.backdrop}>
            <View style={styles.dialog} accessibilityViewIsModal>
              <Text accessibilityRole="header" style={styles.gridTitle}>Profile photo</Text>
              <ScrollView style={styles.monthList}>
                <View style={styles.avatarGrid} accessibilityRole="radiogroup">
                  {avatarChoices.map(({ id, label }) => {
                    const selected = draftAvatar === id;
                    return (
                      <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: avatarSaving }}
                        disabled={avatarSaving} onPress={() => setDraftAvatar(id)}
                        style={[styles.avatarOption, selected && styles.avatarSelected]}>
                        <Image accessible={false} source={stickers[id]} resizeMode="contain" style={styles.avatarPreview} />
                        <Text style={styles.avatarOptionText}>{label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
              {avatarError ? <Text accessibilityRole="alert" style={styles.error}>{avatarError}</Text> : null}
              <PrimaryButton label={avatarSaving ? 'Saving…' : 'Save photo'} disabled={avatarSaving} onPress={() => void submitAvatar()} />
              <Pressable accessibilityRole="button" disabled={avatarSaving} onPress={() => setDraftAvatar(null)} style={styles.nameButton}>
                <Text style={styles.link}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}
      {chooseMonth ? (
        <Modal transparent animationType="fade" onRequestClose={() => setChooseMonth(false)}>
          <View style={styles.backdrop}>
            <View style={styles.dialog} accessibilityViewIsModal>
              <Text accessibilityRole="header" style={styles.gridTitle}>Choose a month</Text>
              <ScrollView style={styles.monthList}>
                {[null, ...summary.months].map((key) => (
                  <Pressable key={key ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: key === month }} onPress={() => { onMonthChange(key); setChooseMonth(false); }} style={[styles.monthOption, key === month && styles.monthSelected]}>
                    <Text style={styles.link}>{key ? monthLabel(key) : 'All months'}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Pressable accessibilityRole="button" onPress={() => setChooseMonth(false)} style={styles.nameButton}><Text style={styles.link}>Cancel</Text></Pressable>
            </View>
          </View>
        </Modal>
      ) : null}
      {draftName !== null ? (
        <Modal transparent animationType="fade" onRequestClose={() => { if (!saving.current) setDraftName(null); }}>
          <View style={styles.backdrop}>
            <View style={styles.dialog} accessibilityViewIsModal>
              <Text accessibilityRole="header" style={styles.gridTitle}>Display name</Text>
              <TextInput accessibilityLabel="Display name" value={draftName} onChangeText={setDraftName} editable={!nameSaving} style={styles.input}
                placeholder="Optional" placeholderTextColor={colors.journalMuted} maxLength={60} autoCapitalize="words" returnKeyType="done" />
              {nameError ? <Text accessibilityRole="alert" style={styles.error}>{nameError}</Text> : null}
              <PrimaryButton label={nameSaving ? 'Saving…' : 'Save name'} disabled={nameSaving} onPress={() => void submitName()} />
              <Pressable accessibilityRole="button" disabled={nameSaving} onPress={() => { setNameError(''); setDraftName(null); }} style={styles.nameButton}>
                <Text style={styles.link}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  top: { width: '100%', maxWidth: 566, alignSelf: 'center', paddingHorizontal: 18 },
  back: { alignSelf: 'flex-start', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { color: colors.ube, fontSize: 29, lineHeight: 34 },
  link: { flexShrink: 1, color: colors.ube, fontSize: 14, fontWeight: '800' },
  list: { width: '100%', maxWidth: 566, alignSelf: 'center' },
  listContent: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24 },
  profileHeader: { paddingBottom: 14 },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  profileIdentity: { flex: 1 },
  avatarButton: { width: '28%', maxWidth: 101, minWidth: 62, alignItems: 'center', gap: 4, paddingVertical: 4 },
  avatarFrame: { width: '100%', aspectRatio: 1, borderRadius: 60, backgroundColor: colors.paleUbe, padding: 9 },
  avatarImage: { width: '100%', height: '100%' },
  avatarLabel: { color: colors.ube, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  avatarOption: { width: '48.5%', padding: 8, gap: 5, alignItems: 'center', borderRadius: 14, borderWidth: 2, borderColor: colors.journalLine },
  avatarSelected: { backgroundColor: colors.paleUbe, borderColor: colors.ube },
  avatarPreview: { width: 64, height: 58 },
  avatarOptionText: { color: colors.ube, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  title: { color: colors.ube, fontSize: 33, fontWeight: '900', letterSpacing: -0.9 },
  name: { color: colors.ink, fontSize: 18, lineHeight: 24, marginTop: 4, fontWeight: '700' },
  nameButton: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' },
  summary: { backgroundColor: colors.paleUbe, borderRadius: 20, padding: 16, marginBottom: 19, gap: 16 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: { flexBasis: 110, flexGrow: 1 },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  statSticker: { width: 34, height: 36 },
  statValue: { flexShrink: 1, color: colors.ube, fontSize: 29, fontWeight: '900' },
  statLabel: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  categories: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 12, gap: 8 },
  categoryHeading: { color: colors.ube, fontSize: 15, fontWeight: '800' },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryLabel: { width: 76, color: colors.ink, fontSize: 13 },
  track: { flex: 1, height: 8, backgroundColor: colors.white, borderRadius: 4, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 4 },
  categoryCount: { minWidth: 22, textAlign: 'right', color: colors.ube, fontSize: 13, fontWeight: '800' },
  gridHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 9 },
  gridTitle: { color: colors.ube, fontSize: 20, fontWeight: '900' },
  monthButton: { flexShrink: 1, minHeight: 48, paddingHorizontal: 9, borderRadius: 14, backgroundColor: colors.paleUbe, flexDirection: 'row', alignItems: 'center', gap: 2 },
  gridRow: { gap: 10, marginBottom: 10 },
  pressed: { opacity: 0.82 },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 12 },
  emptySticker: { width: 96, height: 68 },
  emptyText: { color: colors.journalMuted, fontSize: 15, textAlign: 'center' },
  backdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(39,19,63,0.48)' },
  dialog: { width: '100%', maxWidth: 400, maxHeight: '74%', alignSelf: 'center', padding: 16, gap: 8, borderRadius: 20, backgroundColor: colors.paper },
  monthList: { flexGrow: 0, flexShrink: 1 },
  monthOption: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 12 },
  monthSelected: { backgroundColor: colors.paleUbe },
  input: { minHeight: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.journalLine, borderRadius: 12, color: colors.ink, backgroundColor: colors.white, fontSize: 16 },
  error: { color: colors.danger, fontSize: 13 },
});
