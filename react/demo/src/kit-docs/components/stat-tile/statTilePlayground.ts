/**
 * The Stat Tiles page's schema: one description of the family that produces the
 * controls column, the preview's state and the source the Code view prints.
 *
 * The base half of it is **imported from the Stat Card page** — the same
 * `GROUPS`, the same `FIELDS`, the same fixtures — because the seven components
 * on this page are that one card with a body. Two lists written twice is how the
 * two pages would drift; one list imported once cannot. What this file adds is
 * the picker that chooses the member, the handful of props each member owns, and
 * the older names `StatTile` exists to keep working.
 */
import { STAT_GRAPH_CHART_TYPES } from "@cjlapao/ui-kit";
import type { EcgMonitorState, StatGraphChartType } from "@cjlapao/ui-kit";
import {
  DATA as BASE_DATA,
  FIELDS as BASE_FIELDS,
  GROUPS as BASE_GROUPS,
  statPropsOf,
  type StatStageExtras,
} from "../stat-card/statCardPlayground";
import { hueControl } from "../stat-card/statCardFixture";
import { ecgMonitorStateOptions } from "../../shared/options";
import type {
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundField,
  PlaygroundState,
  PlaygroundCodeContext,
} from "../../shared/playground";
import {
  DRILLDOWN_ITEMS_SOURCE,
  DRILLDOWN_FETCHER_SOURCE,
  DRILLDOWN_LATENCY,
} from "../stat-card/statCardFixture";
import {
  APP_COPY,
  BPM_OPTIONS,
  BREAKDOWN,
  CHART_DATA,
  CHART_PICK_SOURCE,
  COMPONENT_OF,
  GOALS,
  GRAPH_DATA,
  GRAPH_SERIES,
  MEMBERS,
  RING_OPTIONS,
  memberDoc,
} from "./statTileFixture";

/* --------------------------------------------------------------- the members */

export const MEMBER_OPTIONS = MEMBERS.map((member) => ({
  label: member.label,
  value: member.value,
}));

const memberOf = (state: PlaygroundState): string => str(state, "member", "card");

const isMember =
  (...values: string[]) =>
  (state: PlaygroundState): boolean =>
    values.includes(memberOf(state));

const isTile = isMember("tile");
const isCount = isMember("count");
const isGoal = isMember("goal");
const isChart = isMember("chart");
const isGraph = isMember("graph");
const isHealth = isMember("health");

/** A sparkline has no axes, no grid and no legend to switch off, so those three
 * controls belong to the bar chart only. */
const isBarChart = (state: PlaygroundState): boolean =>
  isGraph(state) && str(state, "chartType", "bar") === "bar";

/**
 * The names `StatTile` still takes. The point of the picker below them is that
 * they are *not* the ones the modern card documents, so the stage has to be able
 * to hand the tile only those and nothing else — which is the only way a reader
 * can see which of two names wins.
 */
export const OLD_COPY = {
  title: "Active capsules, the old way",
} as const;

const ALIAS_MODES = [
  { label: "Modern names", value: "modern" },
  { label: "The old names", value: "old" },
  { label: "Both at once", value: "both" },
];

const aliasModeOf = (state: PlaygroundState): string => str(state, "aliasMode", "modern");
const oldNamesOnly = (state: PlaygroundState): boolean => isTile(state) && aliasModeOf(state) === "old";
const anyOldNames = (state: PlaygroundState): boolean => isTile(state) && aliasModeOf(state) !== "modern";
const progressOnOf = (state: PlaygroundState): boolean => on(state, "progressOn");

/**
 * Which props the chosen member's own type does not have. A goal tile has no
 * figure to print and no subtitle under it; a rename layer asked to speak the
 * old names has no modern ones. The picker, the preview and the Code view all
 * read this one list, so a control can never offer a prop the component is
 * declared not to take.
 */
function hiddenFor(state: PlaygroundState): string[] {
  const member = memberOf(state);
  const hidden: string[] = [];
  if (member === "goal" || member === "chart") {
    hidden.push("value", "subtitle", "syncValueToProgress");
  }
  if (oldNamesOnly(state)) {
    hidden.push("label", "tone", "labelTone", "valueTone", "hoverEffect", "spinnerTone");
  }
  if (!progressOnOf(state)) hidden.push("progressSpinner");
  return hidden;
}

