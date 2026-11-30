/**
 * Guards for the Line playground's Code view and for every claim the page makes.
 *
 * Three sources of truth, none of them memory: what `lineChartCode` really
 * prints, what the interfaces, the engine and the renderers really say under
 * `react/src/components/chart/`, and what the built-in catalog really contains.
 * The findings worth guarding are that the snippet never prints a value the
 * props do not document, that `areaGradient` is never printed while
 * `fillStyle` is, that the three keys in the keyboard table are the only ones
 * the chart can respond to because the chart tree has no key handling at all, and
 * that the dates, the clock and the two fallback lines are written by the kit in
 * English with no dictionary and no `Intl` behind them.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  LINE_CHART_CONFIG,
  LINE_CHART_FIELDS,
  LINE_CHART_GROUPS,
  LINE_FIELD_IDS,
  LINE_LEVER_IDS,
  lineChartCode,
} from "./lineChartPlayground";
import {
  CHART_TITLE,
  LINE_CHROME_TABLE,
  LINE_DEFS,
  LINE_ENGLISH_ONLY,
  LINE_EXCERPTS,
  LINE_N,
  LINE_NEVER_IN_CATALOG,
  LINE_RENDERER_EXCERPTS,
  LINE_ROOT_TABLE,
  LINE_SERIES,
  LINE_SERIES_TABLE,
  LINE_TRANSLATED_BY_CALLER,
  LINE_WALKS,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
} from "./lineChartFixture";

// ── Reading the kit ─────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const CHART_DIR = "../../../../../../react/src/components/chart";
const chartFile = (name: string): string => read(`${CHART_DIR}/${name}`);

/**
 * `new URL("../../…", import.meta.url)` written inline is rewritten by Vite in a
 * test, so the directory is asked for through a function whose argument the
 * bundler cannot fold into a literal.
 */
const directoryUrl = (relative: string): URL =>
  new URL(relative.endsWith("/") ? relative : `${relative}/`, import.meta.url);

const chartSources = (): { file: string; text: string }[] => {
  const walk = (directory: string): string[] => {
    const out: string[] = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = join(directory, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) {
        if (entry.name.includes(".test.")) continue;
        out.push(full);
      }
    }
    return out;
  };
  return walk(fileURLToPathOf(directoryUrl(CHART_DIR))).map((file) => ({
    file,
    text: readFileSync(file, "utf8"),
  }));
};

const fileURLToPathOf = (url: URL): string => {
  const path = url.pathname;
  return decodeURIComponent(path);
};

const chartRoot = chartFile("react/ChartRoot.tsx");
const propsSource = chartFile("react/props.ts");
const legendSource = chartFile("react/features/Legend.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const scalesSource = chartFile("engine/scales.ts");
const animationSource = chartFile("engine/animation.ts");
const typesSource = chartFile("engine/types.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./LineChartPage.tsx");

// ── Printing ────────────────────────────────────────────────────────────────

type Changes = Record<string, string | number | boolean>;

const defaultState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of LINE_CHART_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return lineChartCode({ state, data: {}, h: createEmitter(LINE_CHART_CONFIG, state) });
};

const countOf = (text: string, needle: string): number =>
  text.split(needle).length - 1;

const anchorsOf = (anchors: readonly (readonly [number, number])[]): string =>
  `[${anchors.map(([i, v]) => `[${i}, ${v}]`).join(", ")}]`;

