import type { PlaygroundState } from "../../shared/playground/schema";
import type {
  ControlSize,
  GlowIntensity,
  InputVariant,
  SelectValidationStatus,
  SurfaceCorner,
  TrueColor,
} from "@cjlapao/ui-kit";

/**
 * The values behind the Select playground, and the sentences the stage writes
 * with them.
 *
 * A select is the one field in the kit that is not really built here: the popup,
 * the keyboard, the value and the announced text all belong to the browser, and
 * the component adds a surface, a caret and one seed nobody thinks to pass. So
 * the claims below are split the same way — what this file asserts is what the
 * component itself does (the empty `defaultValue` behind a placeholder, which
 * element wears the surface, who owns the caret), and everything the platform
 * decides is quoted from the live element rather than described.
 */

export const STAGE_CLASS = "kit-docs-select-stage";
/** Handed to `className`, which lands on the field's wrapper span. */
export const SELECT_CLASS = "kit-docs-select";

export const SUBMIT_REPORT = "submit";
export const VALUE_REPORT = "value";
export const BOX_REPORT = "box";
export const CLICK_REPORT = "click";

/** The list every specimen offers — the same twelve regions the examples use. */
export const REGIONS = [
  "eu-west-1",
  "eu-west-2",
  "eu-central-1",
  "us-east-1",
  "us-east-2",
  "us-west-1",
  "us-west-2",
  "ca-central-1",
  "ap-south-1",
  "ap-southeast-1",
  "ap-northeast-1",
  "sa-east-1",
] as const;

export const PRESETS = {
  untouched: "nothing",
  one: "one",
  several: "several",
} as const;

export const PRESET_LABELS: Record<string, string> = {
  [PRESETS.untouched]: "Nothing passed at all",
  [PRESETS.one]: "One region chosen",
  [PRESETS.several]: "A handful chosen",
};

export const DEFAULT_PRESET: string = PRESETS.one;

/** The option the page holds in single mode, and the two it holds in a list. */
export const ONE = REGIONS[0];
export const HANDFUL = [REGIONS[0], REGIONS[4]];

// ── Readers ─────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "");

/** A hue control holds `""` for *the kit decides*, which is itself a decision. */
const hue = <T,>(state: PlaygroundState, id: string): T | undefined => {
  const raw = text(state, id);
  return raw === "" ? undefined : (raw as T);
};

export const presetOf = (state: PlaygroundState): string =>
  String(state.preset ?? DEFAULT_PRESET);

/** Whether the page holds the value, which is the whole controlled question. */
export const isControlled = (state: PlaygroundState): boolean =>
  presetOf(state) !== PRESETS.untouched;

export const selectedOf = (state: PlaygroundState): string[] => {
  const preset = presetOf(state);
  if (preset === PRESETS.untouched) return [];
  return isMultiple(state)
    ? preset === PRESETS.several
      ? [...HANDFUL]
      : [ONE]
    : [preset === PRESETS.several ? HANDFUL[1] : ONE];
};

export const nameOf = (state: PlaygroundState): string => text(state, "name");
export const placeholderOf = (state: PlaygroundState): string =>
  text(state, "placeholder");
export const isMultiple = (state: PlaygroundState): boolean =>
  state.multiple === true;
export const variantOf = (state: PlaygroundState): InputVariant =>
  (text(state, "variant") || "flat") as InputVariant;
export const sizeOf = (state: PlaygroundState): ControlSize =>
  (text(state, "size") || "md") as ControlSize;
export const toneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "tone");
export const fillToneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "fillTone");
export const cornerOf = (state: PlaygroundState): SurfaceCorner =>
  (text(state, "corner") || "auto") as SurfaceCorner;
export const glowOf = (state: PlaygroundState): GlowIntensity =>
  (text(state, "glowIntensity") || "subtle") as GlowIntensity;
export const gradientFromOf = (state: PlaygroundState): string =>
  text(state, "gradientFrom");
export const gradientToOf = (state: PlaygroundState): string =>
  text(state, "gradientTo");
