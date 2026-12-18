/**
 * Guards for the Infinite Scroll Panel playground's Code view, and for every claim
 * this page makes about the component.
 *
 * Three sources of truth, none of them memory: what `ispCode` really prints, what
 * `InfiniteScrollPanelProps` really declares in `react/src/components/InfiniteScrollPanel.tsx`,
 * and what the file really does — which is where the uncomfortable findings live. The
 * footer's spinner answers `hasMore`, not the request; the sentence a failed page
 * leaves on screen has no prop, no `t()` and no dictionary, while the two strings a
 * reader might want translated are prop defaults; the end marker is a plain div that
 * announces nothing and is the only thing that ever says the feed is finished;
 * `columns` fills its buckets top to bottom, so the order on the page is not the
 * order in the array; and the component installs no key handler at all, so every row
 * of the keyboard table is a promise about the browser, not about this file.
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
import { ISP_CONFIG, ISP_FIELDS, hintFor, ispCode } from "./infiniteScrollPanelPlayground";
import {
  COLLECTIONS,
  COLLECTION_ORDER,
  DEFAULT_MIN_COLUMN_WIDTH,
  DEFAULT_ROOT_MARGIN,
  EMPTY_MESSAGE,
  END_MESSAGE,
  FAILURE_MESSAGE,
  FAILURE_SENTENCE,
  GAP_PX,
  HARD_CODED_COPY,
  HEADLINE,
  HOOK_EXCERPTS,
  ISP_FEED_PROPS,
  ISP_KEYS,
  ISP_KEYLESS,
  ISP_LABELS,
  ISP_LAYOUT_PROPS,
  ISP_SURFACE_PROPS,
  LITERALS_CODE,
  LITERALS_EXCERPTS,
  LOAD_MORE_TEXT,
  LOADING_MORE_TEXT,
  MASONRY_ROW_PX,
  OVERFLOW_EXCERPTS,
  RETRY_LABEL,
  SLOT_ATTRIBUTES,
  SLOT_TEXT,
  STAGE_HINT,
  STRIP_CAPTION,
  SUBHEAD,
} from "./infiniteScrollPanelFixture";

import layoutsCode from "./examples/Layouts.tsx?raw";
import masonryFeedCode from "./examples/MasonryFeed.tsx?raw";
import readingOrderCode from "./examples/ReadingOrder.tsx?raw";
import retryCode from "./examples/Retry.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import pageCode from "./InfiniteScrollPanelPage.tsx?raw";
import stageCode from "./InfiniteScrollPanelPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of ISP_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return ispCode({ state, data: {}, h: createEmitter(ISP_CONFIG, state) });
};

/** The element itself, from `<InfiniteScrollPanel` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<InfiniteScrollPanel[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no panel");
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
  throw new Error("the printed panel never closes");
};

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
  while ((found = pattern.exec(flat.slice(flat.search(/\s/)))) !== null) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

/** Every printed panel in a file, brace- and quote-aware, so a child's `/>` can
 *  never end a tag early. */
const tagsIn = (code: string): string[] => {
  const found: string[] = [];
  const opener = /<InfiniteScrollPanel[\s<]/g;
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
    }
  }
  return found;
};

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

/** The words inside a documented row, whatever element it was written as. */
const textOf = (node: unknown): string => {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  const props = (node as { props?: { children?: unknown } }).props;
  return props ? textOf(props.children) : "";
};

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
  { collection: "short" },
  { collection: "empty" },
  { failing: true },
  { isLoading: true },
  { pageSize: 24 },
  { stableKeys: true },
  { minItems: 8 },
  { rootMargin: 0 },
  { layout: "grid" },
  { layout: "columns" },
  { layout: "list" },
  { minColumnWidth: 120 },
  { maxColumns: 3 },
  { columnTemplate: "1fr 2fr" },
  { gap: "sm" },
  { height: 320 },
  { minHeight: true },
  { showEndMarker: false },
  { slots: true },
  { variant: "outlined" },
  { variant: "glass" },
  { variant: "glass", glassOpacity: "strong", vibrancy: true, specularMode: "halo" },
  { tone: "emerald" },
  { corner: "rounded-xl" },
  { padding: "lg" },
  { raisedSurface: true },
  { endMessage: "That is everything" },
  { emptyMessage: "" },
  { direction: "rtl" },
  {
    collection: "short",
    layout: "columns",
    variant: "elevated",
    tone: "amber",
    corner: "rounded-2xl",
    padding: "md",
    raisedSurface: true,
    slots: true,
    stableKeys: true,
    failing: true,
    direction: "rtl",
  },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/InfiniteScrollPanel.tsx");
