/* ──────────────────────────────────────────────────────────────────────────────────
 * The Timeline Panel page's one source of truth for what it hands the component.
 *
 * A row here is plain data; the stage turns `icon` into `<CustomIcon … />` and the
 * Code view prints the same row as source. Both read `specsOf`, so the preview cannot
 * show a row the snippet does not describe, and the snippet cannot print a row the
 * preview never received.
 *
 * Everything the readers below report is read back out of the rendered DOM — the row's
 * own inline `padding-left`, the rail's own `line`s and `circle`s — so a test that
 * disagrees with them is a test that is wrong, not a component that is.
 * ────────────────────────────────────────────────────────────────────────────── */

import type { TrueColor } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/* ── the stage's own handles ─────────────────────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-timeline-stage";
export const ROOT_ATTR = "data-timeline-root";
export const REPORT_ATTR = "data-report";
export const CAPTION_ATTR = "data-stage-caption";

export const ROWS_REPORT = "rows";
export const RAIL_REPORT = "rail";
export const STATE_REPORT = "state";

/**
 * Selectors for the parts the component actually emits. Each string is something
 * `react/src/components/TimelinePanel/TimelinePanel.tsx` writes, and the snippet test
 * greps the component for every one of them.
 */
export const SELECTORS = {
  /** The Panel underneath, which is where `aria-busy` lands. */
  root: `[${ROOT_ATTR}]`,
  /** A row: `flex items-center gap-2 py-2.5`. The skeleton's rows say `gap-3`. */
  row: 'div[class*="items-center gap-2 py-2.5"]',
  title: 'div[class*="text-sm font-medium"]',
  subtitle: 'div[class*="mt-0.5 truncate"]',
  icon: 'div[class*="h-8 w-8 shrink-0 items-center justify-center"]',
  actions: 'div[class*="shrink-0 items-center gap-1.5"]',
  overflow: 'button[aria-label="More actions"]',
  /** The rail overlay. The ⋮ glyph has no `overflow` attribute, so it stays out. */
  rail: 'svg[overflow="visible"]',
  line: 'svg[overflow="visible"] line',
  circle: 'svg[overflow="visible"] circle',
  path: 'svg[overflow="visible"] path',
  header: "h3",
  /** The default empty message's own box. */
  empty: 'div[class*="min-h-24"]',
  /** The skeleton, which is `aria-hidden` and pulses. */
  skeleton: 'div[class*="animate-pulse"][aria-hidden="true"]',
  /** The chip that stands in for the header action while a skeleton loads. */
  headerChip: 'span[class*="h-8 w-28"]',
  /** A placeholder row: the skeleton says `gap-3` where a real row says `gap-2`. */
  skeletonRow: 'div[class*="items-center gap-3 py-2.5"]',
  /** The circle standing in for an icon, and the two bars standing in for two lines. */
  skeletonIcon: 'span[class*="h-8 w-8 shrink-0 rounded-full"]',
  skeletonBar: 'span[class*="block h-3 rounded-full"]',
  /** The anchor dot and the stub of trunk the skeleton draws at the same 11px. */
  skeletonAnchor: 'span[class*="h-3 w-3"]',
} as const;

/* ── the rows ────────────────────────────────────────────────────────────────── */

export type TimelineRowSpec = {
  id: string;
  title: string;
  subtitle?: string;
  /** A name from `react/src/icons/registry.ts`; the stage and the snippet both draw it. */
  icon?: string;
  iconBackground?: boolean;
  isRoot?: boolean;
  isCurrent?: boolean;
  depth?: number;
  actions?: {
    label: string;
    variant: "solid" | "outline" | "ghost";
    tone: TrueColor;
    disabled?: boolean;
  }[];
  overflow?: { label: string; value: string; danger?: boolean; disabled?: boolean }[];
};

/**
 * The row itself never changes for `isCurrent` — that flag only moves the anchor on
 * the rail — so `current` rows look exactly like ordinary ones apart from where their
 * circle is drawn. `nested` deliberately asks for a fifth level: the component caps
 * `depth` at 3, and the row's own `padding-left` is where you can see that.
 */
