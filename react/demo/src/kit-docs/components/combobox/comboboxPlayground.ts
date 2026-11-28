import { createElement } from "react";
import { SURFACE_TONES, type TrueColor } from "@cjlapao/ui-kit";
import { HueSwatches } from "../../shared/HueControl";
import {
  controlSizeOptions,
  inputVariantOptions,
  panelCornerOptions,
  surfaceVariantOptions,
  validationStatusOptions,
} from "../../shared/options";
import type {
  EmitHelpers,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  OPTION_SETS,
  normalise,
  OPTION_SET_OPTIONS,
  accentSourceOf,
  caption,
  filteredRows,
  hoverModeOf,
  hoverToneOf,
  hueOf,
  loadingOf,
  optionSetOf,
  optionHoverToneProp,
  valueOf,
  variantOf,
  withOnSelectOf,
} from "./comboboxFixture";

/**
 * The one description of this page's levers: the controls column, what the
 * preview renders and what the Code view prints all come from this list, in
 * this order. A control the reader cannot see prints nothing; a control they
 * can see cannot be left out of the snippet.
 */

/** A hue picker that prints nothing while it sits on its own default. */
const hueField = (
  id: string,
  label: string,
  group: string,
  prop: string | null,
  autoLabel: string,
  when?: (state: PlaygroundState) => boolean,
): PlaygroundField => ({
  id,
  label,
  group,
  prop,
  kind: "custom",
  default: "",
  when,
  emit: (value) => {
    if (!prop) return null;
    const tone = String(value ?? "").trim();
    return tone === "" || tone === "none" ? null : `${prop}="${tone}"`;
  },
  render: ({ state, set }) =>
    createElement(HueSwatches, {
      value: (String(state[id] ?? "").trim() || undefined) as TrueColor | undefined,
      autoLabel,
      onSelect: (tone?: TrueColor) => set(id, tone ?? ""),
    }),
});

/** "both" prints the two props the component folds together (`Combobox.tsx:282`). */
const accentAttribute = (
  _value: string | number | boolean,
  state: PlaygroundState,
): string | null => {
  const hue = hueOf(state);
  if (!hue || hue === "none") return null;
  switch (accentSourceOf(state)) {
    case "color":
      return `color="${hue}"`;
    case "both":
      return `tone="${hue}"\ncolor="${hue}"`;
    case "neither":
      return null;
    default:
      return `tone="${hue}"`;
  }
};

/** The hover wash is one prop with three shapes, so one control owns the line. */
const hoverAttribute = (
  _value: string | number | boolean,
  state: PlaygroundState,
): string | null => {
  const asked = optionHoverToneProp(state);
  return asked === undefined ? null : `optionHoverTone="${asked}"`;
};

