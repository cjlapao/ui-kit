/**
 * The Reference & Callouts page is exempt from the playground requirement — it
 * composes other charts, so it ships prose and a static example instead of a
 * panel. That makes the prose the deliverable, and this file is what makes the
 * `Done` box mean something: it reads the page and the shipped example back
 * against `ReferenceMarks.tsx`, `Annotation.tsx`, `ChartRoot.tsx` and the theme,
 * and holds every sentence to what those files actually do. The rule's colour
 * is handed to the browser unresolved while the band and the callout resolve
 * theirs; a rule given `x` invents a label and puts the pill below the plot;
 * `labelPosition` has three values and one behaviour; `placement` is a
 * preference the root may overrule; and none of the three marks answers a
 * pointer or a key.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const PAGE = read("./AnnotationsChartPage.tsx");
const EXAMPLE = read("./examples/Annotations.tsx");
const MARKS = read("../../../../../../react/src/components/chart/react/features/ReferenceMarks.tsx");
const ANNOTATION = read("../../../../../../react/src/components/chart/react/features/Annotation.tsx");
const ROOT = read("../../../../../../react/src/components/chart/react/ChartRoot.tsx");
const PROPS = read("../../../../../../react/src/components/chart/react/props.ts");
const THEME = read("../../../../../../react/src/components/chart/engine/theme.ts");
const LAYOUT = read("../../../../../../react/src/components/chart/engine/annotation-layout.ts");
const SCALES = read("../../../../../../react/src/components/chart/engine/scales.ts");
const LEGEND = read("../../../../../../react/src/components/chart/react/features/Legend.tsx");

/** Page prose is wrapped for the reader; compare it unwrapped, entities decoded. */
const flat = (text: string) =>
  text
    .replace(/<C\b[^>]*>([\s\S]*?)<\/C>/gu, "$1")
    .replace(/<em\b[^>]*>([\s\S]*?)<\/em>/gu, "$1")
    .replace(/\{'([^']*)'\}/gu, "$1")
    .replace(/\{"([^"]*)"\}/gu, "$1")
    .replace(/<[^>]+>/gu, " ")
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'")
    .replace(/&amp;/gu, "&")
    .replace(/\s+/gu, " ");

const PAGE_FLAT = flat(PAGE);

/** Source lines are wrapped too; compare conditions with the wrapping removed. */
const squash = (text: string) => text.replace(/\s+/gu, " ");

const MARKS_SQ = squash(MARKS);

/** Every piece of reader-facing text the page renders. */
const readerText = (): string[] => {
  const out: string[] = [];
  const header = PAGE.match(/description="([^"]*)"/u);
  if (header) out.push(header[1]);
  for (const m of PAGE.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gu)) out.push(m[1]);
  for (const m of PAGE.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gu)) {
    const stripped = m[1]
      .replace(/<C\b[^>]*>[^<]*<\/C>/gu, " ")
      .replace(/<[^>]+>/gu, " ");
    out.push(stripped);
  }
  for (const m of PAGE.matchAll(/<C\b[^>]*>([^<]*)<\/C>/gu)) out.push(m[1]);
  for (const m of PAGE.matchAll(/<em\b[^>]*>([^<]*)<\/em>/gu)) out.push(m[1]);
  return out.map((t) => t.trim()).filter((t) => t.length > 0);
};

