/**
 * The synced-charts page's snippet tests. These read the kit's own source from
 * disk and the playground's printer, and hold the page to both: every attribute
 * the Code view prints is one the kit declares on the element it is printed on
 * and does not already apply by default; every row of the four prop tables is a
 * member of the interface it claims; every quoted line is byte-identical to the
 * file it says it came from; the three rows of the keyboard table are the three
 * the chart can actually answer, because the chart tree has no key handling at
 * all; and the strings the kit writes itself are English with no dictionary
 * behind them.
 *
 * What is specific to this page is the direction of the claims. A synced page
 * invites a writer to say that charts "share" a cursor, a tooltip, a scale and a
 * clock. They share exactly one thing, a category name, so the tests below check
 * for the absences as well as the presences: the page never says the group
 * renders children verbatim, never says a non-cartesian member keeps a local
 * hover, and never lets a card's anchor be described as a position the pointer
 * chose.
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  A_NAME_DEFAULT,
  HINT_DOMAIN,
  ARIA_PROP,
  B_NAME_DEFAULT,
  C_NAME,
  KIT_ARIA_FALLBACK,
  KIT_EMPTY_WORDS,
  KIT_ENGLISH_MONTH,
  KIT_ENGLISH_WEEKDAY,
  SOLAR_CELLS,
  SYNCED_FEATURE_TABLE,
  SYNCED_FILENAME,
  SYNCED_GROUP_EXCERPTS,
  SYNCED_GROUP_TABLE,
  SYNCED_KEYBOARD,
  SYNCED_POINTER_EXCERPTS,
  SYNCED_RECEIVE_EXCERPTS,
  SYNCED_ROOT_TABLE,
  SYNCED_SERIES_TABLE,
  SYNCED_TRANSLATED_BY_CALLER,
  MONTH_LABELS,
  MONTHLY_ROWS,
  ariaLabelFor,
} from "./syncedFixture";
import {
  SYNCED_CONFIG,
  SYNCED_FIELDS,
  SYNCED_FIELD_IDS,
  SYNCED_GROUPS,
  SYNCED_LEVER_IDS,
  syncedCode,
  replayKeyOf,
  rowsAOf,
  rowsBOf,
} from "./syncedPlayground";

// ── Files on disk ────────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const CHART_DIR = "../../../../../../react/src/components/chart";
const chartFile = (name: string): string => read(`${CHART_DIR}/${name}`);

const propsSource = chartFile("react/props.ts");
const groupSource = chartFile("react/ChartGroup.tsx");
const rootSource = chartFile("react/ChartRoot.tsx");
const tooltipSource = chartFile("react/features/Tooltip.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const legendSource = chartFile("react/features/Legend.tsx");
const utilsSource = chartFile("react/series-utils.ts");
const scalesSource = chartFile("engine/scales.ts");
const themeSource = chartFile("engine/theme.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./SyncedChartPage.tsx");
const stageSource = read("./SyncedChartPlayground.tsx");
const fixtureSource = read("./syncedFixture.ts");
const climateSource = read("./examples/SyncedClimate.tsx");
const scalesExampleSource = read("./examples/SyncedScales.tsx");

/** Every non-test file under the chart directory, with its text. */
const chartTree = (): { path: string; text: string }[] => {
  const root = fileURLToPath(new URL(CHART_DIR, import.meta.url));
  const walk = (directory: string): string[] => {
    const out: string[] = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = `${directory}/${entry.name}`;
      if (entry.isDirectory()) out.push(...walk(full));
      else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) out.push(full);
    }
    return out;
  };
  return walk(root).map((file) => ({ path: file, text: readFileSync(file, "utf8") }));
};

