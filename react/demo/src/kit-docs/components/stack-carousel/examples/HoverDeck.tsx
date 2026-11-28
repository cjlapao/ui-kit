import { StackCarousel } from "@cjlapao/ui-kit";

const CARDS = [
  { id: "a", title: "Hold still", body: "The list opens once the pointer stops moving for a second." },
  { id: "b", title: "Any scroll restarts it", body: "A wheel event over a card resets the timer, even one the card consumes." },
  { id: "c", title: "Leave and come back", body: "Coming back before the collapse timer fires keeps the list open." },
];

export default function HoverDeck() {
  return (
    <div className="w-full max-w-md py-3">
      <StackCarousel
        items={CARDS}
        getItemKey={(card) => card.id}
        getItemLabel={(card) => card.title}
        expandable
        expandOnHover
        hoverExpandDelay={1000}
        hoverCollapseDelay={750}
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
