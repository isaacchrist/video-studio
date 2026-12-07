import React from "react";
import { useCurrentFrame, useVideoConfig, spring } from "remotion";
import {
  FONT_DM_SANS,
  FONT_RECOLETA,
  EDITORIAL_BG,
  EDITORIAL_INK,
  EDITORIAL_ORANGE,
  EDITORIAL_CTA_BG,
  PRODUCTION_DOMAIN,
} from "../brand";
import { TezeraLogo } from "./TezeraLogo";

interface EndCardSquareProps {
  headline?: string;
  accentWord?: string;
}

/**
 * Square (1:1) closing card - same landing-hero end treatment as EndCardBold,
 * re-typeset for the 1080² social frame.
 */
export function EndCardSquare({
  headline = "Hire the right fit.",
  accentWord = "Effortlessly.",
}: EndCardSquareProps): React.ReactElement {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sp = (delay: number) =>
    spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 200, stiffness: 80, mass: 1 } });
  const pLogo = sp(0);
  const pLine1 = sp(7);
  const pLine2 = sp(14);
  const pCta = sp(24);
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
          background: `radial-gradient(ellipse 720px 560px at 50% 42%, rgba(223,89,47,0.06) 0%, transparent 70%)`,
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
          marginBottom: 38,
        }}
      >
        <TezeraLogo size={46} variant="mono" color={EDITORIAL_INK} />
        <span style={{ fontFamily: FONT_RECOLETA, fontWeight: 600, fontSize: 38, lineHeight: 1, color: EDITORIAL_INK }}>
          tezera
        </span>
      </div>

      {/* headline - black line + orange line (the landing hero) */}
      <h2
        style={{
          fontFamily: FONT_RECOLETA,
          fontWeight: 500,
          fontSize: 88,
          lineHeight: 1.05,
          letterSpacing: "-0.025em",
          textAlign: "center",
          margin: 0,
        }}
      >
        <span style={{ display: "block", color: EDITORIAL_INK, opacity: pLine1, transform: rise(pLine1, 24) }}>
          {headline}
        </span>
        <span style={{ display: "block", color: EDITORIAL_ORANGE, opacity: pLine2, transform: rise(pLine2, 24) }}>
          {accentWord}
        </span>
      </h2>

      {/* dark CTA pill */}
      <div
        style={{
          opacity: pCta,
          transform: rise(pCta, 16),
          marginTop: 44,
          display: "flex",
          alignItems: "center",
          gap: 11,
          background: EDITORIAL_CTA_BG,
          borderRadius: 9999,
          padding: "16px 32px",
        }}
      >
        <span style={{ fontFamily: FONT_DM_SANS, fontWeight: 500, fontSize: 28, color: "#FFFFFF", letterSpacing: "-0.01em" }}>
          {PRODUCTION_DOMAIN}
        </span>
        <span style={{ fontFamily: FONT_DM_SANS, fontWeight: 500, fontSize: 26, color: "#FFFFFF" }}>→</span>
      </div>
    </div>
  );
}
