/**
 * The Waterfall playground: one field list producing the controls, the stage's props and the
 * source the Code view prints.
 *
 * The fields follow what the kit reads, not what the interface groups. The rows, the total rule
 * and the layers live together because they are the bridge: a step's base is wherever the running
 * total stood, and only a named total is allowed to stand on the ground. The colour field is one
 * choice with four answers because that is where the kit's routing is surprising — a function on
 * `color` is read per datum and wins, a string on it is read by the legend and the card and never
 * by a bar. `guest` and `guestBar` are levers rather than props because they are the question of
 * what else shares the root, which is the question the pointer and the chips answer by.
 *
 * Two fields deliberately print things that do not work. `seriesAnimation` is the animation
 * declared on the series itself, which no painter reads; `colour` set to a plain string prints a
 * colour that never arrives. Both print what the reader asked for, and the stage says what came of
 * it.
 */
import type { MultiToggleOption } from "@cjlapao/ui-kit";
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
  BAR_NAME,
  BRIDGE_NAME,
  CALLER_DOWN,
  CALLER_TOTAL,
  ACCESSOR_COLOUR,
  CALLER_UP,
  CHART_SUBTITLE,
  CHART_TITLE,
  STATIC_COLOUR,
  ROW_SET_IDS,
  ROW_SET_LABELS,
  rowsOf,
  layeredOf,
  STAGE_ARIA_LABEL,
  type ColourMode,
  type WfRow,
} from "./waterfallFixture";

// ── Local option lists ───────────────────────────────────────────────────────

const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

const pick = (
  ids: readonly string[],
  labels: Record<string, string>,
): PlaygroundOption[] => ids.map((id) => ({ label: labels[id], value: id }));

const rowOptions: PlaygroundOption[] = pick(ROW_SET_IDS, ROW_SET_LABELS);

const totalOptions: PlaygroundOption[] = [
  { label: "The isTotal column", value: "field" },
  { label: "A predicate over the rows", value: "predicate" },
  { label: "Nothing named", value: "none" },
];

const colourOptions: PlaygroundOption[] = [
  { label: "The kit's own three", value: "kit" },
  { label: "A caller's trio", value: "trio" },
  { label: "A function per row", value: "accessor" },
  { label: "One plain colour", value: "static" },
];

const labelOptions: PlaygroundOption[] = [
  { label: "The kit's signed figure", value: "kit" },
  { label: "Signed dollars", value: "currency" },
  { label: "Signed, explicit minus", value: "signed" },
];

const orientationOptions: PlaygroundOption[] = [
  { label: "Vertical", value: "vertical" },
  { label: "Horizontal", value: "horizontal" },
];

const dimOptions: PlaygroundOption[] = [
  { label: "Left alone", value: "1" },
  { label: "Pushed back", value: "0.35" },
  { label: "Put out of the picture", value: "0" },
];

const cardRowsOptions: PlaygroundOption[] = [
  { label: "The kit's own single row", value: "kit" },
  { label: "The caller's own reading", value: "caller" },
];

const easingOptions: PlaygroundOption[] = [
  { label: "Ease out quart", value: "easeOutQuart" },
  { label: "Linear", value: "linear" },
  { label: "Ease in out cubic", value: "easeInOutCubic" },
];

const entranceOptions: PlaygroundOption[] = [
  { label: "Grow from the base", value: "grow" },
  { label: "Fade as it grows", value: "fade" },
];

const loaderOptions: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

// ── Sets ─────────────────────────────────────────────────────────────────────

const seriesSet = "series";
const rootSet = "root";

// ── Groups and fields ────────────────────────────────────────────────────────

export const WATERFALL_GROUPS: PlaygroundGroup[] = [
  { id: "bridge", title: "The steps and how they add up", defaultOpen: true },
  { id: "pointer", title: "The pointer, the chips and the card" },
  { id: "box", title: "The box, its name and the loader", defaultOpen: true },
  { id: "motion", title: "The entrance" },
];

