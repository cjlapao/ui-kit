/**
 * The Multi Progress Bar page's promises, checked against the files that keep
 * them.
 *
 * This component is not a wrapper, so the test has a different job than the one
 * next door: everything the props table claims must be in `MultiProgressBar.tsx`
 * itself, including the prop that is declared and never read — a table that
 * quietly dropped it would be selling the reader a knob that does nothing. On top
 * of that: the quoted lines are verbatim, the Code view prints the breakdown the
 * reader described rather than an invented one, no key handler exists to put in a
 * keyboard table, and the four English strings are the ones the source still
 * prints.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  APP_COPY,
  CATALOG_EXCERPTS,
  CAP_EXCERPTS,
  CYCLE_EXCERPTS,
  ENGLISH_ONLY,
  FACT_LABELS,
  KIT_COPY,
  LEGEND_EXCERPTS,
  METER_EXCERPTS,
  METER_KEYLESS,
  METER_KEYS,
  METER_TABLES,
  METER_TABLE_TITLES,
  NEVER_TRANSLATED,
  PALETTE_EXCERPTS,
  SERIES_ICONS,
  SERIES_POOL,
  SKELETON_EXCERPTS,
  SLICE_EXCERPTS,
  STATES_EXCERPTS,
  SUMMARY_EXCERPTS,
  TOOLTIP_EXCERPTS,
  UPPER_EXCERPTS,
  SIZE_EXCERPTS,
  captionOf,
  EMPTY_FACTS,
  factRowsOf,
} from "./multiProgressBarFixture";
import {
  FIELDS,
  GROUPS,
  MULTI_PROGRESS_BAR_CONFIG,
  hintFor,
  multiProgressBarCode,
} from "./multiProgressBarPlayground";
import type { PlaygroundState } from "../../shared/playground";

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const meterFile = read("../../../../../../react/src/components/MultiProgressBar.tsx");
const paletteFile = read("../../../../../../common/theme/randomThemeColor.ts");
const pageCode = read("./MultiProgressBarPage.tsx");
const stageCode = read("./MultiProgressBarPlayground.tsx");
const fixtureCode = read("./multiProgressBarFixture.tsx");
const schemaCode = read("./multiProgressBarPlayground.ts");

const EXAMPLES = [
  "Tones",
  "Sizes",
  "Orientation",
  "Icons",
  "States",
  "Series",
  "Meter",
  "LongLegend",
] as const;

const exampleCode = (name: string): string => read(`./examples/${name}.tsx`);

const TABLE_ROWS = METER_TABLES.flat();
const OWN_PROPS = METER_TABLES[0];
const SERIES_PROPS = METER_TABLES[1];

const CATALOGS = [
  ["en", EN_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
] as const;

const catalogValue = (catalog: unknown, dotted: string): unknown => {
  let node: unknown = catalog;
  const parts = dotted.split(".");
  const head = parts[0] === "kit" ? parts : ["kit", ...parts];
  for (const part of head) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return node;
};

const stateWith = (overrides: PlaygroundState): PlaygroundState => ({
  ...(Object.fromEntries(
    MULTI_PROGRESS_BAR_CONFIG.fields
      .filter((field) => !field.when || field.when(overrides))
      .map((field) => [field.id, field.default]),
  ) as PlaygroundState),
  ...overrides,
});

const codeOf = (overrides: PlaygroundState): string => {
  const state = stateWith(overrides);
  return multiProgressBarCode({
    state,
    data: {},
    h: createEmitter(MULTI_PROGRESS_BAR_CONFIG, state),
  });
};

/* ------------------------------------------------- the tables against source */

