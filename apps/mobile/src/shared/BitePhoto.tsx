import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { formatDate, ratingLabel, type Bite } from './domain';
import { colors } from './theme';

const starOffsets = [0.01859, 0.25915, 0.49914, 0.73913, 0.97912];
const stars = require('../../assets/journal/rating-stars.png');

export function BiteStar({ index, rating, size = 16 }: { index: number; rating: Bite['rating'] | null; size?: number }) {
  const fill = Math.min(1, Math.max(0, ((rating ?? 0) - index * 2) / 2));
  const width = size * 5.12264;
  const height = size * 1.70755;
  const position = { position: 'absolute' as const, width, height, left: (size - width) * starOffsets[index], top: (size - height) * 0.52667 };
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image source={stars} resizeMode="stretch" style={[position, styles.mutedStar]} />
      {fill > 0 ? (
        <View style={{ width: size * fill, height: size, overflow: 'hidden' }}>
          <Image source={stars} resizeMode="stretch" style={position} />
        </View>
      ) : null}
    </View>
  );
}

export function BiteScore({ rating }: { rating: Bite['rating'] }) {
  return (
    <View accessible accessibilityLabel={`${rating / 2} out of 5 bites`} style={styles.score}>
      {starOffsets.map((offset, index) => <BiteStar key={offset} index={index} rating={rating} />)}
      <Text style={styles.scoreText}>{rating / 2}</Text>
    </View>
  );
}

export function BitePhoto({ bite, height, fullPhoto = false, showRatingLabel = false }: { bite: Bite; height: number; fullPhoto?: boolean; showRatingLabel?: boolean }) {
  const [sourceSize, setSourceSize] = useState<{ uri: string; ratio: number } | null>(null);
  const originalRatio = sourceSize?.uri === bite.photoUri ? sourceSize.ratio : null;

  return (
    <View style={[styles.photo, fullPhoto && originalRatio ? { aspectRatio: originalRatio } : { height }]}>
      <Image
        source={{ uri: bite.photoUri }}
        style={styles.image}
        resizeMode={fullPhoto ? 'contain' : 'cover'}
        onLoad={({ nativeEvent: { source } }) => {
          if (source.width > 0 && source.height > 0) {
            setSourceSize({ uri: bite.photoUri, ratio: source.width / source.height });
          }
        }}
      />
      {fullPhoto ? null : (
        <>
          <View pointerEvents="none" style={styles.shade} />
          <View style={styles.top}>
            <Text style={styles.date}>{formatDate(bite.date)}</Text>
            {bite.memorable ? <Text accessibilityLabel="Worth remembering" style={styles.marker}>✦</Text> : null}
          </View>
          <View style={styles.caption}>
            <Text numberOfLines={2} style={styles.name}>{bite.dishName || 'Untitled bite'}</Text>
            {showRatingLabel ? (
              <View style={styles.ratingRow}>
                <BiteScore rating={bite.rating} />
                <Text style={styles.ratingLabel}>{ratingLabel(bite.rating)}</Text>
              </View>
            ) : <BiteScore rating={bite.rating} />}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', overflow: 'hidden', borderRadius: 22, backgroundColor: colors.ink },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  top: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  date: { flexShrink: 1, overflow: 'hidden', backgroundColor: colors.coconut, color: colors.ube, borderRadius: 14, paddingHorizontal: 7, paddingVertical: 2, fontSize: 11, fontWeight: '800' },
  marker: { color: colors.yellow, backgroundColor: colors.ink, borderRadius: 16, overflow: 'hidden', textAlign: 'center', paddingHorizontal: 8, fontSize: 19 },
  shade: { ...StyleSheet.absoluteFill, experimental_backgroundImage: 'linear-gradient(to bottom, rgba(33,18,40,0.33), transparent 24%, transparent 35%, rgba(33,18,40,0.91) 82%, #211228)' },
  caption: { position: 'absolute', bottom: 0, left: 0, right: 0, gap: 6, alignItems: 'flex-start', padding: 13 },
  ratingRow: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 },
  ratingLabel: { flexShrink: 1, maxWidth: '47%', marginLeft: 'auto', color: colors.coconut, textAlign: 'right', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  name: { color: colors.coconut, fontSize: 20, lineHeight: 23, letterSpacing: -0.55, fontWeight: '900' },
  score: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 3, borderRadius: 14, paddingHorizontal: 6, paddingVertical: 3, backgroundColor: colors.coconut },
  scoreText: { color: colors.ube, fontSize: 15, lineHeight: 17, fontWeight: '800', paddingLeft: 6, marginLeft: 2, borderLeftWidth: 1, borderColor: colors.journalLine },
  mutedStar: { tintColor: colors.ube, opacity: 0.36 },
});
