import type { PlaygroundState } from "../../shared/playground/schema";
import type {
  SliderOrientation,
  SliderValue,
  SliderVariant,
  TrueColor,
} from "@cjlapao/ui-kit";

/**
 * The numbers behind the Slider playground, and the sentences the stage writes
 * with them.
 *
 * A slider is mostly arithmetic, which makes it the easiest component in the kit
 * to document dishonestly: a caption can say "snaps to the step" while the
 * component actually clamps first, rounds second, and never polices a value you
 * handed it. So every claim the stage makes here is computed from the same rules
 * the component applies — the axis, the guards on it, the seed the preset hands
 * over, and where that seed really lands on the grid — and the stage reads the
 * handles themselves out of the DOM rather than echoing its own state.
 */

export const STAGE_CLASS = "kit-docs-slider-stage";
/** Applied to the slider the stage governs, so tests can find its root. */
export const SLIDER_CLASS = "kit-docs-slider";

export const VALUE_REPORT = "value";
export const HANDLES_REPORT = "handles";
export const FILL_REPORT = "fill";
export const MOVE_REPORT = "move";

/** Where the stage parks the handle(s) when it is holding the value. */
export const PRESETS = {
  untouched: "untouched",
  start: "start",
  middle: "middle",
  end: "end",
} as const;

export const PRESET_LABELS: Record<string, string> = {
  [PRESETS.untouched]: "Nothing passed at all",
  [PRESETS.start]: "At the start",
  [PRESETS.middle]: "Halfway",
  [PRESETS.end]: "At the end",
};

export const DEFAULT_PRESET: string = PRESETS.middle;

/** The two handles of a range slider sit at these fractions of the axis. */
const PAIR_FRACTIONS: Record<string, [number, number]> = {
  [PRESETS.start]: [0, 0],
  [PRESETS.middle]: [0.25, 0.75],
  [PRESETS.end]: [0.5, 1],
};

const SINGLE_FRACTIONS: Record<string, number> = {
  [PRESETS.start]: 0,
  [PRESETS.middle]: 0.5,
  [PRESETS.end]: 1,
};

// ── Readers ─────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "");

/** A hue control holds `""` for *the kit decides*, which is a decision. */
const hue = <T,>(state: PlaygroundState, id: string): T | undefined => {
  const raw = text(state, id);
  return raw === "" ? undefined : (raw as T);
};

const number = (state: PlaygroundState, id: string, fallback: number): number => {
  const raw = state[id];
  const parsed = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const presetOf = (state: PlaygroundState): string =>
  String(state.preset ?? DEFAULT_PRESET);

export const isUncontrolled = (state: PlaygroundState): boolean =>
  presetOf(state) === PRESETS.untouched;

export const rangeOf = (state: PlaygroundState): boolean =>
  state.range === true;

export const minOf = (state: PlaygroundState): number =>
  number(state, "min", 0);

export const maxOf = (state: PlaygroundState): number =>
  number(state, "max", 100);

export const stepOf = (state: PlaygroundState): number =>
  number(state, "step", 1);

export const minStepsOf = (state: PlaygroundState): number =>
  Math.max(0, number(state, "minStepsBetweenHandles", 0));

export const orientationOf = (state: PlaygroundState): SliderOrientation =>
  (text(state, "orientation") || "horizontal") as SliderOrientation;

export const isVertical = (state: PlaygroundState): boolean =>
  orientationOf(state) === "vertical";

export const variantOf = (state: PlaygroundState): SliderVariant =>
  (text(state, "variant") || "solid") as SliderVariant;

export const toneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "tone");

export const invalidOf = (state: PlaygroundState): boolean =>
  state.invalid === true;

export const disabledOf = (state: PlaygroundState): boolean =>
  state.disabled === true;

export const readOnlyOf = (state: PlaygroundState): boolean =>
  state.readOnly === true;

export const minHandleFrozen = (state: PlaygroundState): boolean =>
  rangeOf(state) && state.disabledMinHandle === true;

export const maxHandleFrozen = (state: PlaygroundState): boolean =>
  rangeOf(state) && state.disabledMaxHandle === true;

export const anyHandleFrozen = (state: PlaygroundState): boolean =>
  minHandleFrozen(state) || maxHandleFrozen(state);

export const ariaLabelOf = (state: PlaygroundState): string =>
  text(state, "ariaLabel");

// ── The axis, with the component's own guards on it ─────────────────────────

