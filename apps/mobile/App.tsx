import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { listBites, listPlaces, savePlace } from './src/data/storage';
import { BiteDetail } from './src/features/bites/BiteDetail';
import { BiteEditor } from './src/features/bites/BiteEditor';
import { CameraScreen } from './src/features/bites/CameraScreen';
import { useBiteWorkflow } from './src/features/bites/useBiteWorkflow';
import { HomeScreen } from './src/features/journal/HomeScreen';
import { FlavorProfile } from './src/features/profile/FlavorProfile';
import { SearchScreen } from './src/features/journal/SearchScreen';
import { useJournalBrowsing } from './src/features/journal/useJournalBrowsing';
import { MapScreen } from './src/features/places/MapScreen';
import { PlacePicker } from './src/features/places/PlacePicker';
import type { Bite, Place } from './src/shared/domain';

type BrowsePage = 'home' | 'map' | 'search' | 'profile';
type Page = BrowsePage | 'camera' | 'editor' | 'detail';

function AppContent() {
  const [page, setPage] = useState<Page>('home');
  const [bites, setBites] = useState<Bite[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const {
    selectedMonth, setSelectedMonth, profileMonth, setProfileMonth,
    searchText, searchCategory, minimumRating,
    setSearchText, setSearchCategory, setMinimumRating,
  } = useJournalBrowsing();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailReturnPage, setDetailReturnPage] = useState<BrowsePage>('home');
  const {
    draft, isEditing, activeBite, placePickerOpen, fullPhoto, saving,
    setDraft, setPlacePickerOpen, setFullPhoto, startCamera, choosePhoto, capturePhoto,
    editBite, assignPlaceToActiveBite, createPlaceForActiveBite, selectBite,
    commitBite, removeBite, cancelEdit, toggleMarker,
  } = useBiteWorkflow({ setBites, setPlaces, setError, setPage });

  useEffect(() => {
    void Promise.all([listBites(), listPlaces()])
      .then(([savedBites, savedPlaces]) => {
        setBites(savedBites);
        setPlaces(savedPlaces);
      })
      .catch(() => setError('Your journal couldn’t be opened. Close and reopen Flavr to try again.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 'home' || page === 'map') return false;
      if (page === 'editor') {
        if (!saving) cancelEdit();
      } else if (page === 'detail') {
        if (fullPhoto) setFullPhoto(false);
        else {
          setError('');
          setPage(detailReturnPage);
        }
      } else {
        setPage('home');
      }
      return true;
    });
    return () => subscription.remove();
  }, [cancelEdit, detailReturnPage, fullPhoto, page, saving, setFullPhoto]);

  const openBite = (bite: Bite, returnPage: BrowsePage) => {
    selectBite(bite);
    setDetailReturnPage(returnPage);
    setPage('detail');
  };

  if (page === 'profile') {
    return (
      <FlavorProfile
        bites={bites}
        loading={loading}
        month={profileMonth}
        onMonthChange={setProfileMonth}
        onBack={() => setPage('home')}
        onOpenBite={(bite) => openBite(bite, 'profile')}
      />
    );
  }

  if (page === 'map') {
    return (
      <MapScreen
        places={places}
        bites={bites}
        onClose={() => setPage('home')}
        onOpenBite={(bite) => openBite(bite, 'map')}
        onMovePlace={async (place) => {
          await savePlace(place);
          setPlaces((current) => current.map((entry) => entry.id === place.id ? place : entry));
        }}
      />
    );
  }
  if (page === 'camera') {
    return <CameraScreen onBack={() => setPage('home')} onPhoto={capturePhoto} onGallery={choosePhoto} />;
  }

  if (page === 'editor' && draft) {
    return (
      <BiteEditor
        draft={draft}
        isEditing={isEditing}
        saving={saving}
        error={error}
        onChange={(next) => setDraft(next)}
        onBack={cancelEdit}
        onSave={commitBite}
      />
    );
  }

  if (page === 'detail' && activeBite) {
    return (
      <>
        <BiteDetail
          bite={activeBite}
          placeName={places.find((place) => place.id === activeBite.placeId)?.name ?? ''}
          fullPhoto={fullPhoto}
          error={error}
          backLabel={detailReturnPage === 'search' ? 'Back to search' : detailReturnPage === 'map' ? 'Back to map' : detailReturnPage === 'profile' ? 'Back to profile' : 'Back'}
          onBack={() => {
            setError('');
            setPage(detailReturnPage);
          }}
          onEdit={() => editBite(activeBite)}
          onTogglePhoto={() => setFullPhoto((value) => !value)}
          onDelete={() => removeBite(activeBite)}
          onChangePlace={() => setPlacePickerOpen(true)}
          onToggleMarker={(marker) => void toggleMarker(marker)}
          saving={saving}
        />
        {placePickerOpen ? (
          <PlacePicker
            places={places}
            selectedPlaceId={activeBite.placeId}
            onClose={() => setPlacePickerOpen(false)}
            onSelect={assignPlaceToActiveBite}
            onCreate={createPlaceForActiveBite}
          />
        ) : null}
      </>
    );
  }

  return (
    <>
      <HomeScreen
        bites={bites}
        loading={loading}
        error={error}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        onProfile={() => setPage('profile')}
        startCamera={startCamera}
        onSearch={() => setPage('search')}
        onMap={() => setPage('map')}
        onOpenBite={(bite) => openBite(bite, 'home')}
      />
      {page === 'search' ? (
        <SearchScreen
          bites={bites}
          places={places}
          searchText={searchText}
          category={searchCategory}
          minimumRating={minimumRating}
          onChangeText={setSearchText}
          onCategoryChange={setSearchCategory}
          onMinimumRatingChange={setMinimumRating}
          onClose={() => setPage('home')}
          onOpenBite={(bite) => openBite(bite, 'search')}
        />
      ) : null}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}
