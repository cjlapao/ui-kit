import { Badge, Progress, type TableColumn } from "@cjlapao/ui-kit";
import { createElement } from "react";
import type { PlaygroundState } from "../../shared/playground/schema";

/* ──────────────────────────────────────────────────────────────────────────────────
 * The stage contract.
 *
 * The playground's preview is a real `<Table>` in a real `<Panel>`; beside it sit a
 * few hidden spans that say what the rendered document actually holds — how many rows
 * the body drew, which header carries `aria-sort`, what the footer reads, what the
 * table last answered. Every claim in those spans is read out of the DOM after the
 * render, never inferred from the prop list, which is what lets the preview test
 * check the page instead of trusting it.
 * ────────────────────────────────────────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-table-stage";
export const ROOT_ATTR = "data-table-root";
export const REPORT_ATTR = "data-report";
export const CAPTION_ATTR = "data-stage-caption";

export const ROWS_REPORT = "rows";
export const HEADER_REPORT = "header";
export const FOOTER_REPORT = "footer";
export const EVENTS_REPORT = "events";

/**
 * `Table` ships no `kit-*` class of its own — it is Tailwind all the way down — so
 * the readers reach for the semantics instead: the real `<table>`, the `th` elements
 * with `scope="col"`, the group toggle's `role="button"` with `aria-expanded`, the
 * portaled menus' `data-slot`, the overlay's `role="status"`.
 */
export const SELECTORS = {
  table: "table",
  headerCell: 'thead th[scope="col"]',
  row: "tbody tr",
  cell: "tbody td",
  groupToggle: 'tbody [role="button"][aria-expanded]',
  status: '[role="status"]',
  skeleton: '[aria-busy="true"]',
  viewport: '[data-slot="table-viewport"]',
  pulse: ".animate-pulse",
  menu: '[data-slot="table-menu"]',
  scroller: '[style*="max-height"]',
  separator: '[role="separator"]',
  checkbox: 'input[type="checkbox"]',
  radio: 'input[type="radio"]',
} as const;

/** Every string the table speaks itself, verbatim from `common/i18n/builtIn/en.ts`. */
export const COPY = {
  empty: "No data to display",
  columns: "Columns",
  toggleColumnVisibility: "Toggle column visibility",
  groupBy: "Group by",
  configureGrouping: "Configure row grouping",
  stickyColumns: "Sticky columns",
  configureSticky: "Configure sticky columns",
  tableView: "Table view",
  panelView: "Panel view",
  switchToTableView: "Switch to table view",
  switchToPanelView: "Switch to panel view",
  clear: "Clear",
  none: "None",
  hidden: "hidden",
  showGroupHeader: "Show group header",
  clearAll: "Clear all",
  sortAscending: "Sort ascending",
  sortDescending: "Sort descending",
  clearSort: "Clear sort",
  toggleSort: "Toggle sort",
  expandGroup: "Expand group {name}",
  collapseGroup: "Collapse group {name}",
  showingResults: "Showing {from} to {to} of {total} results",
  perPage: "{size} per page",
  previous: "Previous",
  next: "Next",
  pageOf: "Page {page} of {pages}",
  loadMore: "Load more",
  loadingMore: "Loading more...",
  loadMoreError: "Could not load more items.",
  retryLoadMore: "Try again",
  endOfResults: "You have reached the end",
  loading: "Loading",
} as const;

/** German, for the one line the i18n topic quotes. */
export const COPY_DE = {
  empty: "Keine Daten anzuzeigen",
  showingResults: "Zeige {from} bis {to} von {total} Ergebnissen",
  perPage: "{size} pro Seite",
  columns: "Spalten",
} as const;

/* ──────────────────────────────────────────────────────────────────────────────────
 * The ledger. Twenty-four rows, written out, so the Code view prints the same rows
 * the reader can see and count — no generator, no clock, no randomness.
 * ────────────────────────────────────────────────────────────────────────────── */

export type ServiceRow = {
  id: string;
  service: string;
  owner: string;
  region: "eu-west" | "us-east" | "ap-south";
  channel: "stable" | "canary" | "beta";
  status: "healthy" | "degraded" | "paused";
  uptime: number;
  deploys: number;
};

const row = (
  id: string,
  service: string,
  owner: string,
  region: ServiceRow["region"],
  channel: ServiceRow["channel"],
  status: ServiceRow["status"],
  uptime: number,
  deploys: number,
): ServiceRow => ({ id, service, owner, region, channel, status, uptime, deploys });

export const LEDGER: ServiceRow[] = [
  row("api-gateway", "api-gateway", "platform", "eu-west", "stable", "healthy", 99.99, 42),
  row("billing", "billing", "payments", "eu-west", "stable", "degraded", 98.21, 17),
  row("search", "search", "discovery", "us-east", "stable", "healthy", 99.95, 26),
  row("notifications", "notifications", "comms", "us-east", "stable", "healthy", 99.87, 12),
  row("auth", "auth", "identity", "eu-west", "stable", "healthy", 100, 8),
  row("ledger", "ledger", "payments", "eu-west", "stable", "healthy", 99.98, 5),
  row("transcoder", "media-transcoder", "growth", "us-east", "beta", "degraded", 97.4, 31),
  row("webhooks", "webhooks", "comms", "us-east", "stable", "healthy", 99.91, 19),
  row("metrics", "metrics", "platform", "eu-west", "stable", "healthy", 99.93, 14),
  row("audit-log", "audit-log", "identity", "eu-west", "stable", "healthy", 99.97, 3),
  row("sessions", "sessions", "identity", "us-east", "canary", "healthy", 99.89, 22),
  row("exports", "exports", "payments", "ap-south", "stable", "paused", 96.5, 6),
  row("reports", "reports", "growth", "eu-west", "beta", "healthy", 99.6, 28),
  row("identity", "identity", "identity", "eu-west", "stable", "healthy", 99.99, 11),
  row("inventory", "inventory", "catalog", "ap-south", "stable", "healthy", 99.82, 15),
  row("pricing", "pricing", "catalog", "eu-west", "canary", "degraded", 98.9, 24),
  row("shipping", "shipping", "logistics", "ap-south", "stable", "healthy", 99.76, 9),
  row("analytics", "analytics", "growth", "us-east", "stable", "healthy", 99.9, 33),
  row("feature-flags", "feature-flags", "platform", "eu-west", "stable", "healthy", 99.96, 20),
  row("migrations", "migrations", "platform", "eu-west", "beta", "paused", 95.2, 4),
  row("scheduler", "scheduler", "platform", "us-east", "stable", "healthy", 99.94, 7),
  row("queue-drain", "queue-drain", "infra", "us-east", "canary", "degraded", 98.6, 16),
  row("cache-warmer", "cache-warmer", "infra", "ap-south", "beta", "healthy", 99.5, 13),
  row("status-page", "status-page", "infra", "eu-west", "stable", "healthy", 99.99, 2),
];

