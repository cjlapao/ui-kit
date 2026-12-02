import { ContentActions, ExpandableButton, type ExpandableButtonProps } from "@cjlapao/ui-kit";

/**
 * The same header twice, so the difference is the only thing on screen.
 *
 * Both rows hold the same three actions and the same truncating title in the
 * same width. The top row is `ContentActions` behaving exactly as documented:
 * an `ExpandableButton` grows as its label slides out, and the title gives up
 * precisely that much width, so hovering it reflows it. The bottom row puts
 * `reserved` on each action — the control now carries the width of its own open
 * state at rest, so nothing moves when the label appears. What that buys in
 * calm it spends on space: the reserved row's title starts out narrower, and
 * `labelGap`, `labelSlide` and the label's own length all count towards the
 * reservation.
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

function HeaderRow({ reserved }: { reserved?: boolean }) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 px-3 py-2 dark:border-neutral-700">
      <ContentActions
        align="center"
        contentClassName="overflow-hidden"
        actions={ACTIONS.map((action) => (
          <ExpandableButton
            key={action.label}
            reserved={reserved}
            variant="soft"
            icon={action.icon}
            label={action.label}
            color={action.color}
          />
        ))}
      >
        <h3 className="truncate text-lg font-semibold">Brainstormer</h3>
      </ContentActions>
    </div>
  );
}

export default function ReservedActions() {
  return (
    <div className="w-full max-w-md space-y-3">
      <div>
        <p className="text-[10px] uppercase tracking-widest opacity-50">
          Actions grow — the title yields width
        </p>
        <HeaderRow />
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-widest opacity-50">
          Reserved — the row is already as wide as its widest label
        </p>
        <HeaderRow reserved />
      </div>
    </div>
  );
}
