import { describe, it, expect } from "vitest";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { createEmitter } from "../../shared/playground/emit";
import { panelListConfig } from "./panelListPlayground";
import { panelListCode } from "./PanelListPlayground";
import { PANEL_LIST_PROPS } from "./PanelListPage";
import { TASK_COUNT, TASK_SPECS } from "./panelListFixture";
import {
  CORNER_DEFAULT,
  FOLLOW_LADDER,
  GAP_DEFAULT,
  ITEM_PADDING_TERMINAL,
  ITEM_CORNER_TERMINAL,
  ITEM_TONE_DEFAULT,
  ITEM_VARIANT_DEFAULT,
  PADDING_DEFAULT,
  PAGING_LATENCY,
  PAGING_MARGIN,
  PAGING_MIN_DEFAULT,
  PAGING_PAGES,
  PAGING_ROWS,
  PAGING_VIEWPORT,
  RAISED_DEFAULT,
  ROWS_DEFAULT,
  SCROLLBAR_DEFAULT,
  TONE_DEFAULT,
  VARIANT_DEFAULT,
} from "./panelListStage";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import sortableListCode from "./examples/SortableList.tsx?raw";
import edgeAutoScrollCode from "./examples/EdgeAutoScroll.tsx?raw";
import lockedRowCode from "./examples/LockedRow.tsx?raw";
import itemSurfacesCode from "./examples/ItemSurfaces.tsx?raw";
import readOnlyListCode from "./examples/ReadOnlyList.tsx?raw";
import pagedReorderCode from "./examples/PagedReorder.tsx?raw";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";

