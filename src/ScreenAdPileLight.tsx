import React, { useEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, continueRender, delayRender } from "remotion";
import { loadBrandFonts } from "./fonts";
import { FONT_RECOLETA, FONT_DM_SANS } from "./brand";

// ── Canvas constants ────────────────────────────────────────────────────────
const W = 1080;
const H = 1920;

// ── Color tokens ───────────────────────────────────────────────────────────
const GROUND = "#F6F6F7";
const INK = "#0D0C23";
const ORANGE = "#DF592F";
const WHITE = "#FFFFFF";

// ── Unit converters (container query → px) ─────────────────────────────────
// 1cqi = 1% of width 1080 = 10.8 px
// 1cqh = 1% of height 1920 = 19.2 px
const cqi = (n: number) => n * 10.8;
const cqh = (n: number) => n * 19.2;

// ── Easing & interpolation helpers ─────────────────────────────────────────
function clamp(v: number, lo = 0, hi = 1): number {
  return v < lo ? lo : v > hi ? hi : v;
}
function eout(p: number): number {
  const c = clamp(p);
  return 1 - Math.pow(1 - c, 3);
}
function progress(t: number, start: number, dur: number): number {
  return clamp((t - start) / dur);
}

// ── Beat opacity (fade in and out over the cut's fade length) ──────────────
function beatOp(t: number, tIn: number, tOut: number, fade: number): number {
  const visible = t >= tIn && t < tOut;
  if (!visible) return 0;
  const inP = clamp((t - tIn) / fade);
  const outP = clamp((tOut - t) / fade);
  return Math.min(inP, outP);
}

// Standard beat rise: translateY from 3cqh → 0 over the fade length on entry.
function beatRiseY(t: number, tIn: number, fade: number): number {
  const inP = clamp((t - tIn) / fade);
  return (1 - eout(inP)) * cqh(3);
}

// ── SVG mark components ────────────────────────────────────────────────────
const ICON_H = cqi(5.4); // 5.4cqi = 58.32 px, height of each tool mark

function GmailMark(): React.ReactElement {
  return (
    <svg
      viewBox="0 0 24 18"
      fill="none"
      style={{ display: "block", height: ICON_H, width: "auto", marginBottom: cqi(1.6) }}
    >
      <rect x="0.5" y="0.5" width="23" height="17" rx="2.5" fill="#FFFFFF" stroke="rgba(13,12,35,0.12)" />
      <path d="M3 4 L12 11 L21 4" stroke="#EA4335" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 4 V14" stroke="#4285F4" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M21 4 V14" stroke="#34A853" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function CalendarMark(): React.ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      style={{ display: "block", height: ICON_H, width: "auto", marginBottom: cqi(1.6) }}
    >
      <rect x="2" y="2.5" width="20" height="19" rx="2.5" fill="#FFFFFF" stroke="rgba(13,12,35,0.12)" />
      <path d="M2 8 H22 V5 A2.5 2.5 0 0 0 19.5 2.5 H4.5 A2.5 2.5 0 0 0 2 5 Z" fill="#4285F4" />
      <rect x="8" y="11.2" width="3" height="7" rx="0.8" fill="#4285F4" />
      <rect x="13" y="11.2" width="3" height="7" rx="0.8" fill="#4285F4" />
    </svg>
  );
}

function ExcelMark(): React.ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      style={{ display: "block", height: ICON_H, width: "auto", marginBottom: cqi(1.6) }}
    >
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#1D6F42" />
      <path d="M8.5 7.5 L15.5 16.5 M15.5 7.5 L8.5 16.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

