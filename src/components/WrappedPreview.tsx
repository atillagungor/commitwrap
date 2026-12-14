"use client";

import { toPng } from "html-to-image";
import { useRef, useState } from "react";
import { FlipCard } from "./FlipCard";
import { CardBack, CardFront, CARD_HEIGHT, CARD_WIDTH } from "./WrappedCard";
import type { WrappedStats } from "@/lib/types";

/** Interactive card plus a PNG export of whichever side is showing. */
export function WrappedPreview({ stats }: { stats: WrappedStats }) {
  const exportRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    if (!exportRef.current) return;
    setBusy(true);
    setError(null);
    try {
      // The export node is a flat, untransformed copy of the visible face.
      // pixelRatio 3 turns the 360x450 design into a 1080x1350 image.
      const dataUrl = await toPng(exportRef.current, {
        pixelRatio: 3,
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
      });
      const link = document.createElement("a");
      link.download = `commitwrap-${stats.username}-${stats.year}-${flipped ? "back" : "front"}.png`;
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
      <FlipCard stats={stats} onFaceChange={setFlipped} />
      <p className="text-xs text-zinc-500">
        Press, hold and drag to spin the card. Tap to flip it.
      </p>
      <button
        type="button"
        onClick={handleDownload}
        disabled={busy}
        className="rounded-full bg-foreground px-6 py-2.5 text-sm font-semibold text-background transition hover:opacity-80 disabled:opacity-50"
      >
        {busy ? "Generating…" : "Download PNG"}
      </button>
      {error && <p className="text-sm text-red-500">{error}</p>}

      {/* Off-screen, untransformed copy used only for the PNG export. */}
      <div
        aria-hidden
        className="pointer-events-none fixed top-0 -left-[9999px]"
      >
        {flipped ? (
          <CardBack ref={exportRef} stats={stats} />
        ) : (
          <CardFront ref={exportRef} stats={stats} />
        )}
      </div>
    </div>
  );
}
