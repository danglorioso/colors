import type { OKLCH } from "../types";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function oklchCss({ l, c, h }: OKLCH): string {
  return `oklch(${l * 100}% ${c} ${h})`;
}

/** Above this lightness, dark text has better contrast than white text. */
const INK_FLIP = 0.57;

export function isLight(color: OKLCH): boolean {
  return color.l >= INK_FLIP;
}

// How each blurred blob departs from the input color.
const BLOBS = [
  { hue: 48, light: 0.1 },
  { hue: -52, light: -0.04 },
  { hue: -95, light: 0.12 },
  { hue: -18, light: 0.06 },
];

/**
 * Builds the CSS variables for the full-screen background.
 *
 * Every color stays on the same side of INK_FLIP as the input, so one text
 * color is readable across the whole composition. Blob positions follow the
 * hue and lightness, so each color gets its own arrangement.
 */
export function sceneStyle(color: OKLCH): string {
  const light = isLight(color);
  const [min, max] = light ? [0.64, 0.94] : [0.2, 0.5];
  // Tinted neutrals get a chroma boost; true grays stay gray.
  const chroma = color.c < 0.005 ? 0 : clamp(color.c, 0.09, 0.2);

  const vars = [`--field: ${oklchCss(color)}`];

  BLOBS.forEach((blob, i) => {
    const l = clamp(color.l + blob.light, min, max);
    const h = (color.h + blob.hue + 360) % 360;
    const angle = ((color.h + i * 90 + color.l * 120) * Math.PI) / 180;
    vars.push(
      `--blob-${i}: ${oklchCss({ l, c: chroma, h })}`,
      `--x-${i}: ${(Math.cos(angle) * 34).toFixed(1)}vw`,
      `--y-${i}: ${(Math.sin(angle) * 34).toFixed(1)}vh`,
    );
  });

  return vars.join("; ");
}
