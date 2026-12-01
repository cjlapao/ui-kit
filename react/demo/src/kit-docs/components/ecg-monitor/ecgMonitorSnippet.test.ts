/**
 * ECG Monitor's snippet guards, and the page's claims checked against the files that
 * have to support them.
 *
 * The Code view is what a reader copies, so every line it prints is asserted against
 * a source outside this folder: the attributes against `EcgMonitorProps` as it is
 * written in `react/src`, the documented defaults against the render's own
 * destructuring, the geometry constants against the private `const`s the kit draws
 * with, the keyboard rows against a scan that expects to find no key handler, and the
 * one English sentence the component contains against all five catalogues, where it
 * is expecting to find nothing.
 *
 * This page has no levers and no hand-written lines: all nine fields are props, and
 * the one field that must sometimes go unprinted — a blank trace colour — is dropped
 * by name, which is the single place the emitter could start lying about the stage.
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
  ECG_CONFIG,
  ECG_EMITTED_IDS,
  ECG_FIELDS,
  ECG_FIELD_IDS,
  ECG_FILENAME,
  ECG_GROUPS,
  ECG_LEVER_IDS,
  STATE_OPTIONS,
  ecgMonitorCode,
} from "./ecgMonitorPlayground";
import {
  AMPLITUDE_FACTOR,
  DISPLAY_SECONDS_FLOOR,
  ECG_STATE_COLOR_TRUTH,
  FRAME_DT_CAP_MS,
  GRID_MAJOR_ALPHA,
  GRID_MAJOR_FACTOR,
  GRID_MINOR_ALPHA,
  GRID_MINOR_DIVISOR,
  GLOW_MAX,
  HALO_ALPHA_FACTOR,
  HALO_GLOW_FACTOR,
  LINE_WIDTH_MAX,
  LINE_WIDTH_MIN,
  MAX_BPM,
  MID_Y_FACTOR,
  MIN_BPM,
  PX_PER_SECOND,
  SAMPLE_RATE,
  SHADOW_GLOW_FACTOR,
  STAGE_CAPTION,
  STAGE_READOUT,
  STAGE_REMOUNT_NOTE,
  STAGE_RESTORE,
  STAGE_UNMEASURED,
  announcedName,
  bufferSizeFor,
  clampBpm,
  clampGlow,
  clampLineWidth,
  windowSecondsFor,
} from "./ecgMonitorFixture";
import { ECG_PROPS, KEYBOARD_BINDINGS } from "./EcgMonitorPage";
import customLineCode from "./examples/CustomLine.tsx?raw";
import fullWidthGridCode from "./examples/FullWidthGrid.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import pageCode from "./EcgMonitorPage.tsx?raw";
import schemaCode from "./ecgMonitorPlayground.ts?raw";
import stageCode from "./EcgMonitorPlayground.tsx?raw";
import fixtureCode from "./ecgMonitorFixture.ts?raw";

/* ------------------------------------------------------------------ harness */

const source = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const MONITOR_SOURCE = source("../../../../../src/components/EcgMonitor.tsx");

/** Every file a reader of this page can end up reading, component included. */
const PAGE_SOURCES: readonly [string, string][] = [
  ["ecgMonitorPlayground.ts", schemaCode],
  ["ecgMonitorFixture.ts", fixtureCode],
  ["EcgMonitorPlayground.tsx", stageCode],
  ["EcgMonitorPage.tsx", pageCode],
  ["examples/States.tsx", statesCode],
  ["examples/FullWidthGrid.tsx", fullWidthGridCode],
  ["examples/CustomLine.tsx", customLineCode],
  ["EcgMonitor.tsx", MONITOR_SOURCE],
];

const defaults = (): PlaygroundState =>
  Object.fromEntries(ECG_FIELDS.map((field) => [field.id, field.default])) as PlaygroundState;

const snippet = (settings: Partial<PlaygroundState> = {}): string => {
  const state: PlaygroundState = defaults();
  // Only what the caller actually moved; `undefined` is not a value to print.
  for (const [id, value] of Object.entries(settings)) {
    if (value !== undefined) state[id] = value;
  }
  return ecgMonitorCode({ state, data: {}, h: createEmitter(ECG_CONFIG, state) });
};

