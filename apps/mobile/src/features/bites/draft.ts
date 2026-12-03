import { localDateString, type Bite, type BiteRating } from '../../shared/domain';

export type BiteDraft = Omit<Bite, 'rating'> & { rating: BiteRating | null };

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDraft(photoUri: string): BiteDraft {
  return {
    id: newId(),
    dishName: '',
    rating: null,
    date: localDateString(),
    note: '',
    category: null,
    placeId: null,
    surprise: false,
    memorable: false,
    photoUri,
    createdAt: new Date().toISOString(),
  };
}

export function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
}
