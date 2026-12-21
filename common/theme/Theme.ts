// Defined here (not in components/Button) so this module stays free of
// framework-specific imports — the Vue kit re-uses it as-is. Button re-exports
// it, keeping the public API unchanged.
import {
  getGlassFillClass,
  getSurfaceGlassFillClass,
  type GlassOpacity,
} from "./glass";
import { getSurfaceTransparencyClasses, type SurfaceTransparency } from "./surfaceTransparency";
export { SURFACE_TRANSPARENCIES, resolveSurfaceTransparency, getSurfaceTransparencyClasses, type SurfaceTransparency } from "./surfaceTransparency";
export { COMPONENT_FORMATS, type ComponentFormat } from "./ComponentFormat";

/**
 * The button ladder, quietest fill last-but-one:
 *
 * `solid` (saturated) · `soft` (tinted, rimmed) · `outline` (rim, no fill) ·
 * `ghost` (no fill until the pointer arrives) · `simple` (`ghost`'s wash
 * already on at rest, no rim) · `link` / `clear` (text only) · `icon` (the
 * square affordance) · `glass` (frosted).
 *
 * `ghost` and `simple` are the same ladder one rung apart: `simple`'s rest
 * fill is `ghost`'s hover fill, which is why their hover tokens are one step
 * apart and never a copy of each other. See `simpleFillShades` for the rungs.
 */
export const BUTTON_VARIANTS = [
  "solid",
  "soft",
  "outline",
  "ghost",
  "simple",
  "link",
  "clear",
  "icon",
  "glass",
] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];

/** Label weight. Derived from the runtime list for the same reason. */
export const BUTTON_WEIGHTS = ["normal", "medium", "semibold", "bold"] as const;
export type ButtonWeight = (typeof BUTTON_WEIGHTS)[number];

/**
 * The 21 Tailwind palette colours the kit supports.
 *
 * `TrueColor` is derived from this array rather than declared alongside it, so
 * the runtime list and the type can never drift — adding a colour here adds it
 * to the type, the generated theme, and every consumer that enumerates colours.
 */
export const TRUE_COLORS = [
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "rose",
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
] as const;

/**
 * TrueColor is the only valid color type in the ui-kit theme system.
 * All components, tokens, and utilities must use TrueColor exclusively.
 */
export type TrueColor = (typeof TRUE_COLORS)[number];

/** Container tint is independent of control/status accent colors. */
export type SurfaceTone = TrueColor | "none";
export const SURFACE_TONES = ["none", ...TRUE_COLORS] as const;
/** A non-tinted surface still needs a real color for controls and focus cues. */
export const getSurfaceAccentColor = (tone: SurfaceTone): TrueColor => tone === "none" ? "neutral" : tone;

/**
 * The fill class for a dot/swatch of each TrueColor: the 500 step in light
 * mode, the 400 step in dark. Literal per colour — never interpolated — so
 * Tailwind's scanner always sees them; the helper is what components share.
 */
export const TRUE_COLOR_DOT_CLASSES: Record<TrueColor, string> = {
  red: "bg-red-500 dark:bg-red-400",
  orange: "bg-orange-500 dark:bg-orange-400",
  amber: "bg-amber-500 dark:bg-amber-400",
  yellow: "bg-yellow-500 dark:bg-yellow-400",
  lime: "bg-lime-500 dark:bg-lime-400",
  green: "bg-green-500 dark:bg-green-400",
  emerald: "bg-emerald-500 dark:bg-emerald-400",
  teal: "bg-teal-500 dark:bg-teal-400",
  cyan: "bg-cyan-500 dark:bg-cyan-400",
  sky: "bg-sky-500 dark:bg-sky-400",
  blue: "bg-blue-500 dark:bg-blue-400",
  indigo: "bg-indigo-500 dark:bg-indigo-400",
  violet: "bg-violet-500 dark:bg-violet-400",
  purple: "bg-purple-500 dark:bg-purple-400",
  fuchsia: "bg-fuchsia-500 dark:bg-fuchsia-400",
  rose: "bg-rose-500 dark:bg-rose-400",
  slate: "bg-slate-500 dark:bg-slate-400",
  gray: "bg-gray-500 dark:bg-gray-400",
  zinc: "bg-zinc-500 dark:bg-zinc-400",
  neutral: "bg-neutral-500 dark:bg-neutral-400",
  stone: "bg-stone-500 dark:bg-stone-400",
};

/** Dot/swatch fill for a TrueColor. */
export function getTrueColorDotClass(tone: TrueColor): string {
  return TRUE_COLOR_DOT_CLASSES[tone];
}

/**
 * The fill class for a **sub-row** dot: one step off the parent's dot in
 * both directions — `600` in light (darker than the row's 500), `300` in
 * dark (lighter than the row's 400). A nested item that inherits its
 * parent's tone still reads as one level in, because no sub-dot ever sits
 * at the same step as the dot above it. Literal per colour, as above.
 */
export const TRUE_COLOR_SUB_DOT_CLASSES: Record<TrueColor, string> = {
  red: "bg-red-600 dark:bg-red-300",
  orange: "bg-orange-600 dark:bg-orange-300",
  amber: "bg-amber-600 dark:bg-amber-300",
  yellow: "bg-yellow-600 dark:bg-yellow-300",
  lime: "bg-lime-600 dark:bg-lime-300",
  green: "bg-green-600 dark:bg-green-300",
  emerald: "bg-emerald-600 dark:bg-emerald-300",
  teal: "bg-teal-600 dark:bg-teal-300",
  cyan: "bg-cyan-600 dark:bg-cyan-300",
  sky: "bg-sky-600 dark:bg-sky-300",
  blue: "bg-blue-600 dark:bg-blue-300",
  indigo: "bg-indigo-600 dark:bg-indigo-300",
  violet: "bg-violet-600 dark:bg-violet-300",
  purple: "bg-purple-600 dark:bg-purple-300",
  fuchsia: "bg-fuchsia-600 dark:bg-fuchsia-300",
  rose: "bg-rose-600 dark:bg-rose-300",
  slate: "bg-slate-600 dark:bg-slate-300",
  gray: "bg-gray-600 dark:bg-gray-300",
  zinc: "bg-zinc-600 dark:bg-zinc-300",
  neutral: "bg-neutral-600 dark:bg-neutral-300",
  stone: "bg-stone-600 dark:bg-stone-300",
};

/** Sub-row dot fill for a TrueColor — one step off `getTrueColorDotClass`. */
export function getTrueColorSubDotClass(tone: TrueColor): string {
  return TRUE_COLOR_SUB_DOT_CLASSES[tone];
}

/** The hover pair a sub-row wears: its row wash and its dot lift. */
export type SubItemHoverClasses = {
  /** The row wash — the hue at full strength, alpha doing the loudness. */
  wash: string;
  /** The dot lift: resting shift steps to the full dot step on hover. */
  dot: string;
};

/**
 * The hover grammar for an `ActivityFeed` sub-row. The wash never leaves
 * the veil: the sub rests on the nested panels' `black/[0.04]` (light) /
 * `white/[0.04]` (dark) depth step, and the hover paints the tone over it
 * with alpha (`{c}-500/15` light, `{c}-500/20` dark) — the same grammar at
 * both ends. The plain-depth solid `{c}-100` was measured for panels at
 * rest on white, and here it swapped a 4% veil for a full pastel: the
 * light-mode jump read as glare while the dark side, which had stayed a
 * veil, looked right. The dot lifts to the full-strength
 * `getTrueColorDotClass` steps, so a hovered sub-row's dot temporarily
 * becomes what a main-row dot always is. Template-literal classes, so all
 * four shapes need `@source inline()` lines in
 * `scripts/generate-safelist.mjs`; `themeSafelist.test.ts` walks this
 * getter per tone.
 */
export const getSubItemHoverClasses = (tone: TrueColor): SubItemHoverClasses => ({
  wash: `hover:bg-${tone}-500/15 dark:hover:bg-${tone}-500/20`,
  dot: `group-hover:bg-${tone}-500 dark:group-hover:bg-${tone}-400`,
});

/**
 * The ink class for a TrueColor: the 500 step in light mode, the 400 step
 * in dark — what SVG strokes (`stroke-current`) and legends use where a
 * fill class would not apply. Literal per colour, as above.
 */
export const TRUE_COLOR_TEXT_CLASSES: Record<TrueColor, string> = {
  red: "text-red-500 dark:text-red-400",
  orange: "text-orange-500 dark:text-orange-400",
  amber: "text-amber-500 dark:text-amber-400",
  yellow: "text-yellow-500 dark:text-yellow-400",
  lime: "text-lime-500 dark:text-lime-400",
  green: "text-green-500 dark:text-green-400",
  emerald: "text-emerald-500 dark:text-emerald-400",
  teal: "text-teal-500 dark:text-teal-400",
  cyan: "text-cyan-500 dark:text-cyan-400",
  sky: "text-sky-500 dark:text-sky-400",
  blue: "text-blue-500 dark:text-blue-400",
  indigo: "text-indigo-500 dark:text-indigo-400",
  violet: "text-violet-500 dark:text-violet-400",
  purple: "text-purple-500 dark:text-purple-400",
  fuchsia: "text-fuchsia-500 dark:text-fuchsia-400",
  rose: "text-rose-500 dark:text-rose-400",
  slate: "text-slate-500 dark:text-slate-400",
  gray: "text-gray-500 dark:text-gray-400",
  zinc: "text-zinc-500 dark:text-zinc-400",
  neutral: "text-neutral-500 dark:text-neutral-400",
  stone: "text-stone-500 dark:text-stone-400",
};

/** Ink (stroke/text) class for a TrueColor. */
export function getTrueColorTextClass(tone: TrueColor): string {
  return TRUE_COLOR_TEXT_CLASSES[tone];
}

/**
 * Identity-chip skins for a TrueColor, as `AvatarGroup` paints them.
 * Literal per colour, as the two maps above.
 *
 * `fill`/`ink` is the kit's glyph-fill rule — the pairing the Stepper
 * documents: a saturated `-700`/`-400` disc carrying white ink in the light
 * scheme and `-950` ink in the dark one, the recipe that keeps initials
 * legible on yellow and lime where the dot step (500/400) is not.
 *
 * `wash`/`washInk` is the same tone as a solid quiet pad — the `-100` step
 * in the light scheme, `-900` in the dark one, with the ink lifted to the
 * pill-soft pair — for the chip behind an icon glyph or under a transparent
 * logo, where the tone should brand the chip, not outshout the artwork.
 * Solid, not a translucent `/10`–`/15` wash: over the overlap the alpha
 * muddied the dark scheme and let neighbouring chips bleed through.
 */
export const TRUE_COLOR_CHIP_CLASSES: Record<
  TrueColor,
  { fill: string; ink: string; wash: string; washInk: string }
> = {
  red: {
    fill: "bg-red-700 dark:bg-red-400",
    ink: "text-white dark:text-red-950",
    wash: "bg-red-100 dark:bg-red-900",
    washInk: "text-red-700 dark:text-red-100",
  },
  orange: {
    fill: "bg-orange-700 dark:bg-orange-400",
    ink: "text-white dark:text-orange-950",
    wash: "bg-orange-100 dark:bg-orange-900",
    washInk: "text-orange-700 dark:text-orange-100",
  },
  amber: {
    fill: "bg-amber-700 dark:bg-amber-400",
    ink: "text-white dark:text-amber-950",
    wash: "bg-amber-100 dark:bg-amber-900",
    washInk: "text-amber-700 dark:text-amber-100",
  },
  yellow: {
    fill: "bg-yellow-700 dark:bg-yellow-400",
    ink: "text-white dark:text-yellow-950",
    wash: "bg-yellow-100 dark:bg-yellow-900",
    washInk: "text-yellow-700 dark:text-yellow-100",
  },
  lime: {
    fill: "bg-lime-700 dark:bg-lime-400",
    ink: "text-white dark:text-lime-950",
    wash: "bg-lime-100 dark:bg-lime-900",
    washInk: "text-lime-700 dark:text-lime-100",
  },
  green: {
    fill: "bg-green-700 dark:bg-green-400",
    ink: "text-white dark:text-green-950",
    wash: "bg-green-100 dark:bg-green-900",
    washInk: "text-green-700 dark:text-green-100",
  },
  emerald: {
    fill: "bg-emerald-700 dark:bg-emerald-400",
    ink: "text-white dark:text-emerald-950",
    wash: "bg-emerald-100 dark:bg-emerald-900",
    washInk: "text-emerald-700 dark:text-emerald-100",
  },
  teal: {
    fill: "bg-teal-700 dark:bg-teal-400",
    ink: "text-white dark:text-teal-950",
    wash: "bg-teal-100 dark:bg-teal-900",
    washInk: "text-teal-700 dark:text-teal-100",
  },
  cyan: {
    fill: "bg-cyan-700 dark:bg-cyan-400",
    ink: "text-white dark:text-cyan-950",
    wash: "bg-cyan-100 dark:bg-cyan-900",
    washInk: "text-cyan-700 dark:text-cyan-100",
  },
  sky: {
    fill: "bg-sky-700 dark:bg-sky-400",
    ink: "text-white dark:text-sky-950",
    wash: "bg-sky-100 dark:bg-sky-900",
    washInk: "text-sky-700 dark:text-sky-100",
  },
  blue: {
    fill: "bg-blue-700 dark:bg-blue-400",
    ink: "text-white dark:text-blue-950",
    wash: "bg-blue-100 dark:bg-blue-900",
    washInk: "text-blue-700 dark:text-blue-100",
  },
  indigo: {
    fill: "bg-indigo-700 dark:bg-indigo-400",
    ink: "text-white dark:text-indigo-950",
    wash: "bg-indigo-100 dark:bg-indigo-900",
    washInk: "text-indigo-700 dark:text-indigo-100",
  },
  violet: {
    fill: "bg-violet-700 dark:bg-violet-400",
    ink: "text-white dark:text-violet-950",
    wash: "bg-violet-100 dark:bg-violet-900",
    washInk: "text-violet-700 dark:text-violet-100",
  },
  purple: {
    fill: "bg-purple-700 dark:bg-purple-400",
    ink: "text-white dark:text-purple-950",
    wash: "bg-purple-100 dark:bg-purple-900",
    washInk: "text-purple-700 dark:text-purple-100",
  },
  fuchsia: {
    fill: "bg-fuchsia-700 dark:bg-fuchsia-400",
    ink: "text-white dark:text-fuchsia-950",
    wash: "bg-fuchsia-100 dark:bg-fuchsia-900",
    washInk: "text-fuchsia-700 dark:text-fuchsia-100",
  },
  rose: {
    fill: "bg-rose-700 dark:bg-rose-400",
    ink: "text-white dark:text-rose-950",
    wash: "bg-rose-100 dark:bg-rose-900",
    washInk: "text-rose-700 dark:text-rose-100",
  },
  slate: {
    fill: "bg-slate-700 dark:bg-slate-400",
    ink: "text-white dark:text-slate-950",
    wash: "bg-slate-100 dark:bg-slate-900",
    washInk: "text-slate-700 dark:text-slate-100",
  },
  gray: {
    fill: "bg-gray-700 dark:bg-gray-400",
    ink: "text-white dark:text-gray-950",
    wash: "bg-gray-100 dark:bg-gray-900",
    washInk: "text-gray-700 dark:text-gray-100",
  },
  zinc: {
    fill: "bg-zinc-700 dark:bg-zinc-400",
    ink: "text-white dark:text-zinc-950",
    wash: "bg-zinc-100 dark:bg-zinc-900",
    washInk: "text-zinc-700 dark:text-zinc-100",
  },
  neutral: {
    fill: "bg-neutral-700 dark:bg-neutral-400",
    ink: "text-white dark:text-neutral-950",
    wash: "bg-neutral-100 dark:bg-neutral-900",
    washInk: "text-neutral-700 dark:text-neutral-100",
  },
  stone: {
    fill: "bg-stone-700 dark:bg-stone-400",
    ink: "text-white dark:text-stone-950",
    wash: "bg-stone-100 dark:bg-stone-900",
    washInk: "text-stone-700 dark:text-stone-100",
  },
};

/** Identity-chip skins (initials fill/ink, icon wash/washInk) for a TrueColor. */
export function getTrueColorChipClasses(tone: TrueColor): {
  fill: string;
  ink: string;
  wash: string;
  washInk: string;
} {
  return TRUE_COLOR_CHIP_CLASSES[tone];
}

/**
 * Shared size type used across all frameworks and components.
 * Replaces both the old ThemeSize (dead code) and ModalSize.
 */
export type Size =
  | "xs"
  | "sm"
  | "md"
  | "lg"
  | "xl"
  | "xxl"
  | "xxxl"
  | "2xl"
  | "3xl"
  | "full";

/**
 * The size scale every interactive control shares. Derived from the runtime
 * list so the two cannot drift, and so demos/docs can enumerate it.
 */
export const CONTROL_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
export type ControlSize = (typeof CONTROL_SIZES)[number];

/**
 * The two layouts a linear control can take.
 *
 * This union was declared independently in `Slider`, `Rating`, `AppDivider`,
 * `Stepper` and `Tabs` (five names for one scale), so a rename or addition in
 * the theme would never reach any of them. It lives here once; each control
 * keeps its own alias (`SliderOrientation`, …) so call sites and the barrels
 * are unaffected.
 */
export const ORIENTATIONS = ["horizontal", "vertical"] as const;
export type Orientation = (typeof ORIENTATIONS)[number];

/**
 * The geometry of an interactive control at each shared size.
 *
 * Every control in the trigger family needs the same answer to "how big is the
 * icon, the box, the spinner at this size". That table was copy-pasted into
 * `Button` (text padding, icon-only padding, icon and spinner sizes) and
 * `IconButton` (square box, icon, `<Spinner>` size) — two copies of one scale,
 * drifting independently. It lives here once; the components import it.
 */
export type ControlSizeTokens = {
  /**
   * Font size, line box and padding of a labelled control.
   *
   * The `leading-*` is not decoration and must not be dropped: it pins the
   * label's line box to the *same row's* `icon` box. A labelled control is a
   * flex row and its height is the tallest item plus the vertical padding —
   * with the bare type scale's line height the glyph is the taller item
   * (`md`: 24 vs 20), so a Button carrying a `leadingIcon` stood 4px above an
   * identical label-only Button beside it, and every control that never
   * carries a glyph read as the small one in the row (the FilterBar's ghost
   * "Clear all" beside its outline "Add filter"). Equal line box and glyph
   * box means the presence of an icon changes the control's *width* only —
   * which is also what `box` already promises the square family.
   *
   * Keep the pair in step when a size's `icon` changes: leading-4/5/6/7/8
   * is h-4/5/6/7/8, one class per rung. `Button.test.tsx` asserts Button
   * emits every token here, so a silent drop is a red test, not a drift.
   */
  text: string;
  /** Padding of a square (icon-only) control. */
  iconOnly: string;
  /** Fixed box of a square control (`IconButton`). */
  box: string;
  /** Space between an icon and its label. */
  gap: string;
  /** Icon dimensions at this control size — identical across controls. */
  icon: string;
  /** Dimensions of the inline spinner inside a labelled control. */
  spinner: string;
  /** Size to pass to `<Spinner>` inside a square control. */
  spinnerSize: ControlSize;
};

const controlSizeTokens: Record<ControlSize, ControlSizeTokens> = {
  xs: {
    text: "px-2 py-1 text-xs leading-4",
    iconOnly: "p-1.5 text-xs",
    box: "h-7 w-7 leading-none",
    gap: "gap-1.5",
    icon: "h-4 w-4",
    spinner: "h-4 w-4",
    spinnerSize: "xs",
  },
  sm: {
    text: "px-3 py-2 text-xs leading-5",
    iconOnly: "p-2 text-xs",
    box: "h-8 w-8 leading-none",
    gap: "gap-1.5",
    icon: "h-5 w-5",
    spinner: "h-4 w-4",
    spinnerSize: "xs",
  },
  md: {
    text: "px-3.5 py-2.5 text-sm leading-6",
    iconOnly: "p-2.5 text-sm",
    box: "h-10 w-10 leading-none",
    gap: "gap-2",
    icon: "h-6 w-6",
    spinner: "h-6 w-6",
    spinnerSize: "sm",
  },
  lg: {
    text: "px-4 py-2.5 text-base leading-7",
    iconOnly: "p-3 text-base",
    box: "h-12 w-12 leading-none",
    gap: "gap-2.5",
    icon: "h-7 w-7",
    spinner: "h-7 w-7",
    spinnerSize: "md",
  },
  xl: {
    text: "px-5 py-3 text-base leading-8",
    iconOnly: "p-3.5 text-base",
    box: "h-14 w-14 leading-none",
    gap: "gap-3",
    icon: "h-8 w-8",
    spinner: "h-8 w-8",
    spinnerSize: "lg",
  },
};

export const getControlSizeTokens = (size: ControlSize): ControlSizeTokens =>
  controlSizeTokens[size] ?? controlSizeTokens.md;

/**
 * The corner radius every trigger-family control shares, so a `Button` next to
 * an `Input` is the same box (both `rounded-lg`). Panel-family containers use
 * `DEFAULT_SURFACE_CORNER` instead — a different scale, deliberately.
 */
export const DEFAULT_TRIGGER_CORNER = "rounded-lg";

/**
 * Strength of a decorative glow behind a control (currently `SearchBar`'s
 * gradient variant).
 */
export const GLOW_INTENSITIES = ["subtle", "soft", "medium", "strong"] as const;
export type GlowIntensity = (typeof GLOW_INTENSITIES)[number];

/**
 * The kit's standing glow intensity: the tone reads as a hint at rest and
 * the field itself brightens it on focus — the glow should never be the
 * loudest thing in a form. Gradient fields destructure this as their prop
 * default, and `getGlowTokens` falls back to it.
 */
export const DEFAULT_GLOW_INTENSITY: GlowIntensity = "subtle";

/**
 * Surface treatments shared by every text-entry control — `Input`, `Textarea`,
 * `SearchBar`. Defined once here so the three are the same box when they sit
 * next to each other in a form.
 */
export const INPUT_VARIANTS = [
  "flat",
  "elevated",
  "ghost",
  "underline",
  "glass",
  "gradient",
] as const;
export type InputVariant = (typeof INPUT_VARIANTS)[number];

export type InputVariantTokens = {
  /** Border, fill, radius, shadow, backdrop. */
  surface: string;
  /** Text and placeholder colours. */
  text: string;
  /** Resting colour for a leading icon or other adornment. */
  icon: string;
  /** True when the surface is see-through and sits over unknown content. */
  translucent: boolean;
};

/**
 * Extras for `getInputVariantTokens`.
 */
export type InputVariantOptions = {
  /**
   * The tone the caller *chose*, as opposed to the one the component resolved.
   *
   * `glass` tints its fill from this alone. Every field resolves a missing
   * tone to `blue` (`tone ?? color ?? "blue"`), so tinting from the resolved
   * value would repaint every bare `<Input variant="glass">` in the product
   * pale blue — which is what `ghost` does, and why the distinction has to be
   * carried from the call site rather than inferred here. A field nobody ever
   * tinted keeps the white wash it has always had; a field whose caller asked
   * for violet gets violet glass.
   */
  explicitTone?: TrueColor;
  /**
   * The hue the field's *fill* wears, when the caller wants it to disagree with
   * the tone.
   *
   * `tone` is six decisions wearing one name: the focus border, the focus ring,
   * the focused icon, the inline button's ring, the gradient's glow, and — in
   * `ghost` and tinted `glass` only — the fill. That last one is what this
   * option separates. Everything the pointer and the keyboard ask for keeps
   * following `tone`, because those come out of `getFieldToneTokens` and this
   * function never touches it; only the `bg-*` colour utilities are replaced,
   * through `stripFillClass`, which cannot match a border, a shadow, a blur or
   * a radius.
   *
   * The fill follows the *variant's own* recipe rather than one fixed tone step
   * — `fieldFillFor` is that map — so a `glass` field asked for rose stays sheer
   * and blurred, a `flat` one stays bordered, and a `gradient` one keeps its
   * glow. In `ghost` it is the washes only, both schemes: the hover rim is an
   * affordance the pointer asks for, of the family the focus border belongs to,
   * so it stays in `tone`.
   *
   * The name is `fillTone`, not `backgroundColor`, because that word is already
   * taken by the card: `Panel`, `StatCard` and `MultiSelectPanel` take
   * `backgroundColor` for a container's fill. The difference in name *is* the
   * distinction — a control's fill answers `fillTone`, a card's background
   * answers `backgroundColor` — and `VariablePicker`, which is a card holding a
   * search field, needs the two words to mean different things to be usable.
   *
   * `underline` has no fill to repaint, so the option is a documented no-op
   * there. `neutral` means "the variant's own resting fill", which is how
   * `Panel` reads it too — for `ghost` that is the achromatic rung, which is
   * what `ghostFillShades("neutral")` already builds.
   */
  fillTone?: TrueColor;
};

