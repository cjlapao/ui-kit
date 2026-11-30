import type { ChartAnimation, MultiToggleOption } from "@cjlapao/ui-kit";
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
  CALLER_COLOUR,
  CHART_SUBTITLE,
  CHART_TITLE,
  FUNNEL_NAME,
  PALETTE_FIRST,
  PALE_COLOUR,
  ROW_SET_IDS,
  ROW_SET_LABELS,
  ROW_SETS,
  SECOND_FUNNEL_NAME,
  UNNAMED_COLOUR,
  type FunnelRow,
} from "./funnelFixture";

/**
 * The Funnel playground: one field list producing the controls, the stage's props and the source
 * the Code view prints.
 *
 * The fields follow what the kit reads, not what the interface groups. The width scale and the
 * floor live with the rows because together they are the whole picture — a funnel is the values,
 * a scale and a floor, and nothing else — while the four `show…` switches are the only attributes
 * a funnel has that do anything to the painting rather than to the arithmetic. `hoverDim` sits
 * with the pointer because that is where it is read, and where it turns out to be unreachable for
 * a funnel on its own; `withBar` and `secondFunnel` are levers because they are not props at all
 * but the question of what else shares the root, which is the question the kit answers the pointer
 * by.
 *
 * Two fields deliberately print things that do not work. `animType` names an entrance this series
 * never reads, and `cardFormat` is the only way to see that the card's row is carrying the series
 * name rather than the stage's label. Both print what the reader asked for; the stage says what
 * came of it.
 */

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

const scaleOptions: PlaygroundOption[] = [
  { label: "By the value itself", value: "linear" },
  { label: "By log of the value", value: "log" },
];

const floorOptions: PlaygroundOption[] = [
  { label: "The floor the kit sets", value: "0.22" },
  { label: "A lower floor", value: "0.05" },
  { label: "A taller floor", value: "0.45" },
  { label: "Every stage the same width", value: "1" },
  { label: "No floor at all", value: "0" },
];

const colourOptions: PlaygroundOption[] = [
  { label: "The kit's own palette", value: "kit" },
  { label: "A pale one", value: "pale" },
  { label: "A caller's own", value: "caller" },
  { label: "Something that is not a colour", value: "unknown" },
];

const colourSetOptions: PlaygroundOption[] = [
  { label: "One colour for every stage", value: "none" },
  { label: "One colour per stage", value: "six" },
  { label: "Only the first two named", value: "two" },
];

const figureOptions: PlaygroundOption[] = [
  { label: "The kit's own compact figure", value: "kit" },
  { label: "The caller's own", value: "caller" },
];

const dimOptions: PlaygroundOption[] = [
  { label: "Nobody steps back", value: "1" },
  { label: "A long way back", value: "0.15" },
  { label: "Half way back", value: "0.4" },
  { label: "Out entirely", value: "0" },
];

const loaderOptions: PlaygroundOption[] = [
  { label: "A skeleton", value: "skeleton" },
  { label: "A spinner", value: "spinner" },
  { label: "A progress bar", value: "progress" },
];

const animTypeOptions: PlaygroundOption[] = [
  { label: "Grow", value: "grow" },
  { label: "Fade in", value: "fade" },
  { label: "Wipe round from twelve o'clock", value: "sweep" },
  { label: "Radial", value: "radial" },
];

const easingOptions: PlaygroundOption[] = [
  "easeOutQuart",
  "easeOutCubic",
  "easeInOutCubic",
  "easeInQuart",
  "easeOutBounce",
  "easeOutElastic",
  "linear",
].map((name) => ({ label: name, value: name }));

// ── Groups ───────────────────────────────────────────────────────────────────

export const FUNNEL_GROUPS: PlaygroundGroup[] = [
  { id: "data", title: "The rows the funnel is handed", defaultOpen: true },
  { id: "painted", title: "What gets painted", defaultOpen: true },
  { id: "pointer", title: "The pointer" },
  { id: "chrome", title: "The box and its name" },
  { id: "motion", title: "The entrance" },
];

