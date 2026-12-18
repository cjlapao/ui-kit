/**
 * The Pie & Donut playground's fixture: the numbers the stage draws, the words the
 * stage says, and the lines quoted out of the kit so the page can be checked against
 * a file rather than against anyone's memory of one.
 *
 * Nothing here is a claim about behaviour — the claims live in the tests, and the
 * tests read them off the DOM the kit painted.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Stage wiring ─────────────────────────────────────────────────────────────

/** Marks the stage's own wrapper, so a test can find the panel and nothing else. */
export const STAGE_ATTR = "data-pie-chart-stage";

/** The stage writes what it scraped off the chart into these, one per readout. */
export const SERIES_REPORT_ATTR = "data-pie-series-report";
export const SLICE_REPORT_ATTR = "data-pie-slice-report";
export const LABELS_REPORT_ATTR = "data-pie-labels-report";
export const CENTER_REPORT_ATTR = "data-pie-center-report";
export const HOVER_REPORT_ATTR = "data-pie-hover-report";
export const LEGEND_REPORT_ATTR = "data-pie-legend-report";
export const PANEL_HINT_ATTR = "data-pie-panel-hint";

/** The plot element, whichever renderer is painting. */
export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
/** The skeleton the root paints in the chart's place while loading. */
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
/** Legend chips are buttons that report their own hidden state. */
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
/** One group per registered series; the pie's slices live inside it. */
export const PIE_GROUP_SELECTOR = "g[data-chart-series]";
/** A slice: the path inside the per-slice group that carries the centre offset. */
export const SLICE_PATH_SELECTOR = "g[data-chart-series] > g > path";

// ── The picture ──────────────────────────────────────────────────────────────

export const CHART_TITLE = "Storage by tier";
export const SUBTITLE_SVG = "SVG renderer";
export const SUBTITLE_CANVAS = "Canvas renderer";

export interface PieTier {
  name: string;
  value: number;
}

/**
 * The rows the stage draws. They are typed `{ name, value }` on purpose: those are
 * the field names `<Chart.Pie>` reaches for when neither `categoryField` nor
 * `valueField` is passed, so the Code view prints no accessor either.
 *
 * Written by hand so the shares are the ones a reader can do in their head: 1000
 * bytes of the mix, the smallest tier at 5.4% — big enough for the kit's in-slice
 * percent label, which defaults to a 5% floor, and too small for the pill
 * `<Chart.DataLabels>` draws, which cuts off at 6%.
 */
export const PIE_TIERS: readonly PieTier[] = [
  { name: "Hot", value: 342 },
  { name: "Warm", value: 268 },
  { name: "Cool", value: 195 },
  { name: "Cold", value: 141 },
  { name: "Glacier", value: 54 },
];

/** The name the pie series answers to, and the words on its legend entries. */
export const PIE_NAME = "Tier mix";

/** The tier a test aims the pointer at: the first slice, which starts at 12 o'clock. */
export const HOVERED_TIER = "Hot";

/** What the centre says when nothing is hovered, and after the pointer arrives. */
export const CENTER_TITLE = "Total stored";
export const CENTER_SUBTITLE = "five tiers tracked";
/** The total, through the compact format the centre uses when given no formatter. */
export const CENTER_TOTAL_TEXT = "1000";
/** The hovered tier's own line: `Math.round(percent)` plus the kit's own words. */
export const CENTER_HOVER_TEXT = "34% of total";

/** The word `<Chart.Pie peakLabel>` is asked to print on the largest slice. */
export const PEAK_WORD = "PEAK";

/** The donut's cutout, as a ratio of the outer radius. */
export const DONUT_INNER = "0.6";
/** The value `<Chart.Pie minPercentLabel>` is asked for, against its documented 5. */
export const PERCENT_FLOOR = "5";

/** The sum of the rows, which the centre prints when nothing is hovered. */
export const pieTotal = (): number =>
  PIE_TIERS.reduce((total, tier) => total + tier.value, 0);

/** The share of the total a tier holds, as the kit computes it. */
export const pieShare = (tier: PieTier): number => (tier.value / pieTotal()) * 100;

// ── Prop tables ──────────────────────────────────────────────────────────────
// Every row below is a prop the kit declares, read out of
// `react/src/components/chart/react/props.ts`. The descriptions say what the code
// does, not what the name suggests.

