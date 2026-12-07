import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

let fontsLoaded = false;

export async function loadBrandFonts(): Promise<void> {
  if (fontsLoaded) return;

  await Promise.all([
    loadFont({ family: "DM Sans", url: staticFile("fonts/DMSans-Regular.ttf"), weight: "400", style: "normal" }),
    loadFont({ family: "DM Sans", url: staticFile("fonts/DMSans-Medium.ttf"), weight: "500", style: "normal" }),
    loadFont({ family: "DM Sans", url: staticFile("fonts/DMSans-SemiBold.ttf"), weight: "600", style: "normal" }),
    loadFont({ family: "Recoleta", url: staticFile("fonts/Recoleta-Medium.woff2"), weight: "500", style: "normal" }),
    loadFont({ family: "Recoleta", url: staticFile("fonts/Recoleta-SemiBold.woff2"), weight: "600", style: "normal" }),
  ]);

  fontsLoaded = true;
}
