import { Radio, RadioGroup } from "@cjlapao/ui-kit";

export default function InlineGroup() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <RadioGroup
        label="Sort by"
        direction="horizontal"
        size="sm"
        tone="indigo"
        defaultValue="updated"
      >
        <Radio label="Updated" value="updated" />
        <Radio label="Created" value="created" />
        <Radio label="Name" value="name" />
        <Radio label="Size" value="size" />
      </RadioGroup>
      <RadioGroup
        label="Density"
        direction="horizontal"
        size="lg"
        variant="elevated"
        tone="emerald"
        defaultValue="cosy"
      >
        <Radio label="Cosy" value="cosy" />
        <Radio label="Comfy" value="comfy" />
        <Radio label="Roomy" value="roomy" />
      </RadioGroup>
    </div>
  );
}
