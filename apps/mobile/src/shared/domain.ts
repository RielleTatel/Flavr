export const BITE_RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export type BiteRating = (typeof BITE_RATINGS)[number];

export const CATEGORIES = ['Meals', 'Snacks', 'Desserts', 'Drinks'] as const;

export type BiteCategory = (typeof CATEGORIES)[number];

export type Bite = {
  id: string;
  dishName: string;
  rating: BiteRating;
  date: string;
  note: string;
  category: BiteCategory | null;
  placeId: string | null;
  surprise: boolean;
  memorable: boolean;
  photoUri: string;
  createdAt: string;
};

export type Place = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  createdAt: string;
};

export function localDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function ratingLabel(rating: BiteRating): string {
  const titles = [
    'Couldn’t Finish the Bite',
    'One Bite Was Enough',
    'I’d Order Something Else',
    'Needs a Little Sauce',
    'It Did the Job',
    'Glad I Ordered It',
    'I’d Order It Again',
    'Save Me the Last Bite',
    'Still Thinking About It',
    'Worth a Second Trip',
  ];
  return titles[rating - 1];
}

export function formatRating(rating: BiteRating): string {
  return `${(rating / 2).toFixed(1).replace('.0', '')} / 5`;
}

export function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
