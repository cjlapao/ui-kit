import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground";
import { controlSizeOptions } from "../../shared/options";
import {
  APP_COPY,
  CUSTOM_COPY,
  EMPTY_MESSAGE_PLACEHOLDER,
  FRAME_CEILING,
  KIT_COPY,
  NAMED_TONES,
  RAW_CLASSES,
  SERIES_ICONS,
  SERIES_POOL,
} from "./multiProgressBarFixture";

/**
 * Multi Progress Bar's playground as data.
 *
 * One list of options drives the controls column, the props the stage renders and
 * the source the Code view prints. The breakdown itself is a declared **data
 * source**: the reader changes how many series there are, where their colours come
 * from and what the legend prints, and the snippet prints the array the bar is
 * actually wearing rather than an `series={…}` the reader has to imagine.
 *
 * Every `default` below is the component's own, read from
 * `src/components/MultiProgressBar.tsx` — except the ceiling, which opens at the
 * playground's capsule total of 20 while the props document 100. That is what
 * `docDefault` is for: the Code view prints `max={20}` because that is what the
 * reader is looking at, and the inventory says so.
 */

const opts = (values: readonly (readonly [string, string])[]): PlaygroundOption[] =>
  values.map(([value, label]) => ({ value, label }));

const isVertical = (state: PlaygroundState): boolean =>
  state.orientation === "vertical";

const errored = (state: PlaygroundState): boolean => state.dataState === "error";

const emptied = (state: PlaygroundState): boolean => state.dataState === "empty";

const loading = (state: PlaygroundState): boolean => state.dataState === "loading";

const ceilingRoute = (state: PlaygroundState): string =>
  String(state.upperVia ?? "max");

/**
 * A text field the reader has not touched is `undefined` in the state, and a field
 * they cleared is the empty string. The two mean different things here: the first
 * takes the default the props document, the second means the page has nothing to
 * say and the prop is left off entirely.
 */
const textOf = (state: PlaygroundState, id: string, fallback: string): string => {
  const raw = state[id];
  return typeof raw === "string" ? raw : fallback;
};

