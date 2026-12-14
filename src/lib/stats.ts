import type { LanguageStat } from "./types";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Parses a `YYYY-MM-DD` string as a UTC timestamp. */
function utcTime(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

export interface Activity {
  mostActiveDay: string;
  /** Share of commits on that weekday, between 0 and 1. */
  mostActiveDayShare: number;
  longestStreak: number;
}

/**
 * Derives weekday and streak statistics from per-day activity counts, keyed by
 * `YYYY-MM-DD` (UTC). Days with a count of zero are ignored.
 */
export function computeActivityFromCounts(
  counts: Map<string, number>,
): Activity {
  const days = [...counts].filter(([, n]) => n > 0);
  const total = days.reduce((sum, [, n]) => sum + n, 0);
  if (total === 0) {
    return { mostActiveDay: "—", mostActiveDayShare: 0, longestStreak: 0 };
  }

  const perWeekday = new Array<number>(7).fill(0);
  for (const [day, n] of days) {
    perWeekday[new Date(utcTime(day)).getUTCDay()] += n;
  }
  const top = perWeekday.indexOf(Math.max(...perWeekday));

  const sortedDays = days.map(([day]) => utcTime(day)).sort((a, b) => a - b);
  let longest = 1;
  let current = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    current =
      sortedDays[i] - sortedDays[i - 1] === MS_PER_DAY ? current + 1 : 1;
    longest = Math.max(longest, current);
  }

  return {
    mostActiveDay: WEEKDAYS[top],
    mostActiveDayShare: perWeekday[top] / total,
    longestStreak: longest,
  };
}

/**
 * Derives weekday and streak statistics from commit dates (`YYYY-MM-DD`,
 * UTC). Days are counted in UTC, so a commit made late in the evening in a
 * western time zone may land on the following day.
 */
export function computeActivity(dates: string[]): Activity {
  const counts = new Map<string, number>();
  for (const day of dates) counts.set(day, (counts.get(day) ?? 0) + 1);
  return computeActivityFromCounts(counts);
}

/**
 * Ranks languages by the number of commits made in repositories where they are
 * the primary language. Repositories without a known language are ignored.
 *
 * @param commitsByRepo Commit count per repository full name.
 * @param languageByRepo Primary language per repository full name.
 */
export function computeLanguages(
  commitsByRepo: Map<string, number>,
  languageByRepo: Map<string, string | null>,
  limit = 5,
): LanguageStat[] {
  const perLanguage = new Map<string, number>();
  for (const [repo, commits] of commitsByRepo) {
    const language = languageByRepo.get(repo);
    if (language) {
      perLanguage.set(language, (perLanguage.get(language) ?? 0) + commits);
    }
  }
  const total = [...perLanguage.values()].reduce((sum, n) => sum + n, 0);
  if (total === 0) return [];

  return [...perLanguage.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({ name, share: count / total }));
}
