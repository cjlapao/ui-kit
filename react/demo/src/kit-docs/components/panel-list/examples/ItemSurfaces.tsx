import { PanelList, type PanelListItem } from "@cjlapao/ui-kit";
import { taskRow } from "../panelListFixture";

/**
 * The container and the items are TWO surface languages, defined
 * independently — which is exactly what the playground's split knobs drive.
 *
 * The list's floor is `subtle` (:151-157,:848-856); the rows do not follow
 * it, because the list steers them as a group instead: `itemVariant="tonal"`
 * gives them their own treatment and `itemAccentBar` puts a sky edge on
 * every row (:180-198,:917,:922). The container never wears the accent bar
 * itself (:848-856 passes none; `Panel` renders it at Panel.tsx:1379-1387).
 * The ladder per field is: the item's own value, then the list's `item*`
 * steer, then the list's plain value where the caller set one, then the
 * item default — `tonal`/`neutral` (:917-918).
 *
 * Per-item values still win over the group steers: triage overrides the
 * list's bar with its own `rose` (:131-135,:922), deploy beats the ladder
 * with its own roomier `md` padding (:121,:919), and changelog declines the
 * wash outright with `raisedSurface: false` (:136-141,:923) — flush with
 * the floor while its neighbours ride above it. (The wash paints only where
 * the surface paints a fill: a row that explicitly resolves to a tone-less
 * `none` is the documented no-op — nestedPanel.ts:40,:43.)
 *
 * The list sets `tone="slate"`, and because the rows follow it down the
 * ladder (:918) the drop ghost matches the rows — not because the ghost
 * reads the list, but because the rows follow the tone: triage overrides
 * the tone itself, so its ghost goes `rose` while every other row drags
 * `slate` (:767-773); the grips keep the list's own hue throughout
 * (:955-960). The surface story here is the point, so reordering is deliberately inert:
 * `onReorder` is a noop, the array never moves, and the list keeps
 * rendering (:631-656 only reports a change that was never taken).
 */
const ROWS: PanelListItem[] = [
  {
    id: "triage",
    label: "Triage the 5xx spike",
    body: taskRow(
      "Triage the 5xx spike",
      "p95 up 40% since 14:02",
      "Urgent",
      "rose",
    ),
    tone: "rose",
    corner: "rounded-lg",
    // Overrides the list's `itemAccentBar` for this row alone.
    accentBar: "rose",
  },
  {
    id: "review",
    label: "Review PR #482",
    body: taskRow("Review PR #482", "Two files, +214 −38", "Waiting", "amber"),
  },
  {
    id: "deploy",
    label: "Deploy the API",
    body: taskRow(
      "Deploy the API",
      "Migrations, then a rolling restart",
      "Done",
      "emerald",
    ),
    // Own padding wins over the ladder, which would have reached Panel's "sm".
    padding: "md",
  },
  {
    id: "changelog",
    label: "Write the changelog",
    body: taskRow(
      "Write the changelog",
      "v0.2.9 → v0.3.0 highlights",
      "Draft",
      "slate",
    ),
    // One row declines the wash: flush with the floor, no step.
    raisedSurface: false,
  },
];

export default function ItemSurfaces() {
  return (
    <div className="w-full max-w-xl">
      <PanelList
        items={ROWS}
        onReorder={() => {}}
        variant="subtle"
        tone="slate"
        itemVariant="tonal"
        itemAccentBar="sky"
        gap="sm"
      />
    </div>
  );
}
