import { createElement } from "react";
import { ColorSwatches } from "@cjlapao/ui-kit";
import type { TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  buttonVariantOptions,
  controlSizeOptions,
  expandableButtonExpandOnOptions,
  expandableButtonIconMotionOptions,
  expandableButtonLabelPlacementOptions,
  expandableButtonSpringOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  panelSpecularOptions,
} from "../../shared/options";
import {
  ACCENT_COLOR_OPTIONS,
  COLLAPSE_DELAY_DEFAULT,
  COLOR_DEFAULT,
  EXPAND_ON_DEFAULT,
  CUSTOM_SIZE_OPTIONS,
  ELEMENT_ICON_SOURCE,
  EXPANDED_OPTIONS,
  FADE_DURATION_OPTIONS,
  GLASS_OPACITY_DEFAULT,
  ICON_MOTION_DEFAULT,
  ICON_COLOR_OPTIONS,
  ICON_DEFAULT,
  ICON_OPTIONS,
  ICON_STYLE_OPTIONS,
  LABEL_DEFAULT,
  LABEL_GAP_OPTIONS,
  LABEL_PLACEMENT_DEFAULT,
  LABEL_SLIDE_OPTIONS,
  NONE,
  ROUNDED_OPTIONS,
  ROUNDED_DEFAULT,
  SIZE_DEFAULT,
  SPECULAR_DEFAULT,
  SPRING_DEFAULT,
  TYPE_DEFAULT,
  VARIANT_DEFAULT,
  VIBRANCY_DEFAULT,
  elementIcon,
  SPINNER_COLOR_OPTIONS,
  SPINNER_VARIANT_DEFAULT,
  SPINNER_VARIANT_OPTIONS,
  SPRING_DURATION_OPTIONS,
  TOOLTIP_POSITION_DEFAULT,
  TOOLTIP_POSITION_OPTIONS,
  TYPE_OPTIONS,
  hasTooltip,
  isClickMode,
  isControlled,
  ownsOpenState,
  showsCollapseDelay,
  showsDefaultExpanded,
  showsGlassOptions,
  showsSpinnerOptions,
  usesElementIcon,
} from "./expandableButtonStage";

/**
 * One description of every lever this page offers: the control, the prop it
 * writes, and the value the component opens at.
 *
 * Labels, notes and group titles are reader text — a toggle's label is its
 * `aria-label` — so they carry no line citations. Those live in the page's
 * `PropsTable` and its accessibility topics, where the reader is already being
 * pointed at `react/src`.
 *
 * Array order is the order the snippet prints its attributes in, and `group`
 * only decides which accordion section a control sits in. The two deliberately
 * differ from the `PropsTable`, which follows the component's own declaration
 * order: here the reveal knobs lead, because they are what a reader of this
 * component reaches for first, and everything they switch off with a `when`
 * never reaches the printed tag at all.
 */

/** The tone is a palette, not a dropdown of colour names. */
const renderSwatches = (
  value: string,
  onSelect: (next: string) => void,
): ReturnType<typeof createElement> =>
  createElement(ColorSwatches, {
    selectable: true,
    size: "sm",
    defaultExpanded: true,
    value: value as TrueColor,
    onSelect: (next: TrueColor) => onSelect(next),
  });

/** A colour knob whose `NONE` entry means "the prop stays absent". */
const optionalColorEmit =
  (name: string) =>
  (value: PlaygroundValue): string | null => {
    const raw = String(value);
    return raw === NONE || raw === "" ? null : `${name}=${JSON.stringify(raw)}`;
  };

/** A tri-state whose third answer is "the component decides", printed as a boolean. */
const booleanEmit =
  (name: string) =>
  (value: PlaygroundValue): string | null => {
    const raw = String(value);
    if (raw === NONE || raw === "") return null;
    return `${name}={${raw === "true" ? "true" : "false"}}`;
  };