export const COMBOBOX_FIELDS: PlaygroundField[] = [
  // ── The field itself ───────────────────────────────────────────────────────────────
  {
    id: "optionSet",
    label: "Options",
    group: "entry",
    prop: null,
    kind: "choice",
    default: "regions",
    options: OPTION_SET_OPTIONS,
  },
  {
    // What the page opens holding, printed as the `useState` seed by the builder — the tag
    // itself is bound to the state variable, so this control must not also print an attribute.
    id: "value",
    label: "Entry holds",
    group: "entry",
    prop: null,
    kind: "text",
    default: "",
    placeholder: "Typed text",
  },
  {
    id: "placeholder",
    label: "Placeholder",
    group: "entry",
    kind: "text",
    default: "",
    placeholder: "Search regions…",
  },
  {
    id: "size",
    label: "Size",
    group: "entry",
    kind: "choice",
    default: "md",
    options: controlSizeOptions,
  },
  {
    id: "variant",
    label: "Entry style",
    group: "entry",
    kind: "choice",
    default: "flat",
    options: inputVariantOptions,
  },
  {
    id: "accentSource",
    label: "Accent arrives through",
    group: "entry",
    prop: null,
    kind: "choice",
    default: "tone",
    options: [
      { label: "tone", value: "tone" },
      { label: "color, the alias", value: "color" },
      { label: "Both", value: "both" },
      { label: "Neither — kit blue", value: "neither" },
    ],
    emit: accentAttribute,
  },
  // The hue swatches choose the colour; which prop carries it is the choice underneath.
  hueField("accent", "Accent", "entry", null, "None — kit blue"),
  hueField("inputFillTone", "Fill hue", "entry", "inputFillTone", "None — the variant's own fill"),
  hueField("optionSelectedTone", "Selected row hue", "entry", "optionSelectedTone", "None — the field's hue"),
  {
    id: "optionHoverMode",
    label: "Row wash",
    group: "entry",
    prop: null,
    kind: "choice",
    default: "auto",
    options: [
      { label: "Neutral", value: "auto" },
      { label: "Follows the selection", value: "selected" },
      { label: "Its own hue", value: "hue" },
    ],
    emit: hoverAttribute,
  },
  {
    // The prop itself is printed by `optionHoverMode`, which owns the line; this control
    // only names the hue, and it is a `custom` field so it prints nothing on its own.
    id: "optionHoverTone",
    label: "Row wash hue",
    group: "entry",
    prop: null,
    kind: "custom",
    default: "",
    when: (state) => hoverModeOf(state) === "hue",
    render: ({ state, set }) =>
      createElement(HueSwatches, {
        value: (hoverToneOf(state) || undefined) as TrueColor | undefined,
        autoLabel: "None — the neutral blend",
        onSelect: (tone?: TrueColor) => set("optionHoverTone", tone ?? ""),
      }),
  },
  {
    id: "validationStatus",
    label: "Validation",
    group: "entry",
    kind: "choice",
    default: "none",
    options: validationStatusOptions,
  },
  {
    id: "error",
    label: "error — the old flag",
    group: "entry",
    kind: "toggle",
    default: false,
  },
  {
    id: "leadingIcon",
    label: "Leading icon",
    group: "entry",
    kind: "choice",
    default: "",
    options: [
      { label: "None", value: "" },
      { label: "Search", value: "Search" },
      { label: "Globe", value: "Globe" },
      { label: "Rocket", value: "Rocket" },
    ],
  },
  {
    id: "lines",
    label: "Field height",
    group: "entry",
    kind: "choice",
    default: "",
    options: [
      { label: "Auto", value: "" },
      { label: "One line", value: "1" },
      { label: "Two lines", value: "2" },
    ],
    emit: (value) => {
      const raw = String(value ?? "").trim();
      return raw === "" ? null : `lines={${raw}}`;
    },
  },
  {
    id: "clearable",
    label: "Clearable",
    group: "entry",
    kind: "toggle",
    default: true,
  },

  // ── The card it opens ──────────────────────────────────────────────────────────────
  {
    id: "panelVariant",
    label: "Card surface",
    group: "popup",
    kind: "choice",
    default: "auto",
    options: [{ label: "Auto — follows the field", value: "auto" }, ...surfaceVariantOptions],
  },
  {
    id: "panelTone",
    label: "Card tone",
    group: "popup",
    kind: "choice",
    default: "auto",
    options: [
      { label: "Auto — neutral", value: "auto" },
      ...SURFACE_TONES.map((tone) => ({ label: tone, value: tone })),
    ],
  },
  {
    id: "panelCorner",
    label: "Card corner",
    group: "popup",
    kind: "choice",
    default: "auto",
    options: panelCornerOptions,
  },
  {
    id: "raisedSurface",
    label: "Raised surface",
    group: "popup",
    kind: "toggle",
    default: false,
  },
  {
    id: "visibleRows",
    label: "Rows before it scrolls",
    group: "popup",
    kind: "number",
    default: 6,
    min: 1,
    max: 12,
    step: 1,
  },
  {
    id: "listClassName",
    label: "Card classes",
    group: "popup",
    kind: "text",
    default: "",
    placeholder: "max-w-80",
  },
  {
    id: "className",
    label: "Field classes",
    group: "entry",
    kind: "text",
    default: "",
    placeholder: "w-64",
  },

  // ── What is happening to the list ──────────────────────────────────────────────────
  {
    id: "loading",
    label: "Loading",
    group: "states",
    kind: "toggle",
    default: false,
  },
  {
    id: "loadingMessage",
    label: "Loading copy",
    group: "states",
    kind: "text",
    default: "",
    placeholder: "Loading…",
    when: (state) => loadingOf(state),
  },
  {
    id: "emptyMessage",
    label: "Nothing-matches copy",
    group: "states",
    kind: "text",
    default: "",
    placeholder: "No matching options…",
  },
  {
    id: "disabled",
    label: "Disabled",
    group: "states",
    kind: "toggle",
    default: false,
  },
  {
    id: "readOnly",
    label: "Read-only",
    group: "states",
    kind: "toggle",
    default: false,
  },
  {
    // The builder prints the callback itself, next to the value it edits; a `custom` emit
    // here would print the same line twice.
    id: "withOnSelect",
    label: "Report a chosen row",
    group: "states",
    prop: null,
    kind: "toggle",
    default: false,
  },
];

