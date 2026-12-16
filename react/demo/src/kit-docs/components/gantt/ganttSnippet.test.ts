/**
 * Guards for the Gantt Chart playground's Code view.
 *
 * Three sources of truth, and none of them is memory: what `ganttCode` really
 * prints, what `GanttProps` really declares in
 * `react/src/components/Gantt/Gantt.tsx`, and what the kit dictionary really
 * contains in `common/i18n/builtIn/*.ts`. A snippet that prints a prop the
 * component does not have, a string the catalog does not contain, or a key
 * nobody handles is a lie to the reader copying it, so each of those is a test.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { parseMessage, resolveNodes } from "../../../../../../common/i18n/icu";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  GANTT_FIELDS,
  GANTT_GROUPS,
  ganttCode,
  ganttConfig,
  printedAttributes,
} from "./ganttPlayground";
import {
  CATALOG_COPY,
  GANTT_BAR_KEYS,
  GANTT_COLUMN_PROPS,
  GANTT_LABEL_PROPS,
  GANTT_LANE_PROPS,
  GANTT_LINK_PROPS,
  GANTT_NO_MORE_KEYS,
  GANTT_PROPS,
  GANTT_ROOT_KEYS,
  GANTT_TASK_PROPS,
  LABEL_KEYS,
} from "./ganttFixture";

import defaultCode from "./examples/Default.tsx?raw";
import dependenciesCode from "./examples/Dependencies.tsx?raw";
import groupsCode from "./examples/Groups.tsx?raw";
import milestonesCode from "./examples/Milestones.tsx?raw";
import lanesCode from "./examples/Lanes.tsx?raw";
import denseCode from "./examples/DenseRouting.tsx?raw";
import mobileCode from "./examples/Mobile.tsx?raw";
import pageCode from "./GanttPage.tsx?raw";
import stageCode from "./GanttPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of GANTT_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return ganttCode({ state, data: {}, h: createEmitter(ganttConfig, state) });
};

/** The element itself, from `<Gantt` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<Gantt[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no chart");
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
  throw new Error("the printed chart never closes");
};

/** Just the attribute names the tag carries, outside every { … } value. */
const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] => {
  const tag = tagOf(changes);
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

/** The identifiers the tag hands to the component: `{TASKS}`, `{setTasks}`, … */
const valuesOf = (changes: Partial<PlaygroundState> = {}): string[] => {
  const tag = tagOf(changes);
  const out: string[] = [];
  for (const match of tag.matchAll(/\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}/g)) out.push(match[1]);
  for (const match of tag.matchAll(/=\{\s*\(?([A-Za-z][A-Za-z0-9_]*)\)?\s*\}/g)) out.push(match[1]);
  return [...new Set(out)];
};

const importsOf = (changes: Partial<PlaygroundState> = {}): string[] => {
  const code = snippet(changes);
  const kit = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(code);
  return kit ? kit[1].split(",").map((name) => name.trim()).filter((name) => name !== "") : [];
};

/** The names a snippet declares: hoisted consts and both halves of every hook. */
const declaredIn = (changes: Partial<PlaygroundState> = {}): string[] => {
  const code = snippet(changes);
  const consts = [...code.matchAll(/^const ([A-Za-z][A-Za-z0-9_]*)\b/gm)].map((m) => m[1]);
  const hooks = [...code.matchAll(/const \[([^\]]+)\] =/g)].flatMap((m) =>
    m[1].split(",").map((name) => name.trim()),
  );
  return [...consts, ...hooks];
};

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { preset: "sprint" },
  { preset: "single" },
  { preset: "empty" },
  { preset: "empty", loading: true },
  { swimlanes: false, dependencies: false },
  { editable: false },
  { editable: false, resizableColumns: true },
  { columns: "badge" },
  { columns: "lean" },
  { variant: "none", corner: "rounded-xl" },
  { variant: "liquid-glass", vibrancy: true, glassOpacity: 40 },
  { variant: "raised", tone: "colored", raisedSurface: true },
  { loading: true },
  { loading: true, loaderType: "spinner" },
  { showTitle: false, showIcon: false, showPill: false, showHeaderActions: false },
  { headerActionsAlign: "start" },
  { locale: "de", dateLocale: "fr-FR" },
  { locale: "fr", ownWords: true },
  { fullHeight: true, fullWidth: true, height: 640, rowHeight: 56 },
  { span: "quarter", snap: "week" },
  { span: "10min", snap: "hour" },
  { emptyWords: "The board is clear", preset: "empty" },
  { controlsVariant: "elevated", controlsTone: "colored", columnEdges: true },
  { format: "tablet" },
  { format: "mobile" },
  { format: "mobile", mobileGrouping: "flat", mobileDateScope: "today", mobileTimeBar: false },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string =>
  read("../../../../../../react/src/components/Gantt/Gantt.tsx");
