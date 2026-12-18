/**
 * Guards for the Stack Carousel playground's Code view, and for every claim this
 * page makes about the component.
 *
 * Three sources of truth, none of them memory: what `stackCode` really prints, what
 * `StackCarouselProps` really declares in `react/src/components/StackCarousel.tsx`,
 * and what that file really does. The last one is where the findings are: the whole
 * keyboard is one handler on the region that refuses anything but the region itself
 * as its target; the layers are recomputed from `loop` and the front card rather
 * than read off `visibleCount`; a wheel gesture that has already moved something is
 * swallowed by an `Infinity`; a swipe needs thirty-five pixels and a single touch;
 * `showStatus` hides with `sr-only` instead of removing the live region; and the
 * eight sentences the component speaks are literals in a file that never asks the
 * dictionary — which, unlike its sibling, has never heard of it at all.
 */
import { readFileSync } from "node:fs";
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
import { STACK_CONFIG, STACK_FIELDS, hintFor, stackCode } from "./stackCarouselPlayground";
import {
  COLLAPSE_LABEL_DEFAULT,
  CARD_INPUT_LABEL,
  CARD_REVIEW_OFF,
  EMPTY_STATE_DEFAULT,
  EXPAND_LABEL_DEFAULT,
  ITEM_LABEL_PREFIX,
  LITERALS_CODE,
  LITERALS_EXCERPTS,
  NEXT_LABEL_DEFAULT,
  PEEK_LABEL_PREFIX,
  PREV_LABEL_DEFAULT,
  REGION_LABEL_DEFAULT,
  STACK_COPY,
  STACK_DECK_PROPS,
  STACK_EXPANSION_PROPS,
  STACK_GEOMETRY_PROPS,
  STACK_KEYLESS,
  STACK_KEYS,
  STACK_NAVIGATION_PROPS,
  STACK_SURFACE_PROPS,
  STACK_TABLES,
  STAGE_HINT,
  THEME_EXCERPTS,
} from "./stackCarouselFixture";

import controlledDeckCode from "./examples/ControlledDeck.tsx?raw";
import customDeckCode from "./examples/CustomDeck.tsx?raw";
import expandableDeckCode from "./examples/ExpandableDeck.tsx?raw";
import finiteCode from "./examples/Finite.tsx?raw";
import hoverDeckCode from "./examples/HoverDeck.tsx?raw";
import quietDeckCode from "./examples/QuietDeck.tsx?raw";
import tasksCode from "./examples/Tasks.tsx?raw";
import pageCode from "./StackCarouselPage.tsx?raw";
import stageCode from "./StackCarouselPlayground.tsx?raw";
import fixtureCode from "./stackCarouselFixture.tsx?raw";
import schemaCode from "./stackCarouselPlayground.ts?raw";

/* ------------------------------------------------------------------ harness */

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of STACK_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return stackCode({ state, data: {}, h: createEmitter(STACK_CONFIG, state) });
};

/** The element itself, from `<StackCarousel` to its `/>`, for one setting. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<StackCarousel[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no deck");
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
  throw new Error("the printed deck never closes");
};

/** The attribute names a printed tag carries, braces and strings emptied. */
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

