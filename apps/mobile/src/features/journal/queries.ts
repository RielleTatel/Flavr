import type { Bite, BiteCategory } from '../../shared/domain';

export type MonthlyAward = {
  key: 'best' | 'surprise' | 'memorable';
  title: string;
  bite: Bite;
};

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getBitesForMonth(bites: Bite[], month: Date): Bite[] {
  const key = monthKey(month);
  return bites.filter((bite) => bite.date.startsWith(key));
}

export function getMonthlyAwards(bites: Bite[], month: Date): MonthlyAward[] {
  const monthBites = getBitesForMonth(bites, month);
  const newestFirst = (left: Bite, right: Bite) =>
    right.date.localeCompare(left.date) || right.createdAt.localeCompare(left.createdAt);
  const awards: MonthlyAward[] = [];

  const best = [...monthBites].sort(
    (left, right) => right.rating - left.rating || newestFirst(left, right)
  )[0];
  const surprise = monthBites.filter((bite) => bite.surprise).sort(newestFirst)[0];
  const memorable = monthBites.filter((bite) => bite.memorable).sort(newestFirst)[0];

  if (best) awards.push({ key: 'best', title: 'Best Bite', bite: best });
  if (surprise) awards.push({ key: 'surprise', title: 'Biggest Surprise', bite: surprise });
  if (memorable) awards.push({ key: 'memorable', title: 'A Bite Worth Remembering', bite: memorable });
  return awards;
}

export function getCalendarWeeks(month: Date, bites: Bite[]) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const offset = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;
  const counts = new Map<string, number>();
  for (const bite of bites) counts.set(bite.date, (counts.get(bite.date) ?? 0) + 1);

  return Array.from({ length: totalCells }, (_, index) => {
    const day = index - offset + 1;
    if (day < 1 || day > daysInMonth) return null;
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { date: key, day, count: counts.get(key) ?? 0 };
  });
}

export function getCalendarMonths(selectedMonth: Date): Date[] {
  return Array.from({ length: 12 }, (_, index) =>
    new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - (11 - index), 1)
  );
}

export function getBitesForDate(bites: Bite[], date: string): Bite[] {
  return bites.filter((bite) => bite.date === date);
}

export function searchBites(
  bites: Bite[],
  placeNames: ReadonlyMap<string, string>,
  searchText: string,
  category: BiteCategory | null,
  minimumRating: number | null
): Bite[] {
  const normalizedQuery = searchText.trim().toLocaleLowerCase();
  return bites.filter((bite) => {
    const text = [bite.dishName, bite.note, placeNames.get(bite.placeId ?? '') ?? '']
      .join(' ')
      .toLocaleLowerCase();
    return (!normalizedQuery || text.includes(normalizedQuery)) &&
      (!category || bite.category === category) &&
      (minimumRating === null || bite.rating >= minimumRating);
  });
}
