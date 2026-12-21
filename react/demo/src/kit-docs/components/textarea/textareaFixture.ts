import type { PlaygroundState } from "../../shared/playground/schema";

/* -------------------------------------------------------------------------- *
 * Everything the Textarea stage and its two test files agree on.
 *
 * A Textarea is a native `<textarea>` in a wrapper the kit owns: the label, the
 * help text, the counter and the gradient halo are the kit's, and every other
 * word on screen comes from the caller. The fixture keeps the caller's words in
 * one place so the stage, the snippet and the tests cannot drift apart.
 * -------------------------------------------------------------------------- */

/** What the field starts with, and what an uncontrolled field keeps counting. */
export const DEFAULT_TEXT = "A short intro shown on your profile.";
/** The hard limit the counter measures against. */
export const LIMIT = 200;
/** The label above the field, wired with `htmlFor` against a generated id. */
export const FIELD_LABEL = "Description";
/** Placeholder words. A placeholder is not a label, and the page says so. */
export const PLACEHOLDER = "Tell people about yourself…";

/** Help text per validation state — the colour below it follows the same state. */
export const HELP: Record<"none" | "error" | "success", string> = {
  none: "Markdown is supported.",
  error: "This field is required.",
  success: "Looks good.",
};

/** Marks the stage root, so a test can tell it from the page's own chrome. */
export const STAGE_CLASS = "kit-docs-ta-stage";
/** Marks the Panel the page draws — the box is the page's, not the field's. */
export const PANEL_CLASS = "kit-docs-ta-panel";

/** The three readouts under the field, found by these ids rather than by prose. */
export const COUNTER_REPORT = "counter";
export const DRIFT_REPORT = "drift";
export const DESCRIBED_REPORT = "described";
export const NOTHING_DESCRIBED = "nothing — this field describes nothing";
export const SEND_REPORT = "send";

export const PANEL_OPTIONS = [
  { value: "plain", label: "Plain — no panel around it" },
  { value: "outlined", label: "Outlined panel" },
  { value: "glass", label: "Liquid-glass panel" },
];

export const SPECULAR_OPTIONS = [
  { value: "none", label: "No sheen" },
  { value: "classic", label: "Classic sheen" },
  { value: "halo", label: "Halo sheen" },
];

/** `resize` maps straight onto the CSS property, so the labels are its values. */
export const RESIZE_OPTIONS = [
  { value: "none", label: "none" },
  { value: "vertical", label: "vertical" },
  { value: "horizontal", label: "horizontal" },
  { value: "both", label: "both" },
];

/**
 * Who owns the value decides whether the kit's counter can move. The kit reads
 * `value ?? defaultValue` and memoises it, so a field the page does not control
 * counts the words it started with, however much the reader types.
 */
export const HOLDS_OPTIONS = [
  { value: "page", label: "The page holds the value" },
  { value: "field", label: "The field holds its own value" },
];

/* --------------------------------- readers -------------------------------- */

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const flagOf = (state: PlaygroundState, id: string, fallback: boolean): boolean => {
  const value = state[id];
  return typeof value === "boolean" ? value : fallback;
};

const choiceOf = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

const hueOf = (state: PlaygroundState, id: string): string | undefined => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : undefined;
};

const valueOf = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

/** The words in the field, as the page wrote them. */
export const textOfState = (state: PlaygroundState): string =>
  textOf(state, "text") === "" ? DEFAULT_TEXT : textOf(state, "text");

/** "page" when the page controls the field, "field" when it does not. */
export const holdsOf = (state: PlaygroundState): string =>
  choiceOf(state, "holds", "page");

export const isControlled = (state: PlaygroundState): boolean =>
  holdsOf(state) === "page";

/** The hard limit, or `null` when the page set none — which is also what the
 *  kit's own `maxLength != null` test means for the counter. */