// ── The shape of the snippet ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(countOf(code, 'from "@cjlapao/ui-kit"')).toBe(1);
  });

  it("hoists the array the picture is drawn from", () => {
    const code = printed();
    expect(code).toContain("const lineMetrics = (() => {");
    expect(code).toContain(`const N = ${LINE_N};`);
    expect(code).toContain("export default function Demo()");
  });

  it("prints the anchors the fixture was built from, not a paraphrase", () => {
    const code = printed();
    for (const def of LINE_DEFS) {
      expect(code).toContain(`${def.field}: series(${anchorsOf(def.anchors)}`);
      expect(code).toContain(`${def.wobble}, ${def.wobbleFreq}`);
    }
  });

  it("prints a wobble that fades and an endpoint that is pinned", () => {
    const code = printed();
    expect(code).toContain("const fade = Math.min(1, Math.min(i, N - 1 - i) / 3);");
    expect(code).toContain("out[N - 1] = anchors[anchors.length - 1][1];");
  });

  it("names every series the stage draws", () => {
    const code = printed();
    for (const spec of LINE_SERIES) {
      expect(code).toContain(`name="${spec.name}"`);
      expect(code).toContain(`color="${spec.color}"`);
      expect(code).toContain(`valueYField="${spec.valueYField}"`);
    }
    expect(countOf(code, "<Chart.Line")).toBe(LINE_SERIES.length);
  });

  it("keeps the reference line styles on the lines that carry them", () => {
    const code = printed();
    expect(code).toContain("lineStrokeWidth={2.5}");
    expect(countOf(code, 'lineStyle="dashed"')).toBe(1);
    expect(countOf(code, 'lineStyle="dotted"')).toBe(1);
  });

  it("paints the area under one line only", () => {
    const code = printed();
    expect(countOf(code, "fillOpacity={0.35}")).toBe(1);
  });

  it("never prints the deprecated fill prop", () => {
    expect(printed()).not.toContain("areaGradient");
    expect(printed({ areaFill: "gradient" })).not.toContain("areaGradient");
    expect(printed({ areaFill: "gradient" })).toContain('fillStyle="gradient"');
    expect(printed({ areaFill: "flat" })).not.toContain("fillStyle");
    expect(printed({ areaFill: "off" })).not.toContain("fillOpacity");
  });
});

// ── What is left out ────────────────────────────────────────────────────────

describe("what the snippet leaves out, and why", () => {
  it("leaves the animation object out while nothing deviates", () => {
    expect(printed()).not.toContain("animation");
  });

  it("leaves the axes prop out until they are switched off", () => {
    expect(printed()).not.toContain("axes=");
    expect(printed({ axes: "none" })).toContain("axes={false}");
    expect(printed({ axes: "labels" })).not.toContain("axes=");
  });

  it("does not print an accessible name the title already supplies", () => {
    const code = printed();
    expect(code).not.toContain("ariaLabel");
    expect(code).not.toContain("role=");
    // The stage does pass one, beside its title: a chart printed without a title
    // should still have a name, which is exactly what the page says.
    expect(read("./LineChartPlayground.tsx")).toContain('ariaLabel="Playground chart"');
  });

  it("prints no markers while markers are off, and the bare name when on", () => {
    expect(printed()).not.toContain("showMarkers");
    expect(printed({ markers: true })).toContain("showMarkers");
  });

  it("prints no loader kind while nothing is loading", () => {
    expect(printed()).not.toContain("loaderType");
    expect(printed()).not.toContain("loading");
    expect(printed({ loading: true })).toContain("loading");
    expect(printed({ loading: true })).not.toContain("loaderType");
    expect(printed({ loading: true, loaderType: "spinner" })).toContain(
      'loaderType="spinner"',
    );
  });

  it("prints no dimming until something is asked of it", () => {
    expect(printed()).not.toContain("hoverDim");
    expect(printed({ hoverDim: "0.4" })).toContain("hoverDim={0.4}");
  });

  it("prints no opacity for a grid that is already solid at full strength", () => {
    expect(printed()).not.toContain("gridOpacity");
    expect(printed({ gridFade: "0.55" })).toContain("gridOpacity={0.55}");
  });

  it("prints the curve the playground opens on, because the kit defaults to linear", () => {
    expect(printed()).toContain('curve="smooth"');
    expect(printed({ curve: "linear" })).not.toContain("curve");
    expect(printed({ curve: "step" })).toContain('curve="step"');
  });

  it("prints a height that is not the kit's own, and none at the kit's own", () => {
    expect(printed()).toContain("height={380}");
    expect(printed({ height: 460 })).toContain("height={460}");
    expect(printed({ height: 400 })).not.toContain("height=");
  });

  it("prints no legend position for the position the legend already has", () => {
    expect(printed()).toContain("<Chart.Legend />");
    expect(printed({ legend: "bottom" })).toContain('position="bottom"');
  });
});

