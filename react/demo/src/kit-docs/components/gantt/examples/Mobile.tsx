import { Gantt, type GanttLane, type GanttTask } from "@cjlapao/ui-kit";

const TODAY = new Date(2026, 7, 30, 12, 0);

const day = (offset: number, hour = 9): Date => {
  const d = new Date(2026, 7, 30 + offset, hour, 0);
  return d;
};

const TASKS: GanttTask[] = [
  { id: "onboarding", name: "Polish onboarding", start: day(0, 4), end: day(0, 16), progress: 0.4, lane: "design" },
  { id: "copy", name: "Write launch copy", start: day(1), end: day(2, 17), lane: "design" },
  { id: "contrast", name: "Audit contrast", start: day(-1, 5), end: day(0, 5), progress: 1, lane: "launch" },
  { id: "beta", name: "Beta cut", start: day(0, 15), end: day(0, 15), type: "milestone", lane: "launch" },
  { id: "drills", name: "Rollback drills", start: day(3), end: day(5, 18), lane: "ops" },
  { id: "runbook", name: "On-call runbook", start: day(-2), end: day(-1, 20), progress: 1, lane: "ops" },
];

const LANES: GanttLane[] = [
  { id: "design", label: "Design", color: "violet" },
  { id: "launch", label: "Launch", color: "emerald" },
  { id: "ops", label: "Ops", color: "amber" },
];

export default function MobileExample() {
  return (
    <div className="mx-auto w-full max-w-md">
      <Gantt
        tasks={TASKS}
        lanes={LANES}
        today={TODAY}
        format="mobile"
        title="Northwind Logistics GmbH"
        subtitle="Vendor onboarding · REQ-4128"
        color="blue"
      />
    </div>
  );
}
