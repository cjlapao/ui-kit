/**
 * Pure label placement for canvas-painted components (the shared playbook from
 * `docs/superpowers/specs/2026-12-11-canvas-label-playbook-design.md`). No DOM,
 * no canvas, no React: every function here is a table an adopter's test can
 * assert against; jsdom answers `getContext` with null, so the canvas code in
 * `paint.ts` is verified by the live-probe protocol instead.
 *
 * Callers hand screen-space entries in priority order (selected/focused/hovered
 * first). Each ordinary label tries the four corners around its anchor and drops
 * only when every one is taken by another chip, a keep-out anchor, the viewport
 * edge or the cap; a priority label steps to a free corner but never drops — and
 * never leaves the canvas either, clamped back inside when no corner fits.
 */

export interface LabelEntry {
  id: string;
  /** Anchor centre in screen px. */
  x: number;
  y: number;
  text: string;
  /** Selected/focused/hovered labels never drop. */
  priority?: boolean;
  /** Corner offset from the anchor centre; must clear the anchor's keep-out. */
  pad?: number;
}

/** A painted anchor (node dot, hub ring) that a chip must not smother. */
export interface KeepOut {
  x: number;
  y: number;
  /** Half-side of the keep-out square; the default clears a 4 px dot plus gutter. */
  radius?: number;
}

export interface LabelOptions {
  /** Viewport in screen px. */
  width: number;
  height: number;
  /** Cap for the text itself; the panel adds its padding on top. */
  maxWidth: number;
  measure: (text: string) => number;
  /** Placed-label cap; the documented limit is 160. */
  max?: number;
  /** Default corner offset; an entry may raise it for fat anchors. */
  pad?: number;
  /** Collision inflation around every chip. */
  gutter?: number;
  /** How far a chip may lean outside the viewport. */
  margin?: number;
  /** Text inset inside the chip; the painter uses the same value. */
  padX?: number;
  /** Chip height; the default is 12 px font plus 3 px padding above and below. */
  labelHeight?: number;
  /** Preferred side; other sides remain available when a collision occurs. */
  preferredPosition?: "top" | "right" | "left";
  keepOuts?: readonly KeepOut[];
}

export interface PlacedLabel {
  id: string;
  text: string;
  truncated: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 12 px font with 3 px of panel padding above and below. */
export const LABEL_PANEL_HEIGHT = 18;
// The 12 px gap clears the 4 px dot and leaves each corner far enough from its
// neighbours that a guttered candidate never clips a panel placed diagonally.
// An anchor must never block its own corners: gap − gutter (9) > keep-out (7).
const PAD_X = 6, PAD = 12, GUTTER = 3, MARGIN = 8, KEEP_OUT = 7;

interface Geometry { padX: number; pad: number; gutter: number; margin: number; height: number }
const geometryOf = (options: LabelOptions): Geometry => ({
  padX: options.padX ?? PAD_X,
  pad: options.pad ?? PAD,
  gutter: options.gutter ?? GUTTER,
  margin: options.margin ?? MARGIN,
  height: options.labelHeight ?? LABEL_PANEL_HEIGHT,
});

interface Box { x: number; y: number; width: number; height: number }

const intersects = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const measureOf = (measure: (text: string) => number, text: string) => {
  const width = measure(text);
  // A broken context measuring NaN or Infinity still places predictable boxes.
  return width > 0 && width < Infinity ? width : 0;
};

/** The longest prefix whose `prefix…` still fits; one character always survives. */
export function ellipsizeLabel(text: string, maxWidth: number, measure: (text: string) => number): { text: string; truncated: boolean } {
  if (measureOf(measure, text) <= maxWidth) return { text, truncated: false };
  const chars = Array.from(text);
  let low = 1, high = chars.length, best = 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (measureOf(measure, `${chars.slice(0, mid).join("")}…`) <= maxWidth) { best = mid; low = mid + 1; } else high = mid - 1;
  }
  return { text: `${chars.slice(0, best).join("")}…`, truncated: true };
}

/** Graduated chip width: zooming in reveals the text the cap ellipsized away. */
export function labelMaxWidth(zoom: number): number {
  return Math.round(Math.min(240, Math.max(72, 40 + 130 * zoom)));
}

/** Candidate panel boxes around the anchor, in preference order: right, above, left, below. */
function corners(x: number, y: number, width: number, height: number, pad: number): Box[] {
  return [
    { x: x + pad, y: y - height / 2, width, height },
    { x: x - width / 2, y: y - pad - height, width, height },
    { x: x - pad - width, y: y - height / 2, width, height },
    { x: x - width / 2, y: y + pad, width, height },
  ];
}

export function placeLabels(labels: readonly LabelEntry[], options: LabelOptions): PlacedLabel[] {
  const { width, height, maxWidth, measure } = options;
  const geometry = geometryOf(options);
  const max = options.max ?? 160;
  const keepOuts = options.keepOuts;
  const placed: PlacedLabel[] = [];
  const visible = (box: Box) =>
    box.x >= -geometry.margin && box.y >= -geometry.margin &&
    box.x + box.width <= width + geometry.margin && box.y + box.height <= height + geometry.margin;
  const inflated = (box: Box): Box => ({
    x: box.x - geometry.gutter, y: box.y - geometry.gutter,
    width: box.width + geometry.gutter * 2, height: box.height + geometry.gutter * 2,
  });
  const smothersAnAnchor = (box: Box) => {
    if (!keepOuts) return false;
    const padded = inflated(box);
    return keepOuts.some(anchor => {
      const radius = anchor.radius ?? KEEP_OUT;
      return intersects(padded, { x: anchor.x - radius, y: anchor.y - radius, width: radius * 2, height: radius * 2 });
    });
  };
  const clear = (box: Box) => !placed.some(label => intersects(inflated(box), label)) && !smothersAnAnchor(box);
  // The last resort for a priority entry: a box clamped back onto the canvas beats
  // a chip nobody can see — which is how a corner cluster lost its name once.
  const clampInside = (box: Box): Box => ({
    ...box,
    x: Math.min(Math.max(box.x, geometry.margin), width - geometry.margin - box.width),
    y: Math.min(Math.max(box.y, geometry.margin), height - geometry.margin - box.height),
  });
  for (const label of labels) {
    if (placed.length >= max) break;
    const shown = ellipsizeLabel(label.text, maxWidth, measure);
    const panel = { width: measureOf(measure, shown.text) + geometry.padX * 2, height: geometry.height };
    const candidates = corners(label.x, label.y, panel.width, panel.height, label.pad ?? geometry.pad);
    const preferred = options.preferredPosition === "top" ? 1 : options.preferredPosition === "left" ? 2 : 0;
    if (preferred) candidates.unshift(...candidates.splice(preferred, 1));
    const box = label.priority
      ? candidates.find(candidate => visible(candidate) && !smothersAnAnchor(candidate))
        ?? candidates.find(candidate => visible(candidate))
        ?? clampInside(candidates[0])
      : candidates.find(candidate => visible(candidate) && clear(candidate));
    if (box) placed.push({ id: label.id, text: shown.text, truncated: shown.truncated, ...box });
  }
  return placed;
}
