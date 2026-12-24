import React from "react";
import { Pill } from "@cjlapao/ui-kit";
import type { PanelListItem, TrueColor } from "@cjlapao/ui-kit";

/**
 * The rows this page plays with, kept as data rather than as eight
 * hand-written bodies. One record drives three things that must never
 * disagree: the element the preview mounts, the `taskRow(…)` call the Code
 * view prints beside it, and the `label` the grip and live region speak
 * (PanelList.tsx:110-111,:372-376,:936-938).
 *
 * The body is the caller's content — `PanelList` gives it no title, media,
 * badge or actions of its own (:41,:108-109), so everything a row *is* lives here:
 * a title, a one-line note, and a status `Pill`.
 */

export interface PanelListTaskSpec {
  /** Also the join key — the reorder splices the whole item by id (:636-637). */
  id: string;
  /** Shown as the row title, and carried as the item's `label`. */
  title: string;
  /** The second line — what the row is about, in one breath. */
  note: string;
  /** Status word inside the `Pill`. */
  badge: string;
  /** The `Pill`'s tone — its own, always; the drop ghost takes the ROW's resolved tone (:759-760), never this. */
  tone: TrueColor;
}

/** The eight tones the fixture reaches for — the helper's parameter union. */
export const TASK_TONES = [
  "emerald",
  "amber",
  "rose",
  "sky",
  "slate",
  "violet",
  "teal",
  "stone",
] as const;

export const TASK_SPECS: PanelListTaskSpec[] = [
  { id: "deploy", title: "Deploy the API", note: "Migrations, then a rolling restart", badge: "Ready", tone: "emerald" },
  { id: "review", title: "Review PR #482", note: "Two files, +214 −38", badge: "Waiting", tone: "amber" },
  { id: "triage", title: "Triage the 5xx spike", note: "p95 up 40% since 14:02", badge: "Urgent", tone: "rose" },
  { id: "backup", title: "Verify the nightly backup", note: "Snapshot 2026-06-11, 12.4 GB", badge: "Queued", tone: "sky" },
  { id: "changelog", title: "Write the changelog", note: "v0.2.9 → v0.3.0 highlights", badge: "Draft", tone: "slate" },
  { id: "keys", title: "Rotate the signing keys", note: "Expires in 9 days", badge: "Due Friday", tone: "violet" },
  { id: "bench", title: "Benchmark the search path", note: "Baseline 142ms on eu-west-1", badge: "Scheduled", tone: "teal" },
  { id: "prune", title: "Prune dangling images", note: "1.8 GB reclaimable on node-3", badge: "Idle", tone: "stone" },
];

export const TASK_COUNT = TASK_SPECS.length;

/**
 * The helper's *value* — `h.const` prints it after `const taskRow = `.
 * `taskRow` below builds the same element from the same arguments, so the
 * printed call and the mounted body cannot drift without the preview test
 * noticing.
 */
export const TASK_HELPER =
  '(title: string, note: string, badge: string, tone: "emerald" | "amber" | "rose" | "sky" | "slate" | "violet" | "teal" | "stone") => (\n' +
  '  <div className="flex items-center gap-3">\n' +
  '    <div className="min-w-0 flex-1">\n' +
  '      <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">{title}</p>\n' +
  '      <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">{note}</p>\n' +
  "    </div>\n" +
  '    <Pill size="xs" tone={tone}>{badge}</Pill>\n' +
  "  </div>\n" +
  ")";

/** The mounted body — the same element `taskRow`'s printed call builds. */
export const taskRow = (
  title: string,
  note: string,
  badge: string,
  tone: TrueColor,
): React.ReactNode => (
  <div className="flex items-center gap-3">
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
        {title}
      </p>
      <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
        {note}
      </p>
    </div>
    <Pill size="xs" tone={tone}>
      {badge}
    </Pill>
  </div>
);

/** The same body as source: the call that builds the element above. */
export const bodySource = (spec: PanelListTaskSpec): string =>
  `taskRow(${JSON.stringify(spec.title)}, ${JSON.stringify(
    spec.note,
  )}, ${JSON.stringify(spec.badge)}, ${JSON.stringify(spec.tone)})`;