export const WATERFALL_FIELDS: PlaygroundField[] = [
  // ── The bridge ─────────────────────────────────────────────────────────────
  {
    id: "rows",
    label: "The steps",
    kind: "choice",
    group: "bridge",
    options: rowOptions,
    control: "select",
    default: "arr",
    prop: null,
  },
  {
    id: "totalRule",
    label: "Which steps are totals",
    kind: "choice",
    group: "bridge",
    options: totalOptions,
    default: "field",
    prop: null,
  },
  {
    id: "layers",
    label: "Build each step from two layers",
    kind: "toggle",
    group: "bridge",
    default: false,
    prop: null,
  },
  {
    id: "orientation",
    label: "Orientation",
    kind: "choice",
    group: "bridge",
    options: orientationOptions,
    default: "vertical",
    docDefault: "vertical",
    prop: "orientation",
    set: seriesSet,
  },
  {
    id: "colour",
    label: "How a bar is coloured",
    kind: "choice",
    group: "bridge",
    options: colourOptions,
    default: "kit",
    prop: null,
  },
  {
    id: "name",
    label: "Series name",
    kind: "text",
    group: "bridge",
    default: BRIDGE_NAME,
    prop: "name",
    set: seriesSet,
    alwaysEmit: true,
    // A cleared name is no name at all: the line disappears, which is what makes the chip fall
    // back to the automatic id and the card's name slot go blank.
    emit: (value) => {
      const written = typeof value === "string" ? value.trim() : "";
      return written === "" ? null : `name=${JSON.stringify(written)}`;
    },
  },
  {
    id: "labels",
    label: "Figures beside the bars",
    kind: "toggle",
    group: "bridge",
    default: true,
    docDefault: true,
    prop: "valueLabels",
    set: seriesSet,
  },
  {
    id: "labelFormat",
    label: "How a figure is written",
    kind: "choice",
    group: "bridge",
    options: labelOptions,
    default: "kit",
    prop: null,
  },
  {
    id: "connectors",
    label: "Dashed connectors between steps",
    kind: "toggle",
    group: "bridge",
    default: false,
    docDefault: false,
    prop: "connectors",
    set: seriesSet,
  },
  {
    id: "corner",
    label: "Rounded bar corners",
    kind: "number",
    group: "bridge",
    default: 0,
    min: 0,
    max: 24,
    step: 1,
    prop: "cornerRadius",
    set: seriesSet,
  },
  {
    id: "guest",
    label: "A second bridge in the same box",
    kind: "toggle",
    group: "bridge",
    default: false,
    prop: null,
  },
  {
    id: "guestBar",
    label: "A bar series beside the bridge",
    kind: "toggle",
    group: "bridge",
    default: false,
    prop: null,
  },

  // ── The pointer ────────────────────────────────────────────────────────────
  {
    id: "hover",
    label: "Catch the pointer",
    kind: "toggle",
    group: "pointer",
    default: true,
    prop: null,
  },
  {
    id: "card",
    label: "Raise a card on the bar under the pointer",
    kind: "toggle",
    group: "pointer",
    default: true,
    prop: null,
  },
  {
    id: "cardRows",
    label: "What the card says about a step",
    kind: "choice",
    group: "pointer",
    options: cardRowsOptions,
    default: "kit",
    prop: null,
    when: (state) => state.card === true,
  },
  {
    id: "legend",
    label: "A chip per series",
    kind: "toggle",
    group: "pointer",
    default: true,
    prop: null,
  },
  {
    id: "hoverDim",
    label: "A series the pointer is not on",
    kind: "choice",
    group: "pointer",
    options: dimOptions,
    control: "select",
    valueType: "number",
    default: "1",
    docDefault: "1",
    prop: "hoverDim",
    set: rootSet,
  },

  // ── The box ────────────────────────────────────────────────────────────────
  {
    id: "renderer",
    label: "Renderer",
    kind: "choice",
    group: "box",
    options: choices(chartRendererOptions),
    default: "svg",
    prop: null,
  },
  {
    id: "height",
    label: "Height of the box",
    kind: "number",
    group: "box",
    default: 420,
    min: 240,
    max: 720,
    step: 20,
    docDefault: 400,
    prop: "height",
    set: rootSet,
  },
  {
    id: "axes",
    label: "Axis chrome",
    kind: "toggle",
    group: "box",
    default: true,
    docDefault: true,
    prop: "axes",
    set: rootSet,
  },
  {
    id: "title",
    label: "Title over the plot",
    kind: "toggle",
    group: "box",
    default: true,
    prop: null,
  },
  {
    id: "ariaLabel",
    label: "Name the box is announced under",
    kind: "text",
    group: "box",
    default: STAGE_ARIA_LABEL,
    prop: "ariaLabel",
    alwaysEmit: true,
    set: rootSet,
    // A cleared name is not a silent box: the stage keeps its own, and so does the code.
    emit: (value) => `ariaLabel=${JSON.stringify(effectiveAriaLabel(value))}`,
  },
  {
    id: "loading",
    label: "Ask the kit to show it is loading",
    kind: "toggle",
    group: "box",
    default: false,
    prop: "loading",
    set: rootSet,
  },
  {
    id: "loaderType",
    label: "Which loader",
    kind: "choice",
    group: "box",
    options: loaderOptions,
    default: "skeleton",
    docDefault: "skeleton",
    prop: "loaderType",
    set: rootSet,
    when: (state) => state.loading === true,
  },

  // ── The entrance ───────────────────────────────────────────────────────────
  {
    id: "animate",
    label: "Let the bridge arrive in stages",
    kind: "toggle",
    group: "motion",
    default: true,
    prop: null,
  },
  {
    id: "animType",
    label: "Entrance",
    kind: "choice",
    group: "motion",
    options: entranceOptions,
    default: "grow",
    prop: null,
    when: (state) => state.animate === true,
  },
  {
    id: "easing",
    label: "Easing",
    kind: "choice",
    group: "motion",
    options: easingOptions,
    default: "easeOutQuart",
    prop: null,
    when: (state) => state.animate === true,
  },
  {
    id: "duration",
    label: "How long it takes",
    kind: "number",
    group: "motion",
    default: 900,
    min: 0,
    max: 4000,
    step: 100,
    prop: null,
    when: (state) => state.animate === true,
  },
  {
    id: "seriesAnimation",
    label: "A clock declared on the series itself",
    kind: "toggle",
    group: "motion",
    default: false,
    prop: null,
  },
];

