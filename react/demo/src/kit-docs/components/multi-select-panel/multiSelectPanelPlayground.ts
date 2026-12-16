import { createElement } from "react";
import type { MultiToggleOption, TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundControlContext,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { HueSwatches } from "../../shared/HueControl";
import {
  controlSizeOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  inputVariantOptions,
  multiSelectPanelLabelAlignOptions,
  panelCornerOptions,
  panelPaddingOptions,
  panelSpecularOptions,
  pillVariantOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import {
  DEFAULT_PRESET,
  FIELD_NAME,
  GROUP_DESCRIPTION,
  GROUP_LABEL,
  OPTIONS,
  PRESETS,
  PRESET_LABELS,
  isGlassy,
  isSingle,
  seedOf,
} from "./multiSelectPanelFixture";

/**
 * Multi Select Panel’s controls, in the order a reader meets the group: what can
 * be picked and how picking behaves, the words that name the grid, the surface
 * every card wears, the hues a card may keep to itself, the label pills, and the
 * glass chrome the see-through variants take.
 *
 * Every default is the component’s own, so the snippet at rest is the smallest
 * honest call: the field name, the options, the selection and its handler. The
 * heading and the helper line are copy the stage brings, not defaults the props
 * promise, and `docDefault` says so rather than printing a line the component
 * would not have had.
 */

export const PANEL_GROUPS: PlaygroundGroup[] = [
  { id: "cards", title: "What can be picked", defaultOpen: true },
  { id: "words", title: "The group and its words", defaultOpen: true },
  { id: "views", title: "Which view it draws", defaultOpen: true },
  { id: "surface", title: "The card every state wears" },
  { id: "hues", title: "The hues a card may keep to itself" },
  { id: "labels", title: "The pills on the title row" },
  { id: "glass", title: "The glass trio" },
];

/** The shared lists carry a looser option type than the schema wants. */
const fixed = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    label: String(option.label),
    value: option.value ?? "",
  }));

const PRESET_OPTIONS: PlaygroundOption[] = Object.keys(PRESETS).map((key) => ({
  label: PRESET_LABELS[key] ?? key,
  value: key,
}));

const MODE_OPTIONS: PlaygroundOption[] = [
  { label: "Many — checkboxes", value: "multiple" },
  { label: "One — radios", value: "single" },
];

/**
 * The theme engine’s ladder, spelled out. Not a panel-private list — the same
 * three rungs every component with views answers to, and each label says what
 * that rung does to *this* group rather than restating the word.
 */
const FORMAT_OPTIONS = fixed([
  {
    value: "desktop",
    label: "Desktop — the grid as it has always been, cards sized by `size`",
  },
  {
    value: "tablet",
    label: "Tablet — the same grid, every card on the pointer’s 40px floor",
  },
  {
    value: "mobile",
    label: "Mobile — one card per row, every card on the thumb’s 44px floor",
  },
]);

const COLUMN_OPTIONS: PlaygroundOption[] = [
  {
    label: "Let the rung answer — two tracks, or one where a thumb lives",
    value: "",
  },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({
    label: `${n} ${n === 1 ? "track" : "tracks"}`,
    value: String(n),
  })),
];

/** Panel and Checkbox own these, so the playground has to be able to pass nothing. */
const withAuto = (list: PlaygroundOption[], owner: string): PlaygroundOption[] => [
  { label: `Auto — ${owner}`, value: "" },
  ...list,
];

const HOST_OPTIONS: PlaygroundOption[] = [
  { label: "Nothing — on the page", value: "none" },
  { label: "A glass card", value: "glass" },
];

/** A hue the component treats as absent; empty is a decision, not a gap. */
const hueEmit = (name: string, fallback?: string) =>
  (value: PlaygroundValue): string | null => {
    const hue = typeof value === "string" ? value : "";
    if (!hue) return null;
    if (fallback !== undefined && hue === fallback) return null;
    return `${name}="${hue}"`;
  };

const hueControl =
  (id: string, autoLabel: string) =>
  ({ state, set }: PlaygroundControlContext) =>
    createElement(HueSwatches, {
      value: ((state[id] as string) || undefined) as TrueColor | undefined,
      onSelect: (next: string | undefined) => set(id, next ?? ""),
      autoLabel,
    });

