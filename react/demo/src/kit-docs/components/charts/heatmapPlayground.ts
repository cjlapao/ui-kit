import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import { chartRendererOptions } from "../../shared/options";
import {
  CHART_ARIA,
  CHART_SUBTITLE,
  CHART_TITLE,
  DEFAULT_SET,
  FOUR_STOPS,
  KIT_STOPS,
  MATRIX_SETS,
  TWO_STOPS,
  VALUE_FORMAT_EXPR,
  autoRangeOf,
  cellsOf,
  ITEM_FORMAT_EXPR,
  TIER_EXPR,
  trueRangeOf,
  type CellRow,
  type RangeMode,
} from "./heatmapFixture";

/**
 * The Heatmap playground: one field list that produces the controls, the stage's props and the source
 * the Code view prints.
 *
 * A heatmap has no scales, so the vocabulary here is the grid's own: which three fields the cells are
 * read through, which categories the grid holds, what the colour scale is told, and what each cell is
 * allowed to say about itself. Most of the levers are props the kit really reads. The handful that are
 * not — the series' `animation`, the ramp, the range, the pill list — are the ones the kit declares
 * without listening, or takes back and computes itself, so they are levers that print themselves and
 * are reported as what they are rather than quietly left out.
 *
 * `docDefault` is what the kit actually does; a field sitting on it prints nothing, so the snippet
 * only ever says what the reader changed.
 */

// ── Option lists ─────────────────────────────────────────────────────────────

const pick = (ids: readonly string[], labels: Record<string, string>): PlaygroundOption[] =>
  ids.map((id) => ({ label: labels[id], value: id }));

const SET_LABELS: Record<string, string> = Object.fromEntries(
  Object.entries(MATRIX_SETS).map(([id, set]) => [id, set.label]),
);

const ROW_FIELD_LABELS: Record<string, string> = {
  kit: "the kit's own row field",
  site: "a second word column, whose first-seen order is not the row order",
  fn: "a callback the caller writes",
};

const COL_FIELD_LABELS: Record<string, string> = {
  kit: "the kit's own column field",
  band: "a second word column",
};

const VALUE_FIELD_LABELS: Record<string, string> = {
  kit: "the kit's own value field",
  level: "a second number column",
  absent: "a field the rows do not carry",
};

const AXES_LABELS: Record<string, string> = {
  derived: "left to the order the cells were first seen",
  given: "handed, in the same order the kit would have derived",
  reordered: "handed, in reverse",
  subset: "handed, with the last row and the last column left out",
};

const STOPS_LABELS: Record<string, string> = {
  kit: "the kit's own three",
  two: "two stops, which is one segment",
  four: "four stops, which is three segments",
  one: "one stop, so colour says nothing at all",
};

const DOMAIN_LABELS: Record<string, string> = {
  kit: "left to the matrix, which is where the low end gets pinned",
  tight: "fixed to the spread the matrix really has",
  wide: "fixed to a range this matrix never reaches",
};

const TIER_LABELS: Record<string, string> = {
  none: "no tier",
  on: "a tier under each reading that fit",
  valuesOff: "a tier asked for while the readings are switched off",
};

const PILLS_LABELS: Record<string, string> = {
  none: "no pill",
  one: "one pill on a cell the grid holds",
  offGrid: "one pill anchored on a column the grid does not hold",
  pair: "two pills, one of them anchored on nothing",
};

const DIM_LABELS: Record<string, string> = {
  kit: "the kit's own, which dims nothing",
  faint: "noticeably",
  gone: "almost entirely",
};

const LOADER_TYPES: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

const EASINGS: PlaygroundOption[] = [
  { label: "Linear — what the kit runs when it is handed no animation at all", value: "linear" },
  { label: "Ease out quart — the kit's own, once an animation is named", value: "easeOutQuart" },
  { label: "Ease out cubic", value: "easeOutCubic" },
];

const ANIM_TYPES: PlaygroundOption[] = [
  { label: "The kit's own, which for this series is the only one there is", value: "kit" },
  { label: "Grow", value: "grow" },
  { label: "Fade", value: "fade" },
];

const SERIES_ANIM_LABELS: Record<string, string> = {
  kit: "left out, as far as the kit cares",
  off: "switched off on the series, which the kit never hears",
  grow: "grow on the series, which the kit never hears",
  fade: "fade on the series, which the kit never hears",
};

// ── Readers ──────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const word = (state: PlaygroundState, id: string): string | undefined => {
  const value = state[id];
  if (value === undefined) return undefined;
  const raw = String(value);
  return raw.length === 0 ? undefined : raw;
};

