import type { PlaygroundState } from "../../shared/playground/schema";
import type {
  ControlSize,
  GlowIntensity,
  InputGroupValidationStatus,
  InputGroupVariant,
  SurfaceCorner,
  TrueColor,
} from "@cjlapao/ui-kit";

/**
 * The values behind the Input Group playground, and the sentences the stage
 * writes with them.
 *
 * A group is a box with an opinion: it owns the surface, then reaches into its
 * own children and rewrites the ones it recognises. So the claims below keep to
 * what the component itself does — who wears the outline, which children get
 * cloned, which are left alone, when an addon's `<span>` exists at all — and
 * quotes the live DOM for anything else, including what focus has done to the
 * halo and what a real `FormData` carries out of the group.
 */

export const STAGE_CLASS = "kit-docs-input-group-stage";
/** Handed to `className`, which lands on the group box — not on the glow host. */
export const GROUP_CLASS = "kit-docs-group";

export const SUBMIT_REPORT = "submit";
export const INSIDE_REPORT = "inside";
export const EDGE_REPORT = "edge";
export const FOCUS_REPORT = "focus";

/** The words the stage welds to the edges, and types into. */
export const PREFIX = "https://";
export const SUFFIX = ".com";
export const VALUE_SEED = "your-company";
export const SECOND_UNIT = "USD";

// ── The stage-only axes ─────────────────────────────────────────────────────

/**
 * Whether a side is passed at all, and how. `null` and `undefined` are different
 * props here: the source renders an addon whenever the prop is not `undefined`,
 * so a `null` side still draws an empty bordered span.
 */
export const ADDON_SHAPES = {
  both: "both",
  leadingNull: "leadingNull",
  trailingNull: "trailingNull",
  none: "none",
} as const;

export const ADDON_SHAPE_LABELS: Record<string, string> = {
  [ADDON_SHAPES.both]: "Text on both sides",
  [ADDON_SHAPES.leadingNull]: "Leading side passed as null",
  [ADDON_SHAPES.trailingNull]: "Trailing side passed as null",
  [ADDON_SHAPES.none]: "Neither side passed",
};

export const DEFAULT_ADDON_SHAPE: string = ADDON_SHAPES.both;

/**
 * What sits inside. The group recognises the kit's own fields by a marker on the
 * component and clones them; a `Button` is not a field and is left as written.
 */
export const INSIDES = {
  oneField: "oneField",
  twoFields: "twoFields",
  fieldAndButton: "fieldAndButton",
} as const;

export const INSIDE_LABELS: Record<string, string> = {
  [INSIDES.oneField]: "One field",
  [INSIDES.twoFields]: "A field and a select",
  [INSIDES.fieldAndButton]: "A field and a button",
};

export const DEFAULT_INSIDE: string = INSIDES.oneField;

/** Who holds the value: the page, or the field itself. */
export const HOLDERS = {
  page: "page",
  field: "field",
} as const;

export const HOLDER_LABELS: Record<string, string> = {
  [HOLDERS.page]: "The page holds it",
  [HOLDERS.field]: "The field holds it itself",
};

export const DEFAULT_HOLDER: string = HOLDERS.page;

// ── Readers ─────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "");

/** A hue control holds `""` for *the kit decides*, which is itself a decision. */
const hue = <T,>(state: PlaygroundState, id: string): T | undefined => {
  const raw = text(state, id);
  return raw === "" ? undefined : (raw as T);
};

export const addonShapeOf = (state: PlaygroundState): string =>
  String(state.addonShape ?? DEFAULT_ADDON_SHAPE);

export const insideOf = (state: PlaygroundState): string =>
  String(state.inside ?? DEFAULT_INSIDE);

export const holderOf = (state: PlaygroundState): string =>
  String(state.holder ?? DEFAULT_HOLDER);

export const isPageHeld = (state: PlaygroundState): boolean =>
  holderOf(state) === HOLDERS.page;

export const isLockedAlone = (state: PlaygroundState): boolean =>
  state.lockOneChild === true;

/** Which side a reader is looking at, in the three states the source accepts. */
export const sideOf = (
  state: PlaygroundState,
  side: "leading" | "trailing",
): "text" | "null" | "absent" => {
  const shape = addonShapeOf(state);
  if (shape === ADDON_SHAPES.none) return "absent";
  if (shape === ADDON_SHAPES.leadingNull && side === "leading") return "null";
  if (shape === ADDON_SHAPES.trailingNull && side === "trailing") return "null";
  return text(state, side) === "" ? "absent" : "text";
};

export const leadingTextOf = (state: PlaygroundState): string =>
  text(state, "leading");
export const trailingTextOf = (state: PlaygroundState): string =>
  text(state, "trailing");

export const nameOf = (state: PlaygroundState): string => text(state, "name");
export const ariaLabelOf = (state: PlaygroundState): string =>
  text(state, "ariaLabel");

export const variantOf = (state: PlaygroundState): InputGroupVariant =>
  (text(state, "variant") || "elevated") as InputGroupVariant;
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
export const statusOf = (state: PlaygroundState): InputGroupValidationStatus =>
  (text(state, "validationStatus") || "none") as InputGroupValidationStatus;
export const disabledOf = (state: PlaygroundState): boolean =>
  state.disabled === true;
export const classOf = (state: PlaygroundState): string =>
  text(state, "className");

export const isGradient = (state: PlaygroundState): boolean =>
  variantOf(state) === "gradient";

