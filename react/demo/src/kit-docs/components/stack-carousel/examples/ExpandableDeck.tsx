import { useState } from "react";
import { StackCarousel } from "@cjlapao/ui-kit";

const CARDS = [
  { id: "one", title: "First review", body: "The diff is small enough to read in one sitting." },
  { id: "two", title: "Second review", body: "A second pair of eyes, on the same twelve lines." },
  { id: "three", title: "Sign-off", body: "Someone with the right permission says yes." },
  { id: "four", title: "Deploy window", body: "Chosen so the on-call engineer is not alone." },
];

export default function ExpandableDeck() {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full max-w-md space-y-3 py-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-600"
      >
        {open ? "Fold the list away" : "Read all four at once"}
      </button>
      <StackCarousel
        items={CARDS}
        getItemKey={(card) => card.id}
        getItemLabel={(card) => card.title}
        expandable
        expanded={open}
        onExpandedChange={setOpen}
        showExpandButton
        expandLabel="Open the list"
        collapseLabel="Fold the list"
        renderItem={(card) => (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">{card.title}</h3>
            <p className="text-sm leading-6 opacity-80">{card.body}</p>
          </div>
        )}
      />
    </div>
  );
}