const num = (state: PlaygroundState, id: string): number => {
  const value = state[id];
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

export const setOf = (state: PlaygroundState): string => text(state, "cells") || DEFAULT_SET;
export const rowFieldOf = (state: PlaygroundState): string => text(state, "rowField");
export const colFieldOf = (state: PlaygroundState): string => text(state, "colField");
export const valueFieldOf = (state: PlaygroundState): string => text(state, "valueField");
export const axesOf = (state: PlaygroundState): string => text(state, "axes");
export const nullColourOf = (state: PlaygroundState): string => text(state, "nullColour");
export const stopsOf = (state: PlaygroundState): string => text(state, "stops");
export const domainOf = (state: PlaygroundState): string => text(state, "domain");
export const legendOnOf = (state: PlaygroundState): boolean => flag(state, "legend");
export const ticksOf = (state: PlaygroundState): number => num(state, "legendTicks");
export const valueLabelsOnOf = (state: PlaygroundState): boolean => flag(state, "valueLabels");
export const valueFormatOnOf = (state: PlaygroundState): boolean => flag(state, "valueFormat");
export const tierOf = (state: PlaygroundState): string => text(state, "tier");
export const gapOf = (state: PlaygroundState): number => num(state, "gap");
export const radiusOf = (state: PlaygroundState): number => num(state, "radius");
export const rowLabelsOnOf = (state: PlaygroundState): boolean => flag(state, "rowLabels");
export const colLabelsOnOf = (state: PlaygroundState): boolean => flag(state, "colLabels");
export const gutterOf = (state: PlaygroundState): number => num(state, "gutter");
export const nameOf = (state: PlaygroundState): string | undefined => word(state, "name");
export const pillsOf = (state: PlaygroundState): string => text(state, "pills");
export const chipOnOf = (state: PlaygroundState): boolean => flag(state, "legendChip");
export const cardOnOf = (state: PlaygroundState): boolean => flag(state, "card");
export const cardFormatOnOf = (state: PlaygroundState): boolean => flag(state, "cardFormat");
export const hoverOnOf = (state: PlaygroundState): boolean => flag(state, "hover");
export const dimOf = (state: PlaygroundState): string => text(state, "hoverDim");
export const guestOnOf = (state: PlaygroundState): boolean => flag(state, "guest");
export const rendererOf = (state: PlaygroundState): string => text(state, "renderer");
export const heightOf = (state: PlaygroundState): number => num(state, "height");
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): string => text(state, "loaderType");
export const titleOnOf = (state: PlaygroundState): boolean => flag(state, "titleOn");
export const ariaOf = (state: PlaygroundState): string | undefined => word(state, "ariaLabel");
export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string => text(state, "animType");
export const durationOf = (state: PlaygroundState): number => num(state, "duration");
export const easingOf = (state: PlaygroundState): string => text(state, "easing");
export const seriesAnimOf = (state: PlaygroundState): string => text(state, "seriesAnimation");

// ── What the grid holds, and what the scale is told ──────────────────────────

/** The field the rows are read through, or null for the kit's own default. */
export const rowFieldNameOf = (state: PlaygroundState): string | null =>
  rowFieldOf(state) === "site" ? "site" : null;

/** The field the columns are read through. */
export const colFieldNameOf = (state: PlaygroundState): string | null =>
  colFieldOf(state) === "band" ? "band" : null;

/** The field the readings are read through. */
export const valueFieldNameOf = (state: PlaygroundState): string | null => {
  const mode = valueFieldOf(state);
  if (mode === "level") return "level";
  if (mode === "absent") return "absent";
  return null;
};

/** Whether the row words come from a callback the caller wrote. */
export const rowFnOf = (state: PlaygroundState): boolean => rowFieldOf(state) === "fn";

/** The callback's own body, so the printed line and the painted grid say the same thing. */
export const rowFnExpr = (state: PlaygroundState): string =>
  `categoryYField={(cell) => \`\${cell.row} / \${cell.${colFieldNameOf(state) ?? "col"}}\`}`;

/** The word the kit indexes a cell by on one axis, after the reader's choice of field. */
export const cellKeyOf = (
  cell: Record<string, unknown>,
  state: PlaygroundState,
  axis: "row" | "col",
): string => {
  if (axis === "col") return String(cell[colFieldNameOf(state) ?? "col"] ?? "");
  if (rowFnOf(state))
    return `${String(cell.row ?? "")} / ${String(cell[colFieldNameOf(state) ?? "col"] ?? "")}`;
  return String(cell[rowFieldNameOf(state) ?? "row"] ?? "");
};

