/**
 * The Combo page's snippet tests.
 *
 * There is no `Chart.Combo`, so what the Code view prints is a root, whichever cartesian children the
 * chosen recipe mounts, and the axis and feature children that make it readable. These tests read the
 * kit's own source from disk and the playground's printer and hold the page to both: every attribute the
 * Code view prints is one the tag it stands on actually declares, and is not one the kit already applies
 * by default; every list the code declares is the list the stage paints from; the two elements that draw
 * the strip and the ticks are printed whether or not the reader would think of them; every row of the five
 * prop tables is a member of the interface it claims; every quoted line is byte-identical to the file it
 * says it came from; and the six shipped examples are still the six that shipped.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import {
  COMBO_CARD_EXCERPTS,
  COMBO_AXIS_EXCERPTS,
  COMBO_A11Y_EXCERPTS,
  COMBO_BAR_TABLE,
  COMBO_FEATURES_TABLE,
  COMBO_FILENAME,
  COMBO_LINE_TABLE,
  COMBO_ROOT_TABLE,
  COMBO_SCATTER_TABLE,
  COMBO_RECIPE_IDS,
  COMBO_RECIPES,
  CHART_ARIA,
  CHART_TITLE,
  EXTRA_MONTHS,
  KIT_DURATION,
  KIT_TICK_COUNT,
  KNOWN_TONE,
  MONTHS,
  PALETTE_FIRST,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  UNKNOWN_TONE,
  comboRowsOf,
  type ComboRow,
} from "./comboFixture";
import {
  COMBO_CONFIG,
  COMBO_FIELDS,
  COMBO_FIELD_IDS,
  COMBO_GROUPS,
  COMBO_LEVER_IDS,
  comboCode,
  recipeOf,
  replayKeyOf,
  rowsFor,
  sourceIdOf,
} from "./comboPlayground";

// ── Reading the kit ─────────────────────────────────────────────────────────

const HERE = dirname(fileURLToPath(import.meta.url));

const read = (relative: string): string => readFileSync(resolve(HERE, relative), "utf8");

const CHART_ROOT = "../../../../../../react/src/components/chart";

const chartFile = (name: string): string => read(`${CHART_ROOT}/${name}`);

const PROPS_SOURCE = chartFile("react/props.ts");
const BARREL_SOURCE = chartFile("index.ts");
const PAGE_SOURCE = read("./ComboChartPage.tsx");
const STAGE_SOURCE = read("./ComboChartPlayground.tsx");
const FIXTURE_SOURCE = read("./comboFixture.ts");
const PRINTER_SOURCE = read("./comboPlayground.ts");

/** The declared members of one interface, up to the next top-level export. */
const interfaceBlock = (name: string): string => {
  const head = `export interface ${name}`;
  const start = PROPS_SOURCE.indexOf(head);
  if (start < 0) throw new Error(`props.ts declares no interface ${name}`);
  const rest = PROPS_SOURCE.slice(start + head.length);
  const end = rest.search(/\n(?:export|\/\/ ──)/);
  return end < 0 ? rest : rest.slice(0, end);
};

const membersOf = (name: string): Set<string> =>
  new Set([...interfaceBlock(name).matchAll(/^ {2}(\w+)\??[:?(]/gm)].map((found) => found[1] ?? ""));

/** The keys the `Chart` namespace actually hands out. */
const chartTags = (): Set<string> => {
  const start = BARREL_SOURCE.indexOf("export const Chart = {");
  if (start < 0) throw new Error("the chart barrel exports no Chart object");
  const body = BARREL_SOURCE.slice(start, BARREL_SOURCE.indexOf("\n}", start));
  // The barrel writes some entries as `Key: Value,` and the features as bare shorthands.
  return new Set([...body.matchAll(/^\s{2}([A-Za-z][\w]*)[,:]/gm)].map((found) => found[1] ?? ""));
};

// ── Printing ────────────────────────────────────────────────────────────────

type Changes = Record<string, string | number | boolean>;

const defaultState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of COMBO_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return comboCode({ state, data: {}, h: createEmitter(COMBO_CONFIG, state) });
};

const countOf = (text: string, needle: string): number => text.split(needle).length - 1;

/** JSX wraps its prose, so sentences are matched with the whitespace flattened out. */
const flat = (text: string): string => text.replace(/\s+/g, " ");

const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

const fieldOf = (id: string) => {
  const field = COMBO_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const optionsIn = (id: string): string[] => {
  const field = fieldOf(id);
  if (field.kind !== "choice") throw new Error(`"${id}" is not a choice`);
  return field.options.map((option) => option.value);
};

/** Every hint the fixture exports as a one-line string, scraped out of its own source. */
const hintStrings = (): string[] =>
  [...FIXTURE_SOURCE.matchAll(/export const (HINT_[A-Z_]+) =\s*"([^"]+)";/g)].map(
    (found) => found[2] ?? "",
  );

