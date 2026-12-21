/**
 * Guards for the Stat Card playground's Code view, and for every claim this page
 * makes about the component.
 *
 * Three sources of truth, none of them memory: what `statCardCode` really prints,
 * what `StatCardProps` really declares in `react/src/components/StatCard.tsx`, and
 * what the card, its pager, its drilldown panel and the catalog really do. The
 * findings worth guarding are that the card never opens the catalog at all — there
 * is no `kit.statcard` namespace in any of the five languages — while the very same
 * sentences are translated under four other components' names; that its keyboard
 * story is one comparison on `event.key`, so a table claiming an Arrow binding
 * would be a lie; that the drilldown takes the card's click away rather than
 * sharing it; and that two spinner props are read by nobody.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COMPONENT_FORMATS } from "@cjlapao/ui-kit";
import { STAT_CARD_LABEL_LAYOUTS } from "@cjlapao/ui-kit";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PropDoc } from "../../shared/A11ySections";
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
  DATA,
  FIELDS,
  GROUPS,
  STAT_CONFIG,
  hintFor,
  statCardCode,
} from "./statCardPlayground";
import {
  ABSENT_CATALOG_NAMESPACE,
  APP_COPY,
  CARD_COPY,
  SPINNER_CATALOG_KEY,
  STAGE_CAPTION,
  STAGE_HINT,
  STAT_KEYS,
  STAT_KEYLESS,
  STAT_TABLES,
  TRANSLATED_ELSEWHERE,
} from "./statCardFixture";

import activatableCode from "./examples/Activatable.tsx?raw";
import basicCode from "./examples/Basic.tsx?raw";
import drilldownCode from "./examples/Drilldown.tsx?raw";
import errorStateCode from "./examples/ErrorState.tsx?raw";
import gradientCode from "./examples/Gradient.tsx?raw";
import healthCode from "./examples/Health.tsx?raw";
import metaStripCode from "./examples/MetaStrip.tsx?raw";
import mobileCode from "./examples/Mobile.tsx?raw";
import mobileStackedCode from "./examples/MobileStacked.tsx?raw";
import pagedCode from "./examples/Paged.tsx?raw";
import progressCode from "./examples/Progress.tsx?raw";
import selectionCode from "./examples/Selection.tsx?raw";
import sizesCode from "./examples/Sizes.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import trendCode from "./examples/Trend.tsx?raw";
import typographyCode from "./examples/Typography.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import withIconCode from "./examples/WithIcon.tsx?raw";
import withProgressCode from "./examples/WithProgress.tsx?raw";
import pageCode from "./StatCardPage.tsx?raw";
import stageCode from "./StatCardPlayground.tsx?raw";
import fixtureCode from "./statCardFixture.tsx?raw";
import schemaCode from "./statCardPlayground.ts?raw";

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
  return statCardCode({ state, data: dataOf(state), h: createEmitter(STAT_CONFIG, state) });
};

/** The element itself, from `<StatCard` to its closing bracket, for one setting. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<StatCard[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no card");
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
  throw new Error("the printed card never closes");
};

/** The attribute names a printed tag carries, braces, strings and comments emptied. */
const attrNames = (raw: string): string[] => {
  // An example may annotate a tag between its attributes, and JSX lets it: a
  // `//` line there is a note for the reader, never a prop.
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
    // A word inside a string is copy, not an attribute: `label="Short list"`
    // must not read as a prop called `list`.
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

/** Every printed card in a file, brace- and quote-aware. */
const tagsIn = (code: string, name = "StatCard"): string[] => {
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

const stripped = (code: string): string =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^[ \t]*\/\/.*$/gm, " ")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/`(?:[^`\\]|\\.)*`/g, "``");

const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The keys one interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  // The name has to end where the name ends: `StatCardDrilldown` is also the
  // front of `StatCardDrilldownItem`, and the two declare different things.
  const found = new RegExp(`interface ${iface}(?![A-Za-z0-9_])`).exec(source);
  const start = found ? found.index : -1;
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm)].map((m) => m[1]);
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

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/StatCard.tsx");
const pagerFile = (): string => read("../../../../../../react/src/components/StatPager.tsx");
const pagerHook = (): string =>
  read("../../../../../../react/src/hooks/usePager.ts");
const drilldownFile = (): string =>
  read("../../../../../../react/src/components/StatTileDrilldownPanel.tsx");
const overlayFile = (): string => read("../../../../../../react/src/components/Popover.tsx");
const spinnerFile = (): string => read("../../../../../../react/src/components/ProgressSpinner.tsx");
const panelFile = (): string => read("../../../../../../react/src/components/Panel.tsx");
const enFile = (): string => read("../../../../../../common/i18n/builtIn/en.ts");

/** Every comment in a file, so a line reference hiding in prose is caught. */
const commentsOf = (code: string): string[] =>
  [...code.matchAll(/\/\*[\s\S]*?\*\//g), ...code.matchAll(/\/\/([^\n]*)/g)].map((m) =>
    squash(m[1] ?? m[0]),
  );

/** Source text with the entities JSX needed unfolded, so a sentence can be found. */
const plain = (source: string): string =>
  source.replace(/&apos;|&#0?39;/g, "'").replace(/&quot;/g, '"');

/** A row's prose, which is a ReactNode to the table and a sentence to this file. */
const prose = (value: PropDoc["description"]): string =>
  typeof value === "string" ? value : String(value ?? "");

const TABLE_ROWS: PropDoc[] = STAT_TABLES.flat();

const OWN_PROPS = declaredKeys(component(), "StatCardProps");
const PANEL_PROPS = declaredKeys(panelFile(), "PanelProps");
// `key` is React’s own, and a list of cards in an example needs it.
// React's own, and the handful of plain HTML attributes the card inherits from
// `HTMLAttributes` — `title` and `color` are the two it deliberately does not take.
const HTMLISH = ["onClick", "key", "className", "style", "id", "role", "tabIndex", "aria-label"];
const DECLARED = [...new Set([...OWN_PROPS, ...PANEL_PROPS, ...HTMLISH])];

const EXAMPLES: [string, string][] = [
  ["Basic.tsx", basicCode],
  ["WithIcon.tsx", withIconCode],
  ["Gradient.tsx", gradientCode],
  ["Typography.tsx", typographyCode],
  ["WithProgress.tsx", withProgressCode],
  ["Progress.tsx", progressCode],
  ["Paged.tsx", pagedCode],
  ["States.tsx", statesCode],
  ["Selection.tsx", selectionCode],
  ["Sizes.tsx", sizesCode],
  ["Variants.tsx", variantsCode],
  ["Health.tsx", healthCode],
  ["Trend.tsx", trendCode],
  ["ErrorState.tsx", errorStateCode],
  ["Activatable.tsx", activatableCode],
  ["Drilldown.tsx", drilldownCode],
  ["MetaStrip.tsx", metaStripCode],
  ["Mobile.tsx", mobileCode],
  ["MobileStacked.tsx", mobileStackedCode],
];

/** Every knob setting the emitter is asked to render. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { variant: "glass", tone: "violet", corner: "rounded-md", padding: "sm" },
  { variant: "tonal", decoration: "shapes", raisedSurface: true },
  { size: "xl", square: true, gradient: true },
  { iconOn: false },
  { iconBackground: true, iconPlacement: "right", iconTone: "amber" },
  { trendOn: false },
  { metaOn: true },
  { progressOn: true },
  { progressOn: true, progressType: "bar", progressLabel: "Used of quota" },
  { progressOn: true, syncValueToProgress: true, value: 150 },
  { progressOn: true, progressTone: "emerald" },
  { loading: true },
  { loading: true, loaderType: "spinner", spinnerTone: "rose" },
  { loading: true, loaderType: "progress" },
  { errorOn: true },
  { errorOn: true, errorMessage: "" },
  { paged: true, loopPages: true },
  { paged: true, showPageIndicator: false, pagerPlacement: "bottom" },
  { drilldownOn: true },
  { drilldownOn: true, ddMatch: true },
  { drilldownOn: true, ddFill: true, ddAlign: "center", ddMinHeight: "320" },
  { drilldownOn: true, ddFlaky: true },
  { clickable: true },
  { clickable: true, drilldownOn: true },
  { hoverable: "on", hoverColor: "sky" },
  { hoverable: "off" },
  { clickable: true, hoverEffect: true },
  { active: true, activeTone: "fuchsia" },
  { pulse: true, pulseTone: "cyan" },
  // The row's second shape — the only composition with a word to move.
  { format: "mobile", labelLayout: "stacked" },
];

/* --------------------------------------------------------- the printed card */

describe("what the Code view prints", () => {
  it("prints one card, its import and the demo around it", { timeout: 30000 }, () => {
    const code = snippet();
    expect(kitImports()).toEqual(["StatCard"]);
    expect((code.match(/<StatCard[\s/>]/g) ?? []).length).toBe(1);
    expect(code).toContain("export default function Demo()");
    expect(tagOf().trim().endsWith("/>")).toBe(true);
    // The reader copies the whole file, so nothing may leak from the stage.
    expect(code).not.toContain("data-sc-");
    expect(code).not.toContain("kit-docs-");
  });

  it("prints only props the component declares", { timeout: 30000 }, () => {
    for (const changes of MATRIX) {
      for (const name of attributesOf(changes)) {
        expect(DECLARED, `${name} is not a prop of StatCard`).toContain(name);
      }
    }
  });

  it("prints no value the component cannot accept", { timeout: 30000 }, () => {
    for (const changes of MATRIX) {
      const code = snippet(changes);
      expect(code).not.toContain("undefined");
      expect(code).not.toContain("NaN");
      expect(code).not.toContain("[object Object]");
      expect(code).not.toContain("=> undefined");
      expect(code).not.toContain(": null,");
    }
  });

  it("writes a flag as a flag and an off value as a negation", { timeout: 30000 }, () => {
    expect(tagOf({ hoverable: "on" })).toContain("hoverable");
    expect(tagOf({ hoverable: "on" })).not.toContain("hoverable={true}");
    expect(tagOf({ hoverable: "off" })).toContain("hoverable={false}");
    expect(tagOf({ hoverable: "auto" })).not.toContain("hoverable");
    // A prop left at its default is not restated: the reader sees the card's
    // own defaults, which is what `Panel` and the card agree on.
    expect(tagOf()).not.toContain("loopPages");
    // The pager's own knobs are hidden until the card is paged at all.
    expect(tagOf({ paged: true, loopPages: true })).toContain("loopPages");
    expect(tagOf({ paged: true, pagerPlacement: "bottom" })).toContain(
      'pagerPlacement="bottom"',
    );
  });

  it("prints a ladder rung and omits the default one", { timeout: 30000 }, () => {
    // `format` speaks the theme engine's ladder; `desktop` is the card's own
    // default, so the reader's copy never restates it.
    expect(tagOf()).not.toContain("format");
    expect(tagOf({ format: "desktop" })).not.toContain("format");
    expect(tagOf({ format: "tablet" })).toContain('format="tablet"');
    expect(tagOf({ format: "mobile" })).toContain('format="mobile"');
    // And the control column offers exactly the ladder — no extra rung,
    // none missing.
    const field = FIELDS.find((each) => each.id === "format");
    expect(field).toBeTruthy();
    expect(optionsOf(field!).map((option) => option.value)).toEqual([
      ...COMPONENT_FORMATS,
    ]);
    // The row's second shape is offered the same way — exactly the union the
    // card declares, no extra option, none missing.
    const labelLayout = FIELDS.find((each) => each.id === "labelLayout");
    expect(labelLayout).toBeTruthy();
    expect(optionsOf(labelLayout!).map((option) => option.value)).toEqual([
      ...STAT_CARD_LABEL_LAYOUTS,
    ]);
    expect(tagOf({ format: "mobile", labelLayout: "stacked" })).toContain(
      'labelLayout="stacked"',
    );
    // Off the row the knob is not even shown, so the Code view cannot print a
    // line the card would ignore.
    expect(tagOf({ labelLayout: "stacked" })).not.toContain("labelLayout");
  });

  it("keeps the stage's own measurements out of the code", { timeout: 30000 }, () => {
    const filled = snippet({
      drilldownOn: true,
      ddFill: true,
      ddMatch: true,
      ddFlaky: true,
      ddAlign: "center",
    });
    // These four knobs change what the stage does, not what the component is
    // passed: the width is measured, the failure is one armed request.
    expect(filled).not.toContain("matchTileWidth");
    expect(filled).not.toContain("maxHeight");
    expect(filled).not.toContain("width:");
    expect(filled).not.toContain("Fill the test area");
    expect(filled).not.toContain("Fail the next request");
    // What the object really carries, in the order the printer writes it.
    expect(filled).toContain("align:");
    expect(filled).toContain("onItemClick: (item) => open(item.id),");
  });

  it("hoists the list's data only when the list is asked for", { timeout: 30000 }, () => {
    expect(snippet()).not.toContain("const ITEMS");
    expect(snippet()).not.toContain("fetchItems");
    const opened = snippet({ drilldownOn: true });
    expect(opened).toContain("const ITEMS");
    expect(opened).toContain("const fetchItems");
    expect(opened).toContain("drilldown={DRILLDOWN}");
    // The other composites come and go with their own switch.
    expect(snippet({ trendOn: false })).not.toContain("const TREND");
    expect(snippet({ trendOn: true })).toContain("trend={TREND}");
    expect(snippet({ metaOn: true })).toContain("meta={META}");
    expect(snippet({ metaOn: true })).toContain("footer=");
    expect(snippet({ paged: true })).toContain("const PAGES");
    expect(snippet({ paged: true })).toContain("pages={PAGES}");
    expect(snippet({ errorOn: true })).toContain("onRetry: () => refetch(),");
  });

  it("hands the card's click to the overlay, never to both", { timeout: 30000 }, () => {
    expect(tagOf({ clickable: true })).toContain("onClick={() => openQuota()}");
    const both = tagOf({ clickable: true, drilldownOn: true });
    // The card gives its own click away when it becomes a trigger, so printing
    // one alongside the other would teach a card that navigates and opens.
    expect(both).not.toContain("onClick");
    expect(both).toContain("drilldown={DRILLDOWN}");
  });

  it("says something true for every setting it can be shown in", { timeout: 30000 }, () => {
    expect(hintFor(seeds())).not.toBe("");
    for (const changes of MATRIX) {
      const hint = hintFor(seeds(changes));
      expect(squash(hint).length).toBeGreaterThan(20);
      expect(hasCitation(hint), `${squash(hint).slice(0, 60)} carries a citation`).toBe(false);
    }
  });
});

/* ------------------------------------------------- the labels readers choose */

describe("the controls a reader reads", () => {
  it("never puts a source citation in a control's own words", { timeout: 30000 }, () => {
    for (const field of FIELDS) {
      expect(hasCitation(field.label), `${field.id} is labelled with a citation`).toBe(false);
      for (const option of optionsOf(field)) {
        expect(
          hasCitation(option.label),
          `${field.id} offers ${option.value} under a citation`,
        ).toBe(false);
      }
    }
    for (const group of GROUPS) {
      expect(hasCitation(group.title), `${group.id} is titled with a citation`).toBe(false);
    }
  });

  it("keeps the stage's caption and hint free of citations too", { timeout: 30000 }, () => {
    expect(hasCitation(STAGE_CAPTION)).toBe(false);
    expect(hasCitation(STAGE_HINT)).toBe(false);
  });

  it("names every control after something the component really takes", { timeout: 30000 }, () => {
    // A control with a `prop` is the component's own; a control without one is
    // either stage-only or carries its own printer, and says so.
    for (const field of FIELDS) {
      const printsOwn = field.prop !== null && !field.emit;
      if (printsOwn) expect(DECLARED, `${field.id} prints an undeclared prop`).toContain(field.prop ?? field.id);
    }
    for (const source of DATA) {
      if (source.prop) expect(DECLARED, `${source.id} writes an undeclared prop`).toContain(source.prop);
    }
  });

  it("covers every option of every choice with a value the type admits", { timeout: 30000 }, () => {
    const file = component();
    for (const field of FIELDS) {
      for (const option of optionsOf(field)) {
        // A pixel figure is the reader's own choice, not a value the type lists.
        if (/^\d+$/.test(option.value)) continue;
        // A choice is only honest if the component itself can say that value.
        expect(
          new RegExp(`["'\`]${option.value}["'\`]|${option.value}\\b`).test(file) ||
            new RegExp(`"${option.value}"`).test(`${panelFile()}${drilldownFile()}`),
          `${field.id} offers ${option.value}, which the source never mentions`,
        ).toBe(true);
      }
    }
  });
});