const hook = (): string => read("../../../../../../react/src/hooks/useInfiniteScroll.ts");
const overflowHook = (): string => read("../../../../../../react/src/hooks/useScrollOverflow.ts");
const scrollArea = (): string => read("../../../../../../react/src/components/ScrollArea.tsx");

const EXAMPLES: [string, string][] = [
  ["MasonryFeed.tsx", masonryFeedCode],
  ["Layouts.tsx", layoutsCode],
  ["States.tsx", statesCode],
  ["Retry.tsx", retryCode],
  ["ReadingOrder.tsx", readingOrderCode],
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
        reportDiagnostics: true,
        fileName: "AssetLibrary.tsx",
      });
      expect(
        (result.diagnostics ?? []).map((d) => d.messageText),
        JSON.stringify(settings),
      ).toEqual([]);
    }
  });

  it("imports the kit once, sorted, and says which type it needs", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const imports = code.match(/import \{[^}]*\} from "@cjlapao\/ui-kit";/g) ?? [];
      expect(imports.length, JSON.stringify(settings)).toBe(1);
      const named = kitImports(settings);
      expect(named).toContain("InfiniteScrollPanel");
      expect(named).toContain("type InfiniteScrollLayout");
      expect(named).toEqual([...named].sort());
    }
  });

  it("imports the react hooks it actually calls", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const react = /import \{([^}]*)\} from "react";/.exec(code);
      expect(react, JSON.stringify(settings)).not.toBeNull();
      const named = (react?.[1] ?? "")
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "");
      const used = stripped(code);
      for (const hookName of named) {
        expect(
          new RegExp(`${hookName}\\s*\\(`).test(used),
          `${hookName} is imported but never called in ${JSON.stringify(settings)}`,
        ).toBe(true);
      }
      expect(named).toContain("useState");
      expect(code).not.toContain('import React from "react"');
    }
  });

  it("declares the asset type and builds tiles deterministically", () => {
    const code = snippet();
    expect(code).toContain("type Asset = {");
    expect(code).toContain("function assetAt(index: number): Asset {");
    expect(code).toContain("const assets = (count: number): Asset[] =>");
    expect(code).toContain("title: `${kind} ${index + 1}`,");
    expect(squash(code)).toContain(
      `const PAGE = ${COLLECTIONS.library.pageSize}; const CEILING = ${COLLECTIONS.library.ceiling}; const START = ${COLLECTIONS.library.start};`,
    );
  });

  it("sizes the generator to the chosen collection and page size", () => {
    expect(snippet({ collection: "short" })).toContain(
      `const CEILING = ${COLLECTIONS.short.ceiling};`,
    );
    expect(snippet({ collection: "empty" })).toContain(
      `const START = ${COLLECTIONS.empty.start};`,
    );
    expect(snippet({ pageSize: 24 })).toContain("const PAGE = 24;");
  });

  it("types the layout knob with the kit's own union", () => {
    for (const layout of ["masonry", "grid", "columns", "list"]) {
      expect(snippet({ layout })).toContain(
        `const layout = "${layout}" satisfies InfiniteScrollLayout;`,
      );
    }
  });

  it("makes every page reject when the endpoint lever is flipped", () => {
    expect(snippet({ failing: true })).toContain(`throw new Error("${FAILURE_MESSAGE}");`);
    expect(snippet()).not.toContain("throw new Error");
  });

  it("keeps the request in a useCallback the reader can replace", () => {
    const code = squash(snippet());
    expect(code).toContain("const loadMore = useCallback(async () => {");
    expect(code).toContain("setLoaded((count) => Math.min(CEILING, count + PAGE));");
    expect(code).toContain("A real request would live here.");
  });

  it("separates its blocks with the blank lines the emitter promises", () => {
    const code = snippet();
    const lines = code.split("\n");
    expect(lines[0]).toContain('from "@cjlapao/ui-kit"');
    expect(lines[1]).toBe("");
    expect(lines[2]).toContain('from "react"');
    const body = lines.indexOf("export default function AssetLibrary() {");
    expect(body).toBeGreaterThan(3);
    expect(lines[body - 1]).toBe("");
  });

  it("prints a default-exported component named for the thing it is", () => {
    expect(snippet()).toContain("export default function AssetLibrary() {");
    expect(snippet().indexOf("export default function")).toBeGreaterThan(
      snippet().indexOf("const assets ="),
    );
  });
});

