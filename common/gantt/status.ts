/**
 * Gantt status vocabulary — derived, never stored.
 *
 * `GanttTask` carries no status field: completion is the single truth
 * `progress` already carries, and the chart's bars read it that way (undone
 * track + done overlay). Anything that needs a status label — the mobile
 * list's pills, a host drawing its own chips — derives it from that same
 * source instead of forking a second one. `task.badge`/`badgeColor` remain
 * the explicit override channel: a host that knows better than `progress`
 * says so there.
 */

import type { GanttTask } from "./types";

/** Ladder order: the lifecycle every task walks, plus the milestone kind. */
export const GANTT_STATUSES = ["not-started", "running", "finished", "milestone"] as const;

export type GanttStatus = (typeof GANTT_STATUSES)[number];

/**
 * Which rung a task is on: the milestone type wins; `progress >= 1` is
 * finished; any part done is running; nothing done is not-started.
 * `progress` omitted means 0 — the same reading the bars use when they
 * draw an empty track.
 */
export function deriveGanttStatus(task: GanttTask): GanttStatus {
  if (task.type === "milestone") return "milestone";
  const p = task.progress ?? 0;
  if (p >= 1) return "finished";
  if (p > 0) return "running";
  return "not-started";
}
