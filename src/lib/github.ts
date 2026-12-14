import {
  computeActivity,
  computeActivityFromCounts,
  computeLanguages,
} from "./stats";
import type { WrappedStats } from "./types";

const API_ROOT = "https://api.github.com";
/** GitHub's search API returns at most 1,000 results (10 pages of 100). */
const MAX_PAGES = 10;
const PER_PAGE = 100;
const MAX_RESULTS = MAX_PAGES * PER_PAGE;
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
  /**
   * Optional personal access token. With one, stats come from GraphQL in a
   * single request and can include private contributions. Never persisted.
   */
  token?: string;
  signal?: AbortSignal;
  onProgress?: (progress: Progress) => void;
}

type RequestOptions = Pick<FetchOptions, "token" | "signal">;

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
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
  { token, signal }: RequestOptions,
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_ROOT}${path}`, {
      signal,
      method: body ? "POST" : "GET",
      headers: {
        Accept: "application/vnd.github+json",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (isAbort(error)) throw error;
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
    throw new GitHubError(
      "GitHub rejected the access token. Check that it is valid and not expired.",
      "unknown",
    );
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

/**
 * Downloads an avatar and returns it as a data URL. Best effort: any failure
 * (network, CORS) yields `undefined` and the card falls back to an initial.
 */
async function loadAvatar(
  avatarUrl: string | undefined,
  signal?: AbortSignal,
): Promise<string | undefined> {
  if (!avatarUrl) return undefined;
  try {
    const url = new URL(avatarUrl);
    url.searchParams.set("s", "160");
    const res = await fetch(url, { signal });
    if (!res.ok) return undefined;
    const blob = await res.blob();
    return await new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === "string" ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    if (isAbort(error)) throw error;
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Authenticated path: GraphQL contributionsCollection (one request)
// ---------------------------------------------------------------------------

const CONTRIBUTIONS_QUERY = `
query ($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    avatarUrl
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
      commitContributionsByRepository(maxRepositories: 100) {
        repository { nameWithOwner primaryLanguage { name } }
        contributions { totalCount }
      }
    }
  }
}`;

interface ContributionsResponse {
  data?: {
    user: {
      login: string;
      avatarUrl: string;
      contributionsCollection: {
        totalCommitContributions: number;
        contributionCalendar: {
          weeks: {
            contributionDays: { date: string; contributionCount: number }[];
          }[];
        };
        commitContributionsByRepository: {
          repository: {
            nameWithOwner: string;
            primaryLanguage: { name: string } | null;
          };
          contributions: { totalCount: number };
        }[];
      };
    } | null;
  };
  errors?: { type?: string; message: string }[];
}

/**
 * Fetches stats through GraphQL. Needs a token, but is a single fast request
 * and reflects private contributions when the user has enabled "Include
 * private contributions on my profile" in their GitHub settings.
 *
 * Weekday and streak stats use GitHub's contribution calendar, so they count
 * all contribution types (commits, pull requests, issues, reviews).
 */
async function fetchViaGraphQL(
  username: string,
  { year, token, signal, onProgress }: FetchOptions,
): Promise<WrappedStats> {
  onProgress?.({ message: "Fetching your contributions…", fraction: 0.3 });
  const response = await request<ContributionsResponse>(
    "/graphql",
    { token, signal },
    {
      query: CONTRIBUTIONS_QUERY,
      variables: {
        login: username,
        from: `${year}-01-01T00:00:00Z`,
        to: `${year}-12-31T23:59:59Z`,
      },
    },
  );

  const user = response.data?.user;
  if (!user) {
    const notFound = response.errors?.some((e) => e.type === "NOT_FOUND");
    throw new GitHubError(
      notFound || !response.errors
        ? "That GitHub user was not found."
        : "GitHub could not return this user's contributions.",
      notFound || !response.errors ? "not-found" : "unknown",
    );
  }

  const collection = user.contributionsCollection;
  const perDay = new Map<string, number>();
  for (const week of collection.contributionCalendar.weeks) {
    for (const day of week.contributionDays) {
      perDay.set(day.date, day.contributionCount);
    }
  }

  const commitsByRepo = new Map<string, number>();
  const languageByRepo = new Map<string, string | null>();
  for (const entry of collection.commitContributionsByRepository) {
    const repo = entry.repository.nameWithOwner;
    commitsByRepo.set(repo, entry.contributions.totalCount);
    languageByRepo.set(repo, entry.repository.primaryLanguage?.name ?? null);
  }

  onProgress?.({ message: "Loading your avatar…", fraction: 0.9 });
  const avatarDataUrl = await loadAvatar(user.avatarUrl, signal);

  onProgress?.({ message: "Done", fraction: 1 });
  return {
    username: user.login,
    year,
    avatarDataUrl,
    totalCommits: collection.totalCommitContributions,
    topLanguages: computeLanguages(commitsByRepo, languageByRepo),
    approximate: false,
    ...computeActivityFromCounts(perDay),
  };
}

// ---------------------------------------------------------------------------
// Anonymous path: commit search API (public commits only, rate limited)
// ---------------------------------------------------------------------------

interface SearchCommitsResponse {
  total_count: number;
  items: {
    commit: { author: { date: string } | null };
    repository: { full_name: string };
  }[];
}

function monthRange(year: number, month: number): string {
  const mm = String(month).padStart(2, "0");
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${mm}-01..${year}-${mm}-${String(lastDay).padStart(2, "0")}`;
}

