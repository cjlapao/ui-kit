import { useState } from "react";
import { KnowledgeMap } from "@cjlapao/ui-kit";
import type {
  KnowledgeDiagnostic,
  KnowledgePoint,
  MemoryRecord,
  MemoryFilters,
} from "@cjlapao/ui-kit";

const RECORDS: MemoryRecord[] = [
  { id: "guide", title: "The onboarding guide is a contract", summary: "Every step it promises, the product must already do.", kind: "documentation", topic: "Onboarding", status: "active" },
  { id: "empty", title: "An empty state is a sentence, not a shrug", summary: "Say what is missing and what to do about it in the same breath.", kind: "convention", topic: "Onboarding", status: "active" },
  { id: "timeout", title: "A cancelled request says cancelled", summary: "Rendering a cancellation as a failure sends the reader to the wrong door.", kind: "pitfall", topic: "Transport", status: "active" },
  { id: "backoff", title: "Backoff is exponential, the message is not", summary: "The reader hears one calm sentence, not three retries.", kind: "decision", topic: "Transport", status: "needs-review" },
];

const PROJECTION: KnowledgePoint[] = [
  { memoryId: "guide", x: 140, y: 110, clusterId: "Onboarding" },
  { memoryId: "empty", x: 208, y: 176, clusterId: "Onboarding" },
  { memoryId: "timeout", x: 452, y: 120, clusterId: "Transport" },
  { memoryId: "backoff", x: 404, y: 200, clusterId: "Transport" },
];

/**
 * The same four records with a projection and without one — the only way to read what the
 * map's distances are actually worth.
 *
 * Omit `points` and the kit places the canvas itself, from a hash of each record's topic:
 * the positions are stable, the clusters keep their colour, and the canvas's own
 * screen-reader description says the layout is illustrative and distance measures nothing.
 * Supply `points` — real coordinates from your own embeddings, a hand-written stand-in here
 * — and that same description says distances approximate similarity instead. The sentence is
 * chosen by whether you passed coordinates at all, so an unprojected canvas can never claim
 * more than it means.
 *
 * This is the standalone `KnowledgeMap` rather than the explorer, for one reason:
 * `onDiagnostics` lives here and is not forwarded, so auditing a projection — a point naming
 * an unknown memory, a non-finite coordinate, a repeated id — means rendering the map
 * yourself. The legend needs the same pair the explorer supplies for you: `selectedTopic`
 * and `onTopicSelect`, without which there is no legend to filter with.
 */
export default function Unprojected() {
  const [projected, setProjected] = useState(false);
  const [dropped, setDropped] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>("guide");
  const [filters, setFilters] = useState<MemoryFilters>({});

  const points = projected ? [...PROJECTION, { memoryId: "ghost", x: 300, y: 90 }] : undefined;

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={projected}
          className="rounded-md border px-2 py-1 text-xs aria-pressed:border-blue-500 aria-pressed:text-blue-600 dark:aria-pressed:text-blue-400"
          onClick={() => setProjected((current) => !current)}
        >
          Supply coordinates
        </button>
        <span className="text-xs text-neutral-500 dark:text-neutral-400" data-diagnostics>
          {dropped.length ? `Dropped: ${dropped.join(", ")}` : "Nothing dropped"}
        </span>
      </div>
      <KnowledgeMap
        memories={RECORDS}
        points={points}
        selectedId={selected}
        onSelectionChange={setSelected}
        selectedTopic={filters.topic}
        onTopicSelect={(topic) => setFilters({ ...filters, topic })}
        height={300}
        onDiagnostics={(diagnostics: readonly KnowledgeDiagnostic[]) =>
          setDropped(diagnostics.map((diagnostic) => `${diagnostic.code} (${diagnostic.id})`))
        }
      />
    </div>
  );
}
