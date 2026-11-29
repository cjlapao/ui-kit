import { StatCard } from "@cjlapao/ui-kit";

/**
 * The trend pill is one object with three jobs. `direction` decides both the
 * tone and the glyph — up is emerald with an up arrow, down is rose with a down
 * arrow, neutral is slate with an equals sign — so a direction is stated once
 * and the colour can't drift from it. `value` is the app's own string, and
 * `label` is the caption beside it, which is where the comparison goes.
 */
export default function Trend() {
  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Requests today"
        value="48.2k"
        trend={{ value: "+12%", direction: "up", label: "vs. yesterday" }}
      />
      <StatCard
        label="Failed jobs"
        value="37"
        tone="rose"
        trend={{ value: "+9%", direction: "down", label: "vs. yesterday" }}
      />
      <StatCard
        label="Median latency"
        value="182 ms"
        trend={{ value: "0%", direction: "neutral", label: "vs. last week" }}
      />
    </div>
  );
}