/** Every printed deck in a file, brace- and quote-aware. */
const tagsIn = (code: string, name = "StackCarousel"): string[] => {
  const found: string[] = [];
  const opener = new RegExp(`<${name}[\\s/]`, "g");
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

const stripped = (code: string): string =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^[ \t]*\/\/.*$/gm, " ")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/`(?:[^`\\]|\\.)*`/g, "``");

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

const CATALOGS: [string, unknown][] = [
  ["de", DE_KIT_CATALOG],
  ["en", EN_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/StackCarousel.tsx");
const theme = (): string => read("../../../../../../common/theme/Theme.ts");

const EXAMPLES: [string, string][] = [
  ["Tasks.tsx", tasksCode],
  ["Finite.tsx", finiteCode],
  ["ControlledDeck.tsx", controlledDeckCode],
  ["ExpandableDeck.tsx", expandableDeckCode],
  ["HoverDeck.tsx", hoverDeckCode],
  ["QuietDeck.tsx", quietDeckCode],
  ["CustomDeck.tsx", customDeckCode],
];

/** Every comment in a file, so a line reference hiding in prose is caught. */
const commentsOf = (code: string): string[] =>
  [...code.matchAll(/\/\*[\s\S]*?\*\//g), ...code.matchAll(/\/\/([^\n]*)/g)].map((m) =>
    squash(m[1] ?? m[0]),
  );

/** A row's prose, which is a ReactNode to the table and a sentence to this file. */
const prose = (value: PropDoc["description"]): string =>
  typeof value === "string" ? value : String(value ?? "");

const TABLE_ROWS: PropDoc[] = [
  ...STACK_DECK_PROPS,
  ...STACK_GEOMETRY_PROPS,
  ...STACK_NAVIGATION_PROPS,
  ...STACK_EXPANSION_PROPS,
  ...STACK_SURFACE_PROPS,
];

const PANEL_PICKS = ["variant", "tone", "corner", "padding", "transparency", "raisedSurface"];

/* Every knob setting the emitter is asked to render. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { items: 0 },
  { items: 1 },
  { items: 3, loop: false },
  { visibleCount: "1", stackOffset: 0 },
  { active: "uncontrolled", report: true },
  { active: "uncontrolled", report: false, defaultActiveIndex: 2 },
  { expandable: false },
  { expanded: "uncontrolled", defaultExpanded: true },
  { expanded: "collapsed" },
  { expandOnHover: true, hoverExpandDelay: "1000", hoverCollapseDelay: 0 },
  { showExpandButton: false },
  { showNavigators: false, showStatus: false },
  { wheel: false, swipe: false },
  { renderItem: false },
  { holdsInput: true },
  { getItemKey: false, getItemLabel: false },
  { ariaLabel: "Review deck", previousLabel: "Earlier", nextLabel: "Later" },
  { expandLabel: "Open", collapseLabel: "Fold" },
  { variant: "glass", tone: "emerald", corner: "rounded-lg", padding: "md" },
  { transparency: "high", raisedSurface: true },
  { items: 0, emptyState: "custom" },
];

/* ── the printed snippet ───────────────────────────────────────────────────── */

describe("the snippet only prints what the component declares", () => {
  const declared = () => declaredKeys(component(), "StackCarouselProps");

  it("prints nothing the interface has never heard of", () => {
    const allowed = new Set([...declared(), ...PANEL_PICKS, "className"]);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(allowed.has(name), `${name} for ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("declares exactly the twenty-eight props the file owns", () => {
    expect(declared()).toEqual([
      "items",
      "renderItem",
      "getItemKey",
      "activeIndex",
      "defaultActiveIndex",
      "onActiveIndexChange",
      "visibleCount",
      "stackOffset",
      "wheel",
      "loop",
      "expandable",
      "expanded",
      "defaultExpanded",
      "onExpandedChange",
      "showExpandButton",
      "expandOnHover",
      "hoverExpandDelay",
      "hoverCollapseDelay",
      "expandLabel",
      "collapseLabel",
      "swipe",
      "showNavigators",
      "showStatus",
      "ariaLabel",
      "previousLabel",
      "nextLabel",
      "getItemLabel",
      "emptyState",
    ]);
  });

  it("names the six Panel props it picks rather than declares", () => {
    const picked = /Pick<PanelProps,([^>]+)>/.exec(component());
    if (!picked) throw new Error("the interface no longer picks from PanelProps");
    const named = [...picked[1].matchAll(/"([a-zA-Z]+)"/g)].map((each) => each[1]);
    expect(named.sort()).toEqual([...PANEL_PICKS].sort());
  });

  it("keeps every printed default out of the tag", () => {
    const tag = tagOf({});
    for (const name of [
      "visibleCount",
      "stackOffset",
      "loop",
      "wheel",
      "swipe",
      "showNavigators",
      "showStatus",
      "ariaLabel",
      "previousLabel",
      "nextLabel",
      "expandLabel",
      "collapseLabel",
    ]) {
      expect(tag, name).not.toContain(`${name}=`);
    }
  });

  it("prints a prop the moment it stops matching the documentation", () => {
    expect(tagOf({})).not.toContain("visibleCount=");
    expect(tagOf({ visibleCount: "1" })).toContain("visibleCount={1}");
    expect(tagOf({ stackOffset: 24 })).toContain("stackOffset={24}");
    expect(tagOf({ loop: false })).toContain("loop={false}");
    expect(tagOf({ wheel: false })).toContain("wheel={false}");
    expect(tagOf({ swipe: false })).toContain("swipe={false}");
    expect(tagOf({ showStatus: false })).toContain("showStatus={false}");
  });

  it("prints the expansion knobs the way the component reads them", () => {
    expect(tagOf({ expanded: "collapsed" })).toContain("expanded={open}");
    expect(tagOf({ expanded: "collapsed" })).toContain("onExpandedChange={(next) => setOpen(next)}");
    expect(tagOf({ expanded: "uncontrolled" })).not.toContain("expanded={open}");
    expect(tagOf({ expanded: "uncontrolled", defaultExpanded: true })).toContain("defaultExpanded");
    expect(tagOf({ expanded: "uncontrolled" })).not.toContain("defaultExpanded");
    expect(tagOf({ expandable: false })).not.toContain("expanded={open}");
  });

  it("prints the index the way the app and the deck divide it", () => {
    expect(tagOf({ active: "uncontrolled", report: false })).not.toContain("onActiveIndexChange");
    expect(tagOf({ active: "uncontrolled", report: true })).toContain(
      "onActiveIndexChange={(next) => setSeen(next)}",
    );
    expect(tagOf({ active: "2" })).toContain("activeIndex={active}");
    expect(tagOf({ active: "2" })).toContain("onActiveIndexChange={(next) => setActive(next)}");
    expect(tagOf({ active: "uncontrolled" })).not.toContain("activeIndex=");
  });

  it("leaves transparency out until the app asks for it", () => {
    expect(tagOf({})).not.toContain("transparency=");
    expect(tagOf({ transparency: "high" })).toContain('transparency="high"');
    expect(tagOf({ transparency: "none" })).toContain('transparency="none"');
  });

  it("hands the surface props to Panel through the deck", () => {
    const tag = tagOf({ variant: "glass", tone: "emerald", corner: "rounded-lg", padding: "md" });
    expect(tag).toContain('variant="glass"');
    expect(tag).toContain('tone="emerald"');
    expect(tag).toContain('corner="rounded-lg"');
    expect(tag).toContain('padding="md"');
    expect(tagOf({ raisedSurface: true })).toContain("raisedSurface");
  });

  it("names the deck's words only when the app renames them", () => {
    expect(tagOf({})).not.toContain("ariaLabel");
    expect(tagOf({ ariaLabel: "Review deck" })).toContain('ariaLabel="Review deck"');
    expect(tagOf({ previousLabel: "Earlier" })).toContain('previousLabel="Earlier"');
    expect(tagOf({ nextLabel: "Later" })).toContain('nextLabel="Later"');
    expect(tagOf({ expandLabel: "Open" })).toContain('expandLabel="Open"');
    expect(tagOf({ collapseLabel: "Fold" })).toContain('collapseLabel="Fold"');
    expect(declared().filter((name) => /label$/i.test(name))).toEqual([
      "expandLabel",
      "collapseLabel",
      "ariaLabel",
      "previousLabel",
      "nextLabel",
      "getItemLabel",
    ]);
  });

  it("shows the items themselves once renderItem is off", () => {
    expect(tagOf({ renderItem: false })).toContain("items={TITLES}");
    expect(tagOf({ renderItem: false })).not.toContain("renderItem");
    expect(snippet({ renderItem: false })).toContain("const TITLES = [");
    expect(snippet({ renderItem: false })).not.toContain("const TASKS = [");
    expect(snippet({ renderItem: false })).toContain(`"Review the workspace",`);
  });

  it("keeps the card's own controls in the printed card", () => {
    expect(snippet({})).toContain(CARD_REVIEW_OFF);
    expect(snippet({ holdsInput: true })).toContain(`aria-label="${CARD_INPUT_LABEL}"`);
    expect(snippet({})).not.toContain(CARD_INPUT_LABEL);
  });

  it("prints the empty state only for an empty deck", () => {
    expect(snippet({})).not.toContain("emptyState");
    expect(snippet({ items: 0 })).not.toContain("emptyState");
    expect(snippet({ items: 0, emptyState: "custom" })).toContain("emptyState=");
  });

  it("names the hover delays it was asked to change", () => {
    expect(tagOf({ expandOnHover: true, hoverExpandDelay: "1000" })).toContain(
      "hoverExpandDelay={1000}",
    );
    expect(tagOf({ expandOnHover: true, hoverCollapseDelay: 0 })).toContain("hoverCollapseDelay={0}");
    expect(tagOf({ expandOnHover: true })).not.toContain("hoverExpandDelay=");
  });

  it("imports nothing the kit does not export", () => {
    const index = read("../../../../../../react/src/components/index.ts");
    for (const settings of MATRIX) {
      for (const name of kitImports(settings)) {
        expect(index, name).toContain(name);
      }
    }
    expect(kitImports({})[0]).toBe("StackCarousel");
  });

  it("prints a component the file the playground claims", () => {
    const code = snippet({});
    expect(code).toContain("function SprintDeck()");
    expect(code).toContain("<StackCarousel");
    expect(stageCode).toContain('filename="SprintDeck.tsx"');
    expect(code).not.toContain("import React from \"react\"");
  });

  it("prints no line references in its own comments", () => {
    for (const settings of MATRIX) {
      for (const comment of commentsOf(snippet(settings))) {
        expect(hasCitation(comment), comment).toBe(false);
      }
    }
  });

  it("carries the deck the stage is showing, not a longer one", () => {
    expect(snippet({ items: 3 })).toContain(`"Survey findings"`);
    expect(snippet({ items: 2 })).not.toContain(`"Survey findings"`);
    expect(snippet({ items: 0 })).toContain("const TASKS = [];");
  });
});

