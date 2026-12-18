import { MetricBar } from "@cjlapao/ui-kit";

/**
 * The caption is required by the type and `ReactNode` allows `undefined`, so this
 * is reachable without a cast — and it changes what the component is. `Progress`
 * draws a header row only when there is a caption or a reading, so with neither
 * there is no caption to point `aria-labelledby` at, no value cell, and the
 * wrapper disappears: `className` lands on the track itself, which is the only
 * way to reach the track’s classes at all.
 */
export default function NoCaption() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <MetricBar label={undefined} percentage={45} className="h-2 rounded-none" />
      <MetricBar label={undefined} value="45%" percentage={45} tone="teal" />
    </div>
  );
}
