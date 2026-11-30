/**
 * The Candlestick playground's fixture: the sessions the stage draws, the words the
 * stage says, and the lines quoted out of the kit so the page can be checked against
 * a file rather than against anyone's memory of one.
 *
 * Nothing here is a claim about behaviour — the claims live in the tests, and the
 * tests read them off the DOM the kit painted.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Stage wiring ─────────────────────────────────────────────────────────────

/** Marks the stage's own wrapper, so a test can find the panel and nothing else. */
export const STAGE_ATTR = "data-candlestick-stage";

/** The stage writes what it scraped off the chart into these, one per readout. */
export const ROWS_REPORT_ATTR = "data-candle-rows-report";
export const PLOT_REPORT_ATTR = "data-candle-plot-report";
export const GEOMETRY_REPORT_ATTR = "data-candle-geometry-report";
export const AXES_REPORT_ATTR = "data-candle-axes-report";
export const PILL_REPORT_ATTR = "data-candle-pill-report";
export const LEGEND_REPORT_ATTR = "data-candle-legend-report";
export const HOVER_REPORT_ATTR = "data-candle-hover-report";
export const PANEL_HINT_ATTR = "data-candle-panel-hint";

/** The plot element, whichever renderer is painting. */
export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
/** The skeleton the root paints in the chart's place while loading. */
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
/** Legend chips are buttons that report their own hidden state. */
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
/** One group per registered series; the candles live inside it. */
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
/** A body: the rectangle the series draws per session, in every variant. */
export const BODY_SELECTOR = "g[data-chart-series] rect";
/** A wick, and in the OHLC variant the two price ticks that replace the body. */
export const WICK_SELECTOR = "g[data-chart-series] line";
/** The y axis group, which carries its own gridlines and tick text. */
export const Y_AXIS_SELECTOR = "[data-chart-feature='yaxis-left']";
/** The x axis group; with a categorical field it draws no vertical gridlines. */
export const X_AXIS_SELECTOR = "[data-chart-feature='xaxis']";
/** The tooltip card the root puts up for the snapped session. */
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";

// ── Scraping the shapes the kit drew ─────────────────────────────────────────
// A CSS selector cannot express "a shape the series drew for a session", because
// two shapes in the same group are not sessions: the pill the highlight paints, and
// the rect inside the `<clipPath>` the wipe entrance clips the plot with. So the
// scrapers below walk the tree and say which is which by structure, and the stage's
// readouts and the preview test count the same nodes rather than two similar ones.

const tagName = (node: Element): string => node.tagName.toLowerCase();

/** True for a node that sits under the pill's group or under a `<defs>`. */
const isScenery = (node: Element, series: Element): boolean => {
  let parent = node.parentElement;
  while (parent && parent !== series) {
    const tag = tagName(parent);
    if (tag === "defs") return true;
    if (tag === "g" && parent.hasAttribute("pointer-events")) return true;
    parent = parent.parentElement;
  }
  return false;
};

export interface CandleShapes {
  /** How many sessions the series drew a group for. */
  readonly candles: number;
  /** The bodies, in the order the rows were handed over. Empty under OHLC. */
  readonly bodies: Element[];
  /** The wicks, and under OHLC the three price ticks that stand in for a body. */
  readonly wicks: Element[];
}

/** The sessions' shapes, from every series group under `root`. */
export const seriesShapes = (root: ParentNode): CandleShapes => {
  const candles: Element[] = [];
  const bodies: Element[] = [];
  const wicks: Element[] = [];
  root.querySelectorAll(SERIES_GROUP_SELECTOR).forEach((series) => {
    series.querySelectorAll("g").forEach((group) => {
      if (isScenery(group, series)) return;
      // A session's group holds the wick directly; the wipe's clipping group holds
      // only other groups, and the pill holds a rect and a text.
      if (Array.from(group.children).some((child) => tagName(child) === "line")) {
        candles.push(group);
      }
    });
    series.querySelectorAll("rect").forEach((rect) => {
      if (!isScenery(rect, series)) bodies.push(rect);
    });
    series.querySelectorAll("line").forEach((line) => {
      if (!isScenery(line, series)) wicks.push(line);
    });
  });
  return { candles: candles.length, bodies, wicks };
};

