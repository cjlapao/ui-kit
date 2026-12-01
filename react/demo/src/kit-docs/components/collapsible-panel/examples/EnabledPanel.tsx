import { useState } from "react";
import { CollapsiblePanel } from "@cjlapao/ui-kit";

export default function EnabledPanel() {
  const [enabled, setEnabled] = useState(false);
  return (
    <CollapsiblePanel
      title="Run only when"
      subtitle="Skip this step unless its conditions are met."
      enableToggle
      enabled={enabled}
      onEnabledChange={setEnabled}
      toggleTone="emerald"
    >
      <p>Configure the conditions for this step.</p>
    </CollapsiblePanel>
  );
}
