/**
 * Guards for the Detail Item Card playground's Code view, and for every claim this
 * page makes about the component.
 *
 * Three sources of truth, none of them memory: what `dicCode` really prints, what
 * `DetailItemCardProps` really declares in `react/src/components/DetailItemCard.tsx`,
 * and what that file really does. The last one is where the findings are: the row's
 * whole keyboard identity is one boolean, so disabling a row removes the role, the
 * tab stop and the handler instead of announcing anything; the collapsed detail is
 * kept mounted and made unreachable with `inert`, never with `hidden`; the seven
 * surface props are forwarded to a `Panel` that the default `variant` never builds;
 * and the two sentences the component says are literals in a file that never asks
 * the dictionary for anything, while all five catalogs already hold both of them.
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
import { DIC_CONFIG, DIC_FIELDS, dicCode, hintFor } from "./detailItemCardPlayground";
import {
  BADGE_TEXTS,
  COLLAPSE_LABEL,
  DETAIL_COPY,
  DIC_BEHAVIOUR_PROPS,
  DIC_CONTENT_PROPS,
  DIC_KEYS,
  DIC_KEYLESS,
  DIC_LABELS,
  DIC_SURFACE_PROPS,
  DROPPED_WHEN_PLAIN,
  EXPAND_LABEL,
  HARD_CODED_COPY,
  HEADLINE,
  LIST_CAPTION,
  LITERALS_CODE,
  LITERALS_EXCERPTS,
  SPLITVIEW_EXCERPTS,
  STAGE_HINT,
  STRIP_CAPTION,
  SUBHEAD,
  THEME_EXCERPTS,
  TITLE_DEFAULT,
} from "./detailItemCardFixture";

import badgeAlignmentsCode from "./examples/BadgeAlignments.tsx?raw";
import cardStatesCode from "./examples/CardStates.tsx?raw";
import controlledCode from "./examples/Controlled.tsx?raw";
import plainVersusCardCode from "./examples/PlainVersusCard.tsx?raw";
import serviceListCode from "./examples/ServiceList.tsx?raw";
import pageCode from "./DetailItemCardPage.tsx?raw";
import stageCode from "./DetailItemCardPlayground.tsx?raw";
import fixtureCode from "./detailItemCardFixture.tsx?raw";
import schemaCode from "./detailItemCardPlayground.ts?raw";

/* ------------------------------------------------------------------ harness */

/** The options a field offers, whatever kind it turned out to be. */
const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of DIC_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return dicCode({ state, data: {}, h: createEmitter(DIC_CONFIG, state) });
};

/** The element itself, from `<DetailItemCard` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<DetailItemCard[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no card");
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
  throw new Error("the printed card never closes");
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

const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] =>
  attrNames(tagOf(changes));

/** Every printed card in a file, brace- and quote-aware, so a child's `/>` can
 *  never end a tag early. */
