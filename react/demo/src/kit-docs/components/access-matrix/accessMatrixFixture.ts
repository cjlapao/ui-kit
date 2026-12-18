import type { AccessMatrixPermission } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/* ──────────────────────────────────────────────────────────────────────────────────
 * The one source of truth for the Access Matrix page: the permission list every demo
 * draws from, the words the component itself prints, the selectors the preview tests
 * reach through, and the raw readers both the preview and the Code view share.
 *
 * Nothing here is invented. `ACCESS_MATRIX_PROPS` mirrors the destructuring at the top
 * of react/src/components/AccessMatrix.tsx, `COPY` mirrors the strings hard-coded in
 * that file, and every reader below returns `undefined` for a control the reader has
 * not moved — so an untouched control neither reaches the component nor the snippet.
 * ────────────────────────────────────────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-access-matrix-stage";
export const ROOT_ATTR = "data-matrix-root";
export const REPORT_ATTR = "data-report";
export const CAPTION_ATTR = "data-stage-caption";

export const GRID_REPORT = "grid";
export const CELLS_REPORT = "cells";
export const FOLD_REPORT = "folds";

/** Where the component's own words can be found in the DOM. */
export const SELECTORS = {
  panel: "section[data-variant]",
  table: "table",
  headerCell: 'thead th[scope="col"]',
  row: "tbody tr",
  /** Group rows are the only ones `AccessMatrix` marks `select-none`. */
  groupRow: 'tbody tr[class*="select-none"]',
  dataRow: 'tbody tr:not([class*="select-none"])',
  enabled: '[aria-label="Enabled"]',
  disabled: '[aria-label="Disabled"]',
  partial: '[aria-label="Partial"]',
  na: '[aria-label="Not applicable"]',
  /** Cells whose tick or dash has stepped aside for a word. */
  texted: '[data-access-cell="value"]',
  stickyCell: 'td[class*="sticky"]',
  skeleton: ".animate-pulse",
  status: '[role="status"]',
  progress: '[role="progressbar"]',
  moreButton: "div.mt-3 button",
  badge: "tbody span[class*='min-w-']",
  /** The body cell the table paints when there is nothing to draw. */
  emptyCell: "td[colspan]",
} as const;

/* The DOM readers both the stage and its tests share. The empty state is itself a row
 * of the body — one spanning cell — so it is filtered out here rather than at each
 * call site, and neither side can count it as a resource row. */

const said = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").replace(/\s+/g, " ").trim();

export const groupRowsOf = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(SELECTORS.groupRow));

export const dataRowsOf = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(SELECTORS.dataRow)).filter(
    (row) => row.querySelector(SELECTORS.emptyCell) === null,
  );

export const emptyLineOf = (root: HTMLElement): string =>
  said(root.querySelector(SELECTORS.emptyCell));

export const headerLabelsOf = (root: HTMLElement): string[] =>
  Array.from(root.querySelectorAll<HTMLElement>(SELECTORS.headerCell)).map(said);

export const buttonLabelOf = (root: HTMLElement): string | null =>
  root.querySelector<HTMLElement>(SELECTORS.moreButton) === null
    ? null
    : said(root.querySelector(SELECTORS.moreButton));

/** The role a fold stands for, read from the fold itself rather than from the data. */
export const foldNameOf = (row: HTMLElement): string => {
  const label = row.querySelector("span > span");
  return said(label ?? row);
};

export const foldIsOpen = (row: HTMLElement): boolean =>
  row.querySelector('svg[class*="rotate-90"]') !== null;

export const foldCountOf = (row: HTMLElement): string => {
  const badge = row.querySelector<HTMLElement>(SELECTORS.badge);
  return said(badge);
};

/** The words `AccessMatrix` prints itself. None of them come from the kit dictionary. */
export const COPY = {
  resourceColumn: "Resource",
  empty: "No permissions to display",
  showLess: "Show less",
  enabled: "Enabled",
  disabled: "Disabled",
  partial: "Partial",
  na: "Not applicable",
} as const;

export const showMoreLabel = (hidden: number): string =>
  `Show ${hidden} more ${hidden === 1 ? "group" : "groups"}`;

/* ──────────────────────────────────────────────────────────────────────────────────
 * The fixture. One flat list, the only shape the component takes: a row per
 * (group, resource, action) triple, in the order the columns and folds should appear.
 * ────────────────────────────────────────────────────────────────────────────── */