/** What `infiniteScroll` appends — fetched pages, written out rather than invented. */
export const LATER: ServiceRow[] = [
  row("rate-limiter", "rate-limiter", "infra", "eu-west", "stable", "healthy", 99.98, 6),
  row("schema-registry", "schema-registry", "platform", "us-east", "stable", "healthy", 99.92, 10),
  row("dead-letters", "dead-letters", "infra", "ap-south", "canary", "degraded", 98.05, 18),
  row("image-proxy", "image-proxy", "growth", "eu-west", "beta", "healthy", 99.7, 27),
  row("consent", "consent", "identity", "eu-west", "stable", "healthy", 99.99, 1),
  row("invoices", "invoices", "payments", "ap-south", "stable", "healthy", 99.88, 12),
];

export type FleetId = "ledger" | "handful" | "none";

export const fleetOf = (state: PlaygroundState): ServiceRow[] => {
  const which = String(state.dataset ?? "ledger");
  if (which === "none") return [];
  if (which === "handful") return LEDGER.slice(0, 3);
  return LEDGER;
};

/** The pool an infinite-scrolling table appends from, honouring the dataset. */
export const laterOf = (state: PlaygroundState): ServiceRow[] =>
  String(state.dataset ?? "ledger") === "ledger" ? LATER : [];

export const STATUS_LABELS: Record<ServiceRow["status"], string> = {
  healthy: "Healthy",
  degraded: "Degraded",
  paused: "Paused",
};

/** The one cell renderer the fixture uses; kept as data so snippet and stage agree. */
export const statusLabel = (r: ServiceRow): string => STATUS_LABELS[r.status];

/* ──────────────────────────────────────────────────────────────────────────────
 * The wide ledger.
 *
 * Six more columns than the table ships with, so the playground has a grid wide
 * enough to need a scrollbar and a command bar worth opening. They are *derived*
 * rather than written out: `LEDGER` stays eight fields wide, so the paging,
 * infinite-scroll and empty-state fixtures keep their one-line rows, and the extra
 * fields follow from the numbers a row already carries — a service at 97.4% uptime
 * is not also healthy at the 95th percentile. The hash settles what the row cannot
 * say, and being a hash rather than `Math.random()` it is the same on every reload:
 * a screenshot that changes means the table changed, not that the dice were rolled
 * again. Nothing here reads the clock, for the same reason.
 * ────────────────────────────────────────────────────────────────────────────── */

export type WideRow = ServiceRow & {
  tier: "gold" | "silver" | "bronze";
  version: string;
  p95: number;
  errorRate: number;
  lastDeploy: string;
  notes: string;
};

/** FNV-1a: a few instructions, no tables of constants, stable across reloads. */
const hashOf = (text: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  return h >>> 0;
};