/** Whether the halo exists at all — only the gradient variant draws one. */
export const showsGlow = (state: PlaygroundState): boolean => isGradient(state);

export const hasSecondField = (state: PlaygroundState): boolean =>
  insideOf(state) === INSIDES.twoFields;

export const hasButton = (state: PlaygroundState): boolean =>
  insideOf(state) === INSIDES.fieldAndButton;

/** How many elements a submit can carry: the named field, plus the named select. */
export const contributions = (state: PlaygroundState): number =>
  (nameOf(state) === "" || disabledOf(state) ? 0 : 1) +
  (hasSecondField(state) && !disabledOf(state) ? 1 : 0);

// ── The sentences the stage writes ──────────────────────────────────────────

const quote = (value: string): string => `“${value}”`;

const surfaceSentence = (state: PlaygroundState): string => {
  const variant = variantOf(state);
  const corner = cornerOf(state);
  const cornerClause =
    corner === "auto"
      ? "its radius left to the control corner every field shares"
      : `corner pins its radius to ${quote(corner)}`;
  const classClause = classOf(state)
    ? `, and the caller's own classes land on that same box`
    : "";
  return `the box is the ${variant} surface, ${cornerClause}${classClause}`;
};

const addonSentence = (state: PlaygroundState): string => {
  const parts = (["leading", "trailing"] as const).map((side) => {
    const how = sideOf(state, side);
    const label = side === "leading" ? "leading" : "trailing";
    if (how === "absent") {
      return text(state, side) === ""
        ? `the ${label} side is not passed, so no span is drawn for it`
        : `the ${label} side is empty, so it is not passed at all and no span is drawn`;
    }
    if (how === "null") {
      return `the ${label} side is passed as null, which still draws a bordered span — an empty one, because the component only asks whether the prop is undefined`;
    }
    const words = side === "leading" ? leadingTextOf(state) : trailingTextOf(state);
    return `the ${label} side reads ${quote(words)}, in the tone's own addon fill${
      side === "leading" ? " and a right border" : " and a left border"
    }`;
  });
  return parts.join("; ");
};

const insideSentence = (state: PlaygroundState): string => {
  const inside = insideOf(state);
  if (inside === INSIDES.twoFields) {
    return `inside are two fields the group recognises, so both arrive unstyled with the group's tone and size pushed into them — the second is named “unit”, which is why a submit can carry two entries`;
  }
  if (inside === INSIDES.fieldAndButton) {
    return `inside are a field the group recognises and a Button it does not, so the Button keeps its own surface, its own padding and its own disabled, exactly as written`;
  }
  return `inside is one field, which the group rewrites as unstyled with the group's tone and size, leaving the box to the group alone`;
};

const valueSentence = (state: PlaygroundState): string => {
  if (disabledOf(state)) {
    return isLockedAlone(state)
      ? "the group is disabled, so its fields are too and the locked one has nothing left to prove"
      : "the group is disabled, which reaches every field inside — not just their opacity — so the form holds nothing that can be typed into";
  }
  if (isLockedAlone(state)) {
    return "one field carries its own disabled, which still wins over an enabled group, so half the group can be locked on its own";
  }
  return isPageHeld(state)
    ? `the page holds ${quote(VALUE_SEED)} and hands it down every render, so the only way to change what is typed is to hand over a different string`
    : `nobody holds the value: the field was seeded with ${quote(VALUE_SEED)} and keeps whatever the reader types itself`;
};

const edgeSentence = (state: PlaygroundState): string => {
  const status = statusOf(state);
  const tone = toneOf(state) ?? "blue";
  const fill = fillToneOf(state);
  const edge =
    variantOf(state) === "underline"
      ? "underline has no box, so the focus answer is a bottom rule rather than an edge around a rectangle"
      : "the resting edge is an outline, not a ring, because a ring is painted under the addons and was only ever visible in the gap between them";
  const statusClause =
    status === "none"
      ? `it follows the ${tone} tone`
      : `${status} replaces that edge rather than stacking on it`;
  const fillClause =
    fill && fill !== tone
      ? `, while the fill follows ${fill} because fillTone disagrees on purpose`
      : "";
  const glowClause = isGradient(state)
    ? `; the halo behind it is lit while anything inside has focus, and moving focus between two children never blinks it`
    : "";
  return `${edge}; ${statusClause}${fillClause}${glowClause}`;
};

const wordsSentence = (state: PlaygroundState): string => {
  const name = nameOf(state);
  const label = ariaLabelOf(state);
  const nameClause = name
    ? `the field is named ${quote(name)}, which is the only reason a submit carries anything`
    : "the field has no name, so whatever is typed in it can never arrive anywhere";
  const labelClause = label
    ? `, and it is called ${quote(label)} by the caller — the addon's own text is never read as part of that name`
    : ", and nothing names it: an addon reading “https://” is not a label, and a screen reader will not attach it to the field";
  return `${nameClause}${labelClause}`;
};

export const inputGroupCaption = (state: PlaygroundState): string =>
  [
    surfaceSentence(state),
    addonSentence(state),
    insideSentence(state),
    valueSentence(state),
    edgeSentence(state),
    wordsSentence(state),
    `${contributions(state) === 0
      ? "A submit"
      : `A submit (${contributions(state)} ${
          contributions(state) === 1 ? "entry" : "entries"
        })`} — read it below, because the form decides, not this caption.`,
  ].join(". ") + ".";
