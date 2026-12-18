/*
  The charts index is a guide, not a component page: it has no props to print and no
  playground to keep honest. What it does have is claims — about the two renderers, about
  the animation styles, about what each chart type can do — and a grid of cards that is the
  only way a reader finds the type pages at all. So the guards here read the kit's own
  sources: the cards are checked against the side-menu registry, the animation vocabulary
  against the union the engine declares, and each blurb against the props it advertises.
*/
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DOC_COMPONENTS } from "../../registry";
import pageCode from "./ChartsPage.tsx?raw";
import playgroundCode from "./ChartPlayground.tsx?raw";
import { hasCitation } from "../../../../scripts/label-citations.mjs";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const barrel = read("../../../../../src/components/chart/index.ts");
const propsSource = read("../../../../../src/components/chart/react/props.ts");
const engineTypes = read("../../../../../src/components/chart/engine/types.ts");
const barEngine = read("../../../../../src/components/chart/engine/series/bar.ts");
const chartRoot = read("../../../../../src/components/chart/react/ChartRoot.tsx");
const axisBadges = read("../../../../../src/components/chart/react/features/AxisBadges.tsx");

/*
  A literal handed straight to `new URL(…, import.meta.url)` is rewritten by the dev
  server into a served URL, so the path is built through a function the bundler cannot
  fold, exactly as `read` does above.
*/
const directoryOf = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));
const ENGINE_DIR = directoryOf("../../../../../src/components/chart/engine/");

/*
  The card list is the page's whole content besides its two panels, and it is a plain
  literal: reading it back out of the file checks the same list a reader scrolls, without
  mounting react-router's browser bindings, which this suite cannot do.
*/
const cards = () => {
  const block = /const TYPE_LINKS[^=]*=[\s\S]*?\[([\s\S]*?)\n\];/u.exec(pageCode)?.[1] ?? "";
  return [...block.matchAll(/\{\s*slug:\s*"([^"]+)",\s*label:\s*"([^"]+)",\s*blurb:\s*"([^"]+)"/gu)].map(
    (found) => ({ slug: found[1], title: found[2], blurb: found[3] }),
  );
};

/* --------------------------------------------------------------- the card grid */

describe("the chart type grid", () => {
  const menuTypes = DOC_COMPONENTS.filter(
    (entry) => entry.category === "Charts" && entry.slug !== "charts",
  );

  it("links every page the side menu has, and none it does not", () => {
    const seen = cards();
    expect(seen.length, "the card list did not parse").toBeGreaterThan(0);
    // In the same order, because the grid is the reader's only map of the category
    // and a map in a different order from the side menu reads as a different category.
    expect(seen.map((card) => card.slug)).toEqual(menuTypes.map((entry) => entry.slug));
    // A card repeated in the list would survive the sorted comparison above as two rows.
    expect(new Set(seen.map((card) => card.slug)).size).toBe(seen.length);
  });

  it("calls each card by the name the menu gives it", () => {
    const bySlug = new Map(cards().map((card) => [card.slug, card.title]));
    for (const entry of menuTypes) {
      expect(bySlug.get(entry.slug), `${entry.slug} is mislabelled`).toBe(entry.name);
    }
  });

  it("says something about every type, and cites no line of source while doing it", () => {
    for (const card of cards()) {
      expect(card.blurb.length, `${card.slug} has no description`).toBeGreaterThan(0);
      expect(hasCitation(card.blurb), `${card.slug}'s blurb cites source`).toBe(false);
    }
    expect(hasCitation(pageCode), "the index page carries a citation").toBe(false);
  });
});

/* ------------------------------------------------------------- the two renderers */