export const WATERFALL_CONFIG: PlaygroundConfig = {
  groups: WATERFALL_GROUPS,
  fields: WATERFALL_FIELDS,
  data: [
    {
      id: "rows",
      constName: "rows",
      prop: null as string | null,
      label: "The steps, in bridge order",
      note: "printed as the caller handed them, so the totals and the layers are visible here too",
      emit: "source" as const,
      value: (state: PlaygroundState) => rowsOf(String(state.rows)),
      source: (state: PlaygroundState) => rowsLiteral(rowsOf(String(state.rows))),
    },
  ],
};

export const WATERFALL_FIELD_IDS: readonly string[] = WATERFALL_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const WATERFALL_LEVER_IDS: readonly string[] = WATERFALL_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── Readers ──────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string, fallback = ""): string => {
  const raw = state[id];
  if (typeof raw === "string") return raw;
  if (typeof raw === "number") return String(raw);
  return fallback;
};

const word = (state: PlaygroundState, id: string, fallback: string): string => {
  const raw = state[id];
  return typeof raw === "string" && raw.length > 0 ? raw : fallback;
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

const number = (state: PlaygroundState, id: string, fallback: number): number =>
  typeof state[id] === "number" ? (state[id] as number) : fallback;

export const rowsIdOf = (state: PlaygroundState): string =>
  word(state, "rows", "arr");
export const totalRuleOf = (state: PlaygroundState): "field" | "predicate" | "none" => {
  const raw = word(state, "totalRule", "field");
  return raw === "predicate" || raw === "none" ? raw : "field";
};
export const layersOnOf = (state: PlaygroundState): boolean => flag(state, "layers");
export const orientationOf = (state: PlaygroundState): "vertical" | "horizontal" =>
  word(state, "orientation", "vertical") === "horizontal" ? "horizontal" : "vertical";
export const colourModeOf = (state: PlaygroundState): ColourMode => {
  const raw = word(state, "colour", "kit");
  return raw === "trio" || raw === "accessor" || raw === "static" ? raw : "kit";
};
/** A cleared name is not an empty name: the prop goes away and the kit falls back to the id. */
export const nameOf = (state: PlaygroundState): string | undefined => {
  const written = text(state, "name", BRIDGE_NAME).trim();
  return written === "" ? undefined : written;
};
export const labelsOnOf = (state: PlaygroundState): boolean => flag(state, "labels");
export const labelFormatOf = (state: PlaygroundState): "kit" | "currency" | "signed" => {
  const raw = word(state, "labelFormat", "kit");
  return raw === "currency" || raw === "signed" ? raw : "kit";
};
export const connectorsOnOf = (state: PlaygroundState): boolean =>
  flag(state, "connectors");
export const cornerOf = (state: PlaygroundState): number =>
  number(state, "corner", 0);
export const guestOnOf = (state: PlaygroundState): boolean => flag(state, "guest");
export const guestBarOnOf = (state: PlaygroundState): boolean => flag(state, "guestBar");
export const hoverOnOf = (state: PlaygroundState): boolean => flag(state, "hover");
export const cardOnOf = (state: PlaygroundState): boolean => flag(state, "card");
export const cardRowsOf = (state: PlaygroundState): "kit" | "caller" =>
  word(state, "cardRows", "kit") === "caller" ? "caller" : "kit";
export const legendOnOf = (state: PlaygroundState): boolean => flag(state, "legend");
export const hoverDimOf = (state: PlaygroundState): number => {
  const raw = Number(state["hoverDim"]);
  return Number.isFinite(raw) ? raw : 1;
};
export const rendererOf = (state: PlaygroundState): "svg" | "canvas" =>
  word(state, "renderer", "svg") === "canvas" ? "canvas" : "svg";
export const heightOf = (state: PlaygroundState): number =>
  number(state, "height", 420);
export const axesOnOf = (state: PlaygroundState): boolean => flag(state, "axes");
export const titleOnOf = (state: PlaygroundState): boolean => flag(state, "title");
/** A blank name is not a silent box: the stage keeps the one it opened with. */
export const effectiveAriaLabel = (raw: unknown): string => {
  const value = typeof raw === "string" ? raw.trim() : "";
  return value === "" ? STAGE_ARIA_LABEL : value;
};
export const ariaLabelOf = (state: PlaygroundState): string =>
  effectiveAriaLabel(state.ariaLabel);
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export type WaterfallLoaderType = "skeleton" | "spinner" | "progress";
export const loaderTypeOf = (state: PlaygroundState): WaterfallLoaderType => {
  const raw = word(state, "loaderType", "skeleton");
  return raw === "spinner" || raw === "progress" ? raw : "skeleton";
};
export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string =>
  word(state, "animType", "grow");
export const easingOf = (state: PlaygroundState): string =>
  word(state, "easing", "easeOutQuart");
export const durationOf = (state: PlaygroundState): number =>
  number(state, "duration", 900);
export const seriesAnimationOf = (state: PlaygroundState): boolean =>
  flag(state, "seriesAnimation");

/** The rows the stage paints, with the value field the descriptor reads. */
export const paintedRowsOf = (state: PlaygroundState): WfRow[] =>
  rowsOf(rowsIdOf(state));

/** Whether the mounted series reads its steps from layers. */
export const layersReadOf = (state: PlaygroundState): boolean => layersOnOf(state);

/** The field the descriptor reads a step's value from, mirroring the printed code. */
export const valueFieldOf = (state: PlaygroundState): "value" | "core" =>
  layersOnOf(state) && layeredOf(rowsIdOf(state)) ? "core" : "value";

/** What the kit's engine is handed, mirrored for the stage's reports. */
export const bridgeOptionsOf = (state: PlaygroundState) => ({
  totalRule: totalRuleOf(state),
  layers: layersOnOf(state),
  valueField: valueFieldOf(state),
});

// ── The printed rows ─────────────────────────────────────────────────────────

const valueLiteral = (value: unknown): string => {
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "Number.NaN";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return String(value);
  return "undefined";
};

export const rowsLiteral = (rows: readonly WfRow[]): string => {
  if (rows.length === 0) return "[]";
  const items = rows
    .map((row) => {
      const parts = Object.entries(row)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => `${key}: ${valueLiteral(value)}`);
      return `{ ${parts.join(", ")} }`;
    })
    .join(",\n  ");
  return `[\n  ${items}\n]`;
};

