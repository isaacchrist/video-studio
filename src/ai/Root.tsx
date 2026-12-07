import React from "react";
import { Composition } from "remotion";
import { AiTool, TOTAL } from "./AiTool";

export function AiRoot(): React.ReactElement {
  return <Composition id="AiTool" component={AiTool} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />;
}
