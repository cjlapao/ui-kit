/**
 * The Metric Bar playground's declarative layer: one list of knobs that
 * produces the controls column, the stage's state and the Code view.
 *
 * The knobs are the component's own props plus the handful of `Progress` props
 * that survive the `{...rest}` spread — which is the interesting part of this
 * page, because `MetricBarProps` is `ProgressProps` minus six names, so the
 * reader has to be told which of the two the control below them belongs to.
 */
import type {
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundCodeContext,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  controlSizeOptions,
  progressCornerOptions,
  progressMotionDirectionOptions,
  progressMotionOptions,
  progressMotionSpeedOptions,
  trueColorOptions,
} from "../../shared/options";
import { APP_COPY } from "./metricBarFixture";

/* --------------------------------------------------------------- predicates */

const valueOf = (state: PlaygroundState, id: string, fallback: string): string =>
  typeof state[id] === "string" && state[id].length > 0 ? (state[id] as string) : fallback;

const captionOnOf = (state: PlaygroundState): boolean => state.captionOn !== false;
const freeReadingOf = (state: PlaygroundState): boolean =>
  valueOf(state, "readingMode", "derived") === "free";
const tintedOf = (state: PlaygroundState): boolean =>
  valueOf(state, "tintVia", "tone") !== "neither";

/**
 * What the bar ends up animating, once `motion` and the deprecated
 * `showShimmer` are reconciled: `Progress` resolves
 * `motion ?? (showShimmer ? "shimmer" : "none")`, so asking for nothing at all
 * is not the same as asking for `none`.
 */
export const effectiveMotionOf = (state: PlaygroundState): string => {
  const motion = valueOf(state, "motion", "unset");
  if (motion !== "unset") return motion;
  return valueOf(state, "legacyShimmer", "unset") === "off" ? "none" : "shimmer";
};

const SHIMMERY = ["shimmer", "shimmer-pulse", "stripes-shimmer"];
const STRIPED = ["stripes", "stripes-shimmer"];

/** Whether the duration and direction custom properties have anything to drive. */
export const animatedOf = (state: PlaygroundState): boolean => {
  if (state.indeterminate === true) return true;
  const motion = effectiveMotionOf(state);
  return SHIMMERY.includes(motion) || STRIPED.includes(motion);
};

/* ------------------------------------------------------------------ groups */

export const GROUPS: PlaygroundGroup[] = [
  { id: "content", title: "Caption and reading", defaultOpen: true },
  { id: "bar", title: "The bar", defaultOpen: true },
  { id: "tint", title: "Colour", defaultOpen: true },
  { id: "motion", title: "Motion", defaultOpen: false },
  { id: "spread", title: "Straight through to Progress", defaultOpen: false },
];

/* ------------------------------------------------------------------ fields */

/** The shared lists are `MultiToggleOption[]`; the schema wants both members. */
const opts = (list: readonly { label: string; value: string }[]): PlaygroundOption[] =>
  list.map((option) => ({ label: option.label, value: option.value }));

const MOTION_OPTIONS: PlaygroundOption[] = [
  { label: "Ask for nothing", value: "unset" },
  ...opts(progressMotionOptions),
];

const LEGACY_OPTIONS: PlaygroundOption[] = [
  { label: "Ask for nothing", value: "unset" },
  { label: "Shimmer on", value: "on" },
  { label: "Shimmer off", value: "off" },
];

const TINT_VIA_OPTIONS: PlaygroundOption[] = [
  { label: "Through tone", value: "tone" },
  { label: "Through color", value: "color" },
  { label: "Neither", value: "neither" },
];

const READING_OPTIONS: PlaygroundOption[] = [
  { label: "Derived from the fill", value: "derived" },
  { label: "Typed by hand", value: "free" },
  { label: "No reading", value: "none" },
];

