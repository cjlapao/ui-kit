import { Badge } from "@cjlapao/ui-kit";
import type { TabItem, TrueColor } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The four tabs the playground mounts **and** prints.
 *
 * One builder, one call per state change (`tabsOf`), read by both the stage and
 * the Code view: the array the snippet declares is the array the bar renders, so
 * a reader who copies `TAB_ITEMS` out of the Code view gets the bar on screen —
 * icons, descriptions, badges, the disabled tab and all. Nothing here is random
 * or clock-dependent, which is what makes that claim checkable.
 *
 * `TabItem` itself is `react/src/components/Tabs.tsx:60-72`; the keys this
 * builder leaves out (`trailingAction`, `badgeColor` on some rows) are offered
 * by the Content knobs rather than hard-coded, so the reader can watch each one
 * appear in the array.
 */

/** Registry names only — a string icon goes through the kit's own renderer. */
const ICONS = ["Rocket", "ChartLine", "Shield", "Activity"] as const;

type Row = {
  id: string;
  label: string;
  description: string;
  badge?: string | number;
  badgeColor?: TrueColor;
  panel: string;
};

const ROWS: Row[] = [
  {
    id: "deployments",
    label: "Deployments",
    description: "Active release rings",
    badge: "Live",
    badgeColor: "emerald",
    panel: "Production runs v2.18.4 — deployed 3m ago, all rings healthy.",
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Requests per minute",
    badge: 12,
    badgeColor: "blue",
    panel: "4.1k requests in the last minute, p95 at 212 ms.",
  },
  {
    id: "alerts",
    label: "Alerts",
    description: "Unresolved pages",
    badge: 3,
    badgeColor: "amber",
    panel: "Two pages open on the edge fleet, one acknowledged.",
  },
  {
    id: "activity",
    label: "Activity",
    description: "Last 24 hours",
    panel: "Nine deploys, two rollbacks, one lock held since 09:12.",
  },
];

/** The ids, in order — the playground's `value`/`defaultValue` pickers list these. */
export const TAB_IDS = ROWS.map((row) => row.id);

/** id → the label the component renders inside the tab button. */
export const TAB_LABELS: Record<string, string> = Object.fromEntries(
  ROWS.map((row) => [row.id, row.label]),
);

const on = (value: unknown): boolean => value === true;

/**
 * The contextual actions of the first tab — `TabItemAction[]` (`Tabs.tsx:49-58`).
 * Deliberately no `onClick`: `Tabs` falls back to a no-op handler for an action
 * that has none, so what the Code view prints and what the bar mounts are the
 * same object with nothing left to explain.
 */
const actionsOf = (state: PlaygroundState): TabItem["actions"] => {
  const mode = String(state.actions ?? "icon");
  if (mode === "none") return undefined;
  if (mode === "node") {
    // `node` is the escape hatch: the kit renders it verbatim and ignores
    // `icon` and `onClick`, which is why this entry carries neither.
    return [
      {
        id: "filter",
        label: "Only failing rings",
        node: (
          <span className="rounded-full border border-neutral-300 px-2 py-0.5 text-[11px] text-neutral-500 dark:border-neutral-600 dark:text-neutral-400">
            Failing only
          </span>
        ),
      },
    ];
  }
  return [
    { id: "create", icon: "Add", label: "Create release" },
    {
      id: "sync",
      icon: "Reset",
      label: "Sync status",
      active: on(state.actionPressed),
    },
  ];
};

/**
 * The fixture, derived from the Content knobs. Keys a knob turned off are left
 * `undefined` rather than `false`, so they vanish from the printed array instead
 * of printing `panel: undefined`.
 */
export const tabsOf = (state: PlaygroundState): TabItem[] =>
  ROWS.map((row, index) => ({
    id: row.id,
    label: row.label,
    icon: on(state.withIcons) ? ICONS[index] : undefined,
    description: on(state.withDescriptions) ? row.description : undefined,
    badge: on(state.withBadges) ? row.badge : undefined,
    badgeColor: on(state.withBadges) ? row.badgeColor : undefined,
    disabled: state.disabledAt === row.id || undefined,
    trailingAction:
      on(state.withTrailing) && index === 1 ? (
        <Badge count="Draft" tone="amber" />
      ) : undefined,
    panel: on(state.withPanels) ? (
      <p className="text-sm text-neutral-600 dark:text-neutral-300">{row.panel}</p>
    ) : undefined,
    actions: index === 0 ? actionsOf(state) : undefined,
  }));

/** The components the printed fixture mounts — `jsx()` refuses an unnamed one. */
export const FIXTURE_NAMES: Record<string, unknown> = { Badge };
