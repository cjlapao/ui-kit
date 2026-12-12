/**
 * Action Panel's snippet guards, and the page's claims checked against the files
 * that have to support them.
 *
 * A panel has one interesting property for a docs page: almost everything it does
 * is expressed as a class name the kit wrote, so a Code view is the only place a
 * reader can see what the controls actually change. That makes the printed snippet
 * the most exposed thing on the page, and every assertion here is against a source
 * outside this folder — the props against the two interfaces that declare them in
 * `react/src`, the keyboard rows against a scan for key handlers in `Panel.tsx`
 * that expects to find exactly two, the claim that the kit says nothing against
 * all five catalogues, and the printed action column against the same element
 * objects the stage mounts.
 *
 * The parse check asks TypeScript to report diagnostics, which `transpileModule`
 * does not do unless told to, and it is paired with a control that proves a broken
 * snippet cannot walk through it.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  ACTION_PANEL_CONFIG,
  ACTION_PANEL_FIELDS,
  ACTION_PANEL_FILENAME,
  ACTION_PANEL_LEVER_IDS,
  actionPanelCode,
} from "./actionPanelPlayground";
import {
  ACTION_PANEL_PROPS_TABLE,
  DESCRIPTION_TEXT,
  GLYPH_ATTRS,
  GLYPH_NAME,
  ICON_CUSTOM,
  ICON_NONE,
  PANEL_SURFACE_TABLE,
  PRINTED_PROPS,
  SUBTITLE_TEXT,
  TITLE_TEXT,
} from "./actionPanelFixture";
import pageCode from "./ActionPanelPage.tsx?raw";
import stageCode from "./ActionPanelPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const source = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const COMPONENT = source("../../../../../src/components/ActionPanel.tsx");
const PANEL = source("../../../../../src/components/Panel.tsx");
const THEME = source("../../../../../../common/theme/Theme.ts");

/** The two strings the shipped page shows as copyable examples. */
const warningCode = /const warningCode = `([\s\S]*?)`;/.exec(pageCode)?.[1] ?? "";
const listCode = /const listCode = `([\s\S]*?)`;/.exec(pageCode)?.[1] ?? "";

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of ACTION_PANEL_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return actionPanelCode({ state, data: {}, h: createEmitter(ACTION_PANEL_CONFIG, state) });
};

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { variant: "outlined" },
  { variant: "glass", tone: "blue" },
  { tone: "amber", accentColor: "amber" },
  { accent: false },
  { animateAccent: true },
  { corner: "none" },
  { corner: "rounded-xl" },
  { padding: "none" },
  { size: "xl", iconSize: "xs" },
  { icon: ICON_NONE },
  { icon: ICON_CUSTOM },
  { richTitle: false },
  { title: "" },
  { subtitle: "", description: "" },
  { showActions: false },
  { actionCount: "1" },
  { actionCount: "3", actionLayout: "stacked" },
  { onClick: true },
  { onClick: true, clickable: "no" },
  { clickable: "yes" },
  { disabled: true, onClick: true },
  { loading: true, skeletonLines: 7 },
  {
    onClick: true,
    icon: ICON_CUSTOM,
    tone: "emerald",
    actionCount: "3",
    size: "md",
    corner: "rounded-lg",
  },
];

/** The printed element, brace- and quote-aware, so a nested `/>` cannot end it early. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<ActionPanel[\s/>]/.exec(code);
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
    if (depth === 0 && code.startsWith(">", index)) return code.slice(match.index, index + 1);
  }
  throw new Error("the printed panel never closes");
};

/** Attribute names on a tag: expressions emptied, strings emptied, name dropped. */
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

/**
 * The printed tag with every `{expression}` blanked but its strings kept, so a
 * check can ask whether an attribute is on the panel without tripping over the
 * markup inside the composed title — the `<Badge size="sm" tone="amber">` a rich
 * title carries is not the panel's `size` or `tone`.
 */
const attrsText = (changes: Partial<PlaygroundState> = {}): string => {
  const tag = tagOf(changes);
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      flat += depth === 0 ? char : " ";
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      flat += depth === 0 ? char : " ";
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    flat += depth === 0 ? char : " ";
  }
  return flat;
};

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const line = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return line
    ? line[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
};

