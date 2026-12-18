/**
 * Guards for the Task Board playground's Code view.
 *
 * Three sources of truth, and none of them is memory: what `taskBoardCode`
 * really prints, what `TaskBoardProps` really declares in
 * `react/src/components/TaskBoard/TaskBoard.tsx`, and what the kit dictionary
 * really contains in `common/i18n/builtIn/*.ts`. A snippet that prints a prop
 * the component does not have, a string the catalog does not contain, or a key
 * nobody handles is a lie to the reader copying it, so each of those is a test.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { parseMessage, resolveNodes } from "../../../../../../common/i18n/icu";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PropDoc } from "../../shared/A11ySections";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  TASKBOARD_FIELDS,
  TASKBOARD_GROUPS,
  taskBoardCode,
  taskBoardConfig,
} from "./taskBoardPlayground";
import {
  CATALOG_COPY,
  HARD_CODED_COPY,
  INERT_LABEL_KEYS,
  LIVE_LABEL_KEYS,
  TASKBOARD_ACTION_PROPS,
  TASKBOARD_CARD_KEYS,
  TASKBOARD_CARD_PROPS,
  TASKBOARD_COLUMN_PROPS,
  TASKBOARD_GRIP_KEYS,
  TASKBOARD_HELD_KEYS,
  TASKBOARD_LABEL_PROPS,
  TASKBOARD_LANE_PROPS,
  TASKBOARD_NO_MORE_KEYS,
  TASKBOARD_POINTER_KEYS,
  TASKBOARD_PROPS,
  TASKBOARD_SUBTASK_PROPS,
} from "./taskBoardFixture";

import cardTonesCode from "./examples/CardTones.tsx?raw";
import customCardsCode from "./examples/CustomCards.tsx?raw";
import editModeCode from "./examples/EditMode.tsx?raw";
import fieldOperationsCode from "./examples/FieldOperations.tsx?raw";
import liveCollaborationCode from "./examples/LiveCollaboration.tsx?raw";
import productRoadmapCode from "./examples/ProductRoadmap.tsx?raw";
import rulesCode from "./examples/Rules.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import subtasksCode from "./examples/Subtasks.tsx?raw";
import pageCode from "./TaskBoardPage.tsx?raw";
import stageCode from "./TaskBoardPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TASKBOARD_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return taskBoardCode({ state, data: {}, h: createEmitter(taskBoardConfig, state) });
};

/** The element itself, from `<TaskBoard` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<TaskBoard[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no board");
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
  throw new Error("the printed board never closes");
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

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const kit = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return kit
    ? kit[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
};

/** The names a snippet declares: consts at any indent, and both halves of every hook. */
const declaredIn = (changes: Partial<PlaygroundState> = {}): string[] => {
  const code = snippet(changes);
  const consts = [...code.matchAll(/^\s*const ([A-Za-z][A-Za-z0-9_]*)\b/gm)].map((m) => m[1]);
  const hooks = [...code.matchAll(/const \[([^\]]+)\] =/g)].flatMap((m) =>
    m[1].split(",").map((name) => name.trim()),
  );
  const functions = [...code.matchAll(/^\s*(?:async )?function ([A-Za-z][A-Za-z0-9_]*)\b/gm)].map(
    (m) => m[1],
  );
  return [...consts, ...hooks, ...functions];
};

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { layout: "lanes" },
  { format: "tablet" },
  { format: "mobile" },
  { layout: "lanes", format: "mobile" },
  { layout: "lanes", collapsible: false },
  { cardLayout: "compact", size: "xl", color: "rose" },
  { collapsible: false },
  { showHeader: false },
  { showHeader: false, collapsible: false },
  { showHeader: false, addCard: false, openable: false },
  { editMode: true },
  { tones: true, rules: true },
  { maxItems: "5", columnWidth: "288" },
  { subtaskMaxVisible: "1" },
  { loading: true },
  { loading: true, loaderType: "spinner" },
  { error: true },
  { emptyBoard: true },
  { emptyBoard: true, layout: "lanes" },
  { autoCollapseEmpty: true },
  { beforeMove: true, contextMenu: true, noAdd: true },
  { cardActions: false },
  { cardActions: false, openable: false, addCard: false },
  { customLabels: true },
  { language: "de" },
  { language: "fr", customLabels: true },
  { variant: "plain" },
  { variant: "liquid-glass", vibrancy: true, glassOpacity: 40 },
  { variant: "raised", tone: "colored", raisedSurface: true },
  { padding: "p-3", corner: "rounded-2xl", columnCorner: "rounded-lg" },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/TaskBoard/TaskBoard.tsx");