const tagsIn = (code: string): string[] => {
  const found: string[] = [];
  const opener = /<DetailItemCard[\s<]/g;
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
  { title: "queue-worker" },
  { subtitle: "" },
  { description: "" },
  { icon: "none" },
  { icon: "Database" },
  { badges: false },
  { badgesAlignment: "bottom" },
  { badgesAlignment: "bottom-end" },
  { detail: false },
  { expansion: "open" },
  { expansion: "closed" },
  { defaultExpanded: true },
  { clickable: true },
  { disabled: true },
  { clickable: true, disabled: true },
  { variant: "outlined" },
  { variant: "glass" },
  { variant: "glass", glassOpacity: "clear", vibrancy: "high", specularMode: "halo" },
  { variant: "elevated", corner: "rounded-xl", padding: "lg", raisedSurface: true },
  { variant: "outlined", transparency: "medium" },
  { tone: "emerald" },
  { corner: "rounded-xl" },
  { padding: "lg" },
  { specularMode: "classic" },
  {
    title: "reverse-proxy",
    subtitle: "Deployed 2 hours ago",
    badges: true,
    badgesAlignment: "bottom-end",
    detail: true,
    expansion: "open",
    clickable: true,
    variant: "glass",
    tone: "amber",
    corner: "rounded-lg",
    padding: "md",
    glassOpacity: "light",
    vibrancy: "low",
    specularMode: "none",
    transparency: "high",
    raisedSurface: true,
  },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/DetailItemCard.tsx");
const theme = (): string => read("../../../../../../common/theme/Theme.ts");
const splitView = (): string => read("../../../../../../react/src/components/SplitView.tsx");

const EXAMPLES: [string, string][] = [
  ["ServiceList.tsx", serviceListCode],
  ["BadgeAlignments.tsx", badgeAlignmentsCode],
  ["CardStates.tsx", cardStatesCode],
  ["Controlled.tsx", controlledCode],
  ["PlainVersusCard.tsx", plainVersusCardCode],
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

  it("prints one import line, and only the two components the demo uses", () => {
    expect(kitImports({ badges: false })).toEqual(["DetailItemCard"]);
    const withPill = kitImports();
    expect(withPill).toContain("DetailItemCard");
    expect(withPill).toContain("Pill");
    expect(withPill).toEqual([...withPill].sort());
  });

  it("keeps the badges node and the detail in step with their knobs", () => {
    const printed = snippet();
    expect(printed).toContain("<Pill");
    expect(printed).toContain(BADGE_TEXTS[0]);
    expect(printed).toContain(DETAIL_COPY);
    expect(snippet({ badges: false })).not.toContain("<Pill");
    expect(snippet({ detail: false })).not.toContain(DETAIL_COPY);
  });
});

/* ------------------------------------------------ only props that really exist */

