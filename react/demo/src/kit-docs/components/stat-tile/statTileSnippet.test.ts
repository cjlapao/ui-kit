/**
 * Guards for the Stat Tiles playground's Code view, and for every claim this page
 * makes about the seven components.
 *
 * Three sources of truth, none of them memory: what `tileCode` really prints, what
 * each member's own interface really declares in `react/src/components/`, and what
 * the catalog really contains. The findings worth guarding are that a member's type
 * performs a subtraction (`Omit`) the playground has to respect — a goal tile printed
 * with a `value` would be a lie — that the deprecated names resolve one way only
 * (`label ?? title`), that the legend rows are buttons because of one `onClick`, that
 * not one of the seven asks the dictionary for anything while the kit translates the
 * very same sentences under other components' names, and that the base list of
 * controls this page prints is the Stat Card page's own array, imported.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundOption,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  DATA as BASE_DATA,
  FIELDS as BASE_FIELDS,
  GROUPS as BASE_GROUPS,
} from "../stat-card/statCardPlayground";
import {
  TILE_CONFIG,
  DATA,
  FIELDS,
  GROUPS,
  OLD_COPY,
  memberDeclIds,
  tileCode,
  tileHintFor,
  tilePropsOf,
} from "./statTilePlayground";
import {
  APP_COPY,
  BREAKDOWN,
  CHART_DATA,
  ENGLISH_ONLY,
  EXCERPT_GROUPS,
  GOALS,
  GRAPH_DATA,
  GRAPH_SERIES,
  MEMBERS,
  NEVER_TRANSLATED,
  SHARED_TRANSLATED,
  STAGE_HINT,
  TILE_KEYLESS,
  TILE_KEYS,
  TILE_TABLES,
  TILE_TABLE_TITLES,
} from "./statTileFixture";

import drilldownCode from "./examples/Drilldown.tsx?raw";
import familyCode from "./examples/Family.tsx?raw";
import legacyCode from "./examples/Legacy.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import pageCode from "./StatTilePage.tsx?raw";
import stageCode from "./StatTilePlayground.tsx?raw";
import fixtureCode from "./statTileFixture.tsx?raw";
import schemaCode from "./statTilePlayground.ts?raw";

/* ------------------------------------------------------------------ harness */

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

/** The same resolution `usePlayground` hands the preview and the Code view. */
const dataOf = (state: PlaygroundState): Record<string, unknown> => {
  const data: Record<string, unknown> = {};
  for (const source of DATA) {
    data[source.id] =
      typeof source.value === "function"
        ? (source.value as (state: PlaygroundState) => unknown)(state)
        : source.value;
  }
  return data;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return tileCode({ state, data: dataOf(state), h: createEmitter(TILE_CONFIG, state) });
};

const memberOf = (changes: Partial<PlaygroundState>): string =>
  String(changes.member ?? "card");

const docOf = (member: string) => {
  const found = MEMBERS.find((member_) => member_.value === member);
  if (!found) throw new Error(`no member named ${member}`);
  return found;
};

/** The element itself, from `<Name` to its closing bracket, for one setting. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const name = docOf(memberOf(changes)).component;
  const code = snippet(changes);
  const match = new RegExp(`<${name}[\\s/>]`).exec(code);
  if (!match) throw new Error(`the snippet prints no ${name}`);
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
  throw new Error(`the printed ${name} never closes`);
};

/** The attribute names a tag carries, braces, strings and comments emptied. */
const attrNames = (raw: string): string[] => {
  const tag = raw.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      if (char === quote) {
        quote = "";
        flat += char;
      }
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      flat += char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    flat += depth === 0 ? char : " ";
  }
  const names: string[] = [];
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)(?:=|(?=\s)|(?=\/\>))/g;
  let found: RegExpExecArray | null;
  while ((found = pattern.exec(flat.slice(flat.search(/\s/)))) !== null) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] =>
  attrNames(tagOf(changes));

