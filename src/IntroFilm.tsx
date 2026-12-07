import React, { useEffect } from "react";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { loadBrandFonts } from "./fonts";
import {
  CLAMP,
  PAPER,
  INK_ON_DARK,
  EASE_ENTER,
  FONT_SANS,
  FONT_SERIF,
  NAVY,
  NAVY_SOFT,
} from "./brand/motion";
import { MatchSting } from "./brand/primitives";
import { FPS, OFFSETS, SCENES, playbackRate, type CardScene, type FootageScene, type StingScene } from "./IntroScenes";

/**
 * IntroFilm - "Introduce Tezera", Onyx-format brand demo.
 * 1920×1080 · 30fps · music only. Interstitial cards carry the whole script
 * (Recoleta, alternating cream/navy, tracking-settle entrance, the period
 * lands last); between them, real product footage with slow push-ins.
 */

/* ── Interstitial card ──────────────────────────────────────────────────────── */

function Card({ scene }: { scene: CardScene }): React.ReactElement {
  const f = useCurrentFrame();
  const dark = scene.ground === "navy";
  const dur = scene.durationInFrames;

  // Tracking settles from tight to rest while the line fades up - the Onyx move.
  const tracking = interpolate(f, [0, 20], [-0.055, -0.012], { easing: EASE_ENTER, ...CLAMP });
  const opacity = interpolate(f, [0, 12], [0, 1], { easing: EASE_ENTER, ...CLAMP });
  const rise = interpolate(f, [0, 16], [14, 0], { easing: EASE_ENTER, ...CLAMP });
  const out = interpolate(f, [dur - 8, dur - 1], [1, 0], { easing: Easing.in(Easing.ease), ...CLAMP });

  // The sentence's final "." pops in after the line has settled.
  const endsWithPeriod = scene.text.endsWith(".");
  const body = endsWithPeriod ? scene.text.slice(0, -1) : scene.text;
  const periodOn = interpolate(f, [18, 24], [0, 1], { easing: EASE_ENTER, ...CLAMP });

  return (
    <AbsoluteFill
      style={{
        background: dark ? NAVY : PAPER,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          fontFamily: FONT_SERIF,
          fontWeight: 600,
          fontSize: scene.hero ? 96 : 76,
          lineHeight: 1.18,
          letterSpacing: `${tracking}em`,
          color: dark ? INK_ON_DARK : NAVY,
          textAlign: "center",
          maxWidth: 1400,
          padding: "0 80px",
          opacity: opacity * out,
          transform: `translateY(${rise}px)`,
        }}
      >
        {body}
        {endsWithPeriod ? <span style={{ opacity: periodOn }}>.</span> : null}
      </div>
    </AbsoluteFill>
  );
}

/* ── Logo sting / outro ─────────────────────────────────────────────────────── */

function Sting({ scene }: { scene: StingScene }): React.ReactElement {
  const f = useCurrentFrame();
  const dur = scene.durationInFrames;
  const out = scene.outro
    ? 1
    : interpolate(f, [dur - 8, dur - 1], [1, 0], { easing: Easing.in(Easing.ease), ...CLAMP });
  const domain = interpolate(f, [96, 112], [0, 1], { easing: EASE_ENTER, ...CLAMP });
  return (
    <AbsoluteFill style={{ background: PAPER, alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: out, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <MatchSting tile={132} wordmark tagline={scene.outro} />
        {scene.outro ? (
          <div
            style={{
              opacity: domain,
              marginTop: 34,
              fontFamily: FONT_SANS,
              fontWeight: 500,
              fontSize: 26,
              letterSpacing: "0.02em",
              color: NAVY_SOFT,
            }}
          >
            tezera.ai
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
}

/* ── Full-bleed footage with a slow push-in ─────────────────────────────────── */

function Footage({ scene }: { scene: FootageScene }): React.ReactElement {
  const f = useCurrentFrame();
  const dur = scene.durationInFrames;
  const rate = playbackRate(scene);
  const scale = interpolate(f, [0, dur], [scene.zoomFrom ?? 1.03, scene.zoomTo ?? 1.08], CLAMP);
  const enter = interpolate(f, [0, 6], [0, 1], { easing: EASE_ENTER, ...CLAMP });
  return (
    <AbsoluteFill style={{ background: NAVY, overflow: "hidden" }}>
      <OffthreadVideo
        src={staticFile(scene.src)}
        startFrom={Math.round(scene.fromSec * FPS)}
        playbackRate={rate}
        muted
        style={{
          width: "100%",
          height: "100%",
          opacity: enter,
          transform: `scale(${scale})`,
          transformOrigin: scene.origin ?? "50% 50%",
        }}
      />
    </AbsoluteFill>
  );
}

/* ── The film ───────────────────────────────────────────────────────────────── */

export function IntroFilm(): React.ReactElement {
  useEffect(() => {
    void loadBrandFonts();
  }, []);
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER, fontFamily: FONT_SANS }}>
      {SCENES.map((scene, i) => (
        <Sequence key={scene.id} from={OFFSETS[i]} durationInFrames={scene.durationInFrames} name={scene.id}>
          {scene.kind === "card" ? (
            <Card scene={scene} />
          ) : scene.kind === "sting" ? (
            <Sting scene={scene} />
          ) : (
            <Footage scene={scene} />
          )}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