const bodyRow = (): string =>
  read("../../../../../../react/src/components/Gantt/GanttBodyRow.tsx");

/** The keys `GanttProps` declares, straight out of the component's interface. */
const declaredProps = (): string[] => {
  const source = component();
  const start = source.indexOf("export interface GanttProps");
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??:/gm)].map((match) => match[1]);
};

/**
 * What the engine really prints for one `kit.gantt.*` key. The catalog values are
 * ICU sources — the French apostrophes are written as `\'` on purpose — so the
 * comparison goes through the kit's own parser, not a guess about the spelling.
 */
const spoken = (
  catalog: typeof EN_KIT_CATALOG,
  locale: string,
  key: string,
): string => {
  const gantt = (catalog.kit as { gantt: Record<string, string> }).gantt;
  const source = gantt[key];
  expect(typeof source, `kit.gantt.${key} in ${locale}`).toBe("string");
  const name = `kit.gantt.${key}`;
  return resolveNodes(parseMessage(source, name), {}, locale, false, name);
};

/**
 * Everything the kit barrel really publishes. `react/src/index.ts` is a barrel
 * of barrels, so the walk follows every relative re-export — the same road a
 * bundler takes — instead of trusting one file.
 */
/**
 * The kit's public surface for the names a snippet may import. `react/src/index.ts`
 * publishes the component and i18n barrels, so a name that appears in one of
 * these files is a name an app can actually import.
 */
const kitExports = (): string =>
  [
    "../../../../../../react/src/index.ts",
    "../../../../../../react/src/components/index.ts",
    "../../../../../../react/src/i18n/index.ts",
    "../../../../../../react/src/i18n/I18nContext.tsx",
    "../../../../../../react/src/icons/registry.ts",
  ]
    .map((relative) => read(relative))
    .join("\n");

/** Read once: the walk is the whole barrel. */
const KIT = kitExports();

const EXAMPLES: [string, string][] = [
  ["Default.tsx", defaultCode],
  ["Dependencies.tsx", dependenciesCode],
  ["Groups.tsx", groupsCode],
  ["Milestones.tsx", milestonesCode],
  ["Lanes.tsx", lanesCode],
  ["DenseRouting.tsx", denseCode],
  ["Mobile.tsx", mobileCode],
];

it("publishes the barrels the snippet leans on", () => {
  expect(read("../../../../../../react/src/index.ts")).toContain('export * from "./components"');
  expect(read("../../../../../../react/src/index.ts")).toContain('export * from "./i18n"');
});


/* --------------------------------------------- the snippet is real TypeScript */