// ── Tezera wordmark SVG ────────────────────────────────────────────────────
function TezeraLockup(): React.ReactElement {
  const W_PX = cqi(62); // 669.6 px
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={W_PX}
      height={(W_PX / 108.838) * 30}
      viewBox="0 0 108.838 30"
      role="img"
      aria-label="Tezera"
      style={{ display: "block" }}
    >
      <title>Tezera</title>
      <g transform="scale(1) translate(-6.5 -7)">
        <g transform="matrix(1 0 -0.22 1 13.2 0)">
          <rect x="0" y="8.5" width="22" height="20" rx="4.2" fill={INK} fillOpacity="0.5" />
        </g>
        <g transform="matrix(1 0 -0.22 1 17.8 0)">
          <rect x="0" y="15.5" width="22" height="20" rx="4.2" fill={INK} fillOpacity="1" />
        </g>
      </g>
      <g transform="translate(38 23.002)">
        <path
          d="M22.71 0.98Q15.72 0.98 11.67 -3.49Q7.62 -7.96 7.62 -16.31V-42.19H2.88Q1.95 -42.19 1.42 -42.72Q0.88 -43.26 0.88 -44.19V-45.90Q0.88 -48.00 2.88 -48.00H5.42Q9.57 -48.00 12.35 -50.68Q15.14 -53.37 16.02 -57.91Q16.21 -59.03 16.85 -59.67Q17.48 -60.30 18.31 -60.30H20.31Q22.51 -60.30 22.51 -57.91L22.61 -48.00H34.08Q34.91 -48.00 35.50 -47.41Q36.08 -46.83 36.08 -45.90V-44.19Q36.08 -43.31 35.52 -42.75Q34.96 -42.19 34.08 -42.19H22.61V-16.11Q22.61 -13.18 24.05 -11.45Q25.49 -9.72 27.69 -9.72Q30.47 -9.72 32.15 -10.99Q33.84 -12.26 34.52 -14.21Q35.11 -15.04 35.96 -15.26Q36.82 -15.48 37.45 -15.01Q38.09 -14.55 38.09 -13.62Q38.09 -7.81 33.94 -3.42Q29.79 0.98 22.71 0.98Z M82.47 -15.19Q83.40 -16.36 84.67 -16.02Q85.94 -15.67 85.89 -14.11Q85.69 -12.30 84.79 -10.30Q83.89 -8.30 82.18 -6.27Q80.47 -4.25 78.15 -2.64Q75.83 -1.03 72.56 -0.02Q69.29 0.98 65.58 0.98Q54.98 0.98 48.17 -6.03Q41.36 -13.04 41.36 -24.41Q41.36 -29.74 43.31 -34.35Q45.26 -38.96 48.56 -42.16Q51.86 -45.36 56.27 -47.19Q60.69 -49.02 65.58 -49.02Q70.26 -49.02 74.00 -47.75Q77.73 -46.48 79.96 -44.38Q82.18 -42.29 83.33 -39.84Q84.47 -37.40 84.47 -34.81Q84.47 -30.22 80.08 -28.22L57.86 -18.12Q59.81 -13.96 63.21 -11.69Q66.60 -9.42 71.09 -9.42Q74.90 -9.42 77.93 -11.06Q80.96 -12.70 82.47 -15.19ZM63.77 -44.58Q59.86 -44.58 57.57 -40.87Q55.27 -37.16 55.27 -31.30Q55.27 -26.42 56.25 -22.71L69.19 -29.20Q71.78 -30.47 71.78 -33.89Q71.78 -35.35 71.26 -37.11Q70.75 -38.87 69.82 -40.58Q68.90 -42.29 67.29 -43.43Q65.67 -44.58 63.77 -44.58Z M135.06 -15.09Q137.65 -15.09 136.96 -12.21L134.03 -2.29Q133.35 0.00 131.54 0.00H92.53Q91.60 0.00 90.87 -0.66Q90.14 -1.32 90.14 -2.20V-3.22Q90.14 -3.56 90.26 -3.96Q90.38 -4.35 90.62 -4.79Q90.87 -5.22 91.04 -5.49Q91.21 -5.76 91.60 -6.27Q91.99 -6.79 92.04 -6.88L117.53 -43.99H105.86Q104.15 -43.99 102.61 -42.94Q101.07 -41.89 99.93 -40.38Q98.78 -38.87 97.71 -37.38Q96.63 -35.89 95.39 -34.84Q94.14 -33.79 92.82 -33.79H92.24Q90.97 -33.79 90.45 -34.74Q89.94 -35.69 90.43 -37.11L92.92 -45.21Q93.51 -46.78 94.12 -47.39Q94.73 -48.00 96.14 -48.00H131.93Q132.91 -48.00 133.52 -47.44Q134.13 -46.88 134.13 -46.00V-45.02Q134.13 -44.09 131.54 -40.28L106.35 -4.00H120.02Q121.97 -4.00 123.75 -5.15Q125.54 -6.30 126.86 -7.93Q128.17 -9.57 129.39 -11.18Q130.62 -12.79 131.91 -13.94Q133.20 -15.09 134.42 -15.09Z M181.54 -15.19Q182.47 -16.36 183.74 -16.02Q185.01 -15.67 184.96 -14.11Q184.77 -12.30 183.86 -10.30Q182.96 -8.30 181.25 -6.27Q179.54 -4.25 177.22 -2.64Q174.90 -1.03 171.63 -0.02Q168.36 0.98 164.65 0.98Q154.05 0.98 147.24 -6.03Q140.43 -13.04 140.43 -24.41Q140.43 -29.74 142.38 -34.35Q144.34 -38.96 147.63 -42.16Q150.93 -45.36 155.35 -47.19Q159.77 -49.02 164.65 -49.02Q169.34 -49.02 173.07 -47.75Q176.81 -46.48 179.03 -44.38Q181.25 -42.29 182.40 -39.84Q183.54 -37.40 183.54 -34.81Q183.54 -30.22 179.15 -28.22L156.93 -18.12Q158.89 -13.96 162.28 -11.69Q165.67 -9.42 170.17 -9.42Q173.97 -9.42 177.00 -11.06Q180.03 -12.70 181.54 -15.19ZM162.84 -44.58Q158.94 -44.58 156.64 -40.87Q154.35 -37.16 154.35 -31.30Q154.35 -26.42 155.32 -22.71L168.26 -29.20Q170.85 -30.47 170.85 -33.89Q170.85 -35.35 170.34 -37.11Q169.82 -38.87 168.90 -40.58Q167.97 -42.29 166.36 -43.43Q164.75 -44.58 162.84 -44.58Z M220.51 -49.02Q224.80 -49.02 227.27 -46.44Q229.74 -43.85 229.74 -39.89Q229.74 -36.43 228.20 -34.20Q226.66 -31.98 223.29 -31.98Q221.14 -31.98 219.85 -32.86Q218.55 -33.74 218.04 -35.01Q217.53 -36.28 217.14 -37.55Q216.75 -38.82 215.92 -39.70Q215.09 -40.58 213.62 -40.58Q211.77 -40.58 210.52 -38.94Q209.28 -37.30 208.79 -34.91Q208.30 -32.52 208.30 -29.59V-9.62Q208.30 -8.20 209.08 -7.03Q209.86 -5.86 210.82 -5.22Q211.77 -4.59 212.55 -3.76Q213.33 -2.93 213.33 -2.10V-1.71Q213.33 0.00 211.13 0.00H192.63Q190.33 0.00 190.33 -1.71V-2.10Q190.33 -2.93 190.94 -3.76Q191.55 -4.59 192.29 -5.22Q193.02 -5.86 193.63 -7.03Q194.24 -8.20 194.24 -9.62V-33.01Q194.24 -34.47 193.51 -35.62Q192.77 -36.77 191.92 -37.33Q191.06 -37.89 190.33 -38.62Q189.60 -39.36 189.60 -40.19V-40.58Q189.60 -42.09 191.70 -43.02L203.71 -48.58Q205.42 -49.32 206.18 -48.73Q206.93 -48.14 206.93 -46.58V-39.11Q208.59 -43.95 212.06 -46.48Q215.53 -49.02 220.51 -49.02Z M278.08 -10.01Q278.32 -7.67 279.20 -6.30Q280.08 -4.93 280.98 -4.57Q281.88 -4.20 282.59 -3.69Q283.30 -3.17 283.30 -2.29Q283.30 0.59 273.68 0.59Q269.24 0.59 267.24 -0.54Q265.23 -1.66 264.79 -4.79Q260.99 0.98 251.46 0.98Q243.07 0.98 237.87 -2.93Q232.67 -6.84 232.67 -14.11Q232.62 -21.29 237.82 -25.29Q243.02 -29.30 250.78 -29.30Q257.42 -29.30 261.67 -26.32L261.57 -27.49Q260.60 -36.96 258.81 -40.89Q257.03 -44.82 252.69 -44.82Q250.49 -44.82 249.00 -43.51Q247.51 -42.19 246.70 -40.28Q245.90 -38.38 245.12 -36.50Q244.34 -34.62 242.94 -33.30Q241.55 -31.98 239.50 -31.98Q236.77 -31.98 235.13 -33.52Q233.50 -35.06 233.50 -37.60Q233.50 -41.06 236.13 -43.70Q238.77 -46.34 243.09 -47.68Q247.41 -49.02 252.69 -49.02Q262.40 -49.02 268.60 -43.51Q274.80 -37.99 275.88 -28.52ZM255.91 -3.42Q259.23 -3.42 261.23 -6.15Q263.23 -8.89 262.99 -12.40L262.70 -15.92Q262.26 -20.21 260.11 -22.51Q257.96 -24.80 254.79 -24.80Q251.61 -24.80 249.54 -22.49Q247.46 -20.17 247.46 -16.41Q247.46 -11.08 249.83 -7.25Q252.20 -3.42 255.91 -3.42Z"
          transform="scale(0.25)"
          fill={INK}
        />
      </g>
    </svg>
  );
}

