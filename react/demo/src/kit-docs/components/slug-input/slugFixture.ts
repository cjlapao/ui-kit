import { slugify, type SlugifyOptions } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * What the Slug Input playground holds, and the readers that turn that state into
 * props.
 *
 * The component owns one interesting behaviour and borrows the rest: it derives a
 * slug from the value the field is *displaying* and renders it under the box. Every
 * reader here keeps the stage, the caption and the printed snippet on the same
 * answer as `SlugInput` itself — including the slug, which is recomputed with the
 * kit’s own exported `slugify` rather than a paraphrase of it.
 */

/** The text the field opens with — the same seed the Basic example uses. */
export const DEFAULT_TITLE = "Hello, World! Foo_Bar 2024";
export const DEFAULT_PLACEHOLDER = "My First Post!";

/** The three notes, fixed so the snippet, the stage and the tests agree. */
export const ERROR_TEXT = "That slug is already taken.";
export const HINT_TEXT = "This becomes the public URL.";
export const HELP_TEXT = "Edit the title and the slug follows.";

/** What `slugLabel` is set to when the reader chooses their own prefix. */
export const CUSTOM_LABEL = "Slug:";

/** The override `slugify` prints: the first twelve characters, dashed. */
export const SLUGIFY_SOURCE =
  '(value) => value.toLowerCase().slice(0, 12).trim().replace(/\\s+/g, "-")';

export const UNTYPED =
  "nothing yet — the app has not heard a change from the field";
export const READOUT_PAIR = "pair";
export const STAGE_CLASS = "kit-docs-slug-stage";

/** The documented defaults, spelled once so `when` and emission agree. */
export const DEFAULT_SEPARATOR = "_";
export const DEFAULT_CASE = "lower";

export const MODE_OPTIONS = [
  { value: "uncontrolled", label: "Uncontrolled — the browser keeps the text" },
  { value: "controlled", label: "Controlled — the app holds it and re-renders" },
];

export const SLUG_LABEL_OPTIONS = [
  { value: "off", label: "Off — the slug stands alone" },
  { value: "kit", label: "id: — the kit’s own label" },
  { value: "custom", label: "Custom text" },
];

export const SEPARATOR_OPTIONS = [
  { value: "_", label: "underscore _" },
  { value: "-", label: "dash -" },
  { value: "", label: "Nothing — words run together" },
];

export const CASE_OPTIONS = [
  { value: "lower", label: "lower — hello_world" },
  { value: "upper", label: "UPPER — HELLO_WORLD" },
  { value: "preserve", label: "PreSeRve — whatever was typed" },
];

export const TRANSFORM_OPTIONS = [
  { value: "", label: "None — the rules see exactly what was typed" },
  { value: "and", label: "Rewrite “&” as “ and ” first" },
];

export const SURFACE_OPTIONS = [
  { value: "solid", label: "A solid card — the default" },
  { value: "glass", label: "A translucent card — notes step darker" },
];

/** The six surfaces are `Input`’s; the names are what each one draws. */
export const VARIANT_OPTIONS = [
  { value: "flat", label: "Flat — a bordered box on the page" },
  { value: "elevated", label: "Elevated — a bordered box with a shadow" },
  { value: "ghost", label: "Ghost — a wash that gains an edge on hover" },
  { value: "underline", label: "Underline — a rule, no box" },
  { value: "glass", label: "Glass — a sheer, blurred box" },
  { value: "gradient", label: "Gradient — a glowing emitter behind the field" },
];

export const STATUS_OPTIONS = [
  { value: "none", label: "None — no verdict of its own" },
  { value: "error", label: "Error — a rose border and ring" },
  { value: "success", label: "Success — an emerald border and ring" },
];

// ── Readers ──────────────────────────────────────────────────────────────────

export const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

export const flagOf = (state: PlaygroundState, id: string): boolean =>
  state[id] === true;

/** A blank text field means “no attribute”, not an empty string on the element. */
export const attrOf = (state: PlaygroundState, id: string): string | undefined => {
  const value = textOf(state, id);
  return value === "" ? undefined : value;
};

export const isControlled = (state: PlaygroundState): boolean =>
  textOf(state, "mode") === "controlled";

export const isUncontrolled = (state: PlaygroundState): boolean =>
  !isControlled(state);

/** `showSlug` defaults to on, so the reader’s blank means the kit’s true. */
export const showSlugOf = (state: PlaygroundState): boolean | undefined =>
  state.showSlug === false ? false : undefined;

export const slugLabelModeOf = (state: PlaygroundState): string =>
  textOf(state, "slugLabelMode") || "off";

/** `true` renders the kit’s `id:`; a string renders the reader’s text. */
export const slugLabelOf = (state: PlaygroundState): string | boolean | undefined => {
  const mode = slugLabelModeOf(state);
  if (mode === "kit") return true;
  if (mode === "custom") {
    const text = textOf(state, "slugLabelText");
    return text.trim() === "" ? undefined : text;
  }
  return undefined;
};

