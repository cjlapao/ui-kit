import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
} from "../../shared/playground/schema";
import type { InputVariant, PickerItem, TrueColor } from "@cjlapao/ui-kit";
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
  FILTER_LABEL,
  IDS,
  ROWS,
  SHAPE_LABELS,
  allowCreateOf,
  filterOf,
  hasGroups,
  itemsOf,
  multiOf,
  pickedIdsOf,
  shapeOf,
} from "./pickerFixture";

/**
 * The controls for the Picker page.
 *
 * Picker has more props than any other field in the kit — forty-two — so the set
 * here is chosen by one question: can the stage *show* the consequence? Every
 * control whose value the reader can see in the DOM is here (the trigger's
 * `aria-expanded`, the popup's `role="listbox"`, the rows' `aria-selected`, the
 * search box's placeholder, the chips and their `+N`), and the ones that only move
 * a colour nobody can point at are not.
 *
 * Two props are deliberately absent. `selectedId`/`onSelect` and
 * `selectedIds`/`onMultiChange` are the two halves of one contract — which half the
 * field uses follows `multi` — so the builder prints the pair rather than letting a
 * control print a half-sentence. And the popup's open state is not a prop at all:
 * the reader opens it by clicking, which is the only honest way to demonstrate a
 * component that owns that state.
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
  { value: "none", label: "nothing yet — the trigger shows its placeholder" },
  ...ROWS.map((row) => ({ value: row.id, label: row.title })),
];

const fixed = (options: readonly { value: string; label: string }[]) =>
  options.map((option) => ({ value: option.value, label: option.label }));

const labelled = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/**
 * The theme engine's ladder, spelled out. Not a Picker-private list — the same
 * three rungs every component with views answers to, and each label says what
 * that rung does to *this* control rather than restating the word.
 */
const FORMAT_OPTIONS = fixed([
  { value: "desktop", label: "Desktop — the card hung from the field, as always" },
  { value: "tablet", label: "Tablet — the same card, dressed for thumbs" },
  { value: "mobile", label: "Mobile — the popup becomes a sheet on the bottom edge" },
]);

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