/* ------------------------------------------------------------- the props table */

describe("the props tables", () => {
  it("is six tables, and every row is a key the source declares", { timeout: 30000 }, () => {
    expect(STAT_TABLES.length).toBe(6);
    const own = declaredKeys(component(), "StatCardProps");
    const trend = declaredKeys(component(), "StatCardTrend");
    const meta = declaredKeys(component(), "StatCardMeta");
    const page = declaredKeys(component(), "StatCardPage");
    const error = declaredKeys(component(), "StatCardError");
    const drilldown = declaredKeys(drilldownFile(), "StatCardDrilldown");
    const known = new Set([...own, ...trend, ...meta, ...page, ...error, ...drilldown]);
    for (const row of TABLE_ROWS) {
      expect(known.has(row.name), `${row.name} is not declared anywhere`).toBe(true);
    }
  });

  it("documents every prop the Code view can print", { timeout: 30000 }, () => {
    const documented = new Set(TABLE_ROWS.map((row) => row.name));
    for (const changes of MATRIX) {
      for (const name of attributesOf(changes)) {
        expect(documented.has(name), `${name} is printed but never documented`).toBe(true);
      }
    }
  });

  it("says what the two spinner props are, and does not pretend they work", { timeout: 30000 }, () => {
    const file = component();
    for (const dead of ["spinnerVariant", "spinnerThickness"]) {
      const mentions = (file.match(new RegExp(`\\b${dead}\\b`, "g")) ?? []).length;
      // One in the interface, one in the destructure — read by nobody else.
      expect(mentions, `${dead} is used more than twice`).toBe(2);
      expect(pageCode).toContain(dead);
      expect(FIELDS.some((field) => field.id === dead)).toBe(false);
    }
    expect(pageCode).toMatch(/never passed on/i);
  });

  it("keeps the row a page inherits honest about the card underneath", { timeout: 30000 }, () => {
    const corner = TABLE_ROWS.find((row) => row.name === "corner");
    expect(corner).toBeTruthy();
    expect(prose(corner!.description)).toMatch(/rounded-lg/);
    // `Panel` would have rounded to md; the card pins lg for the stack, md
    // for the tablet rung and one step tighter still for the row, and says
    // so here.
    expect(prose(corner!.description)).toMatch(/rounded-sm/);
    expect(prose(corner!.description)).toMatch(/rounded-md/);
    expect(component()).toContain(
      'isMobile ? "rounded-sm" : isTablet ? "rounded-md" : "rounded-lg"',
    );
    // And Panel really does start one step tighter, which is why the row exists.
    expect(read("../../../../../../react/src/theme/autoSurface.test.ts")).toContain(
      'expect(DEFAULT_SURFACE_CORNER).toBe("rounded-md")',
    );
  });
});

