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
import { ColorSwatches } from "@cjlapao/ui-kit";
import type { MultiToggleOption, TrueColor } from "@cjlapao/ui-kit";
import { controlSizeOptions, surfaceVariantOptions } from "../../shared/options";
import {
  DEFAULT_PERMISSION,
  DEFAULT_VALUE,
  PERMISSION_LABELS,
  PERMISSION_VALUES,
  SHAPE_LABELS,
  TONE_PICKER_ROWS,
  hasSeparator,
  isPermissionShape,
  optionToneDotsOf,
  optionTonesOf,
  optionsOf,
  setOptionTone,
  setOptionToneDot,
  shapeOf,
  valueOf,
} from "./multiToggleFixture";

/**
 * The controls for the Multi Toggle page.
 *
 * `options` is the prop that decides everything here, and it is a list rather than
 * a value, so the page drives it as a *shape*: the four day-row shapes share one
 * value vocabulary, which means the `value` control can always name a segment that
 * exists — until `hidden` takes one away, which is the case worth watching. A
 * day-row segment's `tone` is likewise an *entry of the list*, so the per-item
 * picker edits one JSON map and the printer writes it back into each option
 * object — never as a group attribute. The fifth shape is the permission row, and
 * it lives in its own Allow / Deny / Ask vocabulary with a fixed `tone` on every
 * segment — which is exactly why its selection control, and not the day-row one,
 * is what shows while it is up, and why the free picker is gated out there.
 */

/** The shared surfaces, with what each one is made of. */
const VARIANT_LABELS: Record<string, string> = {
  none: "none — no surface at all",
  elevated: "elevated — a raised card",
  outlined: "outlined — a real hairline",
  subtle: "subtle — a shadow, no visible edge",
  tonal: "tonal — the tone as a border",
  default: "default — frosted and heavy",
  glass: "glass — sheer and blurred",
  simple: "simple — flat, no ring",
  "liquid-glass": "liquid-glass — the deepest blur",
};

const INDICATOR_OPTIONS = [
  { value: "solid", label: "solid — a raised pill" },
  { value: "soft", label: "soft — a wash of the tone" },
  { value: "tonal", label: "tonal — the most washed of the three" },
];

const ROUNDED_OPTIONS = [
  { value: "none", label: "none" },
  { value: "xs", label: "xs" },
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg — the default" },
  { value: "xl", label: "xl" },
  { value: "full", label: "full — a capsule" },
];

/** The four kit springs, in the order of their overshoot. */
const SPRING_OPTIONS = [
  { value: "bouncy", label: "bouncy — overshoots, 600ms" },
  { value: "snappy", label: "snappy — short overshoot, 380ms" },
  { value: "gentle", label: "gentle — long and soft, 900ms" },
  { value: "precise", label: "precise — no overshoot, 320ms" },
];

const WIDTH_STRATEGY_OPTIONS = [
  { value: "auto", label: "auto — each segment fits its label" },
  { value: "max", label: "max — every segment takes the widest label" },
];

const fixed = (options: readonly { value: string; label: string }[]) =>
  options.map((option) => ({ value: option.value, label: option.label }));

const labelled = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/**
 * A number the component leaves undefined unless the caller asks for it: `0` here
 * means *do not pass it*, so nothing prints and the size's own value stands.
 */
const px =
  (prop: string) =>
  (value: PlaygroundValue, _state: PlaygroundState, _h: EmitHelpers): string | null =>
    Number(value) > 0 ? `${prop}={${Number(value)}}` : null;

