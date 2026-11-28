import { useState } from "react";
import { KnowledgeExplorer } from "@cjlapao/ui-kit";
import type { MemoryCardAction, MemoryRecord } from "@cjlapao/ui-kit";

const RECORDS: MemoryRecord[] = [
  {
    id: "clock",
    title: "Anything timed takes the injected clock",
    summary: "A wall clock in a test is a flake with a passing streak.",
    kind: "convention",
    topic: "Testing",
    status: "active",
  },
  {
    id: "flaky",
    title: "A quarantined test is an unowned bug",
    summary: "Quarantine without an owner is how a suite learns to lie.",
    kind: "pitfall",
    topic: "Testing",
    status: "active",
  },
  {
    id: "seed",
    title: "Fixtures are seeded, never random",
    summary: "A seed in the failure message makes the run reproducible from the log alone.",
    kind: "code",
    topic: "Testing",
    status: "needs-review",
  },
];

/**
 * One action row, three per-record decisions.
 *
 * `actions` is the consumer's array and the card only binds the record in: `label`, `pressed`
 * and `hidden` may each be a function of that record, so a single shared array still reads
 * Pin against Unpin, keeps the button pressed while a record is pinned, and drops Archive for
 * a record already archived — no per-card component required.
 *
 * Each button is a kit `Button` and `onClick` receives the record; the component changes
 * nothing on its own. The pinned set below is this page's state, which is exactly the point:
 * the card offers the button, you decide what it did. The card's own select button is not one
 * of these — it is the body hit target, so pressing a button never moves the selection.
 */
export default function Actions() {
  const [pinned, setPinned] = useState<string[]>(["clock"]);
  const [told, setTold] = useState("Nothing actioned yet");

  const toggle = (memory: MemoryRecord) =>
    setPinned((current) =>
      current.includes(memory.id)
        ? current.filter((id) => id !== memory.id)
        : [...current, memory.id],
    );

  const actions: MemoryCardAction[] = [
    {
      id: "pin",
      label: (memory) => (pinned.includes(memory.id) ? "Unpin" : "Pin"),
      pressed: (memory) => pinned.includes(memory.id),
      onClick: (memory) => {
        toggle(memory);
        setTold(`${memory.id} ${pinned.includes(memory.id) ? "unpinned" : "pinned"}`);
      },
    },
    {
      id: "archive",
      label: "Archive",
      variant: "outline",
      hidden: (memory) => memory.status === "archived",
      onClick: (memory) => setTold(`${memory.id} archived`),
    },
  ];

  return (
    <div className="w-full space-y-2">
      <KnowledgeExplorer memories={RECORDS} defaultSelectedId="clock" actions={actions} />
      <p className="text-xs text-neutral-500 dark:text-neutral-400" data-action-echo>
        {told}
      </p>
    </div>
  );
}