/**
 * The snippet is this page's claim about a 827-line component, so it is
 * tested as a claim: the controlled pair always arrives together, the data
 * behind `items` is printed from the same records the preview mounts, and
 * nothing the list decides for itself — the grip it withholds from a locked
 * row, the live region it hides, the blue it falls back to — leaks into the
 * tag the reader is given.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of panelListConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(panelListConfig, state);
  return panelListCode({ state, data: {}, h });
};

/** The `<PanelList …>` tag itself, so the fixture's props cannot read as its own. */
const openingTag = (code: string): string => {
  // `useState<PanelListItem[]>` starts with the same characters — only the
  // element is followed by whitespace, never by an identifier character.
  const start = /<PanelList(?=[\s/>])/.exec(code)?.index;
  expect(start, "the PanelList tag").not.toBeUndefined();
  const tag = code.slice(start as number);
  const head = "<PanelList".length;
  let depth = 0;
  for (let index = head; index < tag.length; index += 1) {
    const char = tag[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return tag.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${tag}`);
};

/** Attribute names on the opening tag, braced- and quote-aware. */
const attributes = (code: string): string[] => {
  const tag = openingTag(code);
  const names: string[] = [];
  let depth = 0;
  let quote = "";
  let token = "";
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && /^[A-Za-z][A-Za-z0-9-]*$/.test(token)) {
      names.push(token);
    }
    token = "";
  };
  for (let index = 0; index < tag.length; index += 1) {
    const char = tag[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") {
      push();
      depth += 1;
      continue;
    }
    if (char === "}") {
      push();
      depth -= 1;
      continue;
    }
    if (depth === 0 && /[A-Za-z0-9-]/.test(char)) {
      token += char;
      continue;
    }
    if (depth === 0 && char === "=") {
      push();
      continue;
    }
    if (depth === 0 && /\s/.test(char)) {
      push();
      precededBySpace = true;
      continue;
    }
    precededBySpace = false;
  }
  push();
  return names;
};

/** The props the API table vouches for, including rows that share a line. */
const documented = (): Set<string> => {
  const names = new Set<string>();
  for (const prop of PANEL_LIST_PROPS) {
    if (prop.name.startsWith("…")) continue;
    for (const part of prop.name.split(/ \/ | · /)) names.add(part.trim());
  }
  return names;
};

/** The ITEMS literal alone, so the helper and the imports cannot pad a count. */
const itemsBlock = (code: string): string => {
  const start = code.indexOf("const ITEMS = [");
  expect(start).toBeGreaterThanOrEqual(0);
  const end = code.indexOf("\n];", start);
  expect(end).toBeGreaterThan(start);
  return code.slice(start, end + 3);
};

/** Every lever at a value that differs from its default, so nothing hides. */
const EVERY_STATE: Array<[string, Partial<PlaygroundState>]> = [
  ["at rest", {}],
  ["fewer rows", { rows: "3" }],
  ["all rows", { rows: String(TASK_COUNT) }],
  ["locked", { locked: true }],
  ["not sortable", { sortable: false }],
  [
    "glassy",
    { variant: "glass", tone: "rose", padding: "lg", corner: "rounded-xl" },
  ],
  // Unset and explicit `none` are different props — the ladder answers them
  // differently (:849-850,:917-919), so the explicit one must print.
  ["explicitly flat", { variant: "none", padding: "none" }],
  [
    "rows steered as a group",
    {
      itemVariant: "tonal",
      itemTone: "neutral",
      itemPadding: "sm",
      itemCorner: "rounded-md",
      itemAccentBar: "sky",
    },
  ],
  ["roomy", { gap: "lg" }],
  ["capped", { maxHeight: "240" }],
  ["bar always visible", { scrollbarVariant: "always" }],
  ["flat ends", { mask: false }],
  // The deviation of the raised floor: rows flush with it. At rest the
  // snippet must carry neither `variant="none"` nor `raisedSurface` at all.
  ["flush rows", { raisedSurface: false }],
  ["flat floor, toned", { tone: "slate" }],
  // The list grows instead of starting complete — the whole `infiniteScroll`
  // object arrives at once, off at rest and spelled out on demand.
  ["paging, capped", { paging: "capped" }],
  ["paging, capped by the Scrolling knob", { paging: "capped", maxHeight: "240" }],
  ["paging, uncapped", { paging: "uncapped" }],
  ["paging, with the end-of-results line", { paging: "capped", endMarker: true }],
];

describe("panelList snippet", () => {
  it("always prints the controlled pair together (:147-148,:631-656)", () => {
    for (const [name, changes] of EVERY_STATE) {
      expect(attributes(snippet(changes)), name).toEqual(
        expect.arrayContaining(["items", "onReorder"]),
      );
    }
    const tag = openingTag(snippet());
    expect(tag).toContain("items={items}");
    expect(tag).toContain("onReorder={setItems}");
    // The state it binds is the host's, not the fixture's.
    expect(tag).not.toContain("items={ITEMS}");
  });

  it("opens minimal — the whole tag is the pair at rest", () => {
    expect(attributes(snippet())).toEqual(["items", "onReorder"]);
  });

  it("prints the host contract as a hook the page keeps itself", () => {
    const code = snippet();
    expect(code).toContain('import { useState } from "react";');
    expect(code.indexOf('import { useState }')).toBeLessThan(
      code.indexOf("const taskRow ="),
    );
    expect(code).toContain(
      "const [items, setItems] = useState<PanelListItem[]>(ITEMS);",
    );
    expect(code).toContain('import { PanelList, Pill, type PanelListItem } from "@cjlapao/ui-kit";');
  });

  it("prints the rows the preview mounts, from the same records", () => {
    const code = snippet();
    expect(code).toContain("const ITEMS = [");
    expect(code).toContain('id: "deploy"');
    expect(code).toContain('label: "Deploy the API"');
    expect(code).toContain(
      'body: taskRow("Deploy the API", "Migrations, then a rolling restart", "Ready", "emerald")',
    );
    // One entry per row the reader chose — no more, no less.
    const three = snippet({ rows: "3" });
    expect(itemsBlock(three).split("id: ").length - 1).toBe(3);
    expect(three).not.toContain('id: "keys"');
    const all = snippet({ rows: String(TASK_COUNT) });
    expect(itemsBlock(all).split("id: ").length - 1).toBe(TASK_COUNT);
    expect(all).toContain(`id: ${JSON.stringify(TASK_SPECS[TASK_COUNT - 1].id)}`);
  });

  it("declares the helper before the rows that call it (:104-142)", () => {
    const code = snippet();
    expect(code).toContain("const taskRow = (title: string");
    expect(code.indexOf("const taskRow =")).toBeLessThan(
      code.indexOf("const ITEMS ="),
    );
  });

  it("prints the lock as data, once, on the item it belongs to (:125-130,:398-428)", () => {
    const atRest = snippet();
    expect(atRest).not.toContain("draggable");
    const locked = snippet({ locked: true });
    expect(locked.split("draggable: false").length - 1).toBe(1);
    expect(locked).toContain(
      'id: "deploy", label: "Deploy the API", body: taskRow("Deploy the API", "Migrations, then a rolling restart", "Ready", "emerald"), draggable: false',
    );
  });

  it("suppresses every documented default (:146-235)", () => {
    const atRest = attributes(snippet());
    for (const name of [
      "variant",
      "tone",
      "padding",
      "corner",
      "itemVariant",
      "itemTone",
      "itemPadding",
      "itemCorner",
      "itemAccentBar",
      "raisedSurface",
      "gap",
      "maxHeight",
      "scrollbarVariant",
      "mask",
      "sortable",
      // The prop's own default is *absent*: unset, the list is a plain stack
      // — no sentinel, no observer, no tail (:209-223) — so at rest the tag
      // must not hint that paging exists at all.
      "infiniteScroll",
    ]) {
      expect(atRest, name).not.toContain(name);
    }
    // …and the constants the fields open on really are the component's.
    // The ladder has two floors: the container resolves to a flat,
    // inset-less, square `none` (:848-856) while an untouched item falls to
    // its own tonal/neutral defaults (:917-918), its own Panel padding and
    // its own Panel corner (:919-920, Panel.tsx:676) — the container's
    // resolved `none`s are not handed down; even the drop ghost rides the
    // dragged row's resolved tone and corner, not the list's (:767-773).
    // Every surface knob opens on the FOLLOW_LADDER sentinel — the component
    // distinguishes `undefined` from an explicit `"none"`, so the playground
    // must not collapse them; at rest the snippet prints neither variant,
    // tone, padding, corner, nor any `item*` steer, nor raisedSurface.
    // `"follow"`, not `"default"` — `SURFACE_VARIANTS` itself carries a
    // variant named `default` (Theme.ts:1087), so the sentinel must not
    // collide with a real choice.
    expect(FOLLOW_LADDER).toBe("follow");
    expect(VARIANT_DEFAULT).toBe("none");
    expect(ITEM_VARIANT_DEFAULT).toBe("tonal");
    expect(ITEM_TONE_DEFAULT).toBe("neutral");
    // The container has no tone default; unset it resolves to `none` (:851).
    expect(TONE_DEFAULT).toBe("none");
    expect(RAISED_DEFAULT).toBe(true);
    // The container's own inset and radius defaults are `none` (:850,:852) —
    // and neither is the rows' fallback: unset rows reach Panel's
    // DEFAULT_SURFACE_PADDING / DEFAULT_SURFACE_CORNER (Theme.ts:1540,:1910).
    expect(PADDING_DEFAULT).toBe("none");
    expect(ITEM_PADDING_TERMINAL).toBe("sm");
    expect(CORNER_DEFAULT).toBe("none");
    // The token name, not the class it maps to (Theme.ts:1540 → rounded-2xl).
    expect(ITEM_CORNER_TERMINAL).toBe("rounded-md");
    expect(GAP_DEFAULT).toBe("md");
    expect(SCROLLBAR_DEFAULT).toBe("auto");
    expect(ROWS_DEFAULT).toBe("5");
  });

  it("prints each deviation exactly as the prop wants it (:146-235)", () => {
    const surface = openingTag(
      snippet({
        variant: "glass",
        tone: "rose",
        padding: "lg",
        corner: "rounded-xl",
        gap: "lg",
      }),
    );
    expect(surface).toContain('variant="glass"');
    expect(surface).toContain('tone="rose"');
    expect(surface).toContain('padding="lg"');
    expect(surface).toContain('corner="rounded-xl"');
    expect(surface).toContain('gap="lg"');
    // The floor deviates too — away from the default `none`, not to it.
    expect(openingTag(snippet({ variant: "elevated" }))).toContain(
      'variant="elevated"',
    );
    // …and TO it. Explicit `none` is a prop the reader typed, not the
    // sentinel: it prints, because the component answers the two
    // differently (rows follow an unset list variant, not an explicit
    // `none` that `itemVariant` can still rescue — :917-919).
    const explicitNone = openingTag(snippet({ variant: "none" }));
    expect(explicitNone).toContain('variant="none"');
    expect(openingTag(snippet({ padding: "none" }))).toContain(
      'padding="none"',
    );
    // The item steers print as the props they are, sentinel included.
    const steered = openingTag(
      snippet({
        itemVariant: "glass",
        itemTone: "rose",
        itemPadding: "lg",
        itemCorner: "rounded-xl",
        itemAccentBar: "sky",
      }),
    );
    expect(steered).toContain('itemVariant="glass"');
    expect(steered).toContain('itemTone="rose"');
    expect(steered).toContain('itemPadding="lg"');
    expect(steered).toContain('itemCorner="rounded-xl"');
    expect(steered).toContain('itemAccentBar="sky"');
    expect(
      attributes(snippet({ itemVariant: FOLLOW_LADDER, itemAccentBar: FOLLOW_LADDER })),
    ).not.toContain("itemVariant");
    expect(
      attributes(snippet({ itemVariant: FOLLOW_LADDER, itemAccentBar: FOLLOW_LADDER })),
    ).not.toContain("itemAccentBar");

    const capped = openingTag(snippet({ maxHeight: "240" }));
    expect(capped).toContain("maxHeight={240}");
    expect(capped).not.toContain('maxHeight="240"');

    expect(openingTag(snippet({ scrollbarVariant: "always" }))).toContain(
      'scrollbarVariant="always"',
    );
    // All three toggles default true, so only their inverse is a line.
    expect(openingTag(snippet({ mask: false }))).toContain("mask={false}");
    expect(openingTag(snippet({ sortable: false }))).toContain(
      "sortable={false}",
    );
    expect(openingTag(snippet({ raisedSurface: false }))).toContain(
      "raisedSurface={false}",
    );
    expect(attributes(snippet({ mask: true }))).not.toContain("mask");
    expect(attributes(snippet({ sortable: true }))).not.toContain("sortable");
    expect(attributes(snippet({ raisedSurface: true }))).not.toContain(
      "raisedSurface",
    );
  });

  it("prints the paging contract, and the host that keeps it (:209-223)", () => {
    // The sentinel is *off*, and off means the tag does not hint at paging at
    // all: unset, the list is a plain stack — no sentinel, no observer, no
    // tail (:209-223) — so the bare snippet stays `items`/`onReorder` alone.
    expect(attributes(snippet())).toEqual(["items", "onReorder"]);
    const atRest = snippet();
    expect(atRest).not.toContain("infiniteScroll");
    expect(atRest).not.toContain("taskPage");
    expect(atRest).not.toContain("hasMore");
    expect(atRest).not.toContain("loadMore");

    const paged = openingTag(snippet({ paging: "capped" }));
    expect(paged).toContain(
      `infiniteScroll={{ hasMore, onLoadMore: loadMore, rootMargin: ${String(
        PAGING_MARGIN,
      )}, minItems: ${String(PAGING_MIN_DEFAULT)} }}`,
    );
    expect(attributes(snippet({ paging: "capped" }))).toContain("infiniteScroll");

    // A cap is not optional here, so the snippet does not pretend otherwise:
    // the capped option brings the viewport the sentinel is asked against, and
    // the *cap knob* is the single printer of it — which is what keeps the tag
    // from ever growing two `maxHeight`s that disagree.
    expect(paged).toContain(`maxHeight={${String(PAGING_VIEWPORT)}}`);
    expect(
      (paged.match(/maxHeight=/g) ?? []).length,
    ).toBe(1);
    expect(
      (
        openingTag(snippet({ paging: "capped", maxHeight: "240" })).match(
          /maxHeight=/g,
        ) ?? []
      ).length,
    ).toBe(1);

    // The uncapped option is the misuse, and it prints as one: the object is
    // there, the cap is not, and nothing about the tag pretends the list
    // scrolls (:345-353).
    const uncapped = openingTag(snippet({ paging: "uncapped" }));
    expect(uncapped).toContain("infiniteScroll={{");
    expect(uncapped).not.toContain("maxHeight");

    // The end-of-results line prints only when it is asked for. The default is
    // silence — not `showEndMarker: false`, which would say a thing the
    // component already does — and the knob's one job is to add the field to
    // the same object, after the two numbers (:836-844,
    // common/types/InfiniteScroll.ts:36-48).
    expect(paged).not.toContain("showEndMarker");
    expect(openingTag(snippet({ paging: "capped", endMarker: true }))).toContain(
      `infiniteScroll={{ hasMore, onLoadMore: loadMore, rootMargin: ${String(
        PAGING_MARGIN,
      )}, minItems: ${String(PAGING_MIN_DEFAULT)}, showEndMarker: true }}`,
    );

    // The object is not a dangling reference. `hasMore` and `loadMore` are the
    // host's own, so the snippet prints the host that keeps them: counting the
    // pages, answering when it is out of rows, and appending *inside* the
    // promise — the contract says the data is there before it settles.
    const code = snippet({ paging: true });
    expect(code).toContain("const [pages, setPages] = useState(1);");
    expect(code).toContain(`const hasMore = pages < ${String(PAGING_PAGES)};`);
    expect(code).toContain("const loadMore = () =>");
    expect(code).toContain("new Promise<void>((resolve) => {");
    expect(code).toContain(`}, ${String(PAGING_LATENCY)});`);
    expect(code).toContain(
      `setItems((current) => [...current, ...taskPage(ITEMS.slice(0, ${String(PAGING_ROWS)}), next)]);`,
    );
    expect(code).toContain(
      "const taskPage = (base: PanelListItem[], page: number) =>",
    );
    expect(code).toContain("id: `${item.id}-p${String(page)}`");
    expect(code.indexOf("const taskPage =")).toBeLessThan(
      code.indexOf("export default function Demo"),
    );
  });

  it("keeps the attributes in the order the controls are listed", () => {
    expect(
      attributes(
        snippet({
          rows: "8",
          locked: true,
          sortable: false,
          variant: "glass",
          tone: "rose",
          padding: "lg",
          corner: "rounded-xl",
          gap: "lg",
          itemVariant: "tonal",
          itemTone: "neutral",
          itemPadding: "sm",
          itemCorner: "rounded-md",
          itemAccentBar: "sky",
          raisedSurface: false,
          maxHeight: "240",
          scrollbarVariant: "always",
          mask: false,
        }),
      ),
    ).toEqual([
      "items",
      "onReorder",
      "sortable",
      "variant",
      "tone",
      "padding",
      "corner",
      "gap",
      "itemVariant",
      "itemTone",
      "itemPadding",
      "itemCorner",
      "itemAccentBar",
      "raisedSurface",
      "maxHeight",
      "scrollbarVariant",
      "mask",
    ]);
  });

  it("documents everything it prints, in every state", () => {
    const table = documented();
    for (const [name, changes] of EVERY_STATE) {
      for (const attribute of attributes(snippet(changes))) {
        expect(table.has(attribute), `${name} prints ${attribute}`).toBe(true);
      }
    }
  });

  it("gives every config prop a row in the table", () => {
    const table = documented();
    for (const field of panelListConfig.fields) {
      if (typeof field.prop !== "string") continue;
      expect(table.has(field.prop), `undocumented prop ${field.prop}`).toBe(
        true,
      );
    }
    for (const source of panelListConfig.data ?? []) {
      if (typeof source.prop !== "string") continue;
      expect(table.has(source.prop), `undocumented prop ${source.prop}`).toBe(
        true,
      );
    }
  });

  it("keeps what the list owns and what has no control out of the tag", () => {
    // The transparency the variants resolve themselves, the live drag report
    // the page cannot host, and the item vocabulary that belongs in ITEMS.
    const never = [
      "transparency",
      "onDragStateChange",
      "className",
      "children",
      "body",
      "label",
      "draggable",
    ];
    for (const [, changes] of EVERY_STATE) {
      const tag = openingTag(snippet(changes));
      for (const name of never) {
        expect(tag, `${name} leaked`).not.toContain(`${name}=`);
      }
    }
  });
});

describe("what the snippet prints compiles", { timeout: 30000 }, () => {
  const transpile = (code: string): readonly number[] =>
    ts.transpileModule(code, {
      reportDiagnostics: true,
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
        strict: true,
      },
    }).diagnostics?.map((one) => one.code) ?? [];

  it("transpiles every setting of the knobs without a single diagnostic", () => {
    for (const [name, changes] of EVERY_STATE) {
      expect(transpile(snippet(changes)), name).toEqual([]);
    }
  });

  it("hears diagnostics when it should — the negative control", () => {
    // Without this, "the snippet compiles" is an assertion that passes on any
    // text: transpileModule is quiet unless `reportDiagnostics` is set.
    expect(transpile("<PanelList items={ }")).not.toEqual([]);
  });

  it("transpiles every example file on the page", () => {
    const examples: Array<[string, string]> = [
      ["SortableList.tsx", sortableListCode],
      ["EdgeAutoScroll.tsx", edgeAutoScrollCode],
      ["LockedRow.tsx", lockedRowCode],
      ["ItemSurfaces.tsx", itemSurfacesCode],
      ["ReadOnlyList.tsx", readOnlyListCode],
      ["PagedReorder.tsx", pagedReorderCode],
    ];
    for (const [name, code] of examples) {
      expect(transpile(code), name).toEqual([]);
    }
  });
});

/* ─────────────────────────────────────────── what the source itself says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

/** The keys one exported interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const start = source.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in the component`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  return [
    ...source
      .slice(start, end)
      .matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm),
  ].map((match) => match[1]);
};