export interface Axis {
  min: number;
  max: number;
  step: number;
  span: number;
  /** What the guards changed, in the reader's terms — or nothing did. */
  notes: string[];
}

/**
 * The axis the component actually draws with, following its own guards: a bound
 * that is not a number falls back, `max` is held at or above `min`, and a step
 * that is not a positive number is not a step at all.
 */
export const axisOf = (state: PlaygroundState): Axis => {
  const rawMin = minOf(state);
  const rawMax = maxOf(state);
  const rawStep = stepOf(state);
  const notes: string[] = [];

  const min = Number.isFinite(rawMin) ? rawMin : 0;
  if (!Number.isFinite(rawMin)) notes.push("a min that is not a number arrives as 0");

  let max = 100;
  if (Number.isFinite(rawMax)) {
    max = Math.max(min, rawMax);
    if (rawMax < min) {
      notes.push(
        `a max below min is held up to it, so the axis is ${min} to ${max} and has nothing to travel`,
      );
    }
  } else {
    notes.push("a max that is not a number arrives as 100");
  }

  let step = 1;
  if (Number.isFinite(rawStep) && rawStep > 0) step = rawStep;
  else if (rawStep === 0) notes.push("a step of 0 is not a step, so one arrow moves 1");
  else notes.push("a step that is not a positive number is not a step, so one arrow moves 1");

  return { min, max, step, span: max - min, notes };
};

/** The component's `snap`: clamp to the axis, then round onto the grid. */
export const snap = (value: number, axis: Axis): number => {
  const clamped = Math.min(axis.max, Math.max(axis.min, value));
  const stepped =
    axis.min + Math.round((clamped - axis.min) / axis.step) * axis.step;
  return Number(stepped.toFixed(10));
};

/** What the stage asks the component for, before the grid has its say. */
export const askedOf = (state: PlaygroundState): SliderValue | null => {
  const preset = presetOf(state);
  if (preset === PRESETS.untouched) return null;
  const axis = axisOf(state);
  if (rangeOf(state)) {
    const [lo, hi] = PAIR_FRACTIONS[preset] ?? PAIR_FRACTIONS[PRESETS.middle];
    return [axis.min + lo * axis.span, axis.min + hi * axis.span];
  }
  const at = SINGLE_FRACTIONS[preset] ?? SINGLE_FRACTIONS[PRESETS.middle];
  return axis.min + at * axis.span;
};

/**
 * What the page passes. Deliberately *before* the grid has its say: a page that
 * asks for 50 on a grid of 7 really does pass 50, and it is the component that
 * answers 49. Printing the snapped number instead would hide the one thing about
 * a slider a reader most often gets wrong.
 */
export const seedOf = (state: PlaygroundState): SliderValue | undefined =>
  askedOf(state) ?? undefined;

/** Where that value actually lands once the component has clamped and rounded. */
export const landedOf = (state: PlaygroundState): SliderValue | undefined => {
  const asked = askedOf(state);
  if (asked === null) return undefined;
  const axis = axisOf(state);
  return Array.isArray(asked)
    ? [snap(asked[0], axis), snap(asked[1], axis)]
    : snap(asked, axis);
};

/** `formatValue` on the stage: a pair is spoken as a range, not as an array. */
export const formatValue = (value: SliderValue | null | undefined): string => {
  if (value === null || value === undefined) return "nothing";
  return Array.isArray(value)
    ? `${value[0]} to ${value[1]}`
    : String(value);
};

/** How far apart the two handles have to be, in units rather than in steps. */
export const gapOf = (state: PlaygroundState): number =>
  rangeOf(state) ? minStepsOf(state) * axisOf(state).step : 0;

/** The keyboard's jump: one arrow is a step, PageUp and PageDown are ten. */
export const jumpOf = (state: PlaygroundState): number =>
  axisOf(state).step * 10;

// ── The sentences the stage writes ──────────────────────────────────────────

const axisSentence = (state: PlaygroundState): string => {
  const axis = axisOf(state);
  const guards = axis.notes.length
    ? ` — ${axis.notes.join(", and ")}`
    : "";
  return `the axis runs ${axis.min} to ${axis.max} on a grid of ${axis.step}${guards}`;
};

