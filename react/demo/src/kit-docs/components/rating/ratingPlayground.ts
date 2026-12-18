import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { TrueColor } from "@cjlapao/ui-kit";
import {
  controlSizeOptions,
  ratingOrientationOptions,
} from "../../shared/options";
import {
  DEFAULT_PRESET,
  ICON_NAMES,
  PRESET_LABELS,
  ratingOf,
} from "./ratingFixture";

/**
 * One description of every option this component has: it builds the controls
 * column, decides what the preview shows and prints the source in the Code view.
 * A control whose label names a prop moves exactly that prop and nothing else —
 * `ratingSnippet.test.ts` is what holds each of them to that promise.
 */

const fixed = (options: { label: string; value: string }[]) =>
  options.map((option) => ({ label: option.label, value: option.value }));

const PRESET_OPTIONS = Object.entries(PRESET_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const ICON_OPTIONS = ICON_NAMES.map((name) => ({ value: name, label: name }));

export const ratingConfig: PlaygroundConfig = {
  groups: [
    { id: "stars", title: "The stars and what they hold", defaultOpen: true },
    { id: "surface", title: "What the stars are wearing", defaultOpen: true },
    { id: "state", title: "The state the group is in" },
    { id: "words", title: "What a screen reader is told" },
  ],
  fields: [
    // ── The stars. ──────────────────────────────────────────────────────────
    {
      id: "preset",
      label: "what the stars hold on load",
      group: "stars",
      kind: "choice",
      prop: null,
      default: DEFAULT_PRESET,
      options: PRESET_OPTIONS,
    },
    {
      id: "stars",
      label: "stars — how many stars the rating is made of",
      group: "stars",
      kind: "number",
      prop: "stars",
      default: 5,
      min: 1,
      max: 15,
    },
    {
      id: "allowHalf",
      label: "allowHalf — let a half star be picked",
      group: "stars",
      kind: "toggle",
      prop: "allowHalf",
      default: false,
    },
    {
      id: "size",
      label: "size — the rung of the control scale the glyphs sit on",
      group: "stars",
      kind: "choice",
      prop: "size",
      default: "md",
      options: fixed(controlSizeOptions),
    },
    {
      id: "orientation",
      label: "orientation — a row of stars, or a column",
      group: "stars",
      kind: "choice",
      prop: "orientation",
      default: "horizontal",
      options: fixed(ratingOrientationOptions),
    },

    // ── The surface. ────────────────────────────────────────────────────────
    {
      id: "tone",
      label: "tone — the colour of the lit stars and the focus ring",
      group: "surface",
      kind: "custom",
      prop: "tone",
      default: "amber",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.tone || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("tone", hue ?? ""),
          autoLabel: "Amber — the kit’s own default",
        }),
      // Empty *and* `amber` both print nothing: the component lands on amber
      // without being told, and the swatch row still has to be able to say so.
      emit: (value, _state, h) =>
        value === "" || value === "amber" ? null : `tone=${h.lit(value)}`,
    },
    {
      id: "onIcon",
      label: "onIcon — the glyph a lit star wears",
      group: "surface",
      kind: "choice",
      prop: "onIcon",
      default: "Star",
      options: ICON_OPTIONS,
    },
    {
      id: "offIcon",
      label: "offIcon — the glyph an unlit star wears",
      group: "surface",
      kind: "choice",
      prop: "offIcon",
      default: "Star",
      options: ICON_OPTIONS,
    },

    // ── State. ──────────────────────────────────────────────────────────────
    {
      id: "invalid",
      label: "invalid — answer for the error colour instead",
      group: "state",
      kind: "toggle",
      prop: "invalid",
      default: false,
    },
    {
      id: "disabled",
      label: "disabled — take the stars out of the running",
      group: "state",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "readOnly",
      label: "readOnly — show the value, allow no change",
      group: "state",
      kind: "toggle",
      prop: "readOnly",
      default: false,
    },

    // ── Words. ──────────────────────────────────────────────────────────────
    {
      id: "fieldName",
      label: "name — the name every radio answers to",
      group: "words",
      kind: "text",
      prop: "name",
      default: "",
      placeholder: "rating-:r0:",
    },
    {
      id: "sameName",
      label: "give the second rating the same name",
      group: "words",
      kind: "toggle",
      prop: null,
      default: false,
    },
    {
      id: "ariaLabel",
      label: "ariaLabel — a name for the group of stars",
      group: "words",
      kind: "text",
      prop: "ariaLabel",
      default: "",
      placeholder: "Rating",
    },
  ],
};

/** Every field that prints an attribute of its own, in the order the tag lists them. */
export const RATING_FIELDS = ratingConfig.fields as PlaygroundField[];

/** The attributes the config owns, so the test can ask one control to move one thing. */
export const ratingEmitter = (state: PlaygroundState) =>
  createEmitter(ratingConfig, state);

export function ratingCode({ state, h }: PlaygroundCodeContext): string {
  const lines: string[] = [
    'import { useState } from "react";',
    'import { Rating } from "@cjlapao/ui-kit";',
    "",
    "export default function Demo() {",
    `  const [value, setValue] = useState(${h.lit(ratingOf(state))});`,
    "",
    "  return (",
  ];

  const tag = h.element(
    "Rating",
    [
      "value={value}",
      "onChange={setValue}",
      ...h.props({ fields: RATING_FIELDS }),
    ],
    0,
  );
  lines.push(h.indent(tag, 4));
  lines.push("  );", "}");
  return lines.join("\n");
}
