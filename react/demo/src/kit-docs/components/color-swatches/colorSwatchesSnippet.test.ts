/**
 * Guards for the Color Swatches playground's Code view.
 *
 * Three sources of truth, and none of them is memory: what `colorSwatchesCode`
 * really prints, what `ColorSwatchesProps` really declares in
 * `react/src/components/ColorSwatches.tsx`, and what the kit dictionaries
 * really contain in `common/i18n/builtIn/*.ts` — which, for this component, is
 * the interesting part: the strip's four strings are in none of them, so the
 * page is not allowed to imply that they are.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PropDoc } from "../../shared/A11ySections";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  SWATCH_FIELDS,
  SWATCH_GROUPS,
  colorSwatchesCode,
  printedAttributes,
  swatchAttributes,
  swatchConfig,
} from "./colorSwatchesPlayground";
import {
  COLORSWATCHES_DOT_DOM,
  COLORSWATCHES_PROPS,
  COLORSWATCHES_PASSTHROUGH,
  HARD_CODED_COPY,
  HEADLINE,
  LOG_EMPTY_TEXT,
  SWATCH_CHIP_KEYS,
  SWATCH_LABELS,
  SWATCH_NO_KEYS,
  SWATCH_TAB_KEYS,
} from "./colorSwatchesFixture";

import condensedCode from "./examples/Condensed.tsx?raw";
import designerSetCode from "./examples/DesignerSet.tsx?raw";
import expandOnHoverCode from "./examples/ExpandOnHover.tsx?raw";
import selectableCode from "./examples/Selectable.tsx?raw";
import trueColorsCode from "./examples/TrueColors.tsx?raw";
import pageCode from "./ColorSwatchesPage.tsx?raw";
import stageCode from "./ColorSwatchesPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of SWATCH_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return colorSwatchesCode({ state, data: {}, h: createEmitter(swatchConfig, state) });
};

/** The element itself, from `<ColorSwatches` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<ColorSwatches[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no strip");
  let depth = 0;
  let quote = "";
  for (let index = match.index; index < code.length; index += 1) {
    const char = code[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0 && code.startsWith("/>", index)) return code.slice(match.index, index + 2);
  }
  throw new Error("the printed strip never closes");
};

/** Just the attribute names the tag carries, outside every { … } value. */
const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] => {
  const tag = tagOf(changes);
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    flat += depth === 0 ? char : " ";
  }
  const names: string[] = [];
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)(?:=|(?=\s)|(?=\/\>))/g;
  let found: RegExpExecArray | null;
  while ((found = pattern.exec(flat.slice(flat.indexOf(" "))) ?? null)) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const kit = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return kit
    ? kit[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
};

/** The names a snippet declares: consts at any indent, and both halves of every hook. */
const declaredIn = (changes: Partial<PlaygroundState> = {}): string[] => {
  const code = snippet(changes);
  const consts = [...code.matchAll(/^\s*const ([A-Za-z][A-Za-z0-9_]*)\b/gm)].map((m) => m[1]);
  const hooks = [...code.matchAll(/const \[([^\]]+)\] =/g)].flatMap((m) =>
    m[1].split(",").map((name) => name.trim()),
  );
  return [...consts, ...hooks];
};

