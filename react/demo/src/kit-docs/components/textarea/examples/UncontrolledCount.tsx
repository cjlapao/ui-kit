import { useState } from "react";
import { Textarea } from "@cjlapao/ui-kit";

const SEED = "The same opening line, typed before you arrived.";

export default function UncontrolledCount() {
  const [text, setText] = useState(SEED);

  return (
    <div className="grid w-full gap-6 sm:grid-cols-2">
      <Textarea
        label="Held by the page"
        helpText="The counter follows every keystroke."
        maxLength={80}
        showCount
        resize="none"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Textarea
        label="Held by the field"
        helpText="Type here — the counter keeps its old answer."
        maxLength={80}
        showCount
        resize="none"
        defaultValue={SEED}
      />
    </div>
  );
}