/* -------------------------------------------------------------------- groups */

export const GROUPS = [
  { id: "family", title: "Which member", defaultOpen: true },
  ...BASE_GROUPS,
];

/* -------------------------------------------------------------------- fields */

const MEMBER_FIELDS: PlaygroundField[] = [
  {
    id: "member",
    kind: "choice",
    label: "Stat variant",
    group: "family",
    default: "card",
    options: MEMBER_OPTIONS,
    prop: null,
  },
  {
    id: "breakdownOn",
    kind: "toggle",
    label: "Breakdown rows",
    group: "family",
    default: true,
    prop: null,
    when: isCount,
  },
  {
    id: "ringSize",
    kind: "choice",
    label: "Ring size",
    group: "family",
    default: "",
    options: RING_OPTIONS,
    prop: "ringSize",
    valueType: "number",
    when: isGoal,
  },
  {
    id: "twoDatasets",
    kind: "toggle",
    label: "Two datasets",
    group: "family",
    default: true,
    prop: null,
    when: isChart,
  },
  {
    id: "chartSize",
    kind: "choice",
    label: "Donut size",
    group: "family",
    default: "",
    options: [
      { label: "(from size)", value: "" },
      { label: "64", value: "64" },
      { label: "96", value: "96" },
      { label: "128", value: "128" },
    ],
    prop: "chartSize",
    valueType: "number",
    when: isChart,
  },
  {
    id: "legendActions",
    kind: "toggle",
    label: "Legend rows act",
    group: "family",
    default: true,
    prop: null,
    when: isChart,
  },
  {
    id: "chartType",
    kind: "choice",
    label: "Chart type",
    group: "family",
    default: "bar",
    options: STAT_GRAPH_CHART_TYPES.map((value) => ({ label: value, value })),
    prop: "chartType",
    when: isGraph,
  },
  {
    id: "showAxes",
    kind: "toggle",
    label: "Axes",
    group: "family",
    default: true,
    prop: "showAxes",
    when: isBarChart,
  },
  {
    id: "showGrid",
    kind: "toggle",
    label: "Grid",
    group: "family",
    default: true,
    prop: "showGrid",
    when: isBarChart,
  },
  {
    id: "showLegend",
    kind: "toggle",
    label: "Legend",
    group: "family",
    default: true,
    prop: "showLegend",
    when: isBarChart,
  },
  {
    id: "chartAnimation",
    kind: "toggle",
    label: "Animate",
    group: "family",
    default: true,
    prop: "chartAnimation",
    when: isGraph,
  },
  {
    id: "healthState",
    kind: "choice",
    label: "Health state",
    group: "family",
    default: "healthy",
    options: ecgMonitorStateOptions.map((option) => ({
      label: String(option.label),
      value: String(option.value),
    })),
    prop: "state",
    when: isHealth,
  },
  {
    id: "bpm",
    kind: "choice",
    label: "BPM",
    group: "family",
    default: "60",
    options: BPM_OPTIONS,
    prop: "bpm",
    valueType: "number",
    when: isHealth,
  },
  {
    id: "aliasMode",
    kind: "choice",
    label: "Which names",
    group: "family",
    default: "modern",
    options: ALIAS_MODES,
    prop: null,
    when: isTile,
  },
  {
    id: "oldTitle",
    kind: "text",
    label: "The old title",
    group: "family",
    default: OLD_COPY.title,
    prop: "title",
    // The whole point of the row is to see the deprecated prop in the block, so
    // it prints even when the text is the one the docs demo ships with.
    alwaysEmit: true,
    when: anyOldNames,
  },
  {
    id: "oldColor",
    kind: "custom",
    label: "The old colour",
    group: "family",
    default: "auto",
    render: hueControl("Auto — the tile's own hue", "oldColor").render,
    emit: (value) => (value === "auto" ? null : `color=${JSON.stringify(String(value))}`),
    when: anyOldNames,
  },
  {
    id: "oldTextColor",
    kind: "custom",
    label: "The old text colour",
    group: "family",
    default: "auto",
    render: hueControl("Auto — label and figure together", "oldTextColor").render,
    emit: (value) =>
      value === "auto" ? null : `textColor=${JSON.stringify(String(value))}`,
    when: anyOldNames,
  },
  {
    id: "oldHover",
    kind: "toggle",
    label: "Old lift on hover",
    group: "family",
    default: false,
    prop: "withHoverEffect",
    when: anyOldNames,
  },
  {
    id: "oldSpinner",
    kind: "toggle",
    label: "Old corner spinner",
    group: "family",
    default: false,
    prop: "progressSpinner",
    when: (state) => anyOldNames(state) && progressOnOf(state),
  },
  {
    id: "oldSpinnerColor",
    kind: "custom",
    label: "The old spinner colour",
    group: "family",
    default: "auto",
    render: hueControl("Auto — the card's own hue", "oldSpinnerColor").render,
    emit: (value) =>
      value === "auto" ? null : `spinnerColor=${JSON.stringify(String(value))}`,
    when: (state) => anyOldNames(state) && on(state, "oldSpinner"),
  },
];

