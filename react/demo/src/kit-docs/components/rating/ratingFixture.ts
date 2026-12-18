import type {
  ControlSize,
  Orientation,
  TrueColor,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The values the stage and the Code view share, plus the sentences the stage
 * writes under the stars. Everything a reader is told about this component is
 * derived here from the same state the controls edit, so a caption and a line of
 * printed source can never disagree — and neither one is free to invent a
 * behaviour the kit does not have.
 */

export const STAGE_CLASS = "kit-docs-rating-stage";
export const GROUP_CLASS = "kit-docs-rating-group";
export const SECOND_GROUP_CLASS = "kit-docs-rating-group-second";

export const NAME_REPORT = "name";
export const PICKED_REPORT = "picked";
export const COUNT_REPORT = "count";

/** What `stars` is clamped to inside the component. */
export const MIN_STARS = 1;
export const MAX_STARS = 15;

/** The icons the two icon controls offer — all real registry names. */
export const ICON_NAMES = [
  "Star",
  "ThumbsUp",
  "Verified",
  "Sun",
  "Shield",
  "Target",
] as const;

export const PRESETS = {
  none: "none",
  part: "part",
  all: "all",
} as const;

export const PRESET_LABELS: Record<string, string> = {
  none: "Nothing picked yet",
  part: "Halfway",
  all: "All of them",
};

export const DEFAULT_PRESET: string = PRESETS.part;

/** The component's own clamp, so a report describes what is really drawn. */
export const drawnStars = (state: PlaygroundState): number => {
  const raw = Number(state.stars);
  const finite = Number.isFinite(raw) ? raw : 5;
  return Math.min(MAX_STARS, Math.max(MIN_STARS, Math.floor(finite)));
};

/** How the component rounds a value it is handed. */
export const clampValue = (
  value: number,
  starCount: number,
  allowHalf: boolean,
): number => {
  const safe = Number.isFinite(value) ? value : 0;
  const clamped = Math.min(starCount, Math.max(0, safe));
  return allowHalf ? clamped : Math.floor(clamped);
};

/**
 * The rating the stage opens with. A half step is only ever seeded when halves
 * are allowed, because the component would floor it and the readout would then
 * disagree with the stars.
 */
export const ratingOf = (state: PlaygroundState): number => {
  const starCount = drawnStars(state);
  const half = allowHalfOf(state);
  const preset = String(state.preset ?? DEFAULT_PRESET);
  if (preset === PRESETS.none) return 0;
  if (preset === PRESETS.all) return starCount;
  const halfStep = half && starCount >= 2 ? 0.5 : 0;
  return clampValue(
    Math.max(1, Math.floor(starCount / 2)) + halfStep,
    starCount,
    half,
  );
};

/** `2.5` reads as `2.5` and `2` reads as `2`, never as `2.0`. */
export const formatValue = (value: number): string =>
  value % 1 === 0 ? String(value) : value.toFixed(1);

// ── Readers ───────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "");

/** A hue control holds `""` for *the kit decides*, which is a decision. */
const hue = <T,>(state: PlaygroundState, id: string): T | undefined => {
  const raw = text(state, id);
  return raw === "" ? undefined : (raw as T);
};

export const presetOf = (state: PlaygroundState): string =>
  String(state.preset ?? DEFAULT_PRESET);

export const starsOf = (state: PlaygroundState): number => drawnStars(state);

export const allowHalfOf = (state: PlaygroundState): boolean =>
  state.allowHalf === true;

export const sizeOf = (state: PlaygroundState): ControlSize =>
  String(state.size ?? "md") as ControlSize;

export const orientationOf = (state: PlaygroundState): Orientation =>
  String(state.orientation ?? "horizontal") as Orientation;

export const isVertical = (state: PlaygroundState): boolean =>
  orientationOf(state) === "vertical";

export const toneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "tone");

export const onIconOf = (state: PlaygroundState): string =>
  String(state.onIcon ?? "Star");

export const offIconOf = (state: PlaygroundState): string =>
  String(state.offIcon ?? "Star");

export const invalidOf = (state: PlaygroundState): boolean =>
  state.invalid === true;

export const disabledOf = (state: PlaygroundState): boolean =>
  state.disabled === true;

export const readOnlyOf = (state: PlaygroundState): boolean =>
  state.readOnly === true;

export const isPicky = (state: PlaygroundState): boolean =>
  !disabledOf(state) && !readOnlyOf(state);

export const nameOf = (state: PlaygroundState): string => text(state, "fieldName");

export const ariaLabelOf = (state: PlaygroundState): string =>
  text(state, "ariaLabel");

