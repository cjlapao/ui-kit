/**
 * The Icon Button playground's fixed vocabulary: the component's own defaults,
 * the option lists the controls offer, and the predicates that gate them.
 *
 * Every default here is the value in `react/src/components/IconButton.tsx`'s own
 * destructure (:98-124) — the playground may not quietly open on a different one,
 * because the Code view suppresses any attribute that equals its documented
 * default, and a playground that disagrees with the component prints a lie.
 *
 * Labels, notes and captions are reader text: they say what a lever does, never
 * which line it came from. Citations live in the page's `PropsTable`, its hint and
 * its accessibility topics.
 */

import { createElement } from "react";
import { CustomIcon } from "@cjlapao/ui-kit";
import type { TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import { trueColorOptions } from "../../shared/options";

/** The stage's own layout hook, so the preview tests can find the demo. */
export const STAGE_CLASS = "flex w-full flex-col items-start gap-4";

/** Sentinel for "do not print this attribute" — the prop's absence is the answer. */
export const NONE = "(none)";

// ── The component's defaults (IconButton.tsx:98-124) ─────────────────────────
export const ICON_DEFAULT = "Send";
export const VARIANT_DEFAULT = "icon";
export const COLOR_DEFAULT: TrueColor = "blue";
export const SIZE_DEFAULT = "md";
export const ROUNDED_DEFAULT = "full";
export const SPINNER_VARIANT_DEFAULT = "segments";
export const VIBRANCY_DEFAULT = "medium";
export const GLASS_OPACITY_DEFAULT = "clear";
export const SPECULAR_DEFAULT = "none";
export const TOOLTIP_POSITION_DEFAULT = "top";
export const TOOLTIP_DELAY_DEFAULT = 1000;
export const TYPE_DEFAULT = "button";

/** The last-resort accessible name the component hard-codes (IconButton.tsx:276). */
export const FALLBACK_NAME = "Icon button";

/** How the glyph arrives: a registry name, or an element of your own. */
export const ICON_BY_NAME = "name";
export const ICON_BY_ELEMENT = "element";
export const ELEMENT_ICON_NAME = "Rocket";
export const ELEMENT_ICON_SOURCE = `<CustomIcon icon="${ELEMENT_ICON_NAME}" size="lg" />`;

// ── Option lists ─────────────────────────────────────────────────────────────
/**
 * Every name here exists in `react/src/icons/registry.ts`. An unregistered name
 * is not a toy case in this component — it warns once and paints a lettered tile
 * (`CustomIcon.tsx:136-144`), which is worth seeing but is not something the
 * playground should be caught doing by default.
 */
export const ICON_OPTIONS: PlaygroundOption[] = [
  "Send",
  "Search",
  "Star",
  "Trash",
  "Cog",
  "Gauge",
  "Rocket",
  "Check",
].map((value) => ({ label: value, value }));

export const ICON_STYLE_OPTIONS: PlaygroundOption[] = [
  { label: "Registry name", value: ICON_BY_NAME },
  { label: "Your own element", value: ICON_BY_ELEMENT },
];

export const ROUNDED_OPTIONS: PlaygroundOption[] = [
  { label: "Md", value: "md" },
  { label: "Lg", value: "lg" },
  { label: "Xl", value: "xl" },
  { label: "Full", value: "full" },
];

/** `customSizeClass` is an escape hatch, so it is off by default. */
export const CUSTOM_SIZE_OPTIONS: PlaygroundOption[] = [
  { label: "Follow size", value: NONE },
  { label: "h-14 w-14", value: "h-14 w-14" },
  { label: "size-6", value: "size-6" },
];

export const SPINNER_VARIANT_OPTIONS: PlaygroundOption[] = [
  { label: "Segments", value: "segments" },
  { label: "Solid", value: "solid" },
];

/** `spinnerColor`'s absence is a real answer: it follows `color` (:152-153). */
export const SPINNER_COLOR_OPTIONS: PlaygroundOption[] = [
  { label: "Follow the tone", value: NONE },
  ...trueColorOptions,
];

/** Same for `accentColor`: omitted, the accent follows `color` (:131). */
export const ACCENT_COLOR_OPTIONS: PlaygroundOption[] = [
  { label: "Same as the tone", value: NONE },
  ...trueColorOptions,
];

/**
 * `iconColor` is a raw CSS colour, so there is no palette to pick from — these are
 * literal values the reader could type, plus the one that means "inherit". A tone
 * name is not a colour here: `style={{ color: "emerald" }}` is dropped by the
 * browser, so the swatch only ever offers strings CSS actually understands.
 */
export const ICON_COLOR_OPTIONS: PlaygroundOption[] = [
  { label: "Inherit the button", value: NONE },
  { label: "#e11d48", value: "#e11d48" },
  { label: "currentColor", value: "currentColor" },
  { label: "var(--color-emerald-500)", value: "var(--color-emerald-500)" },
];

export const TOOLTIP_POSITION_OPTIONS: PlaygroundOption[] = [
  "top",
  "bottom",
  "left",
  "right",
].map((value) => ({ label: value, value }));

export const TYPE_OPTIONS: PlaygroundOption[] = [
  { label: TYPE_DEFAULT, value: TYPE_DEFAULT },
  { label: "submit", value: "submit" },
  { label: "reset", value: "reset" },
];

// ── Predicates ───────────────────────────────────────────────────────────────
export const choiceValue = (
  state: PlaygroundState,
  id: string,
  fallback: string,
): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

/** `variant="glass"` auto-enables the glass path (:156). */
export const isGlass = (state: PlaygroundState): boolean =>
  state.glass === true || choiceValue(state, "variant", VARIANT_DEFAULT) === "glass";

export const isLoading = (state: PlaygroundState): boolean => state.loading === true;

export const isDisabled = (state: PlaygroundState): boolean =>
  state.disabled === true || isLoading(state);

export const hasTooltip = (state: PlaygroundState): boolean =>
  typeof state.tooltip === "string" && state.tooltip.trim() !== "";

export const usesElementIcon = (state: PlaygroundState): boolean =>
  choiceValue(state, "iconStyle", ICON_BY_NAME) === ICON_BY_ELEMENT;

/** `accentColor` also overrides the active colour (:168,:170), so `active` opens it too. */
export const showsAccentColor = (state: PlaygroundState): boolean =>
  state.accent === true || state.active === true;

/** The spinner's own knobs only mean anything while it is painted (:265-271). */
export const showsSpinnerOptions = (state: PlaygroundState): boolean => isLoading(state);

/** Vibrancy, fill and specular only paint on glass (:177-201). */
export const showsGlassOptions = (state: PlaygroundState): boolean => isGlass(state);

/**
 * What the stage says under the button. The preview is the page's claim, so these
 * sentences are the ones the tests assert verbatim.
 */
export const stageCaption = (state: PlaygroundState): string => {
  if (isLoading(state)) {
    return "Loading swaps the glyph for a spinner and sets the real disabled attribute — so the button leaves the tab order — while dropping the usual 50% dim, because a faded spinner is a spinner nobody can see.";
  }
  if (state.disabled === true) {
    return "Disabled is the real attribute, not a look: no click, no focus, and the button drops out of the tab order.";
  }
  if (isGlass(state)) {
    return "Glass drops the variant’s opaque fill and paints its own chrome — fill, vibrancy, rim, focus ring. The specular overlay exists only while glass is on; the same value on an opaque button paints nothing.";
  }
  if (usesElementIcon(state)) {
    return "The glyph is an element, not a registry name: the kit clones it and merges its own size classes into its className, so the button still controls how big the icon is.";
  }
  if (state.accent === true) {
    return "Accent takes the fill away and puts a ring in its place. It wins over active and over the variant — three levers, one class list, and this one is first.";
  }
  if (state.active === true) {
    return "Active replaces the variant’s colour classes with the theme’s persistent “on” state — and while the button is disabled or loading it keeps the fill but loses the hover step.";
  }
  if (!hasName(state)) {
    return "No srLabel and no aria-label, yet the button is not nameless: a screen-only span falls back to “Icon button”. Give it a name and that same text becomes the native title too.";
  }
  return "One square, one glyph, one name. The button’s type is button, so it never submits the form around it unless you ask it to.";
};

/** True when the caller has supplied a name through either channel. */
export const hasName = (state: PlaygroundState): boolean =>
  (typeof state.srLabel === "string" && state.srLabel.trim() !== "") ||
  (typeof state.ariaLabel === "string" && state.ariaLabel.trim() !== "");

/** The element the preview renders when the icon arrives as markup. */
export const elementIcon = (): ReturnType<typeof createElement> =>
  createElement(CustomIcon, { icon: ELEMENT_ICON_NAME, size: "lg" });