/** The base card's copy, retitled for this page's demo. */
const COPY_FIELDS: PlaygroundField[] = [
  { id: "label", kind: "text", label: "Label", group: "content", default: APP_COPY.label },
  { id: "value", kind: "number", label: "Value", group: "content", default: APP_COPY.value },
  {
    id: "subtitle",
    kind: "text",
    label: "Subtitle",
    group: "content",
    default: APP_COPY.subtitle,
  },
];

const COPIED_IDS = ["label", "value", "subtitle"];

function gated(field: PlaygroundField): PlaygroundField {
  const inner = field.when;
  return {
    ...field,
    when: (state) => !hiddenFor(state).includes(field.id) && (inner?.(state) ?? true),
  };
}

/**
 * The base fields, gated by which member is mounted: a control only appears
 * when the component in the frame is declared to take that prop.
 */
const BASE_GATED: PlaygroundField[] = BASE_FIELDS.filter(
  (field) => !COPIED_IDS.includes(field.id),
).map(gated);

export const FIELDS: PlaygroundField[] = [
  ...MEMBER_FIELDS,
  ...COPY_FIELDS.map(gated),
  ...BASE_GATED,
];

/* ---------------------------------------------------------------- the values */

function str(state: PlaygroundState, id: string, fallback: string): string {
  const value = state[id];
  return value === undefined || value === "" ? fallback : String(value);
}

function on(state: PlaygroundState, id: string): boolean {
  return state[id] === true;
}

