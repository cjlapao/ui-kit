/**
 * The Breakdown Card stage's own vocabulary: the attributes the stage writes, the
 * selectors it measures with, the copy it prints, and the facts it reads back out
 * of the rendered card.
 *
 * Everything here is a claim about `react/src/components/BreakdownCard.tsx` and
 * nothing else — the snippet and page tests read that file to check each of them,
 * so a claim that stops being true stops being writable here.
 */
import type { BreakdownItem, BreakdownStat, TrueColor } from "@cjlapao/ui-kit";
import { C, type PropDoc } from "../../shared/A11ySections";

/* ── the stage's own hooks into the DOM ───────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-breakdown-card-stage";
export const ROOT_ATTR = "data-breakdown-card-demo-root";
export const FRAME_ATTR = "data-breakdown-card-frame";
export const CHROME_ATTR = "data-breakdown-card-chrome";
export const CAPTION_ATTR = "data-stage-caption";
export const LOG_ATTR = "data-breakdown-card-event-log";

export const REPORT_ATTR = "data-report";
export const TITLE_REPORT = "data-card-title";
export const ROWS_REPORT = "data-part-rows";
export const SLICES_REPORT = "data-donut-slices";
export const DONUT_REPORT = "data-donut-name";
export const SHARES_REPORT = "data-shares";
export const STATS_REPORT = "data-stats";
export const CTA_REPORT = "data-cta";
export const STOPS_REPORT = "data-tab-stops";
export const SKELETON_REPORT = "data-skeleton";
export const LAST_REPORT = "data-last-event";

/**
 * What the card really is, as the component builds it: a `<section>` surface from
 * Panel, a heading, one donut drawn as a single `role="img"` svg, a `<ul>` of
 * labelled rows, a summary grid and one button.
 */
export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  card: "section",
  heading: "h3",
  /** The caption paragraph — only there when `caption` is not the empty string. */
  sub: "h3 + p",
  /** The rows live in the component's own inner `<section>`; the skeleton's do not. */
  rows: "section ul",
  row: "section ul li",
  donut: 'svg[role="img"]',
  /** One `<path>` per slice, inside the series group. */
  slices: "[data-chart-series] > g > path",
  stats: "div.grid",
  /** One cell of the summary strip — the grid is one element, the stats are its children. */
  statCell: "div.grid > div",
  cta: "button",
  skeleton: ".animate-pulse",
  /** The skeleton's own rows, which are not the card's rows. */
  skeletonRow: ".animate-pulse li",
} as const;

/* ── the data the stage offers ────────────────────────────────────────────── */

export type DatasetId = "spend" | "leads" | "empty";

export const DATASET_ORDER: DatasetId[] = ["spend", "leads", "empty"];

export const DATASET_LABEL: Record<DatasetId, string> = {
  spend: "Spend",
  leads: "Leads",
  empty: "Empty",
};

export interface Dataset {
  title: string;
  caption: string;
  items: BreakdownItem[];
  stats: BreakdownStat[];
  cta: string;
}

/**
 * The three decks the page has always shipped with. Values feed the donut and the
 * shares; `displayValue` only ever feeds the row's text, which is the one rule of
 * that prop and the reason the stage keeps a formatted and a plain view of the
 * same numbers.
 */
export const DATASETS: Record<DatasetId, Dataset> = {
  spend: {
    title: "Cloud spend by service",
    caption: "Q3 — all regions",
    items: [
      { id: "compute", label: "Compute", value: 42_800, displayValue: "$42.8k", tone: "blue" },
      { id: "storage", label: "Storage", value: 18_400, displayValue: "$18.4k", tone: "sky" },
      { id: "network", label: "Network", value: 9_100, displayValue: "$9.1k", tone: "teal" },
      { id: "support", label: "Support", value: 4_600, displayValue: "$4.6k", tone: "cyan" },
      { id: "other", label: "Other", value: 2_100, displayValue: "$2.1k", tone: "slate" },
    ],
    stats: [
      { label: "Total", value: "$77.0k" },
      { label: "Budget", value: "$80.0k" },
      { label: "Trend", value: "+6.2%" },
    ],
    cta: "See the whole story",
  },
  leads: {
    title: "Leads by source",
    caption: "rolling 30 days",
    items: [
      { id: "organic", label: "Organic search", value: 1240, displayValue: "1,240", tone: "emerald" },
      { id: "referral", label: "Referrals", value: 731, displayValue: "731", tone: "lime" },
      { id: "social", label: "Social", value: 402, displayValue: "402 ✨", tone: "violet" },
      { id: "paid", label: "Paid", value: 265, displayValue: "265", tone: "amber" },
    ],
    stats: [{ label: "Best week", value: "Aug 12" }],
    cta: "See the whole story",
  },
  empty: {
    title: "Booked by tier",
    caption: "nothing booked yet",
    items: [{ id: "free", label: "Free tier", value: 0, displayValue: "0", tone: "neutral" }],
    stats: [{ label: "Booked", value: "0" }],
    cta: "See the whole story",
  },
};

