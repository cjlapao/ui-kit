import type { PlaygroundState } from "../../shared/playground/schema";
import type {
  ControlSize,
  GlowIntensity,
  InputVariant,
  InputValidationStatus,
  TrueColor,
} from "@cjlapao/ui-kit";

/**
 * The specimen the Password Input page drives, and the words it writes about it.
 *
 * This component has one behaviour and it is a security one: the mask stays on
 * unless revealing it is safe, and "safe" is decided from three props at once. So
 * the fixture holds no opinion about what the DOM will say — it names the axes and
 * the strings, and the stage reads the truth off the `<input>`'s own `type` and off
 * whether a button was drawn beside it.
 */

export const STAGE_CLASS = "kit-docs-password-input-stage";
/** Handed to `className`, which is the field box, not the `<input>`. */
export const FIELD_CLASS = "kit-docs-field";
/** Handed to `inputClassName`, which is the `<input>` itself. */
export const INPUT_CLASS = "kit-docs-input";

export const SUBMIT_REPORT = "submit";
export const MASK_REPORT = "mask";
export const EYE_REPORT = "eye";
export const CALLER_REPORT = "caller";

/** The secret the stage types in, and the name it submits under. */
export const SEED = "hunter2";
export const DEFAULT_NAME = "password";
export const DEFAULT_LABEL = "Password";

/** What the caller asks the eye to be called — the component overrules it. */
export const CALLER_EYE_LABEL = "Reveal it";

// ── The axes only this component has ────────────────────────────────────────

/** Who holds the reveal flag: the component, or the page beside it. */
export const HOLDERS = {
  eye: "eye",
  page: "page",
} as const;

export const HOLDER_LABELS: Record<string, string> = {
  [HOLDERS.eye]: "The eye flips its own flag",
  [HOLDERS.page]: "The page holds the flag",
};

export const DEFAULT_HOLDER: string = HOLDERS.eye;

/** Leading glyphs that really exist in the kit's icon registry. */
export const LEADING_ICON_OPTIONS = [
  { value: "none", label: "No leading icon" },
  { value: "User", label: "User" },
  { value: "Key", label: "Key" },
  { value: "Shield", label: "Shield" },
];

// ── Readers ─────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "");

/** A hue control holds `""` for *the kit decides*, which is itself a decision. */
const hue = <T,>(state: PlaygroundState, id: string): T | undefined => {
  const raw = text(state, id);
  return raw === "" ? undefined : (raw as T);
};

export const holderOf = (state: PlaygroundState): string =>
  String(state.holder ?? DEFAULT_HOLDER);

/** Whether the page passes `revealed` at all — the component's own test. */
export const isControlled = (state: PlaygroundState): boolean =>
  holderOf(state) === HOLDERS.page;

export const revealedOf = (state: PlaygroundState): boolean =>
  state.revealed === true;

export const revealableOf = (state: PlaygroundState): boolean =>
  state.revealable !== false;

export const passwordOf = (state: PlaygroundState): string =>
  text(state, "password") || SEED;
export const nameOf = (state: PlaygroundState): string => text(state, "name");
export const ariaLabelOf = (state: PlaygroundState): string =>
  text(state, "ariaLabel");
export const placeholderOf = (state: PlaygroundState): string =>
  text(state, "placeholder");
export const eyeLabelOf = (state: PlaygroundState): string =>
  text(state, "eyeLabel");

export const disabledOf = (state: PlaygroundState): boolean =>
  state.disabled === true;
export const readOnlyOf = (state: PlaygroundState): boolean =>
  state.readOnly === true;

export const variantOf = (state: PlaygroundState): InputVariant =>
  (text(state, "variant") || "flat") as InputVariant;
export const sizeOf = (state: PlaygroundState): ControlSize =>
  (text(state, "size") || "md") as ControlSize;
export const toneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "tone");
export const fillToneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "fillTone");
export const leadingIconOf = (state: PlaygroundState): string =>
  String(state.leadingIcon ?? "none");
export const glowOf = (state: PlaygroundState): GlowIntensity =>
  (text(state, "glowIntensity") || "subtle") as GlowIntensity;
export const gradientFromOf = (state: PlaygroundState): string =>
  text(state, "gradientFrom");
export const gradientToOf = (state: PlaygroundState): string =>
  text(state, "gradientTo");
export const statusOf = (state: PlaygroundState): InputValidationStatus =>
  (text(state, "validationStatus") || "none") as InputValidationStatus;
export const classOf = (state: PlaygroundState): string => text(state, "className");
export const inputClassOf = (state: PlaygroundState): string =>
  text(state, "inputClassName");

export const isGradient = (state: PlaygroundState): boolean =>
  variantOf(state) === "gradient";

/** Whether the halo controls have a halo to feed. */
export const showsGlow = isGradient;

/** Whether a glyph appears at the front of the field. */
export const hasLeadingIcon = (state: PlaygroundState): boolean =>
  leadingIconOf(state) !== "none";

/**
 * What the component itself concludes about offering the eye. The stage does not
 * use this to decide what to render — the component does — it is only here so the
 * caption can be checked against the DOM the component really produced.
 */
export const wouldOfferEye = (state: PlaygroundState): boolean =>
  revealableOf(state) && !disabledOf(state) && !readOnlyOf(state);

// ── The sentences the stage writes ──────────────────────────────────────────

const quote = (value: string): string => `“${value}”`;

const maskSentence = (state: PlaygroundState): string => {
  const revealed = isControlled(state)
    ? revealedOf(state)
      ? "the page says it is revealed"
      : "the page says it is masked"
    : "the eye carries its own flag";
  return `${revealed}, and the component still has the last word: it masks whenever revealing would not be safe`;
};

const eyeSentence = (state: PlaygroundState): string => {
  const reasons = [
    revealableOf(state) ? null : "revealable is off",
    disabledOf(state) ? "the field is disabled" : null,
    readOnlyOf(state) ? "the field is read-only" : null,
  ].filter((reason): reason is string => reason !== null);
  return reasons.length
    ? `no eye is offered — ${reasons.join(", ")}`
    : "the eye is offered, and its name is the action it is about to take";
};

const surfaceSentence = (state: PlaygroundState): string => {
  const tone = toneOf(state) ?? "blue";
  const fill = fillToneOf(state);
  const fillClause =
    fill && fill !== tone
      ? `, while the fill follows ${fill} because fillTone disagrees on purpose`
      : "";
  const iconClause = hasLeadingIcon(state)
    ? `, with ${quote(leadingIconOf(state))} leading it`
    : "";
  const glowClause = isGradient(state)
    ? ", and a halo behind it that lights on focus"
    : "";
  return `it wears the ${variantOf(state)} surface at the ${sizeOf(
    state,
  )} step in the ${tone} tone${fillClause}${iconClause}${glowClause}`;
};

const wordsSentence = (state: PlaygroundState): string => {
  const name = nameOf(state);
  const label = ariaLabelOf(state);
  const nameClause = name
    ? `it submits under ${quote(name)}`
    : "it has no name, so nothing it holds can ever be submitted";
  const labelClause = label
    ? ` and is called ${quote(label)} by the caller`
    : " and nothing but a placeholder names it";
  const eyeLabelClause = eyeLabelOf(state)
    ? `; the caller also asked for the eye to be called ${quote(
        eyeLabelOf(state),
      )}, which the catalogue overrules`
    : "";
  return `${nameClause}${labelClause}${eyeLabelClause}`;
};

export const passwordInputCaption = (state: PlaygroundState): string =>
  [
    maskSentence(state),
    eyeSentence(state),
    surfaceSentence(state),
    wordsSentence(state),
  ].join(". ");
