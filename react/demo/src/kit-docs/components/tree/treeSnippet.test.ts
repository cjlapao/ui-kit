/**
 * Guards for the Tree playground's Code view. Every claim the snippet makes is checked
 * against three sources of truth: the emitter's real output, the strings and defaults
 * written into `react/src/components/Tree.tsx`, and the kit dictionary the component never
 * consults. Nothing here asserts what the snippet should print from memory — the
 * expectations were read off the emitter and off the component.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { TREE_FIELDS, printedAttributes, treeCode, treeConfig } from "./treePlayground";
import {
  DISABLED_BRANCH,
  TREE_ITEM_PROPS,
  TREE_PROPS,
  countsOf,
  idsOfKind,
  itemsOf,
  seedExpandedIds,
} from "./treeFixture";

import shapeCode from "./examples/Shape.tsx?raw";
import choosingCode from "./examples/Choosing.tsx?raw";
import controlledCode from "./examples/Controlled.tsx?raw";
import filteringCode from "./examples/Filtering.tsx?raw";
import keyboardCode from "./examples/Keyboard.tsx?raw";
import namingCode from "./examples/Naming.tsx?raw";
import pageCode from "./TreePage.tsx?raw";
import stageCode from "./TreePlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TREE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return treeCode({ state, data: {}, h: createEmitter(treeConfig, state) });
};

/** The element itself, from `<Tree` to its `/>`, printed for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<Tree[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no tree");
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
  throw new Error("the printed tree never closes");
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

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const treeSource = (): string => read("../../../../../../react/src/components/Tree.tsx");
const dictionary = (): string => read("../../../../../../common/i18n/builtIn/en.ts");

/* ------------------------------------------------- the element the Code view prints */

