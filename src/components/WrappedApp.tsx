"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { fetchWrappedStats, GitHubError, type Progress } from "@/lib/github";
import { MOCK_STATS } from "@/lib/mock";
import type { WrappedStats } from "@/lib/types";
import { WrappedPreview } from "./WrappedPreview";

/** GitHub usernames: alphanumerics and single hyphens, up to 39 characters. */
const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2];

export function WrappedApp() {
  const [username, setUsername] = useState("");
  const [year, setYear] = useState(CURRENT_YEAR);
  const [token, setToken] = useState("");
  const [stats, setStats] = useState<WrappedStats>(MOCK_STATS);
  const [isSample, setIsSample] = useState(true);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Cancel any in-flight request when the component unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  /** Validates the input, fetches the stats and updates the page URL. */
  async function generate(rawName: string, forYear: number, withToken: string) {
    const name = rawName.trim().replace(/^@/, "");
    if (!USERNAME_PATTERN.test(name)) {
      setError("Enter a valid GitHub username.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setProgress({ message: "Starting…", fraction: 0 });

    try {
      const result = await fetchWrappedStats(name, {
        year: forYear,
        token: withToken.trim() || undefined,
        signal: controller.signal,
        onProgress: setProgress,
      });
      setStats(result);
      setIsSample(false);
      // Keep the address bar shareable: reloading or copying it re-wraps this user.
      const url = new URL(window.location.href);
      url.searchParams.set("u", result.username);
      url.searchParams.set("y", String(result.year));
      window.history.replaceState(null, "", url);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(
        err instanceof GitHubError
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void generate(username, year, token);
  }

  // A shared link (?u=name&y=2026) wraps that user as soon as the page opens.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const name = params.get("u");
    if (!name) return;
    const requested = Number(params.get("y"));
    const linkYear = YEARS.includes(requested) ? requested : CURRENT_YEAR;
    // Deferred so state updates happen outside the effect body.
    const timer = setTimeout(() => {
      setUsername(name);
      setYear(linkYear);
      void generate(name, linkYear, "");
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const footnote = isSample
    ? "Drag to spin the card, tap to flip it."
    : `Drag to spin, tap to flip. ${
        token.trim()
          ? "Streak and busiest day use your contribution calendar."
          : "Counts public commits on default branches, days in UTC."
      }${stats.approximate ? " Weekday, streak and languages are sampled." : ""}`;
  const pill = loading ? progress?.message : isSample ? "Sample data" : null;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-3">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-md flex-col gap-2"
      >
        <div className="flex gap-2">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="GitHub username"
            aria-label="GitHub username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            disabled={loading}
            className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-transparent px-4 py-2 text-sm outline-none focus:border-fuchsia-500 disabled:opacity-60 dark:border-zinc-700"
          />
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label="Year"
            disabled={loading}
            className="rounded-full border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-fuchsia-500 disabled:opacity-60 dark:border-zinc-700"
          >
            {YEARS.map((y) => (
              <option key={y} value={y} className="text-black">
                {y}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background transition hover:opacity-80 disabled:opacity-40"
          >
            Wrap
          </button>
        </div>

        <details className="text-xs text-zinc-500">
          <summary className="cursor-pointer text-center select-none">
            Add a GitHub token for private commits and faster loading
          </summary>
          <p className="mt-2">
            Without a token only public commits are counted, and a year can take
            a minute or two. With a token, stats load in one request and can
            include your private work (if &ldquo;Include private contributions
            on my profile&rdquo; is on in your GitHub settings).{" "}
            <a
              href="https://github.com/settings/tokens/new?scopes=read:user&description=commitwrap"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Create a token
            </a>{" "}
            with only the <code>read:user</code> scope and a short expiry. It
            stays in this page&apos;s memory, is only sent to api.github.com,
            and is gone when you close the tab.
          </p>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="ghp_…"
            aria-label="GitHub personal access token"
            autoComplete="off"
            disabled={loading}
            className="mt-2 w-full rounded-full border border-zinc-300 bg-transparent px-4 py-2 text-sm outline-none focus:border-fuchsia-500 dark:border-zinc-700"
          />
        </details>

        {/* Always rendered so showing progress never shifts the layout. */}
        <div
          role="progressbar"
          aria-hidden={!loading}
          className={`h-1 overflow-hidden rounded-full transition-colors ${
            loading ? "bg-zinc-200 dark:bg-zinc-800" : "bg-transparent"
          }`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 transition-[width] duration-500"
            style={{
              width: loading
                ? `${Math.max(4, (progress?.fraction ?? 0) * 100)}%`
                : 0,
            }}
          />
        </div>
        {error && (
          <p role="alert" className="text-center text-sm text-red-500">
            {error}
          </p>
        )}
      </form>

      <div className="relative flex min-h-0 w-full flex-1 flex-col">
        {pill && (
          <span className="absolute top-0 left-1/2 z-10 -translate-x-1/2 rounded-full bg-zinc-200 px-3 py-1 text-[11px] font-medium tracking-wide whitespace-nowrap text-zinc-600 uppercase dark:bg-zinc-800 dark:text-zinc-400">
            {pill}
          </span>
        )}
        <WrappedPreview
          key={`${stats.username}-${stats.year}`}
          stats={stats}
          shareable={!isSample}
          hint={footnote}
        />
      </div>
    </div>
  );
}