const TIERS: readonly WideRow["tier"][] = ["gold", "silver", "bronze"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** What the bar under a p95 reads: 1.2s of tail latency is a full bar. */
export const p95Bar = (p95: number): number => Math.min(100, Math.round((p95 / 1200) * 100));

/** The hue a tier wears. Exported because the printed snippet names it. */
export const TIER_TONES: Record<WideRow["tier"], "amber" | "slate" | "orange"> = {
  gold: "amber",
  silver: "slate",
  bronze: "orange",
};

export const widen = (r: ServiceRow): WideRow => {
  const h = hashOf(r.id);
  const tail = r.status === "degraded" ? 480 + (h % 620) : r.status === "paused" ? 120 + (h % 180) : 90 + (h % 330);
  return {
    ...r,
    // A service at 100% over 42 deploys is not on the bronze tier.
    tier: r.uptime >= 99.9 ? TIERS[h % 2] : TIERS[1 + (h % 2)],
    version: `v${1 + (h % 4)}.${h % 12}.${Math.floor(h / 8) % 10}`,
    p95: tail,
    errorRate: Number(((100 - r.uptime) * (0.6 + (h % 50) / 80)).toFixed(2)),
    lastDeploy: `${1 + (h % 27)} ${MONTHS[h % 12]}`,
    notes: `${r.service} — ${r.channel} in ${r.region}, on-call ${r.owner}, incident ${1 + (h % 40)}d ago`,
  };
};

/** The fleet a wide table draws: the same rows, with the six extra fields filled in. */
export const wideOf = (rows: readonly ServiceRow[]): WideRow[] => rows.map(widen);

export const COLUMNS: TableColumn<ServiceRow>[] = [
  {
    id: "service",
    header: "Service",
    accessor: "service",
    sortable: true,
    groupable: true,
    minWidth: 220,
  },
  {
    id: "owner",
    header: "Owner",
    accessor: "owner",
    sortable: true,
    groupable: true,
    minWidth: 140,
  },
  {
    id: "region",
    header: "Region",
    accessor: "region",
    sortable: true,
    groupable: true,
    minWidth: 120,
  },
  {
    id: "channel",
    header: "Channel",
    accessor: "channel",
    sortable: true,
    groupable: true,
    minWidth: 110,
  },
  {
    id: "uptime",
    header: "Uptime",
    accessor: "uptime",
    sortable: true,
    align: "right",
    minWidth: 110,
    render: (r) => `${r.uptime.toFixed(2)}%`,
  },
  {
    id: "status",
    header: "Status",
    accessor: "status",
    sortable: true,
    groupable: false,
    minWidth: 130,
    render: statusLabel,
  },
];

/** Column ids the reader may group or sort by, in the order the table draws them. */
export const GROUPABLE_IDS = COLUMNS.filter((column) => column.groupable !== false).map(
  (column) => column.id,
);

/**
 * The six columns that only the wide ledger draws, and the twelve it draws when the
 * toggle is on. Their widths add ≈870px to the ≈830px the core six ask for, which is
 * what puts the table past the playground card and gives the wheel something to do.
 *
 * Every cell here returns JSX on purpose. A cell that returns a string is drawn
 * `whitespace-nowrap` by the table and can only be clipped; a JSX cell is drawn as
 * given, so `notes` can be the one column in the fixture that wraps instead of
 * truncating — and the widest honest thing in the table, which is the number the
 * measurement has to agree with.
 */
const EXTRA_COLUMNS: TableColumn<WideRow>[] = [
  {
    id: "tier",
    header: "Tier",
    accessor: "tier",
    sortable: true,
    groupable: true,
    minWidth: 110,
    render: (r) => createElement(Badge, { count: r.tier, tone: TIER_TONES[r.tier], variant: "soft", size: "sm" }),
  },
  {
    id: "version",
    header: "Version",
    accessor: "version",
    sortable: true,
    groupable: true,
    minWidth: 110,
    render: (r) => createElement("span", { className: "font-mono text-xs text-neutral-600 dark:text-neutral-400" }, r.version),
  },
  {
    id: "p95",
    header: "P95 latency",
    accessor: "p95",
    sortable: true,
    align: "right",
    minWidth: 150,
    sortValue: (r) => r.p95,
    render: (r) =>
      createElement(
        "span",
        { className: "flex items-center justify-end gap-2" },
        createElement("span", { className: "tabular-nums text-xs" }, `${r.p95} ms`),
        // The width lives on a wrapper, not on `Progress` itself: the track carries
        // `w-full` internally, and a `w-16` handed to the component loses to it, which
        // leaves a 100%-of-an-auto-width-span bar — measured at 0px.
        createElement(
          "span",
          { className: "w-16 shrink-0" },
          createElement(Progress, {
            value: p95Bar(r.p95),
            size: "xs",
            tone: r.p95 > 500 ? "rose" : "blue",
          }),
        ),
      ),
  },
  {
    id: "errorRate",
    header: "Error rate",
    accessor: "errorRate",
    sortable: true,
    align: "right",
    minWidth: 120,
    render: (r) => createElement("span", { className: "tabular-nums" }, `${r.errorRate.toFixed(2)}%`),
  },
  {
    id: "lastDeploy",
    header: "Last deploy",
    accessor: "lastDeploy",
    sortable: true,
    minWidth: 130,
  },
  {
    id: "notes",
    header: "Notes",
    accessor: "notes",
    sortable: true,
    minWidth: 250,
    render: (r) =>
      createElement(
        "span",
        { className: "block whitespace-normal text-xs leading-5 text-neutral-600 dark:text-neutral-400" },
        r.notes,
      ),
  },
];

/** The twelve-column ledger: the core six, then the six the wide table adds. */
export const WIDE_COLUMNS: TableColumn<WideRow>[] = [...COLUMNS, ...EXTRA_COLUMNS];

/**
 * The core six seen through the wide row. The playground draws one `<Table>` and
 * picks its column set from a toggle; typing both sets the same way is what lets it,
 * and slicing the array above keeps the six the very same objects rather than copies
 * that could drift from them.
 */
export const CORE_COLUMNS: TableColumn<WideRow>[] = WIDE_COLUMNS.slice(0, COLUMNS.length);

export const columnIds = (): string[] => COLUMNS.map((column) => column.id);

export const columnTitles = (): string[] => COLUMNS.map((column) => String(column.header));

/* ──────────────────────────────────────────────────────────────────────────────────
 * Raw readers. Every one returns `undefined` when the control is untouched, so an
 * untouched prop is absent from the DOM and from the printed snippet alike.
 * ────────────────────────────────────────────────────────────────────────────── */

const textOf = (state: PlaygroundState, id: string): string | undefined => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : undefined;
};

const boolOf = (state: PlaygroundState, id: string, fallback = false): boolean =>
  typeof state[id] === "boolean" ? (state[id] as boolean) : fallback;

const numOf = (state: PlaygroundState, id: string): number | undefined => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};

const pickOf = (state: PlaygroundState, id: string): string | undefined => textOf(state, id);

/** A choice whose `auto`/`none` sentinel means "the kit decides" → prop omitted. */
const pickUnless = (
  state: PlaygroundState,
  id: string,
  sentinels: readonly string[],
): string | undefined => {
  const value = pickOf(state, id);
  return value === undefined || sentinels.includes(value) ? undefined : value;
};

export const variantOf = (state: PlaygroundState): string =>
  pickOf(state, "variant") ?? "outlined";

export const toneOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "tone", ["none"]);

export const colorOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "color", ["auto"]);

export const panelVariantOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "panelVariant", ["auto"]);

export const panelToneOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "panelTone", ["auto"]);

export const panelCornerOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "panelCorner", ["auto"]);

export const cornerOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "corner", ["auto"]);

export const densityOf = (state: PlaygroundState): string =>
  pickOf(state, "density") ?? "default";

export const borderedOf = (state: PlaygroundState): boolean => boolOf(state, "bordered");
export const noBordersOf = (state: PlaygroundState): boolean => boolOf(state, "noBorders");
export const stripedOf = (state: PlaygroundState): boolean => boolOf(state, "striped");
export const hoverableOf = (state: PlaygroundState): boolean => boolOf(state, "hoverable", true);
export const stickyHeaderOf = (state: PlaygroundState): boolean => boolOf(state, "stickyHeader");
export const stickyActionsOf = (state: PlaygroundState): boolean =>
  boolOf(state, "stickyActions");