describe("the shipped example is the one that shipped", () => {
  it("keeps the ExampleCard block byte for byte", () => {
    const block = PAGE.match(/<ExampleCard\b[\s\S]*?<\/ExampleCard>/u)?.[0] ?? "";
    expect(block).toBe(
      [
        "<ExampleCard",
        '      title="Annotations"',
        '      description="Reference bands, dashed rules and annotation callouts with leader lines."',
        "      code={annotationsCode}",
        '      filename="Annotations.tsx"',
        "    >",
        "      <Annotations />",
        "    </ExampleCard>",
      ].join("\n"),
    );
  });

  it("still imports the example and its raw source", () => {
    expect(PAGE).toContain('import Annotations from "./examples/Annotations"');
    expect(PAGE).toContain('import annotationsCode from "./examples/Annotations.tsx?raw"');
  });

  it("mounts the marks the page describes", () => {
    expect(EXAMPLE.match(/<Chart\.ReferenceBand\b/gu)).toHaveLength(1);
    expect(EXAMPLE.match(/<Chart\.ReferenceLine\b/gu)).toHaveLength(2);
    expect(EXAMPLE.match(/<Chart\.Annotation\b/gu)).toHaveLength(2);
    expect(EXAMPLE).toContain('curve="smooth"');
  });

  it("asks for the two rule colours the page says will disagree", () => {
    expect(EXAMPLE).toContain('label="Milestone 120" color="emerald"');
    expect(EXAMPLE).toContain("<Chart.ReferenceLine x={lineMetrics[43].date} color=\"violet\" />");
    expect(EXAMPLE).toContain('opacity={0.12}');
  });

  it("has a callout that never mentions the leader it still draws", () => {
    const second = EXAMPLE.slice(
      EXAMPLE.indexOf('title="Enterprise ramp"'),
      EXAMPLE.indexOf("</Chart.Annotation>"),
    );
    expect(second).toContain('placement="bottom"');
    expect(second).not.toContain("leaderLine");
    expect(EXAMPLE).not.toContain("leaderLine={false}");
  });
});

