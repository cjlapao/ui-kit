import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { TrueColor } from "@cjlapao/ui-kit";
import { controlSizeOptions } from "../../shared/options";
import {
  DEFAULT_PRESET,
  ONE,
  PRESET_LABELS,
  REGIONS,
  isControlled,
  isMultiple,
  seedsEmptyValue,
  selectedOf,
} from "./selectFixture";

/**
 * One description of every option this component has: it builds the controls
 * column, decides what the preview shows and prints the source in the Code view.
 * A control whose label names a prop moves exactly that prop and nothing else —
 * `selectSnippet.test.ts` is what holds each of them to that promise.
 *
 * `name`, `placeholder` and `aria-label` are printed even at their starting
 * values, because a select is the one field whose specimen is meaningless without
 * all three: an unnamed, unlabelled dropdown with a value already in it teaches a
 * reader nothing about the component or about a form.
 */

const fixed = <T extends string>(values: readonly { label: string; value: T }[]) =>
  values.map((option) => ({ label: option.label, value: option.value as string }));

const PRESET_OPTIONS = Object.entries(PRESET_LABELS).map(([value, label]) => ({
  value,
  label,
}));

/** The six field surfaces, named for what they do rather than what they are called. */
const VARIANT_OPTIONS = [
  { value: "flat", label: "Flat — a bordered box on the page" },
  { value: "elevated", label: "Elevated — the same box with a shadow" },
  { value: "ghost", label: "Ghost — a wash, no border at rest" },
  { value: "underline", label: "Underline — a rule, no box at all" },
  { value: "glass", label: "Glass — a sheer, blurred substrate" },
  { value: "gradient", label: "Gradient — a box with a glowing emitter" },
];

/** The corner tokens, each labelled with the radius it really produces. */
const CORNER_OPTIONS = [
  { value: "auto", label: "auto — the theme’s control corner" },
  { value: "none", label: "none — square, 0" },
  { value: "rounded", label: "rounded — 0.125rem" },
  { value: "rounded-sm", label: "rounded-sm — 0.5rem" },
  { value: "rounded-md", label: "rounded-md — 1rem" },
  { value: "rounded-lg", label: "rounded-lg — 1.5rem" },
  { value: "rounded-xl", label: "rounded-xl — 2rem" },
];

const STATUS_OPTIONS = [
  { value: "none", label: "No status" },
  { value: "error", label: "Error — a rose border and ring" },
  { value: "success", label: "Success — an emerald border and ring" },
];

const GLOW_OPTIONS = [
  { value: "subtle", label: "Subtle" },
  { value: "soft", label: "Soft" },
  { value: "medium", label: "Medium" },
  { value: "strong", label: "Strong" },
];

/** Names that exist in the kit’s registry, so the specimen can draw them. */
const LEADING_ICON_OPTIONS = [
  { value: "", label: "No leading icon" },
  { value: "Globe", label: "Globe" },
  { value: "Search", label: "Search" },
  { value: "Calendar", label: "Calendar" },
  { value: "Send", label: "Send" },
];

const LINES_OPTIONS = [
  { value: "", label: "One line" },
  { value: "2", label: "Two lines — a floor, not a textarea" },
];

export const showsGlow = (state: PlaygroundState): boolean =>
  String(state.variant ?? "flat") === "gradient" && state.unstyled !== true;