// ── Scrap styles ───────────────────────────────────────────────────────────
const SCRAP_STYLE: React.CSSProperties = {
  position: "absolute",
  boxSizing: "border-box",
  border: `${cqi(0.45)}px dashed rgba(13,12,35,0.26)`,
  background: "rgba(13,12,35,0.04)",
  color: "rgba(13,12,35,0.85)",
  borderRadius: cqi(2.6),
  padding: `${cqi(2.8)}px ${cqi(3.4)}px`,
  fontFamily: FONT_DM_SANS,
  fontWeight: 500,
  fontSize: cqi(4.4),
  lineHeight: 1.35,
  textAlign: "left",
};

// Estimated scrap heights (px) for gather-sweep calculation.
// Derived from: padding + optional icon block + text lines.
// vertical padding = 2 × cqi(2.8) = 60.48 px
// icon block = cqi(5.4) + cqi(1.6) mb = 75.6 px
// 1 text line = cqi(4.4) × 1.35 = 64.15 px
// 2 text lines = 128.3 px
type Mark = "gmail" | "calendar" | "excel" | null;

interface Scrap {
  left: number;
  top: number;
  width: number;
  mark: Mark;
  /** Lines the copy wraps to at this width - drives the sweep's centre point. */
  textLines: number;
  rot: number;
  /** Second the scrap starts to drop in. */
  tIn: number;
  text: string;
}

