import { StackCarousel } from "@cjlapao/ui-kit";

const CARDS: { id: string; title: string; body: string }[] = [];

export default function CustomDeck() {
  return (
    <div className="w-full max-w-md py-3">
      <StackCarousel
        items={CARDS}
        emptyState={<p className="text-sm text-neutral-500">No cards queued — nothing to review today.</p>}
        ariaLabel="Review queue"
        previousLabel="Back one"
        nextLabel="Onward"
        variant="outlined"
        tone="emerald"
        corner="rounded-lg"
        padding="md"
        raisedSurface
      />
    </div>
  );
}