/** What a deck looks like with `displayValue` stripped — raw values in the rows. */
export const plainItems = (items: BreakdownItem[]): BreakdownItem[] =>
  items.map(({ displayValue: _displayValue, ...rest }) => rest);

export const STRIP_CAPTION = "BreakdownCard";
export const HEADLINE = "Where did it all go";
export const LOG_EMPTY_TEXT = "Nothing reported yet — the card's only control is its button.";

export const STAGE_HINT =
  "Shares are computed from the values, never passed in — the Empty deck shows why: with nothing to divide, every share falls back to a dash. Hover the ring and the centre readout takes the hovered slice; the rows beside it never move.";

/* ── the facts, read off the rendered card ────────────────────────────────── */

export interface StageFacts {
  /** The heading's text — the card's one accessible landmark-ish anchor. */
  title: string;
  /** Labelled rows in the list; zero while the skeleton is up. */
  rows: number;
  /** Slice paths the donut actually drew. */
  slices: number;
  /** The donut svg's accessible name — the chart's fallback, not the title. */
  donut: string | null;
  /** The share column, read out of the rows: "56%, 24%, 12%, 6%". */
  shares: string;
  /** Cells in the summary strip. */
  stats: number;
  /** The button's text, or null when there is no button. */
  cta: string | null;
  /** Buttons a Tab key can reach inside the card. */
  stops: number;
  /** Rows of placeholder ink while loading. */
  skeletonRows: number;
  /** Whether the aria-hidden skeleton is what is on screen. */
  skeleton: boolean;
}

export const EMPTY_FACTS: StageFacts = {
  title: "",
  rows: 0,
  slices: 0,
  donut: null,
  shares: "",
  stats: 0,
  cta: null,
  stops: 0,
  skeletonRows: 0,
  skeleton: false,
};

const focusable = (button: HTMLElement): boolean =>
  button.getAttribute("tabindex") !== "-1" &&
  button.getAttribute("aria-hidden") !== "true" &&
  !button.hasAttribute("disabled") &&
  !button.closest("[inert]");

/**
 * The loading shape borrows the card's own furniture — a `<ul>` of `<li>`s and a
 * `grid` — so anything counted from those has to leave the placeholder out, or
 * the stage would report rows that only exist as bars of ink.
 */
const isReal = (node: HTMLElement): boolean =>
  node.closest(".animate-pulse") === null;

export function stageFactsOf(root: Element | null): StageFacts {
  const card = root?.querySelector(SELECTORS.card);
  if (!card) return EMPTY_FACTS;
  const rows = Array.from(
    card.querySelectorAll<HTMLElement>(SELECTORS.row),
  ).filter(isReal);
  const shares = rows
    .map((row) => {
      const cells = row.querySelectorAll<HTMLElement>("span");
      const share = cells[cells.length - 1];
      return share?.textContent?.trim() ?? "";
    })
    .filter(Boolean)
    .join(", ");
  const cta = Array.from(card.querySelectorAll<HTMLElement>(SELECTORS.cta)).find(
    isReal,
  );
  const skeleton = card.querySelector<HTMLElement>(SELECTORS.skeleton);
  return {
    title: card.querySelector(SELECTORS.heading)?.textContent?.trim() ?? "",
    rows: rows.length,
    slices: card.querySelectorAll(SELECTORS.slices).length,
    donut:
      card.querySelector<SVGElement>(SELECTORS.donut)?.getAttribute("aria-label") ??
      null,
    shares,
    stats: Array.from(card.querySelectorAll<HTMLElement>(SELECTORS.statCell)).filter(
      isReal,
    ).length,
    cta: cta?.textContent?.trim() ?? null,
    stops: Array.from(card.querySelectorAll<HTMLElement>(SELECTORS.cta)).filter(
      (node) => isReal(node) && focusable(node),
    ).length,
    skeletonRows: skeleton
      ? skeleton.querySelectorAll(SELECTORS.skeletonRow).length
      : 0,
    skeleton: !!skeleton,
  };
}

