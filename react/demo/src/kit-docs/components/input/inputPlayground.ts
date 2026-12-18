import { createElement } from "react";
import type { TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundGroup,
} from "../../shared/playground/schema";
import { HueSwatches } from "../../shared/HueControl";
import {
  DEFAULT_PLACEHOLDER,
  DEFAULT_TEXT,
  GRADIENT_FROM_PLACEHOLDER,
  GRADIENT_TO_PLACEHOLDER,
  GLOW_OPTIONS,
  hasTrailingAction,
  isGradient,
  LEADING_ICON_OPTIONS,
  LINE_OPTIONS,
  MAX_LENGTH_OPTIONS,
  STATUS_OPTIONS,
  TRAILING_ICON_OPTIONS,
  TRAILING_LABEL_PLACEHOLDER,
  TYPE_OPTIONS,
  VARIANT_OPTIONS,
  actionWord,
} from "./inputFixture";

/**
 * Input’s controls.
 *
 * A field is native plumbing wearing one of six surfaces, so the controls are in the
 * order a reader meets them: what the field is and holds, what it looks like, what
 * sits at either end of it, and the classes handed to the two elements it draws. Each
 * entry is one control, one value, and one line of the printed source — a lever that
 * changes the stage and not the snippet (the `FieldRow` wrapper) says so by printing
 * its own markup instead.
 */

export const INPUT_GROUPS: PlaygroundGroup[] = [
  { id: "field", title: "The field", defaultOpen: true },
  { id: "surface", title: "The surface", defaultOpen: true },
  { id: "glyphs", title: "What sits at either end" },
  { id: "fit", title: "Fit and handed-down classes" },
];

/** The text field is uncontrolled, so a blank literal means “no attribute”. */
const printIfFilled = (
  name: string,
  value: unknown,
  h: PlaygroundCodeContext["h"],
): string | null => (value === "" ? null : `${name}=${h.lit(value)}`);

