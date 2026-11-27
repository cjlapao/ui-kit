import type { PlaygroundOption, PlaygroundState } from "../../shared/playground/schema";

/**
 * The material the Input specimen is built from.
 *
 * A field is mostly native plumbing plus six surfaces and twenty-one hues, so the
 * lists here are the *choices* a reader can actually make, and the readers are the
 * one place that turns playground state into the props the specimen mounts and the
 * snippet prints. Nothing here restates the kit’s English: the only kit-owned string
 * on this control is `kit.input.trailingAction`, and it lives in the catalogs.
 */

/** The text the field opens with, printed as `defaultValue` and mounted as such. */
export const DEFAULT_TEXT = "kelp@harbour.test";

/** The hint that shows through an empty field, so the two are never confused. */
export const DEFAULT_PLACEHOLDER = "Start typing…";

/** What the specimen says when the reader has not typed anything yet. */
export const UNTYPED = "nothing yet — the field still holds what it was given";

export const READOUT_TYPED = "typed";
export const READOUT_ACTION = "action";
export const STAGE_CLASS = "kit-docs-input-stage";

/** Native types the playground offers. The browser owns what each one does. */
export const TYPE_OPTIONS: PlaygroundOption[] = [
  { value: "text", label: "Text" },
  { value: "email", label: "Email" },
  { value: "password", label: "Password" },
  { value: "number", label: "Number" },
  { value: "search", label: "Search" },
  { value: "tel", label: "Tel" },
  { value: "url", label: "Url" },
];

/** The six field surfaces, named for what they do rather than what they are called. */
export const VARIANT_OPTIONS: PlaygroundOption[] = [
  { value: "flat", label: "Flat — a bordered box on the page" },
  { value: "elevated", label: "Elevated — the same box with a shadow" },
  { value: "ghost", label: "Ghost — a wash, no border at rest" },
  { value: "underline", label: "Underline — a rule, no box at all" },
  { value: "glass", label: "Glass — a sheer, blurred substrate" },
  { value: "gradient", label: "Gradient — a box with a glowing emitter" },
];

/** How loud the gradient’s emitter is. Only the gradient variant has one. */
export const GLOW_OPTIONS: PlaygroundOption[] = [
  { value: "subtle", label: "Subtle" },
  { value: "soft", label: "Soft" },
  { value: "medium", label: "Medium" },
  { value: "strong", label: "Strong" },
];

export const STATUS_OPTIONS: PlaygroundOption[] = [
  { value: "none", label: "No status" },
  { value: "error", label: "Error — a rose border and ring" },
  { value: "success", label: "Success — an emerald border and ring" },
];

/** Icon names that exist in the kit’s registry, so the specimen can draw them. */
export const LEADING_ICON_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "No leading icon" },
  { value: "Search", label: "Search" },
  { value: "User", label: "User" },
  { value: "Key", label: "Key" },
  { value: "Calendar", label: "Calendar" },
  { value: "Send", label: "Send" },
];

export const TRAILING_ICON_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "No trailing icon" },
  { value: "EyeOpen", label: "EyeOpen" },
  { value: "EyeClosed", label: "EyeClosed" },
  { value: "Check", label: "Check" },
  { value: "Close", label: "Close" },
  { value: "Notification", label: "Notification" },
];

export const MAX_LENGTH_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "Any length" },
  { value: "24", label: "24 characters" },
  { value: "120", label: "120 characters" },
];

export const LINE_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "One line" },
  { value: "2", label: "Two lines — a floor, not a textarea" },
];

/** The placeholder that reminds the reader what the kit itself would say. */
export const TRAILING_LABEL_PLACEHOLDER = "Input action";
export const GRADIENT_FROM_PLACEHOLDER = "var(--color-blue-600)";
export const GRADIENT_TO_PLACEHOLDER = "var(--color-blue-400)";

const text = (state: PlaygroundState, key: string): string => {
  const value = state[key];
  return typeof value === "string" ? value.trim() : "";
};

const flag = (state: PlaygroundState, key: string): boolean => state[key] === true;