const rootSet = "root";
const seriesSet = "series";

// ── Fields ───────────────────────────────────────────────────────────────────

export const FUNNEL_FIELDS: PlaygroundField[] = [
  // ── The rows ───────────────────────────────────────────────────────────────
  {
    id: "rows",
    label: "The stages",
    kind: "choice",
    group: "data",
    options: rowOptions,
    control: "select",
    default: "marketing",
    prop: null,
  },
  {
    id: "scale",
    label: "How a value becomes a width",
    kind: "choice",
    group: "data",
    options: scaleOptions,
    default: "log",
    docDefault: "log",
    prop: "scale",
    set: seriesSet,
  },
  {
    id: "floor",
    label: "Floor under any stage's width",
    kind: "choice",
    group: "data",
    options: floorOptions,
    control: "select",
    valueType: "number",
    default: "0.22",
    docDefault: "0.22",
    prop: "minWidthRatio",
    set: seriesSet,
  },
  {
    id: "colour",
    label: "The series colour",
    kind: "choice",
    group: "data",
    options: colourOptions,
    default: "kit",
    prop: null,
  },
  {
    id: "colourSet",
    label: "Colours per stage",
    kind: "choice",
    group: "data",
    options: colourSetOptions,
    default: "none",
    prop: null,
  },
  {
    id: "name",
    label: "Series name",
    kind: "text",
    group: "data",
    default: FUNNEL_NAME,
    prop: "name",
    set: seriesSet,
    alwaysEmit: true,
  },
  {
    id: "figureFormat",
    label: "How the figure inside a stage is written",
    kind: "choice",
    group: "data",
    options: figureOptions,
    default: "kit",
    prop: null,
  },

  // ── What gets painted ──────────────────────────────────────────────────────
  {
    id: "showLabels",
    label: "Stage names on their leaders",
    kind: "toggle",
    group: "painted",
    default: true,
    docDefault: true,
    prop: "showLabels",
    set: seriesSet,
  },
  {
    id: "showValues",
    label: "Figure inside each stage",
    kind: "toggle",
    group: "painted",
    default: true,
    docDefault: true,
    prop: "showValues",
    set: seriesSet,
  },
  {
    id: "showConversion",
    label: "Percentage in each gap",
    kind: "toggle",
    group: "painted",
    default: true,
    docDefault: true,
    prop: "showConversion",
    set: seriesSet,
  },
  {
    id: "arrow",
    label: "The arrow under the last stage",
    kind: "toggle",
    group: "painted",
    default: true,
    docDefault: true,
    prop: "arrow",
    set: seriesSet,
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
    label: "Raise a card",
    kind: "toggle",
    group: "pointer",
    default: true,
    prop: null,
  },
  {
    id: "cardFormat",
    label: "Write the card row out yourself",
    kind: "toggle",
    group: "pointer",
    default: false,
    prop: null,
  },
  {
    id: "hoverDim",
    label: "How far the unhovered series steps back",
    kind: "choice",
    group: "pointer",
    options: dimOptions,
    valueType: "number",
    default: "1",
    docDefault: "1",
    prop: "hoverDim",
    set: rootSet,
  },
  {
    id: "withBar",
    label: "Put a bar chart in the same root",
    kind: "toggle",
    group: "pointer",
    default: false,
    prop: null,
  },
  {
    id: "secondFunnel",
    label: "Put a second funnel in the same root",
    kind: "toggle",
    group: "pointer",
    default: false,
    prop: null,
  },

  // ── The box ────────────────────────────────────────────────────────────────
  {
    id: "legend",
    label: "List the series below the chart",
    kind: "toggle",
    group: "chrome",
    default: true,
    prop: null,
  },
  {
    id: "title",
    label: "Give the chart a title",
    kind: "toggle",
    group: "chrome",
    default: true,
    prop: null,
  },
  {
    id: "renderer",
    label: "Painter",
    kind: "choice",
    group: "chrome",
    options: choices(chartRendererOptions),
    default: "svg",
    prop: null,
  },
  {
    id: "height",
    label: "Box height",
    kind: "number",
    group: "chrome",
    default: 420,
    docDefault: "none",
    min: 160,
    max: 720,
    step: 20,
    prop: "height",
    set: rootSet,
  },
  {
    id: "loading",
    label: "Show the loading state",
    kind: "toggle",
    group: "chrome",
    default: false,
    prop: null,
  },
  {
    id: "loaderType",
    label: "Which loading state",
    kind: "choice",
    group: "chrome",
    options: loaderOptions,
    default: "skeleton",
    prop: null,
    when: (state: PlaygroundState) => state.loading === true,
  },

  // ── The entrance ───────────────────────────────────────────────────────────
  {
    id: "animate",
    label: "Animate",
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
    options: animTypeOptions,
    default: "grow",
    prop: null,
  },
  {
    id: "easing",
    label: "Easing",
    kind: "choice",
    group: "motion",
    options: easingOptions,
    control: "select",
    default: "easeOutQuart",
    prop: null,
  },
  {
    id: "duration",
    label: "How long the entrance runs",
    kind: "number",
    group: "motion",
    default: 1000,
    min: 0,
    max: 8000,
    step: 250,
    prop: null,
  },
];