/* ----------------------------------------------- the printed element is honest */

describe("the printed element only says what the component accepts", { timeout: 30000 }, () => {
  const declared = (): string[] =>
    declaredKeys(component(), "InfiniteScrollPanelProps");

  it("prints the four props the component requires, whatever the knobs", () => {
    for (const settings of MATRIX) {
      const names = attributesOf(settings);
      for (const required of ["layout", "items", "hasMore", "onLoadMore", "renderItem"]) {
        expect(names, `${required} missing in ${JSON.stringify(settings)}`).toContain(required);
      }
    }
  });

  it("never prints a prop the interface does not declare", () => {
    const allowed = new Set([...declared(), "className"]);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(allowed.has(name), `${name} is not a prop (${JSON.stringify(settings)})`).toBe(
          true,
        );
      }
    }
  });

  it("keeps the demo's own levers out of the element", () => {
    for (const settings of MATRIX) {
      const names = attributesOf(settings);
      for (const data of ["collection", "failing", "pageSize", "direction", "slots", "stableKeys"]) {
        expect(names, `${data} leaked into the tag`).not.toContain(data);
      }
    }
  });

  it("prints getItemKey only when the reader asks for stable keys", () => {
    expect(attributesOf()).toContain("getItemKey");
    expect(attributesOf({ stableKeys: false })).not.toContain("getItemKey");
    expect(snippet({ stableKeys: true })).toContain("getItemKey={(asset) => asset.id}");
    expect(component()).toContain("getItemKey?.(item, index) ?? index");
  });

  it("prints the three slots only when the reader brings their own", () => {
    expect(attributesOf()).not.toContain("loadingComponent");
    const withSlots = attributesOf({ slots: true });
    expect(withSlots).toContain("loadingComponent");
    expect(withSlots).toContain("emptyComponent");
    expect(withSlots).toContain("endComponent");
    const code = snippet({ slots: true });
    for (const attribute of SLOT_ATTRIBUTES) expect(code).toContain(attribute);
    expect(code).toContain(SLOT_TEXT.loading);
  });

  it("names the first-page switch in the element and in the declarations", () => {
    expect(attributesOf()).not.toContain("isLoading");
    const code = snippet({ isLoading: true });
    expect(attributesOf({ isLoading: true })).toContain("isLoading");
    expect(code).toContain("isLoading={firstLoad}");
    expect(code).toContain("const [firstLoad, setFirstLoad] = useState(true);");
  });

  it("writes numbers as numbers and words as words", () => {
    const code = snippet({ minItems: 8, rootMargin: 0, height: 320, minHeight: true });
    expect(code).toContain("minItems={8}");
    expect(code).toContain("rootMargin={0}");
    expect(code).toContain("height={320}");
    expect(code).toContain("minHeight={160}");
    const words = snippet({ variant: "outlined", padding: "lg", gap: "sm" });
    expect(words).toContain('variant="outlined"');
    expect(words).toContain('padding="lg"');
    expect(words).toContain('gap="sm"');
  });

  it("keeps a value equal to the documented default off the element", () => {
    const code = snippet();
    expect(code).not.toContain("endMessage=");
    expect(code).not.toContain("emptyMessage=");
    expect(code).not.toContain("minItems={");
    expect(code).not.toContain("rootMargin={");
    expect(snippet({ endMessage: "That is everything" })).toContain(
      'endMessage="That is everything"',
    );
    expect(snippet({ emptyMessage: "" })).toContain('emptyMessage=""');
  });

  it("drops the surface knobs while the panel is plain", () => {
    const names = attributesOf();
    for (const surface of ["corner", "glassOpacity", "vibrancy", "raisedSurface", "specularMode"]) {
      expect(names, `${surface} printed on a plain panel`).not.toContain(surface);
    }
  });

  it("offers the corner and the glass only to a panel that has a surface", () => {
    expect(attributesOf({ variant: "plain", corner: "rounded-xl" })).not.toContain("corner");
    expect(attributesOf({ variant: "elevated", corner: "rounded-xl" })).toContain("corner");
    const glass = attributesOf({
      variant: "glass",
      glassOpacity: "strong",
      vibrancy: true,
      specularMode: "halo",
    });
    expect(glass).toContain("glassOpacity");
    expect(glass).toContain("vibrancy");
    expect(glass).toContain("specularMode");
    expect(attributesOf({ variant: "outlined", corner: "rounded-xl" })).toContain("corner");
    expect(attributesOf({ variant: "outlined", vibrancy: true })).not.toContain("vibrancy");
  });

  it("hides the column levers from a list, which measures nothing", () => {
    const names = attributesOf({
      layout: "list",
      minColumnWidth: 120,
      maxColumns: 3,
      columnTemplate: "1fr 2fr",
    });
    expect(names).not.toContain("minColumnWidth");
    expect(names).not.toContain("maxColumns");
    expect(names).not.toContain("columnTemplate");
    const grid = attributesOf({ layout: "grid", columnTemplate: "1fr 2fr", maxColumns: 3 });
    expect(grid).toContain("columnTemplate");
    expect(grid).toContain("maxColumns");
  });

  it("prints the template the reader typed, verbatim", () => {
    expect(snippet({ layout: "grid", columnTemplate: "1fr 2fr" })).toContain(
      'columnTemplate="1fr 2fr"',
    );
  });

  it("says the tile body is the caller's, and gives it an index", () => {
    const code = snippet();
    expect(code).toContain("renderItem={(asset, index) => (");
    expect(code).toContain("#{index + 1}");
    expect(code).toContain("layout === \"masonry\" || layout === \"columns\"");
  });

  it("never prints the reading direction as a prop, because there is none", () => {
    expect(declared()).not.toContain("dir");
    for (const settings of MATRIX) expect(attributesOf(settings)).not.toContain("dir");
  });
});