/**
 * The sentence under the card, written from what the DOM holds. No citations in
 * here: the snippet test sweeps every reader-facing string on this page.
 */
export function captionOf(facts: StageFacts, dataset: DatasetId): string {
  if (facts.skeleton) {
    return `\u201c${facts.title}\u201d is in flight: the heading is the only thing left to read, and ${facts.skeletonRows} rows of placeholder ink stand where the parts, the shares and the strip will come back.`;
  }
  const parts =
    facts.rows === 0
      ? "no rows at all"
      : `${facts.rows} ${facts.rows === 1 ? "part" : "parts"} — ${facts.shares}`;
  const ring =
    facts.donut === null
      ? "no ring drawn"
      : `a ${facts.slices}-slice ring named \u201c${facts.donut}\u201d`;
  const strip =
    facts.stats === 0 ? "no strip" : `${facts.stats} ${facts.stats === 1 ? "cell" : "cells"} in the strip`;
  const button = facts.cta ? `one button: \u201c${facts.cta}\u201d` : "no button";
  return `\u201c${facts.title}\u201d (${DATASET_LABEL[dataset]}): ${parts}; ${ring}, ${strip}, ${button}.`;
}

/* ── claims about the component, checked against its source by the tests ───── */

/** The card's own props, in the order the props table prints them. */
export const BREAKDOWN_CARD_PROPS: PropDoc[] = [
  {
    name: "title",
    type: "string",
    description: (
      <>
        The card's one heading, and the name handed to the pie series. It is not
        the donut's accessible name — that stays the chart's own fallback.
      </>
    ),
  },
  {
    name: "caption",
    type: "string",
    default: '""',
    description: (
      <>
        Small copy under the heading. The empty string draws no paragraph at all,
        rather than an empty one.
      </>
    ),
  },
  {
    name: "items",
    type: "BreakdownItem[]",
    description: (
      <>
        The parts. Required — and an empty array is a card with a heading and an
        empty ring, not a card that refuses to render.
      </>
    ),
  },
  {
    name: "stats",
    type: "BreakdownStat[]",
    default: "[]",
    description: (
      <>
        The summary strip along the bottom, for totals that outlive the filter. An
        empty array leaves the strip out entirely, skeleton included.
      </>
    ),
  },
  {
    name: "ctaLabel",
    type: "string",
    default: '""',
    description: "The button's label. Empty means no button is rendered.",
  },
  {
    name: "onCta",
    type: "() => void",
    description: (
      <>
        Handed straight to the button's <C>onClick</C>. With no handler the button
        still renders — a label with nothing behind it is the caller's choice, not
        the card's.
      </>
    ),
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description: (
      <>
        Replaces the body — ring, rows, strip and button — with the card's own
        shape in placeholder ink, at the same height, so nothing jumps when the
        numbers land. The block is <C>aria-hidden</C>; the heading is all that is
        left to a reader.
      </>
    ),
  },
  {
    name: "ctaVariant",
    type: "ButtonVariant",
    default: "SURFACE_TO_BUTTON_VARIANT[variant]",
    description: (
      <>
        Follows the card's own surface unless pinned: an outlined card offers an
        outline button, a tonal card a soft one.
      </>
    ),
  },
  {
    name: "variant",
    type: "SurfaceVariant",
    default: '"outlined"',
    description: "The surface, as every card in the kit takes it.",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: '"none"',
    description: (
      <>
        The card's tint. The comment above the prop still says{" "}
        <C>"neutral"</C>; the default in the code is <C>"none"</C>, which is what
        you get by typing nothing.
      </>
    ),
  },
  {
    name: "padding",
    type: "SurfacePadding",
    default: '"md"',
    description: "Inner padding of the surface.",
  },
  {
    name: "corner",
    type: "SurfaceCorner",
    description: (
      <>
        Forwarded to the surface untouched; left unset, the card gets whatever
        Panel gives by default.
      </>
    ),
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description: (
      <>
        Forwarded to the body Panel: forces at least the first nested-panels depth
        step, so a tinted card stays visible on a matching background.
      </>
    ),
  },
];