/** The reading the kit colours a cell with, after the reader's choice of field. */
export const cellValueOf = (
  cell: Record<string, unknown>,
  state: PlaygroundState,
): number | null => {
  const raw = cell[valueFieldNameOf(state) ?? "value"];
  return typeof raw === "number" && Number.isFinite(raw) ? raw : null;
};

/** The row objects the stage hands the kit: only the fields the current state reads. */
export const mountedCellsOf = (state: PlaygroundState): Record<string, unknown>[] => {
  const rowKey = rowFnOf(state) ? "row" : rowFieldNameOf(state) ?? "row";
  const colKey = colFieldNameOf(state) ?? "col";
  const valueKey = valueFieldNameOf(state) ?? "value";
  return cellsOf(setOf(state)).map((cell) => {
    const source = cell as unknown as Record<string, unknown>;
    return { [rowKey]: source[rowKey], [colKey]: source[colKey], [valueKey]: source[valueKey] };
  });
};

/** The two category lists the grid is cut from, after the reader's choice. */
export const axesListsOf = (state: PlaygroundState): { rows: string[]; cols: string[] } | null => {
  const mode = axesOf(state);
  if (mode === "derived") return null;
  const derived = derivedAxesOf(state);
  if (mode === "given") return derived;
  if (mode === "reordered")
    return { rows: [...derived.rows].reverse(), cols: [...derived.cols].reverse() };
  return {
    rows: derived.rows.slice(0, Math.max(derived.rows.length - 1, 1)),
    cols: derived.cols.slice(0, Math.max(derived.cols.length - 1, 1)),
  };
};

/** The order of first appearance, which is what the kit cuts the grid from when it is handed nothing. */
export const derivedAxesOf = (state: PlaygroundState): { rows: string[]; cols: string[] } => {
  const rows: string[] = [];
  const cols: string[] = [];
  for (const cell of mountedCellsOf(state)) {
    const r = cellKeyOf(cell, state, "row");
    const c = cellKeyOf(cell, state, "col");
    if (!rows.includes(r)) rows.push(r);
    if (!cols.includes(c)) cols.push(c);
  }
  return { rows, cols };
};

/** Whether the reader handed the categories rather than leaving them to the data. */
export const handedAxesOf = (state: PlaygroundState): boolean => axesOf(state) !== "derived";

/** The cells kept inside the grid, first datum per pair, in the row-major order the painter walks. */
export interface GridCell {
  row: string;
  col: string;
  value: number | null;
  /** Whether a datum was ever seen for the pair, as opposed to the pair being a gap. */
  hasDatum: boolean;
  /** The index of the winning datum in the list the kit was handed. */
  index: number;
}

export interface Grid {
  rows: string[];
  cols: string[];
  cells: GridCell[];
  /** The engine's own ends, before the range is chosen: nought-pinned, and 0/1 when flat. */
  min: number;
  max: number;
}

/** `computeHeatmapCells` restated against the cells this state hands the kit. */
export const gridOf = (state: PlaygroundState): Grid => {
  const handed = mountedCellsOf(state);
  const first = new Map<string, { value: number | null; index: number }>();
  handed.forEach((cell, index) => {
    const key = `${cellKeyOf(cell, state, "row")}\u0000${cellKeyOf(cell, state, "col")}`;
    if (!first.has(key)) first.set(key, { value: cellValueOf(cell, state), index });
  });
  const lists = axesListsOf(state) ?? derivedAxesOf(state);
  const cells: GridCell[] = [];
  let min = Infinity;
  let max = -Infinity;
  for (const row of lists.rows) {
    for (const col of lists.cols) {
      const found = first.get(`${row}\u0000${col}`);
      const value = found ? found.value : null;
      if (value !== null) {
        if (value < min) min = value;
        if (value > max) max = value;
      }
      cells.push({ row, col, value, hasDatum: found !== undefined, index: found?.index ?? -1 });
    }
  }
  if (!Number.isFinite(min)) {
    min = 0;
    max = 0;
  } else if (min > 0) {
    min = 0;
  }
  return { rows: lists.rows, cols: lists.cols, cells, min, max };
};

/** The readings the grid kept, given which fields it was read through. */
export const keptValuesOf = (state: PlaygroundState): (number | null)[] =>
  gridOf(state).cells.map((cell) => cell.value);

/** Whether the grid has any category at all, which is the case the whole series answers with null. */
export const emptyGridOf = (state: PlaygroundState): boolean => {
  const grid = gridOf(state);
  return grid.rows.length === 0 || grid.cols.length === 0;
};

