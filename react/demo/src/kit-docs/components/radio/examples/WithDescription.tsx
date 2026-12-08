import { Radio, RadioGroup } from "@cjlapao/ui-kit";
import type { RadioDescriptionPlacement } from "@cjlapao/ui-kit";

type Pick = {
  value: string;
  label: string;
  description: string;
  descriptionPlacement?: RadioDescriptionPlacement;
};

const PICKS: Pick[] = [
  {
    value: "digest",
    label: "Weekly digest",
    description: "One email a week, everything worth reading.",
  },
  {
    value: "mentions",
    label: "Mentions only",
    description: "Ping me when someone says my name.",
    descriptionPlacement: "inline",
  },
  { value: "off", label: "Nothing", description: "Silence, honoured." },
];

export default function WithDescription() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <RadioGroup label="Notifications" defaultValue="digest">
        {PICKS.map((pick) => (
          <Radio
            key={pick.value}
            tone="blue"
            label={pick.label}
            value={pick.value}
            description={pick.description}
            descriptionPlacement={pick.descriptionPlacement}
          />
        ))}
      </RadioGroup>
    </div>
  );
}
