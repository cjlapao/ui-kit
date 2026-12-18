import { useState } from "react";
import { KeyValueArrayField } from "@cjlapao/ui-kit";
import type { KeyValuePair, KeyValueArrayFieldVariant } from "@cjlapao/ui-kit";

const SURFACES: KeyValueArrayFieldVariant[] = [
  "outlined",
  "elevated",
  "tonal",
  "glass",
  "plain",
];

const PAIRS: KeyValuePair[] = [{ key: "tier", value: "gold" }];

/** Each surface holds its own array, so editing one leaves the others alone. */
function Specimen({ surface }: { surface: KeyValueArrayFieldVariant }) {
  const [pairs, setPairs] = useState(PAIRS);
  return (
    <div className="flex flex-col gap-2">
      <KeyValueArrayField
        label={surface}
        value={pairs}
        onChange={setPairs}
        variant={surface}
        tone={surface === "glass" ? "blue" : "none"}
      />
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        {surface === "plain"
          ? "No card at all — the rows keep their headings, their buttons and their group, and the page owns the surface."
          : "The rows are the same markup on every surface; only the card beneath them changes."}
      </p>
    </div>
  );
}

export default function Surfaces() {
  return (
    <div className="grid w-full gap-6 xl:grid-cols-2">
      {SURFACES.map((surface) => (
        <Specimen key={surface} surface={surface} />
      ))}
    </div>
  );
}