const FIELDS: PlaygroundField[] = [
  /* ── What can be picked ─────────────────────────────────────────────────── */
  {
    id: "preset",
    label: "value — which cards start out picked",
    group: "cards",
    kind: "choice",
    options: PRESET_OPTIONS,
    default: DEFAULT_PRESET,
    // The stage holds the array, so the printed `value` is its own `useState`;
    // the control only decides what it is seeded with.
    prop: null,
  },
  {
    id: "selectionMode",
    label: "selectionMode — many cards, or exactly one",
    group: "cards",
    kind: "choice",
    options: MODE_OPTIONS,
    default: "multiple",
    prop: "selectionMode",
  },
  {
    id: "allowDeselect",
    label: "allowDeselect — whether clicking the picked card clears it",
    group: "cards",
    kind: "toggle",
    default: true,
    prop: "allowDeselect",
    when: (state: PlaygroundState) => isSingle(state),
  },
  {
    id: "disabled",
    label: "disabled — take the whole group out of the form",
    group: "cards",
    kind: "toggle",
    default: false,
    prop: "disabled",
  },

  /* ── The group and its words ────────────────────────────────────────────── */
  {
    id: "fieldName",
    label: "name — what the cards post under at submit",
    group: "words",
    kind: "text",
    default: FIELD_NAME,
    prop: "name",
  },
  {
    id: "label",
    label: "label — the heading above the grid",
    group: "words",
    kind: "text",
    default: GROUP_LABEL,
    docDefault: "",
    prop: "label",
  },
  {
    id: "description",
    label: "description — the helper under the heading",
    group: "words",
    kind: "text",
    default: GROUP_DESCRIPTION,
    docDefault: "",
    prop: "description",
  },
  {
    id: "columns",
    label: "columns — tracks in the grid, one to six",
    group: "words",
    kind: "choice",
    options: COLUMN_OPTIONS,
    default: "",
    valueType: "number",
    prop: "columns",
  },
  {
    id: "gap",
    label: "gap — the space between cards, on the shared scale",
    group: "words",
    kind: "choice",
    options: fixed(controlSizeOptions),
    default: "md",
    prop: "gap",
  },
  {
    id: "size",
    label: "size — the type, the icon and the box together",
    group: "words",
    kind: "choice",
    options: fixed(controlSizeOptions),
    default: "md",
    prop: "size",
  },

  // ── The view. ─────────────────────────────────────────────────────────────
  {
    id: "format",
    label:
      "format — the rung the grid dresses itself for, thumb-sized from here down",
    group: "views",
    kind: "choice",
    prop: "format",
    docDefault: "desktop",
    default: "desktop",
    options: FORMAT_OPTIONS,
  },

  {
    id: "host",
    label: "host — what the demo puts the grid inside",
    group: "words",
    kind: "choice",
    options: HOST_OPTIONS,
    default: "none",
    // Not a component prop: the stage's own card, whose surface the grid reads.
    prop: null,
  },

  /* ── The card every state wears ─────────────────────────────────────────── */
  {
    id: "variant",
    label: "variant — the surface every card wears",
    group: "surface",
    kind: "choice",
    options: fixed(surfaceVariantOptions),
    default: "elevated",
    prop: "variant",
  },
  {
    id: "tone",
    label: "tone — the hue of the card, its rim and its box",
    group: "surface",
    kind: "custom",
    default: "blue",
    prop: "tone",
    render: hueControl("tone", "Auto — the blue a card wears anyway"),
    emit: hueEmit("tone", "blue"),
  },
  {
    id: "corner",
    label: "corner — the card corner scale, not the pill one",
    group: "surface",
    kind: "choice",
    options: fixed(panelCornerOptions),
    default: "rounded-sm",
    prop: "corner",
  },
  {
    id: "padding",
    label: "padding — the space inside each card",
    group: "surface",
    kind: "choice",
    options: fixed(panelPaddingOptions),
    default: "sm",
    prop: "padding",
  },
  {
    id: "raisedSurface",
    label: "raisedSurface — force the nested-panel depth step",
    group: "surface",
    kind: "toggle",
    default: false,
    prop: "raisedSurface",
  },
  {
    id: "pulse",
    label: "pulse — keep the attention glow on every card",
    group: "surface",
    kind: "toggle",
    default: false,
    prop: "pulse",
  },
  {
    id: "checkboxVariant",
    label: "checkboxVariant — the textbox surface the box wears",
    group: "surface",
    kind: "choice",
    options: fixed(inputVariantOptions),
    default: "flat",
    prop: "checkboxVariant",
  },

  /* ── The hues a card may keep to itself ─────────────────────────────────── */
  {
    id: "checkboxTone",
    label: "checkboxTone — a hue for the box alone",
    group: "hues",
    kind: "custom",
    default: "",
    prop: "checkboxTone",
    render: hueControl("checkboxTone", "Auto — the box wears the card’s hue"),
    emit: hueEmit("checkboxTone"),
  },
  {
    id: "activeTone",
    label: "activeTone — the hue the selected state wears",
    group: "hues",
    kind: "custom",
    default: "",
    prop: "activeTone",
    render: hueControl("activeTone", "Auto — the selection wears the card’s hue"),
    emit: hueEmit("activeTone"),
  },
  {
    id: "pulseTone",
    label: "pulseTone — the hue the glow wears",
    group: "hues",
    kind: "custom",
    default: "",
    prop: "pulseTone",
    render: hueControl("pulseTone", "Auto — the glow follows the selection"),
    emit: hueEmit("pulseTone"),
  },
  {
    id: "hoverColor",
    label: "hoverColor — the hue a card wears under the pointer",
    group: "hues",
    kind: "custom",
    default: "",
    prop: "hoverColor",
    render: hueControl("hoverColor", "Auto — the picked card hovers in its own state"),
    emit: hueEmit("hoverColor"),
  },

  /* ── The pills on the title row ─────────────────────────────────────────── */
  {
    id: "labelAlign",
    label: "labelAlign — which end of the row the pills sit on",
    group: "labels",
    kind: "choice",
    options: fixed(multiSelectPanelLabelAlignOptions),
    default: "left",
    prop: "labelAlign",
  },
  {
    id: "labelVariant",
    label: "labelVariant — the surface of the label pills",
    group: "labels",
    kind: "choice",
    options: fixed(pillVariantOptions),
    default: "outline",
    prop: "labelVariant",
  },
  {
    id: "labelTone",
    label: "labelTone — the hue of the label pills",
    group: "labels",
    kind: "custom",
    default: "",
    prop: "labelTone",
    render: hueControl("labelTone", "Auto — the pills wear the card’s hue"),
    emit: hueEmit("labelTone"),
  },

  /* ── The glass trio ─────────────────────────────────────────────────────── */
  {
    id: "glassOpacity",
    label: "glassOpacity — how sheer a glass card is",
    group: "glass",
    kind: "choice",
    options: withAuto(fixed(glassOpacityOptions), "Panel decides"),
    default: "",
    prop: "glassOpacity",
    when: (state: PlaygroundState) => isGlassy(state),
  },
  {
    id: "vibrancy",
    label: "vibrancy — how much a glass card saturates",
    group: "glass",
    kind: "choice",
    options: withAuto(fixed(glassVibrancyOptions), "Panel decides"),
    default: "",
    prop: "vibrancy",
    when: (state: PlaygroundState) => isGlassy(state),
  },
  {
    id: "specularMode",
    label: "specularMode — the sheen across a glass card",
    group: "glass",
    kind: "choice",
    options: withAuto(fixed(panelSpecularOptions), "Panel decides"),
    default: "",
    prop: "specularMode",
    when: (state: PlaygroundState) => isGlassy(state),
  },
];