const INPUT_TEXT_SOLID =
  "text-neutral-900 placeholder:text-neutral-400 dark:text-neutral-100 dark:placeholder:text-neutral-500";
/** Glass needs more contrast: the fill may be composited over anything. */
const INPUT_TEXT_GLASS =
  "text-neutral-900 placeholder:text-neutral-600 dark:text-neutral-50 dark:placeholder:text-neutral-300";

const INPUT_ICON_SOLID = "text-neutral-400 dark:text-neutral-500";
const INPUT_ICON_GLASS = "text-neutral-600 dark:text-neutral-300";

const inputVariantTokens: Record<InputVariant, InputVariantTokens> = {
  flat: {
    surface:
      "rounded-lg border border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900",
    text: INPUT_TEXT_SOLID,
    icon: INPUT_ICON_SOLID,
    translucent: false,
  },
  elevated: {
    surface:
      "rounded-lg border border-neutral-300 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900",
    text: INPUT_TEXT_SOLID,
    icon: INPUT_ICON_SOLID,
    translucent: false,
  },
  // Untinted fallback only: `getInputVariantTokens` replaces this whole surface
  // with the tone's own ladder below, so what lives here is what an untinted
  // caller would get if that branch ever stopped overriding it. Kept in step
  // with the achromatic rung of `ghostFillShades` so the two cannot drift.
  ghost: {
    surface:
      "rounded-lg border border-transparent bg-neutral-200 hover:border-neutral-400 hover:bg-neutral-300 dark:bg-neutral-800/60 dark:hover:border-neutral-600 dark:hover:bg-neutral-800",
    text: INPUT_TEXT_SOLID,
    icon: INPUT_ICON_SOLID,
    translucent: false,
  },
  // `underline` has no fill at all — the text sits directly on whatever is
  // behind the control — so it takes the same high-contrast copy as glass
  // rather than the solid set, which assumes an opaque background. Over a
  // photo backdrop the solid placeholder was effectively invisible in both
  // colour schemes.
  underline: {
    surface:
      "rounded-none border-0 border-b border-neutral-400 bg-transparent transition-colors dark:border-neutral-500",
    text: INPUT_TEXT_GLASS,
    icon: INPUT_ICON_GLASS,
    translucent: true,
  },
  // The rim Panel gives its glass variants, so a control dropped onto a glass
  // Panel shares its edge treatment. 45% fill, not less: the text is dark in
  // light mode and needs a substrate when the backdrop is not.
  glass: {
    // The rim is toneless in both schemes — so on a plain light panel a
    // white/50 edge was invisible and the field lost its shape entirely.
    // A faint black rim in light mode survives any backdrop; glass on a
    // glass host reads as the same soft edge.
    surface:
      "rounded-lg border border-black/15 bg-white/45 backdrop-blur-md shadow-sm dark:border-white/15 dark:bg-white/10",
    text: INPUT_TEXT_GLASS,
    icon: INPUT_ICON_GLASS,
    translucent: true,
  },
  gradient: {
    surface:
      "rounded-xl border border-white/40 bg-white/80 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:border-white/10 dark:bg-neutral-900/70",
    text: INPUT_TEXT_SOLID,
    icon: INPUT_ICON_SOLID,
    translucent: true,
  },
};

/**
 * A border *colour* class: `border-neutral-300`, `dark:border-white/50`,
 * `border-transparent`. Deliberately does not match width or side classes
 * (`border`, `border-2`, `border-b`), which must survive.
 */
const BORDER_COLOR_CLASS =
  /^(?:dark:)?border-(?:[a-z]+-\d{2,3}(?:\/\d+)?|white(?:\/\d+)?|black(?:\/\d+)?|transparent|current|inherit)$/;

/**
 * The variant's surface with its border colour removed, keeping the width and
 * sides.
 *
 * A validation state paints its own border colour, and `border-rose-500`
 * beside the variant's `border-neutral-300` is a same-specificity collision
 * whose winner is emission order — measured in the built stylesheet,
 * `.border-emerald-500` lands *before* `.border-neutral-300` and
 * `.border-rose-500` after it, so an errored field turned rose and a
 * successful one stayed grey. Strip the colour so only one class can apply.
 */
export const stripBorderColor = (surface: string): string =>
  surface
    .split(/\s+/)
    .filter((token) => token !== "" && !BORDER_COLOR_CLASS.test(token))
    .join(" ");

/**
 * A background *colour* utility: `bg-white/45`, `dark:bg-blue-500/10`,
 * `bg-transparent`. Shaped like `BORDER_COLOR_CLASS` for the same reason — it
 * must not match the background *keywords* (`bg-cover`, `bg-center`,
 * `bg-no-repeat`) or the gradient direction (`bg-gradient-to-r`), none of
 * which are fills and all of which would be destroyed by a naive `bg-` prefix
 * match.
 */
const FILL_CLASS =
  /^(?:dark:)?bg-(?:[a-z]+-\d{2,3}(?:\/\d+)?|white(?:\/\d+)?|black(?:\/\d+)?|transparent|current|inherit)$/;

/**
 * A surface with its background colour removed, keeping the rest.
 *
 * Used where a component paints a *second* fill over the variant's own. The
 * alternative — replacing the expected literal, `surface.replace("bg-white/45",
 * …)` — goes silently stale the moment anyone edits the token table: the
 * replace finds nothing, the old fill survives underneath, and the field is
 * untinted again with nothing said about it. Stripping cannot fail that way.
 */
export const stripFillClass = (surface: string): string =>
  surface
    .split(/\s+/)
    .filter((token) => token !== "" && !FILL_CLASS.test(token))
    .join(" ");

/**
 * Matches a text *colour* utility and deliberately not a text *size* one:
 * `text-sky-500`, `dark:text-white`, `text-black/40` yes; `text-sm`,
 * `text-base`, `text-[10px]` no. The digit run is what separates them.
 */
const TEXT_COLOR_CLASS =
  /^(?:dark:)?text-(?:[a-z]+-\d{2,3}(?:\/\d+)?|white(?:\/\d+)?|black(?:\/\d+)?|transparent|current|inherit)$/;

/** True when a caller-supplied class string sets a text colour of its own. */
export const hasTextColor = (className?: string): boolean =>
  Boolean(className) &&
  className!.split(/\s+/).some((token) => TEXT_COLOR_CLASS.test(token));

/**
 * A class string with its text colour removed.
 *
 * Same trap as `stripBorderColor`: a component's own `text-neutral-500` and a
 * caller's `text-emerald-600` are the same specificity, so the winner is
 * emission order in the built stylesheet — which means a documented override
 * works for some colours and silently does nothing for others.
 */
export const stripTextColor = (className: string): string =>
  className
    .split(/\s+/)
    .filter((token) => token !== "" && !TEXT_COLOR_CLASS.test(token))
    .join(" ");

/**
 * The achromatic TrueColors — the five that carry no hue.
 *
 * They need their own fill rung in `ghost`. Measured from white in CIE L*a*b*,
 * every hue clears the visibility floor at the `-100` step (ΔE 10–28) while
 * these five measure 3.5–4.5 there: on a white page that is not a field, it is
 * a smudge. A rung darker puts all five at ~9 ΔE, which is the impression a
 * coloured `-100` already makes, so a `tone="neutral"` field reads as a field
 * exactly as a `tone="violet"` one does.
 */
export const ACHROMATIC_TONES: readonly TrueColor[] = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
];

/**
 * The ghost ladder for a hue: rest, hover fill, hover rim.
 *
 * The rim stays one rung under the fill's hover step either way, so the hover
 * reads as the box deepening *and* gaining an edge — the ladder's spacing is
 * what makes it legible at a quiet tint; the achromatic tones ride the whole
 * ladder one rung up with their fill.
 *
 * Consulted twice when a caller splits the field with
 * `InputVariantOptions.fillTone`: once for the background hue, whose
 * `rest`/`hover` paint the box, and once for the `tone`, whose `rim` is the
 * hover edge. Under one hue the three rungs keep their relationship; under two
 * the rim belongs to the affordance's colour and takes its rung from there, so a
 * `tone="gray"` field with a rose background hovers to the achromatic `-400`
 * edge it always used while the wash moves to rose.
 */
const ghostFillShades = (
  tone: TrueColor,
): { rest: number; hover: number; rim: number } =>
  ACHROMATIC_TONES.includes(tone)
    ? { rest: 200, hover: 300, rim: 400 }
    : { rest: 100, hover: 200, rim: 300 };

/**
 * The `simple` ladder for a hue: rest, hover and active fills, plus the ink
 * the active rung wears.
 *
 * It is `ghostFillShades` slid down one rung — `ghost`'s hover fill becomes
 * the resting fill and the ladder continues below it — with the same
 * achromatic concession: the five hue-less tones ride the whole ladder one
 * rung up, because measured from white `-100` leaves them a smudge rather than
 * a field (`ACHROMATIC_TONES`). The boost is light-only. In dark every tone
 * shares the `-500/10` wash over `-900`, where a hue-less tint is already
 * visible and a deeper one only muffles the label.
 *
 * The ink belongs to the rung, unlike every other variant. `ghost` may put
 * `text-{c}-700` beside a `-100` fill only because that pairing is transient —
 * its hover token carries `hover:text-{c}-800` and the two are always seen
 * together. A fill that stays on all the time makes the pairing permanent, and
 * `-700` on `-100` measures 4.25:1 on green, 4.37:1 on orange. So `-800` is the
 * resting ink, `-900` from the hover rung up, and `activeInk` (`-950` for the
 * achromatic tones, which sit a rung deeper) at the active rung — all measured
 * against the palette the contrast gate reads.
 */
const simpleFillShades = (
  tone: TrueColor,
): { rest: number; hover: number; active: number; activeInk: number } =>
  ACHROMATIC_TONES.includes(tone)
    ? { rest: 200, hover: 300, active: 400, activeInk: 950 }
    : { rest: 100, hover: 200, active: 300, activeInk: 900 };

/**
 * The fill each variant paints at rest, per hue, when a caller asks for a
 * background of its own through `InputVariantOptions.fillTone`.
 *
 * One entry per variant that has a fill at all, and the depths are the
 * variant's own — not one tone step imposed on six different boxes:
 *
 * - `flat` / `elevated` take `-50`, one rung paler than `ghost`'s first step.
 *   Those two carry a real border, so the box is already legible and the fill
 *   only has to read as tinted; `-100` started eating the dark-copy contrast
 *   the achromatic tones barely have left there.
 * - `glass` repeats the recipe the `explicitTone` branch already emits, because
 *   this option is a hue selector for the fill, not a new kind of paint.
 * - `gradient` stays sheer: the glow behind the field is where its hue was
 *   already coming from, and an opaque body would bury the blur.
 * - Both dark steps are the translucent `-500/…` pair every other field fill
 *   uses over `-900`, so a tinted field reads as tint rather than as a slab.
 * - `neutral` is "paint it back to the default", the reading `Panel` gives the
 *   same value; for `ghost` that is the achromatic ladder, which
 *   `ghostFillShades("neutral")` builds by itself.
 *
 * `ghost` and `underline` are absent on purpose: the first builds its ladder
 * through `ghostFillShades` so rest, hover and rim keep one rung relationship,
 * the second paints no box.
 */
const fieldFillFor = (
  variant: InputVariant,
  hue: TrueColor,
): string | undefined => {
  if (hue === "neutral") {
    return variant === "glass"
      ? "bg-white/45 dark:bg-white/10"
      : variant === "gradient"
        ? "bg-white/80 dark:bg-neutral-900/70"
        : variant === "underline"
          ? undefined
          : "bg-white dark:bg-neutral-900";
  }
  return variant === "flat" || variant === "elevated"
    ? `bg-${hue}-50 dark:bg-${hue}-500/10`
    : variant === "glass"
      ? `bg-${hue}-100/45 dark:bg-${hue}-500/10`
      : variant === "gradient"
        ? `bg-${hue}-50/80 dark:bg-${hue}-500/15`
        : undefined;
};

/**
 * The field surface tokens. `corner="auto"` (the default) leaves the radius
 * baked into the surface in place — `rounded-lg`, the theme's control corner
 * (`DEFAULT_CONTROL_CORNER`), one step looser than the container default so
 * a field sits proud of the card it lives in. Any other corner token
 * replaces it. (`underline` paints no box, so a corner there has nowhere
 * to land — honestly no-op.)
 */
export const getInputVariantTokens = (
  variant: InputVariant,
  tone: TrueColor = "neutral",
  corner: SurfaceCorner = "auto",
  options?: InputVariantOptions,
): InputVariantTokens => {
  const tokens = inputVariantTokens[variant] ?? inputVariantTokens.elevated;
  let resolved = tokens;
  if (variant === "ghost") {
    // Ghost's whole idea is a soft tonal fill — grey-only made it deaf to the
    // field's tone, so a `ghost` + `tone="violet"` pair looked like `ghost` +
    // nothing. Same soft fill, tinted through the tone in both schemes.
    //
    // The light steps are one rung darker than the tint table's first step:
    // `-50` was measured at ΔE 1.7–2.1 off white for the achromatic tones
    // (and 5–10 for the hues), which on a white panel left a field with no
    // border, no edge and no visible box at all — the confirm inputs of a
    // dialog simply disappeared. Same story `Panel`'s `tonalBg` told when it
    // moved `-100/80` → `-200/60`. Dark mode is untouched: a translucent
    // `-500/10` over `-900` already reads.
    //
    // The two sides of a ghost field answer to two different callers. The wash
    // — rest, hover, and both dark steps — is the field's *paint*, so it wears
    // `fillTone` when one was named. The hover rim is not paint: it is a
    // state the pointer asks for, of the same family as the focus border and the
    // focus ring that come out of `getFieldToneTokens`, so it keeps answering in
    // `tone`. A caller asking for a rose background asked about the box's colour,
    // not about the colour its affordances light up in — which is also what this
    // option's own docstring has promised since it was written ("only the `bg-*`
    // colour utilities are replaced"); the rim ignoring it was the bug.
    //
    // `ghostFillShades` is rung-relative, so each hue carries its own spacing and
    // the achromatic tones stay one rung up on whichever side they land on. When
    // nobody overrides, both sides read the same hue and the ladder is exactly
    // what it has always been — the byte-identical assertion in
    // `inputVariants.test.ts` is what keeps that true.
    const bgHue = options?.fillTone ?? tone;
    const shades = ghostFillShades(bgHue);
    const rim = ghostFillShades(tone);
    resolved = {
      ...tokens,
      surface: [
        "rounded-lg border border-transparent",
        `bg-${bgHue}-${shades.rest}`,
        `hover:border-${tone}-${rim.rim} hover:bg-${bgHue}-${shades.hover}`,
        `dark:bg-${bgHue}-500/10 dark:hover:bg-${bgHue}-500/20`,
      ].join(" "),
    };
  }
  if (variant === "glass" && options?.explicitTone) {
    // Glass was a white slab whatever the caller passed: `tone` arrived here
    // from every field and was used by the ghost branch alone, so a
    // `glass` + `tone="blue"` pair painted `bg-white/45` and read as
    // `elevated` dropped on the backdrop. The rim, the blur and the shadow
    // stay — they are what separates glass from ghost; only the fill follows
    // the tone. Sheerer than Button's control glass on purpose: a field spans
    // a row, which puts it nearer a container than a button. Both alpha steps
    // are the ones `scripts/generate-safelist.mjs` already emits for every
    // tone, so this adds no arbitrary values to the build.
    const tint = options.explicitTone;
    resolved = {
      ...resolved,
      surface: `${stripFillClass(resolved.surface)} bg-${tint}-100/45 dark:bg-${tint}-500/10`,
    };
  }
  if (options?.fillTone && variant !== "ghost") {
    // Last word on the fill, and only on the fill. It runs after the `glass`
    // tint branch rather than before it for that reason: that branch writes the
    // whole fill string, so an override applied first would be quietly
    // overwritten by the tone. `stripFillClass` matches `bg-*` *colour*
    // utilities and nothing else, which is what makes it structurally
    // impossible for this option to move a border, a blur, a shadow or the
    // radius — and why `underline`, which paints no box, gets an honest no-op
    // out of `fieldFillFor`.
    const fill = fieldFillFor(variant, options.fillTone);
    if (fill) {
      resolved = {
        ...resolved,
        surface: `${stripFillClass(resolved.surface)} ${fill}`,
      };
    }
  }
  if (corner === "auto") return resolved;
  return {
    ...resolved,
    surface: resolved.surface.replace(
      /rounded-\S+/,
      getSurfaceCornerClass(corner),
    ),
  };
};

// ── The shared field system ───────────────────────────────────────────────────
//
// Tone tokens, padding scale and validation surfaces for every control that
// draws itself as a *field*: `Input`, `Select`, `SearchBar`, `Picker`. Each of
// those had grown its own byte-for-byte copy of all three, which is how a
// control ends up looking almost-but-not-quite like the one beside it — and
// how `Picker` came to paint a non-inset focus ring and a hardcoded
// `bg-white` while its siblings used the variant surfaces.

export type FieldToneTokens = {
  /** Border colour while anything inside the field has focus. */
  focusBorder: string;
  /** Glow ring while anything inside the field has focus. */
  focusRing: string;
  /** Leading/trailing icon colour while the field has focus. */
  icon: string;
  /** Focus ring for an inline trailing button. */
  buttonFocusRing: string;
};

const buildFieldToneTokens = (color: TrueColor): FieldToneTokens => ({
  focusBorder: `focus-within:border-${color}-400`,
  // Inset. An outer ring is painted outside the border box, so any ancestor
  // with `overflow: auto|hidden` clips it — `Panel`'s body is `overflow-auto`
  // by default, which shears the ring off and leaves hard square corners.
  focusRing: `focus-within:ring-2 focus-within:ring-inset focus-within:ring-${color}-400/60`,
  icon: `group-focus-within:text-${color}-500`,
  buttonFocusRing: `focus-visible:ring-${color}-400/60`,
});

const fieldToneTokens: Record<TrueColor, FieldToneTokens> = Object.fromEntries(
  TRUE_COLORS.map((color) => [color, buildFieldToneTokens(color)]),
) as Record<TrueColor, FieldToneTokens>;

export const getFieldToneTokens = (color: TrueColor): FieldToneTokens =>
  fieldToneTokens[color] ?? fieldToneTokens.blue;

export type FieldSizeTokens = {
  px: string;
  py: string;
  /** `underline` has no box to inset from, and needs room above the rule. */
  underlinePy: string;
  text: string;
  icon: ControlSize;
  /** Inline trailing button. */
  button: string;
};

/** Padding and type scale, so any two fields line up when stacked. */
export const FIELD_SIZE_STYLES: Record<ControlSize, FieldSizeTokens> = {
  xs: {
    px: "px-2",
    py: "py-1",
    underlinePy: "pt-1 pb-2",
    text: "text-xs",
    icon: "xs",
    button: "h-4 w-4",
  },
  sm: {
    px: "px-2.5",
    py: "py-1.5",
    underlinePy: "pt-1.5 pb-2.5",
    text: "text-xs",
    icon: "xs",
    button: "h-4 w-4",
  },
  md: {
    px: "px-3",
    py: "py-2",
    underlinePy: "pt-2 pb-3",
    text: "text-sm",
    icon: "sm",
    button: "h-5 w-5",
  },
  lg: {
    px: "px-4",
    py: "py-2.5",
    underlinePy: "pt-2.5 pb-3.5",
    text: "text-base",
    icon: "sm",
    button: "h-6 w-6",
  },
  xl: {
    px: "px-5",
    py: "py-3",
    underlinePy: "pt-3 pb-4",
    text: "text-base",
    icon: "sm",
    button: "h-6 w-6",
  },
};

export const getFieldSizeTokens = (size: ControlSize): FieldSizeTokens =>
  FIELD_SIZE_STYLES[size] ?? FIELD_SIZE_STYLES.md;

/** Vertical inset for a native single select's 24px value line. */
const SELECT_BOX_PADDING: Record<ControlSize, string> = {
  xs: "py-0",
  sm: "py-0.5",
  md: "py-1.5",
  lg: "py-2.5",
  xl: "py-3",
};

export const getSelectBoxPadding = (size: ControlSize): string =>
  SELECT_BOX_PADDING[size] ?? SELECT_BOX_PADDING.md;

/**
 * Floor heights for a field trigger that reserves N text lines, so controls
 * next to a two-line `Picker` (title + subtitle) share one height instead of
 * shrinking to their own content. Derived from the same scale
 * `FIELD_SIZE_STYLES` lays out: the size's text line (text-xs 16 / text-sm
 * 20 / text-base 24), a reserved second line at the subtitle scale
 * (text-xs 16), both `py` pads, and the 1px box border. Static literal
 * classes — the Tailwind source scan covers `common/`, and the
 * style-contract test must see every value.
 */
export const FIELD_LINE_MIN_HEIGHTS: Record<ControlSize, Record<1 | 2, string>> = {
  xs: { 1: "min-h-[26px]", 2: "min-h-[42px]" },
  sm: { 1: "min-h-[30px]", 2: "min-h-[46px]" },
  md: { 1: "min-h-[38px]", 2: "min-h-[54px]" },
  lg: { 1: "min-h-[46px]", 2: "min-h-[62px]" },
  xl: { 1: "min-h-[50px]", 2: "min-h-[66px]" },
};

/** Literal min-height class reserving `lines` text lines at `size`. */
export const getFieldMinHeightClass = (
  size: ControlSize,
  lines: 1 | 2,
): string =>
  (FIELD_LINE_MIN_HEIGHTS[size] ?? FIELD_LINE_MIN_HEIGHTS.md)[lines] ??
  FIELD_LINE_MIN_HEIGHTS.md[lines];

/**
 * Border only at rest; the ring is part of the focus state, exactly as it is
 * for the tone tokens. A status used to add a bare `ring-2 ring-inset` at rest
 * with no ring *colour* — an unset ring colour resolves to `currentColor`, so
 * every errored or successful field carried a near-black 2px halo inside its
 * coloured border.
 *
 * These also carry no copy colour. Forcing `text-neutral-900 dark:text-neutral-100`
 * alongside the border costs an errored `underline` or `glass` field the
 * high-contrast pair it needs to stay legible over a backdrop.
 */
export const FIELD_STATUS_CLASSES: Record<"error" | "success", string> = {
  error:
    "border-rose-500 dark:border-rose-400 focus-within:border-rose-500 dark:focus-within:border-rose-400 focus-within:ring-2 focus-within:ring-inset focus-within:ring-rose-500/60 dark:focus-within:ring-rose-400/60",
  success:
    "border-emerald-500 dark:border-emerald-400 focus-within:border-emerald-500 dark:focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-inset focus-within:ring-emerald-500/60 dark:focus-within:ring-emerald-400/60",
};

/**
 * Surface treatments for containers — `Panel` and anything built on it
 * (`FormSection`). Kept here so the type and the text that sits on those
 * surfaces are defined once, not per component.
 */
