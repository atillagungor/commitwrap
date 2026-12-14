import { forwardRef, type ReactNode } from "react";
import { useCountUp, useMounted } from "@/lib/hooks";
import { SITE_LABEL } from "@/lib/site";
import { languageColor } from "@/lib/languages";
import type { WrappedStats } from "@/lib/types";

/**
 * Design size in CSS pixels (4:5). The PNG export scales this up with a pixel
 * ratio, so a ratio of 3 yields a crisp 1080x1350 image.
 */
export const CARD_WIDTH = 360;
export const CARD_HEIGHT = 450;

const numberFormat = new Intl.NumberFormat("en-US");

interface FaceProps {
  stats: WrappedStats;
  /** Play entrance animations (count-up, growing bars). Off for exports. */
  animate?: boolean;
}

/** Shared frame: fixed size, dark background and decorative glows. */
const CardShell = forwardRef<
  HTMLDivElement,
  { children: ReactNode; glow?: "front" | "back" }
>(function CardShell({ children, glow = "front" }, ref) {
  const [a, b] =
    glow === "front"
      ? ["bg-fuchsia-600/40", "bg-cyan-500/30"]
      : ["bg-cyan-500/35", "bg-fuchsia-600/30"];
  return (
    <div
      ref={ref}
      style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
      className="relative flex flex-col overflow-hidden rounded-3xl bg-[#0b0d17] px-6 pt-5 pb-4 text-white"
    >
      <div
        className={`pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full blur-3xl ${a}`}
      />
      <div
        className={`pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full blur-3xl ${b}`}
      />
      {children}
    </div>
  );
});

/** Profile picture, or the user's initial on a gradient when unavailable. */
function Avatar({ stats }: { stats: WrappedStats }) {
  if (stats.avatarDataUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- data URL, nothing to optimise
      <img
        src={stats.avatarDataUrl}
        alt=""
        className="h-10 w-10 rounded-full object-cover ring-2 ring-white/20"
      />
    );
  }
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-400 text-base font-bold uppercase">
      {stats.username.charAt(0)}
    </div>
  );
}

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

function Footer() {
  return (
    <footer className="relative mt-auto pt-2 text-center">
      <p className="text-[10px] tracking-widest text-white/40 uppercase">
        commitwrap
      </p>
      <p className="text-[9px] text-white/30">{SITE_LABEL}</p>
    </footer>
  );
}

/** Front face: headline numbers and a language summary. */
export const CardFront = forwardRef<HTMLDivElement, FaceProps>(
  function CardFront({ stats, animate = false }, ref) {
    const commits = useCountUp(stats.totalCommits, animate);
    const barsVisible = useMounted(animate);

    return (
      <CardShell ref={ref}>
        <header className="relative flex items-center gap-3">
          <Avatar stats={stats} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">@{stats.username}</p>
            <p className="text-xs text-white/50">GitHub Wrapped {stats.year}</p>
          </div>
        </header>

        <section className="relative mt-4">
          <p className="text-xs font-medium tracking-widest text-white/50 uppercase">
            You made
          </p>
          <p className="bg-gradient-to-r from-fuchsia-300 via-white to-cyan-300 bg-clip-text text-6xl leading-none font-extrabold tracking-tight text-transparent tabular-nums">
            {numberFormat.format(commits)}
          </p>
          <p className="mt-1 text-sm text-white/70">commits in {stats.year}</p>
        </section>

        <section className="relative mt-4 flex gap-3">
          <StatTile
            label="Busiest day"
            value={stats.mostActiveDay}
            hint={`${Math.round(stats.mostActiveDayShare * 100)}% of commits`}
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
          {stats.topLanguages.length === 0 ? (
            <p className="mt-2 text-xs text-white/50">No language data</p>
          ) : (
            <>
              <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-white/10">
                {stats.topLanguages.map((lang) => (
                  <div
                    key={lang.name}
                    className="origin-left transition-transform duration-1000 ease-out"
                    style={{
                      width: `${lang.share * 100}%`,
                      backgroundColor: languageColor(lang.name),
                      transform: barsVisible ? "scaleX(1)" : "scaleX(0)",
                    }}
                  />
                ))}
              </div>
              <ul className="mt-3 space-y-1">
                {stats.topLanguages.slice(0, 4).map((lang) => (
                  <li
                    key={lang.name}
                    className="flex items-center gap-2 text-xs"
                  >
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
            </>
          )}
        </section>

        <Footer />
      </CardShell>
    );
  },
);

/** Back face: the full language breakdown. */
export const CardBack = forwardRef<HTMLDivElement, FaceProps>(function CardBack(
  { stats },
  ref,
) {
  return (
    <CardShell ref={ref} glow="back">
      <header className="relative">
        <p className="text-xs font-medium tracking-widest text-white/50 uppercase">
          Language breakdown
        </p>
        <p className="mt-1 text-2xl leading-tight font-bold">
          How you spent {stats.year}
        </p>
      </header>

      <ul className="relative mt-6 space-y-4">
        {stats.topLanguages.map((lang) => (
          <li key={lang.name}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold">{lang.name}</span>
              <span className="text-white/60 tabular-nums">
                {Math.round(lang.share * 100)}%
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${lang.share * 100}%`,
                  backgroundColor: languageColor(lang.name),
                }}
              />
            </div>
          </li>
        ))}
      </ul>

      <p className="relative mt-auto text-center text-sm text-white/70">
        See you in {stats.year + 1} 👋
      </p>
      <Footer />
    </CardShell>
  );
});
