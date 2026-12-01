/**
 * Progress's snippet guards, and the page's claims checked against the files that
 * have to support them.
 *
 * `Progress` is a small component with an unusual shape: three of its props have
 * no default at all and are resolved by chains inside the render body, so a
 * playground that opened at `color="blue"` would be printing a default the
 * component does not have. The Code view is therefore guarded from both sides —
 * an untouched panel may not print a single attribute, and every prop-bearing
 * control must print its line the moment it moves.
 *
 * The rest of this file is the page's prose held against `react/src` and
 * `react/src/styles.css`. Every claim about what the component does *not* do — no
 * key handling, no catalogue, no `tabIndex` — is the kind of claim that only a
 * grep can make honestly, and the two arithmetic claims (a `NaN` that survives
 * the clamp, a reversed range that empties the bar) are checked by doing the
 * arithmetic.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import { defaultDeclarations } from "../../shared/playground";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  PROGRESS_CONFIG,
  PROGRESS_DATA,
  PROGRESS_FIELDS,
  PROGRESS_FILENAME,
  PROGRESS_LEVER_IDS,
  progressCode,
} from "./progressPlayground";
import {
  FORMAT_CONST,
  FORMAT_ID,
  FORMAT_STORAGE_SOURCE,
  KIT_FALLBACK_COLOR,
  SAMPLE_CAPACITY_GB,
  SAMPLE_LABEL,
  UNSET,
  formatStorage,
} from "./progressFixture";
import { PROGRESS_PROPS } from "./ProgressPage";
import everyMotionCode from "./examples/EveryMotion.tsx?raw";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import indeterminateCode from "./examples/Indeterminate.tsx?raw";
import customRangeCode from "./examples/CustomRange.tsx?raw";
import pageCode from "./ProgressPage.tsx?raw";
import configCode from "./progressPlayground.ts?raw";
import fixtureCode from "./progressFixture.ts?raw";
import stageCode from "./ProgressPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const source = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const PROGRESS = source("../../../../../src/components/Progress.tsx");
const STYLES = source("../../../../../src/styles.css");
const THEME = source("../../../../../../common/theme/Theme.ts");
const EN = source("../../../../../../common/i18n/builtIn/en.ts");

/** The one `prefers-reduced-motion` block that names the progress overlays. */
const reducedBlock = (): string => {
  const block = STYLES.split("@media (prefers-reduced-motion")
    .slice(1)
    .find((chunk) => chunk.includes(".progress-shimmer"));
  if (!block) throw new Error("no reduced-motion block names the progress overlays");
  return block;
};

/** One `@keyframes` rule, cut at its closing brace so no neighbouring comment joins. */
const keyframes = (name: string): string => {
  const start = STYLES.indexOf(`@keyframes ${name}`);
  if (start < 0) throw new Error(`the stylesheet has no @keyframes ${name}`);
  const end = STYLES.indexOf("\n}", start);
  if (end < 0) throw new Error(`@keyframes ${name} never closes`);
  return STYLES.slice(start, end + 2);
};

const EXAMPLES: readonly [string, string][] = [
  ["EveryMotion.tsx", everyMotionCode],
  ["SizeLadder.tsx", sizeLadderCode],
  ["Indeterminate.tsx", indeterminateCode],
  ["CustomRange.tsx", customRangeCode],
];

/** Every field's opening value, taken from the schema rather than remembered. */
const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of PROGRESS_FIELDS) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return progressCode({ state, h: createEmitter(PROGRESS_CONFIG, state) });
};

