import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type {
  EmitHelpers,
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import type { IconToggleGroupOption } from "@cjlapao/ui-kit";
import { controlSizeOptions, surfaceVariantOptions } from "../../shared/options";
import {
  DEFAULT_SHAPE,
  DEFAULT_VALUE,
  SHAPE_LABELS,
  hasTooltips,
  optionsOf,
  shapeOf,
  valueOf,
} from "./iconToggleGroupFixture";

/**
 * The controls for the Icon Toggle Group page.
 *
 * This component is what MultiToggle becomes once the labels, the pill and the
 * geometry are taken out of it, so the controls are the ones that survive that
 * subtraction: which options are in the row and what they are named, what the
 * track is wearing, what the resting buttons are wearing, and whether the row
 * can be used at all. There is no indicator to tune, no gap to measure and no
 * width strategy — the page says so by not offering them.
 */

/** The Panel family, with what each surface is made of. */
const VARIANT_LABELS: Record<string, string> = {
  none: "none — no track at all, just the buttons",
  elevated: "elevated — a raised card",
  outlined: "outlined — a real hairline",
  subtle: "subtle — a shadow, no visible edge",
  tonal: "tonal — the tone as a border",
  default: "default — frosted and heavy",
  glass: "glass — sheer and blurred",
  simple: "simple — flat, no ring",
  "liquid-glass": "liquid-glass — the deepest blur",
};

/**
 * The resting `IconButton` variants. The selected option always paints itself
 * with the `icon` variant’s solid on-tile, so each label here says what the
 * *resting* row would look like — including the two that make the selection
 * hard to find, which is worth seeing rather than hiding.
 */
const BUTTON_VARIANT_LABELS: Record<string, string> = {
  ghost: "ghost — flat, so the selected tile is the only box",
  soft: "soft — a washed box on every button",
  outline: "outline — a bordered box on every button",
  solid: "solid — the same fill the selection wears",
  icon: "icon — the selection’s own on-tile, on every button",
  link: "link — no box at all, link colours",
  clear: "clear — no box, no colour",
  glass: "glass — each button paints its own chrome",
};

const ROUNDED_OPTIONS = [
  { value: "md", label: "md" },
  { value: "lg", label: "lg — the default" },
  { value: "xl", label: "xl" },
  { value: "full", label: "full — a capsule of a row" },
];

const TOOLTIP_POSITION_OPTIONS = [
  { value: "top", label: "top" },
  { value: "bottom", label: "bottom" },
  { value: "left", label: "left" },
  { value: "right", label: "right" },
];

const fixed = (options: readonly { value: string; label: string }[]) =>
  options.map((option) => ({ value: option.value, label: option.label }));

const labelled = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const iconToggleGroupConfig: PlaygroundConfig = {
  groups: [
    { id: "row", title: "Who is in the row", defaultOpen: true },
    { id: "surface", title: "What the track and the buttons wear", defaultOpen: true },
    { id: "sizing", title: "Scale and stretch" },
    { id: "state", title: "When the row cannot be used" },
    { id: "words", title: "What a reader is told" },
  ],

  fields: [
    // ── The row. `options` decides everything here, and it is a list rather
    // than a value, so the page drives it as a shape. ────────────────────────
    {
      id: "shape",
      label: "options — which set the row is holding",
      group: "row",
      kind: "choice",
      prop: null,
      default: DEFAULT_SHAPE,
      options: labelled(SHAPE_LABELS),
    },
    {
      id: "value",
      label: "value — the button that is checked",
      group: "row",
      kind: "choice",
      prop: null,
      default: DEFAULT_VALUE,
      options: [
        { value: "grid", label: "Grid" },
        { value: "rows", label: "Rows" },
        { value: "board", label: "Board" },
        { value: "list", label: "List" },
        { value: "calendar", label: "Calendar" },
      ],
    },
    {
      id: "disableBoard",
      label: "disabled on one option — switch Board off",
      group: "row",
      kind: "toggle",
      prop: null,
      default: false,
    },
    {
      id: "tooltipPosition",
      label: "tooltipPosition — where the tooltip opens",
      group: "row",
      kind: "choice",
      prop: null,
      // Only a row that has tooltips has a place to put one.
      when: hasTooltips,
      default: "top",
      options: TOOLTIP_POSITION_OPTIONS,
    },

    // ── The track and the buttons. ──────────────────────────────────────────
    {
      id: "variant",
      label: "variant — the track’s surface",
      group: "surface",
      kind: "choice",
      prop: "variant",
      docDefault: "subtle",
      default: "subtle",
      options: fixed(surfaceVariantOptions).map((option) => ({
        ...option,
        label: VARIANT_LABELS[option.value] ?? option.label,
      })),
    },
    {
      id: "buttonVariant",
      label: "buttonVariant — what the resting buttons wear",
      group: "surface",
      kind: "choice",
      prop: "buttonVariant",
      docDefault: "ghost",
      default: "ghost",
      options: labelled(BUTTON_VARIANT_LABELS),
    },
    {
      id: "rounded",
      label: "rounded — the corner of the track and its buttons",
      group: "surface",
      kind: "choice",
      prop: "rounded",
      docDefault: "lg",
      default: "lg",
      options: ROUNDED_OPTIONS,
    },
    {
      id: "tone",
      label: "tone — the accent the track and the selection draw from",
      group: "surface",
      kind: "custom",
      prop: "tone",
      default: "blue",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.tone || undefined) as never,
          onSelect: (hue) => set("tone", hue ?? ""),
          autoLabel: "The kit’s own default",
        }),
      emit: (value) =>
        value === "" || value === "blue" ? null : `tone=${JSON.stringify(value)}`,
    },
    {
      id: "accentTone",
      label: "accentTone — a different accent for the selected button alone",
      group: "surface",
      kind: "custom",
      prop: "accentTone",
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.accentTone || undefined) as never,
          onSelect: (hue) => set("accentTone", hue ?? ""),
          autoLabel: "Follow the tone, like everything else",
        }),
      emit: (value) =>
        value === "" ? null : `accentTone=${JSON.stringify(value)}`,
    },

    // ── Scale. ──────────────────────────────────────────────────────────────
    {
      id: "size",
      label: "size — the shared control scale",
      group: "sizing",
      kind: "choice",
      prop: "size",
      docDefault: "md",
      default: "md",
      options: fixed(controlSizeOptions),
    },
    {
      id: "fullWidth",
      label: "fullWidth — share the width out evenly",
      group: "sizing",
      kind: "toggle",
      prop: "fullWidth",
      docDefault: false,
      default: false,
    },

    // ── The whole row at once. ──────────────────────────────────────────────
    {
      id: "disabled",
      label: "disabled — lock the row",
      group: "state",
      kind: "toggle",
      prop: "disabled",
      docDefault: false,
      default: false,
    },

    // ── The words. ──────────────────────────────────────────────────────────
    {
      id: "ariaLabel",
      label: "aria-label — what a reader is told the row is",
      group: "words",
      kind: "text",
      prop: "aria-label",
      default: "View mode",
      placeholder: "View mode",
      alwaysEmit: true,
    },
    {
      id: "className",
      label: "className — classes for the track",
      group: "words",
      kind: "text",
      prop: "className",
      default: "",
      placeholder: "mt-4",
      emit: (value, _state, h) =>
        value === "" ? null : `className=${h.lit(value)}`,
    },
  ],
};