export const FIELDS: PlaygroundField[] = [
  /* -- caption and reading -------------------------------------------------- */
  {
    kind: "toggle",
    id: "captionOn",
    label: "Caption",
    group: "content",
    default: true,
    prop: null,
    emit: (value, _state, h) =>
      value === false ? "label={undefined}" : `label=${h.lit(valueOf(_state, "caption", APP_COPY.label))}`,
  },
  {
    kind: "text",
    id: "caption",
    label: "Caption text",
    group: "content",
    default: APP_COPY.label,
    prop: "label",
    alwaysEmit: true,
    when: captionOnOf,
  },
  {
    kind: "choice",
    id: "readingMode",
    label: "Reading",
    group: "content",
    default: "derived",
    options: READING_OPTIONS,
    control: "segments",
    prop: null,
    emit: (_value, state, h) => {
      const mode = valueOf(state, "readingMode", "derived");
      if (mode === "none") return null;
      const text =
        mode === "free"
          ? valueOf(state, "reading", APP_COPY.freeForm)
          : APP_COPY.derived(numberOf(state));
      return `value=${h.lit(text)}`;
    },
  },
  {
    kind: "text",
    id: "reading",
    label: "Reading text",
    group: "content",
    default: APP_COPY.freeForm,
    prop: "value",
    alwaysEmit: true,
    when: freeReadingOf,
  },

  /* -- the bar -------------------------------------------------------------- */
  {
    kind: "number",
    id: "percentage",
    label: "Fill (0 to 100)",
    group: "bar",
    default: 62,
    min: 0,
    max: 100,
    step: 1,
    prop: "percentage",
    alwaysEmit: true,
  },
  {
    kind: "number",
    id: "min",
    label: "Range floor",
    group: "bar",
    default: 0,
    step: 1,
    prop: "min",
  },
  {
    kind: "number",
    id: "max",
    label: "Range ceiling",
    group: "bar",
    default: 100,
    step: 1,
    prop: "max",
  },
  {
    kind: "toggle",
    id: "indeterminate",
    label: "Extent unknown",
    group: "bar",
    default: false,
    prop: "indeterminate",
  },
  {
    kind: "choice",
    id: "size",
    label: "Thickness",
    group: "bar",
    default: "sm",
    options: opts(controlSizeOptions),
    prop: "size",
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corners",
    group: "bar",
    default: "full",
    options: opts(progressCornerOptions),
    control: "segments",
    prop: "corner",
  },

  /* -- colour --------------------------------------------------------------- */
  {
    kind: "choice",
    id: "tintVia",
    label: "Colour prop",
    group: "tint",
    default: "tone",
    options: TINT_VIA_OPTIONS,
    control: "segments",
    prop: null,
    emit: (_value, state, h) => {
      const via = valueOf(state, "tintVia", "tone");
      if (via === "neither") return null;
      const tint = valueOf(state, "tint", "blue");
      return `${via}=${h.lit(tint)}`;
    },
  },
  {
    kind: "choice",
    id: "tint",
    label: "Colour",
    group: "tint",
    default: "blue",
    options: opts(trueColorOptions),
    control: "select",
    prop: null,
    when: tintedOf,
    emit: () => null,
  },

  /* -- motion --------------------------------------------------------------- */
  {
    kind: "choice",
    id: "motion",
    label: "Motion",
    group: "motion",
    default: "unset",
    options: MOTION_OPTIONS,
    control: "select",
    prop: null,
    emit: (_value, state, h) => {
      const motion = valueOf(state, "motion", "unset");
      return motion === "unset" ? null : `motion=${h.lit(motion)}`;
    },
  },
  {
    kind: "choice",
    id: "legacyShimmer",
    label: "Deprecated shimmer flag",
    group: "motion",
    default: "unset",
    options: LEGACY_OPTIONS,
    control: "segments",
    prop: null,
    emit: (_value, state) => {
      const legacy = valueOf(state, "legacyShimmer", "unset");
      if (legacy === "unset") return null;
      return `showShimmer={${legacy === "on" ? "true" : "false"}}`;
    },
  },
  {
    kind: "choice",
    id: "motionSpeed",
    label: "Sweep pace",
    group: "motion",
    default: "normal",
    options: opts(progressMotionSpeedOptions),
    control: "segments",
    prop: "motionSpeed",
    when: animatedOf,
  },
  {
    kind: "choice",
    id: "motionDirection",
    label: "Sweep direction",
    group: "motion",
    default: "forward",
    options: opts(progressMotionDirectionOptions),
    control: "segments",
    prop: "motionDirection",
    when: animatedOf,
  },

  /* -- straight through ----------------------------------------------------- */
  {
    kind: "text",
    id: "wrapperClassName",
    label: "Row classes",
    group: "spread",
    default: "",
    placeholder: "mx-auto max-w-sm",
    prop: "className",
  },
  {
    kind: "text",
    id: "barClassName",
    label: "Fill classes",
    group: "spread",
    default: "",
    placeholder: "bg-linear-to-r …",
    prop: "barClassName",
  },
  {
    kind: "text",
    id: "labelClassName",
    label: "Caption classes",
    group: "spread",
    default: "",
    placeholder: "text-white",
    prop: "labelClassName",
  },
  {
    kind: "text",
    id: "valueClassName",
    label: "Reading classes",
    group: "spread",
    default: "",
    placeholder: "text-white/70",
    prop: "valueClassName",
  },
];

