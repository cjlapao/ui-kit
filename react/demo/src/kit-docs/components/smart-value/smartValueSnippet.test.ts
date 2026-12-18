/**
 * Guards for the Smart Value playground's Code view, and for every claim this page
 * makes about the component and its model.
 *
 * Three sources of truth, none of them memory: what `smartValueCode` really prints,
 * what the interfaces really declare in `react/src/components/` and
 * `common/types/`, and what the five catalogs really contain. The findings worth
 * guarding are that the only key handler in the whole component is the one the
 * browser supplies, that the badges ask the dictionary while `SmartValue` writes
 * its toggle's words as literals, that the mask lives on the badge's face and not
 * in its `title`, that `unknown` cannot exist without a group, and that the
 * `groups` literal and the `resolve` function the snippet prints are the same
 * objects the preview is rendering.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  SMART_VALUE_CONFIG,
  DATA,
  FIELDS,
  GROUPS,
  resolverSource,
  smartValueCode,
  smartValueHintFor,
  smartValuePropsOf,
} from "./smartValuePlayground";
import {
  CALLER_VALUE,
  ENGLISH_ONLY,
  EXCERPT_GROUPS,
  GROUP_ID,
  NEVER_TRANSLATED,
  QUOTE_FILES,
  SEEDS,
  STAGE_HINT,
  TRANSLATED,
  VALUE_KEYLESS,
  VALUE_KEYS,
  VALUE_TABLES,
  VALUE_TABLE_TITLES,
  VALUE_TEXT,
} from "./smartValueFixture";

import eyeCode from "./examples/Eye.tsx?raw";
import resolverCode from "./examples/Resolver.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import pageCode from "./SmartValuePage.tsx?raw";
import stageCode from "./SmartValuePlayground.tsx?raw";
import fixtureCode from "./smartValueFixture.tsx?raw";
import schemaCode from "./smartValuePlayground.ts?raw";

/* ------------------------------------------------------------------ harness */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const FILES = {
  value: "../../../../../src/components/SmartValue.tsx",
  parts: "../../../../../src/components/SmartVariableParts.tsx",
  model: "../../../../../../common/utils/smartVariables.ts",
  input: "../../../../../src/components/SmartInput.tsx",
  button: "../../../../../src/components/IconButton.tsx",
  types: "../../../../../../common/types/Variables.ts",
} as const;

const CATALOGS: [string, unknown][] = [
  ["de", DE_KIT_CATALOG],
  ["en", EN_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

const catalogEntry = (catalog: unknown, dotted: string): unknown =>
  dotted
    .split(".")
    .reduce<unknown>(
      (node, key) =>
        node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined,
      catalog,
    );

const catalogValues = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(catalogValues);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(catalogValues);
  }
  return [];
};

