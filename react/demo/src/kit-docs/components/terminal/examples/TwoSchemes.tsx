import { Terminal } from "@cjlapao/ui-kit";
import type { TerminalTheme } from "@cjlapao/ui-kit";

const DEMO = "\x1b[31mred\r\n\x1b[32mgreen\r\n\x1b[33myellow\r\n\x1b[0m\x1b[1mbold\x1b[0m\r\n";

/** Only three keys: the other thirteen colours stay whatever the scheme's palette has. */
const PAPER: TerminalTheme = {
  background: "#fbfaf7",
  foreground: "#26221c",
  cursor: "#b45309",
};

/**
 * `scheme` is the one knob that moves the terminal and its chrome together: it sets
 * `data-color-scheme`, the CSS `color-scheme` of the card, and the ANSI palette the
 * grid paints with — and `dark` brings Tailwind's `dark` class with it, so a dark
 * terminal can sit on a light page. `terminalTheme` is merged over that palette, not
 * put in place of it.
 */
export default function TwoSchemes() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Terminal height={170} scheme="light" initialData={DEMO} ariaLabel="Light bench" />
      <Terminal height={170} initialData={DEMO} ariaLabel="The page's bench" />
      <Terminal
        height={170}
        scheme="light"
        terminalTheme={PAPER}
        initialData={DEMO}
        ariaLabel="Paper bench"
      />
    </div>
  );
}
