import type { MultiSelectPillOption } from "@cjlapao/ui-kit";
import type {
  ControlSize,
  GlassOpacity,
  GlassVibrancy,
  PillCorner,
  PillVariant,
  SpecularMode,
  TrueColor,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * Everything the Multi Select Pills stage and its tests need to know about the
 * group they are drawing: the options it offers, which of them are selected,
 * what a form submit would carry, and which pill holds the single tab stop.
 *
 * The stage owns the selection the way a page would — pills are clicked, the
 * array comes back through `onChange` — and the controls above decide what the
 * group *is*: its mode, its words, the surface each state wears. The reports
 * below are the stage's own sentences about that array; the pill carrying
 * `aria-checked` is the kit's, and the preview test is where the two are made
 * to agree.
 */

export const STAGE_CLASS = "kit-docs-pills-stage";
/** Put on the fieldset, so a test can find the element the kit drew. */
export const FIELD_CLASS = "kit-docs-pills-group";

export const SUBMIT_REPORT = "submit";
export const ROLE_REPORT = "roles";
export const TABSTOP_REPORT = "tabstop";

/* ── The options the stage offers ─────────────────────────────────────────── */

export const OPTIONS: MultiSelectPillOption[] = [
  {
    value: "logs",
    label: "Logs",
    icon: "Server",
    description: "14-day retention",
  },
  {
    value: "metrics",
    label: "Metrics",
    icon: "BarChart",
    description: "1s resolution",
  },
  {
    value: "traces",
    label: "Traces",
    icon: "Activity",
    description: "10% sampled",
  },
  {
    value: "budgets",
    label: "Budget alerts",
    icon: "Gauge",
    description: "Needs a budget",
    disabled: true,
  },
  {
    value: "uptime",
    label: "Uptime",
    icon: "Clock",
    description: "One probe",
  },
];

/** The one option no reader can pick, which the arrow keys have to skip. */
export const DISABLED_VALUE = "budgets";

/** The first option a reader can actually reach. */
export const FIRST_USABLE_VALUE = OPTIONS.find(
  (option) => option.value !== DISABLED_VALUE,
)!.value;

/** What a reader sees on a pill, so a test can name the pill by it. */
export const LABELS: Record<string, string> = Object.fromEntries(
  OPTIONS.map((option) => [option.value, option.label]),
);

export const PRESETS: Record<string, string[]> = {
  none: [],
  one: ["logs"],
  some: ["logs", "metrics", "traces"],
  all: OPTIONS.filter((option) => !option.disabled).map((option) => option.value),
};

export const PRESET_LABELS: Record<string, string> = {
  none: "Nothing yet",
  one: "One pill",
  some: "Three pills",
  all: "Everything selectable",
};

export const DEFAULT_PRESET = "some";

/** The form field name the stage starts with; `name` is a required prop. */
export const FIELD_NAME = "resources";

/** The copy the stage opens with, which the component itself never supplies. */
export const LEGEND = "What to collect";
export const DESCRIPTION = "Each pill is the kit's Pill; a hidden input carries the value.";

/* ── Reading the state ────────────────────────────────────────────────────── */

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const boolOf = (state: PlaygroundState, id: string, fallback: boolean): boolean =>
  typeof state[id] === "boolean" ? (state[id] as boolean) : fallback;

export const presetOf = (state: PlaygroundState): string =>
  textOf(state, "preset") || DEFAULT_PRESET;

/**
 * The selection the stage opens with; the reader then clicks pills. A radio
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

export const modeOf = (state: PlaygroundState): "multiple" | "single" =>
  textOf(state, "selectionMode") === "single" ? "single" : "multiple";

export const isSingle = (state: PlaygroundState): boolean =>
  modeOf(state) === "single";

export const allowDeselectOf = (state: PlaygroundState): boolean =>
  boolOf(state, "allowDeselect", true);

export const checkmarkOf = (state: PlaygroundState): boolean =>
  boolOf(state, "checkmark", false);

export const legendOf = (state: PlaygroundState): string => textOf(state, "legend");

export const descriptionOf = (state: PlaygroundState): string =>
  textOf(state, "description");

export const nameOf = (state: PlaygroundState): string =>
  textOf(state, "fieldName") || FIELD_NAME;

export const disabledOf = (state: PlaygroundState): boolean =>
  boolOf(state, "disabled", false);

export const gapOf = (state: PlaygroundState): ControlSize =>
  (textOf(state, "gap") || "sm") as ControlSize;

export const variantOf = (state: PlaygroundState): PillVariant =>
  (textOf(state, "variant") || "solid") as PillVariant;

export const unselectedVariantOf = (state: PlaygroundState): PillVariant =>
  (textOf(state, "unselectedVariant") || "outline") as PillVariant;

export const toneOf = (state: PlaygroundState): TrueColor =>
  (textOf(state, "tone") || "blue") as TrueColor;

export const sizeOf = (state: PlaygroundState): ControlSize =>
  (textOf(state, "size") || "md") as ControlSize;

/**
 * The rung the row dresses itself for — the theme engine’s ladder
 * (`COMPONENT_FORMATS`), of which `desktop` is the default. The stage hands the
 * word straight to the component, because that is the only way a reader ever
 * sees a rung.
 */
export const rungOf = (
  state: PlaygroundState,
): "desktop" | "tablet" | "mobile" => {
  const rung = textOf(state, "format");
  return rung === "tablet" || rung === "mobile" ? rung : "desktop";
};

export const cornerOf = (state: PlaygroundState): PillCorner =>
  (textOf(state, "corner") || "full") as PillCorner;

/**
 * The three glass props have no default on this component at all — the group
 * passes whatever it is given straight to `Pill`, which brings its own rules.
 * So empty is the honest reading: the stage passes nothing and Pill decides.
 */
export const glassOpacityOf = (state: PlaygroundState): GlassOpacity | undefined =>
  (textOf(state, "glassOpacity") || undefined) as GlassOpacity | undefined;

export const vibrancyOf = (state: PlaygroundState): GlassVibrancy | undefined =>
  (textOf(state, "vibrancy") || undefined) as GlassVibrancy | undefined;

export const specularOf = (state: PlaygroundState): SpecularMode | undefined =>
  (textOf(state, "specularMode") || undefined) as SpecularMode | undefined;

export const hostOf = (state: PlaygroundState): string =>
  textOf(state, "host") || "none";

export const isGlassHost = (state: PlaygroundState): boolean =>
  hostOf(state) === "glass";

const GLASS: PillVariant[] = ["glass", "liquid-glass"];

/** Either side of the selection may be glass, and both take the glass props. */
export const isGlassy = (state: PlaygroundState): boolean =>
  GLASS.includes(variantOf(state)) || GLASS.includes(unselectedVariantOf(state));

/* ── Sentences the stage prints about the selection it holds ──────────────── */

export const isSelectable = (value: string): boolean => value !== DISABLED_VALUE;

/**
 * The query string a real form submit would carry. Multiple mode names the
 * field `name[]` because it submits a stack of checkboxes; single mode submits a
 * plain radio field, so the brackets go.
 */
export const submitString = (
  state: PlaygroundState,
  selected: string[],
): string => {
  const name = nameOf(state);
  if (selected.length === 0) {
    return isSingle(state)
      ? "nothing — an empty radio group submits no key at all"
      : "nothing — an unchecked box submits nothing";
  }
  const key = isSingle(state) ? name : `${name}[]`;
  return selected.map((value) => `${key}=${value}`).join("&");
};

/** `Logs, Metrics` — what the reader can see is selected, in click order. */
export const selectionSentence = (selected: string[]): string => {
  if (selected.length === 0) return "no pill is selected";
  const words = selected.map((value) => LABELS[value] ?? value).join(", ");
  return `${selected.length} of ${OPTIONS.length} selected — ${words}`;
};

/** The roles the kit put on the pills, and what that means for Tab. */
export const roleSentence = (state: PlaygroundState): string =>
  isSingle(state)
    ? `one fieldset wearing role="radiogroup" over ${OPTIONS.length} role="radio" pills`
    : `${OPTIONS.length} role="checkbox" pills inside a plain fieldset`;

/**
 * Which pill Tab reaches first in single mode: the selected one, or the first
 * usable one while nothing is picked. A disabled group has no tab stop at all.
 */
export const tabStopSentence = (state: PlaygroundState, selected: string[]): string => {
  if (disabledOf(state)) return "nothing is in the tab order while the group is disabled";
  if (!isSingle(state)) return "every pill is a tab stop, so there is no single one to name";
  const picked = selected.find((value) => isSelectable(value));
  if (picked !== undefined) return `the tab stop is the “${LABELS[picked]}” pill`;
  return `nothing is picked, so the tab stop is the first usable pill, “${LABELS[FIRST_USABLE_VALUE]}”`;
};
