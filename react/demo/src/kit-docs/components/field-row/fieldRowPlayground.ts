import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import { controlSizeOptions } from "../../shared/options";
import {
  BUTTON_LABEL,
  COMBO_PLACEHOLDER,
  COUNT_OPTIONS,
  DESCRIPTION,
  FIRST_LABEL,
  FIRST_WIDTH,
  HELP_TEXT,
  HINT,
  INPUT_PLACEHOLDER,
  KINDS,
  SECOND_LABEL,
  SECOND_OPTIONS,
  SECOND_WIDTH,
  SELECT_PLACEHOLDER,
  THIRD_LABEL,
  THIRD_WIDTH,
  WIDTH_OPTIONS,
  columnsOf,
  fieldCountOf,
  hasButtonOf,
  helpTextOf,
  descriptionOf,
  hintOf,
  inRowOf,
  isRequiredOf,
  itemsOf,
  labelOneOf,
  labelThreeOf,
  labelTwoOf,
  rowClassNameOf,
  secondKindOf,
  showsHelpOf,
  widthOf,
  wrapsFieldOf,
} from "./fieldRowFixture";

/* -------------------------------------------------------------------------- *
 * FieldRow as data.
 *
 * The component has three props, and the emitter prints exactly those two that
 * a reader can move (`gap`, `className`) onto the row. Everything else in the
 * panel is a decision about the children — how many fields, what is inside
 * them, whether one hides behind a div, whether a button closes the line — and
 * those print as JSX, because that is where they are written.
 * -------------------------------------------------------------------------- */

const GROUPS = [
  { id: "row", title: "The row", defaultOpen: true },
  { id: "children", title: "The children" },
  { id: "fields", title: "The first field" },
];

const options = (list: readonly { value: string; label: string }[]) =>
  list.map((option) => ({ value: option.value, label: option.label }));

/** Copy the reader can blank out; blank prints no attribute at all. */
const copyField = (
  id: string,
  label: string,
  group: string,
  value: string,
): PlaygroundField => ({
  id,
  label,
  group,
  kind: "text" as const,
  prop: null,
  default: value,
});

/* --------------------------------- config --------------------------------- */

export const fieldRowConfig: PlaygroundConfig = {
  groups: GROUPS,
  data: [],
  fields: [
    /* ---- the row itself: three props, two of them movable ---- */
    {
      id: "gap",
      label: "gap — the gutter between children",
      group: "row",
      kind: "choice" as const,
      prop: "gap",
      set: "row",
      default: "md",
      options: options(controlSizeOptions),
    },
    {
      id: "className",
      label: "className — extra classes on the grid root",
      group: "row",
      kind: "text" as const,
      prop: "className",
      set: "row",
      default: "",
      alwaysEmit: true,
      emit: (value, _state, h) =>
        typeof value === "string" && value !== "" ? `className=${h.lit(value)}` : null,
    },
    {
      id: "columns", label: "columns — CSS grid tracks", group: "row",
      kind: "text", prop: "columns", set: "row", default: "",
      placeholder: "minmax(0, 1fr) 5rem auto",
      when: inRowOf,
      emit: (value, _state, h) => String(value).trim() ? `columns=${h.lit(String(value).trim())}` : null,
    },
    {
      id: "actionAlign", label: "actionAlign — bare controls", group: "row",
      kind: "choice", prop: "actionAlign", set: "row", default: "stretch",
      options: options([{ value: "stretch", label: "Stretch" }, { value: "center", label: "Center" }]),
      when: inRowOf,
    },
    {
      id: "inRow",
      label: "in a FieldRow — or on a plain flex line",
      group: "row",
      kind: "toggle" as const,
      prop: null,
      default: true,
    },

    /* ---- the children: this is where the row's sight is tested ---- */
    {
      id: "count",
      label: "how many fields",
      group: "children",
      kind: "choice" as const,
      prop: null,
      default: "2",
      options: options(COUNT_OPTIONS),
    },
    {
      id: "second",
      label: "the control beside the picker",
      group: "children",
      kind: "choice" as const,
      prop: null,
      default: "combobox",
      options: options(SECOND_OPTIONS),
    },
    {
      id: "withButton",
      label: "a label-less button at the end",
      group: "children",
      kind: "toggle" as const,
      prop: null,
      default: true,
    },
    {
      id: "wrapped",
      label: "put the second field behind a div",
      group: "children",
      kind: "toggle" as const,
      prop: null,
      default: false,
    },
    {
      id: "subtitle",
      label: "subtitle on the picker's items",
      group: "children",
      kind: "toggle" as const,
      prop: null,
      default: true,
    },

    /* ---- the first field, which is the specimen of the row ---- */
    copyField("label1", "label — the name above the picker", "fields", FIRST_LABEL),
    copyField("label2", "label 2 — the name above the second field", "fields", SECOND_LABEL),
    copyField("label3", "label 3 — the name above the third field", "fields", THIRD_LABEL),
    copyField("description", "description — the line under the label", "fields", DESCRIPTION),
    copyField("hint", "hint — the note under the control", "fields", HINT),
    copyField("helpText", "helpText — the note that stays beside an error", "fields", HELP_TEXT),
    {
      id: "fieldSize",
      label: "size — the type scale of the first field",
      group: "fields",
      kind: "choice" as const,
      prop: null,
      default: "md",
      options: options(controlSizeOptions),
    },
    {
      id: "width",
      label: "width — the field's own width, not the band's",
      group: "fields",
      kind: "choice" as const,
      prop: null,
      default: "auto",
      options: options(WIDTH_OPTIONS),
    },
    {
      id: "required",
      label: "required — the asterisk and aria-required",
      group: "fields",
      kind: "toggle" as const,
      prop: null,
      default: false,
    },
  ],
};

