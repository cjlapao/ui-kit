import { MetricBar } from "@cjlapao/ui-kit";

/**
 * `tone` and `color` are the same lever: the wrapper resolves `tone ?? color ??
 * "blue"` and hands the result down, so `tone` answers first when both are set
 * and the last row — which asks for neither — is the fallback blue rather than
 * the colour a reader might expect.
 */
export default function Colour() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-2">
      <MetricBar label="Through tone" value="87%" percentage={87} tone="emerald" />
      <MetricBar label="Through color" value="87%" percentage={87} color="sky" />
      <MetricBar label="Both — tone wins" value="87%" percentage={87} tone="rose" color="sky" />
      <MetricBar label="Neither — the fallback" value="87%" percentage={87} />
    </div>
  );
}
