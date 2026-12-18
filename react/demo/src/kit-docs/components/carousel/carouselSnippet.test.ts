/**
 * Guards for the Carousel playground's Code view, and for every claim this page
 * makes about the component.
 *
 * Three sources of truth, none of them memory: what `carouselCode` really prints,
 * what `CarouselProps` really declares in `react/src/components/Carousel.tsx`, and
 * what that file really does. The last one is where the findings are: autoplay
 * quietly switches circular on, but only once there are more slides than the
 * viewport holds; one `setPaused` write makes the first manual navigation end
 * autoplay for good; `aria-live` is off unless autoplay runs; the clones are
 * `aria-hidden` and nothing more; the whole keyboard is one handler on the
 * indicator list, which the empty branch still renders — empty; and four of the
 * sentences the component says are literals in a file that never asks the
 * dictionary, while the catalogs already hold all four for somebody else.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PropDoc } from "../../shared/A11ySections";
import type {
  PlaygroundField,
  PlaygroundOption,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  CAROUSEL_CONFIG,
  CAROUSEL_FIELDS,
  carouselCode,
  hintFor,
} from "./carouselPlayground";
import {
  CAROUSEL_CHROME_PROPS,
  CAROUSEL_CONTENT_PROPS,
  CAROUSEL_COPY,
  CAROUSEL_KEYLESS,
  CAROUSEL_KEYS,
  CAROUSEL_PAGING_PROPS,
  CAROUSEL_STATE_PROPS,
  CATALOG_EXCERPTS,
  CHROME_CAPTION,
  CHROME_NEXT,
  CHROME_PREV,
  CHROME_RESET,
  CHROME_SWIPE,
  EMPTY_MESSAGE_DEFAULT,
  ERROR_MESSAGE,
  ERROR_STATE_TEXT,
  ERROR_SUBTITLE_LITERAL,
  ERROR_TITLE_LITERAL,
  HEADLINE,
  LIST_CAPTION,
  LOADING_STATE_TEXT,
  LITERALS_CODE,
  LITERALS_EXCERPTS,
  NEXT_LABEL_DEFAULT,
  PREV_LABEL_DEFAULT,
  REGION_LABEL_DEFAULT,
  SLIDES,
  SLIDES_LIST_LABEL,
  STAGE_HINT,
  STRIP_CAPTION,
  SUBHEAD,
  THEME_EXCERPTS,
} from "./carouselFixture";

import autoplayCode from "./examples/Autoplay.tsx?raw";
import basicCode from "./examples/Basic.tsx?raw";
import circularCode from "./examples/Circular.tsx?raw";
import controlledExampleCode from "./examples/Controlled.tsx?raw";
import customCode from "./examples/Custom.tsx?raw";
import multipleVisibleCode from "./examples/MultipleVisible.tsx?raw";
import responsiveCode from "./examples/Responsive.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import verticalCode from "./examples/Vertical.tsx?raw";
import pageCode from "./CarouselPage.tsx?raw";
import stageCode from "./CarouselPlayground.tsx?raw";
import fixtureCode from "./carouselFixture.tsx?raw";
import schemaCode from "./carouselPlayground.ts?raw";

/* ------------------------------------------------------------------ harness */

/** The options a field offers, whatever kind it turned out to be. */
const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of CAROUSEL_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return carouselCode({ state, data: {}, h: createEmitter(CAROUSEL_CONFIG, state) });
};

/** The element itself, from `<Carousel` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<Carousel[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no carousel");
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
    if (depth === 0 && code.startsWith(">", index)) return code.slice(match.index, index + 1);
  }
  throw new Error("the printed carousel never closes");
};

/** The attribute names a printed tag carries: braces emptied, strings emptied, and
 *  the element's own name dropped — a component is not a prop. */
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
  while ((found = pattern.exec(flat.slice(flat.search(/\s/)))) !== null) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] =>
  attrNames(tagOf(changes));

/** Every printed carousel in a file, brace- and quote-aware, so a child's `/>` can
 *  never end a tag early. */
