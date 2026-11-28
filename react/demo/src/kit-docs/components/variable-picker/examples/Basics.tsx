import { useState } from "react";
import {
  Button,
  FormField,
  Input,
  VariablePicker,
  type SmartVariable,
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

/**
 * The two props a page has to supply. `onSelect` reports the whole variable, token
 * included, so the caller decides where it goes — here, onto the end of the value the
 * field already holds. Nothing in the picker owns the field.
 */
export default function Basics() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("https://");

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <FormField label="Webhook URL">
        <Input value={url} onChange={(event) => setUrl(event.target.value)} />
      </FormField>
      <Button color="blue" onClick={() => setOpen((prev) => !prev)}>
        {open ? "Done choosing" : "Insert a variable"}
      </Button>
      {open && (
        <VariablePicker
          groups={GROUPS}
          onSelect={(variable: SmartVariable) => {
            setUrl((prev) => `${prev}${variable.fullToken}`);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