/** The declared members of one interface in one file, up to its section rule. */
const interfaceBlockIn = (source: string, name: string): string => {
  const start = source.indexOf(`export interface ${name}`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const rest = source.slice(start + `export interface ${name}`.length);
  const end = rest.search(/\n(?:export|\/\/ ──)/);
  return end < 0 ? rest : rest.slice(0, end);
};

const interfaceBlock = (name: string): string => interfaceBlockIn(propsSource, name);

const membersOf = (name: string): Set<string> => membersIn(interfaceBlock(name));

const membersIn = (block: string): Set<string> =>
  new Set([...block.matchAll(/^ {2}(\w+)\??[:?(]/gm)].map((match) => match[1]));

// ── Printing ─────────────────────────────────────────────────────────────────

type Changes = Record<string, string | number | boolean>;

const defaultState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of SYNCED_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return syncedCode({ state, data: {}, h: createEmitter(SYNCED_CONFIG, state) });
};

const countOf = (text: string, needle: string): number => text.split(needle).length - 1;

const flat = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The printed declaration of one named const, up to its closing bracket. */
const blockOf = (code: string, name: string): string => {
  const start = code.indexOf(`const ${name} = [`);
  if (start < 0) throw new Error(`nothing printed for ${name}`);
  const end = code.indexOf("];", start);
  return code.slice(start, end);
};

const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

/** The attribute names printed on one element, spread or on a single line. */
const attributesOf = (code: string, tag: string): string[] => {
  const lines = code.split("\n");
  const start = lines.findIndex((each) => each.includes(`<${tag}`));
  if (start < 0) throw new Error(`nothing printed for <${tag}>`);
  const collected: string[] = [];
  for (let index = start; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (index > start && /^(<|\/\/>|>$)/.test(line)) break;
    for (const match of line.matchAll(/(?:^|\s)([A-Za-z][\w-]*)=/g)) collected.push(match[1]);
    if (line.includes("/>") || line.endsWith(">")) break;
  }
  if (lines[start].trim().endsWith("/>") || lines[start].includes(`/ ${">"}`)) return collected;
  return collected;
};

/** The parts of a field only one kind of control carries. */
const optionsOf = (field: PlaygroundField): PlaygroundOption[] =>
  field.kind === "choice" ? field.options : [];

const controlOf = (field: PlaygroundField): string =>
  field.kind === "choice" ? field.control ?? "auto" : "none";

const placeholderOf = (field: PlaygroundField): string | undefined =>
  field.kind === "text" ? field.placeholder : undefined;

/** Prop descriptions are React nodes; the guards read them as text. */
const prose = (node: unknown): string => String(node);

const fieldOf = (id: string) => {
  const found = SYNCED_FIELDS.find((entry) => entry.id === id);
  if (!found) throw new Error(`no field "${id}"`);
  return found;
};

/** What a field has to be given before its change can show up in the source. */
const PREREQUISITES: Record<string, Changes> = {
  seriesC: { thirdOn: true },
  thirdSync: { thirdOn: true },
  thirdHover: { thirdOn: true },
};

const nextValueOf = (id: string): string | number | boolean => {
  const field = fieldOf(id);
  if (field.kind === "choice") {
    const options = field.options ?? [];
    const other = options.find((option) => option.value !== String(field.default));
    if (!other) throw new Error(`"${id}" offers nothing but its default`);
    return other.value;
  }
  if (field.kind === "toggle") return field.default !== true;
  if (field.kind === "number") {
    const base = typeof field.default === "number" ? field.default : 0;
    const step = field.step ?? 1;
    const moved = base + step;
    return field.max !== undefined && moved > field.max ? base - step : moved;
  }
  return `${String(field.default ?? "")} again`;
};

// ── The controls ─────────────────────────────────────────────────────────────

describe("the controls say what they do, with no line numbers in the way", () => {
  it("declares five groups, each with a title a reader could use", () => {
    expect(SYNCED_GROUPS.length).toBe(5);
    for (const group of SYNCED_GROUPS) {
      expect(group.title.trim().length).toBeGreaterThanOrEqual(5);
      expect(hasCitation(group.title)).toBe(false);
    }
  });

  it("puts every field in a group the config declares", () => {
    const declared = new Set(SYNCED_GROUPS.map((group) => group.id));
    for (const field of SYNCED_FIELDS) {
      expect(declared.has(field.group)).toBe(true);
    }
  });

  it("gives every field an id, a label and a kind", () => {
    for (const field of SYNCED_FIELDS) {
      expect(field.id.length).toBeGreaterThan(1);
      expect(field.label.trim().length).toBeGreaterThan(3);
      expect(["text", "number", "choice", "toggle", "custom"]).toContain(field.kind);
    }
  });

  it("never puts a citation in a control's own words", () => {
    for (const field of SYNCED_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
      const placeholder = placeholderOf(field);
      if (placeholder !== undefined) expect(hasCitation(placeholder)).toBe(false);
      for (const option of optionsOf(field)) expect(hasCitation(option.label)).toBe(false);
    }
  });

  it("never puts a citation in the notes the printed source carries", () => {
    const code = printed({ thirdOn: true, seriesB: "heatmap", motion: "slow" });
    for (const comment of printedComments(code)) expect(hasCitation(comment)).toBe(false);
  });

  it("never puts a citation in the fixture's reader-facing strings", () => {
    const said = [
      HINT_DOMAIN,
      ariaLabelFor(A_NAME_DEFAULT),
      C_NAME,
      SYNCED_TRANSLATED_BY_CALLER,
      ariaLabelFor(B_NAME_DEFAULT),
      ...SYNCED_KEYBOARD.map((binding) => prose(binding.action)),
    ];
    for (const line of said) expect(hasCitation(line)).toBe(false);
  });

  it("keeps the segmented controls short enough to stay segmented", () => {
    for (const field of SYNCED_FIELDS) {
      if (controlOf(field) === "segments") {
        expect(optionsOf(field).length).toBeLessThanOrEqual(4);
      }
    }
  });

  it("sends the five-way choices to a dropdown instead", () => {
    for (const id of ["seriesB", "seriesC"]) {
      const field = fieldOf(id);
      expect(optionsOf(field).length).toBeGreaterThan(4);
      expect(controlOf(field)).toBe("select");
    }
  });

  it("declares a default for every field, and a documented one it can differ from", () => {
    for (const field of SYNCED_FIELDS) {
      expect(field.default).toBeDefined();
      expect(field.docDefault).toBeDefined();
    }
  });

  it("does not print what the kit already applies by default", () => {
    expect(fieldOf("cardMode").docDefault).toBe("shared");
    expect(fieldOf("groupOn").docDefault).toBe(true);
    expect(fieldOf("syncA").docDefault).toBe(true);
    expect(fieldOf("syncB").docDefault).toBe(true);
    expect(fieldOf("thirdSync").docDefault).toBe(true);
  });

  it("names the real prop for everything the kit can be told", () => {
    // The four scale levers are deliberately prop-less: the kit's y-axis takes
    // one `domain`, which the printer writes by hand only once a lever has
    // been moved off what the kit arrives at for itself.
    for (const id of ["minA", "maxA", "minB", "maxB"]) expect(fieldOf(id).prop).toBeNull();
    expect(fieldOf("heightA").prop).toBe("height");
    expect(fieldOf("heightB").prop).toBe("height");
    expect(fieldOf("nameA").prop).toBe("name");
    expect(fieldOf("nameB").prop).toBe("name");
    expect(fieldOf("cardMode").prop).toBe("mode");
    expect(fieldOf("loadingB").prop).toBe("loading");
  });

  it("keeps the structural levers prop-less rather than inventing a prop", () => {
    for (const id of [
      "seriesA",
      "seriesB",
      "seriesC",
      "categories",
      "coverage",
      "mismatch",
      "groupOn",
      "syncA",
      "syncB",
      "thirdOn",
      "thirdSync",
      "hoverA",
      "hoverB",
      "cardA",
      "cardB",
      "rendererA",
      "rendererB",
      "motion",
    ]) {
      expect(fieldOf(id).prop).toBeNull();
    }
  });

  it("hides the levers a chart of that shape cannot use", () => {
    const coverage = fieldOf("coverage");
    expect(coverage.when?.({ ...defaultState(), seriesB: "pie" })).toBe(false);
    expect(coverage.when?.({ ...defaultState(), seriesB: "bar" })).toBe(true);
    const maxB = fieldOf("maxB");
    expect(maxB.when?.({ ...defaultState(), seriesB: "heatmap" })).toBe(false);
    const seriesC = fieldOf("seriesC");
    expect(seriesC.when?.(defaultState())).toBe(false);
    expect(seriesC.when?.({ ...defaultState(), thirdOn: true })).toBe(true);
  });

  it("offers the four coverages that the join behaves differently under", () => {
    expect(optionsOf(fieldOf("coverage")).map((option) => option.value)).toEqual([
      "same",
      "gaps",
      "short",
      "empty",
    ]);
  });

  it("counts the levers by dumping them rather than by listing them", () => {
    expect(SYNCED_LEVER_IDS).toEqual(SYNCED_FIELD_IDS);
    expect(SYNCED_LEVER_IDS.length).toBe(SYNCED_FIELDS.length);
  });
});

// ── The printed source ───────────────────────────────────────────────────────

describe("the code view prints what the stage mounts", () => {
  it("prints one component's worth of imports and a demo body", () => {
    const code = printed();
    expect(code).toContain("@cjlapao/ui-kit");
    expect(code).toContain("function Demo()");
    expect(code).toContain("return (");
  });

  it("wraps the pair in a group while the group is on", () => {
    const code = printed();
    expect(code).toContain("<Chart.Group>");
    expect(code).toContain("</Chart.Group>");
    expect(countOf(code, "<Chart.Group>")).toBe(1);
  });

  it("leaves the group out entirely once the lever is off", () => {
    const code = printed({ groupOn: false });
    expect(code).not.toContain("Chart.Group");
    expect(code).toContain("<Chart.Svg");
  });

  it("prints the join prop on a member that joins and not on one that does not", () => {
    expect(countOf(printed(), "\n          sync\n")).toBe(2);
    expect(countOf(printed({ syncA: false }), "\n          sync\n")).toBe(1);
    expect(countOf(printed({ syncA: false, syncB: false }), "\n          sync\n")).toBe(0);
  });

  it("prints two pictures by default and a canvas where it is asked for", () => {
    expect(countOf(printed(), "<Chart.Svg")).toBe(2);
    expect(printed({ rendererB: "canvas" })).toContain("<Chart.Canvas");
    expect(countOf(printed({ rendererB: "canvas" }), "<Chart.Svg")).toBe(1);
  });

  it("prints each member's own height", () => {
    const code = printed({ heightB: 320 });
    expect(code).toContain("height={250}");
    expect(code).toContain("height={320}");
  });

  it("prints the name the member is announced under, spelled the way the kit reads it", () => {
    const code = printed();
    expect(code).toContain(`${ARIA_PROP}="${ariaLabelFor(A_NAME_DEFAULT)}"`);
    expect(code).not.toContain("aria-label=");
  });

  it("prints a card only where one is mounted, and the mode only when it is not the default", () => {
    expect(countOf(printed(), "<Chart.Tooltip />")).toBe(2);
    expect(printed({ cardMode: "follow" })).toContain('<Chart.Tooltip mode="follow" />');
    expect(printed({ cardMode: "crosshair" })).toContain('<Chart.Tooltip mode="crosshair" />');
    expect(countOf(printed({ cardA: false }), "<Chart.Tooltip")).toBe(1);
  });

  it("prints the pointer child only where the chart is allowed to ask", () => {
    expect(countOf(printed(), "<Chart.Hover />")).toBe(2);
    expect(countOf(printed({ hoverA: false }), "<Chart.Hover />")).toBe(1);
    expect(countOf(printed({ hoverA: false, hoverB: false }), "<Chart.Hover />")).toBe(0);
  });

  it("prints the legend the stage mounts on every member", () => {
    expect(countOf(printed(), '<Chart.Legend position="top" />')).toBe(2);
    expect(countOf(printed({ thirdOn: true }), '<Chart.Legend position="top" />')).toBe(3);
  });

  it("prints the loader on the covered member only", () => {
    const bareLoading = (code: string): string[] =>
      code
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line === "loading");
    expect(bareLoading(printed())).toEqual([]);
    expect(bareLoading(printed({ loadingB: true }))).toEqual(["loading"]);
    expect(bareLoading(printed({ loadingB: true, thirdOn: true }))).toEqual(["loading"]);
  });

  it("prints no animation prop for the kit's own entrance", () => {
    expect(printed({ motion: "kit" })).not.toContain("animation");
  });

  it("prints animation false, a quarter second, and twice the kit's duration", () => {
    expect(printed({ motion: "none" })).toContain("animation={false}");
    expect(printed({ motion: "quick" })).toContain("animation={{ duration: 250 }}");
    expect(printed({ motion: "slow" })).toContain("animation={{ duration: 2000 }}");
  });

  it("prints the series element the chart actually is", () => {
    expect(printed()).toContain("<Chart.Line");
    expect(printed()).toContain("<Chart.Bar");
    expect(printed({ seriesA: "bar", seriesB: "line" })).toContain("<Chart.Bar");
    expect(printed({ seriesB: "radar" })).toContain("<Chart.Radar");
    expect(printed({ seriesB: "heatmap" })).toContain("<Chart.Heatmap");
    expect(printed({ seriesB: "pie" })).toContain("<Chart.Pie");
  });

  it("names fields the rows this stage paints actually carry", () => {
    const rowKeys = Object.keys(MONTHLY_ROWS[0]);
    for (const code of [printed(), printed({ seriesB: "pie", seriesC: "radar", thirdOn: true })]) {
      for (const match of code.matchAll(/(?:categoryXField|categoryField|axisField|valueField|valueYField)="([^"]+)"/g)) {
        expect(rowKeys).toContain(match[1]);
      }
    }
  });

  it("prints the fields a pie reads, not the ones a cartesian series reads", () => {
    const code = printed({ seriesB: "pie" });
    expect(code).toContain('categoryField="label"');
    expect(code).toContain('valueField="rain"');
    expect(countOf(code, "valueYField")).toBe(1);
  });

  it("prints the axis field a radar reads", () => {
    expect(printed({ seriesB: "radar" })).toContain('axisField="label"');
  });

  it("prints the heatmap's own three fields and its cells", () => {
    const code = printed({ seriesB: "heatmap" });
    expect(code).toContain('categoryYField="month"');
    expect(code).toContain('categoryXField="hour"');
    expect(code).toContain('valueField="value"');
    expect(code).toContain(SOLAR_CELLS[0].month);
    expect(code).toContain(SOLAR_CELLS[0].hour);
  });

  it("prints the smooth curve a line is drawn with and no curve on columns", () => {
    expect(printed()).toContain('curve="smooth"');
    expect(printed({ seriesA: "bar" })).not.toContain('curve="smooth"');
  });

  it("prints the rows it paints with, figures and all", () => {
    const code = printed();
    expect(code).toContain("const rows =");
    expect(code).toContain("const secondRows =");
    expect(code).toContain(`label: "${MONTH_LABELS[0]}"`);
    expect(code).toContain(`temp: ${MONTHLY_ROWS[0].temp}`);
    expect(code).toContain(`rain: ${MONTHLY_ROWS[11].rain}`);
    expect(code).toContain(`wind: ${MONTHLY_ROWS[0].wind}`);
  });

  it("drops the second chart's rows when the second chart is not a cartesian one", () => {
    expect(printed({ seriesB: "radar" })).not.toContain("const secondRows =");
    expect(printed({ seriesB: "radar" })).toContain("const cells =");
  });

  it("prints the emptied rows when the member was left with none", () => {
    expect(printed({ coverage: "empty" })).toContain("const secondRows = [];");
  });

  it("counts the months instead of naming them when asked to", () => {
    const code = printed({ mismatch: true });
    expect(blockOf(code, "secondRows")).toContain("label: 1,");
    expect(blockOf(code, "secondRows")).not.toContain(`label: "${MONTH_LABELS[0]}"`);
    expect(code).toContain(`label: "${MONTH_LABELS[0]}"`);
  });

  it("names the quarters when both charts are given quarters", () => {
    const code = printed({ categories: "quarters" });
    expect(code).toContain('label: "Q1"');
    expect(code).not.toContain('label: "Apr"');
  });

  it("prints the axes only on the members that have an x scale", () => {
    expect(countOf(printed(), "<Chart.XAxis />")).toBe(2);
    expect(countOf(printed({ seriesB: "pie" }), "<Chart.XAxis />")).toBe(1);
  });

  it("prints the axis's own floor, ceiling and figures when they move", () => {
    expect(printed()).toContain("<Chart.YAxis />");
    const moved = printed({ minA: 4, maxA: 44 });
    expect(moved).toContain("domain={[4, 44]}");
    expect(printed()).not.toContain("domain=");
    expect(printed({ formatA: "degrees" })).toContain("format={(value) => `${value}\\u00b0`}");
    expect(printed({ formatA: "percent" })).toContain("format={(value) => `${value}%`}");
  });

  it("prints a third member only once it is added", () => {
    expect(countOf(printed(), "<Chart.Svg")).toBe(2);
    expect(countOf(printed({ thirdOn: true }), "<Chart.Svg")).toBe(3);
    expect(printed({ thirdOn: true })).toContain(`name=${JSON.stringify(C_NAME)}`);
  });

  it("prints the third member's own rows", () => {
    expect(printed({ thirdOn: true })).toContain("const thirdRows =");
    expect(printed({ thirdOn: true, seriesC: "heatmap" })).toContain("const thirdCells =");
  });

  it("prints the caller's own grid, because the group takes no classes", () => {
    expect(printed()).toContain('<div className="grid gap-6 md:grid-cols-2">');
  });

  it("moves the replay key with the rows and not with the words", () => {
    expect(replayKeyOf({ ...defaultState(), nameA: "Something else" })).toBe(
      replayKeyOf(defaultState()),
    );
    expect(replayKeyOf({ ...defaultState(), coverage: "short" })).not.toBe(
      replayKeyOf(defaultState()),
    );
    expect(replayKeyOf({ ...defaultState(), groupOn: false })).not.toBe(replayKeyOf(defaultState()));
  });

  it("moves the printed source for every lever the config declares", () => {
    const base = printed();
    for (const id of SYNCED_LEVER_IDS) {
      const changes: Changes = { ...PREREQUISITES[id], [id]: nextValueOf(id) };
      expect(printed(changes), `${id} leaves the source untouched`).not.toBe(base);
    }
  });

  it("prints no attribute the kit does not declare on that element", () => {
    const roots = membersOf("ChartRootProps");
    const lines = membersOf("LineSeriesProps");
    const bars = membersOf("BarSeriesProps");
    const code = printed();
    for (const attribute of attributesOf(code, "Chart.Svg")) {
      expect(roots.has(attribute), `Chart.Svg ${attribute}`).toBe(true);
    }
    for (const attribute of attributesOf(code, "Chart.Line")) {
      expect(lines.has(attribute), `Chart.Line ${attribute}`).toBe(true);
    }
    for (const attribute of attributesOf(code, "Chart.Bar")) {
      expect(bars.has(attribute), `Chart.Bar ${attribute}`).toBe(true);
    }
  });

  it("declares elements the barrel really exports", () => {
    for (const name of [
      "Group",
      "Svg",
      "Canvas",
      "Line",
      "Bar",
      "Radar",
      "Heatmap",
      "Pie",
      "XAxis",
      "YAxis",
      "Legend",
      "Tooltip",
      "Hover",
    ]) {
      expect(barrelSource, name).toContain(name);
    }
    expect(pageSource).toContain("Chart.Group");
  });
});