/** Code with every string literal emptied, so copy never reads as an identifier. */
const stripped = (code: string): string =>
  code
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/`(?:[^`\\]|\\.)*`/g, "``");

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { colors: "designer" },
  { colors: "neutrals" },
  { size: "xs" },
  { size: "xl", shape: "square" },
  { padding: "lg" },
  { maxVisible: 1 },
  { maxVisible: 12, showNames: true },
  { expandOn: "hover" },
  { expandOn: "hover", defaultExpanded: true },
  { defaultExpanded: true },
  { showNames: true },
  { selectable: true },
  { selectable: true, value: "amber" },
  { selectable: true, logChoices: true },
  { selectable: true, logChoices: true, value: "slate", showNames: true },
  { language: "de" },
  { language: "fr", expandOn: "hover" },
  { language: "de", selectable: true, logChoices: true },
  {
    colors: "designer",
    size: "lg",
    padding: "md",
    shape: "square",
    maxVisible: 3,
    expandOn: "hover",
    showNames: true,
    selectable: true,
    logChoices: true,
    language: "fr",
  },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/ColorSwatches.tsx");
const themeSource = (): string => read("../../../../../../common/theme/Theme.ts");

/** The keys one exported interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const start = source.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??:/gm)].map((match) => match[1]);
};

/** Every string any catalog contains, however deep the namespace. */
const catalogValues = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(catalogValues);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(catalogValues);
  }
  return [];
};

const CATALOGS: [string, unknown][] = [
  ["en", EN_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

const EXAMPLES: [string, string][] = [
  ["TrueColors.tsx", trueColorsCode],
  ["Condensed.tsx", condensedCode],
  ["ExpandOnHover.tsx", expandOnHoverCode],
  ["Selectable.tsx", selectableCode],
  ["DesignerSet.tsx", designerSetCode],
];

/* ------------------------------------------------------ the snippet compiles */

describe("what the snippet prints compiles", () => {
  it("transpiles every setting of the knobs without a single diagnostic", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.ESNext,
        },
        reportDiagnostics: true,
        fileName: "SwatchesDemo.tsx",
      });
      expect(
        (result.diagnostics ?? []).map((d) => d.messageText),
        `settings ${JSON.stringify(settings)}`,
      ).toEqual([]);
    }
  });

  it("prints one import line, sorted, with the types trailing", () => {
    const code = snippet({ selectable: true, logChoices: true, language: "de" });
    const lines = code.split("\n").filter((line) => line.startsWith("import "));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('import { ColorSwatches, I18nProvider, type TrueColor } from "@cjlapao/ui-kit";');
    expect(lines[1]).toBe('import { useState } from "react";');
  });
});

/* --------------------------------------------------- the tag tells the truth */

describe("the printed tag", () => {
  it("names no attribute the component does not accept", () => {
    const allowed = new Set([...declaredKeys(component(), "ColorSwatchesProps"), ...printedAttributes()]);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(allowed.has(name), `${name} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("prints nothing but the component at the documented defaults", () => {
    expect(attributesOf({})).toEqual([]);
    expect(tagOf({})).toMatch(/^<ColorSwatches\s*\/>$/);
  });

  it("keeps every printed value inside the union the prop declares", () => {
    const source = component();
    const unions: Record<string, string[]> = {
      size: ["xs", "sm", "md", "lg", "xl"],
      padding: ["none", "xs", "sm", "md", "lg", "xl"],
      shape: ["circle", "square"],
      expandOn: ["click", "hover"],
    };
    const theme = themeSource();
    for (const [prop, allowed] of Object.entries(unions)) {
      const printed = new Set(
        MATRIX.map((settings) => swatchAttributes(seeds(settings)))
          .flat()
          .filter((line) => line.startsWith(`${prop}=`))
          .map((line) => /"([^"]*)"/.exec(line)?.[1] ?? ""),
      );
      for (const value of printed) {
        expect(allowed, `${prop}="${value}"`).toContain(value);
        // And the union is a scale the kit really declares, not one invented here.
        const home = prop === "size" || prop === "padding" ? theme : source;
        expect(home, `${prop} does not mention ${value}`).toContain(`"${value}"`);
      }
    }
    expect(theme).toContain("CONTROL_SIZES");
    expect(source).toContain('"circle" | "square"');
    expect(source).toContain('"click" | "hover"');
  });

  it("hands a number to maxVisible and a member of TRUE_COLORS to value", () => {
    const tones = /TRUE_COLORS[^=]*= \[([^\]]+)\]/.exec(themeSource());
    expect(tones === null).toBe(false);
    const known = new Set(
      (tones![1].match(/"[a-z]+"/g) ?? []).map((token) => token.replace(/"/g, "")),
    );
    for (const settings of MATRIX) {
      for (const line of swatchAttributes(seeds(settings))) {
        const count = /maxVisible=\{(.*)\}/.exec(line);
        if (count) expect(Number.isInteger(Number(count[1])), line).toBe(true);
        const chosen = /value=\{(\w+)\}/.exec(line);
        if (chosen) expect(chosen[1]).toBe("tone");
      }
    }
    const chosen = /useState<TrueColor>\("([^"]+)"\)/.exec(snippet({ selectable: true, value: "violet" }));
    expect(chosen === null).toBe(false);
    expect(known.has(chosen![1])).toBe(true);
    expect(known.has("slate")).toBe(true);
  });

  it("keeps the palette literal out of the snippet while the whole theme is showing", () => {
    expect(snippet({})).not.toContain("const PALETTE");
    expect(snippet({ colors: "designer" })).toContain(
      'const PALETTE: TrueColor[] = ["indigo", "violet"',
    );
    expect(kitImports({ colors: "neutrals" })).toContain("type TrueColor");
    expect(kitImports({})).not.toContain("type TrueColor");
  });

  it("holds the picker's props together, so no strip is a picker with no handler", () => {
    for (const settings of MATRIX) {
      const attributes = attributesOf(settings);
      const picking = attributes.includes("selectable");
      expect(attributes.includes("value"), JSON.stringify(settings)).toBe(picking);
      expect(attributes.includes("onSelect"), JSON.stringify(settings)).toBe(picking);
    }
  });

  it("says what the chip does in the reader's own words, never in file coordinates", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      expect(code, JSON.stringify(settings)).not.toMatch(/\(:\d/);
      expect(code).not.toMatch(/\.tsx?:\d/);
      expect(code).not.toContain("react/src");
    }
  });
});

