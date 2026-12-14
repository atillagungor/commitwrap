import { computeActivity, computeLanguages } from "./stats";
import type { WrappedStats } from "./types";

const API_ROOT = "https://api.github.com";
/** GitHub's search API returns at most 1,000 results (10 pages of 100). */
const MAX_PAGES = 10;
const PER_PAGE = 100;
/** Repositories whose primary language is looked up, most active first. */
const MAX_LANGUAGE_REPOS = 8;
/** Search API limits: 10 req/min anonymously, 30 req/min with a token. */
const SEARCH_INTERVAL_MS = { anonymous: 6_500, token: 2_200 };
const MAX_RATE_LIMIT_WAIT_MS = 70_000;

export type GitHubErrorKind =
  "not-found" | "rate-limit" | "network" | "unknown";

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly kind: GitHubErrorKind,
    /** Milliseconds until the rate limit resets, when known. */
    readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

export interface Progress {
  message: string;
  /** Completion between 0 and 1. */
  fraction: number;
}

export interface FetchOptions {
  year: number;
  /** Optional personal access token; raises rate limits. Never persisted. */
  token?: string;
  signal?: AbortSignal;
  onProgress?: (progress: Progress) => void;
}

interface SearchCommitsResponse {
  total_count: number;
  items: {
    commit: { author: { date: string } | null };
    repository: { full_name: string };
  }[];
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted)
      return reject(new DOMException("Aborted", "AbortError"));
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

async function request<T>(
  path: string,
  { token, signal }: Pick<FetchOptions, "token" | "signal">,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_ROOT}${path}`, {
      signal,
      headers: {
        Accept: "application/vnd.github+json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new GitHubError(
      "Could not reach GitHub. Check your connection and try again.",
      "network",
    );
  }

  if (res.ok) return (await res.json()) as T;

  if (res.status === 404) {
    throw new GitHubError("That GitHub user was not found.", "not-found");
  }
  if (res.status === 401) {
    throw new GitHubError("GitHub rejected the access token.", "unknown");
  }
  if (res.status === 403 || res.status === 429) {
    const retryAfter = Number(res.headers.get("retry-after"));
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    const retryAfterMs = retryAfter
      ? retryAfter * 1000
      : reset
        ? Math.max(0, reset * 1000 - Date.now())
        : undefined;
    throw new GitHubError(
      "GitHub's rate limit was reached. Wait a bit, or add a personal access token.",
      "rate-limit",
      retryAfterMs,
    );
  }
  throw new GitHubError(`GitHub returned an error (${res.status}).`, "unknown");
}

function monthRange(year: number, month: number): string {
  const mm = String(month).padStart(2, "0");
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${mm}-01..${year}-${mm}-${String(lastDay).padStart(2, "0")}`;
}

/**
 * Builds the wrapped stats for a user from public data.
 *
 * Commit data comes from the commit search API, which only covers public
 * repositories and commits on their default branches. Totals are exact; the
 * weekday, streak and language stats are computed from up to 1,000 commits per
 * month, and `approximate` flags when that cap was hit.
 */
export async function fetchWrappedStats(
  username: string,
  { year, token, signal, onProgress }: FetchOptions,
): Promise<WrappedStats> {
  const opts = { token, signal };
  const report = (message: string, fraction: number) =>
    onProgress?.({ message, fraction });

  report("Looking up user…", 0);
  const user = await request<{ login: string }>(
    `/users/${encodeURIComponent(username)}`,
    opts,
  );

  const now = new Date();
  const lastMonth = year === now.getUTCFullYear() ? now.getUTCMonth() + 1 : 12;
  const interval = token
    ? SEARCH_INTERVAL_MS.token
    : SEARCH_INTERVAL_MS.anonymous;

  const dates: string[] = [];
  const commitsByRepo = new Map<string, number>();
  let totalCommits = 0;
  let approximate = false;
  let lastSearchAt = 0;

  /** One paced search request; waits out a short rate limit once. */
  async function search(
    query: URLSearchParams,
  ): Promise<SearchCommitsResponse> {
    for (let attempt = 0; ; attempt++) {
      await sleep(Math.max(0, lastSearchAt + interval - Date.now()), signal);
      lastSearchAt = Date.now();
      try {
        return await request<SearchCommitsResponse>(
          `/search/commits?${query}`,
          opts,
        );
      } catch (error) {
        const waitMs =
          error instanceof GitHubError ? error.retryAfterMs : undefined;
        if (
          error instanceof GitHubError &&
          error.kind === "rate-limit" &&
          attempt < 2 &&
          waitMs !== undefined &&
          waitMs <= MAX_RATE_LIMIT_WAIT_MS
        ) {
          report("Waiting for GitHub's rate limit…", 0);
          await sleep(waitMs + 1_000, signal);
          continue;
        }
        throw error;
      }
    }
  }

  for (let month = 1; month <= lastMonth; month++) {
    const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleString(
      "en-US",
      {
        month: "long",
        timeZone: "UTC",
      },
    );
    report(`Counting commits: ${label}`, (month - 1) / lastMonth);

    const query = (page: number) =>
      new URLSearchParams({
        q: `author:${user.login} author-date:${monthRange(year, month)}`,
        sort: "author-date",
        order: "asc",
        per_page: String(PER_PAGE),
        page: String(page),
      });

    const first = await search(query(1));
    totalCommits += first.total_count;
    const pages = Math.min(MAX_PAGES, Math.ceil(first.total_count / PER_PAGE));
    if (first.total_count > MAX_PAGES * PER_PAGE) approximate = true;

    const batches = [first];
    for (let page = 2; page <= pages; page++) {
      batches.push(await search(query(page)));
    }
    for (const batch of batches) {
      for (const item of batch.items) {
        const date = item.commit.author?.date;
        if (!date) continue;
        dates.push(date.slice(0, 10));
        const repo = item.repository.full_name;
        commitsByRepo.set(repo, (commitsByRepo.get(repo) ?? 0) + 1);
      }
    }
  }

  report("Detecting languages…", 0.95);
  const topRepos = [...commitsByRepo.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_LANGUAGE_REPOS)
    .map(([repo]) => repo);

  const languageByRepo = new Map<string, string | null>();
  await Promise.all(
    topRepos.map(async (repo) => {
      try {
        const info = await request<{ language: string | null }>(
          `/repos/${repo}`,
          opts,
        );
        languageByRepo.set(repo, info.language);
      } catch (error) {
        if (error instanceof DOMException) throw error;
        // A failed lookup only drops that repository from the language mix.
      }
    }),
  );

  const topCommits = new Map(
    topRepos.map((r) => [r, commitsByRepo.get(r) ?? 0]),
  );
  const activity = computeActivity(dates);

  report("Done", 1);
  return {
    username: user.login,
    year,
    totalCommits,
    topLanguages: computeLanguages(topCommits, languageByRepo),
    approximate,
    ...activity,
  };
}