/** The stops the ramp is sampled from. */
export const stopsListOf = (state: PlaygroundState): string[] => {
  const mode = stopsOf(state);
  if (mode === "two") return [...TWO_STOPS];
  if (mode === "four") return [...FOUR_STOPS];
  if (mode === "one") return [KIT_STOPS[1]];
  return [...KIT_STOPS];
};

/** Whether the caller handed a range, and which one. */
export const rangeOf = (state: PlaygroundState): [number, number] => {
  const kept = keptValuesOf(state);
  const mode = domainOf(state);
  if (mode === "tight") {
    const [low, high] = trueRangeOf(kept);
    return low === high ? [low, low + 1] : [low, high];
  }
  if (mode === "wide") return [0, 200];
  return autoRangeOf(kept);
};

/** The range the kit would have derived for itself, for the hint's comparison. */
export const autoRangeForOf = (state: PlaygroundState): [number, number] =>
  autoRangeOf(keptValuesOf(state));

/**
 * Which of the kit's four ways of ending up with a scale this grid is in — the reader handed one, the
 * grid kept nothing, the kept readings collapsed onto nought, they collapsed onto one number above
 * nought, they were all above nought, or they simply straddle it. The order is the kit's: the nought
 * pinning happens first, and the collapse is tested against the pinned ends.
 */
export const rangeModeOf = (state: PlaygroundState): RangeMode => {
  if (domainOf(state) !== "kit") return "given";
  const kept = keptValuesOf(state).filter((v): v is number => v !== null);
  if (kept.length === 0) return "empty";
  if (kept.every((v) => v === 0)) return "zero-flat";
  if (kept.every((v) => v > 0)) return kept.every((v) => v === kept[0]) ? "single" : "pinned";
  return "true";
};

export const nullFillOf = (state: PlaygroundState): string | undefined =>
  nullColourOf(state) === "slate" ? "rgba(100, 116, 139, 0.14)" : undefined;

export const gutterAskedOf = (state: PlaygroundState): number | null =>
  gutterOf(state) > 0 ? gutterOf(state) : null;

/** The pills, as asked for; those anchored on nothing are still printed. */
export const pillListOf = (
  state: PlaygroundState,
): { row: string; col: string; label: string; tone: "red" | "amber" | "neutral" }[] => {
  const mode = pillsOf(state);
  if (mode === "none") return [];
  const handed = mountedCellsOf(state);
  const first = handed[0] ?? {};
  const row = cellKeyOf(first, state, "row");
  const col = cellKeyOf(first, state, "col");
  const one = { row, col, label: "the peak", tone: "red" } as const;
  const off = { row, col: `${col}-unheard`, label: "an anchor nobody holds", tone: "amber" } as const;
  if (mode === "one") return [one];
  if (mode === "offGrid") return [off];
  return [one, off];
};

/** Whether a tier was asked for, whether or not the readings were. */
export const tierAskedOf = (state: PlaygroundState): boolean => tierOf(state) !== "none";

/** The kit only paints a tier under a reading that was painted. */
export const tierPaintedOf = (state: PlaygroundState): boolean =>
  tierAskedOf(state) && valueLabelsOnOf(state);

export const dimValueOf = (state: PlaygroundState): number | null => {
  const mode = dimOf(state);
  if (mode === "faint") return 0.4;
  if (mode === "gone") return 0.05;
  return null;
};

export const animationOf = (
  state: PlaygroundState,
): false | Record<string, string | number> | undefined => {
  if (!animateOf(state)) return false;
  const animation: Record<string, string | number> = {};
  const type = animTypeOf(state);
  if (type !== "kit") animation.type = type;
  const easing = easingOf(state);
  if (easing !== "linear") animation.easing = easing;
  const duration = durationOf(state);
  if (duration !== 1000) animation.duration = duration;
  return Object.keys(animation).length > 0 ? animation : undefined;
};

/** The series-level `animation` literal, or null for the one the kit never reads being left out. */
export const seriesAnimationExpr = (state: PlaygroundState): string | null => {
  const mode = seriesAnimOf(state);
  if (mode === "kit") return null;
  if (mode === "off") return "={false}";
  return `="${mode}"`;
};

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints two.

const rootSet = "root";
const seriesSet = "series";