export const multiSelectPanelConfig: PlaygroundConfig = {
  groups: PANEL_GROUPS,
  fields: FIELDS,
};

/** The options the stage draws, printed as the reader would write them. */
const optionsLiteral = (): string =>
  `const OPTIONS: MultiSelectPanelOption[] = ${JSON.stringify(OPTIONS, null, 2)};`;

export function multiSelectPanelCode({
  state,
  h,
}: PlaygroundCodeContext): string {
  const attributes: string[] = h.props({ fields: FIELDS });
  const lines: string[] = [
    'import { useState } from "react";',
    'import { MultiSelectPanel, type MultiSelectPanelOption } from "@cjlapao/ui-kit";',
    "",
    optionsLiteral(),
    "",
    "export default function Demo() {",
    `  const [selected, setSelected] = useState<string[]>(${JSON.stringify(
      seedOf(state),
    )});`,
    "",
    "  return (",
  ];

  const tag = h.element(
    "MultiSelectPanel",
    [
      `name="${nameForCode(state)}"`,
      "options={OPTIONS}",
      "value={selected}",
      "onChange={setSelected}",
      ...attributes,
    ],
    0,
  );
  lines.push(h.indent(tag, 4));
  lines.push("  );", "}");
  return lines.join("\n");
}

const nameForCode = (state: PlaygroundState): string => {
  const name = typeof state.fieldName === "string" ? state.fieldName : "";
  return name.trim() === "" ? FIELD_NAME : name;
};
