import { IconButton } from "@cjlapao/ui-kit";
import type { ReactNode } from "react";

const Swatch = ({
  label,
  spoken,
  children,
}: {
  label: string;
  spoken: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-1.5">
    {children}
    <span className="text-[10px] uppercase tracking-wide opacity-60">
      {label}
    </span>
    <span
      className="text-[11px] italic opacity-80"
      data-spoken={label.toLowerCase().replace(/ /g, "-")}
    >
      reads “{spoken}”
    </span>
  </div>
);

/**
 * The three ways this control can be named, and what each one actually says. The
 * last one is the case the kit refuses to leave broken: an icon button with no
 * name at all still ships a screen-only label, because a bare glyph announced as
 * "button" teaches a screen-reader user nothing.
 */
const Naming = () => (
  <div className="flex w-full flex-wrap items-end gap-6">
    <Swatch label="srLabel" spoken="Send the message">
      <IconButton icon="Send" srLabel="Send the message" size="lg" />
    </Swatch>
    <Swatch label="aria-label wins" spoken="Ship it">
      <IconButton
        icon="Send"
        srLabel="This one is ignored"
        aria-label="Ship it"
        size="lg"
      />
    </Swatch>
    <Swatch label="Neither" spoken="Icon button">
      <IconButton icon="Send" size="lg" />
    </Swatch>
    <Swatch label="With a tooltip" spoken="Duplicate the file">
      <IconButton
        icon="Star"
        srLabel="Duplicate the file"
        tooltip="Duplicate the file"
        size="lg"
      />
    </Swatch>
  </div>
);

export default Naming;
