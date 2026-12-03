import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Place } from '../../shared/domain';
import { colors } from '../../shared/theme';

type Coordinates = { latitude: number; longitude: number };

type PlacePickerProps = {
  places: Place[];
  selectedPlaceId: string | null;
  onClose: () => void;
  onSelect: (placeId: string | null) => Promise<void>;
  onCreate: (place: Place) => Promise<void>;
};

export function PlacePicker({ places, selectedPlaceId, onClose, onSelect, onCreate }: PlacePickerProps) {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [name, setName] = useState('');
  const [pendingNewPlace, setPendingNewPlace] = useState<Place | null>(null);
  const [pendingPlaceId, setPendingPlaceId] = useState<string | null>(selectedPlaceId);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [savingPlace, setSavingPlace] = useState(false);
  const [message, setMessage] = useState('Choose a saved place, or use your location to find somewhere nearby.');

  const nearbyPlaces = useMemo(() => {
    if (!coordinates) return [];
    return places
      .map((place) => ({ place, distance: distanceInMeters(coordinates, place) }))
      .filter(({ distance }) => distance <= 100)
      .sort((left, right) => left.distance - right.distance);
  }, [coordinates, places]);

  const useCurrentLocation = async () => {
    setLoadingLocation(true);
    setMessage('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setMessage('Location is off. You can still choose any saved place below.');
        return;
      }
      const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoordinates({ latitude: result.coords.latitude, longitude: result.coords.longitude });
      setMessage('Choose a nearby saved place or save this spot as a new place.');
    } catch {
      setMessage('Your location is unavailable. You can still choose any saved place below.');
    } finally {
      setLoadingLocation(false);
    }
  };

  const createPlace = async () => {
    if (!coordinates) return;
    setSavingPlace(true);
    const place: Place = {
      id: pendingNewPlace?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      name: name.trim(),
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      createdAt: pendingNewPlace?.createdAt ?? new Date().toISOString(),
    };
    setPendingNewPlace(place);
    try {
      await onCreate(place);
    } catch {
      setMessage('This place couldn’t be saved. Please try again.');
    } finally {
      setSavingPlace(false);
    }
  };

  const selectPlace = async (placeId: string | null) => {
    setSavingPlace(true);
    setMessage('');
    try {
      await onSelect(placeId);
    } catch {
      setMessage('This bite couldn’t be updated. Please try again.');
    } finally {
      setSavingPlace(false);
    }
  };

  return (
    <Modal animationType="slide" transparent visible onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Add a place</Text>
              <Text style={styles.subtitle}>This bite can belong to one saved place.</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close place picker" onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <Pressable accessibilityRole="button" disabled={loadingLocation} onPress={() => void useCurrentLocation()} style={styles.locationButton}>
            {loadingLocation ? <ActivityIndicator color={colors.white} /> : <Text style={styles.locationButtonText}>Use my location</Text>}
          </Pressable>
          {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}

          {nearbyPlaces.length > 0 ? (
            <>
              <Text style={styles.sectionLabel}>NEARBY SAVED PLACES</Text>
              {nearbyPlaces.map(({ place, distance }) => (
                <PlaceRow
                  key={place.id}
                  place={place}
                  detail={`${Math.round(distance)} m away`}
                  selected={pendingPlaceId === place.id}
                  onPress={() => setPendingPlaceId(place.id)}
                />
              ))}
            </>
          ) : null}

          {places.length > 0 ? (
            <>
              <Text style={styles.sectionLabel}>ALL SAVED PLACES</Text>
              <ScrollView style={styles.savedPlaces} keyboardShouldPersistTaps="handled">
                {places.map((place) => (
                  <PlaceRow
                    key={place.id}
                    place={place}
                    detail={place.latitude.toFixed(4) + ', ' + place.longitude.toFixed(4)}
                    selected={pendingPlaceId === place.id}
                    onPress={() => setPendingPlaceId(place.id)}
                  />
                ))}
              </ScrollView>
            </>
          ) : (
            <Text style={styles.noPlaces}>No saved places yet. Choose a spot from your current location to add one.</Text>
          )}

          {pendingPlaceId ? (
            <Pressable disabled={savingPlace} onPress={() => void selectPlace(pendingPlaceId)} style={styles.usePlaceButton}>
              <Text style={styles.usePlaceText}>Use this place</Text>
            </Pressable>
          ) : null}

          <Text style={styles.sectionLabel}>SAVE THIS SPOT</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Place name (optional)"
            placeholderTextColor="#A99DB2"
            editable={coordinates !== null}
            style={[styles.nameInput, !coordinates && styles.inputDisabled]}
          />
          <Pressable
            accessibilityRole="button"
            disabled={!coordinates || savingPlace}
            onPress={() => void createPlace()}
            style={[styles.saveButton, (!coordinates || savingPlace) && styles.saveButtonDisabled]}
          >
            <Text style={styles.saveButtonText}>{savingPlace ? 'Saving place…' : 'Save as a new place'}</Text>
          </Pressable>

          {selectedPlaceId ? (
            <Pressable disabled={savingPlace} onPress={() => void selectPlace(null)} style={styles.removeButton}>
              <Text style={styles.removeText}>Remove place from this bite</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function PlaceRow({ place, detail, selected, onPress }: { place: Place; detail: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.placeRow, selected && styles.placeRowSelected]}>
      <View style={styles.placeIcon}><Text style={styles.placeIconText}>✦</Text></View>
      <View style={styles.placeText}>
        <Text style={styles.placeName}>{place.name || 'Saved place'}</Text>
        <Text style={styles.placeDetail}>{detail}</Text>
      </View>
      <Text style={styles.placeChevron}>{selected ? '✓' : '›'}</Text>
    </Pressable>
  );
}

function distanceInMeters(first: Coordinates, second: Coordinates): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(second.latitude - first.latitude);
  const longitudeDelta = radians(second.longitude - first.longitude);
  const latitudeOne = radians(first.latitude);
  const latitudeTwo = radians(second.latitude);
  const haversine = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(latitudeOne) * Math.cos(latitudeTwo) * Math.sin(longitudeDelta / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(35, 22, 47, 0.35)' },
  sheet: { maxHeight: '90%', backgroundColor: colors.coconut, borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 21, paddingTop: 13, paddingBottom: 28 },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: '#D8CDDE', marginBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 },
  title: { color: colors.ube, fontSize: 23, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 4 },
  closeButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paleUbe },
  closeText: { color: colors.ube, fontSize: 25, lineHeight: 29 },
  locationButton: { minHeight: 49, borderRadius: 15, backgroundColor: colors.ube, alignItems: 'center', justifyContent: 'center' },
  locationButtonText: { color: colors.white, fontSize: 14, fontWeight: '800' },
  message: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 9, marginBottom: 9 },
  sectionLabel: { color: colors.ube, fontSize: 9, fontWeight: '900', letterSpacing: 1.4, marginTop: 15, marginBottom: 8 },
  savedPlaces: { maxHeight: 160 },
  noPlaces: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 14 },
  placeRow: { minHeight: 59, borderRadius: 13, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, marginBottom: 7 },
  placeRowSelected: { borderWidth: 1, borderColor: colors.ube },
  placeIcon: { width: 35, height: 35, borderRadius: 18, backgroundColor: colors.paleUbe, alignItems: 'center', justifyContent: 'center' },
  placeIconText: { color: colors.ube, fontSize: 17 },
  placeText: { flex: 1, marginLeft: 10 },
  placeName: { color: colors.ube, fontSize: 13, fontWeight: '800' },
  placeDetail: { color: colors.muted, fontSize: 10, marginTop: 3 },
  placeChevron: { color: colors.ube, fontSize: 20, paddingHorizontal: 6 },
  nameInput: { height: 47, borderRadius: 13, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 13, color: colors.ink, backgroundColor: colors.white },
  inputDisabled: { opacity: 0.5 },
  saveButton: { minHeight: 47, borderRadius: 14, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center', marginTop: 9 },
  saveButtonDisabled: { opacity: 0.5 },
  saveButtonText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  removeButton: { alignSelf: 'center', paddingVertical: 12 },
  removeText: { color: colors.danger, fontSize: 12, fontWeight: '700' },
  usePlaceButton: { minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.teal, marginTop: 8 },
  usePlaceText: { color: colors.ube, fontSize: 13, fontWeight: '800' },
});
