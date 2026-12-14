import type { WrappedStats } from "./types";

/** Public URL of the deployed site, without a trailing slash. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://atillagungor.github.io/commitwrap"
).replace(/\/$/, "");

/** Source repository, linked from the star button. */
export const REPO_URL = "https://github.com/atillagungor/commitwrap";

/** Site address without the scheme, short enough to print on the card. */
export const SITE_LABEL = SITE_URL.replace(/^https?:\/\//, "");

/** Link that opens the site and immediately wraps the given user. */
export function wrappedLink(username: string, year: number): string {
  const url = new URL(`${SITE_URL}/`);
  url.searchParams.set("u", username);
  url.searchParams.set("y", String(year));
  return url.toString();
}

/** Ready-to-post text for sharing a card. */
export function shareCaption(stats: WrappedStats): string {
  const language = stats.topLanguages[0]?.name;
  const parts = [
    `${stats.totalCommits.toLocaleString("en-US")} commits`,
    `a ${stats.longestStreak}-day streak`,
  ];
  if (language) parts.push(`mostly ${language}`);
  return `My ${stats.year} on GitHub: ${parts.join(", ")}. Get your own card:`;
}