export const raisedSurfaceOf = (state: PlaygroundState): boolean =>
  boolOf(state, "raisedSurface");
export const fullHeightOf = (state: PlaygroundState): boolean => boolOf(state, "fullHeight");

export const loadingOf = (state: PlaygroundState): boolean => boolOf(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): string =>
  pickOf(state, "loaderType") ?? "spinner";
export const loaderProgressOf = (state: PlaygroundState): number | undefined =>
  numOf(state, "loaderProgress");
export const skeletonRowsOf = (state: PlaygroundState): number => numOf(state, "skeletonRows") ?? 6;
export const loadingMessageOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "loadingMessage");

export const sortColumnOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "defaultSort", ["none"]);
export const sortDirectionOf = (state: PlaygroundState): "asc" | "desc" =>
  pickOf(state, "sortDirection") === "asc" ? "asc" : "desc";
export const manualSortingOf = (state: PlaygroundState): boolean =>
  boolOf(state, "manualSorting");

export const headerTitleOf = (state: PlaygroundState): string => textOf(state, "headerTitle") ?? "";
export const hasHeaderActionsOf = (state: PlaygroundState): boolean =>
  boolOf(state, "headerActions");
export const hasFooterOf = (state: PlaygroundState): boolean => boolOf(state, "footer");

export const columnSelectorOf = (state: PlaygroundState): boolean =>
  boolOf(state, "showColumnSelector");
export const groupableOf = (state: PlaygroundState): boolean => boolOf(state, "groupable");
export const stickyPickerOf = (state: PlaygroundState): boolean =>
  boolOf(state, "userStickyColumns");
export const resizableOf = (state: PlaygroundState): boolean => boolOf(state, "resizableColumns");

export const groupByOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "groupBy", ["none"]);
export const defaultGroupByOf = (state: PlaygroundState): string | undefined =>
  pickUnless(state, "defaultGroupBy", ["none"]);
export const showGroupHeaderOf = (state: PlaygroundState): boolean =>
  boolOf(state, "showGroupHeader", true);
export const defaultGroupExpandedOf = (state: PlaygroundState): boolean =>
  boolOf(state, "defaultGroupExpanded", true);

export const paginationOnOf = (state: PlaygroundState): boolean => boolOf(state, "pagination");
export const pageSizeOf = (state: PlaygroundState): number => numOf(state, "pageSize") ?? 10;
export const infiniteScrollOf = (state: PlaygroundState): boolean =>
  boolOf(state, "infiniteScroll");

export const maxHeightOf = (state: PlaygroundState): number | undefined =>
  numOf(state, "maxHeight");

export const selectionOnOf = (state: PlaygroundState): boolean => boolOf(state, "selection");
export const rowClickOf = (state: PlaygroundState): boolean => boolOf(state, "rowClick");
export const rowHighlightOf = (state: PlaygroundState): boolean =>
  boolOf(state, "rowHighlight");
export const rowClassNameOf = (state: PlaygroundState): boolean =>
  boolOf(state, "rowClassName");

export const hideChannelOf = (state: PlaygroundState): boolean =>
  boolOf(state, "hideChannel");
export const widthOverrideOf = (state: PlaygroundState): boolean =>
  boolOf(state, "columnWidths");

export const panelViewOnOf = (state: PlaygroundState): boolean => boolOf(state, "panelItem");
export const panelMinItemWidthOf = (state: PlaygroundState): number | undefined =>
  numOf(state, "panelMinItemWidth");
export const panelGapOf = (state: PlaygroundState): number | undefined =>
  numOf(state, "panelGap");
export const defaultViewOf = (state: PlaygroundState): "table" | "panel" | undefined =>
  pickOf(state, "defaultView") === "panel" ? "panel" : undefined;

export const storageKeyOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "storageKey");
export const storagePrefixOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "storagePrefix");
export const STORAGE_PREFIX_DEFAULT = "ui-kit:table";

/* ──────────────────────────────────────────────────────────────────────────────────
 * Snippet helpers: the printed fixture, built from the objects the stage renders.
 * ────────────────────────────────────────────────────────────────────────────── */

const literal = (value: string | number | boolean | null): string =>
  typeof value === "string" ? JSON.stringify(value) : String(value);

export const rowsLiteral = (rows: readonly ServiceRow[]): string =>
  rows.length === 0
    ? "[]"
    : `[\n${rows
    .map(
      (each) =>
        `  { id: ${literal(each.id)}, service: ${literal(each.service)}, owner: ${literal(
          each.owner,
        )}, region: ${literal(each.region)}, channel: ${literal(each.channel)}, status: ${literal(
          each.status,
        )}, uptime: ${each.uptime}, deploys: ${each.deploys} },`,
    )
      .join("\n")}\n]`;

/**
 * How a rendered cell is spelled in the snippet, keyed by column id. The stage draws
 * these cells through `createElement`, which no reader wants to copy; this is the
 * same markup said the way they would write it. `tableSnippet.test.ts` checks the
 * words here still name every field the wide row carries, so the two cannot drift
 * apart unnoticed.
 */
const PRINTED_RENDER: Record<string, string> = {
  uptime: "render: (r) => `${r.uptime.toFixed(2)}%`",
  status: "render: statusLabel",
  tier: 'render: (r) => <Badge count={r.tier} tone={TIER_TONES[r.tier]} variant="soft" size="sm" />',
  version: 'render: (r) => <span className="font-mono text-xs">{r.version}</span>',
  p95:
    "render: (r) => (\n" +
    '        <span className="flex items-center justify-end gap-2">\n' +
    '          <span className="tabular-nums text-xs">{r.p95} ms</span>\n' +
    '          <span className="w-16 shrink-0">\n' +
    '            <Progress value={p95Bar(r.p95)} size="xs" tone={r.p95 > 500 ? "rose" : "blue"} />\n' +
    "          </span>\n" +
    "        </span>\n" +
    "      )",
  errorRate: 'render: (r) => <span className="tabular-nums">{r.errorRate.toFixed(2)}%</span>',
  notes: 'render: (r) => <span className="block whitespace-normal text-xs leading-5">{r.notes}</span>',
};