/** The two shapes the caller passes in, item by item. */
export const BREAKDOWN_PART_PROPS: PropDoc[] = [
  {
    name: "id",
    type: "string",
    description: "The row's React key. Nothing else reads it.",
  },
  {
    name: "label",
    type: "string",
    description: (
      <>
        The row's text, and the pie's category field — the same string is what the
        chart groups by.
      </>
    ),
  },
  {
    name: "value",
    type: "number",
    description: (
      <>
        The slice, the share and the centre total all come from this one number.
        It is what the donut measures, whether or not the row prints it.
      </>
    ),
  },
  {
    name: "displayValue",
    type: "string",
    description: (
      <>
        Shown instead of the raw value in the row — a formatted count, a currency,
        an emoji. Never reaches the chart or the shares.
      </>
    ),
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description: (
      <>
        Paints the slice and the legend dot. Omitted, the part is blue — the
        fallback is applied per part, so a deck may mix named and unnamed tones.
      </>
    ),
  },
  {
    name: "stats[].label",
    type: "string",
    description: (
      <>
        The small uppercase line above the value. It is also the cell's React key,
        so two stats with the same label collide.
      </>
    ),
  },
  {
    name: "stats[].value",
    type: "string",
    description: (
      <>
        A string, never a number: the strip is the card's one place where the
        caller writes the formatted answer by hand.
      </>
    ),
  },
];

/** Not props: what the component builds from them, checked against its source. */
export const BREAKDOWN_DRAWN_PROPS: PropDoc[] = [
  {
    name: "section",
    type: "Panel surface",
    description: (
      <>
        The card is Panel's own <C>{"<section>"}</C> with <C>w-full</C> merged with
        the caller's <C>className</C>. The card's <C>loading</C> never reaches
        Panel, so the surface goes on reporting <C>aria-busy="false"</C> while the
        body under it is placeholder ink.
      </>
    ),
  },
  {
    name: "Chart.Svg",
    type: "height={176}",
    description: (
      <>
        A single <C>{"<svg>"}</C> with <C>role="img"</C>. With no title child and
        no <C>ariaLabel</C>, the chart names it with its own fallback —{" "}
        <C>Chart</C>.
      </>
    ),
  },
  {
    name: "Chart.Pie",
    type: "innerRadius 0.72 · padAngle 0.02 · cornerRadius 4",
    description: (
      <>
        The donut: <C>valueField="value"</C>, <C>categoryField="label"</C>, and one
        colour per part taken from <C>tone</C>.
      </>
    ),
  },
  {
    name: "Chart.Hover",
    type: "renders nothing",
    description: (
      <>
        Turns pointer hover on; the ring answers <C>onPointerMove</C> and{" "}
        <C>onPointerLeave</C> and nothing else. It has no key route.
      </>
    ),
  },
  {
    name: "Chart.PieCenter",
    type: `"TOTAL" · formatSI(total) · "{n} parts"`,
    description: (
      <>
        The readout in the hole: three <C>{"div"}</C>s absolutely positioned over
        the ring with <C>pointerEvents</C> off, so it is an overlay rather than
        part of the picture — a reader hears these words, which makes them the only
        strings the card speaks by itself. The number in the middle is the
        chart&apos;s <C>formatSI</C> of the total, not the caller&apos;s formatting.
      </>
    ),
  },
  {
    name: "ul > li",
    type: "dot · label · value · share",
    description: (
      <>
        One row per part: an <C>aria-hidden</C> dot, the label truncated, the value
        (or <C>displayValue</C>) in tabular figures, and the share in a fixed{" "}
        <C>w-10</C> mono column.
      </>
    ),
  },
  {
    name: "share",
    type: "Math.round(value / total * 100)%",
    description: (
      <>
        Computed, never passed in. A total of <C>0</C> prints a dash in every row
        rather than a division by zero.
      </>
    ),
  },
  {
    name: "div.grid",
    type: "grid-cols-1 · 2 · 3",
    description: (
      <>
        The summary strip: one column for a single stat, two for two, three for
        three or more — a fourth stat lands in the three-column grid.
      </>
    ),
  },
  {
    name: "div.animate-pulse",
    type: "aria-hidden",
    description: (
      <>
        The loading shape: a ring outline, then rows of placeholder ink — at least
        three of them, never more than seven, with bars stepping down by six
        percent each — and a ghost of the strip and the button, none of it exposed
        to a reader.
      </>
    ),
  },
];

/* ── the keyboard, honestly ───────────────────────────────────────────────── */

export const BREAKDOWN_KEYS = [
  {
    keys: ["Tab"],
    action: (
      <>
        Reaches the CTA button — the one control the card renders. The donut, the
        rows and the strip are text and shapes, so there is nothing else to land
        on.
      </>
    ),
  },
  {
    keys: ["Enter", "Space"],
    action: (
      <>
        Fires <C>onCta</C> while the button has focus. The card installs no key
        handler of its own; this is the browser's, on a real <C>{"<button>"}</C>.
      </>
    ),
  },
];