/* ── the keyboard table against the one handler in the file ────────────────── */

describe("the keyboard table only lists keys the file compares", () => {
  const handled = (): Set<string> => {
    const source = component();
    const keys = source.slice(source.indexOf("onKeyDown={event => {"));
    return new Set([...keys.matchAll(/event\.key === "([^"]+)"/g)].map((each) => each[1]));
  };

  it("lists exactly the keys the handler names, and no others", () => {
    const tabled = new Set(STACK_KEYS.flatMap((row) => row.keys).filter((key) => key !== "Tab"));
    const named = handled();
    for (const key of ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"]) {
      expect(named.has(key), key).toBe(true);
      expect(tabled.has(key), key).toBe(true);
    }
    for (const key of tabled) {
      if (key === "Enter" || key === "Space") continue;
      expect(named.has(key), `${key} is in the table but never compared`).toBe(true);
    }
  });

  it("has one key handler, on the region, and no invention beside it", () => {
    expect([...stripped(component()).matchAll(/onKeyDown=/g)]).toHaveLength(1);
    const source = component();
    expect(source).toContain('role="region"');
    expect(source).toContain('aria-roledescription="carousel"');
    expect(source).toContain("tabIndex={0}");
    for (const row of [...STACK_KEYS, ...STACK_KEYLESS]) {
      for (const key of ["PageUp", "PageDown", "Escape"]) {
        expect(row.keys.includes(key), key).toBe(false);
      }
    }
    expect(STACK_KEYLESS.every((row) => row.keys.length > 0)).toBe(true);
  });

  it("says what the handler refuses before it reads a key", () => {
    const source = component();
    expect(source).toContain("event.target !== event.currentTarget");
    expect(source).toContain("if (next !== null && items.length > 1)");
    expect(source).toContain("if (event.defaultPrevented || event.target");
  });

  it("keeps every key row's prose free of line references", () => {
    for (const row of [...STACK_KEYS, ...STACK_KEYLESS]) expect(hasCitation(row.action)).toBe(false);
  });
});

/* ── the API tables ────────────────────────────────────────────────────────── */

describe("the props tables describe the real interface", () => {
  it("covers every declared prop and every Panel pick, once each", () => {
    const named = TABLE_ROWS.map((row) => row.name);
    expect(named.sort()).toEqual([...declaredKeys(component(), "StackCarouselProps"), ...PANEL_PICKS].sort());
    expect(named).toContain("items");
    expect(new Set(named).size).toBe(named.length);
  });

  it("splits the API into the five tables the page renders", () => {
    expect(STACK_TABLES.map((table) => table.props)).toEqual([
      STACK_DECK_PROPS,
      STACK_GEOMETRY_PROPS,
      STACK_NAVIGATION_PROPS,
      STACK_EXPANSION_PROPS,
      STACK_SURFACE_PROPS,
    ]);
    for (const table of STACK_TABLES) expect(table.title.length).toBeGreaterThan(0);
    expect(pageCode).toContain("<PropsTable");
  });

  it("gives every row a type and a sentence of its own", () => {
    for (const row of TABLE_ROWS) {
      expect(row.name.length, "a row without a name").toBeGreaterThan(0);
      expect(row.type.length, row.name).toBeGreaterThan(0);
      expect(prose(row.description).length, row.name).toBeGreaterThan(10);
      expect(hasCitation(prose(row.description)), row.name).toBe(false);
    }
  });

  it("says the true thing about visibleCount and stackOffset", () => {
    const visible = STACK_GEOMETRY_PROPS.find((row) => row.name === "visibleCount");
    const offset = STACK_GEOMETRY_PROPS.find((row) => row.name === "stackOffset");
    if (!visible || !offset) throw new Error("the geometry table lost a row");
    expect(visible.type).toContain("number");
    expect(offset.type).toContain("number");
    const source = component();
    expect(source).toContain("Math.min(3, Math.trunc(visibleCount) || 1)");
    expect(source).toContain("Math.max(0, Number.isFinite(stackOffset) ? stackOffset : 12)");
    expect(`${prose(visible.description)} ${prose(offset.description)}`).toContain("three");
  });

  it("names the two defaults the file does not actually carry", () => {
    const source = component();
    expect(source).toContain("defaultActiveIndex = 0");
    expect(source).toContain("defaultExpanded = false");
    expect(source).toContain("transparency,");
    expect(source).toContain('tone: surfaceTone = "none"');
    const defaultExpanded = STACK_EXPANSION_PROPS.find((row) => row.name === "defaultExpanded");
    if (!defaultExpanded) throw new Error("the expansion table lost defaultExpanded");
    expect(defaultExpanded.description).toContain("expandable");
  });

  it("does not promise a key or a gesture the file does not wire", () => {
    const source = stripped(component()).replace(/onKeyDown=/g, "");
    expect(source).not.toContain("onKeyUp");
    expect(source).not.toContain("onDoubleClick");
    const wired = component();
    expect(wired).toContain('addEventListener("wheel"');
    expect(wired).toContain('addEventListener("touchmove"');
    expect(wired).toContain("{ passive: false }");
  });
});

/* ── the file's own words, and the catalogs that do not hold them ──────────── */

describe("the eight sentences belong to this file", () => {
  const literals = [
    REGION_LABEL_DEFAULT,
    PREV_LABEL_DEFAULT,
    NEXT_LABEL_DEFAULT,
    EXPAND_LABEL_DEFAULT,
    COLLAPSE_LABEL_DEFAULT,
    EMPTY_STATE_DEFAULT,
  ];

  it("speaks them itself, with no dictionary in sight", () => {
    const source = component();
    for (const literal of literals) expect(source, literal).toContain(`"${literal}"`);
    expect(source).toContain("`Item ${i + 1}`");
    expect(source).toContain("`Show ${label(i)}`");
    expect(source).not.toContain("useI18n");
    expect(/\bt\(/.test(source)).toBe(false);
    expect(source).not.toContain("../i18n/");
  });

  it("is nowhere in any of the five catalogs", () => {
    for (const [name, value] of CATALOGS) {
      const held = catalogValues(value);
      for (const literal of literals) {
        expect(held.includes(literal), `${literal} in ${name}`).toBe(false);
      }
      expect(held.includes(PEEK_LABEL_PREFIX), `${name} holds the peeking word`).toBe(false);
      expect(JSON.stringify(value).toLowerCase(), name).not.toContain("stackcarousel");
    }
  });

  it("leaves the word Item to the grid that does translate it", () => {
    const held = (value: unknown): boolean => catalogValues(value).includes(ITEM_LABEL_PREFIX);
    expect(held(EN_KIT_CATALOG)).toBe(true);
    expect(held(PT_KIT_CATALOG)).toBe(true);
    expect(held(DE_KIT_CATALOG)).toBe(false);
    expect(held(ES_KIT_CATALOG)).toBe(false);
    expect(held(FR_KIT_CATALOG)).toBe(false);
    const en = EN_KIT_CATALOG as unknown as Record<string, Record<string, Record<string, string>>>;
    const pt = PT_KIT_CATALOG as unknown as Record<string, Record<string, Record<string, string>>>;
    expect(en.kit.smartgrid.item).toBe(ITEM_LABEL_PREFIX);
    expect(pt.kit.smartgrid.item).toBe(ITEM_LABEL_PREFIX);
    expect(pageCode).toContain("smartgrid");
  });

  it("lists them on the page without paraphrase", () => {
    expect(STACK_COPY).toHaveLength(8);
    for (const row of STACK_COPY) {
      expect(row.where.length).toBeGreaterThan(5);
      expect(row.note.length).toBeGreaterThan(5);
      expect(hasCitation(row.note), row.text).toBe(false);
      expect(hasCitation(row.where), row.text).toBe(false);
      const bare = row.text.replace(/[`"]/g, "").replace(/\$\{[^}]*\}/g, "");
      expect(component()).toContain(bare.trim());
    }
    expect(pageCode).toContain("A11yCode");
    for (const name of [
      "REGION_LABEL_DEFAULT",
      "PREV_LABEL_DEFAULT",
      "NEXT_LABEL_DEFAULT",
      "EXPAND_LABEL_DEFAULT",
      "COLLAPSE_LABEL_DEFAULT",
      "EMPTY_STATE_DEFAULT",
    ]) {
      expect(pageCode, name).toContain(name);
    }
  });

  it("quotes the component verbatim, not from memory", () => {
    const source = component();
    for (const excerpt of LITERALS_EXCERPTS) {
      expect(source, excerpt).toContain(excerpt);
    }
    expect(LITERALS_EXCERPTS.length).toBeGreaterThan(15);
  });

  it("quotes the component's own surface and wrapping lines", () => {
    const source = component();
    for (const excerpt of THEME_EXCERPTS) {
      expect(source, excerpt).toContain(excerpt);
    }
    const surface = theme();
    for (const union of ["SURFACE_VARIANTS", "SURFACE_CORNERS", "SURFACE_PADDINGS"]) {
      expect(surface, union).toContain(union);
    }
    const code = LITERALS_CODE;
    expect(code).toContain("StackCarousel.tsx");
    expect(code).toContain(PEEK_LABEL_PREFIX);
    expect(code).toContain(ITEM_LABEL_PREFIX);
    expect(pageCode).toContain("filename=\"StackCarousel.tsx\"");
  });

  it("says which words an app cannot hand over", () => {
    expect(component()).toContain("aria-roledescription=\"carousel\"");
    expect(fixtureCode).toContain(`${PEEK_LABEL_PREFIX} \${label(i)}`);
    expect(fixtureCode).toContain(`${ITEM_LABEL_PREFIX} \${i + 1}`);
    expect(pageCode).toContain("aria-roledescription");
  });
});

/* ── the examples ──────────────────────────────────────────────────────────── */

describe("every example prints real props and honest comments", () => {
  const declared = () => declaredKeys(component(), "StackCarouselProps");

  it("uses only declared props, plus what Panel lends and the HTML it inherits", () => {
    const allowed = new Set([...declared(), ...PANEL_PICKS, "className", "key"]);
    for (const [name, code] of EXAMPLES) {
      for (const tag of tagsIn(code)) {
        for (const attribute of attrNames(tag)) {
          expect(allowed.has(attribute), `${name} prints ${attribute}`).toBe(true);
        }
      }
    }
  });

  it("imports the deck from the kit and default-exports one component", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).toContain("StackCarousel");
      expect(code, name).toContain("export default function");
      expect(code, name).not.toContain('import React from "react"');
    }
    expect(EXAMPLES).toHaveLength(7);
  });

  it("keeps line references out of its comments", () => {
    for (const [name, code] of EXAMPLES) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(comment), `${name}: ${comment}`).toBe(false);
      }
    }
  });

  it("shows the shapes the page claims it shows", () => {
    expect(finiteCode).toContain("loop={false}");
    expect(controlledDeckCode).toContain("activeIndex={active}");
    expect(controlledDeckCode).toContain("onActiveIndexChange={setActive}");
    expect(expandableDeckCode).toContain("onExpandedChange={setOpen}");
    expect(expandableDeckCode).toContain("showExpandButton");
    expect(hoverDeckCode).toContain("expandOnHover");
    expect(hoverDeckCode).toContain("hoverCollapseDelay={750}");
    expect(quietDeckCode).toContain("showStatus={false}");
    expect(quietDeckCode).toContain("showNavigators={false}");
    expect(customDeckCode).toContain("emptyState=");
    expect(customDeckCode).toContain("raisedSurface");
    expect(tasksCode).toContain("TASKS");
  });
});

/* ── the stage, the schema and the page agree with the file ────────────────── */

describe("the playground says what the component does", () => {
  it("keeps every reader-facing string free of line references", () => {
    const lines = [
      STAGE_HINT,
      ...STACK_FIELDS.map((each) => each.label),
      ...STACK_FIELDS.flatMap((each) => optionsOf(each).map((option) => option.label)),
      ...STACK_CONFIG.groups.map((group) => group.title),
    ];
    for (const line of lines) expect(hasCitation(line), line).toBe(false);
  });

  it("offers one knob per prop the stage can move", () => {
    const ids = STACK_FIELDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const name of [
      "items",
      "renderItem",
      "getItemKey",
      "getItemLabel",
      "emptyState",
      "visibleCount",
      "stackOffset",
      "loop",
      "activeIndex" in ids ? "activeIndex" : "active",
      "defaultActiveIndex",
      "wheel",
      "swipe",
      "showNavigators",
      "showStatus",
      "ariaLabel",
      "previousLabel",
      "nextLabel",
      "expandable",
      "defaultExpanded",
      "showExpandButton",
      "expandOnHover",
      "hoverExpandDelay",
      "hoverCollapseDelay",
      "expandLabel",
      "collapseLabel",
      "variant",
      "tone",
      "corner",
      "padding",
      "transparency",
      "raisedSurface",
    ]) {
      expect(ids, name).toContain(name);
    }
  });

  it("does not hide a control behind a claim the file does not make", () => {
    for (const field of STACK_FIELDS) {
      if (field.prop === null) continue;
      const name = field.prop ?? field.id;
      expect(declaredKeys(component(), "StackCarouselProps").concat(PANEL_PICKS), name).toContain(
        name,
      );
    }
  });

  it("keeps the stage's honest sentences in the stage", () => {
    expect(stageCode).toContain("data-stack-carousel-track");
    expect(stageCode).toContain("WheelEvent");
    expect(stageCode).toContain("changedTouches");
    expect(stageCode).toContain("MutationObserver");
    expect(fixtureCode).toContain("data-stack-rank");
    expect(fixtureCode).toContain('class~="invisible"');
    expect(schemaCode).toContain("expandable");
  });

  it("tells the reader the truths the tables cannot carry", () => {
    for (const claim of [
      "one key handler",
      "sr-only",
      "stackcarousel",
      "navigate",
      "Infinity",
      "ResizeObserver",
      "inert",
      "pointer-events: none",
      "armHover",
      "smartgrid",
      "emptyState",
      "aria-roledescription",
    ]) {
      expect(pageCode, claim).toContain(claim);
    }
  });

  it("names the numbers it quotes", () => {
    expect(pageCode).toContain("twenty-four");
    expect(pageCode).toContain("35");
    expect(pageCode).toContain("300");
    expect(hintFor(seeds({ items: 0 }))).toContain("navigate returns early below two items");
    expect(hintFor(seeds({ items: 1 }))).toContain("One card is not a deck");
    expect(hintFor(seeds({ showNavigators: false, showStatus: false }))).toContain(
      "polite live region",
    );
    expect(hintFor(seeds({ expandable: true, expandOnHover: true }))).toContain("still pointer");
  });
});