/** Every tag of one component in a file, brace- and quote-aware. */
const tagsIn = (code: string, name: string): string[] => {
  const found: string[] = [];
  const opener = new RegExp(`<${name}[\\s/]`, "g");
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

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const kit = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return kit
    ? kit[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
};

/** The keys one interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const found = new RegExp(`interface ${iface}(?![A-Za-z0-9_])`).exec(source);
  const start = found ? found.index : -1;
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm)].map((m) => m[1]);
};

/** What an interface takes away from `StatCardProps`, read from its `Omit`. */
const omittedFromCard = (source: string, iface: string): string[] => {
  const found = new RegExp(
    `interface ${iface}(?![A-Za-z0-9_])[\\s\\S]{0,160}?extends Omit<StatCardProps,([^>]*)>`,
  ).exec(source);
  if (!found) return [];
  return [...found[1].matchAll(/"([a-zA-Z][a-zA-Z0-9]*)"/g)].map((m) => m[1]);
};

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

/** A member's own file, by the path its picker entry names. */
const memberSource = (member: string): string =>
  read(`../../../../../../${docOf(member).file}`);

const cardSource = (): string => read("../../../../../../react/src/components/StatCard.tsx");

/** Every prop the chosen member can be handed: its own, plus the base's survivors. */
const allowedPropsOf = (member: string): Set<string> => {
  const doc = docOf(member);
  const own = memberSource(member);
  const omitted = omittedFromCard(own, `${doc.component}Props`);
  const base = declaredKeys(cardSource(), "StatCardProps").filter(
    (name) => !omitted.includes(name),
  );
  const extras = declaredKeys(own, `${doc.component}Props`);
  return new Set([...base, ...extras]);
};

/** Every string any catalog contains, however deep the namespace. */
const catalogValues = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(catalogValues);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(catalogValues);
  }
  return [];
};

