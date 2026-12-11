/**
 * The chip palette every canvas label uses, decided by arithmetic on colors —
 * no DOM, no canvas. Panels follow the surface they sit on, like the DOM
 * controls' `bg-white/90 … dark:bg-neutral-900/90` idiom: a light surface gets
 * the light chip, a dark one the dark chip. The renderer paints these strings;
 * deciding them is plain maths an adopter's test can assert against.
 *
 * parseColor knows every shape a browser hands back from getComputedStyle:
 * rgb()/rgba() in both notations, #hex, color(srgb …) and — the one that bit
 * twice, once in the palette and once in the surface walk — Tailwind v4's
 * oklch()/oklab() theme tokens, which Chrome reports in the specified form.
 */

export interface LabelPanelPalette { fill: string; border: string; text: string }

/** 0–255 sRGB channels plus a 0–1 alpha. */
export type Rgba = [number, number, number, number];

const clamp255 = (v: number) => Math.round(Math.min(255, Math.max(0, v)));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * One component token of a color grammar: `none` is zero, `50%` is half of the
 * grammar's `percentFull` span, a bare number carries the grammar's own `unit`
 * (1 for rgb bytes and oklab axes, 255 for color(srgb)'s 0–1 channels).
 */
const channel = (token: string, percentFull: number, unit = 1): number =>
  token === "none" ? 0 : token.endsWith("%") ? (parseFloat(token) / 100) * percentFull : parseFloat(token) * unit;

const alphaOf = (token: string | undefined): number => {
  if (token === undefined) return 1;
  if (token === "none") return 0;
  const a = token.endsWith("%") ? parseFloat(token) / 100 : parseFloat(token);
  return Number.isFinite(a) ? clamp01(a) : 1;
};

/** D65 oklab → linear sRGB → gamma-encoded 0–255, the Chrome-canonical path for Tailwind v4. */
const oklabToRgb = (L: number, A: number, B: number): [number, number, number] => {
  const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
  const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
  const s_ = L - 0.0894841775 * A - 1.2914855480 * B;
  const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  const gamma = (v: number) => clamp255((v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055) * 255);
  return [
    gamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    gamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    gamma(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
  ];
};

/** The computed color in sRGB bytes and alpha, or null when the notation is unknown. */
export function parseColor(value: string): Rgba | null {
  const text = value.trim();
  if (!text) return null;
  if (text === "transparent") return [0, 0, 0, 0];
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text);
  if (hex) {
    const digits = hex[1];
    const wide = digits.length === 6 || digits.length === 8;
    const at = (i: number) => (wide ? parseInt(digits.slice(i * 2, i * 2 + 2), 16) : parseInt(digits[i] + digits[i], 16));
    const alpha = digits.length === 4 || digits.length === 8 ? at(3) / 255 : 1;
    return [at(0), at(1), at(2), alpha];
  }
  // oklch(L C H [/ A]) — Tailwind v4's entire palette is oklch tokens, so this is
  // the form getComputedStyle answers with for every bg-neutral-* under dark:.
  const oklch = /^oklch\(([^)]*)\)$/i.exec(text);
  if (oklch) {
    const parts = oklch[1].split(/[\s/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const L = channel(parts[0], 1), C = channel(parts[1], 1), H = channel(parts[2], 360);
    if (![L, C, H].every(Number.isFinite)) return null;
    const h = (H * Math.PI) / 180;
    return [...oklabToRgb(clamp01(L), C * Math.cos(h), C * Math.sin(h)), alphaOf(parts[3])];
  }
  const oklab = /^oklab\(([^)]*)\)$/i.exec(text);
  if (oklab) {
    const parts = oklab[1].split(/[\s/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const [L, A, B] = [0, 1, 2].map(i => channel(parts[i], 1));
    if (![L, A, B].every(Number.isFinite)) return null;
    return [...oklabToRgb(clamp01(L), A, B), alphaOf(parts[3])];
  }
  // Chrome answers color(srgb …) specifications with 0–1 channels.
  const srgb = /^color\(\s*srgb\s+([^)]*)\)$/i.exec(text);
  if (srgb) {
    const parts = srgb[1].split(/[\s/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const [r, g, b] = [0, 1, 2].map(i => channel(parts[i], 255, 255));
    if (![r, g, b].every(Number.isFinite)) return null;
    return [clamp255(r), clamp255(g), clamp255(b), alphaOf(parts[3])];
  }
  const rgb = /^rgba?\(([^)]*)\)$/i.exec(text);
  if (rgb) {
    const parts = rgb[1].split(/[,/\s]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const [r, g, b] = [0, 1, 2].map(i => channel(parts[i], 255));
    if (![r, g, b].every(Number.isFinite)) return null;
    return [clamp255(r), clamp255(g), clamp255(b), alphaOf(parts[3])];
  }
  return null;
}

const luminance = (rgb: [number, number, number]) => (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
const bytesOf = (value: string): [number, number, number] | null => {
  const color = parseColor(value);
  return color ? [color[0], color[1], color[2]] : null;
};
const panels = new Map<string, LabelPanelPalette>();

/**
 * Pick the panel colors from the effective background behind the canvas and the
 * theme-aware text color. Body text is often a mid-grey that reads on the page
 * but not on a chip of its own side, so it falls back to the neutral-100 /
 * neutral-700 the DOM chips use. An unparseable background is treated as light.
 */
export function labelPalette(background: string, text: string): LabelPanelPalette {
  const key = `${background}|${text}`;
  const cached = panels.get(key);
  if (cached) return cached;
  const dark = ((rgb) => !!rgb && luminance(rgb) < .5)(bytesOf(background));
  const brightText = ((rgb) => !rgb || luminance(rgb) >= .5)(bytesOf(text));
  // The dark chip is neutral-950 under the neutral-900 the surfaces themselves use, so
  // it reads as a chip and not as a smudge of the card; the light side mirrors it.
  const panel = dark
    ? { fill: "rgba(10,10,10,.95)", border: "rgba(255,255,255,.20)", text: brightText ? text : "#f5f5f5" }
    : { fill: "rgba(255,255,255,.95)", border: "rgba(0,0,0,.14)", text: brightText ? "#404040" : text };
  if (panels.size > 32) panels.clear();
  panels.set(key, panel);
  return panel;
}
