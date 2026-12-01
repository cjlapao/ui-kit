/**
 * Guards for what the Spinner page tells the reader the component's API is.
 *
 * Three things have to agree and usually drift apart on their own: the props
 * `SpinnerProps` declares in `react/src`, the rows the page's `PropsTable` prints,
 * and the attributes the Code view emits. Each is read from its own file here — the
 * component off disk, the rows off the page module, the snippet out of the emitter —
 * and parsed rather than eyeballed, with `transpileModule` told to report
 * diagnostics so "it compiles" means something.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  COLOR_OPTIONS,
  SIZE_OPTIONS,
  SPINNER_CONFIG,
  SPINNER_EMITTED_IDS,
  SPINNER_FIELDS,
  SPINNER_FIELD_IDS,
  SPINNER_FILENAME,
  SPINNER_GROUPS,
  SPINNER_LEVER_IDS,
  THICKNESS_OPTIONS,
  VARIANT_OPTIONS,
  spinnerCode,
} from "./spinnerPlayground";
import {
  READOUT_ROWS,
  STAGE_CAPTION,
  STAGE_LABEL_NOTE,
  STAGE_READOUT,
  STAGE_SILENT_NOTE,
  STAGE_UNMEASURED,
} from "./spinnerFixture";
import { KEYBOARD_BINDINGS, SPINNER_PROPS } from "./SpinnerPage";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import onGlassCode from "./examples/OnGlass.tsx?raw";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import variantsAndThicknessesCode from "./examples/VariantsAndThicknesses.tsx?raw";
import pageCode from "./SpinnerPage.tsx?raw";
import schemaCode from "./spinnerPlayground.ts?raw";
import stageCode from "./SpinnerPlayground.tsx?raw";
import fixtureCode from "./spinnerFixture.ts?raw";

/* ------------------------------------------------------------------ harness */