const tagsIn = (code: string): string[] => {
  const found: string[] = [];
  const opener = /<Carousel[\s/]/g;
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

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const kit = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return kit
    ? kit[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
};

/** Code with comments gone and every string literal emptied, so copy never reads as
 *  an identifier and an apostrophe in a sentence never opens a string. */
const stripped = (code: string): string =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^[ \t]*\/\/.*$/gm, " ")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/`(?:[^`\\]|\\.)*`/g, "``");

/** Whitespace is layout here, not content: what matters is the sequence of words. */
const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The keys one exported interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const start = source.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm)].map((m) => m[1]);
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

const catalog = (value: unknown, path: string[]): string => {
  let node = value as Record<string, unknown>;
  for (const key of path) {
    node = node[key] as Record<string, unknown>;
    if (!node) throw new Error(`no ${path.join(".")} in this catalog`);
  }
  return node as unknown as string;
};

const CATALOGS: [string, unknown][] = [
  ["en", EN_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { slides: 0 },
  { slides: 3 },
  { renderItem: false },
  { header: false },
  { footer: true },
  { numVisible: "2" },
  { numVisible: "4", numScroll: "3" },
  { circular: true },
  { autoplay: "1000" },
  { autoplay: "3000", numVisible: "4", slides: 4 },
  { page: "0" },
  { page: "2" },
  { report: true },
  { page: "1", report: true },
  { defaultPage: "1" },
  { orientation: "vertical" },
  { orientation: "vertical", viewportHeight: "420px" },
  { viewportHeight: "10rem" },
  { gap: 24 },
  { color: "emerald" },
  { showNavigators: false },
  { showIndicators: false },
  { showNavigators: false, showIndicators: false },
  { ariaLabel: "Release tour" },
  { prevLabel: "Zurück", nextLabel: "Weiter" },
  { branch: "loading" },
  { branch: "loading", loadingState: true },
  { branch: "error-string" },
  { branch: "error-node" },
  { branch: "error-node", errorState: true },
  { branch: "empty", emptyMessage: "Keine Einträge." },
  {
    slides: 5,
    numVisible: "2",
    numScroll: "2",
    circular: true,
    autoplay: "2000",
    page: "1",
    orientation: "vertical",
    color: "amber",
    gap: 16,
    footer: true,
    branch: "loading",
  },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/Carousel.tsx");
const theme = (): string => read("../../../../../../common/theme/Theme.ts");
const enCatalog = (): string => read("../../../../../../common/i18n/builtIn/en.ts");
const pagedPanel = (): string => read("../../../../../../react/src/components/PagedPanel.tsx");
const splitView = (): string => read("../../../../../../react/src/components/SplitView.tsx");

const EXAMPLES: [string, string][] = [
  ["Basic.tsx", basicCode],
  ["MultipleVisible.tsx", multipleVisibleCode],
  ["Circular.tsx", circularCode],
  ["Controlled.tsx", controlledExampleCode],
  ["Vertical.tsx", verticalCode],
  ["Autoplay.tsx", autoplayCode],
  ["Responsive.tsx", responsiveCode],
  ["Custom.tsx", customCode],
  ["States.tsx", statesCode],
];

/** Every comment in a file, so a line reference hiding in prose is caught. */
const commentsOf = (code: string): string[] =>
  [...code.matchAll(/\/\*[\s\S]*?\*\//g), ...code.matchAll(/\/\/([^\n]*)/g)].map((m) =>
    squash(m[1] ?? m[0]),
  );

/* ------------------------------------------------------ the snippet compiles */

describe("what the snippet prints compiles", { timeout: 30000 }, () => {
  it("transpiles every setting of the knobs without a single diagnostic", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          strict: true,
        },
      });
      expect((result.diagnostics ?? []).map((one) => one.code), `for ${JSON.stringify(settings)}`).toEqual(
        [],
      );
    }
  });

  it("transpiles every example file on the page", () => {
    for (const [name, code] of EXAMPLES) {
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          strict: true,
        },
      });
      expect((result.diagnostics ?? []).map((one) => one.code), name).toEqual([]);
    }
  });

  it("prints one import line, and only the component the demo uses", () => {
    expect(kitImports()).toEqual(["Carousel"]);
    expect(kitImports({ branch: "empty" })).toEqual(["Carousel"]);
  });

  it("pulls useState in only when the printed component really needs it", () => {
    expect(snippet()).not.toContain('from "react"');
    expect(snippet({ page: "1" })).toContain('import { useState } from "react";');
    expect(snippet({ report: true })).toContain('import { useState } from "react";');
    expect(snippet({ page: "1", report: true })).not.toContain("useReact");
    const controlled = snippet({ page: "1", report: true });
    expect(controlled.match(/import \{ useState \} from "react";/g)).toHaveLength(1);
  });

  it("declares the slides it draws, and none at all for the empty branch", () => {
    expect(snippet()).toContain(SLIDES[0].title);
    expect(snippet()).toContain(SLIDES[SLIDES.length - 1].title);
    expect(snippet({ slides: 3 })).toContain(SLIDES[2].title);
    expect(snippet({ slides: 3 })).not.toContain(SLIDES[3].title);
    expect(snippet({ slides: 0 })).toContain("const NOTES = [];");
    expect(snippet({ branch: "empty" })).toContain("const NOTES = [];");
    expect(snippet({ branch: "empty" })).not.toContain(SLIDES[0].title);
  });

  it("says out loud what the two surviving pieces of chrome are", () => {
    const printed = snippet();
    expect(printed).toContain("header={<p");
    expect(printed).toContain(LIST_CAPTION);
    expect(snippet({ header: false })).not.toContain("header=");
    expect(snippet()).not.toContain("footer=");
    expect(snippet({ footer: true })).toContain("footer={<p");
  });
});

/* ------------------------------------------------ only props that really exist */

describe("the printed attributes are the ones the component declares", () => {
  const declared = () => declaredKeys(component(), "CarouselProps");

  it("prints nothing the interface has never heard of", () => {
    const allowed = new Set([...declared(), "className"]);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(allowed.has(name), `${name} for ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("declares exactly the twenty-seven props the tables and the prose describe", () => {
    expect(declared()).toEqual([
      "items",
      "renderItem",
      "page",
      "defaultPage",
      "onPageChange",
      "numVisible",
      "numScroll",
      "responsiveOptions",
      "orientation",
      "viewportHeight",
      "circular",
      "autoplayInterval",
      "showNavigators",
      "showIndicators",
      "color",
      "gap",
      "header",
      "footer",
      "ariaLabel",
      "prevLabel",
      "nextLabel",
      "loading",
      "loadingState",
      "error",
      "errorState",
      "emptyMessage",
      "emptyState",
    ]);
  });

  it("names the required one in every print, since it has no default", () => {
    for (const settings of MATRIX) {
      expect(attributesOf(settings), JSON.stringify(settings)).toContain("items");
    }
    expect(snippet()).toContain("items={NOTES}");
  });

  it("never prints the name of a knob the component does not own", () => {
    for (const settings of MATRIX) {
      for (const name of ["slides", "branch", "autoplay", "report", "renderItemOff"]) {
        expect(attributesOf(settings), `${name} in ${JSON.stringify(settings)}`).not.toContain(name);
      }
    }
  });

  it("never repeats an attribute, whatever the settings", () => {
    for (const settings of MATRIX) {
      const names = attributesOf(settings);
      expect(names, JSON.stringify(settings)).toHaveLength(new Set(names).size);
    }
  });

  it("says nothing the reader did not ask for, and never prints an empty expression", () => {
    for (const settings of MATRIX) {
      const printed = tagOf(settings);
      expect(printed, JSON.stringify(settings)).not.toMatch(/=\{\}/);
      expect(printed, JSON.stringify(settings)).not.toContain("undefined");
      expect(printed, JSON.stringify(settings)).not.toContain("null");
    }
  });
});

