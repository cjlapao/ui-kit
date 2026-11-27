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
  glassOpacityOptions,
  glassVibrancyOptions,
  panelSpecularOptions,
} from "../../shared/options";
import {
  ACCENT_COLOR_OPTIONS,
  COLOR_DEFAULT,
  CUSTOM_SIZE_OPTIONS,
  ELEMENT_ICON_SOURCE,
  ICON_COLOR_OPTIONS,
  ICON_DEFAULT,
  ICON_OPTIONS,
  ICON_STYLE_OPTIONS,
  NONE,
  ROUNDED_OPTIONS,
  SIZE_DEFAULT,
  SPINNER_COLOR_OPTIONS,
  SPINNER_VARIANT_DEFAULT,
  SPINNER_VARIANT_OPTIONS,
  TOOLTIP_DELAY_DEFAULT,
  TOOLTIP_POSITION_DEFAULT,
  TOOLTIP_POSITION_OPTIONS,
  TYPE_DEFAULT,
  TYPE_OPTIONS,
  VARIANT_DEFAULT,
  ICON_BY_NAME,
  elementIcon,
  hasName,
  hasTooltip,
  showsAccentColor,
  showsGlassOptions,
  showsSpinnerOptions,
  usesElementIcon,
} from "./iconButtonStage";

