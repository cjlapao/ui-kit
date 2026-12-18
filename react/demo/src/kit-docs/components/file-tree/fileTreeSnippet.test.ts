/**
 * Guards for the FileTree playground's Code view and the page around it. Every
 * claim the snippet makes is checked against three sources of truth: the emitter's
 * real output, the strings and defaults written into
 * `react/src/components/FileTree.tsx`, and the kit dictionary the component never
 * consults. Nothing here asserts what the snippet should print from memory — the
 * expectations were read off the emitter and off the component.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  FILE_TREE_FIELDS,
  fileTreeCode,
  fileTreeConfig,
  plainFieldIds,
  printedAttributes,
} from "./fileTreePlayground";
import {
  FILE_TREE_PROPS,
  FILE_TREE_QUICK_LINK_PROPS,
  QUICK_LINKS,
  itemsLiteral,
} from "./fileTreeFixture";

import browsingCode from "./examples/Browsing.tsx?raw";
import quickLinksCode from "./examples/QuickLinksAndBoundary.tsx?raw";
import typingPathCode from "./examples/TypingPath.tsx?raw";
import activationsCode from "./examples/Activations.tsx?raw";
import pageCode from "./FileTreePage.tsx?raw";
import stageCode from "./FileTreePlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of FILE_TREE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  const data: Record<string, unknown> = {};
  for (const source of fileTreeConfig.data ?? []) {
    if (source.when && !source.when(state)) continue;
    data[source.id] = source.value(state);
  }
  return fileTreeCode({ state, data, h: createEmitter(fileTreeConfig, state) });
};

/** The element itself, from `<FileTree` to its `/>`, printed for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<FileTree[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no browser");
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
  throw new Error("the printed browser never closes");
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

const read = (relative: string): string => readFileSync(new URL(relative, import.meta.url), "utf8");

const FILES = {
  component: "../../../../../../react/src/components/FileTree.tsx",
  tree: "../../../../../../react/src/components/Tree.tsx",
  dictionary: "../../../../../../common/i18n/builtIn/en.ts",
} as const;

/* ---------------------------------------------------------------- the open */

describe("the Code view opens honest", () => {
  it("opens with the file system and the two names it cannot render without", () => {
    expect([...attributesOf()].sort()).toEqual(["ariaLabel", "items", "rootLabel"]);
    expect(snippet()).toContain(`rootLabel="My Files"`);
    expect(snippet()).toContain(`ariaLabel="Workspace files"`);
  });

  it("opens every other control at the component's own default and prints nothing for it", () => {
    const tag = tagOf();
    for (const prop of ["topId", "quickLinks", "fileIcons", "fileIcon", "headerAriaLabel", "upLabel", "pathLabel", "selectionMode", "size", "variant", "tone", "filter", "emptyMessage", "defaultSelectedIds"]) {
      expect(tag, prop).not.toContain(prop);
    }
  });

  it("prints the file system as a hoisted constant with a note about it", () => {
    const code = snippet();
    expect(code).toContain("const ITEMS = [");
    expect(code).toContain(itemsLiteral("full"));
    expect(code).toContain("logo.png");
    expect(code).toContain("// The file system —");
    // Hoisted, not inlined: the attribute names the constant, never a literal.
    expect(tagOf()).toContain("items={ITEMS}");
    expect(tagOf()).not.toContain("logo.png");
  });

  it("empties the file system to an empty list, not a stand-in", () => {
    expect(snippet({ dataset: "none" })).toContain("const ITEMS = [];");
    expect(snippet({ dataset: "loose" })).toContain("README.md");
  });
});

/* -------------------------------------------------------------- each control */