/* ------------------------------------------------------ what each knob prints */

describe("each knob prints what it promises", () => {
  it("keeps every prop the component already defaults out of the print", () => {
    const printed = tagOf();
    for (
      const name of [
        "numVisible",
        "numScroll",
        "circular",
        "autoplayInterval",
        "orientation",
        "viewportHeight",
        "gap",
        "color",
        "showNavigators",
        "showIndicators",
        "ariaLabel",
        "prevLabel",
        "nextLabel",
        "loading",
        "error",
        "errorState",
        "loadingState",
        "emptyMessage",
        "page",
        "defaultPage",
        "onPageChange",
      ]
    ) {
      expect(printed, name).not.toContain(`${name}=`);
    }
    expect(printed).not.toMatch(/\bcircular\b/);
  });

  it("draws through renderItem only while the knob holds it", () => {
    expect(snippet()).toContain("renderItem={(note) => (");
    expect(snippet()).toContain("<figure");
    expect(snippet({ renderItem: false })).not.toContain("renderItem");
  });

  it("prints the page maths only when it leaves the component's own defaults", () => {
    expect(snippet({ numVisible: "3" })).toContain("numVisible={3}");
    expect(snippet({ numScroll: "2" })).toContain("numScroll={2}");
    expect(snippet()).not.toContain("numScroll");
  });

  it("prints circular as one word, the way the prop reads", () => {
    expect(snippet({ circular: true })).toMatch(/\bcircular\b/);
    expect(snippet({ circular: false })).not.toMatch(/\bcircular\b/);
  });

  it("prints an interval in milliseconds, and nothing for off", () => {
    expect(snippet({ autoplay: "2000" })).toContain("autoplayInterval={2000}");
    expect(snippet()).not.toContain("autoplayInterval");
  });

  it("prints the vertical partner only with the orientation that reads it", () => {
    // Read from the printed tag: the demo's own release notes talk about
    // orientations and heights in prose, which is not the same as printing them.
    expect(tagOf({ orientation: "vertical" })).toContain('orientation="vertical"');
    expect(tagOf()).not.toContain("orientation=");
    expect(tagOf({ viewportHeight: "420px" })).not.toContain("viewportHeight=");
    expect(tagOf({ orientation: "vertical", viewportHeight: "420px" })).toContain(
      'viewportHeight="420px"',
    );
  });

  it("prints the gap, the colour and the two chrome switches when they move", () => {
    expect(snippet({ gap: 24 })).toContain("gap={24}");
    expect(snippet()).not.toContain("gap=");
    expect(snippet({ color: "emerald" })).toContain('color="emerald"');
    expect(snippet()).not.toContain("color=");
    expect(snippet({ showNavigators: false })).toContain("showNavigators={false}");
    expect(snippet({ showIndicators: false })).toContain("showIndicators={false}");
  });

  it("prints the three names an app is allowed to choose, and not the ones it is not", () => {
    expect(snippet({ ariaLabel: "Release tour" })).toContain('ariaLabel="Release tour"');
    expect(snippet({ prevLabel: "Zurück", nextLabel: "Weiter" })).toContain('prevLabel="Zurück"');
    expect(snippet({ prevLabel: "Zurück", nextLabel: "Weiter" })).toContain('nextLabel="Weiter"');
    expect(snippet({ showNavigators: false })).not.toContain("prevLabel");
    expect(snippet({ showNavigators: false })).not.toContain("nextLabel");
    /* The dot labels and the slide labels have no prop in front of them at all. */
    expect(snippet()).not.toContain("aria-label");
  });

  it("hands over the page as the pair the component needs", () => {
    for (const held of ["0", "1", "2"]) {
      const printed = snippet({ page: held });
      expect(printed, held).toContain("page={page}");
      expect(printed, held).toContain("onPageChange={(next) => setPage(next)}");
      expect(printed, held).toContain("const [page, setPage] = useState(0);");
    }
    expect(snippet()).not.toContain("page={");
    expect(snippet()).not.toContain("onPageChange");
  });

  it("keeps a start page out of a carousel the app owns", () => {
    expect(snippet({ defaultPage: "2" })).toContain("defaultPage={2}");
    expect(snippet()).not.toContain("defaultPage");
    expect(snippet({ page: "1", defaultPage: "2" })).not.toContain("defaultPage");
  });

  it("logs a page change without printing a second handler", () => {
    expect(snippet({ report: true })).toContain("onPageChange={(next) => setSeen(next)}");
    expect(snippet({ report: true })).toContain("const [seen, setSeen] = useState(0);");
    expect(snippet({ page: "1", report: true }).match(/onPageChange=/g)).toHaveLength(1);
  });

  it("reaches the loading branch through the word and the node the component reads", () => {
    const loading = snippet({ branch: "loading" });
    expect(loading).toMatch(/\n\s+loading\b/);
    expect(loading).not.toContain("error=");
    expect(loading).not.toContain("loadingState");
    expect(snippet({ branch: "loading", loadingState: true })).toContain("loadingState={<p");
    expect(snippet({ branch: "loading", loadingState: true })).toContain(LOADING_STATE_TEXT);
  });

  it("prints an error twice, because the component reads it twice", () => {
    expect(snippet({ branch: "error-string" })).toContain(`error=${JSON.stringify(ERROR_MESSAGE)}`);
    const node = snippet({ branch: "error-node" });
    expect(node).toContain(`error={<p>${ERROR_MESSAGE}</p>}`);
    expect(node).not.toContain(`error="${ERROR_MESSAGE}"`);
    expect(snippet()).not.toContain("error=");
    expect(snippet({ branch: "error-string", errorState: true })).toContain("errorState={<p");
    expect(snippet({ branch: "error-node", errorState: true })).toContain(ERROR_STATE_TEXT);
  });

  it("translates the one branch that will listen, and only there", () => {
    expect(snippet({ branch: "empty", emptyMessage: "Keine Einträge." })).toContain(
      'emptyMessage="Keine Einträge."',
    );
    expect(snippet({ branch: "empty" })).not.toContain("emptyMessage");
    expect(snippet({ emptyMessage: "Keine Einträge." })).not.toContain("emptyMessage");
  });

  it("says what the hint really describes, and proves it against the file", () => {
    const source = component();
    expect(hintFor(seeds({ branch: "loading" }))).toContain("aria-busy");
    expect(source).toContain("aria-busy={loading || undefined}");
    expect(hintFor(seeds({ branch: "error-node" }))).toContain("never reaches the screen");
    expect(source).toContain('typeof error === "string"');
    expect(hintFor(seeds({ branch: "empty" }))).toContain("no dot");
    expect(source).toContain("onKeyDown={onIndicatorKeyDown}");
    expect(hintFor(seeds({ numVisible: "4", slides: 2 }))).toContain("no pages at all");
    expect(hintFor(seeds({ autoplay: "1000" }))).toContain("clones per end");
    expect(hintFor(seeds({ autoplay: "1000", numVisible: "4", slides: 4 }))).not.toContain(
      "clones per end",
    );
    expect(hintFor(seeds({ autoplay: "1000", numVisible: "4", slides: 4 }))).toContain(
      "polite live region",
    );
    expect(hintFor(seeds({ page: "1" }))).toContain("if (!isControlled)");
    expect(source).toContain("if (!isControlled) {");
    expect(hintFor(seeds({ showIndicators: false, showNavigators: false }))).toContain(
      "by keyboard",
    );
    expect(hintFor(seeds())).toContain("roving tab stop");
  });

  it("keeps the hint free of line references, whatever the settings", () => {
    for (const settings of MATRIX) {
      expect(hasCitation(hintFor(seeds(settings))), JSON.stringify(settings)).toBe(false);
    }
  });
});

