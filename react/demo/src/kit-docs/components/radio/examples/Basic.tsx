import { useState } from "react";
import { Radio, RadioGroup } from "@cjlapao/ui-kit";

const PLANS = ["Monthly", "Quarterly", "Annual"];

export default function Basic() {
  const [plan, setPlan] = useState("Monthly");

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <RadioGroup
        label="Billing cycle"
        description="Determines when the invoice lands."
        value={plan}
        onValueChange={setPlan}
      >
        {PLANS.map((option) => (
          <Radio key={option} label={option} value={option} />
        ))}
      </RadioGroup>
      <p className="text-xs opacity-70">Selected: {plan}</p>
    </div>
  );
}