const rowsIn = (code: string, constName: string): string[] => {
  const start = code.indexOf(`const ${constName} = [`);
  if (start < 0) throw new Error(`the code declares no ${constName}`);
  const body = code.slice(start, code.indexOf("\n];", start));
  return [...body.matchAll(/\{\s*category:/g)].map(() => "row");
};

// ── The shape of the snippet ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit, and names no combo", () => {
    const imports = printed()
      .split("\n")
      .filter((line) => line.startsWith("import "));
    expect(imports).toEqual(['import { Chart } from "@cjlapao/ui-kit";']);
    // The name the whole page exists to disprove.
    expect(printed()).not.toContain("Chart.Combo");
    expect(printed({ recipe: "cloud" })).not.toContain("Chart.Combo");
  });

  it("hoists each list once and hands every series its own by name", () => {
    const code = printed();
    expect(countOf(code, "const mainRows = [")).toBe(1);
    expect(countOf(code, "const secondRows = [")).toBe(1);
    expect(countOf(code, "data={mainRows}")).toBe(1);
    expect(countOf(code, "data={secondRows}")).toBe(1);
    // The markers recipe plots by two numbers and declares its own list instead.
    const points = printed({ recipe: "campaigns" });
    expect(points).toContain("const pointRows = [");
    expect(points).toContain("data={pointRows}");
    expect(points).not.toContain("data={mainRows}");
  });

  it("declares no list nothing reads and reads no list it did not declare", () => {
    const listings: Changes[] = [{}, { recipe: "cloud" }, { recipe: "campaigns" }, { recipe: "mixed" }];
    for (const changes of listings) {
      const code = printed(changes);
      const declared = ["mainRows", "secondRows", "pointRows"].filter((name) =>
        code.includes(`const ${name} = [`),
      );
      // Several series may read one list — three columns out of one array is a normal combo — but nobody
      // reads a list that was not written out, and nothing is written out that nobody reads.
      const used = [...new Set([...code.matchAll(/data=\{(\w+)\}/g)].map((found) => found[1] ?? ""))];
      expect(used.sort()).toEqual(declared.sort());
      for (const name of declared) {
        expect(countOf(code, `const ${name} = [`)).toBe(1);
      }
    }
  });

  it("declares as many rows as the stage paints from", () => {
    const state: PlaygroundState = { ...defaultState(), shape: "extended" };
    const code = printed({ shape: "extended" });
    expect(rowsIn(code, "mainRows")).toHaveLength(rowsFor(state, "mainRows").length);
    expect(rowsIn(code, "secondRows")).toHaveLength(rowsFor(state, "secondRows").length);
    // Stretching the second list is what the lever does, and the code shows the months arriving.
    expect(rowsIn(code, "secondRows")).toHaveLength(MONTHS.length + EXTRA_MONTHS.length);
    expect(rowsIn(code, "mainRows")).toHaveLength(MONTHS.length);
    for (const month of EXTRA_MONTHS) expect(code).toContain(`category: "${month}"`);
  });

  it("writes the rows out as rows, with the figures the fixture holds", () => {
    const code = printed();
    const first = comboRowsOf(["revenue"], "full", false)[0] as ComboRow;
    expect(code).toContain(`{ category: "${first.category}", revenue: ${first.revenue} },`);
    expect(code).not.toContain("Math.random");
    expect(code).not.toContain(".map((");
  });

  it("always prints the two elements that draw the strip and the ticks", () => {
    for (const changes of [
      {},
      { recipe: "cloud" },
      { recipe: "campaigns" },
      { renderer: "canvas" },
      { axesEnabled: false },
      { legendOn: false, cardOn: false, hoverOn: false },
    ] as Changes[]) {
      const code = printed(changes);
      expect(countOf(code, "<Chart.XAxis"), `XAxis in ${JSON.stringify(changes)}`).toBe(1);
      expect(countOf(code, "<Chart.YAxis"), `YAxis in ${JSON.stringify(changes)}`).toBeGreaterThanOrEqual(1);
    }
    // And the printer says why both are always written, in the file that writes them; the page says it
    // again where a reader would look for it.
    expect(flat(PRINTER_SOURCE)).toContain(
      "The strip and the ticks come from these two elements and from nowhere else",
    );
    expect(flat(PAGE_SOURCE)).toContain("brings nothing that was not already there");
  });

  it("prints the second value axis only when a series is actually measured against it", () => {
    expect(printed()).not.toContain('axis="right"');
    const onTheRight = printed({ axisSide: "right", rightAxisEl: true });
    expect(onTheRight).toContain('axis="right"');
    expect(onTheRight).toContain('yFieldAxis="right"');
    // A reader can ask for the element with nothing on that side; then it is not worth printing.
    expect(printed({ axisSide: "left", rightAxisEl: true })).not.toContain('axis="right"');
    // And asking for the side without the element still sends the series to that scale.
    const seriesOnly = printed({ axisSide: "right", rightAxisEl: false });
    expect(seriesOnly).toContain('yFieldAxis="right"');
    expect(seriesOnly).not.toContain('axis="right"');
  });

  it("prints the box's own levers and stays quiet about the kit's answers", () => {
    const code = printed();
    expect(code).toContain("height={440}");
    expect(code).toContain(`ariaLabel="${CHART_ARIA}"`);
    expect(code).not.toContain('height="440"');
    expect(code).not.toContain("axes=");
    expect(code).not.toContain("loading");
    expect(code).not.toContain("hoverDim=");
    expect(printed({ hoverDim: "0.15" })).toContain("hoverDim={0.15}");
    expect(printed({ hoverDim: "1" })).not.toContain("hoverDim=");
  });

  it("prints the entrance as the object the kit reads, or as nothing", () => {
    expect(printed()).toContain(`animation={{ duration: ${KIT_DURATION}, easing: "easeOutQuart" }}`);
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ animDuration: 2000 })).toContain("duration: 2000");
    expect(printed({ animDuration: 2000 })).not.toContain('duration: "2000"');
    // A shorter clock is printed even though the kit's own trigger for motion is the rows, not this.
    expect(printed({ animate: false, animDuration: 0 })).toContain("animation={false}");
  });

  it("prints the loader and its kind together, or not at all", () => {
    expect(printed()).not.toContain("loading");
    const loading = printed({ loading: true });
    expect(loading).toContain("\n  loading\n");
    // The kind is the caller's own answer for what a loader looks like, so it stays out until moved.
    expect(loading).not.toContain("loaderType=");
    expect(printed({ loading: true, loaderType: "spinner" })).toContain('loaderType="spinner"');
    expect(printed({ loading: true, loaderType: "progress" })).toContain('loaderType="progress"');
    expect(printed({ loading: false, loaderType: "spinner" })).not.toContain("loaderType=");
  });

  it("prints the title block only when a title is wanted, with the recipe's own words under it", () => {
    const code = printed();
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(code).toContain(`subtitle="${COMBO_RECIPES.revenue?.subtitle ?? ""}"`);
    const off = printed({ titleOn: false });
    expect(off).not.toContain("<Chart.Title");
    expect(off).not.toContain(CHART_TITLE);
    expect(printed({ recipe: "cloud" })).toContain(`subtitle="${COMBO_RECIPES.cloud?.subtitle ?? ""}"`);
  });

  it("prints one tag per series, in the order the recipe writes them", () => {
    for (const id of COMBO_RECIPE_IDS) {
      const recipe = COMBO_RECIPES[id];
      if (!recipe) throw new Error(`no recipe "${id}"`);
      const code = printed({ recipe: id });
      const tags = [...code.matchAll(/<Chart\.(Bar|Line|Scatter)\b/g)].map((found) => found[1]);
      const want = recipe.series.map((spec) =>
        spec.kind === "bar" ? "Bar" : spec.kind === "line" ? "Line" : "Scatter",
      );
      expect(tags.join(","), id).toBe(want.join(","));
      for (const spec of recipe.series) {
        expect(code, `${id} names ${spec.name}`).toContain(`name="${spec.name}"`);
      }
    }
  });

  it("keeps the chips, the card and the pointer element only while they are asked for", () => {
    expect(printed()).toContain("<Chart.Legend");
    expect(printed()).toContain("<Chart.Tooltip");
    expect(printed()).toContain("<Chart.Hover");
    expect(printed({ legendOn: false })).not.toContain("<Chart.Legend");
    expect(printed({ cardOn: false })).not.toContain("<Chart.Tooltip");
    expect(printed({ hoverOn: false })).not.toContain("<Chart.Hover");
    // The card's rows are collected by the card, but the pointer is what lets it be asked.
    expect(printed({ cardOn: false, hoverOn: true })).toContain("<Chart.Hover");
  });

  it("prints the card mode the lever is left on even though the stage will not mount that one", () => {
    expect(printed({ cardMode: "follow" })).toContain('mode="follow"');
    expect(printed({ cardMode: "crosshair" })).toContain('mode="crosshair"');
    // And the stage says out loud why it leaves that mode out rather than pretending to draw it.
    expect(flat(STAGE_SOURCE)).toContain("cannot be mounted at all");
    expect(flat(STAGE_SOURCE)).toContain("the render throws");
  });

  it("prints a colour only when the caller names one, and never the palette's own", () => {
    expect(printed()).not.toContain("color=");
    expect(printed({ seriesColour: "known" })).toContain(`color="${KNOWN_TONE}"`);
    expect(printed({ seriesColour: "unknown" })).toContain(`color="${UNKNOWN_TONE}"`);
    expect(printed({ seriesColour: "palette" })).not.toContain(PALETTE_FIRST);
  });

  it("prints the stack only when there is more than one column to pile", () => {
    expect(printed({ barMode: "stack" })).not.toContain("stackId=");
    const cloud = printed({ recipe: "cloud", barMode: "stack" });
    expect(countOf(cloud, 'stackId="all"')).toBe(3);
    const each = printed({ recipe: "cloud", barMode: "stack", stackSharing: "each" });
    expect(each).not.toContain('stackId="all"');
    expect(each).toContain('stackId="compute"');
    expect(each).toContain('stackId="storage"');
    expect(each).toContain('stackId="network"');
    // The mode the kit reads off the series, not off the chart.
    expect(cloud).toContain('mode="stack"');
  });

  it("prints formatters as functions and never as words", () => {
    expect(printed()).not.toContain("format=");
    expect(printed({ leftFormat: "thousands" })).toContain("format={(t) =>");
    expect(printed({ leftFormat: "oneDecimal" })).toContain("format={(t) => t.toFixed(1)}");
    expect(printed({ cardFormat: "named" })).toContain("itemFormat={(value, name) =>");
    expect(printed({ cardFormat: "rounded" })).toContain("itemFormat={(value) => Math.round");
    expect(printed({ leftFormat: "thousands" })).not.toContain('format="thousands"');
  });

  it("prints the line and marker levers only once they leave the kit's own answer", () => {
    expect(printed()).not.toContain("lineStyle=");
    expect(printed({ lineStyle: "dashed" })).toContain('lineStyle="dashed"');
    expect(printed({ lineStyle: "solid" })).not.toContain("lineStyle=");
    expect(printed({ curve: "smooth" })).toContain('curve="smooth"');
    expect(printed({ showMarkers: true })).toContain("showMarkers");
    expect(printed({ fillOpacity: 0.2 })).toContain("fillOpacity={0.2}");
    // The stroke only has something to decide once the months disagree about who is present.
    expect(printed({ shape: "gap" })).not.toContain("connectNulls=");
    expect(printed({ shape: "gap", connectNulls: "connect" })).toContain('connectNulls="connect"');
    expect(printed({ recipe: "campaigns", bubble: true })).toContain('sizeField="customers"');
    expect(printed({ recipe: "campaigns", scatterShape: "diamond" })).toContain('markerShape="diamond"');
    expect(printed({ recipe: "campaigns", scatterOpacity: 0.5 })).toContain("opacity={0.5}");
  });

  it("prints the labels of the two scales only when somebody wrote them", () => {
    expect(printed()).not.toContain("label=");
    expect(printed({ xLabel: "Month" })).toContain('label="Month"');
    expect(printed({ leftLabel: "Tonnes" })).toContain('label="Tonnes"');
    expect(printed({ axisSide: "right", rightAxisEl: true, rightLabel: "Degrees" })).toContain(
      'label="Degrees"',
    );
    // The tick count the left scale really reads, and only the left scale.
    expect(printed({ leftTickCount: 9 })).toContain("tickCount={9}");
    expect(printed()).not.toContain("tickCount=");
  });

  it("prints every tag as something the kit actually hands out", () => {
    const tags = chartTags();
    const variants: Changes[] = [{}, { recipe: "cloud" }, { recipe: "campaigns" }, { renderer: "canvas" }];
    for (const changes of variants) {
      for (const found of printed(changes).matchAll(/<Chart\.([A-Za-z]+)/g)) {
        const tag = found[1] ?? "";
        expect(tags.has(tag), `Chart.${tag} in ${JSON.stringify(changes)}`).toBe(true);
      }
    }
    expect(tags.has("Svg")).toBe(true);
    expect(tags.has("Canvas")).toBe(true);
    expect(tags.has("Combo")).toBe(false);
  });

  it("prints no attribute the tag underneath it does not declare", () => {
    const interfaces: [string, string][] = [
      ["Chart.Svg", "ChartRootProps"],
      ["Chart.Canvas", "ChartRootProps"],
      ["Chart.Bar", "BarSeriesProps"],
      ["Chart.Line", "LineSeriesProps"],
      ["Chart.Scatter", "ScatterSeriesProps"],
      ["Chart.XAxis", "XAxisProps"],
      ["Chart.YAxis", "YAxisProps"],
      ["Chart.Legend", "LegendProps"],
      ["Chart.Tooltip", "TooltipProps"],
      ["Chart.Hover", "HoverProps"],
      ["Chart.Title", "TitleProps"],
    ];
    const states: Changes[] = [
      {},
      { recipe: "cloud", barMode: "stack", stackSharing: "each" },
      { recipe: "dual", axisSide: "right", rightAxisEl: true, rightLabel: "Degrees" },
      { recipe: "campaigns", bubble: true, scatterShape: "star" },
      { recipe: "target", seriesColour: "known", cardMode: "follow" },
      {
        renderer: "canvas",
        loading: true,
        loaderType: "progress",
        leftFormat: "thousands",
        cardFormat: "named",
        axesEnabled: false,
        titleOn: false,
      },
    ];
    let checked = 0;
    for (const changes of states) {
      const code = printed(changes);
      for (const [tag, interfaceName] of interfaces) {
        const keys = membersOf(interfaceName);
        for (const chunk of code.split(`<${tag}`).slice(1)) {
          const head = chunk.slice(0, chunk.indexOf(">"));
          for (const found of head.matchAll(/\s([A-Za-z][\w]*)=/g)) {
            const name = found[1] ?? "";
            expect(keys, `${interfaceName}.${name} printed in ${JSON.stringify(changes)}`).toContain(name);
            checked += 1;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(40);
  });

  it("keeps every attribute the kit already applies out of the code", () => {
    const base = defaultState();
    for (const field of COMBO_FIELDS) {
      if (field.prop === null || field.prop === undefined) continue;
      if (field.when && !field.when(base)) continue;
      const documented = field.docDefault ?? field.default;
      if (String(field.default) !== String(documented)) continue;
      const name = field.prop;
      const code = printed();
      // A value nobody moved is not a thing to print. One exception is earned: `label` is shared by
      // three fields, so it is checked under the state where only that field could supply it.
      if (name === "label") continue;
      expect(code, `${name} printed at its own default`).not.toContain(`${name}=`);
    }
  });

  it("keeps source scaffolding out of the comments the Code view prints", () => {
    const said = [
      ...printedComments(printed()),
      ...printedComments(printed({ recipe: "cloud", barMode: "stack" })),
      ...printedComments(printed({ renderer: "canvas", loading: true })),
    ];
    expect(said.length).toBeGreaterThan(2);
    for (const line of said) expect(hasCitation(line)).toBe(false);
  });
});

// ── The controls ────────────────────────────────────────────────────────────

describe("the controls", () => {
  it("groups the levers under seven titles a reader can act on", () => {
    expect(COMBO_GROUPS.map((group) => group.id).join(", ")).toBe(
      "series, bars, line, scatter, axes, chrome, chart",
    );
    for (const group of COMBO_GROUPS) expect(group.title.length > 4, group.id).toBe(true);
    const known = COMBO_GROUPS.map((group) => group.id);
    for (const field of COMBO_FIELDS) {
      expect(known, `${field.id} sits nowhere`).toContain(field.group);
    }
    expect(COMBO_GROUPS.filter((group) => group.defaultOpen).length).toBeGreaterThan(0);
  });

  it("keeps every source citation out of everything a reader reads", () => {
    const said: string[] = [];
    for (const group of COMBO_GROUPS) said.push(group.title);
    for (const field of COMBO_FIELDS) {
      said.push(field.label);
      if (field.kind === "text" && field.placeholder !== undefined) said.push(field.placeholder);
      if (field.kind === "choice") {
        for (const option of field.options) said.push(String(option.label ?? option.value ?? ""));
      }
    }
    for (const source of COMBO_CONFIG.data ?? []) {
      said.push(source.label);
      if (source.note !== undefined) said.push(source.note);
    }
    said.push(...hintStrings());
    said.push(...printedComments(printed()));
    said.push(...printedComments(printed({ recipe: "mixed", renderer: "canvas" })));
    said.push(COMBO_FILENAME, CHART_TITLE, CHART_ARIA);
    for (const line of said) expect(hasCitation(line)).toBe(false);
    expect(said.length > 60).toBe(true);
  });

  it("keeps citations out of the tables' prose too", () => {
    const rows = [
      ...COMBO_ROOT_TABLE,
      ...COMBO_BAR_TABLE,
      ...COMBO_LINE_TABLE,
      ...COMBO_SCATTER_TABLE,
      ...COMBO_FEATURES_TABLE,
    ];
    let checked = 0;
    for (const row of rows) {
      if (typeof row.description === "string") {
        expect(hasCitation(row.description)).toBe(false);
        checked += 1;
      }
    }
    expect(checked).toBe(rows.length);
    expect(rows.length).toBeGreaterThan(20);
  });

  it("never answers a question with a list of three in brackets", () => {
    // A reader is handed one control at a time; `(a, b, c)` in a label is a type signature wearing prose.
    const enumerating = /\([^)]*,[^)]*,[^)]*\)/;
    const said: string[] = [];
    for (const field of COMBO_FIELDS) {
      said.push(field.label);
      if (field.kind === "text" && field.placeholder !== undefined) said.push(field.placeholder);
      if (field.kind === "choice") {
        for (const option of field.options) said.push(String(option.label ?? option.value ?? ""));
      }
    }
    for (const line of said) expect(enumerating.test(line), line).toBe(false);
  });

  it("offers choices whose values reach the code, with the shipped one among them", () => {
    const choices = COMBO_FIELDS.filter((field) => field.kind === "choice").map((field) => field.id);
    expect(choices.length).toBeGreaterThan(10);
    for (const id of choices) {
      const values = optionsIn(id);
      expect(values.length > 1, id).toBe(true);
      expect(new Set(values).size, id).toBe(values.length);
      expect(values.includes(String(fieldOf(id).default)), `${id} ships an option it does not offer`).toBe(
        true,
      );
      const field = fieldOf(id);
      if (field.kind === "choice") {
        for (const option of field.options) {
          expect(String(option.label ?? "").length > 3, `${id} has an unlabeled option`).toBe(true);
        }
      }
    }
  });

  it("keeps the numbers numbers, and never asks for one twice", () => {
    const numbers = COMBO_FIELDS.filter((field) => field.kind === "number");
    expect(numbers.length).toBeGreaterThan(5);
    for (const field of numbers) {
      const said = (field as { valueType?: string }).valueType;
      expect(said, `${field.id} is a number that says it is one`).toBeUndefined();
      const value = field.default;
      expect(typeof value, field.id).toBe("number");
      if (field.min !== undefined) expect(value! >= field.min, field.id).toBe(true);
      if (field.max !== undefined) expect(value! <= field.max, field.id).toBe(true);
    }
    // The two choices that hold a number as text say so, because the printer has to write an expression.
    for (const id of ["hoverDim"]) {
      const field = fieldOf(id);
      expect(field.kind, id).toBe("choice");
      expect((field as { valueType?: string }).valueType, id).toBe("number");
      if (field.kind === "choice") {
        for (const option of field.options) {
          expect(Number.isFinite(Number(option.value)), `${id}=${option.value}`).toBe(true);
        }
      }
    }
    // The left scale is asked for the number of ticks the kit lays its own bands out by.
    expect(fieldOf("leftTickCount").default).toBe(KIT_TICK_COUNT);
    expect(new Set(COMBO_FIELD_IDS).size).toBe(COMBO_FIELD_IDS.length);
    expect(COMBO_FIELD_IDS.length).toBe(COMBO_FIELDS.length);
    expect(COMBO_FIELDS.length).toBe(41);
  });

  it("dumps its levers out of the config rather than naming them by hand", () => {
    const derived = COMBO_FIELDS.filter((field) => field.prop === null).map((field) => field.id);
    expect(COMBO_LEVER_IDS.join(", ")).toBe(derived.join(", "));
    expect(COMBO_LEVER_IDS.length).toBe(17);
    for (const id of COMBO_LEVER_IDS) expect(COMBO_FIELD_IDS).toContain(id);
    // A lever is a field the kit has no prop for: the printer is responsible for the whole thing.
    for (const id of COMBO_LEVER_IDS) expect(fieldOf(id).prop).toBeNull();
  });

  it("makes every lever move the printed code", () => {
    const moved: Record<string, Changes> = {
      recipe: { recipe: "dual" },
      shape: { shape: "extended" },
      axisSide: { axisSide: "right" },
      rightAxisEl: { axisSide: "right", rightAxisEl: true },
      stackSharing: { recipe: "cloud", barMode: "stack", stackSharing: "each" },
      seriesColour: { seriesColour: "known" },
      bubble: { recipe: "campaigns", bubble: true },
      leftFormat: { leftFormat: "thousands" },
      legendOn: { legendOn: false },
      cardOn: { cardOn: false },
      cardFormat: { cardFormat: "named" },
      hoverOn: { hoverOn: false },
      renderer: { renderer: "canvas" },
      titleOn: { titleOn: false },
      animate: { animate: false },
      animDuration: { animDuration: 2000 },
      ariaLabel: { ariaLabel: "Revenue against the plan, month by month" },
    };
    const base = printed();
    expect(Object.keys(moved).sort()).toEqual([...COMBO_LEVER_IDS].sort());
    for (const [id, changes] of Object.entries(moved)) {
      expect(printed(changes) !== base, `${id} leaves the code untouched`).toBe(true);
      expect(COMBO_LEVER_IDS.includes(id), `${id} is not a lever`).toBe(true);
    }
  });

  it("holds the prop-carrying fields to one attribute each", () => {
    const carried = COMBO_FIELDS.filter((field) => field.prop !== null);
    for (const field of carried) {
      expect(typeof field.prop).toBe("string");
      expect((field.prop as string).length > 0, field.id).toBe(true);
    }
    expect(carried.length + COMBO_LEVER_IDS.length).toBe(COMBO_FIELDS.length);
    // Nobody wrote a prop the kit never heard of: each field's attribute belongs to the interface of the
    // tag the printer hangs it on. Two fields share the name `mode` and three share `label`, so the answer
    // has to be keyed by the field rather than by the attribute.
    const owners: Record<string, string> = {
      barMode: "BarSeriesProps",
      barOrientation: "BarSeriesProps",
      cornerRadius: "BarSeriesProps",
      segmentGap: "BarSeriesProps",
      lineStyle: "LineSeriesProps",
      lineStrokeWidth: "LineSeriesProps",
      curve: "LineSeriesProps",
      showMarkers: "LineSeriesProps",
      fillOpacity: "LineSeriesProps",
      connectNulls: "LineSeriesProps",
      scatterShape: "ScatterSeriesProps",
      scatterBorder: "ScatterSeriesProps",
      scatterOpacity: "ScatterSeriesProps",
      axesEnabled: "ChartRootProps",
      hoverDim: "ChartRootProps",
      height: "ChartRootProps",
      loading: "ChartRootProps",
      loaderType: "ChartRootProps",
      xLabel: "XAxisProps",
      leftLabel: "YAxisProps",
      leftTickCount: "YAxisProps",
      rightLabel: "YAxisProps",
      legendOrientation: "LegendProps",
      cardMode: "TooltipProps",
    };
    for (const field of carried) {
      const owner = owners[field.id];
      if (!owner) throw new Error(`nobody says which tag carries "${field.prop}"`);
      expect(membersOf(owner), `${owner}.${field.prop}`).toContain(field.prop as string);
    }
  });

  it("reads no state key the config never declared", () => {
    const sources = [PRINTER_SOURCE, STAGE_SOURCE].join("\n");
    const read = [...sources.matchAll(/(?:word|flag|num|text)\(state, "([A-Za-z]+)"/g)]
      .map((found) => found[1] ?? "");
    expect(read.length).toBeGreaterThan(60);
    const invented = [...new Set(read)].filter((id) => !COMBO_FIELD_IDS.includes(id)).join(", ");
    expect(invented).toBe("");
  });

  it("has the stage or its helpers read every lever the reader is handed", () => {
    // The stage goes to the printer's helpers for most of this, so the pair answers for the lever list.
    const sources = `${STAGE_SOURCE}${PRINTER_SOURCE}`;
    const missing = COMBO_LEVER_IDS.filter((id) => !sources.includes(`"${id}"`)).join(", ");
    expect(missing).toBe("");
  });
});

