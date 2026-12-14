"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useFitScale } from "@/lib/hooks";
import { CardBack, CardFront, CARD_HEIGHT, CARD_WIDTH } from "./WrappedCard";
import type { WrappedStats } from "@/lib/types";

/** Degrees of rotation per pixel of horizontal drag. */
const DEG_PER_PX = 0.6;
/** Maximum vertical tilt while dragging, in degrees. */
const MAX_TILT_DEG = 12;
/** Movement (px) below which a press counts as a tap rather than a drag. */
const TAP_THRESHOLD_PX = 6;

/** True when the given resting angle (a multiple of 180) shows the back. */
function showsBack(angle: number): boolean {
  return Math.abs(Math.round(angle / 180)) % 2 === 1;
}

interface DragState {
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moved: boolean;
}

interface FlipCardProps {
  stats: WrappedStats;
  /** Called whenever the visible face changes. */
  onFaceChange: (showingBack: boolean) => void;
}

/**
 * Responsive 3D card. Press and drag to spin it like a physical card; on
 * release it snaps to the nearest face. A plain tap (or Enter/Space) flips it.
 *
 * The faces are laid out at their design size and enlarged with CSS `zoom`
 * rather than `transform: scale()`, so text is rasterised at its final size
 * and stays sharp.
 */
export function FlipCard({ stats, onFaceChange }: FlipCardProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const scale = useFitScale(stageRef, CARD_WIDTH, CARD_HEIGHT);
  /** Resting rotation in degrees; always a multiple of 180. */
  const [angle, setAngle] = useState(0);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);

  function settle(target: number) {
    setAngle(target);
    onFaceChange(showsBack(target));
  }

  function updateDrag(next: DragState | null) {
    dragRef.current = next;
    setDrag(next);
  }

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateDrag({
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      dy: 0,
      moved: false,
    });
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    const current = dragRef.current;
    if (!current) return;
    const dx = e.clientX - current.startX;
    const dy = e.clientY - current.startY;
    updateDrag({
      ...current,
      dx,
      dy,
      moved: current.moved || Math.hypot(dx, dy) > TAP_THRESHOLD_PX,
    });
  }

  function handlePointerUp() {
    const current = dragRef.current;
    if (!current) return;
    updateDrag(null);
    if (!current.moved) {
      settle(angle + 180);
      return;
    }
    settle(Math.round((angle + current.dx * DEG_PER_PX) / 180) * 180);
  }

  function handlePointerCancel() {
    updateDrag(null);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      settle(angle + 180);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      settle(angle - 180);
    }
  }

  const rotateY = angle + (drag ? drag.dx * DEG_PER_PX : 0);
  const rotateX = drag
    ? Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, -drag.dy * 0.15))
    : 0;

  return (
    // The stage fills the space the page leaves for the card. The card is
    // positioned absolutely so its size never feeds back into the stage's.
    <div ref={stageRef} className="relative min-h-60 w-full min-w-0 flex-1">
      <div className="absolute inset-0 flex items-center justify-center">
        {scale !== null && (
          <div
            role="button"
            tabIndex={0}
            aria-label={
              showsBack(angle) ? "Show front of card" : "Show back of card"
            }
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            className={`animate-card-in rounded-3xl outline-offset-8 select-none focus-visible:outline-2 focus-visible:outline-fuchsia-400 ${
              drag ? "cursor-grabbing" : "cursor-grab"
            }`}
            style={{
              width: CARD_WIDTH * scale,
              height: CARD_HEIGHT * scale,
              perspective: 1400 * scale,
              // Keep vertical page scrolling on touch screens; horizontal drags spin.
              touchAction: "pan-y",
            }}
          >
            <div style={{ zoom: scale }}>
              <div
                className="relative shadow-2xl shadow-fuchsia-950/50"
                style={{
                  width: CARD_WIDTH,
                  height: CARD_HEIGHT,
                  transformStyle: "preserve-3d",
                  transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
                  transition: drag
                    ? "none"
                    : "transform 700ms cubic-bezier(0.34, 1.3, 0.64, 1)",
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <CardFront stats={stats} animate />
                </div>
                <div
                  className="absolute inset-0"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <CardBack stats={stats} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
