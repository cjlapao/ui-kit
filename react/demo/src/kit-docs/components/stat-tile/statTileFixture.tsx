/**
 * Everything the Stat Tiles page needs to say about the seven components
 * without paraphrasing them: the members of the family, the data each one
 * needs, the facts a test reads back out of the rendered document, the API
 * tables, the keyboard, and the lines this page quotes verbatim.
 *
 * The rules the fixture encodes are the ones a reader would otherwise have to
 * trust: the seven are **one** component — every member is the base card with
 * a body and a shorter list of props, several of which are only older names for
 * props the base card has since renamed; the members take away as well as add
 * (`goals` arrives, `value` leaves); and none of them asks the dictionary for a
 * single word, so every English line in a tile is a prop default or the app's
 * own text.
 */
import type { KeyboardBinding, PropDoc } from "../../shared/A11ySections";

/* ---------------------------------------------------------------- the stage */

export const ROOT_ATTR = "data-st-root";
export const STAGE_ATTR = "data-st-stage";
/** The slot the chosen member mounts into — everything is read from here. */
export const MEMBER_ATTR = "data-st-member";
export const REPORT_ATTR = "data-st-report";
export const FACT_ATTR = "data-st-fact";
export const CAPTION_ATTR = "data-st-caption";
export const HINT_ATTR = "data-st-hint";
/** The per-member switches, so a test can press them without a label match. */
export const EXTRA_ATTR = "data-st-extra";
export const STAGE_CLASS = "kit-docs-stat-tile-stage";

/**
 * The document the member itself writes. Read back rather than re-derived, so
 * a claim in the report can disagree with the knobs and be wrong about the
 * knobs, not about the code.
 */
export const TILE_SELECTORS = {
  member: `[${MEMBER_ATTR}]`,
  /** The Panel underneath the member. `data-variant` is its own attribute. */
  card: `[${MEMBER_ATTR}] [data-variant]`,
  /** The title span: the base card's own `titleClass` tokens. */
  title: '[class*="leading-none"][class*="font-medium"]',
  /** The figure: only rendered when the member has one to draw. */
  figure: '[class*="self-start"][class*="font-semibold"]',
  /** A donut or a ring. Both publish a name; the ECG canvas does too. */
  graphic: '[role="img"]',
  canvas: "canvas",
  /** A legend row the app gave an action — a button role, not a div. */
  legendRow: '[role="button"]',
  /** The count tile's rows, which the member puts in the card's own slot. */
  breakdownRow: '[class*="mt-auto"][class*="space-y-3"] > [class*="justify-between"]',
  /** Recharts' own container: it exists before the browser has a width to fill. */
  chart: ".recharts-responsive-container",
  /** A series swatch, coloured from the palette inline. */
  swatch: "[style*='background-color']",
  progressbar: '[role="progressbar"]',
  status: '[role="status"]',
  pulse: ".animate-pulse",
  button: "button",
};

/** The attributes worth re-reading the document for. */
export const TILE_WATCHED = [
  "role",
  "tabindex",
  "aria-haspopup",
  "aria-expanded",
  "aria-disabled",
  "aria-label",
  "aria-labelledby",
  "aria-valuenow",
  "data-active",
  "data-gradient",
];

/* ------------------------------------------------------- the family, honestly */

export interface MemberDoc {
  /** The value the picker carries and the Code view keys on. */
  value: string;
  /** What the picker shows. */
  label: string;
  /** The component the stage mounts. */
  component: string;
  /** Where it lives, for the Code view's import line. */
  file: string;
  /** Chart-shaped bodies need the wider frame; the rest read better narrow. */
  wide: boolean;
  /** What the member adds over the base card. */
  adds: string;
  /** What its own prop type takes away — the half a table usually omits. */
  removes: string;
  /** The line under the picker, the one the legacy playground had. */
  note: string;
}

/**
 * The seven members. Each one is `StatCard` with a body: none of them
 * re-implements the panel, the loader, the pager or the error block, and each
 * declares the props it does *not* take with `Omit`, so the type tells you
 * where the number went.
 */