const DATASETS: Record<string, TimelineRowSpec[]> = {
  snapshots: [
    {
      id: "initial",
      icon: "Save",
      iconBackground: true,
      title: "Initial snapshot",
      subtitle: "2 days ago · 128 MB",
      isRoot: true,
      actions: [
        { label: "Revert", variant: "outline", tone: "blue" },
        { label: "Delete", variant: "ghost", tone: "rose", disabled: true },
      ],
      overflow: [
        { label: "Export", value: "export" },
        { label: "Rename", value: "rename" },
        { label: "Delete…", value: "delete", danger: true },
      ],
    },
    {
      id: "post-migration",
      icon: "Database",
      iconBackground: true,
      title: "Post-migration",
      subtitle: "28 hours ago · 134 MB",
      depth: 1,
    },
    {
      id: "baseline",
      icon: "Docker",
      iconBackground: true,
      title: "Container baseline",
      subtitle: "27 hours ago · 96 MB",
      depth: 2,
      actions: [{ label: "Restore", variant: "outline", tone: "blue" }],
    },
    {
      id: "live",
      icon: "Rocket",
      title: "Live environment",
      subtitle: "Running · v2.4.1",
      isCurrent: true,
      actions: [{ label: "Snapshot", variant: "solid", tone: "blue" }],
    },
  ],
  deploys: [
    {
      id: "deploy",
      icon: "Rocket",
      iconBackground: true,
      title: "Production deploy",
      subtitle: "1 day ago · build #482",
      actions: [
        { label: "Rollback", variant: "outline", tone: "blue" },
        { label: "View logs", variant: "ghost", tone: "neutral" },
      ],
    },
    {
      id: "migration",
      icon: "Database",
      iconBackground: true,
      title: "Database migration",
      subtitle: "23 hours ago · schema v18",
      depth: 1,
    },
    {
      id: "release",
      icon: "CheckCircle",
      title: "v2.4.0 live",
      subtitle: "All systems operational",
      isCurrent: true,
      overflow: [
        { label: "Compare", value: "compare" },
        { label: "Revert to this", value: "revert", danger: true },
      ],
    },
  ],
  releases: [
    { id: "r-2.4", icon: "Box", iconBackground: true, title: "2.4.1", subtitle: "This week" },
    { id: "r-2.3", icon: "Box", iconBackground: true, title: "2.4.0", subtitle: "Last month" },
    { id: "r-2.2", icon: "Box", iconBackground: true, title: "2.3.9" },
    { id: "r-2.1", icon: "Box", iconBackground: true, title: "2.3.8", subtitle: "Two quarters ago" },
    { id: "r-2.0", icon: "Box", iconBackground: true, title: "2.3.7", subtitle: "Archived" },
  ],
  nested: [
    {
      id: "n-0",
      icon: "Folder",
      iconBackground: true,
      title: "Release train",
      subtitle: "The trunk every row hangs off",
      isRoot: true,
    },
    { id: "n-1", icon: "Clock", title: "Build", subtitle: "44 minutes", depth: 1 },
    { id: "n-2", icon: "Refresh", title: "Test", subtitle: "12 minutes", depth: 2 },
    { id: "n-3", icon: "Download", title: "Package", subtitle: "3 minutes", depth: 3 },
    {
      id: "n-4",
      icon: "Trash",
      title: "Retire the old image",
      subtitle: "Asks for a fourth column, gets a third",
      depth: 4,
      isCurrent: true,
    },
  ],
  single: [{ id: "only", title: "One row, nothing else" }],
  none: [],
};

export const TIMELINE_DATASETS = Object.keys(DATASETS);

/** Every icon name the page prints, for the test that checks they exist. */
export const TIMELINE_ICONS = Array.from(
  new Set(
    Object.values(DATASETS)
      .flat()
      .map((row) => row.icon)
      .filter((name): name is string => typeof name === "string"),
  ),
);

/* ── the shape the controls ask for ──────────────────────────────────────────── */

export type TimelineShape = {
  icons: boolean;
  chips: boolean;
  subtitles: boolean;
  actions: boolean;
  overflow: boolean;
  nesting: boolean;
  rootAnchor: boolean;
  currentAnchor: boolean;
};

const SHAPE_DEFAULTS: TimelineShape = {
  icons: true,
  chips: true,
  subtitles: true,
  actions: true,
  overflow: false,
  nesting: true,
  rootAnchor: true,
  currentAnchor: true,
};