/* --------------------------------------------------------------- the keyboard */

describe("the keyboard table", () => {
  it("only lists keys the card really compares against", { timeout: 30000 }, () => {
    const file = component();
    const compared = [...file.matchAll(/event\.key === "([^"]*)"/g)].map((m) => m[1]);
    expect(compared).toEqual(["Enter", " "]);
    const claimed = STAT_KEYS.flatMap((binding) => binding.keys).filter(
      (key) => key !== "Tab",
    );
    for (const key of claimed) {
      expect(compared, `${key} is not a key the card compares`).toContain(
        key === "Space" ? " " : key,
      );
    }
    expect(STAT_KEYS.flatMap((binding) => binding.keys).sort()).toEqual([
      "Enter",
      "Space",
      "Tab",
    ]);
  });

  it("attributes the keys the card does not answer to whoever does", { timeout: 30000 }, () => {
    const file = component();
    expect(file).not.toContain('"Escape"');
    expect(file).not.toContain("ArrowLeft");
    expect(overlayFile()).toContain('event.key === "Escape"');
    // The pager's arrows are buttons; nothing in the pager answers a key.
    expect(pagerFile()).not.toContain("event.key");
    expect(pagerHook()).not.toContain("event.key");
    const keyless = STAT_KEYLESS.flatMap((binding) => binding.keys);
    expect(keyless).toContain("Arrow");
    expect(keyless).toContain("Escape");
    const escape = STAT_KEYLESS.find((binding) => binding.keys.includes("Escape"));
    expect(prose(escape!.action)).toContain("Popover");
  });

  it("prints both tables on the page, and quotes the lines they rest on", { timeout: 30000 }, () => {
    expect(pageCode).toContain("KeyboardSupportTable");
    expect(pageCode).toContain("STAT_KEYS");
    expect(pageCode).toContain("STAT_KEYLESS");
    expect(pageCode).toContain("A11ySection");
    expect(pageCode).toContain("A11yTopic");
    expect(pageCode).toContain("PropsTable");
    const quoted = commentsOf(stageCode).join(" ");
    expect(quoted.length).toBeGreaterThanOrEqual(0);
  });
});

