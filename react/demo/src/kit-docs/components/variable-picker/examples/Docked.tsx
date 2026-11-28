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

/**
 * The flow the component is built for: a word is already being typed, so the card opens
 * with it in the box — `initialSearch` seeds the field on open and does not lock it, so
 * the reader keeps editing from there. The word is read once, when the card mounts, which
 * is why the card is mounted on the click instead of being kept open: editing the word
 * afterwards would not rewrite a box the reader is holding. `title` renames the header for
 * this one call site, and `onClose` is what makes the header button and `Escape` do
 * anything.
 */
export default function Docked() {
  const [greeting, setGreeting] = useState("Good morning, ");
  const [word, setWord] = useState("region");
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <FormField label="Greeting">
        <Input value={greeting} readOnly />
      </FormField>
      <FormField label="Word to look for">
        <Input value={word} onChange={(event) => setWord(event.target.value)} />
      </FormField>
      <div className="flex items-center gap-2">
        <Button color="blue" onClick={() => setOpen(true)}>
          Insert a variable
        </Button>
        {open && (
          <span className="text-xs text-neutral-400">
            Escape closes it — once the box is empty, at least.
          </span>
        )}
      </div>
      {open && (
        <VariablePicker
          groups={GROUPS}
          title="Insert into the greeting"
          initialSearch={word}
          optionHoverTone="selected"
          variant="outlined"
          onClose={() => setOpen(false)}
          onSelect={(variable: SmartVariable) => {
            setGreeting((prev) => `${prev}${variable.fullToken}`);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
