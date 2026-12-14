import { useState } from "react";
import { InputMask, type InputMaskValueDetail } from "@cjlapao/ui-kit";

export default function Unmask() {
  const [detail, setDetail] = useState<InputMaskValueDetail>({
    value: "",
    rawValue: "",
  });
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <InputMask
        mask="9999 9999 9999 9999"
        unmask
        placeholder="Card number"
        aria-label="Card number"
        onValueChange={setDetail}
      />
      <pre className="overflow-x-auto rounded-lg border border-black/10 p-3 font-mono text-xs dark:border-white/10">
        {JSON.stringify(detail, null, 2)}
      </pre>
    </div>
  );
}