// ── Motion ───────────────────────────────────────────────────────────────────

describe("motion prints only the deviation", () => {
  it("prints false when animation is turned off", () => {
    expect(printed({ animate: false })).toContain("animation={false}");
  });

  it("prints one key for one deviation", () => {
    const code = printed({ easing: "easeOutBounce" });
    expect(code).toContain('animation={{ easing: "easeOutBounce" }}');
    expect(code).not.toContain("duration");
    expect(code).not.toContain("type:");
  });

  it("prints the two keys that moved and stays quiet about the one that did not", () => {
    const code = printed({ animType: "fade", duration: 600 });
    expect(code).toContain('type: "fade"');
    expect(code).toContain("duration: 600");
    expect(code).not.toContain("easeOutQuart");
  });
});

// ── The chrome children ─────────────────────────────────────────────────────

describe("the chrome the values control assembles", () => {
  it("arms the pointer whatever the control says", () => {
    for (const values of ["popup", "y-axis", "both"]) {
      expect(printed({ values })).toContain("<Chart.Hover />");
    }
  });

  it("prints the tooltip for the popup and not for the axis", () => {
    expect(printed({ values: "popup" })).toContain("<Chart.Tooltip />");
    expect(printed({ values: "both" })).toContain("<Chart.Tooltip />");
    expect(printed({ values: "y-axis" })).not.toContain("<Chart.Tooltip />");
  });

  it("prints the badges only when the values move to the axis", () => {
    expect(printed()).not.toContain("<Chart.AxisBadges />");
    expect(printed({ values: "y-axis" })).toContain("<Chart.AxisBadges />");
    expect(printed({ values: "both" })).toContain("<Chart.AxisBadges />");
  });

  it("says which renderer is painting", () => {
    expect(printed()).toContain(`<Chart.Title title="${CHART_TITLE}" subtitle="${SUBTITLE_SVG}"`);
    expect(printed({ renderer: "canvas" })).toContain("<Chart.Canvas");
    expect(printed({ renderer: "canvas" })).toContain(SUBTITLE_CANVAS);
    expect(printed({ renderer: "canvas" })).not.toContain("<Chart.Svg");
  });

  it("reaches both axes with the grid dials", () => {
    const code = printed({ grid: "off", axes: "labels", gridFade: "0.25" });
    expect(countOf(code, "grid={false}")).toBe(2);
    expect(countOf(code, "axisLine={false}")).toBe(2);
    expect(countOf(code, "gridOpacity={0.25}")).toBe(2);
    expect(printed({ grid: "dashed" })).toContain('gridDash="dashed"');
  });

  it("keeps the y domain the reference chart uses", () => {
    expect(printed()).toContain("domain={[50, 350]}");
    expect(printed()).toContain("tickCount={6}");
  });
});

// ── Streaming ───────────────────────────────────────────────────────────────

describe("the streaming block", () => {
  it("is absent when the stream is off", () => {
    const code = printed();
    expect(code).not.toContain("useEffect");
    expect(code).not.toContain("setInterval");
    expect(code).toContain("data={lineMetrics}");
  });

  it("comes with the react import it needs", () => {
    const code = printed({ streaming: true });
    expect(code.split("\n")[0]).toBe('import { useEffect, useState } from "react";');
    expect(code).toContain('import { Chart } from "@cjlapao/ui-kit";');
  });

  it("draws the next week from the array it already has", () => {
    const code = printed({ streaming: true });
    expect(code).toContain("function appendWeek(points: Week[]): Week[] {");
    expect(code).toContain("setInterval(() => setMetrics(appendWeek), 5000)");
    expect(code).toContain("const WINDOW = 70;");
    expect(code).toContain("type Week = {");
    expect(code).toContain("data={metrics}");
    expect(code).not.toContain("Math.random");
  });

  it("prints the walk parameters the stage actually walks", () => {
    const code = printed({ streaming: true });
    for (const walk of LINE_WALKS) {
      expect(code).toContain(
        `${walk.field}: walk(last.${walk.field}, ${walk.mid}, ${walk.vol}, ${walk.min}, ${walk.max}, seed + ${walk.offset})`,
      );
    }
  });
});