// ── The code and the painting ───────────────────────────────────────────────

describe("the code the Code view prints is the code the stage paints", () => {
  it("hands the reader and the painter the same rows", () => {
    for (const id of COMBO_RECIPE_IDS) {
      const state: PlaygroundState = { ...defaultState(), recipe: id };
      const code = printed({ recipe: id });
      const recipe = recipeOf(state);
      recipe.series.forEach((spec, position) => {
        const rows = rowsFor(state, sourceIdOf(spec));
        const declared = code.slice(code.indexOf(`const ${sourceIdOf(spec)} = [`));
        const body = declared.slice(0, declared.indexOf("\n];"));
        expect(body.includes(`category: "${(rows[0] as ComboRow).category}"`), `${id} row ${position}`).toBe(
          true,
        );
        expect(countOf(body, "{ category:")).toBe(rows.length);
      });
    }
  });

  it("prints the fields the stage switches on and no others", () => {
    const printedNames = [
      ...printed({
        recipe: "cloud",
        barMode: "stack",
        axisSide: "right",
        rightAxisEl: true,
        loading: true,
        cardMode: "follow",
      }).matchAll(/<Chart\.(\w+)/g),
    ].map((found) => found[1] ?? "");
    expect(printedNames.join(", ")).toBe(
      "Svg, Title, Bar, Bar, Bar, Line, XAxis, YAxis, YAxis, Legend, Tooltip, Hover",
    );
  });

  it("moves the replay key with everything that has to be painted again", () => {
    const base = replayKeyOf(defaultState());
    const moves: Changes[] = [
      { recipe: "cloud" },
      { shape: "extended" },
      { axisSide: "right" },
      { rightAxisEl: false },
      { barMode: "stack" },
      { barOrientation: "horizontal" },
      { cornerRadius: 6 },
      { segmentGap: 4 },
      { seriesColour: "known" },
      { lineStyle: "dashed" },
      { lineStrokeWidth: 4 },
      { curve: "smooth" },
      { showMarkers: true },
      { fillOpacity: 0.2 },
      { shape: "gap", connectNulls: "connect" },
      { scatterShape: "square" },
      { scatterBorder: 2 },
      { scatterOpacity: 0.5 },
      { bubble: true },
      { axesEnabled: false },
      { xLabel: "Month" },
      { leftLabel: "Tonnes" },
      { leftTickCount: 9 },
      { leftFormat: "thousands" },
      { legendOrientation: "vertical" },
      { cardMode: "follow" },
      { cardFormat: "rounded" },
      { hoverDim: "0.15" },
      { renderer: "canvas" },
      { height: 520 },
      { loading: true },
      { loaderType: "spinner" },
      { animDuration: 250 },
    ];
    for (const changes of moves) {
      expect(replayKeyOf({ ...defaultState(), ...changes }) !== base, JSON.stringify(changes)).toBe(
        true,
      );
    }
    // What the reader types into a name does not need the whole chart rebuilt to be seen.
    expect(replayKeyOf({ ...defaultState(), ariaLabel: "Something else" })).toBe(base);
    expect(replayKeyOf({ ...defaultState(), legendOn: false })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), titleOn: false })).not.toBe(base);
  });

  it("says the clock it is running on rather than letting the lever go inert", () => {
    // The kit's own trigger is the row signature; a longer entrance only arrives with a new mount.
    expect(replayKeyOf({ ...defaultState(), animDuration: 250 })).not.toBe(
      replayKeyOf(defaultState()),
    );
    expect(flat(STAGE_SOURCE)).toContain("runs on the caller's own");
  });
});

