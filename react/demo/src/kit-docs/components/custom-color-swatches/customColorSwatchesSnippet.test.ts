/**
 * Guards for the Custom Color Swatches playground's Code view.
 *
 * Three sources of truth, none of them memory: what `customSwatchesCode` really
 * prints, what `CustomColorSwatchesProps` really declares in
 * `react/src/components/CustomColorSwatches.tsx`, and what the kit dictionaries
 * really contain in `common/i18n/builtIn/*.ts` — which here is the interesting
 * part: the row's fifteen strings are in none of them, its only i18n import is a
 * dev warning, so the page is not allowed to imply that any of it is translated.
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
  CUSTOM_SWATCH_FIELDS,
  CUSTOM_SWATCH_GROUPS,
  customSwatchConfig,
  customSwatchesCode,
  printedAttributes,
  swatchAttributes,
} from "./customColorSwatchesPlayground";
import {
  ARRIVES_CUSTOM_HEX,
  ARRIVES_TONE,
  ARRIVES_TONE_HEX,
  CASCADE_MS,
  CUSTOM_COLOR_SWATCHES_PROPS,
  CUSTOM_COLOR_SWATCHES_PASSTHROUGH,
  CUSTOM_COLOR_SWATCHES_SWATCH_DOM,
  CUSTOM_SWATCH_KEYS,
  CUSTOM_SWATCH_LABELS,
  CUSTOM_SWATCH_POINTER_KEYS,
  DOT_PX,
  EXTRAS,
  FALLBACK_CUSTOM_HEX,
  GAP_PX,
  HARD_CODED_COPY,
  HEADLINE,
  LEAVE_COLLAPSE_MS,
  LITERALS_EXCERPTS,
  LOG_EMPTY_TEXT,
  LONG_PRESS_MS,
  PALETTE_COLORS,
  PALETTE_LABEL,
  PILL_BORDER_PX,
  PRESS_TRAVEL_PX,
  SEED_HEX,
  STAGE_HINT,
  STORAGE_PREFIX,
  captionOf,
  type StageFacts,
} from "./customColorSwatchesFixture";
import { hintFor } from "./CustomColorSwatchesPlayground";

import disabledCode from "./examples/Disabled.tsx?raw";
import dualCode from "./examples/Dual.tsx?raw";
import preselectedCode from "./examples/Preselected.tsx?raw";
import savedLoadedCode from "./examples/SavedLoaded.tsx?raw";
import singleCode from "./examples/Single.tsx?raw";
import pageCode from "./CustomColorSwatchesPage.tsx?raw";
import stageCode from "./CustomColorSwatchesPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of CUSTOM_SWATCH_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return customSwatchesCode({
    state,
    data: {},
    h: createEmitter(customSwatchConfig, state),
  });
};

/** The element itself, from `<CustomColorSwatches` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<CustomColorSwatches[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no row");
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
    if (depth === 0 && code.startsWith("/>", index))
      return code.slice(match.index, index + 2);
  }
  throw new Error("the printed row never closes");
};

/** Just the attribute names the tag carries, outside every { … } value. */
const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] =>
  attrNames(tagOf(changes));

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
  const consts = [...code.matchAll(/^\s*const ([A-Za-z][A-Za-z0-9_]*)\b/gm)].map(
    (m) => m[1],
  );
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

/** Whitespace is layout here, not content: what matters is the sequence of words. */
const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The attribute names a printed tag carries: braces emptied, strings emptied,
 *  and the element's own name dropped — a component is not a prop. */