export const ACTION_LABELS = ["View", "Edit", "Delete", "Share", "Export"] as const;

/* The comparison list: features down the side, plans across the top. The marks
 * are three characters per feature, one per plan in `PLAN_LABELS` order:
 * `y` included, `p` limited (state "partial"), `-` refused, `.` not applicable.
 * Two cells carry a hue of their own, one from each family, so the page shows
 * the per-entry `tone` rather than telling the reader about it. */
export const PLAN_LABELS = ["Pro", "Team", "Free"] as const;

type FeatureMark = "y" | "p" | "-" | ".";
type FeaturePlan = { feature: string; marks: string };
type FeatureGroup = { group: string; features: FeaturePlan[] };

export const PLAN_REPORT: FeatureGroup[] = [
  {
    group: "Collaboration",
    features: [
      { feature: "Realtime cursors", marks: "yp-" },
      { feature: "Shared drives", marks: "yy." },
      { feature: "Guest seats", marks: "pp-" },
    ],
  },
  {
    group: "Security",
    features: [
      { feature: "SAML sign-in", marks: "y.." },
      { feature: "Audit log", marks: "yp." },
    ],
  },
];

/** The two cells that carry a hue of their own, keyed `group::feature::plan`. */
const PLAN_TONES: Record<string, string> = {
  "Collaboration::Realtime cursors::Team": "amber",
  "Collaboration::Realtime cursors::Free": "rose",
};

const expandPlan = (plan: FeatureGroup): AccessMatrixPermission[] =>
  plan.features.flatMap((entry) =>
    PLAN_LABELS.map((action, index) => {
      const mark = entry.marks[index] as FeatureMark;
      const key = `${plan.group}::${entry.feature}::${action}`;
      const row: AccessMatrixPermission = {
        group: plan.group,
        resource: entry.feature,
        action,
        enabled: mark === "y" || mark === "p",
      };
      if (mark === "p") row.state = "partial";
      if (mark === ".") row.state = "na";
      const tone = PLAN_TONES[key];
      if (tone !== undefined) row.tone = tone as AccessMatrixPermission["tone"];
      return row;
    }),
  );

const PLAN_PERMISSIONS: AccessMatrixPermission[] = PLAN_REPORT.flatMap(expandPlan);

type ResourcePlan = { resource: string; grants: string };
type RolePlan = { role: string; resources: ResourcePlan[] };

/** `grants` is five digits, one per action in `ACTION_LABELS` order. */
export const ROLE_PLAN: RolePlan[] = [
  {
    role: "Owner",
    resources: [
      { resource: "Billing", grants: "11111" },
      { resource: "Members", grants: "11111" },
      { resource: "Workspace settings", grants: "11110" },
    ],
  },
  {
    role: "Admin",
    resources: [
      { resource: "Billing", grants: "11101" },
      { resource: "Members", grants: "11111" },
      { resource: "Workspace settings", grants: "11001" },
      { resource: "Audit log", grants: "10001" },
    ],
  },
  {
    role: "Editor",
    resources: [
      { resource: "Documents", grants: "11110" },
      { resource: "Media", grants: "11111" },
    ],
  },
  {
    role: "Commenter",
    resources: [
      { resource: "Documents", grants: "10010" },
      { resource: "Media", grants: "10011" },
    ],
  },
  {
    role: "Viewer",
    resources: [{ resource: "Documents", grants: "10000" }],
  },
  {
    role: "Automation",
    resources: [
      { resource: "Webhooks", grants: "10101" },
      { resource: "API tokens", grants: "11001" },
    ],
  },
  {
    role: "Guest",
    resources: [{ resource: "Public pages", grants: "10000" }],
  },
];

export const ROLES = ROLE_PLAN.map((plan) => plan.role);

const expand = (plan: RolePlan): AccessMatrixPermission[] =>
  plan.resources.flatMap((entry) =>
    ACTION_LABELS.map((action, index) => ({
      group: plan.role,
      resource: entry.resource,
      action,
      enabled: entry.grants[index] === "1",
    })),
  );

/** Every triple, in the order `ROLE_PLAN` lists them. */
export const PERMISSIONS: AccessMatrixPermission[] = ROLE_PLAN.flatMap(expand);

export const DATASETS = ["all", "authored", "single", "none", "products"] as const;
export type Dataset = (typeof DATASETS)[number];

