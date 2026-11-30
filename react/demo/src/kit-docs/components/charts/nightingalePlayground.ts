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
  BAND_SETS,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CENTER_VALUE,
  CHART_ARIA,
  CHART_TITLE,

  KIT_ANIM_TYPE,
  KIT_DURATION,
  KIT_UNSET_EASING,
  KNOWN_TONE,
  NIGHTINGALE_NAME,
  PEAK_WORD,
  ROSE_SETS,
  SEASON_COLOURS,
  UNKNOWN_TONE,
} from "./nightingaleFixture";

/**
 * The Nightingale playground: one field list that produces the controls, the stage's props and the
 * source the Code view prints.
 *
 * A rose is a pie with one flag on it, so the field list is a pie's field list plus the four props
 * the mode adds — `nightingaleTicks`, `nightingaleBands`, `peakLabel`, and the labels the mode
 * implies. Everything with more than one prop behind it, or with a default that is not a literal —
 * the sweep, the start, the colour story, the centre's shape, the whole `animation` object — is a
 * `prop: null` lever printed by hand in `nightingaleCode`.
 *
 * The two fields that lie are `outerRadius` and `cornerRadius`, and the list keeps them anyway:
 * the ring is a share of the plot the hit test never hears about, and the corner clamp is the
 * ring's rather than the wedge's. `docDefault` is what the kit documents; the field prints nothing
 * while it sits there, so the snippet only says what the reader changed.
 */

// ── Local option lists ───────────────────────────────────────────────────────

const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

const pick = (ids: readonly string[], labels: Record<string, string>): PlaygroundOption[] =>
  ids.map((id) => ({ label: labels[id], value: id }));

const LOADER_TYPES: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

const ANIM_TYPES: PlaygroundOption[] = [
  { label: "Grow", value: "grow" },
  { label: "Wipe round from twelve o'clock", value: "sweep" },
  { label: "Radial", value: "radial" },
  { label: "Fade in", value: "fade" },
];

// Only names the kit's own easing table answers to: an unknown name would be read, shrugged at
// and replaced by the default, which is not a thing a control should be able to ask for.
const EASINGS: PlaygroundOption[] = [
  {
    label: "Linear — what the kit does when it is handed no animation at all",
    value: "linear",
  },
  { label: "Ease out quart — the kit's own, once an animation is named", value: "easeOutQuart" },
  { label: "Ease out cubic", value: "easeOutCubic" },
  { label: "Ease in and out, cubic", value: "easeInOutCubic" },
  { label: "Linear", value: "linear" },
];

const setLabels: Record<string, string> = {
  tornado: "Tornado counts — the shipped climatology",
  precip: "Monthly rainfall — a narrow range, so a rose that is nearly a pie",
  equal: "Twelve identical months",
  spiky: "One month carries the year",
  zeros: "Six months recorded nothing",
  blank: "Every month at nought",
  negative: "Some months gave back more than they took",
  single: "One datum, one full turn",
  many: "Twenty-four hours",
};

const colourLabels: Record<string, string> = {
  kit: "The palette, one hue per petal",
  seasonal: "A season against each month",
  single: "One colour for the whole rose",
  unknown: "A tone the theme has never heard of",
};

const bandLabels: Record<string, string> = {
  none: "None",
  seasons: "Four seasons, one of them crossing twelve o'clock",
  reversed: "One range asked backwards",
  outofrange: "One arc reaching past the last wedge",
  negative: "One arc starting before the first wedge",
};

const holeLabels: Record<string, string> = {
  "0": "No hub — the petals reach the middle",
  "0.18": "A small hub",
  "0.32": "A donut's hub",
  "0.62": "A wide hub",
  "1": "Nothing left to fill",
};

const ringLabels: Record<string, string> = {
  "1": "The whole plot",
  "0.78": "Room for the labels",
  "0.55": "A narrow ring",
  "1.2": "Past the box the pointer answers in",
};

const startLabels: Record<string, string> = {
  kit: "The kit's own — the first wedge starts at twelve",
  january: "January centred on twelve",
  bottom: "The first wedge starting at six",
};

