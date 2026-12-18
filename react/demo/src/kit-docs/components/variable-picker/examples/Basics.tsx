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
      {
        key: "REGION",
        label: "Region",
        description: "Where the capsule runs",
        value: "eu-west-1",
      },
      {
        key: "STAGE",
        label: "Stage",
        description: "Which release lane this is",
        value: "prod",
      },
    ],
  },
  {
    id: "infra",
    label: "Runtime",
    variables: [
      {
        key: "PORT",
        label: "Port",
        type: "env",
        description: "The container’s listen port",
        value: "8080",
      },
    ],
  },
];

/** A field that accepts either a literal or a variable reference. */
export default function Basics() {
  const [value, setValue] = useState("");
  return (
    <FormField label="Region">
      <VariablePicker groups={GROUPS} value={value} onChange={setValue} />
    </FormField>
  );
}