const DATASET_ROLES: Record<Dataset, string[]> = {
  all: ROLES,
  authored: ["Owner", "Editor", "Commenter", "Viewer"],
  single: ["Owner"],
  none: [],
  products: PLAN_REPORT.map((plan) => plan.group),
};

export const datasetOf = (state: PlaygroundState): Dataset => {
  const asked = String(state.dataset ?? "all");
  return (DATASETS as readonly string[]).includes(asked) ? (asked as Dataset) : "all";
};

export const rolesOf = (dataset: Dataset): string[] => DATASET_ROLES[dataset];

export const permissionsOf = (dataset: Dataset): AccessMatrixPermission[] =>
  dataset === "products"
    ? PLAN_PERMISSIONS
    : PERMISSIONS.filter((row) => DATASET_ROLES[dataset].includes(row.group));

/** The columns, whatever they stand for: plans compare, roles do not. */
export const actionsOf = (dataset: Dataset): readonly string[] =>
  dataset === "products" ? PLAN_LABELS : ACTION_LABELS;

/** What the page calls the three axes of the list — honest captions, not role-speak for plans. */
export const nounsOf = (
  dataset: Dataset,
): { group: string; groups: string; item: string; action: string } =>
  dataset === "products"
    ? { group: "category", groups: "categories", item: "feature", action: "plan" }
    : { group: "role", groups: "roles", item: "resource", action: "action" };

/** What the grid should hold, counted from the plan rather than from the DOM. */
export const countsOf = (dataset: Dataset): { roles: number; resources: number; cells: number; granted: number; texted: number } => {
  const rows = permissionsOf(dataset);
  return {
    roles: new Set(rows.map((row) => row.group)).size,
    resources: new Set(rows.map((row) => `${row.group}::${row.resource}`)).size,
    cells:
      new Set(rows.map((row) => `${row.group}::${row.resource}`)).size *
      (dataset === "products" ? PLAN_LABELS.length : ACTION_LABELS.length),
    granted: rows.filter((row) => row.enabled).length,
    texted: rows.filter(
      (row) => AUTHORED_TEXT[`${row.group}::${row.resource}::${row.action}`] !== undefined,
    ).length,
  };
};

/**
 * The words three cells say instead of an icon, keyed by `group::resource::action`.
 * The one source the preview, the printed `PERMISSIONS` literal and the counts all
 * read, so the snippet can never print a word the grid never showed.
 */
export const AUTHORED_TEXT: Record<string, string> = {
  "Owner::Billing::View": "Full control",
  "Editor::Documents::Edit": "Team only",
  "Viewer::Documents::View": "Read only",
};

/** The list with those three words handed to their cells. */
export const withAuthoredText = (
  rows: AccessMatrixPermission[],
  on: boolean,
): AccessMatrixPermission[] =>
  on
    ? rows.map((row) => {
        const text = AUTHORED_TEXT[`${row.group}::${row.resource}::${row.action}`];
        return text === undefined ? row : { ...row, value: text };
      })
    : rows;

/** Whether the reader asked three cells to say it in words. */
export const cellTextsOf = (state: PlaygroundState): boolean => boolOf(state, "cellTexts");

/** The list as the reader would type it, one line per triple. */
export const permissionsLiteral = (dataset: Dataset, withText = false): string => {
  const rows = withAuthoredText(permissionsOf(dataset), withText);
  if (rows.length === 0) return "[]";
  const lines = rows.map((row) => {
    const value = row.value === undefined ? "" : `, value: ${JSON.stringify(row.value)}`;
    const state = row.state === undefined ? "" : `, state: ${JSON.stringify(row.state)}`;
    const tone = row.tone === undefined ? "" : `, tone: ${JSON.stringify(row.tone)}`;
    return `  { group: ${JSON.stringify(row.group)}, resource: ${JSON.stringify(row.resource)}, action: ${JSON.stringify(
      row.action,
    )}, enabled: ${String(row.enabled)}${value}${state}${tone} },`;
  });
  return `[\n${lines.join("\n")}\n]`;
};

export const permissionsNote = (dataset: Dataset): string => {
  const counts = countsOf(dataset);
  if (counts.roles === 0) return "Nothing to grant: the empty state is what answers.";
  if (dataset === "products") {
    return `${PLAN_LABELS.length} plans, ${counts.resources} features, ${counts.cells} triples — ${counts.granted} of them included.`;
  }
  return `${counts.roles} roles, ${counts.resources} resources, ${counts.cells} triples — ${counts.granted} of them granted.`;
};

