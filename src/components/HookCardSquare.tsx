import React from "react";
import { useCurrentFrame, useVideoConfig, spring } from "remotion";
import {
  FONT_DM_SANS,
  FONT_RECOLETA,
  EDITORIAL_BG,
  EDITORIAL_INK,
  EDITORIAL_ORANGE,
} from "../brand";
import { TezeraLogo } from "./TezeraLogo";

interface HookCardSquareProps {
  headline?: string;
  accentLine?: string;
}

/**
 * Square (1:1) opening hook - same Editorial landing-hero treatment as HookCard,
 * re-typeset for the 1080² social frame so the headline reads large in-feed.
 */
export function HookCardSquare({
  headline = "Your whole hiring setup.",
  accentLine = "In under six minutes.",
}: HookCardSquareProps): React.ReactElement {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sp = (delay: number) =>
    spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 200, stiffness: 80, mass: 1 } });
  const pLogo = sp(0);
  const pChip = sp(6);
  const pLine1 = sp(12);
  const pLine2 = sp(20);
  const rise = (prog: number, px: number) => `translateY(${(1 - prog) * px}px)`;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        background: EDITORIAL_BG,
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 80,
      }}
    >
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 720px 560px at 50% 40%, rgba(223,89,47,0.06) 0%, transparent 70%)`,
          pointerEvents: "none",
        }}
      />

      {/* black logo + wordmark */}
      <div
        style={{
          opacity: pLogo,
          transform: rise(pLogo, 20),
          display: "flex",
          alignItems: "center",
          gap: 11,
          marginBottom: 34,
        }}
      >
        <TezeraLogo size={44} variant="mono" color={EDITORIAL_INK} />
        <span
          style={{
            fontFamily: FONT_RECOLETA,
            fontWeight: 600,
            fontSize: 36,
            lineHeight: 1,
            color: EDITORIAL_INK,
          }}
        >
          tezera
        </span>
      </div>

      {/* orange eyebrow */}
      <span
        style={{
          opacity: pChip,
          transform: rise(pChip, 16),
          fontFamily: FONT_DM_SANS,
          fontWeight: 600,
          fontSize: 19,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          color: EDITORIAL_ORANGE,
          marginBottom: 26,
        }}
      >
        · Hiring on Tezera ·
      </span>

      {/* headline - Recoleta, black line + orange line */}
      <h1
        style={{
          fontFamily: FONT_RECOLETA,
          fontWeight: 500,
          fontSize: 82,
          lineHeight: 1.08,
          letterSpacing: "-0.025em",
          textAlign: "center",
          margin: 0,
        }}
      >
        <span style={{ display: "block", color: EDITORIAL_INK, opacity: pLine1, transform: rise(pLine1, 24) }}>
          {headline}
        </span>
        <span style={{ display: "block", color: EDITORIAL_ORANGE, opacity: pLine2, transform: rise(pLine2, 24) }}>
          {accentLine}
        </span>
      </h1>
    </div>
  );
}
