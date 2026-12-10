import { useRef, useState } from "react";
import {
  Button,
  WorkflowTrackerRail,
  type WorkflowActiveScrollHandle,
  type WorkflowData,
  type WorkflowStep,
  type WorkflowSubStep,
} from "@cjlapao/ui-kit";

const LABELS = [
  "Ingest drop",
  "Validate manifest",
  "Scan attachments",
  "Redact identifiers",
  "Summarise thread",
  "Draft reply",
  "Compliance check",
  "Legal countersign",
  "Send and archive",
];

// Five rows behind a cap of three, in `forward` order: the box opens on the
// oldest head, so the sub-step that is actually running starts out below the
// nested box's own fold — the second scroll the follower makes.
const subSteps: WorkflowSubStep[] = [
  { id: "rules", label: "Policy rules loaded", status: "done" },
  { id: "bodies", label: "Message bodies scanned", status: "done" },
  { id: "attachments", label: "Attachments scanned", status: "done" },
  { id: "hash", label: "Evidence hash sealed", status: "running" },
  { id: "report", label: "Exception report drafted", status: "not_started" },
];

/**
 * One array read at three positions: everything before the running step is
 * done, everything after has not started. Advancing the run is a number
 * changing — and a number changing is what the rail follows.
 */
const steps = (runningIndex: number): WorkflowStep[] =>
  LABELS.map((label, index) => ({
    id: `step-${index}`,
    label,
    status:
      index < runningIndex
        ? "done"
        : index === runningIndex
          ? "running"
          : "not_started",
    ...(index === runningIndex ? { subSteps } : null),
  }));

const data = (runningIndex: number): WorkflowData => ({
  title: "Support inbox",
  eyebrow: "Compliance hold",
  activeStepId: `step-${runningIndex}`,
  steps: steps(runningIndex),
});

/*
  Two rails, the same data, one number moving. The rail's steps list and its
  nested sub-step box are the only things that scroll here — `fillHeight` in a
  bounded row is what makes them real scroll regions — and neither is ever
  asked to move the page.

  Left: the default. Mount it with the running step below the fold and it
  arrives there; move `data.activeStepId` and it goes after it. A row already
  wholly visible is left exactly where it is, which is why advancing the run
  one step at a time glides rather than jumps.

  Right: `followActiveStep={false}`. The rail keeps its place whatever the data
  says, and the page decides when to catch up — the button below calls the
  same routine through the ref.
*/
export default function ScrollToActive() {
  const [runningIndex, setRunningIndex] = useState(6);
  const rail = useRef<WorkflowActiveScrollHandle>(null);

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="xs"
          variant="ghost"
          onClick={() =>
            setRunningIndex((index) => Math.min(index + 1, LABELS.length - 1))
          }
        >
          Advance the run
        </Button>
        <Button size="xs" variant="ghost" onClick={() => setRunningIndex(0)}>
          Back to the top
        </Button>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          Step {runningIndex + 1} of {LABELS.length}
        </span>
        <Button
          size="xs"
          onClick={() => rail.current?.scrollToActive({ behavior: "smooth" })}
        >
          Reveal the running step in the right rail
        </Button>
      </div>

      <div className="flex h-[420px] w-full min-w-0 flex-wrap gap-4">
        <WorkflowTrackerRail
          data={data(runningIndex)}
          fillHeight
          maxVisibleSubSteps={3}
          subStepOrder="forward"
          style={{ width: 340 }}
        />
        <WorkflowTrackerRail
          ref={rail}
          data={data(runningIndex)}
          fillHeight
          followActiveStep={false}
          maxVisibleSubSteps={3}
          subStepOrder="forward"
          style={{ width: 340 }}
        />
      </div>
    </div>
  );
}
