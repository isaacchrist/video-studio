/**
 * Tezera Brand Tokens - Remotion
 *
 * Derived from:
 *   - context/design-system.md
 *   - frontend/src/lib/design-tokens.ts
 *   - frontend/src/app/globals.css (:root CSS variables)
 *
 * Production domain: www.tezera.ai
 */

// ─── Core Colors ──────────────────────────────────────────────────────────────

/** #0D0C23 - Primary Black. Buttons, active states, stepper dots. */
export const GRAY_900 = "#0D0C23";

/** #0A0920 - Slightly lighter dark. Hover state for primary buttons. */
export const GRAY_950 = "#0A0920";

/** #1D1D1D - Text Black. Headings, body text. */
export const GRAY_800 = "#1D1D1D";

/** #404040 - Secondary body text. */
export const GRAY_700 = "#404040";

/** #525252 */
export const GRAY_600 = "#525252";

/** #737373 - Muted text. */
export const GRAY_500 = "#737373";

/** #A3A3A3 - Caption text, helper text. */
export const GRAY_400 = "#A3A3A3";

/** #D4D4D4 */
export const GRAY_300 = "#D4D4D4";

/** #E5E5E5 - Dividers. */
export const GRAY_200 = "#E5E5E5";

/** #F5F5F5 - Hover states, skeleton loaders. */
export const GRAY_100 = "#F5F5F5";

/** #FAFAFA - Subtle backgrounds. */
export const GRAY_50 = "#FAFAFA";

// ─── Iris Accent Palette ──────────────────────────────────────────────────────

/** #FDFDFF */
export const IRIS_50 = "#FDFDFF";

/** #F8F8FF */
export const IRIS_100 = "#F8F8FF";

/** #F0F1FE - Highlighted card borders. */
export const IRIS_200 = "#F0F1FE";

/** #E6E7FF */
export const IRIS_300 = "#E6E7FF";

/** #D1D5FF - Focus rings. */
export const IRIS_400 = "#D1D5FF";

/** #B8BFFF */
export const IRIS_500 = "#B8BFFF";

/** #9CA4FF - Active/checked states. */
export const IRIS_600 = "#9CA4FF";

/** #7C85FF */
export const IRIS_700 = "#7C85FF";

/** #6366F1 - Text accent on light bg. */
export const IRIS_800 = "#6366F1";

/** #5A5FCF - Strong accent. */
export const IRIS_900 = "#5A5FCF";

/** #4338CA */
export const IRIS_950 = "#4338CA";

// ─── Teal Accent Palette ──────────────────────────────────────────────────────

export const ACCENT_50 = "#F0F9F7";
export const ACCENT_400 = "#5BB8A8";
export const ACCENT_500 = "#429E8F";
export const ACCENT_600 = "#357F73";

// ─── Warm Palette (public job pages + editorial accents) ─────────────────────

/** #FFF0E8 - marketing peach. */
export const WARM_PEACH = "#FFF0E8";

/** #FAF9F7 */
export const WARM_50 = "#FAF9F7";

/** #F8F6F2 */
export const WARM_100 = "#F8F6F2";

/** #F0EDE8 */
export const WARM_200 = "#F0EDE8";

export const WARM_TEXT_BODY = "#4A4540";
export const WARM_TEXT_SECONDARY = "#6B6560";
export const WARM_TEXT_MUTED = "#8B8680";

// ─── Semantic Text Colors ─────────────────────────────────────────────────────

export const TEXT_PRIMARY = GRAY_800;           // #1D1D1D
export const TEXT_SECONDARY = "rgba(29,29,29,0.8)";
export const TEXT_MUTED = "rgba(29,29,29,0.5)";
export const TEXT_CAPTION = GRAY_400;           // #A3A3A3

// ─── Surface Colors ───────────────────────────────────────────────────────────

export const SURFACE_BG = "#FFFFFF";
export const SURFACE_ELEVATED = "#FFFFFF";
export const CARD_BORDER = "rgba(0,0,0,0.1)";  // border-black/10

// ─── Typography ───────────────────────────────────────────────────────────────

export const FONT_DM_SANS = '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const FONT_INSTRUMENT_SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';
/** Recoleta - the marketing landing's display serif (hero headlines + wordmark). */
export const FONT_RECOLETA = '"Recoleta", Georgia, "Times New Roman", serif';

// ─── Editorial palette (marketing landing - used by the bookend cards) ────────
// Mirrors src/components/homepage/marketing/palette/palettes.ts (Editorial).

/** #FFFFFF - editorial hero ground (palettes.ts step 1). No cream. */
export const EDITORIAL_BG = "#FFFFFF";
/** #1D1D1D - headline ink. */
export const EDITORIAL_INK = "#1D1D1D";
/** rgba(29,29,29,0.7) - soft body ink. */
export const EDITORIAL_INK_SOFT = "rgba(29, 29, 29, 0.7)";
/** #DF592F - orange accent (hero accent word + chip eyebrow). */
export const EDITORIAL_ORANGE = "#DF592F";
/** Dark CTA pill on the cream surface. */
export const EDITORIAL_CTA_BG = "#0D0C23";

// ─── Border Radius ────────────────────────────────────────────────────────────

export const RADIUS_SM = 4;
export const RADIUS_MD = 8;
export const RADIUS_LG = 10;
export const RADIUS_XL = 16;
export const RADIUS_2XL = 24;   // cards
export const RADIUS_FULL = 9999;

// ─── Brand Identity ───────────────────────────────────────────────────────────

export const BRAND_NAME = "tezera";
export const PRODUCTION_DOMAIN = "www.tezera.ai";

// ─── Composition ─────────────────────────────────────────────────────────────

export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const VIDEO_FPS = 30;
