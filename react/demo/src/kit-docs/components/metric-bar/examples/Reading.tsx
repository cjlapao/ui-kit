import { MetricBar } from "@cjlapao/ui-kit";

/**
 * The reading is display text, not geometry. The fill comes from `percentage`;
 * the cell on the right exists only when a reading was asked for, which is why
 * the third row prints no percentage anywhere — the bar still announces one, and
 * a screen reader hears it through `aria-valuetext`.
 */
export default function Reading() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <MetricBar label="Disk usage" value="12 / 20 GB" percentage={60} />
      <MetricBar label="Builds this week" value="4 runs" percentage={40} tone="violet" />
      <MetricBar label="Quota used" percentage={30} tone="amber" />
    </div>
  );
}