describe("each control prints its prop and only its prop", () => {
  it("the ceiling prints topId, and prints nothing when unset", () => {
    expect(tagOf({ boundary: "user" })).toContain(`topId="user"`);
    expect(tagOf({ boundary: "home" })).toContain(`topId="home"`);
    expect(tagOf({ boundary: "none" })).not.toContain("topId");
  });

  it("quick links print a hoisted constant — including the chip the tree cannot reach", () => {
    const code = snippet({ quickLinks: true });
    expect(tagOf({ quickLinks: true })).toContain("quickLinks={QUICK_LINKS}");
    expect(code).toContain("const QUICK_LINKS = [");
    expect(code).toContain('"downloads"');
    expect(code).toContain("// The quick links —");
    // Off, the constant is not even declared: the snippet prints no chip.
    expect(snippet()).not.toContain("QUICK_LINKS");
  });

  it("the lock prints locked only while on", () => {
    expect(tagOf()).not.toContain("locked");
    expect(tagOf({ locked: true })).toContain("locked");
  });

  it("the pills ride the data — ITEMS grows a trailing field, no attribute appears", () => {
    // Off, nothing wears a pill and the printed rows say so.
    expect(snippet()).not.toContain("trailing");
    const code = snippet({ gitTags: true });
    expect(code).toContain("trailing:");
    expect(code).toContain("modified");
    expect(code).toContain('tone: "green"');
    // The pills are data, not a prop: no gitTags attribute is ever printed.
    expect(attributesOf({ gitTags: true })).not.toContain("gitTags");
  });

  it("the wear prints only when the reader moves it off the pale wash", () => {
    expect(tagOf()).not.toContain("variant");
    expect(tagOf({ variant: "solid" })).toContain(`variant="solid"`);
  });

  it("the seed prints defaultSelectedIds only once choosing is on and a pick exists", () => {
    // Choosing off, the control is not even on screen — and nothing prints.
    expect(tagOf({ startSelected: "one" })).not.toContain("defaultSelectedIds");
    // Choosing on with nothing picked keeps the attribute out.
    expect(tagOf({ selectionMode: "single" })).not.toContain("defaultSelectedIds");
    // One file: the first leaf in the tree.
    expect(tagOf({ selectionMode: "single", startSelected: "one" })).toContain(
      'defaultSelectedIds={["readme"]}',
    );
    // The whole folder: its files only — folder ids never get chosen.
    expect(tagOf({ selectionMode: "multiple", startSelected: "branch" })).toContain(
      'defaultSelectedIds={["readme", "notes"]}',
    );
    // An emptied file system has nothing to pick, so even a pick prints nothing.
    expect(
      tagOf({ dataset: "none", selectionMode: "single", startSelected: "one" }),
    ).not.toContain("defaultSelectedIds");
  });

  it("the header names print once moved, and never at the component's own words", () => {
    expect(tagOf()).not.toContain("headerAriaLabel");
    expect(tagOf()).not.toContain("upLabel");
    expect(tagOf({ headerAriaLabel: "Folder bar" })).toContain(`headerAriaLabel="Folder bar"`);
    expect(tagOf({ upLabel: "Back" })).toContain(`upLabel="Back"`);
  });

  it("the two names that open above their documented default clear to genuinely unset", () => {
    expect(tagOf({ rootLabel: "" })).not.toContain("rootLabel");
    expect(tagOf({ ariaLabel: "" })).not.toContain("ariaLabel");
    expect(tagOf({ rootLabel: "Disk" })).toContain(`rootLabel="Disk"`);
    expect(tagOf({ ariaLabel: "Files" })).toContain(`ariaLabel="Files"`);
  });

  it("rows print their mode, pitch and tint only when moved off the component's defaults", () => {
    expect(tagOf({ selectionMode: "checkbox" })).toContain(`selectionMode="checkbox"`);
    expect(tagOf({ size: "sm" })).toContain(`size="sm"`);
    expect(tagOf({ tone: "emerald" })).toContain(`tone="emerald"`);
  });

  it("the file-type map is a hoisted constant that only the switch prints", () => {
    const code = snippet({ fileIcons: "sample" });
    expect(tagOf({ fileIcons: "sample" })).toContain("fileIcons={FILE_ICONS}");
    expect(code).toContain("const FILE_ICONS = {");
    // The sample carries both grammars: a suffix key and an exact filename.
    expect(code).toContain('".go": "Code"');
    expect(code).toContain('"README.md": "Book"');
    expect(code).toContain("// The file-type map —");
    // Off, the constant is not even declared — and nothing else leaks the map.
    expect(snippet()).not.toContain("FILE_ICONS");
    expect(snippet()).not.toContain("Docker");
  });

  it("the fallback glyph and the path name print once moved off the component's words", () => {
    expect(tagOf()).not.toContain("fileIcon");
    expect(tagOf()).not.toContain("pathLabel");
    expect(tagOf({ fileIcon: "Library" })).toContain(`fileIcon="Library"`);
    expect(tagOf({ pathLabel: "Type a folder" })).toContain(`pathLabel="Type a folder"`);
  });

  it("the empty line appears only when the browser can actually draw nothing", () => {
    // An empty file system is a certain nothing.
    expect(tagOf({ dataset: "none", emptyMessage: "This folder is empty" })).toContain(
      `emptyMessage="This folder is empty"`,
    );
    expect(tagOf({ emptyMessage: "This folder is empty" })).not.toContain("emptyMessage");
    // A filter with no match inside the browsed folder is nothing too…
    expect(tagOf({ filter: "zzz", emptyMessage: "Nothing here" })).toContain(
      `emptyMessage="Nothing here"`,
    );
    // …while a filter that keeps a row leaves the control hidden even with words in it.
    expect(tagOf({ filter: "logo", emptyMessage: "Nothing here" })).not.toContain("emptyMessage");
  });

  it("the filter prints whatever the reader typed", () => {
    expect(tagOf({ filter: "logo" })).toContain(`filter="logo"`);
    expect(tagOf({ filter: "" })).not.toContain("filter");
  });
});