const boolOf = (state: PlaygroundState, id: keyof TimelineShape): boolean =>
  state[id] === undefined ? SHAPE_DEFAULTS[id] : state[id] === true;

/** The org the reader asked for, as the controls described it. */
export const shapeOf = (state: PlaygroundState): TimelineShape => ({
  icons: boolOf(state, "icons"),
  chips: boolOf(state, "chips"),
  subtitles: boolOf(state, "subtitles"),
  actions: boolOf(state, "actions"),
  overflow: boolOf(state, "overflow"),
  nesting: boolOf(state, "nesting"),
  rootAnchor: boolOf(state, "rootAnchor"),
  currentAnchor: boolOf(state, "currentAnchor"),
});

export const datasetNameOf = (state: PlaygroundState): string =>
  typeof state.dataset === "string" && DATASETS[state.dataset] !== undefined
    ? state.dataset
    : "snapshots";

/** The rows, with the reader's switches applied. */
export const specsOf = (name: string, shape: TimelineShape): TimelineRowSpec[] => {
  const rows = DATASETS[name] ?? [];
  return rows.map((row) => {
    const spec: TimelineRowSpec = { id: row.id, title: row.title };
    if (shape.subtitles && row.subtitle) spec.subtitle = row.subtitle;
    if (shape.icons && row.icon) {
      spec.icon = row.icon;
      if (shape.chips && row.iconBackground) spec.iconBackground = true;
    }
    if (shape.rootAnchor && row.isRoot) spec.isRoot = true;
    if (shape.currentAnchor && row.isCurrent) spec.isCurrent = true;
    if (shape.nesting && row.depth) spec.depth = row.depth;
    if (shape.actions && row.actions) spec.actions = row.actions;
    if (shape.overflow && row.overflow) spec.overflow = row.overflow;
    return spec;
  });
};

export type TimelineCounts = {
  rows: number;
  icons: number;
  chips: number;
  subtitles: number;
  indented: number;
  roots: number;
  currents: number;
  withActions: number;
  buttons: number;
  withOverflow: number;
  deepest: number;
};

export const countsOf = (name: string, shape: TimelineShape): TimelineCounts => {
  const rows = specsOf(name, shape);
  return {
    rows: rows.length,
    icons: rows.filter((row) => row.icon).length,
    chips: rows.filter((row) => row.iconBackground).length,
    subtitles: rows.filter((row) => row.subtitle).length,
    indented: rows.filter((row) => (row.depth ?? 0) > 0).length,
    roots: rows.filter((row) => row.isRoot).length,
    currents: rows.filter((row) => row.isCurrent).length,
    withActions: rows.filter((row) => (row.actions ?? []).length > 0).length,
    buttons: rows.reduce((total, row) => total + (row.actions ?? []).length, 0),
    withOverflow: rows.filter((row) => (row.overflow ?? []).length > 0).length,
    deepest: rows.reduce((deepest, row) => Math.max(deepest, row.depth ?? 0), 0),
  };
};

/** Nothing to draw, so the empty message is what the panel shows. */
export const drawsNothing = (state: PlaygroundState): boolean =>
  specsOf(datasetNameOf(state), shapeOf(state)).length === 0;

/** The current anchor is on, and the dataset has a row for it to sit on. */
export const hasCurrentRow = (state: PlaygroundState): boolean =>
  specsOf(datasetNameOf(state), shapeOf(state)).some((row) => row.isCurrent);

/** At least one row that is not the first, so `nesting` has something to do. */
export const hasDepth = (state: PlaygroundState): boolean =>
  (DATASETS[datasetNameOf(state)] ?? []).some((row) => (row.depth ?? 0) > 0);

/* ── the rows as source ──────────────────────────────────────────────────────── */

const quote = (value: string): string => `"${value.replace(/"/g, '&quot;')}"`;

const actionLiteral = (action: NonNullable<TimelineRowSpec["actions"]>[number]): string =>
  `{ label: ${quote(action.label)}, variant: ${quote(action.variant)}, color: ${quote(
    action.tone,
  )}${action.disabled ? ", disabled: true" : ""} }`;

