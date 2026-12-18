/**
 * The Metric Bar page's promises, checked against the two files that keep them.
 *
 * The component is a wrapper, so this test has an unusual job: it holds the page
 * to *both* sides of the wrapper. The props table must name what
 * `MetricBar.tsx` declares; the pass-through table must name what
 * `ProgressProps` really has; and the third table must name exactly the six
 * names the `Omit<>` takes away — no more, or the page is describing a type that
 * does not exist. On top of that: the excerpts are verbatim lines of the files
 * they claim, the Code view prints what the state says, no key handler exists to
 * put in a keyboard table, and the two English strings are the ones the source
 * still contains.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  ARIA_EXCERPTS,
  BAR_COPY,
  BAR_KEYLESS,
  BAR_KEYS,
  BAR_TABLES,
  BAR_TABLE_TITLES,
  CATALOG_EXCERPTS,
  COLOUR_EXCERPTS,
  ENGLISH_ONLY,
  FACT_LABELS,
  HEADLESS_EXCERPTS,
  MOTION_EXCERPTS,
  NAME_EXCERPTS,
  NEVER_TRANSLATED,
  READING_EXCERPTS,
  SIZE_EXCERPTS,
  STAGE_CAPTION,
  STAGE_HINT,
  APP_COPY,
  factRowsOf,
  EMPTY_FACTS,
} from "./metricBarFixture";
import {
  FIELDS,
  GROUPS,
  METRIC_BAR_CONFIG,
  metricBarCode,
  hintFor,
} from "./metricBarPlayground";
import type { PlaygroundState } from "../../shared/playground";

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const metricBarFile = read("../../../../../../react/src/components/MetricBar.tsx");
const progressFile = read("../../../../../../react/src/components/Progress.tsx");
const stylesFile = read("../../../../../../react/src/styles.css");
const pageCode = read("./MetricBarPage.tsx");
const stageCode = read("./MetricBarPlayground.tsx");
const fixtureCode = read("./metricBarFixture.tsx");
const schemaCode = read("./metricBarPlayground.ts");

const EXAMPLES = [
  "Sizes",
  "Tones",
  "Reading",
  "Colour",
  "Motion",
  "Unknown",
  "PassThrough",
  "NoCaption",
] as const;

const exampleCode = (name: string): string => read(`./examples/${name}.tsx`);

const TABLE_ROWS = BAR_TABLES.flat();
const OWN_PROPS = BAR_TABLES[0];
const PASSTHROUGH = BAR_TABLES[1];
const TAKEN_AWAY = BAR_TABLES[2];

/** `label` in a row is the prop name; the pass-through rows are prose-headed. */
const rowKey = (name: string): string => name.replace(/^….*$/, "").trim();

const catalogValue = (catalog: unknown, dotted: string): unknown => {
  let node: unknown = catalog;
  const parts = dotted.split(".");
  const head = parts[0] === "kit" ? parts : ["kit", ...parts];
  for (const part of head) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return node;
};