export const PIE_ROOT_TABLE: PropDoc[] = [
  {
    name: "Chart.Svg / Chart.Canvas",
    type: "component",
    description:
      "The same tree on either painter. The svg branch is where the slices, the spokes and the percent pills live; the canvas branch replays them through a 2D context.",
  },
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the ring is fitted into. The radius is half the smaller of the two sides, less eight pixels, so a short box decides the circle rather than a wide one.",
  },
  {
    name: "animation",
    type: "false | { duration, easing, type }",
    description:
      "False takes the entrance away entirely. The pie reads only the type: radial grows each slice out of the hub, fade settles the paths and fades the group, and everything else travels the circle in data order.",
  },
  {
    name: "loading",
    type: "boolean",
    description:
      "The chart's absence, aria-hidden, with the built-in Loader over it. The skeleton is the default kind.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Which of the three loaders the root draws. The kind is read whether or not anything is loading, so it only shows its effect with the flag on.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "How far the other series fall back when the pointer is inside this one. A pie alone has nothing to fall back against, so the number only bites once a second series shares the chart.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The accessible name of the plot. With no title and no label the root calls the chart Chart, which is a name no reader would choose for themselves.",
  },
  {
    name: "error",
    type: "ReactNode",
    description:
      "The root's own failure line is Chart failed to render, from the boundary around the plot. The words are the kit's and no dictionary is consulted for them.",
  },
  {
    name: "axes",
    type: "boolean | { x, y }",
    default: "true",
    description:
      "A pie contributes no categories and no values to either axis, so a chart holding nothing but a pie has no axis to take away and the flag changes nothing.",
  },
  {
    name: "sync",
    type: "string",
    description:
      "Shares the pointer with every other chart under the same id. A pie broadcasts the tier name its hit test came up with.",
  },
];

export const PIE_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "The rows. Their order is the slice order: the pie is built with d3's sort disabled, so nothing is reordered by size.",
  },
  {
    name: "valueField",
    type: "string | (row, i) => number",
    default: '"value"',
    description:
      "Which number each slice is sized by. Rows whose value is not a finite number count as nothing towards the total.",
  },
  {
    name: "categoryField",
    type: "string | (row, i) => string",
    default: '"name"',
    description:
      "The word on the legend entry, the outside label and the tooltip row. With no field and no value the entry is named by its index.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The series' own name, which is what the tooltip header says and what the legend falls back to when the slices have registered no presentation yet.",
  },
  {
    name: "color",
    type: "ChartColor",
    description:
      "One colour for every slice. Left out, each slice takes the next hue from the eight-hue series palette, which is why a pie is the one chart that is multicolour by default.",
  },
  {
    name: "colors",
    type: "ChartColor[]",
    description:
      "Per-slice colours, cycled when there are fewer of them than slices. They win over a single color.",
  },
  {
    name: "innerRadius",
    type: "number",
    default: "0",
    description:
      "The donut cutout, as a ratio of the outer radius, clamped at 1. Zero is a pie — and a pie has no hole for a centre readout to sit in, so the centre draws nothing at all.",
  },
  {
    name: "startAngle",
    type: "number",
    default: "0",
    description:
      "Where the first slice begins, in radians, with 0 at 12 o'clock and the angle growing clockwise. The pointer's hit test unwinds the same number.",
  },
  {
    name: "sweepAngle",
    type: "number",
    default: "2π",
    description:
      "How far round the slices travel. A pointer outside the swept arc is answered with nothing, which is why a 180° pie has a dead half.",
  },
  {
    name: "padAngle",
    type: "number",
    default: "0",
    description:
      "The wedge gap in radians, not pixels, so the same setting is a hairline on a small ring and a chasm on a large one.",
  },
  {
    name: "cornerRadius",
    type: "number",
    default: "0",
    description:
      "Round corners in pixels, clamped to half the outer radius by the engine. A ring thinner than twice the number rounds both edges into each other.",
  },
  {
    name: "outerRadius",
    type: "number",
    default: "1",
    description:
      "The ring's share of the plot radius, so lowering it buys headroom for outside labels without touching the chart's height.",
  },
  {
    name: "showPercentLabels",
    type: "boolean",
    default: "false",
    description:
      "The pills inside the slices. Each reads its own share back through the compact rule: whole percents at ten and above, one decimal below.",
  },
  {
    name: "minPercentLabel",
    type: "number",
    default: "5",
    description:
      "The floor, in percent of the total, under which a slice is left unlabeled. It is not the same number as the six percent the value pills cut off at.",
  },
  {
    name: "nightingale",
    type: "boolean",
    default: "false",
    description:
      "Rose mode: every slice takes an equal angle and the value moves to the radius instead. The engine works out a wedge path per tier, arcing each one at its own radius, and the spokes, ticks and outside labels start there too. The wedges on the stage come from the reveal builder, which arcs every slice at the ring's single outer radius, so the stepped ring belongs to the radial and fade entrances — and to them only once they reach their end. Rose mode also turns the outside labels on.",
  },
  {
    name: "showLabels",
    type: "boolean",
    default: "on for nightingale",
    description:
      "Names and values outside the ring, each tied to its slice by a spoke. The anchor flips from start to end depending on which half of the circle the slice sits in.",
  },
  {
    name: "nightingaleTicks",
    type: "boolean",
    description:
      "Night-rose only: one hairline per slice, from just past its own radius to ten percent beyond the ring.",
  },
  {
    name: "nightingaleBands",
    type: "{ from, to, color }[]",
    description:
      "Group arcs outside the ring over an inclusive range of slice indices. A band whose range falls outside the slices is dropped rather than clipped.",
  },
  {
    name: "peakLabel",
    type: "string",
    description:
      "Bold white text at the middle radius of the largest slice. The comment in the props calls PEAK the default; the code has no default at all, so the word only appears when a caller hands one over.",
  },
  {
    name: "animation",
    type: "false | { duration, easing, type }",
    description:
      "The series' own entrance, which overrules the root's when set. The pie does not grow a baseline: it either sweeps round or grows out of the hub.",
  },
  {
    name: "children",
    type: "ReactNode",
    description:
      "A string child is drawn as one line of text dead centre — the cheap centre readout, for when a whole component is more than the hole needs.",
  },
];

