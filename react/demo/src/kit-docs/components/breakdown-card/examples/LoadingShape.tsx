import { BreakdownCard, type BreakdownItem } from "@cjlapao/ui-kit";

const parts: BreakdownItem[] = [
  { id: "tickets", label: "Tickets", value: 312, tone: "violet" },
  { id: "chats", label: "Chats", value: 188, tone: "sky" },
  { id: "calls", label: "Calls", value: 74, tone: "amber" },
];

/**
 * The state a dashboard spends most of its life in: the numbers are still on
 * their way. The card keeps the heading, replaces the body with its own shape in
 * placeholder ink, and holds the height the rows will need when they land.
 */
export default function LoadingShape() {
  return (
    <div className="mx-auto w-full max-w-xl">
      <BreakdownCard
        title="Requests by channel"
        caption="waiting on the queue"
        items={parts}
        stats={[
          { label: "Open", value: "—" },
          { label: "Median wait", value: "—" },
        ]}
        loading
      />
    </div>
  );
}