export const MEMBERS: MemberDoc[] = [
  {
    value: "card",
    label: "Card",
    component: "StatCard",
    file: "react/src/components/StatCard.tsx",
    wide: false,
    adds: "nothing — it is the base every other member extends",
    removes: "nothing",
    note: "The base. Everything else on this page is this component with a body.",
  },
  {
    value: "tile",
    label: "Tile",
    component: "StatTile",
    file: "react/src/components/StatTile.tsx",
    wide: false,
    adds: "the older names for four props, and a bar object for `progress`",
    removes: "`meta` and `progress` from the type, then widens both again",
    note: "StatCard under the older prop names — `title`, `color`, `textColor`, a `progress` object. Nothing of its own.",
  },
  {
    value: "count",
    label: "Count",
    component: "StatCountTile",
    file: "react/src/components/StatCountTile.tsx",
    wide: false,
    adds: "`breakdown`, and moves the default `size` to `xl`",
    removes: "`children` — the rows fill that slot themselves",
    note: "Adds `breakdown`: labelled rows under the count. Defaults `size` to `xl`.",
  },
  {
    value: "goal",
    label: "Goal",
    component: "StatGoalTile",
    file: "react/src/components/StatGoalTile.tsx",
    wide: false,
    adds: "`goals` and `ringSize`",
    removes: "`body`, `value` and `subtitle` — the rings own the slot the figure took",
    note: "Adds `goals` and `ringSize`. Rings scale with the card's `size`.",
  },
  {
    value: "chart",
    label: "Chart",
    component: "StatChartTile",
    file: "react/src/components/StatChartTile.tsx",
    wide: true,
    adds: "`data` and `chartSize`: a donut with a legend",
    removes: "`body`, `value` and `subtitle`",
    note: "Adds `data` and `chartSize`: a navigable donut with a legend.",
  },
  {
    value: "graph",
    label: "Graph",
    component: "StatGraphTile",
    file: "react/src/components/StatGraphTile.tsx",
    wide: true,
    adds: "`data`, `series`, `chartType` and the switches that hide axes, grid, legend and animation",
    removes: "`body` — and re-declares `variant`, which used to mean the chart kind",
    note: "Adds `data`, `series` and `chartType`. `variant` is the Panel surface again — it used to be the chart kind.",
  },
  {
    value: "health",
    label: "Health",
    component: "StatHealthCard",
    file: "react/src/components/StatHealthCard.tsx",
    wide: false,
    adds: "`state`, `bpm` and `height`: a live ECG trace as the body",
    removes: "`body`, plus `health` and `healthBpm`, which the base card no longer declares at all",
    note: "Adds `state`, `bpm` and `height`: a live ECG trace as the body.",
  },
];

export const MEMBER_VALUES = MEMBERS.map((member) => member.value);

export const MEMBER_LABELS: Record<string, string> = Object.fromEntries(
  MEMBERS.map((member) => [member.value, member.label]),
);

export const COMPONENT_OF: Record<string, string> = Object.fromEntries(
  MEMBERS.map((member) => [member.value, member.component]),
);

/** Chart and graph need the room; the rest read better narrow. */
export function isWide(member: string): boolean {
  return MEMBERS.find((entry) => entry.value === member)?.wide === true;
}

export function memberDoc(member: string): MemberDoc {
  return MEMBERS.find((entry) => entry.value === member) ?? MEMBERS[0];
}

/* ------------------------------------------- the playground's own copy and data */

/**
 * Playground-side content. None of it comes from the kit: it is what an app
 * would type, and the Code view prints the same strings the stage renders.
 */
export const APP_COPY = {
  label: "Active capsules",
  value: 128,
  subtitle: "across 3 regions",
} as const;

export const BREAKDOWN = [
  { label: "Running", value: 96 },
  { label: "Paused", value: 24 },
  { label: "Failed", value: 8, color: "rose" as const },
];

export const GOALS = [
  { value: 78, label: "Uptime target", icon: "HealthCheck" as const },
  { value: 45, label: "Cost budget", icon: "Shop" as const },
  { value: 92, label: "Coverage", icon: "Rocket" as const },
];

export const CHART_DATA = [
  {
    id: "regions",
    label: "By region",
    centerLabel: "capsules",
    items: [
      { label: "us-east", value: 48 },
      { label: "eu-west", value: 31 },
      { label: "ap-south", value: 22 },
      { label: "sa-east", value: 9 },
    ],
  },
  {
    id: "tiers",
    label: "By tier",
    centerLabel: "capsules",
    items: [
      { label: "Standard", value: 71 },
      { label: "Premium", value: 27 },
      { label: "Trial", value: 12 },
    ],
  },
];

export const GRAPH_DATA = [
  { name: "Mon", requests: 42, errors: 4 },
  { name: "Tue", requests: 58, errors: 7 },
  { name: "Wed", requests: 51, errors: 3 },
  { name: "Thu", requests: 73, errors: 9 },
  { name: "Fri", requests: 66, errors: 5 },
];

export const GRAPH_SERIES = [
  { key: "requests", label: "Requests" },
  { key: "errors", label: "Errors" },
];

