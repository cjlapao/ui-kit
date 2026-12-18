import { createElement } from "react";
import type { SurfaceTone } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundControlContext,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  controlSizeOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  panelCornerOptions,
  panelSpecularOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import {
  ALIGN_OPTIONS,
  CHILD_OPTIONS,
  COLUMN_OPTIONS,
  COUNT_OPTIONS,
  ERROR_OPTIONS,
  FIELD_DESCRIPTION,
  FIELD_HELP,
  FIELD_LAYOUT_OPTIONS,
  FIELD_LABEL,
  FIRST_PLACEHOLDER,
  FOOTER_CANCEL,
  FOOTER_SAVE,
  GLASS_AUTO,
  HELP_TEXT,
  HINT,
  LABEL_ACTION,
  OPTIONAL_LABEL,
  SECOND_LABEL,
  SECOND_PLACEHOLDER,
  SECTION_DESCRIPTION,
  SECTION_TITLE,
  STATUS_OPTIONS,
  WIDTH_OPTIONS,
  fieldCount,
  isWrapped,
  onGlassSection,
  showsFooter,
  showsLabelAction,
  showsFieldHelp,
} from "./formFixture";

/* -------------------------------------------------------------------------- *
 * Form as data.
 *
 * One playground, three targets. Every field carries a `set` — `section`,
 * `layout` or `field` — so `formCode` can ask the emitter for each component's
 * attributes on its own and a prop never wanders onto the wrong tag. The two
 * levers that print nothing (`count` and `child`) are the page's own decisions:
 * how many fields the grid holds, and whether the control is a bare control or
 * a control someone wrapped in a div, which is the difference between a label
 * that works and a label that points at furniture.
 * -------------------------------------------------------------------------- */

const GROUPS = [
  { id: "section", title: "The section", defaultOpen: true },
  { id: "grid", title: "The grid" },
  { id: "words", title: "The label and the notes" },
  { id: "state", title: "The state" },
  { id: "inside", title: "What is inside the field" },
];

const options = (list: readonly { value: string; label: string }[]) =>
  list.map((option) => ({ value: option.value, label: option.label }));

/** A choice whose "leave it alone" value prints nothing at all. */
const autoOption = (label: string) => ({ value: GLASS_AUTO, label });

const toneField = (): PlaygroundField => ({
  id: "tone",
  label: "tone — the tint on the surface",
  group: "section",
  kind: "custom" as const,
  prop: "tone",
  set: "section",
  default: "none",
  emit: (value, _state, h) =>
    typeof value === "string" && value !== "none" ? `tone=${h.lit(value)}` : null,
  render: ({ state, set }: PlaygroundControlContext) =>
    createElement(SurfaceToneSwatches, {
      value: (typeof state.tone === "string" ? state.tone : "none") as SurfaceTone,
      onSelect: (tone: SurfaceTone) => set("tone", tone),
    }),
});

/** A glass lever Panel would answer for itself, so "Panel's own" prints nothing. */
const glassField = (
  id: string,
  label: string,
  choices: readonly { value: string; label: string }[],
): PlaygroundField => ({
  id,
  label,
  group: "section",
  kind: "choice" as const,
  prop: id,
  set: "section",
  default: GLASS_AUTO,
  options: [autoOption("Panel's own"), ...options(choices)],
  // Panel answers for these itself, and only when the surface is glass.
  when: onGlassSection,
  emit: (value, _state, h) =>
    typeof value === "string" && value !== GLASS_AUTO ? `${id}=${h.lit(value)}` : null,
});

/* --------------------------------- config --------------------------------- */