const sweepLabels: Record<string, string> = {
  kit: "A full turn",
  half: "A half rose",
  threeQuarter: "Three quarters",
  sliver: "A quarter of a wedge",
};

const gapLabels: Record<string, string> = {
  "0": "No gap",
  "0.02": "A hair",
  "0.12": "Wide enough to see through",
};

const cornerLabels: Record<string, string> = {
  "0": "Square corners",
  "5": "Soft",
  "60": "More than the ring can give",
};

const labelLabels: Record<string, string> = {
  kit: "Whatever the mode decides",
  on: "Always name them",
  off: "Never name them",
};

const centerLabels: Record<string, string> = {
  none: "Nothing in the middle",
  readout: "The kit's own readout",
  value: "A figure the caller wrote",
  render: "The caller's own body",
};

const dimLabels: Record<string, string> = {
  kit: "The root's own",
  faint: "Step well back",
  gone: "Nearly vanish",
};

// ── Readers ──────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string => String(state[id] ?? "");
const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;
const num = (state: PlaygroundState, id: string): number => Number(state[id]);

export const setIdOf = (state: PlaygroundState): string => text(state, "rows");
export const rowsOf = (state: PlaygroundState) => ROSE_SETS[setIdOf(state)].rows;
export const subtitleOf = (state: PlaygroundState): string =>
  ROSE_SETS[setIdOf(state)].subtitle;
export const noteOf = (state: PlaygroundState): string => ROSE_SETS[setIdOf(state)].note;
export const isRoseOf = (state: PlaygroundState): boolean => flag(state, "mode");
export const colourModeOf = (state: PlaygroundState): string => text(state, "colors");
export const bandSetOf = (state: PlaygroundState): string => text(state, "bands");
export const holeOf = (state: PlaygroundState): number => num(state, "hole");
export const ringOf = (state: PlaygroundState): number => num(state, "ring");
export const startIdOf = (state: PlaygroundState): string => text(state, "startAngle");
export const sweepIdOf = (state: PlaygroundState): string => text(state, "sweep");
export const gapOf = (state: PlaygroundState): number => num(state, "gap");
export const cornerOf = (state: PlaygroundState): number => num(state, "corner");
export const labelModeOf = (state: PlaygroundState): string => text(state, "labels");
export const centerModeOf = (state: PlaygroundState): string => text(state, "center");
export const peakOnOf = (state: PlaygroundState): boolean => flag(state, "peak");
export const peakWordOf = (state: PlaygroundState): string => text(state, "peakLabel");
export const ticksOnOf = (state: PlaygroundState): boolean => flag(state, "ticks");
export const percentOnOf = (state: PlaygroundState): boolean => flag(state, "percentLabels");
export const rendererOf = (state: PlaygroundState): string => text(state, "renderer");
export const legendOnOf = (state: PlaygroundState): boolean => flag(state, "legend");
export const popupOnOf = (state: PlaygroundState): boolean => flag(state, "popup");
export const hoverOnOf = (state: PlaygroundState): boolean => flag(state, "hover");
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): string => text(state, "loaderType");
export const dimOf = (state: PlaygroundState): string => text(state, "hoverDim");
export const heightOf = (state: PlaygroundState): number => num(state, "height");
export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string => text(state, "animType");
export const easingOf = (state: PlaygroundState): string => text(state, "easing");
export const durationOf = (state: PlaygroundState): number => num(state, "duration");
export const nameOf = (state: PlaygroundState): string => text(state, "name");

/** The colour the series is handed, or `undefined` for the palette the kit picks itself. */
export const colorOf = (state: PlaygroundState): string | undefined => {
  const mode = colourModeOf(state);
  if (mode === "single") return "#0ea5e9";
  if (mode === "unknown") return UNKNOWN_TONE;
  if (mode === "seasonal") return undefined;
  return undefined;
};

export const SEASONAL_COLOURS: readonly string[] = SEASON_COLOURS;
export const KNOWN_TONE_NAME = KNOWN_TONE;

