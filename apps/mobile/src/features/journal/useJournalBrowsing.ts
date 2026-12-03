import { useState } from 'react';

import type { BiteCategory } from '../../shared/domain';

export function useJournalBrowsing() {
  const [selectedMonth, setSelectedMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [profileMonth, setProfileMonth] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [searchCategory, setSearchCategory] = useState<BiteCategory | null>(null);
  const [minimumRating, setMinimumRating] = useState<number | null>(null);

  return {
    selectedMonth, setSelectedMonth, profileMonth, setProfileMonth,
    searchText, searchCategory, minimumRating,
    setSearchText, setSearchCategory, setMinimumRating,
  };
}
