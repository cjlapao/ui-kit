import { useState } from "react";
import { KeyValueArrayField } from "@cjlapao/ui-kit";
import type { KeyValuePair } from "@cjlapao/ui-kit";

const PAIRS: KeyValuePair[] = [
  { key: "tier", value: "gold" },
  { key: "region", value: "eu-west-1" },
];

function Rows({
  caption,
  ...props
}: {
  caption: string;
  tone?: "amber" | "none";
  inputTone?: "blue";
  inputFillTone?: "emerald";
}) {
  const [pairs, setPairs] = useState(PAIRS);
  return (
    <div className="flex flex-col gap-2">
      <KeyValueArrayField
        label="Release notes"
        value={pairs}
        onChange={setPairs}
        {...props}
      />
      <p className="text-xs text-neutral-500 dark:text-neutral-400">{caption}</p>
    </div>
  );
}

export default function RowHues() {
  return (
    <div className="grid w-full gap-6 xl:grid-cols-3">
      <Rows
        tone="amber"
        caption="One hue owns all three: the card, the add button and the focus ring inside the inputs."
      />
      <Rows
        tone="amber"
        inputTone="blue"
        caption="The inputs answer to a hue of their own while the card and the add button stay amber."
      />
      <Rows
        tone="none"
        inputFillTone="emerald"
        caption="A fill hue with no accent: the field is tinted, the focus ring and the button are grey."
      />
    </div>
  );
}