export const HEATMAP_FIELDS: PlaygroundField[] = [
  // ── The grid ───────────────────────────────────────────────────────────────
  {
    id: "cells",
    label: "The set of readings",
    kind: "choice",
    group: "grid",
    options: pick(Object.keys(MATRIX_SETS), SET_LABELS),
    default: DEFAULT_SET,
    prop: null,
    control: "select",
  },
  {
    id: "rowField",
    label: "Where a cell's row comes from",
    kind: "choice",
    group: "grid",
    options: pick(["kit", "site", "fn"], ROW_FIELD_LABELS),
    default: "kit",
    prop: null,
    control: "select",
  },
  {
    id: "colField",
    label: "Where a cell's column comes from",
    kind: "choice",
    group: "grid",
    options: pick(["kit", "band"], COL_FIELD_LABELS),
    default: "kit",
    prop: null,
    control: "select",
  },
  {
    id: "valueField",
    label: "Which number colours the cell",
    kind: "choice",
    group: "grid",
    options: pick(["kit", "level", "absent"], VALUE_FIELD_LABELS),
    default: "kit",
    prop: null,
    control: "select",
  },
  {
    id: "axes",
    label: "The categories the grid holds",
    kind: "choice",
    group: "grid",
    options: pick(["derived", "given", "reordered", "subset"], AXES_LABELS),
    default: "derived",
    prop: null,
    control: "select",
  },
  {
    id: "nullColour",
    label: "What an empty slot is filled with",
    kind: "choice",
    group: "grid",
    options: pick(["empty", "slate"], {
      empty: "nothing — a rect with a transparent fill",
      slate: "a slate tint of the caller's",
    }),
    default: "empty",
    prop: null,
    control: "select",
  },

  // ── The scale ──────────────────────────────────────────────────────────────
  {
    id: "stops",
    label: "The ramp",
    kind: "choice",
    group: "scale",
    options: pick(["kit", "two", "four", "one"], STOPS_LABELS),
    default: "kit",
    prop: null,
    control: "select",
  },
  {
    id: "domain",
    label: "What the ramp is stretched over",
    kind: "choice",
    group: "scale",
    options: pick(["kit", "tight", "wide"], DOMAIN_LABELS),
    default: "kit",
    prop: null,
    control: "select",
  },
  {
    id: "legend",
    label: "Show the ramp",
    kind: "toggle",
    group: "scale",
    set: seriesSet,
    prop: "showLegend",
    default: true,
    docDefault: true,
  },
  {
    id: "legendTicks",
    label: "Words under the ramp",
    kind: "number",
    group: "scale",
    set: seriesSet,
    prop: "legendTicks",
    default: 3,
    docDefault: 3,
    min: 1,
    max: 7,
  },

  // ── What a cell says ───────────────────────────────────────────────────────
  {
    id: "valueLabels",
    label: "Print the reading in the cell",
    kind: "toggle",
    group: "words",
    set: seriesSet,
    prop: "valueLabels",
    default: false,
    docDefault: false,
  },
  {
    id: "valueFormat",
    label: "Format the reading",
    kind: "toggle",
    group: "words",
    set: seriesSet,
    prop: null,
    default: false,
    when: (state) => valueLabelsOnOf(state),
  },
  {
    id: "tier",
    label: "The second line under a reading",
    kind: "choice",
    group: "words",
    options: pick(["none", "on", "valuesOff"], TIER_LABELS),
    default: "none",
    prop: null,
    control: "select",
  },
  {
    id: "gap",
    label: "Gap between cells",
    kind: "number",
    group: "words",
    set: seriesSet,
    prop: "cellGap",
    default: 3,
    docDefault: 3,
    min: 0,
    max: 12,
  },
  {
    id: "radius",
    label: "Corner radius",
    kind: "number",
    group: "words",
    set: seriesSet,
    prop: "cornerRadius",
    default: 3,
    docDefault: 3,
    min: 0,
    max: 14,
  },

  // ── The labels around the grid ─────────────────────────────────────────────
  {
    id: "rowLabels",
    label: "Row words in the gutter",
    kind: "toggle",
    group: "labels",
    set: seriesSet,
    prop: "rowLabels",
    default: true,
    docDefault: true,
  },
  {
    id: "colLabels",
    label: "Column words under the grid",
    kind: "toggle",
    group: "labels",
    set: seriesSet,
    prop: "colLabels",
    default: true,
    docDefault: true,
  },
  {
    id: "gutter",
    label: "Gutter width",
    kind: "number",
    group: "labels",
    set: seriesSet,
    prop: null,
    default: 0,
    min: 0,
    max: 220,
  },
  {
    id: "name",
    label: "Series name",
    kind: "text",
    group: "labels",
    set: seriesSet,
    prop: "name",
    default: "",
    placeholder: "the row word is used where the name would stand",
  },

  // ── Pills ──────────────────────────────────────────────────────────────────
  {
    id: "pills",
    label: "Cell-anchored pills",
    kind: "choice",
    group: "pills",
    options: pick(["none", "one", "offGrid", "pair"], PILLS_LABELS),
    default: "none",
    prop: null,
    control: "select",
  },

  // ── Chips, card and pointer ────────────────────────────────────────────────
  {
    id: "legendChip",
    label: "Legend chip",
    kind: "toggle",
    group: "chrome",
    prop: null,
    default: true,
  },
  {
    id: "card",
    label: "Card on hover",
    kind: "toggle",
    group: "chrome",
    prop: null,
    default: true,
  },
  {
    id: "cardFormat",
    label: "Format the card's figure",
    kind: "toggle",
    group: "chrome",
    prop: null,
    default: false,
    when: (state) => cardOnOf(state),
  },
  {
    id: "hover",
    label: "Pointer layer",
    kind: "toggle",
    group: "chrome",
    prop: null,
    default: true,
  },
  {
    id: "hoverDim",
    label: "What a hover does to the rest of the grid",
    kind: "choice",
    group: "chrome",
    options: pick(["kit", "faint", "gone"], DIM_LABELS),
    default: "kit",
    prop: null,
    control: "select",
  },
  {
    id: "guest",
    label: "A line series in the same root",
    kind: "toggle",
    group: "chrome",
    prop: null,
    default: false,
  },

  // ── The box and the loader ─────────────────────────────────────────────────
  {
    id: "renderer",
    label: "Painter",
    kind: "choice",
    group: "box",
    options: chartRendererOptions.map((option) => ({
      label: String(option.label ?? option.value ?? ""),
      value: String(option.value ?? ""),
    })),
    default: "svg",
    prop: null,
    control: "segments",
  },
  {
    id: "height",
    label: "Box height",
    kind: "number",
    group: "box",
    set: rootSet,
    prop: "height",
    default: 400,
    docDefault: 400,
    min: 180,
    max: 720,
  },
  {
    id: "loading",
    label: "Loading",
    kind: "toggle",
    group: "box",
    set: rootSet,
    prop: "loading",
    default: false,
    docDefault: false,
  },
  {
    id: "loaderType",
    label: "Which loader",
    kind: "choice",
    group: "box",
    set: rootSet,
    prop: "loaderType",
    options: LOADER_TYPES,
    default: "spinner",
    docDefault: "spinner",
    control: "segments",
    when: (state) => loadingOf(state),
  },
  {
    id: "titleOn",
    label: "Title",
    kind: "toggle",
    group: "box",
    prop: null,
    default: true,
  },
  {
    id: "ariaLabel",
    label: "Announced name",
    kind: "text",
    group: "box",
    set: rootSet,
    prop: "ariaLabel",
    default: CHART_ARIA,
    placeholder: "what the box is announced as",
  },

  // ── The entrance ───────────────────────────────────────────────────────────
  {
    id: "animate",
    label: "Animate",
    kind: "toggle",
    group: "motion",
    prop: null,
    default: true,
  },
  {
    id: "animType",
    label: "Entrance the root is asked for",
    kind: "choice",
    group: "motion",
    options: ANIM_TYPES,
    default: "kit",
    prop: null,
    control: "segments",
    when: (state) => animateOf(state),
  },
  {
    id: "easing",
    label: "Easing",
    kind: "choice",
    group: "motion",
    options: EASINGS,
    default: "linear",
    prop: null,
    control: "select",
    when: (state) => animateOf(state),
  },
  {
    id: "duration",
    label: "Duration",
    kind: "number",
    group: "motion",
    prop: null,
    default: 1000,
    min: 0,
    max: 4000,
    when: (state) => animateOf(state),
  },
  {
    id: "seriesAnimation",
    label: "The entrance asked of the series itself",
    kind: "choice",
    group: "motion",
    options: pick(["kit", "off", "grow", "fade"], SERIES_ANIM_LABELS),
    default: "kit",
    prop: null,
    control: "select",
  },
];

