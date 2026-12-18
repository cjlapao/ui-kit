import { useState } from "react";
import { SmartInput } from "@cjlapao/ui-kit";
import type { InputVariant, SmartVariableGroup } from "@cjlapao/ui-kit";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "release",
    label: "Release",
    icon: "Rocket",
    tone: "emerald",
    variables: [
      {
        key: "REGION",
        label: "Region",
        description: "Where this release lands.",
        value: "eu-central-1",
      },
      {
        key: "CHANNEL",
        label: "Channel",
        description: "Release channel.",
        defaultValue: "stable",
      },
    ],
  },
];

const VALUE = "https://{{ var::release::REGION }}.example.com/{{ var::release::CHANNEL }}";

const SURFACES: { variant: InputVariant; note: string }[] = [
  { variant: "flat", note: "the resting field" },
  { variant: "elevated", note: "lifted off the page" },
  { variant: "ghost", note: "no box until you hover" },
  { variant: "underline", note: "a rule, and nowhere to put a fill" },
  { variant: "glass", note: "blurs what is behind it" },
  { variant: "gradient", note: "glows in a separate wrapper span" },
];

/**
 * One value across every input surface, so the shared recipe can be read side
 * by side. All six are the same component with `variant` moved: the same
 * padding table, the same focus ring and the same picker, and each one opens
 * its card in the surface its variant maps to.
 */
export default function Surfaces() {
  const [value, setValue] = useState(VALUE);

  return (
    <div className="flex flex-col gap-3">
      {SURFACES.map((surface) => (
        // A plain div, not a label: the field is a bordered box of divs and a
        // label around it would promise an association nothing can honour.
        <div key={surface.variant} className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
            variant=&ldquo;{surface.variant}&rdquo;{" "}
            <span className="font-normal normal-case opacity-60">
              {surface.note}
            </span>
          </span>
          <SmartInput
            value={value}
            onChange={setValue}
            groups={GROUPS}
            variant={surface.variant}
            tone="emerald"
            aria-label={`Release URL on the ${surface.variant} surface`}
          />
        </div>
      ))}
      <p className="text-xs opacity-60">
        Every row edits the same string, so a token inserted in one appears in
        all six — in value view the channel reads “stable”, its declared default,
        while the region is the value itself.
      </p>
    </div>
  );
}
