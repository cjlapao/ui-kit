/**
 * Guards for the Organization Chart playground's Code view. Every claim the snippet makes
 * is checked against three sources of truth: the emitter's real output, the strings and
 * defaults written into react/src/components/OrganizationChart.tsx, and the kit dictionary
 * the component never consults. Nothing here asserts what the snippet should print from
 * memory — the expectations were read off the emitter and off the component.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  CARD_CONTENT_SOURCE,
  ORG_FIELDS,
  orgChartCode,
  orgChartConfig,
  printedAttributes,
} from "./orgChartPlayground";
import {
  DISABLED_BRANCH,
  ORG_CONTEXT_PROPS,
  ORG_NODE_PROPS,
  ORG_PROPS,
  countsOf,
  labelsOfKind,
  nodesForState,
  seedExpandedIds,
  seedSelectedIds,
} from "./orgChartFixture";

import shapeCode from "./examples/Shape.tsx?raw";
import choosingCode from "./examples/Choosing.tsx?raw";
import controlledCode from "./examples/Controlled.tsx?raw";
import customCode from "./examples/Custom.tsx?raw";
import keyboardCode from "./examples/Keyboard.tsx?raw";
import namingCode from "./examples/Naming.tsx?raw";
import pageCode from "./OrgChartPage.tsx?raw";
import stageCode from "./OrgChartPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of ORG_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return orgChartCode({ state, data: {}, h: createEmitter(orgChartConfig, state) });
};

/** The element itself, from `<OrganizationChart` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<OrganizationChart[\s/>]/.exec(code);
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

/** The data section the snippet prints above the component. */
const dataSection = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const start = code.indexOf("const NODES");
  const end = code.indexOf("export default function");
  return code.slice(start, end);
};

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const chartSource = (): string =>
  read("../../../../../../react/src/components/OrganizationChart.tsx");
const dictionary = (): string => read("../../../../../../common/i18n/builtIn/en.ts");

/* ------------------------------------------------ the element the Code view prints */