/**
 * One description of every lever this page offers: the control, the prop it writes,
 * and the value the component itself opens at.
 *
 * Labels, notes and group titles are reader text — a toggle's label is its
 * `aria-label` — so they carry no line citations. Those live in the page's
 * `PropsTable`, its hint and its accessibility topics, where the reader is already
 * being pointed at `react/src`.
 *
 * Array order is the order the snippet prints its attributes in; `group` only
 * decides which accordion section the control sits in.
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

export const iconButtonConfig: PlaygroundConfig = {
  groups: [
    { id: "glyph", title: "Glyph & name", defaultOpen: true },
    { id: "shape", title: "Shape", defaultOpen: true },
    { id: "colour", title: "Colour", defaultOpen: true },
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
      label: "The icon, as markup instead of a name",
      note: "whatever your icon renderer returns — the kit clones it and merges its own size classes into its className, so the button still decides how big the glyph is",
      when: usesElementIcon,
      value: () => elementIcon(),
      emit: "source",
      source: () => ELEMENT_ICON_SOURCE,
    },
  ],
  fields: [
    // ── The glyph ────────────────────────────────────────────────────────────
    {
      kind: "choice",
      id: "icon",
      prop: "icon",
      label: "Icon",
      group: "glyph",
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
      group: "glyph",
      default: ICON_BY_NAME,
      options: ICON_STYLE_OPTIONS,
      emit: () => null,
    },
    {
      kind: "choice",
      id: "iconColor",
      prop: "iconColor",
      label: "iconColor — omitted, the glyph inherits the button’s text colour",
      group: "glyph",
      default: NONE,
      options: ICON_COLOR_OPTIONS,
      emit: optionalColorEmit("iconColor"),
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
      default: "full",
      options: ROUNDED_OPTIONS,
    },
    {
      kind: "choice",
      id: "customSizeClass",
      prop: "customSizeClass",
      label: "customSizeClass — replaces the computed box class outright; prefer Size",
      group: "shape",
      default: NONE,
      options: CUSTOM_SIZE_OPTIONS,
      emit: (value) => {
        const raw = String(value);
        return raw === NONE || raw === "" ? null : `customSizeClass=${JSON.stringify(raw)}`;
      },
    },
    {
      kind: "choice",
      id: "type",
      prop: "type",
      label: "type",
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
      emit: (value, _state, h) =>
        String(value) === COLOR_DEFAULT ? null : `color=${h.lit(value)}`,
      render: ({ state, set }) =>
        renderSwatches(String(state.color ?? COLOR_DEFAULT), (next) =>
          set("color", next),
        ),
    },
    {
      kind: "toggle",
      id: "accent",
      prop: "accent",
      label: "Accent",
      group: "colour",
      default: false,
    },
    {
      kind: "choice",
      id: "accentColor",
      prop: "accentColor",
      label: "Accent color",
      group: "colour",
      default: NONE,
      options: ACCENT_COLOR_OPTIONS,
      emit: optionalColorEmit("accentColor"),
      when: showsAccentColor,
    },
    {
      kind: "toggle",
      id: "active",
      prop: "active",
      label: "Active",
      group: "colour",
      default: false,
    },

    // ── States ───────────────────────────────────────────────────────────────
    {
      kind: "toggle",
      id: "loading",
      prop: "loading",
      label: "Loading",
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
      label: "spinnerColor — omitted, it takes the button’s tone",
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
      label: "Disabled",
      group: "states",
      default: false,
    },

    // ── Names ────────────────────────────────────────────────────────────────
    {
      kind: "text",
      id: "srLabel",
      prop: "srLabel",
      label: "srLabel",
      group: "glyph",
      default: "",
      placeholder: "Send the message",
    },
    {
      kind: "text",
      id: "ariaLabel",
      prop: "aria-label",
      label: "aria-label",
      group: "glyph",
      default: "",
      placeholder: "Wins over srLabel",
    },
    {
      kind: "text",
      id: "title",
      prop: "title",
      label: "title — dropped whenever a styled tooltip is set",
      group: "glyph",
      default: "",
      placeholder: "Native tooltip",
    },

    // ── Tooltip ──────────────────────────────────────────────────────────────
    {
      kind: "text",
      id: "tooltip",
      prop: "tooltip",
      label: "Tooltip",
      group: "tooltip",
      default: "",
      placeholder: "What this button does",
    },
    {
      kind: "choice",
      id: "tooltipPosition",
      prop: "tooltipPosition",
      label: "Tooltip side",
      group: "tooltip",
      default: TOOLTIP_POSITION_DEFAULT,
      options: TOOLTIP_POSITION_OPTIONS,
      when: hasTooltip,
    },
    {
      kind: "number",
      id: "tooltipDelay",
      prop: "tooltipDelay",
      label: "Tooltip delay (ms)",
      group: "tooltip",
      default: TOOLTIP_DELAY_DEFAULT,
      min: 0,
      max: 3000,
      step: 100,
      when: hasTooltip,
    },
    {
      kind: "toggle",
      id: "tooltipDisabled",
      prop: "tooltipDisabled",
      label: "Tooltip suppressed",
      group: "tooltip",
      default: false,
      when: hasTooltip,
    },

    // ── Glass ────────────────────────────────────────────────────────────────
    {
      kind: "toggle",
      id: "glass",
      prop: "glass",
      label: "glass — variant “glass” turns the same path on by itself",
      group: "glass",
      default: false,
    },
    {
      kind: "choice",
      id: "vibrancy",
      prop: "vibrancy",
      label: "Vibrancy",
      group: "glass",
      default: "medium",
      options: glassVibrancyOptions,
      when: showsGlassOptions,
    },
    {
      kind: "choice",
      id: "glassOpacity",
      prop: "glassOpacity",
      label: "Fill",
      group: "glass",
      default: "clear",
      options: glassOpacityOptions,
      when: showsGlassOptions,
    },
    {
      kind: "choice",
      id: "specularMode",
      prop: "specularMode",
      label: "Specular",
      group: "glass",
      default: "none",
      options: panelSpecularOptions,
      when: showsGlassOptions,
    },

    // ── Preview-only chrome ──────────────────────────────────────────────────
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

/** The Code view's whole emission: one element, plus the element-icon constant. */
export const iconButtonCode = ({
  state,
  h,
}: PlaygroundCodeContext): string => {
  const tag = h.element("IconButton", h.props(), 0);
  const demo = [
    "export default function Demo() {",
    "  return (",
    h.indent(tag, 2),
    "  );",
    "}",
  ].join("\n");

  const imports = ["IconButton"];
  const decls: string[] = [];
  if (usesElementIcon(state)) {
    imports.push("CustomIcon");
    decls.push(h.decl("element"));
  }

  return h.snippet({ imports, decls, body: demo });
};

/**
 * Which channel is naming the button right now — the sentence under the controls
 * column. Three sources, one precedence, and the reader should be able to see
 * which one is speaking.
 */
export const nameNote = (state: PlaygroundState): string => {
  const aria = typeof state.ariaLabel === "string" ? state.ariaLabel.trim() : "";
  const sr = typeof state.srLabel === "string" ? state.srLabel.trim() : "";
  if (aria !== "") {
    return sr === ""
      ? `aria-label names it “${aria}”. It wins over srLabel, and it also becomes the native title.`
      : `Both are set, so aria-label wins: the name is “${aria}”, not “${sr}”. The styled tooltip would take over the title too.`;
  }
  if (sr !== "") {
    return `srLabel names it “${sr}” — the accessible name, and the native title while no styled tooltip is set.`;
  }
  return hasName(state)
    ? "The button carries a name."
    : "Neither name prop is set, so the screen-only fallback names it “Icon button” — the one English string in this component.";
};
