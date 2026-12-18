/**
 * The shared chip painter: one rounded rect, fill, 1 px hairline border and
 * centred text, so every canvas label in the kit speaks with the same voice.
 * The only canvas-touching file in the module; jsdom answers getContext with
 * null, so its correctness is proven by the live-probe protocol, not unit tests.
 */
import type { PlacedLabel } from "./placement";
import type { LabelPanelPalette } from "./palette";

// ctx.roundRect where the browser has it; arcTo corners everywhere else.
const panelPath = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 5) => {
  ctx.beginPath();
  const roundable = ctx as CanvasRenderingContext2D & { roundRect?: (x: number, y: number, w: number, h: number, r: number) => void };
  if (typeof roundable.roundRect === "function") { roundable.roundRect(x, y, w, h, r); return; }
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
};

export function paintLabelPanel(
  ctx: CanvasRenderingContext2D,
  placed: PlacedLabel,
  panel: LabelPanelPalette,
  style: { font: string; padX?: number },
): void {
  ctx.font = style.font;
  ctx.textBaseline = "middle";
  panelPath(ctx, placed.x, placed.y, placed.width, placed.height);
  ctx.fillStyle = panel.fill; ctx.fill();
  ctx.strokeStyle = panel.border; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = panel.text;
  ctx.fillText(placed.text, placed.x + (style.padX ?? 6), placed.y + placed.height / 2);
  ctx.textBaseline = "alphabetic";
}