// ── Readers ──────────────────────────────────────────────────────────────────

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

const known = <T>(value: string, table: Record<string, T>, fallback: T): T =>
  table[value] ?? fallback;

export const rendererOf = (state: PlaygroundState): "svg" | "canvas" =>
  state.renderer === "canvas" ? "canvas" : "svg";

export const rowsIdOf = (state: PlaygroundState): string => String(state.rows);

export const rowsOf = (state: PlaygroundState, table: Record<string, FunnelRow[]>): FunnelRow[] =>
  known(rowsIdOf(state), table, []);

export const scaleOf = (state: PlaygroundState): "linear" | "log" =>
  state.scale === "linear" ? "linear" : "log";

export const floorOf = (state: PlaygroundState): number => {
  const raw = Number(state.floor);
  return Number.isFinite(raw) ? raw : 0.22;
};

/** The colour the caller named, or nothing at all, which is the palette's turn. */
export const colourOf = (state: PlaygroundState): string | undefined => {
  switch (state.colour) {
    case "pale":
      return PALE_COLOUR;
    case "caller":
      return CALLER_COLOUR;
    case "unknown":
      return UNNAMED_COLOUR;
    default:
      return undefined;
  }
};

/** What the base colour really ends up being, once the palette has had its say. */
export const baseColourOf = (state: PlaygroundState): string =>
  colourOf(state) ?? PALETTE_FIRST;

export const colourSetIdOf = (state: PlaygroundState): string => String(state.colourSet);

export const coloursOf = (state: PlaygroundState): string[] | undefined => {
  switch (state.colourSet) {
    case "six":
      return [
        "#7c5cf0",
        "#2f6fd0",
        "#12a5b8",
        "#0e9f6e",
        "#e0a520",
        "#e05252",
      ];
    case "two":
      return ["#7c5cf0", "#2f6fd0"];
    default:
      return undefined;
  }
};

export const figureFormatIdOf = (state: PlaygroundState): string => String(state.figureFormat);

export const callerFigureOf = (state: PlaygroundState): boolean =>
  state.figureFormat === "caller";

export const nameOf = (state: PlaygroundState): string => String(state.name ?? "");

export const hoverOnOf = (state: PlaygroundState): boolean => flag(state, "hover");
export const cardOnOf = (state: PlaygroundState): boolean => flag(state, "card");
export const cardFormatOnOf = (state: PlaygroundState): boolean => flag(state, "cardFormat");
export const withBarOf = (state: PlaygroundState): boolean => flag(state, "withBar");
export const secondFunnelOf = (state: PlaygroundState): boolean => flag(state, "secondFunnel");
export const legendOnOf = (state: PlaygroundState): boolean => flag(state, "legend");
export const titleOnOf = (state: PlaygroundState): boolean => flag(state, "title");
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export type FunnelLoaderType = "skeleton" | "spinner" | "progress";

