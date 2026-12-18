import { MultiProgressBar } from "@cjlapao/ui-kit";

/**
 * Two things the eye alone will not explain.
 *
 * The top bar has a series sitting at the floor: it keeps its place in the legend
 * and draws no slice at all, because the stack and the legend are read from two
 * different lists. The bottom one has shares that add up past the ceiling: rather
 * than let the last of them fall off the end, all three are scaled down together.
 */
export default function Series() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-8">
      <MultiProgressBar
        label="A queue that emptied"
        max={20}
        showPercent
        series={[
          { key: "run", label: "Running", value: 12 },
          { key: "pause", label: "Paused", value: 5 },
          { key: "stop", label: "Stopped", value: 0 },
        ]}
      />
      <MultiProgressBar
        label="Past the ceiling"
        max={20}
        series={[
          { key: "build", label: "Build", value: 30 },
          { key: "test", label: "Test", value: 24 },
          { key: "deploy", label: "Deploy", value: 10 },
        ]}
      />
    </div>
  );
}