/**
 * The right-hand side the Code view prints for the donut's row action. `h.const`
 * supplies `const pick = ` and the closing semicolon, so this is the value only.
 * A legend row is a button precisely because the app gave it one of these.
 */
export const CHART_PICK_SOURCE = [
  "(label: string) => {",
  '  console.info("picked", label);',
  "}",
].join("\n");

/** The BPM stops the legacy playground offered; `bpm` itself defaults to 60. */
export const BPM_OPTIONS = [
  { label: "48", value: "48" },
  { label: "60", value: "60" },
  { label: "96", value: "96" },
  { label: "128", value: "128" },
];

/** The ring stops the legacy playground offered; empty means the size decides. */
export const RING_OPTIONS = [
  { label: "(from size)", value: "" },
  { label: "40", value: "40" },
  { label: "64", value: "64" },
  { label: "88", value: "88" },
];

/* ------------------------------------------------------------ the facts read */

export interface TileFacts {
  role: string | null;
  tabIndex: string | null;
  hasPopup: string | null;
  expanded: string | null;
  skeleton: boolean;
  live: string;
  progressValues: string[];
  /** What the title span says, or null when the member has no title slot. */
  title: string | null;
  /** What the figure says. Null when the body owns that slot. */
  figure: string | null;
  /** The name a donut, a ring or the trace published for itself. */
  graphicNames: string[];
  /** Legend rows the app gave an action: they are buttons, not divs. */
  legendRows: number;
  canvases: number;
  graphics: number;
  /** The count tile's rows under the figure. */
  breakdownRows: number;
  /** Recharts' container, which jsdom never gives a width. */
  charts: number;
  /** How many series the graph drew swatches for. */
  swatches: number;
  rows: number;
  buttons: number;
}

export const EMPTY_TILE_FACTS: TileFacts = {
  role: null,
  tabIndex: null,
  hasPopup: null,
  expanded: null,
  skeleton: false,
  live: "Nothing is announcing",
  progressValues: [],
  title: "Nothing mounted",
  figure: "Nothing",
  graphicNames: [],
  legendRows: 0,
  canvases: 0,
  graphics: 0,
  breakdownRows: 0,
  charts: 0,
  swatches: 0,
  rows: 0,
  buttons: 0,
};

/** Read the document the member rendered. Everything here is observable. */
export function tileFactsOf(scope: HTMLElement | null): TileFacts {
  const root = scope?.querySelector<HTMLElement>(TILE_SELECTORS.member) ?? null;
  const card = root?.querySelector<HTMLElement>(TILE_SELECTORS.card) ?? root;
  const bars = card ? Array.from(card.querySelectorAll(TILE_SELECTORS.progressbar)) : [];
  const live = card?.querySelector(TILE_SELECTORS.status);
  const graphics = card ? Array.from(card.querySelectorAll(TILE_SELECTORS.graphic)) : [];
  // The list the base card opens is portalled outside this stage's subtree.
  const dialog = document.querySelector('[role="dialog"]');
  return {
    role: card?.getAttribute("role") ?? null,
    tabIndex: card?.getAttribute("tabindex") ?? null,
    hasPopup: card?.getAttribute("aria-haspopup") ?? null,
    expanded: card?.getAttribute("aria-expanded") ?? null,
    skeleton: (card?.querySelectorAll(TILE_SELECTORS.pulse).length ?? 0) > 0,
    live: (live?.textContent ?? "").trim() || "Nothing is announcing",
    progressValues: bars.map((bar) => bar.getAttribute("aria-valuenow") ?? ""),
    title: card?.querySelector(TILE_SELECTORS.title)?.textContent?.trim() ?? null,
    figure: card?.querySelector(TILE_SELECTORS.figure)?.textContent?.trim() ?? null,
    graphicNames: graphics.map(
      (node) => node.getAttribute("aria-label") ?? "(a graphic with no name)",
    ),
    legendRows: card?.querySelectorAll(TILE_SELECTORS.legendRow).length ?? 0,
    canvases: card?.querySelectorAll(TILE_SELECTORS.canvas).length ?? 0,
    graphics: graphics.length,
    breakdownRows: card?.querySelectorAll(TILE_SELECTORS.breakdownRow).length ?? 0,
    charts: card?.querySelectorAll(TILE_SELECTORS.chart).length ?? 0,
    swatches: card?.querySelectorAll(TILE_SELECTORS.swatch).length ?? 0,
    rows: dialog?.querySelectorAll(".stat-drilldown-row").length ?? 0,
    buttons: card?.querySelectorAll(TILE_SELECTORS.button).length ?? 0,
  };
}