/* ------------------------------------------------------ the docs tell the truth */

describe("the props tables match the file", () => {
  const tables: [string, PropDoc[]][] = [
    ["feed", ISP_FEED_PROPS],
    ["layout", ISP_LAYOUT_PROPS],
    ["surface", ISP_SURFACE_PROPS],
  ];

  it("documents every declared prop and only declared props", () => {
    const declared = declaredKeys(component(), "InfiniteScrollPanelProps");
    const documented = tables.flatMap(([, rows]) => rows.map((row) => row.name));
    expect(documented.length).toBe(declared.length);
    expect([...documented].sort()).toEqual([...declared].sort());
  });

  it("gives every row a type and a sentence of plain text", () => {
    for (const [which, rows] of tables) {
      for (const row of rows) {
        expect(row.name, which).toMatch(/^[a-zA-Z][a-zA-Z0-9]*$/);
        expect(row.type.length, `${which} ${row.name} has no type`).toBeGreaterThan(1);
        const described = row.description;
        expect(
          typeof described,
          `${which} ${row.name} is not described in plain words`,
        ).toBe("string");
        const words = described as string;
        expect(words.length, `${which} ${row.name} is too short to be a sentence`).toBeGreaterThan(
          20,
        );
        expect(hasCitation(words), `${which} ${row.name} cites a line`).toBe(false);
      }
    }
  });

  it("says in the table what the file defaults to", () => {
    const rows = new Map(
      tables.flatMap(([, list]) => list).map((row) => [row.name, row] as const),
    );
    const source = component();
    for (const [name, expected] of [
      ["layout", '"masonry"'],
      ["minColumnWidth", String(DEFAULT_MIN_COLUMN_WIDTH)],
      ["rootMargin", String(DEFAULT_ROOT_MARGIN)],
      ["endMessage", `"${END_MESSAGE}"`],
      ["emptyMessage", `"${EMPTY_MESSAGE}"`],
      ["gap", '"md"'],
      ["variant", '"plain"'],
      ["tone", '"none"'],
    ] as const) {
      const row = rows.get(name);
      expect(row, `${name} is not documented`).not.toBeUndefined();
      expect(row?.default, `${name}'s documented default`).toBe(expected);
      expect(source, `${name} no longer defaults to ${expected}`).toContain(
        name === "tone" ? `tone: surfaceTone = ${expected},` : `${name} = ${expected},`,
      );
    }
  });

  it("has no row for a prop that could reword the failure, because there is none", () => {
    const names = declaredKeys(component(), "InfiniteScrollPanelProps");
    expect(names).toContain("emptyMessage");
    expect(names).toContain("endMessage");
    expect(names).toContain("loadingComponent");
    expect(names).toContain("emptyComponent");
    expect(names).toContain("endComponent");
    for (const wish of ["errorMessage", "errorComponent", "retryLabel", "loadingMessage"]) {
      expect(names, `${wish} does not exist`).not.toContain(wish);
    }
  });
});