/** A spread of the knobs, so "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { value: 45 },
  { value: 0, min: 0, max: 100 },
  { min: 80, max: 20, value: 50 },
  { max: 1024, value: 640 },
  { indeterminate: true },
  { indeterminate: true, motion: "stripes-shimmer" },
  { size: "xs" },
  { size: "xl", corner: "none" },
  { corner: "rounded" },
  { color: "blue" },
  { color: "violet", tone: "amber" },
  { tone: "emerald" },
  { motion: "none" },
  { motion: "pulse" },
  { motion: "stripes", motionSpeed: "slow" },
  { motion: "shimmer-pulse", motionSpeed: "fast" },
  { motionDirection: "reverse" },
  { showShimmer: false },
  { label: SAMPLE_LABEL },
  { label: SAMPLE_LABEL, showValue: true },
  { showValue: true },
  { useFormatter: true },
  { useFormatter: true, showValue: true, label: SAMPLE_LABEL },
  { animate: true },
  { onGlass: true },
  { animate: true, onGlass: true, useFormatter: true, indeterminate: true },
];

/** The printed element, brace- and quote-aware, so an attribute cannot end it early. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<Progress[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no bar");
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
    if (depth === 0 && code.startsWith(">", index))
      return code.slice(match.index, index + 1);
  }
  throw new Error("the printed bar never closes");
};

/**
 * The attribute names a tag carries. The expressions are blanked by brace depth
 * first, so a `formatValue={(value) => …}` cannot offer an inner name as a prop.
 */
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
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)(?:=|(?=\s)|(?=>|\/$))/g;
  let found: RegExpExecArray | null;
  const body = flat.slice(flat.search(/\s/));
  while ((found = pattern.exec(body)) !== null) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] =>
  attrNames(tagOf(changes));

/** Every `<Progress …>` in a file, examples included. */
const barsIn = (code: string): string[] => {
  const found: string[] = [];
  const opener = /<Progress[\s/>]/g;
  let match: RegExpExecArray | null;
  while ((match = opener.exec(code))) {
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
      if (depth === 0 && code.startsWith("/>", index)) {
        found.push(code.slice(match.index, index + 2));
        break;
      }
      if (depth === 0 && code.startsWith(">", index)) {
        found.push(code.slice(match.index, index + 1));
        break;
      }
    }
  }
  return found;
};

