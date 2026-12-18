import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { filterBarCode, filterBarConfig } from "./filterBarPlayground";
import {
  DEVICES,
  ITEM_LABEL,
  LOADING_MESSAGE,
  RING_VALUE,
  SEARCH_PLACEHOLDER,
  TRAILING_LABEL,
} from "./filterBarFixture";
import { FILTER_BAR_PROPS } from "./FilterBarPage";

/**
 * The Code view is this page's promise, so these tests read text rather than
 * pixels: the snippet has to be the strip on screen, and every attribute in it
 * has to be a row of the API table. Four rules are checked rather than assumed:
 *
 *   • the bar filters nothing, so the counts print as the caller's own
 *     arithmetic over a `results` const the snippet shows in full;
 *   • the levers that are not props — the two arms, who holds the value, the
 *     slot content — reshape `FILTERS`, the seeded literal or the JSX, and never
 *     arrive as an attribute the component cannot read;
 *   • an attribute appears only where the reader moved off the documented
 *     default, and a field hidden by `when` prints nothing even when set;
 *   • `searchProps` stays one object: no bare `onSearch=` can leak out of it.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of filterBarConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(filterBarConfig, state);
  return filterBarCode({ state, data: {}, h });
};

/** The `<FilterBar …>` tag alone, so the demo wrapper cannot read as its own. */
const TAG = /<FilterBar[\s>]/;

const openingTag = (code: string): string => {
  // `useState<FilterBarValue>` also contains the name, so the tag is found by
  // what follows it — whitespace or the closing bracket — not by the name alone.
  const match = TAG.exec(code);
  if (!match) throw new Error("the snippet prints no <FilterBar tag");
  const start = match.index;
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<FilterBar".length; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return rest.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${rest}`);
};

/** Attribute names on the opening tag, quote- and brace-aware. */
const attributes = (code: string): string[] => {
  const opening = openingTag(code);
  const names: string[] = [];
  let quote = "";
  let token = "";
  let depth = 0;
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && depth === 0) {
      if (/^[A-Za-z][A-Za-z0-9-]*$/.test(token)) names.push(token);
    }
    token = "";
  };
  for (let index = 0; index < opening.length; index += 1) {
    const char = opening[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") {
      push();
      depth += 1;
      continue;
    }
    if (char === "}") {
      push();
      depth -= 1;
      continue;
    }
    if (/\s/.test(char)) {
      push();
      precededBySpace = true;
      continue;
    }
    if (char === "=" || char === "/") {
      push();
      precededBySpace = false;
      continue;
    }
    token += char;
  }
  push();
  return names;
};

/** Every prop name the API table documents, including the combined rows. */
const documented = (): Set<string> => {
  const names = new Set<string>();
  for (const row of FILTER_BAR_PROPS) {
    for (const part of row.name.split("/")) names.add(part.trim());
  }
  return names;
};

const EVERY_STATE: Partial<PlaygroundState>[] = [
  { mode: "controlled" },
  { seed: "none" },
  { seed: "two" },
  { seed: "enrollment", enrollmentArm: "single" },
  { seed: "name", textDisplay: "menu" },
  { searchText: "build" },
  { itemLabel: "machines" },
  { showSearch: false, showFilterLabel: false, showEmptyState: false, showClearAll: false },
  { showResultCount: "hidden", showMenuCounts: false },
  { format: "mobile" },
  { format: "tablet" },
  { showLeading: true, showTrailing: true },
  { size: "lg", variant: "glass", transparency: "medium", glassOpacity: "heavy" },
  { tone: "none" },
  { color: "emerald" },
  { corner: "rounded-md", padding: "sm", spring: "bouncy" },
  { buttonVariant: "solid", buttonDashed: false, chipVariant: "solid", chipTone: "violet" },
  { loading: true },
  { loading: true, loaderType: "spinner", loadingMessage: LOADING_MESSAGE },
  { loading: true, loaderType: "progress", loaderProgress: 25 },
  { disabled: true },
  { debounceMs: 0, autoSearch: false, searchBusy: true },
  { filtersOverflow: "scroll" },
];