export const formConfig: PlaygroundConfig = {
  groups: GROUPS,
  data: [],
  fields: [
    /* ---- the section: a Panel with a header, a body and a footer ---- */
    {
      id: "title",
      label: "title — the heading above the body",
      group: "section",
      kind: "text",
      prop: "title",
      set: "section",
      default: SECTION_TITLE,
      alwaysEmit: true,
      emit: (value, _state, h) =>
        String(value) === "" ? null : `title=${h.lit(String(value))}`,
    },
    {
      id: "sectionDescription",
      label: "description — the line under the heading",
      group: "section",
      kind: "text",
      prop: "description",
      set: "section",
      default: SECTION_DESCRIPTION,
      alwaysEmit: true,
      emit: (value, _state, h) =>
        String(value) === "" ? null : `description=${h.lit(String(value))}`,
    },
    {
      id: "footer",
      label: "footer — the action row under a divider",
      group: "section",
      kind: "toggle",
      prop: "footer",
      set: "section",
      default: true,
      // The kit renders no buttons, so the attribute can only be the page's own
      // element — and it is printed as one, off a const above the demo.
      emit: (value) => (value === true ? "footer={formFooter}" : null),
    },
    {
      id: "padding",
      label: "padding — header, body and footer",
      group: "section",
      kind: "choice" as const,
      prop: "padding",
      set: "section",
      default: "md",
      options: options(controlSizeOptions),
    },
    {
      id: "variant",
      label: "variant — the surface, which is Panel's",
      group: "section",
      kind: "choice" as const,
      prop: "variant",
      set: "section",
      default: "elevated",
      options: options(surfaceVariantOptions),
    },
    toneField(),
    {
      id: "corner",
      label: "corner — the rounding",
      group: "section",
      kind: "choice" as const,
      prop: "corner",
      set: "section",
      default: "rounded-md",
      options: options(panelCornerOptions),
    },
    {
      id: "raisedSurface",
      label: "raisedSurface — force the first depth step",
      group: "section",
      kind: "toggle",
      prop: "raisedSurface",
      set: "section",
      default: false,
    },
    glassField("glassOpacity", "glassOpacity — how sheer the glass is", glassOpacityOptions),
    glassField("vibrancy", "vibrancy — how much of what is behind shows", glassVibrancyOptions),
    glassField("specularMode", "specularMode — the sheen across it", panelSpecularOptions),

    /* ---- the grid ---- */
    {
      id: "columns",
      label: "columns — how many across",
      group: "grid",
      kind: "choice" as const,
      prop: "columns",
      set: "layout",
      default: "2",
      valueType: "number" as const,
      // The kit's own default is one column; this page opens on two because a
      // grid of one shows nothing about alignment. So the line prints either way.
      alwaysEmit: true,
      options: options(COLUMN_OPTIONS),
    },
    {
      id: "align",
      label: "align — what a row does with its height",
      group: "grid",
      kind: "choice" as const,
      prop: "align",
      set: "layout",
      default: "stretch",
      options: options(ALIGN_OPTIONS),
    },
    {
      id: "gap",
      label: "gap — the gutters",
      group: "grid",
      kind: "choice" as const,
      prop: "gap",
      set: "layout",
      default: "md",
      options: options(controlSizeOptions),
    },
    {
      id: "verticalPadding",
      label: "verticalPadding — the block's own padding",
      group: "grid",
      kind: "choice" as const,
      prop: "verticalPadding",
      set: "layout",
      default: "sm",
      options: options(controlSizeOptions),
    },
    {
      id: "count",
      label: "fields in the grid",
      group: "grid",
      kind: "choice" as const,
      prop: null,
      default: "2",
      options: options(COUNT_OPTIONS),
    },

    /* ---- the label and the notes ---- */
    {
      id: "label",
      label: "label — the name above the control",
      group: "words",
      kind: "text",
      prop: "label",
      set: "field",
      default: FIELD_LABEL,
      alwaysEmit: true,
      emit: (value, _state, h) =>
        String(value) === "" ? null : `label=${h.lit(String(value))}`,
    },
    {
      id: "labelFor",
      label: "labelFor — an id the page already owns",
      group: "words",
      kind: "text",
      prop: "labelFor",
      set: "field",
      default: "",
      placeholder: "email",
    },
    {
      id: "fieldDescription",
      label: "description — the line under the label",
      group: "words",
      kind: "text",
      prop: "description",
      set: "field",
      default: FIELD_DESCRIPTION,
      alwaysEmit: true,
      emit: (value, _state, h) =>
        String(value) === "" ? null : `description=${h.lit(String(value))}`,
    },
    {
      id: "hint",
      label: "hint — the note under the control",
      group: "words",
      kind: "text",
      prop: "hint",
      set: "field",
      default: HINT,
      alwaysEmit: true,
      emit: (value, _state, h) =>
        String(value) === "" ? null : `hint=${h.lit(String(value))}`,
    },
    {
      id: "helpText",
      label: "helpText — the note that is never replaced",
      group: "words",
      kind: "text",
      prop: "helpText",
      set: "field",
      default: "",
      placeholder: HELP_TEXT,
    },
    {
      id: "optionalLabel",
      label: "optionalLabel — the mark when it is not required",
      group: "words",
      kind: "text",
      prop: "optionalLabel",
      set: "field",
      default: OPTIONAL_LABEL,
      alwaysEmit: true,
      emit: (value, _state, h) =>
        String(value) === "" ? null : `optionalLabel=${h.lit(String(value))}`,
    },
    {
      id: "labelAction",
      label: "labelAction — a button in the label row",
      group: "words",
      kind: "toggle",
      prop: "labelAction",
      set: "field",
      default: false,
      alwaysEmit: true,
      emit: (_value, state) =>
        showsLabelAction(state) || showsFieldHelp(state) ? "labelAction={fieldAction}" : null,
    },
    {
      id: "fieldHelp",
      label: "Compact help button",
      group: "words",
      kind: "toggle",
      default: false,
      emit: () => null,
    },

    /* ---- the state, which is the only thing a screen reader can hear ---- */
    {
      id: "status",
      label: "validationStatus — what the notes and the control answer in",
      group: "state",
      kind: "choice" as const,
      prop: "validationStatus",
      set: "field",
      default: "auto",
      options: options(STATUS_OPTIONS),
      emit: (value, _state, h) =>
        typeof value === "string" && value !== "auto"
          ? `validationStatus=${h.lit(value)}`
          : null,
    },
    {
      id: "error",
      label: "error — the reason, which also invalidates",
      group: "state",
      kind: "choice" as const,
      prop: "error",
      set: "field",
      default: "none",
      options: options(ERROR_OPTIONS),
      emit: (value, _state, h) =>
        typeof value === "string" && value !== "none" ? `error=${h.lit(value)}` : null,
    },
    {
      id: "required",
      label: "required — the asterisk and aria-required",
      group: "state",
      kind: "toggle",
      prop: "required",
      set: "field",
      default: false,
    },

    /* ---- the field box, and what is inside it ---- */
    {
      id: "layout",
      label: "layout — stacked, or label beside the control",
      group: "inside",
      kind: "choice" as const,
      prop: "layout",
      set: "field",
      default: "stacked",
      options: options(FIELD_LAYOUT_OPTIONS),
    },
    {
      id: "fieldSize",
      label: "size — the type scale of label and notes",
      group: "inside",
      kind: "choice" as const,
      prop: "size",
      set: "field",
      default: "md",
      options: options(controlSizeOptions),
    },
    {
      id: "width",
      label: "width — fill the column or not",
      group: "inside",
      kind: "choice" as const,
      prop: "width",
      set: "field",
      default: "auto",
      options: options(WIDTH_OPTIONS),
    },
    {
      id: "child",
      label: "what the field wraps",
      group: "inside",
      kind: "choice" as const,
      prop: null,
      default: "input",
      options: options(CHILD_OPTIONS),
    },
  ],
};

