import { createElement } from "react";
import type { MultiToggleOption, SurfaceTone, TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { HueSwatches } from "../../shared/HueControl";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import {
  controlSizeOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  inputVariantOptions,
  keyValueVariantOptions,
  panelCornerOptions,
  panelPaddingOptions,
  panelSpecularOptions,
} from "../../shared/options";
import {
  HELP,
  HINT,
  LABEL,
  countOf,
  isGlass,
  rowsOf,
} from "./keyValueArrayFieldFixture";

/**
 * KeyValueArrayField’s controls, in the order a reader meets the component: the
 * rows themselves and what caps them, the words the field speaks, the card the
 * rows sit in, and the two inputs each row is built from.
 *
 * Every default here is the component’s own default, so the snippet at rest is
 * the smallest call that still says what the stage shows: the array, the
 * handler, and the label the group is named by.
 */

export const KEY_VALUE_ARRAY_FIELD_GROUPS: PlaygroundGroup[] = [
  { id: "rows", title: "The rows and their cap", defaultOpen: true },
  { id: "words", title: "The words the field speaks", defaultOpen: true },
  { id: "card", title: "The card around it" },
  { id: "inputs", title: "The two inputs" },
];

/** The shared lists are typed loosely enough to hold a disabled entry; the
    schema wants both members, so pin them here rather than at every call. */
const fixed = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    label: String(option.label),
    value: option.value ?? "",
  }));

const ROW_COUNT_OPTIONS: PlaygroundOption[] = [
  { label: "No rows", value: "0" },
  { label: "One row", value: "1" },
  { label: "Two rows", value: "2" },
  { label: "Four rows", value: "4" },
];

const SPECULAR_OPTIONS: PlaygroundOption[] = [
  { label: "The card decides", value: "" },
  ...fixed(panelSpecularOptions),
];

const hueOf = (value: PlaygroundValue | undefined): TrueColor | undefined =>
  typeof value === "string" && value !== "" ? (value as TrueColor) : undefined;

/** A hue prop the component treats as absent when it is empty. */
const hueEmit = (name: string) => (value: PlaygroundValue): string | null =>
  typeof value === "string" && value !== "" ? `${name}="${value}"` : null;

