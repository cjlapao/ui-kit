import { createElement } from "react";
import { Select, type TrueColor } from "@cjlapao/ui-kit";
import { HueSwatches } from "../../shared/HueControl";
import { controlSizeOptions, inputVariantOptions } from "../../shared/options";
import type {
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
} from "../../shared/playground/schema";
import {
  DEFAULT_MASK,
  ENTRY_NONE,
  ENTRY_OPTIONS,
  MASK_PRESETS,
  PRESET_OPTIONS,
  SAMPLES,
  entryOf,
  maskOf,
  parseDefinitions,
  presetOf,
} from "./inputMaskFixture";

/**
 * InputMask's playground as data. Every `default` here is the component's own
 * default, read from `src/components/InputMask.tsx` — the Code view therefore
 * opens as the smallest honest call, one required prop and nothing else, and a
 * line appears only where the reader deviates. `mask` alone carries
 * `alwaysEmit`: it has no default to compare against, and a snippet that hides
 * the one required prop is not a snippet.
 */

export const MASK_GROUPS: PlaygroundGroup[] = [
  { id: "pattern", title: "The pattern", defaultOpen: true },
  { id: "entry", title: "The entry", defaultOpen: true },
  { id: "surface", title: "The surface" },
];

export const MASK_FIELDS: PlaygroundField[] = [
  {
    /*
     * The example picker is a macro over the mask box, not a prop: it carries
     * `prop: null` so it never reaches the code, and its selection is *derived*
     * from the mask text — pick an example and the mask box holds it (type
     * there, and the picker reads back Custom). One state key, one truth.
     */
    kind: "custom",
    id: "preset",
    label: "example — start the pattern from a known shape",
    group: "pattern",
    prop: null,
    render: ({ state, set }) =>
      createElement(
        Select,
        {
          size: "sm",
          value: presetOf(maskOf(state)),
          onChange: (event: { target: { value: string } }) => {
            const picked = MASK_PRESETS.find(
              (preset) => preset.value === event.target.value,
            );
            if (!picked) return;
            // The whole profile is written, not just the mask: an example
            // that needs no dictionary or case rule clears them explicitly,
            // so one pick says everything the field is.
            set("mask", picked.mask);
            set("caseSensitive", picked.caseSensitive === true);
            set("definitions", picked.definitions ?? "");
          },
        },
        PRESET_OPTIONS.map((option) =>
          createElement(
            "option",
            { key: option.value, value: option.value },
            option.label,
          ),
        ),
      ),
  },
  {
    kind: "text",
    id: "mask",
    label: "mask — the pattern the entry must fit",
    group: "pattern",
    prop: "mask",
    default: DEFAULT_MASK,
    alwaysEmit: true,
    placeholder: "999-99-9999",
  },
  {
    kind: "text",
    id: "slotChar",
    label: "slotChar — the character unfilled slots wear",
    group: "pattern",
    prop: "slotChar",
    default: "_",
    placeholder: "…",
  },
  {
    kind: "toggle",
    id: "caseSensitive",
    label: "caseSensitive — letters match by case: a takes lowercase, A takes uppercase",
    group: "pattern",
    prop: "caseSensitive",
    default: false,
  },
  {
    kind: "text",
    id: "definitions",
    label: "definitions — new slot characters, as JSON",
    group: "pattern",
    prop: "definitions",
    default: "",
    placeholder: '{"h":"[0-9a-fA-F]"}',
    emit: (value, _state, h) => {
      const defs = parseDefinitions(value);
      if (!defs) return null;
      const body = Object.entries(defs)
        .map(([char, source]) => `${h.lit(char)}: ${h.lit(source)}`)
        .join(", ");
      return `definitions={{ ${body} }}`;
    },
  },
  {
    kind: "choice",
    id: "entry",
    label: "entry — what the field opens seeded with",
    group: "entry",
    prop: null,
    default: ENTRY_NONE,
    options: ENTRY_OPTIONS,
  },
  {
    kind: "toggle",
    id: "unmask",
    label: "unmask — the model carries the raw entry, not the masked text",
    group: "entry",
    prop: "unmask",
    default: false,
  },
  {
    kind: "toggle",
    id: "autoClear",
    label: "autoClear — blur clears a field whose required slots are not all full",
    group: "entry",
    prop: "autoClear",
    default: true,
  },
  {
    kind: "choice",
    id: "size",
    label: "size — the shared xs–xl rung",
    group: "surface",
    prop: "size",
    default: "md",
    options: controlSizeOptions,
    control: "select",
  },
  {
    kind: "choice",
    id: "variant",
    label: "variant — which of the shared input surfaces the field wears",
    group: "surface",
    prop: "variant",
    default: "flat",
    options: inputVariantOptions,
    control: "select",
  },
  {
    kind: "custom",
    id: "tone",
    label: "tone — the hue the focus border and ring follow",
    group: "surface",
    prop: "tone",
    default: "blue",
    render: ({ state, set }) =>
      createElement(HueSwatches, {
        value: (state.tone || undefined) as TrueColor | undefined,
        onSelect: (hue) => set("tone", hue ?? ""),
        autoLabel: "Blue — the kit’s own default",
      }),
    // Empty *and* `blue` both print nothing: the component lands on blue
    // without being told, and the line would only be noise.
    emit: (value, _state, h) =>
      value === "" || value === "blue" ? null : `tone=${h.lit(value)}`,
  },
  {
    kind: "toggle",
    id: "disabled",
    label: "disabled — off, and out of the tab order",
    group: "surface",
    prop: "disabled",
    default: false,
  },
  {
    kind: "toggle",
    id: "readOnly",
    label: "readOnly — readable and selectable, keystrokes ignored",
    group: "surface",
    prop: "readOnly",
    default: false,
  },
];

export const inputMaskConfig: PlaygroundConfig = {
  groups: MASK_GROUPS,
  fields: MASK_FIELDS,
  data: [
    {
      id: "seed",
      constName: "SEED",
      label: "the seeded entry",
      note: "typed in advance — the mask lays these characters out when the field mounts",
      prop: "defaultValue",
      // Stage-only until the reader picks a sample: what they cannot see on
      // screen, the Code view does not print.
      when: (state) => entryOf(state) !== ENTRY_NONE,
      value: (state) => SAMPLES[entryOf(state)] ?? "",
      emit: "literal",
    },
  ],
};
