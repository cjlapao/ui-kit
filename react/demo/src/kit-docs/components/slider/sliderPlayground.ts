import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { SliderValue, TrueColor } from "@cjlapao/ui-kit";
import { sliderOrientationOptions, sliderVariantOptions } from "../../shared/options";
import {
  DEFAULT_PRESET,
  PRESET_LABELS,
  isUncontrolled,
  rangeOf,
  seedOf,
} from "./sliderFixture";

/**
 * One description of every option this component has: it builds the controls
 * column, decides what the preview shows and prints the source in the Code view.
 * A control whose label names a prop moves exactly that prop and nothing else —
 * `sliderSnippet.test.ts` is what holds each of them to that promise.
 *
 * `min`, `max` and `step` are deliberately *not* clamped by the controls: a
 * reader can put `max` below `min` or set a step of 0, and the caption then says
 * what the component does about it, because that guard is part of the component.
 */

const fixed = <T extends string>(values: readonly { label: string; value: T }[]) =>
  values.map((option) => ({ label: option.label, value: option.value as string }));

const PRESET_OPTIONS = Object.entries(PRESET_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const isRange = (state: PlaygroundState): boolean => rangeOf(state);

export const sliderConfig: PlaygroundConfig = {
  groups: [
    { id: "value", title: "What the slider holds", defaultOpen: true },
    { id: "surface", title: "What the track and handles wear", defaultOpen: true },
    { id: "state", title: "Whether the handles will move" },
    { id: "words", title: "What a screen reader is told" },
  ],
  fields: [
    // ── The axis and what sits on it. ───────────────────────────────────────
    {
      id: "preset",
      label: "what the page passes on load",
      group: "value",
      kind: "choice",
      prop: null,
      default: DEFAULT_PRESET,
      options: PRESET_OPTIONS,
    },
    {
      id: "min",
      label: "min — the bottom of the axis",
      group: "value",
      kind: "number",
      prop: "min",
      default: 0,
      min: -100,
      max: 100,
    },
    {
      id: "max",
      label: "max — the top of the axis",
      group: "value",
      kind: "number",
      prop: "max",
      default: 100,
      min: -100,
      max: 200,
    },
    {
      id: "step",
      label: "step — how far one arrow key goes",
      group: "value",
      kind: "number",
      prop: "step",
      default: 1,
      min: 0,
      max: 50,
    },
    {
      id: "range",
      label: "range — two handles picking a pair",
      group: "value",
      kind: "toggle",
      prop: "range",
      default: false,
    },
    {
      id: "minStepsBetweenHandles",
      label: "minStepsBetweenHandles — how far apart the pair must stay",
      group: "value",
      kind: "number",
      prop: "minStepsBetweenHandles",
      default: 0,
      min: 0,
      max: 20,
      when: isRange,
    },
    {
      id: "orientation",
      label: "orientation — which way the track runs",
      group: "value",
      kind: "choice",
      prop: "orientation",
      default: "horizontal",
      options: fixed(sliderOrientationOptions),
    },
    // ── The paint. ──────────────────────────────────────────────────────────
    {
      id: "variant",
      label: "variant — the treatment the run and handles wear",
      group: "surface",
      kind: "choice",
      prop: "variant",
      default: "solid",
      options: fixed(sliderVariantOptions),
    },
    {
      id: "tone",
      label: "tone — the hue the run and the ring follow",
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
      // Empty *and* `blue` both print nothing: the component lands on blue
      // without being told, and the control still offers the explicit choice so
      // a reader can see that it changes nothing.
      emit: (value, _state, h) =>
        value === "" || value === "blue" ? null : `tone=${h.lit(value)}`,
    },
    {
      id: "invalid",
      label: "invalid — the error colour instead",
      group: "surface",
      kind: "toggle",
      prop: "invalid",
      default: false,
    },
    // ── Whether it will move. ───────────────────────────────────────────────
    {
      id: "disabled",
      label: "disabled — nothing moves and nothing tab-stops",
      group: "state",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "readOnly",
      label: "readOnly — focusable and unchanged, just not editable",
      group: "state",
      kind: "toggle",
      prop: "readOnly",
      default: false,
    },
    {
      id: "disabledMinHandle",
      label: "disabledMinHandle — freeze the lower handle only",
      group: "state",
      kind: "toggle",
      prop: "disabledMinHandle",
      default: false,
      when: isRange,
    },
    {
      id: "disabledMaxHandle",
      label: "disabledMaxHandle — freeze the upper handle only",
      group: "state",
      kind: "toggle",
      prop: "disabledMaxHandle",
      default: false,
      when: isRange,
    },
    // ── The words. ──────────────────────────────────────────────────────────
    {
      id: "ariaLabel",
      label: "ariaLabel — the name the handles carry",
      group: "words",
      kind: "text",
      prop: "ariaLabel",
      default: "",
      placeholder: "Slider",
    },
  ],
};

export const SLIDER_FIELDS = sliderConfig.fields;

/** A number stays a number in the source; a pair is printed as a pair. */
const literal = (value: SliderValue): string =>
  Array.isArray(value) ? `[${value[0]}, ${value[1]}]` : String(value);

/**
 * The Code view. The demo is controlled — the page holds a number, or a pair —
 * except in the one preset that exists to show the kit's own seed, where the
 * honest source passes nothing at all and keeps no state.
 */
export function sliderCode({ state, h }: PlaygroundCodeContext): string {
  const seed = seedOf(state);
  const uncontrolled = isUncontrolled(state) || seed === undefined;

  const lines: string[] = [
    ...(uncontrolled
      ? ['import { Slider } from "@cjlapao/ui-kit";']
      : [
          'import { useState } from "react";',
          'import { Slider } from "@cjlapao/ui-kit";',
        ]),
    "",
    "export default function Demo() {",
  ];

  if (uncontrolled) {
    lines.push(
      "  // Nothing is passed, so the kit decides what the slider starts on:",
      rangeOf(state)
        ? "  // the whole span, which is what makes a range slider look full."
        : "  // the bottom of the axis.",
    );
  } else {
    lines.push(`  const [value, setValue] = useState(${literal(seed)});`);
  }

  lines.push("", "  return (");

  const attrs = [
    ...(uncontrolled ? [] : ["value={value}", "onChange={setValue}"]),
    ...h.props({ fields: SLIDER_FIELDS }),
  ];
  lines.push(h.indent(h.element("Slider", attrs, 0), 4));
  lines.push("  );", "}");
  return lines.join("\n");
}