/** Are two readings of the document the same reading? React needs to be told. */
export function sameTileFacts(current: TileFacts, next: TileFacts): boolean {
  return (
    current.role === next.role &&
    current.tabIndex === next.tabIndex &&
    current.hasPopup === next.hasPopup &&
    current.expanded === next.expanded &&
    current.skeleton === next.skeleton &&
    current.live === next.live &&
    current.title === next.title &&
    current.figure === next.figure &&
    current.legendRows === next.legendRows &&
    current.canvases === next.canvases &&
    current.graphics === next.graphics &&
    current.breakdownRows === next.breakdownRows &&
    current.charts === next.charts &&
    current.swatches === next.swatches &&
    current.rows === next.rows &&
    current.buttons === next.buttons &&
    current.graphicNames.length === next.graphicNames.length &&
    current.graphicNames.every((name, index) => name === next.graphicNames[index]) &&
    current.progressValues.length === next.progressValues.length &&
    current.progressValues.every((value, index) => value === next.progressValues[index])
  );
}

/** What the body of the card currently is, from what the document contains. */
export function bodyOf(facts: TileFacts): string {
  if (facts.canvases > 0) return "an ECG trace drawn on a canvas";
  if (facts.charts > 0)
    return "a chart the browser has not measured yet — recharts is waiting for a width";
  if (facts.legendRows > 0) return `${facts.legendRows} legend rows you can act on`;
  if (facts.breakdownRows > 0)
    return `${facts.breakdownRows} breakdown row${facts.breakdownRows === 1 ? "" : "s"} under the figure`;
  if (facts.graphics > 0) return `${facts.graphics} named graphic${facts.graphics === 1 ? "" : "s"}`;
  if (facts.buttons > 0) return `${facts.buttons} control${facts.buttons === 1 ? "" : "s"} of its own`;
  if (facts.figure !== null && facts.figure !== "Nothing") return "the figure itself";
  return "nothing but the title";
}

/** One sentence naming what the reader is looking at, from the facts alone. */
export function tileCaptionOf(facts: TileFacts, component: string): string {
  const identity =
    facts.role === "button"
      ? `${component} in the frame: a div wearing the button role, in the tab order`
      : `${component} in the frame: one div, no role, not in the tab order`;
  const body = facts.skeleton
    ? "its copy replaced by placeholders hidden from the tree"
    : `its body is ${bodyOf(facts)}`;
  const figure =
    facts.figure === null
      ? "and the slot the number would take belongs to the body"
      : `and the figure reads ${facts.figure}`;
  return `${identity}, ${body}, ${figure}.`;
}

export const FACT_LABELS = [
  "The card itself",
  "In the tab order",
  "The overlay",
  "What the title says",
  "The figure reads",
  "The body is",
  "Rows under the count",
  "The chart's own legend",
  "Named by",
  "Legend you can press",
  "Live counter",
  "Progress",
  "Loader",
] as const;

/** The rows the stage prints, each one a reading rather than an echo. */
export function tileFactRowsOf(facts: TileFacts): { label: string; value: string }[] {
  return [
    {
      label: "The card itself",
      value: facts.role === "button" ? "role of button" : "one div, no role",
    },
    {
      label: "In the tab order",
      value: facts.tabIndex === "0" ? "yes — Enter and Space activate it" : "no",
    },
    {
      label: "The overlay",
      value:
        facts.hasPopup === "dialog"
          ? `says it can open a dialog${facts.expanded === "true" ? ", and it is open" : ""}`
          : "nothing anchored to it",
    },
    {
      label: "What the title says",
      value: facts.title === null ? "no title in the tree" : facts.title,
    },
    {
      label: "The figure reads",
      value: facts.figure === null ? "no figure — the body owns that slot" : facts.figure,
    },
    { label: "The body is", value: bodyOf(facts) },
    {
      label: "Rows under the count",
      value:
        facts.breakdownRows > 0
          ? `${facts.breakdownRows} row${facts.breakdownRows === 1 ? "" : "s"}, label and figure each`
          : "none",
    },
    {
      label: "The chart's own legend",
      value:
        facts.swatches > 0
          ? `${facts.swatches} series swatch${facts.swatches === 1 ? "" : "es"}`
          : "no swatches",
    },
    {
      label: "Named by",
      value: facts.graphicNames.length > 0 ? facts.graphicNames.join(", ") : "nothing but its own text",
    },
    {
      label: "Legend you can press",
      value: facts.legendRows > 0 ? `${facts.legendRows} row(s) with a button role` : "no legend rows act",
    },
    { label: "Live counter", value: facts.live },
    {
      label: "Progress",
      value:
        facts.progressValues.length === 0
          ? "no progress bar in the tree"
          : facts.progressValues.every((value) => value === "")
            ? "one progress bar, indeterminate"
            : `one progress bar at ${facts.progressValues.join(" and ")}`,
    },
    {
      label: "Loader",
      value: facts.skeleton ? "placeholders, hidden from the tree" : "none",
    },
  ];
}