const attrNames = (tag: string): string[] => {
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
  while ((found = pattern.exec(flat.slice(flat.indexOf(" ") + 1)) ?? null))
    names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { mode: "dual" },
  { size: "xs" },
  { size: "xl", mode: "dual" },
  { palette: "warm" },
  { palette: "cool", size: "sm" },
  { extras: true },
  { extras: true, mode: "dual" },
  { disabled: true },
  { arrives: "tone" },
  { arrives: "custom" },
  { arrives: "custom", mode: "dual" },
  { report: false },
  { report: false, arrives: "tone", mode: "dual" },
  { seed: "#1e7a5c" },
  { persist: true },
  { persist: true, namespace: "brand:swatches" },
  { observe: true },
  { observe: true, persist: true },
  { maxVisible: 1 },
  { maxVisible: 6, expandOn: "hover" },
  { maxVisible: 6, expandOn: "hover", defaultExpanded: true },
  { maxVisible: 8, defaultExpanded: true },
  { language: "de" },
  { language: "fr", mode: "dual" },
  {
    mode: "dual",
    size: "lg",
    palette: "cool",
    extras: true,
    arrives: "custom",
    persist: true,
    namespace: "brand:swatches",
    observe: true,
    maxVisible: 4,
    expandOn: "hover",
    defaultExpanded: true,
    language: "de",
  },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string =>
  read("../../../../../../react/src/components/CustomColorSwatches.tsx");
const storageSource = (): string =>
  read("../../../../../../common/utils/swatchStorage.ts");
const themeSource = (): string => read("../../../../../../common/theme/Theme.ts");

/** How many saved colours the storage module keeps — the cap the page quotes. */
const MAX_SAVED = 12;

/** The keys one exported interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const start = source.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??:/gm)].map((m) => m[1]);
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
  ["Single.tsx", singleCode],
  ["Dual.tsx", dualCode],
  ["Preselected.tsx", preselectedCode],
  ["Disabled.tsx", disabledCode],
  ["SavedLoaded.tsx", savedLoadedCode],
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
    const code = snippet({
      mode: "dual",
      palette: "cool",
      observe: true,
      language: "de",
    });
    const lines = code.split("\n").filter((line) => line.startsWith("import "));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      'import { CustomColorSwatches, I18nProvider, type SwatchDualValue, type TrueColor } from "@cjlapao/ui-kit";',
    );
    expect(lines[1]).toBe('import { useState } from "react";');
  });

  it("names the value type the mode actually reports, never both", () => {
    expect(kitImports({})).toContain("type SwatchColor");
    expect(kitImports({})).not.toContain("type SwatchDualValue");
    expect(kitImports({ mode: "dual" })).toContain("type SwatchDualValue");
    expect(kitImports({ mode: "dual" })).not.toContain("type SwatchColor");
    expect(snippet({ mode: "dual" })).toContain("useState<SwatchDualValue | null>");
    expect(snippet({})).toContain("useState<SwatchColor | null>");
  });
});

/* --------------------------------------------------- the tag tells the truth */

describe("the printed tag", () => {
  it("names no attribute the component does not accept", () => {
    const allowed = new Set([
      ...declaredKeys(component(), "CustomColorSwatchesProps"),
      ...printedAttributes(),
    ]);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(allowed.has(name), `${name} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("prints only the controlled pair at the documented defaults", () => {
    expect(attributesOf({})).toEqual(["value", "onChange"]);
    for (const line of swatchAttributes(seeds({}))) {
      expect(line).toMatch(/^(value|onChange)=/);
    }
  });

  it("adds exactly the attribute a knob stands for, and no other", () => {
    const adds: [Partial<PlaygroundState>, string][] = [
      [{ mode: "dual" }, "mode"],
      [{ palette: "warm" }, "colors"],
      [{ size: "xl" }, "size"],
      [{ extras: true }, "extraColors"],
      [{ disabled: true }, "disabled"],
      [{ seed: "#1e7a5c" }, "defaultCustomHex"],
      [{ persist: true }, "storageKey"],
      [{ persist: true, namespace: "brand:swatches" }, "storagePrefix"],
      [{ observe: true }, "onCustomColorsChange"],
      [{ maxVisible: 6 }, "maxVisible"],
      [{ maxVisible: 6, expandOn: "hover" }, "expandOn"],
      [{ maxVisible: 6, defaultExpanded: true }, "defaultExpanded"],
    ];
    for (const [settings, name] of adds) {
      expect(attributesOf(settings), JSON.stringify(settings)).toContain(name);
    }
    // The two fold levers are meaningless without a count, and print without it never.
    expect(attributesOf({ expandOn: "hover" })).not.toContain("expandOn");
    expect(attributesOf({ defaultExpanded: true })).not.toContain("defaultExpanded");
    expect(attributesOf({ namespace: "brand:swatches" })).not.toContain(
      "storagePrefix",
    );
  });

  it("keeps every printed value inside a union the kit really declares", () => {
    const source = component();
    const theme = themeSource();
    const sizes = new Set(["xs", "sm", "md", "lg", "xl"]);
    for (const settings of MATRIX) {
      for (const line of swatchAttributes(seeds(settings))) {
        const size = /size="([^"]*)"/.exec(line);
        if (size) {
          expect(sizes.has(size[1]), line).toBe(true);
          // And the scale is the kit's control scale, not one invented for the page.
          expect(theme, `size ${size[1]}`).toContain(`"${size[1]}"`);
        }
        const expandOn = /expandOn="([^"]*)"/.exec(line);
        if (expandOn) {
          expect(["click", "hover"]).toContain(expandOn[1]);
          expect(source).toContain('"click" | "hover"');
        }
        const mode = /mode="([^"]*)"/.exec(line);
        if (mode) {
          expect(["single", "dual"]).toContain(mode[1]);
          expect(source).toContain('"single" | "dual"');
        }
      }
    }
  });

  it("keeps the picker's own seed out of the tag until it is moved off the kit's", () => {
    const seed = CUSTOM_SWATCH_FIELDS.find((field) => field.id === "seed");
    expect(seed?.default).toBe(SEED_HEX);
    expect(seed?.docDefault).toBe(SEED_HEX);
    expect(snippet({})).not.toContain("defaultCustomHex");
    expect(snippet({ seed: "#1e7a5c" })).toContain('defaultCustomHex="#1e7a5c"');
    // The kit's own fallback seed is the same hex, so the row needs none printed.
    expect(FALLBACK_CUSTOM_HEX).toBe(SEED_HEX);
  });

  it("hands maxVisible an integer and storagePrefix the namespace it was given", () => {
    for (const settings of MATRIX) {
      for (const line of swatchAttributes(seeds(settings))) {
        const count = /maxVisible=\{(.*)\}/.exec(line);
        if (count) expect(Number.isInteger(Number(count[1])), line).toBe(true);
        const prefix = /storagePrefix="(.*)"/.exec(line);
        if (prefix) expect(prefix[1]).toBe(settings.namespace);
      }
    }
  });

  it("seeds the row with a colour the component would accept", () => {
    const tones = /TRUE_COLORS[^=]*= \[([^\]]+)\]/.exec(themeSource());
    expect(tones === null).toBe(false);
    const known = new Set(
      (tones![1].match(/"[a-z]+"/g) ?? []).map((token) => token.replace(/"/g, "")),
    );
    expect(known.has(ARRIVES_TONE)).toBe(true);

    const single = /useState<SwatchColor \| null>\((.*)\);/.exec(
      snippet({ arrives: "tone" }),
    );
    expect(single === null).toBe(false);
    expect(single![1]).toContain(`tone: "${ARRIVES_TONE}"`);
    expect(single![1]).toContain(ARRIVES_TONE_HEX);

    const custom = /useState<SwatchColor \| null>\((.*)\);/.exec(
      snippet({ arrives: "custom" }),
    );
    expect(custom === null).toBe(false);
    expect(custom![1]).toContain('tone: "custom"');
    expect(custom![1]).toContain(ARRIVES_CUSTOM_HEX);
    // The component's own value type allows exactly that tone.
    expect(component()).toContain('tone: TrueColor | "custom"');

    const dual = /useState<SwatchDualValue \| null>\((.*)\);/.exec(
      snippet({ arrives: "custom", mode: "dual" }),
    );
    expect(dual === null).toBe(false);
    expect(dual![1]).toContain("border:");
    expect(dual![1]).toContain('text: { mode: "auto" }');
    expect(component()).toContain("border: SwatchColor");
    expect(component()).toContain("text: SwatchText");
  });

  it("never prints an empty pick as a colour", () => {
    expect(snippet({})).toContain("useState<SwatchColor | null>(null)");
    expect(snippet({ arrives: "tone" })).not.toContain("null);");
  });

  it("keeps the palette and brand literals out until their knob is on", () => {
    expect(snippet({})).not.toContain("const PALETTE");
    expect(snippet({})).not.toContain("const EXTRAS");
    expect(snippet({ palette: "warm" })).toContain(
      `const PALETTE: TrueColor[] = [${PALETTE_COLORS.warm
        .map((tone) => `"${tone}"`)
        .join(", ")}];`,
    );
    expect(snippet({ palette: "theme" })).not.toContain("type TrueColor");
    expect(kitImports({ palette: "cool" })).toContain("type TrueColor");
    expect(snippet({ extras: true })).toContain(
      `const EXTRAS = [${EXTRAS.map((hex) => `"${hex}"`).join(", ")}];`,
    );
    // Every brand hex is a colour, and none of them is one of the palette's fills.
    for (const hex of EXTRAS) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(snippet({}).includes(EXTRAS[0])).toBe(false);
  });

  it("holds the picker's props together, so no row is a picker with no handler", () => {
    for (const settings of MATRIX) {
      const attributes = attributesOf(settings);
      expect(attributes).toContain("value");
      expect(attributes).toContain("onChange");
    }
    expect(snippet({ report: true })).toContain("onChange={choose}");
    expect(snippet({ report: false })).toContain("onChange={setPick}");
  });

  it("says what the row does in the reader's own words, never in file coordinates", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      expect(code, JSON.stringify(settings)).not.toMatch(/\(:\d/);
      expect(code).not.toMatch(/\.tsx?:\d/);
      expect(code).not.toContain("react/src");
      expect(hasCitation(code), JSON.stringify(settings)).toBe(false);
    }
  });
});

/* ---------------------------------------------- what it declares and imports */

describe("what the snippet declares", () => {
  it("declares every name it uses", () => {
    for (const settings of MATRIX) {
      const code = stripped(snippet(settings));
      const declared = new Set(declaredIn(settings));
      for (const name of [
        "PALETTE",
        "EXTRAS",
        "pick",
        "setPick",
        "choose",
        "events",
        "setEvents",
        "log",
        "saved",
        "setSaved",
      ]) {
        const used = new RegExp(`[^A-Za-z0-9_.]${name}\\b( *[^:])`).test(code);
        if (used)
          expect(
            declared.has(name),
            `${name} used undeclared in ${JSON.stringify(settings)}`,
          ).toBe(true);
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

  it("always keeps the row controlled, which is the only way to see what it reports", () => {
    const react = 'import { useState } from "react";';
    for (const settings of MATRIX) {
      const code = snippet(settings);
      expect(code, JSON.stringify(settings)).toContain(react);
      expect(code).not.toContain("defaultValue");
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
      expect(imports).toContain("CustomColorSwatches");
      const provider = /<I18nProvider/.test(code);
      expect(imports.includes("I18nProvider"), JSON.stringify(settings)).toBe(
        provider,
      );
    }
  });

  it("wraps the row in a provider only when the reader asked for another language", () => {
    expect(snippet({})).not.toContain("I18nProvider");
    const de = snippet({ language: "de" });
    expect(de).toContain(
      '<I18nProvider locales={{}} locale="de" detect={false} updateDocument={false}>',
    );
    const opened = de.search(/^\s*<I18nProvider/m);
    const closed = de.search(/^\s*<\/I18nProvider>/m);
    const row = de.search(/^\s*<CustomColorSwatches\s*$/m);
    expect(opened).toBeGreaterThan(-1);
    expect(closed).toBeGreaterThan(opened);
    expect(row).toBeGreaterThan(opened);
    expect(row).toBeLessThan(closed);
  });

  it("prints the log only when the reader asked to be told, and caps it", () => {
    const logged = snippet({ report: true });
    expect(logged).toContain("prev.slice(-4)");
    expect(logged).toContain("key={`${index}:${line}`}");
    expect(logged).toContain("onChange → ${next ? next.tone : \"none\"}");
    expect(snippet({ report: false })).not.toContain("<ul");
    expect(snippet({ report: false })).not.toContain("setEvents");
  });

  it("speaks the dual pick by its border, which is the half the row chose", () => {
    expect(snippet({ mode: "dual", report: true })).toContain(
      "next ? next.border.tone : \"none\"",
    );
    expect(snippet({ mode: "single", report: true })).not.toContain("next.border");
  });

  it("prints the saved list only when the reader is watching it", () => {
    expect(snippet({ observe: true })).toContain("saved: {saved.join(");
    expect(snippet({ observe: true })).toContain("onCustomColorsChange={setSaved}");
    expect(snippet({})).not.toContain("onCustomColorsChange");
    expect(snippet({})).not.toContain("setSaved");
  });
});

/* ------------------------------------------ the component, read from its file */

describe("the component, read from its own file", () => {
  it("speaks fifteen strings that no dictionary contains", () => {
    const spoken = HARD_CODED_COPY.map((row) => row.text);
    expect(spoken.length).toBe(15);
    const source = component();
    for (const text of spoken) {
      const literal = squash(
        text
          .replace("{hiddenCount}", "${hiddenCount}")
          .replace("{tone}", "${tone}")
          .replace("{hex}", "${hex}"),
      );
      expect(
        squash(source).includes(literal),
        `${text} is not a literal in the component`,
      ).toBe(true);
    }
    for (const [locale, catalog] of CATALOGS) {
      const values = catalogValues(catalog);
      for (const text of spoken) {
        const plain = text.replace(/\{[^}]*\}/g, "").trim();
        if (plain === "") continue;
        expect(
          values.includes(text) || values.includes(plain),
          `${text} is in the ${locale} catalog`,
        ).toBe(false);
      }
    }
  });

  it("imports the i18n module only for a dev warning", () => {
    const source = component();
    expect(source).toContain("common/i18n/warn");
    expect(source).toContain("isDev");
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain("parseMessage");
    expect(source).not.toContain("resolveNodes");
    expect(source).not.toMatch(/from ["'][^"']*(?:builtIn|dictionaries|catalog)/);
  });

  it("installs exactly one key handler, and it listens for one key", () => {
    const source = component();
    expect(source).toContain('addEventListener("keydown"');
    expect(source).toContain('"Escape"');
    for (const key of ["Enter", "ArrowRight", "ArrowLeft", "Home", "End", "Space"]) {
      expect(source, `the component does not listen for ${key}`).not.toContain(
        `"${key}"`,
      );
    }
    // The two pointer listeners are the ones the keyboard table has to name.
    expect(source).toContain('addEventListener("pointerdown"');
    expect(source).toContain('"pointerdown"');
  });

  it("opens the native picker imperatively, which is what the door really is", () => {
    const source = component();
    expect(source).toContain("showPicker()");
    expect(source).toContain('type="color"');
  });

  it("quotes the literals the a11y topic prints, word for word", () => {
    const source = squash(component());
    for (const excerpt of LITERALS_EXCERPTS) {
      expect(squash(source).includes(squash(excerpt)), excerpt.slice(0, 48)).toBe(
        true,
      );
    }
    expect(source).toContain("aria-expanded={expanded}");
    expect(source).toContain("aria-controls={regionId}");
    expect(source).toContain("aria-disabled={disabled || undefined}");
  });

  it("keeps the geometry and the timings the fixture quotes in the file", () => {
    const source = component();
    expect(source).toContain("DOT_PX");
    expect(source).toContain("GAP_PX");
    expect(source).toContain("PILL_BORDER_PX");
    expect(source).toContain("OVERLAP_RATIO");
    expect(source).toContain("PAD_RATIO");
    expect(source).toContain("LEAVE_COLLAPSE_MS");
    expect(source).toContain("CASCADE_EXPAND");
    expect(source).toContain("getTrueColorFillHex");
    // And the numbers are the ones the page prints.
    for (const [size, px] of Object.entries(DOT_PX)) {
      expect(squash(source), size).toContain(`${size}: ${px}`);
    }
    for (const [size, px] of Object.entries(GAP_PX)) {
      expect(squash(source), size).toContain(`${size}: ${px}`);
    }
    expect(squash(source)).toContain(`LEAVE_COLLAPSE_MS = ${LEAVE_COLLAPSE_MS}`);
    expect(squash(source)).toContain(`PILL_BORDER_PX = ${PILL_BORDER_PX}`);
    expect(squash(source)).toContain("OVERLAP_RATIO = 0.3");
    expect(squash(source)).toContain("PAD_RATIO = 0.35");
    // The two pointer timings are written inline, so the numbers are the claim.
    expect(squash(source), "long press").toContain(`}, ${LONG_PRESS_MS}),`);
    expect(squash(source), "travel").toContain(`> ${PRESS_TRAVEL_PX}`);
    const cascade = /CASCADE_EXPAND = \{([^}]*)\}/.exec(themeSource());
    expect(cascade === null).toBe(false);
    for (const [key, value] of Object.entries(CASCADE_MS)) {
      expect(cascade![1], key).toContain(`${key}: ${value}`);
    }
  });

  it("keeps the storage rules it claims, in the module that owns them", () => {
    const source = component();
    const storage = storageSource();
    expect(source).toContain("storageKey");
    expect(source).toContain("onCustomColorsChange");
    expect(storage).toContain("MAX_SAVED_COLORS");
    expect(squash(storage)).toContain(`MAX_SAVED_COLORS = ${MAX_SAVED}`);
    expect(squash(storage)).toContain(`SWATCH_STORAGE_DEFAULT_PREFIX = "${STORAGE_PREFIX}"`);
    expect(source).toContain(FALLBACK_CUSTOM_HEX);
  });
});

/* ------------------------------------------------------------ the page's shape */

describe("the page", () => {
  it("is a default-exported page with the engine stage inside it", () => {
    expect(pageCode).toContain("export default function CustomColorSwatchesPage()");
    expect(pageCode).toContain("<CustomColorSwatchesPlayground />");
    expect(stageCode).toContain("export default function CustomColorSwatchesPlayground()");
    expect(stageCode).toContain("<Playground");
    expect(stageCode).toContain("usePlayground(");
  });

  it("documents every prop the component declares, in one table or the next", () => {
    const documented: PropDoc[] = [
      ...CUSTOM_COLOR_SWATCHES_PROPS,
      ...CUSTOM_COLOR_SWATCHES_PASSTHROUGH,
      ...CUSTOM_COLOR_SWATCHES_SWATCH_DOM,
    ];
    const named = new Set(documented.map((row) => row.name));
    for (const key of declaredKeys(component(), "CustomColorSwatchesProps")) {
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
      expect(code).toContain("CustomColorSwatches");
    }
    expect((pageCode.match(/<ExampleCard/g) ?? []).length).toBe(EXAMPLES.length);
  });

  it("shows each example the way the component expects to be shown", () => {
    const allowed = new Set(declaredKeys(component(), "CustomColorSwatchesProps"));
    for (const [filename, code] of EXAMPLES) {
      const tag = /<CustomColorSwatches[\s\S]*?\/>/.exec(code);
      expect(tag === null, filename).toBe(false);
      for (const name of attrNames(tag![0])) {
        expect(allowed.has(name), `${name} in ${filename}`).toBe(true);
      }
    }
  });

  it("keeps the examples free of source citations in their comments", () => {
    for (const [filename, code] of EXAMPLES) {
      const comments = [...code.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g)]
        .map((m) => m[0])
        .join("\n");
      expect(hasCitation(comments), filename).toBe(false);
    }
  });

  it("tells the reader about screen readers, keys and other languages", () => {
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("<A11ySection>");
    expect((pageCode.match(/<PropsTable/g) ?? []).length).toBe(3);
    expect(pageCode).toContain("<KeyboardSupportTable");
  });

  it("documents no binding the component does not really install", () => {
    const rows = [...CUSTOM_SWATCH_KEYS, ...CUSTOM_SWATCH_POINTER_KEYS];
    expect(rows.length).toBe(5);
    const source = component();
    const handled = ['"Escape"'];
    for (const row of rows) {
      expect(row.keys.length, row.action).toBeGreaterThan(0);
      expect(hasCitation(row.action), row.action.slice(0, 40)).toBe(false);
      for (const key of row.keys) {
        if (key === "—") continue;
        // Either a key a browser gives a button, or the one key the component
        // itself listens for — and nothing beyond those.
        if (key === "Escape") {
          expect(handled).toContain('"Escape"');
          expect(source).toContain('addEventListener("keydown"');
          continue;
        }
        expect(["Tab", "Enter", "Space"], key).toContain(key);
      }
    }
    // The rows that name what is missing are where the absence is admitted.
    const unnamed = CUSTOM_SWATCH_POINTER_KEYS.map((row) => row.action).join(" ");
    for (const missing of ["arrow", "home", "end"]) {
      expect(unnamed.toLowerCase(), missing).toContain(missing);
    }
    const typed = [...CUSTOM_SWATCH_KEYS, ...CUSTOM_SWATCH_POINTER_KEYS]
      .map((row) => row.action)
      .join(" ")
      .toLowerCase();
    for (const missing of ["arrow", "home", "end", "type-ahead", "long-press", "right-click", "hover"]) {
      expect(typed, missing).toContain(missing);
    }
    // The one key the component really binds is the only one allowed to be a key.
    const keys = [...CUSTOM_SWATCH_KEYS, ...CUSTOM_SWATCH_POINTER_KEYS]
      .flatMap((row) => row.keys)
      .filter((key) => key !== "—");
    expect(keys.sort()).toEqual(["Enter", "Escape", "Space", "Tab"]);
  });

  it("lists only labels the component really puts on the DOM", () => {
    const source = squash(component());
    expect(CUSTOM_SWATCH_LABELS.length).toBeGreaterThan(8);
    for (const row of CUSTOM_SWATCH_LABELS) {
      expect(row.node.length, row.said).toBeGreaterThan(0);
      expect(row.when.length, row.said).toBeGreaterThan(0);
      expect(hasCitation(`${row.node} ${row.when}`), row.said).toBe(false);
      const said = row.said;
      if (said.startsWith("aria-")) {
        // An attribute claim: the attribute has to be one the file writes.
        expect(source, said).toContain(said.split(/[\s=]/)[0]);
        continue;
      }
      if (said.includes("{") || said.includes("#") || said.includes("/")) continue;
      // A spoken phrase: it is in the file, word for word, or it is not said.
      expect(source.includes(squash(said)), `${said} (${row.node})`).toBe(true);
    }
    // The tone names ride in a template, which the topic quotes as an excerpt.
    expect(source).toContain("${c.tone}");
    expect(source).toContain("border");
    expect(source).toContain("aria-pressed={");
    expect(source).toContain("inert");
    expect(source).toContain('ariaLabel="Custom colour"');
    expect(source).toContain('ariaLabel="Custom border colour"');
    expect(source).toContain('ariaLabel="Custom text colour"');
    expect(source).toContain("Edit saved colour");
  });

  it("keeps every reader-facing string free of a citation", () => {
    for (const group of CUSTOM_SWATCH_GROUPS)
      expect(hasCitation(group.title), group.id).toBe(false);
    for (const control of CUSTOM_SWATCH_FIELDS) {
      expect(hasCitation(control.label), control.id).toBe(false);
      if (control.kind === "choice") {
        for (const option of control.options) {
          expect(hasCitation(option.label), control.id).toBe(false);
        }
      }
    }
    for (const text of [HEADLINE, LOG_EMPTY_TEXT, STAGE_HINT]) {
      expect(hasCitation(text)).toBe(false);
    }
    for (const label of Object.values(PALETTE_LABEL)) {
      expect(hasCitation(label)).toBe(false);
    }
  });

  it("describes the caption without citing a file at the reader", () => {
    const spoken: StageFacts[] = [
      {
        swatches: 21,
        hidden: 14,
        chip: "Show 14 more colours",
        open: false,
        chosen: "sky",
        customs: 3,
        stops: 8,
        inputs: 1,
      },
      {
        swatches: 0,
        hidden: 0,
        chip: null,
        open: true,
        chosen: null,
        customs: 0,
        stops: 0,
        inputs: 0,
      },
    ];
    for (const facts of spoken) {
      const line = captionOf(facts, "theme");
      expect(hasCitation(line), line).toBe(false);
      expect(line.length).toBeGreaterThan(10);
    }
    expect(captionOf(spoken[1], "theme")).toBe("Nothing in the row.");
  });

  it("prints a hint that never quotes the source at the reader", () => {
    for (const settings of MATRIX) {
      const said = hintFor(seeds(settings));
      expect(hasCitation(said), JSON.stringify(settings)).toBe(false);
      expect(said.length, JSON.stringify(settings)).toBeGreaterThan(40);
    }
    expect(hintFor(seeds({ mode: "dual" }))).toContain("Escape");
    expect(hintFor(seeds({ extras: true }))).toContain("dedupe");
    expect(hintFor(seeds({ maxVisible: 6, expandOn: "hover" }))).toContain(
      "pointer-only",
    );
    expect(hintFor(seeds({ language: "de" }))).toContain("no locale prop");
    expect(hintFor(seeds({ disabled: true }))).toContain("aria-disabled");
    expect(hintFor(seeds({}))).toBe(STAGE_HINT);
  });

  it("keeps the preview-only levers out of the props it prints", () => {
    const previewOnly = CUSTOM_SWATCH_FIELDS.filter((field) => field.prop === null);
    expect(previewOnly.map((field) => field.id).sort()).toEqual([
      "language",
      "report",
    ]);
    const allowed = new Set([
      ...declaredKeys(component(), "CustomColorSwatchesProps"),
      ...printedAttributes(),
    ]);
    for (const field of CUSTOM_SWATCH_FIELDS) {
      if (typeof field.prop !== "string") continue;
      expect(allowed.has(field.prop), `${field.id} prints ${field.prop}`).toBe(true);
    }
  });
});
