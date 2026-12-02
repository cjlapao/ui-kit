import type { ReactElement } from "react";
import { createElement } from "react";
import { CustomIcon } from "@cjlapao/ui-kit";
import { trueColorOptions } from "../../shared/options";
import type {
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";

/**
 * The stage's shared vocabulary: what the playground calls each value, which
 * values mean "the component's own answer", and what the stage says out loud
 * under the control. Every string here is a claim about
 * `react/src/components/ExpandableButton.tsx` (or `react/src/styles.css`, which
 * owns the reveal) and is cited where it is asserted.
 */

export const STAGE_CLASS = "flex w-full flex-col items-start gap-4";

/** The sentinel for "the component decides" — never printed, never passed. */
export const NONE = "(none)";

export const ICON_DEFAULT = "Send";
export const LABEL_DEFAULT = "New message";
export const VARIANT_DEFAULT = "icon";
export const COLOR_DEFAULT = "blue";
export const SIZE_DEFAULT = "md";
export const ROUNDED_DEFAULT = "full";
export const SPINNER_VARIANT_DEFAULT = "segments";
export const VIBRANCY_DEFAULT = "medium";
export const GLASS_OPACITY_DEFAULT = "clear";
export const SPECULAR_DEFAULT = "none";
export const EXPAND_ON_DEFAULT = "hover";
export const COLLAPSE_DELAY_DEFAULT = 500;
export const SPRING_DEFAULT = "bouncy";
export const ICON_MOTION_DEFAULT = "pop-tilt";
export const LABEL_PLACEMENT_DEFAULT = "after";
export const TOOLTIP_POSITION_DEFAULT = "top";
export const TYPE_DEFAULT = "button";
export const FALLBACK_NAME = "Expandable button";

/**
 * Names the kit's own icon registry has (`react/src/icons/registry.ts:192,:441`
 * and friends), so every glyph in this list paints a real svg rather than
 * falling back to the lettered tile (`CustomIcon.tsx:136-144`).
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
  { label: "A registry name", value: "name" },
  { label: "Your own element", value: "element" },
];

export const ELEMENT_ICON_NAME = "Rocket";
export const ELEMENT_ICON_SOURCE = '<CustomIcon icon="Rocket" size="lg" />';

export const ROUNDED_OPTIONS: PlaygroundOption[] = [
  "md",
  "lg",
  "xl",
  "full",
].map((value) => ({ label: value, value }));

export const CUSTOM_SIZE_OPTIONS: PlaygroundOption[] = [
  { label: "(none)", value: NONE },
  { label: "h-14 w-14", value: "h-14 w-14" },
  { label: "size-6", value: "size-6" },
];

export const SPINNER_VARIANT_OPTIONS: PlaygroundOption[] = [
  { label: "segments", value: "segments" },
  { label: "solid", value: "solid" },
];

/** `spinnerColor`'s absence is a real answer: it follows `color` (:273-274). */
export const SPINNER_COLOR_OPTIONS: PlaygroundOption[] = [
  { label: "Follow the tone", value: NONE },
  ...trueColorOptions,
];

/** `accentColor` has two jobs, and neither needs `accent` to be on (:251-267). */
export const ACCENT_COLOR_OPTIONS: PlaygroundOption[] = [
  { label: "Same as the tone", value: NONE },
  ...trueColorOptions,
];

/**
 * `iconColor` is a raw CSS colour (:430-434), so the swatch only ever offers
 * strings CSS understands — a tone name is dropped by the browser, which makes
 * the control a lie.
 */
export const ICON_COLOR_OPTIONS: PlaygroundOption[] = [
  { label: "Inherit the button", value: NONE },
  { label: "#e11d48", value: "#e11d48" },
  { label: "currentColor", value: "currentColor" },
  { label: "var(--color-emerald-500)", value: "var(--color-emerald-500)" },
];

/**
 * `springDuration` overrides the preset's own number (:412), so "unset" is a
 * value the reader has to be able to pick. The listed durations are the four
 * presets' (`common/theme/springs.ts:29-35`) plus one deliberately slow one.
 */
export const SPRING_DURATION_OPTIONS: PlaygroundOption[] = [
  { label: "The preset's own", value: NONE },
  { label: "320 ms", value: "320" },
  { label: "380 ms", value: "380" },
  { label: "600 ms", value: "600" },
  { label: "900 ms", value: "900" },
  { label: "1500 ms", value: "1500" },
];

/** `fadeDuration` falls back to the stylesheet's 300ms (:413-415, styles.css:1110). */
export const FADE_DURATION_OPTIONS: PlaygroundOption[] = [
  { label: "The stylesheet's 300 ms", value: NONE },
  { label: "1 ms — arrives, no fade", value: "1" },
  { label: "150 ms", value: "150" },
  { label: "300 ms", value: "300" },
  { label: "600 ms", value: "600" },
];

/**
 * `expanded` is a tri-state in the component: `undefined` means the control
 * answers to its trigger, a boolean means the caller owns it outright (:309).
 */
export const EXPANDED_OPTIONS: PlaygroundOption[] = [
  { label: "Uncontrolled", value: NONE },
  { label: "true — held open", value: "true" },
  { label: "false — held shut", value: "false" },
];

/** CSS lengths, because the component hands these straight to custom properties. */
export const LABEL_GAP_OPTIONS: PlaygroundOption[] = [
  { label: "The stylesheet's 0.6em", value: NONE },
  { label: "0.25em", value: "0.25em" },
  { label: "1em", value: "1em" },
  { label: "24px", value: "24px" },
];

export const LABEL_SLIDE_OPTIONS: PlaygroundOption[] = [
  { label: "The stylesheet's 0.8em", value: NONE },
  { label: "0 — fades in place", value: "0" },
  { label: "1.5em", value: "1.5em" },
  { label: "2rem", value: "2rem" },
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

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "").trim();

export const choiceValue = (state: PlaygroundState, id: string): string =>
  text(state, id) === NONE ? "" : text(state, id);

export const usesElementIcon = (state: PlaygroundState): boolean =>
  text(state, "iconStyle") === "element";

export const isLoading = (state: PlaygroundState): boolean =>
  state.loading === true;

export const isDisabled = (state: PlaygroundState): boolean =>
  state.disabled === true;

export const hasTooltip = (state: PlaygroundState): boolean =>
  text(state, "tooltip") !== "";

export const isControlled = (state: PlaygroundState): boolean =>
  text(state, "expanded") !== NONE && text(state, "expanded") !== "";

export const isClickMode = (state: PlaygroundState): boolean =>
  text(state, "expandOn") === "click";

export const isAlwaysMode = (state: PlaygroundState): boolean =>
  text(state, "expandOn") === "always";

/** The component's own `ownsOpenState` (:316). */
export const ownsOpenState = (state: PlaygroundState): boolean =>
  isControlled(state) || isClickMode(state) || isAlwaysMode(state);

/** The component's own `cssHover` (:323-324) — what the hit box and grace period hang off. */
export const isHoverDriven = (state: PlaygroundState): boolean => {
  if (ownsOpenState(state)) return false;
  const trigger = text(state, "expandOn");
  return trigger === "hover" || trigger === "hover+focus";
};

/** The component's own `cssFocus` (:325-326). */
export const isFocusDriven = (state: PlaygroundState): boolean => {
  if (ownsOpenState(state)) return false;
  const trigger = text(state, "expandOn");
  return trigger === "focus" || trigger === "hover+focus";
};

export const isGlass = (state: PlaygroundState): boolean =>
  state.glass === true || text(state, "variant") === "glass";

export const showsGlassOptions = isGlass;

export const showsSpinnerOptions = isLoading;

export const showsTooltipOptions = hasTooltip;

/** `defaultExpanded` only seeds the uncontrolled click mode (:223,:310). */
export const showsDefaultExpanded = (state: PlaygroundState): boolean =>
  isClickMode(state) && !isControlled(state);

export const showsCollapseDelay = isHoverDriven;

export const showsFocusKnobs = (state: PlaygroundState): boolean =>
  isFocusDriven(state) || isHoverDriven(state);

// ── The caption ──────────────────────────────────────────────────────────────

/**
 * What the stage says under the control: one sentence per live behaviour, in the
 * reader's language. The line numbers that back each sentence sit in the comment
 * above it and in the page's `PropsTable` — the caption is preview text, so it
 * does not carry them.
 */
export const stageCaption = (state: PlaygroundState): string => {
  // loading: data-icon-motion="none" (:528), disabled={disabled||loading} (:531),
  // spinner replaces the glyph inside an aria-hidden span (:586-593).
  if (isLoading(state)) {
    return "Loading swaps the glyph for a spinner, forces the glyph motion to none, and sets the real disabled attribute — so the pointer and the keyboard cannot open it. The spinner rides inside an aria-hidden slot, so the name a screen reader announces never moves.";
  }
  // disabled: the attribute (:531), handlers bail (:541,:551), every open selector
  // says :not(:disabled) (styles.css:1266-1274).
  if (isDisabled(state)) {
    return "Disabled is the real attribute, not a look. The hover and focus handlers bail out before they touch the open state, and every open rule in the stylesheet excludes a disabled button — so there is no pointer trick that opens this label.";
  }
  // controlled: triggers off (:313-316, :323-326), the callback only reports a composite change (:340-351).
  if (isControlled(state)) {
    return "A caller-set expanded owns the control outright: the hover and focus triggers are switched off, glyph included. And because the caller is the one deciding, onExpandedChange stays silent — a callback that reports someone else's decision is a lie.";
  }
  // always: openAttribute is true from the first paint (:317-322), and the reset effect seeds reportedRef so nothing is announced (:337-339,:367-369).
  if (isAlwaysMode(state)) {
    return "“Always” renders the control open from the first paint: its open attributes are true and never change, and onExpandedChange reports nothing, because nothing ever changed.";
  }
  // click: aria-expanded on the button (:533), cssHover/cssFocus false (:323-326),
  // handleClick toggles (:486-493).
  if (isClickMode(state)) {
    return "Click owns the open state, so this is the trigger that puts aria-expanded on the button. Enter and Space arrive as clicks on the native <button>, and the pointer is switched off entirely — a mouse hover cannot open what a click owns.";
  }
  // focus-only: CSS :focus (:1240) gated by data-expand-focus (:526), the focus bookkeeping at :558-570.
  if (isFocusDriven(state) && !isHoverDriven(state)) {
    return "Focus alone reveals the label, and any focus counts — pointer or keyboard. The stylesheet does the opening; the component only keeps the state in step so onExpandedChange can report it.";
  }
  // glass: glassClass drops the fill (:281-288), overlay only under glass (:290-305).
  if (isGlass(state)) {
    return "Glass drops the variant’s fill and paints its own chrome — text colour, rim, focus ring and vibrancy. The specular overlay exists nowhere but here: on an opaque button it would be a highlight painted over a solid fill.";
  }
  // element icon: renderIcon clones with the button's size classes (:423-427).
  if (usesElementIcon(state)) {
    return "The glyph is an element, not a registry name: the kit clones it and merges its own size classes into its className, so the control still decides how big the glyph is.";
  }
  // Track: .eb-label-track 0fr→1fr (styles.css:1212-1217). Name: :462-463, :562.
  // Hover grace: :369-379; hit box: styles.css:1138-1142. Placement: :1239-1246.
  // Elevate: :1250-1256. Squish: :1259-1261.
  const pieces = [
    "One circle at rest, one label waiting behind it on a grid column that starts at zero width.",
    usesElementIcon(state)
      ? ""
      : "Its name is already decided — aria-label, then srLabel, then the label text — and repeated in a screen-only span that never disappears.",
    isHoverDriven(state)
      ? "Hover is React state with a grace period before it lets go, inside a hit box wide enough that the rounded corners stay live."
      : "",
    text(state, "labelPlacement") === "before"
      ? "The label leads and the glyph follows, which also flips the side the gap and the run-up sit on."
      : "",
    state.elevate === true
      ? "Elevate rests on a shadow and deepens it on the same open switch."
      : "",
    // Reserved: the donor lives at :622-645, its own rules at styles.css:1147-1176.
    state.reserved === true
      ? "Reserved keeps the lane the label will need: an invisible copy of the control is held open in the same cell, so the row never resizes under the pointer — and the whole lane, not just the circle, is what the cursor can catch."
      : "",
    state.squish === false
      ? "Squish is off, so the press loses its scale-down."
      : "",
  ].filter(Boolean);
  return pieces.join(" ");
};

/**
 * The element icon, built once so the preview and the snippet agree. The kit's own
 * renderer clones it and merges the button's size classes into its className
 * (`react/src/utils/renderIcon.tsx:21-26`), which is why a caller's element still
 * comes out the right size.
 */
export const elementIcon = (): ReactElement =>
  createElement(CustomIcon, { icon: ELEMENT_ICON_NAME, size: "lg" });