function scrapHeight(mark: Mark, textLines: number): number {
  const vPad = 2 * cqi(2.8); // 60.48
  const iconH = mark ? cqi(5.4) + cqi(1.6) : 0; // 75.6
  const textH = textLines * cqi(4.4) * 1.35; // 64.15 or 128.3
  return vPad + iconH + textH;
}

/**
 * A cut is the whole edit decision list: every second in the film.
 * Two cuts ship from this one composition - the 24 s original and the 12 s
 * short the screen network runs twice inside one slot.
 */
interface Cut {
  durS: number;
  fade: number;
  b1: [number, number];
  b2: [number, number];
  qFadeDur: number;
  qRiseAt: number;
  qRiseDur: number;
  scrapDrop: number;
  scrapSettle: number;
  gatherAt: number;
  gatherDur: number;
  scraps: Scrap[];
  b3: [number, number];
  b4: [number, number];
  lockupAt: number;
  lockupDur: number;
  urlAt: number;
  /** Seconds to type the URL out, or null to fade it in whole. */
  urlTypeDur: number | null;
}

/** The 24 s original: five scraps, the URL types out. */
export const CUT_24: Cut = {
  durS: 24,
  fade: 0.45,
  b1: [0, 2],
  b2: [2, 16.6],
  qFadeDur: 1.1,
  qRiseAt: 5,
  qRiseDur: 1,
  scrapDrop: 0.9,
  scrapSettle: 1.3,
  gatherAt: 15.2,
  gatherDur: 0.8,
  scraps: [
    { left: cqi(6), top: cqi(38), width: cqi(56), mark: "gmail", textLines: 1, rot: -6, tIn: 5.6, text: "Fwd: Fwd: CV attached" },
    { left: cqi(38), top: cqi(57), width: cqi(56), mark: "calendar", textLines: 2, rot: 4, tIn: 6.7, text: "5 emails. One interview." },
    { left: cqi(7), top: cqi(80), width: cqi(50), mark: null, textLines: 2, rot: -3, tIn: 7.8, text: "Great CV. Wrong person." },
    { left: cqi(32), top: cqi(96), width: cqi(60), mark: "excel", textLines: 2, rot: 5, tIn: 8.9, text: "One spreadsheet. 458 applications." },
    { left: cqi(20), top: cqi(124), width: cqi(48), mark: null, textLines: 1, rot: -5, tIn: 10, text: "Wrong hire. Again." },
  ],
  b3: [16.6, 20],
  b4: [20, 24],
  lockupAt: 20.3,
  lockupDur: 1.3,
  urlAt: 21.2,
  urlTypeDur: 1.7,
};

