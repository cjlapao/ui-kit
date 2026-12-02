import { useState } from "react";
import { VariablePicker } from "@cjlapao/ui-kit";
import type { VariablePickerProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { groupsOf, resolveOf, RESOLVER } from "./variablePickerFixture";
import { variablePickerCode, variablePickerConfig } from "./variablePickerPlayground";

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const [value, setValue] = useState("");
  const [plainValue, setPlainValue] = useState("");
  const props: VariablePickerProps = {
    groups: groupsOf(state),
    value,
    onChange: setValue,
    onPlainValueChange: setPlainValue,
    variant: state.variant as VariablePickerProps["variant"],
    corner: state.corner as VariablePickerProps["corner"],
    size: state.size as VariablePickerProps["size"],
    tone: state.tone as VariablePickerProps["tone"],
    panelVariant: state.panelVariant as VariablePickerProps["panelVariant"],
    panelCorner: state.panelCorner as VariablePickerProps["panelCorner"],
    panelTone: state.panelTone as VariablePickerProps["panelTone"],
    raisedSurface: state.raisedSurface === true,
    disabled: state.disabled === true,
    loading: state.loading === true,
    ...(state.inputFillTone !== "auto" ? { inputFillTone: state.inputFillTone as VariablePickerProps["inputFillTone"] } : {}),
    ...(state.optionHoverTone !== "auto" ? { optionHoverTone: state.optionHoverTone as VariablePickerProps["optionHoverTone"] } : {}),
    ...(state.placeholder ? { placeholder: String(state.placeholder) } : {}),
    ...(state.title ? { title: String(state.title) } : {}),
    ...(resolveOf(state) ? { resolve: RESOLVER } : {}),
  };
  return (
    <div data-stage="variable-picker" className="w-full max-w-md space-y-3">
      <VariablePicker {...props} />
      <p className="text-xs text-neutral-500 dark:text-neutral-400">Type a value or open the dropdown to choose a variable. Input appearance controls style the field; dropdown appearance controls style the menu.</p>
      <p className="break-all font-mono text-xs text-neutral-600 dark:text-neutral-400">Value: {value || "—"}</p>
      <p className="break-all font-mono text-xs text-neutral-600 dark:text-neutral-400">Without delimiters: {plainValue || "—"}</p>
    </div>
  );
};

export function VariablePickerPlayground() {
  const playground = usePlayground(variablePickerConfig);
  return <Playground playground={playground} code={variablePickerCode} preview={Stage} filename="VariablePickerExample.tsx" />;
}
export default VariablePickerPlayground;
