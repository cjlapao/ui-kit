import { StatCard } from "@cjlapao/ui-kit";

/**
 * The same row, paying one line of height for the whole width.
 * `labelLayout="stacked"` keeps the glyph and the figure on the first line and
 * gives the word the line below, flush with the glyph — so "Approval requests"
 * arrives in full instead of ellipsising against whatever the figure left.
 * `truncate` still stands at the end of the word; it only moved to the edge of
 * the card.
 *
 * Nothing else about the row changes: the tone still fills the whole item
 * instead of the chip, the page data still resolves, `size` still sets both type
 * scales, and a card with nothing to say beyond its figure is one line tall
 * either way. The failure keeps its single line too — there is no word there to
 * place.
 */
export default function MobileStacked() {
  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-2">
      <StatCard
        format="mobile"
        size="sm"
        icon="HandUp"
        labelLayout="stacked"
        label="Approval requests"
        value={2}
        tone="amber"
      />
      <StatCard
        format="mobile"
        size="sm"
        icon="Blocked"
        labelLayout="stacked"
        label="Blocked loops"
        value={1}
        tone="rose"
      />
    </div>
  );
}
