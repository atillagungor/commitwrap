import type { WrappedStats } from "./types";

/** Placeholder data used until the GitHub API integration lands. */
export const MOCK_STATS: WrappedStats = {
  username: "octocat",
  year: 2026,
  totalCommits: 1847,
  topLanguages: [
    { name: "TypeScript", share: 0.46 },
    { name: "Python", share: 0.24 },
    { name: "Go", share: 0.15 },
    { name: "CSS", share: 0.09 },
    { name: "Shell", share: 0.06 },
  ],
  mostActiveDay: "Tuesday",
  mostActiveDayShare: 0.17,
  longestStreak: 43,
  approximate: false,
};