const printedItem = (spec: PanelListTaskSpec, locked: boolean): string => {
  const fields = [
    `id: ${JSON.stringify(spec.id)}`,
    // The `label` is what the live region speaks — carried everywhere so the
    // announcements name rows instead of positions (:372-376,:936-938).
    `label: ${JSON.stringify(spec.title)}`,
    `body: ${bodySource(spec)}`,
  ];
  if (locked) fields.push("draggable: false");
  return `{ ${fields.join(", ")} }`;
};

/**
 * The items the preview mounts. `locked` pins the **deploy** row — not the
 * first row: a locked item stays a wall wherever the reader drags it, which
 * is what `draggable: false` actually means (:125-130,:390-420).
 */
export const taskItems = (count: number, locked: boolean): PanelListItem[] =>
  TASK_SPECS.slice(0, Math.max(0, Math.min(count, TASK_COUNT))).map(
    (spec, index) => ({
      id: spec.id,
      label: spec.title,
      body: taskRow(spec.title, spec.note, spec.badge, spec.tone),
      ...(locked && spec.id === "deploy" && index >= 0
        ? { draggable: false }
        : {}),
    }),
  );

/** The same items as the `ITEMS` literal the Code view prints. */
export const taskItemsSource = (count: number, locked: boolean): string => {
  const specs = TASK_SPECS.slice(0, Math.max(0, Math.min(count, TASK_COUNT)));
  if (specs.length === 0) return "[]";
  return `[\n${specs
    .map(
      (spec) =>
        `  ${printedItem(spec, locked && spec.id === "deploy")},`,
    )
    .join("\n")}\n]`;
};

/**
 * One appended page, built from the rows already on screen. `onLoadMore` owes
 * the list a *longer array with the same leading ids* — that prefix is exactly
 * what lets a page land mid-drag without cancelling it
 * (PanelList.tsx:512-536) — so the rows are copied and only their keys change.
 * The id suffix is load-bearing: an unsuffixed page would trip the duplicate-id
 * warning (:352-360) and leave two rows unresolvable for the reorder. The
 * `p{page}` `Pill` is the only thing that makes an arriving page visible,
 * because these rows are otherwise the same content the list already showed.
 *
 * The Code view prints this same function over its own `ITEMS`, so the page the
 * preview appends and the page the snippet describes cannot drift apart.
  */
export const taskPage = (base: PanelListItem[], page: number): PanelListItem[] =>
  base.map((item) => ({
    ...item,
    id: `${item.id}-p${String(page)}`,
    label:
      item.label === undefined
        ? item.label
        : `${item.label} · page ${String(page)}`,
    body: (
      <div className="flex w-full items-center gap-2">
        <Pill size="xs" tone="slate">{`p${String(page)}`}</Pill>
        <div className="min-w-0 flex-1">{item.body}</div>
      </div>
    ),
  }));

/** The same page as the `taskPage` declaration the Code view prints. */
export const TASK_PAGE_HELPER =
  "(base: PanelListItem[], page: number) =>\n" +
  "  base.map((item) => ({\n" +
  "    ...item,\n" +
  "    id: `${item.id}-p${String(page)}`,\n" +
  "    label: `${String(item.label)} · page ${String(page)}`,\n" +
  "    body: (\n" +
  '      <div className="flex w-full items-center gap-2">\n' +
  '        <Pill size="xs" tone="slate">{`p${String(page)}`}</Pill>\n' +
  '        <div className="min-w-0 flex-1">{item.body}</div>\n' +
  "      </div>\n" +
  "    ),\n" +
  "  }))";

/**
 * The host's own reaction to a committed reorder, mounted by the preview as
 * instrumentation beside its setter. A reorder the reader performed lands
 * here, so the preview test can prove `onReorder` is the only door the order
 * goes through (:634,:638) — the component never reorders its own `items`.
 * The printed snippet keeps the plain setter; this is what the *page* does
 * with the same call, the way an app would persist the order.
 */
export const reorderReports: string[][] = [];

export const reportReorder = (next: PanelListItem[]): void => {
  reorderReports.push(next.map((item) => item.id));
};