const commentsOf = (code: string): string[] => [
  ...(code.match(/\/\/[^\n]*/g) ?? []),
  ...(code.match(/\/\*[\s\S]*?\*\//g) ?? []),
];

/** The body of an exported interface, brace-matched at column zero. */
const interfaceBody = (source: string, name: string): string => {
  const start = source.indexOf(`export interface ${name}`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const rest = source.slice(start);
  const end = rest.indexOf("\n}");
  if (end < 0) throw new Error(`${name} never closes`);
  return rest.slice(0, end);
};

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

/** The same resolution `usePlayground` hands the preview and the Code view. */
const dataOf = (state: PlaygroundState): Record<string, unknown> => {
  const data: Record<string, unknown> = {};
  for (const source of DATA) {
    data[source.id] =
      typeof source.value === "function"
        ? (source.value as (state: PlaygroundState) => unknown)(state)
        : source.value;
  }
  return data;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return smartValueCode({ state, data: dataOf(state), h: createEmitter(SMART_VALUE_CONFIG, state) });
};

/** The `<SmartValue … />` element, from its name to its closing bracket. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<SmartValue[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no <SmartValue>");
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
  throw new Error("the printed <SmartValue> never closes");
};

/** The attribute names a printed tag carries, with comments and braces emptied. */
const attrNames = (raw: string): string[] => {
  const tag = raw.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    // The opening quote and both braces survive so `value="…"` and `groups={…}`
    // still read as attributes; what is dropped is only what sits between them.
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      flat += char;
      continue;
    }
    if (char === "{") {
      depth += 1;
      flat += char;
      continue;
    }
    if (char === "}") {
      depth -= 1;
      flat += char;
      continue;
    }
    if (depth === 0) flat += char;
  }
  return Array.from(flat.matchAll(/([A-Za-z][A-Za-z0-9_]*)=(?:"|{)|\s([A-Za-z][A-Za-z0-9_]*)[\s>\/]/g)).map(
    (found) => found[1] ?? found[2] ?? "",
  );
};

/** The props `SmartValueProps` declares, straight out of the component's file. */
const realSmartValueProps = (): string[] => {
  const body = interfaceBody(read(FILES.value), "SmartValueProps");
  return Array.from(body.matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm)).map((m) => m[1]);
};

/* ------------------------------------------------- the snippet it prints */

describe("the snippet", { timeout: 30000 }, () => {
  it("imports the component the reader is looking at", () => {
    expect(snippet()).toContain('import { SmartValue } from "@cjlapao/ui-kit"');
  });

  it("hoists the group the preview is rendering, as a literal", () => {
    const code = snippet();
    expect(code).toContain(`const GROUPS = [`);
    expect(code).toContain(`id: "${GROUP_ID}"`);
    expect(code).toContain('label: "Environment"');
    expect(code).toContain('tone: "violet"');
    expect(code).toContain("groups={GROUPS}");
  });

  it("declares the same definitions the stage's badges resolved against", () => {
    const code = snippet();
    for (const key of ["REGION", "EMPTY", "SECRET", "BOOT"]) {
      expect(code, key).toContain(`key: "${key}"`);
    }
    expect(code).toContain('key: "Timeout"');
    expect(code).not.toContain('key: "NOPE"');
  });

  it("prints the string verbatim, braces and all", () => {
    expect(snippet()).toContain(`value="${VALUE_TEXT}"`);
  });

  it("prints nothing at the defaults the props already carry", () => {
    const tag = tagOf();
    for (const absent of ["defaultViewMode", "flagMissing", "tone=", "alwaysShowToggle", "resolve="]) {
      expect(tag, absent).not.toContain(absent);
    }
  });

  it("prints the view it was told to open on", () => {
    expect(tagOf({ defaultViewMode: "value" })).toContain('defaultViewMode="value"');
  });

  it("prints the inverse of a default-true prop as ={false}, never as a bare flag", () => {
    const tag = tagOf({ flagMissing: false });
    expect(tag).toContain("flagMissing={false}");
  });

  it("prints a default-false prop as a bare flag, never as ={true}", () => {
    const tag = tagOf({ alwaysShowToggle: true });
    expect(tag).toMatch(/alwaysShowToggle[\s>\/]/);
    expect(tag).not.toContain("alwaysShowToggle={true}");
  });

  it("prints the eye's colour only when it is not the blue the prop defaults to", () => {
    expect(tagOf({ tone: "violet" })).toContain('tone="violet"');
    expect(tagOf({ tone: "blue" })).not.toContain("tone=");
  });

  it("drops the const and the attribute together when the group is switched off", () => {
    const code = snippet({ groupsOn: false });
    expect(code).not.toContain("const GROUPS");
    expect(code).not.toContain("groups={GROUPS}");
  });

  it("drops a definition the reader withdrew, rather than leaving a stale one", () => {
    const code = snippet({ hasSecret: false });
    expect(code).not.toContain('key: "SECRET"');
    expect(code).toContain('key: "REGION"');
  });

  it("paints the group's tone into the literal it prints", () => {
    expect(snippet({ groupTone: "emerald" })).toContain('tone: "emerald"');
  });

  it("prints the page's resolver as a function, not as a placeholder", () => {
    const code = snippet({ customResolve: true, resolveState: "runtime" });
    expect(code).toContain("const resolve = (variable) =>");
    expect(code).toContain("resolve={resolve}");
    expect(code).toContain(`state: "runtime"`);
    expect(code).toContain(CALLER_VALUE);
  });

  it("prints the answer the control was set to, in both places", () => {
    for (const answer of ["resolved", "runtime", "missing"] as const) {
      const code = snippet({ customResolve: true, resolveState: answer });
      expect(code, answer).toContain(`state: "${answer}"`);
      expect(code, answer).toBe(snippet({ customResolve: true, resolveState: answer }));
    }
  });

  it("prints no resolver at all until one is handed in", () => {
    const code = snippet();
    expect(code).not.toContain("const resolve");
    expect(code).not.toContain("resolve={resolve}");
  });

  it("prints the label and the note that say where the fixture came from", () => {
    const code = snippet();
    expect(code).toContain("// The variables the app offers");
    expect(code).toContain("the group's id is what a token's middle segment has to name");
  });

  it("carries no source citation in its own comments", () => {
    const cases: Partial<PlaygroundState>[] = [
      {},
      { customResolve: true },
      { groupsOn: false },
      { flagMissing: false, alwaysShowToggle: true, defaultViewMode: "value" },
    ];
    for (const changes of cases) {
      for (const comment of commentsOf(snippet(changes))) {
        expect(hasCitation(comment), comment).toBe(false);
      }
    }
  });

  it("prints attributes the component actually accepts", () => {
    const real = new Set(realSmartValueProps());
    for (const changes of [{}, { customResolve: true }, { tone: "rose", alwaysShowToggle: true }]) {
      for (const name of attrNames(tagOf(changes))) {
        expect(real.has(name), `${name} is not a prop of SmartValue`).toBe(true);
      }
    }
  });

  it("prints exactly the props the stage is rendering", () => {
    for (const changes of [{}, { customResolve: true }, { flagMissing: false }]) {
      const state = seeds(changes);
      const printed = new Set(attrNames(tagOf(changes)));
      const rendered = Object.keys(smartValuePropsOf(state, dataOf(state)));
      expect([...printed].sort()).toEqual(rendered.sort());
    }
  });
});

/* ------------------------------------------------ the tables against source */

describe("the prop tables", { timeout: 30000 }, () => {
  const valueSource = read(FILES.value);
  const partsSource = read(FILES.parts);
  const typesSource = read(FILES.types);

  it("names only props the three interfaces really declare", () => {
    const declared = new Set([
      ...Array.from(
        interfaceBody(valueSource, "SmartValueProps").matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm),
      ).map((m) => m[1]),
      ...Array.from(
        interfaceBody(partsSource, "SmartVariableBadgeProps").matchAll(
          /^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm,
        ),
      ).map((m) => m[1]),
      ...Array.from(
        interfaceBody(partsSource, "SmartValuePartsProps").matchAll(
          /^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm,
        ),
      ).map((m) => m[1]),
      ...Array.from(
        interfaceBody(typesSource, "SmartVariableGroup").matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm),
      ).map((m) => m[1]),
      ...Array.from(
        interfaceBody(typesSource, "SmartVariableDefinition").matchAll(
          /^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm,
        ),
      ).map((m) => m[1]),
      "…",
    ]);
    for (const table of VALUE_TABLES) {
      for (const row of table) {
        const heads = String(row.name).split(",").map((each) => each.trim());
        for (const head of heads) {
          expect(declared.has(head), `${row.name} is not declared`).toBe(true);
        }
      }
    }
  });

  it("leaves no declared prop of SmartValue out of the first table", () => {
    const printed = new Set(
      VALUE_TABLES[0].flatMap((row) => String(row.name).split(",").map((each) => each.trim())),
    );
    for (const prop of realSmartValueProps()) {
      expect(printed.has(prop), `${prop} is undocumented`).toBe(true);
    }
  });

  it("documents every field of the group and its definitions", () => {
    const printed = new Set(
      VALUE_TABLES[2].flatMap((row) => String(row.name).split(",").map((each) => each.trim())),
    );
    for (const source of [typesSource]) {
      for (const name of ["SmartVariableGroup", "SmartVariableDefinition"]) {
        for (const match of interfaceBody(source, name).matchAll(
          /^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm,
        )) {
          expect(printed.has(match[1]), `${match[1]} is undocumented`).toBe(true);
        }
      }
    }
  });

  it("states the defaults the component's own destructuring carries", () => {
    const rows = new Map(VALUE_TABLES[0].map((row) => [row.name, row]));
    expect(rows.get("groups")?.default).toBe("[]");
    expect(valueSource).toContain("groups = []");
    expect(rows.get("defaultViewMode")?.default).toBe('"token"');
    expect(valueSource).toContain('defaultViewMode = "token"');
    expect(valueSource).toContain("flagMissing = true");
    expect(valueSource).toContain('tone = "blue"');
    expect(partsSource).toContain('mode = "token"');
  });

  it("says the parts component is the badge with a value instead of a variable", () => {
    expect(partsSource).toContain('Omit<\n  SmartVariableBadgeProps,\n  "variable"\n>');
    const row = VALUE_TABLES[1].find((each) => each.name === "…");
    expect(String(row?.description)).toContain("Omit<SmartVariableBadgeProps");
  });

  it("keeps the three tables the page renders distinct", () => {
    expect(VALUE_TABLE_TITLES).toHaveLength(3);
    expect(VALUE_TABLES).toHaveLength(3);
    for (const table of VALUE_TABLES) {
      expect(new Set(table.map((row) => row.name)).size).toBe(table.length);
    }
  });
});