export const PIE_CENTER_TABLE: PropDoc[] = [
  {
    name: "Chart.PieCenter · title",
    type: "string",
    description:
      "Small caps above the value. While a slice is hovered the slice's own name takes its place.",
  },
  {
    name: "Chart.PieCenter · value",
    type: "string | number",
    default: "the formatted total",
    description:
      "What sits in the hole at rest. A number goes through the same compact format as everything else, so 1000 arrives as 1000 and 12000 as 12k.",
  },
  {
    name: "Chart.PieCenter · subtitle",
    type: "string",
    description:
      "The line under the value, replaced while hovering by the hovered slice's own percent unless a formatter is handed over.",
  },
  {
    name: "Chart.PieCenter · valueFormatter",
    type: "(value) => string",
    description:
      "Called for the total at rest and for the hovered slice's value, so one function covers both readings.",
  },
  {
    name: "Chart.PieCenter · hoverSubtitle",
    type: "(slice) => string",
    description:
      "The line under the hovered value. Left out, the kit says xx% of total in its own English.",
  },
  {
    name: "Chart.PieCenter · render",
    type: "(state) => ReactNode",
    description:
      "Replaces the whole body with the caller's markup, given the hovered slice and the total. The overlay still belongs to the kit: it is an absolutely positioned div that does not take the pointer.",
  },
  {
    name: "Chart.Legend · orientation",
    type: '"horizontal" | "vertical"',
    description:
      "A pie is the one chart whose legend lists the slices rather than the series: one button per row, in the rows' own order and colours.",
  },
  {
    name: "Chart.Legend · position",
    type: '"top" | "bottom"',
    default: '"top"',
    description:
      "Where the row of chips sits. A vertical legend is pinned to the physical right of the box, whatever the document's direction.",
  },
  {
    name: "Chart.Tooltip · mode",
    type: '"shared" | "follow" | "crosshair"',
    default: '"shared"',
    description:
      "How the popup behaves once the pointer lands inside a slice. The hit test that decides whether it lands at all is the root's, by angle and radius.",
  },
  {
    name: "Chart.AxisBadges · mode",
    type: '"hover" | "endpoints" | "both"',
    default: '"hover"',
    description:
      "Badges pinned to the value axis. A pie has no value axis to pin them to, so the child draws nothing here.",
  },
  {
    name: "Chart.DataLabels · position",
    type: '"last" | "all" | "none"',
    default: '"none"',
    description:
      "Only all paints a pie, and then one pill per slice at the middle radius, skipping anything under six percent of the total. last and none leave a pie bare.",
  },
  {
    name: "Chart.Hover · onHover",
    type: "(state) => void",
    description:
      "The child that draws nothing and arms everything — and is never mounted. The root reads its presence to flip hoverEnabled, then keeps the element out of every layer it renders, so the effect that would call this callback never runs: a page learns what the pointer is doing from what the kit paints, not from a listener.",
  },
];