/* The comparison words, the one source the toggle, the stage's counting and the
 * printed prop all read — what the snippet promises is what the grid says. */
export const COMPARISON_LABELS = {
  yes: "Yes",
  partial: "Limited",
  no: "No",
  na: "—",
} as const;

export const comparisonLabelsOf = (state: PlaygroundState): boolean =>
  boolOf(state, "comparisonLabels");

/** The words the marks currently answer to — shipped until the toggle is on. */
export const labelsOf = (state: PlaygroundState): Record<"yes" | "partial" | "no" | "na", string> =>
  comparisonLabelsOf(state)
    ? { ...COMPARISON_LABELS }
    : { yes: COPY.enabled, partial: COPY.partial, no: COPY.disabled, na: COPY.na };

/* ──────────────────────────────────────────────────────────────────────────────────
 * Raw readers. Each returns undefined when the control is untouched, which is exactly
 * when the component should receive no prop at all.
 * ────────────────────────────────────────────────────────────────────────────── */

const textOf = (state: PlaygroundState, id: string): string | undefined => {
  const value = state[id];
  if (value === undefined) return undefined;
  const text = String(value);
  return text.length > 0 ? text : undefined;
};

const boolOf = (state: PlaygroundState, id: string): boolean => state[id] === true;

const numOf = (state: PlaygroundState, id: string): number | undefined => {
  const value = state[id];
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

export const limitOf = (state: PlaygroundState): number => numOf(state, "limit") ?? 5;
export const variantOf = (state: PlaygroundState): string => String(state.variant ?? "outlined");
export const toneOf = (state: PlaygroundState): string => String(state.tone ?? "none");
export const densityOf = (state: PlaygroundState): string => String(state.density ?? "default");
export const cornerOf = (state: PlaygroundState): string => String(state.corner ?? "auto");
export const stickyBackgroundOf = (state: PlaygroundState): string =>
  String(state.stickyBackground ?? "opaque");
export const loadingOf = (state: PlaygroundState): boolean => boolOf(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): string => String(state.loaderType ?? "spinner");
export const loaderProgressOf = (state: PlaygroundState): number | undefined => numOf(state, "loaderProgress");
export const loadingMessageOf = (state: PlaygroundState): string | undefined => textOf(state, "loadingMessage");
export const emptyCopyOf = (state: PlaygroundState): string | undefined => textOf(state, "emptyCopy");

export const stripedOf = (state: PlaygroundState): boolean => boolOf(state, "striped");
export const borderedOf = (state: PlaygroundState): boolean => boolOf(state, "bordered");
export const noBordersOf = (state: PlaygroundState): boolean => boolOf(state, "noBorders");
export const hoverableOf = (state: PlaygroundState): boolean => boolOf(state, "hoverable");
export const fullHeightOf = (state: PlaygroundState): boolean => boolOf(state, "fullHeight");

/* ──────────────────────────────────────────────────────────────────────────────────
 * The API tables. Types and defaults are read off the component's own signature; the
 * descriptions say what the prop does, and what it actually does when the reader sets it.
 * ────────────────────────────────────────────────────────────────────────────── */

/** One row of an API table. `PropsTable` takes these; the page never edits them. */
export type PropRow = {
  name: string;
  type: string;
  default?: string;
  description: string;
};

export const ACCESS_MATRIX_PROPS: PropRow[] = [
  {
    name: "permissions",
    type: "AccessMatrixPermission[]",
    description:
      "The only required prop, and the only one that is really the page&rsquo;s. One entry per &quot;(group, resource, action)&quot; triple; the group folds, the resource rows and one column per action are all derived from the list, in the order the list first mentions each.",
  },
  {
    name: "limit",
    type: "number",
    default: "5",
    description:
      "How many groups are visible before the button. More than that many and a ghost button offers the rest; fewer and there is no button at all. It slices groups, never resources, so a role is never cut in half. Zero is legal and literal — no fold is drawn and the body falls back to the empty line, with the button as the only way back; the slice is not clamped to one.",
  },
  {
    name: "variant",
    type: "TableVariant",
    default: "&quot;outlined&quot;",
    description:
      "The panel surface the grid sits on — the same nine a `Panel` takes. Forwarded straight to the `Table` underneath, which publishes it as the &quot;data-variant&quot; of its section.",
  },
  {
    name: "tone",
    type: "PanelTone",
    default: "&quot;none&quot;",
    description:
      "The container tint. Forwarded to the table for the header band, the zebra and the group rows, and used for the check mark&rsquo;s colour, the group counts and the button&rsquo;s accent. &quot;none&quot; is not a colour: it resolves to the neutral accent.",
  },
  {
    name: "checkTone",
    type: "PanelTone",
    description:
      "The hue the check mark wears when it should disagree with &quot;tone&quot; — the mark, not the card. Omitted, it follows the surface&rsquo;s accent, as it shipped before the knob existed; &quot;none&quot; is the neutral accent like everywhere else. The band, the counts and the button keep answering &quot;tone&quot;.",
  },
  {
    name: "dashTone",
    type: "PanelTone",
    description:
      "The hue the dash wears when it should disagree with the shipped slate. Omitted, it stays text-slate-300 / dark:text-slate-600 so a tinted grid does not flatten granted and refused together; set, it takes that tone&rsquo;s 300 and 600 steps. &quot;none&quot; is the neutral accent.",
  },
  {
    name: "partialTone",
    type: "PanelTone",
    description:
      "The hue the partial mark wears. Omitted, it follows &quot;checkTone&quot;&rsquo;s resolved accent — a &quot;yes, but&quot; is nearer yes than no; the tilde then shares the tick&rsquo;s ring family down to its 500 step. &quot;none&quot; is the neutral accent.",
  },
  {
    name: "naTone",
    type: "PanelTone",
    description:
      "The hue the N/A dot wears. Omitted, it follows &quot;dashTone&quot; — the shipped slate when that is unset too — because &quot;does not apply&quot; and &quot;refused&quot; should sit at the same quiet 300 step unless told otherwise.",
  },
  {
    name: "checkIcon",
    type: "IconName",
    description:
      "A registry glyph replacing the shipped tick in every enabled cell — custom names from `registerIcons` resolve too. An unresolvable name keeps the shipped mark rather than leaving a blank cell that still announces a state; sizing, tint through `currentColor` and the accessible name stay the component&rsquo;s. &quot;dashIcon&quot;, &quot;partialIcon&quot; and &quot;naIcon&quot; do the same for the other three marks.",
  },
  { name: "dashIcon", type: "IconName", description: "Registry glyph replacing the shipped dash; same fallback rules as `checkIcon`." },
  { name: "partialIcon", type: "IconName", description: "Registry glyph replacing the partial tilde; same fallback rules as `checkIcon`." },
  { name: "naIcon", type: "IconName", description: "Registry glyph replacing the N/A dot; same fallback rules as `checkIcon`." },
  {
    name: "stateLabels",
    type: "Partial<Record<MatrixState, string>>",
    description:
      "The words assistive tech hears per state. Shipped: Enabled / Partial / Disabled / Not applicable — an access-control grid announces exactly that. A comparison grid passes { yes: &quot;Yes&quot;, partial: &quot;Limited&quot;, no: &quot;No&quot;, na: &quot;—&quot; } and the cells answer in product words. Word cells keep announcing the word itself; labels never reach them.",
  },
  {
    name: "density",
    type: "TableDensity",
    default: "&quot;default&quot;",
    description:
      "The row-height scale — &quot;default&quot;, &quot;compact&quot; or &quot;minimal&quot;. Omitted, the value is left to the table, which resolves the same &quot;default&quot;.",
  },
  {
    name: "bordered",
    type: "boolean",
    default: "false",
    description: "Draws the vertical grid lines between the action columns.",
  },
  {
    name: "corner",
    type: "SurfaceCorner",
    default: "&quot;auto&quot;",
    description:
      "The container radius. &quot;auto&quot; inherits the theme&rsquo;s corner token rather than pinning one.",
  },
  {
    name: "striped",
    type: "boolean",
    default: "false",
    description:
      "Bands every other row of the body — the folds are counted, so which resources carry the band moves when a fold shuts — in the table&rsquo;s tone. A banded row&rsquo;s pinned cell lets the band through rather than painting over it, and a group row keeps its own tint on top of whatever the zebra gives it.",
  },
  {
    name: "noBorders",
    type: "boolean",
    default: "false",
    description: "Takes the inner row dividers away.",
  },
  {
    name: "hoverable",
    type: "boolean",
    default: "false",
    description:
      "Whether resource rows answer the pointer at all — their hover is built into their cells. Unlike a bare `Table`, the matrix defaults this off: a read-only grid has nothing to point at. A fold still darkens with the switch off, because the matrix writes that fill into the row&rsquo;s own classes; what the switch adds is the cell-level fill that drags a fold&rsquo;s pinned column along with the rest of it.",
  },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description:
      "Fills the parent and scrolls inside: the wrapper becomes a column flex box, the table gets flex-1 min-h-0, and the pinned header stays while the resource rows scroll under it.",
  },
  {
    name: "stickyBackground",
    type: "string",
    description:
      "Tailwind classes for the sticky Resource column&rsquo;s background, so it stays opaque while the action columns slide beneath it. Omitted, the table&rsquo;s own opaque default is used — `bg-white dark:bg-neutral-900` on an unbanded row — and &quot;bg-transparent&quot; lets a tinted card show through. A banded row&rsquo;s pinned cell is already transparent so the zebra can reach it, and a group row paints its own tone whatever is passed.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Shows the loading treatment over the body, which keeps its rows: this is a refresh, not a first paint.",
  },
  {
    name: "loadingMessage",
    type: "string",
    description:
      "What the overlay says out loud. Without it the status region still speaks — the spinner brings its own screen-reader word, the localized &quot;Loading&quot; — but that word says something is arriving and nothing about what, which is the difference between a wait and a fetch the reader can plan around.",
  },
  {
    name: "loaderType",
    type: "TableLoaderType",
    default: "&quot;spinner&quot;",
    description:
      "&quot;spinner&quot; and &quot;progress&quot; pin a Loader over the rows; &quot;skeleton&quot; replaces them with pulsing placeholders shaped like the matrix — no table element at all while it is up.",
  },
  {
    name: "loaderProgress",
    type: "number",
    description:
      "The percentage the &quot;progress&quot; bar reports, published as the progressbar&rsquo;s &quot;aria-valuenow&quot;. Only read by that treatment.",
  },
  {
    name: "emptyState",
    type: "ReactNode",
    default: "&quot;No permissions to display&quot;",
    description:
      "What an empty list answers with, drawn in the one body cell spanning every column. The component always passes something, so the table&rsquo;s own localized empty line is never reached.",
  },
  {
    name: "className",
    type: "string",
    description: "Extra classes on the wrapper div around the table, not on the table itself.",
  },
];

