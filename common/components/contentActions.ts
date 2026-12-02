import type { ControlSize } from "../theme/Theme";

/** `"auto"` grows with the reveal; `"stable"` holds the room for the widest one. */
export type ContentActionsActionsWidth = "auto" | "stable";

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
   * the content beside it. `"stable"` keeps the row at the actions' resting
   * width plus the room the widest single reveal needs, so a title or a
   * description never changes its line count under the cursor — see
   * `docs/superpowers/specs/2026-12-02-content-actions-stable-actions-width-design.md`.
   * Defaults to "auto".
   */
  actionsWidth?: ContentActionsActionsWidth;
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
