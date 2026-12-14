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
  /**
   * Profile picture embedded as a data URL, so it can be rasterised into the
   * exported PNG without cross-origin restrictions. Absent if it failed to load.
   */
  avatarDataUrl?: string;
  totalCommits: number;
  /** Top languages, sorted by share in descending order. */
  topLanguages: LanguageStat[];
  /** Weekday with the most commits, e.g. "Tuesday". */
  mostActiveDay: string;
  /** Share of the user's commits made on that weekday, between 0 and 1. */
  mostActiveDayShare: number;
  /** Longest run of consecutive days with at least one commit. */
  longestStreak: number;
  /**
   * True when the day and language stats come from a sample, because GitHub's
   * search API exposes at most 1,000 commits per query.
   */
  approximate: boolean;
}