/* ---------------------------------------------------------------- the hint */

export const STAGE_HINT =
  "The picker changes which component mounts; every control below it is a prop of " +
  "the base card, so the same knob moves all seven the same way. The lines under " +
  "the frame are read out of the document rather than from the knobs — which is " +
  "how a member that takes away a prop (the goal tile has no figure to print) " +
  "shows up as a difference instead of a surprise.";

/* ------------------------------------------------------------- the keyboard */

/**
 * Only bindings grep-present in the family's own files. Five of the seven
 * components contain no key handler at all — they inherit the base card's one
 * — and the donut's legend is the single place the family adds an activation of
 * its own.
 */
export const TILE_KEYS: KeyboardBinding[] = [
  {
    keys: ["Enter"],
    action:
      "Activates the card when something can happen to it — `onClick` or the list behind it — through the base card's one key handler. The legend rows of the donut take `Enter` too, and only when the app gave that slice an action.",
  },
  {
    keys: ["Space"],
    action:
      "The same two activations. Both the card's handler and the legend's call `preventDefault` first, so a space scrolls nothing while a tile owns the keystroke.",
  },
  {
    keys: ["Tab"],
    action:
      "Moves through whatever the member puts in the document: the pager's arrows, the retry, the donut's legend rows, the rows of an open list. No handler anywhere in the family reads `Tab`.",
  },
];

/** What the family deliberately does *not* do — the half a reader needs too. */
export const TILE_KEYLESS: KeyboardBinding[] = [
  {
    keys: ["Arrow"],
    action:
      "Nothing pages with the keyboard, on any member. The pager's two arrows are buttons, and the donut's slices are not a list you move through.",
  },
  {
    keys: ["Escape"],
    action:
      "Not the tile's. An open drilldown closes on Escape through the overlay the base card leans on, which returns focus to the card.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Do nothing on a tile nobody can act on: with no `onClick` and no list behind it there is no role, no tab stop, and no key handler to answer them.",
  },
  {
    keys: ["Any key"],
    action:
      "The chart, the graph and the trace answer no keys at all. Their own files contain no key handler; the axes, the grid and the legend are drawings, and the legend only becomes keyboard-operable when its row has an action.",
  },
];

/* ---------------------------------------------------------------- the tables */

export const TILE_TABLE_TITLES = [
  "StatTile — the rename layer",
  "StatCountTile",
  "StatGoalTile",
  "StatChartTile",
  "StatGraphTile",
  "StatHealthCard",
] as const;

const OTHERS =
  "Everything else is the base card's — the surface, the icon, the trend, the meta strip, the pager, the loader, the drilldown. Its table is on the Stat Card page.";

