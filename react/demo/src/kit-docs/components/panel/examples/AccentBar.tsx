import { Panel } from "@cjlapao/ui-kit";

/**
 * Four cards, four opinions about their left edge.
 *
 * `accentBar` paints one of the 21 true colours across the card's left edge —
 * a piece of the edge, not a piece of the layout. It is independent of `tone`:
 * the first two cards agree with themselves, the third wears a hue the card
 * does not, and a card that wants its bar to match its surface simply writes
 * `accentBar={tone}`.
 *
 * The bar is full height and clipped by the corner, and its weight follows
 * `corner` the way `ActionPanel`'s accent does — the wide-radius card needs
 * more colour left after the rounding eats the top and bottom of the strip.
 * It is an overlay, so nothing shifts: `padding` stays the only word on the
 * body's room, and on a clickable card the bar takes no clicks.
 */
export default function AccentBar() {
  return (
    <div className="grid w-full gap-4 lg:grid-cols-2">
      <Panel
        accentBar="blue"
        title="Blue edge, plain card"
        subtitle="accentBar — presence is the switch"
      >
        An untinted elevated card can still wear a hue on its edge; the surface
        stays neutral because nothing else was asked for.
      </Panel>
      <Panel
        variant="tonal"
        tone="cyan"
        accentBar="amber"
        title="Cyan card, amber edge"
        subtitle="the bar never follows tone"
      >
        Two decisions, two props: `tone` paints the card, `accentBar` paints
        the edge, and neither reads the other. Matching them is{" "}
        <code className="font-mono">accentBar={"{tone}"}</code>.
      </Panel>
      <Panel
        corner="rounded-xl"
        accentBar="fuchsia"
        title="Heavy corner, heavier bar"
        subtitle="weight follows corner, shared with ActionPanel"
      >
        The rounding removes the top and bottom of the strip, so a wide radius
        buys a wider bar — the same scale `ActionPanel`'s accent reads, so the
        two can never drift.
      </Panel>
      <Panel
        accentBar="teal"
        onClick={() => {}}
        title="Click me, through the bar"
        subtitle="pointer-events-none — the edge takes no clicks"
      >
        A clickable card still answers a press on its leftmost pixels: the bar
        is painted chrome, not a control.
      </Panel>
    </div>
  );
}