// ── The tables ──────────────────────────────────────────────────────────────

describe("the prop tables", () => {
  const tokens = (row: { name: string }): string[] =>
    row.name
      .split("/")
      .map((token) => token.trim())
      .filter((token) => token.length > 0);

  const checkTable = (
    rows: { name: string; description?: unknown }[],
    owners: string[],
    label: string,
  ): number => {
    const pools = owners.map((owner) => membersOf(owner));
    let checked = 0;
    for (const row of rows) {
      if (row.name.startsWith("Chart.")) continue;
      for (const token of tokens(row)) {
        const hit = pools.some((pool) => pool.has(token));
        expect(hit, `${label}: ${token} is not a prop anybody declares`).toBe(true);
        checked += 1;
      }
    }
    return checked;
  };

  it("lists only props the root really takes", () => {
    expect(checkTable(COMBO_ROOT_TABLE, ["ChartRootProps"], "root") >= 6).toBe(true);
    // The table's own words say what the page says: no combo component is involved.
    const said = flat(COMBO_ROOT_TABLE.map((row) => row.description ?? "").join(" "));
    expect(said).toContain("There is no combo component to reach for");
    // And the one property that is no child's prop is called the box the plot is carved out of.
    expect(said).toContain("The box the plot is carved out of");
  });

  it("lists only props the three cartesian children really take", () => {
    expect(checkTable(COMBO_BAR_TABLE, ["BarSeriesProps"], "bar") >= 6).toBe(true);
    expect(checkTable(COMBO_LINE_TABLE, ["LineSeriesProps"], "line") >= 6).toBe(true);
    expect(checkTable(COMBO_SCATTER_TABLE, ["ScatterSeriesProps"], "scatter") >= 4).toBe(true);
  });

  it("lists only props the axis, chip and card elements really take", () => {
    expect(
      checkTable(
        COMBO_FEATURES_TABLE,
        ["XAxisProps", "YAxisProps", "LegendProps", "TooltipProps", "HoverProps", "TitleProps", "CaptionProps"],
        "features",
      ) >= 12,
    ).toBe(true);
  });

  it("names no combo prop anywhere, because there is no combo to hold one", () => {
    const rows = [
      ...COMBO_ROOT_TABLE,
      ...COMBO_BAR_TABLE,
      ...COMBO_LINE_TABLE,
      ...COMBO_SCATTER_TABLE,
      ...COMBO_FEATURES_TABLE,
    ];
    for (const row of rows) {
      expect(row.name.toLowerCase()).not.toContain("combo");
      for (const token of tokens(row)) expect(token.toLowerCase()).not.toContain("combo");
    }
    // The tables say so where a reader would look for it.
    expect(flat(PAGE_SOURCE)).toContain("no combo component to reach for");
  });

  it("answers the card's three modes with what two of them are and what the third does", () => {
    const row = COMBO_FEATURES_TABLE.find((each) => each.name.startsWith("mode /")) ?? null;
    if (!row) throw new Error("the features table says nothing about the card's modes");
    const said = flat(String(row.description ?? ""));
    expect(said).toContain("shared and crosshair both keep every row");
    expect(said).toContain("throws");
    expect(said).not.toContain("render method");
  });
});

