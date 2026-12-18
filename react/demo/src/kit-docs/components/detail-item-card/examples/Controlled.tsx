import { useState } from "react";
import { Button, DetailItemCard } from "@cjlapao/ui-kit";

/**
 * Controlled mode, which is what passing any boolean to `expanded` means — the
 * component decides by asking `typeof expanded === "boolean"`, so `false` is not
 * "uncontrolled" and neither is leaving it undefined.
 *
 * `onToggle` still fires in this mode: the card reports what the reader asked for
 * and then waits for the caller to agree. The log below moves on every disclosure
 * click whether or not the detail actually opens, which is exactly the seam a
 * confirmation prompt or a lazy load belongs in.
 */
export default function Controlled() {
  const [expanded, setExpanded] = useState(false);
  const [log, setLog] = useState("nothing asked yet");

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="xs" variant="outline" onClick={() => setExpanded(true)}>
          Open the detail
        </Button>
        <Button size="xs" variant="outline" onClick={() => setExpanded(false)}>
          Close it
        </Button>
      </div>
      <DetailItemCard
        variant="outlined"
        tone="violet"
        title="release-gate"
        subtitle="Owned by the app above it"
        icon="Shield"
        expanded={expanded}
        onToggle={(next) => setLog(next ? "asked to open" : "asked to close")}
        onClick={() => setExpanded((value) => !value)}
      >
        <p>
          Clicking the row flips the app's own state, which is the only thing that can
          move this card now. The chevron reports the request and then waits, because
          its click only reaches onToggle.
        </p>
      </DetailItemCard>
      <p className="text-xs opacity-70">onToggle said: {log}.</p>
    </div>
  );
}