export const SURFACE_VARIANTS = [
  "none",
  "elevated",
  "outlined",
  "subtle",
  "tonal",
  "default",
  "glass",
  "simple",
  "liquid-glass",
] as const;
export type SurfaceVariant = (typeof SURFACE_VARIANTS)[number];

/**
 * The button a card surface implies — what a card CTA wears when it is not
 * given a variant of its own. An outlined card offers an outlined button.
 */
export const SURFACE_TO_BUTTON_VARIANT: Record<SurfaceVariant, ButtonVariant> =
  {
    none: "ghost",
    elevated: "solid",
    outlined: "outline",
    subtle: "ghost",
    tonal: "soft",
    default: "solid",
    glass: "glass",
    // A card that is already a soft fill needs a CTA with a body of its own:
    // a bare link inside `simple` washed into the panel. The button rung is
    // the surface's own — same word, same idea, no rim, quiet fill.
    simple: "simple",
    "liquid-glass": "glass",
  };

/**
 * The surface family plus `plain` — "draw a card, or draw nothing at all".
 *
 * A control that may already sit inside a card the app owns needs a way to say
 * "no surface of my own"; nine components had each spelled that out for
 * themselves (`PanelVariant | "plain"` seven times, `[...SURFACE_VARIANTS,
 * "plain"]` twice) and only one of them exported a runtime list, so demos could
 * not enumerate the others. Same list, nine names: the day `SURFACE_VARIANTS`
 * gains a member, eight of them keep working only by luck.
 */
export const PLAIN_SURFACE_VARIANTS = [...SURFACE_VARIANTS, "plain"] as const;
export type PlainSurfaceVariant = (typeof PLAIN_SURFACE_VARIANTS)[number];

/**
 * Surfaces you can see through, so content on them needs more contrast.
 *
 * `simple` is the container parallel of the `underline` input variant: no
 * shadow, no ring, and a fill that drops to 15% in dark mode, so its copy sits
 * almost directly on the page. It was using the solid tokens and its subtitle
 * and description washed out over any busy background.
 */
const TRANSLUCENT_SURFACES: readonly SurfaceVariant[] = [
  "glass",
  "liquid-glass",
  "default",
  "simple",
];

export type SurfaceTextTokens = {
  /** Section and card headings. */
  heading: string;
  /** Body copy. */
  body: string;
  /** Secondary copy — descriptions under a label. */
  description: string;
  /** Tertiary copy — hints, counters, "optional" markers. */
  muted: string;
  /** Hairline between regions of the surface. */
  divider: string;
  translucent: boolean;
};

const solidSurfaceText: SurfaceTextTokens = {
  heading: "text-neutral-900 dark:text-neutral-100",
  body: "text-neutral-700 dark:text-neutral-300",
  description: "text-neutral-600 dark:text-neutral-300",
  muted: "text-neutral-500 dark:text-neutral-400",
  divider: "border-neutral-200 dark:border-neutral-700",
  translucent: false,
};

/**
 * Two steps darker in light mode, two lighter in dark.
 *
 * A translucent surface composites over whatever is behind it, so the light end
 * of the neutral scale disappears — on a glass card over a photo, `neutral-500`
 * hints and "optional" markers were effectively invisible while the labels
 * still read fine.
 */
const translucentSurfaceText: SurfaceTextTokens = {
  heading: "text-neutral-900 dark:text-white",
  body: "text-neutral-800 dark:text-neutral-100",
  description: "text-neutral-800 dark:text-neutral-100",
  muted: "text-neutral-700 dark:text-neutral-200",
  divider: "border-white/30 dark:border-white/10",
  translucent: true,
};

export const getSurfaceTextTokens = (
  variant: SurfaceVariant,
): SurfaceTextTokens =>
  TRANSLUCENT_SURFACES.includes(variant)
    ? translucentSurfaceText
    : solidSurfaceText;

/**
 * A full-bleed interactive region on a container surface — a disclosure header,
 * a clickable card row.
 *
 * Two rules learned the hard way, both encoded here so callers cannot get them
 * wrong: a ring colour is inert without a ring *width*, and an outer ring is
 * clipped by any ancestor with `overflow: hidden` (which every `Panel` has), so
 * the ring is inset.
 */
export type SurfaceTriggerTokens = {
  /** Background wash on hover. Low-alpha, so it works on glass too. */
  hover: string;
  /** Complete focus indicator: outline reset, width, inset, colour. */
  focusRing: string;
};