/** The `startAngle` literal, or `null` for the kit's own. */
export const startExprOf = (state: PlaygroundState): string | null => {
  const id = startIdOf(state);
  if (id === "january") return "-Math.PI / 12";
  if (id === "bottom") return "Math.PI";
  return null;
};

/** The `sweepAngle` literal, or `null` for a full turn. */
export const sweepExprOf = (state: PlaygroundState): string | null => {
  const id = sweepIdOf(state);
  if (id === "half") return "Math.PI";
  if (id === "threeQuarter") return "Math.PI * 1.5";
  if (id === "sliver") return "0.6";
  return null;
};

/** The radians the wedges actually share, for the stage's own arithmetic. */
export const sweepValueOf = (state: PlaygroundState): number => {
  const id = sweepIdOf(state);
  if (id === "half") return Math.PI;
  if (id === "threeQuarter") return Math.PI * 1.5;
  if (id === "sliver") return 0.6;
  return Math.PI * 2;
};

export const startValueOf = (state: PlaygroundState): number => {
  const id = startIdOf(state);
  if (id === "january") return -Math.PI / 12;
  if (id === "bottom") return Math.PI;
  return 0;
};

/** Whether the rose should be painted at all by the stage's own `nightingale` prop. */
export const labelsAskedOf = (state: PlaygroundState): boolean | null => {
  const mode = labelModeOf(state);
  if (mode === "on") return true;
  if (mode === "off") return false;
  return null;
};

// ── The literal the Code view declares ───────────────────────────────────────

export const rowsLiteral = (state: PlaygroundState): string => {
  const rows = rowsOf(state);
  const body = rows
    .map((row) => `{ name: "${row.name}", value: ${row.value} }`)
    .join(", ");
  return `[${body}]`;
};

export const coloursLiteral = (): string =>
  `[${SEASONAL_COLOURS.map((hex) => `"${hex}"`).join(", ")}]`;

export const bandsLiteral = (state: PlaygroundState): string => {
  const bands = BAND_SETS[bandSetOf(state)].bands;
  return `[${bands
    .map((band) => `{ from: ${band.from}, to: ${band.to}, color: "${band.color}" }`)
    .join(", ")}]`;
};

export const animationOf = (
  state: PlaygroundState,
): Record<string, string | number> | false | undefined => {
  if (!animateOf(state)) return false;
  const animation: Record<string, string | number> = {};
  // The kit grows every wedge over a second on an ease-out quart. Anything the reader leaves at
  // that answer is left out of the code, because printing it would say the control had to do
  // something the kit was going to do anyway.
  const type = animTypeOf(state);
  if (type !== KIT_ANIM_TYPE) animation.type = type;
  const easing = easingOf(state);
  if (easing !== KIT_UNSET_EASING) animation.easing = easing;
  const duration = durationOf(state);
  if (duration !== KIT_DURATION) animation.duration = duration;
  return Object.keys(animation).length > 0 ? animation : undefined;
};

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints three.

const rootSet = "root";
const seriesSet = "series";

