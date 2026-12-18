import type { ControlSize } from "../theme/Theme";

/** `"auto"` grows with the reveal; `"stable"` holds the room for the widest one. */
export type ContentActionsActionsWidth = "auto" | "stable";

/**
 * The room a `stable` row reserves is the widest single reveal it measured, times
 * `1 + reserveMargin / 100`. Ten percent is the default: enough that a label which
 * turns out a hair wider than it measured — a font swapping in after the first
 * reading, a zoom, a locale — still opens inside the pinned box, small enough that
 * nobody reads the extra space as anything but the room.
 */
export const CONTENT_ACTIONS_RESERVE_MARGIN_DEFAULT = 10;

/**
 * The ceiling `reserveMargin` is clamped to. Doubling one label's room is already
 * a row that reads as empty on purpose, so a value above this is treated as one
 * of the two mistakes it can be: a typo, or a caller asking the wrong question.
 */
export const CONTENT_ACTIONS_RESERVE_MARGIN_MAX = 100;

export interface ContentActionsLayoutProps {
  /** Space between regions and between actions. Defaults to md. */
  gap?: ControlSize;
  /** Vertical alignment of the two regions. Defaults to start. */
  align?: "start" | "center" | "end";
  contentClassName?: string;
  actionsClassName?: string;
  /**
   * How the actions row holds its width while an action reveals more of itself.
   * `"auto"` lets the row grow with the reveal, which takes that width out of
   * the content beside it. `"stable"` pins the row at the actions' resting
   * widths plus the room a single reveal needs — the widest of them, because
   * only one label is ever out — so a title or a description never changes its
   * line count under the cursor: see
   * `docs/superpowers/specs/2026-12-02-content-actions-stable-actions-width-design.md`.
   * The actions are then packed against the trailing edge of that box, so the
   * room sits ahead of the cluster and a reveal grows into space that is already
   * there. What it costs is one label's worth of empty row at rest, and one
   * label out at a time: arriving at a second closes the first.
   * Defaults to "auto".
   */
  actionsWidth?: ContentActionsActionsWidth;
  /**
   * Percentage of headroom on the room a `stable` row reserves: `reserveMargin={25}`
   * parks 25% more than the widest reveal measured, and `0` parks exactly that much.
   * The room is measured once and then trusted for the life of the row, and a room
   * that turns out too small is not a quiet failure — the label has left it, and a
   * row packed `safe flex-end` answers overflow by moving the whole cluster. The
   * margin is what makes the room generous before that can happen. It never
   * stretches a reveal: the label still grows to its own measured width, so the
   * extra only ever sits empty ahead of the cluster at rest. Clamped to
   * 0–`CONTENT_ACTIONS_RESERVE_MARGIN_MAX`; only `actionsWidth="stable"` reads it.
   * Defaults to 10.
   */
  reserveMargin?: number;
}

export const CONTENT_ACTIONS_GAPS: Record<ControlSize, string> = {
  xs: "gap-1",
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4",
  xl: "gap-6",
};
export const CONTENT_ACTIONS_ALIGN = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
} as const;