/** Stage-only: the second rating borrowing the first one's name. */
export const sharesName = (state: PlaygroundState): boolean =>
  state.sameName === true && nameOf(state) !== "";

/** How many radios the component draws, which is what the keyboard walks. */
export const radioCount = (state: PlaygroundState): number =>
  drawnStars(state) * (allowHalfOf(state) ? 2 : 1);

/**
 * The English form of the catalog's plural message. The stage quotes the real
 * `aria-label` out of the DOM instead; this is the fallback when nothing is
 * checked, where there is no radio to read.
 */
export const valueLabel = (value: number): string =>
  `${formatValue(value)} ${value === 1 ? "star" : "stars"}`;

// ── Sentences the stage writes ────────────────────────────────────────────────

/** What the radios answer to, in the reader's own terms. */
export const nameSentence = (state: PlaygroundState): string => {
  const name = nameOf(state);
  if (!name) {
    return "no name was given, so the kit generates one and two ratings on a page stay two groups";
  }
  if (sharesName(state)) {
    return `both ratings answer to ${name}, which is one radio group to the browser — the arrow keys walk the stars of both as a single row`;
  }
  return `the radios share the name ${name}, which is what lets the browser's own radio-group keys work`;
};

/** The readout that answers "what is picked?", read off the checked radio. */
export const pickedSentence = (
  state: PlaygroundState,
  value: number,
): string => {
  const stars = drawnStars(state);
  if (value === 0) {
    return `no radio is checked, so nothing is picked — ${stars} ${
      stars === 1 ? "star" : "stars"
    } on offer`;
  }
  return `the checked radio carries ${formatValue(
    value,
  )}, and its accessible name is the catalog’s plural of that number, which is what a reader is told`;
};

/** Radios per star, which is the whole half-star story. */
export const countSentence = (state: PlaygroundState): string => {
  const radios = radioCount(state);
  return allowHalfOf(state)
    ? `${radios} radios, two per star, each half anchored to its own side of the glyph so a half star is a true half of the icon`
    : `${radios} radios, one per star`;
};

/** How the stars are lit, in the reader's terms. */
export const colourSentence = (state: PlaygroundState): string => {
  const tone = toneOf(state);
  const who = invalidOf(state)
    ? "invalid answers for the lit colour and the focus ring alike"
    : `the lit colour and the focus ring both come from ${
        tone ?? "the tone the kit picks, amber"
      }`;
  return `the unlit stars stay the neutral off colour while ${who}`;
};

/** The keyboard account, which is the browser's rather than the kit's. */
export const keyboardSentence = (state: PlaygroundState): string => {
  const parts: string[] = [];
  if (!isPicky(state)) {
    parts.push(
      readOnlyOf(state)
        ? "readOnly marks the inputs disabled and says so with aria-readonly, so the stars leave the tab order and the value is all that is left to announce"
        : "disabled marks the inputs disabled, so they leave the tab order",
    );
    return `${parts.join(", ")} and the group sits at sixty per cent opacity`;
  }
  parts.push(
    "Tab lands on the checked radio and the arrow keys move it, because these are native radios sharing one name rather than a widget pretending to be one",
  );
  parts.push("hover only previews, nothing is committed until a click or Space");
  parts.push(
    "picking the value it already holds is no change at all, so onChange stays quiet and a picked star cannot be cleared from the keyboard",
  );
  return parts.join(", ");
};

export const namingSentence = (state: PlaygroundState): string => {
  const given = ariaLabelOf(state);
  return given
    ? `the group is named ${given}, while each radio keeps the catalog wording for its own value`
    : "the group takes its name from the catalog, kit.rating.label, and each radio is named by the value it carries — two stars, two and a half stars";
};

export function ratingCaption(state: PlaygroundState, value: number): string {
  const stars = drawnStars(state);
  const clauses = [
    `${stars} ${stars === 1 ? "star" : "stars"} at the ${sizeOf(
      state,
    )} rung of the control scale, ${
      isVertical(state) ? "stacked in a column" : "in a row"
    }`,
    countSentence(state),
    colourSentence(state),
    pickedSentence(state, value),
    keyboardSentence(state),
    nameSentence(state),
    namingSentence(state),
  ];
  const asked = Number(state.stars);
  if (Number.isFinite(asked) && (asked < MIN_STARS || asked > MAX_STARS)) {
    clauses.push(
      `stars asked for ${asked}, which the kit clamps into its 1–${MAX_STARS} range before it draws anything`,
    );
  }
  return (
    clauses
      .filter((clause) => clause.length > 0)
      .map((clause) => clause[0].toUpperCase() + clause.slice(1))
      .join(". ") + "."
  );
}