export const loaderTypeOf = (state: PlaygroundState): FunnelLoaderType => {
  const raw = String(state.loaderType);
  return raw === "spinner" || raw === "progress" || raw === "skeleton"
    ? raw
    : "skeleton";
};
export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string => String(state.animType);
export const easingOf = (state: PlaygroundState): string => String(state.easing);

export const durationOf = (state: PlaygroundState): number => {
  const raw = Number(state.duration);
  return Number.isFinite(raw) ? raw : 1000;
};

export const heightOf = (state: PlaygroundState): number => {
  const raw = Number(state.height);
  return Number.isFinite(raw) ? raw : 420;
};

export const hoverDimOf = (state: PlaygroundState): number => {
  const raw = Number(state.hoverDim);
  return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 1;
};

/**
 * What the root is handed for `animation`: nothing at all when the reader left everything alone,
 * `false` when they asked for no entrance, and an object carrying only what they moved. The type
 * goes in because the reader asked for it, even though no funnel reads it.
 */
export const animationOf = (
  state: PlaygroundState,
): ChartAnimation | false | undefined => {
  if (!animateOf(state)) return false;
  const keys: Record<string, string | number> = {};
  if (animTypeOf(state) !== "grow") keys.type = animTypeOf(state);
  if (easingOf(state) !== "easeOutQuart") keys.easing = easingOf(state);
  if (durationOf(state) !== 1000) keys.duration = durationOf(state);
  if (Object.keys(keys).length === 0) return undefined;
  return keys as ChartAnimation;
};

// ── The printed literals ─────────────────────────────────────────────────────

/** The rows, printed as the caller handed them — including the ones the kit will drop. */
export const rowsLiteral = (rows: FunnelRow[]): string => {
  if (rows.length === 0) return "[]";
  const body = rows
    .map(
      (entry) =>
        `  { name: "${entry.name}", value: ${
          Number.isFinite(entry.value) ? entry.value : "Number.NaN"
        } },`,
    )
    .join("\n");
  return `[\n${body}\n]`;
};

// ── The config ───────────────────────────────────────────────────────────────

export const FUNNEL_CONFIG: PlaygroundConfig = {
  groups: FUNNEL_GROUPS,
  fields: FUNNEL_FIELDS,
  data: [
    {
      id: "rows",
      constName: "stages",
      prop: null as string | null,
      label: "The stages, in the order they fall",
      note: "printed as the caller handed them, so the rows the kit drops are visible here too",
      emit: "source" as const,
      value: (state: PlaygroundState) => ROW_SETS[String(state.rows)] ?? [],
      source: (state: PlaygroundState) =>
        rowsLiteral(ROW_SETS[String(state.rows)] ?? []),
    },
  ],
};