export const TILE_TABLES: PropDoc[][] = [
  [
    {
      name: "progress",
      type: "boolean | number | { value, label?, color? }",
      default: "false",
      description:
        "Widened from the base card's `boolean | number` to also take the old bar object. An object implies the bar: its `value` becomes `progress`, its `label` the bar's label and its `color` the bar's hue, unless the modern props say otherwise.",
    },
    {
      name: "meta",
      type: "StatTileMeta[]",
      description:
        "The same strip as the base card's. Its item type adds two declared-but-never-read keys, listed below, because the tile once drew meta as plain icon and text.",
    },
    {
      name: "title",
      type: "ReactNode",
      description:
        "@deprecated Use `label`. Resolved as `label ?? title`, so passing both prints the `label`.",
    },
    {
      name: "color",
      type: "TrueColor",
      description: "@deprecated Use `tone`. Resolved as `tone ?? color`.",
    },
    {
      name: "textColor",
      type: "TrueColor",
      description:
        "@deprecated Use `labelTone` and `valueTone`. One hue for both, because the base card only splits them: `labelTone ?? textColor` and `valueTone ?? textColor`.",
    },
    {
      name: "progressSpinner",
      type: "boolean | number",
      description:
        "@deprecated Use `progress` with the default `progressType` of `spinner`. It existed only because the old `progress` was a bar object and shadowed the base card's corner spinner.",
    },
    {
      name: "withHoverEffect",
      type: "boolean",
      description: "@deprecated Use `hoverEffect`. Resolved as `hoverEffect ?? withHoverEffect`.",
    },
    {
      name: "spinnerColor",
      type: "TrueColor",
      description: "@deprecated Use `spinnerTone`. Resolved as `spinnerTone ?? spinnerColor`.",
    },
    {
      name: "meta[].variant",
      type: '"text" | "badge"',
      description:
        "@deprecated Never read. Declared on the item type and ignored in the body — the tile drew every meta item as icon plus text.",
    },
    {
      name: "meta[].color",
      type: "TrueColor",
      description: "@deprecated Never read.",
    },
    { name: "…", type: "StatCardProps", description: OTHERS },
  ],
  [
    {
      name: "breakdown",
      type: "{ label, value, color? }[]",
      description:
        "Rows under the count, a label and a figure each. Empty or absent and the slot is not rendered at all. The row's `color` tints the figure and falls back to the body colour, or to white on a gradient card.",
    },
    {
      name: "size",
      type: '"xs" | "sm" | "md" | "lg" | "xl"',
      default: '"xl"',
      description:
        "The one default this member changes: the headline count used to be a hardcoded `text-5xl`, and `xl` on the shared scale is that same size, now dialable.",
    },
    { name: "count", type: "ReactNode", description: "@deprecated Use `value`." },
    { name: "title", type: "ReactNode", description: "@deprecated Use `label`." },
    { name: "color", type: "TrueColor", description: "@deprecated Use `tone`." },
    {
      name: "textColor",
      type: "TrueColor",
      description: "@deprecated Use `labelTone` and `valueTone`.",
    },
    { name: "withHoverEffect", type: "boolean", description: "@deprecated Use `hoverEffect`." },
    { name: "spinnerColor", type: "TrueColor", description: "@deprecated Use `spinnerTone`." },
    {
      name: "errorVariant",
      type: '"text" | "badge"',
      description:
        "@deprecated Never read. Destructured to an unused name and dropped: the error block the base card draws has no variant to set.",
    },
    {
      name: "children",
      type: "—",
      description:
        "Not available: the type omits it, because the breakdown rows are what the member puts in that slot.",
    },
    { name: "…", type: "StatCardProps", description: OTHERS },
  ],
  [
    {
      name: "goals",
      type: "{ value, label, icon, color?, tooltip? }[]",
      description:
        "Required. One ring per entry. `color` omitted means the theme palette decides, by index; `tooltip` is the row's own hover text.",
    },
    {
      name: "ringSize",
      type: "number",
      default: "the card's `size`",
      description:
        "Diameter in px. Without it the size decides — 36, 44, 56, 68, 80 across `xs` to `xl` — with the stroke scaling with it. The ring was a fixed 56 px at every size before this prop existed.",
    },
    { name: "title", type: "ReactNode", description: "@deprecated Use `label`." },
    { name: "color", type: "TrueColor", description: "@deprecated Use `tone`." },
    {
      name: "value, subtitle, body",
      type: "—",
      description:
        "Not available: the type omits all three. The rings are the body, so there is no figure to print and no subtitle line under it — the numbers live in the rings' own labels.",
    },
    { name: "…", type: "StatCardProps", description: OTHERS },
  ],
  [
    {
      name: "data",
      type: "{ id, label, centerLabel, items }[]",
      description:
        "Required. One donut per dataset, each with the text drawn in its centre and its own list of items. An item is `{ label, value, color?, intensity?, onClick? }`; `color` omitted means the palette decides by index.",
    },
    {
      name: "intensity",
      type: "string",
      description:
        "@deprecated Never read. The class was built from two interpolations and only the `-500` step is emitted for every tone, so any other value silently rendered no colour at all.",
    },
    {
      name: "onClick",
      type: "() => void",
      description:
        "On the item, not the tile. With it the legend row becomes a real button — role, tab stop and Enter or Space; without it the row is text and takes no keystroke.",
    },
    {
      name: "chartSize",
      type: "number",
      default: "the card's `size`",
      description: "Diameter of the donut in px, overriding what the size implies.",
    },
    { name: "title", type: "ReactNode", description: "@deprecated Use `label`." },
    { name: "color", type: "TrueColor", description: "@deprecated Use `tone`." },
    {
      name: "value, subtitle, body",
      type: "—",
      description: "Not available: the type omits all three — the donut is the body.",
    },
    { name: "…", type: "StatCardProps", description: OTHERS },
  ],
  [
    {
      name: "data",
      type: "any[]",
      description: "Required. One row per x position; each series reads its own key out of the row.",
    },
    {
      name: "series",
      type: "{ key, label, color? }[]",
      description: "Required. Which keys of each row to draw, what to call them, and in which hue.",
    },
    {
      name: "chartType",
      type: '"bar" | "sparkline"',
      default: '"bar"',
      description: "Which chart to draw.",
    },
    {
      name: "variant",
      type: "PanelVariant | StatGraphChartType",
      description:
        "The Panel surface, as on every other card. It still accepts `\"bar\"` and `\"sparkline\"` so old call sites keep working — those are read as `chartType` and the surface falls back to its default. Before, this prop *was* the chart kind and the base card's `variant` was omitted: the one Stat component that could not be given a surface.",
    },
    {
      name: "height",
      type: "number",
      default: "200",
      description: "The bar chart's height. The sparkline is drawn 80 px tall whatever it is told.",
    },
    {
      name: "showAxes",
      type: "boolean",
      default: "true",
      description: "Bar chart only — the sparkline has no axes to hide.",
    },
    {
      name: "showGrid",
      type: "boolean",
      default: "true",
      description: "Bar chart only.",
    },
    {
      name: "showLegend",
      type: "boolean",
      default: "true",
      description: "Bar chart only.",
    },
    {
      name: "showTooltip",
      type: "boolean",
      default: "true",
      description: "Both charts. The readout is portalled to the document, as on the multi-progress bar.",
    },
    {
      name: "yDomain",
      type: "[number | string, number | string]",
      default: "[0, \"auto\"]",
      description: "The sparkline's own scale. Use `[\"auto\", \"auto\"]` to let it find its own floor.",
    },
    {
      name: "chartAnimation",
      type: "boolean",
      default: "true",
      description: "Enter and update animation. Off is the right answer for high-frequency updates.",
    },
    {
      name: "chartAnimationDuration",
      type: "number",
      default: "250",
      description: "How long that animation runs, in ms.",
    },
    {
      name: "maxDataPoints",
      type: "number",
      default: "0",
      description: "A cap on drawn points, to keep redraws cheap. 0 means no cap.",
    },
    { name: "title", type: "ReactNode", description: "@deprecated Use `label`." },
    { name: "color", type: "TrueColor", description: "@deprecated Use `tone`." },
    { name: "body", type: "—", description: "Not available: the type omits it — the chart is the body." },
    { name: "…", type: "StatCardProps", description: OTHERS },
  ],
  [
    {
      name: "state",
      type: '"healthy" | "warning" | "unhealthy"',
      description:
        "Required. The trace to draw: steady when healthy, jittered when degraded, flat when down. There is no default — a tile cannot decide for itself whether the service is up.",
    },
    {
      name: "bpm",
      type: "number",
      default: "60",
      description: "Beats per minute: how often the trace repeats.",
    },
    {
      name: "height",
      type: "number",
      default: "the card's `size`",
      description:
        "The strip's height in px, overriding what the size implies — 36, 44, 60, 72, 80 across `xs` to `xl`.",
    },
    {
      name: "size",
      type: '"xs" | "sm" | "md" | "lg" | "xl"',
      default: '"md"',
      description: "Keeps the base card's default, and scales the trace with it.",
    },
    {
      name: "body, health, healthBpm",
      type: "—",
      description:
        "Not available: the type omits all three. `body` because the card fills it with the monitor; `health` and `healthBpm` are vestigial — the strip used to be two props on the base card, which no longer declares them at all.",
    },
    { name: "…", type: "StatCardProps", description: OTHERS },
  ],
];

