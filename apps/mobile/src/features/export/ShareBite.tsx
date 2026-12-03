import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { findNodeHandle, Image, Modal, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BiteScore } from '../../shared/BitePhoto';
import { PrimaryButton } from '../../shared/PrimaryButton';
import { formatDate, ratingLabel, type Bite } from '../../shared/domain';
import { colors } from '../../shared/theme';

const overlays = [
  ['full', 'Full rating'],
  ['stars', 'Just the stars'],
  ['sticker', 'Transparent sticker'],
] as const;

export function ShareBite({ bite, placeName, onClose }: { bite: Bite; placeName: string; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const [shape, setShape] = useState<'story' | 'square'>('story');
  const [includeDate, setIncludeDate] = useState(false);
  const [includePlace, setIncludePlace] = useState(false);
  const [imageStates, setImageStates] = useState<Record<number, 'loaded' | 'failed'>>({});
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const captureViews = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const position = useRef(0);
  const exporting = useRef(false);
  const { width, height } = useWindowDimensions();
  const [overlay, overlayLabel] = overlays[page];
  const sticker = overlay === 'sticker';
  const ratio = shape === 'story' ? 9 / 16 : 1;
  const stageHeight = Math.max(260, height * 0.63);
  const previewWidth = Math.min(width - 32, 520, (stageHeight - 20) * ratio);
  const currentPage = useRef(0);
  useEffect(() => {
    position.current = currentPage.current * width;
    pager.current?.scrollTo({ x: position.current, animated: false });
  }, [width]);
  const details = [includeDate ? formatDate(bite.date) : '', includePlace ? placeName : ''].filter(Boolean);

  async function exportImage(action: 'save' | 'share') {
    const preview = captureViews.current[page];
    if (exporting.current || !preview || Math.abs(position.current - page * width) >= 2 || (!sticker && imageStates[page] !== 'loaded')) return;
    exporting.current = true;
    setBusy(true);
    setFeedback('');
    let uri: string | undefined;
    let release: ((uri: string) => void) | undefined;
    let handedOff = false;
    try {
      const { captureRef, releaseCapture } = await import('react-native-view-shot');
      release = releaseCapture;
      const target = findNodeHandle(preview);
      if (typeof target !== 'number') throw new Error('Preview unavailable');
      uri = await captureRef(target, { format: 'png', result: 'tmpfile' });
      if (action === 'save') {
        const { Asset, requestPermissionsAsync } = await import('expo-media-library');
        if (Platform.OS === 'ios' && !(await requestPermissionsAsync(true)).granted) throw new Error('Photo permission denied');
        if (Platform.OS === 'android' && Number(Platform.Version) < 29) {
          const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
          if (status !== PermissionsAndroid.RESULTS.GRANTED) throw new Error('Photo permission denied');
        }
        await Asset.create(uri);
        setFeedback('Saved to your photo library.');
      } else {
        const sharing = await import('expo-sharing');
        if (!(await sharing.isAvailableAsync())) throw new Error('Sharing unavailable');
        await sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
        // Android share targets can read the cached file after the chooser returns.
        handedOff = true;
      }
    } catch {
      setFeedback(action === 'save' ? 'Couldn’t save the image. Check photo permissions and try again.' : 'Couldn’t share the image. Try again or save it first.');
    } finally {
      if (uri && !handedOff) release?.(uri);
      exporting.current = false;
      setBusy(false);
    }
  }

  const ready = !busy && (sticker || imageStates[page] === 'loaded');

  return (
    <Modal visible animationType="slide" onRequestClose={() => { if (!exporting.current) onClose(); }}>
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>Share bite</Text>
          <Pressable accessibilityRole="button" disabled={busy} onPress={onClose} style={styles.close}>
            <Text style={styles.controlText}>Cancel</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            directionalLockEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            scrollEnabled={!busy}
            scrollEventThrottle={16}
            onScroll={({ nativeEvent }) => {
              position.current = nativeEvent.contentOffset.x;
              const next = Math.max(0, Math.min(overlays.length - 1, Math.round(position.current / width)));
              if (next !== currentPage.current) {
                currentPage.current = next;
                setPage(next);
                setFeedback('');
              }
            }}
          >
            {overlays.map(([kind, label], index) => (
              <View key={kind} style={[styles.stage, { width, height: stageHeight }]} accessibilityElementsHidden={index !== page} importantForAccessibility={index === page ? 'auto' : 'no-hide-descendants'}>
                {kind === 'sticker' ? (
                  <View style={styles.stickerStage}>
                    <Checkerboard height={stageHeight} />
                    <View ref={(view) => { captureViews.current[index] = view; }} collapsable={false} style={styles.sticker}>
                      <BiteScore rating={bite.rating} />
                      {details.map((detail, detailIndex) => <Text key={detailIndex} style={styles.stickerDetail}>{detail}</Text>)}
                    </View>
                  </View>
                ) : (
                  <View ref={(view) => { captureViews.current[index] = view; }} collapsable={false} style={[styles.photo, { width: previewWidth, aspectRatio: ratio }]}>
                    <Image accessibilityLabel={label + ' photo preview'} source={{ uri: bite.photoUri }} resizeMode="cover" fadeDuration={0} style={styles.image}
                      onLoad={() => setImageStates((previous) => ({ ...previous, [index]: 'loaded' }))}
                      onError={() => setImageStates((previous) => ({ ...previous, [index]: 'failed' }))}
                    />
                    <View style={styles.overlay}>
                      {kind === 'full' ? <Text numberOfLines={2} style={styles.dish}>{bite.dishName || 'Untitled bite'}</Text> : null}
                      <BiteScore rating={bite.rating} />
                      {kind === 'full' ? <Text numberOfLines={2} style={styles.overlayText}>{ratingLabel(bite.rating)}</Text> : null}
                      {details.map((detail, detailIndex) => <Text key={detailIndex} numberOfLines={2} style={styles.overlayText}>{detail}</Text>)}
                    </View>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Export style"
            accessibilityHint="Adjust to see another preview"
            accessibilityValue={{ min: 1, max: overlays.length, now: page + 1, text: overlayLabel }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={({ nativeEvent }) => {
              if (exporting.current) return;
              const step = nativeEvent.actionName === 'increment' ? 1 : -1;
              const next = Math.max(0, Math.min(overlays.length - 1, page + step));
              pager.current?.scrollTo({ x: next * width, animated: false });
            }}
            style={styles.pageStatus}
          >
            <Text style={styles.overlayTitle}>{overlayLabel}</Text>
            <View style={styles.dots}>
              {overlays.map(([kind], index) => <View key={kind} style={[styles.dot, page === index && styles.activeDot]} />)}
            </View>
            <Text style={styles.swipeHint}>Swipe to change style</Text>
          </View>
          <View style={styles.controls}>
            {!sticker && imageStates[page] === 'failed' ? <Text accessibilityRole="alert" style={styles.feedback}>The photo couldn’t be opened. You can still export a sticker.</Text> : null}
            {!sticker ? (
              <View style={styles.choices}>
                <Choice label="Story 9:16" selected={shape === 'story'} disabled={busy} onPress={() => setShape('story')} />
                <Choice label="Square 1:1" selected={shape === 'square'} disabled={busy} onPress={() => setShape('square')} />
              </View>
            ) : null}
            <View style={styles.settings}>
              <View style={styles.setting}>
                <Text style={styles.controlText}>Include date</Text>
                <Switch accessibilityLabel="Include date" value={includeDate} onValueChange={setIncludeDate} disabled={busy} />
              </View>
              {placeName ? <View style={styles.setting}>
                <Text style={styles.controlText}>Include place</Text>
                <Switch accessibilityLabel="Include place" value={includePlace} onValueChange={setIncludePlace} disabled={busy} />
              </View> : null}
            </View>
            {feedback ? <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text> : null}
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable accessibilityRole="button" style={styles.save} disabled={!ready} onPress={() => void exportImage('save')}>
            <Text style={[styles.controlText, !ready && styles.dimmed]}>Save image</Text>
          </Pressable>
          <View style={styles.share}>
            <PrimaryButton label={busy ? 'Preparing…' : 'Share'} disabled={!ready} onPress={() => void exportImage('share')} />
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function Choice({ label, selected, disabled, onPress }: { label: string; selected: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={[styles.choice, selected && styles.selected]}>
      <Text style={[styles.controlText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

function Checkerboard({ height }: { height: number }) {
  return (
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.checkerboard}>
      {Array.from({ length: 12 * Math.ceil(height / 24) }, (_, index) => (
        <View key={index} style={[styles.tile, (index + Math.floor(index / 12)) % 2 === 0 && styles.darkTile]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  header: { minHeight: 58, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flexShrink: 1, fontSize: 23, fontWeight: '900', color: colors.ube },
  close: { minHeight: 48, justifyContent: 'center' },
  content: { paddingBottom: 12 },
  controls: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 20, gap: 6 },
  stage: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paleUbe, paddingVertical: 10, overflow: 'hidden' },
  pageStatus: { minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 5 },
  overlayTitle: { color: colors.ube, fontSize: 16, fontWeight: '800' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.journalMuted, opacity: 0.55 },
  activeDot: { width: 16, backgroundColor: colors.ube, opacity: 1 },
  swipeHint: { color: colors.journalMuted, fontSize: 11 },
  photo: { backgroundColor: colors.ink, overflow: 'hidden', justifyContent: 'flex-end' },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  overlay: { padding: 12, paddingTop: 26, alignItems: 'flex-start', gap: 4, experimental_backgroundImage: 'linear-gradient(to bottom, transparent, rgba(39,19,63,0.93) 50%, #27133F)' },
  dish: { color: colors.white, fontSize: 20, fontWeight: '900' },
  overlayText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  stickerStage: { width: '90%', height: '100%', maxWidth: 520, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', padding: 12 },
  checkerboard: { ...StyleSheet.absoluteFill, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', backgroundColor: colors.white },
  tile: { width: '8.333%', height: 24 },
  darkTile: { backgroundColor: colors.journalLine },
  sticker: { alignItems: 'center', padding: 2, gap: 3, backgroundColor: 'transparent' },
  stickerDetail: { backgroundColor: colors.coconut, color: colors.ube, fontSize: 12, fontWeight: '700', borderRadius: 10, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 9, borderRadius: 14, borderWidth: 1, borderColor: colors.journalLine },
  selected: { backgroundColor: colors.ube, borderColor: colors.ube },
  controlText: { color: colors.ube, fontSize: 13, fontWeight: '700' },
  selectedText: { color: colors.white },
  settings: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, borderTopWidth: 1, borderColor: colors.journalLine },
  setting: { minHeight: 48, flexGrow: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  feedback: { color: colors.ink, fontSize: 13, lineHeight: 19 },
  footer: { flexDirection: 'row', gap: 10, borderTopWidth: 1, borderColor: colors.journalLine, paddingHorizontal: 20, paddingVertical: 8 },
  save: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  share: { flex: 1 },
  dimmed: { opacity: 0.5 },
});