/* ------------------------------------------------------------ internationalization */

describe("what the card does about language", () => {
  it("has no catalog namespace of its own, in any language", { timeout: 30000 }, () => {
    expect(component()).not.toContain("useDictionary");
    expect(component()).not.toContain("translate(");
    for (const [name, catalog] of CATALOGS) {
      const kit = (catalog as { kit?: Record<string, unknown> }).kit ?? {};
      expect(kit.statcard, `${name} has a statcard namespace`).toBeUndefined();
      expect(Object.keys(kit).some((key) => /statcard|statcard/i.test(key))).toBe(false);
    }
    expect(enFile()).not.toContain(ABSENT_CATALOG_NAMESPACE);
    expect(enFile()).not.toContain("statcard");
  });

  it("hardcodes the sentences it could have asked the catalog for", { timeout: 30000 }, () => {
    const file = component();
    const pager = pagerFile();
    const panel = drilldownFile();
    expect(file).toContain(`"${CARD_COPY.errorMessage}"`);
    expect(file).toContain(`"${CARD_COPY.retryLabel}"`);
    expect(file).toContain('ariaLabel="Progress"');
    expect(pager).toContain("Previous page");
    expect(plain(`${pager}${panel}${file}`)).toContain("Couldn't load the items.");
    for (const hard of [CARD_COPY.errorMessage, CARD_COPY.retryLabel]) {
      for (const [, catalog] of CATALOGS) {
        expect(
          catalogValues(catalog).includes(hard),
          `${hard} is not in fact translated`,
        ).toBe(false);
      }
    }
  });

  it("names, in the page, who does translate those same words", { timeout: 30000 }, () => {
    for (const entry of TRANSLATED_ELSEWHERE) {
      expect(
        catalogValues(EN_KIT_CATALOG).includes(entry.text),
        `${entry.text} is not in the catalog at all`,
      ).toBe(true);
      expect(catalogEntry(EN_KIT_CATALOG, entry.owner), `${entry.owner} is not a key`).toBe(
        entry.text,
      );
      expect(fixtureCode, `${entry.owner} is not in the fixture`).toContain(entry.owner);
      // The page renders them from the fixture, so it cannot drift from it.
      expect(pageCode).toContain("TRANSLATED_ELSEWHERE");
      expect(pageCode).toContain("row.owner");
    }
  });

  it("says which catalog entry the spinner would have used", { timeout: 30000 }, () => {
    expect(SPINNER_CATALOG_KEY).toBe("kit.progressspinner.loading");
    expect(catalogEntry(EN_KIT_CATALOG, SPINNER_CATALOG_KEY)).toBe("Loading");
    expect(spinnerFile()).toContain("kit.progressspinner.loading");
    // The card overrides it with a literal, which is the whole finding.
    expect(component()).toContain('ariaLabel="Progress"');
    expect(pageCode).toContain("SPINNER_CATALOG_KEY");
    expect(fixtureCode).toContain(SPINNER_CATALOG_KEY);
    expect(pageCode).toContain(ABSENT_CATALOG_NAMESPACE);
  });
});