/** The value axis' gridlines: the only lines in that group which can fade. */
export const gridlines = (axis: Element | null | undefined): Element[] =>
  Array.from(axis?.querySelectorAll("line") ?? []).filter((line) =>
    line.hasAttribute("stroke-opacity"),
  );

/** The value axis' tick text. The unit is a text too, but a rotated one. */
export const tickTexts = (axis: Element | null | undefined): string[] =>
  Array.from(axis?.querySelectorAll("text") ?? [])
    .filter((node) => !node.hasAttribute("transform"))
    .map((node) => (node.textContent ?? "").trim());

// ── The picture ──────────────────────────────────────────────────────────────

export const CHART_TITLE = "Trading days";
export const SUBTITLE_SVG = "SVG renderer";
export const SUBTITLE_CANVAS = "Canvas renderer";

/** The unit the y axis is offered, as one prop the caller has to write themselves. */
export const AXIS_LABEL = "USD per share";

export interface CandleSession {
  category: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

/**
 * The twelve sessions the stage draws, written down rather than generated: a random
 * walk is unreadable, and the point of a candlestick fixture is that a reader can
 * check every candle against the row it came from.
 *
 * The keys are `category`, `open`, `high`, `low`, `close` on purpose — the first is
 * the one the kit's x-field fallback looks for first, and the other four are the
 * names the OHLC accessors default to, so the Code view prints no accessor at all.
 *
 * Four things in here exist to be looked at:
 *
 *   · `Mar 07` is a doji — open and close are the same price, so the engine's
 *     minimum body raises it to one pixel and the series still paints it in the
 *     colour it reserves for sessions that went up.
 *   · `Mar 14` has the widest range of the set, and the lowest low.
 *   · `Mar 11` has the highest high, and is the session the pointer is aimed at.
 *   · `Mar 06` is the second widest: close to `Mar 14`, so a claim about the widest
 *     session is a claim about a comparison rather than about a number.
 */
export const SESSIONS: readonly CandleSession[] = [
  { category: "Mar 03", open: 142.0, high: 145.2, low: 140.8, close: 144.6 },
  { category: "Mar 04", open: 144.6, high: 146.1, low: 143.2, close: 143.8 },
  { category: "Mar 05", open: 143.8, high: 147.4, low: 143.1, close: 147.0 },
  { category: "Mar 06", open: 147.0, high: 148.9, low: 141.6, close: 142.3 },
  { category: "Mar 07", open: 142.3, high: 143.5, low: 139.4, close: 142.3 },
  { category: "Mar 10", open: 142.3, high: 146.8, low: 141.9, close: 146.2 },
  { category: "Mar 11", open: 146.2, high: 152.2, low: 145.6, close: 151.4 },
  { category: "Mar 12", open: 151.4, high: 152.0, low: 147.8, close: 148.6 },
  { category: "Mar 13", open: 148.6, high: 149.4, low: 144.2, close: 145.1 },
  { category: "Mar 14", open: 145.1, high: 146.3, low: 138.4, close: 139.2 },
  { category: "Mar 17", open: 139.2, high: 143.6, low: 138.9, close: 143.1 },
  { category: "Mar 18", open: 143.1, high: 144.0, low: 140.6, close: 141.5 },
];

/**
 * The same twelve sessions with the short field names, so the accessor props have
 * something to be for. Derived from `SESSIONS` rather than written twice: the two
 * shapes must describe the same market.
 */
export interface CompactSession {
  category: string;
  o: number;
  h: number;
  l: number;
  c: number;
}

export const COMPACT_SESSIONS: readonly CompactSession[] = SESSIONS.map((row) => ({
  category: row.category,
  o: row.open,
  h: row.high,
  l: row.low,
  c: row.close,
}));

/** The name the candlestick series answers to, and the words on its legend chip. */
export const CANDLE_NAME = "Index";

/** The session the pointer is aimed at, and what its pill has to say about it. */
export const HOVERED_SESSION = "Mar 11";
/** Its close, as the series formats it: one decimal, no thousands separator. */
export const HOVERED_PILL_TEXT = "151.4";

/** The doji: the one session whose close equals its open. */
export const DOJI_SESSION = "Mar 07";
export const DOJI_PRICE = 142.3;

/** The session with the widest high-to-low range, and the runner-up. */
export const WIDEST_SESSION = "Mar 14";
export const RUNNER_UP_SESSION = "Mar 06";

/** The extremes of the set, which are the only four numbers the axis domain reads. */
export const HIGH_WATER = 152.2;
export const LOW_WATER = 138.4;

/** The colours the series paints with when no `color` is passed, resolved by theme. */
export const UP_HEX = "#10b981";
export const DOWN_HEX = "#ef4444";
/** The swatch on the legend chip, which is the palette's, not the candles'. */
export const SWATCH_HEX = "#8b5cf6";

/** The colour the pair the "bear green" lever prints resolves to. */
export const INVERTED_UP_HEX = "#ef4444";
export const INVERTED_DOWN_HEX = "#10b981";

/** The pair the "sky and amber" lever prints. */
export const SKY_HEX = "#0ea5e9";
export const AMBER_HEX = "#f59e0b";

/** The kit's own minimum body, in pixels. */
export const MIN_BODY_PX = 1;

/** The cap on the default body width, in pixels — the doc comment does not mention it. */
export const BODY_CAP_PX = 14;

/** The share of a band step a candle is displaced by, given the band's padding. */
export const BAND_PADDING = 0.15;

export const sessionAt = (category: string): CandleSession => {
  const row = SESSIONS.find((session) => session.category === category);
  if (!row) throw new Error(`no session ${category} in the fixture`);
  return row;
};

export const sessionRange = (row: CandleSession): number =>
  Math.round((row.high - row.low) * 100) / 100;

/** What the engine calls it: close above open rises, below falls, level is neither. */
export const directionOf = (row: CandleSession): "up" | "down" | "flat" =>
  row.close > row.open ? "up" : row.close < row.open ? "down" : "flat";

export const countByDirection = (want: "up" | "down" | "flat"): number =>
  SESSIONS.filter((row) => directionOf(row) === want).length;

/** The widest session by the reader's own definition of the word. */
export const widestRange = (): number =>
  Math.max(...SESSIONS.map(sessionRange));

/** The four numbers the y domain is built from: every low and every high. */
export const lowestLow = (): number => Math.min(...SESSIONS.map((row) => row.low));

export const highestHigh = (): number => Math.max(...SESSIONS.map((row) => row.high));

/** The close the pill is asked to print, in the series' own one-decimal format. */
export const pillTextFor = (row: CandleSession): string =>
  String(Math.round(row.close * 10) / 10);

// ── Prop tables ──────────────────────────────────────────────────────────────
// Every row below is a prop the kit declares, read out of
// `react/src/components/chart/react/props.ts`. The descriptions say what the code
// does, not what the name suggests.

export const CANDLE_ROOT_TABLE: PropDoc[] = [
  {
    name: "Chart.Svg / Chart.Canvas",
    type: "component",
    description:
      "The same tree on either painter. The svg branch is where the bodies, the wicks and the price pill are elements; the canvas branch replays them through a 2D context, wick and body alike.",
  },
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the plot is fitted into. Prices occupy what is left after the axes take their margins, so the body of a session is a distance on this box and nowhere else.",
  },
  {
    name: "animation",
    type: "false | { duration, easing, type }",
    description:
      "False takes the entrance away entirely. The series reads only the type: fade settles the geometry and lifts the group's opacity instead, sweep clips it in from the left, and every other name raises it out of the bottom of the plot.",
  },
  {
    name: "loading",
    type: "boolean",
    description:
      "Turns the chart into one of the three loaders. The skeleton kind takes the plot, the title and the legend out of the tree and leaves an aria-hidden block of bars; the spinner and progress kinds leave the plot painted and put a Loader over it.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Which of the three loaders the loading flag brings up. Consulted only while the flag is set, which is why the playground keeps it beside the flag rather than hidden underneath: the choice is visible before anything is loading.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "The opacity every series except the one the pointer landed on is dropped to. A single series is always the one that was hit, so on a chart holding one candlestick series there is nothing for this to dim.",
  },
  {
    name: "axes",
    type: "boolean",
    description:
      "False takes both axes away, and with them the y-axis gridlines the y axis draws. The geometry keeps its full-precision scales: only the ink goes.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The accessible name of the plot element, used only when no title supplies one: the root resolves title, then this, then the word Chart.",
  },
];