/** The column array, printed field by field from the objects the preview uses. */
export const columnsLiteral = (wide = false): string => {
  const columns: readonly TableColumn<WideRow>[] = wide
    ? WIDE_COLUMNS
    : (COLUMNS as readonly TableColumn<WideRow>[]);
  return `[\n${columns.map((column) => {
    const entries: string[] = [
      `id: ${literal(column.id)}`,
      `header: ${literal(String(column.header))}`,
    ];
    if (typeof column.accessor === "string") entries.push(`accessor: ${literal(column.accessor)}`);
    if (column.sortable) entries.push("sortable: true");
    if (column.groupable === false) entries.push("groupable: false");
    if (column.align) entries.push(`align: ${literal(column.align)}`);
    if (column.minWidth !== undefined) entries.push(`minWidth: ${column.minWidth}`);
    if (column.width !== undefined)
      entries.push(`width: ${typeof column.width === "number" ? column.width : literal(String(column.width))}`);
    if (column.sticky) entries.push(`sticky: ${literal(column.sticky)}`);
    if (column.defaultHidden) entries.push("defaultHidden: true");
    const printed = PRINTED_RENDER[column.id];
    if (printed) entries.push(printed);
    return `  { ${entries.join(", ")} },`;
  }).join("\n")}\n]`;
};

/**
 * The wide ledger's own declarations, printed verbatim when the reader turns the
 * wide table on — the type, the two helpers its cells call, and `widen` itself. Hand
 * written rather than `widen.toString()`, because a production build minifies and a
 * minified function is not a snippet; the test that keys `WideRow`'s fields against
 * what `widen` actually returns is what keeps this honest.
 */
export const WIDE_ROW_TYPE_SOURCE =
  'type WideRow = ServiceRow & {\n' +
  '  tier: "gold" | "silver" | "bronze";\n' +
  "  version: string;\n" +
  "  p95: number;\n" +
  "  errorRate: number;\n" +
  "  lastDeploy: string;\n" +
  "  notes: string;\n" +
  "};";

export const WIDE_SOURCE =
  "const TIERS: readonly WideRow[\"tier\"][] = [\"gold\", \"silver\", \"bronze\"];\n" +
  "const TIER_TONES: Record<WideRow[\"tier\"], \"amber\" | \"slate\" | \"orange\"> = {\n" +
  "  gold: \"amber\",\n" +
  "  silver: \"slate\",\n" +
  "  bronze: \"orange\",\n" +
  "};\n" +
  "const MONTHS = [\"Jan\", \"Feb\", \"Mar\", \"Apr\", \"May\", \"Jun\", \"Jul\", \"Aug\", \"Sep\", \"Oct\", \"Nov\", \"Dec\"];\n" +
  "\n" +
  "// 1.2s of tail latency fills the bar.\n" +
  "const p95Bar = (p95: number): number => Math.min(100, Math.round((p95 / 1200) * 100));\n" +
  "\n" +
  "// FNV-1a, so the same service gets the same tier on every reload.\n" +
  "const hashOf = (text: string): number => {\n" +
  "  let h = 0x811c9dc5;\n" +
  "  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);\n" +
  "  return h >>> 0;\n" +
  "};\n" +
  "\n" +
  "// The six columns the wide ledger draws are read off the row, not stored beside it.\n" +
  "const widen = (r: ServiceRow): WideRow => {\n" +
  "  const h = hashOf(r.id);\n" +
  "  const tail = r.status === \"degraded\" ? 480 + (h % 620) : r.status === \"paused\" ? 120 + (h % 180) : 90 + (h % 330);\n" +
  "  return {\n" +
  "    ...r,\n" +
  "    tier: r.uptime >= 99.9 ? TIERS[h % 2] : TIERS[1 + (h % 2)],\n" +
  "    version: `v${1 + (h % 4)}.${h % 12}.${Math.floor(h / 8) % 10}`,\n" +
  "    p95: tail,\n" +
  "    errorRate: Number(((100 - r.uptime) * (0.6 + (h % 50) / 80)).toFixed(2)),\n" +
  "    lastDeploy: `${1 + (h % 27)} ${MONTHS[h % 12]}`,\n" +
  "    notes: `${r.service} — ${r.channel} in ${r.region}, on-call ${r.owner}, incident ${1 + (h % 40)}d ago`,\n" +
  "  };\n" +
  "};";

/** The status renderer, printed next to the columns that reference it. */
export const STATUS_LABELS_SOURCE =
  "const STATUS_LABELS: Record<ServiceRow[\"status\"], string> = { healthy: \"Healthy\", degraded: \"Degraded\", paused: \"Paused\" };\nconst statusLabel = (r: ServiceRow): string => STATUS_LABELS[r.status];";

export const rowsNote = (state: PlaygroundState): string => {
  const which = String(state.dataset ?? "ledger");
  if (which === "none") return "no rows at all — the table answers with its own empty state";
  if (which === "handful") return "three rows, so the empty and short-table treatments stay visible";
  return "twenty-four rows, written out rather than generated, so the snippet is the table";
};

/* ──────────────────────────────────────────────────────────────────────────────────
 * The API table. One row per prop the component accepts, types and defaults taken
 * from `TableProps<T>` and `TableColumn<T>` in react/src/components/Table.tsx.
 * ────────────────────────────────────────────────────────────────────────────── */

export type PropRow = {
  name: string;
  type: string;
  default?: string;
  description: string;
};