export const inputConfig: PlaygroundConfig = {
  groups: INPUT_GROUPS,
  fields: [
    // ── The field. ──────────────────────────────────────────────────────────
    {
      id: "defaultValue",
      label: "defaultValue — the text the field opens with",
      group: "field",
      kind: "text",
      prop: null,
      default: DEFAULT_TEXT,
      alwaysEmit: true,
      emit: (value, _state, h) => printIfFilled("defaultValue", value, h),
    },
    {
      id: "type",
      label: "type — what the browser treats the field as",
      group: "field",
      kind: "choice",
      prop: "type",
      default: "text",
      options: TYPE_OPTIONS,
    },
    {
      id: "placeholder",
      label: "placeholder — what an empty field hints",
      group: "field",
      kind: "text",
      prop: null,
      default: DEFAULT_PLACEHOLDER,
      alwaysEmit: true,
      emit: (value, _state, h) => printIfFilled("placeholder", value, h),
    },
    {
      id: "name",
      label: "name — the key the value is submitted under",
      group: "field",
      kind: "text",
      prop: "name",
      default: "",
      placeholder: "email",
    },
    {
      id: "maxLength",
      label: "maxLength — where the browser stops the reader",
      group: "field",
      kind: "choice",
      prop: "maxLength",
      default: "",
      options: MAX_LENGTH_OPTIONS,
      valueType: "number",
    },
    {
      id: "readOnly",
      label: "readOnly — readable, selectable, uneditable",
      group: "field",
      kind: "toggle",
      prop: "readOnly",
      default: false,
    },
    {
      id: "required",
      label: "required — the browser insists on a value",
      group: "field",
      kind: "toggle",
      prop: "required",
      default: false,
    },
    {
      id: "disabled",
      label: "disabled — off, and out of the tab order",
      group: "field",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "size",
      label: "size — the shared xs–xl rung",
      group: "field",
      kind: "choice",
      prop: "size",
      default: "md",
      options: [
        { value: "xs", label: "Xs" },
        { value: "sm", label: "Sm" },
        { value: "md", label: "Md" },
        { value: "lg", label: "Lg" },
        { value: "xl", label: "Xl" },
      ],
    },
    {
      id: "lines",
      label: "lines — reserve room for two lines of text",
      group: "field",
      kind: "choice",
      prop: "lines",
      default: "",
      options: LINE_OPTIONS,
      valueType: "number",
    },

    // ── The surface. ────────────────────────────────────────────────────────
    {
      id: "variant",
      label: "variant — which of the six surfaces",
      group: "surface",
      kind: "choice",
      prop: "variant",
      default: "flat",
      options: VARIANT_OPTIONS,
    },
    {
      id: "tone",
      label: "tone — the hue focus, icons and the glow follow",
      group: "surface",
      kind: "custom",
      prop: "tone",
      default: "blue",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.tone || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("tone", hue ?? ""),
          autoLabel: "Blue — the kit’s own default",
        }),
      emit: (value, _state, h) =>
        value === "" || value === "blue" ? null : `tone=${h.lit(value)}`,
    },
    {
      id: "fillTone",
      label: "fillTone — a hue for the fill alone",
      group: "surface",
      kind: "custom",
      prop: "fillTone",
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.fillTone || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("fillTone", hue ?? ""),
          autoLabel: "The variant’s own fill",
        }),
      emit: (value, _state, h) =>
        value === "" || value === "none" ? null : `fillTone=${h.lit(value)}`,
    },
    {
      id: "glowIntensity",
      label: "glowIntensity — how loud the emitter is at rest",
      group: "surface",
      kind: "choice",
      prop: "glowIntensity",
      default: "subtle",
      options: GLOW_OPTIONS,
      when: isGradient,
    },
    {
      id: "gradientFrom",
      label: "gradientFrom — the lobe on the left",
      group: "surface",
      kind: "text",
      prop: "gradientFrom",
      default: "",
      placeholder: GRADIENT_FROM_PLACEHOLDER,
      when: isGradient,
    },
    {
      id: "gradientTo",
      label: "gradientTo — the lobe on the right",
      group: "surface",
      kind: "text",
      prop: "gradientTo",
      default: "",
      placeholder: GRADIENT_TO_PLACEHOLDER,
      when: isGradient,
    },
    {
      id: "validationStatus",
      label: "validationStatus — the field’s own verdict",
      group: "surface",
      kind: "choice",
      prop: "validationStatus",
      default: "none",
      options: STATUS_OPTIONS,
    },

    // ── The glyphs. ─────────────────────────────────────────────────────────
    {
      id: "leadingIcon",
      label: "leadingIcon — a glyph before the text",
      group: "glyphs",
      kind: "choice",
      prop: "leadingIcon",
      default: "",
      options: LEADING_ICON_OPTIONS,
    },
    {
      id: "trailingIcon",
      label: "trailingIcon — a glyph after the text",
      group: "glyphs",
      kind: "choice",
      prop: "trailingIcon",
      default: "",
      options: TRAILING_ICON_OPTIONS,
    },
    {
      id: "trailingClickable",
      label: "onTrailingIconClick — make that glyph a button",
      group: "glyphs",
      kind: "toggle",
      prop: null,
      default: false,
      when: (state) => (state.trailingIcon ?? "") !== "",
      emit: (value, state) =>
        value === true ? `onTrailingIconClick={() => setLastAction("${actionWord(state)}")}` : null,
    },
    {
      id: "trailingIconLabel",
      label: "trailingIconLabel — the name that button is announced by",
      group: "glyphs",
      kind: "text",
      prop: "trailingIconLabel",
      default: "",
      placeholder: TRAILING_LABEL_PLACEHOLDER,
      when: hasTrailingAction,
    },

    // ── Fit. ────────────────────────────────────────────────────────────────
    {
      id: "unstyled",
      label: "unstyled — no surface at all, only the classes handed over",
      group: "fit",
      kind: "toggle",
      prop: "unstyled",
      default: false,
    },
    {
      id: "fullHeight",
      label: "fullHeight — stretch to the height the parent gives",
      group: "fit",
      kind: "toggle",
      prop: "fullHeight",
      default: false,
    },
    {
      id: "inFieldRow",
      label: "in a FieldRow — the row’s control band decides the width",
      group: "fit",
      kind: "toggle",
      prop: null,
      default: false,
      emit: () => null,
    },
    {
      id: "className",
      label: "className — added to the field box",
      group: "fit",
      kind: "text",
      prop: "className",
      default: "",
      placeholder: "max-w-sm",
    },
    {
      id: "inputClassName",
      label: "inputClassName — added to the inner input element",
      group: "fit",
      kind: "text",
      prop: "inputClassName",
      default: "",
      placeholder: "tabular-nums",
    },
    {
      id: "ariaLabel",
      label: "aria-label — the field’s name, when no label element carries it",
      group: "fit",
      kind: "text",
      prop: "aria-label",
      default: "",
      placeholder: "Email address",
    },
  ],
};

/**
 * The snippet is the uncontrolled form, which is what a field is for in a demo: the
 * page seeds the text, the browser keeps what the reader types, and the app only
 * listens. Every attribute the reader set prints as they set it — a guardrail, a hue
 * or a class the snippet leaves out is one the reader cannot copy.
 */
export const inputCode = ({ state, h }: PlaygroundCodeContext): string => {
  const inRow = state.inFieldRow === true;
  const imports = inRow
    ? 'import { FieldRow, Input } from "@cjlapao/ui-kit";'
    : 'import { Input } from "@cjlapao/ui-kit";';

  const tag = h.element(
    "Input",
    [...h.props(), "onChange={(event) => setTyped(event.target.value)}"],
    0,
  );

  const body = [
    "export default function Demo() {",
    '  const [typed, setTyped] = useState("");',
    '  const [lastAction, setLastAction] = useState("nothing yet");',
    "",
    "  return (",
    inRow
      ? [
          '    <FieldRow gap="md">',
          h.indent(tag, 4),
          "    </FieldRow>",
        ].join("\n")
      : h.indent(tag, 2),
    "  );",
    "}",
  ].join("\n");

  return `${imports}\nimport { useState } from "react";\n\n${body}\n`;
};