describe("the element the Code view prints", () => {
  it("opens with the org it was handed and the name it was given", () => {
    expect(attributesOf()).toEqual(["nodes", "ariaLabel"]);
    expect(tagOf()).toBe('<OrganizationChart nodes={NODES} ariaLabel="Company" />');
  });

  it("keeps every prop it did not earn out of the snippet", () => {
    const tag = tagOf();
    for (const name of [
      "selectionMode",
      "tone",
      "collapsible",
      "className",
      "emptyMessage",
      "expandedIds",
      "selectedIds",
      "defaultExpandedIds",
      "defaultSelectedIds",
      "renderNode",
      "onToggle",
      "onSelectionChange",
    ]) {
      expect(tag, name).not.toContain(name);
    }
  });

  it("prints the props the reader moves, in the component's own spelling", () => {
    const tag = tagOf({
      selectionMode: "checkbox",
      tone: "emerald",
      collapsible: false,
      className: "max-h-96",
    });
    expect(tag).toContain('selectionMode="checkbox"');
    expect(tag).toContain('tone="emerald"');
    expect(tag).toContain("collapsible={false}");
    expect(tag).toContain('className="max-h-96"');
  });

  it("prints an open list only when it is not the one the kit ships", () => {
    expect(tagOf({ startExpanded: "all" })).not.toContain("defaultExpandedIds");
    expect(tagOf({ startExpanded: "roots" })).toContain('defaultExpandedIds={["ceo"]}');
    expect(tagOf({ startExpanded: "none" })).toContain("defaultExpandedIds={[]}");
    expect(tagOf({ startExpanded: "roots" })).toContain(
      `defaultExpandedIds={[${seedExpandedIds("full", "roots")
        .map((id) => `"${id}"`)
        .join(", ")}]}`,
    );
  });

  it("seeds a selection only where a selection can exist", () => {
    expect(tagOf({ selectionMode: "none", startSelected: "one" })).not.toContain(
      "defaultSelectedIds",
    );
    expect(tagOf({ selectionMode: "multiple", startSelected: "none" })).not.toContain(
      "defaultSelectedIds",
    );
    const tag = tagOf({ selectionMode: "multiple", startSelected: "one" });
    expect(tag).toContain(`defaultSelectedIds={[${seedSelectedIds("full", "one")
      .map((id) => `"${id}"`)
      .join(", ")}]}`);
    expect(tag).toContain('selectionMode="multiple"');
  });

  it("prints a name for the whole chart only while the box holds one", () => {
    expect(tagOf({ ariaLabel: "" })).not.toContain("ariaLabel");
    expect(tagOf({ ariaLabel: "Hospital staff" })).toContain('ariaLabel="Hospital staff"');
  });

  it("prints an empty line only where an empty line can appear", () => {
    expect(tagOf({ emptyMessage: "Nobody listed" })).not.toContain("emptyMessage");
    expect(tagOf({ dataset: "none", emptyMessage: "Nobody listed" })).toContain(
      'emptyMessage="Nobody listed"',
    );
    expect(tagOf({ dataset: "single", emptyMessage: "Nobody listed" })).not.toContain(
      "emptyMessage",
    );
  });

  it("hands the reader the same org the preview renders", () => {
    const printed = dataSection();
    for (const label of labelsOfKind("full", "all")) {
      expect(printed, label).toContain(`"${label}"`);
    }
    const handed = nodesForState(seeds());
    // The roots are what the page hands over; every card in the diagram has to appear.
    expect(handed.length).toBe(countsOf("full").roots);
    expect((printed.match(/\bid: "/g) ?? []).length).toBe(countsOf("full").rows);
  });

  it("says what the org is before it prints the org", () => {
    const line = snippet()
      .split("\n")
      .find((each) => each.startsWith("// "));
    expect(line).toContain("A company chart");
    expect(line).toContain("1 root");
    expect(line).toContain("4 levels deep");
  });

  it("takes the icons out of the data when the box is unticked", () => {
    expect(snippet({ showIcons: false })).not.toContain("icon:");
    expect(snippet()).toContain('icon: "Users"');
    expect(snippet({ showIcons: false })).toContain("no icons");
  });

  it("takes the second line out of the data when the box is unticked", () => {
    expect(snippet({ showDescriptions: false })).not.toContain("description:");
    expect(snippet()).toContain('description: "Chief Executive"');
    expect(snippet({ showDescriptions: false })).toContain("no second line");
  });

  it("marks the one card the page refuses, in the data and nowhere else", () => {
    const code = snippet({ disabledBranch: true });
    expect((code.match(/disabled: true/g) ?? []).length).toBe(1);
    expect(code).toContain(`"${DISABLED_BRANCH}" is disabled`);
    expect(tagOf({ disabledBranch: true })).not.toMatch(/\bdisabled=/);
  });

  it("prints an empty org as the empty list it is", () => {
    const code = snippet({ dataset: "none" });
    expect(code).toContain("const NODES: OrgChartNode[] = [];");
    expect(code).toContain("No org at all");
    // An empty chart with no words written for it prints no emptyMessage, because the
    // component has no words of its own to fall back on.
    expect(code).not.toContain("emptyMessage");
    expect(snippet({ dataset: "none", emptyMessage: "No org yet" })).toContain(
      'emptyMessage="No org yet"',
    );
  });

  it("prints the wide org as one row of reports under one partner", () => {
    const code = snippet({ dataset: "wide" });
    expect((dataSection({ dataset: "wide" }).match(/\bid: "/g) ?? []).length).toBe(
      countsOf("wide").rows,
    );
    expect(code).toContain('label: "Founding partner"');
    expect(code).toContain(`1 root, 1 branch, ${countsOf("wide").leaves} reports`);
  });

  it("carries no invented keys in the node literal", () => {
    const keys = new Set<string>();
    for (const found of dataSection({ disabledBranch: true }).matchAll(/[{,\s](\w+): "/g)) {
      keys.add(found[1]);
    }
    for (const key of keys) {
      expect(["id", "label", "icon", "description", "children", "disabled"], key).toContain(key);
    }
  });

  it("prints the custom card only when the page draws one", () => {
    expect(snippet()).not.toContain("renderNode");
    expect(snippet()).not.toContain("OrgChartRenderContext");
    const code = snippet({ customContent: true });
    expect(code).toContain("renderNode={cardContent}");
    expect(code).toContain("function cardContent({ node, level, selected }: OrgChartRenderContext)");
    expect(code).toContain("import type { OrgChartNode, OrgChartRenderContext }");
  });

  it("prints the card the preview is actually drawing", () => {
    const printed = CARD_CONTENT_SOURCE.match(/className="([^"]+)"/g) ?? [];
    expect(printed.length).toBeGreaterThan(2);
    for (const classes of printed) {
      expect(stageCode, classes).toContain(classes);
    }
  });

  it("imports only what the snippet uses", () => {
    const imports = snippet({ customContent: true })
      .split("\n")
      .filter((line) => line.startsWith("import"));
    expect(imports).toEqual([
      'import { OrganizationChart } from "@cjlapao/ui-kit";',
      'import type { OrgChartNode, OrgChartRenderContext } from "@cjlapao/ui-kit";',
    ]);
  });
});

/* ------------------------------ the controls against the component they drive */

describe("the controls against the component they drive", () => {
  it("names every control without a source citation in it", () => {
    for (const item of ORG_FIELDS) {
      expect(hasCitation(item.label), item.id).toBe(false);
      expect(item.label, item.id).not.toContain("&");
      if (item.kind === "text" && item.placeholder) {
        expect(hasCitation(item.placeholder), item.id).toBe(false);
      }
      if (item.kind === "choice") {
        for (const choice of item.options) {
          expect(hasCitation(choice.label), `${item.id}:${choice.value}`).toBe(false);
        }
      }
    }
    for (const group of orgChartConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("drives props the component actually declares", () => {
    const source = chartSource();
    // `className` is not re-declared: it arrives through the HTMLAttributes the props
    // interface extends, which the reader of the snippet still gets.
    expect(source).toContain("extends Omit<\n    React.HTMLAttributes<HTMLDivElement>");
    for (const item of ORG_FIELDS) {
      if (typeof item.prop !== "string") continue;
      if (item.prop === "className") continue;
      expect(new RegExp(`^\\s{2}${item.prop}\\??:`, "mu").test(source), item.prop).toBe(true);
    }
  });

  it("ships each control at the value the component ships", () => {
    const source = chartSource();
    for (const item of ORG_FIELDS) {
      if (typeof item.prop !== "string") continue;
      const destructured = new RegExp(`^\\s{2}${item.prop}\\s*=\\s*(.+?),?$`, "mu").exec(source);
      if (!destructured) continue; // genuinely unset in the component
      const written = destructured[1].trim().replace(/,$/, "");
      const expected =
        typeof item.default === "string" ? JSON.stringify(item.default) : String(item.default);
      expect(written, item.id).toBe(expected);
    }
    // The two the component leaves undefined open at "not passed" so nothing prints.
    expect(source).not.toMatch(/^\s{2}ariaLabel\s*=\s*/mu);
    expect(source).not.toMatch(/^\s{2}emptyMessage\s*=\s*/mu);
  });

  it("documents every attribute the Code view can print", () => {
    const documented = new Set<string>(ORG_PROPS.map((row) => row.name));
    for (const name of printedAttributes()) {
      expect(documented.has(name), name).toBe(true);
    }
    for (const item of ORG_FIELDS) {
      if (typeof item.prop === "string") expect(documented.has(item.prop), item.id).toBe(true);
    }
  });

  it("documents the node shape the fixture prints and the context it hands over", () => {
    expect(ORG_NODE_PROPS.map((row) => row.name)).toEqual([
      "id",
      "label",
      "icon",
      "description",
      "children",
      "disabled",
    ]);
    expect(ORG_CONTEXT_PROPS.map((row) => row.name)).toEqual([
      "node",
      "level",
      "selected",
      "expanded",
      "hasChildren",
    ]);
    const source = chartSource();
    for (const key of ["node,", "level: level + 1", "selected: isSelected", "expanded,", "hasChildren,"]) {
      expect(source, key).toContain(key);
    }
  });

  it("says in the API table what the component's own defaults are", () => {
    const source = chartSource();
    for (const expected of [
      "collapsible = true",
      'selectionMode = "none"',
      'tone = "blue"',
      "defaultExpandedIds ?? collectExpandable(nodes)",
      "defaultSelectedIds ?? []",
    ]) {
      expect(source, expected).toContain(expected);
    }
    const rows = new Map(ORG_PROPS.map((row) => [row.name, row.default]));
    expect(rows.get("collapsible")).toContain("true");
    expect(rows.get("selectionMode")).toContain("none");
    expect(rows.get("tone")).toContain("blue");
    expect(rows.get("defaultExpandedIds")).toContain("branch");
    expect(rows.get("defaultSelectedIds")).toBe("[]");
    expect(rows.get("ariaLabel")).toBeUndefined();
    expect(rows.get("emptyMessage")).toBeUndefined();
  });

  it("publishes the roles and states the page says it publishes", () => {
    const source = chartSource();
    for (const claim of [
      'role="tree"',
      'role="treeitem"',
      'role="group" aria-labelledby={cardId}',
      "aria-level={level + 1}",
      "aria-setsize={siblings}",
      "aria-posinset={pos}",
      "aria-expanded={hasChildren ? expanded : undefined}",
      "aria-checked={checkboxState}",
      "aria-disabled={isDisabled || undefined}",
      "aria-multiselectable={",
      "tabIndex={isDisabled ? -1 : 0}",
      "onKeyDown={handleKeyDown}",
      "data-org-id={node.id}",
    ]) {
      expect(source, claim).toContain(claim);
    }
    expect(source).toMatch(/aria-selected=\{\s*selectionMode === "single"/u);
  });

  it("keeps the furniture out of the accessibility tree, as the page claims", () => {
    const source = chartSource();
    // The checkbox box and every connector are aria-hidden; the card carries the state.
    expect(source).toMatch(/aria-hidden="true"[\s\S]{0,120}place-items-center rounded border/u);
    expect((source.match(/aria-hidden="true"/g) ?? []).length).toBeGreaterThanOrEqual(4);
    // And the toggle is a real button with its own name, which is why the reader hears
    // the branch twice — the page says so rather than hiding it.
    expect(source).toMatch(/<button[\s\S]{0,200}aria-expanded=\{expanded\}/u);
    expect(source).toContain("event.stopPropagation();");
  });

  it("gives the toggle an English name the page cannot localise", () => {
    const source = chartSource();
    expect(source).toContain("`Collapse ${node.label}`");
    expect(source).toContain("`Expand ${node.label}`");
    expect(pageCode).toContain("Collapse &#123;label&#125;");
  });

  it("keeps the focus ring neutral and the tone for the selection", () => {
    const source = chartSource();
    expect(source).toContain("focus-visible:ring-2 focus-visible:ring-neutral-400");
    expect(source).toContain("border-${tone}-500 bg-${tone}-50/80");
    expect(source).toContain("bg-${tone}-700");
    expect(source).not.toMatch(/focus-visible:ring-\$\{tone\}/u);
  });

  it("distinguishes a tick from a dash by shape, not by colour", () => {
    const source = chartSource();
    expect(source).toContain('d="M4 8h8"');
    expect(source).toContain('d="M3.5 8.5 6.5 11.5 12.5 4.5"');
  });

  it("dims a refused card and moves on, exactly as the table says", () => {
    const source = chartSource();
    expect(source).toContain("cursor-not-allowed opacity-50");
    expect(source).toContain("if (isDisabled) return;");
    expect(source).toContain("if (!node || node.disabled) return;");
    expect(source).toContain("if (selectable) toggleSelect(node);");
  });

  it("animates nothing it guards, which is the whole of the motion claim", () => {
    const source = chartSource();
    expect(source).toContain("transition-transform duration-150");
    expect(source).toContain('"rotate-90"');
    expect(source).not.toContain("motion-reduce");
  });

  it("asks the dictionary for nothing, which is what the page says out loud", () => {
    const source = chartSource();
    expect(source).not.toMatch(/\bt\(\s*["']kit\./u);
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain("useTranslation");
    // No word of its own for an empty chart, in any language.
    expect(source).not.toMatch(/emptyMessage\s*=\s*["']/u);
    expect(dictionary()).not.toMatch(/\borg(Chart|anizationChart|anization-chart):/u);
  });

  it("lays the diagram out in physical pixels, as the i18n topic admits", () => {
    const source = chartSource();
    expect(source).toContain("left-1/2");
    expect(source).toContain("right-1.5");
    expect(source).toContain("-bottom-2.5");
    expect(source).toContain("max-w-44 truncate");
    expect(source).not.toContain("padding-inline-start");
    expect(source).not.toMatch(/\brtl:/u);
  });

  it("binds exactly the keys the component switches on", () => {
    const source = chartSource();
    expect(source).toContain('event.key !== "Enter"');
    expect(source).toContain('event.key !== " "');
    const evidence: Record<string, string> = {
      Space: 'event.key !== " "',
      Tab: "tabIndex={isDisabled ? -1 : 0}",
    };
    const claimed = (pageCode.match(/keys: \[([^\]]*)\]/g) ?? []).map((line) =>
      line.replace(/keys: \[|\]/g, ""),
    );
    expect(claimed.length).toBe(4);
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
    expect(pageCode).toContain("no arrow keys");
    expect(pageCode).toContain("no type-ahead");
    expect(pageCode).toContain("overflow-x-auto");
    expect((pageCode.match(/keys: \["—"\]/g) ?? []).length).toBe(1);
  });

  it("carries the four topics the audit looks for", () => {
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("PropsTable");
    expect(pageCode).toContain("<OrgChartPlayground />");
  });

  it("writes the stage from the same knobs the controls do", () => {
    expect(stageCode).toContain("plainProps(state)");
    expect(stageCode).toContain('shown("customContent", state)');
    expect(stageCode).toContain('shown("startSelected", state)');
    expect(stageCode).toContain("seedExpandedIds");
    expect(stageCode).toContain("seedSelectedIds");
    expect(stageCode).not.toContain("expandedIds={");
    expect(stageCode).not.toContain("selectedIds={");
    // And it reads what it draws through a ref, so a report is never written by a stale
    // first-render closure.
    expect(stageCode).toContain("const write = useRef(writeBack);");
    expect(stageCode).toContain("new MutationObserver(() => write.current())");
  });
});

/* ---------------------------------------------------------------- the examples */

describe("the examples", () => {
  const examples: [string, string][] = [
    ["Shape.tsx", shapeCode],
    ["Choosing.tsx", choosingCode],
    ["Controlled.tsx", controlledCode],
    ["Custom.tsx", customCode],
    ["Keyboard.tsx", keyboardCode],
    ["Naming.tsx", namingCode],
  ];

  it("are plain components with the kit's own import", () => {
    for (const [name, code] of examples) {
      expect(code, name).toContain("export default function");
      expect(code, name).not.toMatch(/^import React from "react"/mu);
      expect(code, name).toContain("@cjlapao/ui-kit");
      expect(code, name).toContain("<OrganizationChart");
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

  it("name the chart they render, so no reader hears an unnamed group", () => {
    for (const [name, code] of examples) {
      expect(code, name).toContain("ariaLabel=");
    }
  });

  it("handed a page the props the page really takes", () => {
    const source = chartSource();
    const names = new Set<string>();
    for (const [, code] of examples) {
      for (const match of code.matchAll(/<OrganizationChart\b[\s\S]*?\/>/g)) {
        for (const found of match[0].matchAll(/\n\s{6,}([a-zA-Z][a-zA-Z0-9]*)=/g)) {
          names.add(found[1]);
        }
      }
    }
    for (const name of names) {
      expect(new RegExp(`^\\s{2}${name}\\??:`, "mu").test(source), name).toBe(true);
    }
    expect(names.has("nodes")).toBe(true);
  });

  it("drives expansion and selection the way the component asks for it", () => {
    expect(controlledCode).toContain("expandedIds={expanded}");
    expect(controlledCode).toContain("onExpandedChange={setExpanded}");
    expect(controlledCode).toContain("onToggle={(node, isOpen) =>");
    expect(choosingCode).toContain('selectionMode={mode}');
    expect(choosingCode).toContain('onSelectionChange={setIds}');
    expect(customCode).toContain("renderNode={cardContent}");
    expect(customCode).toContain("hasChildren");
    expect(customCode).toContain("OrgChartRenderContext");
    expect(namingCode).toContain('emptyMessage="No one is listed yet"');
    expect(keyboardCode).toContain("selectionMode=\"multiple\"");
  });
});
