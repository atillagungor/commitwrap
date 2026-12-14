import { forwardRef } from "react";
import { languageColor } from "@/lib/languages";
import type { WrappedStats } from "@/lib/types";

/**
 * Design size in CSS pixels (4:5). The PNG export scales this up with a pixel
 * ratio, so a ratio of 3 yields a crisp 1080x1350 image.
 */
export const CARD_WIDTH = 360;
export const CARD_HEIGHT = 450;

const numberFormat = new Intl.NumberFormat("en-US");

function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="flex-1 rounded-2xl bg-white/[0.06] p-3.5 ring-1 ring-white/10">
      <p className="text-[10px] font-medium tracking-widest text-white/50 uppercase">
        {label}
      </p>
      <p className="mt-1 text-xl leading-tight font-bold">{value}</p>
      <p className="text-[11px] text-white/50">{hint}</p>
    </div>
  );
}

/**
 * The shareable card. Uses a fixed size and no external assets so that it can
 * be rasterised reliably in the browser.
 */
export const WrappedCard = forwardRef<HTMLDivElement, { stats: WrappedStats }>(
  function WrappedCard({ stats }, ref) {
    return (
      <div
        ref={ref}
        style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
        className="relative flex flex-col overflow-hidden rounded-3xl bg-[#0b0d17] px-6 pt-5 pb-4 text-white"
      >
        {/* Decorative glow blobs */}
        <div className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-fuchsia-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-cyan-500/30 blur-3xl" />

        <header className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-400 text-base font-bold uppercase">
            {stats.username.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">@{stats.username}</p>
            <p className="text-xs text-white/50">GitHub Wrapped {stats.year}</p>
          </div>
        </header>

        <section className="relative mt-4">
          <p className="text-xs font-medium tracking-widest text-white/50 uppercase">
            You made
          </p>
          <p className="bg-gradient-to-r from-fuchsia-300 via-white to-cyan-300 bg-clip-text text-6xl leading-none font-extrabold tracking-tight text-transparent">
            {numberFormat.format(stats.totalCommits)}
          </p>
          <p className="mt-1 text-sm text-white/70">commits in {stats.year}</p>
        </section>

        <section className="relative mt-4 flex gap-3">
          <StatTile
            label="Busiest day"
            value={stats.mostActiveDay}
            hint={`${numberFormat.format(stats.mostActiveDayCommits)} commits`}
          />
          <StatTile
            label="Longest streak"
            value={`${stats.longestStreak} days`}
            hint="in a row"
          />
        </section>

        <section className="relative mt-4">
          <p className="text-[10px] font-medium tracking-widest text-white/50 uppercase">
            Top languages
          </p>
          <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-white/10">
            {stats.topLanguages.map((lang) => (
              <div
                key={lang.name}
                style={{
                  width: `${lang.share * 100}%`,
                  backgroundColor: languageColor(lang.name),
                }}
              />
            ))}
          </div>
          <ul className="mt-3 space-y-1">
            {stats.topLanguages.slice(0, 4).map((lang) => (
              <li key={lang.name} className="flex items-center gap-2 text-xs">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: languageColor(lang.name) }}
                />
                <span className="flex-1 font-medium">{lang.name}</span>
                <span className="text-white/60 tabular-nums">
                  {Math.round(lang.share * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </section>

        <footer className="relative mt-auto pt-2 text-center text-[10px] tracking-widest text-white/40 uppercase">
          commitwrap
        </footer>
      </div>
    );
  },
);
