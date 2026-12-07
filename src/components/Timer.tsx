import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { FONT_DM_SANS, EDITORIAL_ORANGE } from "../brand";

interface TimerProps {
  /** Source time (s into the recording) shown at this clip's local frame 0. */
  fromSec: number;
  /** Source-seconds consumed per composition-second. */
  playbackRate: number;
  /** Source time that maps to 0:00 elapsed (when the session "started"). */
  sessionStart: number;
  /** Freeze elapsed at this many seconds (the real time-to-publish). */
  freezeSec: number;
  /** Fade the timer in over the first 12 frames (use on the first clip only). */
  entrance?: boolean;
}

function fmt(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Bottom-right elapsed-time pill that maps the currently-shown footage back to
 * the real session clock and freezes at the true time-to-publish (5:54),
 * turning teal to signal "done". Flat - border + tint, no shadow.
 */
export function Timer({
  fromSec,
  playbackRate,
  sessionStart,
  freezeSec,
  entrance = false,
}: TimerProps): React.ReactElement {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sourceSec = fromSec + (frame * playbackRate) / fps;
  const raw = sourceSec - sessionStart;
  const elapsed = Math.max(0, Math.min(freezeSec, raw));
  const frozen = raw >= freezeSec;

  const opacity = entrance
    ? interpolate(frame, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 1;

  const accent = frozen ? EDITORIAL_ORANGE : "#FFFFFF";

  return (
    <div
      style={{
        position: "absolute",
        right: 60,
        bottom: 60,
        zIndex: 150,
        opacity,
        display: "flex",
        alignItems: "center",
        gap: 10,
        background: "rgba(13,12,35,0.82)",
        border: "1px solid rgba(255,255,255,0.10)",
        borderRadius: 9999,
        padding: "10px 18px 10px 16px",
      }}
    >
      {/* custom clock glyph (no icon library) */}
      <svg width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden>
        <circle cx="10" cy="10" r="8" stroke={accent} strokeWidth="1.7" opacity="0.95" />
        <path d="M10 5.4V10L13.1 12.1" stroke={accent} strokeWidth="1.7" strokeLinecap="round" />
      </svg>
      <span
        style={{
          fontFamily: FONT_DM_SANS,
          fontWeight: 500,
          fontSize: 24,
          lineHeight: 1,
          color: accent,
          fontVariantNumeric: "tabular-nums",
          letterSpacing: "0.02em",
        }}
      >
        {fmt(elapsed)}
      </span>
    </div>
  );
}