/* -------------------------------------------------- the lines this page quotes */

/** The two files' worth of lines, verbatim, with the file each came from. */
export function excerpt(file: string, lines: string[]): string[] {
  return [`// ${file}`, ...lines];
}

export const METER_FILES = {
  tile: "react/src/components/StatTile.tsx",
  count: "react/src/components/StatCountTile.tsx",
  goal: "react/src/components/StatGoalTile.tsx",
  chart: "react/src/components/StatChartTile.tsx",
  graph: "react/src/components/StatGraphTile.tsx",
  health: "react/src/components/StatHealthCard.tsx",
  card: "react/src/components/StatCard.tsx",
  ecg: "react/src/components/EcgMonitor.tsx",
} as const;

export const EXCERPT_GROUPS: [string, string[], string][] = [
  [
    "The rename layer, line by line",
    [
      "const isProgressObject = (",
      "const barObject = isProgressObject(progress) ? progress : undefined;",
      "label={label ?? title}",
      "tone={tone ?? color}",
      "labelTone={labelTone ?? textColor}",
      "valueTone={valueTone ?? textColor}",
      "hoverEffect={hoverEffect ?? withHoverEffect}",
      "spinnerTone={spinnerTone ?? spinnerColor}",
      'progressType={progressType ?? (barObject ? "bar" : undefined)}',
      "progressLabel={progressLabel ?? barObject?.label}",
      "progressTone={progressTone ?? barObject?.color}",
    ],
    METER_FILES.tile,
  ],
  [
    "The names nobody reads",
    [
      "* @deprecated Never read. `StatTile` rendered meta items as plain",
      "/** @deprecated Never read. */",
    ],
    METER_FILES.tile,
  ],
  [
    "The breakdown, and the size it changed",
    [
      "breakdown && breakdown.length > 0 ? (",
      "const Breakdown: React.FC<{",
      '<div className="mt-auto space-y-3 pt-4">',
      'className="flex items-center justify-between text-sm"',
      'size = "xl",',
      "label={label ?? title}",
      "value={value ?? count}",
      "errorVariant: _errorVariant,",
    ],
    METER_FILES.count,
  ],
  [
    "What a goal tile takes away",
    [
      'extends Omit<StatCardProps, "body" | "value" | "subtitle"> {',
      "goals: StatGoalItem[];",
      "ringSize?: number;",
      'role="img"',
      "const GOAL_TOKENS: Record<",
    ],
    METER_FILES.goal,
  ],
  [
    "The donut publishes its own name",
    [
      "// A donut with no role and no name is invisible to a screen reader;",
      'role="img"',
      "aria-label={`${dataset.label}: ${resolvedItems",
      'role={item.onClick ? "button" : undefined}',
      "tabIndex={item.onClick ? 0 : undefined}",
      'aria-label={`${item.label}: ${item.value}`}',
      "if (!item.onClick) return;",
    ],
    METER_FILES.chart,
  ],
  [
    "The legend answers the keyboard, conditionally",
    [
      "// Clickable legend rows are activatable (WCAG 2.1.1): the row",
      'if (event.key === "Enter" || event.key === " ") {',
      "event.preventDefault();",
      "item.onClick?.();",
    ],
    METER_FILES.chart,
  ],
  [
    "Where `variant` used to mean the chart kind",
    [
      'export const STAT_GRAPH_CHART_TYPES = ["bar", "sparkline"] as const;',
      "const isChartType = (value: unknown): value is StatGraphChartType =>",
      "height = 200,",
      "showLegend = true,",
      "showAxes = true,",
      "showGrid = true,",
      "chartAnimation = true,",
      "chartAnimationDuration = 250,",
      "maxDataPoints = 0,",
    ],
    METER_FILES.graph,
  ],
  [
    "The strip that used to live on every card",
    [
      "state: EcgMonitorState;",
      "bpm = 60,",
      'const ECG_HEIGHT: Record<ControlSize, number> = {',
      "body={",
      "useFullWidth",
    ],
    METER_FILES.health,
  ],
  [
    "The trace is a canvas with a name",
    [
      "const ctx = canvas.getContext(\"2d\");",
      'role="img"',
    ],
    METER_FILES.ecg,
  ],
];