const keyboardSource = (): string =>
  read("../../../../../../react/src/components/TaskBoard/useTaskBoardKeyboard.ts");
const columnDragSource = (): string =>
  read("../../../../../../react/src/components/TaskBoard/useTaskBoardColumnDrag.ts");
const typesSource = (): string => read("../../../../../../common/taskboard/types.ts");
const contextSource = (): string =>
  read("../../../../../../react/src/components/TaskBoard/context.ts");
const sampleSource = (): string => read("../../../../../../common/taskboard/sample.ts");

/** The keys one exported interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const start = source.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??:/gm)].map((match) => match[1]);
};

/**
 * What the kit really renders for one `kit.taskboard.*` key. Catalog values are
 * ICU sources — the apostrophes and umlauts are escapes on purpose — so the
 * comparison goes through the engine's own parser, never a regex guess.
 */
const spoken = (catalog: typeof EN_KIT_CATALOG, locale: string, key: string, values: Record<string, unknown> = {}): string => {
  const board = (catalog.kit as { taskboard: Record<string, string> }).taskboard;
  const source = board[key];
  expect(typeof source, `kit.taskboard.${key} in ${locale}`).toBe("string");
  const name = `kit.taskboard.${key}`;
  return resolveNodes(parseMessage(source, name), values, locale, false, name);
};