export const pickerConfig: PlaygroundConfig = {
  groups: [
    { id: "list", title: "What the list holds", defaultOpen: true },
    { id: "picking", title: "What is picked, and how", defaultOpen: true },
    { id: "views", title: "Which view it draws", defaultOpen: true },
    { id: "field", title: "What the trigger wears" },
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
      id: "defaultFilter",
      label: "defaultFilter — open on one slice of the list, with a toggle to leave it",
      group: "list",
      kind: "toggle",
      prop: null,
      default: false,
    },

    // ── Picking. ────────────────────────────────────────────────────────────
    {
      id: "multi",
      label: "multi — let more than one row be picked",
      group: "picking",
      kind: "toggle",
      prop: "multi",
      default: false,
    },
    {
      id: "selection",
      label: "selectedId — the row that is picked",
      group: "picking",
      kind: "choice",
      prop: null,
      default: DEFAULT_SELECTION,
      // `multi` swaps the whole selection contract, so this control is off the page
      // while the other one is on it.
      when: (state) => !multiOf(state),
      options: SELECTION_OPTIONS,
    },
    {
      id: "pickedCount",
      label: "selectedIds — how many rows are picked",
      group: "picking",
      kind: "number",
      prop: null,
      default: DEFAULT_PICKED,
      min: 0,
      max: IDS.length,
      when: multiOf,
    },
    {
      id: "maxPillsShown",
      label: "maxPillsShown — chips on the trigger before the count takes over",
      group: "picking",
      kind: "number",
      prop: "maxPillsShown",
      docDefault: 3,
      default: 3,
      min: 0,
      max: IDS.length,
      when: multiOf,
    },
    {
      id: "groupSelectable",
      label: "groupSelectable — a header picks or clears its whole group",
      group: "picking",
      kind: "toggle",
      prop: "groupSelectable",
      docDefault: false,
      default: false,
      when: (state) => multiOf(state) && hasGroups(state),
    },
    {
      id: "allowCreate",
      label:
        "allowCreate — offer the typed value when no row carries it, as a row of the list",
      group: "picking",
      kind: "toggle",
      prop: "allowCreate",
      docDefault: false,
      default: false,
      // The row is a state of the *search*, not of the field: the switch only says
      // the offer is allowed, and the popup decides whether anything is missing.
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
      options: FORMAT_OPTIONS,
    },

    // ── The trigger. ────────────────────────────────────────────────────────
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
      id: "tone",
      label: "tone — the hue the focus border, ring and picked rows wear",
      group: "field",
      kind: "custom",
      prop: "tone",
      default: "blue",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (String(state.tone ?? "") || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("tone", hue ?? ""),
          autoLabel: "Blue — the kit’s own default",
        }),
      emit: (value) =>
        value === "" || value === "blue" ? null : `tone=${JSON.stringify(value)}`,
    },
    hueField(
      "inputFillTone",
      "inputFillTone — a hue for the fill alone, when it should disagree with tone",
      "field",
      "inputFillTone",
      "The variant’s own fill",
    ),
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
    {
      id: "corner",
      label: "corner — the trigger’s radius on the shared scale",
      group: "field",
      kind: "choice",
      prop: "corner",
      docDefault: "auto",
      default: "auto",
      options: fixed(
        panelCornerOptions.map((option) => ({
          value: option.value,
          label: CORNER_LABELS[option.value] ?? option.label,
        })),
      ),
    },
    {
      id: "leadingIcon",
      label: "leadingIcon — one icon for the trigger, whoever is picked",
      group: "field",
      kind: "text",
      prop: "leadingIcon",
      default: "",
      placeholder: "Server",
      emit: (value, _state, h) =>
        value === "" ? null : `leadingIcon=${h.lit(value)}`,
    },
    {
      id: "hideCaret",
      label: "hideCaret — drop the arrow, keep the button and its behaviour",
      group: "field",
      kind: "toggle",
      prop: "hideCaret",
      docDefault: false,
      default: false,
    },
    {
      id: "lines",
      label: "lines — hold the second line even before anything is picked",
      group: "field",
      kind: "custom",
      prop: "lines",
      default: "",
      render: ({ state, set }) => {
        const current = String(state.lines ?? "");
        const choices: { value: string; label: string }[] = [
          { value: "", label: "Let the rows decide" },
          { value: "1", label: "One line" },
          { value: "2", label: "Two lines" },
        ];
        return createElement(
          "div",
          { className: "flex flex-wrap gap-1" },
          choices.map((choice) =>
            createElement(
              "button",
              {
                key: choice.value || "auto",
                type: "button",
                "aria-label": choice.label,
                "aria-pressed": current === choice.value,
                onClick: () => set("lines", choice.value),
                className:
                  current === choice.value
                    ? "rounded-md bg-blue-600 px-2 py-1 text-xs font-medium text-white"
                    : "rounded-md border border-black/10 px-2 py-1 text-xs text-neutral-600 hover:bg-black/5 dark:border-white/10 dark:text-neutral-300 dark:hover:bg-white/5",
              },
              choice.label,
            ),
          ),
        );
      },
      emit: (value) =>
        value === "" || value === undefined || value === null
          ? null
          : `lines={${Number(value)}}`,
    },
    {
      id: "className",
      label: "className — classes for the trigger box",
      group: "field",
      kind: "text",
      prop: "className",
      default: "",
      placeholder: "mt-4",
      emit: (value, _state, h) =>
        value === "" ? null : `className=${h.lit(value)}`,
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
      label: "loading — the list is not ready, so the trigger will not open",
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
    {
      id: "validationStatus",
      label: "validationStatus — what the field is telling the user about itself",
      group: "states",
      kind: "choice",
      prop: "validationStatus",
      docDefault: "none",
      default: "none",
      options: labelled(VALIDATION_LABELS),
    },
    {
      id: "glowIntensity",
      label: "glowIntensity — how loud that glow is",
      group: "states",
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

    // ── The words. ──────────────────────────────────────────────────────────
    wordsField(
      "placeholder",
      "placeholder — what the trigger says while nothing is picked; empty asks for the kit’s own words",
      "placeholder",
      "Select an item…",
    ),
    wordsField(
      "searchPlaceholder",
      "searchPlaceholder — the hint inside the search box; empty asks for the kit’s own words",
      "searchPlaceholder",
      "Search…",
    ),
    wordsField(
      "emptyMessage",
      "emptyMessage — the sentence for a list with no items; empty asks for the kit’s own",
      "emptyMessage",
      "No items found.",
    ),
  ],
};

export const PICKER_FIELDS = pickerConfig.fields;

/**
 * Printed by the builder, so `h.props` must not print them as well. `allowCreate`
 * is here for the same reason the selection pairs are: the flag alone is half a
 * sentence, because the value a reader adds is only kept if the caller takes
 * `onCreateItem` — so the two print together, with the catalogue that receives it.
 */
const BUILDER_OWNED = new Set([
  "shape",
  "selection",
  "pickedCount",
  "defaultFilter",
  "allowCreate",
]);

