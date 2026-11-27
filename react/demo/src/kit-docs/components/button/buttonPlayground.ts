import { createElement } from "react";
import { ColorSwatches } from "@cjlapao/ui-kit";
import type { TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundConfig,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  buttonSizeOptions,
  buttonVariantOptions,
  buttonWeightOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  panelSpecularOptions,
  trueColorOptions,
} from "../../shared/options";
import {
  COLOR_DEFAULT,
  GLASS_OPACITY_DEFAULT,
  NONE,
  SIZE_DEFAULT,
  SPECULAR_DEFAULT,
  TOOLTIP_DELAY_DEFAULT,
  TOOLTIP_POSITION_DEFAULT,
  TYPE_DEFAULT,
  VARIANT_DEFAULT,
  VIBRANCY_DEFAULT,
  WEIGHT_DEFAULT,
  LABEL_DEFAULT,
  flag,
  hasTooltip,
  iconOf,
  isGlass,
} from "./buttonStage";

/**
 * One description of every lever this page offers: the control, the value it
 * edits, and the prop it writes. Labels, notes and group titles are reader text —
 * a toggle's label is its `aria-label` — so they carry no line citations; the
 * lines in `react/src/components/Button.tsx` each row was read from belong in the
 * page's `PropsTable`, its hint and its accessibility topics.
 *
 * Array order is the order the snippet prints its attributes in; `group` only
 * decides which accordion section the control sits in.
 */

const LEADING_ICONS = ["Search", "Download", "Save", "Star", "Trash"];
const TRAILING_ICONS = ["ArrowDown", "ChevronRight", "Rocket", "Star", "Trash"];

const withNone = (label: string, values: string[]): PlaygroundOption[] => [
  { label, value: NONE },
  ...values.map((value) => ({ label: value, value })),
];

const tooltipPositionOptions: PlaygroundOption[] = [
  "top",
  "bottom",
  "left",
  "right",
].map((value) => ({ label: value, value }));

const typeOptions: PlaygroundOption[] = [
  { label: TYPE_DEFAULT, value: TYPE_DEFAULT },
  { label: "submit", value: "submit" },
  { label: "reset", value: "reset" },
];

/** `accentColor`'s absence is a real answer: the hover follows `color` (:180-184). */
const accentColorOptions: PlaygroundOption[] = [
  { label: "same as color", value: NONE },
  ...trueColorOptions,
];

/** A registry name prints as a string prop; the sentinel prints nothing. */
const iconEmit =
  (id: string) =>
  (_value: unknown, state: PlaygroundState): string | null => {
    const name = iconOf(state, id);
    return name === undefined ? null : `${id}="${name}"`;
  };