/* ------------------------------------------------------- the labels never cite */

describe("reader-facing words carry no line references", { timeout: 30000 }, () => {
  it("labels every control without a citation", () => {
    for (const field of ISP_FIELDS) {
      expect(hasCitation(field.label), `${field.id} is cited`).toBe(false);
      expect(field.label.length).toBeGreaterThan(1);
    }
  });

  it("titles every group without a citation", () => {
    for (const group of ISP_CONFIG.groups) {
      expect(hasCitation(group.title), `${group.id} is cited`).toBe(false);
    }
  });

  it("names every option without a citation", () => {
    let seen = 0;
    for (const field of ISP_FIELDS) {
      if (field.kind !== "choice") continue;
      for (const option of field.options) {
        expect(hasCitation(option.label), `${field.id}/${option.value} is cited`).toBe(false);
        seen += 1;
      }
    }
    expect(seen).toBeGreaterThan(20);
  });

  it("keeps the stage's prose clean of citations", () => {
    for (const text of [
      STRIP_CAPTION,
      HEADLINE,
      SUBHEAD,
      STAGE_HINT,
      LOAD_MORE_TEXT,
      hintFor(seeds() as PlaygroundState),
    ]) {
      expect(hasCitation(text)).toBe(false);
    }
  });

  it("says the hint for every setting without citing a line", () => {
    for (const settings of MATRIX) {
      const text = hintFor(seeds(settings) as PlaygroundState);
      expect(text.length, JSON.stringify(settings)).toBeGreaterThan(20);
      expect(hasCitation(text), JSON.stringify(settings)).toBe(false);
    }
  });

  it("keeps the collections' names and notes clean", () => {
    for (const id of COLLECTION_ORDER) {
      const meta = COLLECTIONS[id];
      expect(hasCitation(meta.label), `${id} label`).toBe(false);
      expect(hasCitation(meta.note), `${id} note`).toBe(false);
    }
  });

  it("keeps every comment in every example free of line references", () => {
    for (const [name, code] of EXAMPLES) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(comment), `${name}: ${comment}`).toBe(false);
      }
    }
  });

  it("keeps the stage and the page prose free of line references too", () => {
    for (const code of [pageCode, stageCode]) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(comment), comment).toBe(false);
      }
    }
  });
});

/* ------------------------------------------------- the examples stand on their own */

describe("the examples are files a reader could paste", { timeout: 30000 }, () => {
  it("transpiles each one", () => {
    for (const [name, code] of EXAMPLES) {
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          strict: true,
        },
        reportDiagnostics: true,
        fileName: name,
      });
      expect(
        (result.diagnostics ?? []).map((d) => d.messageText),
        name,
      ).toEqual([]);
    }
  });

  it("imports the kit and exports a component in each one", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).toContain("InfiniteScrollPanel");
      expect(code, name).toMatch(/export default function [A-Z]/);
    }
  });

  it("never lets an example invent a prop the component does not have", () => {
    const allowed = new Set(declaredKeys(component(), "InfiniteScrollPanelProps"));
    for (const [name, code] of EXAMPLES) {
      const props = tagsIn(code).flatMap(attrNames);
      for (const prop of props) {
        expect(allowed.has(prop), `${name} prints ${prop}`).toBe(true);
      }
      expect(props.length, name).toBeGreaterThan(2);
    }
  });

  it("shows the retry example handing the reason to onError, because that is the only door", () => {
    const code = retryCode;
    expect(code).toContain("onError=");
    expect(code).toContain("Could not load more items.");
    expect(declaredKeys(component(), "InfiniteScrollPanelProps")).toContain("onError");
  });

  it("shows the reading-order example running columns under dir=rtl", () => {
    expect(readingOrderCode).toContain('"columns"');
    expect(readingOrderCode).toContain('pane.rtl ? "rtl" : "ltr"');
    expect(component()).not.toContain("dir={");
  });
});

/* ------------------------------------------- what the component really says */