export const FUNNEL_FIELD_IDS: readonly string[] = FUNNEL_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const FUNNEL_LEVER_IDS: readonly string[] = FUNNEL_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/**
 * What the chart is keyed on: everything that changes what the kit draws rather than how it is
 * painted, plus the entrance, so a reader moving a lever sees the fade replay instead of a group
 * left standing half-faded.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    rowsIdOf(state),
    scaleOf(state),
    floorOf(state),
    colourOf(state) ?? "palette",
    colourSetIdOf(state),
    nameOf(state),
    figureFormatIdOf(state),
    flag(state, "showLabels") ? 1 : 0,
    flag(state, "showValues") ? 1 : 0,
    flag(state, "showConversion") ? 1 : 0,
    flag(state, "arrow") ? 1 : 0,
    hoverOnOf(state) ? 1 : 0,
    cardOnOf(state) ? 1 : 0,
    cardFormatOnOf(state) ? 1 : 0,
    hoverDimOf(state),
    withBarOf(state) ? 1 : 0,
    secondFunnelOf(state) ? 1 : 0,
    legendOnOf(state) ? 1 : 0,
    titleOnOf(state) ? 1 : 0,
    loadingOf(state) ? 1 : 0,
    loaderTypeOf(state),
    heightOf(state),
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

export const funnelCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const rowsRef = h.constName("rows");
  const colour = colourOf(state);
  const colours = coloursOf(state);
  const animation = animationOf(state);

  const rootAttrs = [
    ...h.props({ set: rootSet }),
    ...(animation === undefined
      ? []
      : animation === false
        ? ["animation={false}"]
        : [
            `animation={{ ${Object.entries(animation)
              .map(
                ([key, value]) =>
                  `${key}: ${typeof value === "number" ? String(value) : `"${value}"`}`,
              )
              .join(", ")} }}`,
          ]),
    ...(loadingOf(state)
      ? ["loading", `loaderType="${loaderTypeOf(state)}"`]
      : []),
  ];

  const seriesAttrs = [
    // The rows are read off the const the panel prints above the chart, so the figure under the
    // picture cannot drift from the array the reader is looking at.
    `data={${rowsRef}}`,
    ...h.props({ set: seriesSet }),
    ...(colour === undefined ? [] : [`color="${colour}"`]),
    ...(colours === undefined
      ? []
      : [`colors={[${colours.map((each) => `"${each}"`).join(", ")}]}`]),
    ...(callerFigureOf(state) ? ["valueFormat={compact}"] : []),
  ];

  const children: string[] = [];
  if (titleOnOf(state)) {
    children.push(
      h.element(
        "Chart.Title",
        [`title="${CHART_TITLE}"`, `subtitle="${CHART_SUBTITLE}"`],
        2,
      ),
    );
  }
  children.push(h.element("Chart.Funnel", seriesAttrs, 2));
  if (secondFunnelOf(state)) {
    children.push(
      h.element(
        "Chart.Funnel",
        [`data={${rowsRef}}`, `name="${SECOND_FUNNEL_NAME}"`],
        2,
      ),
    );
  }
  if (withBarOf(state)) {
    children.push(
      h.element("Chart.Bar", [`data={${rowsRef}}`, `name="${BAR_NAME}"`], 2),
    );
  }
  if (legendOnOf(state)) children.push(h.element("Chart.Legend", [], 2));
  if (cardOnOf(state) && hoverOnOf(state)) {
    children.push(
      h.element(
        "Chart.Tooltip",
        cardFormatOnOf(state) ? ["itemFormat={describe}"] : [],
        2,
      ),
    );
  }
  if (hoverOnOf(state)) children.push(h.element("Chart.Hover", [], 2));

  const chart = h.element(rootTag, rootAttrs, 1, children.join("\n"));
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  const decls = [h.decl("rows")];
  if (callerFigureOf(state)) {
    decls.push(
      "const compact = (v: number) =>\n" +
        "  v >= 1e6\n" +
        "    ? `${(v / 1e6).toFixed(1)}M`\n" +
        "    : v >= 1e3\n" +
        "      ? `${(v / 1e3).toFixed(1)}K`\n" +
        "      : String(v);",
    );
  }
  if (cardFormatOnOf(state)) {
    decls.push(
      "// The two arguments the kit hands over: the row's figure and the series name.\n" +
        "// A stage's own label never reaches this function.\n" +
        "const describe = (value: number, name: string) => `${name} · ${value}`;",
    );
  }

  return h.snippet({
    imports: ["Chart"],
    decls,
    body: h.demo(stage),
  });
};

export const FUNNEL_FILENAME = "FunnelChart.tsx";

/** The title the stage puts over the chart, which is also the image's announced name. */
export const titleOf = (state: PlaygroundState): string | undefined =>
  titleOnOf(state) ? CHART_TITLE : undefined;

export const subtitleOf = (state: PlaygroundState): string | undefined =>
  titleOnOf(state) ? CHART_SUBTITLE : undefined;