const overflowLiteral = (
  action: NonNullable<TimelineRowSpec["overflow"]>[number],
): string =>
  `{ label: ${quote(action.label)}, value: ${quote(action.value)}${
    action.danger ? ", danger: true" : ""
  }${action.disabled ? ", disabled: true" : ""} }`;

/** One row of the `items` array, printed the way a caller would write it. */
const rowLiteral = (row: TimelineRowSpec): string => {
  const lines: string[] = ["  {", `    id: ${quote(row.id)},`];
  if (row.icon) lines.push(`    icon: <CustomIcon icon=${quote(row.icon)} customSize={16} />,`);
  if (row.iconBackground) lines.push("    iconBackground: true,");
  lines.push(`    title: ${quote(row.title)},`);
  if (row.subtitle) lines.push(`    subtitle: ${quote(row.subtitle)},`);
  if (row.isRoot) lines.push("    isRoot: true,");
  if (row.isCurrent) lines.push("    isCurrent: true,");
  if (row.depth) lines.push(`    depth: ${row.depth},`);
  if (row.actions) lines.push(`    actions: [${row.actions.map(actionLiteral).join(", ")}],`);
  if (row.overflow) lines.push(`    overflowActions: [${row.overflow.map(overflowLiteral).join(", ")}],`);
  lines.push("  }");
  return lines.join("\n");
};

export const itemsLiteral = (name: string, shape: TimelineShape): string => {
  const rows = specsOf(name, shape);
  if (rows.length === 0) return "[]";
  return `[\n${rows.map(rowLiteral).join(",\n")},\n]`;
};

/** The comment above the literal, saying what the reader is looking at. */
export const itemsNote = (name: string, shape: TimelineShape): string => {
  const counts = countsOf(name, shape);
  if (counts.rows === 0) return `${name}: no rows at all — the panel shows its empty message`;
  const parts = [`${counts.rows} ${counts.rows === 1 ? "row" : "rows"}`];
  if (counts.roots) parts.push(`${counts.roots} root anchor`);
  if (counts.currents) parts.push(`${counts.currents} current anchor`);
  if (counts.indented) parts.push(`${counts.indented} indented`);
  if (counts.icons) parts.push(`${counts.icons} with an icon`);
  if (counts.buttons) parts.push(`${counts.buttons} row buttons`);
  if (counts.withOverflow) parts.push(`${counts.withOverflow} with a menu`);
  return `${name}: ${parts.join(", ")}`;
};

/* ── reading the rendered panel back ─────────────────────────────────────────── */

const all = (from: Element, selector: string): HTMLElement[] =>
  Array.from(from.querySelectorAll<HTMLElement>(selector));

export const rowsIn = (from: Element): HTMLElement[] => all(from, SELECTORS.row);
export const titlesIn = (from: Element): HTMLElement[] => all(from, SELECTORS.title);
export const subtitlesIn = (from: Element): HTMLElement[] => all(from, SELECTORS.subtitle);
export const iconSlotsIn = (from: Element): HTMLElement[] => all(from, SELECTORS.icon);
export const actionsIn = (from: Element): HTMLElement[] => all(from, SELECTORS.actions);
export const overflowIn = (from: Element): HTMLElement[] => all(from, SELECTORS.overflow);
export const railOf = (from: Element): SVGSVGElement | null =>
  from.querySelector<SVGSVGElement>(SELECTORS.rail);
export const linesIn = (from: Element): SVGLineElement[] =>
  Array.from(from.querySelectorAll<SVGLineElement>(SELECTORS.line));
export const circlesIn = (from: Element): SVGCircleElement[] =>
  Array.from(from.querySelectorAll<SVGCircleElement>(SELECTORS.circle));
export const pathsIn = (from: Element): SVGPathElement[] =>
  Array.from(from.querySelectorAll<SVGPathElement>(SELECTORS.path));
export const headerOf = (from: Element): HTMLHeadingElement | null =>
  from.querySelector<HTMLHeadingElement>(SELECTORS.header);
export const emptyOf = (from: Element): HTMLElement | null =>
  from.querySelector<HTMLElement>(SELECTORS.empty);
export const skeletonOf = (from: Element): HTMLElement | null =>
  from.querySelector<HTMLElement>(SELECTORS.skeleton);
