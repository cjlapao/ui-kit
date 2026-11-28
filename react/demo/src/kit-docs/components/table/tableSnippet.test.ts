/**
 * Guards for the Table playground's Code view. Every claim the snippet makes is
 * checked against three sources of truth: the emitter's real output, the kit's own
 * copy in `common/i18n/builtIn/en.ts`, and the defaults `Table.tsx` destructures.
 * Nothing here asserts what the snippet *should* print from memory — the
 * expectations were read off the emitter and off the component.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  TABLE_FIELDS,
  printedAttributes,
  tableCode,
  tableConfig,
} from "./tablePlayground";
import { COPY, COPY_DE, LATER, LEDGER, TABLE_PROPS, columnIds } from "./tableFixture";

import surfacesCode from "./examples/Surfaces.tsx?raw";
import densitiesCode from "./examples/Densities.tsx?raw";
import pagingCode from "./examples/Paging.tsx?raw";
import groupingCode from "./examples/Grouping.tsx?raw";
import loadingCode from "./examples/LoadingAndEmpty.tsx?raw";
import persistenceCode from "./examples/Persistence.tsx?raw";
import pageCode from "./TablePage.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TABLE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return tableCode({ state, data: {}, h: createEmitter(tableConfig, state) });
};

/** The element itself, from `<Table` to its `/>`. */
const tagOf = (code: string): string => {
  const match = /<Table[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no table");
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
  throw new Error("the printed table never closes");
};

/** Just the attribute names the tag carries, in the order the emitter wrote them. */
const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] => {
  const tag = tagOf(snippet(changes));
  // An attribute name is a word standing between two groups, outside any { … }
  // value: inside one, `owner: true,` is data rather than an attribute.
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

/** The kit's own sources, read the way the docs describe them. */
const read = (relative: string): string => readFileSync(new URL(relative, import.meta.url), "utf8");

const kitSource = (): string =>
  read("../../../../../../react/src/components/Table.tsx") +
  read("../../../../../../react/src/components/TableInfiniteScroll.tsx") +
  read("../../../../../../react/src/components/Loader.tsx");

const field = (id: string) => {
  const found = TABLE_FIELDS.find((each) => each.id === id);
  if (!found) throw new Error(`no field "${id}"`);
  return found;
};

/* ------------------------------------------------------------- the whole tag */

describe("the element the Code view prints", () => {
  it("prints exactly one table", () => {
    const code = snippet({ selection: true, headerActions: true, panelItem: true });
    expect((code.match(/<Table[\s/>]/g) ?? []).length).toBe(1);
  });

  it("hands over the two arrays and the key, and nothing else, at the defaults", () => {
    expect(tagOf(snippet())).toBe("<Table columns={COLUMNS} data={ROWS} rowKey={(row) => row.id} />");
  });

  it("keeps rowKey beside data whatever else the reader turns on", () => {
    for (const changes of [
      {},
      { loading: true },
      { pagination: true },
      { infiniteScroll: true },
      { panelItem: true },
      { selection: true },
    ] as Partial<PlaygroundState>[]) {
      const tag = tagOf(snippet(changes));
      expect(tag).toContain("rowKey={(row) => row.id}");
      expect(tag.indexOf("data={ROWS")).toBeLessThan(tag.indexOf("rowKey={(row) => row.id}"));
    }
  });

  it("names no attribute the fixture does not claim", () => {
    const claims = new Set([...printedAttributes(), "columns", "data", "rowKey"]);
    const everything = {
      dataset: "ledger",
      variant: "glass",
      tone: "emerald",
      color: "amber",
      density: "minimal",
      corner: "rounded-lg",
      panelVariant: "tonal",
      panelTone: "sky",
      panelCorner: "rounded-md",
      striped: true,
      bordered: true,
      noBorders: true,
      hoverable: false,
      stickyHeader: true,
      stickyActions: true,
      raisedSurface: true,
      headerTitle: "Ledger",
      headerActions: true,
      footer: true,
      showColumnSelector: true,
      groupable: true,
      userStickyColumns: true,
      resizableColumns: true,
      defaultSort: "uptime",
      sortDirection: "asc",
      manualSorting: true,
      showGroupHeader: false,
      defaultGroupExpanded: false,
      loading: true,
      loaderType: "progress",
      loaderProgress: 45,
      skeletonRows: 3,
      loadingMessage: "Reading",
      maxHeight: 320,
      fullHeight: true,
      panelItem: true,
      defaultView: "panel",
      panelMinItemWidth: 240,
      panelGap: 12,
      storageKey: "fleet",
      storagePrefix: "docs",
      selection: true,
      rowClick: true,
      rowHighlight: true,
      rowClassName: true,
      hideChannel: true,
      columnWidths: true,
    } satisfies Partial<PlaygroundState>;
    for (const name of attributesOf(everything)) {
      expect(claims.has(name), `the tag prints ${name}, which the fixture does not claim`).toBe(true);
    }
  });

  it("lists the attributes it may print once, in order", () => {
    const names = printedAttributes();
    expect(names.length).toBeGreaterThan(40);
    expect(new Set(names).size).toBe(names.length);
    expect([...names].sort()).toEqual(names);
  });
});

/* ------------------------------------------------- what stays out of the tag */

describe("the silence at the shipped defaults", () => {
  it("prints nothing for a control the reader never moved", () => {
    const tag = tagOf(snippet());
    const always = new Set(["columns", "data", "rowKey"]);
    for (const name of printedAttributes()) {
      if (always.has(name)) continue;
      expect(tag, name).not.toContain(`${name}=`);
      expect(tag, name).not.toContain(` ${name}`);
    }
  });

  it("leaves the surface, tone and accent out until they leave the component's own values", () => {
    expect(tagOf(snippet())).not.toContain("variant=");
    expect(tagOf(snippet({ variant: "glass" }))).toContain('variant="glass"');
    expect(tagOf(snippet({ tone: "emerald" }))).toContain('tone="emerald"');
    expect(tagOf(snippet())).not.toContain("tone=");
    expect(tagOf(snippet())).not.toContain("color=");
    expect(tagOf(snippet({ color: "amber" }))).toContain('color="amber"');
  });

  it("prints a boolean as the bare name, and as ={false} when it is switched off", () => {
    expect(tagOf(snippet({ striped: true }))).toContain(" striped");
    expect(tagOf(snippet())).not.toContain("striped");
    expect(tagOf(snippet({ bordered: true, hoverable: false }))).toContain(" hoverable={false}");
    expect(tagOf(snippet({ noBorders: true }))).toContain(" noBorders");
  });

  it("prints a number as an expression, not a quoted word", () => {
    expect(tagOf(snippet({ maxHeight: 320 }))).toContain("maxHeight={320}");
    expect(tagOf(snippet({ maxHeight: 320 }))).not.toContain('maxHeight="320"');
    expect(tagOf(snippet({ loading: true, loaderType: "skeleton", skeletonRows: 3 }))).toContain(
      "skeletonRows={3}",
    );
    expect(tagOf(snippet({ panelItem: true, panelMinItemWidth: 240, panelGap: 12 }))).toContain(
      "panelGap={12}",
    );
  });

  it("keeps a child control silent while its parent is off", () => {
    // skeletonRows belongs to the skeleton treatment, loaderProgress to the bar,
    // panelGap to the card view's auto-fill track (only read beside a minimum
    // width), and the group toggles to a grouping.
    expect(tagOf(snippet({ skeletonRows: 3 }))).not.toContain("skeletonRows");
    expect(tagOf(snippet({ loading: true, loaderType: "spinner", loaderProgress: 45 }))).not.toContain(
      "loaderProgress",
    );
    expect(tagOf(snippet({ panelGap: 12 }))).not.toContain("panelGap");
    expect(tagOf(snippet({ panelItem: true, panelGap: 12 }))).not.toContain("panelGap");
    expect(tagOf(snippet({ showGroupHeader: false }))).not.toContain("showGroupHeader");
  });

  it("hides the reader's group picker the moment the page fixes the column", () => {
    const both = tagOf(snippet({ groupBy: "region", defaultGroupBy: "owner" }));
    expect(both).toContain('groupBy="region"');
    expect(both).not.toContain("defaultGroupBy");
    expect(tagOf(snippet({ groupable: true, defaultGroupBy: "owner" }))).toContain(
      'defaultGroupBy="owner"',
    );
  });
});

/* ------------------------------------------------------ the loading treatments */

describe("the three loading treatments", () => {
  it("brings the companion each treatment actually has", () => {
    const spinner = tagOf(snippet({ loading: true }));
    expect(spinner).toContain(" loading");
    expect(spinner).not.toContain("skeletonRows");
    expect(spinner).not.toContain("loaderProgress");

    const skeleton = tagOf(snippet({ loading: true, loaderType: "skeleton", skeletonRows: 3 }));
    expect(skeleton).toContain('loaderType="skeleton"');
    expect(skeleton).toContain("skeletonRows={3}");
    expect(skeleton).not.toContain("loaderProgress");

    const bar = tagOf(snippet({ loading: true, loaderType: "progress", loaderProgress: 45 }));
    expect(bar).toContain('loaderType="progress"');
    expect(bar).toContain("loaderProgress={45}");
    expect(bar).not.toContain("skeletonRows");
  });

  it("quotes the message the reader typed and drops it when emptied", () => {
    expect(snippet({ loading: true, loadingMessage: "Reading the ledger" })).toContain(
      'loadingMessage="Reading the ledger"',
    );
    expect(snippet({ loading: true, loadingMessage: "" })).not.toContain("loadingMessage");
  });
});

/* ------------------------------------------------------- paging and appending */

describe("too many rows", () => {
  it("prints the footer's contract with the fixture's own count", () => {
    const code = snippet({ pagination: true, pageSize: 5 });
    expect(code).toContain("const [page, setPage] = useState(1);");
    expect(code).toContain("const [pageSize, setPageSize] = useState(5);");
    expect(code).toContain(`  total: ${LEDGER.length},`);
    expect(code).toContain("  onPageChange: setPage,");
    expect(code).toContain("  onPageSizeChange: setPageSize,");
    expect(tagOf(code)).toContain("pagination={PAGINATION}");
    expect(code).toContain("TablePaginationState");
  });

  it("prints the append contract, the second page and the growing data", () => {
    const code = snippet({ infiniteScroll: true });
    expect(code).toContain("const [appended, setAppended] = useState<ServiceRow[]>([]);");
    expect(code).toContain("const LATER: ServiceRow[] = [");
    expect(code).toContain("hasMore: appended.length < LATER.length,");
    expect(code).toContain("setAppended((current) => LATER.slice(0, current.length + 6));");
    expect(tagOf(code)).toContain("data={ROWS.concat(appended)}");
    expect(tagOf(code)).toContain("infiniteScroll={INFINITE}");
    expect(code).toContain("TableInfiniteScrollState");
    // The second page the snippet prints is the one the stage appends.
    for (const row of LATER) expect(code).toContain(`id: "${row.id}"`);
  });

  it("lets paging win when the reader turned both on", () => {
    const code = snippet({ pagination: true, infiniteScroll: true });
    expect(code).toContain("pagination={PAGINATION}");
    expect(tagOf(code)).not.toContain("infiniteScroll");
  });

  it("stops promising a footer or an append once there is nothing to page", () => {
    const empty = snippet({ dataset: "none", pagination: true });
    expect(empty).toContain("  total: 0,");
    expect(empty).not.toContain("const ROWS: ServiceRow[] = [\n  {");
    expect(tagOf(snippet({ dataset: "none", infiniteScroll: true }))).not.toContain("infiniteScroll");
  });
});

/* ------------------------------------------------------------ the card view */

describe("the card view", () => {
  it("brings the renderer, the Panel import and the grid numbers", () => {
    const code = snippet({ panelItem: true, panelMinItemWidth: 240, panelGap: 12 });
    expect(code).toContain("const renderCard = (row: ServiceRow) => (");
    expect(code).toContain("<Panel variant=\"outlined\" padding=\"sm\">");
    expect(code).toMatch(/import \{ Table, Panel \} from "@cjlapao\/ui-kit";/);
    expect(tagOf(code)).toContain("panelItem={renderCard}");
    expect(tagOf(code)).toContain("panelMinItemWidth={240}");
    expect(tagOf(code)).toContain("panelGap={12}");
  });

  it("seeds the view hook with the view the reader opened on", () => {
    expect(snippet({ panelItem: true, defaultView: "panel" })).toContain(
      'const [view, setView] = useState<"table" | "panel">("panel");',
    );
    expect(tagOf(snippet({ panelItem: true, defaultView: "table" }))).not.toContain("defaultView");
    expect(snippet({ panelItem: true, defaultView: "panel" })).toContain('defaultView="panel"');
  });
});

/* ------------------------------------------------------------ remembering */

describe("remembering what the reader configured", () => {
  it("prints the key, the prefix beside it, and nothing at all without a key", () => {
    expect(tagOf(snippet({ storageKey: "fleet", storagePrefix: "docs" }))).toContain(
      'storageKey="fleet"',
    );
    expect(tagOf(snippet({ storageKey: "fleet", storagePrefix: "docs" }))).toContain(
      'storagePrefix="docs"',
    );
    expect(tagOf(snippet({ storageKey: "" }))).not.toContain("storageKey");
    expect(tagOf(snippet({ storageKey: "", storagePrefix: "docs" }))).not.toContain("storagePrefix");
  });
});

/* --------------------------------------------------- the rows and the picks */

describe("rows, picks and the caller's own hands", () => {
  it("prints the rows the control picked, written out", () => {
    const rowCount = (code: string): number =>
      (code.match(/status: "(?:healthy|degraded|paused)",/g) ?? []).length;
    expect(rowCount(snippet())).toBe(LEDGER.length);
    expect(rowCount(snippet({ dataset: "handful" }))).toBe(3);
    expect(snippet({ dataset: "none" })).toContain("const ROWS: ServiceRow[] = [];");
  });

  it("prints the columns the fixture declares, with their rendering intact", () => {
    const code = snippet();
    for (const id of columnIds()) expect(code).toContain(`{ id: "${id}", header:`);
    expect(code).toContain("render: statusLabel");
    expect(code).toContain('align: "right"');
    expect(code).toContain("groupable: false");
    expect(code).toContain("const STATUS_LABELS: Record<ServiceRow[\"status\"], string>");
  });

  it("prints the picked rows, the key that identifies them and the state behind them", () => {
    const code = snippet({ selection: true });
    expect(tagOf(code)).toContain("selectedItems={selected}");
    expect(code).toContain("const [selected, setSelected] = useState<ServiceRow[]>([ROWS[0]]);");
  });

  it("prints the click handler beside the state it writes", () => {
    const code = snippet({ rowClick: true });
    expect(tagOf(code)).toContain("onRowClick={chooseRow}");
    expect(code).toContain("const [chosen, setChosen] = useState<string | null>(null);");
    expect(code).toContain("const chooseRow = (row: ServiceRow) => setChosen(row.id);");
  });

  it("prints the caller's own washes and classes", () => {
    expect(tagOf(snippet({ rowHighlight: true }))).toContain(
      'rowHighlight={(row) => row.status === "degraded"}',
    );
    expect(tagOf(snippet({ rowClassName: true }))).toContain(
      'rowClassName={(row) => (row.status === "paused" ? "opacity-60" : "")}',
    );
    expect(tagOf(snippet({ hideChannel: true }))).toContain("columnVisibility={");
    expect(tagOf(snippet({ columnWidths: true }))).toContain("columnWidths={{ service: 260 }}");
  });

  it("imports the hook only when the demo actually holds state", () => {
    expect(snippet()).not.toContain('from "react"');
    expect(snippet({ selection: true })).toContain('import { useState } from "react";');
    expect(snippet({ pagination: true })).toContain('import { useState } from "react";');
  });

  it("brings the bar's own button and footer node in as the caller's markup", () => {
    expect(snippet({ headerActions: true })).toMatch(/import \{ Table, Button \} from/);
    expect(tagOf(snippet({ headerActions: true }))).toContain("headerActions={<DeployButton />}");
    expect(snippet({ headerActions: true })).toContain(
      'const DeployButton = () => <Button size="xs">Deploy</Button>;',
    );
    expect(tagOf(snippet({ footer: true }))).toContain("footer={<p");
  });
});

/* ------------------------------------------- the config against the component */

describe("the controls against the component they drive", () => {
  it("never labels a control with a source citation", () => {
    for (const entry of TABLE_FIELDS) expect(hasCitation(entry.label), entry.id).toBe(false);
    for (const group of tableConfig.groups) expect(hasCitation(group.title), group.id).toBe(false);
  });

  it("seeds every control with the value the component itself ships", () => {
    const kit = kitSource();
    const controlDefault = (id: string): PlaygroundValue => field(id).default as PlaygroundValue;
    for (const [id, literal] of [
      ["variant", '"outlined"'],
      ["density", '"default"'],
      ["bordered", "false"],
      ["striped", "false"],
      ["noBorders", "false"],
      ["hoverable", "true"],
      ["stickyHeader", "false"],
      ["stickyActions", "false"],
      ["loading", "false"],
      ["loaderType", '"spinner"'],
      ["skeletonRows", "6"],
      ["manualSorting", "false"],
      ["raisedSurface", "false"],
    ] as [string, string][]) {
      expect(kit, `${id} is not defaulted in the component`).toMatch(
        new RegExp(`${id}\\s*=\\s*${literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s,)]`),
      );
      expect(String(controlDefault(id)), id).toBe(literal.replace(/"/g, ""));
    }
  });

  it("keeps the props table covering every name the Code view may print", () => {
    const documented = new Set(TABLE_PROPS.map((row) => row.name));
    for (const name of printedAttributes()) expect(documented.has(name), name).toBe(true);
  });

  it("quotes the kit's own copy, verbatim, in both languages", () => {
    const en = read("../../../../../../common/i18n/builtIn/en.ts");
    const de = read("../../../../../../common/i18n/builtIn/de.ts");
    const block = (source: string): string => {
      const start = source.indexOf("\n    table: {");
      if (start < 0) throw new Error("no table block in the dictionary");
      const body = source.slice(start, source.indexOf("\n    },", start));
      if (body.length < 400) throw new Error("the table block reads truncated");
      return body;
    };
    const english = block(en);
    const german = block(de);
    for (const value of Object.values(COPY)) {
      if (value === COPY.loading) continue; // lives under kit.spinner, not kit.table
      expect(english, value).toContain(`"${value}"`);
    }
    expect(english).toContain('loadingMore: "Loading more..."');
    expect(german, COPY_DE.empty).toContain(`"${COPY_DE.empty}"`);
    expect(german, COPY_DE.columns).toContain(`"${COPY_DE.columns}"`);
  });

  it("promises only the keyboard paths the component implements", () => {
    const kit = kitSource();
    // The handlers the component really attaches — and nothing beyond them.
    expect(kit).toMatch(/key [!=]== "Escape"|key [!=]== 'Escape'/);
    expect(kit).toMatch(/key === "Enter"|key === 'Enter'/);
    expect(kit).toMatch(/key === " "|key === "Space"/);
    expect(kit).not.toMatch(/key === "ArrowUp"|key === 'ArrowUp'/);
    expect(kit).not.toMatch(/key === "ArrowDown"|key === 'ArrowDown'/);
    // So the page may name no arrow key as a binding of the table.
    expect(pageCode).toContain('"Escape"');
    expect(pageCode).not.toContain("ArrowUp");
    expect(pageCode).not.toContain("ArrowRight");
    expect((pageCode.match(/keys: \[/g) ?? []).length).toBe(5);
  });

  it("keeps every page claim about the markup in the rendered component", () => {
    const kit = kitSource();
    for (const marker of [
      'scope="col"',
      'aria-sort',
      'aria-busy',
      'aria-expanded',
      'aria-pressed',
      'role="separator"',
      'role="status"',
      'data-slot="table-menu"',
      'data-slot="table-infinite-scroll"',
    ]) {
      expect(kit, marker).toContain(marker);
    }
    for (const topic of ["Screen reader", "Keyboard support", "Contrast and motion", "Internationalization"]) {
      expect(pageCode, topic).toContain(topic);
    }
  });
});

/* --------------------------------------------------------------- the examples */

describe("the worked examples", () => {
  const files: [string, string][] = [
    ["Surfaces.tsx", surfacesCode],
    ["Densities.tsx", densitiesCode],
    ["Paging.tsx", pagingCode],
    ["Grouping.tsx", groupingCode],
    ["LoadingAndEmpty.tsx", loadingCode],
    ["Persistence.tsx", persistenceCode],
  ];

  it("keep every source citation out of what they say to the reader", () => {
    // The prose an example shows a reader is its comments: the code itself holds
    // `useState(1)` and `slice(0, 6)`, which are numbers, not line references.
    const commentsOf = (code: string): string =>
      [...code.matchAll(/\/\*\*?[\s\S]*?\*\/|\/\/[^\n]*/g)]
        .map((match) => match[0])
        .join("\n");
    for (const [name, code] of files) {
      const prose = commentsOf(code);
      expect(prose.length, `${name} has no prose to guard`).toBeGreaterThan(40);
      expect(hasCitation(prose), name).toBe(false);
    }
  });

  it("import the kit by name and react by name, never the default", () => {
    for (const [name, code] of files) {
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).not.toMatch(/import React from "react"/);
      expect(code, name).toContain("<Table");
    }
  });

  it("cover the two paging modes and both loading halves", () => {
    expect(pagingCode).toContain("TablePaginationState");
    expect(pagingCode).toContain("TableInfiniteScrollState");
    expect(loadingCode).toContain("loaderType=\"progress\"");
    expect(loadingCode).toContain("loaderProgress={45}");
    expect(loadingCode).toContain("skeletonRows={4}");
    expect(loadingCode).toContain("emptyState={");
    expect(groupingCode).toContain("groupBy=\"owner\"");
    expect(groupingCode).toContain("groupable");
    expect(groupingCode).toContain("onGroupByChange");
    expect(persistenceCode).toContain("storageKey");
    expect(persistenceCode).toContain("TableStorageAdapter");
  });
});