/* ---------------------------------- code ---------------------------------- */

/** The page's own buttons, printed once and named where they are used. */
const footerDecl = (): string =>
  [
    "// The action row is the page's own — the kit renders no buttons and submits nothing.",
    "const formFooter = (",
    '  <div className="flex justify-end gap-2">',
    `    <Button variant="outline" color="neutral" size="sm">`,
    `      ${FOOTER_CANCEL}`,
    "    </Button>",
    `    <Button variant="solid" color="blue" size="sm">`,
    `      ${FOOTER_SAVE}`,
    "    </Button>",
    "  </div>",
    ");",
  ].join("\n");

const labelActionDecl = (state: PlaygroundState): string =>
  [
    "// A button in the label row: in DOM order it comes before the field it acts on.",
    "const fieldAction = (",
    ...(showsFieldHelp(state) && showsLabelAction(state) ? ['  <div className="flex items-center gap-1">'] : []),
    ...(showsFieldHelp(state) ? [`  ${showsLabelAction(state) ? "  " : ""}<HelpButton compact title="Field help" content=${JSON.stringify(FIELD_HELP)} />`] : []),
    ...(showsLabelAction(state) ? [
    `  ${showsFieldHelp(state) ? "  " : ""}<Button variant="ghost" color="neutral" size="xs">`,
    `    ${showsFieldHelp(state) ? "  " : ""}${LABEL_ACTION}`,
    `  ${showsFieldHelp(state) ? "  " : ""}</Button>`,
    ] : []),
    ...(showsFieldHelp(state) && showsLabelAction(state) ? ["  </div>"] : []),
    ");",
  ].join("\n");

const control = (placeholder: string): string =>
  `<Input placeholder=${JSON.stringify(placeholder)} />`;

const secondField = (): string =>
  [
    `<FormField label=${JSON.stringify(SECOND_LABEL)} width="full">`,
    `  ${control(SECOND_PLACEHOLDER)}`,
    "</FormField>",
  ].join("\n");

export const formCode = ({ state, h }: PlaygroundCodeContext): string => {
  const imports = ["FormLayout", "FormField", "FormSection", "Input"];
  if (showsFooter(state) || showsLabelAction(state)) imports.push("Button");
  if (showsFieldHelp(state)) imports.push("HelpButton");
  imports.sort((a, b) => a.localeCompare(b));

  const decls: string[] = [];
  if (showsFooter(state)) decls.push(footerDecl());
  if (showsLabelAction(state) || showsFieldHelp(state)) decls.push(labelActionDecl(state));

  const fields = [
    h.element(
      "FormField",
      h.props({ set: "field" }),
      0,
      isWrapped(state)
        ? [
            // Printed as the page wrote it, because that is what the clone sees.
            "<div>",
            h.indent(control(FIRST_PLACEHOLDER), 1),
            "</div>",
          ].join("\n")
        : control(FIRST_PLACEHOLDER),
    ),
  ];
  if (fieldCount(state) === 2) fields.push(secondField());

  const layout = h.element(
    "FormLayout",
    h.props({ set: "layout" }),
    0,
    fields.join("\n"),
  );
  const section = h.element("FormSection", h.props({ set: "section" }), 0, layout);

  return [
    `import { ${imports.join(", ")} } from "@cjlapao/ui-kit";`,
    "",
    ...decls.flatMap((decl) => [decl, ""]),
    "export default function Demo() {",
    "  return (",
    h.indent(section, 4),
    "  );",
    "}",
    "",
  ]
    .filter((line, index, lines) => !(line === "" && lines[index - 1] === ""))
    .join("\n");
};
