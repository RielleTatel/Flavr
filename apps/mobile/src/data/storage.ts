import { Directory, File, Paths } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';

import type { Bite, BiteCategory, BiteRating, Place } from '../shared/domain';

type BiteRow = {
  id: string;
  dish_name: string;
  rating: number;
  date: string;
  note: string;
  category: BiteCategory | null;
  place_id: string | null;
  surprise: number;
  memorable: number;
  photo_uri: string;
  created_at: string;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | undefined;

function openDatabase(): Promise<SQLite.SQLiteDatabase> {
  databasePromise ??= (async () => {
    const db = await SQLite.openDatabaseAsync('flavr.db');
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        display_name TEXT NOT NULL,
        avatar TEXT NOT NULL DEFAULT 'mascot'
      );
      CREATE TABLE IF NOT EXISTS places (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS bites (
        id TEXT PRIMARY KEY NOT NULL,
        dish_name TEXT NOT NULL DEFAULT '',
        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
        date TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        sub_note TEXT NOT NULL DEFAULT '',
        category TEXT,
        place_id TEXT REFERENCES places(id),
        surprise INTEGER NOT NULL DEFAULT 0,
        memorable INTEGER NOT NULL DEFAULT 0,
        photo_uri TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS bites_date_created_at ON bites(date DESC, created_at DESC);
    `);
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(bites)');
    if (!columns.some((column) => column.name === 'place_id')) {
      await db.execAsync('ALTER TABLE bites ADD COLUMN place_id TEXT REFERENCES places(id)');
    }
    const profileColumns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(profile)');
    if (!profileColumns.some((column) => column.name === 'avatar')) {
      await db.execAsync("ALTER TABLE profile ADD COLUMN avatar TEXT NOT NULL DEFAULT 'mascot'");
    }
    // Fold legacy short notes into the single note without duplicating them on reopen.
    await db.execAsync(`
      UPDATE bites SET
        note = CASE WHEN trim(note) = '' THEN sub_note
                    WHEN note = sub_note THEN note
                    ELSE note || char(10, 10) || sub_note END,
        sub_note = ''
      WHERE sub_note <> '';
    `);
    await removeOrphanPhotos(db);
    return db;
  })().catch((error) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

async function removeOrphanPhotos(db: SQLite.SQLiteDatabase): Promise<void> {
  const photoDirectory = new Directory(Paths.document, 'journal-photos');
  if (!photoDirectory.exists) return;
  try {
    const records = await db.getAllAsync<{ photo_uri: string }>('SELECT photo_uri FROM bites');
    const referencedPhotos = new Set(records.map((record) => record.photo_uri));
    for (const entry of photoDirectory.list()) {
      if (entry instanceof File && !referencedPhotos.has(entry.uri)) entry.delete();
    }
  } catch {
    // A cleanup failure should not prevent the on-device journal from opening.
  }
}

function photoExtension(uri: string): string {
  const extension = uri.split(/[?#]/, 1)[0]?.split('/').pop()?.split('.').pop()?.toLowerCase();
  return extension && ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(extension) ? extension : 'jpg';
}

function toBite(row: BiteRow): Bite {
  return {
    id: row.id,
    dishName: row.dish_name,
    rating: row.rating as BiteRating,
    date: row.date,
    note: row.note,
    category: row.category,
    placeId: row.place_id,
    surprise: row.surprise === 1,
    memorable: row.memorable === 1,
    photoUri: row.photo_uri,
    createdAt: row.created_at,
  };
}

export async function listBites(): Promise<Bite[]> {
  const db = await openDatabase();
  const rows = await db.getAllAsync<BiteRow>(
    'SELECT * FROM bites ORDER BY date DESC, created_at DESC'
  );
  return rows.map(toBite);
}

export async function saveBite(bite: Bite, sourcePhotoUri?: string): Promise<void> {
  const db = await openDatabase();
  const photoDirectory = new Directory(Paths.document, 'journal-photos');
  photoDirectory.create({ idempotent: true, intermediates: true });
  const extension = photoExtension(sourcePhotoUri ?? bite.photoUri);
  const photoFile = new File(photoDirectory, `${bite.id}.${extension}`);
  const pendingPhotoFile = new File(photoDirectory, `${bite.id}.pending`);
  let copiedPhoto = false;

  try {
    if (sourcePhotoUri && !photoFile.exists) {
      if (pendingPhotoFile.exists) pendingPhotoFile.delete();
      await new File(sourcePhotoUri).copy(pendingPhotoFile);
      await pendingPhotoFile.move(photoFile);
      copiedPhoto = true;
    }

    await db.runAsync(
      `INSERT INTO bites (
        id, dish_name, rating, date, note, category, surprise,
        memorable, place_id, photo_uri, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        dish_name = excluded.dish_name,
        rating = excluded.rating,
        date = excluded.date,
        note = excluded.note,
        category = excluded.category,
        surprise = excluded.surprise,
        memorable = excluded.memorable,
        place_id = excluded.place_id,
        photo_uri = excluded.photo_uri`,
      bite.id,
      bite.dishName.trim(),
      bite.rating,
      bite.date,
      bite.note.trim(),
      bite.category,
      bite.surprise ? 1 : 0,
      bite.memorable ? 1 : 0,
      bite.placeId,
      photoFile.uri,
      bite.createdAt
    );
  } catch (error) {
    if (copiedPhoto && photoFile.exists) photoFile.delete();
    if (pendingPhotoFile.exists) pendingPhotoFile.delete();
    throw error;
  }
}

export async function listPlaces(): Promise<Place[]> {
  const db = await openDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    created_at: string;
  }>('SELECT * FROM places ORDER BY name COLLATE NOCASE, created_at');
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    latitude: row.latitude,
    longitude: row.longitude,
    createdAt: row.created_at,
  }));
}

export async function savePlace(place: Place): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(
    `INSERT INTO places (id, name, latitude, longitude, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       latitude = excluded.latitude,
       longitude = excluded.longitude`,
    place.id,
    place.name.trim(),
    place.latitude,
    place.longitude,
    place.createdAt
  );
}

export async function createPlaceAndAssignBite(place: Place, biteId: string): Promise<void> {
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      `INSERT INTO places (id, name, latitude, longitude, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         latitude = excluded.latitude,
         longitude = excluded.longitude`,
      place.id,
      place.name.trim(),
      place.latitude,
      place.longitude,
      place.createdAt
    );
    const result = await transaction.runAsync(
      'UPDATE bites SET place_id = ? WHERE id = ?',
      place.id,
      biteId
    );
    if (result.changes === 0) throw new Error('Cannot assign a place to a missing bite.');
  });
}

export async function deleteBite(bite: Bite): Promise<void> {
  const db = await openDatabase();
  await db.runAsync('DELETE FROM bites WHERE id = ?', bite.id);
  const photo = new File(bite.photoUri);
  if (photo.exists) {
    try {
      photo.delete();
    } catch {
      // The next database open will retry cleanup for unreferenced app-owned photos.
    }
  }
}


export async function getProfile(): Promise<{ name: string; avatar: string }> {
  const db = await openDatabase();
  const profile = await db.getFirstAsync<{ display_name: string; avatar: string }>(
    'SELECT display_name, avatar FROM profile WHERE id = 1'
  );
  return { name: profile?.display_name ?? '', avatar: profile?.avatar ?? 'mascot' };
}

export async function saveProfileName(name: string): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(
    'INSERT INTO profile (id, display_name) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET display_name = excluded.display_name',
    name.trim()
  );
}

export async function saveProfileAvatar(avatar: string): Promise<void> {
  const db = await openDatabase();
  await db.runAsync(
    "INSERT INTO profile (id, display_name, avatar) VALUES (1, '', ?) ON CONFLICT(id) DO UPDATE SET avatar = excluded.avatar",
    avatar
  );
}
