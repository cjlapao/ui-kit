import { CustomIcon, ExpandableButton } from "@cjlapao/ui-kit";
import type { ReactNode } from "react";

const Swatch = ({
  label,
  spoken,
  hint,
  children,
}: {
  label: string;
  spoken: string;
  hint: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-1.5">
    {children}
    <span className="text-[10px] uppercase tracking-wide opacity-60">
      {label}
    </span>
    <span
      className="text-[11px] italic opacity-80"
      data-spoken={label.toLowerCase().replace(/[^a-z]+/g, "-")}
    >
      reads “{spoken}”
    </span>
    <span className="max-w-[13rem] text-center text-[10px] opacity-60">
      {hint}
    </span>
  </div>
);

/**
 * Where the accessible name comes from, in the order the component tries
 * (`ExpandableButton.tsx:462-463`): `aria-label`, then `srLabel`, then a label
 * that happens to be a string — and if none of those exist, one English literal
 * the kit keeps for itself (:468). The visible label is in the running order only
 * as a fallback, because the track it sits in is `aria-hidden` while it is
 * collapsed (:436-442).
 */
const Naming = () => (
  <div className="flex w-full flex-wrap items-end gap-6">
    <Swatch
      label="String label"
      spoken="New message"
      hint="No name props at all: the visible text is the name, which is why label is required."
    >
      <ExpandableButton icon="Send" label="New message" size="lg" />
    </Swatch>

    <Swatch
      label="srLabel wins"
      spoken="Compose a new message"
      hint="A string label is present and loses — the announced name is the one you chose."
    >
      <ExpandableButton
        icon="Send"
        label="New message"
        srLabel="Compose a new message"
        size="lg"
      />
    </Swatch>

    <Swatch
      label="aria-label wins"
      spoken="Ship it"
      hint="Both name props set, so aria-label takes it (:462). The styled tooltip would take the title too (:464)."
    >
      <ExpandableButton
        icon="Send"
        label="New message"
        srLabel="This one is ignored"
        aria-label="Ship it"
        tooltip="Ship it now"
        size="lg"
      />
    </Swatch>

    <Swatch
      label="Markup label"
      spoken="Expandable button"
      hint="Neither name prop, and the label is an element — no text to fall back to, so the kit’s own literal names it (:468)."
    >
      <ExpandableButton
        icon={<CustomIcon icon="Send" size="lg" />}
        label={<em>New message</em>}
        size="lg"
      />
    </Swatch>

    <Swatch
      label="Markup, named"
      spoken="Compose a new message"
      hint="The same control with one prop added. An element label makes a name prop load-bearing."
    >
      <ExpandableButton
        icon={<CustomIcon icon="Send" size="lg" />}
        label={<em>New message</em>}
        srLabel="Compose a new message"
        size="lg"
      />
    </Swatch>
  </div>
);

export default Naming;