/* ------------------------------------------------- the examples tell the truth */

describe("the examples use the component the way it is declared", () => {
  it("touches no prop that does not exist", () => {
    // `key` is JSX bookkeeping rather than a prop, and `className` comes in through the
    // rest spread, so neither has to appear in the interface.
    const allowed = new Set([...declaredKeys(component(), "CarouselProps"), "className", "key"]);
    for (const [name, code] of EXAMPLES) {
      for (const tag of tagsIn(code)) {
        for (const attribute of attrNames(tag)) {
          expect(allowed.has(attribute), `${attribute} in ${name}`).toBe(true);
        }
      }
    }
  });

  it("has one carousel in every example, so none of them is decoration", () => {
    for (const [name, code] of EXAMPLES) {
      expect(tagsIn(code), name).toHaveLength(1);
    }
  });

  it("imports what it uses from the kit, and no React default", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).not.toContain('import React from "react"');
    }
  });

  it("shows the controlled pair together, which is the only way to use them", () => {
    const [, controlled] = EXAMPLES.find(([name]) => name === "Controlled.tsx") ?? [];
    expect(controlled).toBeDefined();
    const tag = tagsIn(controlled ?? "")[0] ?? "";
    expect(tag).toContain("page={page}");
    expect(tag).toContain("onPageChange=");
  });

  it("shows the wrap through the word the component reads", () => {
    const [, circular] = EXAMPLES.find(([name]) => name === "Circular.tsx") ?? [];
    expect(circular).toBeDefined();
    const tag = tagsIn(circular ?? "")[0] ?? "";
    expect(tag).toMatch(/\bcircular\b/);
    expect(component()).toContain("const isCircular = (circular || autoplayInterval > 0)");
  });

  it("shows the responsive list ascending, which is how the component matches it", () => {
    const [, responsive] = EXAMPLES.find(([name]) => name === "Responsive.tsx") ?? [];
    expect(responsive).toBeDefined();
    expect(responsive).toContain("responsiveOptions={[");
    const breakpoints = [...(responsive ?? "").matchAll(/breakpoint: (\d+)/g)].map((m) =>
      Number(m[1]),
    );
    expect(breakpoints.length).toBeGreaterThan(1);
    expect(breakpoints).toEqual([...breakpoints].sort((a, b) => a - b));
    expect(component()).toContain("sort((a, b) => a.breakpoint - b.breakpoint)");
  });

  it("uses the vertical pair together, since the height is read only there", () => {
    const [, vertical] = EXAMPLES.find(([name]) => name === "Vertical.tsx") ?? [];
    expect(vertical).toBeDefined();
    const tag = tagsIn(vertical ?? "")[0] ?? "";
    expect(tag).toContain('orientation="vertical"');
    expect(tag).toContain("viewportHeight=");
  });

  it("names the states it claims to show", () => {
    const [, states] = EXAMPLES.find(([name]) => name === "States.tsx") ?? [];
    expect(states).toBeDefined();
    const tag = tagsIn(states ?? "")[0] ?? "";
    expect(tag).toContain("loading=");
    expect(tag).toContain("error=");
    expect(tag).toContain("emptyMessage=");
  });
});