export const CANDLE_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "One row per session. Nothing is sorted for you: on a text axis the domain is the rows' own values in the order they first appear, so a chart whose rows are out of order draws a zigzag rather than a series. Dates are the exception — that scale is built from the earliest and the latest, not from row order.",
  },
  {
    name: "categoryXField",
    type: "keyof T | (row) => value",
    default: '"category", then "date", then "x"',
    description:
      "The time field. The doc comment says it defaults to date; what the code does is look for category first, then date, then x, and land on category when none of the three is there — a row set without any of them gets an accessor that finds nothing and draws nothing.",
  },
  {
    name: "openField",
    type: "keyof T | (row) => number",
    default: '"open"',
    description:
      "The price the body starts at. A column the rows do not have is read as undefined and the value scale answers NaN: the session keeps its place along the axis and paints no body at all. The zero sitting in the series source is a fallback for a missing accessor, which the descriptor never leaves missing.",
  },
  {
    name: "highField",
    type: "keyof T | (row) => number",
    default: '"high"',
    description:
      "The top of the upper wick, and one of only two fields the value axis is measured from. A high below the open or the close clips the body out of the picture; a row without one is skipped by the domain and its wick is drawn with NaN coordinates.",
  },
  {
    name: "lowField",
    type: "keyof T | (row) => number",
    default: '"low"',
    description:
      "The bottom of the lower wick, and the other field the value axis is measured from. Low and high decide the axis — every finite one of them, row by row — and open and close never do.",
  },
  {
    name: "closeField",
    type: "keyof T | (row) => number",
    default: '"close"',
    description:
      "The price the body ends at, the colour is decided against, and the one the pointer carries: the tooltip row and the pill above the wick both print this, never the high.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The words on the legend chip and in the tooltip. Left out, both fall back to the series id, which is the position the series was found in: series-0.",
  },
  {
    name: "id",
    type: "string",
    description:
      "The key the legend hides and shows by. Two candlestick series sharing one id share one chip state.",
  },
  {
    name: "color",
    type: "{ up?, down? }",
    default: "emerald up, red down",
    description:
      "The two direction colours, by kit hue name or as hex. Only this element reads them: the palette colour behind the descriptor is what the legend swatch is painted with, and that is the series' place in the palette.",
  },
  {
    name: "variant",
    type: '"candle" | "hollow" | "ohlc"',
    default: '"candle"',
    description:
      "Filled bodies, or hollow ones — where hollow means the sessions that rose, the ones that fell stay filled — or no body at all, three strokes instead. The name of the variant is not a shape the axis knows about.",
  },
  {
    name: "bodyWidth",
    type: "number",
    default: "60% of the step, capped at 14",
    description:
      "The width of a body in pixels. Left out, it is sixty per cent of the plot width divided by the row count — and then capped at fourteen pixels, a limit the doc comment does not mention. Passed explicitly, it is used as it stands: that cap is part of the rule for leaving it out, and nothing touches the width again until the pointer arrives, when the highlight widens it.",
  },
  {
    name: "highlightSelected",
    type: "boolean",
    default: "true",
    description:
      "The hovered session's treatment: its colour blended toward white, its body widened by forty per cent up to nine tenths of the step, and the close printed above its wick. Off, the pointer still raises the tooltip and the session looks untouched.",
  },
  {
    name: "animation",
    type: "false | { duration, easing, type }",
    description:
      "The series' own entrance settings, which override the root's for this series alone. The type is the only key the candles read.",
  },
];

