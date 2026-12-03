import { Camera, Map as MapView, Marker, ViewAnnotation, type ViewAnnotationRef, type CameraRef, type CameraProps } from '@maplibre/maplibre-react-native';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Image, Linking, PanResponder, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Bite, Place } from '../../shared/domain';
import { formatRating } from '../../shared/domain';
import { BiteScore, BiteStar } from '../../shared/BitePhoto';
import { colors } from '../../shared/theme';

const mapStyle = Constants.expoConfig?.extra?.mapStyleUrl ?? 'https://tiles.openfreemap.org/styles/liberty';

type MapScreenProps = {
  places: Place[];
  bites: Bite[];
  onClose: () => void;
  onMovePlace: (place: Place) => Promise<void>;
  onOpenBite: (bite: Bite) => void;
};

export function MapScreen({ places, bites, onClose, onOpenBite, onMovePlace }: MapScreenProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const camera = useRef<CameraRef>(null);
  const draggablePin = useRef<ViewAnnotationRef>(null);
  const savingPin = useRef(false);
  const [movingPin, setMovingPin] = useState<{ placeId: string; coordinates: [number, number] } | null>(null);
  const [pinSaving, setPinSaving] = useState(false);
  const [pinError, setPinError] = useState('');
  const [sheetHeight, setSheetHeight] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [showPlaceList, setShowPlaceList] = useState(false);
  const [expandedFallbackPlaceId, setExpandedFallbackPlaceId] = useState<string | null>(null);

  const visitsByPlace = useMemo(() => {
    const grouped = new Map<string, Bite[]>();
    for (const bite of bites) {
      if (!bite.placeId) continue;
      const visits = grouped.get(bite.placeId);
      if (visits) visits.push(bite);
      else grouped.set(bite.placeId, [bite]);
    }
    return grouped;
  }, [bites]);
  const selectedPlace = places.find((place) => place.id === selectedPlaceId) ?? null;
  const placeBites = selectedPlace ? visitsByPlace.get(selectedPlace.id) ?? [] : [];

  const cameraState = useMemo(() => {
    if (places.length <= 1) {
      const place = places[0];
      return {
        center: place ? [place.longitude, place.latitude] as [number, number] : [0, 15] as [number, number],
        zoom: place ? 13 : 1.8,
      } as CameraProps['initialViewState'];
    }

    const longitudes = places.map((place) => place.longitude);
    const latitudes = places.map((place) => place.latitude);
    const west = Math.min(...longitudes);
    const east = Math.max(...longitudes);
    const south = Math.min(...latitudes);
    const north = Math.max(...latitudes);
    if (west === east && south === north) {
      return { center: [west, south] as [number, number], zoom: 13 } as CameraProps['initialViewState'];
    }
    return {
      bounds: [west, south, east, north] as [number, number, number, number],
      padding: { top: 100, right: 48, bottom: 300, left: 48 },
    } as CameraProps['initialViewState'];
  }, [places]);

  const showFallbackList = mapFailed || showPlaceList;
  useEffect(() => {
    if (!selectedPlace || showFallbackList || !sheetHeight || movingPin) return;
    camera.current?.easeTo({
      center: [selectedPlace.longitude, selectedPlace.latitude],
      padding: { top: insets.top + 64, bottom: sheetHeight + 18, left: 20, right: 20 },
      duration: 240,
    });
  }, [selectedPlace, showFallbackList, sheetHeight, insets.top, movingPin]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (savingPin.current) return true;
      if (movingPin) {
        setMovingPin(null);
        return true;
      }
      if (showPlaceList && !mapFailed) setShowPlaceList(false);
      else if (selectedPlaceId && !mapFailed) {
        setSelectedPlaceId(null);
        setExpanded(false);
      } else onClose();
      return true;
    });
    return () => subscription.remove();
  }, [mapFailed, onClose, selectedPlaceId, showPlaceList, movingPin]);
  const sheetPanResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 10 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
    onPanResponderRelease: (_event, gesture) => {
      if (gesture.dy < -40) setExpanded(true);
      if (gesture.dy > 40) {
        setExpanded(false);
        setSelectedPlaceId(null);
      }
    },
  }), []);

  function updatePin(longitude: number, latitude: number) {
    if (savingPin.current || !Number.isFinite(longitude) || !Number.isFinite(latitude) || Math.abs(latitude) > 90) return;
    const wrappedLongitude = ((longitude + 180) % 360 + 360) % 360 - 180;
    setMovingPin((current) => current ? { ...current, coordinates: [wrappedLongitude, latitude] } : null);
    setPinError('');
  }

  async function savePin() {
    if (savingPin.current || !movingPin || selectedPlace?.id !== movingPin.placeId) return;
    savingPin.current = true;
    setPinSaving(true);
    setPinError('');
    const [longitude, latitude] = movingPin.coordinates;
    try {
      await onMovePlace({ ...selectedPlace, longitude, latitude });
      setMovingPin(null);
    } catch {
      setPinError('Couldn’t move the pin. Try saving again.');
    } finally {
      savingPin.current = false;
      setPinSaving(false);
    }
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      {!showFallbackList ? (
        <MapView
          mapStyle={mapStyle}
          style={StyleSheet.absoluteFill}
          onDidFailLoadingMap={() => { setMovingPin(null); setMapFailed(true); }}
          onPress={({ nativeEvent }) => { if (movingPin) updatePin(...nativeEvent.lngLat); }}
          compass
          attribution={false}
        >
          <Camera ref={camera} initialViewState={cameraState} />
          {places.map((place) => {
            const moving = movingPin?.placeId === place.id;
            const pin = (
              <View collapsable={false} style={styles.flag}>
                <View style={[styles.mapPin, selectedPlaceId === place.id && styles.mapPinSelected]}>
                  <PlaceThumbnail bite={visitsByPlace.get(place.id)?.[0]} onLoad={moving ? () => draggablePin.current?.refresh() : undefined} />
                </View>
                <View pointerEvents="none" style={styles.flagPole}>
                  <View style={styles.flagPennant} />
                </View>
              </View>
            );
            if (moving && movingPin) {
              return (
                <ViewAnnotation key={place.id + '-move'} ref={draggablePin} id={place.id + '-move'} lngLat={movingPin.coordinates}
                  draggable={!pinSaving} selected onDragEnd={({ nativeEvent }) => updatePin(...nativeEvent.lngLat)}>
                  {pin}
                </ViewAnnotation>
              );
            }
            return (
              <Marker key={place.id} id={place.id} lngLat={[place.longitude, place.latitude]} onPress={() => {
                if (movingPin) return;
                setSelectedPlaceId(place.id);
                setExpanded(false);
              }}>
                {pin}
              </Marker>
            );
          })}
        </MapView>
      ) : (
        <View style={[styles.placeListScreen, { paddingTop: insets.top + 68, paddingBottom: insets.bottom + 80 }]}>
          <Text style={styles.placeListTitle}>Saved places</Text>
          {mapFailed ? <Text accessibilityRole="alert" style={styles.placeListEmpty}>Map tiles couldn’t load. You can still browse your saved bites.</Text> : null}
          {places.length === 0 ? (
            <Text style={styles.placeListEmpty}>Add a place from Bite Detail to see it here.</Text>
          ) : (
            <ScrollView contentContainerStyle={styles.placeListContent}>
              {places.map((place) => {
                const newest = visitsByPlace.get(place.id) ?? [];
                return (
                  <View key={place.id}>
                    <View style={styles.placeListItem}>
                      <View style={styles.placeListSymbol}><PlaceThumbnail bite={newest[0]} /></View>
                      <View style={styles.placeListCopy}>
                        <Text style={styles.placeListName}>{place.name || 'Saved place'}</Text>
                        <Text style={styles.placeListSub}>{newest.length} {newest.length === 1 ? 'bite' : 'bites'}</Text>
                      </View>
                      {newest.length > 0 ? (
                        <Pressable onPress={() => setExpandedFallbackPlaceId(expandedFallbackPlaceId === place.id ? null : place.id)} style={styles.placeListOpen}>
                          <Text style={styles.placeListOpenText}>{expandedFallbackPlaceId === place.id ? 'Hide bites' : 'View bites'}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                    {expandedFallbackPlaceId === place.id ? newest.map((bite) => (
                      <Pressable key={bite.id} onPress={() => onOpenBite(bite)} style={styles.fallbackBiteRow}>
                        <Image source={{ uri: bite.photoUri }} style={styles.fallbackBitePhoto} />
                        <View style={styles.placeListCopy}>
                          <Text style={styles.placeListName} numberOfLines={1}>{bite.dishName || 'Untitled bite'}</Text>
                          <Text style={styles.placeListSub}>{formatRating(bite.rating)} · {formatShortDate(bite.date)}</Text>
                        </View>
                        <Text style={styles.visitChevron}>›</Text>
                      </Pressable>
                    )) : null}
                  </View>
                );
              })}
            </ScrollView>
          )}
          <Pressable accessibilityRole="button" onPress={() => {
            setShowPlaceList(false);
            setMapFailed(false);
          }} style={[styles.mapReturnButton, { bottom: insets.bottom + 14 }]}>
            <Text style={styles.mapReturnText}>{mapFailed ? 'Retry map' : 'Back to map'}</Text>
          </Pressable>
        </View>
      )}

      <Pressable accessibilityRole="button" disabled={pinSaving} onPress={movingPin ? () => setMovingPin(null) : onClose} style={[styles.closeButton, { top: insets.top + 12 }]}>
        <Text style={styles.closeGlyph}>‹</Text>
        <Text style={styles.closeText}>{movingPin ? 'Cancel' : 'Journal'}</Text>
      </Pressable>
      {!showFallbackList && !movingPin ? (
        <Pressable accessibilityRole="button" onPress={() => setShowPlaceList(true)} style={[styles.listButton, { top: insets.top + 12 }]}>
          <Text style={styles.listButtonText}>Places</Text>
        </Pressable>
      ) : null}

      {!showFallbackList && places.length === 0 ? (
        <View style={[styles.emptyCard, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          <Text style={styles.emptyTitle}>Your food map starts here</Text>
          <Text style={styles.emptyCopy}>Add a place from Bite Detail to see your meals gathered on the map.</Text>
          <Attribution />
        </View>
      ) : null}

      {!showFallbackList && movingPin ? (
        <View style={[styles.placeSheet, { paddingTop: 16, paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.selectedPlaceName}>Move pin</Text>
          <Text style={styles.emptyCopy}>Touch and hold the pin to drag it, or tap a new spot.</Text>
          {pinError ? <Text accessibilityRole="alert" style={styles.pinError}>{pinError}</Text> : null}
          <Pressable accessibilityRole="button" disabled={pinSaving} onPress={() => void savePin()} style={styles.savePin}>
            <Text style={styles.mapReturnText}>{pinSaving ? 'Saving…' : 'Save location'}</Text>
          </Pressable>
          <Attribution />
        </View>
      ) : null}

      {!showFallbackList && selectedPlace && !movingPin ? (
        <View onLayout={({ nativeEvent }) => setSheetHeight(nativeEvent.layout.height)}
          style={[styles.placeSheet, { maxHeight: height * (expanded ? 0.68 : 0.54), paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.sheetGrab} {...sheetPanResponder.panHandlers}><View style={styles.handle} /></View>
          <View style={styles.placeSheetHeader} {...sheetPanResponder.panHandlers}>
            <View>
              <Text style={styles.selectedPlaceName}>{selectedPlace.name || 'Saved place'}</Text>
              <Text style={styles.selectedPlaceCount}>{placeBites.length} {placeBites.length === 1 ? 'visit' : 'visits'}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close place details" onPress={() => setSelectedPlaceId(null)} style={styles.dismissButton}>
              <Text style={styles.dismissText}>×</Text>
            </Pressable>
          </View>
          {placeBites.length > 0 ? (
            <ScrollView style={styles.visitScroll} contentContainerStyle={styles.visitList}>
              {placeBites.slice(0, expanded ? placeBites.length : 1).map((bite) => (
                <Pressable key={bite.id} accessibilityRole="button" onPress={() => onOpenBite(bite)} style={styles.visitRow}>
                  <Image source={{ uri: bite.photoUri }} style={styles.visitPhoto} />
                  <View style={styles.visitCopy}>
                    <Text style={styles.visitName} numberOfLines={1}>{bite.dishName || 'Untitled bite'}</Text>
                    <Text style={styles.visitSub}>{formatShortDate(bite.date)}</Text>
                    <BiteScore rating={bite.rating} />
                  </View>
                  <Text style={styles.visitChevron}>›</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyCopy}>This saved place has no bites yet.</Text>
          )}
          {placeBites.length > 1 ? (
            <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded((value) => !value)} style={styles.expandButton}>
              <Text style={styles.expandText}>{expanded ? 'Show latest bite' : 'See all visits'}</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" onPress={() => {
            setPinError('');
            setMovingPin({ placeId: selectedPlace.id, coordinates: [selectedPlace.longitude, selectedPlace.latitude] });
          }} style={styles.expandButton}><Text style={styles.expandText}>Move pin</Text></Pressable>
          <Attribution />
        </View>
      ) : null}

      {!showFallbackList && !selectedPlace && places.length > 0 ? (
        <View style={[styles.fallbackAttribution, { bottom: insets.bottom + 12 }]}>
          <Attribution />
        </View>
      ) : null}
    </View>
  );
}

function PlaceThumbnail({ bite, onLoad }: { bite?: Bite; onLoad?: () => void }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  if (!bite?.photoUri || failedUri === bite.photoUri) return <BiteStar index={3} rating={10} size={24} />;
  return <Image source={{ uri: bite.photoUri }} resizeMode="cover" fadeDuration={0} style={styles.placeThumbnail} onLoad={onLoad} onError={() => { setFailedUri(bite.photoUri); if (onLoad) requestAnimationFrame(onLoad); }} />;
}

function Attribution() {
  return (
    <View style={styles.attribution}>
      <Text accessibilityRole="link" onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright')} style={styles.attributionText}>© OpenStreetMap</Text>
      <Text accessibilityRole="link" onPress={() => void Linking.openURL('https://openmaptiles.org/')} style={styles.attributionText}>© OpenMapTiles</Text>
    </View>
  );
}

function formatShortDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#E8F3EB' },
  closeButton: { position: 'absolute', left: 18, flexDirection: 'row', alignItems: 'center', paddingVertical: 9, paddingHorizontal: 13, borderRadius: 22, backgroundColor: colors.coconut, shadowColor: colors.ube, shadowOpacity: 0.15, shadowRadius: 12, elevation: 4 },
  closeGlyph: { color: colors.ube, fontSize: 29, lineHeight: 30, marginRight: 5 },
  closeText: { color: colors.ube, fontWeight: '700', fontSize: 14 },
  listButton: { position: 'absolute', right: 18, paddingVertical: 11, paddingHorizontal: 15, borderRadius: 22, backgroundColor: colors.coconut },
  listButtonText: { color: colors.ube, fontSize: 13, fontWeight: '700' },
  emptyCard: { position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 230, paddingHorizontal: 25, paddingTop: 14, paddingBottom: 27, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.coconut },
  handle: { alignSelf: 'center', width: 37, height: 4, borderRadius: 2, backgroundColor: '#D8CDDE', marginBottom: 8 },
  emptyTitle: { color: colors.ube, fontSize: 23, fontWeight: '800', letterSpacing: -0.5 },
  emptyCopy: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 8, maxWidth: 320 },
  attribution: { alignSelf: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  attributionText: { color: colors.ube, fontSize: 11, textDecorationLine: 'underline' },
  flag: { width: 59, height: 55, alignItems: 'center', justifyContent: 'center' },
  flagPole: { position: 'absolute', top: 2, left: 41, width: 2, height: 21, borderRadius: 1, backgroundColor: colors.ube, transform: [{ rotate: '12deg' }] },
  flagPennant: { position: 'absolute', top: 1, left: 1, width: 13, height: 10, borderTopRightRadius: 5, borderBottomRightRadius: 5, backgroundColor: colors.coral },
  mapPin: { width: 41, height: 41, borderRadius: 21, backgroundColor: colors.paleUbe, borderWidth: 3, borderColor: colors.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', elevation: 3 },
  mapPinSelected: { backgroundColor: colors.ube, borderColor: colors.yellow },
  placeThumbnail: { width: '100%', height: '100%', borderRadius: 20 },
  placeSheet: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 4, paddingBottom: 25, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.coconut },
  savePin: { minHeight: 48, borderRadius: 15, marginTop: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ube },
  pinError: { color: colors.danger, marginTop: 8 },
  sheetGrab: { minHeight: 28, justifyContent: 'center' },
  visitScroll: { flexGrow: 0, flexShrink: 1 },
  placeSheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 },
  selectedPlaceName: { color: colors.ube, fontSize: 21, fontWeight: '800' },
  selectedPlaceCount: { color: colors.muted, fontSize: 12, marginTop: 3 },
  dismissButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paleUbe },
  dismissText: { color: colors.ube, fontSize: 25, lineHeight: 29 },
  visitList: { gap: 8 },
  visitRow: { minHeight: 67, borderRadius: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, padding: 7, marginBottom: 7 },
  visitPhoto: { width: 51, height: 51, borderRadius: 10, backgroundColor: colors.paleUbe },
  visitCopy: { flex: 1, paddingHorizontal: 12 },
  visitName: { color: colors.ube, fontSize: 14, fontWeight: '800' },
  visitSub: { color: colors.muted, fontSize: 11, marginTop: 4 },
  visitChevron: { color: colors.muted, fontSize: 24, paddingHorizontal: 5 },
  expandButton: { alignSelf: 'flex-start', marginTop: 4, paddingVertical: 6 },
  expandText: { color: colors.coral, fontSize: 13, fontWeight: '800' },
  placeListScreen: { flex: 1, paddingHorizontal: 22, backgroundColor: colors.coconut },
  placeListTitle: { color: colors.ube, fontSize: 29, fontWeight: '900', marginBottom: 16 },
  placeListContent: { gap: 10, paddingBottom: 100 },
  placeListEmpty: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  placeListItem: { minHeight: 78, borderRadius: 17, flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: colors.white },
  placeListSymbol: { width: 45, height: 45, borderRadius: 23, backgroundColor: colors.ube, alignItems: 'center', justifyContent: 'center' },
  placeListCopy: { flex: 1, marginLeft: 12 },
  placeListName: { color: colors.ube, fontSize: 15, fontWeight: '800' },
  placeListSub: { color: colors.muted, fontSize: 11, marginTop: 4 },
  placeListOpen: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.paleUbe },
  placeListOpenText: { color: colors.ube, fontSize: 11, fontWeight: '700' },
  fallbackBiteRow: { minHeight: 56, marginLeft: 30, marginTop: 5, padding: 6, borderRadius: 12, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center' },
  fallbackBitePhoto: { width: 42, height: 42, borderRadius: 9, backgroundColor: colors.paleUbe },
  mapReturnButton: { position: 'absolute', bottom: 22, left: 22, right: 22, minHeight: 50, borderRadius: 15, backgroundColor: colors.ube, justifyContent: 'center', alignItems: 'center' },
  mapReturnText: { color: colors.white, fontWeight: '800' },
  fallbackAttribution: { position: 'absolute', left: 16, paddingHorizontal: 8, paddingBottom: 5, borderRadius: 8, backgroundColor: colors.coconut },
});