export const buttonConfig: PlaygroundConfig = {
  groups: [
    { id: "shape", title: "Shape", defaultOpen: true },
    { id: "colour", title: "Colour", defaultOpen: true },
    { id: "content", title: "Content", defaultOpen: true },
    { id: "states", title: "States" },
    { id: "tooltip", title: "Tooltip" },
    { id: "glass", title: "Glass" },
  ],
  fields: [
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
      options: buttonSizeOptions,
    },
    {
      kind: "choice",
      id: "weight",
      prop: "weight",
      label: "Weight",
      group: "shape",
      default: WEIGHT_DEFAULT,
      options: buttonWeightOptions,
    },
    {
      kind: "toggle",
      id: "fullWidth",
      prop: "fullWidth",
      label: "Full width",
      group: "shape",
      default: false,
    },
    {
      kind: "toggle",
      id: "iconOnly",
      prop: "iconOnly",
      label: "Icon only",
      group: "shape",
      default: false,
    },

    // ── Colour ───────────────────────────────────────────────────────────────
    {
      kind: "custom",
      id: "color",
      prop: "color",
      label: "Color",
      group: "colour",
      default: COLOR_DEFAULT,
      emit: (value, _state, h) =>
        String(value) === COLOR_DEFAULT ? null : `color=${h.lit(value)}`,
      render: ({ state, set }) =>
        // A colour decision, picked from the 21 swatches rather than typed.
        renderSwatches(String(state.color ?? COLOR_DEFAULT), (next) =>
          set("color", next),
        ),
    },
    {
      kind: "choice",
      id: "accentColor",
      prop: "accentColor",
      label: "Accent color",
      group: "colour",
      default: NONE,
      options: accentColorOptions,
      emit: (value) =>
        String(value) === NONE ? null : `accentColor=${JSON.stringify(value)}`,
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
      kind: "toggle",
      id: "active",
      prop: "active",
      label: "Active",
      group: "colour",
      default: false,
    },

    // ── Content ──────────────────────────────────────────────────────────────
    {
      kind: "text",
      id: "label",
      prop: null,
      label: "Label (children)",
      group: "content",
      default: LABEL_DEFAULT,
      emit: () => null,
      placeholder: "Leave empty to see the fallback name",
    },
    {
      kind: "toggle",
      id: "richLabel",
      prop: null,
      label: "Rich label",
      group: "content",
      default: false,
      emit: () => null,
    },
    {
      kind: "choice",
      id: "leadingIcon",
      prop: "leadingIcon",
      label: "Leading icon",
      group: "content",
      default: NONE,
      options: withNone("none", LEADING_ICONS),
      emit: iconEmit("leadingIcon"),
    },
    {
      kind: "choice",
      id: "trailingIcon",
      prop: "trailingIcon",
      label: "Trailing icon",
      group: "content",
      default: NONE,
      options: withNone("none", TRAILING_ICONS),
      emit: iconEmit("trailingIcon"),
    },
    {
      kind: "text",
      id: "iconColor",
      prop: "iconColor",
      label: "Icon color",
      group: "content",
      default: "",
      placeholder: "#f59e0b",
      emit: (value) => {
        const colour = String(value ?? "").trim();
        return colour === "" ? null : `iconColor=${JSON.stringify(colour)}`;
      },
    },

    // ── States ───────────────────────────────────────────────────────────────
    {
      kind: "choice",
      id: "type",
      prop: "type",
      label: "type",
      group: "states",
      default: TYPE_DEFAULT,
      options: typeOptions,
    },
    {
      kind: "text",
      id: "ariaLabel",
      prop: "aria-label",
      label: "aria-label",
      group: "states",
      default: "",
      placeholder: "Name it when the label is a glyph",
    },
    {
      kind: "toggle",
      id: "open",
      prop: "aria-expanded",
      label: "Popup is open",
      group: "states",
      default: false,
      emit: (value) => (value === true ? "aria-expanded={true}" : null),
    },
    {
      kind: "toggle",
      id: "loading",
      prop: "loading",
      label: "Loading",
      group: "states",
      default: false,
    },
    {
      kind: "toggle",
      id: "disabled",
      prop: "disabled",
      label: "Disabled",
      group: "states",
      default: false,
    },
    {
      kind: "toggle",
      id: "onClick",
      prop: "onClick",
      label: "Wire a click handler",
      group: "states",
      default: false,
      emit: (value) =>
        value === true ? "onClick={() => setClicked(true)}" : null,
    },
    {
      kind: "toggle",
      id: "inForm",
      prop: null,
      label: "Sit it in a form",
      group: "states",
      default: false,
      emit: () => null,
    },
    // Scratch state for the two captions under the preview. `when: () => false`
    // keeps the control out of the column; `emit: () => null` keeps it out of the
    // snippet; `prop: null` keeps it out of the tag.
    {
      kind: "text",
      id: "clickReport",
      prop: null,
      label: "Last click",
      group: "states",
      default: "",
      when: () => false,
      emit: () => null,
    },
    {
      kind: "text",
      id: "submitReport",
      prop: null,
      label: "Last submit",
      group: "states",
      default: "",
      when: () => false,
      emit: () => null,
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
      label: "Tooltip position",
      group: "tooltip",
      default: TOOLTIP_POSITION_DEFAULT,
      docDefault: TOOLTIP_POSITION_DEFAULT,
      options: tooltipPositionOptions,
      when: hasTooltip,
    },
    {
      kind: "number",
      id: "tooltipDelay",
      prop: "tooltipDelay",
      label: "Tooltip delay (ms)",
      group: "tooltip",
      default: TOOLTIP_DELAY_DEFAULT,
      docDefault: TOOLTIP_DELAY_DEFAULT,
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
      label: "Glass",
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
      when: isGlass,
    },
    {
      kind: "choice",
      id: "glassOpacity",
      prop: "glassOpacity",
      label: "Glass opacity",
      group: "glass",
      default: GLASS_OPACITY_DEFAULT,
      options: glassOpacityOptions,
      when: isGlass,
    },
    {
      kind: "choice",
      id: "specularMode",
      prop: "specularMode",
      label: "Specular",
      group: "glass",
      default: SPECULAR_DEFAULT,
      options: panelSpecularOptions,
      when: isGlass,
    },
  ],
};

/**
 * `ColorSwatches` is a kit component and this file is a `.ts`, so the control is
 * created with `createElement` rather than JSX — one indirection, next to the
 * field that uses it.
 */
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

/** The glass knobs are only worth showing once there is a glass surface (:189). */
export const showsGlassControls = isGlass;

/**
 * The `<form>` the page can wrap the button in. Printed, not quietly added: the
 * whole point of the control is what `type` does to a form (:300-303), and a reader
 * copying the snippet needs the element the button is sitting in.
 */
export const FORM_PROPS = [
  "onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}",
];

/** The `useState` calls the printed demo declares, in the order it declares them. */
export const hostStateLines = (state: PlaygroundState): string[] => {
  const lines: string[] = [];
  if (flag(state, "onClick")) {
    lines.push("const [clicked, setClicked] = useState(false);");
  }
  if (flag(state, "inForm")) {
    lines.push("const [submitted, setSubmitted] = useState(false);");
  }
  return lines;
};
