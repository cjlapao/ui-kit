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
import type { MultiToggleOption, TrueColor } from "@cjlapao/ui-kit";
import { controlSizeOptions, surfaceVariantOptions } from "../../shared/options";
import {
  DEFAULT_PERMISSION,
  DEFAULT_VALUE,
  PERMISSION_LABELS,
  PERMISSION_VALUES,
  SHAPE_LABELS,
  hasSeparator,
  isPermissionShape,
  optionsOf,
  shapeOf,
  valueOf,
} from "./multiToggleFixture";

/**
 * The controls for the Multi Toggle page.
 *
 * `options` is the prop that decides everything here, and it is a list rather than
 * a value, so the page drives it as a *shape*: the four day-row shapes share one
 * value vocabulary, which means the `value` control can always name a segment that
 * exists — until `hidden` takes one away, which is the case worth watching. The
 * fifth shape is the permission row, and it lives in its own Allow / Deny / Ask
 * vocabulary with a `tone` on every segment — which is exactly why its selection
 * control, and not the day-row one, is what shows while it is up.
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