export const multiToggleConfig: PlaygroundConfig = {
  groups: [
    { id: "members", title: "Who is in the row", defaultOpen: true },
    { id: "track", title: "What the track wears", defaultOpen: true },
    { id: "sizing", title: "Sizes, widths and travel" },
    { id: "state", title: "When the row cannot be used" },
    { id: "words", title: "What a reader is told" },
  ],

  fields: [
    // ── The row. ────────────────────────────────────────────────────────────
    {
      id: "shape",
      label: "options — which set the row is holding",
      group: "members",
      kind: "choice",
      prop: null,
      default: "plain",
      options: labelled(SHAPE_LABELS),
    },
    {
      id: "value",
      label: "value — the segment that is checked",
      group: "members",
      kind: "choice",
      prop: null,
      default: DEFAULT_VALUE,
      // The permission row keeps its own selection control — its vocabulary
      // is Allow / Deny / Ask, not the day-to-year one.
      when: (state) => !isPermissionShape(state),
      // The builder prints this as the state variable, not as a literal.
      options: [
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
        { value: "quarter", label: "Quarter" },
        { value: "year", label: "Year" },
      ],
    },
    {
      id: "permissionValue",
      label: "value — which answer is checked (and wears its tone)",
      group: "members",
      kind: "choice",
      prop: null,
      default: DEFAULT_PERMISSION,
      when: isPermissionShape,
      options: PERMISSION_VALUES.map((value) => ({
        value,
        label: `${PERMISSION_LABELS[value]} — ${
          value === "allow" ? "a green yes" : value === "deny" ? "a red no" : "an amber maybe"
        }`,
      })),
    },
    {
      id: "hideQuarter",
      label: "hidden — take Quarter out of the row altogether",
      group: "members",
      kind: "toggle",
      prop: null,
      default: false,
      // A row of three answers has no Quarter to take out.
      when: (state) => !isPermissionShape(state),
    },
    {
      id: "disableMonth",
      label: "disabled on one option — dim Month, keep it in place",
      group: "members",
      kind: "toggle",
      prop: null,
      default: false,
      when: (state) => !isPermissionShape(state),
    },
    {
      // One control, one state key, every segment: the map it holds is the
      // only source of a day-row option's `tone`, so the stage, the caption
      // and the printed `options={[…]}` all read the same answer.
      id: "optionTones",
      label: "tone on each option — queue a segment’s meaning",
      group: "members",
      kind: "custom",
      prop: null,
      default: "",
      // The permission row's tones *are* its meaning — green yes, red no,
      // amber maybe — so the free picker stays out of it. Here the caller is
      // the one deciding what each hue stands for.
      when: (state) => !isPermissionShape(state),
      render: ({ state, set }) => {
        const tones = optionTonesOf(state);
        const dotsOff = optionToneDotsOf(state);
        return createElement(
          "div",
          { className: "space-y-3" },
          TONE_PICKER_ROWS.map(({ value, label }) =>
            createElement(
              "div",
              {
                key: value,
                "data-option-tone": value,
                className: "flex flex-col gap-1",
              },
              createElement(
                "div",
                { className: "flex items-center justify-between gap-2" },
                createElement(
                  "span",
                  {
                    className:
                      "text-xs font-medium text-neutral-700 dark:text-neutral-200",
                  },
                  label,
                ),
                createElement(
                  "div",
                  { className: "flex items-center gap-1.5" },
                  // The dot toggle belongs to a row that *has* a tone — the
                  // option-level `showToneDot` it prints is only ever
                  // meaningful next to one, so it appears with the hue.
                  tones[value] !== undefined &&
                    createElement(
                      "button",
                      {
                        type: "button",
                        "aria-label": `dot for ${label}`,
                        "aria-pressed": dotsOff[value] !== true,
                        onClick: () =>
                          setOptionToneDot(state, set, value, dotsOff[value] === true),
                        title:
                          dotsOff[value] === true
                            ? "The dot is hidden — click to queue the tone permanently"
                            : "The dot is permanent — click to hide it and spend the tone on selection only",
                        className: `rounded-md border px-2 py-0.5 text-[11px] ${
                          dotsOff[value] === true
                            ? "border-neutral-300 dark:border-neutral-700"
                            : "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
                        }`,
                      },
                      "dot",
                    ),
                  createElement(
                    "button",
                    {
                      type: "button",
                      "aria-label": `no tone for ${label}`,
                      "aria-pressed": tones[value] === undefined,
                      onClick: () => setOptionTone(state, set, value, undefined),
                      className: `rounded-md border px-2 py-0.5 text-[11px] ${
                        tones[value] === undefined
                          ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
                          : "border-neutral-300 dark:border-neutral-700"
                      }`,
                    },
                    "none",
                  ),
                ),
              ),
              createElement(ColorSwatches, {
                selectable: true,
                size: "xs",
                defaultExpanded: true,
                value: tones[value],
                onSelect: (hue: TrueColor) => setOptionTone(state, set, value, hue),
              }),
            ),
          ),
        );
      },
    },
    {
      // The per-row `dot` toggles above edit this map, and it is what prints
      // `showToneDot: false`. It renders no control of its own — the switch
      // lives inside the row it belongs to — but it must still be a declared
      // field for `set` to accept it, for Reset to clear it, and for the diff
      // to count it.
      id: "optionToneDots",
      label: "option tone dots — switched off per segment",
      group: "members",
      kind: "custom",
      prop: null,
      default: "",
      when: () => false,
    },

    // ── The track. ──────────────────────────────────────────────────────────
    {
      id: "background",
      label: "background — paint the track at all",
      group: "track",
      kind: "toggle",
      prop: "background",
      docDefault: true,
      default: true,
    },
    {
      id: "variant",
      label: "variant — the surface, from the Panel family",
      group: "track",
      kind: "choice",
      prop: "variant",
      docDefault: "subtle",
      default: "subtle",
      options: fixed(
        surfaceVariantOptions.map((option) => ({
          value: option.value,
          label: VARIANT_LABELS[option.value] ?? option.label,
        })),
      ),
    },
    {
      id: "indicator",
      label: "indicator — how the chosen segment is drawn",
      group: "track",
      kind: "choice",
      prop: "indicator",
      docDefault: "solid",
      default: "solid",
      options: INDICATOR_OPTIONS,
    },
    {
      id: "rounded",
      label: "rounded — the track’s corner, the pill one step behind",
      group: "track",
      kind: "choice",
      prop: "rounded",
      docDefault: "lg",
      default: "lg",
      options: ROUNDED_OPTIONS,
    },
    {
      id: "tone",
      label: "tone — the hue the pill, active label and focus ring wear",
      group: "track",
      kind: "custom",
      prop: "tone",
      default: "blue",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.tone || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("tone", hue ?? ""),
          autoLabel: "Blue — the kit’s own default",
        }),
      emit: (value) =>
        value === "" || value === "blue" ? null : `tone=${JSON.stringify(value)}`,
    },
    {
      id: "accentTone",
      label: "accentTone — a hue for the active label alone",
      group: "track",
      kind: "custom",
      prop: "accentTone",
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.accentTone || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("accentTone", hue ?? ""),
          autoLabel: "Follow the tone, like everything else",
        }),
      emit: (value) =>
        value === "" ? null : `accentTone=${JSON.stringify(value)}`,
    },

    // ── Sizes and travel. ───────────────────────────────────────────────────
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
      id: "format",
      label: "format — the theme's thumb ladder",
      group: "sizing",
      kind: "choice",
      prop: "format",
      docDefault: "desktop",
      default: "desktop",
      options: fixed([
        { value: "desktop", label: "desktop" },
        { value: "tablet", label: "tablet" },
        { value: "mobile", label: "mobile" },
      ]),
    },
    {
      id: "fullWidth",
      label: "fullWidth — share the width out evenly",
      group: "sizing",
      kind: "toggle",
      prop: "fullWidth",
      default: false,
    },
    {
      id: "truncateOverflow",
      label: "truncateOverflow — ellipsise a label that runs out of room",
      group: "sizing",
      kind: "toggle",
      prop: "truncateOverflow",
      docDefault: true,
      default: true,
    },
    {
      id: "showOnlyActiveLabel",
      label: "showOnlyActiveLabel — keep only the chosen label visible",
      group: "sizing",
      kind: "toggle",
      prop: "showOnlyActiveLabel",
      default: false,
    },
    {
      id: "adaptiveWidth",
      label: "adaptiveWidth — grow to the labels until the parent stops you",
      group: "sizing",
      kind: "toggle",
      prop: "adaptiveWidth",
      default: false,
    },
    {
      id: "activeWidthStrategy",
      label: "activeWidthStrategy — what decides a segment’s width",
      group: "sizing",
      kind: "choice",
      prop: "activeWidthStrategy",
      docDefault: "auto",
      default: "auto",
      options: WIDTH_STRATEGY_OPTIONS,
    },
    {
      id: "optionMaxWidth",
      label: "optionMaxWidth — cap a segment in px",
      group: "sizing",
      kind: "number",
      prop: "optionMaxWidth",
      default: 0,
      min: 0,
      max: 320,
      emit: px("optionMaxWidth"),
    },
    {
      id: "gap",
      label: "gap — space between segments, in px",
      group: "sizing",
      kind: "number",
      prop: "gap",
      default: 0,
      min: 0,
      max: 40,
      emit: px("gap"),
    },
    {
      id: "separatorPadding",
      label:
        "separatorPadding — room a hairline keeps on each side, in px; 0 leaves the kit’s own 8 alone",
      group: "sizing",
      kind: "number",
      prop: "separatorPadding",
      // Only a row that has a hairline has hairline padding to talk about.
      when: hasSeparator,
      default: 0,
      min: 0,
      max: 40,
      emit: px("separatorPadding"),
    },
    {
      id: "spring",
      label: "spring — how the pill travels",
      group: "sizing",
      kind: "choice",
      prop: "spring",
      docDefault: "bouncy",
      default: "bouncy",
      options: SPRING_OPTIONS,
    },
    {
      id: "springDuration",
      label: "springDuration — override that travel in ms",
      group: "sizing",
      kind: "number",
      prop: "springDuration",
      default: 0,
      min: 0,
      max: 2000,
      emit: px("springDuration"),
    },

    // ── The whole row at once. ──────────────────────────────────────────────
    {
      id: "disabled",
      label: "disabled — lock the row",
      group: "state",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },

    // ── The words. ──────────────────────────────────────────────────────────
    {
      id: "ariaLabel",
      label: "aria-label — what a reader is told the row is",
      group: "words",
      kind: "text",
      prop: "aria-label",
      default: "View period",
      placeholder: "View period",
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

export const MULTI_TOGGLE_FIELDS = multiToggleConfig.fields;

/** The props the Code view prints by hand, so `h.props` must not print them too. */
const BUILDER_OWNED = new Set([
  "shape",
  "value",
  "permissionValue",
  "hideQuarter",
  "disableMonth",
  "optionTones",
  "optionToneDots",
]);

/** One option object, printed the way the caller would write it. */
const optionLiteral = (option: MultiToggleOption): string => {
  if (option.type === "separator") return '{ type: "separator" }';
  const parts = [`value: ${JSON.stringify(option.value ?? "")}`];
  if (option.label) {
    parts.push(`label: ${JSON.stringify(String(option.label))}`);
  }
  if (option.icon) parts.push(`icon: ${JSON.stringify(option.icon)}`);
  if (option.tone) parts.push(`tone: ${JSON.stringify(option.tone)}`);
  // The default is `true`, so only the suppression is a fact worth printing.
  if (option.tone && option.showToneDot === false) {
    parts.push("showToneDot: false");
  }
  if (option.width !== undefined) parts.push(`width: ${JSON.stringify(option.width)}`);
  if (option.disabled) parts.push("disabled: true");
  if (option.hidden) parts.push("hidden: true");
  return `{ ${parts.join(", ")} }`;
};

/**
 * The printed page is the page the stage mounts: the selection lives in a
 * `useState`, the options array is the one the shape control chose, and every other
 * attribute is the one the control asked for. `onChange` is not decorative — without
 * it the row would never move, which is exactly why `value` is required.
 */
export function multiToggleCode({ state, h }: PlaygroundCodeContext): string {
  const attrs: string[] = [];
  const options = optionsOf(state);
  attrs.push("options={[");
  for (const option of options) {
    attrs.push(`  ${optionLiteral(option)}`);
  }
  attrs.push("]}");
  attrs.push("value={value}");
  attrs.push("onChange={setValue}");
  attrs.push(
    ...h.props({
      fields: MULTI_TOGGLE_FIELDS.filter(
        (field: PlaygroundField) => !BUILDER_OWNED.has(field.id),
      ),
    }),
  );

  const lines: string[] = [
    'import { useState } from "react";',
    'import { MultiToggle } from "@cjlapao/ui-kit";',
    "",
    "export default function Demo() {",
    `  const [value, setValue] = useState(${JSON.stringify(valueOf(state))});`,
    "",
    "  return (",
  ];
  if (shapeOf(state) === "long") {
    lines.push(
      "    // A narrow parent is what the truncation is for: the row cannot grow,",
      "    // so the labels ellipsise instead of pushing segments out of sight.",
    );
  }
  lines.push(h.indent(h.element("MultiToggle", attrs, 0), 4));
  lines.push("  );", "}");
  return lines.join("\n");
}