/**
 * The 12 s short. Three scraps, not five: at this length five landings cannot
 * each hold the eye, and the two dropped scraps each repeat a survivor -
 * "5 emails. One interview." repeats the mail drag of the Fwd scrap, and
 * "Wrong hire. Again." repeats the wrong-fit point of "Great CV. Wrong person.".
 */
export const CUT_12: Cut = {
  durS: 12,
  fade: 0.35,
  b1: [0, 1.3],
  b2: [1.3, 8],
  qFadeDur: 0.8,
  qRiseAt: 2.8,
  qRiseDur: 0.7,
  scrapDrop: 0.7,
  scrapSettle: 1,
  gatherAt: 7.3,
  gatherDur: 0.7,
  scraps: [
    { left: cqi(6), top: cqi(52), width: cqi(56), mark: "gmail", textLines: 1, rot: -6, tIn: 3.2, text: "Fwd: Fwd: CV attached" },
    { left: cqi(34), top: cqi(82), width: cqi(52), mark: null, textLines: 2, rot: 5, tIn: 4, text: "Great CV. Wrong person." },
    { left: cqi(10), top: cqi(110), width: cqi(62), mark: "excel", textLines: 2, rot: -4, tIn: 4.8, text: "One spreadsheet. 458 applications." },
  ],
  b3: [8, 10],
  b4: [10, 12],
  lockupAt: 10.25,
  lockupDur: 0.9,
  urlAt: 10.9,
  urlTypeDur: null,
};

// ── Beat 1: "It's 2026." ───────────────────────────────────────────────────
function Beat1({ t, c }: { t: number; c: Cut }): React.ReactElement {
  const op = beatOp(t, c.b1[0], c.b1[1], c.fade);
  const ty = beatRiseY(t, c.b1[0], c.fade);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: op,
        transform: `translateY(${ty}px)`,
      }}
    >
      <div
        style={{
          fontFamily: FONT_RECOLETA,
          fontWeight: 600,
          fontSize: cqi(15),
          lineHeight: 1.08,
          color: INK,
          textAlign: "center",
          padding: `0 ${cqi(9)}px`,
        }}
      >
        It&rsquo;s 2026.
      </div>
    </div>
  );
}

// ── Beat 2: question + pile ────────────────────────────────────────────────
function Beat2({ t, c }: { t: number; c: Cut }): React.ReactElement {
  const beatVisible = t >= c.b2[0] && t < c.b2[1];
  const op = beatOp(t, c.b2[0], c.b2[1], c.fade);
  const gatherStart = c.gatherAt;

  // Q-top animation
  const qFade = eout(progress(t, c.b2[0], c.qFadeDur));
  const qRise = eout(progress(t, c.qRiseAt, c.qRiseDur));
  const qScale = 1.15 - 0.15 * qRise;

  // Q-top resting: top=10cqi, center Y = top + height/2.
  // Estimated 3-line height at 7cqi/75.6px with line-height 1.16: 3 × 87.7 = 263 px.
  // Center at rest ≈ 108 + 131.5 = 239.5 px.
  const qRestCenterY = cqi(10) + 131.5;
  const qCenterTarget = H * 0.42; // 806.4 px
  const qOffY = (qCenterTarget - qRestCenterY) * (1 - qRise);

  const qOp = beatVisible ? qFade : 0;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: op,
      }}
    >
      {/* Q-top question */}
      <div
        style={{
          position: "absolute",
          top: cqi(10),
          left: cqi(8),
          right: cqi(8),
          fontFamily: FONT_RECOLETA,
          fontWeight: 600,
          fontSize: cqi(7),
          lineHeight: 1.16,
          textAlign: "center",
          color: INK,
          opacity: qOp,
          transformOrigin: "50% 50%",
          transform: `translateY(${qOffY}px) scale(${qScale})`,
        }}
      >
        So why are you hiring like it&rsquo;s{" "}
        <span style={{ color: ORANGE }}>1996</span>?
      </div>

      {/* Scraps */}
      {c.scraps.map((sc, i) => {
        const h = scrapHeight(sc.mark, sc.textLines);
        const cx = sc.left + sc.width / 2;
        const cy = sc.top + h / 2;

        let sx = 0,
          sy = 0,
          ss = 1,
          srot = 0,
          sop = 0;

        if (beatVisible) {
          const dp = progress(t, sc.tIn, c.scrapDrop);
          const de = eout(dp);
          const settle = eout(progress(t, sc.tIn, c.scrapSettle));
          sy = (1 - de) * -0.08 * H;
          srot = sc.rot * settle;
          sop = dp;

          if (t >= gatherStart) {
            const g = eout(progress(t, gatherStart, c.gatherDur));
            sx = (W / 2 - cx) * g;
            sy = (H / 2 - cy) * g + (1 - eout(dp)) * -0.08 * H * (1 - g);
            ss = 1 - 0.3 * g;
            srot = sc.rot * (1 - g);
            sop = 1 - g;
          }
        }

        return (
          <div
            key={i}
            style={{
              ...SCRAP_STYLE,
              left: sc.left,
              top: sc.top,
              width: sc.width,
              opacity: sop,
              transform: `translate(${sx}px, ${sy}px) rotate(${srot}deg) scale(${ss})`,
            }}
          >
            {sc.mark === "gmail" && <GmailMark />}
            {sc.mark === "calendar" && <CalendarMark />}
            {sc.mark === "excel" && <ExcelMark />}
            {sc.text}
          </div>
        );
      })}
    </div>
  );
}