describe("what a rule does with a colour is not what a band does", () => {
  it("resolves the band's colour and the callout's tone, and only those", () => {
    expect(MARKS).toContain("resolveToneHex(props.color, 0)");
    expect(MARKS.match(/resolveToneHex\(/gu)).toHaveLength(1);
    expect(ANNOTATION).toContain('resolveToneHex(props.tone ?? "purple", 0)');
  });

  it("hands the rule's colour straight to the painter", () => {
    expect(MARKS).toContain("const color = props.color ?? theme.crosshairColor;");
    expect(MARKS).toContain("stroke={color}");
  });

  it("names the grey the rule falls back to in both themes", () => {
    expect(THEME).toContain("crosshairColor: \"#9ca3af\"");
    expect(THEME).toContain("crosshairColor: \"#6b7280\"");
    expect(PAGE_FLAT).toContain("the theme's crosshair grey");
    expect(PAGE_FLAT).toContain("#9ca3af");
    expect(PAGE_FLAT).toContain("#6b7280");
  });

  it("has the tone names the example reaches for, one of which is not a CSS colour", () => {
    expect(THEME).toContain('emerald: "#10b981"');
    expect(THEME).toContain('violet: "#8b5cf6"');
    expect(PAGE_FLAT).toContain("paints CSS violet");
    expect(PAGE_FLAT).toContain("the milestone one is the invisible one");
  });

  it("keeps the band's own fallback colour a fact the page states", () => {
    expect(MARKS).toContain(': "#8b5cf6";');
    expect(PAGE_FLAT).toContain("its colour falls back to the kit's first palette entry, #8b5cf6");
    expect(EXAMPLE).toContain('color="teal"');
    expect(EXAMPLE).toContain('label="Slow quarter"');
    expect(MARKS).toContain('data-chart-feature="refband"');
    expect(MARKS).toContain('data-chart-feature="refline"');
    expect(ANNOTATION).toContain('data-chart-feature="annotation"');
  });
});

describe("the defaults the page quotes", () => {
  it("dashes the rule at four and four", () => {
    expect(MARKS).toContain("const dash = props.dash ?? [4, 4];");
    expect(PROPS).toContain("Dash pattern. Default [4, 4]");
    expect(PAGE_FLAT).toContain("dashed by default, at dash={[4, 4]}");
  });

  it("fades a band to a tenth", () => {
    expect(MARKS).toContain("const opacity = props.opacity ?? 0.1;");
    expect(PROPS).toContain("Fill opacity. Default 0.1");
    expect(PAGE_FLAT).toContain("A band fills at opacity={0.1}");
  });

  it("needs both edges before a band exists at all", () => {
    expect(MARKS).toContain("if (px1 !== null && px2 !== null)");
    expect(MARKS).toContain("else if (py1 !== null && py2 !== null)");
    expect(MARKS).toContain("if (renderer !== \"svg\" || !rect) return null;");
    expect(PAGE_FLAT).toContain("A band with one edge and no other is not a thin band; it is absent.");
  });
});

describe("the labels a rule writes whether or not you asked", () => {
  it("invents a label for a vertical rule out of its x value", () => {
    expect(MARKS).toContain(
      "const label = props.label ?? (props.x !== undefined ? formatXLabel(ctx, props.x) : undefined);",
    );
    expect(MARKS).toContain("return String(x);");
    expect(MARKS).toContain("return Number.isNaN(d.getTime()) ? String(x) : formatFullDate(d);");
    expect(PAGE_FLAT).toContain("A rule given x and no label still writes one");
  });

  it("spells the weekday in full and the month short, as the page says", () => {
    expect(SCALES).toContain("${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}");
    const weekdays = SCALES.slice(SCALES.indexOf("WEEKDAYS"), SCALES.indexOf("WEEKDAYS") + 400);
    expect(weekdays).toContain('"Sunday"');
    expect(weekdays).toContain('"Monday"');
    const months = SCALES.slice(SCALES.indexOf("const MONTHS"), SCALES.indexOf("const MONTHS") + 400);
    expect(months).toContain('"Jan"');
    expect(months).not.toContain('"January"');
    expect(PAGE_FLAT).toContain("spells the weekday in full and the month short");
  });

  it("puts that pill below the plot, over the axis strip", () => {
    expect(MARKS).toContain("y={area.y + area.height + 4}");
    expect(PAGE_FLAT).toContain("over the strip the x-axis labels live in");
  });

  it("writes nothing for a horizontal rule with no label", () => {
    expect(PAGE_FLAT).toContain("A rule given y and no label writes nothing.");
  });

  it("reads one of the three label positions and treats the other two alike", () => {
    expect(PROPS).toContain('labelPosition?: "start" | "end" | "center"');
    expect(MARKS.match(/labelPosition === "start"/gu)).toHaveLength(3);
    expect(MARKS).not.toContain('labelPosition === "center"');
    expect(MARKS).not.toContain('labelPosition === "end"');
    expect(PAGE_FLAT).toContain('only "start" is read');
    expect(PAGE_FLAT).toContain('"center" paints at the end');
  });

  it("paints a cross when given x and y without a second endpoint", () => {
    expect(MARKS_SQ).toContain(
      "props.x !== undefined && props.y !== undefined && props.x2 !== undefined && props.y2 !== undefined;",
    );
    expect(MARKS.match(/<line\b/gu)).toHaveLength(3);
    expect(MARKS).toContain("{!seg && px !== null && (");
    expect(MARKS).toContain("{!seg && py !== null && (");
    expect(PAGE_FLAT).toContain("one vertical rule and one horizontal one, each with its own label");
  });

  it("strokes both rules with the unresolved colour and writes the label in theme grey", () => {
    expect(MARKS.match(/stroke=\{color\}/gu)).toHaveLength(3);
    expect(MARKS.match(/fill=\{theme\.subtleText\}/gu)).toHaveLength(2);
    expect(PAGE_FLAT).toContain(
      "a horizontal rule writes its label above the rule whether or not the rule can be seen",
    );
  });
});

describe("the root, not the mark, decides what sits where", () => {
  it("sends the band to the back layer with the two axes", () => {
    const branch = ROOT.slice(
      ROOT.indexOf("el.type === reg?.XAxis"),
      ROOT.indexOf("el.type === reg?.XAxis") + 260,
    );
    expect(branch).toContain("reg?.ReferenceBand");
    expect(branch).toContain("backChildren.push(c)");
    expect(ROOT).toContain("el.type === reg?.Annotation");
    expect(MARKS).toContain('ctx.registerDraw(id, fn, "back")');
    expect(PAGE_FLAT).toContain("paints it in the back layer");
    expect(PAGE_FLAT).toContain("painted with the band rather than above it");
  });

  it("lays the cards out together, first fit in document order", () => {
    expect(ROOT).toContain("__chartAnnotationToken");
    expect(ROOT).toContain("layoutAnnotationCards(");
    expect(LAYOUT).toContain("candidateSides(inp.placement)");
    expect(LAYOUT).toContain("placed.some((p) => overlaps(p, rect, ANNOTATION_GAP))");
    expect(LAYOUT).toContain("for (let i = 0; i < 24; i++)");
    expect(PAGE_FLAT).toContain("placement is a preference, not a promise");
    expect(PAGE_FLAT).toContain("in the order they were written");
  });

  it("draws the leader by default and re-anchors it to the side the card got", () => {
    expect(ANNOTATION.match(/props\.leaderLine !== false/gu)).toHaveLength(2);
    expect(ANNOTATION).toContain("leaderAnchor(cardRect, px)");
    expect(PROPS).toContain("Dashed leader line from the dot to the card. Default true.");
    expect(PAGE_FLAT).toContain("the leader is on by default");
    expect(PAGE_FLAT).toContain("leader that leaves upward");
  });

  it("sizes the card from its longer line, and tones only the dot and the value", () => {
    expect(ANNOTATION).toContain("PAD_X * 2 +");
    expect(ANNOTATION).toContain("* 7.2;");
    expect(ANNOTATION).toContain("const PAD_X = 10;");
    expect(ANNOTATION).toContain("fill={tone}");
    expect(ANNOTATION).toContain("fill={theme.subtleText}");
    expect(PAGE_FLAT).toContain("the longer of title and value");
  });
});

describe("none of it answers a pointer or a key", () => {
  it("writes pointerEvents none on all three groups", () => {
    expect(MARKS.match(/pointerEvents="none"/gu)).toHaveLength(2);
    expect(ANNOTATION).toContain('pointerEvents="none"');
    expect(PAGE_FLAT).toContain('write pointerEvents="none"');
    expect(PAGE_FLAT).toContain("never the mark underneath it");
  });

  it("has no key handling anywhere in the mark modules, and the page says so", () => {
    const KEY_HANDLING = /onKeyDown|onKeyUp|onKeyPress|tabIndex|\.focus\(/gu;
    expect(MARKS.match(KEY_HANDLING)).toBeNull();
    expect(ANNOTATION.match(KEY_HANDLING)).toBeNull();
    expect(LAYOUT.match(KEY_HANDLING)).toBeNull();
    expect(MARKS).not.toContain("<button");
    expect(ANNOTATION).not.toContain("<button");
    expect(LEGEND).toContain("<button");
    expect(PAGE_FLAT).toContain("no key handler and no tabIndex");
    expect(PAGE_FLAT).toContain("its legend button");
  });
});

describe("the page is prose, not plumbing", () => {
  it("ships no playground and no props table, as an exempt page should", () => {
    expect(PAGE).not.toContain("<Playground");
    expect(PAGE).not.toContain("PlaygroundConfig");
    expect(PAGE).not.toContain("<PropsTable");
    expect(PAGE).not.toContain("usePlayground");
  });

  it("keeps the header honest about what the marks are", () => {
    const header = PAGE.match(/description="([^"]*)"/u)?.[1] ?? "";
    expect(flat(header)).toContain("Chrome painted on the plot rather than beside it");
    expect(flat(header)).toContain("none of them answers the pointer");
  });

  it("carries no source citation in any reader-facing string", () => {
    const texts = readerText();
    expect(texts.length).toBeGreaterThan(20);
    for (const text of texts) {
      expect(hasCitation(text), text.slice(0, 80)).toBe(false);
    }
  });

  it("quotes only prop names the kit really declares", () => {
    const named = [
      "x1",
      "x2",
      "y1",
      "y2",
      "labelPosition",
      "placement",
      "title",
      "value",
      "tone",
      "color",
    ];
    for (const name of named) {
      expect(PAGE, name).toContain(`<C>${name}</C>`);
      expect(PROPS, name).toContain(`  ${name}?:`);
    }
  });
});
