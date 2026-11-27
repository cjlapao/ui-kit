import type {
  ControlSize,
  GlowIntensity,
  InputVariant,
  PillCorner,
  TrueColor,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The values the stage and the Code view share, plus the sentences the stage
 * writes under the field. Everything a reader is told about this component is
 * derived here from the same state the controls edit, so a caption and a line of
 * printed source can never disagree — and neither one is free to invent a
 * behaviour the kit does not have.
 */

export const STAGE_CLASS = "kit-docs-otp-stage";
export const GROUP_CLASS = "kit-docs-otp-group";

export const SUBMIT_REPORT = "submit";
export const CELLS_REPORT = "cells";
export const DONE_REPORT = "done";

/** What `length` is clamped to inside the component. */
export const MIN_LENGTH = 1;
export const MAX_LENGTH = 20;

/** The characters a stage seeds itself with — digits, so `integerOnly` agrees. */
export const DIGITS = "482913057618394057618394057618";

export const PRESETS = {
  blank: "blank",
  part: "part",
  full: "full",
} as const;

export const PRESET_LABELS: Record<string, string> = {
  blank: "Nothing typed yet",
  part: "Half of it typed",
  full: "Filled in",
};

export const DEFAULT_PRESET: string = PRESETS.part;

/** The component's own clamp, so a report describes what is really drawn. */
export const drawnLength = (state: PlaygroundState): number => {
  const raw = Number(state.length);
  const finite = Number.isFinite(raw) ? raw : 4;
  return Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, Math.floor(finite)));
};

/** The code the stage opens with: a third of the way in, never an empty cell. */
export const codeOf = (state: PlaygroundState): string => {
  const cells = drawnLength(state);
  const full = DIGITS.slice(0, cells);
  const preset = String(state.preset ?? DEFAULT_PRESET);
  // The empty preset has a value of its own: a control whose value were `""`
  // would be indistinguishable from a control nobody has answered.
  if (preset === PRESETS.blank) return "";
  if (preset === PRESETS.full) return full;
  return full.slice(0, Math.max(1, Math.floor(cells / 2)));
};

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

export const lengthOf = (state: PlaygroundState): number => drawnLength(state);

export const maskOf = (state: PlaygroundState): boolean =>
  state.mask === true;

export const integerOnlyOf = (state: PlaygroundState): boolean =>
  state.integerOnly === true;

export const variantOf = (state: PlaygroundState): InputVariant =>
  (String(state.variant ?? "flat") === "gradient"
    ? "gradient"
    : String(state.variant ?? "flat")) as InputVariant;

export const isGradient = (state: PlaygroundState): boolean =>
  variantOf(state) === "gradient";

export const sizeOf = (state: PlaygroundState): ControlSize =>
  String(state.size ?? "md") as ControlSize;

export const cornerOf = (state: PlaygroundState): PillCorner | "auto" =>
  String(state.corner ?? "auto") as PillCorner | "auto";

export const toneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "tone");

export const fillToneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "fillTone");

export const glowOf = (state: PlaygroundState): GlowIntensity =>
  String(state.glowIntensity ?? "subtle") as GlowIntensity;

export const gradientFromOf = (state: PlaygroundState): string | undefined =>
  text(state, "gradientFrom") || undefined;

export const gradientToOf = (state: PlaygroundState): string | undefined =>
  text(state, "gradientTo") || undefined;

export const invalidOf = (state: PlaygroundState): boolean =>
  state.invalid === true;

export const disabledOf = (state: PlaygroundState): boolean =>
  state.disabled === true;

export const readOnlyOf = (state: PlaygroundState): boolean =>
  state.readOnly === true;

export const nameOf = (state: PlaygroundState): string => text(state, "fieldName");

export const ariaLabelOf = (state: PlaygroundState): string =>
  text(state, "ariaLabel");

/** True when the code the stage holds would have fired `onComplete`. */
export const isComplete = (state: PlaygroundState, code: string): boolean =>
  code.length >= drawnLength(state);

// ── Sentences the stage writes ────────────────────────────────────────────────

/** The one character a named cell can post: every cell is `maxLength={1}`. */
export const postedValue = (code: string): string => code.slice(0, 1);

/**
 * What a native submit really posts. `name` reaches the first cell alone, and
 * that cell holds a single character, so the pair a form sends is one character
 * — not the code. The whole code only ever leaves the component through
 * `onChange` or `onComplete`, which is why the stage keeps its own copy of it in
 * the readout. And a named text cell posts its key even when it is empty, unlike
 * a checkbox, which is simply absent.
 */
export const submitString = (state: PlaygroundState, code: string): string => {
  const name = nameOf(state);
  if (!name) {
    return "a submit would post nothing — a cell without a name is not a form field";
  }
  if (code.length === 0) {
    return `a submit would post ${name}= — a text field posts its key even when nothing has been typed`;
  }
  if (code.length === 1) return `a submit would post ${name}=${postedValue(code)}`;
  return `a submit would post ${name}=${postedValue(
    code,
  )} — one character, where the readout holds ${code.length}`;
};

/** The line under the field that answers "did the callback fire?". */
export const doneString = (state: PlaygroundState, code: string): string => {
  const cells = drawnLength(state);
  if (isComplete(state, code)) {
    return `onComplete has fired once, with "${code}"`;
  }
  const filled = code.length;
  return `onComplete has not fired — ${filled} of ${cells} ${
    filled === 1 ? "cell is" : "cells are"
  } filled`;
};

/** How many cells the reader can actually put a character in. */
export const writableCount = (state: PlaygroundState): number =>
  disabledOf(state) || readOnlyOf(state) ? 0 : drawnLength(state);

export const writableSentence = (state: PlaygroundState): string => {
  const cells = drawnLength(state);
  if (disabledOf(state)) {
    return "the cells are natively disabled, so none of them takes the tab key or a keystroke";
  }
  if (readOnlyOf(state)) {
    return "the cells are read-only — a character, a keystroke and a paste are all refused, while the text stays selectable";
  }
  return `${cells} ${cells === 1 ? "cell" : "cells"}, each one a field of its own in the tab order`;
};

/** The name each cell is given, and where it comes from. */
export const namingSentence = (state: PlaygroundState): string => {
  const cells = drawnLength(state);
  const given = ariaLabelOf(state);
  if (given) {
    return `ariaLabel names the group “${given}”, and the catalog hands every cell that name with its position and the total — the wording below is the cell message as the active locale renders it`;
  }
  return `the catalog names the group, and hands every cell that name with its position and the total (${cells} ${
    cells === 1 ? "cell" : "cells"
  } counted in the sentence)`;
};