export const TABLE_PROPS: PropRow[] = [
  {
    name: "columns",
    type: "TableColumn&lt;T&gt;[]",
    description:
      "What the table draws, in the order it draws it. See the column table below. Omit it and only a &quot;panelItem&quot; view can render.",
  },
  {
    name: "data",
    type: "T[]",
    description:
      "The rows. Required, along with &quot;columns&quot;. Sorting, grouping and pagination all act on these rows locally unless &quot;manualSorting&quot; says otherwise.",
  },
  {
    name: "selectedItems",
    type: "T[]",
    description:
      "The rows to wash as selected. The table never changes selection on its own &mdash; it only paints what the caller holds, so pair it with &quot;rowKey&quot; for the wash to survive a re-sort.",
  },
  {
    name: "rowKey",
    type: "(row, index) =&gt; string | number",
    description:
      "How a row is identified across sorts, pages and appends. Without it the table falls back to the row&rsquo;s position, which moves.",
  },
  {
    name: "variant",
    type: "TableVariant (SurfaceVariant)",
    default: "&quot;outlined&quot;",
    description:
      "The container surface, drawn by Panel &mdash; the same eight treatments as every other card, so a table reads identically to the Panel beside it.",
  },
  {
    name: "density",
    type: "TableDensity",
    default: "&quot;default&quot;",
    description:
      "How tight the cells sit: &quot;default&quot;, &quot;compact&quot; or &quot;minimal&quot;. Orthogonal to &quot;variant&quot; &mdash; compact on glass reads the same as compact on an outlined card.",
  },
  {
    name: "bordered",
    type: "boolean",
    default: "false",
    description:
      "Draws grid lines between cells &mdash; a vertical rule per column plus a stronger rule under the header. &quot;noBorders&quot; still wins when both are set.",
  },
  {
    name: "corner",
    type: "SurfaceCorner",
    default: "&quot;auto&quot; &mdash; the theme&rsquo;s container corner",
    description: "The container&rsquo;s radius, on the shared surface corner scale.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Forces the body Panel at least the first nested-panels depth step, so a tinted card stays visible on a matching background.",
  },
  {
    name: "tone",
    type: "PanelTone (TrueColor | &quot;none&quot;)",
    default: "&quot;none&quot;",
    description:
      "The palette tone of the header band and the accents. &quot;none&quot; is the shipped default: an untinted header and a neutral interior. A named tone washes the header, the zebra, the hover, the selected row and the controls.",
  },
  {
    name: "panelVariant",
    type: "&quot;auto&quot; | SurfaceVariant",
    default: "&quot;auto&quot;",
    description:
      "The surface of the toolbar menus. &quot;auto&quot; follows the table&rsquo;s variant, except that a glass table&rsquo;s menus land on &quot;default&quot; &mdash; the kit&rsquo;s frosted popup surface, which stays readable over any page.",
  },
  {
    name: "panelTone",
    type: "&quot;auto&quot; | PanelTone",
    default: "&quot;auto&quot;",
    description: "The tone of the toolbar menus. &quot;auto&quot; follows the table&rsquo;s tone.",
  },
  {
    name: "panelCorner",
    type: "SurfaceCorner",
    default: "&quot;auto&quot;",
    description: "The radius of the toolbar menus. &quot;auto&quot; follows the table&rsquo;s corner.",
  },
  {
    name: "color",
    type: "TrueColor",
    default: "the table&rsquo;s tone; a tone-less table is neutral",
    description:
      "Control-only accent: the sort indicators, group dots, badges, pagination, selected and highlighted rows, focus rings and resize guide &mdash; tinted independently of the card.",
  },
  { name: "striped", type: "boolean", default: "false", description: "Zebra stripes on alternate data rows, washed in the table&rsquo;s tone." },
  { name: "noBorders", type: "boolean", default: "false", description: "Drops every internal rule, including the one &quot;bordered&quot; draws." },
  { name: "hoverable", type: "boolean", default: "true", description: "Fills a row as the pointer crosses it, one shade per zebra parity so a hovered row never reads as a group header." },
  { name: "stickyHeader", type: "boolean", default: "false", description: "Pins the header row while the body scrolls." },
  {
    name: "stickyActions",
    type: "boolean",
    default: "false",
    description:
      "Pins the last column to the right edge so it stays visible while the rest scrolls sideways, with a separator rule added for the reader.",
  },
  { name: "loading", type: "boolean", default: "false", description: "Marks the body region &quot;aria-busy&quot; and shows the loading treatment named by &quot;loaderType&quot;." },
  {
    name: "loadingMessage",
    type: "string",
    description:
      "Names the loading overlay for assistive technology. Without it the overlay carries no label, only the &quot;aria-busy&quot; on the region.",
  },
  {
    name: "loaderType",
    type: 'TableLoaderType (&quot;spinner&quot; | &quot;progress&quot; | &quot;skeleton&quot;)',
    default: "&quot;spinner&quot;",
    description:
      "&quot;spinner&quot; and &quot;progress&quot; pin a Loader over the card while the content scrolls beneath it; &quot;skeleton&quot; replaces the rows with pulsing placeholders shaped like the table.",
  },
  {
    name: "loaderProgress",
    type: "number",
    description:
      "The percentage the progress loader publishes as &quot;aria-valuenow&quot;. Only meaningful with &quot;loaderType&quot;: &quot;progress&quot;.",
  },
  {
    name: "skeletonRows",
    type: "number",
    default: "6",
    description: "How many placeholder rows the skeleton draws.",
  },
  {
    name: "emptyState",
    type: "ReactNode",
    default: "the kit&rsquo;s own &quot;No data to display&quot;",
    description: "Replaces the empty-state cell in both the table and the panel view.",
  },
  {
    name: "sortState",
    type: "TableSortState | null",
    description:
      "Controlled sort. &quot;null&quot; clears it; &quot;undefined&quot; means uncontrolled, so the two must not be confused. The sorted header carries &quot;aria-sort&quot;.",
  },
  {
    name: "defaultSort",
    type: "TableSortState",
    description:
      "The sort the uncontrolled table opens with &mdash; &quot;{ columnId, direction }&quot;. The header cycles ascending, descending, cleared.",
  },
  {
    name: "onSortChange",
    type: "(sort: TableSortState | null) =&gt; void",
    description: "Fires whenever the reader changes the sort, including the clear.",
  },
  {
    name: "headerActions",
    type: "ReactNode",
    description: "Rendered in the header bar, after the title and before the menu buttons.",
  },
  {
    name: "footer",
    type: "ReactNode",
    description:
      "Replaces the footer entirely &mdash; including the pagination readout, which is why a custom footer hides it.",
  },
  {
    name: "pagination",
    type: "TablePaginationState",
    description:
      "A controlled &quot;{ page, pageSize, total, onPageChange, onPageSizeChange }&quot; draws the footer: a localized &quot;Showing X to Y of Z results&quot;, a page-size select and Previous / Next.",
  },
  {
    name: "infiniteScroll",
    type: "TableInfiniteScrollState",
    description:
      "&quot;{ hasMore, onLoadMore, rootMargin?, onError?, resetKey?, showEndMarker? }&quot; appends pages near the body bottom (320px before it by default) instead of paging. Takes precedence over &quot;pagination&quot;. The end marker appears only when the rows actually overflow the body.",
  },
  {
    name: "maxHeight",
    type: "string | number",
    description:
      "Caps the header-and-body region; the body then scrolls on both axes inside a ScrollArea while the header and footer stay put.",
  },
  {
    name: "onRowClick",
    type: "(row, index) =&gt; void",
    description:
      "Makes a row a pointer target. It is a click handler on the row, not a second widget: the row stays a row, and keyboard users reach whatever control the cell holds.",
  },
  {
    name: "rowClassName",
    type: "(row, index) =&gt; string",
    description: "Extra classes per row.",
  },
  {
    name: "rowHoverClassName",
    type: "(row, index) =&gt; string | undefined",
    description:
      "Replaces the default hover fill for one row, applied to every cell so the row shifts as one. AccessMatrix uses it so a group row hovers uniformly.",
  },
  {
    name: "rowHighlight",
    type: "(row, index) =&gt; boolean",
    description:
      "Marks a row as new or updated: an intense accent fill plus a pulsing left border. It answers a predicate, so nothing about the data has to change.",
  },
  { name: "className", type: "string", description: "Extra classes on the outer container." },
  { name: "tableClassName", type: "string", description: "Extra classes on the &quot;&lt;table&gt;&quot; element." },
  { name: "bodyClassName", type: "string", description: "Extra classes on the body scroll region." },
  { name: "style", type: "CSSProperties", description: "Inline styles on the outer container." },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description:
      "Fills a bounded parent in both dimensions and lets only the body scroll. In a flex or grid parent, give that parent min-height: 0 and min-width: 0 or it will not shrink.",
  },
  {
    name: "manualSorting",
    type: "boolean",
    default: "false",
    description:
      "The header still cycles the sort and fires &quot;onSortChange&quot;, but the table stops re-ordering &quot;data&quot; &mdash; for server-side sorting, where the caller re-fetches.",
  },
  {
    name: "headerTitle",
    type: "string",
    default: "&quot;&quot;",
    description:
      "A caption at the left of the header bar. The bar itself only appears once the table has something else to hold: menu buttons, the view toggle or the caller's &quot;headerActions&quot;.",
  },
  {
    name: "columnVisibility",
    type: "Record&lt;string, boolean&gt;",
    description:
      "The starting visibility per column id. Serialise with JSON.stringify to save it, parse and pass back to restore; &quot;onColumnVisibilityChange&quot; is the writer.",
  },
  {
    name: "onColumnVisibilityChange",
    type: "(visibility: Record&lt;string, boolean&gt;) =&gt; void",
    description: "Fires with the whole map whenever the reader hides or shows a column.",
  },
  {
    name: "showColumnSelector",
    type: "boolean",
    default: "false",
    description:
      "Shows the Columns button that opens the visibility menu. Hidden unless asked for &mdash; a table with nothing to hide should not offer a menu.",
  },
  {
    name: "resizableColumns",
    type: "boolean",
    default: "false",
    description:
      "Adds a drag handle to each header edge; a column opts out with &quot;resizable: false&quot;. The handle is a &quot;role=separator&quot; and a full-height guide tracks the drag.",
  },
  {
    name: "columnWidths",
    type: "Record&lt;string, number&gt;",
    description: "Starting width per column id, in pixels. The writer is &quot;onColumnWidthChange&quot;.",
  },
  {
    name: "onColumnWidthChange",
    type: "(widths: Record&lt;string, number&gt;) =&gt; void",
    description: "Fires when a drag ends, with the complete map.",
  },
  {
    name: "panelItem",
    type: "(row, index) =&gt; ReactNode",
    description:
      "Renders each row as a card. Given alongside &quot;columns&quot;, a table/panel toggle appears in the header.",
  },
  {
    name: "defaultView",
    type: '&quot;table&quot; | &quot;panel&quot;',
    default: "&quot;table&quot;",
    description: "Which of the two views the toggle opens on. Only meaningful with &quot;panelItem&quot;.",
  },
  {
    name: "onViewChange",
    type: "(view: &quot;table&quot; | &quot;panel&quot;) =&gt; void",
    description: "Fires when the reader switches views.",
  },
  {
    name: "panelGridClassName",
    type: "string",
    default: "a 1&ndash;3 column responsive grid",
    description: "Classes for the card grid.",
  },
  {
    name: "panelMinItemWidth",
    type: "string | number",
    description:
      "The narrowest a card may be. The grid then uses CSS auto-fill to place as many columns as fit, with no breakpoints; applied as an inline style so it cannot be overridden by accident.",
  },
  { name: "panelMaxItemWidth", type: "string | number", description: "The widest a card may grow, so cards do not stretch across a wide container. Only read with &quot;panelMinItemWidth&quot;." },
  { name: "panelGap", type: "string | number", default: "&quot;1rem&quot;", description: "The gap between cards when &quot;panelMinItemWidth&quot; is set, applied inline for the same reason." },
  {
    name: "panelDeduplicateBy",
    type: "(row) =&gt; string | number",
    description:
      "In the card view, keeps only the first row per key &mdash; for a flattened list that should read as one card per entity.",
  },
  {
    name: "groupBy",
    type: "string",
    description:
      "Groups by a column id and keeps the reader from changing it. Set it and the grouping menu disappears; leave it unset and &quot;groupable&quot; hands the choice over.",
  },
  {
    name: "groupable",
    type: "boolean",
    default: "false",
    description:
      "Shows the grouping button that lets the reader pick a column at runtime. Only effective when &quot;groupBy&quot; is not set.",
  },
  {
    name: "defaultGroupBy",
    type: "string",
    description: "The reader&rsquo;s starting group column, for a persisted value. Ignored when &quot;groupBy&quot; is set.",
  },
  {
    name: "showGroupHeader",
    type: "boolean",
    default: "true",
    description: "Draws a band above each group naming it and counting its rows.",
  },
  {
    name: "defaultGroupExpanded",
    type: "boolean",
    default: "true",
    description: "Whether groups start open. The toggle is a &quot;role=button&quot; carrying &quot;aria-expanded&quot;.",
  },
  {
    name: "onGroupByChange",
    type: "(columnId: string | null) =&gt; void",
    description: "Fires when the reader changes or clears the grouping. The persistence hook.",
  },
  {
    name: "userStickyColumns",
    type: "boolean",
    default: "false",
    description: "Shows the pin menu that lets the reader pin individual columns left or right.",
  },
  {
    name: "defaultStickyColumns",
    type: "Record&lt;string, &quot;left&quot; | &quot;right&quot;&gt;",
    description: "The reader&rsquo;s starting pins, for a persisted value.",
  },
  {
    name: "onStickyColumnsChange",
    type: "(config: Record&lt;string, &quot;left&quot; | &quot;right&quot;&gt;) =&gt; void",
    description: "Fires when a pin changes.",
  },
  {
    name: "tableSettings",
    type: "TableSettings",
    description:
      "One snapshot of everything the reader configures. Wins over &quot;columnVisibility&quot;, &quot;columnWidths&quot;, &quot;defaultView&quot;, &quot;defaultGroupBy&quot; and &quot;defaultStickyColumns&quot;, so it is how a saved table comes back.",
  },
  {
    name: "onTableSettingsChange",
    type: "(settings: TableSettings) =&gt; void",
    description:
      "One handler for every setting change instead of five. Stays an observer even when &quot;storageKey&quot; persists on its own.",
  },
  {
    name: "storageKey",
    type: "string",
    description:
      "Turns on built-in persistence: the table restores its snapshot on mount and writes it after every change, under &quot;{storagePrefix}:{storageKey}&quot;. An explicit &quot;tableSettings&quot; still wins on mount. Omit it and the table stores nothing.",
  },
  {
    name: "storagePrefix",
    type: "string",
    default: "&quot;ui-kit:table&quot;",
    description: "The namespace the composed storage key starts with.",
  },
  {
    name: "storage",
    type: "TableStorageAdapter",
    default: "a localStorage wrapper that never throws",
    description:
      "Anything with getItem / setItem / removeItem &mdash; sessionStorage, a mock, an IndexedDB adapter.",
  },
];