const seedSentence = (state: PlaygroundState): string => {
  const axis = axisOf(state);
  const asked = askedOf(state);
  if (asked === null) {
    return rangeOf(state)
      ? `nothing is passed at all, so the kit seeds the pair with the whole span — ${formatValue(seedOf(state))} — which is the default nobody expects an empty-looking slider to have`
      : `nothing is passed at all, so the kit seeds the handle at the bottom of the axis, ${axis.min}`;
  }
  const landed = landedOf(state);
  const moved = Array.isArray(asked)
    ? asked[0] !== (landed as [number, number])[0] ||
      asked[1] !== (landed as [number, number])[1]
    : asked !== landed;
  return moved
    ? `the page asks for ${formatValue(asked)} and the grid takes it to ${formatValue(landed)}, because a value is clamped into the axis and then rounded onto the step — in that order`
    : `the page asks for ${formatValue(asked)}, which is already on the grid`;
};

const handlesSentence = (state: PlaygroundState): string => {
  if (!rangeOf(state)) {
    const frozen = disabledOf(state) ? " and it is frozen with the whole control" : "";
    return `one handle carries the number${frozen}`;
  }
  const gap = minStepsOf(state);
  const gapClause = gap
    ? `, kept ${gap} ${gap === 1 ? "step" : "steps"} apart wherever a handle is moved — a pair you hand in is not policed, only one the reader drags`
    : ", free to meet but not to cross";
  const frozen = anyHandleFrozen(state)
    ? ` Only the ${minHandleFrozen(state) ? "lower" : "upper"} handle is frozen: it loses its tab stop while the other keeps its own`
    : "";
  return `two handles make the value a pair${gapClause}${frozen}`;
};

const surfaceSentence = (state: PlaygroundState): string => {
  const variant = variantOf(state);
  const tone = toneOf(state) ?? "blue";
  if (invalidOf(state)) {
    return `invalid answers for all three painted parts at once — the run, the rim of the handle and its focus ring all take the error colour, whatever the tone or the treatment says`;
  }
  if (variant === "ghost" || variant === "glass") {
    return `${variant} keeps the run and the focus ring on ${tone} but gives the handle a rim of its own — neutral in one and near-white in the other — so a slider in these treatments reads quieter than its tone suggests`;
  }
  return `${variant} paints the run, the handle rim and the focus ring from ${tone}, all three together`;
};

const stateSentence = (state: PlaygroundState): string => {
  if (disabledOf(state)) {
    return "frozen: the root drops to sixty per cent opacity, each handle to fifty on top of that, they leave the tab order and are marked aria-disabled, and neither the pointer nor a key reaches them";
  }
  if (readOnlyOf(state)) {
    return "read-only: the handles stay in the tab order and look exactly as they did — only aria-readonly says they cannot be moved, and a key that would move one is dropped";
  }
  return "live: a pointer on the track takes the nearest handle and parks the keyboard on it, and a key moves the one that has focus";
};

const keyboardSentence = (state: PlaygroundState): string => {
  const axis = axisOf(state);
  return `one arrow key is one step, which is ${axis.step} here, PageUp and PageDown are ten of them — ${jumpOf(state)} — and Home and End go to the bounds; the two axes are interchangeable, because the component reads the key and not the orientation it is drawn in`;
};

const wordsSentence = (state: PlaygroundState): string => {
  const label = ariaLabelOf(state);
  if (label) {
    return `named “${label}” by the caller, which in range mode flows into the catalog's own phrase — “${label} min” beside “${label} max” in English, “${label}: Mindestwert” in German — rather than having English glue bolted onto it`;
  }
  return rangeOf(state)
    ? "unnamed, so each handle answers to the catalog on its own — “Minimum” and “Maximum”, translated, with no number appended to one and left off the other"
    : "unnamed, so the handle answers to the catalog’s own word for this control";
};

/** The paragraph under the slider, in the order a reader meets the parts. */
export const sliderCaption = (state: PlaygroundState): string => {
  const parts = [
    rangeOf(state)
      ? `range makes the value a pair — the handles end up at ${formatValue(landedOf(state))} — and onChange carries the pair, never one end of it`
      : `a single handle, so the value is one number and onChange carries that number`,
    axisSentence(state),
    seedSentence(state),
    handlesSentence(state),
    surfaceSentence(state),
    stateSentence(state),
    keyboardSentence(state),
    `to a reader the handle${rangeOf(state) ? "s are" : " is"} a real role="slider" ${wordsSentence(state)}`,
  ];
  return parts.map((part) => `${part}.`).join(" ");
};