/* ------------------------------------------------------ the keyboard tables */

describe("the keyboard tables", { timeout: 30000 }, () => {
  const valueSource = read(FILES.value);
  const partsSource = read(FILES.parts);
  const buttonSource = read(FILES.button);

  it("claims no key the component does not implement", () => {
    const handled = new Set(
      [...valueSource, ...partsSource].length > 0
        ? Array.from(
            new Set([
              ...[valueSource, partsSource].flatMap((source) => [
                ...Array.from(source.matchAll(/(?:event\.)?key\s*===\s*"([^"]*)"/g)).map((m) => m[1]),
                ...Array.from(source.matchAll(/onKey(?:Down|Up|Press)\s*=/g)).map(() => "ANY"),
              ]),
            ]),
          )
        : [],
    );
    expect(handled.size).toBe(0);
  });

  it("names only the keys a native button answers to", () => {
    const keys = new Set(VALUE_KEYS.flatMap((binding) => binding.keys));
    for (const key of keys) {
      expect(["Tab", "Enter", "Space"].includes(key), key).toBe(true);
    }
    expect(keys.has("Tab")).toBe(true);
  });

  it("says plainly that nothing reads a key, and means it", () => {
    expect(VALUE_KEYLESS.some((binding) => String(binding.action).includes("reads no keys"))).toBe(
      true,
    );
    expect(VALUE_KEYS.some((binding) => String(binding.action).includes("<button type=\"button\">"))).toBe(
      true,
    );
  });

  it("grounds the accessible name in the button component's own contract", () => {
    expect(buttonSource).toContain('type = "button"');
    expect(buttonSource).toContain("aria-label={computedAriaLabel}");
    expect(buttonSource).toContain("const computedAriaLabel = ariaLabel ?? srLabel;");
  });

  it("keeps the eye's reveal in the table's own words", () => {
    const action = VALUE_KEYS.map((binding) => String(binding.action)).join(" ");
    expect(action).toContain("native button");
    expect(action).toContain("focusable");
    expect(valueSource).toContain("group-focus-within:opacity-100");
  });
});

