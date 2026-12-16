import { createElement } from "react";
import type { MultiToggleOption, TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import { HueSwatches } from "../../shared/HueControl";
import {
  controlSizeOptions,
  datePickerAppendToOptions,
  datePickerSelectionModeOptions,
  glowIntensityOptions,
  inputValidationOptions,
  inputVariantOptions,
  panelCornerOptions,
  surfaceVariantOptions,
  weekStartsOnOptions,
} from "../../shared/options";
import {
  DATE_FORMAT,
  RANGE_END,
  RANGE_START,
  SINGLE_VALUE,
  isRange,
  placeholderOf,
} from "./datePickerFixture";

/**
 * DatePicker’s controls, in the order a reader meets the component: what it
 * holds and how it is written, what the field looks like, what the calendar
 * does, and what the card around the calendar is made of.
 *
 * Every entry is one control, one value, one line of the printed source, and
 * every default here is the component’s own default — so the snippet at rest
 * prints the value, the handler and the field’s name, and nothing else.
 */

export const DATEPICKER_GROUPS: PlaygroundGroup[] = [
  { id: "value", title: "The value and its text", defaultOpen: true },
  { id: "views", title: "The view", defaultOpen: true },
  { id: "field", title: "The field", defaultOpen: true },
  { id: "calendar", title: "The calendar" },
  { id: "panel", title: "The card around it" },
];

/** The shared lists are typed loosely enough to hold a disabled entry; the
    schema wants both members, so pin them here rather than at every call. */
const fixed = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    label: String(option.label),
    value: option.value ?? "",
  }));

const PANEL_VARIANT_OPTIONS = [
  { label: "Auto — the field’s surface, resolved", value: "auto" },
  ...surfaceVariantOptions,
];

const PANEL_TONE_OPTIONS = [
  { label: "Auto — the panel’s own tint", value: "auto" },
  { label: "None", value: "none" },
  { label: "Neutral", value: "neutral" },
  { label: "Blue", value: "blue" },
  { label: "Rose", value: "rose" },
  { label: "Amber", value: "amber" },
];

/**
 * The theme engine’s ladder, spelled out for this field. Not a DatePicker-private
 * list — the same three rungs every component with views answers to, and each
 * label says what the rung does to *this* control rather than restating the word.
 */
const FORMAT_OPTIONS = fixed([
  {
    label: "Desktop — the card hung under the field, every part at the size scale",
    value: "desktop",
  },
  {
    label: "Tablet — the same card, with every target on the pointer’s 40px floor",
    value: "tablet",
  },
  {
    label: "Mobile — the calendar becomes a sheet on the bottom edge, on the thumb’s 44px floor",
    value: "mobile",
  },
]);

const dateLiteral = (value: Date): string =>
  `new Date(${String(value.getFullYear())}, ${String(value.getMonth())}, ${String(
    value.getDate(),
  )})`;

/** The field’s name is the one thing printed even when it is the default. */
/**
 * The prompt is never absent, so it is never suppressed: an empty box hands the
 * field the prompt its own mode carries, which is what the stage shows.
 */
const emitPlaceholder = (_value: unknown, state: PlaygroundState): string =>
  `placeholder="${placeholderOf(state)}"`;

