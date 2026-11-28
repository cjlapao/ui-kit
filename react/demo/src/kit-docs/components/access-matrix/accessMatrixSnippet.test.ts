/**
 * Guards for the Access Matrix playground's Code view. Every claim the snippet makes is
 * checked against three sources of truth: the emitter's real output, the strings and
 * defaults written into `react/src/components/AccessMatrix.tsx`, and the kit dictionary
 * the component pointedly never consults. Nothing here asserts what the snippet should
 * print from memory — the expectations were read off the emitter and off the component.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  ACCESS_MATRIX_FIELDS,
  accessMatrixCode,
  accessMatrixConfig,
  printedAttributes,
} from "./accessMatrixPlayground";
import {
  ACCESS_MATRIX_PROPS,
  ACTION_LABELS,
  COPY,
  PERMISSION_PROPS,
  ROLE_PLAN,
  countsOf,
  permissionsOf,
} from "./accessMatrixFixture";

import derivedCode from "./examples/Derived.tsx?raw";
import rolesCode from "./examples/Roles.tsx?raw";
import heldBackCode from "./examples/HeldBack.tsx?raw";
import surfacesCode from "./examples/Surfaces.tsx?raw";
import stickyCode from "./examples/StickyAndScroll.tsx?raw";
import loadingCode from "./examples/LoadingAndEmpty.tsx?raw";
import pageCode from "./AccessMatrixPage.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of ACCESS_MATRIX_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return accessMatrixCode({ state, data: {}, h: createEmitter(accessMatrixConfig, state) });
};

/** The element itself, from `<AccessMatrix` to its `/>`. */
const tagOf = (code: string): string => {
  const match = /<AccessMatrix[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no matrix");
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
  throw new Error("the printed matrix never closes");
};

/** Just the attribute names the tag carries, outside every { … } value. */
const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] => {
  const tag = tagOf(snippet(changes));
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
  while ((found = pattern.exec(flat.slice(flat.indexOf(" "))) ?? null)) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

const read = (relative: string): string => readFileSync(new URL(relative, import.meta.url), "utf8");

/** The component itself, plus the table it drives and the loader it forwards to. */
const matrixSource = (): string => read("../../../../../../react/src/components/AccessMatrix.tsx");

const dictionary = (): string => read("../../../../../../common/i18n/builtIn/en.ts");

/* ------------------------------------------------------------- the whole tag */

describe("the element the Code view prints", () => {
  it("prints exactly one matrix", () => {
    const code = snippet({ loading: true, striped: true, stickyBackground: "transparent" });
    expect((code.match(/<AccessMatrix[\s/>]/g) ?? []).length).toBe(1);
  });

  it("hands over the list and nothing else at the defaults", () => {
    expect(tagOf(snippet())).toBe("<AccessMatrix permissions={PERMISSIONS} />");
  });

  it("keeps the list beside every other attribute the reader turns on", () => {
    for (const changes of [
      {},
      { limit: 3 },
      { tone: "emerald" },
      { loading: true },
      { stickyBackground: "transparent" },
      { dataset: "none" },
    ] as Partial<PlaygroundState>[]) {
      expect(attributesOf(changes)[0]).toBe("permissions");
    }
  });

  it("imports the component and the entry type it prints", () => {
    const code = snippet();
    expect(code).toContain('import { AccessMatrix } from "@cjlapao/ui-kit";');
    expect(code).toContain('import type { AccessMatrixPermission } from "@cjlapao/ui-kit";');
    expect(code).not.toContain('from "react"');
  });

  it("prints the list as the page would have typed it", () => {
    const code = snippet();
    expect(code).toContain("const PERMISSIONS: AccessMatrixPermission[] = [");
    expect(code).toContain('{ group: "Owner", resource: "Billing", action: "View", enabled: true }');
    expect(code).toContain("];");
  });
});

/* ---------------------------------------------- the silence at the shipped defaults */

describe("the silence at the shipped defaults", () => {
  it("prints nothing for a control the reader never moved", () => {
    expect(attributesOf()).toEqual(["permissions"]);
  });

  it("names the surface only once it stops being the one the component ships", () => {
    expect(tagOf(snippet({ variant: "outlined" }))).not.toContain("variant");
    expect(tagOf(snippet({ variant: "glass" }))).toContain('variant="glass"');
    expect(tagOf(snippet({ tone: "none" }))).not.toContain("tone");
    expect(tagOf(snippet({ tone: "emerald" }))).toContain('tone="emerald"');
    expect(tagOf(snippet({ density: "default" }))).not.toContain("density");
    expect(tagOf(snippet({ density: "compact" }))).toContain('density="compact"');
    expect(tagOf(snippet({ corner: "auto" }))).not.toContain("corner");
    expect(tagOf(snippet({ corner: "rounded-xl" }))).toContain('corner="rounded-xl"');
  });

  it("keeps a boolean quiet while it sits at the value the component already ships", () => {
    for (const id of ["striped", "bordered", "noBorders", "hoverable", "fullHeight", "loading"]) {
      expect(tagOf(snippet({ [id]: false })), id).not.toContain(id);
      expect(tagOf(snippet({ [id]: true })), id).toContain(id);
    }
  });

  it("prints a number as an expression, not a quoted word", () => {
    expect(tagOf(snippet({ limit: 3 }))).toContain("limit={3}");
    expect(tagOf(snippet({ limit: 3 }))).not.toContain('limit="3"');
    expect(tagOf(snippet({ loading: true, loaderType: "progress", loaderProgress: 40 }))).toContain(
      "loaderProgress={40}",
    );
  });

  it("keeps a child control silent while its parent is off", () => {
    // The loader choices belong to loading, the bar's percentage to the bar, and the
    // empty line to a list that is actually empty.
    expect(tagOf(snippet({ loaderType: "skeleton" }))).not.toContain("loaderType");
    expect(tagOf(snippet({ loading: true, loaderType: "spinner", loaderProgress: 40 }))).not.toContain(
      "loaderProgress",
    );
    expect(tagOf(snippet({ loading: true, loaderType: "progress", loaderProgress: 0 }))).not.toContain(
      "loaderProgress",
    );
    expect(tagOf(snippet({ loadingMessage: "Reading roles" }))).not.toContain("loadingMessage");
    expect(tagOf(snippet({ loading: true, loaderType: "skeleton", loadingMessage: "Reading roles" }))).not.toContain(
      "loadingMessage",
    );
    expect(tagOf(snippet({ emptyCopy: "Nothing yet" }))).not.toContain("emptyState");
  });

  it("prints what a gated control says once its parent is on", () => {
    expect(tagOf(snippet({ loading: true }))).toContain("loading");
    expect(tagOf(snippet({ loading: true, loaderType: "skeleton" }))).toContain('loaderType="skeleton"');
    expect(tagOf(snippet({ loading: true, loadingMessage: "Reading roles" }))).toContain(
      'loadingMessage="Reading roles"',
    );
    expect(tagOf(snippet({ dataset: "none", emptyCopy: "Nothing yet" }))).toContain(
      'emptyState="Nothing yet"',
    );
  });

  it("lets the limit go quiet when there is nothing left to hold back", () => {
    expect(tagOf(snippet({ dataset: "none", limit: 2 }))).not.toContain("limit");
    expect(tagOf(snippet({ dataset: "single", limit: 2 }))).toContain("limit={2}");
  });

  it("names the pinned column's paint only when the reader asks the card to show through", () => {
    expect(tagOf(snippet({ stickyBackground: "opaque" }))).not.toContain("stickyBackground");
    expect(tagOf(snippet({ stickyBackground: "transparent" }))).toContain(
      'stickyBackground="bg-transparent"',
    );
  });
});

/* --------------------------------------------------------------- the list it prints */

describe("the list behind the grid", () => {
  it("carries every triple of the full directory, in the order the plan lists them", () => {
    const code = snippet();
    const granted = (code.match(/enabled: true/g) ?? []).length;
    const total = (code.match(/enabled: (?:true|false)/g) ?? []).length;
    const counts = countsOf("all");
    expect(total).toBe(counts.cells);
    expect(granted).toBe(counts.granted);
    expect(code.indexOf('"Owner"')).toBeLessThan(code.indexOf('"Guest"'));
  });

  it("holds back the roles the dataset leaves out", () => {
    expect(tagOf(snippet({ dataset: "authored" }))).toBe("<AccessMatrix permissions={PERMISSIONS} />");
    const authored = snippet({ dataset: "authored" });
    expect(authored).toContain('{ group: "Editor", resource: "Documents"');
    expect(authored).not.toContain('"Automation"');
    expect(permissionsOf("authored").every((row) => row.group !== "Admin")).toBe(true);
  });

  it("prints an empty list as an empty list", () => {
    expect(snippet({ dataset: "none" })).toContain("const PERMISSIONS: AccessMatrixPermission[] = [];");
    expect(snippet({ dataset: "none" })).not.toContain("enabled: true");
  });

  it("says what the list it printed is made of", () => {
    const counts = countsOf("all");
    expect(snippet()).toContain(
      `${counts.roles} roles, ${counts.resources} resources, ${counts.cells} triples — ${counts.granted} of them granted.`,
    );
    expect(snippet()).toContain(`View, Edit, Delete, Share, Export`);
    expect(ACTION_LABELS).toEqual(["View", "Edit", "Delete", "Share", "Export"]);
  });

  it("keeps the plan and the printed list telling the same story", () => {
    for (const plan of ROLE_PLAN) {
      for (const entry of plan.resources) {
        const rows = permissionsOf("all").filter(
          (row) => row.group === plan.role && row.resource === entry.resource,
        );
        expect(rows.length).toBe(ACTION_LABELS.length);
        rows.forEach((row, index) => {
          expect(row.enabled).toBe(entry.grants[index] === "1");
        });
      }
    }
  });
});

/* -------------------------------------- the controls against the component they drive */

describe("the controls against the component they drive", () => {
  it("names every control without a source citation in it", () => {
    for (const item of ACCESS_MATRIX_FIELDS) {
      expect(hasCitation(item.label), item.id).toBe(false);
      expect(item.label, item.id).not.toContain("&");
    }
    for (const group of accessMatrixConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("drives props the component actually declares", () => {
    const source = matrixSource();
    for (const item of ACCESS_MATRIX_FIELDS) {
      if (typeof item.prop !== "string") continue;
      expect(new RegExp(`^\\s{2}${item.prop}\\??:`, "mu").test(source), item.prop).toBe(true);
    }
  });

  it("ships each control at the value the component ships", () => {
    const source = matrixSource();
    for (const item of ACCESS_MATRIX_FIELDS) {
      if (typeof item.prop !== "string") continue;
      const destructured = new RegExp(`^\\s{2}${item.prop}\\s*=\\s*(.+?),?$`, "mu").exec(source);
      if (!destructured) continue; // genuinely unset in the component
      const written = destructured[1].trim().replace(/,$/, "");
      const expected =
        typeof item.default === "string" ? JSON.stringify(item.default) : String(item.default);
      // A control whose value the component leaves undefined is a display default, and
      // the only thing that may print it is the reader moving it.
      if (item.docDefault === undefined) {
        expect(tagOf(snippet()), item.id).not.toContain(item.prop);
      } else {
        expect(written, item.id).toBe(expected);
      }
    }
  });

  it("documents every attribute the Code view can print", () => {
    const documented = new Set<string>(ACCESS_MATRIX_PROPS.map((row) => row.name));
    for (const name of printedAttributes()) {
      expect(documented.has(name), name).toBe(true);
    }
    for (const item of ACCESS_MATRIX_FIELDS) {
      if (typeof item.prop === "string") expect(documented.has(item.prop), item.id).toBe(true);
    }
  });

  it("documents the entry shape the fixture prints", () => {
    const documented = PERMISSION_PROPS.map((row) => row.name);
    expect(documented).toEqual(["group", "resource", "action", "enabled"]);
  });

  it("says in the API table what the component's own defaults are", () => {
    const source = matrixSource();
    for (const expected of ["limit = 5", 'variant = "outlined"', 'tone: surfaceTone = "none"']) {
      expect(source).toContain(expected);
    }
    for (const row of ACCESS_MATRIX_PROPS) {
      if (row.name === "limit") expect(row.default).toBe("5");
      if (row.name === "variant") expect(row.default).toContain("outlined");
      if (row.name === "hoverable") expect(row.default).toBe("false");
    }
  });

  it("holds the words the component really prints", () => {
    const source = matrixSource();
    expect(source).toContain('"Resource"');
    expect(source).toContain(`"${COPY.empty}"`);
    expect(source).toContain('"Show less"');
    expect(source).toContain("Show ${hiddenCount} more");
    expect(source).toContain('aria-label="Enabled"');
    expect(source).toContain('aria-label="Disabled"');
    expect(source).toContain("select-none");
    expect(source).toContain("rotate-90");
  });

  it("asks the dictionary for nothing, which is what the page says out loud", () => {
    const source = matrixSource();
    expect(source).not.toMatch(/\bt\(\s*["']kit\./u);
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain("useTranslation");
    // The line the matrix shows for an empty list is not the table's localized one.
    const en = dictionary();
    expect(en).toContain("No data to display");
    expect(en).not.toContain(COPY.empty);
    expect(COPY.empty).not.toBe("No data to display");
  });

  it("attaches no key handler of its own, so the keyboard table may say so", () => {
    const source = matrixSource();
    expect(source).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|addEventListener\(\s*["']key/u);
    // And the row the fold lives on is a click target and nothing more.
    const table = read("../../../../../../react/src/components/Table.tsx");
    expect(table).toContain('onRowClick ? "cursor-pointer"');
    expect(table).toMatch(/<tr role="row"[\s\S]{0,1200}?onClick=\{onRowClick/u);
    expect(pageCode).not.toContain("ArrowUp");
    expect(pageCode).not.toContain("ArrowDown");
    expect((pageCode.match(/keys: \[/g) ?? []).length).toBe(4);
  });

  it("carries the four topics the audit looks for", () => {
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("PropsTable");
    expect(pageCode).toContain("<AccessMatrixPlayground />");
  });
});

/* ---------------------------------------------------------------- the examples */

describe("the examples", () => {
  const examples: [string, string][] = [
    ["Derived.tsx", derivedCode],
    ["Roles.tsx", rolesCode],
    ["HeldBack.tsx", heldBackCode],
    ["Surfaces.tsx", surfacesCode],
    ["StickyAndScroll.tsx", stickyCode],
    ["LoadingAndEmpty.tsx", loadingCode],
  ];

  const commentsOf = (code: string): string =>
    (code.match(/\/\*\*?[\s\S]*?\*\/|\/\/[^\n]*/g) ?? []).join("\n");

  it("keeps source citations out of the words a reader reads", () => {
    for (const [name, code] of examples) {
      const prose = commentsOf(code);
      expect(prose.length, name).toBeGreaterThan(40);
      expect(hasCitation(prose), name).toBe(false);
    }
  });

  it("imports by name, never the whole React", () => {
    for (const [name, code] of examples) {
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).not.toMatch(/^import React[ ,]/mu);
      expect(code, name).toContain("export default function");
    }
  });

  it("only ever hands the component props it declares", () => {
    const declared = new Set(ACCESS_MATRIX_PROPS.map((row) => row.name));
    for (const [name, code] of examples) {
      const used = code.match(/<(?:AccessMatrix)[^>]*?(\w+)=/g) ?? [];
      for (const attribute of used) {
        const propName = attribute.split(/(\w+)=/)[1];
        expect(declared.has(propName), `${name}: ${propName}`).toBe(true);
      }
    }
  });

  it("is a page of them, and the page shows every one", () => {
    for (const [name] of examples) {
      expect(pageCode).toContain(name);
    }
    expect((pageCode.match(/<ExampleCard/g) ?? []).length).toBe(examples.length);
  });
});
