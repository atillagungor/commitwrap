/** A programming language and its share of the user's activity. */
export interface LanguageStat {
  name: string;
  /** Share of total, between 0 and 1. */
  share: number;
}

/** Everything the wrapped card needs to render. */
export interface WrappedStats {
  username: string;
  year: number;
  totalCommits: number;
  /** Top languages, sorted by share in descending order. */
  topLanguages: LanguageStat[];
  /** Weekday with the most commits, e.g. "Tuesday". */
  mostActiveDay: string;
  /** Commits made on the most active day. */
  mostActiveDayCommits: number;
  /** Longest run of consecutive days with at least one commit. */
  longestStreak: number;
}