export const separatorOf = (state: PlaygroundState): string =>
  textOf(state, "separator");

export const casingOf = (state: PlaygroundState): SlugifyOptions["case"] =>
  (textOf(state, "casing") || DEFAULT_CASE) as SlugifyOptions["case"];

export const allowedOf = (state: PlaygroundState): string =>
  textOf(state, "allowed");

export const transformOf = (state: PlaygroundState): SlugifyOptions["transform"] =>
  textOf(state, "transform") === "and"
    ? (value: string) => value.replace(/&/g, " and ")
    : undefined;

/** True while every rule is the one the component documents. */
export const rulesAreDefault = (state: PlaygroundState): boolean =>
  separatorOf(state) === DEFAULT_SEPARATOR &&
  casingOf(state) === DEFAULT_CASE &&
  allowedOf(state) === "" &&
  !transformOf(state);

/** The `slugifyOptions` object the specimen gets — `undefined` when it is the default. */
export const slugifyOptionsOf = (state: PlaygroundState): SlugifyOptions | undefined => {
  if (rulesAreDefault(state)) return undefined;
  const options: SlugifyOptions = {};
  options.separator = separatorOf(state);
  options.case = casingOf(state);
  const allowed = allowedOf(state);
  if (allowed !== "") options.allowed = allowed;
  const transform = transformOf(state);
  if (transform) options.transform = transform;
  return options;
};

/** Rules are consulted only while the whole algorithm has not been replaced. */
export const rulesApply = (state: PlaygroundState): boolean =>
  !flagOf(state, "customSlugify");

/** The override the reader can hand in, mirroring the component’s own choice. */
export const customSlugifyOf = (
  state: PlaygroundState,
): ((value: string) => string) | undefined =>
  flagOf(state, "customSlugify")
    ? (value: string) => value.toLowerCase().slice(0, 12).trim().replace(/\s+/g, "-")
    : undefined;

/** The text on the field right now, as the component reads it. */
export const displayValueOf = (state: PlaygroundState): string =>
  textOf(state, "defaultValue");

/**
 * The slug the component will have derived — the same call `SlugInput` makes, in the
 * same order: an override wins, otherwise the rules.
 */
export const slugOf = (state: PlaygroundState): string => {
  const override = customSlugifyOf(state);
  const value = displayValueOf(state);
  return override
    ? override(value)
    : slugify(value, slugifyOptionsOf(state) ?? {});
};

/** Does the slug line exist at all? `showSlug && slug` is the component’s own test. */
export const showsSlugLine = (state: PlaygroundState): boolean =>
  state.showSlug !== false && slugOf(state) !== "";

export const hasError = (state: PlaygroundState): boolean => flagOf(state, "showError");
export const hasHint = (state: PlaygroundState): boolean => flagOf(state, "showHint");
export const hasHelpText = (state: PlaygroundState): boolean =>
  flagOf(state, "showHelpText");

/** `error` implies the invalid state, exactly as the component works it out. */
export const statusOf = (state: PlaygroundState): string => {
  const declared = textOf(state, "validationStatus");
  if (declared && declared !== "none") return declared;
  return hasError(state) ? "error" : "none";
};

export const sizeOf = (state: PlaygroundState): string =>
  textOf(state, "size") || "md";

export const variantOf = (state: PlaygroundState): string =>
  textOf(state, "variant") || "flat";

export const toneOf = (state: PlaygroundState): string | undefined => {
  const tone = textOf(state, "tone");
  return tone === "" || tone === "blue" ? undefined : tone;
};

export const fillToneOf = (state: PlaygroundState): string | undefined => {
  const fill = textOf(state, "fillTone");
  return fill === "" || fill === "none" ? undefined : fill;
};

export const surfaceOf = (state: PlaygroundState): string =>
  textOf(state, "surface") || "solid";

export const isDisabled = (state: PlaygroundState): boolean =>
  flagOf(state, "disabled");
export const isReadOnly = (state: PlaygroundState): boolean =>
  flagOf(state, "readOnly");
export const isRequired = (state: PlaygroundState): boolean =>
  flagOf(state, "required");

/** The pair `onValueChange` handed over last, or the honest empty state. */
export const pairReadout = (
  value: { value: string; slug: string } | null,
): string => {
  if (value === null) return UNTYPED;
  return `value “${value.value}” → slug “${value.slug}”`;
};

/**
 * The specimen’s own key. The uncontrolled field seeds its internal copy once, so
 * changing the text it opens with — or who holds the text — must mount a new field
 * rather than reuse one that already forgot.
 */
export const resetKeyOf = (state: PlaygroundState): string =>
  [
    textOf(state, "defaultValue"),
    textOf(state, "mode"),
    flagOf(state, "customSlugify") ? "override" : "rules",
  ].join("|");
