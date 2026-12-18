/**
 * API Error State's snippet guards, and the page's claims checked against the files
 * that have to support them.
 *
 * This page has more to disprove than most. The component carries a `retryable` flag
 * in its config table that no line of code reads; its own docstring and the shipped
 * Kinds example both say the kind decides whether a retry is offered; the eleven
 * English strings a card is built out of were written in the theme and never reached
 * a catalogue; and the action's default label differs from the catalogued one by a
 * capital letter. Every one of those claims is asserted here against a file outside
 * this folder, because a page that documents a bug has to be more careful than one
 * that documents a feature.
 *
 * The Code view is guarded the way the others are: it has to compile, it may not
 * print a name a control does not own, and an untouched panel may not print a line
 * the reader never asked for.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { API_ERROR_KIND_CONFIG, API_ERROR_KINDS } from "@cjlapao/ui-kit";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  API_ERROR_STATE_CONFIG,
  API_ERROR_STATE_EMITTED_IDS,
  API_ERROR_STATE_FIELDS,
  API_ERROR_STATE_FILENAME,
  API_ERROR_STATE_LEVER_IDS,
  apiErrorStateCode,
} from "./apiErrorStatePlayground";
import {
  CUSTOM_ACTIONS_CONST,
  CUSTOM_ACTIONS_ID,
  KIT_ACTION_ICON,
  KIT_BUTTON_TEXT,
  NOOP,
  SCENARIO_BODY,
  SCENARIO_TITLE,
} from "./apiErrorStateFixture";
import {
  API_ERROR_STATE_PROPS,
  KEYBOARD_BINDINGS,
  KIND_ROWS,
} from "./ApiErrorStatePage";
import kindsCode from "./examples/Kinds.tsx?raw";
import overridesCode from "./examples/Overrides.tsx?raw";
import retryCode from "./examples/Retry.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import pageCode from "./ApiErrorStatePage.tsx?raw";
import configCode from "./apiErrorStatePlayground.ts?raw";
import fixtureCode from "./apiErrorStateFixture.tsx?raw";
import stageCode from "./ApiErrorStatePlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const source = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const ERROR_STATE = source("../../../../../src/components/ApiErrorState.tsx");
const EMPTY_STATE = source("../../../../../src/components/EmptyState.tsx");
const BUTTON = source("../../../../../src/components/Button.tsx");
const THEME = source("../../../../../../common/theme/Theme.ts");

const CATALOGUES: readonly [string, unknown][] = [
  ["en", EN_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

const mentions = (catalogue: unknown, text: string): boolean =>
  JSON.stringify(catalogue).includes(text);

const EXAMPLES: readonly [string, string][] = [
  ["Kinds.tsx", kindsCode],
  ["Overrides.tsx", overridesCode],
  ["Retry.tsx", retryCode],
  ["Variants.tsx", variantsCode],
];

/** Every field's opening value, taken from the schema rather than remembered. */
const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of API_ERROR_STATE_FIELDS) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return apiErrorStateCode({ state, h: createEmitter(API_ERROR_STATE_CONFIG, state) });
};