/* --------------------------------------------------------------- the guards */

describe("labels and prose", () => {
  it("no control label, group title, option label or placeholder is a source citation", () => {
    const printed: string[] = [];
    for (const group of fileTreeConfig.groups) printed.push(group.title);
    for (const field of FILE_TREE_FIELDS) {
      printed.push(field.label);
      if ("placeholder" in field && field.placeholder) printed.push(field.placeholder);
      if (field.kind === "choice") for (const option of field.options) printed.push(option.label);
    }
    for (const source of fileTreeConfig.data ?? []) {
      printed.push(source.label ?? "");
      if (typeof source.note === "string") printed.push(source.note);
    }
    for (const text of printed) {
      if (text) expect(hasCitation(text), text).toBe(false);
    }
  });

  it("the kit dictionary coins nothing for the file tree, and the component never consults it", () => {
    expect(read(FILES.dictionary)).not.toContain("fileTree:");
    expect(read(FILES.component)).not.toContain("useI18n");
  });
});

describe("the printed snippet matches the component", () => {
  it("drives props the component actually declares", () => {
    const source = read(FILES.component);
    for (const item of FILE_TREE_FIELDS) {
      if (typeof item.prop !== "string") continue;
      expect(new RegExp(`^\\s{2}${item.prop}\\??:`, "mu").test(source), item.prop).toBe(true);
    }
    // The data sources' props are public props too.
    for (const data of fileTreeConfig.data ?? []) {
      if (typeof data.prop !== "string") continue;
      expect(new RegExp(`^\\s{2}${data.prop}\\??:`, "mu").test(source), data.prop).toBe(true);
    }
  });

  it("ships each control at the component's own value, not a flattering one", () => {
    const source = read(FILES.component);
    for (const id of [...plainFieldIds(), "boundary"]) {
      const item = FILE_TREE_FIELDS.find((field) => field.id === id);
      if (!item) throw new Error(`no field ${id}`);
      const prop = typeof item.prop === "string" ? item.prop : item.id;
      const destructured = new RegExp(`^\\s{2}${prop}\\s*=\\s*(.+?),?$`, "mu").exec(source);
      if (!destructured) continue; // genuinely unset in the component — no default to match
      const expected =
        item.docDefault !== undefined
          ? JSON.stringify(item.docDefault)
          : JSON.stringify(item.default);
      if (item.docDefault === undefined) {
        // A control with no component default must not be printed at its default.
        expect(tagOf(), item.id).not.toContain(item.prop);
      } else {
        const written = new RegExp(`^\\s{2}${prop}\\s*=\\s*(.+?),?$`, "mu").exec(source);
        expect(written?.[1].replace(/,$/, ""), item.id).toBe(expected);
      }
    }
  });

  it("documents every attribute the Code view can print", () => {
    const names = FILE_TREE_PROPS.map((prop) => prop.name);
    for (const attribute of printedAttributes()) {
      expect(names, attribute).toContain(attribute);
    }
  });

  it("has one row per public prop of FileTreeProps", () => {
    const source = read(FILES.component);
    const start = source.indexOf("export interface FileTreeProps {");
    const end = source.indexOf("\n}", start);
    expect(start).toBeGreaterThan(-1);
    const declared = [...source.slice(start, end).matchAll(/^\s{2}([A-Za-z][A-Za-z0-9]*)\??:/gm)].map(
      (match) => match[1],
    );
    expect(declared.length).toBeGreaterThanOrEqual(25);
    expect([...FILE_TREE_PROPS.map((prop) => prop.name)].sort()).toEqual([...declared].sort());
  });

  it("the API table says what the component's own defaults are", () => {
    const source = read(FILES.component);
    const rows = new Map(FILE_TREE_PROPS.map((prop) => [prop.name, prop.default ?? ""]));
    expect(source).toContain('headerAriaLabel = "File navigation"');
    expect(rows.get("headerAriaLabel")).toContain("File navigation");
    expect(source).toContain('upLabel = "Go up one level"');
    expect(rows.get("upLabel")).toContain("Go up one level");
    expect(source).toContain('selectionMode = "none"');
    expect(rows.get("selectionMode")).toContain("none");
    expect(source).toContain('tone = "blue"');
    expect(rows.get("tone")).toContain("blue");
    expect(source).toContain('size = "md"');
    expect(rows.get("size")).toContain("md");
    expect(rows.get("defaultSelectedIds")).toBe("[]");
    expect(rows.get("defaultExpandedIds")).toBe("[]");
  });

  it("the quick-links table is exactly the chip's fields", () => {
    expect(FILE_TREE_QUICK_LINK_PROPS.map((prop) => prop.name)).toEqual(["id", "label", "icon"]);
    const icon = FILE_TREE_QUICK_LINK_PROPS.find((prop) => prop.name === "icon");
    expect(icon?.type).toContain("ReactElement");
    // And the fixture's chips really are the table's shape.
    for (const link of QUICK_LINKS) {
      expect(typeof link.id).toBe("string");
      expect(typeof link.label).toBe("string");
    }
  });
});

