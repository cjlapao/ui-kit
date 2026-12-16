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
  panelSpecularOptions,
  pillCornerOptions,
  pillVariantOptions,
} from "../../shared/options";
import {
  DESCRIPTION,
  FIELD_NAME,
  LEGEND,
  OPTIONS,
  PRESETS,
  PRESET_LABELS,
  isGlassy,
  isSingle,
  seedOf,
} from "./multiSelectPillsFixture";

/**
 * Multi Select Pills’ controls, in the order a reader meets the group: what can
 * be picked and how picking behaves, the words that name the group, the surface
 * each state wears, and the glass chrome the two see-through variants take.
 *
 * Every default here is the component’s own default, so the snippet at rest is
 * the smallest honest call: the field name, the options, the selection and its
 * handler. Where the stage opens with copy the component does not promise — the
 * legend and the helper line — that is said with `docDefault`, so the printed
 * line and the documented default never quietly disagree.
 */

export const PILLS_GROUPS: PlaygroundGroup[] = [
  { id: "selection", title: "What can be picked", defaultOpen: true },
  { id: "group", title: "The group and its words", defaultOpen: true },
  { id: "views", title: "Which view it draws", defaultOpen: true },
  { id: "pill", title: "The pill each state wears" },
  { id: "glass", title: "The glass pair" },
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

/**
 * The theme engine’s ladder, spelled out. Not a pills-private list — the same
 * three rungs every component with views answers to, and each label says what
 * that rung does to *this* row rather than restating the word.
 */
const FORMAT_OPTIONS: PlaygroundOption[] = [
  {
    value: "desktop",
    label: "Desktop — the wrapping row as it has always been, pills sized by `size`",
  },
  {
    value: "tablet",
    label: "Tablet — the same row, every pill on the pointer’s 40px floor",
  },
  {
    value: "mobile",
    label: "Mobile — the same row, every pill on the thumb’s 44px floor",
  },
];

const MODE_OPTIONS: PlaygroundOption[] = [
  { label: "Many — checkboxes", value: "multiple" },
  { label: "One — radios", value: "single" },
];

/** Pill owns these three, so the playground has to be able to pass nothing. */
const withAuto = (list: PlaygroundOption[]): PlaygroundOption[] => [
  { label: "Auto — Pill’s own rule", value: "" },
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
  /* ── What can be picked ───────────────────────────────────────────────── */
  {
    id: "preset",
    label: "value — which pills start out picked",
    group: "selection",
    kind: "choice",
    options: PRESET_OPTIONS,
    default: "some",
    // The stage holds the array, so the printed `value` is the stage's own
    // `useState`; the control only decides what it is seeded with.
    prop: null,
  },
  {
    id: "selectionMode",
    label: "selectionMode — many pills, or exactly one",
    group: "selection",
    kind: "choice",
    options: MODE_OPTIONS,
    default: "multiple",
    prop: "selectionMode",
  },
  {
    id: "allowDeselect",
    label: "allowDeselect — whether clicking the picked pill clears it",
    group: "selection",
    kind: "toggle",
    default: true,
    prop: "allowDeselect",
    when: (state: PlaygroundState) => isSingle(state),
  },
  {
    id: "checkmark",
    label: "checkmark — put a tick on the picked pill",
    group: "selection",
    kind: "toggle",
    default: false,
    prop: "checkmark",
  },

  /* ── The group and its words ──────────────────────────────────────────── */
  {
    id: "fieldName",
    label: "name — what the hidden inputs are called at submit",
    group: "group",
    kind: "text",
    default: FIELD_NAME,
    prop: "name",
  },
  {
    id: "legend",
    label: "legend — the word above the pills",
    group: "group",
    kind: "text",
    default: LEGEND,
    docDefault: "",
    prop: "legend",
  },
  {
    id: "description",
    label: "description — the line under it",
    group: "group",
    kind: "text",
    default: DESCRIPTION,
    docDefault: "",
    prop: "description",
  },
  {
    id: "disabled",
    label: "disabled — take the whole group out of the form",
    group: "group",
    kind: "toggle",
    default: false,
    prop: "disabled",
  },
  {
    id: "gap",
    label: "gap — the space between pills, on the shared scale",
    group: "group",
    kind: "choice",
    options: fixed(controlSizeOptions),
    default: "sm",
    prop: "gap",
  },
  {
    id: "host",
    label: "host — what the demo puts the group inside",
    group: "group",
    kind: "choice",
    options: HOST_OPTIONS,
    default: "none",
    // Not a component prop: the stage's own card, whose surface the group reads.
    prop: null,
  },

  /* ── The pill each state wears ────────────────────────────────────────── */
  {
    id: "variant",
    label: "variant — the surface of a picked pill",
    group: "pill",
    kind: "choice",
    options: fixed(pillVariantOptions),
    default: "solid",
    prop: "variant",
  },
  {
    id: "unselectedVariant",
    label: "unselectedVariant — the surface of an unpicked one",
    group: "pill",
    kind: "choice",
    options: fixed(pillVariantOptions),
    default: "outline",
    prop: "unselectedVariant",
  },
  {
    id: "tone",
    label: "tone — the hue both states are painted in",
    group: "pill",
    kind: "custom",
    default: "blue",
    prop: "tone",
    render: hueControl("tone", "Auto — the blue every other control calls it"),
    emit: hueEmit("tone", "blue"),
  },
  {
    id: "size",
    label: "size — the shared control scale, pills and gaps alike",
    group: "pill",
    kind: "choice",
    options: fixed(controlSizeOptions),
    default: "md",
    prop: "size",
  },
  {
    id: "corner",
    label: "corner — the pill corner scale, not the card one",
    group: "pill",
    kind: "choice",
    options: fixed(pillCornerOptions),
    default: "full",
    prop: "corner",
  },

  /* ── The view ─────────────────────────────────────────────────────────── */
  {
    id: "format",
    label:
      "format — the rung the row dresses itself for, thumb-sized from here down",
    group: "views",
    kind: "choice",
    prop: "format",
    docDefault: "desktop",
    default: "desktop",
    options: FORMAT_OPTIONS,
  },

  /* ── The glass pair ───────────────────────────────────────────────────── */
  {
    id: "glassOpacity",
    label: "glassOpacity — how sheer a glass pill is",
    group: "glass",
    kind: "choice",
    options: withAuto(fixed(glassOpacityOptions)),
    default: "",
    prop: "glassOpacity",
    when: (state: PlaygroundState) => isGlassy(state),
  },
  {
    id: "vibrancy",
    label: "vibrancy — how much a glass pill saturates",
    group: "glass",
    kind: "choice",
    options: withAuto(fixed(glassVibrancyOptions)),
    default: "",
    prop: "vibrancy",
    when: (state: PlaygroundState) => isGlassy(state),
  },
  {
    id: "specularMode",
    label: "specularMode — the sheen across a glass pill",
    group: "glass",
    kind: "choice",
    options: withAuto(fixed(panelSpecularOptions)),
    default: "",
    prop: "specularMode",
    when: (state: PlaygroundState) => isGlassy(state),
  },
];

export const multiSelectPillsConfig: PlaygroundConfig = {
  groups: PILLS_GROUPS,
  fields: FIELDS,
};

/** The options the stage draws, printed as the reader would write them. */
const optionsLiteral = (): string =>
  `const OPTIONS: MultiSelectPillOption[] = ${JSON.stringify(OPTIONS, null, 2)};`;

export function multiSelectPillsCode({
  state,
  h,
}: PlaygroundCodeContext): string {
  const attributes: string[] = h.props({ fields: FIELDS });
  const lines: string[] = [
    'import { useState } from "react";',
    'import { MultiSelectPills, type MultiSelectPillOption } from "@cjlapao/ui-kit";',
    "",
    optionsLiteral(),
    "",
    "export default function Demo() {",
    `  const [selected, setSelected] = useState<string[]>(${JSON.stringify(
      seedForCode(state),
    )});`,
    "",
    "  return (",
  ];

  const tag = h.element(
    "MultiSelectPills",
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

/* The value the stage holds itself, printed rather than controlled — the same
 * read the preview takes, so the seed in the snippet is the selection on screen.
 */
const seedForCode = (state: PlaygroundState): string[] => seedOf(state);

const nameForCode = (state: PlaygroundState): string => {
  const name = typeof state.fieldName === "string" ? state.fieldName : "";
  return name || FIELD_NAME;
};
