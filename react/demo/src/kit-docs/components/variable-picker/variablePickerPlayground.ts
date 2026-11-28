import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
} from "../../shared/playground/schema";
import type { OptionRowTone, TrueColor } from "@cjlapao/ui-kit";
import {
  controlSizeOptions,
  panelCornerOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import {
  DEFAULT_SHAPE,
  SHAPE_LABELS,
  closableOf,
  groupsLiteral,
  resolveOf,
  shapeOf,
  type Shape,
} from "./variablePickerFixture";

/**
 * The controls for the Variable Picker page.
 *
 * The rule the whole set obeys: a control exists only if the reader can see its
 * consequence on the card. So `resolve` is here (rows gain or lose a value span, a
 * secret's dots and a missing one's rose) and `groups`' contents are summarised by one
 * `shape` choice rather than a form per variable — the data is the caller's, and the
 * interesting part is what the card does with it.
 */

const SURFACE_LABELS: Record<string, string> = {
  none: "none — the card wears no surface of its own",
  elevated: "elevated — a shadow under the card",
  outlined: "outlined — a real hairline",
  subtle: "subtle — a shadow, no visible edge",
  tonal: "tonal — the tone as a border",
  default: "default — frosted and heavy",
  glass: "glass — sheer, blurred, and the search box follows it",
  simple: "simple — flat, no ring",
  "liquid-glass": "liquid-glass — the deepest blur",
};

const PANEL_TONE_LABELS: Record<string, string> = {
  auto: "auto — the field default, which is no tint",
  none: "none — the card stays untinted",
  blue: "blue",
  emerald: "emerald",
  amber: "amber",
  rose: "rose",
  violet: "violet",
  slate: "slate",
};

/** One button beside the swatches: the wash may follow the row's own hue. */
const HOVER_LABELS: Record<string, string> = {
  selected: "selected — the hue the group already wears",
};

const SHAPE_OPTIONS = Object.entries(SHAPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const fixed = (options: readonly { value: string; label: string }[]) =>
  options.map((option) => ({ value: option.value, label: option.label }));

const labelled = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/** A hue control whose unset value means *do not pass the prop at all*. */
const hueField = (
  id: string,
  label: string,
  prop: string,
  autoLabel: string,
): PlaygroundField => ({
  id,
  label,
  group: "colour",
  kind: "custom",
  prop,
  default: "",
  render: ({ state, set }) =>
    createElement(HueSwatches, {
      value: (String(state[id] ?? "") || undefined) as TrueColor | undefined,
      onSelect: (hue) => set(id, hue ?? ""),
      autoLabel,
    }),
  emit: (value) => (value === "" ? null : `${prop}=${JSON.stringify(value)}`),
});

/**
 * The row wash gets one button more than a hue picker: `"selected"`, which asks for
 * the hue the row's group already wears rather than naming a colour twice.
 */
const hoverField = (): PlaygroundField => ({
  id: "optionHoverTone",
  label:
    "optionHoverTone — the hue the rows wash with under the pointer",
  group: "colour",
  kind: "custom",
  prop: "optionHoverTone",
  default: "",
  render: ({ state, set }) => {
    const value = String(state.optionHoverTone ?? "");
    return createElement(
      "div",
      { className: "space-y-2" },
      createElement(
        "div",
        { className: "flex flex-wrap gap-1.5" },
        labelled(HOVER_LABELS).map((option) =>
          createElement(
            "button",
            {
              key: option.value || "auto",
              type: "button",
              "aria-pressed": value === option.value,
              onClick: () => set("optionHoverTone", option.value),
              className: `rounded-md border px-3 py-1 text-xs ${
                value === option.value
                  ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
                  : "border-neutral-300 dark:border-neutral-700"
              }`,
            },
            option.label,
          ),
        ),
      ),
      createElement(HueSwatches, {
        value:
          value === "" || value === "selected"
            ? undefined
            : (value as TrueColor),
        onSelect: (hue) => set("optionHoverTone", hue ?? ""),
        autoLabel: "Auto — the neutral blend",
      }),
    );
  },
  emit: (value) =>
    value === "" ? null : `optionHoverTone=${JSON.stringify(value as OptionRowTone)}`,
});

/** Caller text that prints only while the box holds something. */
const wordsField = (
  id: string,
  label: string,
  prop: string,
  placeholder: string,
  group: string,
): PlaygroundField => ({
  id,
  label,
  group,
  kind: "text",
  prop,
  default: "",
  placeholder,
  emit: (value, _state, h) => (value === "" ? null : `${prop}=${h.lit(value)}`),
});

/** Props whose line the builder writes itself, so `h.props` must skip them. */
const BUILDER_OWNED = new Set(["shape", "resolve", "closable"]);

export const variablePickerConfig: PlaygroundConfig = {
  groups: [
    { id: "list", title: "What the card was handed", defaultOpen: true },
    { id: "colour", title: "What the card wears", defaultOpen: true },
    { id: "card", title: "The card itself" },
    { id: "words", title: "The words the kit supplies" },
  ],
  fields: [
    {
      id: "shape",
      label: "What the card was handed",
      group: "list",
      kind: "choice",
      prop: null,
      default: DEFAULT_SHAPE as Shape,
      options: SHAPE_OPTIONS,
    },
    {
      id: "resolve",
      label: "resolve — every row prints the value the caller resolves",
      group: "list",
      kind: "toggle",
      prop: null,
      default: true,
    },
    wordsField(
      "initialSearch",
      "initialSearch — the box opens already typed in",
      "initialSearch",
      "region",
      "list",
    ),
    hueField(
      "tone",
      "tone — the hue the tabs, the rings and any unhued group wear",
      "tone",
      "Blue — the component’s own default",
    ),
    hoverField(),
    hueField(
      "inputFillTone",
      "inputFillTone — the search box’s own fill, apart from the card",
      "inputFillTone",
      "None — whatever the card’s variant paints",
    ),
    {
      id: "variant",
      label: "variant — the card’s own surface",
      group: "card",
      kind: "choice",
      prop: "variant",
      default: "elevated",
      options: fixed(
        surfaceVariantOptions.map((option) => ({
          value: option.value,
          label: SURFACE_LABELS[option.value] ?? option.label,
        })),
      ),
    },
    {
      id: "panelTone",
      label: "panelTone — the tint the card itself wears",
      group: "card",
      kind: "choice",
      prop: "panelTone",
      default: "auto",
      options: labelled(PANEL_TONE_LABELS),
    },
    {
      id: "corner",
      label: "corner — the card’s radius",
      group: "card",
      kind: "choice",
      prop: "corner",
      default: "auto",
      options: fixed(panelCornerOptions),
    },
    {
      id: "size",
      label: "size — the scale of the search field inside the card",
      group: "card",
      kind: "choice",
      prop: "size",
      default: "md",
      options: fixed(controlSizeOptions),
    },
    {
      id: "raisedSurface",
      label: "raisedSurface — force the card’s first depth step",
      group: "card",
      kind: "toggle",
      prop: "raisedSurface",
      default: false,
    },
    {
      id: "closable",
      label: "onClose — the header can be closed and Escape is armed",
      group: "card",
      kind: "toggle",
      prop: null,
      default: true,
    },
    wordsField(
      "title",
      "title — the header’s own words",
      "title",
      "Insert a token",
      "words",
    ),
    wordsField(
      "className",
      "className — extra classes on the card",
      "className",
      "mt-4",
      "words",
    ),
  ],
};

/** The prop lines the builder does not have to write by hand. */
export const VARIABLE_PICKER_FIELDS = variablePickerConfig.fields.filter(
  (field: PlaygroundField) => !BUILDER_OWNED.has(field.id),
);

export function variablePickerCode({
  state,
  h,
}: PlaygroundCodeContext): string {
  const closable = closableOf(state);
  const withResolve = resolveOf(state);
  const shape = shapeOf(state);

  const attrs: string[] = ["groups={GROUPS}"];
  const declarations: string[] = [
    '  const [chosen, setChosen] = useState("");',
  ];
  if (closable) {
    declarations.unshift("  const [open, setOpen] = useState(true);");
    attrs.push("onClose={() => setOpen(false)}");
  }
  attrs.push("onSelect={(variable) => setChosen(variable.fullToken)}");
  if (withResolve) {
    attrs.push("resolve={resolveVariable}");
  }
  attrs.push(...h.props({ fields: VARIABLE_PICKER_FIELDS }));

  // `SmartVariable` is only named by the resolver the page writes, so it joins the
  // import list exactly when that function is printed — never as an unused import.
  const kitTypes = ["  type SmartVariableGroup,"];
  if (withResolve) kitTypes.unshift("  type SmartVariable,");
  const prelude: string[] = [
    'import { useState } from "react";',
    "import {",
    "  VariablePicker,",
    ...kitTypes,
    "} from \"@cjlapao/ui-kit\";",
    "",
    `const GROUPS: SmartVariableGroup[] = ${groupsLiteral(state)}`,
  ];
  if (withResolve) {
    prelude.push(
      "",
      "// The caller owns what a value means; the component only prints what comes",
      "// back, and masks a secret itself.",
      "const resolveVariable = (variable: SmartVariable) =>",
      "  variable.value",
      "    ? { state: \"resolved\", value: variable.value }",
      "    : { state: \"missing\", value: \"\" };",
    );
  }

  const lines: string[] = [...prelude, "",
    "export default function Demo() {",
    ...declarations,
    "",
  ];

  if (closable) {
    lines.push(
      "  // Only onClose arms anything: without it the header has no button and",
      "  // Escape is inert, so a page that renders the card open forever can omit it.",
      "  if (!open) {",
      '    return (\n      <button type="button" onClick={() => setOpen(true)}>\n        Insert variable\n      </button>\n    );',
      "  }",
      "",
    );
  } else {
    lines.push(
      "  // No onClose: the header renders no close button, and the Escape ladder",
      "  // has nothing to ladder down to.",
      "",
    );
  }

  if (!withResolve) {
    lines.push(
      "  // No resolve: a row is its label, its description and its token badge.",
      "  // Nothing here can say whether the variable has a value at all.",
      "",
    );
  }
  if (shape === "none") {
    lines.push(
      "  // groups is empty: no tabs, and the card holds the kit’s own",
      "  // “No variables available.” line where the list would be.",
      "",
    );
  }
  if (shape === "blank") {
    lines.push(
      "  // A group with no variables still gets a tab; its panel holds the kit’s",
      "  // “No drafts variables.” rather than an empty box.",
      "",
    );
  }

  lines.push("  return (");
  lines.push("    <>");
  lines.push(h.indent(h.element("VariablePicker", attrs, 0), 6));
  lines.push(
    '      <p className="mt-3 font-mono text-xs">',
    '        {chosen || "Nothing chosen yet"}',
    "      </p>",
    "    </>",
    "  );",
    "}",
  );
  return lines.join("\n");
}
