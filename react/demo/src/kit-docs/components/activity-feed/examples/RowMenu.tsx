import {
  ActivityFeed,
  Button,
  Pill,
  type ActivityFeedItem,
  type MenuItem,
} from "@cjlapao/ui-kit";
import { useState } from "react";

const DEPLOY_MENU: MenuItem[] = [
  { id: "view", label: "View deployment", icon: "Eye" },
  { id: "copy", label: "Copy build id", icon: "Copy" },
  { id: "sep", type: "separator" },
  { id: "archive", label: "Archive release", icon: "Archive", danger: true },
];

const DEAL_MENU: MenuItem[] = [
  { id: "open", label: "Open deal", icon: "Eye" },
  { id: "stage", label: "Move to won", icon: "Check" },
  { id: "archive", label: "Archive deal", icon: "Archive", danger: true },
];

const POD_MENU: MenuItem[] = [
  { id: "logs", label: "Read the trace", icon: "Code" },
  { id: "restart", label: "Restart the pod", icon: "Restart", danger: true },
];

const BUILD_MENU: MenuItem[] = [
  { id: "artifacts", label: "Download artifacts", icon: "Archive" },
];

/**
 * The row's own kebab. One object — `menu`, the same `PanelMenu` a card's
 * corner takes — handed to the row's own `Panel`, so the kit draws the
 * `DotsVertical` trigger and the popup that hangs under it: disclosure
 * ARIA, outside-dismiss, Escape and typeahead are `Menu`'s, and the rows
 * come pre-tightened to `xs` and flush-right under the dots.
 *
 * The dots share the row's line, not a line of their own: an item that
 * names a `menu` has the row's content ride the Panel's `title` — Panel
 * renders a non-string title verbatim, so the dense row grammar stays the
 * feed's and the corner becomes the kit's. Two 4px consequences follow
 * from using Panel's real layout instead of fighting it: an opened row's
 * gap to its sub-rows is the content column's 16px where the body's 12px
 * used to sit, and the content gives up the body's `pr-1` thumb lane
 * because the kebab owns it — flush right at the padding edge, exactly
 * where a card's kebab already lives.
 *
 * `actions` stays what it always was — the caller's own right-side zone,
 * riding the content line beside the time — and the two coexist: the row
 * with the `Retry` button below has both.
 *
 * Two rows size their own handle. `size` is one word for both halves — the
 * dots and the popup under them lift together, on the `flag` row;
 * `menu.triggerSize` is the named half, the handle alone, on the disabled
 * `invite` row. Neither touches the row's density: every row here is the
 * feed's `xs` inset, dot and type, whatever its controls measure.
 */
export default function RowMenu() {
  const [last, setLast] = useState<string | null>(null);

  const items: ActivityFeedItem[] = [
    {
      id: "deploy",
      title: "deployed the release",
      actor: "CI",
      timestamp: "2m ago",
      tone: "blue",
      category: "deploys",
      code: "#412",
      // The named trigger: `triggerLabel` is the tooltip and the accessible
      // name, overruling the kit's one shared word ("More options") that both
      // kebabs — a card's and a row's — otherwise wear.
      menu: {
        items: DEPLOY_MENU,
        triggerLabel: "Deployment actions",
        onSelect: (item) => setLast(`Deployment actions → ${item.label} on #412`),
      },
    },
    {
      id: "deal",
      title: "closed as won",
      actor: "Sales Bot",
      timestamp: "18m ago",
      tone: "green",
      category: "crm",
      code: "DEAL-2211",
      count: 4,
      // The row has an `onClick`, so it is an action row: a press on the dots
      // activates neither it nor anything beside it. The popup dresses itself —
      // `tone` and `variant` are the popup's own, independent of the row
      // surface and of the card.
      onClick: () => {},
      menu: {
        items: DEAL_MENU,
        tone: "amber",
        variant: "tonal",
        onSelect: (item) => setLast(`Deal actions → ${item.label} on DEAL-2211`),
      },
    },
    {
      id: "query",
      title: "flagged a slow query",
      actor: "Watchdog",
      timestamp: "1h ago",
      tone: "amber",
      category: "alerts",
      description: "GET /api/invoices p95 crossed 1.2s on eu-west.",
      // Kebab and disclosure on one row. With no `onClick` the row *is* the
      // toggle, and the dots still never fold it — Panel's card-action guard
      // reads the press as a descendant control's. The sub-rows sit one step
      // in, under the line the dots share with the title.
      defaultExpanded: true,
      subItems: [
        { title: "profiled the plan", timestamp: "58m ago", code: "seq scan on invoices" },
        { title: "opened a follow-up", timestamp: "41m ago", tone: "rose", code: "DB-118" },
      ],
      menu: {
        items: POD_MENU,
        onSelect: (item) => setLast(`Row actions → ${item.label} on the slow query`),
      },
    },
    {
      id: "runner",
      title: "drained the runner pool",
      actor: "Ada",
      timestamp: "2h ago",
      tone: "violet",
      category: "deploys",
      // Chrome, not content: the kebab rides a custom body too. The `body`
      // override owns the content line; the dots take the corner beside it.
      body: (
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Pill size="sm" tone="violet">
              runners
            </Pill>
            <span className="min-w-0 truncate text-sm font-medium">
              drained the runner pool for the maintenance window
            </span>
            <span className="ms-auto shrink-0 text-xs tabular-nums text-neutral-400 dark:text-neutral-500">
              2h ago
            </span>
          </div>
        </div>
      ),
      menu: {
        items: BUILD_MENU,
        onSelect: (item) => setLast(`Runner actions → ${item.label}`),
      },
    },
    {
      id: "flag",
      title: "cleared the feature flag",
      actor: "Grace",
      timestamp: "3h ago",
      category: "crm",
      // Both grammars on one row: `actions` is the caller's zone on the
      // content line, `menu` is the kit's kebab in the corner.
      actions: (
        <Button size="xs" variant="outline" onClick={() => setLast("Re-ran the flag sync")}>
          Retry
        </Button>
      ),
      menu: {
        items: [{ id: "history", label: "Flag history", icon: "Eye" }],
        onSelect: (item) => setLast(`Flag actions → ${item.label}`),
      },
      // One word, both halves: the dots take a 32px box and their popup rows
      // come with them, so the handle and the thing it opens read as one
      // object. The row's own copy does not move — that is the feed's `xs`,
      // and it is `padding`'s question, not this one.
      size: "sm",
    },
    {
      id: "invite",
      title: "invited two reviewers",
      actor: "Grace",
      timestamp: "4h ago",
      category: "crm",
      // Inert on its own, and measured on its own: `triggerProps` is the
      // escape hatch onto the kebab's `IconButton` — a disabled one is the
      // row's own state, the feed never disables a row to get there — and
      // `triggerSize` is the named half of the scale, the handle stepping up
      // while the popup's rows stay at the resting `xs` Panel gives a corner
      // menu. `triggerProps.size` would beat both: that object spreads last,
      // because it is the general escape hatch.
      menu: {
        items: DEAL_MENU,
        triggerSize: "sm",
        triggerProps: { disabled: true },
      },
    },
    {
      id: "plain",
      title: "joined the workspace",
      actor: "Bot",
      timestamp: "5h ago",
      tone: "neutral",
      category: "crm",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-3">
      <ActivityFeed title="Deploy queue" items={items} />
      <p
        className="text-xs text-neutral-500 dark:text-neutral-400"
        aria-live="polite"
      >
        {last ?? "Open a row's kebab and pick a row — the popup's onSelect reports here."}
      </p>
    </div>
  );
}
