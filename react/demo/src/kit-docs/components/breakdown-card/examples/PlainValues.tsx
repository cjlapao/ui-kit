import { BreakdownCard, type BreakdownItem } from "@cjlapao/ui-kit";

// No displayValue anywhere: the rows print exactly what the numbers say, which is
// the honest look for a count where a formatted string would be a lie of rounding.
const parts: BreakdownItem[] = [
  { id: "p0", label: "Passing", value: 812, tone: "emerald" },
  { id: "p1", label: "Failing", value: 47, tone: "rose" },
  { id: "p2", label: "Skipped", value: 19, tone: "slate" },
  { id: "p3", label: "Flaky", value: 6, tone: "amber" },
];

/**
 * A test run's split, told in raw counts: no strip to restate the total, no
 * button to leave the page, no caption to explain the quarter. Everything the
 * card says about itself here it computed from the four values.
 */
export default function PlainValues() {
  return (
    <div className="mx-auto w-full max-w-xl">
      <BreakdownCard title="Suites by result" items={parts} />
    </div>
  );
}