export const limitOf = (state: PlaygroundState): number | null => {
  const value = state.limit;
  if (typeof value !== "string" || value === "none") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const showsCount = (state: PlaygroundState): boolean =>
  flagOf(state, "showCount", true);

/** The kit draws a counter only when the will and the limit are both there. */
export const counterVisible = (state: PlaygroundState): boolean =>
  showsCount(state) && limitOf(state) !== null;

export const labelOf = (state: PlaygroundState): string => textOf(state, "label");

export const helpTextOf = (state: PlaygroundState): string =>
  textOf(state, "helpText");

export const placeholderOf = (state: PlaygroundState): string =>
  textOf(state, "placeholder");

export const variantOf = (state: PlaygroundState): string =>
  choiceOf(state, "variant", "elevated");

export const isGradient = (state: PlaygroundState): boolean =>
  variantOf(state) === "gradient";

export const isUnderline = (state: PlaygroundState): boolean =>
  variantOf(state) === "underline";

export const isGhost = (state: PlaygroundState): boolean => variantOf(state) === "ghost";

export const sizeOf = (state: PlaygroundState): string => choiceOf(state, "size", "md");

/** `undefined` means the caller said nothing, which is not the same as "blue". */
export const toneOf = (state: PlaygroundState): string | undefined =>
  hueOf(state, "tone");

export const fillToneOf = (state: PlaygroundState): string | undefined =>
  hueOf(state, "fillTone");

export const resizeOf = (state: PlaygroundState): string =>
  choiceOf(state, "resize", "vertical");

/* ---- the height it takes, when the field measures itself ---- */

/** The size floor steps aside — the kit writes a measured height instead. */
export const isAutoGrow = (state: PlaygroundState): boolean =>
  flagOf(state, "autoGrow", false);

/** The stepper's row floor. The kit clamps it to 1 on its own; so does this. */
export const minRowsOf = (state: PlaygroundState): number =>
  Math.max(1, Math.floor(valueOf(state, "minRows", 1)));

/** The stepper's row ceiling. `0` — the `KeyValueArrayField` idiom — is uncapped. */
export const maxRowsOf = (state: PlaygroundState): number =>
  Math.max(0, Math.floor(valueOf(state, "maxRows", 8)));

export const statusOf = (state: PlaygroundState): string =>
  choiceOf(state, "validationStatus", "none");

export const glowIntensityOf = (state: PlaygroundState): string =>
  choiceOf(state, "glowIntensity", "subtle");

export const gradientFromOf = (state: PlaygroundState): string =>
  textOf(state, "gradientFrom");

export const gradientToOf = (state: PlaygroundState): string => textOf(state, "gradientTo");

export const isDisabled = (state: PlaygroundState): boolean =>
  flagOf(state, "disabled", false);

export const isReadOnly = (state: PlaygroundState): boolean =>
  flagOf(state, "readOnly", false);

/** Whether the page handed the field a send — the whole meaning of the
 *  toggle: with a callback, plain Enter is the page's send button. */
export const isSendArmed = (state: PlaygroundState): boolean =>
  flagOf(state, "onSend", false);

/** What the last plain Enter left in the page's ear — or nothing yet. The
 *  kit never clears the field and never invents a conversation, so the
 *  stage's whole send story is this one sentence. */
export const sendReadout = (state: PlaygroundState, heard: string | null): string =>
  !isSendArmed(state)
    ? "no send armed — plain Enter only ever makes a newline"
    : heard === null
      ? "nothing sent yet — a blank field answers Enter with nothing"
      : `last send heard: “${heard}”`;

export const fillsWidth = (state: PlaygroundState): boolean =>
  flagOf(state, "fullWidth", true);

export const panelOf = (state: PlaygroundState): string => choiceOf(state, "panel", "plain");

export const onGlassPanel = (state: PlaygroundState): boolean =>
  panelOf(state) === "glass";

export const specularOf = (state: PlaygroundState): string =>
  choiceOf(state, "specularMode", "classic");

export const glassOpacityOf = (state: PlaygroundState): string =>
  choiceOf(state, "glassOpacity", "frosted");

export const vibrancyOf = (state: PlaygroundState): string =>
  choiceOf(state, "vibrancy", "medium");

/** The counter the kit itself draws, for the page's own arithmetic. */
export const countedLength = (state: PlaygroundState): number =>
  textOfState(state).length;

export const counterText = (state: PlaygroundState): string =>
  `${countedLength(state)}/${limitOf(state) ?? 0}`;

/** Remount only when the seed or who owns it changes, so typing survives a
 *  toggle flip and an uncontrolled field is honestly re-seeded when asked. */
export const resetKeyOf = (state: PlaygroundState): string =>
  `${textOfState(state)}|${holdsOf(state)}`;

/** A hue readout for the caption: named, or the kit's own resting paint. */
export const hueTextOf = (hue: string | undefined, otherwise: string): string =>
  hue === undefined ? otherwise : `“${hue}”`;

/* --------------------------------- readouts -------------------------------- */

/** What the kit's own `value ?? defaultValue` rule puts in the counter, given
 *  what the reader has typed. An uncontrolled field is told nothing, so what it
 *  prints stays the length it was handed. */
export const kitCounterLength = (state: PlaygroundState, typed: string): number =>
  isControlled(state) ? typed.length : textOfState(state).length;

export const counterReadout = (state: PlaygroundState, typed: string): string =>
  counterVisible(state)
    ? `the kit's counter reads ${kitCounterLength(state, typed)}/${String(limitOf(state) ?? 0)}`
    : "the kit draws no counter for this field";

export const driftReadout = (state: PlaygroundState, typed: string): string =>
  isControlled(state)
    ? `the page holds the text — ${String(typed.length)} characters in it, so the counter can move`
    : `the field holds its own text — ${String(typed.length)} characters typed while the counter still says ${String(textOfState(state).length)}/${String(limitOf(state) ?? 0)}`;

export const describedReadout = (state: PlaygroundState): string =>
  helpTextOf(state) === ""
    ? NOTHING_DESCRIBED
    : `announced with the field: “${helpTextOf(state)}”`;