/* ------------------------------------------------------------------- a11y */

describe("the page carries the sections the audit wants", () => {
  it("has the three required topics and the API tables", () => {
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("<PropsTable");
    expect(pageCode).toContain("<FileTreePlayground />");
  });

  it("the keyboard table maps each row to a real binding", () => {
    const rows = [...pageCode.matchAll(/keys:\s*\[([^\]]+)\]/g)];
    expect(rows.length).toBeGreaterThanOrEqual(6);
    const source = `${read(FILES.component)}\n${read(FILES.tree)}`;
    for (const row of rows) {
      const keys = [...row[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
      for (const key of keys) {
        if (key === "—") continue;
        const evidence: Record<string, string> = {
          Space: '" "',
          Enter: '"Enter"',
          Tab: 'type="button"',
          Home: '"Home"',
          End: '"End"',
        };
        expect(source, key).toContain(evidence[key] ?? `"${key}"`);
      }
    }
  });

  it("the screen-reader topic names the three strings the kit coins", () => {
    expect(read(FILES.component)).toContain('headerAriaLabel = "File navigation"');
    expect(pageCode).toContain("File navigation");
    expect(read(FILES.component)).toContain('upLabel = "Go up one level"');
    expect(pageCode).toContain("Go up one level");
    expect(read(FILES.component)).toContain('pathLabel = "Folder path"');
    expect(pageCode).toContain("Folder path");
    // And the path field's error state is documented, not just present.
    expect(pageCode).toContain("aria-invalid");
  });
});

/* --------------------------------------------------------------- examples */

describe("examples", () => {
  const examples = [
    ["Browsing.tsx", browsingCode],
    ["QuickLinksAndBoundary.tsx", quickLinksCode],
    ["TypingPath.tsx", typingPathCode],
    ["Activations.tsx", activationsCode],
  ] as const;

  it("are plain components with no scaffolding", () => {
    for (const [name, code] of examples) {
      expect(code, name).toMatch(/export default function (\w+)\(/);
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).toContain("<FileTree");
      // The tree underneath still has to be named — every example proves the rule.
      expect(code, name).toMatch(/ariaLabel=\{?"[^"]+"/);
      expect(code, name).not.toMatch(/TODO|FIXME|@ts-expect|eslint/);
      for (const comment of code.matchAll(/\/\*\*?\s*([\s\S]*?)\*\//g)) {
        expect(hasCitation(comment[1]), `${name} comment`).toBe(false);
      }
    }
  });

  it("each card shows the behaviour its title promises", () => {
    expect(browsingCode).toContain('rootLabel="My Files"');
    expect(browsingCode).toContain("onCurrentChange");
    expect(quickLinksCode).toContain('topId="user"');
    expect(quickLinksCode).toContain('defaultCurrentId="home"');
    expect(quickLinksCode).toContain("QUICK_LINKS");
    expect(quickLinksCode).toContain('"downloads"'); // the chip that renders disabled
    expect(typingPathCode).toContain('defaultCurrentId="documents"');
    expect(typingPathCode).toContain("onCurrentChange");
    expect(typingPathCode).not.toContain("onActivate");
    expect(activationsCode).toContain("onActivate");
    // The override example must not also be a browsing example.
    expect(activationsCode).not.toContain("topId");
  });
});

/* ------------------------------------------------------------------ stage */

describe("the stage is written from the same knobs", () => {
  it("the preview consumes the values the snippet prints", () => {
    // Every plain field reaches the browser through the shared gate.
    expect(stageCode).toContain("plainProps(state)");
    // The chips are resolved from the same data source the Code view prints.
    expect(stageCode).toContain("data.quickLinks");
    // So is the file-type map — one resolution, snippet and pixels alike.
    expect(stageCode).toContain("data.fileIconsMap");
    // The file system is the same resolution the printed ITEMS is built from —
    // dataset and pills alike.
    expect(stageCode).toContain("fileSystemOf(state)");
    // And nothing the playground does may control the browse position or the folds.
    expect(stageCode).not.toContain("currentId={");
    expect(stageCode).not.toContain("expandedIds={");
  });
});
