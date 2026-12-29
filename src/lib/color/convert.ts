import { parse, oklch, rgb } from "culori";
import type { OKLCH } from "../types";

/**
 * Converts ANY CSS color (hex, rgb, hsl, lab, etc)
 * into OKLCH using culori.
 */
export function toOKLCH(input: string): OKLCH {
  const parsed = parse(input);
  if (!parsed) {
    throw new Error("Invalid color format");
  }

  const c = oklch(parsed);
  if (!c) {
    throw new Error("Cannot convert to OKLCH");
  }

  return {
    l: c.l,
    c: c.c,
    h: c.h ?? 0 // Grayscale colors have no hue
  };
}

/**
 * Converts ANY CSS color (hex, rgb, hsl, lab, etc)
 * into OKLCH string using culori.
 */
export function toOKLCHString(input: string): string {
  const parsed = parse(input);
  if (!parsed) {
    throw new Error("Invalid color format");
  }

  const c = oklch(parsed);
  if (!c) {
    throw new Error("Cannot convert to OKLCH");
  }

  return `oklch(${c.l * 100}% ${c.c} ${c.h ?? 0})`;
}

/**
 * Converts OKLCH to sRGB channels (0–255), clipping colors a standard
 * screen cannot show.
 */
export function toRGB(color: OKLCH): [number, number, number] {
  const { r, g, b } = rgb({ mode: "oklch", ...color });
  const channel = (v: number) => Math.min(1, Math.max(0, v)) * 255;
  return [channel(r), channel(g), channel(b)];
}

/** Whether a color fits in sRGB, the range that hex and rgb() can express. */
export function inSrgb(color: OKLCH): boolean {
  const { r, g, b } = rgb({ mode: "oklch", ...color });
  return [r, g, b].every((v) => v > -0.001 && v < 1.001);
}

/** The color as an sRGB screen shows it, or as its hex code records it. */
export function clipToSrgb(color: OKLCH): OKLCH {
  const [r, g, b] = toRGB(color);
  const { l, c, h } = oklch({ mode: "rgb", r: r / 255, g: g / 255, b: b / 255 });
  return { l, c, h: h ?? 0 };
}