// ── Nothing the props do not document ───────────────────────────────────────

describe("every printed prop is a real prop", () => {
  const documented = new Set(
    [...propsSource.matchAll(/^ {2}(\w+)\??[:?(]/gm)].map((match) => match[1]),
  );

  const printedAttributes = (code: string): string[] => {
    const out: string[] = [];
    for (const match of code.matchAll(/<Chart\.(\w+)([^>]*)>/g)) {
      for (const attribute of match[2].matchAll(/([A-Za-z][\w]*)=(?![=>])/g)) {
        out.push(attribute[1]);
      }
    }
    return out;
  };

  it("finds the prop names in the interface", () => {
    expect(documented.size).toBeGreaterThan(80);
  });

  it("prints nothing on the chart elements that the interfaces do not name", () => {
    const cases: Changes[] = [
      {},
      { renderer: "canvas", loading: true, loaderType: "progress" },
      { markers: true, areaFill: "gradient", values: "both", hoverDim: "0.7" },
      { grid: "off", axes: "labels", legend: "bottom", animate: false },
      { animType: "sweep", easing: "linear", duration: 2000 },
    ];
    for (const changes of cases) {
      for (const attribute of printedAttributes(printed(changes))) {
        expect([...documented]).toContain(attribute);
      }
    }
  });

  it("keeps the levers off the element they do not belong to", () => {
    const levers = new Set(LINE_LEVER_IDS);
    for (const id of ["renderer", "values", "legend", "grid", "axes", "animate", "streaming"]) {
      expect(levers.has(id)).toBe(true);
    }
    expect(printed({ values: "y-axis" })).not.toContain("values");
    expect(printed({ legend: "bottom" })).not.toContain("legend=");
  });
});

// ── The config itself ───────────────────────────────────────────────────────

describe("the field list", () => {
  it("covers every field id and names no lever twice", () => {
    expect(LINE_FIELD_IDS.length).toBe(LINE_CHART_FIELDS.length);
    expect(new Set(LINE_FIELD_IDS).size).toBe(LINE_FIELD_IDS.length);
  });

  it("puts every field in a group that exists", () => {
    const groups = new Set(LINE_CHART_GROUPS.map((group) => group.id));
    for (const field of LINE_CHART_FIELDS) {
      expect(groups.has(field.group)).toBe(true);
    }
  });

  it("gives every field a default the control can open on", () => {
    for (const field of LINE_CHART_FIELDS) {
      expect(field.default === undefined).toBe(false);
    }
  });

  it("gives every choice options with words on them", () => {
    for (const field of LINE_CHART_FIELDS) {
      if (field.kind !== "choice") continue;
      expect(field.options.length).toBeGreaterThan(1);
      for (const option of field.options) {
        expect(option.label.length).toBeGreaterThan(0);
        expect(option.value.length).toBeGreaterThan(0);
        expect(hasCitation(option.label)).toBe(false);
      }
      expect(new Set(field.options.map((option) => option.value)).size).toBe(
        field.options.length,
      );
    }
  });

  it("keeps the source out of the reader's face", () => {
    for (const field of LINE_CHART_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
    }
    for (const group of LINE_CHART_GROUPS) {
      expect(hasCitation(group.title)).toBe(false);
    }
    for (const source of LINE_CHART_CONFIG.data ?? []) {
      expect(hasCitation(source.label)).toBe(false);
      if (source.note) expect(hasCitation(source.note)).toBe(false);
    }
  });
});

// ── The keyboard table is the surface the chart has ─────────────────────────

describe("the keyboard table", () => {
  const bindings = [...pageSource.matchAll(/keys:\s*\[([^\]]*)\]/g)].map((match) =>
    [...match[1].matchAll(/"([^"]+)"/g)].map((key) => key[1]),
  );

  it("lists three bindings", () => {
    expect(bindings.length).toBe(3);
  });

  it("lists no key the chart could respond to", () => {
    const allowed = new Set(["Tab", "Enter", "Space"]);
    for (const keys of bindings) {
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) expect(allowed.has(key)).toBe(true);
    }
  });

  it("does not claim a key the chart has no handler for", () => {
    const invented = /Arrow|Home|End|Escape|PageUp|PageDown|Delete|字母/i;
    for (const keys of bindings) {
      expect(invented.test(keys.join(" "))).toBe(false);
    }
    for (const { text } of chartSources()) {
      expect(text).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|tabIndex|\.focus\(/);
    }
  });

  it("credits the legend for what the browser gives it", () => {
    expect(legendSource).toContain("aria-pressed={!e.hidden}");
    expect(legendSource).toContain("onClick={() => toggleSeries(e.id)}");
  });
});

