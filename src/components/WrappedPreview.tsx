"use client";

import { toPng } from "html-to-image";
import { useRef, useState } from "react";
import { WrappedCard, CARD_HEIGHT, CARD_WIDTH } from "./WrappedCard";
import type { WrappedStats } from "@/lib/types";

/** Renders the card with a button that exports it as a PNG. */
export function WrappedPreview({ stats }: { stats: WrappedStats }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    if (!cardRef.current) return;
    setBusy(true);
    setError(null);
    try {
      // pixelRatio 3 turns the 360x450 design into a 1080x1350 image.
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 3,
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
      });
      const link = document.createElement("a");
      link.download = `commitwrap-${stats.username}-${stats.year}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      setError("Could not generate the image. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <WrappedCard ref={cardRef} stats={stats} />
      <button
        type="button"
        onClick={handleDownload}
        disabled={busy}
        className="rounded-full bg-foreground px-6 py-2.5 text-sm font-semibold text-background transition hover:opacity-80 disabled:opacity-50"
      >
        {busy ? "Generating…" : "Download PNG"}
      </button>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