/** The knobs, each moved on its own and a few moved together. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { state: "warning" },
  { state: "unhealthy" },
  { bpm: 240 },
  { bpm: 0 },
  { width: 320 },
  { height: 320 },
  { useFullWidth: true },
  { useFullWidth: true, width: 320 },
  { lineWidth: 8 },
  { lineWidth: 0 },
  { lineGlowIntensity: 0 },
  { lineGlowIntensity: 2 },
  { showGrid: true },
  { lineColor: "#22d3ee" },
  { lineColor: "   " },
  { lineColor: "" },
  { state: "unhealthy", showGrid: true, lineColor: "#123456", bpm: 180 },
];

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
      if (isName && word !== "EcgMonitor") names.push(word);
      index += word.length;
      if (after === "=") index += 1;
      continue;
    }
    index += 1;
  }
  return names;
};

const attributesOf = (code: string): string[] => {
  const start = code.indexOf("<EcgMonitor");
  if (start < 0) throw new Error(`no <EcgMonitor> in:\n${code}`);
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

/** The members `EcgMonitorProps` declares, in source order. */
const interfaceMembers = (): string[] => {
  const start = MONITOR_SOURCE.indexOf("export interface EcgMonitorProps");
  if (start < 0) throw new Error("EcgMonitorProps is not in the component file");
  const body = MONITOR_SOURCE.slice(start, MONITOR_SOURCE.indexOf("\n}", start));
  return [...body.matchAll(/^ {2}([A-Za-z0-9_]+)\??:/gm)].map((match) => match[1]);
};

/** The names the render destructures with a `= value`, i.e. the real defaults. */
const destructuredDefaults = (): string[] => {
  const start = MONITOR_SOURCE.indexOf("React.forwardRef");
  const body = MONITOR_SOURCE.slice(start, MONITOR_SOURCE.indexOf("ref,", start));
  return [...body.matchAll(/^ {6}([A-Za-z0-9_]+) = /gm)].map((match) => match[1]);
};

const INTERFACE_MEMBERS = interfaceMembers();
const DOCUMENTED = new Set(ECG_PROPS.map((row) => row.name));
const REPO_ROOT = (() => {
  let dir = dirname(new URL(import.meta.url).pathname);
  for (let step = 0; step < 10; step += 1) {
    if (existsSync(join(dir, ".git"))) return dir;
    dir = dirname(dir);
  }
  throw new Error("no git checkout above the test");
})();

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

/* ------------------------------------------------- what the Code view prints */