// ── The claims about the renderer, from the renderer ────────────────────────

describe("the renderer claims", () => {
  it("names the accessible name the root actually computes", () => {
    expect(chartRoot).toContain('summary.title ?? ariaLabel ?? "Chart"');
  });

  it("keeps the crosshair line in the svg branch", () => {
    expect(chartRoot).toContain('strokeDasharray="3 3"');
    expect(chartRoot).toContain("<canvas");
  });

  it("says what the chart says when there is nothing to draw", () => {
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
  });

  it("credits the child that arms the pointer", () => {
    expect(hoverSource).toContain("declarative flag enabling pointer hover");
    expect(hoverSource).toContain("return null;");
  });

  it("sends out of the barrel the names the page points at", () => {
    const block = barrelSource.slice(barrelSource.indexOf("export type {"));
    const names = block.slice(0, block.indexOf("} from")).match(/^ {2}(\w+),$/gm) ?? [];
    expect(names.length).toBe(35);
    for (const name of [
      "ChartRootProps",
      "LineSeriesProps",
      "ChartHandle",
      "LegendProps",
      "XAxisProps",
      "YAxisProps",
      "TooltipProps",
    ]) {
      expect(names).toContain(`  ${name},`);
    }
  });

  it("keeps every excerpt in the file it is quoted from", () => {
    for (const excerpt of [...LINE_EXCERPTS, ...LINE_RENDERER_EXCERPTS]) {
      const source = read(`${CHART_DIR}/${excerpt.filename.replace(/^react\/src\/components\/chart\//, "")}`);
      for (const line of excerpt.code.split("\n")) {
        const needle = line.trim();
        if (needle === "") continue;
        expect(source.split("\n").some((each) => each.trim() === needle)).toBe(true);
      }
    }
  });
});

// ── Unions the options must sit inside ──────────────────────────────────────

describe("the options sit inside the kit's unions", () => {
  const field = (id: string) => {
    const found = LINE_CHART_FIELDS.find((each) => each.id === id);
    if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
    return found;
  };

  it("curves", () => {
    const union = typesSource.slice(typesSource.indexOf("export type LineCurve"));
    for (const option of field("curve").options) {
      expect(union).toContain(`"${option.value}"`);
    }
  });

  it("entrances", () => {
    const union = typesSource.slice(
      typesSource.indexOf("export type ChartAnimationType"),
      typesSource.indexOf("export type ChartAnimation ="),
    );
    expect(union.length).toBeGreaterThan(20);
    for (const option of field("animType").options) {
      expect(union).toContain(`"${option.value}"`);
    }
  });

  it("easings", () => {
    for (const option of field("easing").options) {
      expect(animationSource).toContain(`${option.value}`);
    }
  });

  it("loader kinds", () => {
    for (const option of field("loaderType").options) {
      expect(propsSource).toContain(`"${option.value}"`);
    }
  });

  it("legend positions", () => {
    for (const option of field("legend").options) {
      expect(propsSource).toContain(`"${option.value}"`);
    }
  });

  it("keeps the values control a lever, never a printed value", () => {
    const values = LINE_CHART_FIELDS.find((each) => each.id === "values");
    expect(values?.prop).toBe(null);
    // The control's words are the demo's, not the kit's: `popup` and `y-axis`
    // appear in no union, and the tooltip's own modes are shared, follow and
    // crosshair — `"both"` belongs to the badges, not to the card.
    expect(propsSource).not.toContain('"popup"');
    expect(propsSource).not.toContain('"y-axis"');
    const tooltipModes =
      /export type TooltipMode = [^;]+;/.exec(propsSource)?.[0] ?? "";
    expect(tooltipModes).toContain('"shared"');
    expect(tooltipModes).not.toContain('"both"');
  });
});