export const statusOf = (state: PlaygroundState): SelectValidationStatus =>
  (text(state, "validationStatus") || "none") as SelectValidationStatus;
export const leadingIconOf = (state: PlaygroundState): string =>
  text(state, "leadingIcon");
export const hideCaretOf = (state: PlaygroundState): boolean =>
  state.hideCaret === true;
export const closeOnSelectOf = (state: PlaygroundState): boolean =>
  state.closeOnSelect === true;
export const disabledOf = (state: PlaygroundState): boolean =>
  state.disabled === true;
export const unstyledOf = (state: PlaygroundState): boolean =>
  state.unstyled === true;
export const ariaLabelOf = (state: PlaygroundState): string =>
  text(state, "ariaLabel");

/** `1`, `2` or nothing — the box's own floor, not a textarea. */
export const linesOf = (state: PlaygroundState): 1 | 2 | undefined => {
  const raw = state.lines;
  const parsed = typeof raw === "number" ? raw : Number(raw);
  return parsed === 2 ? 2 : undefined;
};

export const isGradient = (state: PlaygroundState): boolean =>
  variantOf(state) === "gradient" && !unstyledOf(state);

/** What the component would seed for the placeholder, per its own rule. */
export const seedsEmptyValue = (state: PlaygroundState): boolean =>
  placeholderOf(state) !== "" &&
  !isMultiple(state) &&
  !isControlled(state);

// ── The sentences the stage writes ──────────────────────────────────────────

const quote = (value: string): string => `“${value}”`;

const selectionSentence = (state: PlaygroundState): string => {
  const picked = selectedOf(state);
  const many = isMultiple(state);
  if (!isControlled(state)) {
    return many
      ? "nothing is passed for the value, so the list starts with nothing selected and the browser keeps the selection from then on"
      : "nothing is passed for the value, so the browser picks the first option the moment the field renders — a select cannot be left empty on its own";
  }
  if (many) {
    return picked.length
      ? `the page holds ${picked.map(quote).join(" and ")} and hands the array to the select every render, so unticking everything leaves an empty array, not no value`
      : "the page holds an empty array, so every row starts unselected and stays that way until the reader picks";
  }
  return `the page holds ${quote(picked[0] ?? "")} and hands it to the select every render, so the only way to change what shows is to hand over a different string`;
};

const placeholderSentence = (state: PlaygroundState): string => {
  const label = placeholderOf(state);
  if (label === "") {
    return "with no placeholder there is no extra option, so the first region is what the box shows";
  }
  if (isMultiple(state)) {
    return `the placeholder option ${quote(label)} is still rendered, but a list of rows has no closed state to stand in for a value, so it is one more row to select from`;
  }
  return seedsEmptyValue(state)
    ? `the placeholder ${quote(label)} is a hidden disabled option, and the component passes defaultValue="" itself — without that seed an uncontrolled select lands on the first selectable option, and a hidden one is not selectable, so the placeholder would never show`
    : `the placeholder ${quote(label)} is a hidden disabled option, and because the page already holds a value the component leaves the seeding alone`;
};

const surfaceSentence = (state: PlaygroundState): string => {
  const variant = variantOf(state);
  const tone = toneOf(state) ?? "blue";
  const fill = fillToneOf(state);
  const status = statusOf(state);
  const parts: string[] = [];
  if (status === "none") {
    parts.push(
      `${variant} puts its surface, padding, focus border and ring on the wrapper span, and the ${quote(tone)} tone is what lights up when the field has focus`,
    );
  } else {
    parts.push(
      `${status} replaces that focus pair with the status surface, and tints the caret and the leading glyph the same colour, so the field cannot show an error border and stay blue on focus`,
    );
  }
  if (fill) {
    parts.push(
      `fillTone disagrees on purpose: the fill wears ${quote(fill)} through the variant's own recipe while focus, the caret and the popup's hover colours stay ${quote(tone)}`,
    );
  }
  if (isGradient(state)) {
    const from = gradientFromOf(state);
    const to = gradientToOf(state);
    const lobes =
      from || to
        ? `from ${quote(from || "the tone's 600")} to ${quote(to || "the tone's 400")}`
        : "in the tone's own two shades";
    parts.push(
      `gradient adds one halo behind the box — ${lobes}, ${quote(glowOf(state))} at rest and brighter on focus — rather than a ring`,
    );
  }
  const corner = cornerOf(state);
  parts.push(
    corner === "auto"
      ? "the radius is the theme's shared control corner, the same one an Input beside it takes"
      : `corner pins the radius to ${quote(corner)} instead of following the theme`,
  );
  return parts.join("; ");
};

