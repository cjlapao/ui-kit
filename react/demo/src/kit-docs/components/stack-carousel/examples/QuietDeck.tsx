import { StackCarousel } from "@cjlapao/ui-kit";

const CARDS = [
  { id: "a", title: "Nothing to click", body: "The arrows are gone, so the wheel and the peeking cards are all there is." },
  { id: "b", title: "Still announced", body: "The status line is visually hidden rather than removed, so the announcements survive." },
  { id: "c", title: "One way in", body: "A keyboard user reaches a card through the full-face button on its edge." },
];

export default function QuietDeck() {
  return (
    <div className="w-full max-w-md py-3">
      <StackCarousel
        items={CARDS}
        getItemKey={(card) => card.id}
        getItemLabel={(card) => card.title}
        showNavigators={false}
        showStatus={false}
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