const FIELDS: PlaygroundField[] = [
  /* ── The rows ─────────────────────────────────────────────────────────── */
  {
    id: "rows",
    label: "rows — how many pairs the field opens with",
    group: "rows",
    kind: "choice",
    prop: null,
    default: "4",
    options: ROW_COUNT_OPTIONS,
  },
  {
    id: "duplicate",
    label: "duplicate a key — the last row repeats the first one’s",
    group: "rows",
    kind: "toggle",
    prop: null,
    default: false,
    when: (state: PlaygroundState) => countOf(state) >= 2,
  },
  {
    id: "maxRows",
    label: "maxRows — the most rows allowed; 0 leaves it uncapped",
    group: "rows",
    kind: "number",
    prop: "maxRows",
    default: 0,
    min: 0,
    max: 8,
    step: 1,
  },
  {
    id: "flag",
    label: "flagDuplicateKeys — mark the rows whose key repeats an earlier one",
    group: "rows",
    kind: "toggle",
    prop: "flagDuplicateKeys",
    default: true,
  },
  {
    id: "disabled",
    label: "disabled — the inputs, both buttons, and everything added later",
    group: "rows",
    kind: "toggle",
    prop: "disabled",
    default: false,
  },
  {
    id: "visible",
    label: "isVisible — false returns nothing at all, not an empty box",
    group: "rows",
    kind: "toggle",
    prop: "isVisible",
    default: true,
  },

  /* ── The words ────────────────────────────────────────────────────────── */
  {
    id: "label",
    label: "label — the words the whole group is named by",
    group: "words",
    kind: "text",
    prop: "label",
    default: LABEL,
    docDefault: LABEL,
    alwaysEmit: true,
  },
  {
    id: "hint",
    label: "hint — one quiet line under the label",
    group: "words",
    kind: "text",
    prop: "hint",
    default: HINT,
    docDefault: "",
  },
  {
    id: "help",
    label: "help — the collapsible explainer under the label",
    group: "words",
    kind: "text",
    prop: "help",
    default: HELP,
    docDefault: "",
    multiline: true,
  },
  {
    id: "error",
    label: "error — the field-level message, read out as an alert",
    group: "words",
    kind: "text",
    prop: "error",
    default: "",
    docDefault: "",
  },
  {
    id: "keyLabel",
    label: "keyLabel — the key column’s heading, prompt and row names",
    group: "words",
    kind: "text",
    prop: "keyLabel",
    default: "",
    docDefault: "",
  },
  {
    id: "valueLabel",
    label: "valueLabel — the value column’s heading and prompt",
    group: "words",
    kind: "text",
    prop: "valueLabel",
    default: "",
    docDefault: "",
  },
  {
    id: "addLabel",
    label: "addLabel — the add button’s words",
    group: "words",
    kind: "text",
    prop: "addLabel",
    default: "",
    docDefault: "",
  },
  {
    id: "emptyState",
    label: "emptyState — what the dashed box says when there are no rows",
    group: "words",
    kind: "text",
    prop: "emptyState",
    default: "",
    docDefault: "",
  },

  /* ── The card ─────────────────────────────────────────────────────────── */
  {
    id: "variant",
    label: "variant — the surface the rows sit in; plain skips the card",
    group: "card",
    kind: "choice",
    prop: "variant",
    default: "outlined",
    options: fixed(keyValueVariantOptions),
  },
  {
    id: "tone",
    label: "tone — the card’s tint, and the accent its furniture follows",
    group: "card",
    kind: "custom",
    prop: "tone",
    default: "none",
    render: ({ state, set }) =>
      createElement(SurfaceToneSwatches, {
        value: (state.tone || "none") as SurfaceTone,
        onSelect: (value) => set("tone", value),
      }),
    emit: (value) =>
      typeof value === "string" && value !== "" && value !== "none"
        ? `tone="${value}"`
        : null,
  },
  {
    id: "corner",
    label: "corner — the card’s radius; auto follows the theme",
    group: "card",
    kind: "choice",
    prop: "corner",
    default: "auto",
    options: fixed(panelCornerOptions),
  },
  {
    id: "padding",
    label: "padding — the space the card keeps inside itself",
    group: "card",
    kind: "choice",
    prop: "padding",
    default: "sm",
    options: fixed(panelPaddingOptions),
  },
  {
    id: "raised",
    label: "raisedSurface — lift the card off a surface of the same tint",
    group: "card",
    kind: "toggle",
    prop: "raisedSurface",
    default: false,
  },
  {
    id: "glassOpacity",
    label: "glassOpacity — how see-through a glass card is",
    group: "card",
    kind: "choice",
    prop: "glassOpacity",
    default: "frosted",
    options: fixed(glassOpacityOptions),
    when: (state: PlaygroundState) => isGlass(state),
  },
  {
    id: "vibrancy",
    label: "vibrancy — how much a glass card saturates what is behind it",
    group: "card",
    kind: "choice",
    prop: "vibrancy",
    default: "medium",
    options: fixed(glassVibrancyOptions),
    when: (state: PlaygroundState) => isGlass(state),
  },
  {
    id: "specularMode",
    label: "specularMode — the sheen a glass card paints along its edge",
    group: "card",
    kind: "choice",
    prop: "specularMode",
    default: "",
    options: SPECULAR_OPTIONS,
    when: (state: PlaygroundState) => isGlass(state),
  },

  /* ── The two inputs ───────────────────────────────────────────────────── */
  {
    id: "inputVariant",
    label: "inputVariant — the two inputs’ own surface",
    group: "inputs",
    kind: "choice",
    prop: "inputVariant",
    default: "auto",
    options: [
      { label: "Auto — the card’s surface, resolved", value: "auto" },
      ...fixed(inputVariantOptions),
    ],
  },
  {
    id: "inputTone",
    label: "inputTone — a hue for the inputs alone",
    group: "inputs",
    kind: "custom",
    prop: "inputTone",
    default: "",
    render: ({ state, set }) =>
      createElement(HueSwatches, {
        value: hueOf(state.inputTone),
        onSelect: (hue) => set("inputTone", hue ?? ""),
        autoLabel: "The card’s accent",
      }),
    emit: hueEmit("inputTone"),
  },
  {
    id: "fillTone",
    label: "inputFillTone — a hue for the inputs’ fill only",
    group: "inputs",
    kind: "custom",
    prop: "inputFillTone",
    default: "",
    render: ({ state, set }) =>
      createElement(HueSwatches, {
        value: hueOf(state.fillTone),
        onSelect: (hue) => set("fillTone", hue ?? ""),
        autoLabel: "The variant’s own fill",
      }),
    emit: hueEmit("inputFillTone"),
  },
  {
    id: "size",
    label: "size — the shared control scale, inputs and both buttons",
    group: "inputs",
    kind: "choice",
    prop: "size",
    default: "sm",
    options: fixed(controlSizeOptions),
  },
];

export const keyValueArrayFieldConfig: PlaygroundConfig = {
  groups: KEY_VALUE_ARRAY_FIELD_GROUPS,
  fields: FIELDS,
};

/** The snippet: the array the stage is holding, and the smallest honest call. */
export const keyValueArrayFieldCode = ({
  state,
  h,
}: PlaygroundCodeContext): string => {
  const attributes = [
    "value={pairs}",
    "onChange={setPairs}",
    ...h.props({ set: "props" }),
  ];
  return [
    'import { useState } from "react";',
    'import { KeyValueArrayField, type KeyValuePair } from "@cjlapao/ui-kit";',
    "",
    "// The rows the field opens with. Every edit hands the whole array back.",
    `const ENTRIES: KeyValuePair[] = ${h.lit(rowsOf(state))};`,
    "",
    "export default function Demo() {",
    "  const [pairs, setPairs] = useState<KeyValuePair[]>(ENTRIES);",
    "",
    "  return (",
    h.indent(h.element("KeyValueArrayField", attributes, 0), 2),
    "  );",
    "}",
  ].join("\n");
};
