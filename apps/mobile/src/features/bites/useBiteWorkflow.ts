import * as ImagePicker from 'expo-image-picker';
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Alert } from 'react-native';
import { type Bite, type Place } from '../../shared/domain';
import { type BiteDraft, createDraft, isValidLocalDate } from './draft';
import { createPlaceAndAssignBite, deleteBite, listBites, listPlaces, saveBite } from '../../data/storage';

export function useBiteWorkflow({
  setBites, setPlaces, setError, setPage,
}: {
  setBites: Dispatch<SetStateAction<Bite[]>>;
  setPlaces: Dispatch<SetStateAction<Place[]>>;
  setError: (message: string) => void;
  setPage: (page: 'home' | 'camera' | 'editor' | 'detail') => void;
}) {
  const [draft, setDraft] = useState<BiteDraft | null>(null);
  const [sourcePhotoUri, setSourcePhotoUri] = useState<string | undefined>();
  const [activeBite, setActiveBite] = useState<Bite | null>(null);
  const [placePickerOpen, setPlacePickerOpen] = useState(false);
  const [fullPhoto, setFullPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingMarker = useRef(false);

  const startCamera = () => {
    setError('');
    setPage('camera');
  };

  const choosePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });
    if (result.canceled || !result.assets[0]) return;
    setSourcePhotoUri(result.assets[0].uri);
    setDraft(createDraft(result.assets[0].uri));
    setPage('editor');
  };

  const capturePhoto = (uri: string) => {
    setSourcePhotoUri(uri);
    setDraft(createDraft(uri));
    setPage('editor');
  };

  const editBite = (bite: Bite) => {
    setActiveBite(bite);
    setDraft({ ...bite });
    setSourcePhotoUri(undefined);
    setError('');
    setPage('editor');
  };

  const assignPlaceToActiveBite = async (placeId: string | null) => {
    if (!activeBite) return;
    const updated = { ...activeBite, placeId };
    await saveBite(updated);
    setActiveBite(updated);
    setBites(await listBites());
    setPlacePickerOpen(false);
  };

  const createPlaceForActiveBite = async (place: Place) => {
    if (!activeBite) return;
    await createPlaceAndAssignBite(place, activeBite.id);
    const updated = { ...activeBite, placeId: place.id };
    setPlaces(await listPlaces());
    setBites(await listBites());
    setActiveBite(updated);
    setPlacePickerOpen(false);
  };

  const selectBite = (bite: Bite) => {
    setError('');
    setActiveBite(bite);
    setFullPhoto(false);
  };

  const commitBite = async () => {
    if (!draft || draft.rating === null) {
      setError('Choose a Bite Rating before saving.');
      return;
    }
    if (!isValidLocalDate(draft.date)) {
      setError('Enter a valid bite date in YYYY-MM-DD format.');
      return;
    }
    setSaving(true);
    setError('');
    const saved: Bite = { ...draft, rating: draft.rating };
    const editingExistingBite = sourcePhotoUri === undefined;
    try {
      await saveBite(saved, sourcePhotoUri);
      const updatedBites = await listBites();
      setBites(updatedBites);
      setActiveBite(saved);
      setDraft(null);
      setSourcePhotoUri(undefined);
      setPage(editingExistingBite ? 'detail' : 'home');
    } catch {
      setError('Flavr couldn’t save this bite. Your photo and changes are still here. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleMarker = async (marker: 'surprise' | 'memorable') => {
    if (!activeBite || savingMarker.current) return;
    savingMarker.current = true;
    setSaving(true);
    setError('');
    const updated = { ...activeBite, [marker]: !activeBite[marker] };
    try {
      await saveBite(updated);
      setActiveBite((current) => current?.id === updated.id ? updated : current);
      setBites((current) => current.map((bite) => bite.id === updated.id ? updated : bite));
    } catch {
      setError('Flavr couldn’t update this bite. Try again.');
    } finally {
      savingMarker.current = false;
      setSaving(false);
    }
  };

  const removeBite = (bite: Bite) => {
    setError('');
    Alert.alert('Delete this bite?', 'The original photo in your photo library will stay there.', [
      { text: 'Keep bite', style: 'cancel' },
      {
        text: 'Delete bite',
        style: 'destructive',
        onPress: () => {
          void deleteBite(bite)
            .then(() => {
              setBites((current) => current.filter((savedBite) => savedBite.id !== bite.id));
              setActiveBite(null);
              setError('');
              setPage('home');
            })
            .catch(() => setError('Flavr couldn’t delete this bite. It is still in your journal. Try again.'));
        },
      },
    ]);
  };

  const cancelEdit = () => {
    setDraft(null);
    setSourcePhotoUri(undefined);
    setPage(sourcePhotoUri === undefined && activeBite ? 'detail' : 'home');
  };

  return {
    draft, isEditing: !sourcePhotoUri, activeBite, placePickerOpen, fullPhoto, saving,
    setDraft, setPlacePickerOpen, setFullPhoto, startCamera, choosePhoto, capturePhoto,
    editBite, assignPlaceToActiveBite, createPlaceForActiveBite, selectBite,
    commitBite, removeBite, cancelEdit, toggleMarker,
  };
}