const CATALOGS: [string, typeof EN_KIT_CATALOG][] = [
  ["en", EN_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

const FAMILY_FILES = [
  "TaskBoard.tsx",
  "TaskBoardCard.tsx",
  "TaskBoardColumn.tsx",
  "TaskBoardBucket.tsx",
  "TaskBoardLaneGrid.tsx",
  "TaskBoardHeader.tsx",
  "TaskBoardColumnEdit.tsx",
  "TaskBoardColumnEditor.tsx",
  "TaskBoardRemoteGhosts.tsx",
  "useTaskBoardKeyboard.ts",
  "useTaskBoardColumnDrag.ts",
];

/** Everything the board is made of, as one string to search for copy. */
const familySource = (): string =>
  FAMILY_FILES.map((name) => read(`../../../../../../react/src/components/TaskBoard/${name}`)).join(
    "\n",
  );

/** How each row of the fixture's hard-coded table really appears in the source. */
const HARD_CODED_PROBE: Record<string, string> = {
  "task board": 'aria-roledescription="task board"',
  card: 'aria-roledescription="card"',
  "#{tag}": "#{tagLabel(first)}",
  "{points}p": "{card.points}p",
  "{done}/{total}": "{subtasks.done}/{subtasks.total}",
  "{count} / {limit}": "${count} / ${limit}",
};

const EXAMPLES: [string, string][] = [
  ["CardTones.tsx", cardTonesCode],
  ["CustomCards.tsx", customCardsCode],
  ["EditMode.tsx", editModeCode],
  ["FieldOperations.tsx", fieldOperationsCode],
  ["LiveCollaboration.tsx", liveCollaborationCode],
  ["ProductRoadmap.tsx", productRoadmapCode],
  ["Rules.tsx", rulesCode],
  ["States.tsx", statesCode],
  ["Subtasks.tsx", subtasksCode],
];

/* --------------------------------------------- the snippet is real TypeScript */

describe("what the Code view prints", () => {
  it("transpiles, whatever the knobs are set to", () => {
    for (const settings of MATRIX) {
      const diagnostics = ts.transpileModule(snippet(settings), {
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

  it("hands the board its cards and columns, always", () => {
    for (const settings of MATRIX) {
      expect(attributesOf(settings), JSON.stringify(settings)).toContain("cards");
      expect(attributesOf(settings), JSON.stringify(settings)).toContain("columns");
      expect(snippet(settings), JSON.stringify(settings)).toContain("const sample = sampleTaskBoard.");
      expect(snippet(settings), JSON.stringify(settings)).toContain("const CARDS");
      expect(snippet(settings), JSON.stringify(settings)).toContain("const COLUMNS");
    }
  });

  it("draws the sample the layout asks for", () => {
    expect(snippet()).toContain("sampleTaskBoard.roadmap()");
    expect(snippet({ layout: "lanes" })).toContain("sampleTaskBoard.fieldOps()");
    // The two samples really are functions of those names in the engine.
    expect(sampleSource()).toContain("export const sampleTaskBoard = { roadmap, fieldOps };");
  });

  it("prints the lane plan only for the lane layout", () => {
    expect(snippet()).not.toContain("const LANES");
    expect(snippet({ layout: "lanes" })).toContain("const LANES = sample.lanes ?? [];");
    expect(attributesOf({ layout: "lanes" })).toContain("lanes");
    expect(attributesOf()).not.toContain("lanes");
  });

  it("prints the WIP limit the knob adds, on the column the rules name", () => {
    expect(snippet()).toContain('wipLimit: column.id === "building" ? 4 : undefined');
    expect(snippet({ layout: "lanes" })).toContain('wipLimit: column.id === "onsite" ? 5 : undefined');
    expect(snippet({ wip: false })).not.toContain("wipLimit:");
  });

  it("imports from the kit once, and imports nothing it does not use", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      expect((code.match(/from "@cjlapao\/ui-kit";/g) ?? []).length).toBe(1);
      for (const name of kitImports(settings)) {
        const bare = name.replace(/^type /, "");
        const withoutImports = code.replace(/import \{[^}]*\} from "@cjlapao\/ui-kit";/, "");
        expect(
          new RegExp(`[^A-Za-z0-9_.]${bare}\\b`).test(withoutImports),
          `${name} imported unused in ${JSON.stringify(settings)}`,
        ).toBe(true);
      }
    }
  });

  it("names every type it leans on, so the snippet compiles in an app", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      for (const type of ["TaskBoardCard", "TaskBoardColumn", "TaskBoardLane"]) {
        const used = new RegExp(`useState<${type}\\[\\]>`).test(code);
        if (!used) continue;
        expect(kitImports(settings), `${type} needed in ${JSON.stringify(settings)}`).toContain(
          `type ${type}`,
        );
      }
    }
  });

  it("keeps the react import in step with the hooks it prints", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const hookUsed = /\buseState[<(]/.test(code);
      const imported = /import \{[^}]*\} from "react";/.test(code);
      expect(imported, JSON.stringify(settings)).toBe(hookUsed);
      if (!hookUsed) continue;
      const useRefUsed = /\buseRef[<(]/.test(code);
      const useRefImported = /import \{[^}]*useRef[^}]*\} from "react";/.test(code);
      expect(useRefImported, JSON.stringify(settings)).toBe(useRefUsed);
    }
  });

  it("never leaves a handler behind that was never declared", () => {
    for (const settings of MATRIX) {
      // Quotes first: the words inside the copy are not identifiers.
      const code = snippet(settings)
        .replace(/"(?:[^"\\]|\\.)*"/g, '""')
        .replace(/`(?:[^`\\]|\\.)*`/g, "``");
      const declared = new Set(declaredIn(settings));
      for (const name of ["log", "history", "undo", "retry", "guard", "handleMenu", "handleOpen", "handleAddCard", "cardActionsFor", "setUndoCount", "setFailed", "lanes", "columns", "cards"]) {
        // `retry: "Try again"` is a property key, not a use of a `retry` binding.
        const used = new RegExp(`[^A-Za-z0-9_.]${name}\\b( *[^:])`).test(code);
        if (!used) continue;
        expect(declared.has(name), `${name} used in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("wraps the board in a provider only when a language was asked for", () => {
    expect(snippet()).not.toContain("I18nProvider");
    for (const locale of ["de", "fr"]) {
      const code = snippet({ language: locale });
      expect(code).toContain(`<I18nProvider locales={{}} locale="${locale}" detect={false} updateDocument={false}>`);
      expect(code).toContain("</I18nProvider>");
      expect(kitImports({ language: locale })).toContain("I18nProvider");
      expect(
        code.indexOf("I18nProvider locales") < code.search(/^\s*<TaskBoard\s*$/m),
        locale,
      ).toBe(true);
    }
  });

  it("prints one component and a log that holds the callbacks it wired", () => {
    const code = snippet();
    expect(code).toContain("export default function BoardDemo()");
    expect(code).toContain("<TaskBoard");
    expect(code).toContain("<ul");
    expect(code).toContain("onCardsChange");
    expect(code).not.toContain("import React from");
  });
});