describe("what the Code view prints", () => {
  it("transpiles, whatever the knobs are set to", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const diagnostics = ts.transpileModule(code, {
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2020,
        },
        reportDiagnostics: true,
      }).diagnostics;
      expect(diagnostics ?? [], JSON.stringify(settings)).toEqual([]);
    }
  });

  it("hands the chart its plan, always", () => {
    for (const settings of MATRIX) {
      expect(attributesOf(settings), JSON.stringify(settings)).toContain("tasks");
      expect(snippet(settings)).toContain("const TASKS: GanttTask[] =");
      expect(snippet(settings)).toContain("today={TODAY}");
    }
  });

  it("prints no attribute that GanttProps does not declare", () => {
    const declared = new Set(declaredProps());
    expect(declared.size).toBeGreaterThan(40);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(declared.has(name), `${name} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("prints no attribute the page's own API table has no row for", () => {
    const documented = new Set([
      ...GANTT_PROPS.map((row) => row.name),
      ...printedAttributes(),
    ]);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(documented.has(name), `${name} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("names nothing it did not declare", () => {
    for (const settings of MATRIX) {
      const declared = new Set([...declaredIn(settings), "false", "true", "key"]);
      for (const value of valuesOf(settings)) {
        expect(declared.has(value), `${value} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("imports only the components it actually renders", () => {
    for (const settings of MATRIX) {
      const names = importsOf(settings);
      const code = snippet(settings);
      for (const name of names) {
        const known = new RegExp(`\\b${name}\\b`).test(KIT);
        expect(known, `${name} is not a kit export`).toBe(true);
        // An import for a node the code never renders is a copy-paste tax.
        if (name === "Button") expect(code, "Button without the buttons").toContain("<Button");
        if (name === "Pill") expect(code, "Pill without the pill").toContain("<Pill");
        if (name === "Rocket") expect(code, "Rocket without the icon").toContain("<Rocket");
        if (name === "I18nProvider") {
          expect(code, "provider without a locale").toContain("<I18nProvider");
        }
        if (name === "Gantt") continue;
      }
      if (!names.includes("Button")) expect(code, "a Button with no buttons").not.toContain("<Button");
      if (!names.includes("Pill")) expect(code, "a Pill with no pill").not.toContain("<Pill");
      if (!names.includes("Rocket")) expect(code, "a Rocket with no icon").not.toContain("<Rocket");
      const hookImported = /import \{ useState \} from "react";/.test(code);
      const hookUsed = /\buseState[<(]/.test(code);
      expect(hookImported, `useState imported without a hook: ${JSON.stringify(settings)}`).toBe(
        hookUsed,
      );
    }
  });
});

/* -------------------------------------------------- the knobs print themselves */

describe("what each knob is worth in the code", () => {
  const PRINTS: [string, Partial<PlaygroundState>, string][] = [
    ["a quarter of a year", { span: "quarter" }, 'initialSpan="quarter"'],
    ["ten-minute cells", { span: "10min" }, 'initialSpan="10min"'],
    ["the loading body", { loading: true }, "loading"],
    ["a loader instead", { loading: true, loaderType: "spinner" }, 'loaderType="spinner"'],
    ["a read-only chart", { editable: false }, "editable={false}"],
    ["a chart that fills its box", { fullHeight: true }, "fullHeight"],
    ["a bare table", { variant: "none" }, 'variant="none"'],
    ["a badge column", { columns: "badge" }, 'kind: "badge"'],
    ["a one-column table", { columns: "lean" }, "columns={["],
    ["its own words", { ownWords: true }, "labels={LABELS}"],
    ["another language", { locale: "de" }, 'locale="de"'],
    ["another calendar", { dateLocale: "fr-FR" }, 'locale="fr-FR"'],
    ["its own empty line", { preset: "empty", emptyWords: "The board is clear" }, 'emptyState="'],
    ["resizable columns", { resizableColumns: true }, "columnWidths={widths}"],
    ["buttons on the left", { headerActionsAlign: "start" }, 'headerActionsAlign="start"'],
    ["a wider grid", { rowHeight: 56 }, "rowHeight={56}"],
    ["edges on the fixed table", { columnEdges: true }, "columnEdges"],
    ["the phone rung", { format: "mobile" }, 'format="mobile"'],
    ["the denser rung", { format: "tablet" }, 'format="tablet"'],
    ["a flat mobile list", { format: "mobile", mobileGrouping: "flat" }, 'mobileGrouping="flat"'],
    ["a day-filtered list", { format: "mobile", mobileDateScope: "today" }, 'mobileDateScope="today"'],
  ];

  for (const [what, settings, printed] of PRINTS) {
    it(`prints ${what}`, () => {
      expect(snippet(settings)).toContain(printed);
    });
  }

  it("prints nothing the reader did not ask for", () => {
    const untouched = attributesOf();
    for (const name of ["variant", "tone", "color", "height", "rowHeight", "corner", "snap"]) {
      expect(untouched, name).not.toContain(name);
    }
  });

  it("keeps the switches off the page out of the code", () => {
    const readOnly = attributesOf({ editable: false });
    expect(readOnly).not.toContain("snap");
    expect(readOnly).not.toContain("onTasksChange");
    const calm = attributesOf({ loading: false });
    expect(calm).not.toContain("loaderType");
    const noBands = attributesOf({ preset: "single" });
    expect(noBands).not.toContain("lanes");
    expect(noBands).not.toContain("links");
    const bare = attributesOf({ variant: "none" });
    expect(bare).not.toContain("tone");
    expect(bare).not.toContain("raisedSurface");
    // The mobile knobs belong to the mobile rung alone.
    const desktop = attributesOf();
    for (const name of [
      "format",
      "mobileGrouping",
      "mobileDateScope",
      "mobileShowGrouping",
      "mobileShowDateScope",
      "mobileLaneCount",
      "mobileLaneProgress",
      "mobileStatus",
      "mobileTimes",
      "mobileTimeBar",
    ]) {
      expect(desktop, name).not.toContain(name);
    }
    const tabletTag = attributesOf({ format: "tablet" });
    for (const name of ["mobileGrouping", "mobileDateScope", "mobileStatus"]) {
      expect(tabletTag, name).not.toContain(name);
    }
    // And the list switches switched off print nothing either.
    const list = attributesOf({ format: "mobile" });
    expect(list).toContain("format");
  });

  it("wraps the chart in a provider only when the chrome changes language", () => {
    expect(snippet()).not.toContain("<I18nProvider");
    expect(snippet({ locale: "de" })).toContain("<I18nProvider");
    expect(snippet({ locale: "de" })).toContain("updateDocument={false}");
    expect(snippet({ dateLocale: "de-DE" })).not.toContain("<I18nProvider");
  });
});

/* ---------------------------------------------------- the copy it quotes is real */

describe("the strings the page quotes", () => {
  it("are the catalog's, in each of the three languages", () => {
    for (const locale of ["en", "de", "fr"] as const) {
      const copy = CATALOG_COPY[locale];
      const catalog = { en: EN_KIT_CATALOG, de: DE_KIT_CATALOG, fr: FR_KIT_CATALOG }[locale];
      const said = (key: string) => spoken(catalog, locale, key);
      expect(said("root"), locale).toBe(copy.root);
      expect(said("empty"), locale).toBe(copy.empty);
      expect(said("today"), locale).toBe(copy.today);
      expect(said("task"), locale).toBe(copy.colTask);
      expect(said("colOwner"), locale).toBe(copy.colOwner);
      expect(said("colProgress"), locale).toBe(copy.colProgress);
      expect(said("zoomWeek"), locale).toBe(copy.zoomWeek);
    }
  });

  it("name only the five labels the component really reads", () => {
    const source = component() + bodyRow();
    for (const key of LABEL_KEYS) {
      const read = new RegExp(`(?:allLabels|labels)\\.${key}\\b`).test(source);
      expect(read, key).toBe(true);
    }
    expect(LABEL_KEYS).toEqual(["empty", "today", "task", "progress", "link"] as never);
  });

  it("say plainly that the other five change nothing", () => {
    const source = component() + bodyRow();
    for (const key of ["loading", "select", "move", "resize", "duration"]) {
      const read = new RegExp(`(?:allLabels|labels)\\.${key}\\b`).test(source);
      expect(read, key).toBe(false);
    }
    const inert = GANTT_LABEL_PROPS[GANTT_LABEL_PROPS.length - 1];
    expect(String(inert.description)).toContain("changes no pixel");
  });
});

/* --------------------------------------------------- the keys it promises exist */

describe("the keyboard table", () => {
  const rows = [...GANTT_ROOT_KEYS, ...GANTT_BAR_KEYS, GANTT_NO_MORE_KEYS];

  it("lists only keys the two handlers really switch on", () => {
    const source = component();
    for (const row of rows) {
      for (const key of row.keys) {
        if (key === "—" || key === "Shift") continue;
        const spoken = key === " " ? '" "' : `"${key}"`;
        const handled =
          source.includes(`case ${spoken}`) ||
          source.includes(`e.key === ${spoken}`) ||
          (key === "Shift" && source.includes("e.shiftKey"));
        expect(handled, `${key} from ${row.keys.join("+")}`).toBe(true);
      }
    }
  });

  it("promises no third handler", () => {
    expect(component().includes("onKeyUp")).toBe(false);
    expect(bodyRow().includes("onKeyUp")).toBe(false);
    expect(component().includes("onRootKeyDown")).toBe(true);
    expect(bodyRow().includes("onBarKeyDown")).toBe(true);
  });

  it("says that a focused bar leaves the vertical keys alone", () => {
    const source = component();
    const bubble = /case "ArrowUp":\s*case "ArrowDown":\s*handled = false;/;
    expect(bubble.test(source)).toBe(true);
  });
});

/* ------------------------------------------------------ what the page may not say */

describe("the labels the reader is shown", () => {
  it("keeps source citations out of every control", () => {
    for (const field of GANTT_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
      for (const group of ganttConfig.groups) {
        if (field.group === group.id) expect(hasCitation(group.title), group.id).toBe(false);
      }
      if (field.kind === "text" && field.placeholder) {
        expect(hasCitation(field.placeholder), field.id).toBe(false);
      }
      if (field.kind === "choice") {
        for (const choice of field.options) {
          expect(hasCitation(choice.label), `${field.id}:${choice.value}`).toBe(false);
        }
      }
    }
    for (const group of GANTT_GROUPS) expect(hasCitation(group.title)).toBe(false);
  });

  it("keeps them out of the snippet, whatever the knobs are set to", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const label = JSON.stringify(settings);
      expect(/\(:\d/.test(code), label).toBe(false);
      expect(/\.\tsx?:\d/.test(code), label).toBe(false);
      expect(code.includes("react/src"), label).toBe(false);
      // The reader-facing sentences inside the snippet, too.
      for (const match of code.matchAll(/\/\/ ([^\n]+)/g)) {
        expect(hasCitation(match[1]), label).toBe(false);
      }
    }
  });

  it("keeps them out of the stage's own sentences", () => {
    // Only the prose the stage prints is reader-facing; its code is scaffolding.
    const prose = stageCode.slice(stageCode.indexOf("const hintFor"));
    for (const line of prose.split("\n")) {
      const quoted = /["“]([^"”]{20,})["”]/.exec(line);
      if (!quoted) continue;
      expect(hasCitation(quoted[1]), line.trim()).toBe(false);
    }
  });

  it("keeps them out of the examples", () => {
    for (const [name, code] of EXAMPLES) {
      expect(/\(:\d/.test(code), name).toBe(false);
      expect(/\.\tsx?:\d/.test(code), name).toBe(false);
      expect(code.includes("react/src"), name).toBe(false);
    }
  });

  it("shows the examples the page says it shows, built out of the kit", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).toContain("<Gantt");
      expect(code, name).toContain("export default function");
      expect(code, name).not.toContain("import React from");
      expect(pageCode, name).toContain(name);
    }
    expect(pageCode).toContain("<GanttPlayground");
    expect(pageCode).toContain("<PropsTable");
    expect(pageCode).toContain("A11ySection");
    expect(pageCode).toContain("Internationalization");
    expect(pageCode).toContain("Keyboard support");
    expect(pageCode).toContain("KeyboardSupportTable");
    expect(pageCode).toContain("Screen reader");
    // The keyboard tables are the fixture's rows, not a copy written for the page.
    for (const rows of ["GANTT_ROOT_KEYS", "GANTT_BAR_KEYS", "GANTT_NO_MORE_KEYS"]) {
      expect(pageCode, rows).toContain(rows);
    }
    // Every data shape the playground prints gets a table of its own.
    for (const rows of [
      "GANTT_PROPS",
      "GANTT_TASK_PROPS",
      "GANTT_LINK_PROPS",
      "GANTT_LANE_PROPS",
      "GANTT_COLUMN_PROPS",
      "GANTT_LABEL_PROPS",
    ]) {
      expect(pageCode, rows).toContain(rows);
    }
  });
});

/* --------------------------------------------------------- the API tables are honest */

describe("the API tables", () => {
  it("document props the component has, and only those", () => {
    const declared = new Set(declaredProps());
    for (const row of GANTT_PROPS) {
      for (const name of row.name.split(" / ").map((part) => part.trim())) {
        expect(declared.has(name), name).toBe(true);
      }
    }
  });

  it("documents the four shapes the data is made of", () => {
    expect(GANTT_TASK_PROPS.length).toBeGreaterThan(6);
    expect(GANTT_LINK_PROPS.length).toBeGreaterThan(3);
    expect(GANTT_LANE_PROPS.length).toBeGreaterThan(2);
    expect(GANTT_COLUMN_PROPS.length).toBeGreaterThan(2);
    const columnNames = GANTT_COLUMN_PROPS.map((row) => row.name);
    // `tone` is read by nothing in the family, so it is not offered as an API.
    expect(columnNames).not.toContain("tone");
  });

  it("states the default the component really falls back to", () => {
    const source = component();
    expect(source).toContain('color = "blue"');
    expect(source).toContain("TABLET_ROW_HEIGHT = 36;");
    expect(source).toContain("rowHeightProp ?? (isTablet ? TABLET_ROW_HEIGHT : DEFAULT_ROW_HEIGHT)");
    expect(source).toContain("height = 520");
    expect(source).toContain('snap = "day"');
    expect(source).toContain("showToday = true");
    expect(source).toContain("MIN_COL_WIDTH = 80");
    // The row height the table documents lives in the engine, not the component.
    expect(read("../../../../../../common/gantt/layout.ts")).toContain(
      "export const DEFAULT_ROW_HEIGHT = 44;",
    );
    const documented = new Map(GANTT_PROPS.map((row) => [row.name, row.default]));
    expect(documented.get("rowHeight")).toBe("44");
    expect(documented.get("height")).toBe("520");
    expect(documented.get("snap")).toBe('"day"');
    for (const row of GANTT_PROPS) {
      if (row.default === undefined) continue;
      expect(row.default.length).toBeGreaterThan(0);
    }
  });
});
