import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { searchBarCode, searchBarConfig } from "./searchBarPlayground";
import { KIT_PLACEHOLDER, MESSAGES, PLACEHOLDER } from "./searchBarFixture";
import { SEARCH_BAR_PROPS } from "./SearchBarPage";

/**
 * The Code view is this page's promise, so these tests read text rather than
 * pixels: the snippet has to be the field on screen, and every attribute in it
 * has to be a row of the API table. Four rules are checked rather than assumed:
 *
 *   • the bar filters nothing, so the predicate and the results list print in
 *     full beside the tag that feeds them;
 *   • the Panel around the bar is the page's own box, so its props are never
 *     written onto the bar's tag;
 *   • an attribute appears only where the reader moved off the documented
 *     default, and a lever hidden by `when` prints nothing even when set;
 *   • the seed is one literal, referenced twice, so field and page state cannot
 *     disagree about what was typed.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of searchBarConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(searchBarConfig, state);
  return searchBarCode({ state, data: {}, h });
};

/** The `<SearchBar …>` tag alone, so the wrapper cannot read as its own. */
const TAG = /<SearchBar[\s>]/;

const openingTag = (code: string): string => {
  const match = TAG.exec(code);
  if (!match) throw new Error("the snippet prints no <SearchBar tag");
  const start = match.index;
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<SearchBar".length; index < rest.length; index += 1) {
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
  for (const row of SEARCH_BAR_PROPS) {
    for (const part of row.name.split("/")) names.add(part.trim());
  }
  return names;
};

const EVERY_STATE: Partial<PlaygroundState>[] = [
  { query: "ana" },
  { placeholder: PLACEHOLDER },
  { debounceMs: 900 },
  { autoSearch: false },
  { shouldClear: true },
  { variant: "flat" },
  { variant: "underline" },
  { variant: "glass" },
  { variant: "gradient" },
  { size: "lg" },
  { color: "emerald" },
  { fillTone: "rose" },
  { leadingIcon: "Bell" },
  { lines: "2" },
  { glowIntensity: "strong" },
  { gradientFrom: "#059669" },
  { gradientTo: "#d946ef" },
  { loading: true },
  { disabled: true },
  { panel: "outlined" },
  { panel: "glass", specularMode: "halo", glassOpacity: "light", vibrancy: "high" },
  { variant: "gradient", glowIntensity: "strong", gradientFrom: "#059669" },
];

describe("Search Bar snippet — the tag the stage renders", () => {
  it("prints the two callbacks the bar cannot render without", () => {
    const code = snippet();
    expect(code).toContain("onSearch={setQuery}");
    expect(code).toContain('onClear={() => setQuery("")}');
    expect(code).toContain('const [query, setQuery] = useState("");');
  });

  it("seeds field and page from one literal, referenced twice", () => {
    const code = snippet({ query: "ana" });
    expect(code).toContain('const INITIAL_QUERY = "ana";');
    expect(code).toContain("useState(INITIAL_QUERY)");
    expect(code).toContain("initialValue={INITIAL_QUERY}");
    // The seed is written once, however many places the snippet needs it.
    expect(code.split('"ana"').length - 1).toBe(1);
  });

  it("imports only what the snippet uses", () => {
    expect(snippet()).toContain('import { SearchBar } from "@cjlapao/ui-kit";');
    expect(snippet()).toContain('import { useState } from "react";');
    expect(snippet()).not.toContain("Panel");
    expect(snippet({ panel: "glass" })).toContain('import { Panel, SearchBar } from "@cjlapao/ui-kit";');
  });

  it("self-closes, because the bar has no children", () => {
    expect(openingTag(snippet()).trim().endsWith("/>")).toBe(true);
    expect(snippet()).not.toContain("</SearchBar>");
  });

  it("keeps every attribute it prints inside the API table", () => {
    const names = documented();
    for (const change of EVERY_STATE) {
      for (const attribute of attributes(snippet(change))) {
        expect(names, `${attribute} from ${JSON.stringify(change)}`).toContain(attribute);
      }
    }
  });

  it("prints one attribute per lever, never a duplicate", () => {
    for (const change of EVERY_STATE) {
      const names = attributes(snippet(change));
      expect(new Set(names).size, JSON.stringify(change)).toBe(names.length);
    }
  });

  it("says nothing about a prop the reader left at its default", () => {
    const code = snippet();
    for (const attribute of [
      "variant",
      "size",
      "color",
      "fillTone",
      "debounceMs",
      "autoSearch",
      "placeholder",
      "glowIntensity",
      "lines",
      "loading",
      "disabled",
      "shouldClear",
    ]) {
      expect(attributes(code), attribute).not.toContain(attribute);
    }
  });

  it("prints the surface only when the page asks for another one", () => {
    expect(snippet()).not.toContain("variant=");
    expect(snippet({ variant: "gradient" })).toContain('variant="gradient"');
  });

  it("prints the hue the page picked, and none when it picked none", () => {
    expect(snippet()).not.toContain("color=");
    expect(snippet({ color: "emerald" })).toContain('color="emerald"');
    expect(snippet()).not.toContain("fillTone=");
    expect(snippet({ fillTone: "rose" })).toContain('fillTone="rose"');
  });

  it("prints the wait in the units the prop wants", () => {
    expect(snippet({ debounceMs: 900 })).toContain("debounceMs={900}");
    expect(snippet({ autoSearch: false })).toContain("autoSearch={false}");
  });

  it("prints the placeholder the page wrote, and stays quiet about the catalog's", () => {
    expect(snippet()).not.toContain("placeholder=");
    expect(snippet({ placeholder: PLACEHOLDER })).toContain(`placeholder="${PLACEHOLDER}"`);
    // The kit's own words are a fact about the catalog, not an attribute.
    expect(snippet()).not.toContain(KIT_PLACEHOLDER);
  });

  it("prints a number prop as a number, and not at all when it is auto", () => {
    expect(snippet({ lines: "2" })).toContain("lines={2}");
    expect(snippet({ lines: "1" })).toContain("lines={1}");
    expect(snippet()).not.toContain("lines=");
  });

  it("prints the leading glyph only when it is not the kit's own", () => {
    expect(snippet()).not.toContain("leadingIcon=");
    expect(snippet({ leadingIcon: "Bell" })).toContain('leadingIcon="Bell"');
  });

  it("prints the states bare, the way JSX wants a boolean", () => {
    expect(snippet({ loading: true })).toMatch(/\n\s+loading\n/);
    expect(snippet({ disabled: true })).toMatch(/\n\s+disabled\n/);
    expect(snippet({ shouldClear: true })).toMatch(/\n\s+shouldClear\n/);
  });

  it("keeps a hidden lever out of the snippet even when it is set", () => {
    // The halo belongs to the gradient branch, so an elevated bar says nothing
    // about it however loud the setting is.
    expect(snippet({ glowIntensity: "strong" })).not.toContain("glowIntensity");
    expect(snippet({ gradientFrom: "#059669" })).not.toContain("gradientFrom");
    expect(snippet({ variant: "gradient", glowIntensity: "strong" })).toContain(
      'glowIntensity="strong"',
    );
    expect(snippet({ variant: "gradient", gradientFrom: "#059669" })).toContain(
      'gradientFrom="#059669"',
    );
  });

  it("keeps the Panel's own props on the Panel's tag", () => {
    const code = snippet({ panel: "glass", specularMode: "halo", vibrancy: "low" });
    expect(code).toContain('variant="liquid-glass"');
    expect(code).toContain('specularMode="halo"');
    expect(code).toContain('vibrancy="low"');
    const barAttributes = attributes(code);
    for (const prop of ["specularMode", "vibrancy", "glassOpacity", "tone", "corner", "padding"]) {
      expect(barAttributes, prop).not.toContain(prop);
    }
  });

  it("leaves the Panel out of the snippet entirely when the bar sits on its own", () => {
    const code = snippet();
    expect(code).not.toContain("<Panel");
    expect(code).toContain("<>");
  });
});

