import { MultiProgressBar } from "@cjlapao/ui-kit";

const WORKLOADS = [
  { key: "api", label: "API", value: 45 },
  { key: "jobs", label: "Jobs", value: 25 },
  { key: "cache", label: "Cache", value: 5 },
];

/**
 * The meter the bar is wrapped in.
 *
 * A floor and a ceiling are published exactly as written and the figure is the sum
 * of the values — including the one the bar cannot draw, because a value under the
 * floor measures to zero width and still counts. The top bar is named by the page
 * rather than by its heading; the bottom one is given nothing to be named by, so
 * the component names it itself.
 */
export default function Meter() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-8">
      <MultiProgressBar
        label="Capacity"
        ariaLabel="Capacity used, by workload"
        min={10}
        max={80}
        series={WORKLOADS}
      />
      <MultiProgressBar max={80} series={WORKLOADS} />
    </div>
  );
}
