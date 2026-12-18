import { Radio, RadioGroup } from "@cjlapao/ui-kit";

export default function States() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <RadioGroup
        label="Shipping"
        description="Every option carries the real disabled attribute."
        defaultValue="standard"
        disabled
      >
        <Radio label="Standard" value="standard" />
        <Radio label="Express" value="express" />
      </RadioGroup>

      <RadioGroup label="Storage tier" defaultValue="basic">
        <Radio label="Basic" value="basic" />
        {/* One option parked on its own, the rest still live. */}
        <Radio label="Premium" value="premium" disabled />
        <Radio label="Enterprise" value="enterprise" />
      </RadioGroup>

      <RadioGroup
        label="Region"
        required
        validationStatus="error"
        validationMessage="Pick a region before deploying."
      >
        <Radio label="us-east" value="us-east" />
        <Radio label="eu-west" value="eu-west" />
      </RadioGroup>
    </div>
  );
}
