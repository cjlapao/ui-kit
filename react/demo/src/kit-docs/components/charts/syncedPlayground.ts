/**
 * The synced-charts playground's one description: groups, fields, fixtures and
 * the source the Code view prints.
 *
 * Three rules this file obeys and the page depends on:
 *
 *   - One entry per option. A control, the value it edits and the line of code it
 *     produces are the same object, so the picture and the snippet cannot drift.
 *   - Nothing is printed that the kit would print anyway, and nothing the picture
 *     shows is left out of the snippet. The twenty-odd `prop: null` entries are
 *     structural — which element is mounted, which member is in the group — and
 *     `syncedCode` places them itself, because no `props()` call can say
 *     `<Chart.Group>` around two different children.
 *   - A reader-facing string never carries a citation. Labels, group titles,
 *     option labels, placeholders and the two data-source notes are prose for a
 *     human; the line references live in the page.
 */
import type {
  EmitHelpers,
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground";
import {
  A_HEIGHT,
  A_NAME_DEFAULT,
  B_HEIGHT,
  B_NAME_DEFAULT,
  C_HEIGHT,
  ARIA_PROP,
  AUTO_DOMAIN_A,
  AUTO_DOMAIN_B,
  C_NAME,
  KIT_DURATION,
  SOLAR_CELLS,
  ariaLabelFor,
  type SeriesKind,
  type SolarCell,
  type SyncedRow,
  secondRowsOf,
  rowsOf,
} from "./syncedFixture";

const pick = (ids: readonly string[], labels: Record<string, string>): PlaygroundOption[] =>
  ids.map((value) => ({ value, label: labels[value] ?? value }));

const word = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : fallback;
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

/** The reader's word for each series kind, kept short enough to fit a segment. */
const KIND_LABELS: Record<string, string> = {
  line: "Line",
  bar: "Bars",
  radar: "Radar",
  heatmap: "Heatmap",
  pie: "Pie",
};

const CATEGORY_LABELS: Record<string, string> = {
  months: "Twelve months",
  quarters: "Four quarters",
  numbers: "Counted one to twelve",
};

const COVERAGE_LABELS: Record<string, string> = {
  same: "The same categories",
  gaps: "Three months missing",
  short: "Only the first half",
  empty: "No rows at all",
};

const PAINTER_LABELS: Record<string, string> = { svg: "SVG", canvas: "Canvas" };

const CARD_LABELS: Record<string, string> = {
  shared: "Every series at once",
  follow: "The nearest series",
  crosshair: "The crosshair card",
};

const MOTION_LABELS: Record<string, string> = {
  kit: "The kit's own",
  none: "No entrance",
  quick: "A quarter of a second",
  slow: "Twice the kit's",
};

const CARTESIAN: readonly SeriesKind[] = ["line", "bar"];

export const seriesAOf = (state: PlaygroundState): SeriesKind =>
  (word(state, "seriesA", "line") as SeriesKind) ?? "line";

export const seriesBOf = (state: PlaygroundState): SeriesKind =>
  (word(state, "seriesB", "bar") as SeriesKind) ?? "bar";

export const seriesCOf = (state: PlaygroundState): SeriesKind =>
  (word(state, "seriesC", "line") as SeriesKind) ?? "line";

export const categoriesOf = (state: PlaygroundState): string =>
  word(state, "categories", "months");

export const coverageOf = (state: PlaygroundState): string => word(state, "coverage", "same");

export const mismatchOn = (state: PlaygroundState): boolean => flag(state, "mismatch");

export const groupOnOf = (state: PlaygroundState): boolean => flag(state, "groupOn");

export const joinOf = (state: PlaygroundState, member: "A" | "B" | "C"): boolean =>
  flag(state, member === "A" ? "syncA" : member === "B" ? "syncB" : "thirdSync");

export const pointerOnOf = (state: PlaygroundState, member: "A" | "B" | "C"): boolean =>
  flag(state, member === "A" ? "hoverA" : member === "B" ? "hoverB" : "thirdHover");

export const cardOnOf = (state: PlaygroundState, member: "A" | "B"): boolean =>
  flag(state, member === "A" ? "cardA" : "cardB");

export const thirdOnOf = (state: PlaygroundState): boolean => flag(state, "thirdOn");

export const loadingBOf = (state: PlaygroundState): boolean => flag(state, "loadingB");

export const isCartesian = (kind: SeriesKind): boolean => CARTESIAN.includes(kind);

/** The rows each member is painted with, resolved once for preview and snippet. */
export const rowsAOf = (state: PlaygroundState): SyncedRow[] => rowsOf(categoriesOf(state));

export const rowsBOf = (state: PlaygroundState): SyncedRow[] =>
  secondRowsOf(categoriesOf(state), coverageOf(state), mismatchOn(state));

export const rowsCOf = (state: PlaygroundState): SyncedRow[] => rowsOf(categoriesOf(state));

/** The heatmap's cells are one table, so the state decides nothing about them. */
export const cellsOf = (_state: PlaygroundState): SolarCell[] => SOLAR_CELLS;

const A_SET = "a";
const B_SET = "b";
const rootSet = "root";

export const SYNCED_FIELDS: PlaygroundField[] = [
  // ── What the two charts are made of ────────────────────────────────────────
  {
    id: "seriesA",
    kind: "choice",
    group: "pair",
    label: "First chart",
    default: "line",
    docDefault: "line",
    prop: null,
    options: pick(["line", "bar"], KIND_LABELS),
    control: "segments",
  },
  {
    id: "seriesB",
    kind: "choice",
    group: "pair",
    label: "Second chart",
    default: "bar",
    docDefault: "bar",
    prop: null,
    options: pick(["bar", "line", "radar", "heatmap", "pie"], KIND_LABELS),
    control: "select",
  },
  {
    id: "categories",
    kind: "choice",
    group: "pair",
    label: "The categories",
    default: "months",
    docDefault: "months",
    prop: null,
    options: pick(["months", "quarters", "numbers"], CATEGORY_LABELS),
    control: "segments",
  },
  {
    id: "coverage",
    kind: "choice",
    group: "pair",
    label: "What the second chart is missing",
    default: "same",
    docDefault: "same",
    prop: null,
    options: pick(["same", "gaps", "short", "empty"], COVERAGE_LABELS),
    control: "select",
    when: (state) => isCartesian(seriesBOf(state)),
  },
  {
    id: "mismatch",
    kind: "toggle",
    group: "pair",
    label: "Count the second chart's months instead of naming them",
    default: false,
    docDefault: false,
    prop: null,
    when: (state) => categoriesOf(state) === "months" && isCartesian(seriesBOf(state)),
  },
  {
    id: "rendererA",
    kind: "choice",
    group: "pair",
    label: "First chart's painter",
    default: "svg",
    docDefault: "svg",
    prop: null,
    options: pick(["svg", "canvas"], PAINTER_LABELS),
    control: "segments",
  },
  {
    id: "rendererB",
    kind: "choice",
    group: "pair",
    label: "Second chart's painter",
    default: "svg",
    docDefault: "svg",
    prop: null,
    options: pick(["svg", "canvas"], PAINTER_LABELS),
    control: "segments",
  },
  {
    id: "heightA",
    kind: "number",
    group: "pair",
    label: "First chart height",
    default: A_HEIGHT,
    docDefault: A_HEIGHT,
    prop: "height",
    set: A_SET,
    min: 140,
    max: 420,
    step: 10,
  },
  {
    id: "heightB",
    kind: "number",
    group: "pair",
    label: "Second chart height",
    default: B_HEIGHT,
    docDefault: B_HEIGHT,
    prop: "height",
    set: B_SET,
    min: 140,
    max: 420,
    step: 10,
  },
  {
    id: "nameA",
    kind: "text",
    group: "pair",
    label: "First series name",
    default: A_NAME_DEFAULT,
    docDefault: A_NAME_DEFAULT,
    prop: "name",
    set: A_SET,
    placeholder: "What the chip should say",
  },
  {
    id: "nameB",
    kind: "text",
    group: "pair",
    label: "Second series name",
    default: B_NAME_DEFAULT,
    docDefault: B_NAME_DEFAULT,
    prop: "name",
    set: B_SET,
    placeholder: "What the chip should say",
  },

  // ── The join ───────────────────────────────────────────────────────────────
  {
    id: "groupOn",
    kind: "toggle",
    group: "join",
    label: "Wrap them in Chart.Group",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "syncA",
    kind: "toggle",
    group: "join",
    label: "First chart joins",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "syncB",
    kind: "toggle",
    group: "join",
    label: "Second chart joins",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "hoverA",
    kind: "toggle",
    group: "join",
    label: "First chart takes the pointer",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "hoverB",
    kind: "toggle",
    group: "join",
    label: "Second chart takes the pointer",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "cardA",
    kind: "toggle",
    group: "join",
    label: "First chart shows a card",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "cardB",
    kind: "toggle",
    group: "join",
    label: "Second chart shows a card",
    default: true,
    docDefault: true,
    prop: null,
  },
  {
    id: "cardMode",
    kind: "choice",
    group: "join",
    label: "Card",
    default: "shared",
    docDefault: "shared",
    prop: "mode",
    set: rootSet,
    options: pick(["shared", "follow", "crosshair"], CARD_LABELS),
    control: "segments",
    when: (state) => cardOnOf(state, "A") || cardOnOf(state, "B") || thirdOnOf(state),
  },
  {
    id: "loadingB",
    kind: "toggle",
    group: "join",
    label: "Cover the second chart",
    default: false,
    docDefault: false,
    prop: "loading",
    set: B_SET,
  },

  // ── The third chart ────────────────────────────────────────────────────────
  {
    id: "thirdOn",
    kind: "toggle",
    group: "third",
    label: "Add a third chart",
    default: false,
    docDefault: false,
    prop: null,
  },
  {
    id: "seriesC",
    kind: "choice",
    group: "third",
    label: "Third chart",
    default: "line",
    docDefault: "line",
    prop: null,
    options: pick(["line", "bar", "radar", "heatmap", "pie"], KIND_LABELS),
    control: "select",
    when: (state) => thirdOnOf(state),
  },
  {
    id: "thirdSync",
    kind: "toggle",
    group: "third",
    label: "Third chart joins",
    default: true,
    docDefault: true,
    prop: null,
    when: (state) => thirdOnOf(state),
  },
  {
    id: "thirdHover",
    kind: "toggle",
    group: "third",
    label: "Third chart takes the pointer",
    default: true,
    docDefault: true,
    prop: null,
    when: (state) => thirdOnOf(state),
  },

  // ── Two scales that stay apart ─────────────────────────────────────────────
  {
    id: "minA",
    kind: "number",
    group: "scales",
    label: "First chart floor",
    default: AUTO_DOMAIN_A[0],
    docDefault: AUTO_DOMAIN_A[0],
    prop: null,
    set: A_SET,
    min: -40,
    max: 40,
    step: 2,
  },
  {
    id: "maxA",
    kind: "number",
    group: "scales",
    label: "First chart ceiling",
    default: AUTO_DOMAIN_A[1],
    docDefault: AUTO_DOMAIN_A[1],
    prop: null,
    set: A_SET,
    min: 1,
    max: 120,
    step: 2,
  },
  {
    id: "minB",
    kind: "number",
    group: "scales",
    label: "Second chart floor",
    default: AUTO_DOMAIN_B[0],
    docDefault: AUTO_DOMAIN_B[0],
    prop: null,
    set: B_SET,
    min: -100,
    max: 100,
    step: 5,
    when: (state) => isCartesian(seriesBOf(state)),
  },
  {
    id: "maxB",
    kind: "number",
    group: "scales",
    label: "Second chart ceiling",
    default: AUTO_DOMAIN_B[1],
    docDefault: AUTO_DOMAIN_B[1],
    prop: null,
    set: B_SET,
    min: 1,
    max: 200,
    step: 5,
    when: (state) => isCartesian(seriesBOf(state)),
  },
  {
    id: "formatA",
    kind: "choice",
    group: "scales",
    label: "First chart's tick figures",
    default: "plain",
    docDefault: "plain",
    prop: null,
    options: pick(["plain", "degrees", "percent"], {
      plain: "As written",
      degrees: "With a degree sign",
      percent: "As a percentage",
    }),
    control: "segments",
  },

  // ── Revealing ──────────────────────────────────────────────────────────────
  {
    id: "motion",
    kind: "choice",
    group: "motion",
    label: "Entrance",
    default: "kit",
    docDefault: "kit",
    prop: null,
    options: pick(["kit", "none", "quick", "slow"], MOTION_LABELS),
    control: "segments",
  },
];

export const SYNCED_FIELD_IDS: readonly string[] = SYNCED_FIELDS.map((entry) => entry.id);

/**
 * Dumped rather than typed out. On this page the list is the whole field list,
 * because every control changes the printed source: the two that name the series,
 * the four that decide which element is mounted, the five that decide what a
 * member may say and hear, and the one that decides whether a group wraps the
 * pair at all. The snippet test asserts that rather than trusting it.
 */
export const SYNCED_LEVER_IDS: readonly string[] = SYNCED_FIELD_IDS;

/**
 * What the stage remounts the charts on. A member's entrance belongs to that
 * member's rows, so the rows move the key and a colour or a name does not; the
 * join's own levers move it too, because mounting a chart inside or outside a
 * group is a remount rather than a redraw.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    categoriesOf(state),
    coverageOf(state),
    mismatchOn(state) ? "mismatch" : "matched",
    seriesAOf(state),
    seriesBOf(state),
    thirdOnOf(state) ? seriesCOf(state) : "two",
    word(state, "rendererA", "svg"),
    word(state, "rendererB", "svg"),
    groupOnOf(state) ? "grouped" : "bare",
    joinOf(state, "A") ? "a1" : "a0",
    joinOf(state, "B") ? "b1" : "b0",
    joinOf(state, "C") ? "c1" : "c0",
    pointerOnOf(state, "A") ? "pa" : "-",
    pointerOnOf(state, "B") ? "pb" : "-",
    pointerOnOf(state, "C") ? "pc" : "-",
    word(state, "motion", "kit"),
    loadingBOf(state) ? "loading" : "-",
  ].join("|");

// ── The printed source ───────────────────────────────────────────────────────

const TAGS: Record<SeriesKind, string> = {
  line: "Chart.Line",
  bar: "Chart.Bar",
  radar: "Chart.Radar",
  heatmap: "Chart.Heatmap",
  pie: "Chart.Pie",
};

/** One series element, printed the way the stage mounts it. */
/** `name="…"` when the words are safe to sit in an attribute, braces otherwise. */
const coverageIsSame = (state: PlaygroundState): boolean =>
  word(state, "coverage", "same") === "same";

const textAttr = (name: string, value: string): string =>
  /["{}]/.test(value) ? `${name}={${JSON.stringify(value)}}` : `${name}="${value}"`;

const seriesTag = (
  kind: SeriesKind,
  rowsName: string,
  column: "temp" | "rain" | "wind",
  name: string,
): [string, string[]] => {
  const attributes =
    kind === "pie"
      ? [
          `data={${rowsName}}`,
          'categoryField="label"',
          `valueField="${column}"`,
          textAttr("name", name),
        ]
      : [
          `data={${rowsName}}`,
          kind === "radar"
            ? 'axisField="label"'
            : 'categoryXField="label"',
          `valueYField="${column}"`,
          textAttr("name", name),
        ];
  if (kind === "line") attributes.push('curve="smooth"');
  return [TAGS[kind], attributes];
};

const heatTag = (rowsName: string, name: string): [string, string[]] => [
  TAGS.heatmap,
  [
    `data={${rowsName}}`,
    'categoryYField="month"',
    'categoryXField="hour"',
    'valueField="value"',
    textAttr("name", name),
  ],
];

const axisChildren = (
  h: EmitHelpers,
  state: PlaygroundState,
  side: "A" | "B",
): string[] => {
  const children = ["<Chart.XAxis />"];
  const axisAttributes: string[] = [];
  // One `domain`, the way the kit takes it — and only once a reader has moved
  // one of the two levers off what the kit works out for itself.
  const auto = side === "A" ? AUTO_DOMAIN_A : AUTO_DOMAIN_B;
  const floor = num(state, side === "A" ? "minA" : "minB", auto[0]);
  const ceiling = num(state, side === "A" ? "maxA" : "maxB", auto[1]);
  if (floor !== auto[0] || ceiling !== auto[1]) {
    axisAttributes.push(`domain={[${floor}, ${ceiling}]}`);
  }
  const format = word(state, "formatA", "plain");
  if (side === "A" && format !== "plain") {
    axisAttributes.push(
      format === "degrees"
        ? "format={(value) => `${value}\\u00b0`}"
        : "format={(value) => `${value}%`}",
    );
  }
  children.push(
    axisAttributes.length > 0
      ? h.element("Chart.YAxis", axisAttributes, 1)
      : "<Chart.YAxis />",
  );
  return children;
};

/**
 * One member, printed as the markup the stage is holding: the join's `sync`, the
 * root's own height, and the four children the flags decide.
 */
const memberElement = (
  h: EmitHelpers,
  _state: PlaygroundState,
  opts: {
    join: boolean;
    pointer: boolean;
    card: boolean;
    cardMode: string;
    loading: boolean;
    ariaLabel: string;
    animation: string | null;
    height: number | null;
    renderer: string;
    series: [string, string[]];
    axes: string[] | null;
    level: number;
  },
): string => {
  const attributes: string[] = [];
  if (opts.join) attributes.push("sync");
  if (opts.height !== null) attributes.push(`height={${opts.height}}`);
  attributes.push(textAttr(ARIA_PROP, opts.ariaLabel));
  if (opts.loading) attributes.push("loading");
  if (opts.animation !== null) attributes.push(`animation={${opts.animation}}`);
  const children = [h.element(opts.series[0], opts.series[1], opts.level + 2)];
  if (opts.axes) children.push(...opts.axes);
  if (opts.card) {
    children.push(
      opts.cardMode === "shared"
        ? "<Chart.Tooltip />"
        : h.element("Chart.Tooltip", [`mode="${opts.cardMode}"`], opts.level + 2),
    );
  }
  if (opts.pointer) children.push("<Chart.Hover />");
  children.push('<Chart.Legend position="top" />');
  const tag = opts.renderer === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  return h.element(tag, attributes, opts.level, children.join("\n"));
};

const rowDeclaration = (
  h: EmitHelpers,
  name: string,
  rows: readonly SyncedRow[],
  label: string,
  note: string,
): string => h.const(name, { value: rows, label, note });

const cellDeclaration = (h: EmitHelpers, name: string, cells: readonly SolarCell[]): string =>
  h.const(name, {
    value: cells,
    label: "The cells the heatmap is painted with",
    note: "Months down, hours across, one reading per cell, written out rather than generated.",
  });

export const syncedCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rendererA = word(state, "rendererA", "svg");
  const rendererB = word(state, "rendererB", "svg");
  const kindB = seriesBOf(state);
  const kindC = seriesCOf(state);
  const third = thirdOnOf(state);
  const cardMode = word(state, "cardMode", "shared");
  const motion = word(state, "motion", "kit");
  const animation =
    motion === "none" ? "false" : motion === "quick" ? `{ duration: 250 }` : motion === "slow" ? `{ duration: ${KIT_DURATION * 2} }` : null;

  const decls: string[] = [];
  decls.push(
    rowDeclaration(
      h,
      "rows",
      rowsAOf(state),
      "The rows the first chart draws",
      "Twelve monthly readings, written out so the picture and this file cannot disagree.",
    ),
  );
  if (isCartesian(kindB)) {
    decls.push(
      rowDeclaration(
        h,
        "secondRows",
        rowsBOf(state),
        "The rows the second chart draws",
        coverageIsSame(state)
          ? "The same months again, in a table of its own. The join never reads these rows: what travels between the two charts is the category the pointer found."
          : "Written to differ from the first chart's rows on purpose: the join is keyed on the category alone, so the two sets need not match and the second chart is free to be missing one.",
      ),
    );
  } else {
    decls.push(cellDeclaration(h, "cells", cellsOf(state)));
  }
  if (third && isCartesian(kindC)) {
    decls.push(
      rowDeclaration(
        h,
        "thirdRows",
        rowsCOf(state),
        "The rows the third chart draws",
        "Same categories as the first chart, a different reading in them.",
      ),
    );
  } else if (third) {
    decls.push(cellDeclaration(h, "thirdCells", cellsOf(state)));
  }

  const memberA = memberElement(h, state, {
    join: joinOf(state, "A"),
    pointer: pointerOnOf(state, "A"),
    card: cardOnOf(state, "A"),
    cardMode,
    ariaLabel: ariaLabelFor(word(state, "nameA", A_NAME_DEFAULT)),
    loading: false,
    animation,
    height: num(state, "heightA", A_HEIGHT),
    renderer: rendererA,
    series: seriesTag(seriesAOf(state), "rows", "temp", word(state, "nameA", A_NAME_DEFAULT)),
    axes: isCartesian(seriesAOf(state)) ? axisChildren(h, state, "A") : null,
    level: 2,
  });

  const memberB = memberElement(h, state, {
    join: joinOf(state, "B"),
    pointer: pointerOnOf(state, "B"),
    card: cardOnOf(state, "B"),
    cardMode,
    ariaLabel: ariaLabelFor(word(state, "nameB", B_NAME_DEFAULT)),
    loading: loadingBOf(state),
    animation,
    height: num(state, "heightB", B_HEIGHT),
    renderer: rendererB,
    series:
      kindB === "heatmap"
        ? heatTag("cells", word(state, "nameB", B_NAME_DEFAULT))
        : seriesTag(kindB, "secondRows", "rain", word(state, "nameB", B_NAME_DEFAULT)),
    axes: isCartesian(kindB) ? axisChildren(h, state, "B") : null,
    level: 2,
  });

  const members = [memberA, memberB];
  if (third) {
    members.push(
      memberElement(h, state, {
        join: joinOf(state, "C"),
        pointer: pointerOnOf(state, "C"),
        card: true,
        cardMode,
        ariaLabel: ariaLabelFor(C_NAME),
        loading: false,
        animation,
        height: C_HEIGHT,
        renderer: "svg",
        series:
          kindC === "heatmap"
            ? heatTag("thirdCells", C_NAME)
            : seriesTag(kindC, "thirdRows", "wind", C_NAME),
        axes: isCartesian(kindC) ? ["<Chart.XAxis />", "<Chart.YAxis />"] : null,
        level: 2,
      }),
    );
  }

  const grid = h.element(
    "div",
    ['className="grid gap-6 md:grid-cols-2"'],
    1,
    members.join("\n"),
  );
  const body = groupOnOf(state)
    ? h.element("Chart.Group", [], 1, grid)
    : h.element(
        "div",
        ['className="grid gap-6 md:grid-cols-2"'],
        1,
        members.join("\n"),
      );

  return h.snippet({
    imports: ["Chart"],
    decls,
    body: h.demo(body),
  });
};

export const SYNCED_GROUPS: PlaygroundGroup[] = [
  { id: "pair", title: "What the two charts are made of", defaultOpen: true },
  { id: "join", title: "The join", defaultOpen: true },
  { id: "third", title: "The third chart" },
  { id: "scales", title: "Two scales that stay apart" },
  { id: "motion", title: "Revealing" },
];

export const SYNCED_CONFIG: PlaygroundConfig = {
  groups: SYNCED_GROUPS,
  fields: SYNCED_FIELDS,
  data: [
    {
      id: "rows",
      constName: "rows",
      prop: null,
      label: "The rows the first chart draws",
      note: "Twelve monthly readings, written out so the picture and this file cannot disagree.",
      emit: "literal",
      value: (state) => rowsAOf(state),
    },
    {
      id: "secondRows",
      constName: "secondRows",
      prop: null,
      label: "The rows the second chart draws",
      note: "A different set on purpose: the join is keyed on the category, so the two sets need not match.",
      emit: "literal",
      when: (state) => isCartesian(seriesBOf(state)),
      value: (state) => rowsBOf(state),
    },
    {
      id: "cells",
      constName: "cells",
      prop: null,
      label: "The cells the heatmap is painted with",
      note: "Months down, hours across, one reading per cell, written out rather than generated.",
      emit: "literal",
      when: (state) => seriesBOf(state) === "heatmap",
      value: (state) => cellsOf(state),
    },
    {
      id: "thirdRows",
      constName: "thirdRows",
      prop: null,
      label: "The rows the third chart draws",
      note: "Same categories as the first chart, a different reading in them.",
      emit: "literal",
      when: (state) => thirdOnOf(state) && isCartesian(seriesCOf(state)),
      value: (state) => rowsCOf(state),
    },
    {
      id: "thirdCells",
      constName: "thirdCells",
      prop: null,
      label: "The cells the third chart's heatmap is painted with",
      note: "The same grid the second chart's heatmap uses, with its own name on the chip.",
      emit: "literal",
      when: (state) => thirdOnOf(state) && seriesCOf(state) === "heatmap",
      value: (state) => cellsOf(state),
    },
  ],
};

