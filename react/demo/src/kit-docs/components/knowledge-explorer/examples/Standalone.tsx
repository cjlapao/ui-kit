import { useState } from "react";
import {
  filterMemories,
  MemoryDetail,
  MemoryFilterBar,
  MemoryGrid,
  MemoryToolbar,
} from "@cjlapao/ui-kit";
import type { MemoryFilters, MemoryRecord } from "@cjlapao/ui-kit";

const RECORDS: MemoryRecord[] = [
  {
    id: "tokens",
    title: "Token counts come from the server, not the client",
    summary: "Only the billing service knows how a prompt is tokenised, so the UI must wait for it.",
    kind: "decision",
    topic: "Billing",
    status: "active",
    sources: [{ id: "invoice", label: "Invoice contract", href: "https://example.dev/invoices" }],
  },
  {
    id: "credit",
    title: "A negative balance blocks writes, not reads",
    summary: "Reads keep working through an overdue invoice so support can still see the account.",
    kind: "convention",
    topic: "Billing",
    status: "active",
  },
  {
    id: "proration",
    title: "Proration is stated, never implied",
    summary: "The plan change screen shows the credit before the reader commits to it.",
    kind: "documentation",
    topic: "Billing",
    status: "needs-review",
  },
  {
    id: "webhook",
    title: "Webhooks retry for six hours, then rest",
    summary: "A queue that never rests hides a partner outage inside your own error budget.",
    kind: "pitfall",
    topic: "Integrations",
    status: "active",
  },
];

/**
 * The same library, assembled from the parts the aggregator is built from.
 *
 * `MemoryFilterBar`, `MemoryToolbar`, `MemoryGrid` and `MemoryDetail` are exported because
 * they are what `MemoryLibrary` and the explorer render inside their own cards — a part on
 * its own draws the identical markup, and here each one's state is plainly yours: the filter
 * object, the search term, the cards/list mode and the selected record all live in this
 * component, and `filterMemories` is the kit's own matcher rather than a paraphrase of it.
 *
 * The grid hands you the record on click rather than owning a selection, and the detail card
 * is a real card of its own — give it a `title` for its eyebrow and `actions` for your row.
 */
export default function Standalone() {
  const [view, setView] = useState<"cards" | "list">("cards");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<MemoryFilters>({});
  const [selected, setSelected] = useState<string | null>("tokens");

  const visible = filterMemories(RECORDS, query, filters);
  const record = visible.find((memory) => memory.id === selected) ?? null;
  const related = RECORDS.filter((memory) => record?.relatedIds?.includes(memory.id));

  return (
    <div className="grid w-full gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex flex-col gap-2">
        <MemoryFilterBar
          memories={RECORDS}
          filters={filters}
          onFiltersChange={setFilters}
          query={query}
          onQueryChange={setQuery}
        />
        <MemoryToolbar
          view={view}
          onViewChange={setView}
          resultsLabel={`${visible.length} / ${RECORDS.length}`}
        />
        <MemoryGrid
          records={visible}
          view={view}
          selectedId={selected}
          onSelect={(memory) => setSelected(memory.id)}
        />
      </div>
      <MemoryDetail memory={record} title="Evidence" relatedMemories={related} onRelatedSelect={setSelected} />
    </div>
  );
}