/**
 * Does the printed panel carry this attribute? A plain substring test is not
 * enough: `subtitle=` contains `title=`, and a guard that trips on the shorter
 * name reports a defect that is not there.
 */
const printsAttr = (changes: Partial<PlaygroundState>, name: string): boolean =>
  new RegExp(`(^|\\s)${name}=`).test(attrsText(changes));

/** Comments only: where a line reference hides when it is not meant for a reader. */
const commentsOf = (code: string): string[] =>
  [
    ...code.matchAll(/\/\*([\s\S]*?)\*\//g),
    ...code.matchAll(/\/\/([^\n]*)/g),
  ]
    .map((match) => (match[1] ?? match[0]).replace(/\s+/g, " ").trim())
    .filter((text) => text !== "");

/** The keys one exported interface declares, read out of the file that owns them. */
const declaredKeys = (code: string, iface: string): string[] => {
  const start = code.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in its own file`).toBeGreaterThan(-1);
  const block = code.slice(start, code.indexOf("\n}", start));
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm)].map((match) => match[1]);
};

const catalogValues = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(catalogValues);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(catalogValues);
  }
  return [];
};

const CATALOGS: readonly [string, unknown][] = [
  ["en", EN_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

/**
 * Parse the snippet the way a bundler would. `transpileModule` does not report
 * diagnostics unless it is told to, and a guard that never receives any is not a
 * guard — hence `reportDiagnostics` here and the negative control beside it. This
 * is a syntax check, not a type check: the snippet's identifiers belong to a
 * program this file does not build.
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
    // The guard above is only worth anything if a broken snippet cannot pass it:
    // an unterminated element and a missing value are the two mistakes a hand
    // written snippet makes.
    expect(transpile(`${snippet()}\nconst broken = <ActionPanel`)).not.toEqual([]);
    expect(transpile(`${snippet()}\nconst broken = ;`)).not.toEqual([]);
  });

  it("imports the kit names it actually uses, and never invents one", () => {
    for (const settings of MATRIX) {
      const names = kitImports(settings);
      expect(names, JSON.stringify(settings)).toContain("ActionPanel");
      expect(names.filter((name) => name !== "ActionPanel")).toEqual(
        names.filter((name) => ["Badge", "Button", "IconButton"].includes(name)),
      );
      expect(new Set(names).size, JSON.stringify(settings)).toBe(names.length);
    }
  });

  it("imports the hook from the library that exports it", () => {
    expect(snippet({ onClick: true })).toContain('import { useState } from "react";');
    expect(snippet()).not.toContain("useState");
    for (const settings of MATRIX) {
      const line = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(settings));
      expect(line?.[1] ?? "", JSON.stringify(settings)).not.toContain("useState");
    }
  });

  it("is filed under the name the Code view shows", () => {
    expect(ACTION_PANEL_FILENAME).toBe("ActionPanel.tsx");
    expect(stageCode).toContain(`filename={ACTION_PANEL_FILENAME}`);
  });

  it("copies out the example a reader can run", () => {
    expect(warningCode).toContain("<ActionPanel");
    expect(transpile(warningCode)).toEqual([]);
  });

  it("copies out the list example too, and it is code", () => {
    /*
     * `description={<ul>...</ul>}` reads like a placeholder that will not parse,
     * and it is worth saying why it does: between tags, JSX takes its children as
     * text, so the three dots are the words a reader sees in the list. It is a
     * poor example — the card beside it renders three real list items, and the
     * snippet does not — but it is valid code, so the guard here is the parse and
     * not a complaint.
     */
    expect(listCode).toContain("description={<ul>...</ul>}");
    expect(transpile(listCode)).toEqual([]);
  });
});

/* ------------------------------------------------------- the opening element */

describe("the element the controls open on", () => {
  it("prints only what differs from the kit's own defaults", () => {
    expect(attributesOf().sort()).toEqual(
      ["actions", "description", "icon", "subtitle", "title"].sort(),
    );
  });

  it("stays quiet about the values the kit already picks", () => {
    for (const printed of [
      "size=",
      "iconSize=",
      "padding=",
      "variant=",
      "corner=",
      "tone=",
      "accentColor=",
      "actionLayout=",
      "skeletonLines=",
      "disabled",
      "loading",
      "accent=",
      "animateAccent",
      "raisedSurface",
      "clickable",
      "onClick",
    ]) {
      const name = printed.replace(/=$/, "");
      expect(printsAttr({}, name), `"${name}" should not be printed at rest`).toBe(false);
    }
    expect(snippet()).not.toContain("useState");
  });

  it("prints the icon it really rendered", () => {
    expect(attrsText()).toContain('icon="Warning"');
    expect(printsAttr({ icon: ICON_NONE }, "icon")).toBe(false);
    expect(attrsText({ icon: "Blueprint" })).toContain('icon="Blueprint"');
  });

  it("never prints a lever as a prop", () => {
    for (const settings of MATRIX) {
      const names = attributesOf(settings);
      for (const lever of ACTION_PANEL_LEVER_IDS) {
        if (lever === "onClick") continue;
        expect(names, JSON.stringify(settings)).not.toContain(lever);
      }
    }
    expect([...ACTION_PANEL_LEVER_IDS]).toContain("richTitle");
  });

  it("writes the copy lines as they were typed", () => {
    expect(attrsText({ richTitle: false })).toContain(`title=${JSON.stringify(TITLE_TEXT)}`);
    expect(attrsText()).toContain(`subtitle=${JSON.stringify(SUBTITLE_TEXT)}`);
    expect(attrsText()).toContain(`description=${JSON.stringify(DESCRIPTION_TEXT)}`);
    expect(printsAttr({ title: "" }, "title")).toBe(false);
    expect(printsAttr({ subtitle: "", description: "" }, "subtitle")).toBe(false);
    expect(printsAttr({ subtitle: "", description: "" }, "description")).toBe(false);
  });

  it("prints the composed title as markup, not as a string", () => {
    const code = tagOf();
    expect(code).toContain("title={<>");
    expect(code).toContain("<Badge");
    expect(code).toContain("Gate awaiting signoff");
    expect(kitImports()).toContain("Badge");
    expect(tagOf({ richTitle: false })).toContain(`title=${JSON.stringify(TITLE_TEXT)}`);
    expect(kitImports({ richTitle: false })).not.toContain("Badge");
  });
});

/* ------------------------------------------------------------ each knob prints */

describe("each control prints the prop it drives", () => {
  it("prints the surface choices only once they leave the kit's defaults", () => {
    expect(tagOf({ variant: "outlined" })).toContain('variant="outlined"');
    expect(tagOf({ corner: "none" })).toContain('corner="none"');
    expect(tagOf({ padding: "none" })).toContain('padding="none"');
    expect(tagOf({ size: "xl" })).toContain('size="xl"');
    expect(tagOf({ iconSize: "xs" })).toContain('iconSize="xs"');
    expect(tagOf({ actionLayout: "stacked" })).toContain('actionLayout="stacked"');
  });

  it("prints a hue for the surface and another for the edge", () => {
    expect(tagOf({ tone: "amber" })).toContain('tone="amber"');
    expect(tagOf({ accentColor: "blue" })).toContain('accentColor="blue"');
    expect(printsAttr({ tone: "" }, "tone")).toBe(false);
    expect(printsAttr({ accentColor: "" }, "accentColor")).toBe(false);
  });

  it("prints the two switches the kit leaves off, and never the one it leaves on", () => {
    expect(tagOf({ accent: false })).toContain("accent={false}");
    expect(tagOf({ animateAccent: true })).toContain("animateAccent");
    expect(tagOf({ raisedSurface: true })).toContain("raisedSurface");
    expect(tagOf({ disabled: true })).toContain("disabled");
    expect(tagOf({ loading: true })).toContain("loading");
  });

  it("prints the line count only when it is not the kit's three", () => {
    expect(tagOf({ loading: true })).not.toContain("skeletonLines");
    expect(tagOf({ loading: true, skeletonLines: 7 })).toContain("skeletonLines={7}");
  });

  it("prints the tri-state answer for clickable, and nothing for auto", () => {
    expect(printsAttr({ clickable: "auto" }, "clickable")).toBe(false);
    expect(tagOf({ clickable: "yes" })).toContain("clickable");
    expect(tagOf({ clickable: "no" })).toContain("clickable={false}");
  });

  it("hands the activation to a handler and shows where the count lives", () => {
    const code = snippet({ onClick: true });
    expect(code).toContain("onClick={activate}");
    expect(code).toContain("const [activations, setActivations] = useState(0);");
    expect(code).toContain("export default function Demo()");
    expect(snippet()).not.toContain("activate");
  });
});

/* ------------------------------------------------------ the printed JSX blocks */

describe("the actions the stage mounts are the actions it prints", () => {
  it("hoists them to a named list the element references", () => {
    const code = snippet();
    expect(code).toContain("actions={panelActions}");
    expect(code).toContain("const panelActions = [");
    expect(code).not.toMatch(/actions=\{\[/);
  });

  it("says where the controls came from", () => {
    expect(snippet()).toContain("// Your controls");
    expect(snippet()).toContain("not generated");
  });

  it("grows and shrinks the column with the knob", () => {
    const count = (changes: Partial<PlaygroundState> = {}): number =>
      (snippet(changes).match(/<Button|<IconButton/g) ?? []).length;
    expect(count({ actionCount: "1" })).toBe(1);
    expect(count()).toBe(2);
    expect(count({ actionCount: "3" })).toBe(3);
    expect(snippet({ actionCount: "3" })).toContain("<IconButton");
    expect(kitImports({ actionCount: "3" })).toContain("IconButton");
    expect(kitImports()).not.toContain("IconButton");
  });

  it("leaves the element out entirely when the reader hides it", () => {
    const code = snippet({ showActions: false });
    expect(code).not.toContain("panelActions");
    expect(code).not.toContain("<Button");
    const names = kitImports({ showActions: false });
    expect(names).not.toContain("Button");
    expect(names).not.toContain("IconButton");
    expect(names).toContain("ActionPanel");
  });

  it("prints the accessibility label of the icon control, because it carries one", () => {
    expect(snippet({ actionCount: "3" })).toContain('srLabel="Refresh checks"');
  });

  it("prints the glyph the stage mounts, attribute for attribute", () => {
    const code = snippet({ icon: ICON_CUSTOM });
    expect(code).toContain(`const ${GLYPH_NAME} = `);
    expect(code).toContain(`icon={<${GLYPH_NAME} />}`);
    for (const [name, value] of Object.entries(GLYPH_ATTRS)) {
      expect(code, name).toContain(`${name}="${value}"`);
    }
    expect(snippet()).not.toContain(GLYPH_NAME);
  });
});

/* ----------------------------------------------------- prose and line numbers */

describe("nothing on the page cites its own source", () => {
  it("keeps line references out of the snippet's comments", () => {
    for (const settings of MATRIX) {
      for (const comment of commentsOf(snippet(settings))) {
        expect(hasCitation(comment), `${comment} in ${JSON.stringify(settings)}`).toBe(false);
      }
    }
  });

  it("keeps them out of the page's own comments too", () => {
    for (const comment of commentsOf(pageCode)) {
      expect(hasCitation(comment), comment).toBe(false);
    }
    for (const comment of commentsOf(stageCode)) {
      expect(hasCitation(comment), comment).toBe(false);
    }
  });
});

/* -------------------------------------------------- the tables against the kit */

describe("the tables name props the component declares", () => {
  const KEYS = [
    ...declaredKeys(COMPONENT, "ActionPanelProps"),
    ...declaredKeys(PANEL, "PanelProps"),
  ];

  /**
   * The surface inherits the ordinary HTML attributes — see the `Omit<` clause
   * asserted below — so a DOM name in a table is legitimate even though it is not
   * spelled in the interface. This is the list of those the tables actually use.
   */
  const INHERITED: readonly string[] = ["onClick"];

  it("documents nothing that is not a prop of the panel or its surface", () => {
    expect(PRINTED_PROPS.length).toBeGreaterThan(20);
    expect(PANEL).toContain("React.HTMLAttributes<HTMLElement>");
    for (const name of PRINTED_PROPS) {
      if (INHERITED.includes(name)) continue;
      expect(KEYS, name).toContain(name);
    }
  });

  it("documents every prop the controls can print", () => {
    const rows = [...ACTION_PANEL_PROPS_TABLE, ...PANEL_SURFACE_TABLE].map((row) => row.name);
    const documented = rows.flatMap((name) =>
      name
        .split("/")
        .map((part) => part.trim())
        .filter((part) => /^[a-zA-Z][a-zA-Z0-9]*$/.test(part)),
    );
    for (const field of ACTION_PANEL_FIELDS) {
      if (!field.prop) continue;
      expect(documented, field.prop).toContain(field.prop);
    }
    expect(documented).toContain("actions");
  });

  it("states the two defaults a reader is most likely to be burned by", () => {
    const rows = [...ACTION_PANEL_PROPS_TABLE, ...PANEL_SURFACE_TABLE];
    const byName = new Map(rows.map((row) => [row.name, row.default]));
    expect(byName.get("padding")).toBe("xs");
    expect(byName.get("tone / color")).toBe("none");
    expect(byName.get("size")).toBe("sm");
    expect(byName.get("accent")).toBe("true");
    expect(byName.get("animateAccent")).toBe("false");
    expect(byName.get("actions / actionLayout / actionClassName")).toBe(
      "empty array / inline / —",
    );
    expect(COMPONENT).toContain('padding = "xs"');
    expect(COMPONENT).toContain('size = "sm"');
    expect(COMPONENT).toContain("actions = []");
    expect(COMPONENT).toContain('actionLayout = "inline"');
  });

  it("keeps the compact inset honest about being narrower than the container scale", () => {
    /*
     * The claim on the page is that this panel's `padding` is the smaller of the
     * two published inset scales. Both scales live in the theme as literal class
     * maps, and the compact one is exactly half the container one at every token —
     * which is the kind of sentence that has to be read off the table, not remembered.
     */
    expect(COMPONENT).toContain("getCompactSurfacePaddingClass(padding)");
    expect(THEME).toContain('DEFAULT_COMPACT_SURFACE_PADDING: SurfacePadding = "xs"');
    expect(THEME).toContain('DEFAULT_SURFACE_PADDING: SurfacePadding = "sm"');
    const compact = /compactSurfacePaddingClasses: Record<SurfacePadding, string> = \{([\s\S]*?)\n\};/.exec(THEME);
    const container = /surfacePaddingClasses: Record<SurfacePadding, string> = \{([\s\S]*?)\n\};/.exec(THEME);
    expect(compact, "the compact inset scale is not where it was promised").not.toBeNull();
    expect(container, "the container inset scale is not where it was promised").not.toBeNull();
    const step = (block: string, token: string): number[] => {
      const row = new RegExp(`${token}: "p-(\\d+(?:\\.\\d+)?)(?: sm:p-(\\d+(?:\\.\\d+)?))?"`).exec(block);
      expect(row, `no ${token} step in the inset table`).not.toBeNull();
      return [Number(row?.[1]), Number(row?.[2] ?? row?.[1])];
    };
    for (const token of ["xs", "sm", "md", "lg", "xl"] as const) {
      const small = step(compact?.[1] ?? "", token);
      const large = step(container?.[1] ?? "", token);
      for (let axis = 0; axis < 2; axis++) {
        expect(small[axis] * 2, `${token} is not half the container step`).toBe(large[axis]);
      }
    }
    expect(PANEL).toContain("getSurfacePaddingClass(");
  });
});

/* ------------------------------------------------------ keyboard and language */

describe("the keyboard table is the whole keyboard", () => {
  it("finds exactly the two keys the surface answers", () => {
    const handler = /const handleCardKeyDown[\s\S]*?\n  \};/.exec(PANEL);
    expect(handler, "the activation handler is not where it was promised").not.toBeNull();
    expect(handler?.[0]).toContain('event.key !== "Enter"');
    expect(handler?.[0]).toContain('event.key !== " "');
    expect(handler?.[0]).toContain("event.target !== sectionRef.current");
    expect(handler?.[0]).toContain("event.preventDefault()");
    expect(handler?.[0]).toContain("sectionRef.current?.click()");
  });

  it("finds no arrow, escape or tab binding anywhere in the two files", () => {
    const combined = `${COMPONENT}\n${PANEL}`;
    expect(combined).not.toMatch(/event\.key === "Escape"|key === "Arrow/);
    expect(COMPONENT).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|\.focus\(/);
  });

  it("lists only those keys, and the tab row, on the page", () => {
    expect(pageCode).toContain('keys: ["Tab"]');
    expect(pageCode).toContain('keys: ["Enter"]');
    expect(pageCode).toContain('keys: ["Space"]');
    expect(pageCode).not.toContain('keys: ["Escape"]');
    expect(pageCode).not.toContain('keys: ["ArrowDown"]');
    /*
     * The keys only exist on a card the kit made clickable, which is why the table
     * is preceded by the sentence saying so.
     */
    expect(PANEL).toContain("tabIndex ?? (isClickable ? (disabled ? -1 : 0) : undefined)");
  });

  it("names the guard that keeps a click from belonging to the card twice", () => {
    expect(PANEL).toContain("isClickOwnedByDescendant(sectionRef.current");
    expect(PANEL).toContain("devWarnA11yOnce(");
    expect(pageCode).toContain("single action");
  });
});

describe("the language claim, checked against every catalogue", () => {
  it("finds no translated string behind the panel", () => {
    expect(COMPONENT).not.toMatch(/useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./);
    /*
     * Panel speaks exactly one translated word — the kebab's accessible name,
     * `kit.panel.moreOptions` — and ActionPanel never mounts a kebab, so
     * nothing behind this panel is translated. The claim holds only as long as
     * that call stays Panel's sole reach into the catalogue.
     */
    expect(COMPONENT).not.toMatch(/\bmenu=\{/);
    const panelCalls = PANEL.match(/t\("kit\.[^"]*"\)/g) ?? [];
    expect(new Set(panelCalls)).toEqual(new Set(['t("kit.panel.moreOptions")']));
  });

  it("finds no key of its own in any of the five catalogues", () => {
    for (const [name, catalog] of CATALOGS) {
      const values = catalogValues(catalog);
      expect(JSON.stringify(values), name).not.toContain("actionPanel");
      expect(JSON.stringify(values), name).not.toContain("Action Panel");
    }
  });

  it("says plainly that the panel contributes no word of its own", () => {
    /*
     * Not even an accessible name for the action column: the trailing region is a
     * plain div the consumer fills, and the component never reaches for aria-label.
     * So there is nothing in either file for a translation to reach.
     */
    expect(COMPONENT).not.toMatch(/aria-label=|aria-live=/);
    expect(COMPONENT).toContain('data-action-panel-part="actions"');
    for (const [name, catalog] of CATALOGS) {
      expect(
        catalogValues(catalog).some((value) => value.trim() === "Actions"),
        `"Actions" is a catalogue string in ${name}`,
      ).toBe(false);
    }
    expect(pageCode).toContain("Internationalization");
  });

  it("keeps the loading state free of anything to translate", () => {
    // The card's only aria-label is the kebab's trigger — chrome, not copy,
    // and ActionPanel mounts no kebab. The loading path still writes no label
    // and no live region: the Loader keeps that by role.
    expect(PANEL.replace(/aria-label=\{kebabLabel\}/g, "")).not.toMatch(/aria-label=|aria-live=/);
    expect(PANEL).toContain("aria-busy");
    expect(pageCode).toContain('aria-busy="false"');
  });
});

/* ------------------------------------------------------ the shipped page frame */

describe("the page a reader lands on is still the page that shipped", () => {
  it("keeps both shipped examples with their cards", () => {
    expect(pageCode).toContain("<ActionPanelPlayground />");
    expect(pageCode).toContain('title="Review gate"');
    expect(pageCode).toContain('filename="ReviewGate.tsx"');
    expect(pageCode).toContain('title="Compact list"');
    expect(pageCode).toContain('filename="QueuedChecks.tsx"');
    expect(pageCode).toContain('role="status"');
    expect(pageCode).toContain("Review &amp; sign off");
    expect(pageCode).toContain("qa-regression-v2");
  });

  it("still says what the header said", () => {
    expect(pageCode).toContain('name="Action Panel"');
    expect(pageCode).toContain("consumer-owned action column");
  });

  it("prints both tables under titles a reader can find", () => {
    expect(pageCode).toContain('title="ActionPanel"');
    expect(pageCode).toContain("props={ACTION_PANEL_PROPS_TABLE}");
    expect(pageCode).toContain("props={PANEL_SURFACE_TABLE}");
    expect(pageCode).toContain("<KeyboardSupportTable");
    expect(pageCode).toContain('<A11yTopic title="Screen reader">');
    expect(pageCode).toContain('<A11yTopic title="Internationalization">');
  });
});