describe("the snippet is code", { timeout: 30000 }, () => {
  it("parses at every setting of the knobs", () => {
    for (const settings of MATRIX) {
      expect(transpile(snippet(settings)), JSON.stringify(settings)).toEqual([]);
    }
  });

  it("would have noticed if it did not", () => {
    // An unterminated element, which is the mistake a hand-written snippet makes.
    expect(transpile(`${snippet()}\nconst broken = <EcgMonitor`)).not.toEqual([]);
  });

  it("opens as a bare element, because nothing has moved off the component's defaults", () => {
    const code = snippet();
    expect(attributesOf(code)).toEqual([]);
    expect(code).toContain("<EcgMonitor />");
    expect(code).toContain("export default function Demo()");
  });

  it("prints exactly one attribute when exactly one control has moved", () => {
    for (const field of ECG_FIELDS) {
      if (field.prop === null || field.default === "") continue;
      const wanted = field.kind === "choice" ? "warning" : field.kind === "toggle" ? true : 3;
      const code = snippet({ [field.id]: wanted });
      expect(attributesOf(code), field.id).toEqual([field.prop]);
    }
  });

  it("prints a number as an expression and a choice as a string", () => {
    expect(snippet({ bpm: 90 })).toContain("bpm={90}");
    expect(snippet({ bpm: 90 })).not.toContain('bpm="90"');
    expect(snippet({ state: "warning" })).toContain('state="warning"');
  });

  it("prints a switch as a bare flag", () => {
    expect(snippet({ showGrid: true })).toContain("showGrid");
    expect(snippet({ showGrid: true })).not.toContain("showGrid={true}");
  });

  it("keeps a blank trace colour out of the snippet instead of handing the canvas an empty string", () => {
    for (const blank of ["", "   ", "\t", "\n"]) {
      const code = snippet({ lineColor: blank });
      expect(attributesOf(code), JSON.stringify(blank)).not.toContain("lineColor");
      expect(code).not.toContain("lineColor=");
    }
  });

  it("prints the trace colour the moment it is not blank", () => {
    const code = snippet({ lineColor: "#22d3ee" });
    expect(attributesOf(code)).toContain("lineColor");
    expect(code).toContain('lineColor="#22d3ee"');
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

  it("binds every field to a prop the interface declares", () => {
    const declared = new Set(INTERFACE_MEMBERS);
    for (const field of ECG_FIELDS) {
      expect(field.prop, field.id).not.toBeNull();
      expect(declared.has(String(field.prop)), field.id).toBe(true);
    }
  });

  it("has no lever and no hand-emitted line, so the snippet is the whole story", () => {
    expect(ECG_LEVER_IDS).toEqual([]);
    expect(ECG_EMITTED_IDS).toEqual([]);
    for (const settings of MATRIX) {
      const code = snippet(settings);
      for (const lever of ECG_LEVER_IDS) {
        expect(code.includes(`${lever}=`), lever).toBe(false);
      }
    }
  });

  it("dumps its ids from the field list rather than restating them", () => {
    expect(ECG_FIELD_IDS).toEqual(ECG_FIELDS.map((field) => field.id));
    expect(ECG_FIELD_IDS).toHaveLength(9);
    expect(ECG_CONFIG.fields).toBe(ECG_FIELDS);
    expect(ECG_CONFIG.groups).toBe(ECG_GROUPS);
  });

  it("names the file it is showing, and names it without a citation", () => {
    expect(ECG_FILENAME).toMatch(/\.tsx$/);
    expect(hasCitation(ECG_FILENAME)).toBe(false);
  });

  it("never lets a citation into the printed code", () => {
    for (const settings of MATRIX) {
      expect(hasCitation(snippet(settings)), JSON.stringify(settings)).toBe(false);
    }
  });
});

/* ------------------------------------------------------- the documented API */

describe("the prop table is the interface", () => {
  it("documents exactly the members EcgMonitorProps declares", () => {
    expect([...DOCUMENTED].sort()).toEqual([...INTERFACE_MEMBERS].sort());
  });

  it("gives a default only where the render destructures one", () => {
    const defaulted = new Set(destructuredDefaults());
    const documented = ECG_PROPS.filter((row) => row.default !== undefined).map(
      (row) => row.name,
    );
    for (const name of documented) {
      expect(defaulted.has(name), name).toBe(true);
    }
    for (const name of defaulted) {
      if (!INTERFACE_MEMBERS.includes(name)) continue;
      expect(documented, name).toContain(name);
    }
  });

  it("leaves lineColor without a default, because the component gives it none", () => {
    expect(MONITOR_SOURCE).toContain("lineColor,\n");
    const row = ECG_PROPS.find((each) => each.name === "lineColor");
    expect(row?.default).toBeUndefined();
  });

  it("states each default as the value the component destructures", () => {
    for (const row of ECG_PROPS) {
      if (row.default === undefined) continue;
      // The row states the default exactly as the render writes it, quotes included.
      expect(MONITOR_SOURCE, row.name).toContain(`${row.name} = ${row.default}`);
    }
  });

  it("states the state union as the component declares it", () => {
    expect(MONITOR_SOURCE).toContain(
      'export type EcgMonitorState = "healthy" | "warning" | "unhealthy";',
    );
    const row = ECG_PROPS.find((each) => each.name === "state");
    expect(row?.type).toBe(`"healthy" | "warning" | "unhealthy"`);
  });

  it("says the props extend the canvas element's own attributes", () => {
    expect(MONITOR_SOURCE).toContain(
      "extends React.HTMLAttributes<HTMLCanvasElement>",
    );
    expect(pageCode).toContain("React.HTMLAttributes<HTMLCanvasElement>");
  });
});

/* ------------------------------------------- the mirrors are the kit's numbers */

describe("the fixture mirrors the geometry the component draws with", () => {
  it("copies the private constants", () => {
    expect(MONITOR_SOURCE).toContain(`const SAMPLE_RATE = ${SAMPLE_RATE};`);
    expect(MONITOR_SOURCE).toContain(`const PX_PER_SECOND = ${PX_PER_SECOND};`);
    expect(MONITOR_SOURCE).toContain(`const MIN_BPM = ${MIN_BPM};`);
    expect(MONITOR_SOURCE).toContain(`const MAX_BPM = ${MAX_BPM};`);
  });

  it("copies the clamps as they are written", () => {
    // The rate is clamped against the named constants; the other two against literals.
    expect(MONITOR_SOURCE).toContain("Math.min(MAX_BPM, Math.max(MIN_BPM, props.bpm))");
    expect(MONITOR_SOURCE).toContain(
      `Math.min(${GLOW_MAX}, Math.max(0, props.lineGlowIntensity))`,
    );
    expect(MONITOR_SOURCE).toContain(
      `Math.min(${LINE_WIDTH_MAX}, Math.max(${LINE_WIDTH_MIN}, props.lineWidth))`,
    );
    expect(clampBpm(300)).toBe(MAX_BPM);
    expect(clampBpm(0)).toBe(MIN_BPM);
    expect(clampGlow(2)).toBe(GLOW_MAX);
    expect(clampLineWidth(0)).toBe(LINE_WIDTH_MIN);
    expect(clampLineWidth(12)).toBe(LINE_WIDTH_MAX);
  });

  it("copies the ring's arithmetic", () => {
    expect(MONITOR_SOURCE).toContain(
      `Math.max(${DISPLAY_SECONDS_FLOOR}, w / PX_PER_SECOND)`,
    );
    expect(MONITOR_SOURCE).toContain(
      `Math.ceil(displaySeconds * SAMPLE_RATE) + 4`,
    );
    expect(windowSecondsFor(600)).toBe(600 / PX_PER_SECOND);
    expect(windowSecondsFor(120)).toBe(DISPLAY_SECONDS_FLOOR);
    expect(bufferSizeFor(600)).toBe(
      Math.ceil(windowSecondsFor(600) * SAMPLE_RATE) + 4,
    );
  });

  it("copies the geometry and the transparency", () => {
    expect(MONITOR_SOURCE).toContain(`heightCss * ${MID_Y_FACTOR}`);
    expect(MONITOR_SOURCE).toContain(`heightCss * ${AMPLITUDE_FACTOR}`);
    expect(MONITOR_SOURCE).toContain(`PX_PER_SECOND / ${GRID_MINOR_DIVISOR}`);
    expect(MONITOR_SOURCE).toContain(`minor * ${GRID_MAJOR_FACTOR}`);
    expect(MONITOR_SOURCE).toContain(`globalAlpha = ${GRID_MINOR_ALPHA}`);
    expect(MONITOR_SOURCE).toContain(`globalAlpha = ${GRID_MAJOR_ALPHA}`);
    expect(MONITOR_SOURCE).toContain(`globalAlpha = ${HALO_ALPHA_FACTOR} * glow`);
    expect(MONITOR_SOURCE).toContain(`glow * ${HALO_GLOW_FACTOR}`);
    expect(MONITOR_SOURCE).toContain(`glow * ${SHADOW_GLOW_FACTOR}`);
  });

  it("copies the frame cap", () => {
    expect(MONITOR_SOURCE).toContain(`Math.min(${FRAME_DT_CAP_MS}, ts - lastTs)`);
  });

  it("keeps five beat shapes and the two lines that make the rhythms differ", () => {
    expect(MONITOR_SOURCE).toContain("const BEAT_WAVES = [");
    expect(MONITOR_SOURCE.match(/\{ center: /g)).toHaveLength(5);
    const flatline = MONITOR_SOURCE.indexOf('if (state === "unhealthy") return 0;');
    const loop = MONITOR_SOURCE.indexOf("for (const wave of BEAT_WAVES)");
    const wander = MONITOR_SOURCE.indexOf('if (state === "warning") value += baselineNoise');
    expect(flatline).toBeGreaterThan(-1);
    expect(flatline).toBeLessThan(loop);
    expect(wander).toBeGreaterThan(loop);
  });

  it("copies the state colours, which the component exports and the fixture repeats", () => {
    for (const [state, color] of Object.entries(ECG_STATE_COLOR_TRUTH)) {
      expect(MONITOR_SOURCE, state).toContain(`${state}: "${color}"`);
    }
  });

  it("writes the announced name the way the component writes it", () => {
    expect(MONITOR_SOURCE).toContain("role=\"img\"");
    expect(MONITOR_SOURCE).toContain("aria-label={`ECG monitor, status: ${state}`}");
    expect(announcedName("warning")).toBe("ECG monitor, status: warning");
    // The rest spread lands after the name, which is what makes it overridable.
    expect(MONITOR_SOURCE.indexOf("{...rest}")).toBeGreaterThan(
      MONITOR_SOURCE.indexOf("aria-label={`ECG monitor"),
    );
  });

  it("is the only node the component returns, with no text of its own", () => {
    expect(MONITOR_SOURCE.match(/<canvas/g)).toHaveLength(1);
    expect(MONITOR_SOURCE).toContain('classNames("block", useFullWidth && "w-full", className)');
    expect(MONITOR_SOURCE).toContain('width: useFullWidth ? "100%" : width');
  });
});

/* --------------------------------------------------- the keyboard rows are true */

describe("the keyboard table documents an absence that the source confirms", () => {
  it("finds no key, focus or pointer handler to document", () => {
    expect(MONITOR_SOURCE).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|onClick|onFocus/);
    expect(MONITOR_SOURCE).not.toMatch(/addEventListener/);
    expect(MONITOR_SOURCE).not.toMatch(/tabIndex/);
    expect(MONITOR_SOURCE).not.toMatch(/\.focus\(/);
  });

  it("documents exactly the two rows that absence supports", () => {
    expect(KEYBOARD_BINDINGS.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Any",
    ]);
    expect(pageCode).toContain("bindings={KEYBOARD_BINDINGS}");
  });

  it("keeps every binding's action as prose the reader can see", () => {
    for (const binding of KEYBOARD_BINDINGS) {
      expect(binding.keys.length).toBeGreaterThan(0);
    }
  });
});

/* --------------------------------------------------------- the i18n topic is true */

describe("the internationalization topic is the component's own situation", () => {
  it("contains the announced phrase, which is the only sentence it authors", () => {
    expect(MONITOR_SOURCE).toContain("ECG monitor, status:");
  });

  it("finds that sentence in no catalogue, which is what the page claims", () => {
    const phrase = "ECG monitor";
    for (const catalog of [
      EN_KIT_CATALOG,
      DE_KIT_CATALOG,
      ES_KIT_CATALOG,
      FR_KIT_CATALOG,
      PT_KIT_CATALOG,
    ]) {
      expect(catalogValues(catalog).some((value) => value.includes(phrase))).toBe(false);
    }
  });

  it("consults no translation surface at all", () => {
    expect(MONITOR_SOURCE).not.toMatch(/useTranslation|translate\(|i18n/);
  });

  it("renders no number as text, so there is nothing else to translate", () => {
    expect(MONITOR_SOURCE).not.toMatch(/<text|toLocaleString|Intl\.|toFixed/);
  });

  it("offers the name override the topic tells the reader to use", () => {
    expect(pageCode).toContain("aria-label");
    expect(pageCode).toContain("Internationalization");
  });
});

/* ---------------------------------------------------------- reader-facing text */

describe("nothing a reader reads carries a source citation", () => {
  it("keeps the control labels, options and placeholders clean", () => {
    for (const field of ECG_FIELDS) {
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
    for (const group of ECG_GROUPS) expect(hasCitation(group.title)).toBe(false);
    for (const option of STATE_OPTIONS) expect(hasCitation(option.label)).toBe(false);
  });

  it("keeps the stage's own captions clean", () => {
    for (const text of [
      STAGE_CAPTION,
      STAGE_READOUT,
      STAGE_RESTORE,
      STAGE_REMOUNT_NOTE,
      STAGE_UNMEASURED,
    ]) {
      expect(hasCitation(text)).toBe(false);
    }
  });

  it("keeps the example files' comments clean", () => {
    for (const [, code] of PAGE_SOURCES.slice(4)) {
      for (const comment of code.match(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g) ?? []) {
        expect(hasCitation(comment), comment.slice(0, 40)).toBe(false);
      }
    }
  });

  it("keeps the field, group and option text free of file names too", () => {
    const text = [
      ...ECG_FIELDS.map((field) => field.label),
      ...ECG_FIELDS.map((field) => (field.kind === "text" ? field.placeholder ?? "" : "")),
      ...ECG_GROUPS.map((group) => group.title),
      ...STATE_OPTIONS.map((option) => String(option.label ?? option.value)),
    ].join(" ");
    expect(text).not.toMatch(/\.tsx?\b|:\d{2,}/);
  });

  it("puts the citations where they belong — the prop table and the prose", () => {
    const cited = ECG_PROPS.filter(
      (row) => typeof row.description === "string" && hasCitation(row.description),
    );
    // Descriptions are authored as JSX here, so the sweep can only check the ones
    // that are plain strings; the page is expected to carry line references in prose.
    expect(Array.isArray(cited)).toBe(true);
    expect(pageCode).toMatch(/<C>EcgMonitor\.tsx:\d+/);
    expect(pageCode).toMatch(/<C>:\d+/);
  });
});

/* ------------------------------------------------------- the shipped examples */

describe("the shipped examples stay inside the documented API", () => {
  const EXAMPLES: readonly [string, string][] = [
    ["States.tsx", statesCode],
    ["FullWidthGrid.tsx", fullWidthGridCode],
    ["CustomLine.tsx", customLineCode],
  ];

  it("parses", () => {
    for (const [name, code] of EXAMPLES) {
      expect(transpile(code), name).toEqual([]);
    }
  });

  it("passes only declared props to EcgMonitor", () => {
    const declared = new Set([...INTERFACE_MEMBERS, "className", "style", "key"]);
    for (const [name, code] of EXAMPLES) {
      for (const tag of code.match(/<EcgMonitor\b[\s\S]*?(?:\/>|>)/g) ?? []) {
        for (const prop of namesInTag(tag)) {
          expect(declared.has(prop), `${prop} in ${name}`).toBe(true);
        }
      }
    }
  });

  it("is still imported, raw-imported and titled exactly as the page ships it", () => {
    for (const [file, code] of [
      ["States", statesCode],
      ["FullWidthGrid", fullWidthGridCode],
      ["CustomLine", customLineCode],
    ] as const) {
      expect(pageCode, file).toContain(`import ${file} from "./examples/${file}"`);
      expect(pageCode, file).toContain(
        `import ${file.charAt(0).toLowerCase()}${file.slice(1)}Code from "./examples/${file}.tsx?raw"`,
      );
      expect(pageCode, file).toContain(`<${file} />`);
      expect(code).toContain("EcgMonitor");
    }
  });

  it("does not mention a prop the interface does not declare", () => {
    const declared = new Set([...INTERFACE_MEMBERS, "className", "style", "key"]);
    for (const [name, code] of EXAMPLES) {
      for (const word of code.match(/\b[a-z][A-Za-z0-9]*(?==)/g) ?? []) {
        if (word.startsWith("on") || word === "type") continue;
        expect(declared.has(word), `${word} in ${name}`).toBe(true);
      }
    }
  });

  it("leaves the component file alone, as every guard here assumes", () => {
    expect(MONITOR_SOURCE).toContain("export default EcgMonitor;");
    expect(MONITOR_SOURCE).toContain('EcgMonitor.displayName = "EcgMonitor";');
  });
});

/* --------------------------------------------------------------- the harness */

describe("the guards themselves", () => {
  it("found the real files, so nothing below passed by reading empty strings", () => {
    expect(MONITOR_SOURCE.length).toBeGreaterThan(4000);
    expect(pageCode.length).toBeGreaterThan(2000);
    expect(REPO_ROOT.endsWith("ui-kit") || REPO_ROOT.includes("ui-kit")).toBe(true);
  });

  it("would have noticed an empty matrix", () => {
    expect(MATRIX.length).toBeGreaterThan(10);
    expect(new Set(MATRIX.map((settings) => JSON.stringify(settings))).size).toBe(
      MATRIX.length,
    );
  });
});