/** The declared members of one interface, comments removed before the scan. */
const membersOf = (code: string, name: string): string[] => {
  const start = code.indexOf(`export interface ${name}`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const open = code.indexOf("{", start);
  let depth = 0;
  let end = open;
  for (; end < code.length; end += 1) {
    if (code[end] === "{") depth += 1;
    else if (code[end] === "}" && (depth -= 1) === 0) break;
  }
  const body = code
    .slice(open + 1, end)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");
  return Array.from(body.matchAll(/^\s*([A-Za-z_][A-Za-z0-9_]*)\??:/gm)).map(
    (match) => match[1],
  );
};

const DECLARED = membersOf(PROGRESS, "ProgressProps");

/** A value that is not the field's opening one, of the field's own kind. */
const offDefault = (field: PlaygroundField): PlaygroundValue => {
  if (field.kind === "toggle") return field.default !== true;
  if (field.kind === "number") return (field.default ?? 0) + 3;
  if (field.kind === "choice") {
    const option = (field.options ?? []).find((each) => each.value !== field.default);
    if (!option) throw new Error(`"${field.id}" has no second option`);
    return option.value;
  }
  return "Guard string";
};

/** The ExampleCard attribute lists, so the shipped cards can be compared with HEAD. */
const cardsOf = (code: string): string[] =>
  code
    .split("<ExampleCard")
    .slice(1)
    .map((chunk) => chunk.slice(0, chunk.indexOf(">")).replace(/\s+/g, " ").trim());

const repoRoot = (): string => {
  let dir = process.cwd();
  for (let step = 0; step < 8; step += 1) {
    if (existsSync(join(dir, ".git"))) return dir;
    dir = dirname(dir);
  }
  throw new Error("no git checkout above the test");
};

const atHead = (path: string): string =>
  execFileSync("git", ["show", `HEAD:${path}`], {
    encoding: "utf8",
    cwd: repoRoot(),
  });

const FOLDER = "react/demo/src/kit-docs/components/progress";

/**
 * Parse the snippet the way a bundler would. `transpileModule` reports nothing
 * unless it is told to, and a guard that never receives a diagnostic is not a
 * guard — hence `reportDiagnostics` and the negative control beside it.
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

/* ------------------------------------------------- what the Code view prints */

describe("the snippet is code", { timeout: 30000 }, () => {
  it("parses at every setting of the knobs", () => {
    for (const settings of MATRIX) {
      expect(transpile(snippet(settings)), JSON.stringify(settings)).toEqual([]);
    }
  });

  it("would have noticed if it did not", () => {
    expect(transpile(`${snippet()}\nconst broken = <Progress`)).not.toEqual([]);
  });

  it("names the file it is showing", () => {
    expect(PROGRESS_FILENAME).toBe("Progress.tsx");
    expect(stageCode).toContain("PROGRESS_FILENAME");
  });

  it("imports the component it prints, and nothing else", () => {
    expect(snippet()).toContain('import { Progress } from "@cjlapao/ui-kit";');
    expect(snippet({ useFormatter: true })).not.toMatch(/import\s+\{[^}]*Panel/);
  });

  it("is one element, not a demo wrapper", () => {
    expect(barsIn(snippet())).toHaveLength(1);
    expect(snippet()).not.toContain("<Panel");
    expect(snippet({ onGlass: true })).not.toContain("<Panel");
  });
});

describe("what an untouched panel prints", () => {
  it("prints a bare element carrying no attributes at all", () => {
    expect(tagOf()).toBe("<Progress />");
  });

  it("prints no line for a control the reader never moved", () => {
    expect(attributesOf()).toEqual([]);
  });

  it("keeps the unset trio out of the source while it sits unset", () => {
    for (const id of ["color", "tone", "motion", "label"]) {
      expect(snippet(), id).not.toContain(`${id}=`);
    }
  });

  it("prints the deprecated prop only when the reader turns it off", () => {
    expect(snippet()).not.toContain("showShimmer");
    expect(tagOf({ showShimmer: false })).toContain("showShimmer={false}");
  });

  it("hoists the formatter exactly when the toggle mounts it", () => {
    const withFormatter = snippet({ useFormatter: true });
    expect(withFormatter).toContain(`const ${FORMAT_CONST} = `);
    expect(withFormatter).toContain(`formatValue={${FORMAT_CONST}}`);
    const without = snippet();
    expect(without).not.toContain(`const ${FORMAT_CONST}`);
    expect(without).not.toContain("formatValue=");
  });

  it("keeps the levers' own names out of the source", () => {
    for (const settings of MATRIX) {
      const names = attributesOf(settings);
      for (const lever of PROGRESS_LEVER_IDS) {
        expect(names, `${JSON.stringify(settings)}: ${lever}`).not.toContain(lever);
      }
    }
    expect([...PROGRESS_LEVER_IDS].sort()).toEqual([
      "animate",
      "onGlass",
      "useFormatter",
    ]);
  });
});

describe("every control reaches the snippet", () => {
  it("prints an attribute for each prop-bearing field driven off its default", () => {
    for (const field of PROGRESS_FIELDS) {
      if (field.prop === null || field.emit) continue;
      const names = attributesOf({ [field.id]: offDefault(field) });
      expect(names, field.id).toContain(field.prop ?? field.id);
    }
  });

  it("prints a boolean as a flag and its false as an explicit value", () => {
    expect(tagOf({ indeterminate: true })).toContain("indeterminate");
    expect(tagOf({ indeterminate: true })).not.toContain("indeterminate={true}");
    expect(tagOf({ showValue: true })).toContain("showValue");
    expect(tagOf({ showShimmer: false })).toContain("showShimmer={false}");
  });

  it("prints a choice quoted and a number bare", () => {
    expect(tagOf({ size: "lg" })).toContain('size="lg"');
    expect(tagOf({ corner: "rounded" })).toContain('corner="rounded"');
    expect(tagOf({ motion: "pulse" })).toContain('motion="pulse"');
    expect(tagOf({ color: "violet" })).toContain('color="violet"');
    expect(tagOf({ tone: "amber" })).toContain('tone="amber"');
    expect(tagOf({ value: 45 })).toContain("value={45}");
    expect(tagOf({ value: 45 })).not.toContain('value="45"');
  });

  it("prints a reversed range as the two numbers the reader typed", () => {
    const tag = tagOf({ min: 80, max: 20 });
    expect(tag).toContain("min={80}");
    expect(tag).toContain("max={20}");
    // `value` is still at its own default, so it is still not printed.
    expect(tag).not.toContain("value=");
  });

  it("prints a typed string quoted, not as an expression", () => {
    expect(tagOf({ label: SAMPLE_LABEL })).toContain(`label="${SAMPLE_LABEL}"`);
    expect(tagOf({ label: SAMPLE_LABEL })).not.toContain("label={");
  });

  it("prints nothing for the demo's own two levers", () => {
    expect(snippet({ animate: true })).toBe(snippet());
    expect(snippet({ onGlass: true })).toBe(snippet());
  });
});

/* ------------------------------------------- the function the Code view hoists */

describe("the formatter is one function with two readers", () => {
  it("is a source fixture, so the plate and the snippet show the same thing", () => {
    expect(PROGRESS_DATA).toHaveLength(1);
    const row = PROGRESS_DATA[0];
    expect(row?.id).toBe(FORMAT_ID);
    expect(row?.constName).toBe(FORMAT_CONST);
    expect(row?.prop).toBe("formatValue");
    expect(row?.emit).toBe("source");
    expect(typeof row?.value).toBe("function");
    expect(typeof row?.when).toBe("function");
    expect(row?.source?.({}, createEmitter(PROGRESS_CONFIG, seeds()))).toBe(
      FORMAT_STORAGE_SOURCE,
    );
  });

  it("prints as code that runs and returns what the plate shows", () => {
    const state = seeds({ useFormatter: true });
    const printed = defaultDeclarations(
      PROGRESS_CONFIG,
      state,
      createEmitter(PROGRESS_CONFIG, state),
    ).join("\n");
    expect(printed).toContain(`const ${FORMAT_CONST}`);
    const compiled = ts.transpileModule(printed, {
      compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
    }).outputText;
    const built = new Function(`${compiled}\nreturn ${FORMAT_CONST};`)();
    expect(typeof built).toBe("function");
    expect(built(640, 62.5)).toBe(formatStorage(640, 62.5));
    expect(built(640, 62.5)).toContain(`${SAMPLE_CAPACITY_GB} GB`);
  });

  it("hands the reader a note that says who calls it", () => {
    const note = PROGRESS_DATA[0]?.note ?? "";
    expect(note).toContain("clamped value");
    expect(note).toContain("aria-valuetext");
    expect(hasCitation(note)).toBe(false);
    expect(hasCitation(PROGRESS_DATA[0]?.label ?? "")).toBe(false);
  });
});

/* ------------------------------ what the printed snippet may not claim about the component */

describe("the snippet never prints a prop the component does not take", () => {
  it("prints only members the interface declares", () => {
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(DECLARED, `${JSON.stringify(settings)}: ${name}`).toContain(name);
      }
    }
  });

  it("lets the shipped examples do the same", () => {
    for (const [name, code] of EXAMPLES) {
      for (const tag of barsIn(code)) {
        for (const attribute of attrNames(tag)) {
          if (attribute === "key") continue;
          expect(DECLARED, `${name}: ${attribute}`).toContain(attribute);
        }
      }
    }
  });

  it("keeps the API table on the declared members, in order", () => {
    const tabled = PROGRESS_PROPS.filter((row) => !row.name.startsWith("…")).map(
      (row) => row.name,
    );
    expect(tabled).toEqual(DECLARED);
    expect(DECLARED).toHaveLength(19);
  });
});

