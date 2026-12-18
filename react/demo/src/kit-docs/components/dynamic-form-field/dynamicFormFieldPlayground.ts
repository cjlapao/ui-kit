import { createElement } from "react";
import type { TrueColor } from "@cjlapao/ui-kit";
import { HueSwatches } from "../../shared/HueControl";
import {
  controlSizeOptions,
  dynamicFormFieldVariantOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  inputVariantOptions,
  panelCornerOptions,
  panelPaddingOptions,
  panelSpecularOptions,
} from "../../shared/options";
import type {
  EmitHelpers,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  PARAMETER_OPTIONS,
  SEEDS,
  branchOf,
  caption,
  isGlassVariant,
  specFor,
  specOf,
  valueLiteral,
  variantOf,
} from "./dynamicFormFieldFixture";

/**
 * The one description of this page's levers: it draws the controls, it decides what the
 * preview renders, and it prints the source in the Code view. A control the reader cannot
 * see prints nothing, and a control they can see cannot be left out of the snippet — that
 * is the whole reason the three live in one list.
 */

const glassOptionList = (options: { label: string; value: string }[]) => [
  { label: "Variant default", value: "" },
  ...options,
];

/** A `hue` picker that prints nothing while it is on its own default. */
const hueField = (
  id: string,
  label: string,
  group: string,
  prop: string,
  autoLabel: string,
  fallback: string,
  when?: (state: PlaygroundState) => boolean,
): PlaygroundField => ({
  id,
  label,
  group,
  prop,
  kind: "custom",
  default: fallback,
  when,
  emit: (value) => {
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

/** Only the see-through variants and a help-bearing parameter have a use for these. */
const hasHelp = (state: PlaygroundState): boolean => specFor(state).parameter.help !== undefined;

export const DYNAMIC_FORM_FIELD_FIELDS: PlaygroundField[] = [
  // ── The parameter, which is what actually chooses the control. ──────────────────────
  {
    id: "parameter",
    label: "Parameter",
    group: "field",
    prop: null,
    kind: "choice",
    default: "service_name",
    options: PARAMETER_OPTIONS,
  },
  {
    id: "textValue",
    label: "Entry holds",
    group: "field",
    prop: null,
    kind: "text",
    default: String(SEEDS.textValue),
    placeholder: "Type into the field instead",
    when: (state) => branchOf(state) === "text" || branchOf(state) === "secret",
  },
  {
    id: "intValue",
    label: "Number held",
    group: "field",
    prop: null,
    kind: "number",
    default: Number(SEEDS.intValue),
    min: 0,
    max: 12,
    when: (state) => branchOf(state) === "int",
  },
  {
    id: "flagValue",
    label: "Tick",
    group: "field",
    prop: null,
    kind: "toggle",
    default: Boolean(SEEDS.flagValue),
    when: (state) => branchOf(state) === "boolean",
  },
  {
    id: "selectValue",
    label: "Option chosen",
    group: "field",
    prop: null,
    kind: "custom",
    default: "",
    when: (state) => branchOf(state) === "select",
    render: ({ state, set }) =>
      createElement(
        "select",
        {
          "aria-label": "Option chosen",
          className:
            "w-full rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-xs text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200",
          value: String(state.selectValue ?? ""),
          onChange: (event: { target: { value: string } }) =>
            set("selectValue", event.target.value),
        },
        [
          createElement("option", { key: "", value: "" }, "(nothing yet)"),
          ...optionsOf(state).map((option) =>
            createElement(
              "option",
              { key: option.value, value: option.value },
              option.label,
            ),
          ),
        ],
      ),
  },
  {
    id: "listValue",
    label: "Lines",
    group: "field",
    prop: null,
    kind: "text",
    default: String(SEEDS.listValue),
    multiline: true,
    when: (state) => branchOf(state) === "list",
  },
  {
    id: "error",
    label: "Error",
    group: "field",
    prop: "error",
    kind: "text",
    default: "",
    placeholder: "Leave empty for no error",
    emit: (value) => {
      const message = String(value ?? "").trim();
      return message === "" ? null : `error=${JSON.stringify(message)}`;
    },
  },
  {
    id: "isVisible",
    label: "Visible",
    group: "field",
    prop: "isVisible",
    kind: "toggle",
    default: true,
    emit: (value) => (value === true ? null : "isVisible={false}"),
  },
  {
    id: "disabled",
    label: "Disabled",
    group: "field",
    prop: "disabled",
    kind: "toggle",
    default: false,
  },
  {
    id: "readOnly",
    label: "Read only",
    group: "field",
    prop: "readOnly",
    kind: "toggle",
    default: false,
  },

  // ── The card around it. ─────────────────────────────────────────────────────────────
  {
    id: "variant",
    label: "Card",
    group: "card",
    prop: "variant",
    kind: "choice",
    default: "elevated",
    options: dynamicFormFieldVariantOptions,
  },
  hueField("tone", "Card tone", "card", "tone", "None", "none"),
  {
    id: "corner",
    label: "Corner",
    group: "card",
    prop: "corner",
    kind: "choice",
    default: "rounded-md",
    options: panelCornerOptions,
  },
  {
    id: "padding",
    label: "Padding",
    group: "card",
    prop: "padding",
    kind: "choice",
    default: "md",
    options: panelPaddingOptions,
  },
  {
    id: "raisedSurface",
    label: "Raised surface",
    group: "card",
    prop: "raisedSurface",
    kind: "toggle",
    default: false,
  },
  {
    id: "glassOpacity",
    label: "Glass opacity",
    group: "card",
    prop: "glassOpacity",
    kind: "choice",
    default: "",
    options: glassOptionList(glassOpacityOptions),
    when: (state) => isGlassVariant(variantOf(state)),
    emit: (value) =>
      String(value).trim() === "" ? null : `glassOpacity="${String(value).trim()}"`,
  },
  {
    id: "transparency",
    label: "Transparency",
    group: "card",
    prop: "transparency",
    kind: "choice",
    default: "",
    options: glassOptionList([
      { label: "None", value: "none" },
      { label: "Low", value: "low" },
      { label: "Medium", value: "medium" },
      { label: "High", value: "high" },
    ]),
    when: (state) => isGlassVariant(variantOf(state)),
    emit: (value) =>
      String(value).trim() === "" ? null : `transparency="${String(value).trim()}"`,
  },
  {
    id: "vibrancy",
    label: "Vibrancy",
    group: "card",
    prop: "vibrancy",
    kind: "choice",
    default: "",
    options: glassOptionList(glassVibrancyOptions),
    when: (state) => isGlassVariant(variantOf(state)),
    emit: (value) =>
      String(value).trim() === "" ? null : `vibrancy="${String(value).trim()}"`,
  },
  {
    id: "specularMode",
    label: "Specular",
    group: "card",
    prop: "specularMode",
    kind: "choice",
    default: "",
    options: glassOptionList(panelSpecularOptions),
    when: (state) => isGlassVariant(variantOf(state)),
    emit: (value) =>
      String(value).trim() === "" ? null : `specularMode="${String(value).trim()}"`,
  },

  // ── The entry inside the card. ──────────────────────────────────────────────────────
  {
    id: "size",
    label: "Size",
    group: "entry",
    prop: "size",
    kind: "choice",
    default: "md",
    options: controlSizeOptions,
  },
  {
    id: "inputVariant",
    label: "Entry style",
    group: "entry",
    prop: "inputVariant",
    kind: "choice",
    default: "auto",
    options: [{ label: "Follows the card", value: "auto" }, ...inputVariantOptions],
  },
  hueField("inputTone", "Entry accent", "entry", "inputTone", "Follows the card", ""),
  hueField("inputFillTone", "Entry fill", "entry", "inputFillTone", "Variant's own", ""),
  {
    id: "listRows",
    label: "List rows",
    group: "entry",
    prop: "listRows",
    kind: "number",
    default: 4,
    min: 2,
    max: 12,
    when: (state) => branchOf(state) === "list",
  },

  // ── Words. ──────────────────────────────────────────────────────────────────────────
  {
    id: "helpTitle",
    label: "Help heading",
    group: "words",
    prop: "helpTitle",
    kind: "text",
    default: "",
    placeholder: "Kit default: What is this?",
    when: hasHelp,
    emit: (value) => {
      const title = String(value ?? "").trim();
      return title === "" ? null : `helpTitle=${JSON.stringify(title)}`;
    },
  },
  hueField("helpTone", "Help tone", "words", "helpTone", "Follows the card", "", hasHelp),
  {
    id: "className",
    label: "Class name",
    group: "words",
    prop: "className",
    kind: "text",
    default: "",
    placeholder: "mt-4",
    emit: (value) => {
      const extra = String(value ?? "").trim();
      return extra === "" ? null : `className=${JSON.stringify(extra)}`;
    },
  },
];

/** The options of the select on screen — read off the parameter, never restated here. */
export function optionsOf(state: PlaygroundState): { label: string; value: string }[] {
  const raw = specFor(state).parameter.options;
  if (Array.isArray(raw)) {
    return raw.map(
      (option: { key?: string; value?: string; label?: string }, index: number) => {
        const value = String(option?.key ?? option?.value ?? "");
        return {
          label: String(option?.label ?? option?.value ?? option?.key ?? index),
          value,
        };
      },
    );
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw).map(([value, label]) => ({ label: String(label), value }));
  }
  return [];
}

export const dynamicFormFieldConfig: PlaygroundConfig = {
  groups: [
    { id: "field", title: "Parameter", defaultOpen: true },
    { id: "card", title: "Card", defaultOpen: true },
    { id: "entry", title: "Entry", defaultOpen: false },
    { id: "words", title: "Words", defaultOpen: false },
  ],
  fields: DYNAMIC_FORM_FIELD_FIELDS,
};

const CAPSULE_MEMBERS: Record<string, string> = {
  String: "string",
  Int: "int",
  Boolean: "boolean",
  Select: "select",
  List: "list",
  Map: "map",
};

/** The parameter as source, with the value type spelled the way the kit spells it. */
function parameterLiteral(key: string): string {
  const parameter = specOf(key).parameter;
  const lines: string[] = ["const PARAMETER: CapsuleBlueprintParameter = {"];
  lines.push(`  name: ${JSON.stringify(parameter.name)},`);
  lines.push(`  key: ${JSON.stringify(parameter.key)},`);
  if (parameter.value_type) {
    const member = Object.entries(CAPSULE_MEMBERS).find(
      ([, value]) => value === parameter.value_type,
    )?.[0];
    lines.push(
      member
        ? `  value_type: CapsuleBlueprintValueType.${member},`
        : `  value_type: ${JSON.stringify(parameter.value_type)} as CapsuleBlueprintValueType,`,
    );
  }
  if (parameter.is_required !== undefined)
    lines.push(`  is_required: ${parameter.is_required},`);
  if (parameter.required !== undefined) lines.push(`  required: ${parameter.required},`);
  if (parameter.is_secret !== undefined)
    lines.push(`  is_secret: ${parameter.is_secret},`);
  if (parameter.options !== undefined)
    lines.push(`  options: ${JSON.stringify(parameter.options)},`);
  if (parameter.hint !== undefined) lines.push(`  hint: ${JSON.stringify(parameter.hint)},`);
  if (parameter.help !== undefined) lines.push(`  help: ${JSON.stringify(parameter.help)},`);
  if (parameter.depends_on !== undefined)
    lines.push(`  depends_on: ${JSON.stringify(parameter.depends_on)},`);
  lines.push("};");
  return lines.join("\n");
}

const ON_CHANGE =
  'onChange={(service, key, next, trigger) => { setValue(next); setLast(`${service}.${key} = ${JSON.stringify(next)}${trigger ? "" : " (no re-evaluation)"}`); }}';

/** What the reader's own edits leave behind, printed as the initial state. */
const initialValue = (state: PlaygroundState): string =>
  branchOf(state) === "map" ? "ENTRIES" : valueLiteral(state);

export function dynamicFormFieldCode({
  state,
  h,
}: {
  state: PlaygroundState;
  h: EmitHelpers;
}): string {
  const spec = specFor(state);
  const isMap = spec.branch === "map";
  const declaresValueType = spec.parameter.value_type !== undefined;

  const kitValues = declaresValueType
    ? ["CapsuleBlueprintValueType", "DynamicFormField"]
    : ["DynamicFormField"];
  const kitTypes = declaresValueType
    ? ["CapsuleBlueprintParameter", "DynamicFormFieldValue"]
    : ["CapsuleBlueprintParameter"];
  if (isMap) kitTypes.push("KeyValuePair");

  const decls = [
    `// The parameter a blueprint would hand over for this field.\n${parameterLiteral(String(state.parameter))}`,
  ];
  if (isMap) {
    decls.push(
      `// What the key/value editor opens with.\nconst ENTRIES: KeyValuePair[] = ${valueLiteral(state)};`,
    );
  }

  const attributes = [
    "parameter={PARAMETER}",
    "value={value}",
    ON_CHANGE,
    ...h.props({ fields: DYNAMIC_FORM_FIELD_FIELDS }),
  ];

  const comment =
    spec.branch === "none"
      ? "// Nothing is drawn for this parameter — no card, and no empty box to explain it."
      : spec.parameter.depends_on
        ? "// Blurring this field re-triggers the fields that depend on it, trigger included."
        : null;

  const body = [
    comment,
    `const [value, setValue] = useState<DynamicFormFieldValue>(${initialValue(state)});`,
    `const [last, setLast] = useState("Nothing reported yet");`,
    "",
    "return (",
    "  <>",
    h.indent(h.element("DynamicFormField", attributes), 4),
    '    <p className="mt-3 font-mono text-xs">{last}</p>',
    "  </>",
    ");",
  ]
    .filter((line) => line !== null)
    .join("\n");

  // Assembled by hand rather than through `h.snippet`, which prints one ui-kit import line
  // from member names: the value type here is a runtime enum while the shapes beside it are
  // types, and those two need separate lines to compile.
  const lines: string[] = [
    `import { ${kitValues.join(", ")} } from "@cjlapao/ui-kit";`,
    `import type { ${kitTypes.join(", ")} } from "@cjlapao/ui-kit";`,
    'import { useState } from "react";',
  ];
  for (const declaration of decls) {
    lines.push("", declaration);
  }
  lines.push("", body);
  return lines.join("\n");
}

export { caption as dynamicFormFieldCaption };