// ── The excerpts ────────────────────────────────────────────────────────────

describe("the excerpts", () => {
  const all = [...COMBO_AXIS_EXCERPTS, ...COMBO_CARD_EXCERPTS, ...COMBO_A11Y_EXCERPTS];

  const fileOf = (filename: string): string =>
    chartFile(filename.replace("react/src/components/chart/", ""));

  it("quotes stretches of the kit from three corners of the tree", () => {
    expect(all.length).toBeGreaterThanOrEqual(7);
    expect(COMBO_AXIS_EXCERPTS.length).toBeGreaterThanOrEqual(2);
    expect(COMBO_CARD_EXCERPTS.length).toBeGreaterThanOrEqual(3);
    expect(COMBO_A11Y_EXCERPTS.length).toBeGreaterThanOrEqual(2);
  });

  it("names a real file and a real stretch for every one", () => {
    for (const excerpt of all) {
      expect(excerpt.from.length > 12).toBe(true);
      expect(excerpt.code.length > 4).toBe(true);
      expect(excerpt.filename.startsWith("react/src/components/chart/")).toBe(true);
      expect(() => fileOf(excerpt.filename)).not.toThrow();
    }
  });

  it("quotes lines that are in the file it says they came from", () => {
    for (const excerpt of all) {
      const available = new Set(
        fileOf(excerpt.filename)
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line !== ""),
      );
      const body = excerpt.code
        .split("\n")
        .map((line) => line.replace(/^\s+/, "").split("…")[0].trim())
        .filter((line) => line !== "");
      expect(body.length > 1).toBe(true);
      for (const line of body) expect(available.has(line)).toBe(true);
    }
  });

  it("puts each excerpt on the page with its own attribution, and only three loops", () => {
    expect(countOf(PAGE_SOURCE, "<A11yCode")).toBe(3);
    for (const list of ["COMBO_AXIS_EXCERPTS", "COMBO_CARD_EXCERPTS", "COMBO_A11Y_EXCERPTS"]) {
      expect(PAGE_SOURCE).toContain(list);
    }
    expect(countOf(PAGE_SOURCE, "{excerpt.code}")).toBe(3);
    expect(countOf(PAGE_SOURCE, "{excerpt.from}")).toBe(3);
  });

  it("quotes the hover the card is built from and the clock the entrance is keyed on", () => {
    const axis = flat(COMBO_AXIS_EXCERPTS.map((each) => each.code).join(" "));
    expect(axis).toContain("every");
    const card = flat(COMBO_CARD_EXCERPTS.map((each) => each.code).join(" "));
    expect(card).toContain("items");
    const a11y = flat(COMBO_A11Y_EXCERPTS.map((each) => each.code).join(" "));
    expect(a11y).toContain("aria-pressed");
    expect(a11y).toContain("hoverDim");
  });
});