export const textOf = (state: PlaygroundState, key: string): string | undefined => {
  const value = text(state, key);
  return value === "" ? undefined : value;
};

export const defaultValueOf = (state: PlaygroundState): string | undefined => {
  const value = text(state, "defaultValue");
  return value === "" ? undefined : value;
};

export const typeOf = (state: PlaygroundState): string =>
  text(state, "type") || "text";

export const sizeOf = (state: PlaygroundState): string =>
  text(state, "size") || "md";

export const variantOf = (state: PlaygroundState): string =>
  text(state, "variant") || "flat";

export const toneOf = (state: PlaygroundState): string | undefined => {
  const value = text(state, "tone");
  return value === "" || value === "blue" ? undefined : value;
};

export const fillToneOf = (state: PlaygroundState): string | undefined => {
  const value = text(state, "fillTone");
  return value === "" || value === "none" ? undefined : value;
};

export const statusOf = (state: PlaygroundState): string | undefined => {
  const value = text(state, "validationStatus");
  return value === "" || value === "none" ? undefined : value;
};

export const glowOf = (state: PlaygroundState): string | undefined =>
  isGradient(state) ? text(state, "glowIntensity") || undefined : undefined;

export const leadingIconOf = (state: PlaygroundState): string | undefined =>
  text(state, "leadingIcon") || undefined;

export const trailingIconOf = (state: PlaygroundState): string | undefined =>
  text(state, "trailingIcon") || undefined;

/** The trailing icon is only a button when the reader gave it something to do. */
export const hasTrailingAction = (state: PlaygroundState): boolean =>
  trailingIconOf(state) !== undefined && flag(state, "trailingClickable");

export const trailingLabelOf = (state: PlaygroundState): string | undefined =>
  hasTrailingAction(state) ? text(state, "trailingIconLabel") || undefined : undefined;

export const linesOf = (state: PlaygroundState): 1 | 2 | undefined => {
  const value = Number(text(state, "lines"));
  return value === 2 ? 2 : undefined;
};

export const maxLengthOf = (state: PlaygroundState): number | undefined => {
  const value = Number(text(state, "maxLength"));
  return Number.isFinite(value) && value > 0 ? value : undefined;
};

export const isGradient = (state: PlaygroundState): boolean =>
  variantOf(state) === "gradient";

export const isDisabled = (state: PlaygroundState): boolean => flag(state, "disabled");
export const isReadOnly = (state: PlaygroundState): boolean => flag(state, "readOnly");
export const isRequired = (state: PlaygroundState): boolean => flag(state, "required");
export const isUnstyled = (state: PlaygroundState): boolean => flag(state, "unstyled");
export const isFullHeight = (state: PlaygroundState): boolean =>
  flag(state, "fullHeight");
export const isInRow = (state: PlaygroundState): boolean => flag(state, "inFieldRow");
export const isPassword = (state: PlaygroundState): boolean => typeOf(state) === "password";

/** What the field holds before the reader touches it, for the caption. */
export const seedOf = (state: PlaygroundState): string => text(state, "defaultValue");

/** The words the specimen reports for a press of the trailing action. */
export const actionWord = (state: PlaygroundState): string =>
  trailingLabelOf(state) ?? `${trailingIconOf(state) ?? "trailing"} pressed`;

/** The specimen is a new field whenever its own identity changes. */
export const resetKeyOf = (state: PlaygroundState): string =>
  [
    seedOf(state),
    typeOf(state),
    text(state, "lines"),
    text(state, "unstyled"),
    text(state, "inFieldRow"),
    text(state, "variant"),
  ].join("|");

/** One clause naming the hue pair, so a split field reads as a split field. */
export const describeHues = (state: PlaygroundState): string => {
  const tone = toneOf(state);
  const fill = fillToneOf(state);
  if (tone && fill && tone !== fill) {
    return `wears ${tone} wherever focus goes and keeps its fill in ${fill}`;
  }
  if (fill) return `keeps its fill in ${fill}`;
  if (tone) return `is a ${tone} field`;
  return "is a blue field, as the kit draws one by default";
};