export const COLUMN_PROPS: PropRow[] = [
  { name: "id", type: "string", description: "The column&rsquo;s key: how visibility, widths, pins and grouping all refer to it." },
  { name: "header", type: "ReactNode", description: "The caption in the header cell." },
  { name: "accessor", type: "keyof T | (row, index) =&gt; ReactNode", description: "Where the cell&rsquo;s value comes from." },
  { name: "render", type: "(row, index) =&gt; ReactNode", description: "Replaces the cell for a row. A string or number result is truncated with a tooltip on real overflow." },
  { name: "sortValue", type: "(row) =&gt; string | number", description: "The value to sort on when &quot;render&quot; returns something that is not comparable." },
  { name: "width", type: "string | number", description: "A fixed width." },
  { name: "minWidth", type: "string | number", description: "The narrowest the column may be dragged or squeezed." },
  { name: "maxWidth", type: "string | number", description: "The widest it may be." },
  { name: "align", type: '&quot;left&quot; | &quot;center&quot; | &quot;right&quot;', default: "&quot;left&quot;", description: "The text and flex alignment of the cell. Physical, not logical: a right-aligned column stays on the right in RTL." },
  { name: "sortable", type: "boolean", default: "false", description: "The header becomes a button that cycles ascending, descending, cleared, and publishes &quot;aria-sort&quot;." },
  { name: "tooltip", type: "string", description: "A tooltip over the header." },
  { name: "className", type: "string", description: "Classes on every body cell of the column." },
  { name: "headerClassName", type: "string", description: "Classes on the header cell." },
  { name: "sticky", type: '&quot;left&quot; | &quot;right&quot;', description: "Pins the column from the start; the reader&rsquo;s own pins come from &quot;userStickyColumns&quot;." },
  { name: "isActionsColumn", type: "boolean", default: "false", description: "Excludes the column from every user menu &mdash; hide/show, group by, sticky." },
  { name: "defaultHidden", type: "boolean", default: "false", description: "Starts hidden but stays available in the Columns menu." },
  { name: "hideable", type: "boolean", default: "true", description: "False keeps it out of the visibility menu." },
  { name: "groupable", type: "boolean", default: "true", description: "False keeps it out of the group-by picker." },
  { name: "resizable", type: "boolean", default: "true", description: "False keeps the drag handle off this column even when the table allows resizing." },
  {
    name: "groupValue",
    type: "(row) =&gt; string",
    description:
      "The group key and label when this column is the active group-by. Needed when &quot;render&quot; returns JSX, which would otherwise read as &quot;[object Object]&quot;; falls back to the accessor, then &quot;sortValue&quot;, then a primitive render result.",
  },
  {
    name: "stickyBackground",
    type: "string",
    default: "&quot;bg-white dark:bg-neutral-900&quot;",
    description: "The fill that keeps a sticky cell opaque over scrolled content; &quot;bg-transparent&quot; lets the row show through.",
  },
  { name: "stickyBackgroundFn", type: "(row, index) =&gt; string | undefined", description: "Per-row variant of &quot;stickyBackground&quot;; returning undefined falls back to the static one." },
];