/** The reading the derived option prints, for the state as it stands. */
function numberOf(state: PlaygroundState): number {
  return typeof state.percentage === "number" ? state.percentage : 62;
}

/* ------------------------------------------------------------------ config */

export const METRIC_BAR_CONFIG: PlaygroundConfig = {
  groups: GROUPS,
  fields: FIELDS,
};

/** The props the stage mounts — and the test reads its expectations from. */
export function metricBarPropsOf(
  state: PlaygroundState,
): Record<string, unknown> {
  const props: Record<string, unknown> = {
    label: captionOnOf(state) ? valueOf(state, "caption", APP_COPY.label) : undefined,
    percentage: numberOf(state),
    size: valueOf(state, "size", "sm"),
    corner: valueOf(state, "corner", "full"),
  };
  const mode = valueOf(state, "readingMode", "derived");
  if (mode === "free") props.value = valueOf(state, "reading", APP_COPY.freeForm);
  if (mode === "derived") props.value = APP_COPY.derived(numberOf(state));

  const via = valueOf(state, "tintVia", "tone");
  const tint = valueOf(state, "tint", "blue");
  if (via === "tone") props.tone = tint;
  if (via === "color") props.color = tint;

  if (state.indeterminate === true) props.indeterminate = true;
  const min = state.min;
  const max = state.max;
  if (typeof min === "number" && min !== 0) props.min = min;
  if (typeof max === "number" && max !== 100) props.max = max;

  const motion = valueOf(state, "motion", "unset");
  if (motion !== "unset") props.motion = motion;
  const legacy = valueOf(state, "legacyShimmer", "unset");
  if (legacy !== "unset") props.showShimmer = legacy === "on";
  if (animatedOf(state)) {
    props.motionSpeed = valueOf(state, "motionSpeed", "normal");
    props.motionDirection = valueOf(state, "motionDirection", "forward");
  }
  for (const [key, id] of [
    ["className", "wrapperClassName"],
    ["barClassName", "barClassName"],
    ["labelClassName", "labelClassName"],
    ["valueClassName", "valueClassName"],
  ] as const) {
    const text = state[id];
    if (typeof text === "string" && text.trim().length > 0) props[key] = text;
  }
  return props;
}

/**
 * The Code view: the one element the stage is showing. Emission is left to the
 * engine's own `props()` so the snippet follows the same rules as every other
 * page — a value still sitting on its documented default is not printed, a
 * hidden control prints nothing, and the custom emitters above are the only
 * places where a line is written by hand.
 */
export function metricBarCode({ h }: PlaygroundCodeContext): string {
  return h.snippet({
    imports: ["MetricBar"],
    body: h.demo(h.element("MetricBar", h.props(), 0)),
  });
}

/** The line under the controls column: what the current shape is telling you. */
export function hintFor(state: PlaygroundState): string {
  if (state.indeterminate === true) {
    return "The extent is unknown, so the bar publishes no figure at all: no aria-valuenow, no aria-valuetext. That absence is the announcement. The fill knob stops mattering, and a reading that was asked for shows the ellipsis Progress owns.";
  }
  if (!captionOnOf(state)) {
    return "No caption means no header row, so the bar is announced as just a progress bar, the reading goes with it, and className lands on the track instead of on a wrapper.";
  }
  if (valueOf(state, "readingMode", "derived") === "none") {
    return "No reading was asked for, so there is no value cell: the computed percentage never appears on screen, though the bar still announces it through aria-valuetext.";
  }
  if (valueOf(state, "tintVia", "tone") === "neither") {
    return "Neither colour prop is supplied, so the wrapper's own fallback paints the bar blue. tone and color are the same lever; tone answers first when both are set.";
  }
  if (effectiveMotionOf(state) === "none") {
    return "Nothing animates. That took an ask: the default is not no motion, it is shimmer, because Progress resolves an unsupplied motion from the deprecated showShimmer, which defaults to true.";
  }
  if (animatedOf(state)) {
    return "The sweep pace and direction land on two custom properties rather than on an inline animation, which is the only reason a reduced-motion setting can still overrule them.";
  }
  return "The report under the row is read out of the rendered document, not from the knobs. The reading on the right is display text; the fill comes from the fill knob, and the two are allowed to disagree.";
}
