import { StatCard } from "@cjlapao/ui-kit";

/**
 * One prop changes the composition: `format="mobile"` trades the stack —
 * title row, big figure, subtitle, pill, strip — for the single line a phone
 * header has room for: glyph, figure, word, in the order a thumb-scan reads
 * them.
 *
 * What the row has no room for is not hidden but never mounted: the
 * subtitle, the trend pill, the strip below it and the pager's arrows are
 * simply gone, while a real `tone` fills the whole item — the way the urgent
 * metric in the mockup wears its amber — instead of tinting only the chip.
 * `size` steps the row down to thumb scale; the page data still resolves,
 * only the arrows disappear.
 */
export default function Mobile() {
  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-1 gap-2 sm:grid-cols-3">
      <StatCard format="mobile" size="sm" icon="Activity" label="Active" value={0} />
      <StatCard format="mobile" size="sm" icon="Flag" label="Finished" value={0} />
      <StatCard format="mobile" size="sm" icon="HandUp" tone="amber" label="Needs you" value={2} />
    </div>
  );
}