/** One row of the items array, printed the way the caller would write it. */
function itemLiteral(item: PickerItem): string {
  const parts: string[] = [`id: ${JSON.stringify(item.id)}`];
  const row = ROWS.find((each) => each.id === item.id);
  if (item.title) parts.push(`title: ${JSON.stringify(item.title)}`);
  if (item.subtitle) parts.push(`subtitle: ${JSON.stringify(item.subtitle)}`);
  if (item.description) parts.push(`description: ${JSON.stringify(item.description)}`);
  if (item.group) parts.push(`group: ${JSON.stringify(item.group)}`);
  if (item.icon && row) parts.push(`icon: <CustomIcon icon="${row.icon}" size="sm" />`);
  if (item.tags?.length) {
    const tags = item.tags
      .map((tag) => `{ label: ${JSON.stringify(tag.label)}, tone: ${JSON.stringify(tag.tone ?? "neutral")} }`)
      .join(", ");
    parts.push(`tags: [${tags}]`);
  }
  if (item.textValue) parts.push(`textValue: ${JSON.stringify(item.textValue)}`);
  if (item.body != null) {
    parts.push(`body: <span data-body="${item.id}" className="font-medium lowercase">${item.title}</span>`);
  }
  return `{ ${parts.join(", ")} }`;
}

/** The filter object, printed as the one function the caller has to supply. */
function filterLiteral(): string {
  const predicate = `(item) => Boolean(item.tags?.some((tag) => tag.label === ${JSON.stringify(FILTER_LABEL)}))`;
  return `{ label: ${JSON.stringify(FILTER_LABEL)}, predicate: ${predicate} }`;
}

/**
 * The printed page is the page the stage mounts. `onSelect` and `onMultiChange` are
 * not decoration: a Picker with no listener is a field that cannot be filled, so
 * the pair that belongs to the current mode always prints, and the wrong pair never
 * does.
 */
export function pickerCode({ state, h }: PlaygroundCodeContext): string {
  const multi = multiOf(state);
  const items = itemsOf(state);
  const shape = shapeOf(state);
  const filter = filterOf(state);

  const itemsName = "ITEMS";
  const attrs: string[] = [`items={${itemsName}}`];

  const declarations: string[] = [];

  if (allowCreateOf(state)) {
    // The flag alone is a promise nobody keeps: `onCreateItem` only *tells* the
    // caller a value was invented, so the printed page holds its own catalogue and
    // appends to it — which is what turns the emerald offer row into a normal row.
    declarations.push(
      `  const [items, setItems] = useState<PickerItem[]>(${itemsName});`,
    );
    attrs[0] = "items={items}";
    attrs.push("allowCreate");
    attrs.push(
      "onCreateItem={(item) => setItems((prev) => (prev.some((each) => each.id === item.id) ? prev : [...prev, item]))}",
    );
  }

  if (multi) {
    const picked = pickedIdsOf(state);
    declarations.push(
      `  const [selectedIds, setSelectedIds] = useState<string[]>(${JSON.stringify(picked)});`,
    );
    attrs.push("selectedIds={selectedIds}");
    attrs.push("onMultiChange={setSelectedIds}");
  } else {
    const selection = String(state.selection ?? "none");
    declarations.push(
      `  const [selectedId, setSelectedId] = useState<string | undefined>(${
        selection === "none" ? "undefined" : JSON.stringify(selection)
      });`,
    );
    attrs.push("selectedId={selectedId}");
    attrs.push("onSelect={(item) => setSelectedId(item.id)}");
  }

  if (filter) attrs.push(`defaultFilter={${filterLiteral()}}`);

  attrs.push(
    ...h.props({
      fields: PICKER_FIELDS.filter(
        (field: PlaygroundField) => !BUILDER_OWNED.has(field.id),
      ),
    }),
  );

  const lines: string[] = [
    'import { useState } from "react";',
    'import { CustomIcon, Picker, type PickerItem } from "@cjlapao/ui-kit";',
    "",
    `const ${itemsName}: PickerItem[] = [`,
  ];
  for (const item of items) {
    lines.push(`  ${itemLiteral(item)},`);
  }
  lines.push("];", "");
  lines.push("export default function Demo() {");
  lines.push(...declarations);
  lines.push("");
  lines.push("  return (");
  if (shape === "custom") {
    lines.push(
      "    // Each row brings its own body, so title, subtitle and description are",
      "    // unused — textValue is what search and a reader are left with.",
    );
  }
  if (shape === "empty") {
    lines.push(
      "    // Nothing was handed over: the popup renders the kit’s own empty",
      "    // sentence rather than a box of nothing.",
    );
  }
  lines.push(h.indent(h.element("Picker", attrs, 0), 4));
  lines.push("  );", "}");
  return lines.join("\n");
}