export const datePickerConfig: PlaygroundConfig = {
  groups: DATEPICKER_GROUPS,
  fields: [
    // ── The value. ──────────────────────────────────────────────────────────
    {
      id: "mode",
      label: "selectionMode — one day, or a window",
      group: "value",
      kind: "choice",
      prop: "selectionMode",
      options: fixed(datePickerSelectionModeOptions),
      default: "single",
    },
    {
      id: "dateFormat",
      label: "dateFormat — the date-fns tokens the input shows",
      group: "value",
      kind: "text",
      prop: "dateFormat",
      default: DATE_FORMAT,
    },
    {
      id: "placeholder",
      label: "placeholder — what the field says when it is empty",
      group: "value",
      kind: "text",
      prop: "placeholder",
      default: "",
      alwaysEmit: true,
      emit: emitPlaceholder,
    },
    {
      id: "ariaLabel",
      label: "ariaLabel — a name of your own for the input",
      group: "value",
      kind: "text",
      prop: "ariaLabel",
      default: "",
    },

    // ── The view. ───────────────────────────────────────────────────────────
    {
      id: "format",
      label:
        "format — the rung the field and its calendar dress themselves for",
      group: "views",
      kind: "choice",
      prop: "format",
      docDefault: "desktop",
      default: "desktop",
      options: FORMAT_OPTIONS,
    },

    // ── The field. ──────────────────────────────────────────────────────────
    {
      id: "size",
      label: "size — the shared control scale",
      group: "field",
      kind: "choice",
      prop: "size",
      options: controlSizeOptions,
      default: "md",
    },
    {
      id: "variant",
      label: "variant — the surface the field wears",
      group: "field",
      kind: "choice",
      prop: "variant",
      options: inputVariantOptions,
      default: "flat",
    },
    {
      id: "tone",
      label: "tone — the hue focus, the icons and the chosen day follow",
      group: "field",
      kind: "custom",
      prop: "tone",
      default: "blue",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.tone === "" || state.tone === undefined
            ? undefined
            : state.tone) as TrueColor | undefined,
          onSelect: (hue) => set("tone", hue ?? "blue"),
          autoLabel: "Blue — the kit’s own default",
        }),
      emit: (value) =>
        typeof value === "string" && value !== "" && value !== "blue"
          ? `tone="${value}"`
          : null,
    },
    {
      id: "fillTone",
      label: "inputFillTone — a hue for the field’s fill alone",
      group: "field",
      kind: "custom",
      prop: "inputFillTone",
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.fillTone || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("fillTone", hue ?? ""),
          autoLabel: "The variant’s own fill",
        }),
      emit: (value) =>
        typeof value === "string" && value !== "" ? `inputFillTone="${value}"` : null,
    },
    {
      id: "glow",
      label: "glowIntensity — how loud the gradient’s halo is",
      group: "field",
      kind: "choice",
      prop: "glowIntensity",
      options: glowIntensityOptions,
      default: "subtle",
    },
    {
      id: "status",
      label: "validationStatus — the cue the field and the text answer in",
      group: "field",
      kind: "choice",
      prop: "validationStatus",
      options: inputValidationOptions,
      default: "none",
    },
    {
      id: "readonly",
      label: "readonly — nothing can be typed, and focus no longer opens it",
      group: "field",
      kind: "toggle",
      prop: "readonly",
      default: false,
    },
    {
      id: "disabled",
      label: "disabled — inert field, inert calendar",
      group: "field",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },

    // ── The calendar. ───────────────────────────────────────────────────────
    {
      id: "inline",
      label: "inline — the calendar in the page, no input, no overlay",
      group: "calendar",
      kind: "toggle",
      prop: "inline",
      default: false,
    },
    {
      id: "appendTo",
      label: "appendTo — where the overlay is mounted",
      group: "calendar",
      kind: "choice",
      prop: "appendTo",
      options: fixed(datePickerAppendToOptions),
      default: "body",
    },
    {
      id: "showOnFocus",
      label: "showOnFocus — focus alone brings the calendar up",
      group: "calendar",
      kind: "toggle",
      prop: "showOnFocus",
      default: true,
    },
    {
      id: "hideOnSelect",
      label: "hideOnSelect — one day picked, the calendar closes",
      group: "calendar",
      kind: "toggle",
      prop: "hideOnSelect",
      default: true,
    },
    {
      id: "hideOnRangeSelection",
      label: "hideOnRangeSelection — close when the window is complete",
      group: "calendar",
      kind: "toggle",
      prop: "hideOnRangeSelection",
      default: false,
    },
    {
      id: "otherMonths",
      label: "showOtherMonths — draw the neighbouring month’s days",
      group: "calendar",
      kind: "toggle",
      prop: "showOtherMonths",
      default: true,
    },
    {
      id: "selectOther",
      label: "selectOtherMonths — let those days be picked",
      group: "calendar",
      kind: "toggle",
      prop: "selectOtherMonths",
      default: false,
      // Nothing to accept when the neighbouring days are not drawn at all, so
      // the switch — and the attribute — wait for the switch above it.
      when: (state: PlaygroundState) => state.otherMonths !== false,
    },
    {
      id: "weekStart",
      label: "weekStartsOn — the first column of the week",
      group: "calendar",
      kind: "choice",
      prop: "weekStartsOn",
      options: fixed(weekStartsOnOptions),
      valueType: "number",
      default: "1",
    },
    {
      id: "showClear",
      label: "showClear — the clear icon while a value is set",
      group: "calendar",
      kind: "toggle",
      prop: "showClear",
      default: false,
    },
    {
      id: "showButtonBar",
      label: "showButtonBar — Today and Clear under the grid",
      group: "calendar",
      kind: "toggle",
      prop: "showButtonBar",
      default: false,
    },
    {
      id: "minDate",
      label: "minDate — the earliest day the grid hands back",
      group: "calendar",
      kind: "text",
      prop: "minDate",
      default: "",
    },
    {
      id: "maxDate",
      label: "maxDate — the latest day the grid hands back",
      group: "calendar",
      kind: "text",
      prop: "maxDate",
      default: "",
    },

    // ── The card. ───────────────────────────────────────────────────────────
    {
      id: "panelVariant",
      label: "panelVariant — the calendar card’s own surface",
      group: "panel",
      kind: "choice",
      prop: "panelVariant",
      options: PANEL_VARIANT_OPTIONS,
      default: "auto",
    },
    {
      id: "panelTone",
      label: "panelTone — the calendar card’s own tint",
      group: "panel",
      kind: "choice",
      prop: "panelTone",
      options: PANEL_TONE_OPTIONS,
      default: "auto",
    },
    {
      id: "panelCorner",
      label: "panelCorner — the calendar card’s corner",
      group: "panel",
      kind: "choice",
      prop: "panelCorner",
      options: panelCornerOptions,
      default: "auto",
    },
    {
      id: "raised",
      label: "raisedSurface — force the card’s first depth step",
      group: "panel",
      kind: "toggle",
      prop: "raisedSurface",
      default: false,
    },
  ],
};

/**
 * The snippet. `value` and `onChange` are written by hand because the specimen
 * is controlled — the row of attributes the reader moved comes from the field
 * table, in table order, with the kit’s own defaults left out.
 */
export const datePickerCode = ({ state, h }: PlaygroundCodeContext): string => {
  const range = isRange(state);
  const valueDecl = range
    ? `const VALUE: DatePickerValue = [${dateLiteral(RANGE_START)}, ${dateLiteral(
        RANGE_END,
      )}];`
    : `const VALUE: DatePickerValue = ${dateLiteral(SINGLE_VALUE)};`;

  const attributes = [
    "value={value}",
    "onChange={setValue}",
    ...h.props({ set: "props" }),
  ];

  const opening = h.element("DatePicker", attributes, 0);

  return [
    'import { useState } from "react";',
    'import { DatePicker, type DatePickerValue } from "@cjlapao/ui-kit";',
    "",
    valueDecl,
    "",
    "export default function Demo() {",
    "  const [value, setValue] = useState<DatePickerValue>(VALUE);",
    "  return (",
    h.indent(opening, 2),
    "  );",
    "}",
    "",
  ].join("\n");
};