const numberOf = (state: PlaygroundState, id: string, fallback: number): number => {
  const raw = state[id];
  const parsed = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/* ------------------------------------------------------------- the breakdown */

export interface RenderedSeries {
  key: string;
  label: string;
  value: number;
  tone?: string;
  color?: string;
  icon?: string;
  displayValue?: string;
}

/**
 * The series the bar is wearing and the snippet prints, from the same call.
 *
 * The levers apply in a fixed order so they compose predictably: the overflow
 * multiplies, then the under-floor series is forced, then the last one is
 * zeroed. A series at or below the floor is kept here on purpose — the component
 * drops it from the stack and keeps it in the legend, and that is the point.
 */
export function seriesOf(state: PlaygroundState): RenderedSeries[] {
  if (emptied(state)) return [];
  const count = Math.max(1, Math.min(SERIES_POOL.length, numberOf(state, "seriesCount", 4)));
  const toning = state.toning ?? "auto";
  const withIcons = state.icons === true;
  const formatted = state.displayValues === true;
  const overflow = state.overflow === true;
  const underFloor = state.negativeFirst === true;
  const lastAtZero = state.zeroLast === true;

  return SERIES_POOL.slice(0, count).map((seed, index) => {
    let value = seed.value;
    if (overflow) value = value * 3;
    if (underFloor && index === 0) value = -3;
    if (lastAtZero && index === count - 1) value = 0;

    const item: RenderedSeries = { key: seed.key, label: seed.label, value };
    if (toning === "named") item.tone = NAMED_TONES[index % NAMED_TONES.length];
    if (toning === "raw") item.color = RAW_CLASSES[index % RAW_CLASSES.length];
    if (withIcons) item.icon = SERIES_ICONS[index % SERIES_ICONS.length];
    if (formatted) item.displayValue = `${value} of ${FRAME_CEILING}`;
    return item;
  });
}

/* ---------------------------------------------------------------- the fields */

export const GROUPS: PlaygroundGroup[] = [
  { id: "data", title: "The breakdown", defaultOpen: true },
  { id: "header", title: "Headings", defaultOpen: true },
  { id: "bar", title: "The bar" },
  { id: "legend", title: "The legend" },
  { id: "states", title: "Loading, error, empty" },
  { id: "spread", title: "Attributes" },
];

export const FIELDS: PlaygroundField[] = [
  {
    kind: "choice",
    id: "seriesCount",
    label: "How many series",
    group: "data",
    default: "4",
    prop: null,
    control: "segments",
    options: opts([
      ["1", "One"],
      ["2", "Two"],
      ["3", "Three"],
      ["4", "Four"],
      ["5", "Five"],
    ]),
  },
  {
    kind: "choice",
    id: "toning",
    label: "Where the colours come from",
    group: "data",
    default: "auto",
    prop: null,
    control: "select",
    options: opts([
      ["auto", "The palette, by position"],
      ["named", "Named by the page"],
      ["raw", "A raw class, the old way"],
    ]),
  },
  {
    kind: "toggle",
    id: "icons",
    label: "Icons instead of dots",
    group: "data",
    default: false,
    prop: null,
  },
  {
    kind: "toggle",
    id: "displayValues",
    label: "Formatted values in the legend",
    group: "data",
    default: false,
    prop: null,
  },
  {
    kind: "toggle",
    id: "zeroLast",
    label: "Last series at zero",
    group: "data",
    default: false,
    prop: null,
  },
  {
    kind: "toggle",
    id: "negativeFirst",
    label: "First series under the floor",
    group: "data",
    default: false,
    prop: null,
  },
  {
    kind: "toggle",
    id: "overflow",
    label: "Sum past the ceiling",
    group: "data",
    default: false,
    prop: null,
  },

  {
    kind: "text",
    id: "heading",
    label: "Heading",
    group: "header",
    default: APP_COPY.heading,
    prop: "label",
    alwaysEmit: true,
    placeholder: "No heading, and the meter takes the fallback name",
  },
  {
    kind: "text",
    id: "secondary",
    label: "Under the heading",
    group: "header",
    default: APP_COPY.secondary,
    prop: "secondaryLabel",
    alwaysEmit: true,
  },
  {
    kind: "text",
    id: "totalLabel",
    label: "Right-hand figure",
    group: "header",
    default: APP_COPY.total,
    prop: "totalLabel",
    alwaysEmit: true,
  },

  {
    kind: "choice",
    id: "size",
    label: "Size",
    group: "bar",
    default: "md",
    options: controlSizeOptions,
  },
  {
    kind: "choice",
    id: "thickness",
    label: "Thickness",
    group: "bar",
    default: "unset",
    prop: "barSize",
    control: "segments",
    options: opts([
      ["unset", "As the size says"],
      ["6", "6 px"],
      ["14", "14 px"],
      ["22", "22 px"],
    ]),
    emit: (value) => (value === "unset" ? null : `barSize={${value}}`),
  },
  {
    kind: "choice",
    id: "orientation",
    label: "Axis",
    group: "bar",
    default: "horizontal",
    control: "segments",
    options: opts([
      ["horizontal", "Horizontal"],
      ["vertical", "Vertical"],
    ]),
  },
  {
    kind: "text",
    id: "trackLength",
    label: "Track length",
    group: "bar",
    default: "200px",
    docDefault: "200px",
    prop: "height",
    when: isVertical,
    placeholder: "200px",
  },
  {
    kind: "number",
    id: "min",
    label: "Floor",
    group: "bar",
    default: 0,
    prop: "min",
  },
  {
    kind: "number",
    id: "max",
    label: "Ceiling",
    group: "bar",
    default: FRAME_CEILING,
    docDefault: 100,
    prop: "max",
    min: 1,
    max: 200,
    when: (state) => ceilingRoute(state) === "max",
  },
  {
    kind: "number",
    id: "total",
    label: "Ceiling, by its older name",
    group: "bar",
    default: FRAME_CEILING,
    prop: "total",
    min: 1,
    max: 200,
    alwaysEmit: true,
    when: (state) => ceilingRoute(state) === "total",
  },
  {
    kind: "choice",
    id: "upperVia",
    label: "How the ceiling is passed",
    group: "bar",
    default: "max",
    prop: null,
    control: "select",
    options: opts([
      ["max", "As max"],
      ["total", "As total, the older name"],
      ["neither", "Neither — the component's own 100"],
    ]),
  },

  {
    kind: "toggle",
    id: "showLabels",
    label: "Show the legend",
    group: "legend",
    default: true,
    prop: "showLabels",
  },
  {
    kind: "toggle",
    id: "hideLegend",
    label: "Hide it the older way",
    group: "legend",
    default: false,
    prop: "hideLegend",
  },
  {
    kind: "choice",
    id: "labelPosition",
    label: "Legend side",
    group: "legend",
    default: "end",
    control: "segments",
    options: opts([
      ["end", "After the bar"],
      ["start", "Before the bar"],
    ]),
  },
  {
    kind: "choice",
    id: "labelOrientation",
    label: "Legend layout",
    group: "legend",
    default: "horizontal",
    control: "segments",
    options: opts([
      ["horizontal", "As a row"],
      ["vertical", "As a column"],
    ]),
  },
  {
    kind: "toggle",
    id: "showPercent",
    label: "Shares in the legend",
    group: "legend",
    default: false,
  },
  {
    kind: "number",
    id: "maxVisibleLabels",
    label: "Rows open before the control",
    group: "legend",
    default: 0,
    docDefault: 0,
    prop: "maxVisibleLabels",
    min: 0,
    max: 5,
  },
  {
    kind: "text",
    id: "loadMoreLabel",
    label: "What opening the rest says",
    group: "legend",
    default: "",
    prop: "loadMoreLabel",
    placeholder: KIT_COPY.loadMore,
  },
  {
    kind: "text",
    id: "showLessLabel",
    label: "What folding it back says",
    group: "legend",
    default: "",
    prop: "showLessLabel",
    placeholder: KIT_COPY.showLess,
  },

  {
    kind: "choice",
    id: "dataState",
    label: "Block in place of the bar",
    group: "states",
    default: "normal",
    prop: null,
    control: "select",
    options: opts([
      ["normal", "The bar itself"],
      ["loading", "A skeleton"],
      ["error", "The error block"],
      ["empty", "The empty block"],
    ]),
    emit: (value) => (value === "loading" ? "loading" : null),
  },
  {
    kind: "text",
    id: "errorText",
    label: "What went wrong",
    group: "states",
    default: APP_COPY.error,
    prop: "error",
    alwaysEmit: true,
    when: errored,
  },
  {
    kind: "text",
    id: "emptyMessage",
    label: "What to say when there is nothing",
    group: "states",
    default: "",
    prop: "emptyMessage",
    when: emptied,
    placeholder: EMPTY_MESSAGE_PLACEHOLDER,
  },
  {
    kind: "toggle",
    id: "customFallback",
    label: "The page draws the block",
    group: "states",
    default: false,
    prop: null,
    emit: (value, state) => {
      if (value !== true) return null;
      const block = `<p>${CUSTOM_COPY}</p>`;
      if (loading(state)) return `loadingState={${block}}`;
      if (errored(state)) return `errorState={${block}}`;
      if (emptied(state)) return `emptyState={${block}}`;
      return null;
    },
  },

  {
    kind: "text",
    id: "ariaLabel",
    label: "Accessible name",
    group: "spread",
    default: "",
    prop: "ariaLabel",
    placeholder: `The heading, then “${KIT_COPY.fallbackName}”`,
  },
  {
    kind: "text",
    id: "meterId",
    label: "Identifier",
    group: "spread",
    default: "",
    prop: "id",
    placeholder: "capsule-meter",
  },
  {
    kind: "text",
    id: "wrapperClassName",
    label: "Classes on the meter",
    group: "spread",
    default: "",
    prop: "className",
    placeholder: "mt-6",
  },
];

export const MULTI_PROGRESS_BAR_CONFIG: PlaygroundConfig = {
  groups: GROUPS,
  fields: FIELDS,
  data: [
    {
      id: "series",
      constName: "SERIES",
      prop: "series",
      label: "The breakdown",
      note: "capsule states by name and count; the page picks how many, where their colours come from, and whether their legend prints a formatted value",
      emit: "literal",
      value: (state) => seriesOf(state),
    },
  ],
};

/** The props the stage renders, from the same state the Code view prints. */
export function multiProgressBarPropsOf(
  state: PlaygroundState,
): Record<string, unknown> {
  const props: Record<string, unknown> = { series: seriesOf(state) };

  const heading = textOf(state, "heading", APP_COPY.heading);
  const secondary = textOf(state, "secondary", APP_COPY.secondary);
  const totalLabel = textOf(state, "totalLabel", APP_COPY.total);
  if (heading) props.label = heading;
  if (secondary) props.secondaryLabel = secondary;
  if (totalLabel) props.totalLabel = totalLabel;

  props.size = state.size ?? "md";
  if (state.thickness && state.thickness !== "unset") props.barSize = Number(state.thickness);
  props.orientation = state.orientation ?? "horizontal";
  const trackLength = textOf(state, "trackLength", "200px");
  if (isVertical(state) && trackLength) props.height = trackLength;

  const floor = numberOf(state, "min", 0);
  if (floor !== 0) props.min = floor;
  if (ceilingRoute(state) === "max") {
    const ceiling = numberOf(state, "max", FRAME_CEILING);
    if (ceiling !== 100) props.max = ceiling;
  }
  if (ceilingRoute(state) === "total") {
    props.total = numberOf(state, "total", FRAME_CEILING);
  }

  if (state.showLabels === false) props.showLabels = false;
  if (state.hideLegend === true) props.hideLegend = true;
  props.labelPosition = state.labelPosition ?? "end";
  props.labelOrientation = state.labelOrientation ?? "horizontal";
  if (state.showPercent === true) props.showPercent = true;
  /* Zero rows open is no window at all: the list renders the way it always
     did, with no scroller around it and nothing measured. */
  const rowsOpen = numberOf(state, "maxVisibleLabels", 0);
  if (rowsOpen > 0) props.maxVisibleLabels = rowsOpen;
  const loadMoreLabel = textOf(state, "loadMoreLabel", "");
  const showLessLabel = textOf(state, "showLessLabel", "");
  if (loadMoreLabel) props.loadMoreLabel = loadMoreLabel;
  if (showLessLabel) props.showLessLabel = showLessLabel;

  if (loading(state)) props.loading = true;
  // An emptied box prints no prop at all, and an empty string is not an error, so
  // the bar comes back rather than being replaced by a block with no reason.
  const errorText = textOf(state, "errorText", APP_COPY.error);
  if (errored(state) && errorText) props.error = errorText;
  const emptyMessage = textOf(state, "emptyMessage", "");
  if (emptied(state) && emptyMessage) props.emptyMessage = emptyMessage;

  const ariaLabel = textOf(state, "ariaLabel", "");
  const meterId = textOf(state, "meterId", "");
  const wrapperClassName = textOf(state, "wrapperClassName", "");
  if (ariaLabel) props.ariaLabel = ariaLabel;
  if (meterId) props.id = meterId;
  if (wrapperClassName) props.className = wrapperClassName;

  return props;
}

export function multiProgressBarCode({ h }: PlaygroundCodeContext): string {
  return h.snippet({
    imports: ["MultiProgressBar"],
    decls: [h.decl("series")],
    body: h.demo(h.element("MultiProgressBar", h.props(), 0)),
  });
}

/** The line under the controls, saying what this particular shape demonstrates. */
export function hintFor(state: PlaygroundState): string {
  if (emptied(state)) {
    return "No series, so no bar: the empty block stands in, and the line it prints is the kit's own English unless the page supplies one.";
  }
  if (loading(state)) {
    return "The skeleton mirrors the bar and its legend so the block keeps its height, and the meter around it stays published and marked busy.";
  }
  if (errored(state)) {
    return "Any truthy value swaps the bar for the error block; a string becomes that block's subtitle, and anything else gets a fixed one.";
  }
  if (state.negativeFirst === true) {
    return "A value under the floor is measured to zero width and still counts in the figure the meter publishes — the stack and the sum are read from different lists.";
  }
  if (state.zeroLast === true) {
    return "A series at zero keeps its legend row and draws no slice, so the legend is longer than the stack.";
  }
  if (state.overflow === true) {
    return "The shares overflow the track, so they are scaled down together rather than the last one falling off the end.";
  }
  if (numberOf(state, "maxVisibleLabels", 0) > 0) {
    return "The window was capped at the height the first page of rows measured, so the control under it costs the legend none of its space; each press brings another page and leaves the reading position where it was.";
  }
  if ((state.toning ?? "auto") === "raw") {
    return "A raw class still wins over a tone, which is exactly why it is leaving: a class from outside the palette cannot be dimmed or safelisted with the rest.";
  }
  if (ceilingRoute(state) === "total") {
    return "The ceiling arrives under its older name; the component reads max, then total, then a hundred.";
  }
  if (isVertical(state)) {
    return "A vertical bar runs on height, takes its length from the track-length box and its thickness from the width.";
  }
  if (state.customFallback === true) {
    return "The page's own block replaces the component's, and nothing else moves: the heading and the meter stay the component's.";
  }
  return "Hover a slice: the others dim and the figure follows the cursor, which is why the meter also publishes every slice's number rather than leaving it in the tooltip.";
}