export const expandableButtonConfig: PlaygroundConfig = {
  groups: [
    { id: "reveal", title: "Reveal", defaultOpen: true },
    { id: "label", title: "Label & glyph", defaultOpen: true },
    { id: "physics", title: "Physics", defaultOpen: true },
    { id: "shape", title: "Shape" },
    { id: "colour", title: "Colour" },
    { id: "states", title: "States" },
    { id: "tooltip", title: "Tooltip" },
    { id: "glass", title: "Glass" },
    { id: "preview", title: "Preview stage" },
  ],
  data: [
    {
      id: "element",
      prop: "icon",
      constName: "ICON_ELEMENT",
      label: "The glyph, as markup instead of a name",
      note: "whatever your icon renderer returns — the kit clones it and merges its own size classes into its className, so the control still decides how big the glyph is",
      when: usesElementIcon,
      value: () => elementIcon(),
      emit: "source",
      source: () => ELEMENT_ICON_SOURCE,
    },
  ],
  fields: [
    // ── Reveal ───────────────────────────────────────────────────────────────
    {
      kind: "choice",
      id: "expandOn",
      prop: "expandOn",
      label: "Reveal — what brings the label out",
      group: "reveal",
      default: EXPAND_ON_DEFAULT,
      options: expandableButtonExpandOnOptions,
    },
    {
      kind: "number",
      id: "collapseDelay",
      prop: "collapseDelay",
      label: "collapseDelay (ms) — how long the pointer may wander before the label lets go",
      group: "reveal",
      default: COLLAPSE_DELAY_DEFAULT,
      min: 0,
      max: 2000,
      step: 100,
      when: showsCollapseDelay,
    },
    {
      kind: "toggle",
      id: "reserved",
      prop: "reserved",
      label: "reserved — the open width stays held, so nothing beside it ever moves",
      group: "reveal",
      default: false,
    },
    {
      kind: "choice",
      id: "expanded",
      prop: "expanded",
      label: "expanded — a caller-set value owns the control outright",
      group: "reveal",
      default: NONE,
      options: EXPANDED_OPTIONS,
      emit: booleanEmit("expanded"),
    },
    {
      kind: "toggle",
      id: "defaultExpanded",
      prop: "defaultExpanded",
      label: "defaultExpanded — where the uncontrolled click mode starts",
      group: "reveal",
      default: false,
      when: showsDefaultExpanded,
    },

    // ── Label & glyph ────────────────────────────────────────────────────────
    {
      kind: "choice",
      id: "icon",
      prop: "icon",
      label: "Icon",
      group: "label",
      default: ICON_DEFAULT,
      options: ICON_OPTIONS,
      // Required, so it prints even at its most common value: a snippet without
      // `icon` is not a snippet anyone can compile.
      alwaysEmit: true,
      when: (state) => !usesElementIcon(state),
    },
    {
      kind: "choice",
      id: "iconStyle",
      prop: null,
      label: "How the icon arrives",
      group: "label",
      default: "name",
      options: ICON_STYLE_OPTIONS,
      emit: () => null,
    },
    {
      kind: "text",
      id: "label",
      prop: "label",
      label:
        "label — the text that slides out, and the last resort for the accessible name",
      group: "label",
      default: LABEL_DEFAULT,
      alwaysEmit: true,
      placeholder: "New message",
    },
    {
      kind: "choice",
      id: "labelPlacement",
      prop: "labelPlacement",
      label: "Label side",
      group: "label",
      default: LABEL_PLACEMENT_DEFAULT,
      options: expandableButtonLabelPlacementOptions,
    },
    {
      kind: "choice",
      id: "iconColor",
      prop: "iconColor",
      label: "iconColor — omitted, the glyph inherits the button’s text colour",
      group: "label",
      default: NONE,
      options: ICON_COLOR_OPTIONS,
      emit: optionalColorEmit("iconColor"),
    },

    // ── Physics ──────────────────────────────────────────────────────────────
    {
      kind: "choice",
      id: "spring",
      prop: "spring",
      label: "Spring",
      group: "physics",
      default: SPRING_DEFAULT,
      options: expandableButtonSpringOptions,
    },
    {
      kind: "choice",
      id: "springDuration",
      prop: "springDuration",
      label: "springDuration — overrides the preset's own duration",
      group: "physics",
      default: NONE,
      options: SPRING_DURATION_OPTIONS,
      valueType: "number",
    },
    {
      kind: "choice",
      id: "fadeDuration",
      prop: "fadeDuration",
      label: "fadeDuration — the label's own opacity ramp, which does not overshoot",
      group: "physics",
      default: NONE,
      options: FADE_DURATION_OPTIONS,
      valueType: "number",
    },
    {
      kind: "choice",
      id: "labelGap",
      prop: "labelGap",
      label: "labelGap — the gap the label opens into, as a CSS length",
      group: "physics",
      default: NONE,
      options: LABEL_GAP_OPTIONS,
    },
    {
      kind: "choice",
      id: "labelSlide",
      prop: "labelSlide",
      label: "labelSlide — how far back the label starts its run-up",
      group: "physics",
      default: NONE,
      options: LABEL_SLIDE_OPTIONS,
    },
    {
      kind: "toggle",
      id: "elevate",
      prop: "elevate",
      label: "elevate — a resting shadow that deepens on the same open switch",
      group: "physics",
      default: false,
    },
    {
      kind: "toggle",
      id: "squish",
      prop: "squish",
      label: "squish — the press feedback that takes the button to 94%",
      group: "physics",
      default: true,
    },
    {
      kind: "choice",
      id: "iconMotion",
      prop: "iconMotion",
      label: "Glyph motion — what the icon does while the label leaves",
      group: "physics",
      default: ICON_MOTION_DEFAULT,
      options: expandableButtonIconMotionOptions,
    },

    // ── Shape ────────────────────────────────────────────────────────────────
    {
      kind: "choice",
      id: "variant",
      prop: "variant",
      label: "Variant",
      group: "shape",
      default: VARIANT_DEFAULT,
      options: buttonVariantOptions,
    },
    {
      kind: "choice",
      id: "size",
      prop: "size",
      label: "Size",
      group: "shape",
      default: SIZE_DEFAULT,
      options: controlSizeOptions,
    },
    {
      kind: "choice",
      id: "rounded",
      prop: "rounded",
      label: "Corner",
      group: "shape",
      default: ROUNDED_DEFAULT,
      options: ROUNDED_OPTIONS,
    },
    {
      kind: "choice",
      id: "customSizeClass",
      prop: "customSizeClass",
      label:
        "customSizeClass — replaces the computed padding class outright; prefer Size",
      group: "shape",
      default: NONE,
      options: CUSTOM_SIZE_OPTIONS,
    },
    {
      kind: "choice",
      id: "type",
      prop: "type",
      label: "type — the native attribute the kit overrides",
      group: "shape",
      default: TYPE_DEFAULT,
      options: TYPE_OPTIONS,
    },

    // ── Colour ───────────────────────────────────────────────────────────────
    {
      kind: "custom",
      id: "color",
      prop: "color",
      label: "Tone",
      group: "colour",
      default: COLOR_DEFAULT,
      render: ({ state: fields, set }) =>
        renderSwatches(String(fields.color ?? COLOR_DEFAULT), (next) =>
          set("color", next),
        ),
      emit: (value) =>
        String(value) === COLOR_DEFAULT ? null : `color=${JSON.stringify(String(value))}`,
    },
    {
      kind: "toggle",
      id: "accent",
      prop: "accent",
      label: "accent — takes the fill away and puts a focus ring in its place",
      group: "colour",
      default: false,
    },
    {
      kind: "choice",
      id: "accentColor",
      prop: "accentColor",
      label:
        "accentColor — the accent's tone, and with accent off the hover's tone (never on solid)",
      group: "colour",
      default: NONE,
      options: ACCENT_COLOR_OPTIONS,
      emit: optionalColorEmit("accentColor"),
    },

    // ── States ───────────────────────────────────────────────────────────────
    {
      kind: "toggle",
      id: "loading",
      prop: "loading",
      label: "loading — a spinner in place of the glyph, and the real disabled attribute",
      group: "states",
      default: false,
    },
    {
      kind: "choice",
      id: "spinnerVariant",
      prop: "spinnerVariant",
      label: "Spinner",
      group: "states",
      default: SPINNER_VARIANT_DEFAULT,
      options: SPINNER_VARIANT_OPTIONS,
      when: showsSpinnerOptions,
    },
    {
      kind: "choice",
      id: "spinnerColor",
      prop: "spinnerColor",
      label: "spinnerColor — omitted, it follows the tone",
      group: "states",
      default: NONE,
      options: SPINNER_COLOR_OPTIONS,
      emit: optionalColorEmit("spinnerColor"),
      when: showsSpinnerOptions,
    },
    {
      kind: "toggle",
      id: "disabled",
      prop: "disabled",
      label: "disabled — the attribute, not a look",
      group: "states",
      default: false,
    },

    // ── Name ─────────────────────────────────────────────────────────────────
    {
      kind: "text",
      id: "srLabel",
      prop: "srLabel",
      label: "srLabel — the name that survives the label being clipped away",
      group: "label",
      default: "",
      placeholder: "New message",
    },
    {
      kind: "text",
      id: "ariaLabel",
      prop: "aria-label",
      label: "aria-label — wins the name over srLabel and over the label text",
      group: "label",
      default: "",
      placeholder: "Compose a new message",
    },
    {
      kind: "text",
      id: "title",
      prop: "title",
      label: "title — dropped whenever a styled tooltip is set",
      group: "label",
      default: "",
      placeholder: "New message",
    },

    // ── Tooltip ──────────────────────────────────────────────────────────────
    {
      kind: "text",
      id: "tooltip",
      prop: "tooltip",
      label: "tooltip — a styled tip, which is why the native title steps aside",
      group: "tooltip",
      default: "",
      placeholder: "Open the composer",
    },
    {
      kind: "choice",
      id: "tooltipPosition",
      prop: "tooltipPosition",
      label: "Tooltip side — a preference the tip overturns when the viewport is short",
      group: "tooltip",
      default: TOOLTIP_POSITION_DEFAULT,
      options: TOOLTIP_POSITION_OPTIONS,
      when: hasTooltip,
    },

    // ── Glass ────────────────────────────────────────────────────────────────
    {
      kind: "toggle",
      id: "glass",
      prop: "glass",
      label: "glass — the “glass” variant turns the same path on by itself",
      group: "glass",
      default: false,
    },
    {
      kind: "choice",
      id: "vibrancy",
      prop: "vibrancy",
      label: "Vibrancy",
      group: "glass",
      default: VIBRANCY_DEFAULT,
      options: glassVibrancyOptions,
      when: showsGlassOptions,
    },
    {
      kind: "choice",
      id: "glassOpacity",
      prop: "glassOpacity",
      label: "Fill",
      group: "glass",
      default: GLASS_OPACITY_DEFAULT,
      options: glassOpacityOptions,
      when: showsGlassOptions,
    },
    {
      kind: "choice",
      id: "specularMode",
      prop: "specularMode",
      label: "Specular",
      group: "glass",
      default: SPECULAR_DEFAULT,
      options: panelSpecularOptions,
      when: showsGlassOptions,
    },

    // ── Stage ────────────────────────────────────────────────────────────────
    {
      kind: "toggle",
      id: "rail",
      prop: null,
      label: "Sidebar rail — stage only; this is the habitat the control is built for",
      group: "preview",
      default: true,
      emit: () => null,
    },
    {
      kind: "toggle",
      id: "backdrop",
      prop: null,
      label: "Coloured backdrop — stage only; glass and specular need something to blur",
      group: "preview",
      default: false,
      emit: () => null,
    },
  ],
};