export const NIGHTINGALE_FIELDS: PlaygroundField[] = [
  // ── The petals ─────────────────────────────────────────────────────────────
  {
    id: "rows",
    label: "The readings",
    kind: "choice",
    group: "petals",
    options: pick(Object.keys(ROSE_SETS), setLabels),
    default: "tornado",
    prop: null,
    control: "select",
  },
  {
    id: "mode",
    label: "Equal wedges",
    kind: "toggle",
    group: "petals",
    default: true,
    docDefault: false,
    prop: "nightingale",
    set: seriesSet,
  },
  {
    id: "colors",
    label: "Petal colours",
    kind: "choice",
    group: "petals",
    options: pick(["kit", "seasonal", "single", "unknown"], colourLabels),
    default: "seasonal",
    prop: null,
  },
  {
    id: "hole",
    label: "Hub, as a share of the ring",
    kind: "choice",
    group: "petals",
    options: pick(["0", "0.18", "0.32", "0.62", "1"], holeLabels),
    default: "0.32",
    docDefault: "0",
    prop: "innerRadius",
    set: seriesSet,
    valueType: "number",
  },
  {
    id: "ticks",
    label: "A tick outside each petal",
    kind: "toggle",
    group: "petals",
    default: true,
    // The kit leaves the ticks out unless the caller asks; the page ships them on, so the Code view
    // has to say so rather than print nothing.
    docDefault: false,
    prop: "nightingaleTicks",
    set: seriesSet,
  },
  {
    id: "bands",
    label: "Group arcs",
    kind: "choice",
    group: "petals",
    options: pick(Object.keys(BAND_SETS), bandLabels),
    default: "seasons",
    prop: null,
    control: "select",
  },
  {
    id: "peak",
    label: "Mark the largest month",
    kind: "toggle",
    group: "petals",
    default: true,
    prop: null,
  },
  {
    id: "peakLabel",
    label: "The word on it",
    kind: "text",
    group: "petals",
    default: PEAK_WORD,
    prop: null,
    when: (state) => peakOnOf(state),
  },
  {
    id: "labels",
    label: "Names outside the ring",
    kind: "choice",
    group: "petals",
    options: pick(["kit", "on", "off"], labelLabels),
    default: "kit",
    prop: null,
  },
  {
    id: "percentLabels",
    label: "Share inside each petal",
    kind: "toggle",
    group: "petals",
    default: false,
    prop: "showPercentLabels",
    set: seriesSet,
  },
  {
    id: "minPercent",
    label: "The smallest share still worth printing",
    kind: "number",
    group: "petals",
    default: 5,
    min: 0,
    max: 60,
    step: 5,
    docDefault: 5,
    prop: "minPercentLabel",
    set: seriesSet,
    when: (state) => percentOnOf(state),
  },
  {
    id: "name",
    label: "Series name",
    kind: "text",
    group: "petals",
    default: NIGHTINGALE_NAME,
    prop: "name",
    set: seriesSet,
    alwaysEmit: true,
  },

  // ── The shape of the ring ──────────────────────────────────────────────────
  {
    id: "ring",
    label: "Ring, as a share of the plot",
    kind: "choice",
    group: "ring",
    options: pick(["1", "0.78", "0.55", "1.2"], ringLabels),
    default: "0.78",
    docDefault: "1",
    prop: "outerRadius",
    set: seriesSet,
    valueType: "number",
  },
  {
    id: "startAngle",
    label: "Where the first wedge begins",
    kind: "choice",
    group: "ring",
    options: pick(["kit", "january", "bottom"], startLabels),
    default: "january",
    prop: null,
  },
  {
    id: "sweep",
    label: "How far the wedges run",
    kind: "choice",
    group: "ring",
    options: pick(["kit", "half", "threeQuarter", "sliver"], sweepLabels),
    default: "kit",
    prop: null,
  },
  {
    id: "gap",
    label: "Gap between the wedges",
    kind: "choice",
    group: "ring",
    options: pick(["0", "0.02", "0.12"], gapLabels),
    default: "0.02",
    docDefault: "0",
    prop: "padAngle",
    set: seriesSet,
    valueType: "number",
  },
  {
    id: "corner",
    label: "Rounded corners, in pixels",
    kind: "choice",
    group: "ring",
    options: pick(["0", "5", "60"], cornerLabels),
    default: "5",
    docDefault: "0",
    prop: "cornerRadius",
    set: seriesSet,
    valueType: "number",
  },

  // ── Chart chrome ───────────────────────────────────────────────────────────
  {
    id: "renderer",
    label: "Renderer",
    kind: "choice",
    group: "chart",
    options: choices(chartRendererOptions),
    default: "svg",
    prop: null,
  },
  {
    id: "center",
    label: "The middle",
    kind: "choice",
    group: "chart",
    options: pick(["none", "readout", "value", "render"], centerLabels),
    default: "readout",
    prop: null,
  },
  {
    id: "legend",
    label: "Legend",
    kind: "toggle",
    group: "chart",
    default: true,
    prop: null,
  },
  {
    id: "popup",
    label: "Popup card",
    kind: "toggle",
    group: "chart",
    default: true,
    prop: null,
  },
  {
    id: "hover",
    label: "Let the pointer be answered",
    kind: "toggle",
    group: "chart",
    default: true,
    prop: null,
  },
  {
    id: "loading",
    label: "Ask for the loader",
    kind: "toggle",
    group: "chart",
    default: false,
    prop: "loading",
    set: rootSet,
  },
  {
    id: "loaderType",
    label: "Which loader",
    kind: "choice",
    group: "chart",
    options: LOADER_TYPES,
    default: "spinner",
    docDefault: "skeleton",
    prop: "loaderType",
    set: rootSet,
    when: (state) => loadingOf(state),
  },
  {
    id: "hoverDim",
    label: "How faint the others go",
    kind: "choice",
    group: "chart",
    options: pick(["kit", "faint", "gone"], dimLabels),
    default: "kit",
    prop: null,
  },
  {
    id: "height",
    label: "Height",
    kind: "number",
    group: "chart",
    default: 460,
    min: 240,
    max: 640,
    step: 20,
    docDefault: 400,
    prop: "height",
    set: rootSet,
  },

  // ── Entrance ───────────────────────────────────────────────────────────────
  {
    id: "animate",
    label: "Animate the entrance",
    kind: "toggle",
    group: "motion",
    default: true,
    prop: null,
  },
  {
    id: "animType",
    label: "Kind of entrance",
    kind: "choice",
    group: "motion",
    options: ANIM_TYPES,
    default: "grow",
    prop: null,
    when: (state) => animateOf(state),
  },
  {
    id: "easing",
    label: "Easing",
    kind: "choice",
    group: "motion",
    options: EASINGS,
    default: KIT_UNSET_EASING,
    prop: null,
    when: (state) => animateOf(state),
  },
  {
    id: "duration",
    label: "Duration",
    kind: "number",
    group: "motion",
    default: KIT_DURATION,
    min: 0,
    max: 3000,
    step: 100,
    prop: null,
    when: (state) => animateOf(state),
  },
];

