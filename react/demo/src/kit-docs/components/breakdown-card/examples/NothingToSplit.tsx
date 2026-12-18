import { BreakdownCard, type BreakdownItem } from "@cjlapao/ui-kit";

// Every value is zero, which is the state a split component usually gets wrong.
// The card sums to nothing, draws no arc, and writes a dash in every share column
// instead of asking a reader to believe a division that cannot happen.
const parts: BreakdownItem[] = [
  { id: "free", label: "Free tier", value: 0, displayValue: "0", tone: "slate" },
  { id: "team", label: "Team", value: 0, displayValue: "0", tone: "sky" },
  { id: "enterprise", label: "Enterprise", value: 0, displayValue: "0", tone: "violet" },
];

/**
 * A plan page before anyone has signed up. The shape is still the useful one —
 * the parts are named, the totals are honest about being zero, and the button
 * offers the one next step that exists.
 */
export default function NothingToSplit() {
  return (
    <div className="mx-auto w-full max-w-xl">
      <BreakdownCard
        title="Seats by plan"
        caption="nothing booked yet"
        items={parts}
        stats={[
          { label: "Booked", value: "0" },
          { label: "Seats", value: "0" },
        ]}
        ctaLabel="Invite the first seat"
      />
    </div>
  );
}