/* ------------------------------------------------ what the tag really carries */

describe("the attributes the tag carries", () => {
  it("names nothing the component does not declare", () => {
    const declared = new Set(declaredKeys(component(), "TaskBoardProps"));
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(declared.has(name), `${name} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("stays quiet about a prop that is already the default", () => {
    const quiet = attributesOf();
    expect(quiet).not.toContain("layout");
    expect(quiet).not.toContain("format");
    expect(quiet).not.toContain("size");
    expect(quiet).not.toContain("variant");
    expect(quiet).not.toContain("color");
    expect(quiet).not.toContain("cardLayout");
    expect(quiet).not.toContain("columnWidth");
    expect(quiet).not.toContain("loading");
    expect(quiet).not.toContain("error");
  });

  it("says the thing the moment a knob moves it", () => {
    expect(attributesOf({ cardLayout: "compact" })).toContain("cardLayout");
    expect(attributesOf({ format: "tablet" })).toContain("format");
    expect(attributesOf({ format: "mobile" })).toContain("format");
    expect(tagOf({ format: "mobile" })).toContain('format="mobile"');
    expect(attributesOf({ size: "xl" })).toContain("size");
    expect(attributesOf({ variant: "plain" })).toContain("variant");
    expect(attributesOf({ color: "rose" })).toContain("color");
    expect(attributesOf({ loading: true })).toContain("loading");
    expect(attributesOf({ error: true })).toContain("error");
    expect(attributesOf({ maxItems: "5" })).toContain("maxItems");
    expect(attributesOf({ subtaskMaxVisible: "1" })).toContain("subtaskMaxVisible");
    expect(attributesOf({ editMode: true })).toContain("editMode");
    expect(attributesOf({ autoCollapseEmpty: true })).toContain("autoCollapseEmpty");
  });

  it("wires a callback only for the knob that asks for it", () => {
    expect(attributesOf({ showHeader: false, addCard: false, openable: false })).not.toContain("onAddCard");
    expect(attributesOf()).toContain("onAddCard");
    expect(attributesOf()).not.toContain("onCardContextMenu");
    expect(attributesOf({ contextMenu: true })).toContain("onCardContextMenu");
    // Actions are on by default: the knob's job is to take them away.
    expect(attributesOf()).toContain("cardActions");
    expect(attributesOf({ cardActions: false })).not.toContain("cardActions");
    expect(snippet()).toContain("const cardActionsFor = (card: TaskBoardCard)");
    expect(snippet({ cardActions: false })).not.toContain("cardActionsFor");
    // The align knob prints only when the row exists and hugs the far edge.
    expect(snippet({ actionsAlign: "end" })).toContain('cardActionsAlign="end"');
    expect(snippet()).not.toContain("cardActionsAlign");
    expect(snippet({ cardActions: false, actionsAlign: "end" })).not.toContain("cardActionsAlign");
    // The default card tone prints only when it stops inheriting.
    expect(snippet({ cardTone: "emerald" })).toContain('cardTone="emerald"');
    expect(snippet({ cardTone: "none" })).toContain('cardTone="none"');
    expect(snippet()).not.toContain("cardTone");
    // The links popover is on by default: the knob's job is to take it away.
    expect(attributesOf()).toContain("renderCardLinks");
    expect(attributesOf({ cardLinks: false })).not.toContain("renderCardLinks");
    expect(snippet()).toContain("const linksFor = (card: TaskBoardCard)");
    expect(snippet({ cardLinks: false })).not.toContain("linksFor");
    // The popups follow the board knob by knob — a `follow` knob prints nothing.
    // The corner knobs ship set, so both popups arrive with medium corners.
    expect(attributesOf()).toContain("priorityMenuProps");
    expect(attributesOf()).toContain("linksPopoverProps");
    expect(snippet()).toContain('const PRIORITY_MENU_CHROME: TaskBoardPriorityMenuProps = { corner: "rounded-sm" }');
    expect(snippet()).toContain('const LINKS_POPOVER_CHROME: TaskBoardLinksPopoverProps = { corner: "rounded-sm" }');
    expect(snippet({ menuTone: "amber" })).toContain('{ tone: "amber", corner: "rounded-sm" }');
    expect(snippet({ menuVariant: "subtle", menuCorner: "follow" })).toContain('{ variant: "subtle" }');
    // The item tone is its own knob — the rows wash without touching the surface.
    expect(snippet()).not.toContain("itemTone");
    expect(snippet({ menuItemTone: "teal" })).toContain('{ corner: "rounded-sm", itemTone: "teal" }');
    expect(snippet({ menuCorner: "follow", popoverCorner: "follow" })).not.toContain("_CHROME");
    expect(attributesOf({ beforeMove: true })).toContain("onBeforeMove");
    expect(attributesOf({ noAdd: true })).toContain("canAddCard");
    expect(attributesOf()).not.toContain("canAddCard");
    expect(attributesOf({ customLabels: true })).toContain("labels");
    expect(attributesOf()).not.toContain("labels");
    expect(attributesOf({ collapsible: false })).not.toContain("onCardsChange");
    expect(attributesOf({ collapsible: false })).not.toContain("onColumnsChange");
    expect(attributesOf({ layout: "lanes" })).toContain("onLanesChange");
    expect(attributesOf()).not.toContain("onLanesChange");
    expect(attributesOf({ error: true })).toContain("onRetry");
    // The hover prop is inert without a click opportunity, so the tag says nothing.
    expect(attributesOf()).not.toContain("cardHoverable");
    expect(attributesOf({ cardHoverable: true })).toContain("cardHoverable");
    expect(attributesOf({ cardHoverable: true, openable: false, contextMenu: true })).toContain("cardHoverable");
    expect(attributesOf({ cardHoverable: true, openable: false, contextMenu: false })).not.toContain("cardHoverable");
  });

  it("takes the header apart piece by piece", () => {
    const header = attributesOf();
    expect(header).toContain("title");
    expect(header).toContain("subtitle");
    expect(header).toContain("summary");
    expect(header).toContain("actions");
    expect(header).toContain("icon");
    const bare = attributesOf({ showHeader: false });
    for (const name of ["title", "subtitle", "summary", "actions", "icon"]) {
      expect(bare, name).not.toContain(name);
    }
  });

  it("keeps the height last, because it is the one prop a reader tunes after", () => {
    for (const settings of MATRIX) {
      const tag = tagOf(settings);
      const at = tag.lastIndexOf("height={540}");
      expect(at, JSON.stringify(settings)).toBeGreaterThan(-1);
      const after = tag.slice(at + "height={540}".length).trim();
      // Only the commit handler may follow, never a styling prop sneaking in late.
      expect(
        after === "/>" || after.startsWith("onCardsChange="),
        JSON.stringify(settings),
      ).toBe(true);
    }
  });
});

/* ------------------------------------------------------- the API tables */

describe("the API tables", () => {
  it("documents board props the component has, and only those", () => {
    const declared = new Set(declaredKeys(component(), "TaskBoardProps"));
    for (const row of TASKBOARD_PROPS) {
      for (const name of row.name.split(" / ").map((part) => part.trim())) {
        expect(declared.has(name), name).toBe(true);
      }
    }
  });

  it("documents the four data shapes out of the file that owns them", () => {
    const types = typesSource();
    const pairs: [PropDoc[], string][] = [
      [TASKBOARD_CARD_PROPS, "TaskBoardCard"],
      [TASKBOARD_COLUMN_PROPS, "TaskBoardColumn"],
      [TASKBOARD_LANE_PROPS, "TaskBoardLane"],
      [TASKBOARD_SUBTASK_PROPS, "TaskBoardSubtask"],
      [TASKBOARD_LABEL_PROPS, "TaskBoardLabels"],
    ];
    for (const [rows, iface] of pairs) {
      const declared = new Set(declaredKeys(types, iface));
      expect(rows.length, iface).toBeGreaterThan(3);
      for (const row of rows) {
        // A row may name a family of keys at once: `collapse / expand / …`.
        for (const name of row.name.split(/[/.·]/).map((part) => part.trim())) {
          expect(declared.has(name), `${iface}.${name}`).toBe(true);
        }
      }
    }
  });

  it("documents the card action shape out of the file that owns it", () => {
    const declared = new Set(declaredKeys(contextSource(), "TaskBoardCardAction"));
    expect(TASKBOARD_ACTION_PROPS.length).toBeGreaterThan(3);
    for (const row of TASKBOARD_ACTION_PROPS) {
      for (const name of row.name.split(/[/.·]/).map((part) => part.trim())) {
        expect(declared.has(name), `TaskBoardCardAction.${name}`).toBe(true);
      }
    }
  });

  it("says plainly which labels nobody reads", () => {
    const inert = TASKBOARD_LABEL_PROPS.find((row) =>
      INERT_LABEL_KEYS.every((key) => row.name.includes(key)),
    );
    expect(inert === undefined).toBe(false);
    expect(`${inert?.type} ${inert?.description ?? ""}`).toMatch(/no|never|nobody|unread/i);
  });

  it("states what plain really retires", () => {
    const plain = TASKBOARD_PROPS.find((row) => row.name === "variant");
    expect(plain === undefined).toBe(false);
    const text = `${plain?.description ?? ""} ${TASKBOARD_PROPS.map((r) => r.description).join(" ")}`;
    for (const retired of ["tone", "corner", "padding", "glassOpacity", "vibrancy", "specularMode", "raisedSurface"]) {
      expect(text, retired).toContain(retired);
    }
  });
});

/* --------------------------------------------------- the keyboard rows exist */

describe("the keyboard tables", () => {
  /** A key a table documents has to be a key the source actually tests for. */
  const spelled = (key: string): string => {
    // The reader sees the glyph; the handler compares against the name.
    const glyph: Record<string, string> = {
      "↑": "ArrowUp",
      "↓": "ArrowDown",
      "←": "ArrowLeft",
      "→": "ArrowRight",
      "⌘": "Meta",
    };
    if (glyph[key]) return `"${glyph[key]}"`;
    if (key === "↑ / ↓") return '"ArrowUp"';
    if (key === "Alt") return "altKey";
    if (key === "Shift") return "shiftKey";
    if (key === "Ctrl") return "ctrlKey";
    if (key === "Space") return '" "';
    if (key.startsWith("Alt+")) return key.slice(4);
    if (key.startsWith("Shift+")) return key.slice(6);
    if (key.startsWith("Ctrl+")) return key.slice(5);
    if (key.startsWith("⌘")) return '"z"';
    return `"${key}"`;
  };

  it("lists only keys the card handler tests for", () => {
    const source = keyboardSource();
    for (const row of [...TASKBOARD_CARD_KEYS, ...TASKBOARD_HELD_KEYS]) {
      for (const key of row.keys) {
        if (key === "—") continue;
        expect(source, `${row.action} → ${key}`).toContain(spelled(key));
      }
    }
  });

  it("lists only keys the column grip tests for", () => {
    const source = columnDragSource();
    for (const row of TASKBOARD_GRIP_KEYS) {
      for (const key of row.keys) {
        if (key === "—") continue;
        expect(source, `${row.action} → ${key}`).toContain(spelled(key));
      }
    }
  });

  it("keeps the pointer row honest about the one key it claims", () => {
    expect(TASKBOARD_POINTER_KEYS).toHaveLength(1);
    expect(columnDragSource()).toContain('"Escape"');
  });

  it("owns up to the routes with no key at all", () => {
    expect(TASKBOARD_NO_MORE_KEYS.keys).toEqual(["—"]);
    const source = keyboardSource();
    // Nothing in the family handles these, which is why the row exists.
    for (const absent of ['"Home"', '"End"', '"PageUp"', '"PageDown"', "onKeyUp", "onKeyPress"]) {
      expect(source, absent).not.toContain(absent);
    }
  });

  it("does not claim a key handler on the board root", () => {
    const source = component();
    // The root is an application region; the only keydown hosts live in the hooks.
    expect(source).not.toMatch(/<div[^>]*data-taskboard[\s\S]{0,400}?onKeyDown/);
  });
});

/* --------------------------------------------------------- the copy is real */

describe("the strings the page quotes", () => {
  it("has a catalog entry behind every key the board reads", () => {
    for (const [locale, catalog] of CATALOGS) {
      for (const key of LIVE_LABEL_KEYS) {
        const board = (catalog.kit as { taskboard: Record<string, string> }).taskboard;
        expect(typeof board[key], `${key} in ${locale}`).toBe("string");
      }
    }
  });

  it("reads every one of those keys somewhere in the family", () => {
    const family = familySource();
    for (const key of LIVE_LABEL_KEYS) {
      expect(family.includes(`"${key}"`), key).toBe(true);
    }
  });

  it("keeps the two keys it calls unread genuinely unread", () => {
    for (const key of INERT_LABEL_KEYS) {
      const board = (EN_KIT_CATALOG.kit as { taskboard: Record<string, string> }).taskboard;
      expect(typeof board[key], key).toBe("string");
      expect(keyboardSource()).not.toContain(`"${key}"`);
      expect(component()).not.toContain(`text("${key}"`);
    }
  });

  it("renders the quoted English, German and French words out of the catalogs", () => {
    expect(spoken(EN_KIT_CATALOG, "en", "root")).toBe(CATALOG_COPY.en.root);
    expect(spoken(DE_KIT_CATALOG, "de", "root")).toBe(CATALOG_COPY.de.root);
    expect(spoken(FR_KIT_CATALOG, "fr", "root")).toBe(CATALOG_COPY.fr.root);
    expect(spoken(EN_KIT_CATALOG, "en", "addCard")).toBe(CATALOG_COPY.en.addCard);
    expect(spoken(DE_KIT_CATALOG, "de", "addCard")).toBe(CATALOG_COPY.de.addCard);
    expect(spoken(FR_KIT_CATALOG, "fr", "addCard")).toBe(CATALOG_COPY.fr.addCard);
    expect(spoken(EN_KIT_CATALOG, "en", "empty")).toBe(CATALOG_COPY.en.empty);
    expect(spoken(DE_KIT_CATALOG, "de", "empty")).toBe(CATALOG_COPY.de.empty);
    expect(spoken(FR_KIT_CATALOG, "fr", "empty")).toBe(CATALOG_COPY.fr.empty);
    expect(spoken(EN_KIT_CATALOG, "en", "retry")).toBe(CATALOG_COPY.en.retry);
    expect(spoken(DE_KIT_CATALOG, "de", "retry")).toBe(CATALOG_COPY.de.retry);
    expect(spoken(FR_KIT_CATALOG, "fr", "retry")).toBe(CATALOG_COPY.fr.retry);
    expect(spoken(EN_KIT_CATALOG, "en", "addColumn")).toBe(CATALOG_COPY.en.addColumn);
    expect(spoken(DE_KIT_CATALOG, "de", "addColumn")).toBe(CATALOG_COPY.de.addColumn);
    expect(spoken(FR_KIT_CATALOG, "fr", "addColumn")).toBe(CATALOG_COPY.fr.addColumn);
  });

  it("pluralises the card count in the catalog and not in an override", () => {
    expect(spoken(EN_KIT_CATALOG, "en", "cardCount", { count: 1 })).toBe(CATALOG_COPY.en.cardCountOne);
    expect(spoken(EN_KIT_CATALOG, "en", "cardCount", { count: 3 })).toBe(CATALOG_COPY.en.cardCountOther);
    expect(spoken(DE_KIT_CATALOG, "de", "cardCount", { count: 1 })).toBe(CATALOG_COPY.de.cardCountOne);
    expect(spoken(DE_KIT_CATALOG, "de", "cardCount", { count: 3 })).toBe(CATALOG_COPY.de.cardCountOther);
    expect(spoken(FR_KIT_CATALOG, "fr", "cardCount", { count: 1 })).toBe(CATALOG_COPY.fr.cardCountOne);
    // An override is interpolated for {token}s only: the plural would be printed.
    expect(CATALOG_COPY.en.cardCountOther).not.toContain("plural");
  });

  it("announces a grabbed card in the language the provider is set to", () => {
    const grabbed = spoken(EN_KIT_CATALOG, "en", "grabbed", { title: "Alpha" });
    expect(grabbed).toBe(CATALOG_COPY.en.grabbed.replace("{title}", "Alpha"));
    const german = spoken(DE_KIT_CATALOG, "de", "grabbed", { title: "Alpha" });
    expect(german).toContain("Alpha aufgenommen");
    expect(german).toContain("Leertaste");
    const french = spoken(FR_KIT_CATALOG, "fr", "grabbed", { title: "Alpha" });
    expect(french).toContain("Alpha saisie");
    expect(french).toContain("Flèches");
  });

  it("keeps the hard-coded copy out of the catalog it is quoted against", () => {
    const board = (EN_KIT_CATALOG.kit as { taskboard: Record<string, string> }).taskboard;
    const values = Object.values(board);
    const family = familySource();
    for (const row of HARD_CODED_COPY) {
      // Nothing in the dictionary *is* this string, which is the claim: it is an
      // attribute value or markup the component writes itself, and the component
      // really writes it in the shape the page shows.
      expect(values.includes(row.text), row.text).toBe(false);
      expect(family, row.text).toContain(HARD_CODED_PROBE[row.text] ?? row.text);
    }
  });

  it("exports a default label set nobody calls", () => {
    const types = typesSource();
    expect(types).toContain("export const DEFAULT_TASKBOARD_LABELS: TaskBoardLabels = {");
    expect(read("../../../../../../react/src/components/TaskBoard/index.ts")).toContain(
      "DEFAULT_TASKBOARD_LABELS",
    );
    // Called by nothing in the family: the labels come from the engine instead.
    for (const name of ["TaskBoard.tsx", "TaskBoardCard.tsx", "TaskBoardColumn.tsx", "labels.ts"]) {
      expect(read(`../../../../../../react/src/components/TaskBoard/${name}`), name).not.toContain(
        "DEFAULT_TASKBOARD_LABELS",
      );
    }
  });
});

/* ------------------------------------------------- the sample the stage uses */

describe("the sample behind the stage", () => {
  it("is the two boards the engine ships", () => {
    const source = sampleSource();
    expect(source).toContain("function roadmap(): TaskBoardSample");
    expect(source).toContain("function fieldOps(): TaskBoardSample");
    expect(source.match(/id: "r\d+"/g) ?? []).toHaveLength(16);
    expect(source.match(/id: "f\d+"/g) ?? []).toHaveLength(17);
  });

  it("is the same shape the playground mirrors in its decls", () => {
    const lanes = snippet({ layout: "lanes" });
    expect(lanes).toContain("const LANES = sample.lanes ?? [];");
    expect(lanes).toContain("sampleTaskBoard.fieldOps()");
  });
});

/* --------------------------------------------------------- the reader's prose */

describe("nothing reads like a source dump", () => {
  it("keeps citations out of the controls", () => {
    for (const group of TASKBOARD_GROUPS) expect(hasCitation(group.title)).toBe(false);
    for (const control of TASKBOARD_FIELDS) {
      expect(hasCitation(control.label), control.id).toBe(false);
      if (control.kind === "choice") {
        for (const option of control.options) expect(hasCitation(option.label), control.id).toBe(false);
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
      expect(code, name).toContain("<TaskBoard");
      expect(code, name).toContain("export default function");
      expect(code, name).not.toContain("import React from");
      expect(pageCode, name).toContain(name);
    }
    expect(pageCode).toContain("<TaskBoardPlayground");
    expect(pageCode).toContain("<PropsTable");
    expect(pageCode).toContain("A11ySection");
    expect(pageCode).toContain("Screen reader");
    expect(pageCode).toContain("Keyboard support");
    expect(pageCode).toContain("Internationalization");
    expect(pageCode).toContain("KeyboardSupportTable");
    // The keyboard tables are the fixture's rows, not a copy written for the page.
    for (const rows of [
      "TASKBOARD_CARD_KEYS",
      "TASKBOARD_HELD_KEYS",
      "TASKBOARD_GRIP_KEYS",
      "TASKBOARD_POINTER_KEYS",
      "TASKBOARD_NO_MORE_KEYS",
    ]) {
      expect(pageCode, rows).toContain(rows);
    }
    for (const rows of [
      "TASKBOARD_PROPS",
      "TASKBOARD_CARD_PROPS",
      "TASKBOARD_COLUMN_PROPS",
      "TASKBOARD_LANE_PROPS",
      "TASKBOARD_SUBTASK_PROPS",
      "TASKBOARD_LABEL_PROPS",
    ]) {
      expect(pageCode, rows).toContain(rows);
    }
  });

  it("runs the page off a default export the registry can lazy-load", () => {
    expect(pageCode).toContain("export default function TaskBoardPage()");
    expect(stageCode).toContain("export default function TaskBoardPlayground()");
    expect(pageCode).not.toContain("export const TaskBoardPage");
  });
});
