/**
 * The Truncated Text page's promises, checked against the files that keep them.
 *
 * This component is four props wide and the rest of its behaviour belongs to
 * somebody else, so the test has two jobs the page cannot do for itself. Everything
 * the tables claim must be in `TruncatedText.tsx` or in `TooltipWrapper.tsx`,
 * whichever of the two actually writes it — including the absence of a rest spread,
 * which is a promise about what the component will *not* do with your props. And
 * every quoted line is compared with the file it is quoted from, because the whole
 * argument of this page is that the interesting half of the component is the code
 * it does not expose.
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
  DEMO_DELAY,
  EMPTY_FACTS,
  ENGLISH_ONLY,
  EXCERPT_GROUPS,
  FACT_LABELS,
  FRAME_DEFAULT,
  FRAME_MAX,
  FRAME_MIN,
  NEVER_TRANSLATED,
  TEXT_KEYLESS,
  TEXT_KEYS,
  TEXT_TABLES,
  factRowsOf,
} from "./truncatedTextFixture";
import {
  FIELDS,
  GROUPS,
  TRUNCATED_TEXT_CONFIG,
  hintFor,
  truncatedTextCode,
} from "./truncatedTextPlayground";
import type { PlaygroundState } from "../../shared/playground";

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const componentFile = read("../../../../../../react/src/components/TruncatedText.tsx");
const wrapperFile = read("../../../../../../react/src/components/TooltipWrapper.tsx");
const placementFile = read("../../../../../../common/tooltip/placement.ts");
const tokensFile = read("../../../../../../common/tooltip/tokens.ts");
const pageCode = read("./TruncatedTextPage.tsx");
const stageCode = read("./TruncatedTextPlayground.tsx");

const EXAMPLES = ["Truncation", "Elements", "Wrapper", "Sides"] as const;

const exampleCode = (name: string): string => read(`./examples/${name}.tsx`);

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
    FIELDS.filter((field) => !field.when || field.when(overrides)).map((field) => [
      field.id,
      field.default,
    ]),
  ) as PlaygroundState),
  ...overrides,
});

const codeOf = (overrides: PlaygroundState): string => {
  const state = stateWith(overrides);
  return truncatedTextCode({
    state,
    data: {},
    h: createEmitter(TRUNCATED_TEXT_CONFIG, state),
  });
};

/** The declared prop names of the component, straight off its interface. */
const declaredProps = (): string[] => {
  const block = componentFile.match(/(?:interface|type) TruncatedTextProps[^{]*\{([\s\S]*?)\n\}/);
  if (!block) throw new Error("no TruncatedTextProps to read");
  return Array.from(block[1].matchAll(/^\s{2}([A-Za-z_$][\w$]*)\??\s*:/gm)).map((each) => each[1]);
};

/* ------------------------------------------------- the tables against source */

describe("the props tables are the source files", { timeout: 30000 }, () => {
  it("names only props the component itself declares, and all of them", () => {
    const declared = declaredProps();
    expect(declared.sort()).toEqual(
      ["as", "className", "delay", "noWrapper", "text", "tooltipPosition"],
    );
    const own = TEXT_TABLES[0].map((row) => row.name.split(" ")[0]);
    for (const name of own.filter((each) => !each.startsWith("…"))) {
      const pattern = new RegExp(`\\b${name}\\s*[?:]`);
      expect(pattern.test(componentFile), `TruncatedText.tsx has no ${name}`).toBe(true);
    }
    for (const name of declared) {
      expect(own, `${name} is declared but not in the table`).toContain(name);
    }
  });

  it("keeps the props that belong to the tooltip out of the component's table", () => {
    const own = TEXT_TABLES[0].map((row) => row.name);
    for (const foreign of ["variant", "disabled", "offset", "margin", "boundary"]) {
      expect(own.some((name) => name.startsWith(foreign)), `${foreign} is not this one's`).toBe(
        false,
      );
      const pattern = new RegExp(`\\b${foreign}\\s*[?:]`);
      expect(pattern.test(componentFile), `${foreign} is not in TruncatedText.tsx`).toBe(false);
      expect(pattern.test(wrapperFile), `${foreign} is the wrapper's`).toBe(true);
    }
  });

  it("attributes the element row to whichever file actually writes it", () => {
    for (const row of [...TEXT_TABLES[1], ...TEXT_TABLES[2]]) {
      const bare = row.name.replace(/\([^)]*\)/g, " ");
      for (const name of bare.split(/[ ,/]+/).filter(Boolean)) {
        if (name.startsWith("…") || name.length < 3) continue;
        const pattern = new RegExp(`\\b${name.replace(/[^\w-]/g, "")}\\b`);
        expect(
          pattern.test(componentFile) || pattern.test(wrapperFile),
          `${name} is written by neither file`,
        ).toBe(true);
      }
    }
  });

  it("says the truth about the rest spread by not having one", () => {
    expect(componentFile).not.toMatch(/\.\.\.\s*(rest|props|others?)\b/);
    expect(TEXT_TABLES[0].some((row) => row.name.startsWith("…"))).toBe(true);
  });

  it("quotes defaults that are in the code, not in the docs", () => {
    for (const [pattern, label] of [
      [/\bdelay = 2000\b/, "delay"],
      [/as: Tag = "div"/, "as"],
      [/tooltipPosition = "top"/, "tooltipPosition"],
      [/noWrapper = false/, "noWrapper"],
    ] as const) {
      expect(pattern.test(componentFile), `the component does not default ${label}`).toBe(true);
    }
    const rows = new Map(TEXT_TABLES[0].map((row) => [row.name, row.default]));
    expect(rows.get("delay")).toContain("2000");
    expect(rows.get("as")).toContain("div");
    expect(rows.get("tooltipPosition")).toContain("top");
  });

  it("quotes the wrapper's defaults from the wrapper", () => {
    for (const pattern of [/\bdelay = 1000\b/, /position = "top"/, /variant = "surface"/, /\boffset = 8\b/, /\bmargin = 8\b/]) {
      expect(pattern.test(wrapperFile), `the wrapper does not default ${pattern}`).toBe(true);
    }
    const variant = TEXT_TABLES[2].find((row) => row.name === "variant");
    expect(variant?.type).toContain("surface");
    const offset = TEXT_TABLES[2].find((row) => row.name === "offset");
    expect(offset?.default).toBe("8");
    const margin = TEXT_TABLES[2].find((row) => row.name === "margin");
    expect(margin?.default).toBe("8");
  });

  it("lists the sides and the variants the models actually declare", () => {
    expect(placementFile).toContain('export const TOOLTIP_POSITIONS = ["top", "bottom", "left", "right"] as const;');
    expect(tokensFile).toContain('export const TOOLTIP_VARIANTS = ["surface", "inverted"] as const;');
    const side = TEXT_TABLES[0].find((row) => row.name === "tooltipPosition");
    expect(side?.type).toContain("TooltipPosition");
  });
});