describe("the props tables are the source file", { timeout: 30000 }, () => {
  it("names only props the component itself declares", () => {
    for (const prop of OWN_PROPS) {
      const key = prop.name.split(" ")[0];
      if (key.length === 0 || key.startsWith("…")) continue;
      const pattern = new RegExp(`\\b${key}\\s*[?:]`);
      expect(pattern.test(meterFile), `MultiProgressBar.tsx has no ${key}`).toBe(true);
    }
    for (const name of [
      "label",
      "secondaryLabel",
      "totalLabel",
      "series",
      "min",
      "max",
      "total",
      "size",
      "barSize",
      "orientation",
      "height",
      "labelPosition",
      "labelOrientation",
      "showLabels",
      "hideLegend",
      "showPercent",
      "ariaLabel",
      "loading",
      "error",
      "emptyMessage",
    ]) {
      expect(
        OWN_PROPS.some((row) => row.name === name),
        `the table forgets ${name}`,
      ).toBe(true);
    }
  });

  it("names only the members a series really has", () => {
    for (const row of SERIES_PROPS) {
      const key = row.name.split(" ")[0];
      if (key.length === 0 || key.startsWith("…")) continue;
      const pattern = new RegExp(`\\b${key}\\s*[?:]`);
      expect(pattern.test(meterFile), `a series has no ${key}`).toBe(true);
    }
    for (const name of ["key", "label", "value", "tone", "color", "displayValue", "icon", "labelClassName"]) {
      expect(SERIES_PROPS.some((row) => row.name === name), `the series table forgets ${name}`).toBe(true);
    }
  });

  it("says out loud that one series member is never read", () => {
    const dead = SERIES_PROPS.find((row) => row.name === "labelClassName");
    expect(dead, "the table dropped the dead prop").toBeDefined();
    expect(dead?.description.toLowerCase()).toContain("never read");
    // Declared on the interface, and nowhere read.
    expect(meterFile).toMatch(/\blabelClassName\s*\??:/);
    expect(meterFile).not.toMatch(/\bs\.labelClassName\b/);
    // The component-level one of the same name does work, and is a different row.
    expect(meterFile).toMatch(/!hasTextColor\(labelClassName\)/);
  });

  it("keeps the deprecated pair apart from the props that replaced them", () => {
    const deprecated = TABLE_ROWS.filter((row) =>
      row.description.toLowerCase().includes("deprecated"),
    );
    expect(deprecated.length).toBeGreaterThanOrEqual(3);
    for (const row of deprecated) {
      expect(row.name).toBeTruthy();
    }
    expect(meterFile).toContain("@deprecated");
    const colors = SERIES_PROPS.find((row) => row.name === "color");
    expect(colors?.description).toContain("safelist");
    expect(colors?.description).toContain("tone");
  });

  it("documents the legend's window and the two words on its control", () => {
    for (const name of ["maxVisibleLabels", "loadMoreLabel", "showLessLabel"]) {
      expect(
        OWN_PROPS.some((row) => row.name === name),
        `the table forgets ${name}`,
      ).toBe(true);
    }
    const window = OWN_PROPS.find((row) => row.name === "maxVisibleLabels");
    const said = (window?.description ?? "").toLowerCase();
    // The two claims a reader cannot get from the type: where the control
    // stands, and what decides the window's height.
    expect(said).toContain("height");
    expect(said).toContain("aria-expanded");
    expect(said).toContain("no wrapper");
    expect(window?.default, "the cap has no default to print").toBeUndefined();
    expect(OWN_PROPS.find((row) => row.name === "loadMoreLabel")?.default).toBe(
      '"Load more"',
    );
    expect(OWN_PROPS.find((row) => row.name === "showLessLabel")?.default).toBe(
      '"Show less"',
    );
  });

  it("prints a default only where the source documents one", () => {
    const tidy = (value: string): string => value.replace(/["'{}\s]/g, "");
    const documented = new Set<string>();
    for (const match of meterFile.matchAll(/@default\s+([^\n]+?)\s*\*?\/?\*?\s*$/gm)) {
      const raw = match[1];
      if (raw) documented.add(tidy(raw));
    }
    expect(documented.size).toBeGreaterThan(5);
    for (const row of TABLE_ROWS) {
      if (!row.default) continue;
      // Either the tag says it, or the source's own fallback chain does — the
      // ceiling has no @default and is settled in code, `max ?? total ?? 100`.
      const key = row.name.split(" ")[0];
      const inCode = new RegExp(`\\b${key}\\b[^;]{0,80}${row.default.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(
        meterFile,
      );
      expect(
        documented.has(tidy(row.default)) || inCode,
        `${row.name} prints a default of ${row.default}, which the source does not document`,
      ).toBe(true);
    }
  });

  it("titles the three tables as the page introduces them", () => {
    expect(METER_TABLE_TITLES).toEqual([
      "MultiProgressBar",
      "A series",
      "What the component takes away",
    ]);
    expect(METER_TABLES).toHaveLength(3);
    const third = METER_TABLES[2];
    expect(third.length).toBeGreaterThan(1);
    expect(third.some((row) => row.name === "color")).toBe(true);
    expect(METER_TABLES[2][1].description).toContain("Only the one name above is removed");
    expect(pageCode).toContain("METER_TABLE_TITLES");
  });
});

/* ------------------------------------------------------------ the excerpts */

describe("the excerpts are verbatim", { timeout: 30000 }, () => {
  const groups: readonly [string, readonly string[], string][] = [
    ["meter", METER_EXCERPTS, meterFile],
    ["summary", SUMMARY_EXCERPTS, meterFile],
    ["slice", SLICE_EXCERPTS, meterFile],
    ["upper", UPPER_EXCERPTS, meterFile],
    ["legend", LEGEND_EXCERPTS, meterFile],
    ["tooltip", TOOLTIP_EXCERPTS, meterFile],
    ["size", SIZE_EXCERPTS, meterFile],
    ["palette", PALETTE_EXCERPTS, meterFile],
    ["states", STATES_EXCERPTS, meterFile],
    ["skeleton", SKELETON_EXCERPTS, meterFile],
    ["catalog", CATALOG_EXCERPTS, meterFile],
    ["cap", CAP_EXCERPTS, meterFile],
    ["cycle", CYCLE_EXCERPTS, paletteFile],
  ];

  for (const [name, excerpts, source] of groups) {
    it(`quotes the ${name} lines as the file has them`, () => {
      for (const line of excerpts) {
        const trimmed = line.trim();
        if (trimmed.length === 0 || trimmed.startsWith("//")) continue;
        expect(source.includes(line), `${name}: ${line} is not in the source`).toBe(true);
      }
    });
  }

  it("credits the palette model to the file that owns it", () => {
    expect(paletteFile).toContain("export const getColorPaletteNames");
    expect(CYCLE_EXCERPTS[0]).toBe("// common/theme/randomThemeColor.ts");
    expect(meterFile).toContain('from "../theme"');
    expect(meterFile).toContain("getColorPaletteNames(series.length)");
  });
});

/* ------------------------------------------------------------ the keyboard */

describe("the keyboard table only lists what answers", { timeout: 30000 }, () => {
  it("says there is exactly one binding, and it is a focus stop", () => {
    expect(METER_KEYS).toHaveLength(1);
    expect(METER_KEYS[0]?.keys).toEqual(["Tab"]);
    expect(METER_KEYLESS.length).toBeGreaterThan(2);
  });

  it("holds to that: the component has no key handling to invent from", () => {
    expect(meterFile).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
    expect(meterFile).not.toMatch(/KeyboardEvent|addEventListener\("key/);
    expect(meterFile).not.toMatch(/"(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Enter|Escape|Home|End)"/);
    expect(meterFile).not.toMatch(/tabIndex/);
    expect(meterFile).not.toMatch(/role="(button|slider|progressbar)"/);
    expect(meterFile).toContain('role="meter"');
  });

  it("says the capped legend is the one thing inside that takes focus", () => {
    // The tables were written before the window existed; they have to name it
    // now, because a button and a scrollable viewport are both tab stops.
    expect(METER_KEYS[0]?.action).toContain("maxVisibleLabels");
    expect(METER_KEYS[0]?.action).toContain("button");
    const arrows = METER_KEYLESS.find((row) => row.keys.includes("ArrowLeft"));
    expect(arrows?.action).toContain("window");
    const activation = METER_KEYLESS.find((row) => row.keys.includes("Enter"));
    expect(activation?.action).toContain("page");
    expect(pageCode).toContain("maxVisibleLabels");
    expect(pageCode).toContain("tab order");
  });

  it("says in prose that the bar cannot be walked slice by slice", () => {
    expect(pageCode).toContain("no key handler");
    expect(pageCode).toContain("cursor-pointer");
    expect(pageCode).toContain("not controls");
  });
});

/* --------------------------------------------------------------- the i18n */

describe("what is translated, which is nothing", { timeout: 30000 }, () => {
  it("asks the dictionary for nothing at all", () => {
    expect(meterFile).not.toMatch(/useKitT|useTranslation|kit-i18n|from "\.\.\/i18n|t\(\s*"kit\./);
    expect(fixtureCode).not.toMatch(/useKitT\(/);
  });

  it("has no namespace in any catalog, under any of the names it has had", () => {
    for (const [name, catalog] of CATALOGS) {
      for (const namespace of NEVER_TRANSLATED) {
        expect(
          catalogValue(catalog, namespace),
          `${namespace} turned up in ${name}`,
        ).toBeUndefined();
      }
    }
    expect(NEVER_TRANSLATED).toContain("kit.multiProgressBar");
    expect(NEVER_TRANSLATED).toContain("kit.meterGroup");
  });

  it("says English about the strings the source still prints in English", () => {
    for (const entry of ENGLISH_ONLY) {
      expect(meterFile).toContain(entry.text);
      expect(entry.owner).toBe("MultiProgressBar.tsx");
    }
    expect(KIT_COPY.fallbackName).toBe("Breakdown");
    expect(KIT_COPY.empty).toBe("No items to display.");
    expect(KIT_COPY.errorTitle).toBe("Something went wrong");
    expect(KIT_COPY.errorBody).toBe("An unexpected error occurred.");
    expect(KIT_COPY.separator).toBe("·");
    expect(KIT_COPY.loadMore).toBe("Load more");
    expect(KIT_COPY.showLess).toBe("Show less");
    // The page tells the reader the two control labels are the page's to change.
    expect(pageCode).toContain("loadMoreLabel");
    expect(pageCode).toContain("showLessLabel");
  });

  it("keeps the application's copy out of the kit's mouth", () => {
    for (const text of Object.values(APP_COPY)) {
      expect(meterFile).not.toContain(text);
      expect(hasCitation(text), text).toBe(false);
    }
    expect(pageCode).toContain("no translation module");
  });

  it("names the punctuation the component writes into the announcement", () => {
    expect(SUMMARY_EXCERPTS.some((line) => line.includes('.join(", ")'))).toBe(true);
    expect(meterFile).toContain("(${s.pct.toFixed(1)}%)");
    expect(meterFile).toContain("({Math.round(pct)}%)");
    expect(pageCode).toContain("(8%)");
  });
});

/* ------------------------------------------------------------- the controls */

describe("the control column is the component", { timeout: 30000 }, () => {
  it("has a group for every field, and no orphan groups", () => {
    const ids = GROUPS.map((group) => group.id);
    for (const field of FIELDS) {
      expect(ids, `${field.id} has nowhere to live`).toContain(field.group);
    }
    for (const group of GROUPS) {
      expect(
        FIELDS.some((field) => field.group === group.id),
        `${group.id} holds nothing`,
      ).toBe(true);
    }
  });

  it("keeps every citation out of the reader-facing column", () => {
    for (const group of GROUPS) expect(hasCitation(group.title), group.title).toBe(false);
    for (const field of FIELDS) {
      expect(hasCitation(field.label), field.label).toBe(false);
      if (field.kind === "choice") {
        for (const option of field.options ?? []) {
          expect(hasCitation(option.label), option.label).toBe(false);
        }
      }
      if ("placeholder" in field && typeof field.placeholder === "string") {
        expect(hasCitation(field.placeholder), field.placeholder).toBe(false);
      }
    }
    for (const source of MULTI_PROGRESS_BAR_CONFIG.data ?? []) {
      expect(hasCitation(source.label), source.label).toBe(false);
      expect(hasCitation(source.note ?? ""), source.note ?? "").toBe(false);
    }
    for (const label of Object.values(FACT_LABELS)) {
      expect(hasCitation(label), label).toBe(false);
    }
    expect(hasCitation(captionOf(EMPTY_FACTS))).toBe(false);
    for (const row of factRowsOf(EMPTY_FACTS)) {
      expect(hasCitation(row.read), row.read).toBe(false);
    }
  });

  it("documents the two defaults the page departs from", () => {
    const ceiling = FIELDS.find((field) => field.id === "max");
    expect(ceiling?.default).toBe(20);
    expect(ceiling?.docDefault).toBe(100);
    const length = FIELDS.find((field) => field.id === "trackLength");
    expect(length?.docDefault).toBe("200px");
    expect(length?.when).toBeDefined();
    const total = FIELDS.find((field) => field.id === "total");
    expect(total?.alwaysEmit).toBe(true);
  });

  it("leaves the levers that only shape the data out of the props", () => {
    for (const id of ["seriesCount", "toning", "icons", "displayValues", "zeroLast", "negativeFirst", "overflow", "upperVia", "customFallback"]) {
      const field = FIELDS.find((each) => each.id === id);
      expect(field, `no ${id} field`).toBeDefined();
      expect(field?.prop, `${id} must never reach the component`).toBeNull();
    }
  });

  it("names props that exist for everything it prints as one", () => {
    const printed = FIELDS.map((field) => (typeof field.prop === "string" ? field.prop : null)).filter(
      (name): name is string => name !== null && name !== "id" && name !== "className",
    );
    for (const name of printed) {
      const pattern = new RegExp(`\\b${name}\\s*[?:]`);
      expect(pattern.test(meterFile), `the column prints ${name}, which does not exist`).toBe(true);
    }
    expect(meterFile).toContain("{...rest}");
  });
});

/* ---------------------------------------------------------------- the code */

describe("the Code view prints what the state says", { timeout: 30000 }, () => {
  it("hoists the breakdown and hands it over by name", () => {
    const code = codeOf({});
    expect(code).toContain("import { MultiProgressBar }");
    expect(code).toContain("const SERIES = [");
    expect(code).toContain('label: "Running"');
    expect(code).toContain("value: 12");
    expect(code).toContain("series={SERIES}");
    expect(code).toContain("<MultiProgressBar");
    expect(code).toContain('label="Capsules"');
    expect(code).toContain('secondaryLabel="across 3 regions"');
    expect(code).toContain('totalLabel="20 total"');
    expect(code).toContain("max={20}");
    expect(schemaCode).toContain('h.decl("series")');
  });

  it("keeps what the component does not take out of the snippet", () => {
    const code = codeOf({});
    expect(code).not.toContain("total={");
    expect(code).not.toContain("height=");
    expect(code).not.toContain("barSize=");
    expect(code).not.toContain("loading");
    expect(code).not.toContain("error=");
    expect(code).not.toContain("showPercent");
    expect(code).not.toContain("hideLegend");
    expect(code).not.toContain("showLabels");
    expect(code).not.toContain("id=");
    expect(code).not.toContain("className=");
  });

  it("takes the ceiling under its older name when that is how it is passed", () => {
    expect(codeOf({ upperVia: "total" })).toContain("total={20}");
    expect(codeOf({ upperVia: "total" })).not.toContain("max={");
    expect(codeOf({ upperVia: "neither" })).not.toContain("total={");
    expect(codeOf({ upperVia: "neither" })).not.toContain("max={");
  });

  it("prints the shape of the breakdown the reader asked for", () => {
    expect(codeOf({ seriesCount: "2" })).not.toContain('"Failed"');
    expect(codeOf({ toning: "named" })).toContain('tone: "emerald"');
    expect(codeOf({ toning: "raw" })).toContain('color: "bg-rose-500"');
    expect(codeOf({ icons: true })).toContain(`icon: "${SERIES_ICONS[0]}"`);
    expect(codeOf({ displayValues: true })).toContain('displayValue: "12 of 20"');
    expect(codeOf({ zeroLast: true })).toContain("value: 0");
    expect(codeOf({ negativeFirst: true })).toContain("value: -3");
    expect(codeOf({ overflow: true })).toContain("value: 36");
  });

  it("prints the blocks the state puts in place of the bar", () => {
    expect(codeOf({ dataState: "loading" })).toContain("loading");
    expect(codeOf({ dataState: "error" })).toContain('error="Could not reach the registry"');
    expect(codeOf({ dataState: "empty", emptyMessage: "Nothing queued" })).toContain(
      'emptyMessage="Nothing queued"',
    );
    expect(codeOf({ dataState: "loading", customFallback: true })).toContain("loadingState={");
    expect(codeOf({ dataState: "error", customFallback: true })).toContain("errorState={");
    expect(codeOf({ dataState: "empty", customFallback: true })).toContain("emptyState={");
    expect(codeOf({ customFallback: true })).not.toContain("State={");
    expect(codeOf({})).not.toContain("emptyMessage=");
  });

  it("prints the geometry only when it differs from the tokens", () => {
    expect(codeOf({ thickness: "14" })).toContain("barSize={14}");
    expect(codeOf({ orientation: "vertical" })).toContain('orientation="vertical"');
    expect(codeOf({ orientation: "vertical", trackLength: "320px" })).toContain('height="320px"');
    expect(codeOf({ orientation: "horizontal", trackLength: "320px" })).not.toContain("height=");
    expect(codeOf({ size: "lg" })).toContain('size="lg"');
  });

  it("prints the legend switches as the component reads them", () => {
    expect(codeOf({ showLabels: false })).toContain("showLabels={false}");
    expect(codeOf({ hideLegend: true })).toContain("hideLegend");
    expect(codeOf({ showPercent: true })).toContain("showPercent");
    expect(codeOf({ labelPosition: "start" })).toContain('labelPosition="start"');
    expect(codeOf({ labelOrientation: "vertical" })).toContain('labelOrientation="vertical"');
  });

  it("prints the legend window only once the reader opens one", () => {
    // Zero rows open is not a window, and the snippet says so by saying nothing.
    expect(codeOf({})).not.toContain("maxVisibleLabels");
    expect(codeOf({ maxVisibleLabels: 3 })).toContain("maxVisibleLabels={3}");
    expect(codeOf({ maxVisibleLabels: 0 })).not.toContain("maxVisibleLabels");
    expect(codeOf({ loadMoreLabel: "Read on" })).toContain('loadMoreLabel="Read on"');
    expect(codeOf({ showLessLabel: "Fold it back" })).toContain(
      'showLessLabel="Fold it back"',
    );
    expect(codeOf({ loadMoreLabel: "" })).not.toContain("loadMoreLabel");
  });

  it("prints the attributes the page adds to the meter", () => {
    expect(codeOf({ ariaLabel: "Capsule usage" })).toContain('ariaLabel="Capsule usage"');
    expect(codeOf({ meterId: "capsule-meter" })).toContain('id="capsule-meter"');
    expect(codeOf({ wrapperClassName: "mt-6" })).toContain('className="mt-6"');
  });

  it("keeps line numbers out of the snippet, and the note in it where it belongs", () => {
    const code = codeOf({ dataState: "error", customFallback: true });
    expect(hasCitation(code)).toBe(false);
    const note = MULTI_PROGRESS_BAR_CONFIG.data?.[0]?.note ?? "";
    expect(code).toContain(note.split(";")[0]);
  });
});

/* --------------------------------------------------------------- the hints */

describe("the line under the controls", { timeout: 30000 }, () => {
  const cases: readonly [PlaygroundState, string][] = [
    [{ dataState: "empty" }, "empty block"],
    [{ dataState: "loading" }, "skeleton"],
    [{ dataState: "error" }, "error block"],
    [{ negativeFirst: true }, "under the floor"],
    [{ zeroLast: true }, "legend row"],
    [{ overflow: true }, "scaled down together"],
    [{ toning: "raw" }, "raw class"],
    [{ upperVia: "total" }, "older name"],
    [{ orientation: "vertical" }, "height"],
    [{ customFallback: true }, "page's own block"],
  ];

  for (const [overrides, subject] of cases) {
    it(`says something true about ${subject}`, () => {
      const text = hintFor(stateWith(overrides));
      expect(text.toLowerCase()).toContain(subject.toLowerCase());
      expect(hasCitation(text)).toBe(false);
      expect(text.length).toBeGreaterThan(40);
    });
  }

  it("points the reader at the hover, and at why the sentence exists", () => {
    const text = hintFor(stateWith({}));
    expect(text).toContain("Hover");
    expect(text).toContain("tooltip");
    expect(pageCode).toContain("the numbers are reachable without a pointer");
  });
});

/* ----------------------------------------------------------- the stage frame */

describe("the stage keeps the frame the page had", { timeout: 30000 }, () => {
  it("renders the component exactly once, from the derived props", () => {
    expect(stageCode.match(/<MultiProgressBar\b/g)).toHaveLength(1);
    expect(stageCode).toContain("multiProgressBarPropsOf(state)");
    expect(stageCode).toContain("meterFactsOf(rootRef.current)");
    expect(stageCode).toContain("factRowsOf(facts)");
    expect(stageCode).toContain("captionOf(facts)");
    expect(stageCode).toContain("max-w-lg");
    expect(stageCode).toContain("APP_COPY.tooltipHint");
    expect(stageCode).not.toContain("PlaygroundPanel");
    expect(stageCode).not.toContain("ControlAccordion");
  });

  it("draws the frame copy out of the fixture, not out of the kit", () => {
    for (const text of Object.values(APP_COPY)) {
      expect(fixtureCode).toContain(text);
    }
    expect(pageCode).toContain("MultiProgressBarPlayground");
    for (const name of EXAMPLES) {
      expect(pageCode).toContain(`examples/${name}`);
      const code = exampleCode(name);
      expect(code).toContain("MultiProgressBar");
      for (const line of code.split("\n")) {
        if (!line.includes("//") && !line.includes("/*") && !line.includes("*")) continue;
        expect(hasCitation(line), `${name}: ${line}`).toBe(false);
      }
    }
  });

  it("still tells the reader where the numbers live, in the honest words", () => {
    expect(pageCode).toContain("absorbed MeterGroup");
    expect(pageCode).toContain("KIT_COPY.fallbackName");
    expect(pageCode).toContain("aria-valuetext");
    expect(pageCode).toContain("document.body");
    expect(pageCode).toContain("motion-reduce:animate-none");
    expect(SERIES_POOL.length).toBe(5);
    expect(SERIES_POOL.filter((seed) => seed.value === 0)).toHaveLength(0);
  });
});
