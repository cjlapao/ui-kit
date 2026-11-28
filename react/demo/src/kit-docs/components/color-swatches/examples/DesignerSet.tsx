import { ColorSwatches, type TrueColor } from "@cjlapao/ui-kit";

/**
 * A palette of one's own: eight tones in the order a designer would read them,
 * with room for all of them and names to read them by. `maxVisible` matches the
 * count, so nothing is held back — and the chip is still there, because a strip
 * that shows names always has something to open. It reads `Expand colours`.
 */
const SET: TrueColor[] = [
  "indigo",
  "violet",
  "fuchsia",
  "rose",
  "amber",
  "emerald",
  "teal",
  "sky",
];

export default function DesignerSet() {
  return (
    <div className="w-full max-w-md rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
      <div className="mb-2 font-mono text-xs font-medium uppercase tracking-tight text-neutral-500 dark:text-neutral-400">
        Brand set — eight tones
      </div>
      <ColorSwatches colors={SET} size="lg" maxVisible={SET.length} showNames />
    </div>
  );
}