const chromeSentence = (state: PlaygroundState): string => {
  const parts: string[] = [];
  const many = isMultiple(state);
  const caret = !hideCaretOf(state) && !many;
  parts.push(
    caret
      ? "the caret on the right is the kit's own glyph, marked pointer-events-none so a click on it reaches the wrapper and is handed to the platform popup"
      : many
        ? "a list of rows has no popup to point at, so the caret is dropped whether or not hideCaret was passed"
        : "hideCaret drops the kit glyph, which is the only caret either way — the platform's own is hidden by appearance-none",
  );
  const icon = leadingIconOf(state);
  parts.push(
    icon
      ? `the leading glyph is ${quote(icon)}, and it rests in the variant's muted colour before picking the tone up on focus`
      : "there is no leading glyph, so the value has the whole strip to itself",
  );
  parts.push(
    unstyledOf(state)
      ? "unstyled strips the surface, the padding and the focus pair off the wrapper and leaves the bare control, which is what InputGroup asks for — the caret and any glyph stay flex siblings"
      : "the surface belongs to the wrapper, not to the control: the element underneath carries no border, no fill and no radius",
  );
  return parts.join("; ");
};

const stateSentence = (state: PlaygroundState): string => {
  const parts: string[] = [];
  if (disabledOf(state)) {
    parts.push(
      "frozen: the wrapper drops to sixty per cent opacity with a not-allowed cursor — opacity, not a grey fill, so a glass select stays glass — and the platform stops answering the pointer and the keyboard alike",
    );
  } else {
    parts.push("live: the popup, the arrows and the type-ahead are the platform's");
  }
  const lines = linesOf(state);
  parts.push(
    lines
      ? `lines reserves a floor of ${lines} text lines of box height, so a one-line select beside a two-line control lines up when there is no FieldRow to size the band`
      : "with no lines passed the box is only as tall as its own text and padding",
  );
  parts.push(
    closeOnSelectOf(state)
      ? "closeOnSelect blurs the control after onChange, which is how a page dismisses a popup the platform would otherwise leave open — and it is ignored for a list, where closing on every tick would be hostile"
      : "closeOnSelect is off, so onChange is handed straight back to the platform, which closes a single-select popup by itself",
  );
  return parts.join("; ");
};

const wordsSentence = (state: PlaygroundState): string => {
  const name = nameOf(state);
  const label = ariaLabelOf(state);
  const parts: string[] = [];
  parts.push(
    name
      ? `the name is ${quote(name)}, which is the only thing a submit ever sees from a select`
      : "with no name the field contributes nothing to a submit at all — a select nobody can name is a select nobody can read",
  );
  parts.push(
    label
      ? `and the field is called ${quote(label)} by the caller, because the kit never invents a name for a field it did not label`
      : "and nothing names it: an orphan control to a reader is the popup announcing option numbers",
  );
  return parts.join("; ");
};

/** The paragraph under the field, in the order a reader meets the parts. */
export const selectCaption = (state: PlaygroundState): string => {
  const parts = [
    isMultiple(state)
      ? "multiple turns the value into an array and the closed box into a list of rows the kit scrolls at its own cap"
      : "a single select, so the value is one string and onChange carries that string",
    selectionSentence(state),
    placeholderSentence(state),
    surfaceSentence(state),
    chromeSentence(state),
    stateSentence(state),
    wordsSentence(state),
  ];
  return parts.map((part) => `${part}.`).join(" ");
};
