import React from "react";
import { Composition, staticFile } from "remotion";
import { StoryShort, StoryProps, Timeline, Tracks, FPS } from "./StoryShort";

/** Pick the story with --props '{"name":"<name>"}'. Reads public/story/<name>/timeline.json. */
export function StoryRoot(): React.ReactElement {
  return (
    <Composition
      id="StoryShort"
      component={StoryShort}
      fps={FPS}
      width={1080}
      height={1920}
      durationInFrames={FPS * 10}
      defaultProps={{ name: "pilot" } as StoryProps}
      calculateMetadata={async ({ props }) => {
        const timeline: Timeline = await (await fetch(staticFile(`story/${props.name}/timeline.json`))).json();
        const tracks: Tracks = {};
        for (const sh of timeline.shots) {
          if (!(sh.overlays ?? []).length) continue;
          const r = await fetch(staticFile(`story/${props.name}/shots/${sh.id}.track.json`));
          if (r.ok) tracks[sh.id] = await r.json();
        }
        return { durationInFrames: timeline.durationInFrames, props: { ...props, timeline, tracks } };
      }}
    />
  );
}