// ── Internationalization claims ─────────────────────────────────────────────

describe("the internationalization claims", () => {
  it("finds no locale API anywhere in the chart", () => {
    for (const { text } of chartSources()) {
      expect(text).not.toMatch(/\bIntl\b|toLocaleString|toLocaleDateString|useI18n|catalog/);
    }
  });

  it("finds no right-to-left handling either", () => {
    for (const { text } of chartSources()) {
      // A local `const dir` and the candlestick's own `direction` prop are not
      // right-to-left handling; a `dir` attribute, a `"rtl"` string or a logical
      // property would be, and none of those exist in this tree.
      expect(text).not.toMatch(/(^|[^A-Za-z])dir\s*=\s*["']/);
      expect(text).not.toContain('"rtl"');
      expect(text).not.toContain("insetInline");
      expect(text).not.toContain("writingMode");
    }
  });

  it("owns the English it writes itself", () => {
    expect(scalesSource).toContain('"Jan"');
    expect(scalesSource).toContain("ampm");
    expect(scalesSource).toContain("padStart(2, \"0\")");
    for (const line of LINE_ENGLISH_ONLY) expect(line.length).toBeGreaterThan(0);
  });

  it("leaves the catalog to Gantt", () => {
    const values = Object.values(EN_KIT_CATALOG as Record<string, unknown>);
    const flat = JSON.stringify(values).toLowerCase();
    const chartHits = flat.split(",").filter((piece) => piece.includes("chart"));
    for (const hit of chartHits) expect(hit).toContain("gantt");
    expect(LINE_NEVER_IN_CATALOG).toContain("Gantt");
  });

  it("says which strings belong to the caller, and cites none of them", () => {
    for (const item of LINE_TRANSLATED_BY_CALLER) {
      expect(item.length).toBeGreaterThan(0);
      expect(hasCitation(item)).toBe(false);
    }
    for (const item of LINE_ENGLISH_ONLY) expect(hasCitation(item)).toBe(false);
    expect(pageSource).toContain("LINE_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("LINE_ENGLISH_ONLY");
  });
});

// ── The prop tables ─────────────────────────────────────────────────────────

/** Every prop name a row mentions: `Chart.YAxis · axis / domain / tickCount`. */
const namesOf = (name: string): string[] => {
  const tail = name.split(" · ").pop() ?? name;
  return tail
    .split("/")
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
};

describe("the prop tables", () => {
  const tables = [
    ["root", LINE_ROOT_TABLE],
    ["series", LINE_SERIES_TABLE],
    ["chrome", LINE_CHROME_TABLE],
  ] as const;

  it("names props the interfaces declare", () => {
    for (const [, rows] of tables) {
      expect(rows.length).toBeGreaterThan(5);
      for (const row of rows) {
        for (const name of namesOf(row.name)) {
          expect(propsSource).toContain(name);
        }
      }
    }
  });

  it("says something about every row, and cites nothing", () => {
    for (const [, rows] of tables) {
      for (const row of rows) {
        expect(row.type.length).toBeGreaterThan(0);
        expect(String(row.description).length).toBeGreaterThan(10);
        expect(hasCitation(String(row.description))).toBe(false);
        expect(hasCitation(row.name)).toBe(false);
        if (row.default) expect(hasCitation(String(row.default))).toBe(false);
      }
    }
  });

  it("documents the props the snippet prints", () => {
    const documented = new Set(
      [...LINE_ROOT_TABLE, ...LINE_SERIES_TABLE, ...LINE_CHROME_TABLE].flatMap((row) =>
        namesOf(row.name),
      ),
    );
    for (const prop of [
      "height",
      "animation",
      "loading",
      "loaderType",
      "axes",
      "hoverDim",
      "ariaLabel",
      "curve",
      "fillOpacity",
      "fillStyle",
      "lineStrokeWidth",
      "lineStyle",
      "showMarkers",
      "valueYField",
      "tickCount",
      "domain",
      "position",
    ]) {
      expect(documented.has(prop)).toBe(true);
    }
  });
});
