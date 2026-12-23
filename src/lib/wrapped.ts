/**
 * Seasonal window for the 2026 Dev Wrapped homepage section.
 * Shows from 1 December 2026 through 31 January 2027 (local time),
 * then hides itself so the homepage does not carry stale seasonal copy.
 */
export const wrappedSeasonStart = new Date(2026, 11, 1);
export const wrappedSeasonEnd = new Date(2027, 0, 31, 23, 59, 59, 999);

export const isWrappedSeason = (now: Date = new Date()): boolean =>
  now >= wrappedSeasonStart && now <= wrappedSeasonEnd;