describe("Filter Bar snippet — the Code view", () => {
  it("prints the page a reader would paste, imports and all", () => {
    const code = snippet();
    expect(code).toContain('import { FilterBar, type FilterBarValue } from "@cjlapao/ui-kit";');
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain("export default function Demo() {");
    expect(code).toContain("<FilterBar");
    expect(openingTag(code).endsWith("/>")).toBe(true);
    expect(code).toContain("<ul");
  });

  it("declares the dataset and the categories once, above the component", () => {
    const code = snippet();
    const devicesAt = code.indexOf("const DEVICES = [");
    const filtersAt = code.indexOf("const FILTERS = [");
    const demoAt = code.indexOf("export default function Demo()");
    expect(devicesAt).toBeGreaterThanOrEqual(0);
    expect(filtersAt).toBeGreaterThan(devicesAt);
    expect(demoAt).toBeGreaterThan(filtersAt);
    expect(code).toContain('name: "Build server",');
    expect(code).toContain('id: "status",');
  });

  it("prints the counts as the caller's own arithmetic, with the predicate shown", () => {
    const code = snippet();
    expect(code).toContain("filteredCount={results.length}");
    expect(code).toContain("totalCount={DEVICES.length}");
    expect(code).toContain("const results = DEVICES.filter(");
    expect(code).toContain("device.name.toLowerCase().includes(query.toLowerCase())");
    // The list under the bar renders the same `results` the summary counts.
    expect(code).toContain("{results.map((device) => (");
  });

  it("keeps every arm of that predicate inside its own parentheses", () => {
    // `a && !x || y` would mean something else entirely — the printed code has
    // to be the predicate the stage actually runs, precedence included.
    const code = snippet();
    expect(code).toContain("&& (!applied.status?.length || applied.status.includes(device.status))");
    expect(code).toContain("&& (!applied.user?.length || applied.user.includes(device.user))");
  });

  it("hands search to SearchBar as one object, never as loose attributes", () => {
    const code = snippet({ searchText: "build", debounceMs: 150, autoSearch: false });
    // Whitespace-folded: the emitter stacks long attributes, which must not
    // change what the reader copies.
    const flat = code.replace(/\s+/g, " ");
    expect(flat).toMatch(
      new RegExp(
        "searchProps=\\{\\{[^}]*onSearch: setQuery[^}]*" +
          `initialValue: "build"[^}]*placeholder: "${SEARCH_PLACEHOLDER}"[^}]*debounceMs: 150[^}]*autoSearch: false`,
      ),
    );
    const names = attributes(code);
    for (const loose of ["onSearch", "placeholder", "debounceMs", "autoSearch", "initialValue"]) {
      expect(names).not.toContain(loose);
    }
  });

  it("seeds the value the way the mode holds it, and not at all when nothing is applied", () => {
    const uncontrolled = snippet({ seed: "status" });
    expect(uncontrolled).toContain('const INITIAL = { status: ["online"] };');
    expect(uncontrolled).toContain("defaultValue={INITIAL}");
    expect(uncontrolled).not.toContain("value={INITIAL}");

    const controlled = snippet({ seed: "two", mode: "controlled" });
    expect(controlled).toContain("value={INITIAL}");
    expect(controlled).not.toContain("defaultValue=");

    const none = snippet({ seed: "none" });
    expect(openingTag(none)).not.toContain("defaultValue=");
    expect(openingTag(none)).not.toContain("value=");
    expect(none).not.toContain("const INITIAL");
    expect(none).toContain("useState<FilterBarValue>({})");
  });

  it("writes the seed down once, so no two lines of the snippet can disagree", () => {
    const code = snippet({ seed: "two", mode: "controlled" });
    expect(code.match(/const INITIAL = /g)?.length).toBe(1);
    expect(code).toContain("useState<FilterBarValue>(INITIAL)");
    // The literal appears in the declaration and nowhere else.
    expect(code.match(/status: \["online"\]/g)?.length).toBe(1);
  });

  it("leaves the kit's own noun out of the tag and puts the reader's in", () => {
    expect(openingTag(snippet())).not.toContain("itemLabel=");
    expect(snippet({ itemLabel: "machines" })).toContain('itemLabel="machines"');
  });

  it("reshapes FILTERS from the two category levers and prints no attribute for them", () => {
    const single = snippet({ enrollmentArm: "single" });
    expect(single).toContain('id: "enrollment"');
    expect(single).toContain('type: "single"');
    const menu = snippet({ textDisplay: "menu" });
    expect(menu).toContain('display: "menu"');
    for (const code of [single, menu]) {
      const names = attributes(code);
      expect(names).not.toContain("enrollmentArm");
      expect(names).not.toContain("textDisplay");
    }
  });

  it("prints a slot as the consumer markup it is, with the state it needs", () => {
    const code = snippet({ showLeading: true, showTrailing: true });
    expect(code).toContain("<DropdownButton");
    expect(code).toContain("label={`Ring: ${ring}`}");
    expect(code).toContain(`const [ring, setRing] = useState("${RING_VALUE}");`);
    expect(code).toContain(`label="${TRAILING_LABEL}"`);
    expect(code).toContain("const [dense, setDense] = useState(false);");
    expect(code).toContain("import { FilterBar, DropdownButton, Toggle");
    expect(code).toContain("const RING_OPTIONS = ");
    expect(code).toContain('<li key={device.name} className={dense ? "p-2" : "p-4"}>');
  });

  it("says nothing at all about slots the reader did not add", () => {
    const code = snippet();
    expect(code).not.toContain("leading=");
    expect(code).not.toContain("trailing=");
    expect(code).not.toContain("DropdownButton");
    expect(code).not.toContain("Toggle");
    expect(code).not.toContain("dense");
  });

  it("keeps a prop the reader did not touch out of the tag", () => {
    const names = attributes(snippet());
    for (const untouched of [
      "size",
      "variant",
      "tone",
      "color",
      "corner",
      "padding",
      "transparency",
      "glassOpacity",
      "vibrancy",
      "spring",
      "buttonVariant",
      "buttonDashed",
      "chipVariant",
      "loading",
      "disabled",
      "showSearch",
      "showMenuCounts",
      "showResultCount",
      "format",
    ]) {
      expect(names).not.toContain(untouched);
    }
  });

  it("names the view only when the reader moved off the default one", () => {
    expect(attributes(snippet())).not.toContain("format");
    expect(openingTag(snippet({ format: "tablet" }))).toContain('format="tablet"');
    // `size` at Auto is the prop absent — the only thing that lets the rung
    // answer for the controls — and a pinned scale prints as any other prop.
    expect(openingTag(snippet({ format: "mobile", size: "lg" }))).toContain('size="lg"');
  });

  it("prints the summary as the three answers it now has", () => {
    // Auto is not a value: it is the rung's answer, so it prints nothing even on
    // the one view whose own answer is *off*.
    expect(attributes(snippet({ format: "mobile" }))).not.toContain("showResultCount");
    expect(openingTag(snippet({ showResultCount: "shown" }))).toMatch(/showResultCount(?!=)/);
    expect(openingTag(snippet({ showResultCount: "hidden" }))).toContain("showResultCount={false}");
  });

  it("prints the loading family only while the bar is busy, in the shape that needs it", () => {
    const quiet = snippet({ loaderType: "spinner", loaderProgress: 44, loadingMessage: "x" });
    expect(quiet).not.toContain("loaderType=");
    expect(quiet).not.toContain("loaderProgress=");
    expect(quiet).not.toContain("loadingMessage=");

    const skeleton = snippet({ loading: true, loadingMessage: "x", loaderProgress: 44 });
    expect(skeleton).toMatch(/\n\s+loading\n/);
    expect(skeleton).not.toContain("loading={");
    expect(skeleton).not.toContain("loaderType=");
    expect(skeleton).not.toContain("loadingMessage=");
    expect(skeleton).not.toContain("loaderProgress=");

    const spinner = snippet({ loading: true, loaderType: "spinner", loadingMessage: LOADING_MESSAGE });
    expect(spinner).toContain('loaderType="spinner"');
    expect(spinner).toContain(`loadingMessage="${LOADING_MESSAGE}"`);
    expect(spinner).not.toContain("loaderProgress=");

    const progress = snippet({ loading: true, loaderType: "progress", loaderProgress: 25 });
    expect(progress).toContain('loaderType="progress"');
    expect(progress).toContain("loaderProgress={25}");
  });

  it("asks for the glass fields only when the surface is glass", () => {
    const flat = snippet({ transparency: "medium", glassOpacity: "heavy", vibrancy: "low" });
    expect(flat).not.toContain("glassOpacity=");
    expect(flat).not.toContain("vibrancy=");

    const glass = snippet({ variant: "glass", transparency: "medium", glassOpacity: "heavy" });
    expect(glass).toContain('variant="glass"');
    expect(glass).toContain('transparency="medium"');
    expect(glass).toContain('glassOpacity="heavy"');
    // Left on the kit's own answer, so it is not printed; moved, and it is.
    expect(glass).not.toContain("vibrancy=");
    expect(snippet({ variant: "glass", vibrancy: "low" })).toContain('vibrancy="low"');
  });

  it("prints a hue only when the reader picked one", () => {
    expect(snippet()).not.toContain("color=");
    expect(snippet()).not.toContain("tone=");
    expect(snippet()).not.toContain("chipTone=");
    const tinted = snippet({ color: "emerald", tone: "none", chipTone: "violet" });
    expect(tinted).toContain('color="emerald"');
    expect(tinted).toContain('tone="none"');
    expect(tinted).toContain('chipTone="violet"');
  });

  it("asks the strip to hold one row only when the reader took it off wrap", () => {
    // `wrap` is what the bar has always done, so a snippet that says it is the
    // snippet of a bar nobody asked to change.
    expect(snippet()).not.toContain("filtersOverflow=");
    expect(snippet({ filtersOverflow: "wrap" })).not.toContain("filtersOverflow=");
    const oneRow = snippet({ filtersOverflow: "scroll" });
    expect(openingTag(oneRow)).toContain('filtersOverflow="scroll"');
    // It is a prop of the bar, so it travels on the tag and nowhere else: no
    // wrapper element and no class the demo made up.
    expect(oneRow).not.toContain("overflow");
    expect(oneRow).not.toContain("fb-chip-row");
  });

  it("asks the bar for only the width it needs", () => {
    // `fill` is the block the bar has always been, so the snippet of a bar nobody
    // asked about width says nothing about width.
    expect(snippet()).not.toContain("fullWidth=");
    expect(snippet({ fullWidth: "fill" })).not.toContain("fullWidth=");
    const compact = snippet({ fullWidth: "fit" });
    // The reader is shown the literal the component reads, not the control's own
    // vocabulary: `fullWidth={false}`, never `fullWidth="fit"`.
    expect(openingTag(compact)).toContain("fullWidth={false}");
    expect(compact).not.toContain('"fit"');
  });

  it("prints every attribute of every state as a documented prop", () => {
    const rows = documented();
    for (const changes of EVERY_STATE) {
      for (const name of attributes(snippet(changes))) {
        expect(rows.has(name), `${name} from ${JSON.stringify(changes)}`).toBe(true);
      }
    }
  });

  it("never lets an invented prop through, however the levers are moved", () => {
    const rows = documented();
    const invented = [
      "options",
      "counts",
      "enrollmentArm",
      "textDisplay",
      "mode",
      "seed",
      "query",
      "results",
      "onSearch",
      "debounceMs",
      "autoSearch",
      "ring",
      "dense",
      "itemLabelDefault",
    ];
    for (const changes of EVERY_STATE) {
      const names = attributes(snippet(changes));
      for (const name of invented) {
        expect(names, `${name} in ${JSON.stringify(changes)}`).not.toContain(name);
      }
      for (const name of names) expect(rows.has(name)).toBe(true);
    }
  });

  it("carries no source line number into the snippet a reader copies", () => {
    for (const changes of EVERY_STATE) {
      expect(hasCitation(snippet(changes)), JSON.stringify(changes)).toBe(false);
    }
    expect(hasCitation(snippet())).toBe(false);
  });

  it("declares the very list whose length it prints in the summary", () => {
    // The counts on screen and the numbers in the snippet come off one array;
    // a fixture that grew a row would have to be counted by the printed code.
    const code = snippet();
    for (const device of DEVICES) {
      expect(code.match(new RegExp(`name: "${device.name}"`, "g"))?.length).toBe(1);
    }
    expect(code).toContain("totalCount={DEVICES.length}");
    // …and the noun is the kit's own unless the reader renames it.
    expect(openingTag(snippet())).not.toContain("itemLabel=");
    expect(openingTag(snippet({ itemLabel: ITEM_LABEL }))).not.toContain("itemLabel=");
  });
});