/** Every lever, dumped from the field list itself so the count cannot drift from the config. */
export const HEATMAP_LEVER_IDS: string[] = HEATMAP_FIELDS.map((field) => field.id);

// ── The replay key ───────────────────────────────────────────────────────────

/**
 * What makes the chart redraw from scratch. The announced name and the series name are left out on
 * purpose: both are read by the root on every render, so retyping either repaints in place, and
 * remounting the chart to rename it would replay an entrance nobody asked for.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    setOf(state),
    rowFieldOf(state),
    colFieldOf(state),
    valueFieldOf(state),
    axesOf(state),
    nullColourOf(state),
    stopsOf(state),
    domainOf(state),
    legendOnOf(state) ? 1 : 0,
    ticksOf(state),
    valueLabelsOnOf(state) ? 1 : 0,
    valueFormatOnOf(state) ? 1 : 0,
    tierOf(state),
    gapOf(state),
    radiusOf(state),
    rowLabelsOnOf(state) ? 1 : 0,
    colLabelsOnOf(state) ? 1 : 0,
    gutterOf(state),
    pillsOf(state),
    chipOnOf(state) ? 1 : 0,
    cardOnOf(state) ? 1 : 0,
    cardFormatOnOf(state) ? 1 : 0,
    hoverOnOf(state) ? 1 : 0,
    dimOf(state),
    guestOnOf(state) ? 1 : 0,
    rendererOf(state),
    heightOf(state),
    loadingOf(state) ? 1 : 0,
    loaderTypeOf(state),
    titleOnOf(state) ? 1 : 0,
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    seriesAnimOf(state),
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

const cellLiteral = (cell: CellRow, state: PlaygroundState): string => {
  const rowKey = rowFnOf(state) ? "row" : rowFieldNameOf(state) ?? "row";
  const colKey = colFieldNameOf(state) ?? "col";
  const valueKey = valueFieldNameOf(state) ?? "value";
  const source = cell as unknown as Record<string, unknown>;
  const value = source[valueKey];
  return `{ ${rowKey}: ${JSON.stringify(String(source[rowKey] ?? ""))}, ${colKey}: ${JSON.stringify(
    String(source[colKey] ?? ""),
  )}, ${valueKey}: ${value === null || value === undefined ? "null" : String(value)} }`;
};

export const cellsLiteral = (state: PlaygroundState): string =>
  `[${cellsOf(setOf(state))
    .map((cell) => cellLiteral(cell, state))
    .join(", ")}]`;

export const axisLiteral = (list: string[]): string => `[${list.map((v) => JSON.stringify(v)).join(", ")}]`;

/** The kit's own stops, compared by content: the reader's choice hands out a copy, so `===` would never match. */
const isKitStops = (stops: string[]): boolean =>
  stops.length === KIT_STOPS.length && stops.every((stop, index) => stop === KIT_STOPS[index]);