describe("the element the Code view prints", () => {
  it("opens with the list it was handed and the name it was given", () => {
    expect(attributesOf()).toEqual(["items", "ariaLabel"]);
    expect(tagOf()).toBe('<Tree items={ITEMS} ariaLabel="Site export" />');
  });

  it("keeps every prop it did not earn out of the snippet", () => {
    const tag = tagOf();
    for (const name of [
      "selectionMode",
      "size",
      "variant",
      "tone",
      "className",
      "filter",
      "emptyMessage",
      "defaultExpandedIds",
      "defaultSelectedIds",
    ]) {
      expect(tag, name).not.toContain(name);
    }
  });

  it("prints the props the reader moves, in the component's own spelling", () => {
    const tag = tagOf({
      selectionMode: "checkbox",
      size: "sm",
      variant: "solid",
      tone: "emerald",
    });
    expect(tag).toContain('selectionMode="checkbox"');
    expect(tag).toContain('size="sm"');
    expect(tag).toContain('variant="solid"');
    expect(tag).toContain('tone="emerald"');
  });

  it("prints a name for the whole tree only while the box holds one", () => {
    expect(tagOf()).toContain('ariaLabel="Site export"');
    expect(tagOf({ ariaLabel: "Release outline" })).toContain('ariaLabel="Release outline"');
    expect(tagOf({ ariaLabel: "" })).not.toContain("ariaLabel");
  });

  it("prints a filter only when one is actually standing", () => {
    expect(tagOf({ filter: "mdx" })).toContain('filter="mdx"');
    expect(tagOf({ filter: "" })).not.toContain("filter");
  });

  it("prints an empty line only where an empty line can appear", () => {
    expect(tagOf({ emptyMessage: "Nothing here" })).not.toContain("emptyMessage");
    expect(tagOf({ dataset: "none", emptyMessage: "Nothing here" })).toContain(
      'emptyMessage="Nothing here"',
    );
    // A filter that matches nothing is the same branch of the component.
    expect(tagOf({ filter: "zzz", emptyMessage: "Nothing here" })).toContain(
      'emptyMessage="Nothing here"',
    );
  });

  it("prints the classes the page puts on the box", () => {
    expect(tagOf({ className: "max-w-sm" })).toContain('className="max-w-sm"');
  });

  it("names the branches it seeds, out of the list it was handed", () => {
    expect(tagOf({ startExpanded: "roots" })).toContain(
      `defaultExpandedIds={[${seedExpandedIds("full", "roots")
        .map((id) => `"${id}"`)
        .join(", ")}]}`,
    );
    expect(tagOf({ startExpanded: "all" })).toContain("defaultExpandedIds={[");
    const all = tagOf({ startExpanded: "all" });
    for (const id of idsOfKind("full", "branches")) expect(all, id).toContain(`"${id}"`);
    expect(tagOf({ startExpanded: "none" })).not.toContain("defaultExpandedIds");
  });

  it("seeds a selection only where a selection can exist", () => {
    expect(tagOf({ startSelected: "one" })).not.toContain("defaultSelectedIds");
    expect(tagOf({ selectionMode: "multiple", startSelected: "one" })).toContain(
      'defaultSelectedIds={["home"]}',
    );
    const branch = tagOf({ selectionMode: "checkbox", startSelected: "branch" });
    expect(branch).toContain('"home"');
    expect(branch).not.toContain('"content"');
  });

  it("hands the same list to the reader as the preview renders", () => {
    const code = snippet();
    for (const id of idsOfKind("full", "all")) expect(code, id).toContain(`id: "${id}"`);
    for (const label of ["Content", "Release notes.mdx", "Inter.woff2"]) {
      expect(code, label).toContain(`label: "${label}"`);
    }
  });

  it("says what the list is before it prints the list", () => {
    const lines = snippet().split("\n");
    const note = lines.find((line) => line.startsWith("// "));
    expect(note).toBeDefined();
    expect(hasCitation(note ?? "")).toBe(false);
    expect(note).toContain("4 roots");
    expect(note).toContain("3 levels");
    expect(snippet({ dataset: "deep" })).toContain("// ");
    expect(snippet({ dataset: "wide" })).toContain("// ");
  });

  it("takes the icons out of the data when the box is unticked", () => {
    expect(snippet()).toContain('icon: "Library"');
    expect(snippet({ showIcons: false })).not.toContain("icon:");
    expect(snippet({ showIcons: false })).toContain('label: "Content"');
  });

  it("marks the one row the page refuses, in the data and nowhere else", () => {
    expect(snippet()).not.toContain("disabled: true");
    const marked = snippet({ disabledBranch: true });
    expect(marked).toContain("disabled: true");
    const line = marked.split("\n").find((each) => each.includes("disabled: true")) ?? "";
    expect(line).toContain(`"${DISABLED_BRANCH}"`);
    expect(marked).toContain("is disabled");
  });

  it("prints an empty list as the empty list it is", () => {
    const code = snippet({ dataset: "none" });
    expect(code).toContain("const ITEMS: TreeItem[] = [];");
    expect(code).toContain("An empty list");
  });

  it("carries no invented props in the items literal", () => {
    const literal = snippet({ dataset: "full", disabledBranch: true });
    for (const key of ["children", "id", "label", "icon", "disabled"]) {
      expect(literal, key).toContain(key);
    }
    for (const key of ["expanded", "selected", "checked", "disabledReason"]) {
      expect(literal, key).not.toContain(`${key}:`);
    }
    expect(countsOf("deep").deepest).toBe(6);
  });

  it("keeps the printed literal and the handed list in step", () => {
    for (const dataset of ["full", "deep", "wide", "single"] as const) {
      const code = snippet({ dataset, showIcons: false, disabledBranch: true });
      const handed = itemsOf(dataset, { icons: false, disabledBranch: true });
      for (const node of handed) {
        expect(code, `${dataset}:${node.id}`).toContain(`id: "${node.id}"`);
        expect(code, `${dataset}:${node.label}`).toContain(`label: "${node.label}"`);
      }
      expect(code).not.toContain("icon:");
    }
  });
});

/* ------------------------------ the controls against the component they drive */