export const NIGHTINGALE_FIELD_IDS: readonly string[] = NIGHTINGALE_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const NIGHTINGALE_LEVER_IDS: readonly string[] = NIGHTINGALE_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/**
 * What the chart is keyed on: everything that changes what the kit draws rather than how it is
 * painted, plus the entrance, so moving a lever replays it instead of leaving a half-grown rose on
 * screen. The colour is in here because the palette is per wedge, and the peak word because the
 * word is painted from the same slice list.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    setIdOf(state),
    isRoseOf(state) ? 1 : 0,
    colourModeOf(state),
    bandSetOf(state),
    peakOnOf(state) ? peakWordOf(state) : "none",
    ticksOnOf(state) ? 1 : 0,
    labelModeOf(state),
    percentOnOf(state) ? 1 : 0,
    num(state, "minPercent"),
    holeOf(state),
    ringOf(state),
    startIdOf(state),
    sweepIdOf(state),
    gapOf(state),
    cornerOf(state),
    centerModeOf(state),
    legendOnOf(state) ? 1 : 0,
    popupOnOf(state) ? 1 : 0,
    hoverOnOf(state) ? 1 : 0,
    loadingOf(state) ? 1 : 0,
    loaderTypeOf(state),
    dimOf(state),
    heightOf(state),
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    nameOf(state),
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

export const nightingaleCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const rowsRef = h.constName("rows");
  const start = startExprOf(state);
  const sweep = sweepExprOf(state);
  const color = colorOf(state);
  const askedLabels = labelsAskedOf(state);
  const bands = BAND_SETS[bandSetOf(state)].bands;
  const centre = centerModeOf(state);

  const rootAttrs = [
    ...h.props({ set: rootSet }),
    `ariaLabel="${CHART_ARIA}"`,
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
    ...(dimOf(state) === "kit"
      ? []
      : [`hoverDim=${dimOf(state) === "faint" ? "0.4" : "0.05"}`]),
  ];

  const seriesAttrs = [
    `data={${rowsRef}}`,
    ...(askedLabels === null ? [] : askedLabels ? ["showLabels"] : ["showLabels={false}"]),
    ...(bands.length > 0 ? [`nightingaleBands={${h.constName("bands")}}`] : []),
    ...(peakOnOf(state) ? [`peakLabel="${peakWordOf(state)}"`] : []),
    ...(color === undefined ? [] : [`color="${color}"`]),
    ...(colourModeOf(state) === "seasonal"
      ? [`colors={${h.constName("colors")}}`]
      : []),
    ...(start === null ? [] : [`startAngle={${start}}`]),
    ...(sweep === null ? [] : [`sweepAngle={${sweep}}`]),
    ...h.props({ set: seriesSet }),
  ];

  const title = h.element(
    "Chart.Title",
    [`title="${CHART_TITLE}"`, `subtitle="${subtitleOf(state)}"`],
    2,
  );
  const rose = h.element("Chart.Pie", seriesAttrs, 2);
  const centreAttrs =
    centre === "value"
      ? [`title="${CENTER_TITLE}"`, `value="${CENTER_VALUE}"`, `subtitle="${CENTER_SUBTITLE}"`]
      : [`title="${CENTER_TITLE}"`, `subtitle="${CENTER_SUBTITLE}"`];
  const centreElement =
    centre === "render"
      ? h.element(
          "Chart.PieCenter",
          [
            'render={({ total }) => <strong>{total.toFixed(1)}</strong>}',
          ],
          2,
        )
      : centre === "none"
        ? null
        : h.element("Chart.PieCenter", centreAttrs, 2);

  const chrome = [
    ...(legendOnOf(state) ? [h.element("Chart.Legend", [], 2)] : []),
    ...(popupOnOf(state) && hoverOnOf(state)
      ? [h.element("Chart.Tooltip", [], 2)]
      : []),
    // Without this element the root never mounts the rect that catches the pointer.
    ...(hoverOnOf(state) ? [h.element("Chart.Hover", [], 2)] : []),
  ];

  const body = h.element(
    rootTag,
    rootAttrs,
    0,
    h.indent(
      [title, rose, centreElement, ...chrome].filter(Boolean).join("\n"),
      2,
    ),
  );

  const decls = [
    h.decl("rows"),
    ...(colourModeOf(state) === "seasonal" ? [h.decl("colors")] : []),
    ...(bands.length > 0 ? [h.decl("bands")] : []),
  ];

  return h.snippet({
    imports: ["Chart"],
    decls,
    body: h.demo(body),
  });
};

// ── The config ───────────────────────────────────────────────────────────────

export const NIGHTINGALE_GROUPS: PlaygroundGroup[] = [
  { id: "petals", title: "The petals", defaultOpen: true },
  { id: "ring", title: "The shape of the ring", defaultOpen: true },
  { id: "chart", title: "Chart chrome" },
  { id: "motion", title: "Entrance" },
];

export const NIGHTINGALE_CONFIG: PlaygroundConfig = {
  groups: NIGHTINGALE_GROUPS,
  fields: NIGHTINGALE_FIELDS,
  data: [
    {
      id: "rows",
      constName: "readings",
      prop: null as string | null,
      label: "The readings the rose is handed",
      note: "the twelve readings the rose is cut from: the wedge angles are equal and the distance from the middle carries the number",
      emit: "source" as const,
      value: (state: PlaygroundState) => rowsOf(state),
      source: (state: PlaygroundState) => rowsLiteral(state),
    },
    {
      id: "colors",
      constName: "colors",
      prop: null as string | null,
      label: "One colour per petal, cycled by position",
      note: "a season against each month, written by hand",
      emit: "source" as const,
      value: () => SEASONAL_COLOURS,
      source: () => coloursLiteral(),
      when: (state: PlaygroundState) => colourModeOf(state) === "seasonal",
    },
    {
      id: "bands",
      constName: "bands",
      prop: null as string | null,
      label: "The group arcs, in wedge indices",
      note: "inclusive, and the ones out of range are the only ones the kit refuses",
      emit: "source" as const,
      value: (state: PlaygroundState) => BAND_SETS[bandSetOf(state)].bands,
      source: (state: PlaygroundState) => bandsLiteral(state),
      when: (state: PlaygroundState) => BAND_SETS[bandSetOf(state)].bands.length > 0,
    },
  ],
};
