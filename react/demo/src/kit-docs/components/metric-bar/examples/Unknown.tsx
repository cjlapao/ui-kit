import { MetricBar } from "@cjlapao/ui-kit";

/**
 * `indeterminate` is one of the props that rides through the spread: the extent
 * is unknown, so `percentage` stops mattering and the bar publishes no figure at
 * all — no `aria-valuenow`, no `aria-valuetext`. That absence is what tells a
 * screen reader the work has no end in sight. A reading that was asked for is
 * replaced by the ellipsis, which belongs to `Progress` and is not translated.
 */
export default function Unknown() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <MetricBar label="Uploading bundle" value="12 / 20 GB" percentage={70} indeterminate />
      <MetricBar label="Waiting for the runner" percentage={0} indeterminate tone="slate" />
    </div>
  );
}