describe("the controls against the component they drive", () => {
  it("names every control without a source citation in it", () => {
    for (const item of TREE_FIELDS) {
      expect(hasCitation(item.label), item.id).toBe(false);
      expect(item.label, item.id).not.toContain("&");
    }
    for (const group of treeConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("drives props the component actually declares", () => {
    const source = treeSource();
    // `className` is not re-declared: it arrives through the HTMLAttributes the props
    // interface extends, which the reader of the snippet still gets.
    expect(source).toContain("extends Omit<\n    React.HTMLAttributes<HTMLDivElement>");
    for (const item of TREE_FIELDS) {
      if (typeof item.prop !== "string") continue;
      if (item.prop === "className") continue;
      expect(new RegExp(`^\\s{2}${item.prop}\\??:`, "mu").test(source), item.prop).toBe(true);
    }
  });

  it("ships each control at the value the component ships", () => {
    const source = treeSource();
    for (const item of TREE_FIELDS) {
      if (typeof item.prop !== "string") continue;
      const destructured = new RegExp(`^\\s{2}${item.prop}\\s*=\\s*(.+?),?$`, "mu").exec(source);
      if (!destructured) continue; // genuinely unset in the component
      const written = destructured[1].trim().replace(/,$/, "");
      const expected =
        typeof item.default === "string" ? JSON.stringify(item.default) : String(item.default);
      // A control whose value the component leaves undefined is a display default, and the
      // only thing that may print it is the reader moving it.
      if (item.docDefault === undefined) {
        expect(tagOf(), item.id).not.toContain(item.prop);
      } else {
        expect(written, item.id).toBe(expected);
      }
    }
  });

  it("documents every attribute the Code view can print", () => {
    const documented = new Set<string>(TREE_PROPS.map((row) => row.name));
    for (const name of printedAttributes()) {
      expect(documented.has(name), name).toBe(true);
    }
    for (const item of TREE_FIELDS) {
      if (typeof item.prop === "string") expect(documented.has(item.prop), item.id).toBe(true);
    }
  });

  it("documents the entry shape the fixture prints", () => {
    expect(TREE_ITEM_PROPS.map((row) => row.name)).toEqual([
      "id",
      "label",
      "icon",
      "children",
      "disabled",
      "trailing",
    ]);
  });

  it("says in the API table what the component's own defaults are", () => {
    const source = treeSource();
    for (const expected of [
      'selectionMode = "none"',
      'tone = "blue"',
      'size = "md"',
      "defaultSelectedIds ?? []",
      "defaultExpandedIds ?? []",
    ]) {
      expect(source).toContain(expected);
    }
    const rows = new Map(TREE_PROPS.map((row) => [row.name, row.default]));
    expect(rows.get("selectionMode")).toContain("none");
    expect(rows.get("tone")).toContain("blue");
    expect(rows.get("size")).toContain("md");
    expect(rows.get("defaultExpandedIds")).toBe("[]");
    expect(rows.get("emptyMessage")).toBeUndefined();
    expect(rows.get("ariaLabel")).toBeUndefined();
  });

  it("publishes the roles and states the page says it publishes", () => {
    const source = treeSource();
    for (const claim of [
      'role="tree"',
      'role="treeitem"',
      'role="group"',
      "aria-expanded",
      "aria-selected",
      "aria-checked",
      "aria-multiselectable",
      "aria-disabled",
      "aria-setsize",
      "aria-posinset",
      "aria-expanded={hasChildren ? expanded : undefined}",
      'aria-hidden="true"',
      "tabIndex={rovingId === node.id ? 0 : -1}",
      "warnIfMissingName(",
    ]) {
      expect(source, claim).toContain(claim);
    }
  });

  it("leaves the chevron out of the accessibility tree, as the page claims", () => {
    const source = treeSource();
    const chevron = /<button[\s\S]{0,300}?aria-hidden="true"/.exec(source);
    expect(chevron).not.toBeNull();
    expect(chevron?.[0]).toContain("tabIndex={-1}");
    expect(source).not.toMatch(/<button[^>]{0,400}tabIndex=\{0\}/u);
  });

  it("keeps the focus ring neutral and the tone for the selection", () => {
    const source = treeSource();
    expect(source).toContain("focus-visible:ring-neutral-400");
    // The row ladder itself moved into the theme table the whole kit reads —
    // the component asks for it by tone and variant and writes no hue class
    // of its own; the checkbox still does, and neither may touch the ring.
    const theme = read("../../../../../../common/theme/Theme.ts");
    expect(theme).toContain("bg-${color}-50/80");
    expect(theme).toContain("text-${color}-800");
    expect(source).toContain("border-${tone}-500");
    expect(source).not.toMatch(/focus-visible:ring-\$\{tone\}/u);
  });

  it("distinguishes a tick from a dash by shape, not by colour", () => {
    const source = treeSource();
    expect(source).toContain('d="M4 8h8"');
    expect(source).toContain('d="M3.5 8.5 6.5 11.5 12.5 4.5"');
  });

  it("dims a refused row and moves on, exactly as the table says", () => {
    const source = treeSource();
    expect(source).toContain("cursor-not-allowed opacity-50");
    expect(source).toContain("aria-disabled={isDisabled || undefined}");
    expect(source).toContain("const list = flat.filter((entry) => !entry.node.disabled)");
    expect(source).toMatch(/if \(isDisabled\) return;/u);
  });

  it("animates nothing it guards, which is the whole of the motion claim", () => {
    const source = treeSource();
    expect(source).toContain("transition-transform duration-150");
    expect(source).not.toContain("motion-reduce");
  });

  it("asks the dictionary for nothing, which is what the page says out loud", () => {
    const source = treeSource();
    expect(source).not.toMatch(/\bt\(\s*["']kit\./u);
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain("useTranslation");
    // No word of its own for an empty tree, in any language.
    expect(source).not.toMatch(/emptyMessage\s*=\s*["']/u);
    expect(dictionary()).not.toMatch(/\btree:\s*\{/u);
  });

  it("lays the hierarchy out in physical pixels, as the i18n topic admits", () => {
    const source = treeSource();
    expect(source).toContain("paddingLeft");
    expect(source).not.toContain("padding-inline-start");
    expect(source).not.toMatch(/\brtl:/u);
    expect(source).toContain("indent: 20");
    expect(source).toContain("indent: 16");
    expect(source).toContain(".toLowerCase()");
  });

  it("binds exactly the keys the component switches on", () => {
    const source = treeSource();
    for (const key of ["ArrowDown", "ArrowUp", "Home", "End", "ArrowRight", "ArrowLeft", "Enter"]) {
      expect(source, key).toContain(`case "${key}"`);
    }
    expect(source).toContain('case " "');
    // Two names never appear as a `case` because the component never intercepts them:
    // `Tab` belongs to the browser and is only meaningful through the roving tabindex, and
    // `Space` is the character the component matches on. Anything else must be a real case.
    const evidence: Record<string, string> = {
      Space: 'case " "',
      Tab: "tabIndex={rovingId === node.id ? 0 : -1}",
    };
    const claimed = (pageCode.match(/keys: \[([^\]]*)\]/g) ?? []).map((line) =>
      line.replace(/keys: \[|\]/g, ""),
    );
    expect(claimed.length).toBe(7);
    for (const entry of claimed) {
      for (const token of entry.split(",")) {
        const key = token.trim().replace(/^"|"$/g, "");
        if (!key || key === "—") continue;
        // The table may only name a key the component really answers to.
        expect(source, key).toContain(evidence[key] ?? `"${key}"`);
      }
    }
  });

  it("claims no key the component does not answer", () => {
    for (const claim of ["PageUp", "Escape", "Esc ", "Ctrl", "Meta", "Alt"]) {
      expect(pageCode, claim).not.toContain(claim);
    }
    // The honest negative: the table says what is absent instead of inventing a binding.
    expect(pageCode).toContain("no type-ahead");
    expect(pageCode).toContain("no modifier");
    expect((pageCode.match(/keys: \["—"\]/g) ?? []).length).toBe(1);
  });

  it("carries the four topics the audit looks for", () => {
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("PropsTable");
    expect(pageCode).toContain("<TreePlayground />");
  });

  it("writes the stage from the same knobs the controls do", () => {
    expect(stageCode).toContain("plainProps(state)");
    expect(stageCode).toContain("shown(\"startExpanded\", state)");
    expect(stageCode).toContain("shown(\"startSelected\", state)");
    expect(stageCode).toContain("seedExpandedIds");
    expect(stageCode).toContain("seedSelectedIds");
    expect(stageCode).not.toContain("expandedIds={");
    expect(stageCode).not.toContain("selectedIds={");
  });
});

/* ---------------------------------------------------------------- the examples */

describe("the examples", () => {
  const examples: [string, string][] = [
    ["Shape.tsx", shapeCode],
    ["Choosing.tsx", choosingCode],
    ["Controlled.tsx", controlledCode],
    ["Filtering.tsx", filteringCode],
    ["Keyboard.tsx", keyboardCode],
    ["Naming.tsx", namingCode],
  ];

  it("are plain components with the kit's own import", () => {
    for (const [name, code] of examples) {
      expect(code, name).toContain("export default function");
      expect(code, name).not.toMatch(/^import React from "react"/mu);
      expect(code, name).toContain('@cjlapao/ui-kit');
      expect(code, name).toContain("<Tree");
    }
  });

  it("carry no source citation in their comments", () => {
    for (const [name, code] of examples) {
      const comments = code.match(/\/\*[\s\S]*?\*\//g) ?? [];
      expect(comments.length, name).toBeGreaterThan(0);
      for (const comment of comments) {
        expect(hasCitation(comment), `${name} comment`).toBe(false);
      }
    }
  });

  it("name the tree they render, so no reader hears an unnamed group", () => {
    for (const [name, code] of examples) {
      expect(code, name).toContain("ariaLabel=");
    }
  });

  it("handed a page the props the page really takes", () => {
    const source = treeSource();
    const names = new Set<string>();
    for (const [, code] of examples) {
      for (const match of code.matchAll(/<Tree\b[\s\S]*?\/>/g)) {
        for (const found of match[0].matchAll(/\n\s{8,}([a-zA-Z][a-zA-Z0-9]*)=/g)) {
          names.add(found[1]);
        }
      }
    }
    for (const name of names) {
      expect(new RegExp(`^\\s{2}${name}\\??:`, "mu").test(source), name).toBe(true);
    }
    expect(names.has("items")).toBe(true);
  });

  it("drives expansion the way the component asks for it", () => {
    expect(controlledCode).toContain("expandedIds={open}");
    expect(controlledCode).toContain("onExpandedChange={setOpen}");
    expect(controlledCode).toContain("collectExpandableIds(ITEMS)");
    expect(filteringCode).toContain("filter={query}");
    expect(choosingCode).toContain('selectionMode="checkbox"');
  });
});
