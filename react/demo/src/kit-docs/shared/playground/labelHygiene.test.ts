import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";

/**
 * Guards the one piece of playground prose a reader should never have to read:
 * a **source citation worn as a label**.
 *
 * `label:` is what the controls column prints — and for a toggle it is the
 * `aria-label` of the switch itself, so it is also spoken. `(:44,:139)` is
 * scaffolding for whoever audits the page against `react/src`, and it already
 * lives where a reader expects it: the `PropsTable` rows, the hint and the
 * accessibility topics. In a knob's label it is noise.
 *
 * This reads every page's real config rather than a fixture, so a citation that
 * slips into any new page fails the suite at the page that introduced it.
 */

/** Every `*.Playground.ts` config the pages use, eagerly imported. */
const configs = import.meta.glob("../../components/*/*Playground.ts", {
  eager: true,
}) as Record<string, Record<string, unknown>>;

/** Every string reachable as a `label`, `title` or `note` on a config — fields,
 *  groups, data sources and the options inside them. All three are printed in
 *  the controls column, so none of them may carry scaffolding. */
const printedStrings = (value: unknown, key?: string, out: string[] = []): string[] => {
  if (typeof value === "string") {
    if (key === "label" || key === "title" || key === "note") out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const entry of value) printedStrings(entry, key, out);
    return out;
  }
  if (value && typeof value === "object") {
    for (const [childKey, child] of Object.entries(value)) {
      // Never follow a React element or an emitted string: `render`, `emit`,
      // `source` and friends are functions or code, not chrome text.
      if (typeof child === "function") continue;
      printedStrings(child, childKey, out);
    }
  }
  return out;
};

const pages = Object.entries(configs);

describe("playground control labels", () => {
  it("finds the page configs to check", () => {
    expect(pages.length).toBeGreaterThan(10);
  });

  for (const [file, module] of pages) {
    const parts = file.split("/");
    const slug = parts[parts.length - 2] ?? file;
    const offenders: string[] = [];
    for (const exported of Object.values(module)) {
      for (const text of printedStrings(exported)) {
        if (hasCitation(text)) offenders.push(text);
      }
    }
    it(`${slug} wears no source citation on a control`, () => {
      expect(offenders).toEqual([]);
    });
  }
});