// ── Beat 3: "Hire the right fit. / Effortlessly." ─────────────────────────
function Beat3({ t, c }: { t: number; c: Cut }): React.ReactElement {
  const op = beatOp(t, c.b3[0], c.b3[1], c.fade);
  const ty = beatRiseY(t, c.b3[0], c.fade);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: op,
        transform: `translateY(${ty}px)`,
      }}
    >
      <div
        style={{
          fontFamily: FONT_RECOLETA,
          fontWeight: 600,
          fontSize: cqi(12),
          lineHeight: 1.14,
          color: INK,
          textAlign: "center",
          padding: `0 ${cqi(9)}px`,
        }}
      >
        Hire the right fit.
        <br />
        <span style={{ color: ORANGE }}>Effortlessly.</span>
      </div>
    </div>
  );
}

// ── Beat 4: end card ───────────────────────────────────────────────────────
function Beat4({ t, c }: { t: number; c: Cut }): React.ReactElement {
  const beatVisible = t >= c.b4[0] && t < c.b4[1];
  const op = beatOp(t, c.b4[0], c.b4[1], c.fade);
  const ty = beatRiseY(t, c.b4[0], c.fade);

  // Lockup: soft fade in with a small rise.
  const lp = progress(t, c.lockupAt, c.lockupDur);
  const le = eout(lp);
  const lockupOp = beatVisible ? lp : 0;
  const lockupTy = (1 - le) * cqh(1.2);

  // URL: types out character by character, or fades in whole on the short cut.
  const URL_TEXT = "www.tezera.ai";
  const typed = c.urlTypeDur !== null;
  const chars = typed
    ? Math.round(URL_TEXT.length * clamp(progress(t, c.urlAt, c.urlTypeDur as number)))
    : URL_TEXT.length;
  const urlText = beatVisible ? URL_TEXT.slice(0, chars) : "";
  const urlOp = typed ? 1 : progress(t, c.urlAt, 0.5);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: WHITE,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: op,
        transform: `translateY(${ty}px)`,
      }}
    >
      {/* Lockup */}
      <div
        style={{
          opacity: lockupOp,
          transform: `translateY(${lockupTy}px)`,
        }}
      >
        <TezeraLockup />
      </div>

      {/* URL typed out */}
      <div
        style={{
          fontFamily: FONT_DM_SANS,
          fontWeight: 500,
          fontSize: cqi(4.4),
          letterSpacing: "0.06em",
          color: INK,
          marginTop: cqi(4),
          width: "16ch",
          textAlign: "center",
          minHeight: "1.4em",
          opacity: urlOp,
        }}
      >
        {urlText}
      </div>
    </div>
  );
}

// ── Root composition ───────────────────────────────────────────────────────
export function ScreenAdPileLight({ cut = CUT_24 }: { cut?: Cut }): React.ReactElement {
  const frame = useCurrentFrame();
  const t = frame / 30;

  const [handle] = React.useState(() => delayRender("fonts"));

  useEffect(() => {
    loadBrandFonts().then(() => continueRender(handle));
  }, [handle]);

  return (
    <AbsoluteFill style={{ background: GROUND, width: W, height: H, overflow: "hidden" }}>
      <Beat1 t={t} c={cut} />
      <Beat2 t={t} c={cut} />
      <Beat3 t={t} c={cut} />
      <Beat4 t={t} c={cut} />
    </AbsoluteFill>
  );
}
