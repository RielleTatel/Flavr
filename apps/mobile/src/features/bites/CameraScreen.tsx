import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../shared/theme';

export function CameraScreen({
  onBack,
  onPhoto,
  onGallery,
}: {
  onBack: () => void;
  onPhoto: (uri: string) => void;
  onGallery: () => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const cameraRef = useRef<CameraView>(null);
  const didRequest = useRef(false);

  useEffect(() => {
    if (!permission || didRequest.current) return;
    didRequest.current = true;
    if (!permission.granted && permission.canAskAgain) void requestPermission();
  }, [permission, requestPermission]);

  const takePhoto = async () => {
    if (!cameraReady || !cameraRef.current) return;
    setCameraError('');
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.95 });
      if (photo?.uri) onPhoto(photo.uri);
    } catch {
      setCameraError('The photo didn’t capture. Try again or choose one from Gallery.');
    }
  };

  return (
    <View style={styles.cameraScreen}>
      <StatusBar style="light" />
      {permission?.granted ? (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          onCameraReady={() => setCameraReady(true)}
          onMountError={() => setCameraError('The camera couldn’t open. You can still choose a photo from Gallery.')}
        />
      ) : (
        <View style={styles.cameraDenied}>
          <Text style={styles.cameraDeniedIcon}>◎</Text>
          <Text style={styles.cameraDeniedTitle}>Camera access is off</Text>
          <Text style={styles.cameraDeniedCopy}>You can still add a bite with a photo from your Gallery.</Text>
          {permission?.canAskAgain ? (
            <Pressable onPress={() => void requestPermission()} style={styles.permissionButton}>
              <Text style={styles.permissionButtonText}>Allow camera</Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => void Linking.openSettings()} style={styles.permissionButton}>
              <Text style={styles.permissionButtonText}>Open settings</Text>
            </Pressable>
          )}
        </View>
      )}

      <Pressable accessibilityRole="button" accessibilityLabel="Close camera" onPress={onBack} style={[styles.cameraClose, { top: insets.top + 12 }]}>
        <Text style={styles.cameraCloseText}>×</Text>
      </Pressable>
      <View style={[styles.cameraBottom, { paddingBottom: insets.bottom + 18 }]}>
        {cameraError ? <Text accessibilityRole="alert" style={[styles.cameraError, { bottom: insets.bottom + 113 }]}>{cameraError}</Text> : null}
        <Pressable accessibilityRole="button" onPress={() => void onGallery()} style={styles.galleryButton}>
          <Text style={styles.galleryGlyph}>▧</Text>
          <Text style={styles.galleryLabel}>Gallery</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          disabled={!permission?.granted || !cameraReady}
          onPress={() => void takePhoto()}
          style={[styles.shutter, (!permission?.granted || !cameraReady) && styles.shutterDisabled]}
        >
          <View style={styles.shutterInner} />
        </Pressable>
        <View style={styles.cameraBalance} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cameraScreen: { flex: 1, backgroundColor: '#1A1221' },
  cameraDenied: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 37, paddingBottom: 105 },
  cameraDeniedIcon: { color: colors.yellow, fontSize: 54, marginBottom: 13 },
  cameraDeniedTitle: { color: colors.white, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  cameraDeniedCopy: { color: '#E6DDEF', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10, maxWidth: 310 },
  permissionButton: { marginTop: 20, backgroundColor: colors.coral, borderRadius: 15, paddingHorizontal: 20, paddingVertical: 13 },
  permissionButtonText: { color: colors.ink, fontWeight: '800' },
  cameraClose: { position: 'absolute', left: 20, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30, 19, 42, 0.58)' },
  cameraCloseText: { color: colors.white, fontSize: 30, lineHeight: 34, marginTop: -2 },
  cameraBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, minHeight: 147, paddingHorizontal: 31, paddingBottom: 33, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', backgroundColor: 'rgba(25, 16, 36, 0.42)' },
  cameraError: { position: 'absolute', bottom: 123, left: 25, right: 25, color: colors.white, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  galleryButton: { width: 66, alignItems: 'center', paddingBottom: 6 },
  galleryGlyph: { color: colors.white, fontSize: 28, lineHeight: 33 },
  galleryLabel: { color: colors.white, fontSize: 12, fontWeight: '700', marginTop: 2 },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  shutterDisabled: { opacity: 0.55 },
  shutterInner: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.white },
  cameraBalance: { width: 66 },
});