/**
 * Fetches stats from public data only. Commit search covers public
 * repositories and default branches, so private work is not included.
 *
 * It first queries the whole year. Unless that holds more than 1,000 commits
 * (the search API's cap) it pages through the results directly, which is a
 * handful of requests. Otherwise it falls back to one query per month.
 */
async function fetchViaSearch(
  username: string,
  { year, token, signal, onProgress }: FetchOptions,
): Promise<WrappedStats> {
  const opts = { token, signal };
  const report = (message: string, fraction: number) =>
    onProgress?.({ message, fraction });

  report("Looking up user…", 0);
  const user = await request<{ login: string; avatar_url: string }>(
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

  /** One paced search request; waits out a short rate limit twice at most. */
  async function search(
    range: string,
    page: number,
  ): Promise<SearchCommitsResponse> {
    const query = new URLSearchParams({
      q: `author:${user.login} author-date:${range}`,
      sort: "author-date",
      order: "asc",
      per_page: String(PER_PAGE),
      page: String(page),
    });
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

  function collect(batch: SearchCommitsResponse) {
    for (const item of batch.items) {
      const date = item.commit.author?.date;
      if (!date) continue;
      dates.push(date.slice(0, 10));
      const repo = item.repository.full_name;
      commitsByRepo.set(repo, (commitsByRepo.get(repo) ?? 0) + 1);
    }
  }

  /** Reads every page of one range; `first` is its already-fetched page 1. */
  async function readRange(
    range: string,
    first: SearchCommitsResponse,
    fractionFor: (page: number, pages: number) => number,
    label: string,
  ) {
    collect(first);
    const pages = Math.min(MAX_PAGES, Math.ceil(first.total_count / PER_PAGE));
    for (let page = 2; page <= pages; page++) {
      report(`${label} (page ${page} of ${pages})`, fractionFor(page, pages));
      collect(await search(range, page));
    }
  }

  const yearRange = `${year}-01-01..${year}-12-31`;
  report("Counting commits…", 0.05);
  const yearFirst = await search(yearRange, 1);

  if (yearFirst.total_count <= MAX_RESULTS) {
    totalCommits = yearFirst.total_count;
    await readRange(
      yearRange,
      yearFirst,
      (page, pages) => 0.1 + 0.8 * (page / pages),
      "Reading commits",
    );
  } else {
    // Too many commits for one query: go month by month.
    for (let month = 1; month <= lastMonth; month++) {
      const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleString(
        "en-US",
        { month: "long", timeZone: "UTC" },
      );
      const fractionFor = () => (month - 1) / lastMonth;
      report(`Counting commits: ${label}`, fractionFor());
      const range = monthRange(year, month);
      const first = await search(range, 1);
      totalCommits += first.total_count;
      if (first.total_count > MAX_RESULTS) approximate = true;
      await readRange(range, first, fractionFor, `Counting commits: ${label}`);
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
        if (isAbort(error)) throw error;
        // A failed lookup only drops that repository from the language mix.
      }
    }),
  );

  const topCommits = new Map(
    topRepos.map((repo) => [repo, commitsByRepo.get(repo) ?? 0]),
  );

  const avatarDataUrl = await loadAvatar(user.avatar_url, signal);

  report("Done", 1);
  return {
    username: user.login,
    year,
    avatarDataUrl,
    totalCommits,
    topLanguages: computeLanguages(topCommits, languageByRepo),
    approximate,
    ...computeActivity(dates),
  };
}

/**
 * Builds the wrapped stats for a user, straight from GitHub's API.
 *
 * With a token it uses GraphQL (fast, can include private contributions).
 * Without one it falls back to the public commit search API, which is slower
 * and covers public commits only.
 */
export function fetchWrappedStats(
  username: string,
  options: FetchOptions,
): Promise<WrappedStats> {
  return options.token
    ? fetchViaGraphQL(username, options)
    : fetchViaSearch(username, options);
}
