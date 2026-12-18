import { MetricBar, PROGRESS_MOTIONS } from "@cjlapao/ui-kit";
import type { ProgressMotion } from "@cjlapao/ui-kit";

/**
 * Every motion the bar under it understands. What the row does not say is which
 * one it has by default: `motion` is unsupplied, so `Progress` resolves it from
 * the deprecated `showShimmer`, which defaults to true — an untouched bar
 * shimmers. Only `motion="none"` truly stops it.
 */
const MOTIONS: readonly ProgressMotion[] = PROGRESS_MOTIONS;

export default function Motion() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {MOTIONS.map((motion) => (
        <MetricBar
          key={motion}
          label={motion}
          value="62%"
          percentage={62}
          motion={motion}
          motionSpeed={motion === "stripes" || motion === "stripes-shimmer" ? "fast" : "normal"}
        />
      ))}
    </div>
  );
}