describe("the words the component says in its own voice", () => {
  it("has every quoted excerpt in the file it claims, verbatim", () => {
    const source = component();
    for (const excerpt of LITERALS_EXCERPTS) {
      expect(source, `missing from InfiniteScrollPanel.tsx: ${excerpt}`).toContain(excerpt);
    }
  });

  it("has every hook excerpt in the hook, verbatim", () => {
    const source = hook();
    for (const excerpt of HOOK_EXCERPTS) {
      expect(source, `missing from useInfiniteScroll.ts: ${excerpt}`).toContain(excerpt);
    }
  });

  it("has every overflow excerpt in that hook, verbatim", () => {
    const source = overflowHook();
    for (const excerpt of OVERFLOW_EXCERPTS) {
      expect(source, `missing from useScrollOverflow.ts: ${excerpt}`).toContain(excerpt);
    }
  });

  it("prints those excerpts in the code block the reader is shown", () => {
    for (const excerpt of [
      FAILURE_SENTENCE,
      RETRY_LABEL,
      LOADING_MORE_TEXT,
      END_MESSAGE,
      EMPTY_MESSAGE,
      `const gapPx = ${GAP_PX};`,
      `const MASONRY_ROW_PX = ${MASONRY_ROW_PX};`,
    ]) {
      expect(LITERALS_CODE).toContain(excerpt);
    }
  });

  it("lists as unlocalizable exactly the strings with no prop", () => {
    const source = component();
    const names = declaredKeys(source, "InfiniteScrollPanelProps");
    for (const row of HARD_CODED_COPY) {
      expect(source, `${row.text} is not in the file`).toContain(row.text);
    }
    expect(HARD_CODED_COPY.map((row) => row.text)).toContain(FAILURE_SENTENCE);
    expect(HARD_CODED_COPY.map((row) => row.text)).toContain(RETRY_LABEL);
    expect(names).not.toContain("errorText");
  });

  it("has four of its five sentences sitting in every catalog, under a sibling's keys", () => {
    const shared = ["loadMoreError", "loadingMore", "endOfResults", "retryLoadMore"];
    for (const [which, catalog] of CATALOGS) {
      const table = (catalog as { kit?: { table?: Record<string, string> } }).kit?.table;
      expect(table, `${which} has no kit.table to borrow from`).toBeTruthy();
      for (const key of shared) {
        const value = table?.[key];
        expect(value, `${which} has no kit.table.${key}`).toBeTruthy();
        expect(value?.length ?? 0, `${which}'s kit.table.${key} is empty`).toBeGreaterThan(2);
      }
    }
    const english = catalogValues(EN_KIT_CATALOG);
    for (const text of [FAILURE_SENTENCE, RETRY_LABEL, LOADING_MORE_TEXT, END_MESSAGE]) {
      expect(english, `the English catalog does not say "${text}"`).toContain(text);
    }
    const german = catalogValues(DE_KIT_CATALOG);
    expect(german, "the German catalog kept the English sentence").not.toContain(
      FAILURE_SENTENCE,
    );
  });

  it("says the empty state's line in a voice no catalog has ever heard", () => {
    for (const [which, catalog] of CATALOGS) {
      expect(
        catalogValues(catalog),
        `${which} already says "${EMPTY_MESSAGE}"`,
      ).not.toContain(EMPTY_MESSAGE);
    }
  });

  it("reads none of those dictionaries, while the component that owns the keys does", () => {
    const source = component();
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain('t("kit.');
    const table = read("../../../../../../react/src/components/TableInfiniteScroll.tsx");
    for (const key of [
      't("kit.table.loadMoreError")',
      't("kit.table.loadingMore")',
      't("kit.table.endOfResults")',
      't("kit.table.retryLoadMore")',
    ]) {
      expect(table, `the Table does not read ${key}`).toContain(key);
    }
  });

  it("confesses the columns reading order in its own comment", () => {
    expect(component()).toContain("Balanced buckets, filled top-to-bottom within each column.");
    expect(component()).toContain("reading order runs");
  });
});

/* ------------------------------------------------------ the keyboard table is true */