/* ---------------------------------------------------------------- the i18n */

/**
 * The English the family ships with, none of which the dictionary is asked for.
 * Every one is a prop default or a literal inside the base card, which the
 * members hand their text to rather than translate themselves.
 */
export const ENGLISH_ONLY = [
  { key: "the tile's title", text: "whatever `label` (or the old `title`) is given" },
  { key: "the tile's figure", text: "whatever `value` (or the old `count`) is given" },
  { key: "the goal ring's value", text: "`Math.round` of the entry, printed as a percentage" },
  { key: "the donut's centre", text: "`centerLabel`, next to the total the items add up to" },
  { key: "the donut's name", text: "the dataset label plus each item's label and value" },
  { key: "the legend row's name", text: "the item's label, a colon, and its value" },
] as const;

/**
 * Namespaces a reader might guess at, checked against every built-in catalog:
 * none of them exists, because no member of the family asks for a string.
 */
export const NEVER_TRANSLATED = [
  "kit.statcard",
  "kit.statcounttile",
  "kit.statgoaltile",
  "kit.statcharttile",
  "kit.statgraphtile",
  "kit.stathealthcard",
] as const;

/**
 * Copy the kit *does* translate, word for word, under another component's
 * namespace — which is what a tile reaches when it pages through a list or spins
 * a loader, because those are the base card's parts, not the member's.
 */
export const SHARED_TRANSLATED = [
  { text: "Previous page", owner: "kit.pagedpanel.previousPage" },
  { text: "Next page", owner: "kit.pagedpanel.nextPage" },
  { text: "Loading", owner: "kit.progressspinner.loading" },
] as const;