describe("the two renderers", () => {
  it("names the two roots the kit really exports", () => {
    // The header's lineage phrase is the kit's own, not the docs' invention.
    expect(barrel).toContain("PrimeUI-style compound chart");
    expect(propsSource).toContain("Names mirror the PrimeUI Pro compound API");
    // The page prints them inside a <code>, so the brackets arrive escaped.
    expect(pageCode).toContain("&lt;Chart.Svg&gt;");
    expect(pageCode).toContain("&lt;Chart.Canvas&gt;");
    expect(barrel).toContain("Svg: ChartSvg");
    expect(barrel).toContain("Canvas: ChartCanvas");
  });

  it("names children the compound component actually carries", () => {
    for (const child of ["Chart.XAxis", "Chart.YAxis", "Chart.Legend", "Chart.Tooltip", "Chart.Hover"]) {
      expect(pageCode, `the page never names <${child}>`).toContain(
        `&lt;${child}&gt;`,
      );
      expect(barrel, `${child} is not in the barrel`).toContain(`${child.split(".")[1]},`);
    }
  });

  it("is right that one root serves both, and that the maths sits outside React", () => {
    // One implementation switched by a renderer argument — not two chart engines.
    expect(chartRoot).toContain("export function ChartRootImpl({");
    expect(chartRoot).toContain('renderer: ChartRenderer; hostRef: Ref<ChartHandle> }) {');
    expect(chartRoot).toContain('<ChartRootImpl {...props} renderer="svg" hostRef={ref} />');
    expect(chartRoot).toContain('<ChartRootImpl {...props} renderer="canvas" hostRef={ref} />');
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const child = `${dir}/${entry.name}`;
        if (entry.isDirectory()) return walk(child);
        return entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") ? [child] : [];
      });
    const engineFiles = walk(ENGINE_DIR);
    expect(engineFiles.length).toBeGreaterThan(0);
    for (const file of engineFiles) {
      expect(readFileSync(file, "utf8"), `${file} reaches into React`).not.toMatch(
        /from ["']react["']/u,
      );
    }
  });
});

/* ------------------------------------------------------------ the animation claim */

describe("the animation paragraph", () => {
  const union =
    /export type ChartAnimationType =([\s\S]*?)\nexport type ChartAnimation =/u.exec(
      engineTypes,
    )?.[1] ?? "";

  it("lists exactly the styles the engine's union has", () => {
    expect(union, "the engine has no ChartAnimationType to quote").toContain('| "grow"');
    const declared = [
      ...new Set(Array.from(union.matchAll(/"([a-z]+)"/gu), (found) => found[1])),
    ];
    expect(declared.sort()).toEqual(["fade", "grow", "radial", "sweep"]);
    for (const style of declared) {
      expect(pageCode, `the page never mentions ${style}`).toContain(
        `<code className="font-mono">${style}</code>`,
      );
    }
  });

  it("says what each style does, in the engine's own words", () => {
    // grow is the default, and its shape belongs to the series type.
    expect(engineTypes).toContain("Default entrance per series type: bars grow from the baseline, lines");
    expect(engineTypes).toContain("draw in, pie slices sweep, polar/radar grow radially.");
    expect(chartRoot).toContain('animation.type ?? "grow"');
    // radial: every section at once, from the inner radius.
    expect(engineTypes).toContain("Radial growth from the inner radius / center, every section at the");
    // sweep: clockwise only where an angle exists at all.
    expect(engineTypes).toContain("Angular sweep reveal for polar and pie (clockwise from 12 o'clock);");
    expect(engineTypes).toContain("a left-to-right wipe for cartesian series; radar falls back to");
    // fade: opacity, at full geometry.
    expect(engineTypes).toContain("Plain opacity fade-in at full geometry, every series type.");
  });

  it("keeps the style to the entrance and the morph to the updates", () => {
    expect(engineTypes).toContain("Only affects the entrance (and re-mounts) — data");
    expect(engineTypes).toContain("morph between the previous and the new geometry.");
    expect(engineTypes).toContain("every animation (entrance, update, exit)");
    expect(pageCode).toContain("animation={false}");
    // The three keys the page prints are the three the config has.
    for (const key of ["duration?: number", "easing?: string", "type?: ChartAnimationType"]) {
      expect(engineTypes).toContain(key);
    }
  });
});

/* ----------------------------------------------------------------- hover and stream */

describe("the hover and stream claims", () => {
  it("drives chrome that exists, and snaps before it drives it", () => {
    expect(chartRoot).toContain("handles pointer hover (snapped categories / pie slices)");
    expect(chartRoot).toContain("snap to the nearest band center");
    expect(chartRoot).toContain("tokens.crosshairColor");
    expect(axisBadges).toContain('const mode = props.mode ?? "hover"');
  });

  it("points at a stream the shared playground really runs", () => {
    expect(pageCode).toContain("streams a new point in");
    expect(playgroundCode).toContain('label="Streaming (5 s)"');
    expect(playgroundCode).toContain("}, 5000);");

    /*
      "the shared playground on the type pages" is a claim about coverage: every chart
      type page renders it, and the two exempt compositions — which print static
      ExampleCards instead of a page of plumbing — are the only chart pages that do not.
    */
    const compositions = ["charts-annotations"];
    const fileOf = (slug: string) =>
      `../../../../../demo/src/kit-docs/components/charts/${slug
        .replace(/^charts-/u, "")
        .split("-")
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join("")}ChartPage.tsx`;
    const types = DOC_COMPONENTS.filter(
      (entry) =>
        entry.category === "Charts" &&
        entry.slug !== "charts" &&
        !compositions.includes(entry.slug),
    );
    expect(types.length).toBeGreaterThan(10);
    for (const entry of types) {
      expect(read(fileOf(entry.slug)), `${entry.slug} has no playground`).toContain(
        "ChartPlayground",
      );
    }
    for (const slug of compositions) {
      expect(read(fileOf(slug)), `${slug} should stay a static composition`).not.toContain(
        "ChartPlayground",
      );
    }
    // This page has no playground, so it may not point a reader at one below itself.
    expect(pageCode).not.toContain("playground toggle below");
    expect(pageCode).not.toContain("ChartPlayground");
  });
});