// ── The shipped examples stay shipped ───────────────────────────────────────

describe("the shipped examples", () => {
  const CARDS: [string, string][] = [
    ["ComboRevenue", "Revenue vs budget"],
    ["ComboDualAxis", "Dual y-axes"],
    ["ComboOrders", "Orders with 3-month average"],
    ["ComboCloud", "Stacked bars with total line"],
    ["ComboRegression", "Scatter with regression line"],
    ["ComboTargetActual", "Target line with actual markers"],
  ];

  it("keeps all six cards, their titles and their raw sources on the page", () => {
    for (const [file, title] of CARDS) {
      expect(PAGE_SOURCE).toContain(`./examples/${file}.tsx?raw`);
      expect(PAGE_SOURCE).toContain(`title="${title}"`);
    }
    expect(countOf(PAGE_SOURCE, "<ExampleCard")).toBe(6);
    expect(countOf(PAGE_SOURCE, 'filename="Combo')).toBe(6);
  });

  it("keeps the revenue card's dashed target line and its formatter that branches to one answer", () => {
    const source = read("./examples/ComboRevenue.tsx");
    expect(source).toContain('lineStyle="dashed"');
    expect(source).toContain("cornerRadius={3}");
    expect(source).toContain("<Chart.XAxis />");
    expect(source).toContain("<Chart.YAxis tickCount={6} format={k} />");
    // The card's per-item formatter branches on the series name and calls the same formatter on both arms,
    // which is what the page says of it rather than what the branch looks like it does.
    expect(source).toContain('name === "Budget" ? k(v) : k(v)');
  });

  it("keeps the orders example writing no dimming at all, which is what the page says of it", () => {
    const source = read("./examples/ComboOrders.tsx");
    expect(source).not.toContain("hoverDim");
    expect(source).toContain('curve="smooth"');
    expect(source).toContain("fillOpacity={0.16}");
    expect(source).toContain("<Chart.YAxis tickCount={8} format={k} />");
    // And the page calls it out rather than repeating the example's own claim.
    expect(flat(PAGE_SOURCE)).toContain("The orders card says hovering one series dims the other; it does not");
  });

  it("keeps the cloud example adding up its own stack", () => {
    const source = read("./examples/ComboCloud.tsx");
    expect(source).toContain("r.compute + r.storage + r.network");
    expect(source).toContain('mode="stack"');
    expect(source).toContain('stackId="cloud"');
    expect(countOf(source, "<Chart.Bar")).toBe(3);
    expect(source).toContain("<Chart.Line");
  });

  it("keeps the dual-axis example paying for its second scale with a second element", () => {
    const source = read("./examples/ComboDualAxis.tsx");
    expect(countOf(source, "<Chart.YAxis")).toBe(2);
    expect(source).toContain('axis="right"');
    expect(source).toContain("format={(t) => `${t}°C`}");
    expect(source).toContain("format={(t) => `${t} TWh`}");
  });

  it("keeps the regression example free of columns, which is why its numeric axis is harmless", () => {
    const source = read("./examples/ComboRegression.tsx");
    expect(source).not.toContain("<Chart.Bar");
    expect(source).toContain("<Chart.Scatter");
    expect(source).toContain("<Chart.ReferenceLine");
    expect(source).toContain("<Chart.Hover />");
    expect(flat(PAGE_SOURCE)).toContain("it has no columns in it for that to break");
  });

  it("keeps the target example landing its markers on the same months the line is drawn through", () => {
    const source = read("./examples/ComboTargetActual.tsx");
    expect(source).toContain("<Chart.Line");
    expect(source).toContain("<Chart.Scatter");
    expect(source).toContain('<Chart.XAxis label="Month" />');
    expect(source).toContain("<Chart.YAxis label=\"Units\" tickCount={7} />");
  });

  it("keeps every example reading its rows out of the kit's own demo data", () => {
    const sources: [string, string][] = [
      ["ComboRevenue", "comboMonthly"],
      ["ComboDualAxis", "comboDemand"],
      ["ComboOrders", "comboOrdersAvg"],
      ["ComboCloud", "comboCloud"],
      ["ComboRegression", "comboAds"],
      ["ComboTargetActual", "comboTarget"],
    ];
    const data = read("./data.ts");
    for (const [file, table] of sources) {
      const source = read(`./examples/${file}.tsx`);
      expect(source, file).toContain(table);
      expect(data, table).toContain(`export const ${table}`);
    }
  });
});

