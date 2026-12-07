import React from "react";
import { Composition } from "remotion";
import { FounderIntro, TOTAL } from "./FounderIntro";

export function FounderRoot(): React.ReactElement {
  return <Composition id="FounderIntro" component={FounderIntro} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />;
}