/* --------------------------------------------------------- the API, row by row */

describe("the props tables are the API", () => {
  const tables: [string, PropDoc[]][] = [
    ["Content", CAROUSEL_CONTENT_PROPS],
    ["Paging", CAROUSEL_PAGING_PROPS],
    ["Chrome", CAROUSEL_CHROME_PROPS],
    ["States", CAROUSEL_STATE_PROPS],
  ];

  it("covers every declared prop exactly once, items included", () => {
    const named = tables.flatMap(([, rows]) => rows.map((row) => row.name));
    expect(named).toHaveLength(new Set(named).size);
    expect(named.sort()).toEqual([...declaredKeys(component(), "CarouselProps")].sort());
    expect(named).toContain("items");
  });

  it("describes each one in words, not in a shrug", () => {
    for (const [title, rows] of tables) {
      for (const row of rows) {
        expect(row.type.length, `${title} ${row.name}`).toBeGreaterThan(0);
        const described = row.description;
        expect(typeof described, `${title} ${row.name}`).toBe("string");
        const words = described as string;
        expect(words.split(/\s+/).length, `${title} ${row.name}`).toBeGreaterThan(7);
        expect(hasCitation(words), `${title} ${row.name}`).toBe(false);
      }
    }
  });

  it("quotes defaults the component really writes", () => {
    const source = component();
    for (const [name, value] of [
      ["numVisible", "1"],
      ["numScroll", "1"],
      ["orientation", '"horizontal"'],
      ["viewportHeight", '"300px"'],
      ["circular", "false"],
      ["autoplayInterval", "0"],
      ["showNavigators", "true"],
      ["showIndicators", "true"],
      ["color", '"blue"'],
      ["gap", "8"],
      ["ariaLabel", '"Carousel"'],
      ["prevLabel", '"Previous page"'],
      ["nextLabel", '"Next page"'],
      ["loading", "false"],
      ["emptyMessage", '"No items to display."'],
    ] as [string, string][]) {
      expect(source, name).toContain(`${name} = ${value},`);
    }
  });

  it("gives a default only to props that really have one", () => {
    const source = component();
    for (const [, rows] of tables) {
      for (const row of rows) {
        /*
         * `defaultPage` is the one prop whose default is not written in the
         * destructure — the component reads it as `(isControlled ? page :
         * defaultPage) ?? 0`, so the zero arrives where it is used rather than
         * where it is declared. That is worth its own assertion, not a skip.
         */
        if (row.name === "defaultPage") {
          expect(source).toContain("(isControlled ? page : defaultPage) ?? 0");
          expect(source).not.toContain("defaultPage = ");
          continue;
        }
        if (row.default === undefined) {
          expect(source, row.name).not.toContain(`${row.name} = `);
          continue;
        }
        expect(source, `${row.name} says ${row.default}`).toContain(`${row.name} = `);
      }
    }
  });
});

