import { TruncatedText } from "@cjlapao/ui-kit";

const LONG =
  "The attachment name the reader chose, which nobody in the product team ever kept under forty characters";

/**
 * The four sides `tooltipPosition` accepts. They are preferences, not promises:
 * the placement model measures the box, flips it to the opposite side when the
 * preferred one has no room, falls back to a perpendicular side, and then clamps
 * it into the viewport — so a label near an edge gets whatever fits, not what was
 * asked for.
 */
export default function Sides() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {(["top", "bottom", "left", "right"] as const).map((side) => (
        <div
          key={side}
          className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700"
        >
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
            {side}
          </p>
          <TruncatedText text={LONG} tooltipPosition={side} delay={300} />
        </div>
      ))}
    </div>
  );
}