// ── The printed pieces the helpers cannot express ────────────────────────────

const totalLiteral = (rule: "field" | "predicate" | "none"): string | null => {
  if (rule === "none") return null;
  if (rule === "predicate")
    return "totalField={(row) => Boolean((row as { isTotal?: boolean }).isTotal)}";
  return 'totalField="isTotal"';
};

const layersLiteral = (): string =>
  [
    "layersField={(row) => {",
    "  const step = row as { core: number; incr: number };",
    "  return [",
    '    { name: "Core", value: step.core },',
    '    { name: "Incremental", value: step.incr },',
    "  ];",
    "}}",
  ].map((line) => line.trim()).join(" ");

const coloursLiteral = (mode: ColourMode): string | null => {
  if (mode === "kit") return null;
  if (mode === "trio")
    return `colors={{ up: "${CALLER_UP}", down: "${CALLER_DOWN}", total: "${CALLER_TOTAL}" }}`;
  if (mode === "accessor")
    return `color={(row) => (row as { color?: string }).color ?? "${ACCESSOR_COLOUR}"}`;
  return `color="${STATIC_COLOUR}"`;
};

const labelFmtLiteral = (mode: "kit" | "currency" | "signed"): string | null => {
  if (mode === "kit") return null;
  if (mode === "currency")
    return "valueLabelFormat={(delta) => `${delta > 0 ? \"+\" : \"\"}$${delta}M`}";
  return "valueLabelFormat={(delta) => `${delta > 0 ? \"+\" : delta < 0 ? \"-\" : \"\"}$${Math.abs(delta)}M`}";
};