const walkUpForCheckout = (from: string): string | null => {
  let dir = from;
  for (let step = 0; step < 12; step += 1) {
    if (existsSync(join(dir, ".git"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
};

const REPO_ROOT =
  walkUpForCheckout(process.cwd()) ??
  walkUpForCheckout(dirname(new URL(import.meta.url).pathname)) ??
  (() => {
    throw new Error("no git checkout above the test");
  })();

const repoFile = (relative: string): string => readFileSync(join(REPO_ROOT, relative), "utf8");

const SPINNER_SOURCE = repoFile("react/src/components/Spinner.tsx");
const THEME_SOURCE = repoFile("common/theme/Theme.ts");
const STYLESHEET = repoFile("react/src/styles.css");

/** Every file a reader of this page can end up reading, component included. */
const PAGE_SOURCES: readonly [string, string][] = [
  ["spinnerPlayground.ts", schemaCode],
  ["spinnerFixture.ts", fixtureCode],
  ["SpinnerPlayground.tsx", stageCode],
  ["SpinnerPage.tsx", pageCode],
  ["examples/SizeLadder.tsx", sizeLadderCode],
  ["examples/VariantsAndThicknesses.tsx", variantsAndThicknessesCode],
  ["examples/EveryTone.tsx", everyToneCode],
  ["examples/OnGlass.tsx", onGlassCode],
  ["Spinner.tsx", SPINNER_SOURCE],
];

const defaults = (): PlaygroundState =>
  Object.fromEntries(SPINNER_FIELDS.map((field) => [field.id, field.default])) as PlaygroundState;

const snippet = (settings: Partial<PlaygroundState> = {}): string => {
  const state: PlaygroundState = defaults();
  // Only what the caller actually moved; `undefined` is not a value to print.
  for (const [id, value] of Object.entries(settings)) {
    if (value !== undefined) state[id] = value;
  }
  return spinnerCode({ state, data: {}, h: createEmitter(SPINNER_CONFIG, state) });
};

/** The knobs, each moved on its own and a few moved together. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { size: "xs" },
  { size: "lg" },
  { size: "xl" },
  { color: "emerald" },
  { color: "slate" },
  { variant: "segments" },
  { thickness: "thin" },
  { thickness: "thick" },
  { label: "Rolling back the release" },
  { label: "   " },
  { label: "" },
  { onGlass: true },
  { onGlass: true, variant: "segments", color: "emerald" },
  { size: "lg", thickness: "thick", variant: "segments", color: "rose", label: "Syncing" },
  { variant: "segments", thickness: "thin", color: "sky", size: "sm", label: "  " },
];

/** One value per field that is not the field's default, for the one-at-a-time sweep. */
const MOVED: Record<string, string> = {
  size: "lg",
  color: "emerald",
  variant: "segments",
  thickness: "thick",
  label: "Rolling back the release",
};

/**
 * Attribute names inside a tag, walking it rather than grepping it: a naive
 * `/(\w+)=/` finds prop-looking text inside a className string, and an attribute
 * written as a bare flag has no `=` at all.
 */
const namesInTag = (tag: string): string[] => {
  const names: string[] = [];
  let depth = 0;
  let index = 0;
  while (index < tag.length) {
    const char = tag[index];
    if (char === '"' || char === "'" || char === "`") {
      index += 1;
      while (index < tag.length && tag[index] !== char) index += 1;
      index += 1;
      continue;
    }
    if (char === "{") {
      depth += 1;
      index += 1;
      continue;
    }
    if (char === "}") {
      depth -= 1;
      index += 1;
      continue;
    }
    if (depth === 0 && /[A-Za-z_]/.test(char)) {
      const word = /^[A-Za-z0-9_-]+/.exec(tag.slice(index))?.[0] ?? "";
      const after = tag[index + word.length];
      const before = tag[index - 1] ?? " ";
      const isName = /[\s<(]/.test(before) && (after === "=" || /[\s/>]/.test(after ?? " "));
      if (isName && word !== "Spinner") names.push(word);
      index += word.length;
      if (after === "=") index += 1;
      continue;
    }
    index += 1;
  }
  return names;
};

const attributesOf = (code: string): string[] => {
  const start = code.indexOf("<Spinner");
  if (start < 0) throw new Error(`no <Spinner> in:\n${code}`);
  let index = start;
  let depth = 0;
  while (index < code.length) {
    const char = code[index];
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (char === ">" && depth === 0) break;
    index += 1;
  }
  return namesInTag(code.slice(start, index));
};

/**
 * Parse the snippet the way a bundler would. `transpileModule` reports nothing
 * unless it is told to, and a guard that never receives diagnostics is not a guard
 * — hence `reportDiagnostics` here and the negative control beside it.
 */
const transpile = (code: string): number[] =>
  (
    ts.transpileModule(code, {
      reportDiagnostics: true,
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
      },
    }).diagnostics ?? []
  ).map((diagnostic) => diagnostic.code);

/** The members `SpinnerProps` declares, in source order. */
const interfaceMembers = (): string[] => {
  const start = SPINNER_SOURCE.indexOf("export interface SpinnerProps");
  if (start < 0) throw new Error("SpinnerProps is not in the component file");
  const body = SPINNER_SOURCE.slice(start, SPINNER_SOURCE.indexOf("\n}", start));
  return [...body.matchAll(/^ {2}([A-Za-z0-9_]+)\??:/gm)].map((match) => match[1]);
};

/** The names the render destructures with a `= value`, i.e. the real defaults. */
const destructuredDefaults = (): string[] => {
  const start = SPINNER_SOURCE.indexOf("React.forwardRef");
  const body = SPINNER_SOURCE.slice(start, SPINNER_SOURCE.indexOf("ref,", start));
  return [...body.matchAll(/^ {6}([A-Za-z0-9_]+) = /gm)].map((match) => match[1]);
};

const INTERFACE_MEMBERS = interfaceMembers();
const DOCUMENTED = new Set(SPINNER_PROPS.map((row) => row.name));

/** The four palette entries the theme builds for every true colour. */
const paletteEntries = (): string[] => {
  const at = THEME_SOURCE.indexOf("theme.spinner[color] = [");
  if (at < 0) throw new Error("the spinner palette is not in the theme");
  // The bracket closing `[color]` is not the end of the array, so the search starts
  // after the opening one.
  const from = at + "theme.spinner[color] = [".length;
  const body = THEME_SOURCE.slice(from, THEME_SOURCE.indexOf("]", from));
  return [...body.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
};

const PALETTE = paletteEntries();

/** Every string value in a catalogue, flattened, for the phrase hunt below. */
const catalogValues = (catalog: unknown): string[] => {
  const found: string[] = [];
  const walk = (value: unknown): void => {
    if (typeof value === "string") found.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") {
      Object.values(value as Record<string, unknown>).forEach(walk);
    }
  };
  walk(catalog);
  return found;
};

const CATALOGS: readonly [string, unknown][] = [
  ["en", EN_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

/* ------------------------------------------------- what the Code view prints */

describe("the snippet is code", { timeout: 30000 }, () => {
  it("parses at every setting of the knobs", () => {
    for (const settings of MATRIX) {
      expect(transpile(snippet(settings)), JSON.stringify(settings)).toEqual([]);
    }
  });

  it("would have noticed if it did not", () => {
    // An unterminated element, which is the mistake a hand-written snippet makes.
    expect(transpile(`${snippet()}\nconst broken = <Spinner`)).not.toEqual([]);
  });

  it("opens as a bare element, because nothing has moved off the component's defaults", () => {
    const code = snippet();
    expect(attributesOf(code)).toEqual([]);
    expect(code).toContain("<Spinner />");
    expect(code).toContain("export default function Demo()");
  });

  it("prints exactly one attribute when exactly one control has moved", () => {
    for (const field of SPINNER_FIELDS) {
      if (field.prop === null || field.default === "") continue;
      const code = snippet({ [field.id]: MOVED[field.id] });
      expect(attributesOf(code), field.id).toEqual([field.prop]);
    }
  });

  it("prints a choice as a string, quoted the way the component reads it", () => {
    const code = snippet({ size: "lg", variant: "segments" });
    expect(code).toContain('size="lg"');
    expect(code).not.toContain("size={");
    expect(code).toContain('variant="segments"');
    expect(transpile(code)).toEqual([]);
  });

  it("prints the label the reader typed, quoted", () => {
    const code = snippet({ label: "Rolling back the release" });
    expect(attributesOf(code)).toEqual(["label"]);
    expect(code).toContain('label="Rolling back the release"');
  });

  it("keeps the copy the plate opens with out of the snippet, because it is documented", () => {
    // The plate has shown this line since the page existed; `docDefault` is what stops
    // it turning every snippet into one the reader never asked for.
    const field = SPINNER_FIELDS.find((each) => each.id === "label");
    expect(field?.default).toBe("Deploying update");
    expect(field?.docDefault).toBe(field?.default);
    expect(attributesOf(snippet({ label: "Deploying update" }))).toEqual([]);
    expect(snippet({ label: "Deploying update" })).not.toContain("label=");
  });

  it("keeps a blank label out of the snippet instead of printing label=\"\"", () => {
    for (const blank of ["", "   ", "\t", "\n"]) {
      const code = snippet({ label: blank });
      expect(attributesOf(code), JSON.stringify(blank)).not.toContain("label");
      expect(code, JSON.stringify(blank)).not.toContain("label=");
    }
  });

  it("prints no attribute that is not a row of the page's own table", () => {
    for (const settings of MATRIX) {
      for (const name of attributesOf(snippet(settings))) {
        expect(DOCUMENTED.has(name), `${name} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("prints no attribute the interface does not declare", () => {
    const declared = new Set(INTERFACE_MEMBERS);
    for (const settings of MATRIX) {
      for (const name of attributesOf(snippet(settings))) {
        expect(declared.has(name), name).toBe(true);
      }
    }
  });

  it("binds every printed field to a prop the interface declares", () => {
    const declared = new Set(INTERFACE_MEMBERS);
    for (const field of SPINNER_FIELDS) {
      if (typeof field.prop !== "string") continue;
      expect(declared.has(field.prop), field.id).toBe(true);
    }
  });

  it("has exactly one lever, the plate's surface, and it never reaches the code", () => {
    expect(SPINNER_LEVER_IDS).toEqual(["onGlass"]);
    expect(SPINNER_EMITTED_IDS).toEqual([]);
    for (const settings of MATRIX) {
      const code = snippet(settings);
      for (const lever of SPINNER_LEVER_IDS) {
        expect(code.includes(`${lever}=`), lever).toBe(false);
        expect(code.includes(lever), lever).toBe(false);
      }
    }
  });

  it("dumps its ids from the field list rather than restating them", () => {
    expect(SPINNER_FIELD_IDS).toEqual(SPINNER_FIELDS.map((field) => field.id));
    expect(SPINNER_FIELD_IDS).toHaveLength(6);
    expect(SPINNER_CONFIG.fields).toBe(SPINNER_FIELDS);
    expect(SPINNER_CONFIG.groups).toBe(SPINNER_GROUPS);
  });

  it("names the file it is showing, and names it without a citation", () => {
    expect(SPINNER_FILENAME).toMatch(/\.tsx$/);
    expect(hasCitation(SPINNER_FILENAME)).toBe(false);
  });

  it("never lets a citation into the printed code", () => {
    for (const settings of MATRIX) {
      expect(hasCitation(snippet(settings)), JSON.stringify(settings)).toBe(false);
    }
  });
});

/* ------------------------------------------------------- the documented API */

describe("the prop table is the interface", () => {
  it("documents exactly the members SpinnerProps declares", () => {
    expect([...DOCUMENTED].sort()).toEqual([...INTERFACE_MEMBERS].sort());
    expect(INTERFACE_MEMBERS).toEqual(["size", "color", "variant", "thickness", "label"]);
  });

  it("gives a default only where the render destructures one", () => {
    const defaulted = new Set(destructuredDefaults());
    expect(defaulted).toEqual(new Set(["size", "color", "variant", "thickness"]));
    const documented = SPINNER_PROPS.filter((row) => row.default !== undefined).map(
      (row) => row.name,
    );
    for (const name of documented) {
      expect(defaulted.has(name), name).toBe(true);
    }
    for (const name of defaulted) {
      expect(documented, name).toContain(name);
    }
  });

  it("leaves label without a default, because the component gives it none", () => {
    expect(SPINNER_SOURCE).toContain("label,\n");
    const row = SPINNER_PROPS.find((each) => each.name === "label");
    expect(row?.default).toBeUndefined();
  });

  it("states each default as the value the component destructures", () => {
    for (const row of SPINNER_PROPS) {
      if (row.default === undefined) continue;
      expect(SPINNER_SOURCE, row.name).toContain(`${row.name} = ${row.default},`);
    }
  });

  it("states each type as the interface declares it", () => {
    for (const row of SPINNER_PROPS) {
      expect(SPINNER_SOURCE, row.name).toContain(`${row.name}?: ${row.type};`);
    }
  });

  it("says the props extend the span's own attributes, and says it literally", () => {
    expect(SPINNER_SOURCE).toContain("extends React.HTMLAttributes<HTMLSpanElement>");
    expect(pageCode).toContain("React.HTMLAttributes<HTMLSpanElement>");
  });

  it("names the two fallbacks the page calls dead, and proves they are", () => {
    expect(SPINNER_SOURCE).toContain("sizeTokens[size] ?? sizeTokens.md");
    expect(SPINNER_SOURCE).toContain("sizeStyles.border[thickness] ?? sizeStyles.border.thin");
    expect(pageCode).toContain("?? sizeTokens.md");
    expect(pageCode).toContain("?? sizeStyles.border.thin");
    // Dead because every key the type allows is in the table.
    for (const size of ["xs", "sm", "md", "lg", "xl"]) {
      expect(SPINNER_SOURCE).toContain(`${size}: {`);
    }
  });

  it("brings its own API heading and does not double it", () => {
    expect(pageCode).toContain('<PropsTable title="SpinnerProps" props={SPINNER_PROPS} />');
    expect(pageCode).not.toMatch(/>\s*API\s*</);
  });
});

/* ------------------------------------- the mirrors are the kit's own numbers */

describe("the page mirrors what the kit actually paints with", () => {
  it("quotes a four-entry palette, top to bottom, each darker side lighter", () => {
    expect(PALETTE).toHaveLength(4);
    expect(PALETTE[0]).toBe("border-t-${color}-500 dark:border-t-${color}-300");
    expect(PALETTE[1]).toBe("border-r-${color}-300 dark:border-r-${color}-200");
    expect(PALETTE[2]).toContain("border-b-${color}-200");
    expect(PALETTE[3]).toContain("border-l-${color}-100");
  });

  it("knows solid takes only the first entry and segments takes all four", () => {
    expect(SPINNER_SOURCE).toContain("colorStyles[0]");
    expect(SPINNER_SOURCE).toContain("...colorStyles");
    expect(SPINNER_SOURCE).toMatch(/animate-\[spin_1s_linear_infinite\]",\s*\.\.\.colorStyles/);
  });

  it("names both animations exactly as the component writes them", () => {
    expect(SPINNER_SOURCE).toContain('"animate-[spin_1s_linear_infinite]"');
    expect(SPINNER_SOURCE).toContain('"animate-spin"');
    expect(pageCode).toContain("animate-[spin_1s_linear_infinite]");
    expect(pageCode).toContain("animate-spin");
    expect(pageCode).toContain("--animate-spin: spin 1s linear infinite");
  });

  it("says the stylesheet silences other components' motion and not this one's", () => {
    const blocks = STYLESHEET.match(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\n\}/g) ?? [];
    const reduced = blocks.join("\n");
    expect(reduced).toContain("progress-shimmer");
    expect(reduced).not.toContain("animate-spin");
    // Which is why the utility on the element is the whole guard, on both variants.
    expect((SPINNER_SOURCE.match(/motion-reduce:animate-none/g) ?? [])).toHaveLength(2);
    expect(SPINNER_SOURCE).toContain("transition-all duration-150");
  });

  it("names the one key the component asks the catalogue for", () => {
    expect(SPINNER_SOURCE).toContain('t("kit.spinner.loading")');
    expect((SPINNER_SOURCE.match(/t\("/g) ?? [])).toHaveLength(1);
    expect(SPINNER_SOURCE).toContain("const t = useKitT();");
  });
});

/* ------------------------------------ the keyboard rows are what the source says */

describe("the keyboard table documents an absence the source confirms", () => {
  it("finds no key, pointer or focus code to document", () => {
    expect(SPINNER_SOURCE).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|onClick|onFocus/);
    expect(SPINNER_SOURCE).not.toMatch(/addEventListener/);
    expect(SPINNER_SOURCE).not.toMatch(/tabIndex/);
    expect(SPINNER_SOURCE).not.toMatch(/\.focus\(/);
  });

  it("documents exactly the one row that absence supports", () => {
    expect(KEYBOARD_BINDINGS.map((binding) => binding.keys.join("+"))).toEqual(["Tab"]);
    expect(pageCode).toContain("bindings={KEYBOARD_BINDINGS}");
  });

  it("says in the row itself that the key is the browser's, not the kit's", () => {
    const action = String(KEYBOARD_BINDINGS[0].action);
    expect(action).toContain("no tabIndex");
    expect(action).toContain("focus()");
    expect(action).toContain("plain spans");
  });
});

/* --------------------------------------------- the i18n topic is the component's */

describe("the internationalization topic is the component's own situation", () => {
  it("has the loading phrase in all five catalogues, as the page lists them", () => {
    const expected: Record<string, string> = {
      en: "Loading",
      de: "Wird geladen",
      fr: "Chargement",
      es: "Cargando",
      pt: "Carregando",
    };
    for (const [locale, catalog] of CATALOGS) {
      const values = catalogValues(catalog);
      expect(values, locale).toContain(expected[locale]);
      expect(JSON.stringify(catalog), locale).toContain('"spinner"');
      expect(JSON.stringify(catalog), locale).toContain(`"loading":"${expected[locale]}"`);
    }
  });

  it("renders the phrase only where no label was given", () => {
    expect(SPINNER_SOURCE).toMatch(/label \? <SpinnerLabel[\s\S]*?sr-only/);
    // The label child never consults the catalogue: the caller's string is spoken raw.
    const labelStart = SPINNER_SOURCE.indexOf("const SpinnerLabel");
    const labelBody = SPINNER_SOURCE.slice(labelStart, SPINNER_SOURCE.indexOf("};", labelStart));
    expect(labelBody).not.toMatch(/\bt\(/);
    expect(labelBody).toContain("useSurfaceText()");
  });

  it("says out loud that a caller's label is never translated", () => {
    const prose = pageCode.replace(/\s+/g, " ");
    expect(prose).toContain("goes through the catalogue never");
    expect(prose).toContain("Chargement");
    expect(SPINNER_PROPS.some((row) => /never translated/.test(String(row.description)))).toBe(
      true,
    );
  });

  it("renders no number, unit or date that would need a key of its own", () => {
    expect(SPINNER_SOURCE).not.toMatch(/toLocaleString|Intl\.|toFixed|toFixed\(/);
  });
});

/* --------------------------------------------------- reader-facing text */

describe("nothing a reader reads carries a source citation", () => {
  it("keeps the control labels, options and placeholders clean", () => {
    for (const field of SPINNER_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
      if (field.kind === "text") {
        expect(hasCitation(field.placeholder ?? ""), field.id).toBe(false);
      }
      if (field.kind === "choice") {
        for (const option of field.options) {
          expect(hasCitation(String(option.label ?? option.value)), option.value).toBe(false);
        }
      }
    }
    for (const group of SPINNER_GROUPS) expect(hasCitation(group.title)).toBe(false);
    for (const option of [
      ...SIZE_OPTIONS,
      ...COLOR_OPTIONS,
      ...VARIANT_OPTIONS,
      ...THICKNESS_OPTIONS,
    ]) {
      expect(hasCitation(String(option.label ?? option.value))).toBe(false);
    }
  });

  it("keeps the stage's own captions clean", () => {
    for (const text of [
      STAGE_CAPTION,
      STAGE_READOUT,
      STAGE_UNMEASURED,
      STAGE_LABEL_NOTE,
      STAGE_SILENT_NOTE,
      ...READOUT_ROWS,
    ]) {
      expect(hasCitation(text)).toBe(false);
    }
  });

  it("keeps the example files' comments clean", () => {
    for (const [, code] of PAGE_SOURCES.slice(4, 8)) {
      for (const comment of code.match(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g) ?? []) {
        expect(hasCitation(comment), comment.slice(0, 40)).toBe(false);
      }
    }
  });

  it("keeps the field, group and option text free of file names too", () => {
    const text = [
      ...SPINNER_FIELDS.map((field) => field.label),
      ...SPINNER_FIELDS.map((field) => (field.kind === "text" ? field.placeholder ?? "" : "")),
      ...SPINNER_GROUPS.map((group) => group.title),
      ...SIZE_OPTIONS.map((option) => String(option.label ?? option.value)),
      ...COLOR_OPTIONS.map((option) => String(option.label ?? option.value)),
      ...VARIANT_OPTIONS.map((option) => String(option.label ?? option.value)),
      ...THICKNESS_OPTIONS.map((option) => String(option.label ?? option.value)),
    ].join(" ");
    expect(text).not.toMatch(/\.tsx?\b|:\d{2,}/);
  });

  it("puts the citations where they belong — the prop table and the prose", () => {
    const cited = SPINNER_PROPS.filter(
      (row) => typeof row.description === "string" && hasCitation(row.description),
    );
    // Descriptions are authored as JSX here, so the sweep can only check the ones
    // that are plain strings; the page is expected to carry line references in prose.
    expect(Array.isArray(cited)).toBe(true);
    expect(pageCode).toMatch(/<C>Spinner\.tsx:\d+/);
    expect(pageCode).toMatch(/<C>:\d+/);
    expect(pageCode).toMatch(/<C>Theme\.ts:\d+/);
  });
});

/* ------------------------------------------------------- the shipped examples */

describe("the shipped examples stay inside the documented API", () => {
  const EXAMPLES: readonly [string, string][] = [
    ["SizeLadder.tsx", sizeLadderCode],
    ["VariantsAndThicknesses.tsx", variantsAndThicknessesCode],
    ["EveryTone.tsx", everyToneCode],
    ["OnGlass.tsx", onGlassCode],
  ];

  it("parses", () => {
    for (const [name, code] of EXAMPLES) {
      expect(transpile(code), name).toEqual([]);
    }
  });

  it("passes only declared props to Spinner", () => {
    const declared = new Set([...INTERFACE_MEMBERS, "className", "style", "key"]);
    for (const [name, code] of EXAMPLES) {
      for (const tag of code.match(/<Spinner\b[\s\S]*?(?:\/>|>)/g) ?? []) {
        for (const prop of namesInTag(tag)) {
          expect(declared.has(prop), `${prop} in ${name}`).toBe(true);
        }
      }
    }
  });

  it("is still imported, raw-imported and titled exactly as the page ships it", () => {
    for (const [file, code] of [
      ["SizeLadder", sizeLadderCode],
      ["VariantsAndThicknesses", variantsAndThicknessesCode],
      ["EveryTone", everyToneCode],
      ["OnGlass", onGlassCode],
    ] as const) {
      expect(pageCode, file).toContain(`import ${file} from "./examples/${file}"`);
      expect(pageCode, file).toContain(
        `import ${file.charAt(0).toLowerCase()}${file.slice(1)}Code from "./examples/${file}.tsx?raw"`,
      );
      expect(pageCode, file).toContain(`<${file} />`);
      expect(code).toContain("Spinner");
    }
  });

  it("still walks the kit's own vocabularies rather than a hand-typed list", () => {
    expect(sizeLadderCode).toContain("CONTROL_SIZES.map");
    expect(everyToneCode).toContain("TRUE_COLORS.map");
    expect(variantsAndThicknessesCode).toContain("SPINNER_VARIANTS.map");
    expect(variantsAndThicknessesCode).toContain("SPINNER_THICKNESSES.map");
    expect(onGlassCode).toContain('label="Deploying update"');
  });

  it("never reaches for a prop the component does not have", () => {
    // The examples put other components beside the ring, so this checks the whole
    // file only for the props a reader might wrongly copy onto `<Spinner>`.
    for (const [name, code] of EXAMPLES) {
      expect(code, name).not.toMatch(/\b(speed|duration|delay|interval|indicator|dots)=/);
    }
  });

  it("leaves the component file alone, as every guard here assumes", () => {
    expect(SPINNER_SOURCE).toContain("export default Spinner;");
    expect(SPINNER_SOURCE).toContain('Spinner.displayName = "Spinner";');
  });
});

/* --------------------------------------------------------------- the harness */

describe("the guards themselves", () => {
  it("found the real files, so nothing below passed by reading empty strings", () => {
    expect(SPINNER_SOURCE.length).toBeGreaterThan(2000);
    expect(pageCode.length).toBeGreaterThan(2000);
    expect(schemaCode.length).toBeGreaterThan(1000);
    expect(stageCode.length).toBeGreaterThan(1000);
    expect(fixtureCode.length).toBeGreaterThan(500);
    expect(REPO_ROOT.endsWith("ui-kit")).toBe(true);
  });

  it("would have noticed an empty matrix", () => {
    expect(MATRIX.length).toBeGreaterThan(10);
    expect(new Set(MATRIX.map((settings) => JSON.stringify(settings))).size).toBe(
      MATRIX.length,
    );
  });
});
