import { ContentActions, ExpandableButton, type ExpandableButtonProps } from "@cjlapao/ui-kit";

/**
 * The same header twice, so the difference is the only thing on screen.
 *
 * Both rows hold the same three actions and the same truncating title in the
 * same width, and both are icon-compact at rest — the point of an icon action is
 * that it costs an icon. The top row is `ContentActions` behaving exactly as
 * documented: an `ExpandableButton` grows as its label slides out, the title
 * gives up precisely that much width, and hovering reflows it — a description
 * above three lines becomes four.
 *
 * The bottom row puts the switch on the row instead of on the actions:
 * `actionsWidth="stable"` pins the row at the actions' resting widths plus the
 * room the *widest single* reveal needs, which the actions measure themselves.
 * Hovering one spends that room instead of buying more, so the title keeps its
 * line count and the reveal still happens where the cursor is.
 *
 * Held once for the row and not once per action is what makes it affordable: a
 * row that held every label's width at rest would simply be the expanded row,
 * permanently. The cluster is packed to the trailing edge of the pin, so both
 * rows read the same at rest — the icons hug the card's edge either way — and a
 * reveal grows back toward that edge into room that already exists instead of
 * pushing the cluster away from it. What it costs is one label's worth of empty
 * row at rest, one label out at a time (the second action's arrival closes the
 * first), and the actions ahead of a reveal sliding along with it.
 *
 * That room is the widest reveal plus ten percent of headroom on it, and
 * `reserveMargin` is the number you raise when you would rather the row be a
 * little generous than discover the measurement was a hair short, since the room
 * is measured once and then trusted. It widens the empty space and nothing else:
 * the label opens to the width it measured, so this example hovers identically at
 * 0, 10 or 100.
 */
const ACTIONS: {
  icon: string;
  label: string;
  color?: ExpandableButtonProps["color"];
}[] = [
  { icon: "Star", label: "Pin agent" },
  { icon: "Archive", label: "Archive agent" },
  { icon: "Trash", label: "Delete agent", color: "rose" },
];

function HeaderRow({ stable }: { stable?: boolean }) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 px-3 py-2 dark:border-neutral-700">
      <ContentActions
        align="center"
        actionsWidth={stable ? "stable" : "auto"}
        contentClassName="overflow-hidden"
        actions={ACTIONS.map((action) => (
          <ExpandableButton
            key={action.label}
            variant="soft"
            icon={action.icon}
            label={action.label}
            color={action.color}
          />
        ))}
      >
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold">Brainstormer</h3>
          <p className="line-clamp-3 text-sm opacity-70">
            Turns an idea into a reviewable plan, one question at a time, and stops
            when the plan has an owner and a first step.
          </p>
        </div>
      </ContentActions>
    </div>
  );
}

export default function StableActions() {
  return (
    <div className="w-full max-w-md space-y-3">
      <div>
        <p className="text-[10px] uppercase tracking-widest opacity-50">
          Actions grow — the title and the paragraph yield width
        </p>
        <HeaderRow />
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-widest opacity-50">
          Stable — the row already holds the widest reveal
        </p>
        <HeaderRow stable />
      </div>
    </div>
  );
}