function numberOf(state: PlaygroundState, id: string, fallback: number): number {
  const raw = state[id];
  const parsed = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/* ---------------------------------------------------------------- the fixtures */

/** One dataset of the donut, as the props declare it. */
interface ChartDataset {
  id: string;
  label: string;
  centerLabel: string;
  items: { label: string; value: number }[];
}

/** The rows the preview mounts: plain data, no handler attached yet. */
const chartValue = (state: PlaygroundState): ChartDataset[] =>
  (on(state, "twoDatasets") ? CHART_DATA : CHART_DATA.slice(0, 1)) as ChartDataset[];

/**
 * The same array as source. It is written line by line rather than serialised so
 * the reader sees the item they would type, and so the action the rows carry when
 * the switch is on is visible in the snippet instead of silently missing from it:
 * a legend row is a button only because its item has an `onClick`.
 */
function chartSource(state: PlaygroundState): string {
  const sets = chartValue(state);
  const actions = on(state, "legendActions");
  const lines: string[] = ["["];
  for (const dataset of sets) {
    lines.push("  {");
    lines.push(`    id: "${dataset.id}",`);
    lines.push(`    label: "${dataset.label}",`);
    lines.push(`    centerLabel: "${dataset.centerLabel}",`);
    lines.push("    items: [");
    for (const item of dataset.items) {
      lines.push(
        actions
          ? `      { label: "${item.label}", value: ${item.value}, onClick: () => pick("${item.label}") },`
          : `      { label: "${item.label}", value: ${item.value} },`,
      );
    }
    lines.push("    ],");
    lines.push("  },");
  }
  lines.push("]");
  return lines.join("\n");
}

export const DATA: PlaygroundDataSource[] = [
  {
    id: "breakdown",
    constName: "BREAKDOWN",
    prop: "breakdown",
    label: "Rows under the count",
    note: "label and figure each; one carries its own hue",
    value: () => BREAKDOWN,
    emit: "literal",
    when: (state) => isCount(state) && on(state, "breakdownOn"),
  },
  {
    id: "goals",
    constName: "GOALS",
    prop: "goals",
    label: "The rings to draw",
    note: "no hue on any of them, so the palette hands them out by index",
    value: () => GOALS,
    emit: "literal",
    when: isGoal,
  },
  {
    id: "chartData",
    constName: "CHART_DATA",
    prop: "data",
    label: "The donuts, and what is written in the middle",
    note: "one dataset when the switch is off, two when on; the rows carry an action only when the switch says so",
    value: chartValue,
    emit: "source",
    source: (state) => chartSource(state),
    when: isChart,
  },
  {
    id: "graphData",
    constName: "GRAPH_DATA",
    prop: "data",
    label: "Five days of requests and errors",
    note: "one row per x position; the series read their own keys out of it",
    value: () => GRAPH_DATA,
    emit: "literal",
    when: isGraph,
  },
  {
    id: "series",
    constName: "SERIES",
    prop: "series",
    label: "Which key of each row is which line",
    note: "no hue, so the palette decides",
    value: () => GRAPH_SERIES,
    emit: "literal",
    when: isGraph,
  },
  ...BASE_DATA,
];

export const TILE_CONFIG: PlaygroundConfig = {
  groups: GROUPS,
  fields: FIELDS,
  data: DATA,
};

/* ------------------------------------------------- the props the stage mounts */

/**
 * The props the stage mounts. Everything the base card takes comes from the
 * Stat Card page's own resolver; what happens here is the subtraction the
 * member's type performs, and the props only that member has.
 */
export function tilePropsOf(
  state: PlaygroundState,
  data: Record<string, unknown>,
  extras: StatStageExtras = {},
): Record<string, unknown> {
  const props = statPropsOf(state, data, extras);
  const member = memberOf(state);
  const hidden = hiddenFor(state);

  // A prop the member's own type omits must not be passed at all: the goal tile
  // would otherwise take the figure through the rest spread and paint a number
  // its declaration says it cannot have.
  for (const key of hidden) delete props[key];
  if (hidden.includes("value")) delete props.syncValueToProgress;

  // Left alone at the base card's size, the member gets to use its own default —
  // which is how a count tile arrives at the larger figure it documents.
  if (str(state, "size", "md") === "md") delete props.size;

  if (member === "count") {
    props.breakdown = on(state, "breakdownOn") ? data.breakdown : undefined;
  }
  if (member === "goal") {
    props.goals = data.goals;
    const ring = str(state, "ringSize", "");
    if (ring !== "") props.ringSize = Number(ring);
  }
  if (member === "chart") {
    // The rows become buttons here, in the app's hands, and the Code view prints
    // the same thing as a closure over a `pick` the reader writes themselves.
    const sets = (data.chartData ?? []) as ChartDataset[];
    props.data = on(state, "legendActions")
      ? sets.map((dataset) => ({
          ...dataset,
          items: dataset.items.map((item) => ({
            ...item,
            onClick: () => extras.onPick?.(item.label),
          })),
        }))
      : sets;
    const size = str(state, "chartSize", "");
    if (size !== "") props.chartSize = Number(size);
  }
  if (member === "graph") {
    props.data = data.graphData;
    props.series = data.series;
    props.chartType = str(state, "chartType", "bar") as StatGraphChartType;
    props.showAxes = state.showAxes === undefined ? true : on(state, "showAxes");
    props.showGrid = state.showGrid === undefined ? true : on(state, "showGrid");
    props.showLegend = state.showLegend === undefined ? true : on(state, "showLegend");
    props.chartAnimation =
      state.chartAnimation === undefined ? true : on(state, "chartAnimation");
  }
  if (member === "health") {
    props.state = str(state, "healthState", "healthy") as EcgMonitorState;
    props.bpm = numberOf(state, "bpm", 60);
  }
  if (isTile(state)) {
    const mode = aliasModeOf(state);
    if (mode === "modern") return props;
    props.title = str(state, "oldTitle", OLD_COPY.title);
    const color = str(state, "oldColor", "auto");
    if (color !== "auto") props.color = color;
    const textHue = str(state, "oldTextColor", "auto");
    if (textHue !== "auto") props.textColor = textHue;
    if (on(state, "oldHover")) props.withHoverEffect = true;
    if (on(state, "oldSpinner")) {
      props.progressSpinner = true;
      delete props.progress;
      delete props.progressType;
      delete props.progressLabel;
      delete props.progressTone;
    }
    const spinnerHue = str(state, "oldSpinnerColor", "auto");
    if (spinnerHue !== "auto") props.spinnerColor = spinnerHue;
    if (mode === "old") delete props.label;
  }
  return props;
}

/* --------------------------------------------------------------- the printer */

/** The extra lines a member needs beyond the base card's, hoisted with it. */
export function memberDeclIds(state: PlaygroundState): string[] {
  const member = memberOf(state);
  const ids: string[] = [];
  if (member === "count" && on(state, "breakdownOn")) ids.push("breakdown");
  if (member === "goal") ids.push("goals");
  if (member === "chart") ids.push("chartData");
  if (member === "graph") ids.push("graphData", "series");
  return ids;
}

export function tileCode({ state, data, h }: PlaygroundCodeContext): string {
  const decls: string[] = [];
  if (on(state, "trendOn")) decls.push(h.decl("trend"));
  if (on(state, "metaOn")) {
    decls.push(h.decl("meta"));
    decls.push(h.decl("footer"));
  }
  if (on(state, "paged")) decls.push(h.decl("pages"));
  if (on(state, "errorOn")) decls.push(h.decl("error"));
  if (on(state, "drilldownOn") && data.drilldown) {
    decls.push(
      h.const("ITEMS", {
        source: DRILLDOWN_ITEMS_SOURCE,
        label: "Sixty rows, made from their index",
        note: "invented for the docs — deterministic, no clock",
      }),
    );
    decls.push(
      h.const("fetchItems", {
        source: DRILLDOWN_FETCHER_SOURCE,
        label: "The app's own endpoint",
        note: `pretends to take ${DRILLDOWN_LATENCY} ms`,
      }),
    );
    decls.push(h.decl("drilldown"));
  }
  for (const id of memberDeclIds(state)) decls.push(h.decl(id));
  if (memberOf(state) === "chart" && on(state, "legendActions")) {
    decls.push(
      h.const("pick", {
        source: CHART_PICK_SOURCE,
        label: "What a legend row does when it is pressed",
        note: "the app's own action — the rows are buttons because of it",
      }),
    );
  }
  const body = h.demo(h.element(COMPONENT_OF[memberOf(state)], h.props(), 1));
  return h.snippet({ imports: [COMPONENT_OF[memberOf(state)]], decls, body });
}

/* --------------------------------------------------------------------- hint */

export function tileHintFor(state: PlaygroundState): string {
  const member = memberDoc(memberOf(state));
  const notes: string[] = [
    member.note,
    `Its own type takes away ${member.removes}, so those controls are gone from the list while it is mounted.`,
  ];
  notes.push(
    "Every control below the picker is a prop of the base card and applies to all seven — the same list the Stat Card page prints, imported rather than copied, so the two cannot drift.",
  );
  if (memberOf(state) === "count" && str(state, "size", "md") === "md") {
    notes.push(
      "The size control is at the base card's default, so it is left off entirely and the count tile arrives at the larger figure it ships with.",
    );
  }
  if (memberOf(state) === "chart" && !on(state, "legendActions")) {
    notes.push(
      "With no action on the legend rows they are text: no button role, no tab stop, and the two keys that would have activated them have nothing to answer.",
    );
  }
  if (memberOf(state) === "graph" && str(state, "chartType", "bar") === "sparkline") {
    notes.push(
      "A sparkline is drawn 80 px tall whatever `height` says, which is why the axes, grid and legend controls left the list with it.",
    );
  }
  if (isTile(state) && aliasModeOf(state) === "old") {
    notes.push(
      "Only the old names are passed: the title the frame prints is the one the deprecated prop carried, which is what the resolution line does.",
    );
  }
  if (isTile(state) && aliasModeOf(state) === "both") {
    notes.push(
      "Both names are passed and the modern one wins, so the frame keeps the label while the deprecated title sits beside it unread.",
    );
  }
  return notes.join(" ");
}