export const heatmapCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const cellsRef = h.constName("cells");
  const lists = axesListsOf(state);
  const range = rangeOf(state);
  const stops = stopsListOf(state);
  const nullFill = nullFillOf(state);
  const gutter = gutterAskedOf(state);
  const name = nameOf(state);
  const dim = dimValueOf(state);
  const seriesAnim = seriesAnimationExpr(state);
  const pills = pillListOf(state);

  const seriesAttrs = [
    `data={${cellsRef}}`,
    ...(rowFnOf(state)
      ? [rowFnExpr(state)]
      : rowFieldNameOf(state)
        ? [`categoryYField="${rowFieldNameOf(state)}"`]
        : []),
    ...(colFieldNameOf(state) ? [`categoryXField="${colFieldNameOf(state)}"`] : []),
    ...(valueFieldNameOf(state) ? [`valueField="${valueFieldNameOf(state)}"`] : []),
    ...(lists ? [`rows={${h.constName("rowList")}}`] : []),
    ...(lists ? [`cols={${h.constName("colList")}}`] : []),
    ...(isKitStops(stops) ? [] : [`colorStops={[${stops.map((s) => `"${s}"`).join(", ")}]}`]),
    ...(domainOf(state) === "kit"
      ? []
      : [`domain={[${range[0]}, ${range[1]}]}`]),
    ...(nullFill === undefined ? [] : [`nullColor="${nullFill}"`]),
    ...(valueFormatOnOf(state) ? [VALUE_FORMAT_EXPR] : []),
    ...(tierAskedOf(state) ? [TIER_EXPR] : []),
    ...(gutter === null ? [] : [`rowLabelWidth={${gutter}}`]),
    ...(pills.length === 0
      ? []
      : [
          `annotations={[${pills
            .map(
              (pill) =>
                `{ row: ${JSON.stringify(pill.row)}, col: ${JSON.stringify(pill.col)}, label: ${JSON.stringify(
                  pill.label,
                )}, tone: "${pill.tone}" }`,
            )
            .join(", ")}]}`,
        ]),
    ...(name === undefined ? [] : [`name="${name}"`]),
    ...(seriesAnim === null ? [] : [`animation${seriesAnim}`]),
    ...h.props({ set: seriesSet }),
  ];

  const rootAttrs = [
    ...h.props({ set: rootSet }),
    ...(ariaOf(state) === undefined ? [] : [`ariaLabel="${ariaOf(state)}"`]),
    ...(() => {
      const animation = animationOf(state);
      if (animation === undefined) return [];
      if (animation === false) return ["animation={false}"];
      return [
        `animation={{ ${Object.entries(animation)
          .map(
            ([key, value]) =>
              `${key}: ${typeof value === "number" ? String(value) : `"${value}"`}`,
          )
          .join(", ")} }}`,
      ];
    })(),
    ...(dim === null ? [] : [`hoverDim={${dim}}`]),
  ];

  const title = titleOnOf(state)
    ? h.element("Chart.Title", [`title="${CHART_TITLE}"`, `subtitle="${CHART_SUBTITLE}"`], 2)
    : null;
  const grid = h.element("Chart.Heatmap", seriesAttrs, 2);
  const guest = guestOnOf(state)
    ? h.element(
        "Chart.Line",
        [
          `data={${h.constName("guest")}}`,
          'name="Ambient"',
          'categoryXField="x"',
          'valueYField="y"',
        ],
        2,
      )
    : null;

  const chrome = [
    ...(chipOnOf(state) ? [h.element("Chart.Legend", [], 2)] : []),
    ...(cardOnOf(state) && hoverOnOf(state)
      ? [
          h.element(
            "Chart.Tooltip",
            cardFormatOnOf(state) ? [ITEM_FORMAT_EXPR] : [],
            2,
          ),
        ]
      : []),
    // Without this element the root never mounts the rect that catches the pointer.
    ...(hoverOnOf(state) ? [h.element("Chart.Hover", [], 2)] : []),
  ];

  const body = h.element(
    rootTag,
    rootAttrs,
    0,
    h.indent([title, grid, guest, ...chrome].filter(Boolean).join("\n"), 2),
  );

  const decls = [
    h.decl("cells"),
    ...(lists ? [h.decl("rowList"), h.decl("colList")] : []),
    ...(guestOnOf(state) ? [h.decl("guest")] : []),
  ];

  return h.snippet({
    imports: ["Chart"],
    decls,
    body: h.demo(body),
  });
};