/* ------------------------------------------------- the keyboard table is a reading */

describe("the keyboard table reports only what the file installs", () => {
  const rows = () => [...CAROUSEL_KEYS, ...CAROUSEL_KEYLESS];

  it("names no row twice, which is the table's own key", () => {
    const keys = rows().map((row) => row.keys.join("+"));
    expect(keys).toHaveLength(new Set(keys).size);
  });

  it("lists no key the handler does not compare against, nor the browser's own", () => {
    const source = component();
    const compared = [...new Set([...source.matchAll(/key === "([^"]+)"/g)].map((m) => m[1]))];
    expect(compared.sort()).toEqual(
      ["ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp", "End", "Home", "PageDown", "PageUp", "Tab"].sort(),
    );
    const told = new Set(rows().flatMap((row) => row.keys));
    for (const key of compared) {
      const inTable = told.has(key);
      const inProse = rows().some((row) => row.action.includes(key));
      expect(inTable || inProse, key).toBe(true);
    }
    for (const key of ["Enter", "Space"]) {
      expect(told.has(key), key).toBe(true);
      expect(source).not.toContain(`key === "${key}"`);
    }
    expect(source).toContain('type="button"');
  });

  it("promises no key the component does not answer", () => {
    const source = component();
    const named = new Set(CAROUSEL_KEYS.flatMap((row) => row.keys));
    for (const key of ["Escape", " ", "F1", "Backspace"]) {
      expect(source, key).not.toContain(`key === "${key}"`);
      expect(named.has(key), key).toBe(false);
    }
    // PageUp and PageDown are swallowed rather than bound, so they belong in the
    // prose of a row rather than as a row of their own.
    for (const key of ["PageUp", "PageDown"]) {
      expect(named.has(key), key).toBe(false);
      expect(CAROUSEL_KEYS.some((row) => row.action.includes(key)), key).toBe(true);
    }
    expect(CAROUSEL_KEYLESS.length).toBeGreaterThan(0);
  });

  it("installs exactly one key handler, as the table claims", () => {
    // Comments stripped, so the count is of handlers the file really writes.
    expect((stripped(component()).match(/onKeyDown=/g) ?? []).length).toBe(1);
    expect(component()).toContain("onKeyDown={onIndicatorKeyDown}");
    expect(component()).not.toContain("onKeyDown={onNavigatorKeyDown");
  });

  it("says what each key does in more than a word, and cites nothing", () => {
    for (const row of rows()) {
      expect(row.keys.length).toBeGreaterThan(0);
      expect(row.action.split(/\s+/).length).toBeGreaterThan(5);
      expect(hasCitation(row.action)).toBe(false);
    }
  });

  it("keeps the two things the handler does with the keys in the table", () => {
    const source = component();
    expect(source).toContain("if (key === \"Tab\") {");
    expect(source).toContain("setRovingIndex(safePage);");
    expect(source).toContain("dotRefs.current[clamped]?.focus();");
    expect(source).toContain("tabIndex={i === rovingIndex ? 0 : -1}");
    const prose = rows().map((row) => row.action).join(" ");
    expect(prose).toContain("prevented");
    expect(prose).toContain("tab");
  });
});

/* --------------------------------------------------------- the sentences it owns */

describe("the strings the component owns", () => {
  it("are the six this page says it says", () => {
    const source = component();
    expect(CAROUSEL_COPY).toHaveLength(6);
    expect(source).toContain(`aria-label="${SLIDES_LIST_LABEL}"`);
    // The only names an app may hand over are these three; nothing in the
    // interface renames the dot list, the dots or the slide groups.
    expect(
      declaredKeys(component(), "CarouselProps").filter((name) => /label$/i.test(name)),
    ).toEqual(["ariaLabel", "prevLabel", "nextLabel"]);
    expect(source).toContain("aria-label={`Page ${i + 1}`}");
    expect(source).toContain("aria-label={`Slide ${index + 1} of ${len}`}");
    expect(source).toContain('title="Something went wrong"');
    expect(source).toContain('"An unexpected error occurred."');
    expect(source).toContain('emptyMessage = "No items to display.",');
  });

  it("live in a file that never asks the dictionary for anything", () => {
    const source = component();
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain('t("kit.');
  });

  it("are already translated for somebody else", () => {
    for (const [name, value] of CATALOGS) {
      expect(catalog(value, ["kit", "pagedpanel", "previousPage"]), name).toBeTruthy();
      expect(catalog(value, ["kit", "pagedpanel", "nextPage"]), name).toBeTruthy();
      expect(catalog(value, ["kit", "pagedpanel", "error"]), name).toBeTruthy();
      expect(catalog(value, ["kit", "splitview", "errorSubtitle"]), name).toBeTruthy();
    }
    expect(catalog(EN_KIT_CATALOG, ["kit", "pagedpanel", "previousPage"])).toBe(PREV_LABEL_DEFAULT);
    expect(catalog(EN_KIT_CATALOG, ["kit", "pagedpanel", "nextPage"])).toBe(NEXT_LABEL_DEFAULT);
    expect(catalog(EN_KIT_CATALOG, ["kit", "pagedpanel", "error"])).toBe(ERROR_TITLE_LITERAL);
    expect(catalog(EN_KIT_CATALOG, ["kit", "splitview", "errorSubtitle"])).toBe(
      ERROR_SUBTITLE_LITERAL,
    );
    expect(catalog(DE_KIT_CATALOG, ["kit", "pagedpanel", "previousPage"])).not.toBe(
      PREV_LABEL_DEFAULT,
    );
    expect(pagedPanel()).toContain('t("kit.pagedpanel.previousPage")');
    expect(pagedPanel()).toContain('t("kit.pagedpanel.nextPage")');
    expect(splitView()).toContain('t("kit.splitview.errorSubtitle")');
  });

  it("have no namespace of their own to move into", () => {
    for (const [name, value] of CATALOGS) {
      const kit = (value as { kit: Record<string, unknown> }).kit;
      expect(Object.keys(kit).filter((key) => /carousel/i.test(key)), name).toEqual([]);
      const all = catalogValues(value);
      if (name === "en") expect(all, name).toContain(ERROR_TITLE_LITERAL);
      else expect(all, name).not.toContain(ERROR_TITLE_LITERAL);
    }
  });

  it("keep their note honest about who does translate them", () => {
    for (const row of CAROUSEL_COPY) {
      expect(row.text.length).toBeGreaterThan(1);
      expect(row.where.split(/\s+/).length).toBeGreaterThan(2);
      expect(row.note.split(/\s+/).length).toBeGreaterThan(7);
      expect(hasCitation(`${row.where} ${row.note}`)).toBe(false);
    }
    expect(CAROUSEL_COPY.some((row) => row.note.includes("kit.pagedpanel"))).toBe(true);
    expect(CAROUSEL_COPY.some((row) => row.note.includes("kit.splitview"))).toBe(true);
    expect(CAROUSEL_COPY.some((row) => row.note.includes("PagedPanel"))).toBe(true);
    expect(CAROUSEL_COPY.some((row) => row.note.includes("SplitView"))).toBe(true);
  });
});

/* ------------------------------------------------------------ verbatim quotes */

describe("every quoted line is in the file it cites", () => {
  it("quotes the component word for word", () => {
    const source = component();
    for (const line of LITERALS_EXCERPTS) expect(source, line).toContain(line);
  });

  it("quotes the imports and the labels it says the file holds", () => {
    const source = component();
    const catalogSource = enCatalog();
    for (const line of LITERALS_CODE.split("\n")) {
      if (line.startsWith("//") || line.trim() === "") continue;
      // The catalog lines are the page's own shorthand for four catalog entries;
      // the component never spells them out, so they are checked against en.ts.
      if (line.startsWith("kit.")) {
        // The page's shorthand for a catalog entry: the path is its own, so the
        // promise to check is that the sentence really is in en.ts.
        const quoted = /"([^"]+)"/.exec(line);
        expect(quoted, line).not.toBeNull();
        expect(catalogSource, line).toContain(`"${quoted?.[1] ?? ""}"`);
        continue;
      }
      expect(source, line).toContain(line);
    }
    expect(source).toContain('import { ORIENTATIONS, TRUE_COLORS } from "../theme/Theme";');
    expect(source).not.toContain("../i18n/");
  });

  it("quotes the theme for the option lists it borrows", () => {
    const source = theme();
    for (const line of THEME_EXCERPTS) expect(source, line).toContain(line);
  });

  it("quotes the catalogs for the four sentences", () => {
    const source = enCatalog();
    for (const line of CATALOG_EXCERPTS) expect(source, line).toContain(line);
  });

  it("names the two things the clones really are", () => {
    const source = component();
    expect(source).toContain("aria-hidden=\"true\"");
    expect(source).not.toContain("inert");
    // The clones are two slices of the app's own items, drawn through renderItem
    // with the index of their own slice — which is why a slide that prints its
    // index says something false inside a clone.
    expect(source).toContain("items.slice(-nv).map((item, index) => (");
    expect(source).toContain("items.slice(0, nv).map((item, index) => (");
    expect(source).toContain("key={`tail-clone-${index}`}");
    expect(source).toContain("key={`head-clone-${index}`}");
  });
});

