import type {
  ControlSize,
  GlassOpacity,
  GlassVibrancy,
  InputVariant,
  MultiSelectPanelLabelAlign,
  SpecularMode,
  MultiSelectPanelOption,
  PillVariant,
  SurfaceCorner,
  SurfacePadding,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The one set of facts the Multi Select Panel page, its stage and its tests all
 * read. Nothing here is decoration: every sentence below is what the component
 * does, and the preview tests hold the stage and the copy to it.
 */

/** Class the stage wears, so the tests can tell it from the examples. */
export const STAGE_CLASS = "kit-docs-panel-stage";
/** Class the group itself wears, so a test can find the fieldset. */
export const FIELD_CLASS = "kit-docs-panel-grid";

/** The three readouts the stage prints for the tests and the caption. */
export const SUBMIT_REPORT = "submit";
export const ROLE_REPORT = "roles";
export const TABSTOP_REPORT = "tabstop";

/**
 * The card surfaces Panel counts as see-through — the same list `Panel` itself
 * uses to decide whether glass chrome means anything, `default` included.
 */
export const GLASS_VARIANTS = ["glass", "liquid-glass", "default"] as const;

/**
 * Five cards, one of them disabled: enough to see a grid, a rim, a tick and the
 * one card that answers to nothing. `title` is the only required field — the
 * subtitle, icon and pills here are what the option type offers, not what it
 * demands.
 */
export const OPTIONS: MultiSelectPanelOption[] = [
  {
    value: "text",
    title: "Text",
    subtitle: "Prompt in, prose out",
    icon: "File",
    labels: ["Text"],
  },
  {
    value: "image",
    title: "Image",
    subtitle: "Generated stills up to 4K",
    icon: "Image",
    labels: ["Beta"],
  },
  {
    value: "code",
    title: "Code",
    subtitle: "Syntax-aware completions",
    icon: "Code",
  },
  {
    value: "structured",
    title: "Structured data",
    subtitle: "JSON validated against your schema",
    icon: "List",
    labels: ["Schema"],
  },
  {
    value: "transcription",
    title: "Transcription Services",
    subtitle: "Audio to text in 24 languages",
    icon: "Chat",
    labels: ["Premium"],
    disabled: true,
  },
];

/** The card no pointer, key or form can reach. */
export const DISABLED_VALUE = "transcription";
/** The first card a keyboard lands on with nothing selected. */
export const FIRST_USABLE_VALUE = "text";

/** Which cards the stage opens with. `all` is the four a reader can reach. */
export const PRESETS: Record<string, string[]> = {
  none: [],
  one: ["text"],
  some: ["text", "image"],
  all: OPTIONS.filter((option) => !option.disabled).map((o) => o.value),
};

export const PRESET_LABELS: Record<string, string> = {
  none: "Nothing yet",
  one: "One card",
  some: "Two cards",
  all: "Everything selectable",
};

export const DEFAULT_PRESET = "some";

/** The form field the cards post under. */
export const FIELD_NAME = "modality";
/** The heading and helper the stage opens with — copy the props do not promise. */
export const GROUP_LABEL = "Input and output";
export const GROUP_DESCRIPTION = "What this run accepts and what it can produce.";

const read = <T,>(state: PlaygroundState, id: string, fallback: T): T => {
  const value = state[id];
  return value === undefined ? fallback : (value as T);
};

export const presetOf = (state: PlaygroundState): string =>
  read(state, "preset", DEFAULT_PRESET);

export const modeOf = (state: PlaygroundState): "multiple" | "single" =>
  read(state, "selectionMode", "multiple");

export const isSingle = (state: PlaygroundState): boolean =>
  modeOf(state) === "single";

export const allowDeselectOf = (state: PlaygroundState): boolean =>
  read(state, "allowDeselect", true);

export const disabledOf = (state: PlaygroundState): boolean =>
  read(state, "disabled", false);

/** A card the group cannot reach, whether the option or the group said so. */
export const isSelectable = (value: string): boolean => {
  const option = OPTIONS.find((each) => each.value === value);
  return option?.disabled !== true;
};

/**
 * The selection the stage opens with; the reader then clicks cards. A radio
 * group holds one value, so the stage clamps a wider preset to its first usable
 * pick: the component keeps whatever array it is handed, which is why a page
 * has to be the one that knows this.
 */
export const seedOf = (state: PlaygroundState): string[] => {
  const seed = [...(PRESETS[presetOf(state)] ?? PRESETS[DEFAULT_PRESET])];
  if (!isSingle(state)) return seed;
  const picked = seed.find((value) => isSelectable(value));
  return picked === undefined ? [] : [picked];
};

export const nameOf = (state: PlaygroundState): string => {
  const name = read<string>(state, "fieldName", "");
  return name.trim() === "" ? FIELD_NAME : name;
};

export const labelOf = (state: PlaygroundState): string =>
  read(state, "label", GROUP_LABEL);

export const descriptionOf = (state: PlaygroundState): string =>
  read(state, "description", GROUP_DESCRIPTION);

/**
 * The rung the group dresses itself for. The ladder is the theme engine’s
 * (`COMPONENT_FORMATS`), `desktop` is its default, and the stage passes the
 * word straight through — it is the only way a reader can see a rung at all.
 */
export const rungOf = (
  state: PlaygroundState,
): "desktop" | "tablet" | "mobile" => {
  const raw = read<string>(state, "format", "desktop");
  return raw === "mobile" || raw === "tablet" ? raw : "desktop";
};

/**
 * `columns` arrives as a string from a choice; the kit wants a number — or
 * nothing at all. The unset answer is the honest one to offer, because it is
 * the only way to watch the rung answer the question the caller did not.
 */
export const columnsOf = (state: PlaygroundState): number | undefined => {
  const raw = read<string>(state, "columns", "").trim();
  if (raw === "") return undefined;
  const tracks = Number(raw);
  return Number.isFinite(tracks) ? tracks : undefined;
};

/**
 * What the grid resolves to, spelled out for the caption: the caller’s number
 * if there is one, and the rung’s own answer otherwise — one card per row
 * where a thumb lives, two everywhere else.
 */
export const tracksOf = (state: PlaygroundState): number =>
  columnsOf(state) ?? (rungOf(state) === "mobile" ? 1 : 2);

export const gapOf = (state: PlaygroundState): ControlSize =>
  read(state, "gap", "md");

export const sizeOf = (state: PlaygroundState): ControlSize =>
  read(state, "size", "md");

export const variantOf = (state: PlaygroundState): SurfaceVariant =>
  read(state, "variant", "elevated");

export const cornerOf = (state: PlaygroundState): SurfaceCorner =>
  read(state, "corner", "rounded-sm");

export const paddingOf = (state: PlaygroundState): SurfacePadding =>
  read(state, "padding", "sm");

export const raisedSurfaceOf = (state: PlaygroundState): boolean =>
  read(state, "raisedSurface", false);

export const pulseOf = (state: PlaygroundState): boolean =>
  read(state, "pulse", false);

export const checkboxVariantOf = (state: PlaygroundState): InputVariant =>
  read(state, "checkboxVariant", "flat");

/** An empty hue means pass nothing, so the component follows its own rule. */
const hue = <T,>(state: PlaygroundState, id: string): T | undefined => {
  const value = read<string>(state, id, "");
  return value.trim() === "" ? undefined : (value as T);
};

export const checkboxToneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "checkboxTone");
export const activeToneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "activeTone");
export const pulseToneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "pulseTone");
export const hoverColorOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "hoverColor");
export const labelToneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "labelTone");
/** `tone` has a documented default of its own, so empty means that default. */
export const toneOf = (state: PlaygroundState): SurfaceTone =>
  read(state, "tone", "blue") || "blue";