// ── The config ───────────────────────────────────────────────────────────────

export const HEATMAP_GROUPS: PlaygroundGroup[] = [
  { id: "grid", title: "The grid", defaultOpen: true },
  { id: "scale", title: "The ramp", defaultOpen: true },
  { id: "words", title: "What a cell says" },
  { id: "labels", title: "The words around the grid" },
  { id: "pills", title: "Pills" },
  { id: "chrome", title: "Chips, card and pointer" },
  { id: "box", title: "The box and the loader" },
  { id: "motion", title: "Entrance" },
];

export const HEATMAP_CONFIG: PlaygroundConfig = {
  groups: HEATMAP_GROUPS,
  fields: HEATMAP_FIELDS,
  data: [
    {
      id: "cells",
      constName: "cells",
      prop: null as string | null,
      label: "The cells the grid is indexed from",
      note: "only the three fields this state reads are declared, so the snippet and the picture cannot disagree about what a cell holds",
      emit: "source" as const,
      value: (state: PlaygroundState) => mountedCellsOf(state),
      source: (state: PlaygroundState) => cellsLiteral(state),
    },
    {
      id: "rowList",
      constName: "rowList",
      prop: null as string | null,
      label: "The rows the grid is told to hold",
      note: "a row left out of this list loses its cells and its readings, which is the part of the scale nobody looks at twice",
      emit: "source" as const,
      value: (state: PlaygroundState) => axesListsOf(state)?.rows ?? [],
      source: (state: PlaygroundState) => axisLiteral(axesListsOf(state)?.rows ?? []),
      when: (state: PlaygroundState) => axesListsOf(state) !== null,
    },
    {
      id: "colList",
      constName: "colList",
      prop: null as string | null,
      label: "The columns the grid is told to hold",
      note: "the same cut on the other axis, and the same effect on what the ramp is stretched over",
      emit: "source" as const,
      value: (state: PlaygroundState) => axesListsOf(state)?.cols ?? [],
      source: (state: PlaygroundState) => axisLiteral(axesListsOf(state)?.cols ?? []),
      when: (state: PlaygroundState) => axesListsOf(state) !== null,
    },
    {
      id: "guest",
      constName: "ambient",
      prop: null as string | null,
      label: "The second series, sharing the root",
      note: "mounted only to show whose pointer the grid loses the moment anything cartesian is in the box",
      emit: "source" as const,
      value: () => [{ x: 0, y: 4 }, { x: 1, y: 9 }, { x: 2, y: 6 }],
      source: () => "[{ x: 0, y: 4 }, { x: 1, y: 9 }, { x: 2, y: 6 }]",
      when: (state: PlaygroundState) => guestOnOf(state),
    },
  ],
};