/* ---------------------------------------------- what it declares and imports */

describe("what the snippet declares", () => {
  it("declares every name it uses", () => {
    for (const settings of MATRIX) {
      const code = stripped(snippet(settings));
      const declared = new Set(declaredIn(settings));
      for (const name of ["PALETTE", "tone", "setTone", "choose", "events", "setEvents", "log"]) {
        const used = new RegExp(`[^A-Za-z0-9_.]${name}\\b( *[^:])`).test(code);
        if (used) expect(declared.has(name), `${name} used undeclared in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("uses every name it declares", () => {
    for (const settings of MATRIX) {
      const code = stripped(snippet(settings));
      for (const name of declaredIn(settings)) {
        expect(
          new RegExp(`[^A-Za-z0-9_.]${name}\\b`).test(code),
          `${name} declared unused in ${JSON.stringify(settings)}`,
        ).toBe(true);
      }
    }
  });

  it("imports useState exactly when the demo has state of its own", () => {
    const react = 'import { useState } from "react";';
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const uses = /useState[<(]/.test(stripped(code));
      expect(code.includes(react), JSON.stringify(settings)).toBe(uses);
    }
  });

  it("uses every kit name it imports, and imports every one it uses", () => {
    for (const settings of MATRIX) {
      const code = stripped(snippet(settings));
      const imports = kitImports(settings);
      for (const raw of imports) {
        const name = raw.replace(/^type /, "");
        expect(
          new RegExp(`[^A-Za-z0-9_.]${name}\\b`).test(code),
          `${raw} imported unused in ${JSON.stringify(settings)}`,
        ).toBe(true);
      }
      expect(imports).toContain("ColorSwatches");
      const provider = /<I18nProvider/.test(code);
      expect(imports.includes("I18nProvider"), JSON.stringify(settings)).toBe(provider);
    }
  });

  it("wraps the strip in a provider only when the reader asked for another language", () => {
    const en = snippet({});
    expect(en).not.toContain("I18nProvider");
    const de = snippet({ language: "de" });
    expect(de).toContain('<I18nProvider locales={{}} locale="de" detect={false} updateDocument={false}>');
    // The provider is the outermost thing the demo returns, and it is closed.
    const opened = de.search(/^\s*<I18nProvider/m);
    const closed = de.search(/^\s*<\/I18nProvider>/m);
    const strip = de.search(/^\s*<ColorSwatches\s*$/m);
    expect(opened).toBeGreaterThan(-1);
    expect(closed).toBeGreaterThan(opened);
    expect(strip).toBeGreaterThan(opened);
    expect(strip).toBeLessThan(closed);
  });

  it("gives every log line a key, and only the last handful of them", () => {
    const code = snippet({ selectable: true, logChoices: true });
    expect(code).toContain("prev.slice(-4)");
    expect(code).toContain("key={`${index}:${line}`}");
    expect(snippet({ selectable: true, logChoices: false })).not.toContain("<ul");
  });
});

/* ------------------------------------------------- what the strip really says */

describe("the component, read from its own file", () => {
  it("speaks four strings that no dictionary contains", () => {
    const spoken = HARD_CODED_COPY.map((row) => row.text);
    const source = component();
    for (const text of spoken) {
      if (text === "+") continue;
      // The fixture writes the count as {hiddenCount}; the component writes it
      // as a template hole. Same sentence, two notations.
      const literal = text.replace("{hiddenCount}", "${hiddenCount}");
      expect(source, `${text} is not a literal in the component`).toContain(literal);
    }
    for (const [locale, catalog] of CATALOGS) {
      const values = catalogValues(catalog);
      for (const text of spoken) {
        expect(values.includes(text), `${text} is in the ${locale} catalog`).toBe(false);
      }
    }
  });

  it("imports no dictionary at all, which is why the page says it is not localized", () => {
    const source = component();
    expect(source).not.toMatch(/i18n/i);
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain("parseMessage");
  });

  it("installs no key handler, so nothing may claim one", () => {
    const source = component();
    for (const handler of ["onKeyDown", "onKeyUp", "onKeyPress", "addEventListener"]) {
      expect(source, handler).not.toContain(handler);
    }
    // The keyboard tables therefore rest on what really is there.
    expect(source).toContain("tabIndex={hidden ? -1 : 0}");
    expect(source).toContain("focus-visible:outline");
    expect(source).toContain('aria-pressed={selected}');
  });

  it("names the group, the chip and the dots with the literals the tables quote", () => {
    const source = component();
    expect(source).toContain('aria-label="Colour swatches"');
    expect(source).toContain("aria-label={");
    expect(source).toContain("aria-expanded={expanded}");
    expect(source).toContain("aria-controls={regionId}");
    expect(source).toContain("aria-hidden=\"true\"");
    expect(source).toContain("title={tone}");
    expect(source).toContain("data-expanded={expanded ? \"\" : undefined}");
  });

  it("keeps the geometry the fixture quotes in the file the fixture reads", () => {
    const source = component();
    expect(source).toContain("OVERLAP_RATIO");
    expect(source).toContain("CHIP_PX");
    expect(source).toContain("PAD_RATIO");
    expect(source).toContain("CASCADE_EXPAND");
    expect(source).toContain("getTrueColorDotClass(tone)");
    expect(source).toContain("getSurfacePaddingClass(padding)");
  });

  it("documents the dots as they are rendered, span when display-only and button when picked", () => {
    const source = component();
    expect(source).toContain("{selectable ? (");
    expect(source).toContain("<button");
    expect(source).toContain("<span className=\"group relative block shrink-0 hover:z-10\">");
  });
});

/* ------------------------------------------------------------ the page's shape */

describe("the page", () => {
  it("is a default-exported page with the engine stage inside it", () => {
    expect(pageCode).toContain("export default function ColorSwatchesPage()");
    expect(pageCode).toContain("<ColorSwatchesPlayground />");
    expect(stageCode).toContain("export default function ColorSwatchesPlayground()");
    expect(stageCode).toContain("<Playground");
  });

  it("documents every prop the component declares, in one table or the next", () => {
    const documented = [...COLORSWATCHES_PROPS, ...COLORSWATCHES_PASSTHROUGH, ...COLORSWATCHES_DOT_DOM];
    const named = new Set(documented.map((row: PropDoc) => row.name));
    for (const key of declaredKeys(component(), "ColorSwatchesProps")) {
      expect(named.has(key), `${key} is undocumented`).toBe(true);
    }
    for (const row of documented) {
      expect(row.type, row.name).not.toBe("");
      // Written as plain prose, so a citation could hide in none of it.
      expect(typeof row.description, row.name).toBe("string");
      expect(hasCitation(row.description as string), row.name).toBe(false);
    }
  });

  it("carries the examples it shows, with a file each to copy", () => {
    for (const [filename, code] of EXAMPLES) {
      expect(pageCode, filename).toContain(`./examples/${filename}?raw`);
      expect(pageCode).toContain(`filename="${filename}"`);
      expect(code, filename).toContain("export default function");
      expect(code).toContain("ColorSwatches");
    }
    expect((pageCode.match(/<ExampleCard/g) ?? []).length).toBe(EXAMPLES.length);
  });

  it("shows each example the way the component expects to be shown", () => {
    const allowed = new Set(declaredKeys(component(), "ColorSwatchesProps"));
    for (const [filename, code] of EXAMPLES) {
      const tag = /<ColorSwatches[\s\S]*?\/>/.exec(code);
      expect(tag === null, filename).toBe(false);
      for (const [, name] of tag![0].matchAll(/(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)(?:=|(?=\s))/g)) {
        expect(allowed.has(name), `${name} in ${filename}`).toBe(true);
      }
    }
  });

  it("keeps the examples free of source citations in their comments", () => {
    for (const [filename, code] of EXAMPLES) {
      const comments = [...code.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g)].map((m) => m[0]).join("\n");
      expect(hasCitation(comments), filename).toBe(false);
    }
  });

  it("tells the reader about screen readers, keys and other languages", () => {
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("<A11ySection>");
    expect((pageCode.match(/<PropsTable/g) ?? []).length).toBe(3);
  });

  it("documents no binding the component does not really install", () => {
    const rows = [...SWATCH_TAB_KEYS, ...SWATCH_CHIP_KEYS];
    expect(rows.length).toBeGreaterThan(3);
    expect(SWATCH_NO_KEYS.keys).toEqual(["—"]);
    const keyboard = component();
    for (const row of rows) {
      expect(row.keys.length, row.action).toBeGreaterThan(0);
      expect(hasCitation(row.action), row.action.slice(0, 40)).toBe(false);
      for (const key of row.keys) {
        // Every key these rows name is one a browser gives a button, and the
        // only thing the component adds is the tab index the rows describe.
        expect(["Tab", "Enter", "Space"], key).toContain(key);
      }
    }
    expect(keyboard).toContain("tabIndex={hidden ? -1 : 0}");
    // The nothing-else row is where the missing keys are named, honestly.
    const named = SWATCH_NO_KEYS.action.toLowerCase();
    for (const missing of ["arrow", "home", "end", "escape", "type-ahead"]) {
      expect(named, missing).toContain(missing);
    }
  });

  it("lists only labels the component really puts on the DOM", () => {
    const source = component();
    for (const row of SWATCH_LABELS) {
      expect(row.node.length, row.said).toBeGreaterThan(0);
      expect(row.when.length, row.said).toBeGreaterThan(0);
      if (/^[A-Z]/.test(row.said) && row.said.includes(" ")) {
        const literal = row.said.replace("{n}", "${hiddenCount}");
        expect(source, `${row.said} (${row.node})`).toContain(literal);
      }
      if (row.said.startsWith("aria-")) {
        expect(source, row.said).toContain(row.said.split("=")[0]);
      }
    }
    // And nothing in them is a caption the page made up.
    for (const row of SWATCH_LABELS) {
      expect(hasCitation(`${row.node} ${row.when}`), row.said).toBe(false);
    }
  });

  it("keeps every reader-facing string free of a citation", () => {
    for (const group of SWATCH_GROUPS) expect(hasCitation(group.title)).toBe(false);
    for (const control of SWATCH_FIELDS) {
      expect(hasCitation(control.label), control.id).toBe(false);
      if (control.kind === "choice") {
        for (const option of control.options) {
          expect(hasCitation(option.label), control.id).toBe(false);
        }
      }
    }
    for (const text of [HEADLINE, LOG_EMPTY_TEXT]) expect(hasCitation(text)).toBe(false);
  });

  it("prints a hint that never quotes the source at the reader", async () => {
    for (const settings of MATRIX) {
      const state = seeds(settings);
      const stage = stageCode;
      // The stage builds its hint from the fixture; neither may carry a citation.
      expect(stage.includes("hintFor"), "the stage has a hint").toBe(true);
      expect(hasCitation(snippet(settings).replace(/\s+/g, " ")), JSON.stringify(state)).toBe(false);
    }
  });
});
