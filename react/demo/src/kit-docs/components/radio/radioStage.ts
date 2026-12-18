/**
 * The one source of truth for what the Radio playground stage holds, so the
 * config, the preview and both test files ask the same questions of the same
 * state. Every default here is the component's own destructured default
 * (`RadioGroup.tsx:122-141`, `Radio.tsx:180-204`) — the stage must not invent
 * a second one.
 */
import type { PlaygroundState } from "../../shared/playground/schema";

/** `variant`'s documented default (Radio.tsx:70). */
export const VARIANT_DEFAULT = "flat";
/** `size`'s documented default (Radio.tsx:66,:226-227). */
export const SIZE_DEFAULT = "md";
/** `direction`'s documented default (RadioGroup.tsx:83,:146). */
export const DIRECTION_DEFAULT = "vertical";
/** The `tone ?? color ?? group?.tone ?? "blue"` fallback (Radio.tsx:228). */
export const TONE_DEFAULT = "blue";
/** `validationStatus`'s documented default (RadioGroup.tsx(:106,:141)). */
export const VALIDATION_DEFAULT = "none";

/** The heading the stage starts with — also the group's accessible name (:146,:77). */
export const LABEL_DEFAULT = "Billing cycle";
/** The description the stage offers when the reader turns one on (:79). */
export const DESCRIPTION_EXAMPLE = "How often we invoice you";
/** The validation message that goes with a non-`none` status (:108). */
export const MESSAGE_EXAMPLE = "Pick a billing cycle to continue";

/**
 * The option ladder the stage maps over. Fixed, in this file, because the
 * preview and the printed `const OPTIONS` must be the same array — fixtures
 * are deterministic here, never generated at render.
 */
export const OPTIONS = ["Monthly", "Quarterly", "Annual"] as const;
/** What `Starts selected` seeds, and what a controlled stage opens on. */
export const FIRST_OPTION = OPTIONS[0];

/** The state the scratch `report` field holds when nothing has fired yet. */
export const NONE = "";

/** The stage's own layout — wide enough to show `fullWidth` doing something. */
export const STAGE_CLASS = "flex w-full max-w-md flex-col items-start gap-4";

// ── Reading the state ────────────────────────────────────────────────────────

/** A text field as a string, never `undefined`. */
export const textValue = (state: PlaygroundState, id: string): string => {
  const raw = state[id];
  return typeof raw === "string" ? raw : "";
};

/** A checkbox-style field as a boolean. */
export const flag = (state: PlaygroundState, id: string): boolean =>
  state[id] === true;

/** A heading is only really there when it has characters in it. */
export const hasLabel = (state: PlaygroundState): boolean =>
  textValue(state, "label").trim() !== "";

/** A description is only there when it has characters — and it rides on `aria-describedby` (:79,:203-204). */
export const hasDescription = (state: PlaygroundState): boolean =>
  textValue(state, "description").trim() !== "";

/** An `aria-label` is only worth printing when someone typed one (:146). */
export const hasAriaLabel = (state: PlaygroundState): boolean =>
  textValue(state, "ariaLabel").trim() !== "";

/** The validation row only exists with a message to show (:108,:266). */
export const hasMessage = (state: PlaygroundState): boolean =>
  textValue(state, "validationMessage").trim() !== "";

/** A status other than `none` is what tints the message and sets `aria-invalid` (:140,:212). */
export const hasValidation = (state: PlaygroundState): boolean =>
  textValue(state, "validationStatus") !== VALIDATION_DEFAULT;

/** Which spelling of the colour the reader is using (:77-78,:228). */
export const usesLegacyColor = (state: PlaygroundState): boolean =>
  flag(state, "legacyColor");

/** The accent the tokens are built from (Radio.tsx:228). */
export const toneOf = (state: PlaygroundState): string =>
  textValue(state, "tone") || TONE_DEFAULT;

/**
 * The two state hues. An empty string means "follow the accent" — the props
 * stay unset and the component resolves them itself, so the stage must not
 * print either attribute for it.
 */
export const activeHue = (state: PlaygroundState): string =>
  textValue(state, "activeColor");
export const hoverHue = (state: PlaygroundState): string =>
  textValue(state, "hoverColor");

/** Whether the stage hands `value`/`onValueChange` to the app (:154,:75). */
export const isControlled = (state: PlaygroundState): boolean =>
  flag(state, "controlled");

/** Whether the uncontrolled group is seeded with a selection (:73,:156). */
export const startsSelected = (state: PlaygroundState): boolean =>
  flag(state, "startsSelected");

/** The last value the app saw, which is also the stage's only scratch state. */
export const changeReport = (state: PlaygroundState): string =>
  textValue(state, "report");