// ── The page around the playground ──────────────────────────────────────────

describe("the page", () => {
  it("puts the schema's own playground on the page with its file name and its preview", () => {
    expect(STAGE_SOURCE).toContain("code={comboCode}");
    expect(STAGE_SOURCE).toContain("preview={Stage}");
    expect(STAGE_SOURCE).toContain(`filename={COMBO_FILENAME}`);
    expect(STAGE_SOURCE).toContain("usePlayground(COMBO_CONFIG)");
    expect(PAGE_SOURCE).toContain("<ComboChartPlayground");
    expect(COMBO_FILENAME).toBe("ComboChart.tsx");
  });

  it("says out loud that no combo component is involved", () => {
    const said = flat(PAGE_SOURCE);
    expect(said).toContain("There is no combo component to reach for");
    expect(said).toContain("the children never talk to each other");
    expect(PAGE_SOURCE).not.toContain("Chart.Combo");
  });

  it("hands the reader five prop tables, one per tag the code prints", () => {
    expect(countOf(PAGE_SOURCE, "<PropsTable")).toBe(5);
    for (const list of [
      "COMBO_ROOT_TABLE",
      "COMBO_BAR_TABLE",
      "COMBO_LINE_TABLE",
      "COMBO_SCATTER_TABLE",
      "COMBO_FEATURES_TABLE",
    ]) {
      expect(PAGE_SOURCE).toContain(list);
    }
  });

  it("names the one translated word on the page, and the key it sits under", () => {
    // The chart translates nothing; the loader that can be laid over it is the single translated thing.
    expect(PAGE_SOURCE).toContain("{SPINNER_LOADING_KEY}");
    expect(PAGE_SOURCE).toContain("{SPINNER_LOADING_EN}");
    expect(PAGE_SOURCE).toContain("{SPINNER_LOADING_DE}");
    expect(SPINNER_LOADING_KEY).toBe("kit.spinner.loading");
    expect(SPINNER_LOADING_EN.length > 3 && SPINNER_LOADING_DE.length > 3).toBe(true);
    expect(SPINNER_LOADING_EN).not.toBe(SPINNER_LOADING_DE);
    expect(UNKNOWN_TONE).not.toBe(KNOWN_TONE);
  });
});