const CATALOGS: [string, unknown][] = [
  ["de", DE_KIT_CATALOG],
  ["en", EN_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

/** One catalog's `kit` namespace, for a dotted lookup like `kit.pagedpanel.nextPage`. */
const catalogEntry = (catalog: unknown, dotted: string): unknown =>
  dotted
    .split(".")
    .reduce<unknown>(
      (node, key) =>
        node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined,
      catalog,
    );

const familyFiles = (): string[] =>
  MEMBERS.map((member) => memberSource(member.value)).concat(
    read("../../../../../../react/src/components/EcgMonitor.tsx"),
  );

const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The prose of a code file: comments only, since code is copy, not claims. */
const commentsOf = (code: string): string[] => [
  ...(code.match(/\/\/[^\n]*/g) ?? []),
  ...(code.match(/\/\*[\s\S]*?\*\//g) ?? []),
];

/** Does this file declare a member with that name, in any of its interfaces? */
const declaresSomewhere = (source: string, name: string): boolean =>
  new RegExp(`^\\s{2,4}${name}\\??:`, "m").test(source);

/** How a component would ask the dictionary for a string, if it did. */
const TRANSLATION_API =
  /useTranslation|from ["'][^"']*i18n[^"']*["']|\btranslate\s*\(\s*["']kit\.|getTranslation/;

/** `meta[].variant` is the tile's `meta`, and that item type's `variant`. */
const headOf = (name: string): string => /^([A-Za-z0-9]+)\[\]\./.exec(name)?.[1] ?? name;
const leafOf = (name: string): string => /^([A-Za-z0-9]+)\[\]\.([A-Za-z0-9_]+)$/.exec(name)?.[2] ?? name;

/** One of a control's reader-facing strings, if it carries one at all. */
const proseOf = (field: PlaygroundField, key: string): string => {
  const value = (field as unknown as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

/* ------------------------------------------------------- the seven, as themselves */

describe("each member is printed as the component it is", () => {
  for (const member of MEMBERS) {
    it(`imports and mounts ${member.component}, and nothing else`, { timeout: 30000 }, () => {
      const code = snippet({ member: member.value });
      expect(kitImports({ member: member.value })).toEqual([member.component]);
      expect(code).toContain(`<${member.component}`);
      for (const other of MEMBERS) {
        if (other.component === member.component) continue;
        expect(code, `${other.component} in ${member.component}'s snippet`).not.toContain(
          `<${other.component}`,
        );
      }
    });

    it(`prints only props ${member.component} declares`, { timeout: 30000 }, () => {
      const allowed = allowedPropsOf(member.value);
      const knobs: Partial<PlaygroundState>[] = [
        { member: member.value },
        { member: member.value, trendOn: true, metaOn: true, progressOn: true },
        {
          member: member.value,
          paged: true,
          drilldownOn: true,
          errorOn: true,
          loading: true,
          active: true,
          pulse: true,
          hoverable: "yes",
        },
      ];
      for (const change of knobs) {
        for (const name of attributesOf(change)) {
          expect(allowed.has(name), `${member.component} printed ${name}=`).toBe(true);
        }
      }
    });
  }

  it("carries the base list the Stat Card page prints, imported not copied", () => {
    // The picker's group is this page's; every group after it is the other page's
    // own object, so a control cannot be added here and forgotten there.
    expect(GROUPS[0].id).toBe("family");
    expect(GROUPS[0].title).toBe("Which member");
    expect(GROUPS.length).toBe(BASE_GROUPS.length + 1);
    for (let index = 0; index < BASE_GROUPS.length; index += 1) {
      expect(GROUPS[index + 1]).toBe(BASE_GROUPS[index]);
    }
    const ids = FIELDS.map((field) => field.id);
    for (const field of BASE_FIELDS) {
      expect(ids, `${field.id} vanished from the tile list`).toContain(field.id);
    }
    for (const source of BASE_DATA) {
      expect(DATA.some((each) => each.id === source.id), source.id).toBe(true);
    }
  });

  it("keeps the picker the row the page has always shown", () => {
    const field = FIELDS.find((each) => each.id === "member");
    expect(field?.label).toBe("Stat variant");
    expect(field?.prop).toBeNull();
    expect(field && optionsOf(field).map((option) => option.value)).toEqual(
      MEMBERS.map((member) => member.value),
    );
  });
});

/* ------------------------------------------------- what a member's type takes away */

describe("the subtraction each member's type performs", () => {
  // The base card gates some of its own controls (a bar label needs a bar, a
  // spinner hue needs a spinner), so the states below satisfy those gates and
  // leave only the member's subtraction to explain a hidden control.
  const GATES: Partial<PlaygroundState> = {
    progressOn: true,
    loading: true,
    loaderType: "spinner",
    clickable: true,
  };

  it("takes the figure away from the members whose body owns that slot", { timeout: 30000 }, () => {
    for (const member of ["goal", "chart"]) {
      const tag = tagOf({ member, value: 999, subtitle: "somewhere else" });
      expect(tag, `${member} printed a value`).not.toContain("value=");
      expect(tag, `${member} printed a subtitle`).not.toContain("subtitle=");
      expect(tag).not.toContain("syncValueToProgress=");
    }
    // The card keeps all three, so the check above is about the member, not the knob.
    const kept = tagOf({ member: "card", value: 999, subtitle: "somewhere else" });
    expect(kept).toContain("value={999}");
    expect(kept).toContain('subtitle="somewhere else"');
  });

  it("hides those controls from the list while the member is mounted", () => {
    for (const id of ["value", "subtitle", "syncValueToProgress"]) {
      const field = FIELDS.find((each) => each.id === id);
      expect(field, `${id} is not a control`).toBeDefined();
      expect(field?.when?.(seeds({ member: "goal" })), `${id} offered on a goal tile`).toBe(false);
      expect(
        field?.when?.(seeds({ member: "card", ...GATES })),
        `${id} hidden on the card`,
      ).not.toBe(false);
    }
  });

  it("hides the modern names when the tile is asked to speak the old ones", () => {
    for (const id of ["label", "tone", "hoverEffect", "spinnerTone"]) {
      const field = FIELDS.find((each) => each.id === id);
      expect(field, `${id} is not a control`).toBeDefined();
      expect(
        field?.when?.(seeds({ member: "tile", aliasMode: "old", ...GATES })),
        `${id} offered beside the old names`,
      ).toBe(false);
      expect(
        field?.when?.(seeds({ member: "tile", aliasMode: "modern", ...GATES })),
        `${id} hidden on the modern tile`,
      ).not.toBe(false);
    }
  });

  it("leaves the count tile's size to the count tile", { timeout: 30000 }, () => {
    expect(tagOf({ member: "count" })).not.toContain("size=");
    expect(tagOf({ member: "count", size: "sm" })).toContain('size="sm"');
    expect(tilePropsOf(seeds({ member: "count" }), dataOf(seeds({ member: "count" }))).size).toBeUndefined();
    expect(tilePropsOf(seeds({ member: "goal" }), dataOf(seeds({ member: "goal" }))).size).toBeUndefined();
  });

  it("names in the hint what the type really omits", { timeout: 30000 }, () => {
    const hint = tileHintFor(seeds({ member: "goal" }));
    expect(squash(hint)).toContain(docOf("goal").note);
    expect(squash(hint)).toContain(
      `Its own type takes away ${docOf("goal").removes}, so those controls are gone from the list while it is mounted.`,
    );
    expect(squash(hint)).toContain(
      "the same list the Stat Card page prints, imported rather than copied",
    );
    expect(hasCitation(hint)).toBe(false);
  });
});

/* ------------------------------------------------------- what each member adds */

describe("the props only one member has", () => {
  it("gives the count tile its rows, and only when they are asked for", { timeout: 30000 }, () => {
    const on = snippet({ member: "count", breakdownOn: true });
    expect(tagOf({ member: "count", breakdownOn: true })).toContain("breakdown={BREAKDOWN}");
    expect(on).toContain("const BREAKDOWN = [");
    for (const row of BREAKDOWN) {
      expect(on, `${row.label} missing from the rows`).toContain(`label: "${row.label}"`);
      expect(on).toContain(`value: ${row.value}`);
    }
    const off = tagOf({ member: "count", breakdownOn: false });
    expect(off).not.toContain("breakdown=");
    expect(snippet({ member: "count", breakdownOn: false })).not.toContain("const BREAKDOWN");
    expect(tagOf({ member: "card", breakdownOn: true })).not.toContain("breakdown=");
  });

  it("hands the goal tile its rings and nothing else to draw", { timeout: 30000 }, () => {
    const code = snippet({ member: "goal" });
    expect(tagOf({ member: "goal" })).toContain("goals={GOALS}");
    expect(code).toContain("const GOALS = [");
    for (const goal of GOALS) expect(code).toContain(goal.label);
    expect(tagOf({ member: "goal" })).not.toContain("ringSize=");
    expect(tagOf({ member: "goal", ringSize: 88 })).toContain("ringSize={88}");
  });

  it("writes the donut's own data out, item by item", { timeout: 30000 }, () => {
    const acting = snippet({ member: "chart" });
    expect(tagOf({ member: "chart" })).toContain("data={CHART_DATA}");
    expect(acting).toContain("const CHART_DATA = [");
    for (const dataset of CHART_DATA) {
      expect(acting, `${dataset.label} missing`).toContain(`label: "${dataset.label}"`);
      expect(acting).toContain(`id: "${dataset.id}"`);
      for (const item of dataset.items) {
        expect(acting).toContain(
          `{ label: "${item.label}", value: ${item.value}, onClick: () => pick("${item.label}") },`,
        );
      }
    }
    expect(acting).toContain("const pick = ");
    // Switch the actions off and the rows go back to being data, and text.
    const plain = snippet({ member: "chart", legendActions: false });
    expect(plain).not.toContain("onClick");
    expect(plain).not.toContain("const pick = ");
    for (const item of CHART_DATA[0].items) {
      expect(plain).toContain(`{ label: "${item.label}", value: ${item.value} },`);
    }
    // One dataset is the switch off; the second arrives whole when it is on.
    expect(snippet({ member: "chart", twoDatasets: false })).not.toContain(
      `label: "${CHART_DATA[1].label}"`,
    );
    expect(tagOf({ member: "chart" })).not.toContain("chartSize=");
    expect(tagOf({ member: "chart", chartSize: 96 })).toContain("chartSize={96}");
  });

  it("gives the graph its rows, its series and its four switches", { timeout: 30000 }, () => {
    const code = snippet({ member: "graph" });
    expect(tagOf({ member: "graph" })).toContain("data={GRAPH_DATA}");
    expect(tagOf({ member: "graph" })).toContain("series={SERIES}");
    expect(code).toContain("const GRAPH_DATA = [");
    expect(code).toContain("const SERIES = [");
    for (const row of GRAPH_DATA) expect(code).toContain(`name: "${row.name}"`);
    for (const series of GRAPH_SERIES) expect(code).toContain(`key: "${series.key}"`);
    expect(tagOf({ member: "graph" })).not.toContain("showAxes=");
    expect(tagOf({ member: "graph", showAxes: false })).toContain("showAxes={false}");
    expect(tagOf({ member: "graph", showGrid: false })).toContain("showGrid={false}");
    expect(tagOf({ member: "graph", showLegend: false })).toContain("showLegend={false}");
    expect(tagOf({ member: "graph", chartAnimation: false })).toContain("chartAnimation={false}");
    expect(tagOf({ member: "graph", chartType: "sparkline" })).toContain('chartType="sparkline"');
  });

  it("names the state the trace is drawing, and its rate", { timeout: 30000 }, () => {
    // The control ships at `healthy`, so the diff leaves it off the block.
    expect(tagOf({ member: "health" })).not.toContain("state=");
    expect(tagOf({ member: "health" })).not.toContain("bpm=");
    expect(tagOf({ member: "health", healthState: "unhealthy" })).toContain('state="unhealthy"');
    expect(tagOf({ member: "health", bpm: 88 })).toContain("bpm={88}");
    // The props the frame mounts are the other half, and they always say a state.
    const mounted = tilePropsOf(seeds({ member: "health" }), dataOf(seeds({ member: "health" })));
    expect(mounted.state).toBe("healthy");
    expect(mounted.bpm).toBe(60);
  });

  it("hoists exactly the constants the member needs", () => {
    expect(memberDeclIds(seeds({ member: "card" }))).toEqual([]);
    expect(memberDeclIds(seeds({ member: "count", breakdownOn: true }))).toEqual(["breakdown"]);
    expect(memberDeclIds(seeds({ member: "count", breakdownOn: false }))).toEqual([]);
    expect(memberDeclIds(seeds({ member: "goal" }))).toEqual(["goals"]);
    expect(memberDeclIds(seeds({ member: "chart" }))).toEqual(["chartData"]);
    expect(memberDeclIds(seeds({ member: "graph" }))).toEqual(["graphData", "series"]);
  });

  it("prints the drilldown's own source as const declarations, once each", { timeout: 30000 }, () => {
    const code = snippet({ member: "tile", drilldownOn: true });
    expect(code).toContain("const ITEMS = Array.from({ length: 60 }");
    expect(code).toContain("const fetchItems = async ({ page, pageSize, signal }) => {");
    expect(code).not.toContain("const ITEMS = const");
    expect(code).not.toContain("const fetchItems = const");
    expect(code.match(/const ITEMS = /g)?.length).toBe(1);
    expect(code.match(/const fetchItems = /g)?.length).toBe(1);
    expect(code).toContain("drilldown={");
  });
});

/* ------------------------------------------------------------ the rename layer */

describe("the names StatTile exists to keep working", () => {
  it("resolves each old name exactly where the source says it does", { timeout: 30000 }, () => {
    const source = memberSource("tile");
    for (const line of [
      "label={label ?? title}",
      "tone={tone ?? color}",
      "labelTone={labelTone ?? textColor}",
      "valueTone={valueTone ?? textColor}",
      "hoverEffect={hoverEffect ?? withHoverEffect}",
      "spinnerTone={spinnerTone ?? spinnerColor}",
      'progressType={progressType ?? (barObject ? "bar" : undefined)}',
      "progressLabel={progressLabel ?? barObject?.label}",
      "progressTone={progressTone ?? barObject?.color}",
      "const barObject = isProgressObject(progress) ? progress : undefined;",
      "barObject ? barObject.value : ((progress as boolean | number | undefined) ?? progressSpinner)",
    ]) {
      expect(source, `StatTile.tsx no longer reads ${line}`).toContain(line);
    }
  });

  it("declares the six old names deprecated, and the two nobody reads", () => {
    const source = memberSource("tile");
    for (const name of ["title", "color", "textColor", "progressSpinner", "withHoverEffect", "spinnerColor"]) {
      const declared = new RegExp(`@deprecated[\\s\\S]{0,220}?${name}\\??:`).exec(source);
      expect(declared, `${name} is not marked deprecated`).not.toBeNull();
    }
    expect(source).toContain("@deprecated Never read.");
  });

  it("offers the alias controls for the tile alone", () => {
    const field = FIELDS.find((each) => each.id === "aliasMode");
    expect(field?.when?.(seeds({ member: "tile" }))).not.toBe(false);
    expect(field?.when?.(seeds({ member: "card" }))).toBe(false);
    expect(field?.when?.(seeds({ member: "count" }))).toBe(false);
  });

  it("prints the old names, the new ones, or both — and says which wins", { timeout: 30000 }, () => {
    const modern = tagOf({ member: "tile", aliasMode: "modern" });
    expect(modern).not.toContain("title=");
    expect(modern).not.toContain("color=");

    const old = tagOf({ member: "tile", aliasMode: "old" });
    expect(old).toContain(`title="${OLD_COPY.title}"`);
    expect(old).not.toContain("label=");
    expect(old).not.toContain("tone=");

    const both = tagOf({ member: "tile", aliasMode: "both", label: `${APP_COPY.label}, modern` });
    expect(both).toContain(`label="${APP_COPY.label}, modern"`);
    expect(both).toContain(`title="${OLD_COPY.title}"`);

    expect(tagOf({ member: "tile", aliasMode: "old", oldColor: "rose" })).toContain('color="rose"');
    expect(tagOf({ member: "tile", aliasMode: "old", oldTextColor: "amber" })).toContain(
      'textColor="amber"',
    );
    expect(tagOf({ member: "tile", aliasMode: "old", oldHover: true })).toContain(
      "withHoverEffect",
    );
    expect(tagOf({ member: "tile", aliasMode: "old", oldSpinner: true, progressOn: true })).toContain(
      "progressSpinner",
    );
    expect(tagOf({ member: "tile", aliasMode: "old", oldSpinner: true, progressOn: true })).not.toContain(
      "progressType=",
    );
    expect(
      tagOf({ member: "tile", aliasMode: "old", oldSpinner: true, oldSpinnerColor: "sky", progressOn: true }),
    ).toContain('spinnerColor="sky"');
    // The old spinner's hue is not offered until the old spinner is on.
    expect(
      tagOf({ member: "tile", aliasMode: "old", oldSpinnerColor: "sky", progressOn: true }),
    ).not.toContain("spinnerColor=");
    // The bar the modern names draw, and the old spinner that replaces it.
    expect(
      tagOf({ member: "tile", aliasMode: "modern", progressOn: true, progressType: "bar" }),
    ).toContain("progressType=");
  });

  it("does not offer an old name the modern control is not there to contradict", () => {
    const spinner = FIELDS.find((each) => each.id === "oldSpinner");
    expect(spinner?.when?.(seeds({ member: "tile", aliasMode: "old", progressOn: false }))).toBe(false);
    expect(spinner?.when?.(seeds({ member: "tile", aliasMode: "old", progressOn: true }))).not.toBe(false);
  });
});

/* ------------------------------------------------------------- the keyboard truth */

describe("what the family really answers to", () => {
  it("has two key handlers, and the tables claim no others", () => {
    const all = familyFiles().join("\n");
    // Every key the source compares against, however it spells the comparison.
    const compared = new Set(
      [...all.matchAll(/(?:event\.)?key\s*===\s*"([^"]*)"/g)].map((match) => match[1]),
    );
    expect(compared).toEqual(new Set(["Enter", " "]));
    for (const binding of TILE_KEYS) {
      for (const key of binding.keys) {
        if (key === "Tab") continue; // nothing reads it; Tab is the browser's
        expect(compared.has(key === "Space" ? " " : key), `a table claims ${key}`).toBe(true);
      }
    }
    // The keyless table is only honest if nothing reads those keys.
    expect(all).not.toContain('key === "Arrow');
    expect(all).not.toContain('key === "Escape"');
    expect(all).not.toContain('key === "Tab"');
  });

  it("makes a legend row a button because of the action, and only because of it", () => {
    const source = memberSource("chart");
    expect(source).toContain('role={item.onClick ? "button" : undefined}');
    expect(source).toContain("tabIndex={item.onClick ? 0 : undefined}");
    expect(source).toContain("if (!item.onClick) return;");
    expect(source).toContain("event.preventDefault();");
  });

  it("keeps the keyless table honest about the keys it names", () => {
    const compared = new Set(
      [...familyFiles().join("\n").matchAll(/(?:event\.)?key\s*===\s*"([^"]*)"/g)].map(
        (match) => match[1],
      ),
    );
    for (const binding of TILE_KEYLESS) {
      const action = String(binding.action);
      expect(squash(action).length, "a keyless row says nothing").toBeGreaterThan(20);
      expect(hasCitation(action), `${binding.keys.join("+")} carries a citation`).toBe(false);
      for (const key of binding.keys) {
        // The two activations are listed only to say they do nothing without an
        // action; every other key this table names must be unread anywhere.
        if (key === "Enter" || key === "Space" || key === "Any key") continue;
        const needle = key === "Arrow" ? "ArrowLeft" : key;
        expect(compared.has(needle), `the family reads ${key}`).toBe(false);
      }
    }
  });

  it("names the donut, the ring and the trace in the document itself", () => {
    expect(memberSource("chart")).toContain("aria-label={`${dataset.label}: ${resolvedItems");
    expect(memberSource("goal")).toContain("aria-label={`${label}: ${clamped}%`");
    expect(memberSource("health")).toContain("{");
    expect(read("../../../../../../react/src/components/EcgMonitor.tsx")).toContain(
      'aria-label={`ECG monitor, status: ${state}`}',
    );
  });

  it("asks about motion where the tables say it asks", () => {
    const ecg = read("../../../../../../react/src/components/EcgMonitor.tsx");
    expect(ecg).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
    expect(ecg).toContain("if (!reduceMotion && typeof requestAnimationFrame");
    expect(cardSource()).toContain("motion-reduce:animate-none");
    const graph = memberSource("graph");
    expect(graph).toContain("isAnimationActive={chartAnimation}");
    expect(graph).toContain("chartAnimationDuration = 250");
    expect(graph).toContain("isAnimationActive={false}");
  });
});

/* --------------------------------------------------------------- the quotations */

describe("the source blocks the page shows", () => {
  it("quotes lines the named file really contains", () => {
    for (const [title, lines, file] of EXCERPT_GROUPS) {
      const source = read(`../../../../../../${file}`);
      expect(lines.length, `${title} quotes nothing`).toBeGreaterThan(0);
      for (const line of lines) {
        expect(source, `${title}: ${file} no longer reads ${line}`).toContain(line.trim());
      }
    }
  });

  it("is every block the page actually renders", () => {
    for (const [title] of EXCERPT_GROUPS) {
      expect(pageCode, `the page never quotes ${title}`).toContain(title);
    }
  });
});

/* ------------------------------------------------------------------- the i18n */

describe("what the dictionary is, and is not, asked for", () => {
  it("has no namespace of its own in any of the five catalogs", () => {
    for (const namespace of NEVER_TRANSLATED) {
      const leaf = namespace.split(".")[1];
      for (const [language, catalog] of CATALOGS) {
        expect(catalogEntry(catalog, `kit.${leaf}`), `${namespace} in ${language}`).toBeUndefined();
        for (const value of catalogValues(catalog)) {
          expect(value, `${namespace} smuggled into ${language}`).not.toContain(namespace);
        }
      }
    }
  });

  it("not one member imports a translation module", () => {
    for (const member of MEMBERS) {
      const source = memberSource(member.value);
      expect(source, `${member.component} asks the dictionary for a string`).not.toMatch(
        TRANSLATION_API,
      );
    }
  });

  it("the sentences the kit does translate are there, in all five languages", () => {
    for (const row of SHARED_TRANSLATED) {
      for (const [language, catalog] of CATALOGS) {
        const entry = catalogEntry(catalog, row.owner);
        expect(typeof entry, `${row.owner} in ${language}`).toBe("string");
        if (language === "en") expect(entry, row.owner).toBe(row.text);
      }
    }
  });

  it("says which copy is the component's own English", () => {
    for (const row of ENGLISH_ONLY) {
      expect(squash(row.text).length, `${row.key} says nothing`).toBeGreaterThan(0);
      expect(hasCitation(`${row.key} ${row.text}`)).toBe(false);
    }
  });

  it("names the three translated strings a tile never reaches", () => {
    // The page tells the reader these three catalog entries are spoken only by
    // the panel a tile embeds. Each of the three claims is one literal away from
    // being wrong, so all three files are read here.
    const pager = read("../../../../../src/components/StatPager.tsx");
    expect(pager).toContain('srLabel="Previous page"');
    expect(pager).toContain('srLabel="Next page"');
    const panel = read("../../../../../src/components/PagedPanel.tsx");
    expect(panel).toContain('t("kit.pagedpanel.previousPage")');
    expect(panel).toContain('t("kit.pagedpanel.nextPage")');
    // The spinner would name itself from the catalog; the card passes a literal.
    const spinner = read("../../../../../src/components/ProgressSpinner.tsx");
    expect(spinner).toContain('ariaLabel ?? t("kit.progressspinner.loading")');
    expect(cardSource()).toContain('ariaLabel="Progress"');
    // And a failed fetch in the list the tile opens is a literal too.
    const drilldown = read("../../../../../src/components/StatTileDrilldownPanel.tsx");
    expect(drilldown).toContain("Try again");
  });
});

/* ---------------------------------------------------------------- the API tables */

describe("the API tables say what the interfaces declare", () => {
  const interfaces = [
    ["tile", "StatTileProps"],
    ["count", "StatCountTileProps"],
    ["goal", "StatGoalTileProps"],
    ["chart", "StatChartTileProps"],
    ["graph", "StatGraphTileProps"],
    ["health", "StatHealthCardProps"],
  ] as const;

  it("has one table per member, under the member's own name", () => {
    expect(TILE_TABLES.length).toBe(MEMBERS.length - 1);
    for (const [index, title] of TILE_TABLE_TITLES.entries()) {
      expect(title, `table ${index}`).toContain(interfaces[index][1].replace(/Props$/, ""));
    }
  });

  it("lists only props the member, the base, or the old names declare", () => {
    for (const [index, [member, iface]] of interfaces.entries()) {
      const own = memberSource(member);
      const omitted = omittedFromCard(own, iface);
      for (const row of TILE_TABLES[index]) {
        const saysAbsent = /Not available|the type omits/i.test(String(row.description));
        for (const raw of row.name.split(",").map((each) => each.trim())) {
          if (raw === "…" || raw.endsWith("…")) continue;
          const name = headOf(raw);
          const declared = declaresSomewhere(own, name) || declaresSomewhere(cardSource(), name);
          if (saysAbsent) {
            // A prop the table says is unavailable has to be one the type omits.
            expect(omitted, `${iface}.${name} is listed as absent but not omitted`).toContain(name);
            continue;
          }
          expect(declared, `${iface} has no ${name}`).toBe(true);
        }
      }
    }
  });

  it("lists every prop a member adds beyond the card", () => {
    for (const [index, [member, iface]] of interfaces.entries()) {
      const own = declaredKeys(memberSource(member), iface);
      const listed = TILE_TABLES[index]
        .map((row) => row.name)
        .join(",")
        .split(",")
        .map((name) => name.trim());
      for (const name of own) {
        if (name === "className" || name === "children") continue;
        expect(listed.join(","), `${iface}.${name} is not in its table`).toContain(name);
      }
    }
  });

  it("marks the deprecated rows the way the source marks them", () => {
    for (const [index, [member, iface]] of interfaces.entries()) {
      const source = memberSource(member);
      for (const row of TILE_TABLES[index]) {
        if (!String(row.description).includes("@deprecated")) continue;
        const name = leafOf(row.name.split(",")[0].trim());
        expect(source, `${iface}.${row.name} is not deprecated in the file`).toMatch(
          new RegExp(`@deprecated[\\s\\S]{0,240}?${name}\\??:`),
        );
      }
    }
  });
});

/* ------------------------------------------------------- the words a reader reads */

describe("the words this page puts in front of someone", () => {
  it("keeps every control's own wording free of a source citation", () => {
    for (const field of FIELDS) {
      expect(hasCitation(field.label), `${field.id} is labelled with a citation`).toBe(false);
      for (const key of ["note", "placeholder", "description"] as const) {
        const prose = proseOf(field, key);
        if (prose) expect(hasCitation(prose), `${field.id}'s ${key}`).toBe(false);
      }
      for (const option of optionsOf(field)) {
        expect(hasCitation(option.label), `${field.id} offers ${option.value} under a citation`).toBe(false);
      }
    }
    for (const group of GROUPS) {
      expect(hasCitation(group.title), `${group.id} is titled with a citation`).toBe(false);
    }
    for (const source of DATA) {
      expect(hasCitation(source.label), `${source.id}'s label`).toBe(false);
      if (source.note) expect(hasCitation(source.note), `${source.id}'s note`).toBe(false);
    }
  });

  it("keeps the stage's caption, hint and member notes clean too", () => {
    expect(hasCitation(STAGE_HINT)).toBe(false);
    for (const member of MEMBERS) {
      expect(hasCitation(member.note), `${member.component}'s note`).toBe(false);
      expect(hasCitation(member.adds), `${member.component}'s adds`).toBe(false);
      expect(hasCitation(member.removes), `${member.component}'s removes`).toBe(false);
      expect(hasCitation(member.label), `${member.component}'s option label`).toBe(false);
    }
  });

  it("prints no citation in the code a reader copies", () => {
    const settings: Partial<PlaygroundState>[] = [
      { member: "card" },
      { member: "chart", legendActions: true, twoDatasets: true },
      { member: "chart", legendActions: false },
      { member: "graph", chartType: "sparkline" },
      { member: "tile", drilldownOn: true, trendOn: true, metaOn: true },
      { member: "goal", ringSize: 88 },
      { member: "health", healthState: "warning", bpm: 96 },
    ];
    for (const change of settings) {
      const comments = commentsOf(snippet(change));
      expect(comments.length, "the block carries no comments at all").toBeGreaterThan(0);
      for (const comment of comments) {
        expect(hasCitation(squash(comment)), `${squash(comment).slice(0, 70)}`).toBe(false);
      }
    }
  });

  it("keeps the four examples free of citations, and of invented props", () => {
    const files: [string, string][] = [
      ["Family.tsx", familyCode],
      ["States.tsx", statesCode],
      ["Drilldown.tsx", drilldownCode],
      ["Legacy.tsx", legacyCode],
    ];
    for (const [name, code] of files) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(squash(comment)), `${name}: ${squash(comment).slice(0, 60)}`).toBe(false);
      }
      for (const member of MEMBERS) {
        const allowed = allowedPropsOf(member.value);
        for (const tag of tagsIn(code, member.component)) {
          for (const attr of attrNames(tag)) {
            expect(allowed.has(attr), `${name}: ${member.component} has no ${attr}`).toBe(true);
          }
        }
      }
    }
  });

  it("keeps this page, its schema and its fixture free of citations in labels", () => {
    for (const code of [schemaCode, stageCode, fixtureCode, pageCode]) {
      const labels = [...code.matchAll(/label:\s*"([^"]*)"/g)].map((m) => m[1]);
      for (const label of labels) {
        expect(hasCitation(label), `${label} carries a citation`).toBe(false);
      }
      for (const comment of code.match(/\/\/[^\n]*/g) ?? []) {
        expect(hasCitation(comment), `${comment.slice(0, 70)} carries a citation`).toBe(false);
      }
    }
  });

  it("renders the schema and nothing else as its controls", () => {
    expect(stageCode).toContain("usePlayground(TILE_CONFIG)");
    expect(stageCode).toContain("preview={Stage}");
    expect(stageCode).toContain('filename="ActiveCapsules.tsx"');
    expect(stageCode).toContain("tilePropsOf");
    expect(pageCode).toContain("<StatTilePlayground />");
    expect(pageCode).toContain("PropsTable");
    expect(pageCode).toContain("KeyboardSupportTable");
    expect(pageCode).toContain("A11yTopic");
  });
});

/* ---------------------------------------------------------- the example the page adds */

describe("the older names, as the example shows them", () => {
  it("uses the deprecated block the source still declares", () => {
    const source = memberSource("tile");
    for (const name of ["title", "color", "textColor", "progressSpinner", "spinnerColor", "withHoverEffect"]) {
      expect(legacyCode, `the example never shows ${name}`).toContain(name);
      expect(source).toMatch(new RegExp(`${name}\\?:`));
    }
    expect(legacyCode).toContain("progress={{ value: 64");
  });

  it("shows the modern name winning, which is what the resolution line does", () => {
    const first = tagsIn(legacyCode, "StatTile")[0];
    expect(first).toContain('label="Registry"');
    expect(first).toContain('title="This one loses"');
    expect(memberSource("tile")).toContain("label={label ?? title}");
    const second = tagsIn(legacyCode, "StatTile")[1];
    expect(second).toContain('title="Old name only"');
    expect(second).not.toContain("label=");
  });
});