const CATALOGS: Array<[string, unknown]> = [
  ["en", EN_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

/** The four sentences the paging tail speaks — Table's, not the list's. */
const TAIL_KEYS = [
  "loadMoreError",
  "loadingMore",
  "retryLoadMore",
  "endOfResults",
] as const;

describe("the page repeats what the component says", () => {
  it("documents every prop PanelListProps declares, and only declared props", () => {
    const declared = declaredKeys(
      read("../../../../../../react/src/components/PanelList.tsx"),
      "PanelListProps",
    );
    expect(declared).toContain("infiniteScroll");
    // The `…rest` row covers the forwarded HTML attributes, so the table's
    // named rows are exactly the declared props — nothing invented, nothing
    // left out. Adding a prop to the component without a row fails here.
    expect([...documented()].sort()).toEqual([...declared].sort());
  });

  it("has the tail's four sentences sitting in every catalog, under a sibling's keys", () => {
    for (const [which, catalog] of CATALOGS) {
      const table = (catalog as { kit?: { table?: Record<string, string> } }).kit
        ?.table;
      expect(table, `${which} has no kit.table to borrow from`).toBeTruthy();
      for (const key of TAIL_KEYS) {
        const value = table?.[key];
        expect(value, `${which} has no kit.table.${key}`).toBeTruthy();
        expect(
          value?.length ?? 0,
          `${which}'s kit.table.${key} is empty`,
        ).toBeGreaterThan(2);
      }
    }
  });

  it("reads Table's keys rather than carrying English, and mints no duplicates", () => {
    const source = read("../../../../../../react/src/components/PanelList.tsx");
    for (const key of TAIL_KEYS) {
      expect(
        source,
        `the tail never reads kit.table.${key} — the page says it does`,
      ).toContain(`t("kit.table.${key}")`);
      // No `kit.panellist.*` twin of the same sentence: one string, one key.
      expect(source).not.toContain(`t("kit.panellist.${key}")`);
    }
    // The English the catalog carries is not written into the component, even
    // though its neighbour `InfiniteScrollPanel` hardcodes the same lines.
    const english = (EN_KIT_CATALOG as { kit: { table: Record<string, string> } })
      .kit.table;
    expect(source).not.toContain(`>${english.endOfResults}<`);
    expect(source).not.toContain(`>{english.endOfResults}`);
    const panel = read("../../../../../../react/src/components/InfiniteScrollPanel.tsx");
    expect(panel, "the contrast the page draws has stopped being true").toContain(
      english.loadMoreError,
    );
    expect(panel).toContain(english.loadingMore);
  });
});
