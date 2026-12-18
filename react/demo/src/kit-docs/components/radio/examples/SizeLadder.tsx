import { CONTROL_SIZES, Radio, type RadioSize } from "@cjlapao/ui-kit";

/**
 * Standalone radios on the shared xs–xl scale — each rung its own native
 * group (`name` per rung), which is exactly what the ladder rule means for a
 * lone radio outside a `RadioGroup`.
 */
export default function SizeLadder() {
  return (
    <div className="flex flex-col gap-3">
      {CONTROL_SIZES.map((each: RadioSize) => (
        <Radio
          key={each}
          tone="blue"
          size={each}
          name={`ladder-${each}`}
          defaultChecked
          label={`Size ${each}`}
          description="The circle sits on the label's cap height at every step."
        />
      ))}
    </div>
  );
}