const surfaceTriggerTokens: Record<TrueColor, SurfaceTriggerTokens> =
  Object.fromEntries(
    TRUE_COLORS.map((color) => [
      color,
      {
        hover: `hover:bg-${color}-100/40 dark:hover:bg-${color}-600/15`,
        focusRing: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-${color}-400`,
      },
    ]),
  ) as Record<TrueColor, SurfaceTriggerTokens>;

export const getSurfaceTriggerTokens = (
  color: SurfaceTone,
): SurfaceTriggerTokens =>
  surfaceTriggerTokens[getSurfaceAccentColor(color)] ?? surfaceTriggerTokens.neutral;

/**
 * How much paint a variant's own fill already carries — the only thing a hover
 * wash has to be measured against.
 *
 * `Panel` chose its hover tint from the tone alone, which is right exactly once:
 * on a white card. On `tonal`/`simple` the rest fill is `{c}-200/60`, so
 * `hover:bg-{c}-50` was *lighter* than the surface it replaced and the card
 * faded out under the pointer; in dark, that fill is `{c}-500/15` and the hover
 * asked for `{c}-900/20` — darker than the rest state — so the wash read as a
 * shadow falling over the card instead of a lift. One mistake at both ends: a
 * fixed step taken from the top of the ramp, where the answer is one step taken
 * from wherever the surface already sits.
 */
export const SURFACE_TINT_DEPTHS = ["plain", "sheer", "tinted"] as const;
export type SurfaceTintDepth = (typeof SURFACE_TINT_DEPTHS)[number];

/** The depth each variant's fill starts from, per `SURFACE_VARIANT_BASE`. */
const surfaceTintDepth: Record<SurfaceVariant, SurfaceTintDepth> = {
  // `bg-white` / `bg-neutral-900` — the hue arrives on hover, from nothing.
  elevated: "plain",
  outlined: "plain",
  // The pale three, all within a few percent of the page they sit on:
  // `palette.subtleBg` (`{c}-50/80`), `bg-white/80` over a blur, and
  // `palette.glassBg` (`{c}-50/50`). They share one step because their rest
  // luminances do — and because the step each one *needs* is the one that
  // clears 1.04:1 for a pale hue, which `-100/60` did not (`glass` on yellow
  // measured 1.027:1: a hover that exists only in the stylesheet).
  none: "sheer",
  subtle: "sheer",
  default: "sheer",
  glass: "sheer",
  // `palette.tonalBg` (`{c}-200/60`) and the liquid fill, whose alpha is the
  // caller's — `glassOpacity` runs 5%–95% — so it needs the deeper step to stay
  // visible at the opaque end of that range.
  tonal: "tinted",
  simple: "tinted",
  "liquid-glass": "tinted",
};

/**
 * Rest → hover → pressed as a shade/alpha pair per depth.
 *
 * Light mode *deepens* the tint, dark mode *lifts* the same hue — never `-900`
 * in dark, which is the step that made the whole affordance invisible. Measured
 * against the surface each variant actually rests on (`surfaceHover.test.ts`
 * computes it from the palette, over the page): 1.09–1.22:1 in light,
 * 1.25–1.32:1 in dark, with the pressed state another 1.09–1.17:1 past hover.
 * Enough to be seen on a panel that covers half a viewport, short of the flash a
 * full shade jump makes.
 *
 * `plain` takes the alpha-free `-100`/`-200` pair — the same step Tabs and a soft
 * Button already use on a white ground — rather than the `-50` Panel used to:
 * `-50` measures 1.04:1 against white on a pale hue like yellow or lime, and
 * 1.04:1 on an area that size is not a hover, it is a rumour of one. Every
 * translucent depth keeps an alpha so the backdrop survives the hover.
 */
const surfaceHoverWash: Record<
  SurfaceTintDepth,
  { lit: string; litPressed: string; drk: string; drkPressed: string }
> = {
  plain: {
    lit: "100",
    litPressed: "200",
    drk: "500/20",
    drkPressed: "500/30",
  },
  sheer: {
    lit: "200/70",
    litPressed: "300/70",
    drk: "400/20",
    drkPressed: "400/30",
  },
  tinted: {
    lit: "300/70",
    litPressed: "400/70",
    drk: "400/25",
    drkPressed: "400/35",
  },
};

/** The rim a variant wears at rest — hover ignites that property, not another. */
export type SurfaceRimKind = "border" | "ring" | "none";

const surfaceRimKind: Record<SurfaceVariant, SurfaceRimKind> = {
  none: "none",
  elevated: "ring",
  outlined: "border",
  subtle: "ring",
  // `SURFACE_VARIANT_BASE.tonal` carries a real `border` in both kits, so the
  // rim ignites `border-*` — igniting a ring nobody renders is the hover that
  // exists only in the stylesheet.
  tonal: "border",
  default: "border",
  glass: "border",
  simple: "ring",
  "liquid-glass": "border",
};

export type SurfaceHoverTokens = {
  /** Background step under the pointer. */
  wash: string;
  /** One step further while the pointer is held down. */
  pressed: string;
  /**
   * Rim ignition. Colour only, plus the width a `ring` rim needs to paint —
   * and, for a ring, the inset that keeps it: see rule 4 below.
   */
  rim: string;
};

/**
 * Hover, pressed and rim steps for a container surface at a tone.
 *
 * Four rules, each learned from a hover nobody could see:
 *
 * 1. The step is taken from the variant's own fill (`surfaceTintDepth`), never
 *    from a fixed shade. This is what makes `tonal`, `simple`, `glass` and
 *    `liquid-glass` answer a pointer at all. The rim obeys the same rule: it
 *    steps one place past the edge the variant already wears, so a resting
 *    hairline is never the darkest thing on the card.
 * 2. In dark the wash always goes *lighter*. `getSurfaceTriggerTokens().hover`
 *    gets away with `-600/15` because it sits on an unfilled row; a Panel is
 *    already sitting on `{c}-500/15`, so the row-scale step lands under it.
 * 3. A ring colour is inert without a ring width — see `SurfaceTriggerTokens`.
 *    `simple` carries `ring-transparent` with no width at all, so the hover
 *    supplies one; a ring is a shadow, so a rim appearing costs no layout.
 * 4. And that ring is drawn *inside* the edge. A box-shadow paints outside the
 *    border box, every Panel clips with `overflow-hidden` (Panel.tsx:1310 says
 *    the same about the focus ring), and a content row is flush with whatever
 *    scrolls it — an `ActivityFeed` row measured `left: 0, right: 0` against
 *    its nearest clipping ancestor, so an outside ring lost its only pixel on
 *    those sides and the pointer's rim appeared on two edges out of four. The
 *    focus ring and the 2px selection rim (`outline-2 -outline-offset-2`) are
 *    already inset for this reason; the hover rim was the odd one out.
 *
 * The translucent variants ignite the glass rim grammar the controls already
 * use (`{c}-500` light / `{c}-400` dark, white when untinted) rather than a
 * solid outline, which would fight the bevel the rim is meant to read as.
 *
 * `rimKind` defaults to the shared table, which describes `SURFACE_VARIANT_BASE`.
 * The Vue kit still draws a `ring-1` where the React kit draws a `border` on
 * three variants, so it passes its own — the rim has to ignite on the property
 * that component actually renders, or the class is inert and we are back to a
 * hover nobody sees.
 *
 * Classes are built with template literals, so every shape here needs a
 * matching `@source inline()` line in `scripts/generate-safelist.mjs`;
 * `themeSafelist.test.ts` walks this getter across all nine variants and all
 * 21 tones and fails the build when one is missing from the stylesheet.
 */
export const getSurfaceHoverTokens = (
  variant: SurfaceVariant,
  tone: SurfaceTone = DEFAULT_SURFACE_TONE,
  rimKind: SurfaceRimKind = surfaceRimKind[variant] ?? "none",
): SurfaceHoverTokens => {
  const depth = surfaceTintDepth[variant] ?? "plain";
  const step = surfaceHoverWash[depth];
  const color = getSurfaceAccentColor(tone);
  const tinted = tone !== "none";

  const rim = (() => {
    if (rimKind === "none") return "";
    if (rimKind === "border") {
      if (TRANSLUCENT_SURFACE_VARIANTS.includes(variant))
        return tinted
          ? `hover:border-${color}-500 dark:hover:border-${color}-400`
          : "hover:border-white/80 dark:hover:border-white/25";
      // Same rule as the wash: a step measured from where the surface sits,
      // not from the top of the ramp. A `tonal` card rests on a `{c}-300`
      // edge already — `palette.tonalBorder` — so the rung that used to
      // ignite a rimless variant would *lighten* it under the pointer.
      // Rimless variants (`outlined`, and anything a kit hands `"border"`
      // without a resting edge) keep the lighter rung: it is their first step.
      if (!tinted)
        return "hover:border-neutral-300 dark:hover:border-neutral-600";
      return depth === "tinted"
        ? `hover:border-${color}-400 dark:hover:border-${color}-400/50`
        : `hover:border-${color}-300 dark:hover:border-${color}-500/50`;
    }
    // `hover:ring-inset` is not decoration: outside the edge, this rim is
    // clipped away by the ancestor that scrolls the surface (rule 4).
    return tinted
      ? `hover:ring-1 hover:ring-inset hover:ring-${color}-300/70 dark:hover:ring-${color}-500/30`
      : "hover:ring-1 hover:ring-inset hover:ring-black/10 dark:hover:ring-white/15";
  })();

  return {
    wash: `hover:bg-${color}-${step.lit} dark:hover:bg-${color}-${step.drk}`,
    pressed: `active:bg-${color}-${step.litPressed} dark:active:bg-${color}-${step.drkPressed}`,
    rim,
  };
};

export type SurfaceActiveTokens = {
  /** The sustained-selection rim: 2px, drawn inside the edge. */
  rim: string;
};

/**
 * The selected/current rim for a container surface — `Panel active`.
 *
 * Drawn as an inset outline, not a border or a ring, for the reasons
 * `Panel`'s variants make painful: a second `border-N`/`ring-N` class would
 * fight the variant's resting width for one property (stylesheet order
 * decides), and an overlay layer seams at small radii because an inset
 * border radius does not shrink. Outline is its own paint layer: it follows
 * the border radius natively, paints over the resting hairline, is not
 * clipped by the Panel's `overflow-hidden`, and costs no layout — the same
 * technique the Knowledge Explorer's `[data-selected]` card already uses.
 *
 * The colour pair is the kit's translucent-rim grammar from
 * `getSurfaceHoverTokens` — `{c}-500` light / `{c}-400` dark — at width 2;
 * the extra weight is what makes a selection read at a glance, so the shade
 * does not have to step darker.
 *
 * The hue is resolved by the caller (`Panel` passes
 * `borderColor ?? tone`, blue floor when untinted) — this getter only
 * renders it. Template-literal classes, so both shapes need
 * `@source inline()` lines in `scripts/generate-safelist.mjs`;
 * `themeSafelist.test.ts` walks this getter per tone.
 */
export const getSurfaceActiveTokens = (tone: TrueColor): SurfaceActiveTokens => ({
  rim: `outline-2 -outline-offset-2 outline-${tone}-500 dark:outline-${tone}-400`,
});

/**
 * The untinted hover: a panel with no tone and no `hoverColor` has no hue to
 * wash with, so it takes a neutral veil instead.
 *
 * Additive, and deliberately so — an untinted panel may be any variant over any
 * backdrop, and a veil composites correctly on all of them. The pair this
 * replaces (`black/2.5%`, `white/4%`) was a 1.10:1 step in dark: technically a
 * change, visibly not one. These aim at the same ~1.3:1 the tinted steps do.
 */
export const SURFACE_NEUTRAL_HOVER = {
  wash: "group-hover:bg-black/[0.045] dark:group-hover:bg-white/10",
  pressed: "group-active:bg-black/[0.07] dark:group-active:bg-white/[0.16]",
} as const;

/**
 * The `CollapsibleHelpText` trigger — the shared surface-trigger tokens plus
 * the accent glyph, icon chip and title line.
 *
 * The accent sits ON a same-hue `bg-{c}-50` chip, so it steps to the 700
 * light shade rather than the usual 600: hue stacked on its own 50 shade is
 * where 600 dropped under the 3:1 non-text bar (yellow landed ≈2.5:1).
 */
export type CollapsibleHelpToneTokens = SurfaceTriggerTokens & {
  /** Chevron and icon glyph. */
  accent: string;
  /** Icon chip fill. */
  iconBg: string;
  /** Title line. */
  title: string;
};

const collapsibleHelpToneTokens: Record<TrueColor, CollapsibleHelpToneTokens> =
  Object.fromEntries(
    TRUE_COLORS.map((color) => [
      color,
      {
        accent: `text-${color}-700 dark:text-${color}-300`,
        iconBg: `bg-${color}-50 dark:bg-${color}-500/10`,
        title: `text-${color}-700 dark:text-${color}-200`,
        ...getSurfaceTriggerTokens(color),
      },
    ]),
  ) as Record<TrueColor, CollapsibleHelpToneTokens>;

export const getCollapsibleHelpToneTokens = (
  color: TrueColor,
): CollapsibleHelpToneTokens =>
  collapsibleHelpToneTokens[color] ?? collapsibleHelpToneTokens.blue;

/**
 * `AppDivider`'s deliberate tone — the solid rule's border pair. Kept as a
 * table entry (not inline interpolation at the call site) so the safelist
 * guard can tie these shapes to the emitted stylesheet, and so the divider's
 * tone lives in the same file as every other tone table.
 */
const appDividerToneTokens: Record<TrueColor, string> = Object.fromEntries(
  TRUE_COLORS.map((color) => [
    color,
    `border-${color}-400 dark:border-${color}-500`,
  ]),
) as Record<TrueColor, string>;

export const getAppDividerToneTokens = (color: TrueColor): string =>
  appDividerToneTokens[color] ?? appDividerToneTokens.blue;

/**
 * Corner radius scale for container surfaces.
 *
 * The token names are historical and do NOT map 1:1 onto Tailwind's radius
 * utilities — `rounded-sm` here is Tailwind's `rounded-lg`. They are kept as
 * they are because the whole kit already calls them by these names and the
 * scale itself is monotonic and correct; renaming would silently reshape every
 * existing card. `getSurfaceCornerRem` exposes the real radius so a demo can
 * label them honestly.
 *
 * Capsule radii (`rounded-full` / `pill`) are not part of the container scale:
 * a capsule is a shape, and the `Pill` component owns it. Containers that need
 * one take a `rounded-full` class directly.
 */
export const SURFACE_CORNERS = [
  // Not a radius: a request to inherit the theme's container corner
  // (`DEFAULT_SURFACE_CORNER`) — for components that should track the theme
  // rather than pin one. Resolved by the accessors, never looked up.
  "auto",
  "none",
  "rounded",
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
] as const;
export type SurfaceCorner = (typeof SURFACE_CORNERS)[number];

const surfaceCornerClasses: Record<Exclude<SurfaceCorner, "auto">, string> = {
  none: "rounded-none",
  rounded: "rounded-sm",
  "rounded-sm": "rounded-lg",
  "rounded-md": "rounded-2xl",
  "rounded-lg": "rounded-3xl",
  "rounded-xl": "rounded-4xl",
};

/** The radius each token actually produces, for labelling and docs. */
const surfaceCornerRem: Record<Exclude<SurfaceCorner, "auto">, string> = {
  none: "0",
  rounded: "0.125rem",
  "rounded-sm": "0.5rem",
  "rounded-md": "1rem",
  "rounded-lg": "1.5rem",
  "rounded-xl": "2rem",
};

/** The radius a container uses when the caller does not pick one. */
export const DEFAULT_SURFACE_CORNER: Exclude<SurfaceCorner, "auto"> =
  "rounded-md";

/**
 * The radius a control uses when the caller does not pick one — the
 * input/button/segment scale, one step looser than the container default
 * (`rounded-md` → `rounded-lg`) on purpose, so a control sits visibly proud
 * of the card it lives in. Components whose docs say "the control corner
 * from the theme" take this.
 */
/**
 * Width of a collapsed side rail — the WorkflowTracker rail and a collapsed
 * SidePanel share it, so a page with both reads as one column of rails.
 */
export const COLLAPSED_RAIL_WIDTH = 56;

/**
 * Timing for a panel opening, collapsing or expanding along its docked axis —
 * SidePanel and the WorkflowTracker rail share it so they move as one family.
 * 300ms `ease-in-out` read as a snap: ease-in-out spends its speed in the
 * middle and arrives abruptly. This curve front-loads the motion and settles
 * slowly, which is what reads as smooth. Applied inline (the easing would
 * otherwise have to survive the safelist).
 */
export const PANEL_SLIDE_DURATION_MS = 450;
export const PANEL_SLIDE_EASING = "cubic-bezier(0.32, 0.72, 0, 1)";
/** `transition` value for the given properties on the shared panel curve. */
export const panelSlideTransition = (...properties: string[]): string =>
  properties
    .map((property) => `${property} ${PANEL_SLIDE_DURATION_MS}ms ${PANEL_SLIDE_EASING}`)
    .join(", ");

/**
 * How a docked panel hands over (or takes back) the space it occupies.
 * `"layout"` (the default, and the historical behaviour) animates the flow
 * size itself: the centre eases along with the panel. Every frame of that
 * sweep relayouts the row, so anything observing the resized subtree — a
 * ResizeObserver, a `min-width: fit-content` floor — runs inside the
 * animation's frame budget on every frame.
 * `"slide"` takes the final flow size in **one** layout and counter-animates
 * the content with `transform` + `opacity`, which WebKitGTK composites on
 * HTML elements. The honest trade: the centre snaps to its new width instead
 * of easing; the panel still appears to sweep. (Never implemented with
 * `scaleX` — it distorts glyphs.)
 */
export const PANEL_MOTIONS = ["layout", "slide"] as const;
export type PanelMotion = (typeof PANEL_MOTIONS)[number];

/**
 * SSR-safe `prefers-reduced-motion` check — the same shape as the chart
 * engine's (`chart/engine/animation.ts`). Panel motion is applied through
 * *inline* `transition` values, which a stylesheet's
 * `prefers-reduced-motion` block cannot override (the `Progress` lesson), so
 * whoever applies the curve reads this flag on the render that starts the
 * transition — a collapse toggle or an `isOpen` flip always re-renders —
 * and applies no duration at all when it is set.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export const DEFAULT_CONTROL_CORNER: Exclude<SurfaceCorner, "auto"> =
  "rounded-lg";

/**
 * The container surface a field implies — used by composite controls (the
 * `DatePicker` calendar's `panelVariant="auto"`) so their furniture reads as
 * part of the field instead of a foreign surface dropped beside it. Field
 * surfaces have no exact container twin, so this picks the nearest fit:
 * `flat` is a bordered box → `outlined`; `elevated` and the lifted `gradient`
 * → `elevated`; `ghost`/`underline` carry no box, so `subtle`; `glass` →
 * `glass`. (Deliberately not `tonal`/`simple` — the hover-filled tints read
 * as chrome, not as a floating calendar.)
 */
export const SURFACE_VARIANT_FOR_FIELD: Record<InputVariant, SurfaceVariant> = {
  flat: "outlined",
  elevated: "elevated",
  gradient: "elevated",
  ghost: "subtle",
  underline: "subtle",
  glass: "glass",
};

/**
 * The surface variants that *are* glass — the ones where chrome has to sit
 * *in* glass rather than on it. Every composite (calendar panels, array
 * cards, the variable picker) used to keep its own copy of this two-item
 * list, which is exactly how one of them ends up rendering a solid button
 * on a blurred card.
 */
export const isGlassSurface = (variant: PlainSurfaceVariant): boolean =>
  variant === "glass" || variant === "liquid-glass";

/** The panel tone that follows a field: the field keeps its accent as the
 *  selected-day tint either way, so the fill takes the neutral default. */
export const PANEL_TONE_FOR_FIELD: SurfaceTone = "none";

/**
 * The field surface a container implies — the reverse pairing: composite
 * controls whose rows of inputs sit *inside* a card (the `KeyValueArrayField`)
 * take their inputs' variant from the card so nothing reads as slabs punched
 * through it (`"auto"`). It is SplitView's search mapping, generalised: boxed
 * surfaces carry bordered `flat` fields, tinted ones the boxless `ghost`,
 * glass needs glass, and a plain (cardless) host gives the default field.
 */
export const INPUT_VARIANT_FOR_SURFACE: Record<
  PlainSurfaceVariant,
  InputVariant
> = {
  none: "flat",
  elevated: "flat",
  outlined: "flat",
  subtle: "ghost",
  tonal: "ghost",
  default: "flat",
  glass: "glass",
  simple: "ghost",
  "liquid-glass": "glass",
  plain: "flat",
};

/**
 * The tone a surface takes when the caller does not pick one. Every surface
 * component — `Panel` and its wrappers — resolves to this same constant, so a
 * default cannot be restated wrongly in one of them.
 */
export const DEFAULT_SURFACE_TONE: SurfaceTone = "none";

/**
 * The `EmptyState` size for a pane that has its own header — a `Panel`
 * sibling like `PagedPanel` or `TagPanel`. `EmptyState`'s own scale is tuned
 * for full-page views (its `md` is a text-lg title with an h-12 disc), so
 * inside a pane the empty/error state must never outgrow the pane's header:
 * pick it at least two steps under the pane's control size.
 */
/**
 * The expand/retract cascade shared by the kit's unfolding collections —
 * `ColorSwatches`, `TagPanel`: a left-to-right step per item opening, a
 * swifter reverse ripple closing, and a hold long enough for the fade to
 * finish before the condensed geometry commits.
 */
export const CASCADE_EXPAND = {
  /** Per-item cascade step, expanding. */
  stepMs: 20,
  /** Per-item step, retracting — swift, right to left. */
  retractStepMs: 8,
  /** How long the expanded layout is held while items step away. */
  holdMs: 300,
  /** How long the clip takes to grow. */
  growMs: 400,
} as const;

export const PANE_EMPTY_STATE_SIZE: Record<ControlSize, ControlSize> = {
  xs: "xs",
  sm: "xs",
  md: "xs",
  lg: "sm",
  xl: "sm",
};

export const getSurfaceCornerClass = (corner: SurfaceCorner): string =>
  surfaceCornerClasses[corner === "auto" ? DEFAULT_SURFACE_CORNER : corner];

export const getSurfaceCornerRem = (corner: SurfaceCorner): string =>
  surfaceCornerRem[corner === "auto" ? DEFAULT_SURFACE_CORNER : corner];

/**
 * The width of a leading-edge accent bar at each container corner. The accent
 * is a piece of the panel's edge, so its weight follows the real radius rather
 * than staying a fixed 4px beside every corner; the two largest container
 * radii need enough colour to remain visible after the rounded clipping
 * removes the top and bottom of the strip. Shared by `ActionPanel`'s accent
 * and `Panel`'s `accentBar` so the two cannot drift.
 *
 * Literal classes only, never interpolated — the Tailwind scanner has to see
 * every one of them, the same rule `TRUE_COLOR_DOT_CLASSES` obeys.
 */
export const SURFACE_EDGE_ACCENT_WIDTH = {
  none: "w-0.5",
  rounded: "w-0.5",
  "rounded-sm": "w-[3px]",
  "rounded-md": "w-1",
  "rounded-lg": "w-1.5",
  "rounded-xl": "w-2",
} as const satisfies Record<Exclude<SurfaceCorner, "auto">, string>;

export const getSurfaceEdgeAccentWidth = (corner: SurfaceCorner): string =>
  SURFACE_EDGE_ACCENT_WIDTH[corner === "auto" ? DEFAULT_SURFACE_CORNER : corner];

/**
 * Container padding, on the same scale every control uses plus a `none` step,
 * so a Panel's padding and the Button inside it are described in one language.
 */
export const SURFACE_PADDINGS = ["none", ...CONTROL_SIZES] as const;
export type SurfacePadding = "none" | ControlSize;

/**
 * The header seam. `SideMenu` draws it below its logo block, and `PageHeader`
 * continues it into the main column; both paint these same classes on their
 * facing edges, so the horizontal line the user sees crossing the shell is
 * spelled exactly once. A component that rounded, padded or recoloured past
 * these would visibly break the seam where the two meet.
 */
export const SIDE_MENU_HEADER_HEIGHT = "h-15";
export const SIDE_MENU_HEADER_SEAM =
  "border-neutral-200 dark:border-neutral-700";
export const SIDE_MENU_HEADER_FILL = "bg-white dark:bg-neutral-900";

/**
 * The webkit scrollbar paint every native scroller in the kit shares — a thin
 * rounded thumb on a transparent track. These live here as complete literals
 * (Tailwind extracts them from this file) so no component re-derives the
 * recipe and quietly drifts a shade.
 *
 * Two tiers, one shade apart:
 * - `THIN_SCROLLBAR` for card and panel bodies, where the surface itself
 *   frames the gutter.
 * - `THIN_SCROLLBAR_FIELD` steps the thumb one shade darker for white
 *   popovers, inputs and bare scroll regions, where the panel-tier thumb
 *   disappears against the field.
 *
 * Both axes are sized on purpose. `::-webkit-scrollbar` sizes each bar along
 * its own extent: `width` thins the *vertical* bar, `height` the *horizontal*
 * one — a constant carrying only `w-*` leaves a horizontal scrollbar at the
 * browser's default ~15px, a fat grey bar under any `overflow-auto` body
 * whose content runs wide. `h-1.5` is inert where nothing scrolls sideways,
 * so every scroller takes the pair. `ScrollArea` deliberately opts out — it
 * hides the native scrollbar and paints its own overlay thumb.
 */
export const THIN_SCROLLBAR =
  "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-200 dark:[&::-webkit-scrollbar-thumb]:bg-neutral-700 hover:[&::-webkit-scrollbar-thumb]:bg-neutral-300 dark:hover:[&::-webkit-scrollbar-thumb]:bg-neutral-600 [&::-webkit-scrollbar-track]:bg-transparent";

export const THIN_SCROLLBAR_FIELD =
  "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-300 dark:[&::-webkit-scrollbar-thumb]:bg-neutral-600 hover:[&::-webkit-scrollbar-thumb]:bg-neutral-400 dark:hover:[&::-webkit-scrollbar-thumb]:bg-neutral-500 [&::-webkit-scrollbar-track]:bg-transparent";

/**
 * The wash a row inside a popup wears — under the pointer, and under the keyboard
 * cursor. One definition for the whole family (`Picker`, `TagPicker`, `Combobox`,
 * `VariablePicker`, `DropdownMenu`, the calendar) because the arithmetic that made
 * it a constant is identical everywhere: these rows sit on a *card*, and a card's
 * dark background is not `neutral-900` but a blend — `--ui-surface-color` at
 * `--ui-surface-alpha` over `--ui-surface-base`. A neutral `simple` card composites
 * to roughly `neutral-800`, which is exactly where the old wash lived:
 * `dark:hover:bg-neutral-800/60` landed one luminance unit from the surface it was
 * meant to stand out of, so the pointer crossed an untinted list with nothing to
 * show for it. A solid step can collide with the card by construction; a blend
 * cannot, because there is no base it does not lighten. The same two classes read
 * on a white popover, on `neutral-900` and on a tinted card alike.
 *
 * Deliberately neutral, not the tone: a row wash that took the popup's hue read as
 * selection two rows down from the one that is selected — which is why
 * `VariablePicker`'s per-group colours ride the badge and the tab, never the row.
 * A caller who wants toned rows on purpose asks for them through `optionHoverTone`;
 * the toned twins of this constant live in `getOptionRowWashClasses`, and the
 * family resolves through `resolveOptionRowWash`, never by hand.
 */
export const POPUP_ROW_WASH = {
  /** Pointer feedback. Lightens in dark, darkens in light — never a step. */
  hover: "hover:bg-neutral-900/5 dark:hover:bg-neutral-100/10",
  /** Where the keyboard is, never a claim of selection: the same whisper as hover. */
  cursor: "bg-neutral-900/5 dark:bg-neutral-100/10",
} as const;

/**
 * The hue a popup row wash may wear: a kit tone, or `"selected"` — the
 * effective selected hue (`optionSelectedTone ?? tone`), so a caller can say
 * "hover wears what the selection wears" without naming the colour twice.
 */
export type OptionRowTone = TrueColor | "selected";

/**
 * The toned twin of `POPUP_ROW_WASH` — a blend, never a step. The alphas ride
 * the same ladder `getSubItemHoverClasses` uses (`-500/15` light, `-500/20`
 * dark), so the wash lightens in dark and darkens in light against any card
 * the way the neutral constant does; only the hue is the caller's. The cursor
 * class is the hover class minus the `hover:` prefix — one whisper, kept so by
 * construction, not by two hand-matched literals.
 *
 * Callers never reach for this directly: the popup family resolves through
 * `resolveOptionRowWash`, which owns the precedence.
 */
export const getOptionRowWashClasses = (tone: TrueColor): {
  hover: string;
  cursor: string;
} => ({
  hover: `hover:bg-${tone}-500/15 dark:hover:bg-${tone}-500/20`,
  cursor: `bg-${tone}-500/15 dark:bg-${tone}-500/20`,
});

/**
 * The toned selected-option triple, lifted out of the five popup components'
 * private `toneTokens` maps — the fill, the copy, and the checkmark/radio ink
 * that must ride with them (a rose row with a blue tick reads broken). Same
 * recipe the components always emitted: `bg-{c}-50` / `dark:bg-{c}-900/20`,
 * `text-{c}-700` / `dark:text-{c}-300`, `text-{c}-500` / `dark:text-{c}-400`.
 */
export const getOptionSelectedClasses = (tone: TrueColor): {
  bg: string;
  text: string;
  icon: string;
} => ({
  bg: `bg-${tone}-50 dark:bg-${tone}-900/20`,
  text: `text-${tone}-700 dark:text-${tone}-300`,
  icon: `text-${tone}-500 dark:text-${tone}-400`,
});

/**
 * The one precedence rule for the popup family's row washes: the selected hue
 * is `optionSelectedTone ?? tone`; the wash is the neutral constant unless
 * `optionHoverTone` names a hue or asks for `"selected"`, in which case it is
 * `getOptionRowWashClasses` of the effective selected hue. Components spread
 * the result into their row classNames — none re-derives the rule.
 */
export const resolveOptionRowWash = (opts: {
  optionHoverTone?: OptionRowTone;
  optionSelectedTone?: TrueColor;
  /** The field's effective tone (the `color` alias already folded). */
  tone: TrueColor;
}): {
  hover: string;
  cursor: string;
  selected: { bg: string; text: string; icon: string };
} => {
  const selectedTone = opts.optionSelectedTone ?? opts.tone;
  const selected = getOptionSelectedClasses(selectedTone);
  if (opts.optionHoverTone === undefined)
    return {
      selected,
      hover: POPUP_ROW_WASH.hover,
      cursor: POPUP_ROW_WASH.cursor,
    };
  const wash = getOptionRowWashClasses(
    opts.optionHoverTone === "selected" ? selectedTone : opts.optionHoverTone,
  );
  return { selected, hover: wash.hover, cursor: wash.cursor };
};

const surfacePaddingClasses: Record<SurfacePadding, string> = {
  none: "p-0",
  xs: "p-2 sm:p-3",
  sm: "p-4 sm:p-5",
  md: "p-6 sm:p-8",
  lg: "p-8 sm:p-10",
  xl: "p-10 sm:p-12",
};

/** The padding a container uses when the caller does not pick one. */
export const DEFAULT_SURFACE_PADDING: SurfacePadding = "sm";

export const getSurfacePaddingClass = (padding: SurfacePadding): string =>
  surfacePaddingClasses[padding] ??
  surfacePaddingClasses[DEFAULT_SURFACE_PADDING];

/**
 * The base (pre-`sm:`) pixel inset behind each `surfacePaddingClasses` token.
 * For the rare caller that has to animate an inset inline — a class cannot
 * transition, and a `transition` value has to name one property — and for
 * `calc()` floors that must add the padding to a measured width. Inline px
 * gives up the responsive `sm:` bump (at most 8px on the widest token, from
 * 640px up); the classes keep it everywhere else.
 */
const SURFACE_PADDING_PX: Record<SurfacePadding, number> = {
  none: 0,
  xs: 8,
  sm: 16,
  md: 24,
  lg: 32,
  xl: 40,
};

export const getSurfacePaddingPx = (padding: SurfacePadding): number =>
  SURFACE_PADDING_PX[padding] ?? SURFACE_PADDING_PX[DEFAULT_SURFACE_PADDING];

/** Every padding token but `none`, for the callers that require a real inset. */
export const getSurfacePaddingClasses = (): Record<SurfacePadding, string> => ({
  ...surfacePaddingClasses,
});

/** Compact controls keep the shared token names at half the container inset.
 * Opt in for small surfaces such as DotStepper; Panel's scale stays unchanged. */
const compactSurfacePaddingClasses: Record<SurfacePadding, string> = {
  none: "p-0",
  xs: "p-1 sm:p-1.5",
  sm: "p-2 sm:p-2.5",
  md: "p-3 sm:p-4",
  lg: "p-4 sm:p-5",
  xl: "p-5 sm:p-6",
};

export const DEFAULT_COMPACT_SURFACE_PADDING: SurfacePadding = "xs";

/** Shared smaller-component inset scale, independent of the component's size. */
export const getCompactSurfacePaddingClass = (
  padding: SurfacePadding = DEFAULT_COMPACT_SURFACE_PADDING,
): string => compactSurfacePaddingClasses[padding] ?? compactSurfacePaddingClasses[DEFAULT_COMPACT_SURFACE_PADDING];

export const getCompactSurfacePaddingClasses = (): Record<SurfacePadding, string> => ({
  ...compactSurfacePaddingClasses,
});

/**
 * The gutter a detached card leaves OUTSIDE itself — the margin between the
 * card and the edges of its container, controllable on every axis on its
 * own. Spelled once here, in the same language as {@link surfacePaddingClasses}
 * but one step smaller per token (`xs` is the `m-2` the floating `SideMenu`
 * carries, and what a paired `PageHeader` leaves above and to its right),
 * and deliberately without the `sm:` steps of the padding scale: a gutter
 * must be one predictable number all the way down, or the menu and header
 * cards stop aligning on the breakpoint.
 */
export const SURFACE_GUTTER_AXES = ["top", "right", "bottom", "left"] as const;
export type SurfaceGutterAxis = (typeof SURFACE_GUTTER_AXES)[number];

const surfaceGutterClasses: Record<
  SurfaceGutterAxis,
  Record<SurfacePadding, string>
> = {
  top: { none: "mt-0", xs: "mt-2", sm: "mt-4", md: "mt-6", lg: "mt-8", xl: "mt-10" },
  right: { none: "mr-0", xs: "mr-2", sm: "mr-4", md: "mr-6", lg: "mr-8", xl: "mr-10" },
  bottom: { none: "mb-0", xs: "mb-2", sm: "mb-4", md: "mb-6", lg: "mb-8", xl: "mb-10" },
  left: { none: "ml-0", xs: "ml-2", sm: "ml-4", md: "ml-6", lg: "ml-8", xl: "ml-10" },
};

/** The gutter a detached card leaves when the caller does not pick one. */
export const DEFAULT_SURFACE_GUTTER: SurfacePadding = "none";

export const getSurfaceGutterClass = (
  axis: SurfaceGutterAxis,
  gutter: SurfacePadding,
): string =>
  surfaceGutterClasses[axis][gutter] ??
  surfaceGutterClasses[axis][DEFAULT_SURFACE_GUTTER];

/**
 * The tones that read as "no tint". Consumers that tint chrome per tone
 * (Table's header band, for instance) route these through the neutral
 * treatment instead of painting a grey-blue header.
 */
export const NEUTRAL_TONES: TrueColor[] = [
  "neutral",
  "slate",
  "gray",
  "zinc",
  "stone",
];

// ── Table density ────────────────────────────────────────────────────────────

/**
 * Cell density for data grids. Deliberately orthogonal to the surface
 * variant: the variant decides how the container is drawn, the density how
 * tight the cells inside it sit. A compact table on glass must read the same
 * as a compact table on an outlined card.
 */
export const TABLE_DENSITIES = ["default", "compact", "minimal"] as const;
export type TableDensity = (typeof TABLE_DENSITIES)[number];

export type TableDensityTokens = {
  /** Padding + text size for body and header cells. */
  cell: string;
  /** Leading cell of a row (overrides `cell`'s left padding). */
  sideLeft: string;
  /** Trailing cell of a row (overrides `cell`'s right padding). */
  sideRight: string;
  /** Vertical padding inside the cell's inner flex wrapper. */
  contentVertical: string;
};

const tableDensityTokens: Record<TableDensity, TableDensityTokens> = {
  default: {
    cell: "px-6 py-5 text-sm",
    sideLeft: "pl-6",
    sideRight: "pr-6",
    contentVertical: "py-1.5",
  },
  compact: {
    cell: "px-4 py-3 text-sm",
    sideLeft: "pl-4",
    sideRight: "pr-4",
    contentVertical: "py-1",
  },
  minimal: {
    cell: "px-3 py-4 text-xs",
    sideLeft: "pl-3",
    sideRight: "pr-3",
    contentVertical: "py-1.5",
  },
};

export const getTableDensityTokens = (
  density: TableDensity,
): TableDensityTokens =>
  tableDensityTokens[density] ?? tableDensityTokens.default;

/**
 * Geometry and opacity of the `gradient` variant's glow.
 *
 * `pad` is reserved on the control's own wrapper and `inset` positions the glow
 * inside it, so the halo is drawn **within the control's layout box**. Painting
 * it outside — the obvious way — means any ancestor with `overflow: auto`
 * clips it, and `Panel`'s body is `overflow-auto` by default. Same rule as the
 * inset focus ring.
 */
export type GlowTokens = {
  /**
   * Padding on the wrapper — sized so the shadow's full reach (offset +
   * spread + blur/2) lands inside the box, where no clipping ancestor can
   * slice the glow.
   */
  pad: string;
  /** Positions the emitter exactly over the field, inside the pad. */
  inset: string;
  /** Shadow blur radius in px. */
  blur: number;
  /** Shadow spread in px. */
  spread: number;
  /** How far apart the two colour lobes sit, in px — the gradient axis. */
  offset: number;
  idleOpacity: number;
  focusOpacity: number;
};

/**
 * The gradient glow is a real glow, not a blurred rectangle: an emitter
 * behind the field carries a two-lobe box-shadow — the gradient's start
 * colour pushed left, its end colour pushed right — so the tone washes
 * around the control like a light source, and the intensity is simply the
 * shadow's geometry (bigger blur/spread/reach, brighter opacity). The reach
 * is sized into the wrapper's padded, overflow-hidden box, so Panels and
 * scroll containers can never slice it — and unlike an inset-blurred halo,
 * a short field cannot collapse it.
 */
const glowTokens: Record<GlowIntensity, GlowTokens> = {
  subtle: {
    pad: "p-4",
    inset: "inset-4",
    blur: 12,
    spread: 0,
    offset: 10,
    idleOpacity: 0.1,
    focusOpacity: 0.22,
  },
  soft: {
    pad: "p-5",
    inset: "inset-5",
    blur: 16,
    spread: 2,
    offset: 10,
    idleOpacity: 0.16,
    focusOpacity: 0.34,
  },
  medium: {
    pad: "p-7",
    inset: "inset-7",
    blur: 24,
    spread: 4,
    offset: 12,
    idleOpacity: 0.3,
    focusOpacity: 0.55,
  },
  strong: {
    pad: "p-10",
    inset: "inset-10",
    blur: 32,
    spread: 8,
    offset: 16,
    idleOpacity: 0.45,
    focusOpacity: 0.8,
  },
};

export const getGlowTokens = (intensity: GlowIntensity): GlowTokens =>
  glowTokens[intensity] ?? glowTokens[DEFAULT_GLOW_INTENSITY];

/**
 * Glow gradient stops: the tone's 600 and 400 shades, read from Tailwind's own
 * custom properties rather than a hard-coded hex table.
 */
export const resolveGlowGradient = (
  tone: TrueColor,
  from?: string,
  to?: string,
): [string, string] => [
  from ?? `var(--color-${tone}-600)`,
  to ?? `var(--color-${tone}-400)`,
];

// ---------------------------------------------------------------------------
// SideMenu / sidebar layout scales
// ---------------------------------------------------------------------------

/**
 * Surface treatments for the `SideMenu` container.
 *
 * `sidebar` is the kit's standing look (a translucent blur pushed into the
 * layout), `inset` is a flat panel with a hairline on the content edge,
 * `floating` is a detached rounded card, `floating-glass` is that card in the
 * kit's liquid-glass language, and `glass` is the liquid-glass language flush
 * in the layout — both glass treatments are tinted with the menu's tone. The
 * rows inside a menu take the matching treatment automatically.
 */
export const SIDEBAR_VARIANTS = [
  "sidebar",
  "inset",
  "floating",
  "floating-glass",
  "glass",
] as const;
export type SidebarVariant = (typeof SIDEBAR_VARIANTS)[number];

/**
 * How a `SideMenu` collapses on desktop.
 *
 * `icon` shrinks it to an icon rail, `offcanvas` removes the panel from the
 * layout entirely (a small handle at the edge opens it again), and `none`
 * makes the panel non-collapsible.
 */
export const SIDEBAR_COLLAPSIBLE_MODES = ["icon", "offcanvas", "none"] as const;
export type SidebarCollapsible = (typeof SIDEBAR_COLLAPSIBLE_MODES)[number];

/** Which edge of the layout the `SideMenu` sits on. */
export const SIDEBAR_SIDES = ["left", "right"] as const;
export type SidebarSide = (typeof SIDEBAR_SIDES)[number];

/**
 * The media query at which a responsive `SideMenu` becomes an offcanvas
 * overlay (below it) instead of using its desktop collapsible mode (above it).
 */
export const SIDEBAR_MOBILE_QUERY = "(max-width: 1023px)";

export interface SideMenuItemTokens {
  /** Fill of the active row. */
  bg: string;
  /** Copy of the active row. */
  text: string;
  /** Wash under the cursor on an idle row. */
  hoverBg: string;
  /** Copy of an idle row under the cursor. */
  hoverText: string;
  /** Icon of the active row. */
  iconActive: string;
  /** Icon of an idle row under the cursor. */
  iconHover: string;
}

/**
 * Per-tone row tokens for the `SideMenu`, generated from `TRUE_COLORS`.
 *
 * The two hand-written 21-tone maps that preceded this (one per kit) were the
 * exact table shape that drifts: every previous hand-written colour map in the
 * kit had.
 */
const sideMenuItemTokens: Record<TrueColor, SideMenuItemTokens> =
  Object.fromEntries(
    TRUE_COLORS.map((color) => [
      color,
      {
        bg: `bg-${color}-50 dark:bg-${color}-500/10`,
        text: `text-${color}-700 dark:text-${color}-400`,
        hoverBg: `hover:bg-${color}-100 dark:hover:bg-${color}-500/20`,
        hoverText: `hover:text-${color}-900 dark:hover:text-${color}-300`,
        iconActive: `text-${color}-600 dark:text-${color}-400`,
        iconHover: `group-hover:text-${color}-700 dark:group-hover:text-${color}-300`,
      },
    ]),
  ) as Record<TrueColor, SideMenuItemTokens>;

// `neutral` steps to a darker scale: a `-50` wash and `-700` copy on the
// neutral surface behind them are nearly invisible, so the standing menu's
// neutral tone keeps a stronger pair.
sideMenuItemTokens.neutral = {
  bg: "bg-neutral-100 dark:bg-neutral-800/60",
  text: "text-neutral-900 dark:text-neutral-100",
  hoverBg: "hover:bg-neutral-200 dark:hover:bg-neutral-700/50",
  hoverText: "hover:text-neutral-900 dark:hover:text-neutral-100",
  iconActive: "text-neutral-900 dark:text-neutral-100",
  iconHover: "group-hover:text-neutral-900 dark:group-hover:text-neutral-100",
};

export const getSideMenuItemTokens = (color: TrueColor): SideMenuItemTokens =>
  sideMenuItemTokens[color] ?? sideMenuItemTokens.blue;

export interface SelectedRowTokens {
  /** Resting wash of the selected row. */
  bg: string;
  /** Copy (and `bg-current` dot) of the selected row. */
  text: string;
}

/**
 * The faded-tone wash for a menu's selected radio row — the row the gutter
 * dot marks. A checked `type: "radio"` row otherwise wears no fill at all:
 * the whole selection lives in a 6px dot. This is the kit's faded-tone
 * grammar (`Picker.optionSelectedBg`'s exact pair) — paler than the panel in
 * light (`{c}-50`), sunk deeper than it in dark (`{c}-900/20`) — so the row
 * answers with its tone before the dot is even noticed.
 *
 * `neutral` steps up to the SideMenu active-row pair: a `{c}-900/20` wash on
 * a neutral-900 menu panel is the same paint on the same paint — invisible.
 *
 * Generated from `TRUE_COLORS` for the reason every generated table in this
 * file exists: the last hand-written 21-tone literal (Picker's) spelled
 * `red` as rose and `green` as emerald, and the misspelled classes were never
 * emitted at all. Template-literal classes, so every shape needs a matching
 * `@source inline()` line in `scripts/generate-safelist.mjs` — all four
 * already ship (`bg-{COLOR}-50`, `text-{COLOR}-700`, `dark:text-{COLOR}-300`,
 * `dark:bg-{COLOR}-900/20`); `themeSafelist.test.ts` walks this getter.
 */
const selectedRowTokens: Record<TrueColor, SelectedRowTokens> =
  Object.fromEntries(
    TRUE_COLORS.map((color) => [
      color,
      {
        bg: `bg-${color}-50 dark:bg-${color}-900/20`,
        text: `text-${color}-700 dark:text-${color}-300`,
      },
    ]),
  ) as Record<TrueColor, SelectedRowTokens>;

selectedRowTokens.neutral = {
  bg: "bg-neutral-100 dark:bg-neutral-800/60",
  text: "text-neutral-900 dark:text-neutral-100",
};

export const getSelectedRowTokens = (color: TrueColor): SelectedRowTokens =>
  selectedRowTokens[color] ?? selectedRowTokens.blue;

/**
 * How a `Tree`/`FileTree` row wears its tone.
 *
 * `soft` is the kit's faded wash — the pairing `Tree` shipped from its first
 * row; `solid` is the active-row look, a full tone fill carrying the
 * glyph-fill ink (`{c}-700`/`{c}-400` disc, white ink light, `{c}-950` ink
 * dark), the recipe that keeps copy legible on yellow and lime where the dot
 * step (500/400) is not.
 */
export type TreeRowVariant = "soft" | "solid";

export interface TreeRowTokens {
  /** Classes for the chosen row — they replace the hover classes entirely. */
  selected: string;
  /** Classes for an unselected row at hover. */
  hover: string;
}

/**
 * The row ladder per tone and variant. Hover follows tone: an unselected row
 * warms to the panel's colour before it is ever chosen — a pale `{c}-100/70`
 * wash under `soft`, a half-filled `{c}-500/25` preview under `solid` that
 * previews what a click will confirm.
 *
 * Template-literal classes, generated from `TRUE_COLORS` for the reason every
 * table here is generated: shapes must be declared in
 * `scripts/generate-safelist.mjs` (`bg-{COLOR}-50/80`, `bg-{COLOR}-700`,
 * `text-white`, `dark:bg-{COLOR}-400`, `dark:text-{COLOR}-950`, the two
 * `hover:bg-{COLOR}` families with their `dark:` twins) and
 * `themeSafelist.test.ts` walks this table to keep the declaration honest.
 */
const treeRowTokens: Record<TreeRowVariant, Record<TrueColor, TreeRowTokens>> =
  {
    soft: Object.fromEntries(
      TRUE_COLORS.map((color) => [
        color,
        {
          selected: `bg-${color}-50/80 text-${color}-800 dark:bg-${color}-500/10 dark:text-${color}-300`,
          hover: `hover:bg-${color}-100/70 dark:hover:bg-${color}-500/15`,
        },
      ]),
    ) as Record<TrueColor, TreeRowTokens>,
    solid: Object.fromEntries(
      TRUE_COLORS.map((color) => [
        color,
        {
          selected: `bg-${color}-700 text-white dark:bg-${color}-400 dark:text-${color}-950`,
          hover: `hover:bg-${color}-500/25 dark:hover:bg-${color}-400/25`,
        },
      ]),
    ) as Record<TrueColor, TreeRowTokens>,
  };

// A neutral panel must stay the browser-neutral panel: today's rows hover on
// `neutral-100/70` and the generated hue step would tint what nobody tinted.
treeRowTokens.soft.neutral = {
  ...treeRowTokens.soft.neutral,
  hover: "hover:bg-neutral-100/70 dark:hover:bg-neutral-800/50",
};

export const getTreeRowTokens = (
  tone: TrueColor,
  variant: TreeRowVariant,
): TreeRowTokens => treeRowTokens[variant][tone] ?? treeRowTokens[variant].blue;

/**
 * Resting copy for an idle `SideMenu` row, per surface context.
 *
 * A see-through surface composites over unknown content, so the light end of
 * the neutral scale disappears on it — the same two-step rule as
 * `getSurfaceTextTokens`.
 */
export const SIDEBAR_IDLE_COPY = {
  solid: {
    text: "text-neutral-600 dark:text-neutral-400",
    icon: "text-neutral-400 dark:text-neutral-500",
  },
  glass: {
    text: "text-neutral-800 dark:text-neutral-100",
    icon: "text-neutral-600 dark:text-neutral-300",
  },
} as const;
export type SidebarIdleCopyKind = keyof typeof SIDEBAR_IDLE_COPY;

/**
 * Hairlines and tertiary copy per surface context.
 *
 * The same two-step rule as `SIDEBAR_IDLE_COPY` and `getSurfaceTextTokens`:
 * a translucent surface composites over unknown content, where the light end
 * of the neutral scale disappears — so glass surfaces get a stronger pair.
 * A divider that reads on the solid `sidebar` look is invisible on `glass`.
 */
const SIDEBAR_SURFACE_COPY: Record<
  SidebarIdleCopyKind,
  { divider: string; muted: string }
> = {
  solid: {
    divider: "border-neutral-200/60 dark:border-neutral-700/60",
    muted: "text-neutral-400 dark:text-neutral-500",
  },
  glass: {
    divider: "border-white/30 dark:border-white/10",
    muted: "text-neutral-700 dark:text-neutral-200",
  },
};

export interface SidebarSurfaceTokens {
  /** Fill and blur of the layer painted behind the content. */
  fill: string;
  /**
   * Opaque counterpart of `fill`, for states where the panel grows over other
   * content (the hover-rail expansion) and must not show it through. A
   * translucent `fill` there reads as a second, see-through layer.
   */
  solidFill: string;
  /** Edge treatment. Empty when the panel is flush and borderless. */
  border: string;
  /** Which edges carry the border: the content-facing one only, or all. */
  borderSides: "start" | "all";
  /** Shadow cast toward the content (left-side panel). */
  shadow: string;
  /** Shadow cast toward the content (right-side panel). */
  shadowRight: string;
  /** Corner radius. Empty when flush. */
  radius: string;
  /** Offset from the layout edges ("" = flush, a margin when detached). */
  offset: string;
  /** Whether the row copy needs the see-through contrast step. */
  idleCopy: SidebarIdleCopyKind;
  /** Hairline between regions of the panel (dividers, section seams). */
  divider: string;
  /** Tertiary copy — section titles, the empty-search note, idle glyphs. */
  muted: string;
}

const sidebarSurfaceTokens: Record<
  Exclude<SidebarVariant, "glass" | "floating-glass">,
  Omit<SidebarSurfaceTokens, "divider" | "muted">
> = {
  sidebar: {
    fill: "backdrop-blur-2xl bg-white/70 dark:bg-neutral-900/90",
    solidFill: "bg-white dark:bg-neutral-900",
    border: "",
    borderSides: "start",
    shadow:
      "shadow-[10px_0_30px_-10px_rgba(0,0,0,0.1)] dark:shadow-[10px_0_30px_-10px_rgba(0,0,0,0.4)]",
    shadowRight:
      "shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.1)] dark:shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.4)]",
    radius: "",
    offset: "",
    idleCopy: "solid",
  },
  inset: {
    fill: "bg-white dark:bg-neutral-950",
    solidFill: "bg-white dark:bg-neutral-950",
    border: "border-neutral-200 dark:border-neutral-800",
    borderSides: "start",
    shadow: "",
    shadowRight: "",
    radius: "",
    offset: "",
    idleCopy: "solid",
  },
  floating: {
    fill: "bg-white dark:bg-neutral-900",
    solidFill: "bg-white dark:bg-neutral-900",
    border: "border-neutral-200/60 dark:border-neutral-700/80",
    borderSides: "all",
    shadow: "shadow-xl",
    shadowRight: "shadow-xl",
    // The detached card's corner — the kit's medium container default.
    radius: getSurfaceCornerClass(DEFAULT_SURFACE_CORNER),
    offset: "m-2",
    idleCopy: "solid",
  },
};

/**
 * The container treatment for a `SideMenu` variant. The glass treatments are
 * resolved from the shared glass module at the call site, so their fill is
 * tinted with the menu's tone and cannot drift from `Panel`'s glass.
 * `floating-glass` is the glass treatment with the floating card's geometry
 * (offset, radius) layered on top.
 */
export const getSidebarSurfaceTokens = (
  variant: SidebarVariant,
  color: TrueColor,
): SidebarSurfaceTokens => {
  const base =
    variant === "glass" || variant === "floating-glass"
      ? (() => {
          const glassSurface: Omit<SidebarSurfaceTokens, "divider" | "muted"> =
            {
              fill: `backdrop-blur-2xl ${getSurfaceGlassFillClass(color, "frosted")}`,
              // Near-opaque so the hover-rail expansion does not show the rail or
              // a sibling menu through the panel.
              solidFill: "backdrop-blur-2xl bg-white/95 dark:bg-neutral-900/95",
              border: "border-white/50 dark:border-white/10",
              borderSides: "all",
              shadow: "shadow-xl",
              shadowRight: "shadow-xl",
              radius: "",
              offset: "",
              idleCopy: "glass",
            };
          return variant === "floating-glass"
            ? {
                ...glassSurface,
                // The floating card's geometry — its corner is the kit's
                // medium default, spelled once like every other detached
                // container's.
                radius: getSurfaceCornerClass(DEFAULT_SURFACE_CORNER),
                offset: "m-2",
              }
            : glassSurface;
        })()
      : (sidebarSurfaceTokens[variant] ?? sidebarSurfaceTokens.sidebar);
  return {
    ...base,
    ...SIDEBAR_SURFACE_COPY[base.idleCopy],
  };
};

// ---------------------------------------------------------------------------
// Breadcrumb
// ---------------------------------------------------------------------------

/**
 * The tone of a `Breadcrumb` — what the links turn into under the cursor,
 * what the current crumb is painted with, and the ring a crumb focuses with.
 *
 * The copy pair follows the kit's contrast rule for text on the page
 * background (the one `Button`'s `link` treatment follows): `-700` light —
 * measured min 4.93:1 across the 21 tones — and `-300` dark. The old inline
 * `-600`/`-400` hover pair was the mid-luminance band that whole rule exists
 * to leave: `{c}-600` on white measured 2.94:1 on yellow.
 */
export type BreadcrumbToneTokens = {
  /** Copy of a crumb under the cursor. */
  hover: string;
  /** Copy of the crumb that *is* the current page. */
  current: string;
  /** Focus ring of a crumb link, including its `focus-visible:` prefix. */
  focusRing: string;
};

const breadcrumbToneTokens: Record<TrueColor, BreadcrumbToneTokens> =
  Object.fromEntries(
    TRUE_COLORS.map((color) => [
      color,
      {
        hover: `hover:text-${color}-700 dark:hover:text-${color}-300`,
        current: `text-${color}-700 dark:text-${color}-300`,
        focusRing: `focus-visible:ring-${color}-400`,
      },
    ]),
  ) as Record<TrueColor, BreadcrumbToneTokens>;

export const getBreadcrumbToneTokens = (
  color: TrueColor,
): BreadcrumbToneTokens =>
  breadcrumbToneTokens[color] ?? breadcrumbToneTokens.blue;

/**
 * Geometry of a `Breadcrumb` at each shared control size.
 *
 * Anchored to the control scale — the text step is `getControlSizeTokens`'
 * at every size — but the chip insets and icons are the compact versions of
 * those steps, because a crumb is hierarchy copy that happens to be a link,
 * not a control: the trigger-family paddings would space the trail wider
 * than the sentence it sits in. Same precedent as the Toast size table.
 */
export type BreadcrumbSizeTokens = {
  /** Crumb text size — the control scale's step. */
  text: string;
  /** Hit-area inset of the crumb chip. */
  chip: string;
  /** Space between a crumb's icon and its label. */
  gap: string;
  /** Icon dimensions. */
  icon: string;
  /** Separator glyph dimensions. */
  separator: string;
};

const breadcrumbSizeTokens: Record<ControlSize, BreadcrumbSizeTokens> = {
  xs: {
    text: "text-xs",
    chip: "px-1 py-0.5",
    gap: "gap-1",
    icon: "h-3.5 w-3.5",
    separator: "h-3 w-3",
  },
  sm: {
    text: "text-xs",
    chip: "px-1.5 py-0.5",
    gap: "gap-1",
    icon: "h-4 w-4",
    separator: "h-3 w-3",
  },
  md: {
    text: "text-sm",
    chip: "px-1.5 py-1",
    gap: "gap-1.5",
    icon: "h-4 w-4",
    separator: "h-3.5 w-3.5",
  },
  lg: {
    text: "text-base",
    chip: "px-2 py-1",
    gap: "gap-1.5",
    icon: "h-5 w-5",
    separator: "h-4 w-4",
  },
  xl: {
    text: "text-base",
    chip: "px-2 py-1.5",
    gap: "gap-2",
    icon: "h-6 w-6",
    separator: "h-4 w-4",
  },
};

export const getBreadcrumbSizeTokens = (
  size: ControlSize,
): BreadcrumbSizeTokens =>
  breadcrumbSizeTokens[size] ?? breadcrumbSizeTokens.md;

const colors: readonly TrueColor[] = TRUE_COLORS;

type ButtonTheme = Record<ButtonVariant, Record<TrueColor, string>>;
type ButtonHoverTheme = Record<ButtonVariant, Record<TrueColor, string>>;
type ButtonActiveTheme = Record<ButtonVariant, Record<TrueColor, string>>;
type ButtonActiveHoverTheme = Record<ButtonVariant, Record<TrueColor, string>>;
type ToggleTheme = Record<TrueColor, string>;
type CheckboxTheme = Record<TrueColor, string>;
type SpinnerTheme = Record<TrueColor, [string, string, string, string]>;
type LoaderTheme = Record<TrueColor, { track: string; bar: string }>;
type MultiToggleTheme = Record<
  TrueColor,
  { active: string; activeText: string; indicator: string; hover: string }
>;
type MultiToggleVariantTokens = {
  softIndicator: string;
  activeText: string;
  hover: string;
};
type MultiToggleVariantTheme = Record<TrueColor, MultiToggleVariantTokens>;

type TabsColorTokens = {
  hoverText: string;
  activeText: string;
  onAccentText: string;
  focusRing: string;
  accentBg: string;
  subtleBg: string;
  subtleHoverBg: string;
  segmentedContainer: string;
  badgeSubtle: string;
  badgeStrong: string;
  badgeOnAccent: string;
  underlineActive: string;
};

type TabsTheme = Record<TrueColor, TabsColorTokens>;

type PanelToneConfig = {
  border: string;
  /**
   * Hairline for the `outlined` variant. Deliberately lighter than `border`
   * and paired with a low-alpha dark value, so the outline reads as a hairline
   * in both modes instead of a hard rule in light mode.
   */
  outlineBorder: string;
  heading: string;
  muted: string;
  badge: string;
  subtleBg: string;
  tonalBg: string;
  /**
   * The edge the `tonal` fill needs, which neither existing hairline is.
   * Measured against the tonal fill itself, each hairline fitted in only one
   * mode: `border`'s light rung reads (1.18:1) while its dark `{c}-500/50`
   * measures 1.59:1 — a frame, not an edge; `outlineBorder`'s dark rung reads
   * (1.13:1) while its light `{c}-200` measures 1.06:1 on the `{c}-200/60`
   * fill, the same one-step-off-the-fill mistake as a divider that sinks into
   * the tinted card it belongs to. So this is `border`'s light half plus
   * `outlineBorder`'s dark half: the hue the fill already wears, stepped one
   * place further along the direction that fill travelled — deeper than the
   * page in light, brighter than `neutral-900` in dark.
   */
  tonalBorder: string;
  glassBg: string;
  glassBorder: string;
  liquidBg: string;
  liquidBorder: string;
  liquidShadow: string;
  liquidHeading: string;
  overlayGradient: string;
  decorationShape: string;
  decorationGradient: string;
};

type PanelTheme = Record<TrueColor, PanelToneConfig>;

type StepperToneConfig = {
  activeBg: string;
  activeText: string;
  completedBg: string;
  completedText: string;
  pendingBorder: string;
  pendingText: string;
  underlineBase: string;
};

type StepperTheme = Record<TrueColor, StepperToneConfig>;

type BadgeTheme = Record<TrueColor, string>;
type PillTheme = Record<
  TrueColor,
  Record<
    "solid" | "soft" | "outline",
    { base: string; border?: string; hover?: string }
  >
>;
type AlertTheme = Record<
  TrueColor,
  {
    subtle: string;
    solid: string;
    outline: string;
    icon: string;
    text: string;
    border: string;
    dismiss: string;
  }
>;

type StatTileTheme = Record<
  TrueColor,
  {
    decorationBg: string;
    iconColor: string;
    divider: string;
  }
>;

type ButtonSelectorColorTokens = {
  selectedBorder: string;
  selectedBg: string;
  selectedIcon: string;
  selectedLabel: string;
  selectedIndicatorBg: string;
  selectedIndicatorBorder: string;
  selectedIndicatorDot: string;
};

type ButtonSelectorTheme = Record<TrueColor, ButtonSelectorColorTokens>;

interface ThemeDefinition {
  button: ButtonTheme;
  buttonHover: ButtonHoverTheme;
  buttonActive: ButtonActiveTheme;
  buttonActiveHover: ButtonActiveHoverTheme;
  toggle: ToggleTheme;
  checkbox: CheckboxTheme;
  spinner: SpinnerTheme;
  loader: LoaderTheme;
  multiToggle: MultiToggleTheme;
  multiToggleVariant: MultiToggleVariantTheme;
  tabs: TabsTheme;
  panel: PanelTheme;
  stepper: StepperTheme;
  badge: BadgeTheme;
  pill: PillTheme;
  alert: AlertTheme;
  statTile: StatTileTheme;
  buttonSelector: ButtonSelectorTheme;
}

/**
 * The dark-mode solid fill step per tone: the lightest of -500/-600/-700
 * that keeps a white label at WCAG AA's 4.5:1 against Tailwind v4's palette
 * (measured; react/src/theme/contrast.test.ts re-asserts every rendered
 * pair, so a stale entry here fails the gate by tone). Hover sits exactly
 * one step deeper — always more contrast under white ink, never less.
 */
const DARK_SOLID_FILL_STEP: Record<TrueColor, 500 | 600 | 700> = {
  red: 600, orange: 700, amber: 700, yellow: 700, lime: 700, green: 700,
  emerald: 700, teal: 700, cyan: 700, sky: 700, blue: 600, indigo: 500,
  violet: 600, purple: 600, fuchsia: 600, rose: 600, slate: 500, gray: 500,
  zinc: 500, neutral: 500, stone: 500,
};

const createTheme = (): ThemeDefinition => {
  const empty = () => ({}) as Record<TrueColor, string>;
  const theme: ThemeDefinition = {
    button: {
      solid: empty(),
      soft: empty(),
      outline: empty(),
      ghost: empty(),
      simple: empty(),
      link: empty(),
      clear: empty(),
      icon: empty(),
      glass: empty(), // glass variant uses dynamic classes (getGlassFillClass)
    },
    buttonHover: {
      solid: empty(),
      soft: empty(),
      outline: empty(),
      ghost: empty(),
      simple: empty(),
      link: empty(),
      clear: empty(),
      icon: empty(),
      glass: empty(), // glass variant uses dynamic classes at runtime
    },
    buttonActive: {
      solid: empty(),
      soft: empty(),
      outline: empty(),
      ghost: empty(),
      simple: empty(),
      link: empty(),
      clear: empty(),
      icon: empty(),
      glass: empty(), // glass variant uses dynamic classes at runtime
    },
    buttonActiveHover: {
      solid: empty(),
      soft: empty(),
      outline: empty(),
      ghost: empty(),
      simple: empty(),
      link: empty(),
      clear: empty(),
      icon: empty(),
      glass: empty(), // glass variant uses dynamic classes at runtime
    },
    toggle: {} as ToggleTheme,
    checkbox: {} as CheckboxTheme,
    spinner: {} as SpinnerTheme,
    loader: {} as LoaderTheme,
    multiToggle: {} as MultiToggleTheme,
    multiToggleVariant: {} as MultiToggleVariantTheme,
    tabs: {} as TabsTheme,
    panel: {} as PanelTheme,
    stepper: {} as StepperTheme,
    badge: {} as BadgeTheme,
    pill: {} as PillTheme,
    alert: {} as AlertTheme,
    statTile: {} as StatTileTheme,
    buttonSelector: {} as ButtonSelectorTheme,
  };

  colors.forEach((color) => {
    // Button
    //
    // Every fill that carries copy or a glyph is stepped one shade out of the
    // mid-luminance band the old table lived in, per the kit's contrast rule
    // (the one `Alert` and `Checkbox` already follow). Measured against
    // Tailwind v4's oklch palette, all 21 tones, both themes:
    //
    //   old solid light  white on {c}-500   1.91 (yellow) – 4.40 (violet) — 14/21 under 4.5:1
    //   old solid dark   white on {c}-400   1.53 (lime)   – 3.13 (indigo) — 21/21 under 4.5:1
    //   old text variants {c}-600 on white  2.94 (yellow) – 5.9+ (indigo) — 9/21 under 4.5:1
    //
    //   new solid light  white on {c}-700   min 4.93 (yellow)
    //   new solid dark   white on {c}-{500|600|700} per tone, min 4.51 (rose)
    //   new text variants {c}-700 on white  min 4.93 (yellow)
    //
    // The dark solid mirrors the light one — deep saturated fill + white
    // ink, the dark-UI primary idiom. The vibrant {c}-400 fill was the
    // outlier, not the ink: under {c}-950 it measured min 5.14 (a duotone
    // wash), under neutral black min 6.73 — both AA, both still read as a
    // chip pasted onto dark chrome at button size on a dark page. So the
    // fill steps down, not the ink: each tone keeps white copy and drops
    // to the lightest step of -500/-600/-700 that clears AA (see
    // DARK_SOLID_FILL_STEP) — the most vibrant white tolerates per hue.
    // Cool tones ride high (indigo -500 at 4.58, violet/purple/blue -600
    // at 5.3–5.9, red/fuchsia/rose -600 at 4.5–4.8), warm and mid tones
    // sit at -700 (4.92–5.85), neutrals at -500. Hover steps one deeper
    // (min 6.06). The persistent active state stays the light tile
    // ({c}-300 + black, min 10.45): selection is a tile, not a hint.
    //
    // Hover follows the same rule in the direction that *improves* contrast
    // (dark fills darken under the white label), so no transient state
    // regresses below 4.5:1 either.
    //
    // Light-mode text on a *tinted* fill: -700 clears WCAG AA for 20 of the
    // 21 tones, but green-700 on the green-100 hover/active tint measures
    // 4.497:1 — 0.003 under 4.5 (the contrast gate in
    // react/src/theme/contrast.test.ts asserts the whole matrix). Green
    // takes -800 for the tinted-fill text variants (6.45:1 on green-100).
    // link/clear sit on the page background, where green-700 passes, and
    // are deliberately left at -700.
    const lightText = color === "green" ? "green-800" : `${color}-700`;
    theme.button.solid[color] =
      `bg-${color}-700 text-white shadow-sm hover:bg-${color}-800 focus-visible:ring-2 focus-visible:ring-${color}-500 focus-visible:ring-offset-2 dark:bg-${color}-${DARK_SOLID_FILL_STEP[color]} dark:hover:bg-${color}-${DARK_SOLID_FILL_STEP[color] + 100}`;
    theme.button.soft[color] =
      `bg-${color}-50 text-${lightText} ring-1 ring-inset ring-${color}-200 hover:bg-${color}-100 focus-visible:ring-2 focus-visible:ring-${color}-400 focus-visible:ring-offset-2 dark:bg-${color}-500/10 dark:text-${color}-200 dark:ring-${color}-500/40 dark:hover:bg-${color}-500/20`;
    theme.button.outline[color] =
      `border border-${color}-200 text-${lightText} hover:bg-${color}-100 focus-visible:ring-2 focus-visible:ring-${color}-400 focus-visible:ring-offset-2 dark:border-${color}-500/50 dark:text-${color}-200 dark:hover:bg-${color}-500/10`;
    theme.button.ghost[color] =
      `text-${lightText} hover:bg-${color}-100 focus-visible:ring-2 focus-visible:ring-${color}-400 focus-visible:ring-offset-2 dark:text-${color}-200 dark:hover:bg-${color}-500/10`;
    // The ghost that keeps its wash on: no border and no rim of its own, so
    // the only thing separating its four rungs is the depth of the fill and
    // the weight of the ink on it (`simpleFillShades`). `lightText`'s green
    // exception is moot here — this variant wears -800 and deeper everywhere.
    const simpleStep = simpleFillShades(color);
    theme.button.simple[color] =
      `bg-${color}-${simpleStep.rest} text-${color}-800 hover:bg-${color}-${simpleStep.hover} hover:text-${color}-900 focus-visible:ring-2 focus-visible:ring-${color}-400 focus-visible:ring-offset-2 dark:bg-${color}-500/10 dark:text-${color}-200 dark:hover:bg-${color}-500/20 dark:hover:text-${color}-100`;
    theme.button.link[color] =
      `text-${color}-700 hover:text-${color}-800 hover:underline dark:text-${color}-200 dark:hover:text-${color}-300`;
    theme.button.clear[color] =
      `text-${color}-700 hover:text-${color}-800 dark:text-${color}-200`;
    theme.button.icon[color] =
      `text-${lightText} bg-${color}-50 hover:bg-${color}-100 focus-visible:ring-2 focus-visible:ring-${color}-400 focus-visible:ring-offset-2 dark:text-${color}-200 dark:bg-${color}-500/10 dark:hover:bg-${color}-500/20`;

    // Button hover classes (accent override — matches the hover portion of each button variant above)
    theme.buttonHover.solid[color] =
      `hover:bg-${color}-800 dark:hover:bg-${color}-${DARK_SOLID_FILL_STEP[color] + 100}`;
    theme.buttonHover.soft[color] =
      `hover:bg-${color}-100 dark:hover:bg-${color}-500/20`;
    theme.buttonHover.outline[color] =
      `hover:bg-${color}-100 dark:hover:bg-${color}-500/10`;
    theme.buttonHover.ghost[color] =
      `hover:bg-${color}-100 dark:hover:bg-${color}-500/10`;
    theme.buttonHover.simple[color] =
      `hover:bg-${color}-${simpleStep.hover} hover:text-${color}-900 dark:hover:bg-${color}-500/20 dark:hover:text-${color}-100`;
    theme.buttonHover.link[color] =
      `hover:text-${color}-800 hover:underline dark:hover:text-${color}-300`;
    theme.buttonHover.clear[color] =
      `hover:text-${color}-800 dark:hover:text-${color}-300`;
    theme.buttonHover.icon[color] =
      `hover:bg-${color}-100 dark:hover:bg-${color}-500/20`;

    // Button active classes (persistent "on" state — lighter shade, no hover).
    // `icon` is the deliberate exception: an icon button is the selection
    // paint of IconToggleGroup, where a 15–20% alpha wash on a tone-tinted
    // track vanished entirely. Its on-state is the solid button's own gated
    // fill (`{c}-700` + white, `{c}-{500|600|700}` + white in dark per
    // DARK_SOLID_FILL_STEP) — the MultiToggle
    // indicator's grammar: the selection is a tile, not a hint. `ghost`
    // deliberately keeps the lighter wash: Tabs paints its active actions
    // through the ghost slot and must not gain a saturated tile.
    theme.buttonActive.solid[color] =
      `bg-${color}-200 text-${color}-900 shadow-sm dark:bg-${color}-300 dark:text-black`;
    theme.buttonActive.soft[color] =
      `bg-${color}-100 text-${lightText} ring-1 ring-inset ring-${color}-300 dark:bg-${color}-500/20 dark:text-${color}-100 dark:ring-${color}-400/50`;
    theme.buttonActive.outline[color] =
      `border border-${color}-300 bg-${color}-50 text-${lightText} dark:border-${color}-400/60 dark:bg-${color}-500/15 dark:text-${color}-100`;
    theme.buttonActive.ghost[color] =
      `bg-${color}-100 text-${lightText} dark:bg-${color}-500/15 dark:text-${color}-100`;
    // A rung under `ghost`'s, which is the most `ghost` may offer without
    // turning a tab's active action into a saturated tile. The self-contained
    // pair the contrast gate reads on its own: fill and ink in both schemes.
    theme.buttonActive.simple[color] =
      `bg-${color}-${simpleStep.active} text-${color}-${simpleStep.activeInk} dark:bg-${color}-400/25 dark:text-${color}-100`;
    theme.buttonActive.link[color] =
      `text-${color}-800 underline dark:text-${color}-300`;
    theme.buttonActive.clear[color] =
      `text-${color}-800 dark:text-${color}-300`;
    theme.buttonActive.icon[color] =
      `bg-${color}-700 text-white shadow-sm dark:bg-${color}-${DARK_SOLID_FILL_STEP[color]}`;

    // Button active-hover classes (hover within the active state).
    // Light-mode soft/ghost/icon step the *text* out to -800 because their
    // fill steps to -200 and {c}-700 on {c}-200 only reaches 3.84 on orange;
    // -800 clears 4.5:1 on all 21. Explicit dark hover text prevents the
    // light hover color from overriding the active dark text.
    theme.buttonActiveHover.solid[color] =
      `hover:bg-${color}-300 dark:hover:bg-${color}-200`;
    theme.buttonActiveHover.soft[color] =
      `hover:bg-${color}-200 hover:text-${color}-800 dark:hover:bg-${color}-500/30 dark:hover:text-${color}-100`;
    theme.buttonActiveHover.outline[color] =
      `hover:bg-${color}-100 dark:hover:bg-${color}-500/25`;
    theme.buttonActiveHover.ghost[color] =
      `hover:bg-${color}-200 hover:text-${color}-800 dark:hover:bg-${color}-500/25 dark:hover:text-${color}-100`;
    // Light holds the fill — a fourth rung deeper fails AA (`-400` under
    // `-900` is 3.48:1 on rose) — and steps the ink instead, the same move
    // `solid` light makes above. Dark steps the fill, and steps it *lighter*
    // (`-500/20` → `-400/30`), so the on-state reads as a tone up.
    theme.buttonActiveHover.simple[color] =
      `hover:bg-${color}-${simpleStep.active} hover:text-${color}-950 dark:hover:bg-${color}-400/30 dark:hover:text-${color}-50`;
    theme.buttonActiveHover.link[color] =
      `hover:text-${color}-900 dark:hover:text-${color}-200`;
    theme.buttonActiveHover.clear[color] =
      `hover:text-${color}-900 dark:hover:text-${color}-200`;
    theme.buttonActiveHover.icon[color] =
      `hover:bg-${color}-800 dark:hover:bg-${color}-${DARK_SOLID_FILL_STEP[color] + 100}`;

    // Toggle
    theme.toggle[color] =
      `peer-checked:bg-${color}-500 peer-checked:border-${color}-500 peer-focus:ring-${color}-400 dark:peer-checked:bg-${color}-400`;

    // Checkbox
    theme.checkbox[color] =
      `accent-${color}-600 focus-visible:ring-${color}-500 dark:focus-visible:ring-${color}-400`;

    // Spinner
    theme.spinner[color] = [
      `border-t-${color}-500 dark:border-t-${color}-300`,
      `border-r-${color}-300 dark:border-r-${color}-200`,
      `border-b-${color}-200 dark:border-b-${color}-100/60`,
      `border-l-${color}-100 dark:border-l-${color}-100/40`,
    ];

    // Loader
    theme.loader[color] = {
      track: `bg-${color}-100/60 dark:bg-${color}-900/40`,
      bar: `bg-${color}-500`,
    };

    // MultiToggle
    theme.multiToggle[color] = {
      active: `bg-${color}-500/90 dark:bg-${color}-400/90`,
      activeText: `text-${color}-700 dark:text-${color}-200`,
      indicator: `bg-${color}-500/15 dark:bg-${color}-400/20 border border-${color}-400/40 dark:border-${color}-300/20`,
      hover: `hover:text-${color}-600 dark:hover:text-${color}-300`,
    };

    // MultiToggle variant (solid/soft)
    theme.multiToggleVariant[color] = {
      softIndicator: `bg-${color}-100 dark:bg-${color}-900/30`,
      activeText: `text-${color}-600 dark:text-${color}-400`,
      hover: `hover:text-${color}-600 dark:hover:text-${color}-400`,
    };

    // Tabs
    theme.tabs[color] = {
      hoverText: `hover:text-${color}-500 dark:hover:text-${color}-200`,
      activeText: `text-${color}-600 dark:text-${color}-300`,
      onAccentText: "text-white dark:text-white",
      focusRing: `focus-visible:ring-${color}-400`,
      accentBg: `bg-${color}-500 dark:bg-${color}-400`,
      subtleBg: `bg-${color}-50 dark:bg-${color}-500/10`,
      subtleHoverBg: `hover:bg-${color}-100 dark:hover:bg-${color}-500/20`,
      segmentedContainer: `border-${color}-200 bg-${color}-50 dark:border-${color}-500/40 dark:bg-${color}-700/10`,
      badgeSubtle: `bg-${color}-100 text-${color}-600 dark:bg-${color}-500/20 dark:text-${color}-200`,
      badgeStrong: `bg-${color}-200 text-${color}-700 dark:bg-${color}-500/40 dark:text-${color}-100`,
      badgeOnAccent: "bg-white/20 text-white",
      underlineActive: `after:bg-${color}-500 dark:after:bg-${color}-400`,
    };

    // Panel
    theme.panel[color] = {
      border: `border-${color}-300 dark:border-${color}-500/50`,
      outlineBorder: `border-${color}-200 dark:border-${color}-500/25`,
      heading: `text-${color}-700 dark:text-${color}-200`,
      muted: `text-${color}-600/90 dark:text-${color}-200/85`,
      badge: `bg-${color}-100 text-${color}-700 dark:bg-${color}-500/20 dark:text-${color}-100`,
      subtleBg: `bg-${color}-50/80 dark:bg-${color}-500/10`,
      tonalBg: `bg-${color}-200/60 dark:bg-${color}-500/15`,
      // The fill's own edge — see `PanelToneConfig.tonalBorder`.
      tonalBorder: `border-${color}-300 dark:border-${color}-500/25`,
      glassBg: `bg-${color}-50/50 dark:bg-${color}-500/15`,
      glassBorder: `border-${color}-500 dark:border-${color}-400`,
      liquidBg: `bg-${color}-50/30 dark:bg-${color}-500/10`,
      liquidBorder: `border-${color}-300/50 dark:border-${color}-500/25`,
      liquidShadow: "shadow-lg",
      liquidHeading: `text-${color}-700 dark:text-${color}-200`,
      overlayGradient: `from-${color}-900/70 via-${color}-900/40 to-${color}-900/15`,
      decorationShape: `bg-${color}-400/10 dark:bg-${color}-300/5`,
      decorationGradient: `from-${color}-100/60 to-transparent dark:from-${color}-500/10 dark:to-transparent`,
    };

    // Stepper. Fills that carry a glyph step to `-700` light / `-400` dark
    // with a matched glyph (white / `-950`), the kit-wide rule for saturated
    // fills: the old `bg-{c}-600` under white measured 2.94:1 on yellow, and
    // white on the dark `{c}-400` step measured 1.53:1 on lime. The pending
    // number is text, so it takes the `-700` / `-300` copy pair (the old
    // `-500` was ~2.1:1 on yellow).
    theme.stepper[color] = {
      activeBg: `bg-${color}-700 dark:bg-${color}-400`,
      activeText: `text-white dark:text-${color}-950`,
      completedBg: `bg-${color}-100 dark:bg-${color}-600/60`,
      completedText: `text-${color}-700 dark:text-${color}-100`,
      pendingBorder: `border-${color}-200 dark:border-${color}-700/60`,
      pendingText: `text-${color}-700 dark:text-${color}-300`,
      underlineBase: `bg-${color}-100 dark:bg-${color}-700/40`,
    };

    // Badge
    theme.badge[color] = `bg-${color}-500 text-white dark:bg-${color}-400`;

    // Pill
    // Pill. `hover` is the interactive step, applied by the component only
    // when the pill is activatable (onClick) — it is the whole affordance,
    // because a pill otherwise carries no button chrome at all. The formula
    // mirrors Button's hover grammar at pill scale: solid darkens one step,
    // soft and outline gain a translucent wash. (Soft's hover uses the /15
    // fill step; dark lifts the /15 base to /20 — Button's step — so there is
    // an actual change instead of a hover that repaints the same alpha.)
    theme.pill[color] = {
      solid: {
        base: `bg-${color}-500 text-white`,
        hover: `hover:bg-${color}-400 dark:hover:bg-${color}-300`,
      },
      soft: {
        base: `bg-${color}-50 text-${color}-700 dark:bg-${color}-500/15 dark:text-${color}-100`,
        hover: `hover:bg-${color}-100 dark:hover:bg-${color}-500/20`,
      },
      outline: {
        base: `text-${color}-600 dark:text-${color}-200`,
        border: `border border-${color}-200 dark:border-${color}-500/40`,
        hover: `hover:bg-${color}-100 dark:hover:bg-${color}-500/20`,
      },
    };

    // Alert
    theme.alert[color] = {
      subtle: `bg-${color}-50 text-${color}-800 dark:bg-${color}-900/40 dark:text-${color}-100`,
      solid: `bg-${color}-600 text-white dark:bg-${color}-500 dark:text-white`,
      outline: `bg-white text-${color}-700 dark:bg-${color}-900/60 dark:text-${color}-100`,
      icon: `text-${color}-500 dark:text-${color}-300`,
      text: `text-${color}-700 dark:text-${color}-100`,
      border: `border-${color}-200 dark:border-${color}-700`,
      dismiss: `hover:text-${color}-700 dark:hover:text-${color}-100`,
    };

    // StatTile
    theme.statTile[color] = {
      decorationBg: `bg-${color}-300/40 dark:bg-${color}-400/20`,
      iconColor: `text-${color}-800 dark:text-${color}-300`,
      divider: `border-${color}-200 dark:border-${color}-800`,
    };

    // ButtonSelector
    theme.buttonSelector[color] = {
      selectedBorder: `border-${color}-300/70 dark:border-${color}-500/40`,
      selectedBg: `bg-${color}-50/80 dark:bg-${color}-500/10`,
      selectedIcon: `text-${color}-600 dark:text-${color}-400`,
      selectedLabel: `text-${color}-700 dark:text-${color}-300`,
      selectedIndicatorBg: `bg-${color}-500`,
      selectedIndicatorBorder: `border-${color}-500`,
      selectedIndicatorDot: "bg-white",
    };
  });

  return theme;
};

const defaultTheme: ThemeDefinition = createTheme();

let currentTheme: ThemeDefinition = defaultTheme;

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Record<string, unknown>
    ? DeepPartial<T[K]>
    : T[K];
};

type PlainObject = Record<string, unknown>;

const isPlainObject = (value: unknown): value is PlainObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const deepMerge = (
  base: PlainObject,
  overrides?: DeepPartial<PlainObject>,
): PlainObject => {
  if (!overrides) {
    return base;
  }

  const result: PlainObject = { ...base };
  const overrideEntries = Object.entries(overrides as PlainObject);

  for (const [key, overrideValue] of overrideEntries) {
    if (overrideValue === undefined) {
      continue;
    }

    const baseValue = base[key];
    if (isPlainObject(baseValue) && isPlainObject(overrideValue)) {
      result[key] = deepMerge(
        baseValue,
        overrideValue as DeepPartial<PlainObject>,
      );
    } else {
      result[key] = overrideValue;
    }
  }

  return result;
};

const mergeTheme = <T extends object>(
  base: T,
  overrides?: DeepPartial<T>,
): T => {
  if (!overrides) {
    return base;
  }

  return deepMerge(
    base as PlainObject,
    overrides as DeepPartial<PlainObject>,
  ) as T;
};

export const configureTheme = (
  overrides: DeepPartial<ThemeDefinition>,
): void => {
  currentTheme = mergeTheme(defaultTheme, overrides);
};

export const resetTheme = (): void => {
  currentTheme = defaultTheme;
};

export const getButtonColorClasses = (
  variant: ButtonVariant,
  color: TrueColor,
): string => {
  const variantTheme =
    currentTheme.button[variant] ?? currentTheme.button.solid;
  const fallbackVariant = currentTheme.button.solid;
  return (
    variantTheme[color] ??
    variantTheme.blue ??
    fallbackVariant[color] ??
    fallbackVariant.blue
  );
};

export const getButtonHoverClasses = (
  variant: ButtonVariant,
  color: TrueColor,
): string => {
  const variantTheme =
    currentTheme.buttonHover[variant] ?? currentTheme.buttonHover.solid;
  const fallbackVariant = currentTheme.buttonHover.solid;
  return (
    variantTheme[color] ??
    variantTheme.blue ??
    fallbackVariant[color] ??
    fallbackVariant.blue
  );
};

export const getButtonActiveClasses = (
  variant: ButtonVariant,
  color: TrueColor,
): string => {
  const variantTheme =
    currentTheme.buttonActive[variant] ?? currentTheme.buttonActive.solid;
  const fallbackVariant = currentTheme.buttonActive.solid;
  return (
    variantTheme[color] ??
    variantTheme.blue ??
    fallbackVariant[color] ??
    fallbackVariant.blue
  );
};

export const getButtonActiveHoverClasses = (
  variant: ButtonVariant,
  color: TrueColor,
): string => {
  const variantTheme =
    currentTheme.buttonActiveHover[variant] ??
    currentTheme.buttonActiveHover.solid;
  const fallbackVariant = currentTheme.buttonActiveHover.solid;
  return (
    variantTheme[color] ??
    variantTheme.blue ??
    fallbackVariant[color] ??
    fallbackVariant.blue
  );
};

export const getButtonBaseClasses = (
  variant: ButtonVariant,
  color: TrueColor,
): string => {
  const all = getButtonColorClasses(variant, color);
  return all
    .split(" ")
    .filter((cls) => !cls.includes("hover:"))
    .join(" ");
};

/**
 * The paint a control keeps on while the surface it owns is open — the ghost
 * trigger of a `Menu` whose fill has to survive the pointer moving into the
 * popup, so the trigger reads as held rather than cold again.
 *
 * It is the variant's own hover token with `hover:` rewritten to
 * `aria-expanded:`, never a second table: the open state *is* the affordance
 * the pointer was already answering, held. Deriving it is what keeps ghost,
 * soft, outline, solid, link and icon in step whenever a hover recipe moves —
 * a hand-written twin drifts the first time someone retunes one side.
 *
 * `aria-expanded` rather than a kit-private attribute because `Menu` already
 * publishes it on whatever it is handed as a trigger, so every disclosure
 * reads pressed with no prop for the caller to remember. Tailwind compiles
 * `aria-expanded:` to `[aria-expanded="true"]`, so the closed trigger paints
 * nothing; only the whole-token rewrite runs, which is what leaves a
 * hypothetical `group-hover:` alone.
 */
export const getButtonOpenClasses = (
  variant: ButtonVariant,
  color: TrueColor,
): string =>
  // Whole-token rewrite: `hover:` at the head of a class or after a variant
  // separator (`dark:hover:` → `dark:aria-expanded:`), which is what leaves a
  // hypothetical `group-hover:`/`peer-hover:` alone — those are preceded by a
  // hyphen, not by nothing or a colon.
  getButtonHoverClasses(variant, color).replace(/(^|\s|:)hover:/g, "$1aria-expanded:");

/**
 * The `ButtonVariant`s that read as a slider.
 *
 * `link` and `clear` are text treatments — a slider has no text to treat —
 * and `icon` is a square affordance, so all three are excluded rather than
 * aliased onto something else. What remains covers the full range a track
 * can express: a saturated fill, a tinted one, a bordered wash, a quiet
 * translucent one and a frosted one.
 */
export const SLIDER_VARIANTS = [
  "solid",
  "soft",
  "outline",
  "ghost",
  "glass",
] as const;
export type SliderVariant = (typeof SLIDER_VARIANTS)[number];

export interface SliderVariantTokens {
  /** Paint for the active track segment, from the start (or min handle) to the value. */
  fill: string;
  /** Border of the handle. */
  handle: string;
  /** The handle's focus-ring colour, including its `focus-visible:` prefix. */
  ring: string;
}

/**
 * Slider treatments — the same visual language `Button` uses, mapped onto a
 * slider's two paintable surfaces (the track segment and the handle) so a
 * slider dropped next to a button row reads as part of the same UI.
 */
export const getSliderVariantTokens = (
  color: TrueColor,
  variant: SliderVariant,
): SliderVariantTokens => {
  if (variant === "glass") {
    // The frosted fill is `getGlassFillClass`'s preset (already safelisted);
    // the rim is a plain literal so the scanner picks it up from this file.
    return {
      fill: `backdrop-blur-sm ${getGlassFillClass(color, "frosted")}`,
      handle: "border-white/70 dark:border-white/25",
      ring: `focus-visible:ring-${color}-400`,
    };
  }

  if (variant === "ghost") {
    return {
      fill: `bg-${color}-500/20 dark:bg-${color}-400/25`,
      handle: "border-neutral-300 dark:border-neutral-600",
      ring: `focus-visible:ring-${color}-400`,
    };
  }

  switch (variant) {
    case "soft":
      return {
        fill: `bg-${color}-200 dark:bg-${color}-500/40`,
        handle: `border-${color}-300 dark:border-${color}-500/60`,
        ring: `focus-visible:ring-${color}-400`,
      };
    case "outline":
      return {
        fill: `border border-${color}-300 bg-${color}-50 dark:border-${color}-500/50 dark:bg-${color}-500/10`,
        handle: `border-${color}-400 dark:border-${color}-400`,
        ring: `focus-visible:ring-${color}-400`,
      };
    default:
      return {
        fill: `bg-${color}-500 dark:bg-${color}-400`,
        handle: `border-${color}-500 dark:border-${color}-400`,
        ring: `focus-visible:ring-${color}-500 dark:focus-visible:ring-${color}-400`,
      };
  }
};

/**
 * The `ButtonVariant`s that read as a toggle.
 *
 * Same rationale as `SLIDER_VARIANTS`: `link` and `clear` are text treatments
 * a track has nothing to treat, and `icon` is a square affordance. What
 * remains covers the full range a track can express — a saturated fill, a
 * tinted one, a bordered wash, a quiet translucent one and a frosted one.
 */
export const TOGGLE_VARIANTS = [
  "solid",
  "soft",
  "outline",
  "ghost",
  "simple",
  "glass",
] as const;
export type ToggleVariant = (typeof TOGGLE_VARIANTS)[number];

export interface ToggleVariantTokens {
  /** Paint for the track when the switch is on (carries `peer-checked:`). */
  track: string;
  /** The thumb's focus-ring colour, driven off the input's `focus-visible`. */
  ring: string;
  /** True when the on-state fill is see-through and sits over unknown content. */
  translucent: boolean;
}

/**
 * The glass fill's on-state twin: every class of `getGlassFillClass` prefixed
 * with `peer-checked:` (`dark:peer-checked:` for the dark step), hover steps
 * dropped — a switch deepens on check, not on hover. The token format is
 * owned by `getGlassFillClass`, one class per whitespace-separated slot.
 */
const toPeerCheckedFill = (fill: string): string =>
  fill
    .split(" ")
    .filter((cls) => !cls.includes("hover:"))
    .map((cls) =>
      cls.startsWith("dark:")
        ? `dark:peer-checked:${cls.slice("dark:".length)}`
        : `peer-checked:${cls}`,
    )
    .join(" ");

/**
 * Toggle treatments — the same visual language `Button` and `Slider` use,
 * mapped onto the toggle's one paintable surface (the on-state track fill) so
 * a toggle dropped next to a button or slider reads as part of the same UI.
 *
 * The off-state track is deliberately identical across variants — the neutral
 * base — so the on-state fill is what expresses the treatment, exactly as a
 * slider's neutral track does.
 *
 * The `glass` token only carries the frosted fill; the backdrop blur,
 * vibrancy and specular overlay stay with the component, because they depend
 * on the `glassOpacity` / `vibrancy` / `specularMode` props. The same numeric
 * opacity caveat as `getGlassFillClass` applies: only the three presets are
 * safelisted.
 */
export const getToggleVariantTokens = (
  color: TrueColor,
  variant: ToggleVariant,
  glassOpacity: GlassOpacity = "frosted",
): ToggleVariantTokens => {
  if (variant === "glass") {
    // The tinted fill uses the full-chroma 500 step (600 in dark), not the
    // `100` pastel that paints big glass surfaces: the sheer of a frosted
    // panel averages a whole card, but a 20px pill has no area to average
    // over — the pastel simply read as a washed-out sticker. The opacity
    // presets step between the two existing strengths (frosted and light
    // differ chiefly in their vibrancy chrome; `clear` steps back).
    const fill =
      glassOpacity === "clear"
        ? `bg-${color}-500/20 dark:bg-${color}-600/15`
        : `bg-${color}-500/40 dark:bg-${color}-600/35`;
    return {
      track: toPeerCheckedFill(fill),
      ring: `peer-focus-visible:ring-${color}-400`,
      translucent: true,
    };
  }

  if (variant === "ghost") {
    return {
      track: `peer-checked:bg-${color}-500/20 dark:peer-checked:bg-${color}-400/25`,
      ring: `peer-focus-visible:ring-${color}-400`,
      translucent: true,
    };
  }

  if (variant === "simple") {
    // The button's *active* rung, not its resting one: a track is painted only
    // when the switch is on, so the rung that means "on" is the one to borrow.
    // The button's rest rung would have landed it on `soft` (`-200` /
    // `500/40`) — and `ghost` already owns `500/20` / `400/25`.
    return {
      track: `peer-checked:bg-${color}-300 dark:peer-checked:bg-${color}-400/25`,
      ring: `peer-focus-visible:ring-${color}-400`,
      translucent: false,
    };
  }

  switch (variant) {
    case "soft":
      return {
        track: `peer-checked:bg-${color}-200 dark:peer-checked:bg-${color}-500/40`,
        ring: `peer-focus-visible:ring-${color}-400`,
        translucent: false,
      };
    case "outline":
      return {
        track: `peer-checked:border-${color}-400 peer-checked:bg-${color}-50 dark:peer-checked:border-${color}-400 dark:peer-checked:bg-${color}-500/10`,
        ring: `peer-focus-visible:ring-${color}-400`,
        translucent: false,
      };
    default:
      return {
        track: `peer-checked:bg-${color}-500 dark:peer-checked:bg-${color}-400`,
        ring: `peer-focus-visible:ring-${color}-400`,
        translucent: false,
      };
  }
};

export const getToggleColorClasses = (color: TrueColor): string =>
  currentTheme.toggle[color] ?? currentTheme.toggle.blue;

/**
 * @deprecated Returns `accent-{color}-600`, which only paints a *native*
 * checkbox — and a native checkbox ignores border, radius and background, so
 * every other class the control carried was dead. Use
 * `getCheckboxControlTokens`, which styles a real box.
 */
export const getCheckboxColorClasses = (color: TrueColor): string =>
  currentTheme.checkbox[color] ?? currentTheme.checkbox.blue;

export interface CheckboxControlTokens {
  /** Fill and border of the box once checked or indeterminate. */
  checked: string;
  /** Focus ring, driven off the sibling input's focus. */
  ring: string;
  /** Colour of the tick/dash glyph, which sits on the checked fill. */
  glyph: string;
}

/**
 * Fills step to `-700` light / `-400` dark rather than the `-600` / `-500` the
 * native `accent-color` used, for the same reason `Alert`'s solid variant does:
 * a white glyph on `{color}-600` measures 2.94:1 on yellow and 3.06 on lime,
 * under even the 3:1 that WCAG asks of a *graphical* object, and on a `-500`
 * fill it is worse. At `-700` under white and `-400` under `{color}-950` the
 * worst case across all 21 tones is 4.93:1.
 */
export interface CheckboxVariantTokens {
  /** Fill, shadow and backdrop of the resting box. */
  fill: string;
  /** Resting border colour. Replaced wholesale by the error state. */
  border: string;
  /** Border colour under the cursor. */
  hover: string;
  /** True when the box is see-through and sits over unknown content. */
  translucent: boolean;
}

/**
 * The same six surfaces `Input` and `SearchBar` offer, so a checkbox in a form
 * matches the fields beside it instead of always being an opaque white square.
 *
 * Deliberately carries no radius: the box takes its radius from the *size*
 * token, and a `rounded-lg` here would be a same-specificity fight with it.
 * `underline` has no box-level parallel — a checkbox cannot be one rule — so it
 * maps to the nearest idea, a fill-less box that sits directly on whatever is
 * behind it.
 */
const checkboxVariantTokens: Record<InputVariant, CheckboxVariantTokens> = {
  flat: {
    fill: "bg-white dark:bg-neutral-900",
    border: "border-neutral-300 dark:border-neutral-600",
    hover: "peer-hover:border-neutral-400 dark:peer-hover:border-neutral-500",
    translucent: false,
  },
  elevated: {
    fill: "bg-white shadow-sm dark:bg-neutral-900",
    border: "border-neutral-300 dark:border-neutral-600",
    hover: "peer-hover:border-neutral-400 dark:peer-hover:border-neutral-500",
    translucent: false,
  },
  // The same quiet step the fields rest on — `bg-neutral-100/80` measured
  // ΔE 2.8 off white, and on a 16px box a wash that faint reads as nothing at
  // all: a ghost checkbox next to a ghost field looked like a hole in the page
  // rather than a control. Solid `-200` is what `ghostFillShades` puts the
  // achromatic tones on, and a small area needs the full step, not less.
  ghost: {
    fill: "bg-neutral-200 dark:bg-neutral-800/60",
    border: "border-transparent",
    hover: "peer-hover:border-neutral-400 dark:peer-hover:border-neutral-600",
    translucent: false,
  },
  underline: {
    fill: "bg-transparent",
    border: "border-neutral-400 dark:border-neutral-500",
    hover: "peer-hover:border-neutral-500 dark:peer-hover:border-neutral-400",
    translucent: true,
  },
  glass: {
    // The Toggle's glass chrome at pill scale: frosted fill, vibrancy so the
    // blur carries colour rather than grey, and an on-state tinted by the
    // tone instead of painted over by it (see getCheckboxGlassCheckedTokens).
    fill: "bg-white/45 backdrop-blur-md backdrop-saturate-[1.2] shadow-sm dark:bg-white/10",
    border: "border-white/50 dark:border-white/10",
    hover: "peer-hover:border-white/80 dark:peer-hover:border-white/30",
    translucent: true,
  },
  gradient: {
    fill: "bg-white/80 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:bg-neutral-900/70",
    border: "border-white/40 dark:border-white/10",
    hover: "peer-hover:border-white/70 dark:peer-hover:border-white/25",
    translucent: true,
  },
};

export const getCheckboxVariantTokens = (
  variant: InputVariant,
): CheckboxVariantTokens =>
  checkboxVariantTokens[variant] ?? checkboxVariantTokens.flat;

/**
 * The checked/indeterminate fill for the checkbox `glass` variant — Toggle's
 * glass rule in miniature: the full-chroma 500 step at a translucent alpha
 * (600 in dark), never the `100` pastel, so the box reads as *tinted glass*
 * on any surface. The border is deliberately left out: unlike the opaque
 * variants, glass keeps its frost edge in the on-state and lets the fill
 * alone carry the tone.
 */
export const getCheckboxGlassCheckedTokens = (color: TrueColor): string =>
  [
    `peer-checked:bg-${color}-500/40`,
    `peer-indeterminate:bg-${color}-500/40`,
    `dark:peer-checked:bg-${color}-600/35`,
    `dark:peer-indeterminate:bg-${color}-600/35`,
  ].join(" ");

export const getCheckboxControlTokens = (
  color: TrueColor,
): CheckboxControlTokens => ({
  checked: [
    `peer-checked:border-${color}-700 peer-checked:bg-${color}-700`,
    `peer-indeterminate:border-${color}-700 peer-indeterminate:bg-${color}-700`,
    `dark:peer-checked:border-${color}-400 dark:peer-checked:bg-${color}-400`,
    `dark:peer-indeterminate:border-${color}-400 dark:peer-indeterminate:bg-${color}-400`,
  ].join(" "),
  ring: `peer-focus-visible:ring-${color}-500 dark:peer-focus-visible:ring-${color}-400`,
  glyph: `text-white dark:text-${color}-950`,
});

/**
 * The resting chrome of a radio circle: the same six surfaces as the checkbox
 * box and the fields beside it, aliased rather than copied so a change to the
 * shared scale reaches both controls at once. Radius is deliberately absent
 * from these tokens — a circle takes `rounded-full` from the *size* scale, and
 * a radius here would be a same-specificity fight with it.
 */
export const getRadioVariantTokens = getCheckboxVariantTokens;

export interface RadioControlTokens {
  /** Border colour of the ring once checked. */
  checked: string;
  /** Fill of the centre dot once checked. */
  dot: string;
  /** Focus ring, driven off the sibling input's focus. */
  ring: string;
}

/**
 * The checked family — border, dot and focus ring — in one hue. These are
 * the *state*, so they move together when `activeColor` pins them somewhere
 * other than the accent. Checked steps match Checkbox's: `-700` light /
 * `-400` dark. The dot is a filled graphic that carries meaning, and a
 * mid-tone disc on a white circle measures under the 3:1 WCAG asks of one —
 * the same arithmetic that moved `getCheckboxControlTokens` off the native
 * `-600` accent.
 */
export const getRadioControlTokens = (color: TrueColor): RadioControlTokens => ({
  checked: [
    `peer-checked:border-${color}-700`,
    `dark:peer-checked:border-${color}-400`,
  ].join(" "),
  dot: [`peer-checked:bg-${color}-700`, `dark:peer-checked:bg-${color}-400`].join(
    " ",
  ),
  ring: `peer-focus-visible:ring-${color}-500 dark:peer-focus-visible:ring-${color}-400`,
});

/**
 * The hover rim, its own getter since `hoverColor` may name a different hue
 * than the checked state — it is the pointer's rung, not the selection's.
 *
 * The step is the kit's standing hover-rim pair (`-500` light / `-400` dark
 * — ActivityFeed's sub-row dot lift and the Panel trigger's rim both hover to
 * it), and it is guarded with `:not(:checked):not(:disabled)` rather than
 * written as a plain `peer-hover:` for a measured reason: in the built
 * stylesheet `peer-hover` rules emit *after* `peer-checked` (offsets 663880 vs
 * 615892 in a v4.3.3 build) at equal specificity, so a plain `peer-hover`
 * border would lighten a checked circle's `-700` ring to `-500` the moment
 * the cursor crossed it, and `peer-disabled` would be fighting it too. The
 * guard makes both fights impossible instead of winning them by ordering.
 */
export const getRadioHoverTokens = (color: TrueColor): string =>
  [
    `peer-[:not(:checked):not(:disabled):hover]:border-${color}-500`,
    `dark:peer-[:not(:checked):not(:disabled):hover]:border-${color}-400`,
  ].join(" ");

/**
 * The rest wash for `glass` and `ghost`: the two quiet surfaces take the
 * accent into their *fill* while unselected, the way `fieldFillFor` lets a
 * glass field asked for rose stay sheer rose. The wash replaces the variant
 * fill wholesale — the frost machinery (blur, saturate, shadow) rides along,
 * because only the `bg-*` pair was untinted.
 *
 * Light `ghost` takes the solid `-200` (a small area needs the full step, the
 * lesson recorded on the ghost checkbox token); dark takes a translucent
 * `-500/15`, the fields' dark wash idiom. `neutral` stays achromatic — a
 * neutral tone asked for a grey radio, not a grey-washed one — and the other
 * variants return `""`: an opaque rest tint would compete with the checked
 * fill, which is exactly why the opaque rest is white.
 *
 * No checked/disabled guard is needed: the wash is a plain `bg-*` at
 * specificity (0,1,0) and every state fill is a `peer-*` rule at (0,2,0)+,
 * so the states win structurally, not by emission order.
 */
export const getRadioRestTintTokens = (
  variant: InputVariant,
  color: TrueColor,
): string => {
  if (color === "neutral") return "";
  return variant === "glass"
    ? `bg-${color}-100/45 backdrop-blur-md backdrop-saturate-[1.2] shadow-sm dark:bg-${color}-500/10`
    : variant === "ghost"
      ? `bg-${color}-200 dark:bg-${color}-500/15`
      : "";
};

/**
 * The dot for the `glass` variant, on Toggle's glass on-state step: the full
 * `-500` / `-400` tone, opaque, so the selected mark survives being seen
 * *through*. The frost border stays as-is — unlike the opaque variants, glass
 * keeps its chrome edge in the on-state and lets the dot alone carry the tone.
 */
export const getRadioGlassDotTokens = (color: TrueColor): string =>
  [`peer-checked:bg-${color}-500`, `dark:peer-checked:bg-${color}-400`].join(
    " ",
  );

export const getSpinnerColorTokens = (
  color: TrueColor,
): [string, string, string, string] =>
  currentTheme.spinner[color] ?? currentTheme.spinner.blue;

/**
 * The geometry of a `StatusSpinner` at each shared control size.
 *
 * The wrapper is the same circle `Spinner` draws at that size, so the two can
 * sit side by side and line up; the dot and the ring width scale with it.
 */
export interface StatusSpinnerSizeTokens {
  /** Outer circle. Matches `Spinner`'s diameter at the same size. */
  wrapper: string;
  /** Centre dot. */
  dot: string;
  /** Ring border width. */
  border: string;
}

const statusSpinnerSizeTokens: Record<ControlSize, StatusSpinnerSizeTokens> = {
  xs: { wrapper: "h-4 w-4", dot: "h-1.5 w-1.5", border: "border-[1.5px]" },
  sm: { wrapper: "h-5 w-5", dot: "h-2 w-2", border: "border-[2px]" },
  md: { wrapper: "h-6 w-6", dot: "h-2.5 w-2.5", border: "border-[2.5px]" },
  lg: { wrapper: "h-8 w-8", dot: "h-3 w-3", border: "border-[3px]" },
  xl: { wrapper: "h-10 w-10", dot: "h-4 w-4", border: "border-[3.5px]" },
};

export const getStatusSpinnerSizeTokens = (
  size: ControlSize,
): StatusSpinnerSizeTokens =>
  statusSpinnerSizeTokens[size] ?? statusSpinnerSizeTokens.md;

/**
 * The paint of a `StatusSpinner` in one tone.
 *
 * Generated from `TRUE_COLORS` — there is no hand-written per-colour map to
 * drift. `dot` is the one class-shaped token (both steps are already in the
 * generated safelist); the arc and track are CSS colours rather than classes,
 * because the four border sides carry four different values and a `dark:`
 * variant cannot reach an inline style. They read the tone's own Tailwind
 * variable — emitted for all 21 tones — and `color-mix` derives the track and
 * the glow from it, so a tone can never render as another colour.
 */
export interface StatusSpinnerToneTokens {
  /** Centre dot fill. */
  dot: string;
  /** The rotating arc, as a CSS colour. */
  arc: string;
  /** The idle ring (30% of the tone), as a CSS colour. */
  track: string;
  /** The halo around the dot, as a CSS colour. */
  glow: string;
}

const statusSpinnerToneTokens: Record<TrueColor, StatusSpinnerToneTokens> =
  Object.fromEntries(
    TRUE_COLORS.map((color) => [
      color,
      {
        dot: `bg-${color}-400 dark:bg-${color}-300`,
        arc: `var(--color-${color}-400)`,
        track: `color-mix(in srgb, var(--color-${color}-400) 30%, transparent)`,
        glow: `color-mix(in srgb, var(--color-${color}-400) 60%, transparent)`,
      },
    ]),
  ) as Record<TrueColor, StatusSpinnerToneTokens>;

export const getStatusSpinnerToneTokens = (
  tone: TrueColor,
): StatusSpinnerToneTokens =>
  statusSpinnerToneTokens[tone] ?? statusSpinnerToneTokens.blue;

/**
 * The paint of a `ProgressSpinner` in one tone.
 *
 * The same generated-from-`TRUE_COLORS` approach as `StatusSpinner`: the arc
 * reads the tone's own Tailwind variable and `color-mix` derives the idle
 * track from it, so a tone can never render as another colour. The inline
 * SVG cannot use `dark:` variants, which is why these are CSS colours rather
 * than classes.
 */
export interface ProgressSpinnerToneTokens {
  /** The moving arc (or the determinate range), as a CSS colour. */
  arc: string;
  /** The idle ring (30% of the tone), as a CSS colour. */
  track: string;
}

const progressSpinnerToneTokens: Record<TrueColor, ProgressSpinnerToneTokens> =
  Object.fromEntries(
    TRUE_COLORS.map((color) => [
      color,
      {
        arc: `var(--color-${color}-400)`,
        track: `color-mix(in srgb, var(--color-${color}-400) 30%, transparent)`,
      },
    ]),
  ) as Record<TrueColor, ProgressSpinnerToneTokens>;

export const getProgressSpinnerToneTokens = (
  tone: TrueColor,
): ProgressSpinnerToneTokens =>
  progressSpinnerToneTokens[tone] ?? progressSpinnerToneTokens.blue;

export const getLoaderProgressColors = (
  color: TrueColor,
): { track: string; bar: string } =>
  currentTheme.loader[color] ?? currentTheme.loader.blue;

export const getMultiToggleColorTokens = (
  color: TrueColor,
): { active: string; activeText: string; indicator: string; hover: string } =>
  currentTheme.multiToggle[color] ?? currentTheme.multiToggle.blue;

export const getMultiToggleVariantTokens = (
  color: TrueColor,
): MultiToggleVariantTokens =>
  currentTheme.multiToggleVariant[color] ??
  currentTheme.multiToggleVariant.blue;

export const getTabsColorTokens = (color: TrueColor): TabsColorTokens =>
  currentTheme.tabs[color] ?? currentTheme.tabs.blue;

/**
 * Base treatment per surface variant — the shadow, ring, blur and fill that do
 * not depend on tone.
 *
 * Lifted out of `Panel` so any control that draws a *surface* can mirror it
 * exactly rather than copying the switch. `MultiToggle`'s track is the first
 * other consumer: a segmented control is a container holding segments, so it
 * belongs to the same family and has to read identically beside a `Panel`.
 */
export const SURFACE_VARIANT_BASE: Record<SurfaceVariant, string> = {
  none: "",
  elevated:
    "bg-white shadow-xl ring-1 ring-black/5 dark:bg-neutral-900 dark:ring-white/10",
  // A real 1px border, not a ring. `ring-1` with no ring colour resolves to
  // currentColor, which painted a near-black rule in light mode.
  outlined: "border bg-white/90 dark:bg-neutral-900/80",
  subtle: "shadow-sm ring-1 ring-transparent dark:ring-white/5",
  // A real 1px border, like `outlined` — the colour comes from the tone
  // (`palette.tonalBorder`) and the width never leaves this line. A ring
  // colour on the vestigial `ring-1` is the currentColor trap this kit keeps
  // falling into, and the `dark:ring-white/5` haze this used to carry was an
  // achromatic film over a hue: it read as two opinions about one edge.
  tonal: "border shadow-sm ring-1 ring-transparent",
  default:
    "border bg-white/80 backdrop-blur-xl shadow-2xl dark:bg-neutral-900/70",
  glass:
    "border backdrop-blur-xl shadow-lg shadow-black/5 dark:shadow-black/20",
  "liquid-glass": "border backdrop-blur-2xl",
  simple: "ring-transparent dark:ring-white/5",
};

/**
 * Rim for the translucent variants. Deliberately tone-independent: a saturated
 * `{tone}-500` edge fights the backdrop it is meant to sit over, so glass gets
 * a light rim that reads as a bevel instead of an outline.
 */
export const SURFACE_GLASS_RIM = "border-white/50 dark:border-white/10";

/** Variants whose surface is see-through. */
export const TRANSLUCENT_SURFACE_VARIANTS: readonly SurfaceVariant[] = [
  "glass",
  "liquid-glass",
  "default",
];

export interface SurfaceVariantOverrides {
  /** Defaults to opaque except glass, liquid-glass and subtle. High keeps the existing alpha. */
  transparency?: SurfaceTransparency;
  /** Replaces the variant's own fill, keeping its shadow and ring. */
  bgClass?: string;
  /** Replaces the variant's own rim colour. */
  borderClass?: string;
  /** Extra classes folded in for `liquid-glass` (vibrancy, glass fill). */
  liquidExtras?: string;
}

/**
 * The full class set for a surface variant at a tone — the same combination
 * `Panel` renders, so a control using this sits flush beside one.
 */
const getRawSurfaceVariantClasses = (
  variant: SurfaceVariant,
  tone: SurfaceTone,
  overrides: SurfaceVariantOverrides = {},
): string => {
  const palette = getPanelToneStyles(tone);
  const { bgClass, borderClass, liquidExtras } = overrides;
  const base = SURFACE_VARIANT_BASE[variant] ?? SURFACE_VARIANT_BASE.elevated;

  switch (variant) {
    case "none":
      return tone === "none" ? "" : (bgClass ?? palette.subtleBg);
    case "outlined":
      return [base, borderClass ?? palette.outlineBorder].join(" ");
    case "subtle":
      return [
        base,
        borderClass ?? palette.border,
        bgClass ?? palette.subtleBg,
      ].join(" ");
    case "tonal":
      return [
        base,
        bgClass ?? palette.tonalBg,
        borderClass ?? palette.tonalBorder,
      ].join(" ");
    case "default":
      return [base, borderClass ?? SURFACE_GLASS_RIM].join(" ");
    case "glass":
      return [
        base,
        borderClass ?? SURFACE_GLASS_RIM,
        bgClass ?? palette.glassBg,
      ].join(" ");
    case "liquid-glass":
      return [
        base,
        liquidExtras ?? "",
        borderClass ?? palette.liquidBorder,
        palette.liquidShadow,
      ].join(" ");
    case "simple":
      return [base, bgClass ?? palette.tonalBg, borderClass ?? ""].join(" ");
    case "elevated":
    default:
      return [bgClass ?? "", base].join(" ");
  }
};

export const getPanelToneStyles = (tone: SurfaceTone = DEFAULT_SURFACE_TONE): PanelToneConfig =>
  tone === "none" ? {
    ...currentTheme.panel.neutral,
    subtleBg: "bg-white dark:bg-neutral-900",
    tonalBg: "bg-white dark:bg-neutral-900",
    // An untinted card gets the neutral hairline, at the weight `elevated`'s
    // ring carries on the same ground (1.26:1 / 1.32:1 against the page).
    tonalBorder: "border-neutral-200 dark:border-white/10",
    glassBg: "bg-white/40 dark:bg-neutral-900/20",
    liquidBg: "bg-white/45 dark:bg-neutral-900/15",
    decorationShape: "",
    decorationGradient: "",
  } : currentTheme.panel[tone] ?? currentTheme.panel.neutral;

/** Shared surface paint, including the four-level background transparency scale. */
export const getSurfaceVariantClasses = (
  variant: SurfaceVariant,
  tone: SurfaceTone,
  overrides: SurfaceVariantOverrides = {},
): string => getSurfaceTransparencyClasses(getRawSurfaceVariantClasses(variant, tone, overrides), variant, overrides.transparency);

export const getStepperTonePalette = (tone: TrueColor): StepperToneConfig =>
  currentTheme.stepper[tone] ?? currentTheme.stepper.blue;

export const getBadgeColorClasses = (color: TrueColor): string =>
  currentTheme.badge[color] ?? currentTheme.badge.blue;

export const getPillColorClasses = (
  color: TrueColor,
  variant: "solid" | "soft" | "outline",
): { base: string; border?: string; hover?: string } =>
  currentTheme.pill[color]?.[variant] ?? currentTheme.pill.blue[variant];

/**
 * @deprecated Use `getAlertVariantTokens(color, variant)`. This bag hands the
 * same icon/text/dismiss classes to every variant, which is unreadable on
 * `solid`. Kept so existing call sites keep compiling.
 */
export const getAlertColorClasses = (color: TrueColor): AlertTheme[TrueColor] =>
  currentTheme.alert[color] ?? currentTheme.alert.blue;

/**
 * Alert treatments. `glass` and `liquid-glass` are the same pair `Panel` and
 * `Pill` offer, so a callout dropped on a glass card no longer has to be the
 * one opaque slab in the layout.
 *
 * `tonal` is `Panel`'s tinted surface, consumed through `getPanelToneStyles`
 * rather than re-declared: the fill and its rim are one definition for the
 * whole kit, so a callout and a panel in the same tone cannot drift apart.
 * It sits between `subtle` and `solid` — real chroma, without the slab.
 */
export const ALERT_VARIANTS = [
  "subtle",
  "solid",
  "tonal",
  "outline",
  "glass",
  "liquid-glass",
] as const;
export type AlertVariant = (typeof ALERT_VARIANTS)[number];

/**
 * Where the leading icon sits against the callout's content.
 *
 * `top` is the default and the only one that was previously possible: the icon
 * centres on the *title's* line box, which is what you want for a one- or
 * two-line callout. `center` centres it against the whole block — right when
 * the body runs long enough that a top-aligned glyph looks stranded — and
 * `bottom` pins it to the last line.
 */
export const ALERT_ICON_ALIGNMENTS = ["top", "center", "bottom"] as const;
export type AlertIconAlign = (typeof ALERT_ICON_ALIGNMENTS)[number];

/**
 * What the callout *means*, as opposed to what colour it is.
 *
 * Both kits' demos have been passing `tone="info"` / `"success"` / `"warning"`
 * / `"danger"` since tone became a `TrueColor` — none of them are one, so every
 * such alert fell through to the blue fallback and four "different" tones
 * rendered identically. The semantics were real and worth keeping; they just
 * belong in their own prop, which resolves to a tone *and* the right icon *and*
 * the right live-region politeness.
 */
export const ALERT_INTENTS = [
  "info",
  "success",
  "warning",
  "danger",
  "neutral",
] as const;
export type AlertIntent = (typeof ALERT_INTENTS)[number];

export interface AlertIntentConfig {
  tone: TrueColor;
  /** Registry icon name used when the caller does not supply one. */
  icon: string;
  /**
   * How assistive technology should announce it. `role="alert"` is an
   * *assertive* live region: it interrupts whatever the user is reading, which
   * is right for a failure and wrong for a page that merely renders an
   * informational banner on load.
   */
  live: "assertive" | "polite";
}

export const ALERT_INTENT_CONFIG: Record<AlertIntent, AlertIntentConfig> = {
  info: { tone: "blue", icon: "Info", live: "polite" },
  success: { tone: "emerald", icon: "CheckCircle", live: "polite" },
  warning: { tone: "amber", icon: "Warning", live: "assertive" },
  danger: { tone: "red", icon: "Error", live: "assertive" },
  neutral: { tone: "neutral", icon: "Info", live: "polite" },
};

/**
 * Where a toast viewport sits on the screen — PrimeVue's seven anchor
 * positions, kept as a runtime list so demos and docs enumerate the same
 * seven. `center` is the only one without a corner.
 */
export const TOAST_POSITIONS = [
  "top-left",
  "top-center",
  "top-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
  "center",
] as const;
export type ToastPosition = (typeof TOAST_POSITIONS)[number];

/**
 * How the stack reads: `stacked` (the PrimeVue 4.5.5 default — a deck of
 * collapsed cards that fans out on hover) or `expanded` (always fanned out,
 * the classic list).
 */
export const TOAST_MODES = ["stacked", "expanded"] as const;
export type ToastMode = (typeof TOAST_MODES)[number];

export const DEFAULT_TOAST_POSITION: ToastPosition = "top-right";
export const DEFAULT_TOAST_MODE: ToastMode = "stacked";
/** Distance the stack offsets each card (stacked peek and expanded seam). */
export const DEFAULT_TOAST_GAP_PX = 12;
/** How many newest toasts stay visible; older ones wait their turn. */
export const DEFAULT_TOAST_LIMIT = 3;
/**
 * Kit default — PrimeVue has no default auto-dismiss, and a toast that never
 * dies is a trap. `life: 0` or `sticky: true` for a persistent message.
 */
export const DEFAULT_TOAST_LIFE_MS = 5000;
/** Above Modal's 1600: a toast raised while a modal is open sits above it. */
export const DEFAULT_TOAST_Z_INDEX = 2000;
/** PrimeVue's viewport width (18.75rem = 300px). */
export const TOAST_DEFAULT_WIDTH = "18.75rem";

/**
 * The geometry of a toast card at each shared control size.
 *
 * Same reasoning as Alert's size table, promoted to the theme because the
 * card lives in a different folder than the callout it shares its language
 * with, and a second size table for the same scale would drift (brief §2).
 * The close button and the action buttons sit on the trigger family's scale,
 * so a toast and the Button beside it are described in the same language.
 */
export interface ToastSizeTokens {
  /** The card's own padding. */
  container: string;
  /** Space between the leading glyph and the copy. */
  gap: string;
  /** Title type. */
  title: string;
  /** Detail type. */
  detail: string;
  /** The intent glyph, on the shared control scale. */
  icon: ControlSize;
  /**
   * Height of the glyph's box: exactly the title's line box, so the glyph
   * centres on the title's cap height at any size (Alert's calibration).
   */
  iconBox: string;
  /**
   * The close button's square box — deliberately one rung narrower than the
   * copy row it hangs beside, so the affordance reads as a corner of the card
   * rather than a second column of content. From `sm` up it never goes below
   * `h-6 w-6`: 24px is WCAG 2.5.8's minimum target, and a target is not
   * decoration to shrink for taste. `xs` is the one rung below, on a card
   * whose whole content row is 20px tall.
   */
  close: string;
  /** The close glyph's size. */
  closeIcon: ControlSize;
  /**
   * Pulls the close button into the card's corner. The card's own `py`/`px`
   * is what put it a full padding-step off the border; this hands half of it
   * back, so the × sits on the corner while the copy keeps its padding, its
   * `gap` from the glyph and the button's `gap` from the text.
   */
  closeInset: string;
  /** The progress bar's height, on the shared scale. */
  progress: ControlSize;
  /** The action buttons' size (trigger family). */
  action: ControlSize;
  /** Space above the actions row. */
  actions: string;
}

const toastSizeTokens: Record<ControlSize, ToastSizeTokens> = {
  xs: {
    container: "px-3 py-2",
    gap: "gap-2",
    title: "text-xs",
    detail: "text-xs",
    icon: "sm",
    iconBox: "h-4",
    close: "h-5 w-5",
    closeIcon: "xs",
    closeInset: "-mt-1 -mr-1",
    progress: "xs",
    action: "xs",
    actions: "pt-1.5",
  },
  sm: {
    container: "px-3 py-2.5",
    gap: "gap-2.5",
    title: "text-xs",
    detail: "text-xs",
    icon: "sm",
    iconBox: "h-4",
    close: "h-6 w-6",
    closeIcon: "xs",
    closeInset: "-mt-1 -mr-1",
    progress: "sm",
    action: "xs",
    actions: "pt-2",
  },
  md: {
    container: "px-4 py-3",
    gap: "gap-3",
    title: "text-sm",
    detail: "text-sm",
    icon: "md",
    iconBox: "h-5",
    close: "h-6 w-6",
    closeIcon: "sm",
    closeInset: "-mt-1.5 -mr-1.5",
    progress: "sm",
    action: "sm",
    actions: "pt-2",
  },
  lg: {
    container: "px-4 py-3.5",
    gap: "gap-3",
    title: "text-base",
    detail: "text-sm",
    icon: "md",
    iconBox: "h-6",
    close: "h-7 w-7",
    closeIcon: "sm",
    closeInset: "-mt-1.5 -mr-1.5",
    progress: "md",
    action: "sm",
    actions: "pt-2.5",
  },
  xl: {
    container: "px-5 py-4",
    gap: "gap-3.5",
    title: "text-base",
    detail: "text-sm",
    icon: "lg",
    iconBox: "h-7",
    close: "h-8 w-8",
    closeIcon: "md",
    closeInset: "-mt-2 -mr-2",
    progress: "md",
    action: "md",
    actions: "pt-3",
  },
};

export const getToastSizeTokens = (size: ControlSize): ToastSizeTokens =>
  toastSizeTokens[size] ?? toastSizeTokens.md;

/**
 * The toast deck's mobile rung — the view a phone gets, whether the viewport
 * detected it or a `format` pin asked for it.
 *
 * A viewport is `position: fixed`: it belongs to the physical screen, not the
 * app shell, and the screen answers the question the shell cannot — will a
 * 18.75rem column plus 2rem of insets fit this device? At or below the
 * breakpoint below, the deck stops pretending it might not fit: the column is
 * 100% of the viewport less a slim gutter at the screen's two edges, the
 * corner insets go to zero on the corner axis, and the cards wear one tight
 * padding rung at every `size` under the kit's own corner. `size` itself keeps
 * speaking — it is the type scale, not the column.
 */
export const TOAST_MOBILE_BREAKPOINT_PX = 640;
/** The media query at which an un-pinned viewport becomes the mobile deck. */
export const TOAST_MOBILE_QUERY = `(max-width: ${TOAST_MOBILE_BREAKPOINT_PX}px)`;
/**
 * The card's padding on the mobile rung — the rung's "almost no padding",
 * one tight step (~10/8px) at every `size`: the card keeps the kit's corner,
 * so this padding is what keeps the copy roomy while the rung stays tight.
 */
export const TOAST_MOBILE_CONTAINER = "px-2.5 py-2";
/**
 * The gutter the deck keeps at the screen's left and right edges on the
 * mobile rung: half the desktop deck's 2rem inset, so the ladder reads as
 * one gesture tightening rather than two different machines. Full width
 * means the deck always fits the screen — not that it grazes the bezel: the
 * card still wears the kit's corner, and a corner needs screen behind it to
 * read as a floating card rather than a bar of chrome. It travels as the
 * `--kt-gutter-x` custom property and lands on the cards' own `left`/`right`
 * (see `styles.css`): the stacked cards are absolutely positioned, and an
 * absolute child resolves its offsets against the container's padding box,
 * so container padding is silently ignored — a gutter that must show has to
 * live in the same coordinate space as the cards. The corner axis gets no
 * gutter of its own — the safe-area already owns whatever slack that edge
 * has.
 */
export const TOAST_MOBILE_GUTTER_X = "1rem";
/**
 * The close button's corner pull on the mobile rung. Its own constant because
 * the geometry law — never pull more than half the card's padding — is
 * measured against 8px of vertical padding here, which the per-size
 * `closeInset` (up to `-mt-2`) would break.
 */
export const TOAST_MOBILE_CLOSE_INSET = "-mt-1 -mr-1";
/** Top corners clear the notch; bottom corners sit above the home bar. */
export const TOAST_MOBILE_SAFE_AREA_TOP = "env(safe-area-inset-top, 0px)";
export const TOAST_MOBILE_SAFE_AREA_BOTTOM = "env(safe-area-inset-bottom, 0px)";

/**
 * Whether a field is reporting a problem.
 *
 * One list, because it was six: `INPUT_`, `SELECT_`, `CHECKBOX_` and
 * `INPUT_GROUP_VALIDATION_STATUSES` each declared it, and `Textarea` and
 * `FormField` had bare unions exporting no runtime list at all — so their
 * demos could not enumerate the states they support. Same three strings, six
 * names: the day one changes, the other five will not.
 */
export const VALIDATION_STATUSES = ["none", "error", "success"] as const;
export type ValidationStatus = (typeof VALIDATION_STATUSES)[number];

/**
 * What went wrong with a request, as opposed to what colour to paint it.
 *
 * The same reasoning as `ALERT_INTENTS`: a failing call already knows whether
 * it was refused, throttled, or simply could not be reached, and every caller
 * translating that into a tone *and* a glyph *and* two strings is how one
 * screen ends up saying "Connection Error" for a 403. The kind resolves all
 * four; anything the caller states explicitly still wins.
 */
export const API_ERROR_KINDS = [
  "unknown",
  "offline",
  "server",
  "forbidden",
  "notFound",
  "rateLimited",
] as const;
export type ApiErrorKind = (typeof API_ERROR_KINDS)[number];

export interface ApiErrorKindConfig {
  tone: TrueColor;
  /** Registry icon name used when the caller does not supply one. */
  icon: string;
  title: string;
  subtitle: string;
  /**
   * Whether retrying it stands a chance. A 403 does not get a "Try again"
   * button by default — offering one for a failure the user cannot clear is
   * how a dead end starts looking like a bug.
   */
  retryable: boolean;
}

export const API_ERROR_KIND_CONFIG: Record<ApiErrorKind, ApiErrorKindConfig> = {
  unknown: {
    tone: "rose",
    icon: "CloudOff",
    title: "Connection Error",
    subtitle:
      "We couldn't connect to the server. Please check your internet connection and try again.",
    retryable: true,
  },
  offline: {
    tone: "amber",
    icon: "Offline",
    title: "You're offline",
    subtitle:
      "Check your network connection — we'll pick up where you left off once you're back.",
    retryable: true,
  },
  server: {
    tone: "rose",
    icon: "Error",
    title: "Something went wrong",
    subtitle:
      "The server couldn't complete the request. This is usually temporary, so it is worth trying again.",
    retryable: true,
  },
  forbidden: {
    tone: "amber",
    icon: "Revoke",
    title: "You don't have access",
    subtitle:
      "Your session may have expired, or this account may not have permission to view it.",
    retryable: false,
  },
  notFound: {
    tone: "neutral",
    icon: "Search",
    title: "Nothing found",
    subtitle: "We couldn't find what you were looking for.",
    retryable: false,
  },
  rateLimited: {
    tone: "amber",
    icon: "Warning",
    title: "Too many requests",
    subtitle: "You've hit the rate limit. Wait a moment before trying again.",
    retryable: true,
  },
};

export interface AlertVariantTokens {
  /** Fill plus the callout's base copy colour. */
  surface: string;
  /** Border colour. The `border` utility itself is on the base class. */
  border: string;
  /** Leading icon. */
  icon: string;
  /** Secondary copy under the title. */
  text: string;
  /** Dismiss button: rest, hover and focus ring. */
  dismiss: string;
}

/**
 * The dismiss button for the tinted and outlined variants. Named rather than
 * repeated, because `tonal` and `subtle`/`outline` want the identical button
 * and two copies of a hover ladder is how one of them stops matching the
 * surface it sits on.
 */
const alertDismissTokens = (color: TrueColor): string =>
  `text-${color}-600 hover:bg-${color}-100 hover:text-${color}-800 dark:text-${color}-300 dark:hover:bg-${color}-500/20 dark:hover:text-${color}-100 focus-visible:ring-${color}-400`;

/**
 * Replaces the old flat `getAlertColorClasses` bag, which handed the *same*
 * `icon`, `text` and `dismiss` classes to every variant. On `solid` — a
 * `{color}-600` fill — that painted the description `{color}-700` and the icon
 * `{color}-500`, i.e. a dark tone on a saturated tone of itself. It was
 * unreadable at every tone and no test could see it.
 */
export const getAlertVariantTokens = (
  color: TrueColor,
  variant: AlertVariant,
): AlertVariantTokens => {
  if (variant === "solid") {
    // The fills are `-700` light / `-400` dark rather than `-600` / `-500`,
    // because white on a mid-luminance fill does not reach WCAG AA: white on
    // `{color}-600` measures 2.94:1 on yellow, 3.06 on lime, 3.20 on amber and
    // is under 4.5:1 for 11 of the 21 tones — and on the `-500` dark fill it
    // fails for 16 of them. A darker tint of the same tone does not rescue it
    // either (`{color}-950` on `{color}-600` peaks at 4.94 and drops to 2.5 on
    // the neutrals): the fill itself sits in the middle of the range where
    // neither end has contrast. Stepping the fill one shade out at each end
    // clears 4.5:1 for every tone in both themes — the worst case is yellow at
    // 4.93 light and indigo at 5.12 dark. The detail line carries /95 of that
    // copy rather than /90: at /90 the alpha does the damage the shade was
    // picked to avoid, and yellow, lime and green land at 4.32–4.36:1. A
    // secondary line is still copy, so `alertRim.test.ts` holds it to the same
    // 4.5:1 as the title, and the fill pays for it in alpha rather than shade.
    // The rim was `border-transparent` for the whole life of this table, which
    // measures 1.000:1 against its own fill and 1.000:1 against the page: not
    // a weak edge, no edge. One card survives that on the fill's own
    // luminance; a stacked deck does not — five identical `{c}-400` fills agree
    // with each other, and the deck reads as one shape with stepped
    // protrusions. The rim is therefore the fill's neighbour on the ramp, one
    // step *toward the page* at each end: `-{c}-600` light, `-{c}-500` dark.
    // Page → rim → fill in both modes, so the edge reads as the card's own and
    // not as a frame dropped over it: 1.239:1 (worst violet) and 1.216:1
    // (worst orange) against the fill it frames, 2.931 and 3.704 against the
    // page. Rejected, with the numbers: `-700` light is the fill itself
    // (1.000:1), `-900` dark lands back on the page (1.000:1 on the neutrals),
    // and the pair this table first shipped with — `-800` / `-600` — cleared
    // both bars (1.250 / 1.510) but put a 6.875:1 dark outline round a
    // light-mode card, which is a frame, not an edge.
    // `react/src/theme/alertRim.test.ts` re-runs all of it against the palette
    // Tailwind will compile.
    return {
      surface: `bg-${color}-700 text-white dark:bg-${color}-400 dark:text-${color}-950`,
      border: `border-${color}-600 dark:border-${color}-500`,
      icon: `text-white dark:text-${color}-950`,
      text: `text-white/95 dark:text-${color}-950/95`,
      dismiss: `text-white/80 hover:bg-white/20 hover:text-white focus-visible:ring-white dark:text-${color}-950/80 dark:hover:bg-black/15 dark:hover:text-${color}-950`,
    };
  }

  if (variant === "tonal") {
    // A callout's `tonal` is not `Panel`'s `tonal`, and the difference is the
    // distance it has to travel. A panel sits *inside* content, so its tint is
    // a whisper (`bg-{c}-200/60`, `dark:bg-{c}-500/15`) — measured over a dark
    // page that is 1.525:1 of nothing, a card made of air. A toast arrives in
    // the corner of someone's work and has to be an object before it is a
    // message, so this fill is opaque and one rung deeper at each end:
    // `{c}-200` light, `{c}-800` dark. It carries `{c}-950` / `{c}-50` copy
    // (worst 10.35 and 6.64 against its own fill) and a `-{c}-400` /
    // `-{c}-600` rim, which clears the resting-edge bars at 1.316 / 1.557
    // against the fill and 1.535 / 2.296 against the page. `tonalRim.test.ts`
    // still governs the Panel card; `alertRim.test.ts` governs this one, and
    // asserts the two have diverged on purpose rather than by drift.
    return {
      surface: `bg-${color}-200 text-${color}-950 dark:bg-${color}-800 dark:text-${color}-50`,
      border: `border-${color}-400 dark:border-${color}-600`,
      icon: `text-${color}-800 dark:text-${color}-300`,
      text: `text-${color}-900 dark:text-${color}-200`,
      dismiss: alertDismissTokens(color),
    };
  }

  if (variant === "glass" || variant === "liquid-glass") {
    // The fill, blur and rim come from `common/theme/glass.ts` at the call
    // site; what is left is the copy, which has to survive compositing over a
    // photograph. These are the translucent-surface text tokens.
    return {
      surface: "text-neutral-900 dark:text-white",
      border: "",
      icon: `text-${color}-700 dark:text-${color}-200`,
      text: "text-neutral-800 dark:text-neutral-100",
      dismiss:
        "text-neutral-700 hover:bg-white/40 hover:text-neutral-900 dark:text-neutral-200 dark:hover:bg-white/15 dark:hover:text-white focus-visible:ring-white",
    };
  }

  // `outline` used to be `bg-white dark:bg-${color}-900/60` — an opaque white
  // slab in light mode (so it could not sit on a glass card or a background
  // image at all), and in dark mode a fill that was never safelisted for 19 of
  // the 21 tones, so it silently rendered as nothing. An outline is a border.
  const surface =
    variant === "outline"
      ? `bg-transparent text-${color}-900 dark:text-${color}-50`
      : `bg-${color}-50 text-${color}-900 dark:bg-${color}-900/40 dark:text-${color}-50`;

  return {
    surface,
    border:
      variant === "outline"
        ? `border-${color}-300 dark:border-${color}-500/50`
        : `border-${color}-200 dark:border-${color}-500/40`,
    icon: `text-${color}-600 dark:text-${color}-300`,
    text: `text-${color}-800 dark:text-${color}-200`,
    dismiss: alertDismissTokens(color),
  };
};

export const getStatTileColorClasses = (
  color: TrueColor,
): StatTileTheme[TrueColor] =>
  currentTheme.statTile[color] ?? currentTheme.statTile.blue;
