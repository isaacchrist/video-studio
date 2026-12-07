import React from "react";
import { Composition } from "remotion";
import { ScreenAdPileLight, CUT_12, CUT_24 } from "./ScreenAdPileLight";
import { IntroExplainer, TOTAL_FRAMES as INTRO_FRAMES } from "./IntroExplainer";
import { Ordered, ORDERED_FRAMES } from "./shorts/Ordered";
import { Explained, EXPLAINED_FRAMES } from "./shorts/Explained";
import { Touches, TOUCHES_FRAMES } from "./shorts/Touches";

const SHORT_SIZES = [
  ["Square", 1080, 1080],
  ["Portrait", 1080, 1350],
  ["Vertical", 1080, 1920],
] as const;
const SHORTS = [
  ["Ordered", Ordered, ORDERED_FRAMES],
  ["Explained", Explained, EXPLAINED_FRAMES],
  ["Touches", Touches, TOUCHES_FRAMES],
] as const;

/**
 * Empty stub. video-studio is a reusable TOOLKIT, not a per-demo project.
 *
 * To make a demo: the /demo-video skill scaffolds `src/scenes.ts` + a
 * `src/<Demo>.tsx` composition (templates live in the skill), and registers the
 * <Composition> here. After the final video is rendered and delivered, revert
 * this file back to the empty stub (Phase 7 cleanup) and keep only the toolkit.
 */
export function Root(): React.ReactElement {
  return (
    <>
      {SHORTS.flatMap(([id, component, frames]) =>
        SHORT_SIZES.map(([size, width, height]) => (
          <Composition key={id + size} id={id + size} component={component} durationInFrames={frames} fps={30} width={width} height={height} />
        )),
      )}
      <Composition id="IntroExplainer" component={IntroExplainer} durationInFrames={INTRO_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="IntroExplainerSquare" component={IntroExplainer} durationInFrames={INTRO_FRAMES} fps={30} width={1080} height={1080} />
      <Composition id="IntroExplainerVertical" component={IntroExplainer} durationInFrames={INTRO_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="IntroExplainerPortrait" component={IntroExplainer} durationInFrames={INTRO_FRAMES} fps={30} width={1080} height={1350} />
      <Composition
        id="ScreenAdPileLight"
        component={ScreenAdPileLight}
        defaultProps={{ cut: CUT_24 }}
        durationInFrames={720}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ScreenAdPileLight12"
        component={ScreenAdPileLight}
        defaultProps={{ cut: CUT_12 }}
        durationInFrames={360}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
}
