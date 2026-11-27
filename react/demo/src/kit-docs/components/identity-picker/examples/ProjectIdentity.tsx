import { useState } from "react";
import { IdentityPicker, type IdentityValue } from "@cjlapao/ui-kit";

/**
 * The card is controlled here: `value` is the app’s own state and `onChange` is
 * the only thing that writes it, so Reset, a tile and the initials field all
 * arrive at the same place. The live region says out loud what the card handed
 * back, because `null` is one of the values an app has to handle.
 */
export default function ProjectIdentity() {
  const [identity, setIdentity] = useState<IdentityValue>({
    type: "emoji",
    emoji: "⚡",
  });
  const [saved, setSaved] = useState("Nothing saved yet.");

  return (
    <div className="w-full max-w-xl space-y-3">
      <IdentityPicker
        name="Project Atlas"
        value={identity}
        tone="blue"
        variant="glass"
        onChange={(next) => {
          setIdentity(next);
          setSaved(`Saved ${describe(next)}`);
        }}
      />
      <p aria-live="polite" className="text-xs text-neutral-500">
        {saved}
      </p>
    </div>
  );
}

function describe(identity: IdentityValue): string {
  if (identity === null) return "no identity — Reset was pressed";
  if (identity.type === "emoji") return `the emoji ${identity.emoji}`;
  if (identity.type === "monogram") return `the monogram “${identity.text}”`;
  if (identity.file) return `the file ${identity.file.name}`;
  return `the saved image ${identity.src ?? "with no src"}`;
}