/** A spread of the knobs, so "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { kind: "offline" },
  { kind: "rateLimited", tone: "amber" },
  { isError: false },
  { variant: "plain" },
  { variant: "glass", raisedSurface: true },
  { size: "xs" },
  { size: "xl", fullWidth: true, fullHeight: true },
  { corner: "rounded-none", padding: "none" },
  { dashed: false },
  { title: SCENARIO_TITLE, subtitle: SCENARIO_BODY },
  { blankTitle: true },
  { icon: "Key", iconColor: "violet" },
  { icon: "Zephyr" },
  { showIcon: false },
  { iconBackground: false },
  { actionLabel: "Open the docs" },
  { actionLabel: "Open the docs", showRetry: false },
  { buttonText: "Ask for access", actionLeadingIcon: "Refresh" },
  { retrying: true },
  { actionDisabled: true },
  { showRetry: false },
  { customActions: true },
  { customActions: true, showRetry: true, retrying: true },
  { customActions: true, actionLabel: "Open the docs" },
];

/** The printed element, brace- and quote-aware, so a nested `/>` cannot end it early. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<ApiErrorState[\s/>]/.exec(code);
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

/**
 * The attribute names a tag carries. The element is extracted first and the
 * expressions are blanked by brace depth, so a `badgeContent={<CustomIcon />}`
 * cannot offer `CustomIcon` as a prop the way a lazy brace match used to.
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

/** Every `<ApiErrorState` in a file, examples included. */
const errorStatesIn = (code: string): string[] => {
  const found: string[] = [];
  const opener = /<ApiErrorState[\s/>]/g;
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

/** A value that is not the field's opening one, of the field's own kind. */
const offDefault = (field: PlaygroundField): PlaygroundValue => {
  if (field.kind === "toggle") return field.default !== true;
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
  execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8", cwd: repoRoot() });

/**
 * Parse the snippet the way a bundler would. `transpileModule` reports nothing
 * unless it is told to, and a guard that never receives a diagnostic is not a guard
 * — hence `reportDiagnostics` and the negative control beside it.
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
    expect(transpile(`${snippet()}\nconst broken = <ApiErrorState`)).not.toEqual([]);
  });

  it("names the file it is showing", () => {
    expect(API_ERROR_STATE_FILENAME).toBe("ApiErrorState.tsx");
    expect(stageCode).toContain("API_ERROR_STATE_FILENAME");
  });

  it("imports the component it prints", () => {
    expect(snippet()).toContain('import { ApiErrorState } from "@cjlapao/ui-kit";');
  });

  it("brings Button only while the caller's own row is on screen", () => {
    expect(snippet()).not.toContain("Button");
    expect(snippet({ customActions: true })).toContain(
      'import { ApiErrorState, Button } from "@cjlapao/ui-kit";',
    );
  });
});

describe("what an untouched panel prints", () => {
  it("prints one element carrying only the handler it was opened with", () => {
    expect(tagOf()).toBe(`<ApiErrorState onRetry={${NOOP}} />`);
  });

  it("prints no line for a control the reader never moved", () => {
    expect(attributesOf()).toEqual(["onRetry"]);
  });

  it("prints the handler only while the retry is offered", () => {
    expect(snippet({ showRetry: false })).not.toContain("onRetry");
    expect(snippet({ customActions: true })).not.toContain("onRetry");
    expect(snippet({ showRetry: true, customActions: false })).toContain(
      `onRetry={${NOOP}}`,
    );
  });

  it("writes a blank title as the empty string it is", () => {
    expect(snippet()).not.toContain('title=""');
    expect(snippet({ blankTitle: true })).toContain('title=""');
  });

  it("hoists the action row exactly when the card uses it", () => {
    const withActions = snippet({ customActions: true });
    expect(withActions).toContain(`const ${CUSTOM_ACTIONS_CONST} = `);
    expect(withActions).toContain(`actions={${CUSTOM_ACTIONS_CONST}}`);
    expect(withActions).toContain("Open the docs");
    expect(withActions).toContain("Report the issue");
    const without = snippet();
    expect(without).not.toContain(`const ${CUSTOM_ACTIONS_CONST}`);
    expect(without).not.toContain("actions=");
  });

  it("prints the row as markup rather than as a serialised element", () => {
    const code = snippet({ customActions: true });
    expect(code).toContain("<Button");
    expect(code).not.toMatch(/type:|props: \{|Symbol\(react\.element\)/);
    expect(code).toContain(`onClick={${NOOP}}`);
  });

  it("carries the caller&apos;s row as the only data source the stage can feed", () => {
    const sources = API_ERROR_STATE_CONFIG.data ?? [];
    expect(sources).toHaveLength(1);
    const row = sources[0];
    expect(row?.id).toBe(CUSTOM_ACTIONS_ID);
    expect(row?.constName).toBe(CUSTOM_ACTIONS_CONST);
    expect(row?.prop).toBe("actions");
    expect(row?.emit).toBe("source");
    expect(typeof row?.value).toBe("function");
    // Hidden while the generated button is up, so the two never print side by side.
    expect(typeof row?.when).toBe("function");
  });

  it("keeps the levers' own names out of the source", () => {
    expect([...API_ERROR_STATE_LEVER_IDS].sort()).toEqual(["customActions"]);
    expect([...API_ERROR_STATE_EMITTED_IDS].sort()).toEqual(["blankTitle", "showRetry"]);
    for (const settings of MATRIX) {
      const names = attributesOf(settings);
      for (const lever of API_ERROR_STATE_LEVER_IDS) {
        expect(names, JSON.stringify(settings)).not.toContain(lever);
      }
      for (const emitted of API_ERROR_STATE_EMITTED_IDS) {
        expect(names, JSON.stringify(settings)).not.toContain(emitted);
      }
    }
  });
});

describe("every control reaches the snippet", () => {
  it("prints an attribute for each prop-bearing field driven off its default", () => {
    for (const field of API_ERROR_STATE_FIELDS) {
      if (field.prop === null || field.emit) continue;
      const names = attributesOf({ [field.id]: offDefault(field) });
      expect(names, field.id).toContain(field.prop ?? field.id);
    }
  });

  it("prints a boolean as a flag and its false as an explicit value", () => {
    expect(tagOf({ fullWidth: true })).toContain("fullWidth");
    expect(tagOf({ raisedSurface: false })).not.toContain("raisedSurface");
    expect(tagOf({ dashed: false })).toContain("dashed={false}");
    expect(tagOf({ isError: false })).toContain("isError={false}");
  });

  it("prints a choice as a quoted string", () => {
    expect(tagOf({ tone: "amber" })).toContain('tone="amber"');
    expect(tagOf({ size: "xl" })).toContain('size="xl"');
    expect(tagOf({ variant: "plain" })).toContain('variant="plain"');
  });

  it("prints a typed string quoted and escaped, not as an expression", () => {
    expect(tagOf({ title: SCENARIO_TITLE })).toContain(`title="${SCENARIO_TITLE}"`);
    expect(tagOf({ title: SCENARIO_TITLE })).not.toContain("title={");
  });

  it("keeps the two defaults the component really carries printable", () => {
    expect(tagOf({ buttonText: "Ask for access" })).toContain(
      'buttonText="Ask for access"',
    );
    expect(tagOf({ actionLeadingIcon: "Refresh" })).toContain(
      'actionLeadingIcon="Refresh"',
    );
    expect(snippet()).not.toContain("buttonText=");
    expect(snippet()).not.toContain("actionLeadingIcon=");
  });
});

/* ----------------------------------------- the tables against the interfaces */

describe("the API table is the two interfaces", () => {
  const own = membersOf(ERROR_STATE, "ApiErrorStateProps");
  const inherited = membersOf(EMPTY_STATE, "EmptyStateProps");
  const omitted = ["onAction", "disableBorder", "transparentBackground"];

  it("lists the wrapper's own members, which the source declares", () => {
    expect(own).toEqual(["kind", "onRetry", "retrying", "buttonText", "isError"]);
    const tabled = API_ERROR_STATE_PROPS.map((row) => row.name);
    for (const member of own) expect(tabled).toContain(member);
  });

  it("lists every inherited member the wrapper leaves alone, and none it takes away", () => {
    const tabled = API_ERROR_STATE_PROPS.map((row) => row.name);
    expect(inherited.length).toBe(33);
    for (const member of inherited) {
      if (omitted.includes(member)) {
        expect(tabled, member).not.toContain(member);
      } else {
        expect(tabled, member).toContain(member);
      }
    }
    for (const name of tabled) {
      expect([...own, ...inherited], name).toContain(name);
    }
    expect(tabled.length).toBe(new Set(tabled).size);
  });

  it("says a default only where the component's own source states one", () => {
    const documented = API_ERROR_STATE_PROPS.filter((row) => row.default !== undefined);
    for (const row of documented) {
      expect(row.default).toMatch(/^["a-z]/);
    }
    // The five the wrapper owns are the ones its destructuring decides.
    expect(ERROR_STATE).toMatch(/kind = "unknown"/);
    expect(ERROR_STATE).toMatch(/retrying = false/);
    expect(ERROR_STATE).toMatch(/isError = true/);
    expect(ERROR_STATE).toMatch(/actionLeadingIcon = "Restart"/);
    expect(ERROR_STATE).toContain(`buttonText = "${KIT_BUTTON_TEXT}"`);
    // The inherited ones are the card's defaults, read where the card decides them.
    expect(EMPTY_STATE).toMatch(/variant = "outlined"/);
    expect(EMPTY_STATE).toMatch(/padding = "lg"/);
    expect(EMPTY_STATE).toMatch(/iconBackground = true/);
  });

  it("has something to say in every row", () => {
    for (const row of API_ERROR_STATE_PROPS) {
      expect(row.name).toBeTruthy();
      expect(row.type.length).toBeGreaterThan(0);
      expect((row.description ?? "").toString().length).toBeGreaterThan(20);
    }
  });

  it("keeps the kind table on the config the component reads", () => {
    expect(KIND_ROWS.map((row) => row.name)).toEqual([...API_ERROR_KINDS]);
    for (const row of KIND_ROWS) {
      const config = API_ERROR_KIND_CONFIG[row.name as keyof typeof API_ERROR_KIND_CONFIG];
      expect(row.type).toBe(`${config.tone} · ${config.icon}`);
      expect(row.description).toContain(config.title);
      expect(row.description).toContain(config.subtitle);
    }
  });
});

/* ---------------------------------------------- the claims the page has to keep */

describe("the page's claims about the component", () => {
  it("never overstates the flag nothing reads", () => {
    expect(THEME).toMatch(/retryable/);
    expect(ERROR_STATE).not.toMatch(/retryable/);
    expect(EMPTY_STATE).not.toMatch(/retryable/);
    // And the button really is decided by the handler or a label, not by the kind.
    expect(ERROR_STATE).toMatch(
      /actionLabel \?\? \(onRetry \? buttonText : undefined\)/,
    );
  });

  it("keeps naming that contradiction where a reader will find it", () => {
    expect(pageCode).toContain("never reads");
    expect(pageCode).toContain("Request access");
    expect(kindsCode).toMatch(/kind === "forbidden" \|\| kind === "notFound"/);
  });

  it("says the kind resolves four things, and only four", () => {
    expect(ERROR_STATE).toMatch(/title=\{title \?\? config\.title\}/);
    expect(ERROR_STATE).toMatch(/subtitle=\{subtitle \?\? config\.subtitle\}/);
    expect(ERROR_STATE).toMatch(/icon=\{icon \?\? config\.icon\}/);
    expect(ERROR_STATE).toMatch(/tone=\{\(tone \?\? config\.tone\)/);
    // `color` is inherited and inert for exactly this reason.
    expect(ERROR_STATE).not.toMatch(/color=\{/);
    expect(EMPTY_STATE).toMatch(/tone \?\? color \?\? "none"/);
  });

  it("does not promise a keyboard the components do not implement", () => {
    for (const code of [ERROR_STATE, EMPTY_STATE]) {
      expect(code).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
      expect(code).not.toMatch(/tabIndex/);
      expect(code).not.toMatch(/\.focus\(/);
    }
    expect(KEYBOARD_BINDINGS.map((row) => row.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
    // The only key behaviour is the browser's, on a real button.
    expect(BUTTON).toMatch(/type = "button"/);
    expect(BUTTON).toMatch(/type=\{type\}/);
  });

  it("says the retry leaves the tab order while it is in flight", () => {
    expect(BUTTON).toMatch(/isEffectivelyDisabled/);
    expect(BUTTON).toMatch(/disabled=\{isDisabled \|\| loading\}/);
    expect(BUTTON).toMatch(/aria-busy=\{loading \|\| undefined\}/);
  });

  it("does not claim a live region the card does not have", () => {
    expect(EMPTY_STATE).not.toMatch(/aria-live/);
    expect(EMPTY_STATE).not.toMatch(/role=/);
    expect(EMPTY_STATE).toMatch(/"aria-labelledby": title \? titleId : undefined/);
  });

  it("keeps eleven of the twelve kind sentences out of every catalogue", () => {
    const strings = API_ERROR_KINDS.flatMap((kind) => {
      const config = API_ERROR_KIND_CONFIG[kind];
      return [config.title, config.subtitle];
    });
    expect(strings).toHaveLength(12);
    const catalogued: string[] = [];
    for (const text of strings) {
      expect(THEME, text).toContain(text);
      for (const [locale, catalogue] of CATALOGUES) {
        if (mentions(catalogue, text)) catalogued.push(`${locale}: ${text}`);
      }
    }
    // Exactly one of the twelve is a catalogue entry at all — the server kind's
    // heading, catalogued twice by components that are not this one, in English only.
    expect(catalogued).toEqual(["en: Something went wrong"]);
  });

  it("finds a translated key for the retry where the component has none", () => {
    for (const [locale, catalogue] of CATALOGUES) {
      // Nothing this component writes is a catalogue value, in any locale.
      expect(mentions(catalogue, KIT_BUTTON_TEXT), locale).toBe(false);
    }
    // The idea already has a key, translated into all five locales; the component
    // hand-types an English default that key does not name.
    const spellings = CATALOGUES.map(([locale]) => {
      const catalogueSource = source(
        `../../../../../../common/i18n/builtIn/${locale}.ts`,
      );
      const found =
        /"retry":\s*"([^"]+)"/.exec(catalogueSource) ??
        /\bretry:\s*"([^"]+)"/.exec(catalogueSource);
      if (!found) throw new Error(`the ${locale} catalogue has no retry key`);
      return found[1];
    });
    expect(spellings).toHaveLength(5);
    for (const spelling of spellings) {
      expect(spelling).not.toBe(KIT_BUTTON_TEXT);
    }
    expect(spellings[0]).toBe("Try again");
    const enSource = source("../../../../../../common/i18n/builtIn/en.ts");
    expect(enSource).toMatch(/errorTitle: "Something went wrong"/);
    // And none of it belongs to this component: there is no key section for an error
    // state at all, only another component's copy named in a header comment.
    expect(enSource).not.toMatch(/^\s*"?api[-_]?error/ms);
    expect(enSource).not.toMatch(/^\s*"?empty[-_]?state\w*\s*:/ms);
    expect(enSource).toMatch(/emptyState "No data to display"/);
    expect(ERROR_STATE).toContain(`"${KIT_BUTTON_TEXT}"`);
    expect(ERROR_STATE).toContain(`"${KIT_ACTION_ICON}"`);
  });

  it("lets the shipped examples disagree with the default spelling", () => {
    // `Retry.tsx` passes the catalogued casing rather than the component's default.
    expect(retryCode).toContain('buttonText="Try again"');
  });
});

/* --------------------------------------------------- the page and its own text */

describe("the shipped examples still say what they said", () => {
  it("keeps the four cards byte for byte", () => {
    expect(cardsOf(pageCode)).toEqual(
      cardsOf(atHead("react/demo/src/kit-docs/components/api-error-state/ApiErrorStatePage.tsx")),
    );
  });

  it("leaves the example files alone", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toBe(
        atHead(`react/demo/src/kit-docs/components/api-error-state/examples/${name}`),
      );
    }
  });

  it("uses no prop either interface does not declare", () => {
    const declared = new Set([
      ...membersOf(ERROR_STATE, "ApiErrorStateProps"),
      ...membersOf(EMPTY_STATE, "EmptyStateProps"),
    ]);
    for (const [name, code] of EXAMPLES) {
      for (const tag of errorStatesIn(code)) {
        for (const attribute of attrNames(tag)) {
          if (attribute === "key") continue;
          expect(declared.has(attribute), `${name}: ${attribute}`).toBe(true);
        }
      }
    }
  });

  it("carries no citation in the text a reader reads", () => {
    for (const [name, code] of EXAMPLES) {
      expect(hasCitation(code), name).toBe(false);
    }
    for (const row of API_ERROR_STATE_PROPS) {
      if (typeof row.description === "string") {
        expect(hasCitation(row.description), row.name).toBe(false);
      }
    }
    for (const row of KIND_ROWS) {
      expect(hasCitation(String(row.type))).toBe(false);
      if (typeof row.description === "string") {
        expect(hasCitation(row.description), row.name).toBe(false);
      }
    }
    for (const row of KEYBOARD_BINDINGS) {
      if (typeof row.action === "string") expect(hasCitation(row.action)).toBe(false);
    }
    for (const code of [pageCode, configCode, fixtureCode, stageCode]) {
      expect(hasCitation(code)).toBe(false);
    }
  });
});