// ── Excerpts ─────────────────────────────────────────────────────────────────
// Quoted line by line out of the files named, so the page can be checked against
// them rather than against anyone's memory of them.

export interface PieExcerpt {
  filename: string;
  code: string;
}

const CHART = "react/src/components/chart";

export const PIE_EXCERPTS: PieExcerpt[] = [
  {
    filename: `${CHART}/engine/series/pie.ts`,
    code: `·· export function computePieGeometry(input: PieSeriesInput): PieGeometry {
··   const startAngle = input.startAngle ?? 0;
··   const sweepAngle = input.sweepAngle ?? Math.PI * 2;
··   const padAngle = input.padAngle ?? 0;`,
  },
  {
    filename: `${CHART}/engine/series/pie.ts`,
    code: `··   const sliceCorner = Math.max(
··     0,
··     Math.min(input.cornerRadius ?? 0, outerRadius / 2),
··   );
··   const innerRadius = Math.max(0, outerRadius * Math.min(1, innerRadiusRatio));`,
  },
  {
    filename: `${CHART}/engine/series/pie.ts`,
    code: `··   const total = items.reduce((acc, d) => acc + (Number.isFinite(d.value) ? d.value : 0), 0);`,
  },
  {
    filename: `${CHART}/engine/series/pie.ts`,
    code: `··   const arcs = pie<{ value: number; radiusT: number }>()
··     .value((d) => (nightingale ? 1 : d.value))
··     .sort(null)`,
  },
  {
    filename: `${CHART}/engine/series/pie.ts`,
    code: `··       popOffset: {
··         dx: Math.sin(mid) * POP_OUT_PX,
··         dy: -Math.cos(mid) * POP_OUT_PX,
··       },`,
  },
  {
    filename: `${CHART}/react/series/PieSeries.tsx`,
    code: `··   const pctLabel = (v: number) =>
··     (v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10)) + "%";`,
  },
  {
    filename: `${CHART}/react/series/PieSeries.tsx`,
    code: `··     const minPct = d.pieMinPercentLabel ?? 5;
··     const rLabel = (final.innerRadius + final.outerRadius) / 2;`,
  },
  {
    filename: `${CHART}/react/series/PieSeries.tsx`,
    code: `··     final.slices.forEach((s, i) => {
··       const pct = (s.value / final.total) * 100;
··       if (pct < minPct) return;`,
  },
  {
    filename: `${CHART}/react/series/PieSeries.tsx`,
    code: `··     return (
··       <g key={i} transform={\`translate(\${final.cx} \${final.cy})\`}>
··         <path
··           d={path}
··           fill={sliceColors[i] ?? baseColor}`,
  },
  {
    filename: `${CHART}/react/series/PieSeries.tsx`,
    code: `··               transform={isHovered ? \`translate(\${off.dx} \${off.dy})\` : undefined}`,
  },
  {
    filename: `${CHART}/react/series/PieSeries.tsx`,
    code: `··   const outerRadius =
··       (Math.min(area.width, area.height) / 2 - 8) *
··       (me.descriptor.pieOuterRadius ?? 1);`,
  },
  {
    filename: `${CHART}/react/features/PieCenter.tsx`,
    code: `··   if (!pres || pres.innerRadius <= 0) return null;`,
  },
  {
    filename: `${CHART}/react/features/PieCenter.tsx`,
    code: `··                 : \`\${Math.round(h.percent)}% of total\``,
  },
  {
    filename: `${CHART}/react/features/Legend.tsx`,
    code: `··     if (d.type === "pie") {
··       const pres = ctx.piePresentations.get(d.id);
··       if (pres) {
··         return pres.slices.map((slice) => ({`,
  },
  {
    filename: `${CHART}/react/features/DataLabels.tsx`,
    code: `··           return pres.slices
··             .filter((sl) => sl.value / pres.total >= 0.06)`,
  },
  {
    filename: `${CHART}/react/series-utils.ts`,
    code: `··     const valueField = pp.valueField ?? "value";
··     const categoryField = pp.categoryField ?? "name";`,
  },
  {
    filename: `${CHART}/react/series-utils.ts`,
    code: `··       piePeakLabel: pp.peakLabel,`,
  },
];