describe("Search Bar snippet — the page around the tag", () => {
  it("prints the inbox the query runs against, once and in full", () => {
    const code = snippet();
    expect(code.match(/const MESSAGES = \[/g)).toHaveLength(1);
    expect(code).toContain("// The inbox the query runs against");
    for (const message of MESSAGES) {
      expect(code, message.subject).toContain(`subject: "${message.subject}"`);
      expect(code, message.from).toContain(`from: "${message.from}"`);
    }
  });

  it("keeps the filtering where it belongs, with the page that owns it", () => {
    const code = snippet();
    expect(code).toContain("const results = MESSAGES.filter(");
    expect(code).toContain("${message.from} ${message.subject}");
    expect(code).toContain(".includes(query.toLowerCase())");
    // The bar has no prop for it, so nothing may pretend otherwise.
    expect(attributes(code)).not.toContain("results");
    expect(code).not.toContain("filteredCount");
  });

  it("shows the list the query produces, including what it shows when none match", () => {
    const code = snippet();
    expect(code).toContain("<ul");
    expect(code).toContain("results.map((message)");
    expect(code).toContain("Nothing matches");
  });

  it("names the seed in the reader's words, not in the source's", () => {
    const code = snippet({ query: "ana" });
    expect(code).toContain("// What the field starts with");
  });

  it("reads as code a person wrote, not as an object dump", () => {
    for (const change of EVERY_STATE) {
      const code = snippet(change);
      expect(code, JSON.stringify(change)).not.toContain("[object Object]");
      expect(code, JSON.stringify(change)).not.toContain("undefined");
      expect(code, JSON.stringify(change)).not.toContain("NaN");
      expect(code).toContain("export default function Demo() {");
      expect(code).toContain("  return (");
    }
  });

  it("leaves a blank line between the declarations it prints", () => {
    expect(snippet({ query: "ana" })).toMatch(/const MESSAGES = \[[\s\S]*?\];\n\n\/\/ What the field starts with/);
  });

  it("gives a crowded Panel one attribute per line, and a short one none", () => {
    expect(snippet({ panel: "glass" })).toMatch(/<Panel\n\s+variant="liquid-glass"/);
    expect(snippet({ panel: "outlined" })).toContain('<Panel variant="outlined"');
  });

  it("keeps every citation out of the snippet", () => {
    for (const change of EVERY_STATE) {
      expect(hasCitation(snippet(change)), JSON.stringify(change)).toBe(false);
    }
  });
});
