import { StatTile } from "@cjlapao/ui-kit";

/**
 * `StatTile` is the member that exists for the older names. Each one maps onto
 * the prop the base card has since renamed, and the modern one wins when both
 * are given — so the first tile below prints "Registry" even though `title` is
 * beside it, while the second, which passes only `title`, prints what `title`
 * says.
 *
 * The bar object is the other relic: a `progress` given as
 * `{ value, label, color }` implies `progressType="bar"` and hands its own label
 * and hue to the bar, unless `progressLabel` or `progressTone` overrides them.
 * `progressSpinner` exists only because that object used to shadow the corner
 * spinner, and `spinnerColor` is the old name of `spinnerTone`.
 */
export default function Legacy() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      <StatTile
        label="Registry"
        title="This one loses"
        value={128}
        subtitle="across 3 regions"
        icon="Database"
        color="blue"
      />
      <StatTile
        title="Old name only"
        value="64%"
        icon="Database"
        color="emerald"
        textColor="neutral"
        progress={{ value: 64, label: "Used", color: "emerald" }}
      />
      <StatTile
        title="Hovering, spinning"
        value={7}
        icon="Rocket"
        progressSpinner={38}
        spinnerColor="amber"
        withHoverEffect
      />
    </div>
  );
}