export const ICON_TOGGLE_GROUP_FIELDS = iconToggleGroupConfig.fields;

/** The props the Code view prints by hand, so `h.props` must not print them too. */
const BUILDER_OWNED = new Set([
  "shape",
  "value",
  "disableBoard",
  "tooltipPosition",
]);

/** One option object, printed the way the caller would write it. */
const optionLiteral = (option: IconToggleGroupOption): string => {
  const parts = [
    `value: ${JSON.stringify(option.value ?? "")}`,
    `icon: ${JSON.stringify(option.icon)}`,
  ];
  if (option.label) parts.push(`label: ${JSON.stringify(String(option.label))}`);
  if (option.tooltip) parts.push(`tooltip: ${JSON.stringify(String(option.tooltip))}`);
  if (option.tooltipPosition) {
    parts.push(`tooltipPosition: ${JSON.stringify(String(option.tooltipPosition))}`);
  }
  if (option.disabled) parts.push("disabled: true");
  return `{ ${parts.join(", ")} }`;
};

/**
 * The printed page is the page the stage mounts: the selection lives in a
 * `useState`, the options array is the one the shape control chose, and every
 * other attribute is the one the control asked for. `value` and `onChange` are
 * both required by the component, so the printed snippet always carries the
 * listener — a row without one cannot move.
 */
export function iconToggleGroupCode({ state, h }: PlaygroundCodeContext): string {
  const attrs: string[] = [];
  attrs.push("options={[");
  for (const option of optionsOf(state)) {
    attrs.push(`  ${optionLiteral(option)}`);
  }
  attrs.push("]}");
  attrs.push("value={value}");
  attrs.push("onChange={setValue}");
  attrs.push(
    ...h.props({
      fields: ICON_TOGGLE_GROUP_FIELDS.filter(
        (field: PlaygroundField) => !BUILDER_OWNED.has(field.id),
      ),
    }),
  );

  const lines: string[] = [
    'import { useState } from "react";',
    'import { IconToggleGroup } from "@cjlapao/ui-kit";',
    "",
    "export default function Demo() {",
    `  const [value, setValue] = useState(${JSON.stringify(valueOf(state))});`,
    "",
    "  return (",
  ];
  if (shapeOf(state) === "unnamed") {
    lines.push(
      "    // No label anywhere: every button is still named, through the fallback",
      "    // chain aria-label resolves — label, then tooltip, then the value.",
    );
  }
  lines.push(h.indent(h.element("IconToggleGroup", attrs, 0), 4));
  lines.push("  );", "}");
  return lines.join("\n");
}

/** Re-exported so the value type of a custom control stays honest. */
export type { PlaygroundValue, PlaygroundState, EmitHelpers };