/* ------------------------------------------------------ the quoted lines */

describe("the quoted lines are verbatim", { timeout: 30000 }, () => {
  it("takes every line from the file its header names", () => {
    let quoted = 0;
    for (const [name, lines, file] of EXCERPT_GROUPS) {
      const source = read(`../../../../../../${file}`);
      expect(lines[0], `${name} has no header`).toBe(`// ${file}`);
      for (const line of lines.slice(1)) {
        expect(line.trim().length, `${name} quotes a blank line`).toBeGreaterThan(0);
        expect(source.includes(line), `${file} does not contain: ${line}`).toBe(true);
        expect(hasCitation(line), `${name} quotes a citation`).toBe(false);
        quoted += 1;
      }
    }
    expect(quoted).toBeGreaterThan(50);
  });

  it("quotes the measurement, the tab stop and the clone, which is the page's argument", () => {
    expect(componentFile).toContain("if (el.isConnected) setTruncated(el.scrollWidth > el.clientWidth);");
    expect(componentFile).toContain("const observer = new ResizeObserver(check);");
    expect(componentFile).toContain("tabIndex={truncated ? 0 : undefined}");
    expect(wrapperFile).toContain('"aria-describedby": visible && text ? tooltipId : undefined,');
    expect(wrapperFile).toContain("onMouseEnter: handleMouseEnter,");
    expect(wrapperFile).toContain("onFocus: handleFocus,");
    expect(componentFile).toContain("if (noWrapper) return inner;");
  });
});

/* ------------------------------------------------------------ the Code view */