export const comboboxConfig: PlaygroundConfig = {
  groups: [
    { id: "entry", title: "The field", defaultOpen: true },
    { id: "popup", title: "The card it opens" },
    { id: "states", title: "What the list is doing" },
  ],
  fields: COMBOBOX_FIELDS,
};

/** The option list, printed as the literal the component was handed. */
function optionsLiteral(state: PlaygroundState): string {
  const rows = OPTION_SETS[optionSetOf(state)];
  const lines = rows.map((raw) => {
    if (typeof raw === "string") return `  ${JSON.stringify(raw)},`;
    const row = normalise(raw);
    const entries: string[] = [`value: ${JSON.stringify(row.value)}`];
    if (row.label !== undefined) entries.push(`label: ${JSON.stringify(row.label)}`);
    if (row.description !== undefined)
      entries.push(`description: ${JSON.stringify(row.description)}`);
    if (row.icon !== undefined && typeof row.icon === "string")
      entries.push(`icon: ${JSON.stringify(row.icon)}`);
    if (row.disabled) entries.push("disabled: true");
    return `  { ${entries.join(", ")} },`;
  });
  return lines.length === 0 ? "[]" : `[\n${lines.join("\n")}\n]`;
}

const ON_CHANGE = "onChange={setValue}";

/** What the field opens holding — the page's own state, not the reader's typing. */
const seedLiteral = (state: PlaygroundState): string =>
  JSON.stringify(valueOf(state));

export function comboboxCode({
  state,
  h,
}: {
  state: PlaygroundState;
  h: EmitHelpers;
}): string {
  const set = optionSetOf(state);
  const matches = filteredRows(set, valueOf(state)).length;

  const optionsComment =
    set === "none"
      ? "// No options at all — the field stays a free-text entry, which is the difference from a Select."
      : set === "regions"
        ? "// Rich rows: a label, a sub-line, an icon — and one nobody may choose."
        : set === "kinds"
          ? "// Bare strings are shorthand for { value }, so the label is the value."
          : "// Bare strings are shorthand for { value }.";

  const attributes = [
    "options={OPTIONS}",
    "value={value}",
    ON_CHANGE,
    ...(withOnSelectOf(state)
      ? ['onSelect={(option) => setChosen(`${option.label ?? option.value} · ${option.value}`)}']
      : []),
    ...h.props({ fields: COMBOBOX_FIELDS }),
  ];

  const held = valueOf(state);
  const note =
    held !== "" && matches === 0
      ? `// ${held} matches none of the rows, and the field keeps it anyway.`
      : held === ""
        ? `// A ${variantOf(state)} field with nothing in it yet.`
        : `// A ${variantOf(state)} field holding ${JSON.stringify(held)}.`;

  const body = [
    note,
    optionsComment,
    `const OPTIONS: ComboboxOption[] = ${optionsLiteral(state)};`,
    "",
    `const [value, setValue] = useState(${seedLiteral(state)});`,
    'const [chosen, setChosen] = useState("Nothing chosen yet");',
    "",
    "return (",
    '  <div className="flex w-full max-w-sm flex-col gap-2">',
    h.indent(h.element("Combobox", attributes, 2), 4),
    '    <p className="text-xs text-neutral-500">Chosen: {chosen}</p>',
    "  </div>",
    ");",
  ].join("\n");

  // Assembled by hand rather than through the default `<Tag … />` path: the option list is
  // a literal the reader needs to see in full, and `onChange` is the one required callback
  // the snippet must spell out next to the value it edits.
  return [
    'import { Combobox } from "@cjlapao/ui-kit";',
    'import type { ComboboxOption } from "@cjlapao/ui-kit";',
    'import { useState } from "react";',
    "",
    "export default function RegionField() {",
    h.indent(body, 2),
    "}",
  ].join("\n");
}

export { caption as comboboxCaption };