describe("the printed attributes are the ones the component declares", () => {
  const declared = () => declaredKeys(component(), "DetailItemCardProps");

  it("prints nothing the interface has never heard of", () => {
    const allowed = new Set([...declared(), "className"]);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(allowed.has(name), `${name} for ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("declares exactly the twenty-one props the tables describe", () => {
    expect(declared()).toEqual([
      "title",
      "subtitle",
      "description",
      "icon",
      "badges",
      "badgesAlignment",
      "children",
      "defaultExpanded",
      "expanded",
      "onToggle",
      "onClick",
      "disabled",
      "variant",
      "tone",
      "corner",
      "padding",
      "glassOpacity",
      "transparency",
      "vibrancy",
      "specularMode",
      "raisedSurface",
    ]);
  });

  it("never prints the name of a knob the component does not own", () => {
    for (const settings of MATRIX) {
      for (const name of ["expansion", "clickable", "detail"]) {
        expect(attributesOf(settings), `${name} in ${JSON.stringify(settings)}`).not.toContain(name);
      }
    }
  });

  it("names the required one in every print, since it has no default", () => {
    for (const settings of MATRIX) {
      expect(attributesOf(settings), JSON.stringify(settings)).toContain("title");
    }
    expect(snippet()).toContain(`title="${TITLE_DEFAULT}"`);
    expect(snippet({ title: "queue-worker" })).toContain('title="queue-worker"');
  });
});

/* ------------------------------------------------------ what each knob prints */

describe("each knob prints what it promises", () => {
  it("hands the detail over only as the pair the component needs", () => {
    for (const held of ["open", "closed"]) {
      const printed = snippet({ expansion: held });
      expect(printed, held).toContain("expanded={expanded}");
      expect(printed, held).toContain("onToggle={(next) => setExpanded(next)}");
      expect(printed, held).toContain("const [expanded, setExpanded] = useState(true);");
    }
    // An `expanded` with no way to change it is a stuck card, so the demo never
    // prints one half of the pair without the other.
    expect(snippet()).not.toContain("expanded=");
    expect(snippet()).not.toContain("onToggle");
  });

  it("prints start-open only while the card still owns itself", () => {
    expect(snippet({ defaultExpanded: true })).toContain("defaultExpanded");
    expect(snippet()).not.toContain("defaultExpanded");
    expect(snippet({ expansion: "open", defaultExpanded: true })).not.toContain("defaultExpanded");
  });

  it("activates the row with a handler, never with a boolean", () => {
    expect(snippet({ clickable: true })).toContain("onClick={() => setSelected(");
    expect(snippet()).not.toContain("onClick");
  });

  it("draws the icon by registry name, or not at all", () => {
    expect(snippet({ icon: "Database" })).toContain('icon="Database"');
    expect(snippet({ icon: "none" })).not.toContain("icon=");
    expect(snippet()).toContain('icon="Container"');
  });

  it("aligns the badges only when they are not where the component puts them", () => {
    expect(snippet()).not.toContain("badgesAlignment");
    expect(snippet({ badgesAlignment: "bottom" })).toContain('badgesAlignment="bottom"');
    expect(snippet({ badgesAlignment: "bottom-end" })).toContain('badgesAlignment="bottom-end"');
  });

  it("keeps the surface props away from a variant that cannot read them", () => {
    const plain = snippet({ corner: "rounded-xl", padding: "lg", raisedSurface: true });
    expect(plain).not.toContain("corner=");
    expect(plain).not.toContain("padding=");
    expect(plain).not.toContain("raisedSurface");
    const carded = snippet({ variant: "elevated", corner: "rounded-xl", padding: "lg", raisedSurface: true });
    expect(carded).toContain('corner="rounded-xl"');
    expect(carded).toContain('padding="lg"');
    expect(carded).toContain("raisedSurface");
  });

  it("offers the treatment's own default as an answer, and prints nothing for it", () => {
    expect(snippet({ variant: "glass" })).not.toContain("specularMode");
    expect(snippet({ variant: "glass", specularMode: "halo" })).toContain('specularMode="halo"');
    expect(snippet({ transparency: "unset" })).not.toContain("transparency");
    expect(snippet({ transparency: "high" })).toContain('transparency="high"');
    expect(snippet({ variant: "glass", glassOpacity: "clear" })).toContain('glassOpacity="clear"');
    expect(snippet({ variant: "outlined", glassOpacity: "clear" })).not.toContain("glassOpacity");
  });

  it("prints the disabled row as one word, the way the prop reads", () => {
    expect(snippet({ disabled: true })).toContain("disabled");
    expect(snippet()).not.toContain("disabled");
  });

  it("says nothing the reader did not ask for, and never prints an empty expression", () => {
    for (const settings of MATRIX) {
      const printed = tagOf(settings);
      expect(printed, JSON.stringify(settings)).not.toMatch(/=\{\}/);
      expect(printed, JSON.stringify(settings)).not.toContain("undefined");
      expect(printed, JSON.stringify(settings)).not.toContain("null");
    }
  });

  it("prints a cleared subtitle as the empty string it is, which is how the line disappears", () => {
    // The emitter prints what the knob holds; the component gates the line on
    // truthiness, so `subtitle=""` is the row with no subtitle rather than a
    // row with an empty one. Both halves of that are worth seeing at once.
    expect(snippet({ subtitle: "" })).toContain('subtitle=""');
    expect(component()).toContain("{subtitle && (");
    expect(component()).toContain("{description && (");
  });

  it("keeps the hint honest about the state it describes, without citing a file", () => {
    expect(hintFor(seeds())).toContain("Panel");
    expect(hintFor(seeds({ clickable: true, disabled: true }))).toContain("aria-disabled");
    expect(hintFor(seeds({ expansion: "open", variant: "glass" }))).toContain("controlled");
    expect(hintFor(seeds({ detail: false, variant: "glass" }))).toContain("disclosure");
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
    const allowed = new Set([...declaredKeys(component(), "DetailItemCardProps"), "className", "key"]);
    for (const [name, code] of EXAMPLES) {
      for (const tag of tagsIn(code)) {
        for (const attribute of attrNames(tag)) {
          expect(allowed.has(attribute), `${attribute} in ${name}`).toBe(true);
        }
      }
    }
  });

  it("has at least one card in every example, so none of them is decoration", () => {
    for (const [name, code] of EXAMPLES) {
      expect(tagsIn(code).length, name).toBeGreaterThan(0);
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
    expect(tag).toContain("expanded={expanded}");
    expect(tag).toContain("onToggle=");
  });

  it("shows plain beside carded rows with identical surface props, which is the point", () => {
    const [, plain] = EXAMPLES.find(([name]) => name === "PlainVersusCard.tsx") ?? [];
    expect(plain).toBeDefined();
    // One printed card, four cases: the file maps over the variants so the only
    // difference between the four rows on screen is the variant itself.
    const tags = tagsIn(plain ?? "");
    expect(tags).toHaveLength(1);
    expect(tags[0]).toContain('corner="rounded-xl"');
    expect(tags[0]).toContain('padding="lg"');
    expect(tags[0]).toContain("variant={one.variant}");
    for (const variant of ['variant: "plain"', 'variant: "outlined"', 'variant: "elevated"', 'variant: "glass"']) {
      expect(plain, variant).toContain(variant);
    }
  });
});

/* --------------------------------------------------------- the API, row by row */

describe("the props tables are the API", () => {
  const tables: [string, PropDoc[]][] = [
    ["Content", DIC_CONTENT_PROPS],
    ["Behaviour", DIC_BEHAVIOUR_PROPS],
    ["Surface", DIC_SURFACE_PROPS],
  ];

  it("covers every declared prop exactly once", () => {
    const named = tables.flatMap(([, rows]) => rows.map((row) => row.name));
    expect(named).toHaveLength(new Set(named).size);
    expect([...named].sort()).toEqual([...declaredKeys(component(), "DetailItemCardProps")].sort());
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
    const quoted: [string, string][] = [
      ["variant", '"plain"'],
      ["padding", '"sm"'],
      ["badgesAlignment", '"right"'],
      ["defaultExpanded", "false"],
      ["disabled", "false"],
      ["raisedSurface", "false"],
    ];
    for (const [name, value] of quoted) {
      expect(source, name).toContain(`${name} = ${value},`);
    }
    expect(source).toContain("tone: surfaceTone = \"none\",");
    expect(source).toContain("corner = DEFAULT_SURFACE_CORNER,");
  });

  it("gives a default only to props that have one", () => {
    for (const [, rows] of tables) {
      for (const row of rows) {
        if (row.default === undefined) continue;
        expect(
          ["\"plain\"", "\"sm\"", "\"right\"", "\"none\"", "\"rounded-md\"", "false", "0"].some(
            (shape) => row.default?.includes(shape) === true || /^\d+$/.test(row.default ?? ""),
          ),
          `${row.name} says ${row.default}`,
        ).toBe(true);
      }
    }
  });
});

/* ------------------------------------------------- the keyboard table is a reading */

describe("the keyboard table reports only what the file installs", () => {
  it("lists exactly the keys the handler compares against, plus the browser's own", () => {
    const keys = DIC_KEYS.flatMap((row) => row.keys);
    expect(keys.sort()).toEqual(["Enter", "Space", "Tab"].sort());
    const source = component();
    expect(source).toContain('event.key === "Enter"');
    expect(source).toContain('event.key === " "');
    expect(source).toContain("tabIndex={interactive ? 0 : undefined}");
  });

  it("names no row twice, which is the table's own key", () => {
    const rows = [...DIC_KEYS, ...DIC_KEYLESS].map((row) => row.keys.join("+"));
    expect(rows).toHaveLength(new Set(rows).size);
  });

  it("promises no key the component does not answer", () => {
    const source = component();
    for (const key of ["Escape", "ArrowDown", "ArrowUp", "Home", "End"]) {
      expect(source).not.toContain(`event.key === "${key}"`);
    }
    expect(DIC_KEYLESS.length).toBeGreaterThan(0);
  });

  it("says what the guard really guards, and proves it against the source", () => {
    const source = component();
    expect(source).toContain("if (event.target !== event.currentTarget) return;");
    expect(source).toContain("event.preventDefault();");
    expect(source).toContain("event.stopPropagation();");
    expect(stripped(source)).toContain("onClick?.()");
  });
});

/* ---------------------------------------------------------- the aria it writes */

describe("the label table is a reading of the rendered markup", () => {
  it("makes the row a button only while it is interactive", () => {
    const source = component();
    expect(source).toContain("const interactive = Boolean(onClick) && !disabled;");
    expect(source).toContain('role={interactive ? "button" : undefined}');
    expect(source).toContain("aria-labelledby={interactive ? titleId : undefined}");
    expect(source).toContain("aria-disabled={disabled || undefined}");
  });

  it("hides the collapsed detail with inert, never with hidden", () => {
    const source = component();
    expect(source).toContain("{...(isExpanded ? {} : ({ inert: true } as Record<string, unknown>))}");
    expect(source).toContain("aria-hidden={!isExpanded || undefined}");
    expect(source).toContain('style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}');
    expect(source).not.toContain("hidden={!isExpanded}");
  });

  it("makes the open detail a landmark named by the same title", () => {
    const source = component();
    expect(source).toContain('role="region"');
    expect(source).toContain("aria-controls={detailId}");
    expect(source).toContain("aria-expanded={isExpanded}");
    expect(source).toContain("aria-labelledby={titleId}");
    expect(source).toContain("aria-labelledby={interactive ? titleId : undefined}");
  });

  it("says nothing in the table that the file does not do", () => {
    for (const row of DIC_LABELS) {
      expect(row.node.length).toBeGreaterThan(0);
      expect(row.said.split(/\s+/).length).toBeGreaterThan(1);
      expect(row.when.split(/\s+/).length).toBeGreaterThan(4);
      expect(hasCitation(`${row.said} ${row.when}`)).toBe(false);
    }
  });
});

/* --------------------------------------------------------- the two sentences */

describe("the strings the component owns", () => {
  it("are the only two it says", () => {
    const source = component();
    expect(source).toContain('srLabel={isExpanded ? "Collapse details" : "Expand details"}');
    for (const row of HARD_CODED_COPY) {
      expect(source).toContain(`"${row.text}"`);
    }
    expect(HARD_CODED_COPY.map((row) => row.text)).toEqual([EXPAND_LABEL, COLLAPSE_LABEL]);
  });

  it("live in a file that never asks the dictionary for anything", () => {
    const source = component();
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain('t("kit.');
  });

  it("are already translated for somebody else", () => {
    for (const [name, value] of CATALOGS) {
      expect(catalog(value, ["kit", "splitview", "expandDetails"]), name).toBeTruthy();
      expect(catalog(value, ["kit", "splitview", "collapseDetails"]), name).toBeTruthy();
    }
    expect(catalog(EN_KIT_CATALOG, ["kit", "splitview", "expandDetails"])).toBe(EXPAND_LABEL);
    expect(catalog(EN_KIT_CATALOG, ["kit", "splitview", "collapseDetails"])).toBe(COLLAPSE_LABEL);
    expect(catalog(DE_KIT_CATALOG, ["kit", "splitview", "expandDetails"])).not.toBe(EXPAND_LABEL);
    expect(splitView()).toContain('t("kit.splitview.expandDetails")');
  });

  it("have no namespace of their own to move into", () => {
    for (const [name, value] of CATALOGS) {
      const kit = (value as { kit: Record<string, unknown> }).kit;
      expect(Object.keys(kit).filter((key) => /detail/i.test(key)), name).toEqual([]);
      const all = catalogValues(value);
      if (name === "en") expect(all, name).toContain(EXPAND_LABEL);
      else expect(all, name).not.toContain(EXPAND_LABEL);
    }
  });

  it("keep their note honest about who does translate them", () => {
    expect(HARD_CODED_COPY.some((row) => row.note.includes("kit.splitview"))).toBe(true);
    for (const row of HARD_CODED_COPY) {
      expect(row.note.split(/\s+/).length).toBeGreaterThan(8);
      expect(hasCitation(`${row.where} ${row.note}`)).toBe(false);
    }
  });
});

/* ------------------------------------------------------------ verbatim quotes */

describe("every quoted line is in the file it cites", () => {
  it("quotes the component word for word", () => {
    const source = component();
    for (const line of LITERALS_EXCERPTS) expect(source, line).toContain(line);
    for (const line of LITERALS_CODE.split("\n")) {
      if (line.startsWith("//")) continue;
      expect(source, line).toContain(line);
    }
  });

  it("quotes the theme for the defaults it borrows", () => {
    const source = theme();
    for (const line of THEME_EXCERPTS) expect(source, line).toContain(line);
  });

  it("quotes the sibling that translates the same two phrases", () => {
    const source = splitView();
    for (const line of SPLITVIEW_EXCERPTS) expect(source, line).toContain(line);
  });

  it("names the surface props the plain wrapper throws away, and where they go", () => {
    const source = component();
    const early = source.indexOf('if (variant === "plain") {');
    const panel = source.indexOf("<Panel");
    expect(early).toBeGreaterThan(-1);
    expect(panel).toBeGreaterThan(early);
    for (const name of DROPPED_WHEN_PLAIN) {
      expect(source, name).toContain(`${name}={${name}}`);
      expect(source.indexOf(`${name}={${name}}`), name).toBeGreaterThan(early);
    }
  });
});

/* ----------------------------------------------- nothing a reader reads carries a citation */

describe("the reader-facing text is clean", () => {
  it("keeps line references out of every control label, title and option", () => {
    const cited: string[] = [];
    for (const group of DIC_CONFIG.groups) {
      if (hasCitation(group.title)) cited.push(`group:${group.id}`);
    }
    for (const field of DIC_FIELDS) {
      if (hasCitation(field.label)) cited.push(`field:${field.id}`);
      for (const option of optionsOf(field)) {
        if (hasCitation(option.label)) cited.push(`option:${field.id}:${option.value}`);
      }
    }
    expect(cited).toEqual([]);
  });

  it("keeps them out of the stage captions too", () => {
    for (const text of [STRIP_CAPTION, HEADLINE, SUBHEAD, LIST_CAPTION, STAGE_HINT, TITLE_DEFAULT]) {
      expect(hasCitation(text)).toBe(false);
    }
  });

  it("keeps them out of every comment in the files a reader can open", () => {
    const files: [string, string][] = [
      ["DetailItemCardPage.tsx", pageCode],
      ["DetailItemCardPlayground.tsx", stageCode],
      ["detailItemCardPlayground.ts", schemaCode],
      ["detailItemCardFixture.tsx", fixtureCode],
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

  it("names the three doors a reader can fall through", () => {
    for (const claim of [
      "aria-disabled",
      "the tab stop",
      "0fr",
      "inert",
      "typeof expanded === \"boolean\"",
      "defaultExpanded",
      "onToggle",
      "Boolean(children)",
      "event.target !== event.currentTarget",
      "stopPropagation",
    ]) {
      expect(page(), claim).toContain(claim);
    }
  });

  it("says which variant is the default and what that costs", () => {
    const source = page();
    expect(source).toContain("the default is <C>plain</C>");
    // The seven names are printed from the fixture's list rather than retyped, so
    // the page and the emitter can never disagree about which props are dropped.
    expect(source).toContain("DROPPED_WHEN_PLAIN.map");
    expect(DROPPED_WHEN_PLAIN).toHaveLength(7);
  });

  it("points the two literals at the catalog that already holds them", () => {
    const source = page();
    expect(source).toContain("kit.splitview.expandDetails");
    expect(source).toContain("kit.splitview.collapseDetails");
    expect(source).toContain("SplitView");
    expect(source).toContain("EXPAND_LABEL");
    expect(source).toContain("COLLAPSE_LABEL");
    expect(EXPAND_LABEL).toBe("Expand details");
    expect(COLLAPSE_LABEL).toBe("Collapse details");
  });

  it("tells the reader that a collapsed detail is still in the document", () => {
    expect(page()).toContain("in the document");
    expect(page()).toContain("not by <C>hidden</C>");
  });
});