describe("the keyboard table promises nothing the file does not do", () => {
  it("installs no key handler in the component or either hook", () => {
    const sources = [component(), hook(), overflowHook()];
    for (const source of sources) {
      expect(source).not.toMatch(/onKeyDown/);
      expect(source).not.toMatch(/event\.key/);
      expect(source).not.toMatch(/addEventListener\(\s*["']key/);
    }
  });

  it("lists a handful of bindings and one row of what no key does", () => {
    expect(ISP_KEYS.length).toBeGreaterThan(1);
    expect(ISP_KEYS.length).toBeLessThan(6);
    const sets = ISP_KEYS.map((row) => row.keys.join("+"));
    expect(new Set(sets).size).toBe(sets.length);
    expect(ISP_KEYLESS).toHaveLength(1);
    expect(ISP_KEYLESS[0]?.keys).toEqual(["—"]);
    for (const row of [...ISP_KEYS, ...ISP_KEYLESS]) {
      expect(textOf(row.action).length).toBeGreaterThan(30);
      expect(hasCitation(textOf(row.action))).toBe(false);
    }
  });

  it("backs the Tab row with a real tabIndex and the Enter row with a real button", () => {
    expect(scrollArea()).toMatch(/tabIndex/);
    expect(component()).toMatch(/<Button/);
    expect(component()).toContain(RETRY_LABEL);
  });

  it("says the aria-busy that the table leans on, and where it lives", () => {
    expect(component()).toContain("aria-busy={busy}");
    expect(hook()).toContain("const busy = isLoading || isLoadingMore;");
  });
});

/* ------------------------------------------------- the labels table is grep-able */

describe("what a screen reader is handed, checked against the file", () => {
  it("has a row for everything the component puts on screen", () => {
    const said = ISP_LABELS.map((row) => row.said).join(" | ");
    for (const fragment of [
      "aria-busy",
      "aria-hidden",
      "role=\"scrollbar\"",
      "Loading more",
      FAILURE_SENTENCE,
      RETRY_LABEL,
      END_MESSAGE,
      "no role",
    ]) {
      expect(said, `no label row mentions ${fragment}`).toContain(fragment);
    }
  });

  it("names the viewport's missing role, which ScrollArea really supports", () => {
    expect(scrollArea()).toContain("viewportRole");
    expect(component()).not.toContain("viewportRole");
  });

  it("keeps every label row a sentence and free of citations", () => {
    expect(ISP_LABELS.length).toBeGreaterThan(6);
    for (const row of ISP_LABELS) {
      expect(row.node.length).toBeGreaterThan(1);
      expect(row.said.length).toBeGreaterThan(3);
      expect(row.when.length).toBeGreaterThan(20);
      expect(hasCitation(row.when), row.said).toBe(false);
      expect(hasCitation(row.said), row.said).toBe(false);
    }
  });
});

/* -------------------------------------------------------- the page is a page */

describe("the page puts the panel on the engine", () => {
  it("default-exports the page and mounts the playground", () => {
    expect(pageCode).toContain("export default function InfiniteScrollPanelPage()");
    expect(pageCode).toContain('import InfiniteScrollPanelPlayground from "./InfiniteScrollPanelPlayground"');
    expect(pageCode).toContain("<InfiniteScrollPanelPlayground />");
    expect(pageCode).not.toContain('import React from "react"');
  });

  it("prints three API tables and every example", () => {
    expect(pageCode.match(/<PropsTable/g)?.length).toBe(3);
    for (const [name] of EXAMPLES) {
      expect(pageCode, `no card for ${name}`).toContain(`filename="${name}"`);
    }
    expect(pageCode.match(/<ExampleCard/g)?.length).toBe(EXAMPLES.length);
  });

  it("has the three a11y topics, in the house order", () => {
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("<KeyboardSupportTable bindings={ISP_KEYS} />");
    expect(pageCode).toContain("<A11yCode code={LITERALS_CODE}");
  });

  it("keeps the stage watching the panel, not its own markup", () => {
    expect(stageCode).toContain("new MutationObserver(");
    expect(stageCode).toContain("requestAnimationFrame(");
    expect(stageCode).toContain("[ROOT_ATTR]");
    expect(stageCode).toContain("characterData: true");
    expect(stageCode).toContain("export default function InfiniteScrollPanelPlayground()");
    expect(stageCode).toContain('filename="AssetLibrary.tsx"');
  });

  it("prints its honest findings in prose, not only in the tables", () => {
    for (const claim of [
      "aria-busy",
      "span NaN",
      "Failed to load more items",
      "top to bottom",
      "useScrollOverflow",
      "viewportRole",
      "itemCount",
      "onError",
    ]) {
      expect(squash(pageCode), claim).toContain(claim);
    }
  });
});