/** What the card offers the pointer and never the keyboard. */
export const BREAKDOWN_KEYLESS = [
  {
    keys: ["—"],
    action: (
      <>
        <strong>Hover the ring.</strong> The slice lifts and the centre readout
        takes the hovered part's name, value and percent. The chart listens to{" "}
        <C>onPointerMove</C> and <C>onPointerLeave</C> only; no slice is focusable,
        so there are no arrow keys to walk the parts with and no type-ahead to jump
        to one — a keyboard user reads the rows instead, which is why the rows carry
        every number the ring draws.
      </>
    ),
  },
];

/* ── what the card says, in its own words ─────────────────────────────────── */

export interface HardCodedRow {
  text: string;
  where: string;
  note: string;
}

/** Every string the component writes that it made up itself. */
export const HARD_CODED_COPY: HardCodedRow[] = [
  {
    text: "TOTAL",
    where: "the centre readout's title",
    note: "an HTML overlay above the ring, which makes it the one sentence the card speaks out loud",
  },
  {
    text: "{items.length} parts",
    where: "the centre readout's subtitle",
    note: "built by string concatenation, with no plural rule for a single part",
  },
  {
    text: "%",
    where: "the share column",
    note: "appended in a template literal, not by a number formatter",
  },
  {
    text: "—",
    where: "the share column when the total is 0",
    note: "an em dash standing in for a division that cannot happen",
  },
  {
    text: "ChevronRight",
    where: "the CTA's trailing icon",
    note: "an icon registry name, not a string the reader sees",
  },
];

/** What the card's own nodes tell a reader, node by node. */
export const BREAKDOWN_LABELS = [
  {
    node: "Chart.PieCenter",
    said: "TOTAL",
    when: 'the word in the middle of the ring — an HTML overlay above the role="img" svg, so it is spoken as ordinary text',
  },
  {
    node: "share column",
    said: "—",
    when: "every row at once, when the values add up to nothing",
  },
  {
    node: "legend dot",
    said: "aria-hidden",
    when: "the colour carries no meaning a reader needs; the label beside it does",
  },
  {
    node: "loading block",
    said: "aria-hidden",
    when: "the placeholder shape is decoration — which is also why nothing announces that the card is loading",
  },
  {
    node: "Button",
    said: "ChevronRight",
    when: "the CTA's trailing icon, named in the icon registry rather than spelled out",
  },
];

/** The literals, quoted the way the source writes them, for the i18n topic. */
export const LITERALS_CODE = `// BreakdownCard.tsx — every string the component owns
<Chart.PieCenter title="TOTAL" value={total} subtitle={\`\${items.length} parts\`} />
{total > 0 ? \`\${Math.round((item.value / total) * 100)}%\` : "—"}
<Button size="sm" trailingIcon="ChevronRight" onClick={onCta}>`;

/** Whitespace-squashed fragments the snippet test checks against the source. */
export const LITERALS_EXCERPTS = [
  'title="TOTAL"',
  'subtitle={`${items.length} parts`}',
  '{total > 0 ? `${Math.round((item.value / total) * 100)}%` : "—"}',
  'trailingIcon="ChevronRight"',
  'aria-hidden="true"',
];

/* ── the numbers the card hard-codes ──────────────────────────────────────── */

export const DONUT_HEIGHT_PX = 176;
export const INNER_RADIUS = 0.72;
export const PAD_ANGLE = 0.02;
export const CORNER_RADIUS = 4;
export const PIE_CENTER_LABEL = "TOTAL";
export const PARTS_SUFFIX = " parts";
export const SHARE_SUFFIX = "%";
export const EMPTY_SHARE = "—";
export const DEFAULT_PART_TONE: TrueColor = "blue";
export const SKELETON_MIN_ROWS = 3;
export const SKELETON_MAX_ROWS = 7;
export const SKELETON_BAR_START = 68;
export const SKELETON_BAR_STEP = 6;
export const CTA_ICON = "ChevronRight";
export const DONUT_FALLBACK_NAME = "Chart";
export const GRID_COLS = [1, 2, 3];

/** What each surface hands the CTA when `ctaVariant` is not pinned. */
export const SURFACE_TO_BUTTON: Record<string, string> = {
  none: "ghost",
  elevated: "solid",
  outlined: "outline",
  subtle: "ghost",
  tonal: "soft",
  default: "solid",
  glass: "glass",
  // A `simple` card is already a soft fill: a bare link inside it washed into
  // the panel. The CTA takes the button rung of the same name.
  simple: "simple",
  "liquid-glass": "glass",
};