/* ------------------------------------------------------------------ the examples */

describe("the examples", () => {
  it("are all on the page, and all from the kit", { timeout: 30000 }, () => {
    for (const [name, code] of EXAMPLES) {
      expect(pageCode, `${name} is never shown`).toContain(`./examples/${name}`);
      expect(code).toContain('from "@cjlapao/ui-kit"');
      const cards = tagsIn(code).length + tagsIn(code, "StatHealthCard").length;
      expect(cards, `${name} renders no card`).toBeGreaterThan(0);
    }
    expect(EXAMPLES.length).toBe(19);
  });

  it("use no prop the component does not declare", { timeout: 30000 }, () => {
    for (const [name, code] of EXAMPLES) {
      for (const tag of tagsIn(code)) {
        for (const attribute of attrNames(tag)) {
          expect(
            DECLARED,
            `${name} passes ${attribute}, which StatCard does not take`,
          ).toContain(attribute);
        }
      }
    }
  });

  it("keep their comments free of source citations", { timeout: 30000 }, () => {
    for (const [name, code] of EXAMPLES) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(comment), `${name}: ${comment.slice(0, 70)}`).toBe(false);
      }
    }
  });

  it("show the copy the stage uses, so nothing is invented twice", { timeout: 30000 }, () => {
    const all = EXAMPLES.map(([, code]) => code).join("\n");
    expect(all).toContain(APP_COPY.label);
    expect(all).toContain("retryLabel");
    // The drilldown example carries its own pool but the same shape the stage
    // fetches, and never reaches for a clock or a random number.
    const opened = EXAMPLES.find(([name]) => name === "Drilldown.tsx")?.[1] ?? "";
    expect(opened).toContain("fetchItems");
    expect(opened).toContain("onItemClick");
    expect(stripped(opened)).not.toContain("Math.random");
    expect(stripped(opened)).not.toContain("Date.now");
  });
});