/* ---------------------------------- code ---------------------------------- */

const lit = (value: string): string => JSON.stringify(value);

/** The items array, printed the way the kit's own examples write it. */
const itemsDecl = (state: PlaygroundState): string => {
  const items = itemsOf(state);
  const rows = items.map((item) => {
    const parts = [`id: ${lit(item.id)}`];
    if (typeof item.title === "string") parts.push(`title: ${lit(item.title)}`);
    if (typeof item.subtitle === "string") parts.push(`subtitle: ${lit(item.subtitle)}`);
    return `  { ${parts.join(", ")} },`;
  });
  return ["const REGION: PickerItem[] = [", ...rows, "];"].join("\n");
};

const pickerCode = (level: number): string[] => [
  `${" ".repeat(level)}<Picker`,
  `${" ".repeat(level + 2)}items={REGION}`,
  `${" ".repeat(level + 2)}selectedId={region}`,
  `${" ".repeat(level + 2)}onSelect={(item) => setRegion(item.id)}`,
  `${" ".repeat(level + 2)}variant="ghost"`,
  `${" ".repeat(level + 2)}tone="neutral"`,
  `${" ".repeat(level)}/>`,
];

const secondControlCode = (state: PlaygroundState): string[] => {
  const kind = secondKindOf(state);
  if (kind === "input") {
    return [
      `<Input placeholder=${lit(INPUT_PLACEHOLDER)} variant="ghost" tone="neutral" />`,
    ];
  }
  if (kind === "select") {
    return [
      "<Select",
      '  value={kind}',
      "  onChange={(event) => setKind(event.target.value)}",
      `  placeholder=${lit(SELECT_PLACEHOLDER)}`,
      '  variant="ghost"',
      '  tone="neutral"',
      ">",
      ...KINDS.map((option) => `  <option value=${lit(option)}>${option}</option>`),
      "</Select>",
    ];
  }
  return [
    "<Combobox",
    "  options={KINDS}",
    "  value={kind}",
    "  onChange={setKind}",
    `  placeholder=${lit(COMBO_PLACEHOLDER)}`,
    '  variant="ghost"',
    '  tone="neutral"',
    "/>",
  ];
};