/**
 * The Code view. One `<ExpandableButton />`, because that is the whole claim: the
 * element the reader copies is the element on screen.
 */
export const expandableButtonCode = ({
  state,
  h,
}: PlaygroundCodeContext): string => {
  const imports = ["ExpandableButton"];
  const decls: string[] = [];
  if (usesElementIcon(state)) {
    imports.push("CustomIcon");
    decls.push(h.decl("element"));
  }
  const tag = h.element("ExpandableButton", h.props(), 0);
  const demo = [
    "export default function Demo() {",
    "  return (",
    h.indent(tag, 2),
    "  );",
    "}",
  ].join("\n");

  return h.snippet({ imports, decls, body: demo });
};

/**
 * The line under the playground's title: what the button is called right now and
 * why, plus whether `aria-expanded` is on it. Both come from the same two rules
 * in the component, and the reader should see them change as the knobs move.
 */
export const nameNote = (state: PlaygroundState): string => {
  const ariaLabel = String(state.ariaLabel ?? "").trim();
  const srLabel = String(state.srLabel ?? "").trim();
  const label = String(state.label ?? "").trim();
  const spoken = ariaLabel || srLabel || label;
  const source = ariaLabel
    ? "aria-label, which outranks everything else"
    : srLabel
      ? "srLabel, which outranks the visible label text"
      : spoken
        ? "the label text itself — the last fallback, and the reason the prop is required"
        : "nothing but the kit's own “Expandable button”";
  const expanded = ownsOpenState(state)
    ? isControlled(state)
      ? "A caller owns the open state, so aria-expanded is on the button and follows expanded."
      : isClickMode(state)
        ? "Click owns the open state, so aria-expanded is on the button — that is the trigger with a state to expose."
        : "“Always” owns the open state, so aria-expanded is true and never moves."
    : "No aria-expanded: hover and focus open a label the accessibility tree never sees, so there is no state to announce.";
  return `It is called “${spoken || "Expandable button"}”, from ${source}. ${expanded}`;
};