/** The shape of one entry of `permissions`, for the second API table. */
export const PERMISSION_PROPS: PropRow[] = [
  {
    name: "group",
    type: "string",
    description:
      "The role. Its first appearance in the list fixes where the fold sits, and the fold is what the click handler opens and shuts.",
  },
  {
    name: "resource",
    type: "string",
    description:
      "The row. Resources appear once per group, in the order the list first mentions them — the same resource under two roles is two rows.",
  },
  {
    name: "action",
    type: "string",
    description:
      "The column. Unique actions become the centred columns after Resource, in insertion order; a triple the list never mentions reads as a dash, not as a missing cell.",
  },
  {
    name: "enabled",
    type: "boolean",
    description:
      "The cell. True is a check mark in the tone&rsquo;s colour, false a dash in neutral — both published as a span whose label says which, so the grid is not read as a field of graphics.",
  },
  {
    name: "value",
    type: "string",
    description:
      "A word that stands in for the tick or the dash in this cell. `enabled` stays the source of truth — a granted entry&rsquo;s word is tinted `checkTone`&rsquo;s, a refused entry&rsquo;s `dashTone`&rsquo;s (muted neutral when unset) — and the word, not the colour, has to say which state it is. Absent, empty or whitespace-only: the icon shows.",
  },
  {
    name: "state",
    type: "MatrixState",
    description:
      "What the cell reports when `enabled` cannot say it: &quot;partial&quot; for a yes-with-caveats, &quot;na&quot; for a feature that does not apply to this row. Present, it picks the mark and the accessible word and wins over `enabled` — a comparison grid&rsquo;s ladder is word, then state, then `enabled`. Absent, `enabled` decides exactly as shipped.",
  },
  {
    name: "tone",
    type: "PanelTone",
    description:
      "The hue this one cell&rsquo;s mark wears when it should disagree with the component-level knob for its state — the granted highlight of a single headline row, say. &quot;none&quot; is the neutral accent; absent, the cell follows the component.",
  },
];