export const CANDLE_AXIS_TABLE: PropDoc[] = [
  {
    name: "Chart.XAxis · grid",
    type: "boolean",
    description:
      "Vertical gridlines — for a continuous x field only. With a categorical field the axis draws no gridlines at all, so this prop is inkless for a candle chart sitting on day labels.",
  },
  {
    name: "Chart.XAxis · labels",
    type: "boolean",
    description:
      "The category text, one per row, each at the centre of its band. The candles are drawn at the band's left edge, so the two are deliberately not on the same pixel.",
  },
  {
    name: "Chart.XAxis · tickCount",
    type: "number",
    description:
      "How many ticks a continuous axis should find. A categorical x axis ignores it and prints every row, so on a candle chart it is the y axis that obeys it.",
  },
  {
    name: "Chart.YAxis · grid",
    type: "boolean",
    description:
      "Horizontal gridlines under the y axis group, skipped for a right-hand axis. These are the only gridlines a candle chart ever has.",
  },
  {
    name: "Chart.YAxis · gridDash / gridOpacity",
    type: '"solid" | "dashed" · number',
    description:
      "The stroke pattern and the alpha of the gridlines, resolved against the theme's grid colour. There is a third pattern, dotted, but it belongs to gridStyle — which absorbs this one when both are given.",
  },
  {
    name: "Chart.YAxis · axisLine",
    type: "boolean",
    description:
      "The rule along the axis. False leaves the labels and the gridlines and takes the line away — the labels-only setting in the playground is this prop, not a second kind of axis.",
  },
  {
    name: "Chart.YAxis · tickCount",
    type: "number",
    default: "5",
    description:
      "How many ticks the value axis should find, asked of the scale and not of the data.",
  },
  {
    name: "Chart.YAxis · label",
    type: "string",
    description:
      "One line of the caller's own English under the ticks — the only place on a candle chart where a unit can be said. Nothing infers that the prices are dollars.",
  },
  {
    name: "Chart.YAxis · format",
    type: "(tick) => string",
    description:
      "The tick text, which defaults to the kit's compact SI formatter. The prices on the pill do not pass through it: that text has no prop behind it.",
  },
  {
    name: "Chart.Legend · position",
    type: '"top" | "bottom"',
    description:
      "Where the row of chips goes — the interface offers exactly those two. A candlestick series contributes one chip whatever its variant, and its swatch is drawn as a little candle in the palette colour, not in the direction colours the bodies wear.",
  },
  {
    name: "Chart.Title · title",
    type: "string",
    description:
      "The line above the plot, and the first claim on the chart's accessible name: the root asks the title before it asks ariaLabel, so a titled chart is named by its title.",
  },
  {
    name: "Chart.Title · subtitle",
    type: "string",
    description:
      "A smaller second line under the title. The kit writes nothing there on its own, which is why the stage spends it on saying which renderer is painting and the printed example says the same.",
  },
  {
    name: "Chart.Tooltip · mode",
    type: '"shared" | "follow" | "crosshair"',
    default: '"shared"',
    description:
      "Which card the pointer gets. The interface's own default is the shared one, so an example that asks for nothing still draws a card — and no mode changes the number inside it, which is the close of the session the pointer is nearest to.",
  },
];

