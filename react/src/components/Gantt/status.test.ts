/**
 * Status vocabulary (common/gantt/status.ts) + the relative-day label
 * (common/gantt/time.ts) — the shared source behind the Gantt mobile
 * list's pills and time sentences. Framework-agnostic by contract: this
 * file imports from `common/` only.
 */

import { describe, it, expect } from "vitest";
import { GANTT_STATUSES, deriveGanttStatus } from "../../../../common/gantt/status";
import type { GanttStatus } from "../../../../common/gantt/status";
import { formatRelativeDay } from "../../../../common/gantt/time";
import type { GanttTask } from "../../../../common/gantt/types";

const task = (over: Partial<GanttTask> = {}): GanttTask => ({
  id: "t",
  name: "t",
  start: "2026-08-30T09:00:00Z",
  end: "2026-08-30T17:00:00Z",
  ...over,
});

describe("GANTT_STATUSES", () => {
  it("is the lifecycle ladder in walking order", () => {
    expect(GANTT_STATUSES).toEqual(["not-started", "running", "finished", "milestone"]);
  });

  it("types exactly the vocabulary", () => {
    const all: GanttStatus[] = [...GANTT_STATUSES];
    expect(all).toHaveLength(GANTT_STATUSES.length);
  });
});

describe("deriveGanttStatus", () => {
  it("is not-started when nothing is done", () => {
    expect(deriveGanttStatus(task())).toBe("not-started");
    expect(deriveGanttStatus(task({ progress: 0 }))).toBe("not-started");
  });

  it("is running when any part is done", () => {
    expect(deriveGanttStatus(task({ progress: 0.001 }))).toBe("running");
    expect(deriveGanttStatus(task({ progress: 0.4 }))).toBe("running");
    expect(deriveGanttStatus(task({ progress: 0.999 }))).toBe("running");
  });

  it("is finished at (or past) full progress", () => {
    expect(deriveGanttStatus(task({ progress: 1 }))).toBe("finished");
    expect(deriveGanttStatus(task({ progress: 1.2 }))).toBe("finished");
  });

  it("is the milestone kind whatever the progress", () => {
    expect(deriveGanttStatus(task({ type: "milestone" }))).toBe("milestone");
    expect(deriveGanttStatus(task({ type: "milestone", progress: 0.5 }))).toBe("milestone");
    expect(deriveGanttStatus(task({ type: "milestone", progress: 1 }))).toBe("milestone");
  });

  it("reads project/task types through the progress ladder", () => {
    expect(deriveGanttStatus(task({ type: "project", progress: 0.5 }))).toBe("running");
    expect(deriveGanttStatus(task({ type: "project", progress: 1 }))).toBe("finished");
    expect(deriveGanttStatus(task({ type: "task", progress: 0 }))).toBe("not-started");
  });
});

describe("formatRelativeDay", () => {
  // Local calendar times — the helper compares local day buckets, so the
  // fixtures must not depend on the runner's timezone.
  const ref = new Date(2026, 7, 30, 12, 0).getTime();

  it("names the three near-days", () => {
    expect(formatRelativeDay(new Date(2026, 7, 30, 4, 30).getTime(), ref, "en")).toBe("today");
    expect(formatRelativeDay(new Date(2026, 7, 29, 23, 59).getTime(), ref, "en")).toBe("yesterday");
    expect(formatRelativeDay(new Date(2026, 7, 31, 0, 1).getTime(), ref, "en")).toBe("tomorrow");
  });

  it("counts whole calendar days, not 24-hour spans", () => {
    // 23:00 the day before vs 01:00 on the reference day are one day apart.
    expect(
      formatRelativeDay(new Date(2026, 7, 29, 23, 0).getTime(), new Date(2026, 7, 30, 1, 0).getTime(), "en"),
    ).toBe("yesterday");
    expect(formatRelativeDay(new Date(2026, 8, 4, 0, 0).getTime(), ref, "en")).toMatch(/in 5 days/);
  });

  it("localizes with the locale", () => {
    expect(formatRelativeDay(ref, ref, "es")).toBe("hoy");
    expect(formatRelativeDay(new Date(2026, 7, 29, 12, 0).getTime(), ref, "fr")).toBe("hier");
  });
});