/* ------------------------------------------------------------- the i18n story */

describe("the internationalization claims", { timeout: 30000 }, () => {
  it("lists keys that exist in all five catalogs", () => {
    for (const [language, catalog] of CATALOGS) {
      for (const row of TRANSLATED) {
        expect(
          catalogEntry(catalog, row.owner),
          `${row.owner} missing from ${language}`,
        ).toBeDefined();
      }
    }
  });

  it("quotes the English catalog's own words, not a paraphrase", () => {
    for (const row of TRANSLATED) {
      expect(catalogEntry(EN_KIT_CATALOG, row.owner), row.owner).toBe(row.text);
    }
  });

  it("keeps the badge asking the dictionary", () => {
    const parts = read(FILES.parts);
    for (const key of ["notFound", "emptyValue", "noSuchVariable", "noValue", "resolvesTo"]) {
      expect(parts, key).toContain(`t("kit.smartinput.${key}"`);
    }
  });

  it("catches the read-only value not asking for the two strings its twin asks for", () => {
    const value = read(FILES.value);
    const input = read(FILES.input);
    expect(value).toContain('srLabel={viewMode === "token" ? "Show values" : "Show tokens"}');
    expect(value).toContain('tooltip={viewMode === "token" ? "Show values" : "Show tokens"}');
    expect(value).not.toMatch(/useKitT|\bt\(\s*"kit\./);
    expect(input).toContain('"kit.smartinput.showValues"');
    expect(input).toContain('"kit.smartinput.showTokens"');
  });

  it("has no smartvalue namespace to find, in any language", () => {
    for (const [language, catalog] of CATALOGS) {
      expect(catalogEntry(catalog, "kit.smartvalue"), language).toBeUndefined();
      for (const key of NEVER_TRANSLATED) {
        expect(catalogEntry(catalog, key), `${key} in ${language}`).toBeUndefined();
      }
      for (const value of catalogValues(catalog)) {
        expect(value, `${language} smuggles the namespace`).not.toContain("kit.smartvalue.");
      }
    }
  });

  it("names the copy the components write in English, and can prove each one", () => {
    const parts = read(FILES.parts);
    const model = read(FILES.model);
    const button = read(FILES.button);
    expect(parts).toContain('const prefix = variable.type === "env" ? "ENV" : "VAR";');
    expect(parts).toContain('return "••••••";');
    expect(model).toContain("return { value: `[${definition.key}]`, state: \"runtime\" };");
    expect(button).toContain('"Icon button"');
    expect(ENGLISH_ONLY.map((row) => row.key)).toContain("the mask");
  });

  it("keeps the mask on the badge's face and out of the title's reach", () => {
    const parts = read(FILES.parts);
    const title = parts.slice(parts.indexOf("const title = (() =>"), parts.indexOf("const flagged"));
    expect(title).not.toContain("••••••");
    expect(title).toContain("value: resolution.value");
  });
});

/* ------------------------------------------------------------------ excerpts */

describe("the quotations", { timeout: 30000 }, () => {
  const byName: Record<string, string> = {
    [QUOTE_FILES.model]: read(FILES.model),
    [QUOTE_FILES.parts]: read(FILES.parts),
    [QUOTE_FILES.value]: read(FILES.value),
    [QUOTE_FILES.input]: read(FILES.input),
    [QUOTE_FILES.button]: read(FILES.button),
  };

  it("quotes lines the named file still contains, every one of them", () => {
    for (const [title, lines, file] of EXCERPT_GROUPS) {
      const source = byName[file];
      expect(source, `no such quoted file: ${file}`).toBeDefined();
      for (const line of lines) {
        if (!line.trim()) continue;
        expect(source.includes(line), `${title}: ${line}`).toBe(true);
      }
    }
  });

  it("quotes at least one block per file it names", () => {
    const files = new Set(EXCERPT_GROUPS.map(([, , file]) => file));
    for (const file of Object.values(QUOTE_FILES)) {
      expect(files.has(file), file).toBe(true);
    }
  });

  it("titles its blocks without pointing at a line number", () => {
    for (const [title, , file] of EXCERPT_GROUPS) {
      expect(hasCitation(title), title).toBe(false);
      expect(hasCitation(file), file).toBe(false);
    }
  });
});

/* ---------------------------------------------------------- the fixture data */

describe("the fixture's own claims", { timeout: 30000 }, () => {
  it("files every lever under a control group that is used and cited nowhere", () => {
    expect(GROUPS.length).toBeGreaterThan(1);
    expect(new Set(GROUPS.map((group) => group.id)).size).toBe(GROUPS.length);
    const used = new Set(FIELDS.map((field) => field.group).filter(Boolean));
    for (const group of GROUPS) {
      expect(group.title.trim().length, group.id).toBeGreaterThan(0);
      expect(hasCitation(group.title), group.title).toBe(false);
      expect(used.has(group.id), `${group.id} holds nothing`).toBe(true);
    }
  });

  it("keeps the fourteen levers addressable, grouped and cited nowhere", () => {
    expect(FIELDS).toHaveLength(14);
    expect(new Set(FIELDS.map((field) => field.id)).size).toBe(FIELDS.length);
    const groups = new Set(GROUPS.map((group) => group.id));
    for (const field of FIELDS) {
      if (field.group) expect(groups.has(field.group), `${field.id} is orphaned`).toBe(true);
      expect(hasCitation(field.label), field.label).toBe(false);
    }
  });

  it("gives every choice at least two answers and every predicate a real field to read", () => {
    const ids = new Set(FIELDS.map((field) => field.id));
    for (const field of FIELDS) {
      if (field.kind === "choice") {
        expect((field.options ?? []).length, field.id).toBeGreaterThanOrEqual(2);
        for (const option of field.options ?? []) {
          expect(hasCitation(option.label), option.label).toBe(false);
        }
      }
      const source = field.when ? String(field.when) : "";
      for (const found of source.matchAll(/\b([A-Za-z][A-Za-z0-9_]*)\s*(?:===|!==)/g)) {
        const name = found[1];
        if (name === "state") continue;
        expect(ids.has(name), `${field.id} reads an unknown field: ${name}`).toBe(true);
      }
    }
  });

  it("prints the two hoisted const names the snippet then refers to", () => {
    expect(DATA).toHaveLength(2);
    const real = new Set(realSmartValueProps());
    for (const each of DATA) {
      expect(each.prop, each.id).toBeDefined();
      expect(real.has(each.prop ?? ""), `${each.prop} is not a prop`).toBe(true);
      expect(each.constName, each.id).toBeTruthy();
      expect(snippet({ groupsOn: true, customResolve: true })).toContain(
        `const ${each.constName} = `,
      );
    }
  });

  it("drives every token in the value through the one group it declares", () => {
    const tokens = Array.from(VALUE_TEXT.matchAll(/\{\{(?:var|env)::([a-z]+)::([A-Za-z0-9_]+)\}\}/g));
    expect(tokens).toHaveLength(6);
    for (const [, source] of tokens) expect(source).toBe(GROUP_ID);
  });

  it("declares Timeout in the other case on purpose", () => {
    expect(SEEDS.TIMEOUT.key).toBe("Timeout");
    expect(VALUE_TEXT).toContain("{{var::app::TIMEOUT}}");
  });

  it("lets the model decide the outcomes, not the fixture", () => {
    const model = read(FILES.model);
    expect(model).toContain("export const SMART_VAR_REGEX =");
    expect(model).toContain("if (!value) return parts;");
    expect(model).toContain("entry.key.toLowerCase() === variable.name.toLowerCase()");
    expect(model).toContain('return { value: "", state: "missing" };');
  });

  it("keeps the resolver's answer a string the badges can print", () => {
    const printed = resolverSource(seeds({ customResolve: true, resolveState: "resolved" }));
    expect(printed).toContain(CALLER_VALUE);
    expect(CALLER_VALUE).toBe("fra-1.internal");
  });
});

/* --------------------------------------------------------------- the prose */

describe("the page and its examples", { timeout: 30000 }, () => {
  const examples: [string, string][] = [
    ["States.tsx", statesCode],
    ["Eye.tsx", eyeCode],
    ["Resolver.tsx", resolverCode],
  ];

  it("imports the page without leaning on a React default import", () => {
    expect(pageCode).not.toContain('import React from "react"');
    expect(pageCode).toContain("<SmartValuePlayground />");
    expect(pageCode).toContain("PropsTable");
    expect(pageCode).toContain("KeyboardSupportTable");
  });

  it("keeps every citation out of the prose it writes", () => {
    for (const code of [pageCode, fixtureCode, schemaCode, stageCode]) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(comment), comment.slice(0, 60)).toBe(false);
      }
    }
  });

  it("keeps the stage's own line free of citations too", () => {
    expect(hasCitation(STAGE_HINT)).toBe(false);
    for (const changes of [{}, { groupsOn: false }, { customResolve: true }]) {
      expect(hasCitation(smartValueHintFor(seeds(changes)))).toBe(false);
    }
  });

  it("draws its examples only from the kit", () => {
    for (const [name, code] of examples) {
      for (const line of code.split("\n")) {
        if (!line.startsWith("import")) continue;
        expect(line, name).toMatch(/from "@cjlapao\/ui-kit"|\?raw|\.\/|\.\.\//);
      }
    }
  });

  it("uses only props the components declare, in every example", () => {
    const valueProps = new Set(realSmartValueProps());
    const partsProps = new Set([
      ...Array.from(
        interfaceBody(read(FILES.parts), "SmartVariableBadgeProps").matchAll(
          /^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm,
        ),
      ).map((m) => m[1]),
      ...Array.from(
        interfaceBody(read(FILES.parts), "SmartValuePartsProps").matchAll(
          /^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm,
        ),
      ).map((m) => m[1]),
    ]);
    for (const [, code] of examples) {
      for (const [, tag, attributes] of code.matchAll(/<(SmartValueParts|SmartValue)(?=[\s/>])([^>]*)>/g)) {
        const real = tag === "SmartValue" ? valueProps : partsProps;
        for (const found of attributes.matchAll(/([A-Za-z][A-Za-z0-9_]*)=/g)) {
          expect(real.has(found[1]), `${tag} has no ${found[1]} prop`).toBe(true);
        }
      }
    }
  });

  it("keeps citations out of the example files' comments", () => {
    for (const [name, code] of examples) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(comment), `${name}: ${comment.slice(0, 60)}`).toBe(false);
      }
    }
  });

  it("says in the page's own copy what the source proves about the eye", () => {
    expect(pageCode).toContain("SmartInput");
    expect(pageCode).toContain('"Show values"');
    expect(pageCode).toContain("prefers-reduced-motion");
    expect(pageCode).toContain("select-none");
  });
});