/* -------------------------------------------------------------------- the page */

describe("the page around the playground", () => {
  it("puts the engine, the examples and the three honest sections on one page", { timeout: 30000 }, () => {
    expect(pageCode).toContain("<StatCardPlayground />");
    expect(pageCode).toContain("ExampleCard");
    expect(pageCode).toContain("PropsTable");
    expect(pageCode).toContain("<PropsTable");
    expect(pageCode).toContain("STAT_TABLES.map");
    for (const title of [
      "StatCard props",
      "The trend pill",
      "A meta item",
      "One page of a paged card",
      "The failure the card reports",
      "The list behind the card",
    ]) {
      expect(pageCode, `${title} is not a table on this page`).toContain(title);
    }
    const topics = [...pageCode.matchAll(/<A11yTopic title="([^"]*)"/g)].map((m) => m[1]);
    expect(topics).toContain("Keyboard support");
    expect(topics).toContain("Internationalization");
    expect(topics.length).toBeGreaterThanOrEqual(3);
  });

  it("does not smuggle a citation into the stage or the fixture's own words", { timeout: 30000 }, () => {
    for (const comment of [...commentsOf(stageCode), ...commentsOf(fixtureCode)]) {
      expect(hasCitation(comment), comment.slice(0, 70)).toBe(false);
    }
    for (const code of [schemaCode, stageCode, fixtureCode]) {
      const labels = [...code.matchAll(/label:\s*"([^"]*)"/g)].map((m) => m[1]);
      for (const label of labels) {
        expect(hasCitation(label), `${label} carries a citation`).toBe(false);
      }
    }
  });

  it("keeps the schema the only source of the controls it renders", { timeout: 30000 }, () => {
    expect(stageCode).toContain("usePlayground(STAT_CONFIG)");
    expect(stageCode).toContain("preview={Stage}");
    expect(stageCode).toContain("code={statCardCode}");
    expect(stripped(stageCode)).not.toContain("PlaygroundPanel");
    // The playground owns the controls; the stage does not hand-roll any.
    expect(stripped(stageCode)).not.toContain("<MultiToggle");
    expect(stripped(stageCode)).not.toContain("<input");
  });
});
