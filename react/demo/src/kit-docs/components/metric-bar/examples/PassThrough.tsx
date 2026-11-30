import { MetricBar } from "@cjlapao/ui-kit";

/**
 * The props `MetricBar` does not name still arrive, because it spreads the rest
 * onto `Progress`. The first row measures its fill against a range of 40 to 80,
 * so a percentage of 60 fills half the track — the published figure stays 60
 * while what the bar announces is the position inside that range. The second
 * reaches the three class hooks: the row’s, the caption’s and the reading’s,
 * which is what makes a bar legible on a saturated surface.
 */
export default function PassThrough() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <MetricBar label="Calibrated range" value="60 of 80" percentage={60} min={40} max={80} />
      <div className="rounded-lg bg-indigo-600 p-4">
        <MetricBar
          label="On a tinted surface"
          value="62%"
          percentage={62}
          labelClassName="text-white"
          valueClassName="text-white/80"
          barClassName="shadow-lg ring-1 ring-white/40"
        />
      </div>
    </div>
  );
}
