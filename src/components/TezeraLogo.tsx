import React from "react";

interface TezeraLogoProps {
  size?: number;
  variant?: "light" | "dark" | "mono";
  /** For the mono variant: the solid fill color (defaults to currentColor). */
  color?: string;
}

/**
 * Tezera brand mark - two parallelogram layers.
 * Ported from frontend/src/components/ui/tezera-logo.tsx.
 * Light variant: iris gradient on light surfaces.
 * Dark variant: iris gradient on dark surfaces.
 */
export function TezeraLogo({ size = 40, variant = "light", color = "currentColor" }: TezeraLogoProps): React.ReactElement {
  // Mono - two solid parallelograms in one color (the black homepage mark).
  if (variant === "mono") {
    return (
      <svg width={size} height={size} viewBox="6.5 7 30 30" role="img" aria-label="Tezera logo">
        <g transform="matrix(1 0 -0.22 1 13.2 0)">
          <rect x="0" y="8.5" width="22" height="20" rx="4.2" fill={color} fillOpacity={0.5} />
        </g>
        <g transform="matrix(1 0 -0.22 1 17.8 0)">
          <rect x="0" y="15.5" width="22" height="20" rx="4.2" fill={color} fillOpacity={1} />
        </g>
      </svg>
    );
  }

  // Unique gradient id per variant to avoid SVG defs collision when
  // multiple instances render on the same page.
  const backId = `tezera-back-${variant}`;
  const frontId = `tezera-front-${variant}`;

  const backStops =
    variant === "dark"
      ? { a: "#d6f1ff", b: "#a9a2ff", c: "#6b5bf0" }
      : { a: "#bfe6f5", b: "#8c80ee", c: "#4f40e0" };

  const frontStops =
    variant === "dark"
      ? { a: "#6a5bf0", b: "#c287ef", c: "#ff88cf" }
      : { a: "#4a3ad8", b: "#b870e6", c: "#f060b8" };

  return (
    <svg
      width={size}
      height={size}
      viewBox="6.5 7 30 30"
      role="img"
      aria-label="Tezera logo"
    >
      <defs>
        <linearGradient id={backId} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
          <stop offset="0%" stopColor={backStops.a} />
          <stop offset="55%" stopColor={backStops.b} />
          <stop offset="100%" stopColor={backStops.c} />
        </linearGradient>
        <linearGradient id={frontId} x1="0.1" y1="1" x2="0.9" y2="0">
          <stop offset="0%" stopColor={frontStops.a} />
          <stop offset="55%" stopColor={frontStops.b} />
          <stop offset="100%" stopColor={frontStops.c} />
        </linearGradient>
      </defs>
      {/* Back parallelogram */}
      <g transform="matrix(1 0 -0.22 1 13.2 0)">
        <rect
          x="0"
          y="8.5"
          width="22"
          height="20"
          rx="4.2"
          fill={`url(#${backId})`}
          fillOpacity={0.72}
        />
      </g>
      {/* Front parallelogram */}
      <g transform="matrix(1 0 -0.22 1 17.8 0)">
        <rect
          x="0"
          y="15.5"
          width="22"
          height="20"
          rx="4.2"
          fill={`url(#${frontId})`}
          fillOpacity={0.88}
        />
      </g>
    </svg>
  );
}