export const labelAlignOf = (state: PlaygroundState): MultiSelectPanelLabelAlign =>
  read(state, "labelAlign", "left");

export const labelVariantOf = (state: PlaygroundState): PillVariant =>
  read(state, "labelVariant", "outline");

/** The glass trio: empty means pass nothing and let Panel make the call. */
export const glassOpacityOf = (state: PlaygroundState): GlassOpacity | undefined =>
  hue<GlassOpacity>(state, "glassOpacity");
export const vibrancyOf = (state: PlaygroundState): GlassVibrancy | undefined =>
  hue<GlassVibrancy>(state, "vibrancy");
export const specularOf = (state: PlaygroundState): SpecularMode | undefined =>
  hue<SpecularMode>(state, "specularMode");

export const hostOf = (state: PlaygroundState): string =>
  read(state, "host", "none");

export const isGlassHost = (state: PlaygroundState): boolean =>
  hostOf(state) === "glass";

/** The glass trio only means something on a card you can see through. */
export const isGlassy = (state: PlaygroundState): boolean =>
  (GLASS_VARIANTS as readonly string[]).includes(variantOf(state)) ||
  isGlassHost(state);

/* ── What the stage says about itself ─────────────────────────────────────── */

/**
 * What a real form submit would carry. The kit builds the name itself — the
 * bracket suffix is what makes multiple mode a list — and an unchecked field
 * contributes nothing at all.
 */
export const submitString = (
  state: PlaygroundState,
  selected: string[],
): string => {
  const name = nameOf(state);
  const picked = selected.filter((value) => isSelectable(value));
  if (isSingle(state)) {
    return picked.length === 0
      ? "nothing — an empty radio group submits no key at all"
      : `${name}=${picked[0]}`;
  }
  return picked.length === 0
    ? "nothing — an unchecked box submits nothing"
    : picked.map((value) => `${name}[]=${value}`).join("&");
};

/** The roles the group and its cards are wearing right now. */
export const roleSentence = (state: PlaygroundState): string => {
  const total = OPTIONS.length;
  return isSingle(state)
    ? `one fieldset wearing role="radiogroup" over ${total} role="radio" cards`
    : `${total} role="checkbox" cards inside a plain fieldset`;
};

/** How many cards the Tab key can land on, by the component's own rule. */
export const tabStopCount = (state: PlaygroundState): number => {
  if (disabledOf(state)) return 0;
  const usable = OPTIONS.filter((option) => option.disabled !== true).length;
  return isSingle(state) ? Math.min(1, usable) : usable;
};

export const tabStopSentence = (state: PlaygroundState): string => {
  const stops = tabStopCount(state);
  if (stops === 0) return "no card takes the tab key at all";
  if (isSingle(state)) {
    return "Tab reaches one card — the picked one, or the first usable card while nothing is picked — and the arrows do the rest";
  }
  return `Tab reaches each of the ${stops} usable cards, which is what a checkbox group is`;
};