const cardRowsLiteral = (): string =>
  [
    "rows={(item) => {",
    "  const step = (item.item ?? {}) as { name?: string };",
    "  const delta = Number(item.value ?? 0);",
    "  return [",
    '    { label: "Step", value: String(step.name ?? "") },',
    '    { label: "Move", value: `${delta > 0 ? "+" : ""}${delta}` },',
    "  ];",
    "}}",
  ].map((line) => line.trim()).join(" ");

// ── What remounts the stage ──────────────────────────────────────────────────

/**
 * What the chart is keyed on: the rows, the arithmetic they produce and the
 * entrance, so a reader moving a lever sees the bridge replay rather than a
 * group left standing half-grown. The name and the box's own label are left out
 * on purpose — the kit repaints them without rebuilding anything, and a test
 * holds that line.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    rowsIdOf(state),
    totalRuleOf(state),
    layersOnOf(state) ? 1 : 0,
    orientationOf(state),
    colourModeOf(state),
    labelsOnOf(state) ? 1 : 0,
    labelFormatOf(state),
    connectorsOnOf(state) ? 1 : 0,
    cornerOf(state),
    guestOnOf(state) ? 1 : 0,
    guestBarOnOf(state) ? 1 : 0,
    hoverOnOf(state) ? 1 : 0,
    cardOnOf(state) ? 1 : 0,
    cardRowsOf(state),
    legendOnOf(state) ? 1 : 0,
    hoverDimOf(state),
    axesOnOf(state) ? 1 : 0,
    titleOnOf(state) ? 1 : 0,
    loadingOf(state) ? 1 : 0,
    loaderTypeOf(state),
    heightOf(state),
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    seriesAnimationOf(state) ? 1 : 0,
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

export const WATERFALL_FILENAME = "WaterfallBridge.tsx";

export const waterfallCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const rowsRef = h.constName("rows");
  const clock = animateOf(state)
    ? `{{ type: "${animTypeOf(state)}", easing: "${easingOf(state)}", duration: ${durationOf(state)} }}`
    : "{false}";
  const seriesClock = seriesAnimationOf(state)
    ? 'animation={{ duration: 2400, easing: "linear" }}'
    : "";

  const rootAttrs = [
    ...h.props({ set: rootSet }),
    `animation=${clock}`,
  ].filter(Boolean);

  const seriesAttrs = [
    `data={${rowsRef}}`,
    'categoryXField="name"',
    valueFieldOf(state) === "core" ? 'valueYField="core"' : 'valueYField="value"',
    totalLiteral(totalRuleOf(state)) ?? "",
    layersOnOf(state) ? layersLiteral() : "",
    coloursLiteral(colourModeOf(state)) ?? "",
    labelFmtLiteral(labelFormatOf(state)) ?? "",
    ...h.props({ set: seriesSet }),
    seriesClock,
  ].filter(Boolean);

  const children: string[] = [];
  if (titleOnOf(state)) {
    children.push(
      h.element(
        "Chart.Title",
        [`title="${CHART_TITLE}"`, `subtitle="${CHART_SUBTITLE}"`],
        0,
      ),
    );
  }
  children.push(h.element("Chart.Waterfall", seriesAttrs, 0));
  if (guestOnOf(state)) {
    children.push(h.element("Chart.Waterfall", seriesAttrs, 0));
  }
  if (guestBarOnOf(state)) {
    children.push(
      h.element(
        "Chart.Bar",
        [
          `data={${rowsRef}}`,
          'categoryXField="name"',
          'valueYField="value"',
          `name="${BAR_NAME}"`,
        ],
        0,
      ),
    );
  }
  if (legendOnOf(state)) children.push(h.element("Chart.Legend", [], 0));
  children.push(h.element("Chart.XAxis", ["tickCount={7}"], 0));
  children.push(h.element("Chart.YAxis", ["tickCount={5}"], 0));
  if (hoverOnOf(state)) children.push(h.element("Chart.Hover", [], 0));
  if (cardOnOf(state)) {
    children.push(
      h.element(
        "Chart.Tooltip",
        cardRowsOf(state) === "caller" ? [cardRowsLiteral()] : [],
        0,
      ),
    );
  }

  const tree = h.element(rootTag, rootAttrs, 0, children.join("\n"));

  return h.snippet({
    imports: ["Chart"],
    decls: [h.decl("rows")],
    body: h.demo(tree),
  });
};
