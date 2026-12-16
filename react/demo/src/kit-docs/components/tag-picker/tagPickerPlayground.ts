import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
} from "../../shared/playground/schema";
import type { InputVariant, TrueColor } from "@cjlapao/ui-kit";
import {
  controlSizeOptions,
  glowIntensityOptions,
  inputVariantOptions,
  panelCornerOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import {
  DEFAULT_PICKED,
  DEFAULT_SELECTION,
  DEFAULT_SHAPE,
  IDS,
  NONE,
  SHAPE_LABELS,
  allowCreateOf,
  itemsLiteral,
  keepNewOf,
  multiOf,
  shapeOf,
  valueOf,
} from "./tagPickerFixture";

/**
 * The controls for the Tag Picker page.
 *
 * TagPicker is the one multi-select in the kit that is *only* controlled: `value` and
 * `onChange` are both required, and the free-text entries `allowCreate` makes are
 * stored in that same array as raw strings, which is why the stage holds the array and
 * prints what the component does with it rather than pretending the page is stateless.
 *
 * The set is chosen by one question: can the reader see the consequence in the DOM? So
 * `tagLimit` is here (it decides how many pills are painted and whether a `+N` button
 * exists) and `gradientFrom`/`gradientTo` are not (they move one colour in a decorative
 * box-shadow). `value`/`onChange` are the builder's own pair, printed with the items
 * declaration; no control prints half of the contract.
 */

const VARIANT_LABELS: Record<InputVariant, string> = {
  flat: "flat — a border, no lift",
  elevated: "elevated — a shadow under the box",
  ghost: "ghost — nothing until the pointer arrives",
  underline: "underline — a rule, no box at all",
  glass: "glass — sheer, blurred, and the popup follows it",
  gradient: "gradient — the only variant that paints a glow",
};

const SURFACE_LABELS: Record<string, string> = {
  auto: "auto — the card follows the field’s own variant",
  none: "none — the list floats with no card",
  elevated: "elevated — a raised card",
  outlined: "outlined — a real hairline",
  subtle: "subtle — a shadow, no visible edge",
  tonal: "tonal — the tone as a border",
  default: "default — frosted and heavy",
  glass: "glass — sheer and blurred",
  simple: "simple — flat, no ring",
  "liquid-glass": "liquid-glass — the deepest blur",
};

const CORNER_LABELS: Record<string, string> = {
  auto: "auto — the theme’s field corner",
  none: "none — square",
  rounded: "rounded — the theme’s one step",
  "rounded-sm": "rounded-sm",
  "rounded-md": "rounded-md",
  "rounded-lg": "rounded-lg",
  "rounded-xl": "rounded-xl",
};

const PANEL_CORNER_LABELS: Record<string, string> = {
  ...CORNER_LABELS,
  auto: "auto — one step tighter than the field",
};

const GLOW_LABELS: Record<string, string> = {
  subtle: "subtle — a hint at rest",
  soft: "soft",
  medium: "medium",
  strong: "strong — the loudest the kit allows",
};

const VALIDATION_LABELS = {
  none: "none — the field is not answering anyone",
  error: "error — aria-invalid and the status colour",
  success: "success — the settled, valid look",
};

const SHAPE_OPTIONS = Object.entries(SHAPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const SELECTION_OPTIONS = [
  { value: NONE, label: "nothing yet — the field shows its placeholder word" },
  ...IDS.map((id) => ({ value: id, label: id })),
];

const fixed = (options: readonly { value: string; label: string }[]) =>
  options.map((option) => ({ value: option.value, label: option.label }));

const labelled = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/** A hue control whose unset value means *do not pass the prop at all*. */
const hueField = (
  id: string,
  label: string,
  group: string,
  prop: string,
  autoLabel: string,
): PlaygroundField => ({
  id,
  label,
  group,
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

/** A piece of caller text that prints only while the box holds something. */
const wordsField = (
  id: string,
  label: string,
  prop: string,
  placeholder: string,
): PlaygroundField => ({
  id,
  label,
  group: "words",
  kind: "text",
  prop,
  default: "",
  placeholder,
  emit: (value, _state, h) => (value === "" ? null : `${prop}=${h.lit(value)}`),
});

/** Props whose line the builder writes itself, so `h.props` must skip them. */
const BUILDER_OWNED = new Set(["shape", "selection", "pickedCount", "keepNew"]);

export const tagPickerConfig: PlaygroundConfig = {
  groups: [
    { id: "list", title: "What the list holds", defaultOpen: true },
    { id: "picking", title: "What is in value, and how", defaultOpen: true },
    { id: "views", title: "Which view it draws", defaultOpen: true },
    { id: "field", title: "What the field wears" },
    { id: "popup", title: "What the popup wears" },
    { id: "states", title: "When the field cannot be used" },
    { id: "words", title: "The words the kit supplies" },
  ],

  fields: [
    // ── The list. ───────────────────────────────────────────────────────────
    {
      id: "shape",
      label: "items — what each row carries",
      group: "list",
      kind: "choice",
      prop: null,
      default: DEFAULT_SHAPE,
      options: SHAPE_OPTIONS,
    },
    {
      id: "allowCreate",
      label: "allowCreate — a Create row for a word that matches nothing",
      group: "list",
      kind: "toggle",
      prop: "allowCreate",
      docDefault: false,
      default: false,
    },
    {
      id: "keepNew",
      label: "onCreateItem — let the page keep the new label itself",
      group: "list",
      kind: "toggle",
      prop: null,
      default: false,
      // Without `allowCreate` there is no Create row to hand over.
      when: (state) => allowCreateOf(state),
    },
    {
      id: "normalize",
      label: "normalizeValue — what lands in value, upper-cased",
      group: "list",
      kind: "toggle",
      prop: null,
      default: false,
      emit: (value) =>
        value ? "normalizeValue={(v) => v.toUpperCase()}" : null,
    },

    // ── The array. ──────────────────────────────────────────────────────────
    {
      id: "multi",
      label: "multi — off means picking replaces instead of adds",
      group: "picking",
      kind: "toggle",
      prop: "multi",
      docDefault: true,
      default: true,
    },
    {
      id: "pickedCount",
      label: "value — how many ids the array holds",
      group: "picking",
      kind: "number",
      prop: null,
      default: DEFAULT_PICKED,
      min: 0,
      max: IDS.length,
      step: 1,
      // A single-select array holds one id; the count control would lie about it.
      when: (state) => multiOf(state),
    },
    {
      id: "selection",
      label: "value — which single id the array holds",
      group: "picking",
      kind: "choice",
      prop: null,
      default: DEFAULT_SELECTION,
      options: SELECTION_OPTIONS,
      // Only meaningful once `multi` is off.
      when: (state) => !multiOf(state),
    },
    {
      id: "tagLimit",
      label: "tagLimit — pills painted before the rest hide behind +N",
      group: "picking",
      kind: "number",
      prop: "tagLimit",
      docDefault: 3,
      default: 3,
      min: 0,
      max: IDS.length,
      step: 1,
    },
    {
      id: "highlightNew",
      label: "highlightNew — the hue a pill added after mount wears",
      group: "picking",
      kind: "toggle",
      prop: "highlightNew",
      docDefault: true,
      default: true,
    },
    {
      id: "readOnly",
      label: "readOnly — nothing can be added or removed",
      group: "picking",
      kind: "toggle",
      prop: "readOnly",
      docDefault: false,
      default: false,
    },

    // ── The view. ───────────────────────────────────────────────────────────
    {
      id: "format",
      label:
        "format — the rung the field and its popup draw themselves for, thumb-sized from here down",
      group: "views",
      kind: "choice",
      prop: "format",
      docDefault: "desktop",
      default: "desktop",
      options: fixed([
        { value: "desktop", label: "Desktop — the card hung from the field, as always" },
        { value: "tablet", label: "Tablet — the same card, two pills before +N" },
        { value: "mobile", label: "Mobile — the popup becomes a sheet on the bottom edge" },
      ]),
    },

    // ── The field. ──────────────────────────────────────────────────────────
    {
      id: "variant",
      label: "variant — the field surface, shared with Input and Select",
      group: "field",
      kind: "choice",
      prop: "variant",
      docDefault: "flat",
      default: "flat",
      options: fixed(
        inputVariantOptions.map((option) => ({
          value: option.value,
          label: VARIANT_LABELS[option.value as InputVariant] ?? option.label,
        })),
      ),
    },
    {
      id: "size",
      label: "size — the shared control scale",
      group: "field",
      kind: "choice",
      prop: "size",
      docDefault: "md",
      default: "md",
      options: fixed(controlSizeOptions),
    },
    hueField(
      "tone",
      "tone — the hue the focus border, ring and picked rows wear",
      "field",
      "tone",
      "The theme’s accent",
    ),
    hueField(
      "inputFillTone",
      "inputFillTone — the field’s own fill, when it disagrees with tone",
      "field",
      "inputFillTone",
      "No fill of its own",
    ),
    hueField(
      "itemColor",
      "itemColor — the hue the pills wear",
      "field",
      "itemColor",
      "Follow the field’s tone",
    ),
    {
      id: "validationStatus",
      label: "validationStatus — what the field is telling the user about itself",
      group: "field",
      kind: "choice",
      prop: "validationStatus",
      docDefault: "none",
      default: "none",
      options: labelled(VALIDATION_LABELS),
    },
    {
      id: "glowIntensity",
      label: "glowIntensity — how loud that glow is",
      group: "field",
      kind: "choice",
      prop: "glowIntensity",
      docDefault: "subtle",
      default: "subtle",
      // Only `gradient` paints a glow to talk about.
      when: (state) => String(state.variant ?? "") === "gradient",
      options: fixed(
        glowIntensityOptions.map((option) => ({
          value: option.value,
          label: GLOW_LABELS[option.value] ?? option.label,
        })),
      ),
    },
    {
      id: "className",
      label: "className — extra classes, and only on the field body",
      group: "field",
      kind: "text",
      prop: "className",
      default: "",
      placeholder: "mt-4",
    },

    // ── The popup. ──────────────────────────────────────────────────────────
    {
      id: "panelVariant",
      label: "panelVariant — the card the list sits on",
      group: "popup",
      kind: "choice",
      prop: "panelVariant",
      docDefault: "auto",
      default: "auto",
      options: fixed(
        [{ value: "auto", label: SURFACE_LABELS.auto }].concat(
          surfaceVariantOptions.map((option) => ({
            value: option.value,
            label: SURFACE_LABELS[option.value] ?? option.label,
          })),
        ),
      ),
    },
    {
      id: "panelCorner",
      label: "panelCorner — the card’s radius, its own decision",
      group: "popup",
      kind: "choice",
      prop: "panelCorner",
      docDefault: "auto",
      default: "auto",
      options: fixed(
        panelCornerOptions.map((option) => ({
          value: option.value,
          label: PANEL_CORNER_LABELS[option.value] ?? option.label,
        })),
      ),
    },
    {
      id: "raisedSurface",
      label: "raisedSurface — keep a tinted card visible on its own colour",
      group: "popup",
      kind: "toggle",
      prop: "raisedSurface",
      docDefault: false,
      default: false,
    },
    hueField(
      "optionSelectedTone",
      "optionSelectedTone — the hue the picked rows wear, inside the popup",
      "popup",
      "optionSelectedTone",
      "Follow the field’s tone",
    ),
    hueField(
      "optionHoverTone",
      "optionHoverTone — the wash an unpicked row wears under the cursor",
      "popup",
      "optionHoverTone",
      "The kit’s own neutral blend",
    ),

    // ── States. ─────────────────────────────────────────────────────────────
    {
      id: "loading",
      label: "loading — the list is not ready, so the field will not open",
      group: "states",
      kind: "toggle",
      prop: "loading",
      docDefault: false,
      default: false,
    },
    {
      id: "disabled",
      label: "disabled — the field is switched off",
      group: "states",
      kind: "toggle",
      prop: "disabled",
      docDefault: false,
      default: false,
    },

    // ── The words. ──────────────────────────────────────────────────────────
    wordsField(
      "placeholder",
      "placeholder — what the field says while value is empty; empty asks for the kit’s own words",
      "placeholder",
      "Select…",
    ),
    wordsField(
      "searchPlaceholder",
      "searchPlaceholder — the word inside the search box",
      "searchPlaceholder",
      "Search…",
    ),
    wordsField(
      "emptyMessage",
      "emptyMessage — the sentence for a list that was never given any rows",
      "emptyMessage",
      "No items found.",
    ),
    wordsField(
      "loadingMessage",
      "loadingMessage — the sentence beside the spinner",
      "loadingMessage",
      "Loading…",
    ),
  ],
};

/** The prop lines the builder does not have to write by hand. */
const TAG_PICKER_FIELDS = tagPickerConfig.fields.filter(
  (field: PlaygroundField) => !BUILDER_OWNED.has(field.id),
);

export function tagPickerCode({ state, h }: PlaygroundCodeContext): string {
  const multi = multiOf(state);
  const shape = shapeOf(state);

  const optionsName = "OPTIONS";
  const attrs: string[] = [`items={${optionsName}}`, "value={value}", "onChange={setValue}"];

  const declarations: string[] = [
    `  const [value, setValue] = useState<string[]>(${JSON.stringify(
      valueOf(state),
    )});`,
  ];
  if (keepNewOf(state)) {
    declarations.push("  const [created, setCreated] = useState<string[]>([]);");
    attrs.push("onCreateItem={(label) => setCreated([...created, label])}");
  }

  attrs.push(
    ...h.props({ fields: TAG_PICKER_FIELDS }),
  );

  const lines: string[] = [
    'import { useState } from "react";',
    'import { CustomIcon, TagPicker, type TagPickerItem } from "@cjlapao/ui-kit";',
    "",
    `const ${optionsName}: TagPickerItem[] = ${itemsLiteral(state)}`,
    "",
    "export default function Demo() {",
    ...declarations,
    "",
    "  return (",
  ];
  if (shape === "empty") {
    lines.push(
      "    // Nothing was handed over: the popup renders the kit’s own empty",
      "    // sentence rather than a box of nothing.",
    );
  }
  if (allowCreateOf(state) && !keepNewOf(state)) {
    lines.push(
      "    // No onCreateItem: a confirmed word goes straight into value through",
      "    // onChange, which is why it can come back as text the list never knew.",
    );
  }
  if (multi) {
    lines.push(
      "    // multi is the default: picking adds to value, the popup stays open,",
      "    // and every pill gets its own remove button.",
    );
  } else {
    lines.push(
      "    // multi off: value is still the array the API asks for, it simply",
      "    // holds one id and the pills carry no remove button.",
    );
  }
  lines.push(h.indent(h.element("TagPicker", attrs, 0), 4));
  lines.push("  );", "}");
  return lines.join("\n");
}

export { TAG_PICKER_FIELDS };
