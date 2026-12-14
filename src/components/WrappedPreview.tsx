"use client";

import { toPng } from "html-to-image";
import { useRef, useState } from "react";
import { REPO_URL, shareCaption, wrappedLink } from "@/lib/site";
import type { WrappedStats } from "@/lib/types";
import { FlipCard } from "./FlipCard";
import { CardBack, CardFront, CARD_HEIGHT, CARD_WIDTH } from "./WrappedCard";

const secondaryButton =
  "rounded-full border border-zinc-300 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800";

/** Writes text to the clipboard; returns whether it worked. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

interface WrappedPreviewProps {
  stats: WrappedStats;
  /** Show sharing actions. Off for the sample card. */
  shareable?: boolean;
  /** Small print under the buttons, shown while there is no notice. */
  hint?: string;
}

/** Interactive card with PNG export and sharing actions. */
export function WrappedPreview({
  stats,
  shareable = false,
  hint,
}: WrappedPreviewProps) {
  const exportRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const link = wrappedLink(stats.username, stats.year);
  const caption = shareCaption(stats);
  const fileName = `commitwrap-${stats.username}-${stats.year}-${flipped ? "back" : "front"}.png`;
  const canShareFiles =
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({
      files: [new File([], "x.png", { type: "image/png" })],
    });

  /** Rasterises the visible face from a flat, untransformed copy. */
  async function renderPng(): Promise<string> {
    if (!exportRef.current) throw new Error("Card is not mounted");
    // pixelRatio 3 turns the 360x450 design into a 1080x1350 image.
    return toPng(exportRef.current, {
      pixelRatio: 3,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
    });
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (err) {
      // Dismissing the native share sheet is not an error.
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError("Could not generate the image. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  const handleDownload = () =>
    run(async () => {
      const link = document.createElement("a");
      link.download = fileName;
      link.href = await renderPng();
      link.click();
    });

  const handleNativeShare = () =>
    run(async () => {
      const blob = await (await fetch(await renderPng())).blob();
      await navigator.share({
        files: [new File([blob], fileName, { type: "image/png" })],
        text: `${caption} ${link}`,
      });
    });

  async function handleCopyLink() {
    setNotice(
      (await copyText(link)) ? "Link copied" : "Could not copy the link",
    );
  }

  async function handleLinkedIn() {
    // LinkedIn's share URL cannot prefill text, so put the caption on the
    // clipboard for the user to paste into their post.
    const copied = await copyText(`${caption} ${link}`);
    setNotice(
      copied ? "Caption copied. Paste it into your LinkedIn post." : null,
    );
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  const xUrl = `https://x.com/intent/post?text=${encodeURIComponent(caption)}&url=${encodeURIComponent(link)}`;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2">
      <FlipCard stats={stats} onFaceChange={setFlipped} />

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleDownload}
          disabled={busy}
          className="rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background transition hover:opacity-80 disabled:opacity-50"
        >
          {busy ? "Working…" : "Download PNG"}
        </button>
        {shareable && (
          <>
            {canShareFiles && (
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={busy}
                className={secondaryButton}
              >
                Share image
              </button>
            )}
            <a
              href={xUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
            >
              Share on X
            </a>
            <button
              type="button"
              onClick={handleLinkedIn}
              className={secondaryButton}
            >
              Share on LinkedIn
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className={secondaryButton}
            >
              Copy link
            </button>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryButton}
            >
              ⭐ Star on GitHub
            </a>
          </>
        )}
      </div>

      <p
        role="status"
        className="min-h-4 max-w-md text-center text-[11px] leading-4 text-zinc-500"
      >
        {error ? (
          <span className="text-red-500">{error}</span>
        ) : (
          (notice ?? hint)
        )}
      </p>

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
