import { StyleSheet, View } from 'react-native';

import { colors } from './theme';

export function JournalIcon({ name, color = colors.ube }: { name: 'search' | 'plus' | 'map' | 'bites' | 'down' | 'photo' | 'bookmark' | 'surprise' | 'delete'; color?: string }) {
  return (
    <View style={styles.icon} importantForAccessibility="no">
      {name === 'search' && <>
        <View style={[styles.lens, { borderColor: color }]} />
        <View style={[styles.handle, { backgroundColor: color }]} />
      </>}
      {name === 'plus' && <>
        <View style={[styles.plus, { backgroundColor: color }]} />
        <View style={[styles.plus, styles.vertical, { backgroundColor: color }]} />
      </>}
      {name === 'map' && <>
        <View style={[styles.pin, { borderColor: color }]} />
        <View style={[styles.pinDot, { backgroundColor: color }]} />
      </>}
      {name === 'bites' && <>
        <View style={[styles.fork, { borderColor: color }]} />
        <View style={[styles.stem, { backgroundColor: color }]} />
        <View style={[styles.knife, { backgroundColor: color }]} />
      </>}
      {name === 'photo' && <>
        <View style={[styles.frame, { borderColor: color }]} />
        <View style={[styles.photoPeak, { borderColor: color }]} />
      </>}
      {name === 'bookmark' && <View style={[styles.bookmark, { borderColor: color }]} />}
      {name === 'surprise' && [0, 45, 90, 135].map((angle) => (
        <View key={angle} style={[styles.plus, { backgroundColor: color, transform: [{ rotate: `${angle}deg` }] }]} />
      ))}
      {name === 'delete' && <>
        <View style={[styles.bin, { borderColor: color }]} />
        <View style={[styles.binLid, { backgroundColor: color }]} />
      </>}
      {name === 'down' && <View style={[styles.down, { borderColor: color }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 20, height: 20, justifyContent: 'center', alignItems: 'center' },
  lens: { position: 'absolute', top: 2, left: 2, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  handle: { position: 'absolute', top: 14, left: 11, width: 8, height: 2, borderRadius: 1, transform: [{ rotate: '45deg' }] },
  plus: { position: 'absolute', width: 13, height: 2, borderRadius: 1 },
  vertical: { transform: [{ rotate: '90deg' }] },
  pin: { width: 12, height: 12, marginTop: -3, borderRadius: 6, borderBottomRightRadius: 0, borderWidth: 1.8, transform: [{ rotate: '45deg' }] },
  pinDot: { position: 'absolute', top: 7, width: 4, height: 4, borderRadius: 2 },
  fork: { position: 'absolute', top: 2, left: 4, width: 6, height: 8, borderWidth: 1.6, borderTopWidth: 0, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
  stem: { position: 'absolute', top: 8, left: 6, width: 2, height: 10, borderRadius: 1 },
  knife: { position: 'absolute', top: 2, left: 13, width: 3, height: 16, borderRadius: 2 },
  frame: { width: 15, height: 13, borderWidth: 1.6, borderRadius: 3 },
  photoPeak: { position: 'absolute', top: 9, width: 6, height: 6, borderLeftWidth: 1.6, borderTopWidth: 1.6, transform: [{ rotate: '45deg' }] },
  bookmark: { width: 10, height: 15, borderWidth: 1.8, borderTopLeftRadius: 2, borderTopRightRadius: 2, borderBottomLeftRadius: 3 },
  bin: { width: 10, height: 11, marginTop: 4, borderWidth: 1.6, borderTopWidth: 0, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  binLid: { position: 'absolute', width: 13, height: 2, top: 4, borderRadius: 1 },
  down: { width: 7, height: 7, borderRightWidth: 1.8, borderBottomWidth: 1.8, marginTop: -4, transform: [{ rotate: '45deg' }] },
});
