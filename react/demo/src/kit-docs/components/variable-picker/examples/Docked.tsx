import { useState } from "react";
import {
  FormField,
  VariablePicker,
  type SmartVariableGroup,
} from "@cjlapao/ui-kit";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "app",
    label: "Environment",
    tone: "violet",
    variables: [
      { key: "REGION", label: "Region", value: "eu-west-1" },
      { key: "STAGE", label: "Stage", value: "prod" },
    ],
  },
  {
    id: "secrets",
    label: "Secrets",
    tone: "rose",
    variables: [
      { key: "API_KEY", label: "API key", value: "sk-live-9f2c", secret: true },
    ],
  },
  {
    id: "infra",
    label: "Runtime",
    variables: [
      { key: "MEMORY_LIMIT", label: "Memory limit", value: "512Mi" },
    ],
  },
];

/** The field and its dropdown can have independent surfaces. */
export default function Docked() {
  const [value, setValue] = useState("");
  return (
    <FormField label="Environment value">
      <VariablePicker
        groups={GROUPS}
        value={value}
        onChange={setValue}
        title="Choose an environment variable"
        variant="glass"
        corner="rounded-xl"
        panelVariant="outlined"
        panelCorner="rounded-lg"
        optionHoverTone="selected"
      />
    </FormField>
  );
}