describe("the Code view prints what the reader described", { timeout: 30000 }, () => {
  it("imports the component and hands it the label and a quicker delay", () => {
    const printed = codeOf({});
    expect(printed).toContain("TruncatedText");
    expect(printed).toContain(`text="${APP_COPY.digest}"`);
    expect(printed).toContain(`delay={${DEMO_DELAY}}`);
    expect(printed).toContain("<TruncatedText");
    expect(printed).not.toMatch(/prop=\{/);
  });

  it("keeps the documented defaults out of the printed element", () => {
    const printed = codeOf({ as: "div", tooltipPosition: "top", noWrapper: false, delay: 2000 });
    expect(printed).not.toContain("as=");
    expect(printed).not.toContain("tooltipPosition=");
    expect(printed).not.toContain("noWrapper");
    expect(printed).not.toContain("delay=");
  });

  it("says the departures, in the component's own words", () => {
    expect(codeOf({ as: "span" })).toContain('as="span"');
    expect(codeOf({ as: "p" })).toContain('as="p"');
    expect(codeOf({ tooltipPosition: "left" })).toContain('tooltipPosition="left"');
    expect(codeOf({ noWrapper: true })).toContain("noWrapper");
    expect(codeOf({ className: "min-w-0 flex-1" })).toContain('className="min-w-0 flex-1"');
    expect(codeOf({ delay: 1000 })).toContain("delay={1000}");
  });

  it("never prints a stage lever or a prop the component cannot receive", () => {
    const printed = codeOf({
      width: 640,
      frame: "row",
      neighbour: true,
      siblingShrink: false,
    });
    for (const word of ["width", "frame", "neighbour", "sibling", "variant", "boundary", "offset"]) {
      expect(printed, `${word} reached the snippet`).not.toContain(`${word}=`);
    }
  });

  it("keeps the file name the stage says it has", () => {
    expect(stageCode).toContain('filename="RowLabel.tsx"');
    expect(stageCode).toContain("TRUNCATED_TEXT_CONFIG");
  });
});

/* ----------------------------------------------------------- the keyboard */

describe("the keyboard table is the source file", { timeout: 30000 }, () => {
  it("binds no key in either file, so nothing else can be tabulated", () => {
    for (const [file, source] of [
      ["TruncatedText.tsx", componentFile],
      ["TooltipWrapper.tsx", wrapperFile],
    ] as const) {
      expect(source, `${file} binds a key handler`).not.toMatch(
        /onKeyDown|onKeyUp|onKeyPress|KeyboardEvent|addEventListener\("key/,
      );
    }
  });

  it("lists the tab stop the component writes, and only that", () => {
    expect(componentFile).toContain("tabIndex={truncated ? 0 : undefined}");
    expect(TEXT_KEYS.map((each) => each.keys.join("+"))).toEqual(["Tab", "Shift+Tab"]);
    for (const binding of TEXT_KEYS) {
      expect(binding.action, "the binding explains itself").not.toBe("");
      expect(hasCitation(String(binding.action)), "no citation in a key row").toBe(false);
    }
  });

  it("says plainly which keys do nothing, and means it", () => {
    expect(TEXT_KEYLESS.length).toBeGreaterThan(2);
    for (const binding of TEXT_KEYLESS) {
      for (const key of binding.keys) {
        const literal = new RegExp(`"${key}"|'${key}'`);
        expect(componentFile, `TruncatedText.tsx mentions "${key}"`).not.toMatch(literal);
        expect(wrapperFile, `TooltipWrapper.tsx mentions "${key}"`).not.toMatch(literal);
      }
    }
  });
});

/* --------------------------------------------------------- internationalization */

describe("the internationalization topic is the catalogs", { timeout: 30000 }, () => {
  it("asks the dictionary for nothing in either file", () => {
    for (const [file, source] of [
      ["TruncatedText.tsx", componentFile],
      ["TooltipWrapper.tsx", wrapperFile],
    ] as const) {
      expect(source, `${file} reaches for a translation module`).not.toMatch(
        /useKitT|useTranslation|kit-i18n|t\(\s*"kit\./,
      );
    }
  });

  it("has no namespace of its own in any catalog, under any name it has had", () => {
    expect(NEVER_TRANSLATED).toEqual([
      "kit.truncatedText",
      "kit.tooltip",
      "kit.tooltipWrapper",
    ]);
    for (const [name, catalog] of CATALOGS) {
      for (const namespace of NEVER_TRANSLATED) {
        expect(catalogValue(catalog, namespace), `${namespace} turned up in ${name}`).toBeUndefined();
      }
    }
  });

  it("has nothing of its own to keep English", () => {
    expect(ENGLISH_ONLY).toHaveLength(0);
    expect(pageCode).toContain("ENGLISH_ONLY");
  });

  it("leaves the ellipsis and the direction to the browser", () => {
    expect(componentFile).not.toContain("…");
    expect(wrapperFile).not.toContain("…");
    expect(componentFile).toContain('"truncate"');
    expect(placementFile).not.toMatch(/\bdir\b|direction|rtl/);
    expect(wrapperFile).not.toMatch(/\bdir\b|direction|rtl/);
  });
});

/* --------------------------------------------------------------- the examples */

describe("the examples keep the page's promises", { timeout: 30000 }, () => {
  it("exists in four files, each mounting the component", () => {
    for (const name of EXAMPLES) {
      const source = exampleCode(name);
      expect(source, `${name} has no default export`).toMatch(/export default function/);
      expect(source, `${name} does not mount the component`).toContain("<TruncatedText");
      expect(source, `${name} forgets the delay`).toContain("delay={300}");
    }
  });

  it("keeps source citations out of every comment in every one of them", () => {
    for (const name of EXAMPLES) {
      for (const line of exampleCode(name).split("\n")) {
        const comment = line.trim();
        if (!comment.startsWith("//") && !comment.startsWith("*") && !comment.startsWith("/*")) continue;
        expect(hasCitation(comment), `${name}: ${comment}`).toBe(false);
      }
    }
  });

  it("shows the wrapper leaving, and the row overflowing without it", () => {
    const source = exampleCode("Wrapper");
    expect(source).toContain("noWrapper");
    expect(source).toContain('className="min-w-0 flex-1"');
    expect(source).toContain("overflow-x-auto");
  });

  it("keeps the in-sentence span free of a block element", () => {
    const source = exampleCode("Elements");
    expect(source).toContain('as="span"');
    expect(source).toMatch(/as="span"[\s\S]{0,160}noWrapper/);
    const markup = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    const paragraphs = markup.split(/<p\b/).slice(1).map((chunk) => chunk.split("</p>")[0]);
    expect(paragraphs.length).toBeGreaterThan(0);
    for (const paragraph of paragraphs) {
      expect(paragraph, "a block element is nested in a paragraph").not.toContain("<div");
    }
  });

  it("puts one label on each of the four sides", () => {
    const source = exampleCode("Sides");
    expect(source).toContain('(["top", "bottom", "left", "right"] as const)');
    expect(source).toContain("tooltipPosition={side}");
  });

  it("still shows the row the page opened with", () => {
    const source = exampleCode("Truncation");
    expect(source).toContain("w-64");
    expect(pageCode).toContain("Only when cut off");
  });
});

/* ------------------------------------------------------- the column and hints */

describe("the control column prints honestly", { timeout: 30000 }, () => {
  it("declares every field against a prop that exists", () => {
    for (const field of FIELDS) {
      if (typeof field.prop !== "string") continue;
      const pattern = new RegExp(`\\b${field.prop}\\s*[?:]`);
      expect(pattern.test(componentFile), `the column prints ${field.prop}`).toBe(true);
    }
    const printed = FIELDS.filter((field) => typeof field.prop === "string").map(
      (field) => field.prop as string,
    );
    expect(printed.sort()).toEqual(
      ["as", "className", "delay", "noWrapper", "text", "tooltipPosition"].sort(),
    );
  });

  it("holds the kit's own defaults as the value the emitter stays quiet at", () => {
    const rows = new Map(FIELDS.map((field) => [field.id, field]));
    // `delay` is the one knob whose default the docs disagree with the code over:
    // the component says 2000, the page demos 300, and `docDefault` is what keeps
    // the printed snippet honest about which of the two is the documented one.
    expect(rows.get("delay")?.default).toBe(DEMO_DELAY);
    expect(rows.get("delay")?.docDefault).toBe(2000);
    expect(rows.get("as")?.default).toBe("div");
    expect(rows.get("tooltipPosition")?.default).toBe("top");
    expect(rows.get("noWrapper")?.default).toBe(false);
    // The engine stays quiet at `docDefault ?? default`, so a field whose default
    // is the kit's own has to print nothing at all — that is how the two agree.
    const quiet = codeOf({ as: "div", tooltipPosition: "top", noWrapper: false, delay: 2000 });
    expect(quiet).not.toContain("as=");
    expect(quiet).not.toContain("tooltipPosition=");
    expect(quiet).not.toContain("noWrapper");
    expect(quiet).not.toContain("delay=");
  });

  it("keeps the rails the fixture sets for the box", () => {
    const width = FIELDS.find((field) => field.id === "width");
    expect(width?.default).toBe(FRAME_DEFAULT);
    expect((width as unknown as { min: number }).min).toBe(FRAME_MIN);
    expect((width as unknown as { max: number }).max).toBe(FRAME_MAX);
    expect(GROUPS.map((group) => group.id)).toEqual(["content", "element", "tooltip", "page"]);
  });

  it("has a hint for every state, and none of them cites a line number", () => {
    for (const state of [
      {},
      { noWrapper: true },
      { frame: "row" },
      { frame: "row", neighbour: true },
      { text: "short" },
      { width: FRAME_MAX },
      { delay: 2000 },
      { tooltipPosition: "left" },
    ] as PlaygroundState[]) {
      const hint = hintFor(stateWith(state));
      expect(hint.length, "every state gets a sentence").toBeGreaterThan(20);
      expect(hasCitation(hint), hint).toBe(false);
    }
  });

  it("reports every fact label with a row of its own", () => {
    const labels = Object.values(FACT_LABELS);
    expect(labels).toHaveLength(11);
    const printed = new Set(factRowsOf(EMPTY_FACTS).map((row) => row.label));
    for (const label of labels) expect(printed.has(label), label).toBe(true);
    expect(printed.size).toBe(labels.length);
  });
});
