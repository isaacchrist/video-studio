/**
 * IntroFilm timeline - "Introduce Tezera" in the Onyx format:
 * 16:9 · music only · kinetic-typography interstitials carry the script,
 * staged product footage between them. See _local/intro-film-script.md.
 *
 * Beat windows come from the footage MAP (contact sheets over the takes):
 *   intro-builder.mp4 - 7.5–12.5 typing · 28–34.5 "how do you want to start"
 *                        44.5–49.5 drafting skeletons · 245–251 drafted job
 *   intro-board.mp4 - 7–17.5 board glide · 19–27.5 panel opens
 *                        33–45 screening evidence scroll
 *   intro-cockpit.mp4 - 2.5–11.5 questions + candidate context
 */

export const FPS = 30;

export type Ground = "cream" | "navy";

export interface CardScene {
  kind: "card";
  id: string;
  durationInFrames: number;
  ground: Ground;
  text: string;
  /** Bigger type for the opening claim. */
  hero?: boolean;
}

export interface StingScene {
  kind: "sting";
  id: string;
  durationInFrames: number;
  /** Show the closing tagline + domain under the mark. */
  outro?: boolean;
}

export interface FootageScene {
  kind: "footage";
  id: string;
  durationInFrames: number;
  src: string;
  fromSec: number;
  toSec: number;
  /** Slow push-in: scale start → end (full-bleed, origin center). */
  zoomFrom?: number;
  zoomTo?: number;
  /** Transform origin, e.g. "70% 40%" to drift toward the panel. */
  origin?: string;
}

export type Scene = CardScene | StingScene | FootageScene;

const s = (sec: number): number => Math.round(sec * FPS);

export const SCENES: Scene[] = [
  { kind: "card", id: "title", durationInFrames: s(3.4), ground: "cream", hero: true, text: "Hiring, without the grind." },
  { kind: "sting", id: "sting", durationInFrames: s(3.6) },

  { kind: "card", id: "int-build", durationInFrames: s(3.2), ground: "navy", text: "Describe the role. Tezera builds it." },
  { kind: "footage", id: "f-type", durationInFrames: s(3.4), src: "intro-builder.mp4", fromSec: 7.6, toSec: 12.4, zoomFrom: 1.05, zoomTo: 1.1, origin: "32% 45%" },
  { kind: "footage", id: "f-options", durationInFrames: s(4.4), src: "intro-builder.mp4", fromSec: 28, toSec: 34.6, zoomFrom: 1.04, zoomTo: 1.09, origin: "62% 30%" },
  { kind: "footage", id: "f-drafting", durationInFrames: s(2.4), src: "intro-builder.mp4", fromSec: 44.6, toSec: 49.4, zoomFrom: 1.04, zoomTo: 1.07, origin: "60% 25%" },
  { kind: "footage", id: "f-payoff", durationInFrames: s(4.6), src: "intro-builder.mp4", fromSec: 245.2, toSec: 251, zoomFrom: 1.02, zoomTo: 1.1, origin: "58% 35%" },

  { kind: "card", id: "int-read", durationInFrames: s(3.2), ground: "cream", text: "Every application, already read." },
  { kind: "footage", id: "f-board", durationInFrames: s(6), src: "intro-board.mp4", fromSec: 7, toSec: 17.6, zoomFrom: 1.03, zoomTo: 1.08, origin: "50% 45%" },
  { kind: "footage", id: "f-panel", durationInFrames: s(6), src: "intro-board.mp4", fromSec: 23.5, toSec: 31.6, zoomFrom: 1.03, zoomTo: 1.09, origin: "78% 40%" },

  { kind: "card", id: "int-score", durationInFrames: s(3.2), ground: "navy", text: "Every score, explained." },
  { kind: "footage", id: "f-evidence", durationInFrames: s(7), src: "intro-board.mp4", fromSec: 33, toSec: 45, zoomFrom: 1.05, zoomTo: 1.12, origin: "76% 45%" },

  { kind: "card", id: "int-notes", durationInFrames: s(3.8), ground: "cream", text: "You ask the questions. Tezera takes the notes." },
  { kind: "footage", id: "f-cockpit", durationInFrames: s(6.4), src: "intro-cockpit.mp4", fromSec: 2.6, toSec: 11.4, zoomFrom: 1.03, zoomTo: 1.09, origin: "42% 40%" },

  { kind: "card", id: "claim", durationInFrames: s(4), ground: "navy", text: "All that's left is the judgment call." },
  { kind: "sting", id: "outro", durationInFrames: s(7), outro: true },
];

export const OFFSETS: number[] = (() => {
  const o: number[] = [];
  let acc = 0;
  for (const sc of SCENES) {
    o.push(acc);
    acc += sc.durationInFrames;
  }
  return o;
})();

export const TOTAL_FRAMES = SCENES.reduce((acc, sc) => acc + sc.durationInFrames, 0);

export function playbackRate(sc: FootageScene): number {
  return (sc.toSec - sc.fromSec) / (sc.durationInFrames / FPS);
}
