import type { PlaygroundCodeContext, PlaygroundConfig } from "../../shared/playground/schema";
import { controlSizeOptions, inputVariantOptions, panelCornerOptions, surfaceVariantOptions, trueColorOptions } from "../../shared/options";
import { DEFAULT_SHAPE, SHAPE_LABELS, groupsLiteral, resolveOf } from "./variablePickerFixture";

const choices = (items: readonly { value: string; label: string }[]) => items.map(({ value, label }) => ({ value, label }));
const auto = { value: "auto", label: "Auto" };

export const variablePickerConfig: PlaygroundConfig = {
  groups: [
    { id: "views", title: "Which view it draws", defaultOpen: true },
    { id: "field", title: "Input appearance", defaultOpen: true },
    { id: "panel", title: "Dropdown appearance", defaultOpen: true },
    { id: "data", title: "Data and state" },
  ],
  fields: [
    { id: "format", label: "Format", group: "views", kind: "choice", control: "select", default: "desktop", options: [{ value: "desktop", label: "Desktop — the card docked beside the caret" }, { value: "tablet", label: "Tablet — the same card, dressed for thumbs" }, { value: "mobile", label: "Mobile — the card becomes a sheet on the bottom edge" }] },
    { id: "variant", label: "Input variant", group: "field", kind: "choice", default: "flat", options: choices(inputVariantOptions) },
    { id: "corner", label: "Input corner", group: "field", kind: "choice", default: "auto", options: choices(panelCornerOptions) },
    { id: "size", label: "Input size", group: "field", kind: "choice", default: "md", options: choices(controlSizeOptions) },
    { id: "tone", label: "Accent tone", group: "field", kind: "choice", default: "blue", options: choices(trueColorOptions) },
    { id: "inputFillTone", label: "Input fill tone", group: "field", kind: "choice", default: "auto", prop: null, options: [auto, ...choices(trueColorOptions)], emit: (v) => v === "auto" ? null : `inputFillTone=${JSON.stringify(v)}` },
    { id: "panelVariant", label: "Dropdown variant", group: "panel", kind: "choice", default: "auto", options: [auto, ...choices(surfaceVariantOptions)] },
    { id: "panelCorner", label: "Dropdown corner", group: "panel", kind: "choice", default: "auto", options: choices(panelCornerOptions) },
    { id: "panelTone", label: "Dropdown tone", group: "panel", kind: "choice", default: "auto", options: [auto, { value: "none", label: "None" }, ...choices(trueColorOptions)] },
    { id: "optionHoverTone", label: "Dropdown row hover tone", group: "panel", kind: "choice", default: "auto", prop: null, options: [auto, { value: "selected", label: "Group tone" }, ...choices(trueColorOptions)], emit: (v) => v === "auto" ? null : `optionHoverTone=${JSON.stringify(v)}` },
    { id: "raisedSurface", label: "Raised dropdown surface", group: "panel", kind: "toggle", default: false },
    { id: "shape", label: "Variable groups", group: "data", kind: "choice", default: DEFAULT_SHAPE, prop: null, options: Object.entries(SHAPE_LABELS).map(([value, label]) => ({ value, label })) },
    { id: "resolve", label: "Show resolved values", group: "data", kind: "toggle", default: true, prop: null },
    { id: "disabled", label: "Disabled", group: "data", kind: "toggle", default: false },
    { id: "loading", label: "Loading variables", group: "data", kind: "toggle", default: false },
    { id: "placeholder", label: "Placeholder", group: "data", kind: "text", default: "", placeholder: "Enter a value or pick a variable…" },
    { id: "title", label: "Dropdown title", group: "data", kind: "text", default: "", placeholder: "Insert variable" },
  ],
};

export const VARIABLE_PICKER_FIELDS = variablePickerConfig.fields.filter((field) => field.id !== "shape" && field.id !== "resolve");

export function variablePickerCode({ state, h }: PlaygroundCodeContext): string {
  const resolver = resolveOf(state);
  const attrs = ["groups={GROUPS}", "value={value}", "onChange={setValue}", "onPlainValueChange={setPlainValue}", ...(resolver ? ["resolve={resolveVariable}"] : []), ...h.props({ fields: VARIABLE_PICKER_FIELDS })];
  return [
    'import { useState } from "react";',
    `import { VariablePicker, type SmartVariableGroup${resolver ? ", type SmartVariable" : ""} } from "@cjlapao/ui-kit";`,
    "",
    `const GROUPS: SmartVariableGroup[] = ${groupsLiteral(state)}`,
    ...(resolver ? ["", "const resolveVariable = (variable: SmartVariable) =>", '  variable.value ? { state: "resolved" as const, value: variable.value } : { state: "missing" as const, value: "" };'] : []),
    "", "export default function Demo() {", '  const [value, setValue] = useState("");', '  const [plainValue, setPlainValue] = useState("");', "  return (", "    <>", h.indent(h.element("VariablePicker", attrs, 0), 6), '      <p>Value: {value}</p>', '      <p>Without delimiters: {plainValue}</p>', "    </>", "  );", "}", "",
  ].join("\n");
}
