import React from "react";
import { useCurrentFrame, useVideoConfig, OffthreadVideo, spring, staticFile } from "remotion";
import { EDITORIAL_BG } from "../brand";

/**
 * A normalized source rectangle (0-1) to display in the square. Mapped with
 * object-fit "contain": a square-ish rect fills the frame; a wider/taller rect
 * (full landscape frame, or a tall narrow panel) letterboxes onto the cream.
 */
export interface Viewport {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A viewport to arrive at by local frame `at` (spring-eased between keyframes). */
export interface Keyframe {
  vp: Viewport;
  at: number;
}

/**
 * A flat rectangle painted over a fixed region of the SOURCE frame (same
 * normalized 0-1 space as Viewport), in the exact color of the app chrome
 * behind it - used to cover a dev-only overlay (a memory/compiling badge)
 * that the recording captured. Only valid while the camera holds a static
 * `from` (no `to`/`keyframes`): the patch does not move with a spring.
 */
export interface Patch {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

interface FootageFrameSquareProps {
  src: string;
  trimStart?: number;
  playbackRate?: number;
  srcW: number;
  srcH: number;
  /** Static viewport, or the START of a from→to spring. */
  from: Viewport;
  /** Optional END viewport - springs from `from` to `to`. */
  to?: Viewport;
  /** Frames into the clip to hold `from` before the from→to spring. */
  transitionDelay?: number;
  /** Multi-stage path (overrides from/to): spring through each keyframe in order. */
  keyframes?: Keyframe[];
  /** Flat cover-up rectangles, in source-normalized space; see {@link Patch}. */
  patches?: Patch[];
  /**
   * Letterbox / out-of-source fill. Defaults to the cream ground. Set it to the
   * app surface color when a viewport deliberately reaches past a source edge
   * (a top-anchored toast, for example) so the pad blends into the UI.
   */
  background?: string;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpVp = (a: Viewport, b: Viewport, t: number): Viewport => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
});

/**
 * Full-bleed SQUARE view of a landscape source recording. Shows a chosen source
 * rectangle, or smoothly springs between several (for "hold the left panel →
 * pull back to full screen → push into the right panel" moves). The source is
 * high-DPI (3024×1654), so a panel crop downscales to 1080 and stays crisp; a
 * full-frame rect letterboxes onto the cream as an intentional establishing shot.
 */
export function FootageFrameSquare({
  src,
  trimStart = 0,
  playbackRate = 1,
  srcW,
  srcH,
  from,
  to,
  transitionDelay = 0,
  keyframes,
  patches,
  background = EDITORIAL_BG,
}: FootageFrameSquareProps): React.ReactElement {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();

  let vp: Viewport;
  if (keyframes && keyframes.length > 0) {
    vp = viewportFromKeyframes(frame, keyframes, fps);
  } else if (to) {
    const t = spring({
      frame: Math.max(0, frame - transitionDelay),
      fps,
      config: { damping: 200, stiffness: 42, mass: 1.1 },
    });
    vp = lerpVp(from, to, t);
  } else {
    vp = from;
  }

  // Source rect in pixels.
  const rw = vp.w * srcW;
  const rh = vp.h * srcH;
  const cx = (vp.x + vp.w / 2) * srcW;
  const cy = (vp.y + vp.h / 2) * srcH;

  // object-fit: contain - scale so the whole rect fits the frame. For a square
  // comp this is identical to the old S / max(rw, rh); for 16:9 it letterboxes
  // on whichever axis is tighter.
  const k = Math.min(W / rw, H / rh);
  const renderedW = srcW * k;
  const renderedH = srcH * k;
  const left = W / 2 - cx * k;
  const top = H / 2 - cy * k;

  return (
    <div
      style={{
        width: W,
        height: H,
        overflow: "hidden",
        position: "relative",
        background,
      }}
    >
      <OffthreadVideo
        src={staticFile(src)}
        startFrom={Math.round(trimStart * fps)}
        playbackRate={playbackRate}
        style={{
          position: "absolute",
          width: renderedW,
          height: renderedH,
          left,
          top,
        }}
      />
      {patches?.map((patch, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: left + patch.x * srcW * k,
            top: top + patch.y * srcH * k,
            width: patch.w * srcW * k,
            height: patch.h * srcH * k,
            background: patch.color,
          }}
        />
      ))}
    </div>
  );
}

function viewportFromKeyframes(frame: number, kfs: Keyframe[], fps: number): Viewport {
  if (frame <= kfs[0].at) return kfs[0].vp;
  const last = kfs[kfs.length - 1];
  if (frame >= last.at) return last.vp;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (frame <= b.at) {
      const dur = b.at - a.at;
      if (dur <= 0) return b.vp;
      const t = spring({
        frame: frame - a.at,
        fps,
        config: { damping: 200, stiffness: 55, mass: 1 },
        durationInFrames: dur,
      });
      return lerpVp(a.vp, b.vp, t);
    }
  }
  return last.vp;
}