/* -------------------------------------------- the page's claims about the runtime */

describe("the page's claims about the component", () => {
  it("promises no keyboard the component does not have", () => {
    expect(PROGRESS).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
    expect(PROGRESS).not.toMatch(/tabIndex/);
    expect(PROGRESS).not.toMatch(/\.focus\(/);
    expect(PROGRESS).toMatch(/role="progressbar"/);
  });

  it("says no catalogue is involved, and proves it", () => {
    expect(PROGRESS).not.toMatch(/i18n|useTranslation|useI18n|translate/);
    // The two strings a bar writes are typed in the component itself.
    expect(PROGRESS).toMatch(/`\$\{Math\.round\(percent\)\}%`/);
    expect(PROGRESS).toMatch(/"…"/);
    // The gantt has copy with similar names, and it belongs to the gantt.
    expect(EN).toMatch(/progress: "Adjust progress"/);
    expect(EN).toMatch(/\{pct\}% complete/);
    expect(PROGRESS).not.toContain("Adjust progress");
    // And read as data, not as text: the catalogue has no section this component
    // could be reading, and the nearest name is another component's spinner.
    const kit = (EN_KIT_CATALOG as unknown as Record<string, unknown>)
      .kit as Record<string, unknown>;
    expect(kit).toBeDefined();
    expect(kit.progress).toBeUndefined();
    expect(kit.progressspinner).toBeDefined();
    const gantt = kit.gantt as Record<string, unknown>;
    expect(gantt.progress).toBe("Adjust progress");
    expect(String(gantt.barAria)).toContain("{pct}% complete");
  });

  it("lets a NaN through the clamp, as the API table says", () => {
    // `Math.min`/`Math.max` both return NaN for a NaN operand, so the value the
    // page says "survives" really does survive to the announcement.
    const clamp = (v: number, lo: number, hi: number): number =>
      Math.min(hi, Math.max(lo, v));
    expect(Number.isNaN(clamp(NaN, 0, 100))).toBe(true);
    expect(Number.isNaN(Math.min(100, Math.max(0, ((NaN - 0) / 100) * 100)))).toBe(
      true,
    );
    expect(PROGRESS).toMatch(/Math\.min\(max, Math\.max\(min, value\)\)/);
  });

  it("empties the bar but keeps the announced number when the range is reversed", () => {
    const span = 20 - 80;
    const clamped = Math.min(20, Math.max(80, 50));
    expect(span > 0).toBe(false);
    expect(span > 0 ? Math.min(100, Math.max(0, ((50 - 80) / span) * 100)) : 0).toBe(0);
    // The announcement is the clamped raw value, which is `max`, not `min`.
    expect(clamped).toBe(20);
    expect(PROGRESS).toMatch(/span > 0 \? Math\.min\(100, Math\.max\(0,/);
  });

  it("names the colour chain and the fallback the palette really resolves to", () => {
    expect(PROGRESS).toMatch(/color \?\? tone \?\? "blue"/);
    expect(KIT_FALLBACK_COLOR).toBe("blue");
    expect(THEME).toMatch(
      /currentTheme\.loader\[color\] \?\? currentTheme\.loader\.blue/,
    );
  });

  it("says the shimmer is the motion nothing sets decides", () => {
    expect(PROGRESS).toMatch(/motion \?\? \(showShimmer \? "shimmer" : "none"\)/);
    expect(PROGRESS).toMatch(/showShimmer = true/);
    expect(PROGRESS).toMatch(/@deprecated/);
  });

  it("drops the sweep and the pulse while indeterminate, and keeps the stripes", () => {
    const block = PROGRESS.slice(
      PROGRESS.indexOf("const showShimmerOverlay"),
      PROGRESS.indexOf("const motionVars"),
    );
    expect(block).toContain("!indeterminate");
    // The shimmer overlay and the pulse are gated on it; the stripes are not.
    const stripes = block.slice(
      block.indexOf("const showStripesOverlay"),
      block.indexOf("const pulseBar"),
    );
    expect(stripes).not.toContain("!indeterminate");
    expect(block.slice(block.indexOf("const pulseBar"))).toContain("!indeterminate");
  });

  it("writes normal and reverse to the custom property, never the word forward", () => {
    expect(PROGRESS).toMatch(
      /motionDirection === "reverse" \? "reverse" : "normal"/,
    );
    expect(PROGRESS).not.toMatch(/"--progress-direction":\s*"forward"/);
    expect(PROGRESS).toMatch(/"--progress-duration"/);
  });

  it("keeps the two unreachable fallbacks it says are unreachable", () => {
    // The ladders are total and the props are typed, so the `??` arms are dead
    // code the page describes as such rather than as a behaviour.
    expect(PROGRESS).toMatch(/HEIGHTS\[size\] \?\? HEIGHTS\.md/);
    expect(PROGRESS).toMatch(/CORNERS\[corner\] \?\? CORNERS\.full/);
  });

  it("says the reduced-motion block stops three classes and not the fourth", () => {
    const reduced = reducedBlock();
    expect(reduced).toContain(".progress-shimmer");
    expect(reduced).toContain(".progress-stripes");
    expect(reduced).toContain(".progress-indeterminate");
    // `animate-pulse` is Tailwind's own class and the block never names it.
    expect(reduced).not.toContain("animate-pulse");
    expect(PROGRESS).toMatch(/animate-pulse/);
  });

  it("says the sweep mirrors in RTL and the two overlays do not", () => {
    const sweep = keyframes("progress-indeterminate");
    expect(sweep).toContain("inset-inline-start");
    const shimmer = keyframes("progress-shimmer");
    expect(shimmer).toContain("translateX(-120%)");
    expect(shimmer).not.toContain("inset-inline");
    const stripes = keyframes("progress-stripes");
    expect(stripes).toContain("background-position");
    expect(stripes).not.toContain("inset-inline");
  });

  it("hides the overlays from assistive technology and publishes the numbers itself", () => {
    expect(PROGRESS).toMatch(/aria-hidden="true"/);
    expect(PROGRESS).toMatch(/aria-valuenow=\{indeterminate \? undefined : clampedValue\}/);
    expect(PROGRESS).toMatch(/aria-valuetext=\{indeterminate \? undefined : display\}/);
    expect(PROGRESS).toMatch(/aria-labelledby/);
    // The caller's attributes are spread last, so an override is possible.
    expect(PROGRESS.indexOf("{...(hasHeader ? {} : rest)}")).toBeGreaterThan(
      PROGRESS.indexOf('role="progressbar"'),
    );
  });

  it("makes the caption the accessible name, and only a caption", () => {
    expect(PROGRESS).toMatch(/hasHeader = label !== undefined \|\| showValue/);
    expect(PROGRESS).toMatch(/id=\{labelId\}/);
    expect(PROGRESS).not.toMatch(/aria-label=/);
  });
});

/* --------------------------------------------------- the page and its own text */

describe("the shipped examples still say what they said", () => {
  it("keeps the four cards byte for byte", () => {
    expect(cardsOf(pageCode)).toEqual(
      cardsOf(atHead(`${FOLDER}/ProgressPage.tsx`)),
    );
  });

  it("leaves the example files alone", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toBe(atHead(`${FOLDER}/examples/${name}`));
    }
  });

  it("still mounts the four examples the cards show", () => {
    expect(pageCode).toContain("<EveryMotion />");
    expect(pageCode).toContain("<SizeLadder />");
    expect(pageCode).toContain("<Indeterminate />");
    expect(pageCode).toContain("<CustomRange />");
  });

  it("carries no citation in the text a reader reads", () => {
    for (const [name, code] of EXAMPLES) {
      expect(hasCitation(code), name).toBe(false);
    }
    expect(hasCitation(configCode)).toBe(false);
    expect(hasCitation(fixtureCode)).toBe(false);
    expect(hasCitation(stageCode)).toBe(false);
    for (const field of PROGRESS_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
      if (field.kind === "text" && field.placeholder !== undefined) {
        expect(hasCitation(field.placeholder), field.id).toBe(false);
      }
      for (const option of field.kind === "choice" ? field.options : []) {
        expect(hasCitation(option.label), field.id).toBe(false);
      }
    }
  });

  it("opens the three unresolved props on unset, not on a fallback", () => {
    for (const id of ["color", "tone", "motion", "label"]) {
      const field = PROGRESS_FIELDS.find((each) => each.id === id);
      expect(field, id).toBeDefined();
      expect(field?.default, id).toBe(UNSET);
      expect(PROGRESS, id).not.toMatch(new RegExp(`^ {6}${id} = `, "m"));
    }
    expect(SAMPLE_LABEL.length).toBeGreaterThan(0);
    // …and the sample copy lives in a placeholder, not in the printed snippet.
    expect(snippet()).not.toContain(SAMPLE_LABEL);
  });
});