const CATALOGS = [
  ["en", EN_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
] as const;

const stateWith = (overrides: PlaygroundState): PlaygroundState => ({
  ...(Object.fromEntries(
    METRIC_BAR_CONFIG.fields
      .filter((field) => !field.when || field.when(overrides))
      .map((field) => [field.id, field.default]),
  ) as PlaygroundState),
  ...overrides,
});

const codeOf = (overrides: PlaygroundState): string => {
  const state = stateWith(overrides);
  return metricBarCode({
    state,
    data: {},
    h: createEmitter(METRIC_BAR_CONFIG, state),
  });
};

/* ------------------------------------------------- the tables against source */

describe("the props tables are the two files", { timeout: 30000 }, () => {
  it("names only props MetricBar itself declares", () => {
    for (const prop of OWN_PROPS) {
      // `className` is inherited from the div attributes `ProgressProps`
      // extends, so it is declared on the other side of the wrapper.
      const pattern = new RegExp(`\\b${prop.name}\\s*[?:]`);
      const declared = pattern.test(metricBarFile) || pattern.test(progressFile);
      expect(declared, `neither file declares ${prop.name}`).toBe(true);
    }
    for (const name of ["label", "value", "percentage", "color", "tone", "size"]) {
      expect(OWN_PROPS.some((row) => row.name === name)).toBe(true);
    }
  });

  it("names only props Progress really has, for the pass-through rows", () => {
    for (const prop of PASSTHROUGH) {
      const key = rowKey(prop.name);
      if (key.length === 0) continue;
      const declared = new RegExp(`\\b${key}\\s*[?:]`).test(progressFile);
      expect(declared, `Progress.tsx has no ${key}`).toBe(true);
    }
  });

  it("says away exactly the names the Omit<> takes, and nothing else", () => {
    const start = metricBarFile.indexOf("extends Omit<");
    expect(start).toBeGreaterThan(-1);
    const end = metricBarFile.indexOf("> {", start);
    expect(end).toBeGreaterThan(start);
    const block = metricBarFile.slice(start, end);
    const omitted = Array.from(block.matchAll(/"([^"]+)"/g)).map((match) => match[1]);
    expect(omitted.sort()).toEqual(
      [
        "children",
        "color",
        "formatValue",
        "label",
        "showValue",
        "value",
      ].sort(),
    );
    // The two re-declared props are documented as the component's own, not lost.
    const taken = TAKEN_AWAY.map((row) => rowKey(row.name).split(" ")[0]);
    expect(taken).toEqual(expect.arrayContaining(["showValue", "formatValue", "value", "children"]));
    for (const name of taken) {
      expect(omitted, `${name} is not actually omitted`).toContain(name);
    }
  });

  it("prints a default only where the source has one", () => {
    for (const prop of [...OWN_PROPS, ...PASSTHROUGH]) {
      if (!prop.default) continue;
      const key = rowKey(prop.name);
      const literal = prop.default.replace(/&quot;/g, '"').replace(/^"|"$/g, "");
      if (key === "…every other div attribute") continue;
      const inDefaults =
        new RegExp(`${key}\\s*=\\s*["']?${literal}\\b`).test(progressFile) ||
        new RegExp(`@default\\s+["']?${literal}\\b`).test(progressFile) ||
        new RegExp(`${key}\\s*\\?\\?\\s*["']?${literal}\\b`).test(progressFile) ||
        new RegExp(`${key}\\s*=\\s*["']?${literal}\\b`).test(metricBarFile);
      expect(inDefaults, `${key}=${literal} is not a default in the source`).toBe(true);
    }
  });

  it("keeps every row honest about its length", () => {
    for (const prop of TABLE_ROWS) {
      expect(prop.name.length).toBeGreaterThan(0);
      expect(String(prop.description).length, `${prop.name} is too thin`).toBeGreaterThan(25);
    }
    expect(BAR_TABLES).toHaveLength(BAR_TABLE_TITLES.length);
  });

  it("does not document a prop that only one of the two files has", () => {
    // `indeterminate` belongs to Progress; the page must not claim it as MetricBar's.
    expect(OWN_PROPS.some((row) => row.name === "indeterminate")).toBe(false);
    expect(PASSTHROUGH.some((row) => rowKey(row.name) === "indeterminate")).toBe(true);
    expect(PASSTHROUGH.some((row) => rowKey(row.name) === "motionSpeed")).toBe(true);
  });
});

/* ---------------------------------------------------------- the code excerpts */

describe("the excerpts are verbatim", { timeout: 30000 }, () => {
  const groups: readonly [string, readonly string[], string][] = [
    ["name", NAME_EXCERPTS, metricBarFile + progressFile],
    ["reading", READING_EXCERPTS, progressFile],
    ["aria", ARIA_EXCERPTS, progressFile],
    ["size", SIZE_EXCERPTS, progressFile],
    ["motion", MOTION_EXCERPTS, progressFile + stylesFile],
    ["colour", COLOUR_EXCERPTS, metricBarFile + progressFile],
    ["headerless", HEADLESS_EXCERPTS, progressFile],
    ["catalog", CATALOG_EXCERPTS, metricBarFile + progressFile],
  ];

  for (const [name, excerpt, source] of groups) {
    it(`quotes the ${name} lines as the file has them`, () => {
      for (const line of excerpt) {
        const body = line.replace(/^\/\/ [^\n]*\n/, "");
        for (const raw of body.split("\n")) {
          const trimmed = raw.trim();
          if (trimmed.length === 0) continue;
          if (trimmed.startsWith("//")) continue;
          expect(source.includes(raw), `${name}: ${raw} is not in the source`).toBe(true);
        }
      }
    });
  }

  it("quotes the reduced-motion block that switches the bar off", () => {
    expect(stylesFile).toContain("  .progress-shimmer,");
    expect(stylesFile).toContain("  .progress-indeterminate,");
    expect(stylesFile).toContain("    animation: none !important;");
    // And it does not name Tailwind's pulse, which is why the page warns about it.
    expect(stylesFile).not.toContain("  .animate-pulse,");
  });
});

/* ------------------------------------------------------------- the code view */

describe("what the Code view prints", { timeout: 30000 }, () => {
  it("imports the component and prints one element", () => {
    const code = codeOf({});
    expect(code).toContain('import { MetricBar } from "@cjlapao/ui-kit";');
    expect(code).toContain("<MetricBar");
    expect(code).toContain("export default function Demo()");
    expect(code).toContain('label="Disk usage"');
    expect(code).toContain("percentage={62}");
  });

  it("leaves the untouched knobs out of the snippet", () => {
    const code = codeOf({});
    expect(code).not.toContain("size=");
    expect(code).not.toContain("corner=");
    expect(code).not.toContain("motion=");
    expect(code).not.toContain("showShimmer=");
    expect(code).not.toContain("min=");
    expect(code).not.toContain("max=");
    expect(code).not.toContain("barClassName=");
  });

  it("prints each knob as the line the stage is actually showing", () => {
    expect(codeOf({ size: "lg" })).toContain('size="lg"');
    expect(codeOf({ corner: "none" })).toContain('corner="none"');
    expect(codeOf({ indeterminate: true })).toContain("indeterminate");
    expect(codeOf({ min: 40, max: 80 })).toContain("min={40}");
    expect(codeOf({ min: 40, max: 80 })).toContain("max={80}");
    expect(codeOf({ motion: "stripes" })).toContain('motion="stripes"');
    expect(codeOf({ legacyShimmer: "off" })).toContain("showShimmer={false}");
    expect(codeOf({ tintVia: "color", tint: "sky" })).toContain('color="sky"');
    expect(codeOf({ tintVia: "tone", tint: "emerald" })).toContain('tone="emerald"');
    expect(codeOf({ tintVia: "neither" })).not.toContain("tone=");
    expect(codeOf({ tintVia: "neither" })).not.toContain("color=");
    expect(codeOf({ barClassName: "shadow-lg" })).toContain('barClassName="shadow-lg"');
    expect(codeOf({ wrapperClassName: "mx-auto" })).toContain('className="mx-auto"');
  });

  it("prints the reading the mode says, including no reading at all", () => {
    expect(codeOf({ readingMode: "derived" })).toContain('value="12 / 20 GB"');
    expect(codeOf({ readingMode: "free", reading: "4 runs" })).toContain('value="4 runs"');
    expect(codeOf({ readingMode: "none" })).not.toContain("value=");
    // The derived reading follows the fill, so the two cannot drift apart.
    expect(codeOf({ readingMode: "derived", percentage: 40 })).toContain('value="8 / 20 GB"');
  });

  it("prints label={undefined} rather than dropping a required prop", () => {
    const code = codeOf({ captionOn: false });
    expect(code).toContain("label={undefined}");
    expect(code).not.toContain('label="Disk usage"');
  });

  it("never prints a control the reader cannot see", () => {
    const hidden = codeOf({ motion: "none" });
    expect(hidden).not.toContain("motionSpeed=");
    expect(hidden).not.toContain("motionDirection=");
    const untinted = codeOf({ tintVia: "neither", tint: "sky" });
    expect(untinted).not.toContain("sky");
  });

  it("keeps the hint saying something true about the shape on screen", () => {
    expect(hintFor({ indeterminate: true } as PlaygroundState)).toContain("no aria-valuenow");
    expect(hintFor({ captionOn: false } as PlaygroundState)).toContain("no header row");
    expect(hintFor({ readingMode: "none" } as PlaygroundState)).toContain("aria-valuetext");
    expect(hintFor({ tintVia: "neither" } as PlaygroundState)).toContain("tone answers first");
    expect(hintFor({ motion: "none" } as PlaygroundState)).toContain("showShimmer");
    // A pulse animates without a custom property to pace it, which is the one
    // shape left for the closing line about the report.
    expect(hintFor({ motion: "pulse" } as PlaygroundState)).toContain("rendered document");
  });
});

/* ---------------------------------------------------------------- honesty */

describe("what the page is allowed to claim", { timeout: 30000 }, () => {
  it("keeps source citations out of every reader-facing string", () => {
    const readerFacing: string[] = [];
    for (const group of GROUPS) readerFacing.push(group.title);
    for (const field of FIELDS) {
      readerFacing.push(field.label);
      if (field.kind === "choice") {
        readerFacing.push(...field.options.map((option) => option.label));
      }
      const placeholder = (field as { placeholder?: string }).placeholder;
      if (placeholder) readerFacing.push(placeholder);
    }
    for (const label of Object.values(FACT_LABELS)) readerFacing.push(label);
    for (const row of factRowsOf(EMPTY_FACTS, "blue")) readerFacing.push(row.label, row.read);
    readerFacing.push(STAGE_CAPTION, STAGE_HINT, APP_COPY.label, APP_COPY.freeForm);
    for (const text of readerFacing) {
      expect(hasCitation(text), text).toBe(false);
    }
    for (const name of EXAMPLES) {
      const code = read(`./examples/${name}.tsx`);
      for (const line of code.split("\n")) {
        expect(hasCitation(line), `${name}: ${line}`).toBe(false);
      }
    }
  });

  it("prints no keyboard binding the source does not compare", () => {
    expect(metricBarFile).not.toMatch(/event\.key\s*===/);
    expect(progressFile).not.toMatch(/event\.key\s*===/);
    expect(metricBarFile).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
    expect(progressFile).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
    expect(progressFile).not.toMatch(/tabIndex/);
    // So the only honest table is one row long, and it says nothing happens.
    expect(BAR_KEYS).toHaveLength(1);
    expect(BAR_KEYS[0]?.keys).toEqual(["Tab"]);
    expect(BAR_KEYLESS.length).toBeGreaterThan(2);
    for (const binding of [...BAR_KEYS, ...BAR_KEYLESS]) {
      expect(binding.keys.length).toBeGreaterThan(0);
      expect(String(binding.action).length).toBeGreaterThan(25);
    }
  });

  it("asks the dictionary for nothing, in either file", () => {
    for (const file of [metricBarFile, progressFile]) {
      expect(file).not.toMatch(/useKitT|translateKit|messageCatalog|from "\.\.\/i18n/);
    }
    for (const [name, catalog] of CATALOGS) {
      expect(catalogValue(catalog, "metricBar"), `kit.metricBar in ${name}`).toBeUndefined();
      expect(catalogValue(catalog, "progress"), `kit.progress in ${name}`).toBeUndefined();
    }
  });

  it("says English about the two strings the source still prints in English", () => {
    for (const entry of ENGLISH_ONLY) {
      expect(progressFile).toContain(entry.text);
      expect(entry.owner).toBe("Progress.tsx");
    }
    expect(BAR_COPY.indeterminate).toBe("…");
    expect(BAR_COPY.percentSuffix).toBe("%");
    for (const literal of NEVER_TRANSLATED) {
      expect(progressFile).toContain(literal);
    }
    // Nothing on this page asks the catalog for a translation of either.
    expect(pageCode).toContain("kit.metricBar");
    // The fixture quotes the absence as prose; it must not reach for the hook.
    expect(fixtureCode).not.toMatch(/useKitT\(/);
  });

  it("says which props are MetricBar's and which are Progress's", () => {
    expect(pageCode).toContain("ProgressProps");
    expect(pageCode).toContain("six");
    expect(schemaCode).toContain("...rest");
  });
});

/* -------------------------------------------------------------- the examples */

describe("the examples the page shows", { timeout: 30000 }, () => {
  it("mounts one card per example the folder has, with its source beside it", () => {
    for (const name of EXAMPLES) {
      expect(pageCode).toContain(`./examples/${name}`);
      expect(pageCode).toContain(`./examples/${name}.tsx?raw`);
      expect(pageCode).toContain(`filename="${name}.tsx"`);
      const code = exampleCode(name);
      expect(code).toContain(`<MetricBar`);
    }
  });

  it("uses only props the two files actually have", () => {
    const allowed = new Set([
      ...OWN_PROPS.map((row) => row.name),
      ...PASSTHROUGH.map((row) => rowKey(row.name)),
      "key",
    ]);
    for (const name of EXAMPLES) {
      const code = exampleCode(name);
      for (const match of code.matchAll(/<MetricBar\b([\s\S]*?)(\/>|>)/g)) {
        for (const prop of match[1].matchAll(/([a-zA-Z]+)=/g)) {
          expect(allowed.has(prop[1]), `${name} passes ${prop[1]}`).toBe(true);
        }
      }
    }
  });

  it("keeps the frame the page opened with, engine and all", () => {
    expect(stageCode).toContain("max-w-md");
    // The frame's copy lives in the fixture, which the stage and the tests share.
    expect(fixtureCode).toContain(APP_COPY.label);
    expect(schemaCode).toContain("APP_COPY.label");
    expect(stageCode).toContain("usePlayground(METRIC_BAR_CONFIG)");
    expect(stageCode).toContain("<Playground");
    expect(pageCode).toContain("<MetricBarPlayground />");
    expect(pageCode).not.toContain("PlaygroundPanel");
  });
});