export const headerChipOf = (from: Element): HTMLElement | null =>
  from.querySelector<HTMLElement>(SELECTORS.headerChip);
export const skeletonRowsIn = (from: Element): HTMLElement[] => all(from, SELECTORS.skeletonRow);
export const skeletonIconsIn = (from: Element): HTMLElement[] => all(from, SELECTORS.skeletonIcon);
export const skeletonBarsIn = (from: Element): HTMLElement[] => all(from, SELECTORS.skeletonBar);
export const skeletonAnchorsIn = (from: Element): HTMLElement[] =>
  all(from, SELECTORS.skeletonAnchor);

export const buttonsIn = (from: Element): HTMLButtonElement[] =>
  Array.from(from.querySelectorAll<HTMLButtonElement>("button")).filter(
    (button) => button.getAttribute("aria-label") !== "More actions",
  );

export const rowTitle = (row: Element): string => {
  const title = row.querySelector<HTMLElement>(SELECTORS.title);
  return (title?.textContent ?? "").trim();
};

/** The row's own `paddingLeft`, which is the only place `depth` ever lands. */
export const rowIndent = (row: Element): number => {
  const raw = (row as HTMLElement).style?.paddingLeft ?? "";
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : 0;
};

/** The stagger the row was given, in milliseconds; `0` when it has none. */
export const rowDelay = (row: Element): number => {
  const raw = (row as HTMLElement).style?.animationDelay ?? "";
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : 0;
};

export const rowHasChip = (row: Element): boolean => {
  const slot = row.querySelector<HTMLElement>(SELECTORS.icon);
  return slot !== null && (slot.getAttribute("class") ?? "").includes("rounded-full");
};

export const isDashed = (line: Element): boolean =>
  (line.getAttribute("stroke-dasharray") ?? "") !== "";

export const circleRadius = (circle: Element): number =>
  Number.parseFloat(circle.getAttribute("r") ?? "0") || 0;

/* ── the API tables ──────────────────────────────────────────────────────────── */

export type PropRow = {
  name: string;
  type: string;
  required?: boolean;
  default?: string;
  description: string;
};

export const TIMELINE_PROPS: PropRow[] = [
  { name: "items", type: "TimelinePanelItem[]", required: true, description: "The rows. Order is the order they are drawn in, and the rail follows it." },
  { name: "title", type: "React.ReactNode", description: "The heading. A header is only built when this or `headerAction` is set." },
  { name: "headerAction", type: "TimelinePanelHeaderAction | React.ReactNode", description: "Right side of the header. An object with a `label` gets a Button; anything else is rendered as it came. Hidden while `loading`, except in skeleton mode, where a chip keeps the header's height." },
  { name: "variant", type: "PanelVariant", default: '"simple"', description: "The surface, handed to the Panel this renders." },
  { name: "tone", type: "SurfaceTone", default: '"none"', description: "One hue for the rail's tokens, the icon chips and the header heading. `none` resolves to neutral." },
  { name: "padding", type: "PanelPadding", default: '"sm"', description: "The Panel's inset." },
  { name: "corner", type: "PanelCorner", default: '"none"', description: "The Panel's radius." },
  { name: "lineColor", type: "string", description: "Any CSS colour, applied to the trunk and the branch elbows alike. Without it each follows the tone's own rail colour, light or dark." },
  { name: "showTrunkDots", type: "boolean", default: "false", description: "A small circle on the trunk at every row that is neither root nor current, and only on the solid stretch above the current anchor." },
  { name: "actionSize", type: "ControlSize", default: '"sm"', description: "The size a row's buttons get when they do not name one of their own." },
  { name: "fullWidth", type: "boolean", description: "Forwarded to the Panel; fills the width it is given." },
  { name: "hoverShadow", type: "boolean", description: "Forwarded to the Panel: the card lifts on hover." },
  { name: "vibrancy", type: "GlassVibrancy", default: '"medium"', description: "Backdrop treatment, and only visible on the variants that are see-through." },
  { name: "glassOpacity", type: "GlassOpacity", default: '"frosted"', description: "How much of what is behind the card shows through." },
  { name: "specularMode", type: "PanelSpecularMode", description: "The rim light on a glass card. Left unset, the Panel decides from its own defaults." },
  { name: "raisedSurface", type: "boolean", default: "false", description: "Forces the first nested-panels step, so a tinted card stays visible on a background of its own colour." },
  { name: "loading", type: "boolean", default: "false", description: "The card's busy state, and the rows stop answering the pointer while it is on." },
  { name: "loaderType", type: "PanelLoaderType", default: '"spinner"', description: "`skeleton` draws placeholders shaped like this very timeline; anything else names a Loader variant — centred when there are no rows yet, a glass overlay when there are." },
  { name: "skeletonRows", type: "number", default: "4", description: "How many placeholder rows the skeleton draws — and only when it is loading with nothing loaded yet." },
  { name: "emptyState", type: "React.ReactNode", description: "What to show with no rows. Omit it and the kit's own English line, “Nothing to show yet.”, is what a reader hears." },
  { name: "animate", type: "boolean", default: "true", description: "The rail draws itself in, the rows arrive staggered, and the current anchor pulses. Every one of those is suppressed under `prefers-reduced-motion`." },
  { name: "loaderProps", type: "LoaderProps", description: "Passed to the Loader — `title`, `size`, `spinnerVariant` and the rest of it." },
  { name: "className", type: "string", description: "Added to the Panel's own classes." },
];