/* ----------------------------------------------- nothing a reader reads carries a citation */

describe("the reader-facing text is clean", () => {
  it("keeps line references out of every control label, title and option", () => {
    const cited: string[] = [];
    for (const group of CAROUSEL_CONFIG.groups) {
      if (hasCitation(group.title)) cited.push(`group:${group.id}`);
    }
    for (const field of CAROUSEL_FIELDS) {
      if (hasCitation(field.label)) cited.push(`field:${field.id}`);
      for (const option of optionsOf(field)) {
        if (hasCitation(option.label)) cited.push(`option:${field.id}:${option.value}`);
      }
    }
    expect(cited).toEqual([]);
  });

  it("keeps them out of the stage captions too", () => {
    for (const text of [
      STRIP_CAPTION,
      HEADLINE,
      SUBHEAD,
      LIST_CAPTION,
      STAGE_HINT,
      CHROME_CAPTION,
      CHROME_PREV,
      CHROME_NEXT,
      CHROME_SWIPE,
      CHROME_RESET,
      REGION_LABEL_DEFAULT,
      PREV_LABEL_DEFAULT,
      NEXT_LABEL_DEFAULT,
      EMPTY_MESSAGE_DEFAULT,
      ERROR_MESSAGE,
    ]) {
      expect(hasCitation(text)).toBe(false);
    }
  });

  it("keeps them out of every comment in the files a reader can open", () => {
    const files: [string, string][] = [
      ["CarouselPage.tsx", pageCode],
      ["CarouselPlayground.tsx", stageCode],
      ["carouselPlayground.ts", schemaCode],
      ["carouselFixture.tsx", fixtureCode],
      ...EXAMPLES,
    ];
    const offenders: string[] = [];
    for (const [name, code] of files) {
      for (const comment of commentsOf(code)) {
        if (hasCitation(comment)) offenders.push(`${name}: ${comment}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("never writes a field count into the prose it shares", () => {
    expect(pageCode).not.toMatch(/\b\d+ fields\b/);
    for (const comment of commentsOf(pageCode)) expect(/\b\d+ fields\b/.test(comment)).toBe(false);
  });
});

/* --------------------------------------------------- what the page has to admit */

describe("the page says the uncomfortable parts out loud", () => {
  const page = () => squash(pageCode);

  it("names the bargain autoplay strikes", () => {
    expect(page()).toContain("circular");
    expect(page()).toContain("setPaused");
    expect(page()).toContain("manual");
  });

  it("admits where the reader hears nothing", () => {
    expect(page()).toContain("aria-live");
    expect(page()).toContain("polite");
    expect(page()).toContain("inert");
    expect(page()).toContain("aria-hidden");
  });

  it("admits which words the component cannot be asked to change", () => {
    expect(page()).toContain("Page n");
    expect(page()).toContain("Slide n of m");
    expect(page()).toContain("no prop, slot or render function");
    expect(page()).toContain("kit.pagedpanel.previousPage");
    expect(page()).toContain("kit.splitview.errorSubtitle");
    expect(page()).toContain("useI18n");
  });

  it("admits what the empty branch takes away", () => {
    expect(page()).toContain("holding nothing");
    expect(page()).toContain("announces nothing at all");
    expect(page()).toContain("keyboard");
  });

  it("admits that swipes need a finger and twenty pixels", () => {
    expect(page()).toContain("touch");
    expect(page()).toContain("20 pixels");
  });

  it("points the reader at the four branches that replace the track", () => {
    expect(page()).toContain("EmptyState");
    expect(page()).toContain("typeof error");
    expect(page()).toContain("errorState");
    expect(page()).toContain("loadingState");
  });
});