// ── Excerpts ─────────────────────────────────────────────────────────────────
// Quoted line by line out of the files named, so the page can be checked against
// them rather than against anyone's memory of them.

export interface CandleExcerpt {
  filename: string;
  code: string;
}

const CHART = "react/src/components/chart";

export const CANDLE_SERIES_EXCERPTS: CandleExcerpt[] = [
  {
    filename: `${CHART}/engine/series/candlestick.ts`,
    code: `·· const MIN_BODY_PX = 1;`,
  },
  {
    filename: `${CHART}/engine/series/candlestick.ts`,
    code: `··     const direction: CandleGeometry["direction"] =
··       d.close > d.open ? "up" : d.close < d.open ? "down" : "flat";`,
  },
  {
    filename: `${CHART}/engine/series/candlestick.ts`,
    code: `··     let bodyHeight = Math.abs(closeY - openY);
··     if (bodyHeight < MIN_BODY_PX) {
··       bodyHeight = MIN_BODY_PX;
··       bodyTop = (openY + closeY) / 2 - bodyHeight / 2;
··     }`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `·· const UP_DEFAULT = "emerald";
·· const DOWN_DEFAULT = "red";`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `·· const LIGHTEN_FACTOR = 0.35;
·· const GROW_FACTOR = 1.4;`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··       const n = d.data.length;
··       step = n > 1 ? area.width / n : area.width / 10;
··       const bodyWidth = d.candleBodyWidth ?? Math.min(step * 0.6, 14);`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··             open: d.openAccessor ? d.openAccessor(item, i) : 0,`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··   const hoveredIndex =
··     highlightOn && hoverItem && final
··       ? final.findIndex((k) => k.item === hoverItem.item)
··       : -1;`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··         const up = k.direction !== "down";
··         const base = up ? upColor : downColor;
··         const color = isHover ? lighten(base, LIGHTEN_FACTOR) : base;`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··         const bw = isHover ? Math.min(k.bodyWidth * GROW_FACTOR, step * 0.9) : k.bodyWidth;`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··         if (variant === "hollow" && k.direction === "up") {
··           c.fillStyle = "#ffffff10";
··           c.strokeStyle = color;`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··         if (variant === "ohlc") {
··           return (
··             <g key={k.index}>
··               <line x1={k.x} y1={k.highY} x2={k.x} y2={k.lowY} stroke={color} strokeWidth={1.5} />`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··         const text = String(Math.round(hoverItem.value * 10) / 10);
··         const w = text.length * 6.4 + 12;
··         const h = 17;
··         const top = hovered.highY - 8 - h;`,
  },
  {
    filename: `${CHART}/react/series/CandlestickSeries.tsx`,
    code: `··               fill={shadeColor(up ? upColor : downColor, 0.45)}`,
  },
  {
    filename: `${CHART}/react/series-utils.ts`,
    code: `··     const openField = cp.openField ?? "open";
··     const highField = cp.highField ?? "high";
··     const lowField = cp.lowField ?? "low";
··     const closeField = cp.closeField ?? "close";
··     const categoryXField = cp.categoryXField ?? defaultXField(data);`,
  },
  {
    filename: `${CHART}/react/series-utils.ts`,
    code: `··       // {up, down} colors are consumed by the component itself; the
··       // palette color below backs the legend swatch.
··       color: undefined,`,
  },
  {
    filename: `${CHART}/react/series-utils.ts`,
    code: `··     if ("category" in obj) return "category";
··     if ("date" in obj) return "date";`,
  },
  {
    filename: `${CHART}/react/features/Legend.tsx`,
    code: `··     else if (d.type === "candlestick") swatch = "candle";`,
  },
  {
    filename: `${CHART}/react/features/Legend.tsx`,
    code: `··         id: d.id,
··         name: d.name ?? d.id,
··         color: s.color,`,
  },
  {
    filename: `${CHART}/react/features/XAxis.tsx`,
    code: `··     return xScale.domain.map((cat) => ({
··       x: xScale.center(cat),
··       label: cat,
··     }));`,
  },
  {
    filename: `${CHART}/react/features/XAxis.tsx`,
    code: `··       {props.grid !== false && !categorical &&`,
  },
  {
    filename: `${CHART}/engine/scales.ts`,
    code: `··     map: (category: string) => inner(category) ?? 0,
··     center: (category: string) => (inner(category) ?? 0) + bw / 2,`,
  },
  {
    filename: `${CHART}/engine/theme.ts`,
    code: `··   red: "#ef4444",`,
  },
  {
    filename: `${CHART}/engine/theme.ts`,
    code: `··   emerald: "#10b981",`,
  },
];

export const CANDLE_ROOT_EXCERPTS: CandleExcerpt[] = [
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··     if (d.type === "candlestick" && d.lowAccessor && d.highAccessor) {
··       // Candles span low→high per point.`,
  },
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··     } else {
··       // Lines/candles: 5% breathing room.
··       const pad = (max - min) * 0.05;
··       min -= pad;
··       max += pad;
··     }`,
  },
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··           const v =
··             d.type === "candlestick"
··               ? d.closeAccessor?.(d.data[i], i)
··               : d.yAccessor?.(d.data[i], i);`,
  },
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··   const visible = descriptors.filter(
··     (d) =>
··       d.type !== "pie" &&`,
  },
  {
    filename: `${CHART}/react/ChartRoot.tsx`,
    code: `··   if (visible.length === 0) return [0, 1];`,
  },
  {
    filename: `${CHART}/react/series-common.ts`,
    code: `··   if (!hover || hoverDim >= 1) return 1;
··   if (hover.items.some((i) => i.seriesId === seriesId)) return 1;
··   return hoverDim;`,
  },
];

// ── Internationalization ─────────────────────────────────────────────────────
// Which English the chart writes itself, and which English belongs to the page.

export const CANDLE_TRANSLATED_BY_CALLER: readonly string[] = [
  "the session labels — Mar 03 and the rest are strings in the reader's own rows",
  "the series name, which the page passes and the tooltip header repeats",
  "the title and subtitle, which the page composes",
  "the unit under the value axis, which exists only if someone writes it as a label prop",
  "the tick text, whenever a format function is supplied for it",
  "the row labels and values a tooltip rows callback returns",
];

export const CANDLE_ENGLISH_ONLY: readonly string[] = [
  "the pill above the hovered wick, which is a number and nothing else — the series writes no word at all",
  "the compact SI text on the value-axis ticks, when no format is supplied",
  "No data, the empty-state line",
  "Chart failed to render, the built-in error line",
  "the badge behind the value axis, which prints the same rounded number as the pill and has no format prop either",
];

export const CANDLE_NEVER_IN_CATALOG =
  "No candlestick, OHLC or trading namespace exists in the built-in catalog, and nothing in the candlestick tree asks for one: the series draws no words, and every word on the page is either the caller's or the root's.";

// ── Panel hint ───────────────────────────────────────────────────────────────

export const HINT_LEAD =
  "Each sentence below the chart is read back off the DOM the kit painted, not from the control state above: the body rectangles, their fills and widths, the wick strokes, the pill's own text and the axes' tick labels.";

export const HINT_CANDLE =
  "Every session is drawn the same way here: a wick from low to high and a body from open to close, filled with whichever of the two direction colours the close earns.";

export const HINT_HOLLOW =
  "Hollow is not a third look for every session. The hollow treatment is decided session by session against the direction, so the ones that fell keep the solid body they always had and only the ones that rose are drawn as an outline.";

export const HINT_OHLC =
  "OHLC asks for no body at all: three strokes per session — the wick, a tick out to the left at the open, a tick out to the right at the close. The width that would have been the body is what the two ticks reach.";

export const HINT_DOJI =
  "The session whose close equals its open has no body to draw. The engine raises it to one pixel so it is visible at all, and centres that pixel on the price; the colour it is raised in is the one reserved for sessions that went up, because the check is only ever against falling.";

export const HINT_BODY =
  "The body width nobody passes is sixty per cent of the plot width divided by the number of rows — and then capped at fourteen pixels, so on a wide box the cap is what decides. A width you pass yourself is used as written, because that cap lives inside the rule for leaving it out, and a width of zero is honoured exactly: twelve wicks and no bodies at all.";

export const HINT_PILL =
  "The pill prints the close, one decimal, in a box whose own colour is the direction colour darkened. It has no format prop: it is the one number on this chart a caller cannot reword.";

export const HINT_LEGEND =
  "One chip for one series, whatever the variant — and its swatch is a candle drawn in the palette, not in the two colours the candles are painted with. Pressing it hides the series, which takes the low and the high out of the axis domain with it.";

export const HINT_VALUES =
  "The pointer snaps to the nearest session by its x, and the row it reports is the close: neither the high nor the low is what the card, the badge or the pill is naming.";

export const HINT_AXES =
  "With day labels along the bottom the x axis prints one label per row at the centre of its band and draws no vertical gridlines at all; the only gridlines in the picture are the y axis's. And the candles sit at the band's left edge, so each one is drawn to the left of the label that names it.";

export const HINT_LOADING =
  "The skeleton is the chart's absence, aria-hidden and all — and it takes the title and the legend out with it, so there is not even a chip to press. The spinner and progress kinds leave the candles painted under a Loader that does have role=\"status\", empty until a title and a message are passed to it.";

export const HINT_ACCESSORS =
  "The same twelve sessions under short field names, which is the only way the four OHLC accessors ever appear in an example: left out, they are read as open, high, low and close — and a column the rows do not have is read as undefined, which the value scale answers with NaN: the session keeps its place along the axis and paints nothing.";