export const TIMELINE_ITEM_PROPS: PropRow[] = [
  { name: "id", type: "string", required: true, description: "React key, and the anchor the rail is drawn for." },
  { name: "title", type: "React.ReactNode", required: true, description: "The row's first line. Truncated to one line, so long titles need the row to be wide." },
  { name: "subtitle", type: "React.ReactNode", description: "The second line, muted and truncated like the first." },
  { name: "icon", type: "React.ReactNode", description: "A 32px slot on the left of the row. The rail's elbows are aimed at the middle of it, so a row without an icon has its connector ending in empty air." },
  { name: "iconBackground", type: "boolean", description: "Puts the icon in a round chip in the tone's own tint. Without it the glyph sits on the card." },
  { name: "isRoot", type: "boolean", description: "A filled anchor on the trunk, whatever the row's depth." },
  { name: "isCurrent", type: "boolean", description: "The hollow, pulsing anchor, and the point past which the trunk turns dashed. It moves the anchor only: the row itself is drawn like any other, despite what the docstring on the type promises." },
  { name: "depth", type: "number", description: "Indent columns of 44px, counted from 0 and capped at 3. The dot and the icon stay on the rail; only the content shifts." },
  { name: "actions", type: "TimelinePanelAction[] | React.ReactNode", description: "Right side of the row. An array gets Buttons — `outline` and the row's tone unless it says otherwise; anything else is rendered as it came." },
  { name: "overflowActions", type: "TimelinePanelOverflowItem[]", description: "Fills the ⋮ button, whose menu is the kit's DropdownMenu. An empty array draws no button at all." },
];

export const TIMELINE_ACTION_PROPS: PropRow[] = [
  { name: "label", type: "React.ReactNode", required: true, description: "The button's text." },
  { name: "onClick", type: "() => void", description: "The row does nothing on its own; this is the only way anything happens." },
  { name: "variant", type: "ButtonVariant", default: '"outline"', description: "Asks Button for the treatment." },
  { name: "color", type: "TrueColor", description: "Falls back to the panel's own tone." },
  { name: "size", type: "ButtonSize", description: "Falls back to the panel's `actionSize`, which is `sm`." },
  { name: "disabled", type: "boolean", description: "The Button is disabled; the row around it stays as it was." },
  { name: "loading", type: "boolean", description: "Button's own spinner." },
];

export const TIMELINE_OVERFLOW_PROPS: PropRow[] = [
  { name: "label", type: "React.ReactNode", required: true, description: "The menu row's text." },
  { name: "value", type: "string", required: true, description: "How the row is found again when it is chosen — `onClick` is looked up by this." },
  { name: "icon", type: "string | React.ReactElement", description: "A name or an element, passed to the menu." },
  { name: "danger", type: "boolean", description: "Renders the row in the destructive colour." },
  { name: "disabled", type: "boolean", description: "The menu row cannot be chosen." },
  { name: "onClick", type: "() => void", description: "Called with nothing, when the row's `value` is the one chosen." },
];