export const PIE_ROOT_EXCERPTS: PieExcerpt[] = [
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··       let angle = Math.atan2(dx, -dy); // d3 convention: 0 up, clockwise
··       if (angle < 0) angle += Math.PI * 2;`,
  },
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··         const outer = Math.min(area.width, area.height) / 2 - 8;
··         if (dist > outer) return null;`,
  },
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··         if (a > sweep) return null;`,
  },
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··         const nightingale = s.descriptor.pieNightingale === true;
··         const total = nightingale
··           ? values.length`,
  },
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··         if (!hoverEnabled) return;`,
  },
];

// ── Internationalization ─────────────────────────────────────────────────────
// Which English the chart writes itself, and which English belongs to the page.

export const PIE_TRANSLATED_BY_CALLER: readonly string[] = [
  "the tier names — Hot, Warm, Cool, Cold and Glacier are values in the reader's own rows",
  "the series name, which the page passes and the tooltip header repeats",
  "the title and subtitle, which the page composes",
  "the centre's title, value and subtitle, which are props or the caller's own render",
  "the outside labels, whose text comes from the category and value fields",
  "the peak word, which the code has no default for and the caller must supply",
];

export const PIE_ENGLISH_ONLY: readonly string[] = [
  "the centre's hovered line, which the kit writes as xx% of total",
  "the percent signs on the in-slice pills, which the series appends itself",
  "No data, the empty-state line",
  "Chart failed to render, the built-in error line",
  "the built-in Loader's own strings under the spinner and progress kinds",
];

export const PIE_NEVER_IN_CATALOG =
  "No pie namespace exists in the built-in catalog, and nothing in the pie tree asks for one: the words it writes are either its own or the caller's.";

// ── Panel hint ───────────────────────────────────────────────────────────────

export const HINT_LEAD =
  "Each sentence below the chart is read back off the DOM the kit painted, not from the control state above: the slice paths, their fills, the percent pills and the centre's own lines.";

export const HINT_DONUT =
  "The cutout is a ratio of the outer radius, so the hole grows with the ring rather than being measured in pixels — and at zero the centre readout disappears with it, because there is no hole to put it in.";

export const HINT_PIE =
  "With the cutout at zero this is a full pie: the centre has nowhere to sit, so the readout you see is nothing at all and the total is lost to the reader.";

export const HINT_NIGHT =
  "Rose mode gives every slice the same angle and puts the value into the radius. The kit does work that radius out per tier — each spoke, tick and label starts at its own tier's radius, stepping in toward the hub as the value falls — but every wedge you see here is drawn at the ring's one outer radius. The builder that draws them takes the outer radius once for the whole ring, and it is what runs for the default entrance and for a switched-off one alike: the entrance type is read off the animation object, and `false` is not one. The engine does hold a stepped path per tier, and the radial and fade entrances are the ones that read those, so the stepped ring belongs to them — and only once they actually reach their end.";

export const HINT_PERCENT =
  "The pill says what the kit worked out, not what the row holds: whole percents at ten and above, one decimal below, and a slice under the floor left unlabeled.";

export const HINT_LEGEND =
  "A pie's legend lists the slices, five buttons for one series — and they all carry the same series id, so pressing any one of them hides the whole pie rather than the tier it is labelled with.";

export const HINT_VALUES =
  "The value pills only appear in the position that knows about slices: every pill sits at the middle radius of its own slice, and the smallest tier is under the six percent the pills cut off at.";

export const HINT_LOADING =
  "The skeleton is the chart's absence, aria-hidden and all; the spinner and progress kinds leave the ring painted under a Loader that does have role=\"status\".";