/** One `<FormField …>` block, indented by `level`, with its control inside. */
const fieldCode = (
  state: PlaygroundState,
  level: number,
  label: string,
  widthClass: string,
  control: string[],
  notes: { description?: string; hint?: string; helpText?: string },
  specimen: boolean,
): string[] => {
  const pad = " ".repeat(level);
  const attrs: string[] = [];
  if (label !== "") attrs.push(`label=${lit(label)}`);
  if (notes.description) attrs.push(`description=${lit(notes.description)}`);
  if (notes.hint) attrs.push(`hint=${lit(notes.hint)}`);
  if (notes.helpText) attrs.push(`helpText=${lit(notes.helpText)}`);
  if (specimen) {
    const size = typeof state.fieldSize === "string" ? state.fieldSize : "md";
    if (size !== "md") attrs.push(`size=${lit(size)}`);
    const width = widthOf(state);
    if (width !== "auto") attrs.push(`width=${lit(width)}`);
    if (isRequiredOf(state)) attrs.push("required");
  }
  if (widthClass) attrs.push(`className=${lit(widthClass)}`);
  const opening = `${pad}<FormField ${attrs.join(" ")}>`;
  return [opening, ...control.map((line) => `${pad}  ${line}`), `${pad}</FormField>`];
};

export const fieldRowCode = ({ state, h }: PlaygroundCodeContext): string => {
  const second = secondKindOf(state);
  const button = hasButtonOf(state);
  const three = fieldCountOf(state) === 3;
  const explicitColumns = inRowOf(state) && columnsOf(state) !== "";

  const values = new Set(["FieldRow", "FormField", "Picker"]);
  values.add(second === "input" ? "Input" : second === "select" ? "Select" : "Combobox");
  if (three) values.add("Input");
  if (button) values.add("Button");
  const ordered = [...values].sort((a, b) => a.localeCompare(b));

  const hooks = ['const [region, setRegion] = useState("eu");'];
  if (second !== "input") {
    hooks.push('const [kind, setKind] = useState("");');
  }

  const children: string[] = [];
  children.push(
    ...fieldCode(
      state,
      0,
      labelOneOf(state),
      explicitColumns ? "" : FIRST_WIDTH,
      pickerCode(0),
      { description: descriptionOf(state), hint: hintOf(state) },
      true,
    ),
  );

  const secondBlock = fieldCode(
    state,
    0,
    labelTwoOf(state),
    explicitColumns ? "" : SECOND_WIDTH,
    secondControlCode(state),
    {},
    false,
  );
  children.push(
    wrapsFieldOf(state)
      ? [
          // Printed as the page wrote it, because that is what the row sees.
          explicitColumns ? "<div>" : `<div className=${lit(SECOND_WIDTH)}>`,
          ...secondBlock.map((line) => `  ${line}`),
          "</div>",
        ].join("\n")
      : secondBlock.join("\n"),
  );

  if (three) {
    children.push(
      fieldCode(
        state,
        0,
        labelThreeOf(state),
        explicitColumns ? "" : THIRD_WIDTH,
        ['<Input defaultValue="2" variant="ghost" tone="neutral" />'],
        { helpText: showsHelpOf(state) ? helpTextOf(state) : undefined },
        false,
      ).join("\n"),
    );
  }

  if (button) {
    children.push(
      [
        '<Button color="blue" variant="solid" size="sm">',
        `  ${BUTTON_LABEL}`,
        "</Button>",
      ].join("\n"),
    );
  }

  const rowAttrs = h.props({ set: "row" });
  const body = inRowOf(state)
    ? [h.element("FieldRow", rowAttrs, 0, children.join("\n"))]
    : [
        h.element(
          "div",
          [
            `className=${lit(
              ["flex flex-wrap items-end gap-3", rowClassNameOf(state)].filter(Boolean).join(" "),
            )}`,
          ],
          0,
          children.join("\n"),
        ),
      ];

  const lines = [
    'import { useState } from "react";',
    `import { ${[...ordered, "type PickerItem"].join(", ")} } from "@cjlapao/ui-kit";`,
    "",
    itemsDecl(state),
    ...(second === "input" ? [] : [`const KINDS = [${KINDS.map(lit).join(", ")}];`]),
    "",
    "export default function Demo() {",
    ...hooks.map((hook) => `  ${hook}`),
    "  return (",
    h.indent(body.join("\n"), 4),
    "  );",
    "}",
    "",
  ];

  return lines.filter((line, index, all) => !(line === "" && all[index - 1] === "")).join("\n");
};
