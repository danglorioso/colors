import { clipToSrgb, inSrgb, toOKLCH } from "./convert";
import { oklchDistance, rgbDistance } from "./distance";
import { tailwindColors } from "./tailwind";
import type { MatchResult } from "../types";

// About a third of Tailwind's colors are more vivid than sRGB allows. Their hex
// codes are clipped versions, so an sRGB input has to be measured against those:
// otherwise #fdc700, the hex for yellow-400, scores as a mediocre match for it.
const palette = Object.entries(tailwindColors).map(([name, color]) => ({
  name,
  color,
  srgb: inSrgb(color) ? color : clipToSrgb(color),
}));

export function findClosest(input: string, limit = 3, metric = oklchDistance): MatchResult[] {
  // Convert input color to OKLCH
  const target = toOKLCH(input);
  const useSrgb = inSrgb(target);

  // Compute distances to all Tailwind colors and sort by distance
  return palette
    .map(({ name, color, srgb }) => ({
      name,
      color,
      distance: metric(target, useSrgb ? srgb : color),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}

/** The match the naive RGB formula would pick, for comparison. */
export function findClosestRgb(input: string): MatchResult {
  return findClosest(input, 1, rgbDistance)[0];
}
