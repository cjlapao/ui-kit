import { useState } from "react";
import {
  Button,
  TaskBoard,
  type TaskBoardCard,
  type TaskBoardColumn,
  type TaskBoardPriority,
} from "@cjlapao/ui-kit";

/**
 * `priorities` is the chip's vocabulary and the picker's rank at once: array
 * order, index 0 the highest, each entry optionally wearing an icon. The chip
 * opens a Menu, and picking writes the card through `onCardsChange` — this
 * board is a real editor, so the pick sticks. Flip to the built-in six (P0
 * through P5) to see what an app that says nothing gets; the ids are shared,
 * so the same cards recolour instead of going blank. `renderCardLinks` is the
 * body behind the card's link button: kit shell, your copy.
 */
const COLUMNS: TaskBoardColumn[] = [
  { id: "now", title: "Now" },
  { id: "next", title: "Next" },
  { id: "later", title: "Later" },
];

const PRIORITIES: TaskBoardPriority[] = [
  { id: "p1", label: "Today", color: "rose", icon: "Alarm" },
  { id: "p3", label: "This week", color: "amber", icon: "Clock" },
  { id: "p5", label: "Someday", color: "blue", icon: "Moon" },
];

const CARDS: TaskBoardCard[] = [
  { id: "c1", column: "now", title: "Fix the checkout race", priority: "p1", description: "Reproduces on Safari only." },
  { id: "c2", column: "now", title: "Ship the empty states", priority: "p3" },
  { id: "c3", column: "next", title: "Audit the icon set", priority: "p3" },
  { id: "c4", column: "next", title: "Retire the legacy importer", priority: "p5" },
  { id: "c5", column: "later", title: "Offline mode spike", priority: "p5" },
];

export default function CardPicker() {
  const [cards, setCards] = useState(CARDS);
  const [custom, setCustom] = useState(true);
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center gap-1.5" role="group" aria-label="Priority vocabulary">
        <Button size="xs" variant={custom ? "solid" : "outline"} onClick={() => setCustom(true)} aria-pressed={custom}>
          Your vocabulary
        </Button>
        <Button
          size="xs"
          variant={custom ? "outline" : "solid"}
          onClick={() => setCustom(false)}
          aria-pressed={!custom}
        >
          Built-in P0–P5
        </Button>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          — the picker lists them in array order; index 0 is the highest.
        </span>
      </div>
      <TaskBoard
        cards={cards}
        columns={COLUMNS}
        onCardsChange={setCards}
        priorities={custom ? PRIORITIES : undefined}
        renderCardLinks={(card) => (
          <div className="flex w-56 flex-col gap-1 p-1">
            <a
              href={`#ticket-${card.id}`}
              className="text-blue-600 underline"
              onClick={(e) => e.preventDefault()}
            >
              Ticket — {card.title}
            </a>
            <a href={`#figma-${card.id}`} className="text-blue-600 underline" onClick={(e) => e.preventDefault()}>
              Figma frame
            </a>
          </div>
        )}
        size="sm"
        height={380}
      />
    </div>
  );
}