export const selectConfig: PlaygroundConfig = {
  groups: [
    {
      id: "field",
      title: "What the list holds, and what a submit carries",
      defaultOpen: true,
    },
    { id: "surface", title: "What the box wears", defaultOpen: true },
    { id: "chrome", title: "What sits at either end" },
    { id: "state", title: "Whether the field answers" },
    { id: "words", title: "What a reader is told" },
  ],
  fields: [
    // ── The value. ──────────────────────────────────────────────────────────
    {
      id: "preset",
      label: "what the page holds on load",
      group: "field",
      kind: "choice",
      prop: null,
      default: DEFAULT_PRESET,
      options: PRESET_OPTIONS,
    },
    {
      id: "name",
      label: "name — what a submit calls this field",
      group: "field",
      kind: "text",
      prop: "name",
      default: "region",
      placeholder: "region",
      alwaysEmit: true,
      emit: (value, _state, h) =>
        value === "" ? null : `name=${h.lit(value)}`,
    },
    {
      id: "multiple",
      label: "multiple — a list of rows instead of a popup",
      group: "field",
      kind: "toggle",
      prop: "multiple",
      default: false,
    },
    {
      id: "placeholder",
      label: "placeholder — what shows before anything is chosen",
      group: "field",
      kind: "text",
      prop: "placeholder",
      default: "Choose a region",
      placeholder: "Choose a region",
      alwaysEmit: true,
      emit: (value, _state, h) =>
        value === "" ? null : `placeholder=${h.lit(value)}`,
    },

    // ── The surface. ────────────────────────────────────────────────────────
    {
      id: "variant",
      label: "variant — the surface the box wears",
      group: "surface",
      kind: "choice",
      prop: "variant",
      default: "flat",
      options: VARIANT_OPTIONS,
    },
    {
      id: "size",
      label: "size — the shared control scale",
      group: "surface",
      kind: "choice",
      prop: "size",
      default: "md",
      options: fixed(controlSizeOptions),
    },
    {
      id: "tone",
      label: "tone — the hue that answers on focus",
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
      id: "corner",
      label: "corner — the radius of the box",
      group: "surface",
      kind: "choice",
      prop: "corner",
      default: "auto",
      options: CORNER_OPTIONS,
    },
    {
      id: "glowIntensity",
      label: "glowIntensity — how loud the emitter is at rest",
      group: "surface",
      kind: "choice",
      prop: "glowIntensity",
      default: "subtle",
      options: GLOW_OPTIONS,
      when: showsGlow,
    },
    {
      id: "gradientFrom",
      label: "gradientFrom — the lobe on the left",
      group: "surface",
      kind: "text",
      prop: "gradientFrom",
      default: "",
      placeholder: "var(--color-blue-600)",
      when: showsGlow,
    },
    {
      id: "gradientTo",
      label: "gradientTo — the lobe on the right",
      group: "surface",
      kind: "text",
      prop: "gradientTo",
      default: "",
      placeholder: "var(--color-blue-400)",
      when: showsGlow,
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

    // ── The two ends of the box. ────────────────────────────────────────────
    {
      id: "leadingIcon",
      label: "leadingIcon — a glyph before the value",
      group: "chrome",
      kind: "choice",
      prop: "leadingIcon",
      default: "",
      options: LEADING_ICON_OPTIONS,
    },
    {
      id: "hideCaret",
      label: "hideCaret — drop the kit’s caret",
      group: "chrome",
      kind: "toggle",
      prop: "hideCaret",
      default: false,
    },

    // ── Whether it answers. ─────────────────────────────────────────────────
    {
      id: "disabled",
      label: "disabled — nothing reaches the field",
      group: "state",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "unstyled",
      label: "unstyled — the bare control, no surface",
      group: "state",
      kind: "toggle",
      prop: "unstyled",
      default: false,
    },
    {
      id: "lines",
      label: "lines — the floor the box may not shrink below",
      group: "state",
      kind: "choice",
      prop: "lines",
      default: "",
      options: LINES_OPTIONS,
      valueType: "number",
    },
    {
      id: "closeOnSelect",
      label: "closeOnSelect — dismiss the popup after a pick",
      group: "state",
      kind: "toggle",
      prop: "closeOnSelect",
      default: false,
    },

    // ── The words. ──────────────────────────────────────────────────────────
    {
      id: "ariaLabel",
      label: "aria-label — what a reader is told the field is",
      group: "words",
      kind: "text",
      prop: "aria-label",
      default: "Region",
      placeholder: "Region",
      alwaysEmit: true,
      emit: (value, _state, h) =>
        value === "" ? null : `aria-label=${h.lit(value)}`,
    },
  ],
};

export const SELECT_FIELDS = selectConfig.fields;

/** The twelve options as the page really writes them. */
const OPTIONS_SOURCE = [
  `{REGIONS.map((region) => (`,
  `  <option key={region} value={region}>`,
  `    {region}`,
  `  </option>`,
  `))}`,
].join("\n");

/**
 * The Code view. The demo is controlled — the page holds a string, or an array of
 * them — except in the one preset that exists to show what the kit seeds on its
 * own, where the honest source passes no value and keeps no state.
 */
export function selectCode({ state, h }: PlaygroundCodeContext): string {
  const many = isMultiple(state);
  const controlled = isControlled(state);
  const picked = selectedOf(state);

  const lines: string[] = [
    ...(controlled
      ? ['import { useState } from "react";', 'import { Select } from "@cjlapao/ui-kit";']
      : ['import { Select } from "@cjlapao/ui-kit";']),
    "",
    `const REGIONS = ${h.lit([...REGIONS])};`,
    "",
    "export default function Demo() {",
  ];

  if (controlled) {
    lines.push(
      many
        ? `  const [picked, setPicked] = useState<string[]>(${h.lit(picked)});`
        : `  const [picked, setPicked] = useState(${h.lit(picked[0] ?? ONE)});`,
    );
  } else {
    lines.push(...uncontrolledComment(state));
  }

  const attrs = h.props({ fields: SELECT_FIELDS });
  if (controlled) {
    attrs.push("value={picked}");
    attrs.push(
      many
        ? [
            "onChange={(event) =>",
            "  setPicked(",
            "    Array.from(event.target.selectedOptions, (option) => option.value),",
            "  )}",
          ].join("\n")
        : "onChange={(event) => setPicked(event.target.value)}",
    );
  }

  lines.push("", "  return (");
  lines.push(h.indent(h.element("Select", attrs, 0, OPTIONS_SOURCE), 4));
  lines.push("  );", "}");
  return lines.join("\n");
}

/** What the source says when the page keeps no value, which differs by mode. */
const uncontrolledComment = (state: PlaygroundState): string[] =>
  isMultiple(state)
    ? [
        "  // No value is passed, so the browser owns the selection: the list opens",
        "  // with nothing ticked, and the page only learns otherwise on change.",
      ]
    : seedsEmptyValue(state)
      ? [
          "  // No value is passed. The kit seeds one for the placeholder — without",
          "  // defaultValue=\"\" the browser would land on the first selectable region.",
        ]
      : [
          "  // No value is passed, so the browser lands on the first region the",
          "  // moment this renders: a select has no empty state of its own.",
        ];