// ── The four tables ──────────────────────────────────────────────────────────

describe("the tables list members the kit declares", () => {
  const check = (
    rows: { name: string; type: string; description: unknown }[],
    members: Set<string>,
  ) => {
    for (const row of rows) {
      for (const name of row.name.split(" · ")) {
        const bare = name.split("/")[0].replace(/\??$/, "").trim();
        expect(members.has(bare), row.name).toBe(true);
      }
      expect(row.name).not.toContain("()");
      expect(hasCitation(prose(row.description))).toBe(false);
      expect(row.type.length).toBeGreaterThan(1);
    }
  };

  it("keeps the group's table to the one prop the group takes", () => {
    const members = membersIn(interfaceBlockIn(groupSource, "ChartGroupProps"));
    expect(members.has("children")).toBe(true);
    expect(SYNCED_GROUP_TABLE.length).toBe(1);
    check(SYNCED_GROUP_TABLE, members);
  });

  it("keeps the root's table to real root props", () => {
    check(SYNCED_ROOT_TABLE, membersOf("ChartRootProps"));
  });

  it("keeps the series table to props every cartesian series shares", () => {
    const lines = membersOf("LineSeriesProps");
    const bars = membersOf("BarSeriesProps");
    for (const row of SYNCED_SERIES_TABLE) {
      for (const name of row.name.split(" · ")) {
        const bare = name.replace(/\??$/, "").trim();
        expect(lines.has(bare) || bars.has(bare), row.name).toBe(true);
      }
      expect(hasCitation(prose(row.description))).toBe(false);
    }
  });

  it("keeps the feature table to the four children a member is built from", () => {
    const names = SYNCED_FEATURE_TABLE.map((row) => row.name);
    expect(names.length).toBeGreaterThanOrEqual(4);
    for (const row of SYNCED_FEATURE_TABLE) expect(hasCitation(prose(row.description))).toBe(false);
  });

  it("names the props this page's claims actually rest on", () => {
    const root = SYNCED_ROOT_TABLE.map((row) => row.name);
    expect(root).toContain("sync");
    expect(root).toContain("height");
    expect(root).toContain("loading");
    expect(root).toContain(ARIA_PROP);
    expect(root.length).toBe(4);
  });

  it("keeps a prop out of the root table the kit never declared", () => {
    const root = SYNCED_ROOT_TABLE.map((row) => row.name);
    expect(root).not.toContain("renderer");
    expect(membersOf("ChartRootProps").has("renderer")).toBe(false);
    expect(propsSource).not.toMatch(/^ {2}renderer\??[:?(]/m);
  });

  it("says in the root table which word the kit falls back to", () => {
    const row = SYNCED_ROOT_TABLE.find((entry) => entry.name === ARIA_PROP);
    expect(row?.description).toContain(KIT_ARIA_FALLBACK);
  });
});

// ── The quoted lines ─────────────────────────────────────────────────────────

describe("the quoted lines are the kit's own words", () => {
  const sets = [
    { label: "the broadcast", excerpts: SYNCED_GROUP_EXCERPTS, file: groupSource },
    { label: "the receiving half", excerpts: SYNCED_RECEIVE_EXCERPTS, file: rootSource },
    { label: "the pointer half", excerpts: SYNCED_POINTER_EXCERPTS, file: rootSource },
  ];

  for (const set of sets) {
    it(`quotes ${set.label} out of the file it names`, () => {
      for (const excerpt of set.excerpts) {
        const source = excerpt.filename.endsWith("ChartGroup.tsx") ? groupSource : rootSource;
        const lines = excerpt.code
          .split("\n")
          .map((line) => line.replace(/^ {2}/, "").trim())
          .filter((line) => line.length > 0 && line !== "…");
        expect(lines.length).toBeGreaterThan(1);
        const sourceLines = source.split("\n").map((line) => line.trim());
        for (const line of lines) {
          expect(sourceLines, `${excerpt.from} :: ${line}`).toContain(line);
        }
      }
    });
  }

  it("names files that exist in the tree", () => {
    const named = [
      ...SYNCED_GROUP_EXCERPTS,
      ...SYNCED_RECEIVE_EXCERPTS,
      ...SYNCED_POINTER_EXCERPTS,
    ].map((excerpt) => excerpt.filename);
    for (const name of named) {
      expect(read(`../../../../../../${name}`).length).toBeGreaterThan(100);
    }
  });

  it("keeps the pointer layer and the crosshair on two different flags", () => {
    expect(utilsSource).toContain("hoverEnabled");
    expect(rootSource).toContain("crosshairColor");
    expect(themeSource).toContain("#9ca3af");
  });

  it("quotes the sender's exclusion of itself, which is the whole point of the pair", () => {
    expect(SYNCED_GROUP_EXCERPTS[0].code).toContain("if (id !== sourceId) apply(rawX);");
  });

  it("quotes the receiver's two scales and its hand-written bail-out", () => {
    expect(SYNCED_RECEIVE_EXCERPTS[0].code).toContain('if ("bandWidth" in xs) {');
    expect(SYNCED_RECEIVE_EXCERPTS[0].code).toContain("if (px == null) return;");
  });

  it("quotes the membership test that needs both halves", () => {
    expect(SYNCED_RECEIVE_EXCERPTS[1].code).toContain("const syncing = Boolean(sync && group);");
    expect(SYNCED_RECEIVE_EXCERPTS[1].code).toContain("group.register(syncId, applySync);");
  });

  it("quotes the crosshair, which the hover flag never mentions", () => {
    expect(SYNCED_POINTER_EXCERPTS[1].code).toContain("!radarLayout && !polarLayout && xScale");
    expect(rootSource).toContain("{hoverEnabled &&");
    expect(rootSource).toContain("stroke={tokens.crosshairColor}");
  });

  it("quotes what leaves a chart, which is the category or nothing", () => {
    expect(SYNCED_POINTER_EXCERPTS[0].code).toContain("h?.rawX instanceof Date");
    expect(rootSource).toContain("broadcastSync(null);");
  });
});

// ── The keyboard table ───────────────────────────────────────────────────────

describe("the keyboard table lists only what the chart answers", () => {
  it("lists three bindings and no more", () => {
    expect(SYNCED_KEYBOARD.length).toBe(3);
    expect(SYNCED_KEYBOARD.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
  });

  it("ties them to the one control the kit mounts", () => {
    for (const binding of SYNCED_KEYBOARD)
      expect(prose(binding.action).trim().length).toBeGreaterThan(10);
    expect(legendSource).toContain('aria-pressed={!e.hidden}');
    expect(legendSource).toContain("<button");
    expect(legendSource).toContain('type="button"');
  });

  it("writes no binding the kit has no handler for", () => {
    const keys = SYNCED_KEYBOARD.map((binding) => binding.keys.join("+"));
    expect(keys).not.toContain("ArrowRight");
    expect(keys).not.toContain("ArrowLeft");
    expect(keys).not.toContain("Escape");
    expect(keys).not.toContain("Tab+Enter");
  });

  it("says plainly that nothing in the chart tree takes a key", () => {
    const offenders: string[] = [];
    for (const file of chartTree()) {
      if (/onKeyDown|onKeyUp|onKeyPress|tabIndex|role="button"/.test(file.text)) {
        offenders.push(file.path);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("leaves the join itself with no keyboard path at all", () => {
    expect(groupSource).not.toMatch(/onKeyDown|tabIndex|role="button"/);
    expect(groupSource).not.toMatch(/addEventListener\("key/);
  });
});

// ── What the kit says for itself ─────────────────────────────────────────────

describe("what the kit says for itself is English with no dictionary behind it", () => {
  it("paints the empty cover in a fixed string", () => {
    expect(rootSource).toMatch(/isEmpty && \([\s\S]{0,240}>\s*\n\s*No data\s*\n/);
    expect(rootSource).toContain("color: tokens.emptyText");
    expect(JSON.stringify(EN_KIT_CATALOG)).not.toContain(`"${KIT_EMPTY_WORDS}"`);
    expect(JSON.stringify(DE_KIT_CATALOG)).not.toContain(`"${KIT_EMPTY_WORDS}"`);
  });

  it("falls back to one English word when a member has no title and no label", () => {
    expect(rootSource).toContain('summary.title ?? ariaLabel ?? "Chart"');
    expect(rootSource).toContain(`?? "${KIT_ARIA_FALLBACK}"`);
  });

  it("writes the month and weekday names itself, out of tables in the engine", () => {
    const monthsTable = scalesSource.match(/const MONTHS\s*=\s*\[([\s\S]*?)\]/)?.[1] ?? "";
    const weekdaysTable =
      scalesSource.match(/const WEEKDAYS\s*=\s*\[([\s\S]*?)\]/)?.[1] ?? "";
    expect(monthsTable).toContain(`"${KIT_ENGLISH_MONTH}"`);
    expect(weekdaysTable).toContain(`"${KIT_ENGLISH_WEEKDAY}"`);
    expect(monthsTable.split("\n").filter((line) => line.trim().length).length).toBe(12);
    expect(weekdaysTable.split("\n").filter((line) => line.trim().length).length).toBe(7);
    expect(scalesSource).toContain("formatFullDate");
  });

  it("asks no locale for a name either", () => {
    const offenders: string[] = [];
    for (const file of chartTree()) {
      if (/toLocale|Intl\./.test(file.text)) offenders.push(file.path);
    }
    expect(offenders).toEqual([]);
  });

  it("asks no translation function for anything", () => {
    const pattern = /useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./;
    const offenders: string[] = [];
    for (const file of chartTree()) {
      if (pattern.test(file.text)) offenders.push(file.path);
    }
    expect(offenders).toEqual([]);
  });

  it("writes nothing for a right-to-left page", () => {
    const offenders: string[] = [];
    for (const file of chartTree()) {
      if (
        /\bdir\s*=\s*["'{]|["']rtl["']|writing-mode|inset-inline|padding-inline|margin-inline/.test(
          file.text,
        )
      ) {
        offenders.push(file.path);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps the caller's words as the only words a synced pair can have", () => {
    expect(SYNCED_TRANSLATED_BY_CALLER.length).toBeGreaterThan(20);
    for (const line of SYNCED_TRANSLATED_BY_CALLER) expect(hasCitation(line)).toBe(false);
  });

  it("lets the card's header come from the caller or from the kit's own date tables", () => {
    expect(tooltipSource).toContain("headerFormat");
    expect(tooltipSource).toContain("formatFullDate");
    expect(tooltipSource).toContain("xIsTime");
  });
});

// ── The page ─────────────────────────────────────────────────────────────────

describe("the page tells the measured story and nothing else", () => {
  it("keeps the playground on the engine", () => {
    expect(pageSource).toContain('<SyncedChartPlayground />');
    expect(pageSource).toContain("Playground");
    expect(stageSource).toContain("usePlayground(SYNCED_CONFIG)");
  });

  it("keeps both shipped examples, byte for byte", () => {
    expect(countOf(pageSource, "<ExampleCard")).toBe(2);
    expect(pageSource).toContain('title="Climate overview"');
    expect(pageSource).toContain('title="Two scales, one axis"');
    expect(pageSource).toContain(
      'description="One grid, four charts: smooth temperature lines (°C), rainfall bars (mm), a UV radar, and a solar heatmap — all sharing the month categories. Hover any card and the others follow at the same month. (Heatmap hover stays local in v1.)"',
    );
    expect(pageSource).toContain(
      'description="A °C line and a 0–10 UV bar sync perfectly because the shared key is the month category — the y scales stay independent."',
    );
    expect(pageSource).toContain("climateCode");
    expect(pageSource).toContain("scalesCode");
    expect(pageSource).toContain('from "./examples/SyncedClimate.tsx?raw"');
    expect(pageSource).toContain('from "./examples/SyncedScales.tsx?raw"');
  });

  it("keeps the two example files as they shipped", () => {
    expect(climateSource).toContain("<Chart.Group>");
    expect(climateSource).toContain("<Chart.Heatmap");
    expect(climateSource).toContain("<Chart.Radar");
    expect(scalesExampleSource).toContain('name="UV index (0–10)"');
    expect(scalesExampleSource).toContain("<Chart.Bar");
  });

  it("prints exactly three quoted excerpts", () => {
    expect(countOf(pageSource, "<A11yCode")).toBe(4);
    for (const set of ["SYNCED_GROUP_EXCERPTS", "SYNCED_RECEIVE_EXCERPTS", "SYNCED_POINTER_EXCERPTS"]) {
      expect(pageSource, set).toContain(`${set}[0]`);
    }
    expect(pageSource).toContain("SYNCED_GROUP_EXCERPTS[1]");
    expect(pageSource).toContain("SYNCED_GROUP_EXCERPTS[1]");
    expect(pageSource).toContain("SYNCED_RECEIVE_EXCERPTS[0]");
    expect(pageSource).toContain("SYNCED_POINTER_EXCERPTS[0]");
  });

  it("prints four prop tables", () => {
    expect(countOf(pageSource, "<PropsTable")).toBe(4);
    expect(countOf(pageSource, "KeyboardSupportTable")).toBeGreaterThanOrEqual(2);
  });

  it("claims the sender is never driven by itself", () => {
    const said = flat(pageSource);
    expect(said).toContain("except the one that sent it");
    expect(said).toContain("never the chart being told what to show");
  });

  it("claims the middle of the plot as the anchor of a card nobody placed", () => {
    const said = flat(pageSource);
    expect(said).toContain("the middle of its own plot");
    expect(said).toContain("the place the card is anchored is not");
  });

  it("claims that a category nobody knows is not a clear", () => {
    const said = flat(pageSource);
    expect(said).toContain("A name the member has never seen is not a clear");
    expect(said).toContain("naming two different months at once");
  });

  it("claims the crosshair is painted whether or not the chart may ask", () => {
    const said = flat(pageSource);
    expect(said).toContain("with no reference to the hover flag at all");
    expect(said).toContain("The flag gates the pointer layer only");
  });

  it("says the group takes no props but children, so the grid is the caller's", () => {
    const said = flat(pageSource);
    expect(said).toContain("takes no props but");
    expect(said).toContain("the grid the members sit in is markup written below the group");
    expect(groupSource).toContain("<div>{children}</div>");
  });

  it("never repeats the kit's claim that children are rendered verbatim", () => {
    const said = flat(pageSource);
    expect(said).not.toContain("renders them verbatim");
    expect(said).toContain("one plain div of its own");
  });

  it("never claims a non-cartesian member keeps a local hover", () => {
    const said = flat(pageSource);
    expect(said).not.toContain("keep local hover");
    expect(said).not.toContain("keeps local hover");
    expect(said).toContain("register and answer nothing");
  });

  it("names the three non-cartesian senders by what each of them sends", () => {
    const said = flat(pageSource);
    expect(said).toContain("the axis it stands on");
    expect(said).toContain("the hour of a cell");
    expect(said).toContain("the wedge under the pointer");
  });

  it("tells the truth about the name a member is announced under", () => {
    const said = flat(pageSource);
    expect(pageSource).toContain("ARIA_PROP");
    expect(said).toContain(KIT_ARIA_FALLBACK);
    expect(said).toContain("hyphenated");
    expect(said).toContain("announced under its title and its label is never read");
  });

  it("does not claim the join is translated, and says what is not", () => {
    const said = flat(pageSource);
    expect(said).toContain("Nothing is written for RTL");
    expect(said).toContain("Internationalization");
    expect(pageSource).toContain("KIT_EMPTY_WORDS");
    expect(pageSource).toContain("KIT_ENGLISH_MONTH");
    expect(pageSource).toContain("KIT_ENGLISH_WEEKDAY");
    expect(said).toContain("the weekdays spelled out, the months abbreviated");
  });

  it("keeps the keyboard section honest about the one control there is", () => {
    const said = flat(pageSource);
    expect(said).toContain("plain");
    expect(said).toContain("The only focusable thing in this whole tree");
  });

  it("says which of the four children a member can live without", () => {
    const said = flat(pageSource);
    expect(said).toContain("the only one a member can live without and still take part");
    expect(hoverSource).toContain("return null;");
  });

  it("keeps the shipped examples' own comments citation-free", () => {
    for (const source of [climateSource, scalesExampleSource]) {
      for (const line of source.split("\n")) {
        const comment = line.trim();
        if (!comment.startsWith("//") && !comment.startsWith("*")) continue;
        expect(hasCitation(comment)).toBe(false);
      }
    }
  });

  it("keeps the fixture's own documentation citation-free where a reader meets it", () => {
    const said = [
      ...SYNCED_ROOT_TABLE.map((row) => prose(row.description)),
      ...SYNCED_SERIES_TABLE.map((row) => prose(row.description)),
      ...SYNCED_FEATURE_TABLE.map((row) => prose(row.description)),
      ...SYNCED_GROUP_TABLE.map((row) => prose(row.description)),
    ];
    for (const line of said) expect(hasCitation(line)).toBe(false);
  });

  it("reads its rows from the same place the preview does", () => {
    const state: PlaygroundState = { ...defaultState(), coverage: "short" };
    expect(rowsBOf(state).length).toBe(6);
    expect(rowsAOf(state).length).toBe(12);
    const short = blockOf(printed({ coverage: "short" }), "secondRows");
    expect(short).toContain(`label: "${MONTH_LABELS[5]}"`);
    expect(short).not.toContain(`label: "${MONTH_LABELS[7]}"`);
  });

  it("keeps the filename the Code view is filed under", () => {
    expect(SYNCED_FILENAME).toBe("SyncedCharts.tsx");
    expect(stageSource).toContain("SYNCED_FILENAME");
  });

  it("keeps the stage's readouts outside the cells they observe", () => {
    expect(stageSource).toContain("MutationObserver");
    expect(stageSource).toContain("PAIR_REPORT_ATTR");
    expect(stageSource).toContain("SCOPE_REPORT_ATTR");
    expect(fixtureSource).toContain('"data-synced-cell-a"');
    expect(fixtureSource).toContain('"data-synced-scope-report"');
  });
});