/* ----------------------------------------------------------------------- the blurbs */

describe("the blurbs", () => {
  /*
    Each pair is one card and the tokens in the series props that make its sentence
    true. A blurb advertising a feature the props do not carry is a promise the page
    cannot keep, and the reader finds that out by opening the type page.
  */
  const CLAIMS: [string, string[]][] = [
    ["charts-line", ["curve?: LineCurve", 'yFieldAxis?: "left" | "right"', "fillOpacity?: number"]],
    ["charts-bar", ['Layout. Default "group"', "stack/percent"]],
    ["charts-pie", ["innerRadius?: number", "sweepAngle?: number", "padAngle?: number", "showPercentLabels?: boolean"]],
    ["charts-candlestick", ['"candle" | "hollow" | "ohlc"', "highlightSelected?: boolean"]],
    ["charts-range-area", ['fillStyle?: "flat" | "gradient"']],
    ["charts-radar", ["lineDash?: number[]", "goalLabel?: string", 'fillStyle?: "flat" | "gradient"']],
    ["charts-polar", ['"group" = side-by-side sub-arcs; "stack" = radial stack']],
    ["charts-gauge", ["ticks?: GaugeTicksOptions", "target?: number", "targetLabel?: string"]],
    ["charts-nightingale", ["nightingale?: boolean", "equal slice angles, each slice's radius"]],
    ["charts-heatmap", ["colorStops?: string[]", "nullColor?: string", "tierLabel?: (value: number"]],
    ["charts-treemap", ["one squarified", "deltaField?: Accessor<T, number>", "with an uppercase header band"]],
    ["charts-funnel", ["showConversion?: boolean", '"linear" | "log"', "max 6 stages"]],
    ["charts-waterfall", ["connectors?: boolean", "Marks total steps"]],
    ["charts-scatter", ["hoverRadiusMultiplier?: number", "Size field (bubble mode)", "Log-10 scale"]],
    ["charts-combo", ["export interface LineSeriesProps", "export interface BarSeriesProps", "stackId?: string", 'yFieldAxis?: "left" | "right"']],
    ["charts-annotations", ["export interface AnnotationProps", "export interface ReferenceBandProps"]],
  ];

  // The synced card's sentence is about the group, not a series, so it is checked by
  // name beside rather than against the series props.
  const covered = new Set([...CLAIMS.map(([slug]) => slug), "charts-synced"]);

  it("advertises only features the props declare", () => {
    for (const [slug, tokens] of CLAIMS) {
      for (const token of tokens) {
        expect(propsSource, `${slug}: ${token} is not in the props`).toContain(token);
      }
    }
  });

  it("checks a sentence for every card the page prints", () => {
    for (const card of cards()) {
      expect(covered.has(card.slug), `${card.slug} has no claim checked`).toBe(true);
    }
  });

  it("names each type once, so a card cannot be printed twice", () => {
    for (const slug of covered) {
      const occurrences = pageCode.split(`slug: "${slug}"`).length - 1;
      expect(occurrences, `${slug} appears ${occurrences} times`).toBe(1);
    }
  });

  it("keeps the synced card to what the group actually broadcasts", () => {
    expect(pageCode).toContain("Chart.Group");
    const group = read("../../../../../src/components/chart/react/ChartGroup.tsx");
    expect(group).toContain("hover sync across multiple charts");
    expect(group).toContain("the shared key is the category, not the pixel");
  });

  it("calls the bar's three modes what the engine calls them", () => {
    expect(barEngine).toContain('export type BarMode = "group" | "stack" | "percent";');
    expect(propsSource).toContain("mode?: BarMode;");
  });
});
