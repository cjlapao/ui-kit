/**
 * Guards for the Breakdown Card playground's Code view, and for every claim this
 * page makes about the component.
 *
 * Three sources of truth, none of them memory: what `breakdownCardCode` really
 * prints, what `BreakdownCardProps` really declares in
 * `react/src/components/BreakdownCard.tsx`, and what the chart really does in
 * `react/src/components/chart/react/*` — which is where the uncomfortable findings
 * live: the donut is named with the chart's fallback word, the card's own strings
 * are in none of the five dictionaries, and the `tone` comment still promises a
 * default the code does not implement.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PropDoc } from "../../shared/A11ySections";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  BREAKDOWN_FIELDS,
  BREAKDOWN_GROUPS,
  LOCALE_LABEL,
  breakdownCardCode,
  breakdownConfig,
  printedAttributes,
} from "./breakdownCardPlayground";
import {
  BREAKDOWN_CARD_PROPS,
  BREAKDOWN_DRAWN_PROPS,
  BREAKDOWN_KEYS,
  BREAKDOWN_KEYLESS,
  BREAKDOWN_LABELS,
  BREAKDOWN_PART_PROPS,
  CORNER_RADIUS,
  CTA_ICON,
  DATASETS,
  DONUT_FALLBACK_NAME,
  DONUT_HEIGHT_PX,
  GRID_COLS,
  HARD_CODED_COPY,
  HEADLINE,
  INNER_RADIUS,
  LITERALS_EXCERPTS,
  LOG_EMPTY_TEXT,
  PAD_ANGLE,
  PARTS_SUFFIX,
  PIE_CENTER_LABEL,
  SHARE_SUFFIX,
  SKELETON_BAR_START,
  SKELETON_BAR_STEP,
  SKELETON_MAX_ROWS,
  SKELETON_MIN_ROWS,
  STAGE_HINT,
  STRIP_CAPTION,
  SURFACE_TO_BUTTON,
  captionOf,
  type StageFacts,
} from "./breakdownCardFixture";
import { hintFor } from "./BreakdownCardPlayground";

import budgetSplitCode from "./examples/BudgetSplit.tsx?raw";
import leadsBySourceCode from "./examples/LeadsBySource.tsx?raw";
import loadingShapeCode from "./examples/LoadingShape.tsx?raw";
import nothingToSplitCode from "./examples/NothingToSplit.tsx?raw";
import plainValuesCode from "./examples/PlainValues.tsx?raw";
import pageCode from "./BreakdownCardPage.tsx?raw";
import stageCode from "./BreakdownCardPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of BREAKDOWN_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  Object.assign(state, changes);
  // The deck control writes three fields at once in the browser; a hand-built
  // state owes the snippet the same coherence, or it would print a heading that
  // talks about cloud spend above a deck of leads.
  if (typeof state["dataset"] === "string" && changes["title"] === undefined) {
    state["title"] = DATASETS[state["dataset"] as keyof typeof DATASETS].title;
  }
  if (typeof state["dataset"] === "string" && changes["caption"] === undefined) {
    state["caption"] = DATASETS[state["dataset"] as keyof typeof DATASETS].caption;
  }
  return state as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return breakdownCardCode({
    state,
    data: {},
    h: createEmitter(breakdownConfig, state),
  });
};

/** The element itself, from `<BreakdownCard` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<BreakdownCard[\s/>]/.exec(code);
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
    if (depth === 0 && code.startsWith("/>", index))
      return code.slice(match.index, index + 2);
  }
  throw new Error("the printed card never closes");
};

const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] =>
  attrNames(tagOf(changes));

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const kit = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return kit
    ? kit[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
};

/** The names a snippet declares: consts at any indent, and both halves of every hook. */
const declaredIn = (changes: Partial<PlaygroundState> = {}): string[] => {
  const code = snippet(changes);
  const consts = [...code.matchAll(/^\s*const ([A-Za-z][A-Za-z0-9_]*)\b/gm)].map(
    (m) => m[1],
  );
  const hooks = [...code.matchAll(/const \[([^\]]+)\] =/g)].flatMap((m) =>
    m[1].split(",").map((name) => name.trim()),
  );
  return [...consts, ...hooks];
};

/** Code with every string literal emptied, so copy never reads as an identifier. */
const stripped = (code: string): string =>
  code
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/`(?:[^`\\]|\\.)*`/g, "``");

/** Whitespace is layout here, not content: what matters is the sequence of words. */
const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The attribute names a printed tag carries: braces emptied, strings emptied,
 *  and the element's own name dropped — a component is not a prop. */
const attrNames = (tag: string): string[] => {
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    flat += depth === 0 ? char : " ";
  }
  const names: string[] = [];
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)(?:=|(?=\s)|(?=\/\>))/g;
  let found: RegExpExecArray | null;
  while ((found = pattern.exec(flat.slice(flat.indexOf(" ") + 1)) ?? null))
    names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

/** The words inside a documented row, whatever element it was written as. */
const textOf = (node: unknown): string => {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  const props = (node as { props?: { children?: unknown } }).props;
  return props ? textOf(props.children) : "";
};

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { dataset: "leads" },
  { dataset: "empty" },
  { dataset: "leads", format: false },
  { format: false },
  { stats: false },
  { cta: false },
  { report: false },
  { cta: false, report: false },
  { ctaVariant: "solid" },
  { ctaVariant: "link", dataset: "leads" },
  { loading: true },
  { loading: true, dataset: "empty" },
  { loading: true, stats: false },
  { variant: "tonal" },
  { variant: "tonal", ctaVariant: "soft" },
  { tone: "sky" },
  { tone: "none" },
  { padding: "xl" },
  { corner: "rounded-lg" },
  { raisedSurface: true },
  { language: "de" },
  { language: "fr", dataset: "leads" },
  { title: "Costs by team", caption: "this quarter only" },
  { caption: "" },
  {
    dataset: "leads",
    variant: "tonal",
    tone: "emerald",
    padding: "none",
    corner: "rounded-xl",
    raisedSurface: true,
    language: "de",
    ctaVariant: "ghost",
  },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/BreakdownCard.tsx");
const chartRoot = (): string =>
  read("../../../../../../react/src/components/chart/react/ChartRoot.tsx");
const pieCenter = (): string =>
  read("../../../../../../react/src/components/chart/react/features/PieCenter.tsx");
const hover = (): string =>
  read("../../../../../../react/src/components/chart/react/features/Hover.tsx");
const themeSource = (): string => read("../../../../../../common/theme/Theme.ts");

/** The keys one exported interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const start = source.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??:/gm)].map((m) => m[1]);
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
  ["en", EN_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

const EXAMPLES: [string, string][] = [
  ["BudgetSplit.tsx", budgetSplitCode],
  ["LeadsBySource.tsx", leadsBySourceCode],
  ["LoadingShape.tsx", loadingShapeCode],
  ["PlainValues.tsx", plainValuesCode],
  ["NothingToSplit.tsx", nothingToSplitCode],
];

/** Whether the reader asked for a provider around the card. */
const importsProvider = (settings: Partial<PlaygroundState>): boolean =>
  (settings["language"] ?? "en") !== "en";

/* ------------------------------------------------------ the snippet compiles */

describe("what the snippet prints compiles", () => {
  it("transpiles every setting of the knobs without a single diagnostic", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.ESNext,
        },
        reportDiagnostics: true,
        fileName: "BreakdownCardDemo.tsx",
      });
      expect(
        (result.diagnostics ?? []).map((d) => d.messageText),
        `settings ${JSON.stringify(settings)}`,
      ).toEqual([]);
    }
  });

  it("prints one import line with the types trailing, and react only when it reports", () => {
    const lines = snippet({ language: "de" })
      .split("\n")
      .filter((line) => line.startsWith("import "));
    expect(lines).toEqual([
      'import { BreakdownCard, I18nProvider, type BreakdownItem, type BreakdownStat } from "@cjlapao/ui-kit";',
      'import { useState } from "react";',
    ]);
    expect(snippet({ stats: false })).toContain(
      'import { BreakdownCard, type BreakdownItem } from "@cjlapao/ui-kit";',
    );
    expect(snippet({ report: false })).not.toContain('from "react"');
    expect(snippet({ cta: false })).not.toContain('from "react"');
  });

  it("names the strip's type only when there is a strip to type", () => {
    expect(kitImports({})).toContain("type BreakdownStat");
    expect(kitImports({ stats: false })).not.toContain("type BreakdownStat");
    for (const settings of MATRIX) {
      expect(kitImports(settings)).toContain("type BreakdownItem");
      expect(kitImports(settings)).toContain("BreakdownCard");
    }
  });
});

/* --------------------------------------------------- the tag tells the truth */

describe("the printed tag", () => {
  it("names no attribute the component does not accept", () => {
    const allowed = new Set([
      ...declaredKeys(component(), "BreakdownCardProps"),
      ...printedAttributes(),
    ]);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(allowed.has(name), `${name} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("prints exactly the caller's side of the card at the documented defaults", () => {
    expect(attributesOf({})).toEqual([
      "title",
      "caption",
      "items",
      "stats",
      "ctaLabel",
      "onCta",
    ]);
  });

  it("adds exactly the attribute a knob stands for, and no other", () => {
    const adds: [Partial<PlaygroundState>, string][] = [
      [{ loading: true }, "loading"],
      [{ variant: "tonal" }, "variant"],
      [{ tone: "sky" }, "tone"],
      [{ padding: "xl" }, "padding"],
      [{ corner: "rounded-lg" }, "corner"],
      [{ raisedSurface: true }, "raisedSurface"],
      [{ ctaVariant: "solid" }, "ctaVariant"],
    ];
    for (const [settings, name] of adds) {
      expect(attributesOf(settings), JSON.stringify(settings)).toContain(name);
    }
    // A card wearing its own defaults does not recite them.
    expect(attributesOf({})).not.toContain("variant");
    expect(attributesOf({ tone: "none" })).not.toContain("tone");
    expect(attributesOf({ corner: "auto" })).not.toContain("corner");
    expect(attributesOf({ padding: "md" })).not.toContain("padding");
  });

  it("keeps the button's props together, so no card is a button with no label", () => {
    for (const settings of MATRIX) {
      const names = attributesOf(settings);
      const hasButton = names.includes("ctaLabel");
      expect(names.includes("onCta"), JSON.stringify(settings)).toBe(
        hasButton && settings["report"] !== false,
      );
      // A variant is a property of a button that exists.
      expect(names.includes("ctaVariant"), JSON.stringify(settings)).toBe(
        hasButton && settings["ctaVariant"] !== undefined && settings["ctaVariant"] !== "auto",
      );
    }
    expect(attributesOf({ cta: false, ctaVariant: "solid" })).not.toContain("ctaVariant");
    expect(attributesOf({ cta: false, report: true })).not.toContain("onCta");
  });

  it("prints the two boolean props bare, which is what TSX wants", () => {
    expect(tagOf({ loading: true })).toContain("\n        loading\n");
    expect(tagOf({ raisedSurface: true })).toContain("\n        raisedSurface\n");
    expect(snippet({ loading: true })).not.toContain("loading={true}");
    expect(snippet({ raisedSurface: true })).not.toContain("raisedSurface={true}");
  });

  it("leaves an empty caption out of the tag rather than printing an empty string", () => {
    expect(attributesOf({ caption: "" })).not.toContain("caption");
    expect(snippet({ caption: "" })).not.toContain('caption=""');
    expect(snippet({ caption: "this quarter only" })).toContain(
      'caption="this quarter only"',
    );
  });

  it("keeps every printed value inside a union the kit really declares", () => {
    const theme = squash(themeSource());
    const surface = /SURFACE_VARIANTS[^=]*= \[([^\]]*)\]/.exec(theme);
    expect(surface === null).toBe(false);
    const variants = surface![1].split(",").map((bit) => bit.trim().replace(/"/g, ""));
    for (const settings of MATRIX) {
      const printed = /ctaVariant="([^"]*)"/.exec(tagOf(settings));
      if (printed) {
        expect(
          ["solid", "soft", "outline", "ghost", "link", "glass"],
          printed[1],
        ).toContain(printed[1]);
      }
      const variant = /variant="([^"]*)"/.exec(tagOf(settings));
      if (variant) expect(variants, variant[1]).toContain(variant[1]);
    }
  });
});

/* -------------------------------------------------- what the snippet declares */

describe("what the snippet declares", () => {
  it("declares every name it uses", () => {
    for (const settings of MATRIX) {
      const code = stripped(snippet(settings));
      const declared = new Set(declaredIn(settings));
      for (const name of ["ITEMS", "STATS", "events", "setEvents"]) {
        const used = new RegExp(`[^A-Za-z0-9_.]${name}\\b( *[^:])`).test(code);
        if (used)
          expect(
            declared.has(name),
            `${name} used undeclared in ${JSON.stringify(settings)}`,
          ).toBe(true);
      }
    }
  });

  it("uses every name it declares", () => {
    for (const settings of MATRIX) {
      const code = stripped(snippet(settings));
      for (const name of declaredIn(settings)) {
        expect(
          new RegExp(`[^A-Za-z0-9_.]${name}\\b`).test(code),
          `${name} declared unused in ${JSON.stringify(settings)}`,
        ).toBe(true);
      }
    }
  });

  it("types the data it declares with the kit's own names", () => {
    expect(snippet({})).toContain("const ITEMS: BreakdownItem[] = [");
    expect(snippet({})).toContain('const STATS: BreakdownStat[] = [{ label: "Total", value: "$77.0k" }');
    expect(snippet({ stats: false })).not.toContain("STATS");
    expect(snippet({ stats: false })).not.toContain("stats=");
  });

  it("prints the parts the preview is showing, formatted or not", () => {
    expect(snippet({})).toContain('displayValue: "$42.8k"');
    expect(snippet({ format: false })).not.toContain("displayValue");
    expect(snippet({ format: false })).toContain("value: 42800");
    expect(snippet({ dataset: "leads" })).toContain('label: "Organic search"');
    expect(snippet({ dataset: "empty" })).toContain("value: 0");
  });

  it("always hands the card its parts, and keeps heading and data in one story", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      expect(code, JSON.stringify(settings)).toContain("items={ITEMS}");
      expect(code).toContain("const ITEMS: BreakdownItem[] = [");
      const deck = (settings["dataset"] ?? "spend") as "spend" | "leads" | "empty";
      if (settings["title"] === undefined) {
        expect(code, JSON.stringify(settings)).toContain(
          `title="${DATASETS[deck].title}"`,
        );
      }
    }
  });

  it("uses every kit name it imports, and imports every one it uses", () => {
    for (const settings of MATRIX) {
      const code = stripped(snippet(settings));
      for (const raw of kitImports(settings)) {
        const name = raw.replace(/^type /, "");
        expect(
          new RegExp(`[^A-Za-z0-9_.]${name}\\b`).test(code),
          `${raw} imported unused in ${JSON.stringify(settings)}`,
        ).toBe(true);
      }
      const provider = /<I18nProvider/.test(code);
      expect(importsProvider(settings)).toBe(provider);
    }
  });

  it("wraps the card in a provider only for another language, and around the card", () => {
    expect(snippet({})).not.toContain("I18nProvider");
    const de = snippet({ language: "de" });
    expect(de).toContain(
      '<I18nProvider locales={{}} locale="de" detect={false} updateDocument={false}>',
    );
    const opened = de.search(/^\s*<I18nProvider/m);
    const closed = de.search(/^\s*<\/I18nProvider>/m);
    const card = de.search(/^\s*<BreakdownCard\s*$/m);
    expect(opened).toBeGreaterThan(-1);
    expect(closed).toBeGreaterThan(opened);
    expect(card).toBeGreaterThan(opened);
    expect(card).toBeLessThan(closed);
  });

  it("prints the log only when the reader asked to be told, and caps it", () => {
    const logged = snippet({ report: true });
    expect(logged).toContain("prev.slice(-3)");
    expect(logged).toContain("key={`${index}:${line}`}");
    expect(logged).toContain('onCta → See the whole story');
    expect(snippet({ report: false })).not.toContain("<ul");
    expect(snippet({ report: false })).not.toContain("setEvents");
  });
});

/* ------------------------------------------ the component, read from its file */

describe("the component, read from its own file", () => {
  it("speaks its own strings, and none of them is in a dictionary", () => {
    const source = squash(component());
    expect(HARD_CODED_COPY.length).toBe(5);
    const spoken = CATALOGS.flatMap(([, catalog]) => catalogValues(catalog));
    for (const row of HARD_CODED_COPY) {
      const said = row.text
        .replace("{items.length}", "${items.length}")
        .trim();
      expect(source.includes(squash(said)), row.text).toBe(true);
      if (said.length < 3 || said.startsWith("{")) continue;
      for (const [locale, value] of CATALOGS) {
        const hit = catalogValues(value).some(
          (entry) => entry.trim().toLowerCase() === said.trim().toLowerCase(),
        );
        expect(hit, `${row.text} is in the ${locale} catalog`).toBe(false);
      }
    }
    expect(spoken.length).toBeGreaterThan(0);
  });

  it("has no i18n import at all, which is what the page says", () => {
    const source = component();
    expect(source).not.toContain("useI18n");
    expect(source).not.toContain("parseMessage");
    expect(source).not.toContain("../i18n");
    expect(source).not.toContain("I18nProvider");
  });

  it("installs no key handler, which is why the keyboard table is this short", () => {
    const source = component();
    expect(source).not.toContain("onKeyDown");
    expect(source).not.toContain("onKeyUp");
    expect(source).not.toContain("addEventListener");
    expect(source).toContain("onClick={onCta}");
  });

  it("promises one tint by comment and delivers another by code", () => {
    const source = component();
    // The page tells the reader about this instead of repeating the comment.
    expect(source).toContain('@default "neutral"');
    expect(source).toContain('tone: surfaceTone = "none"');
    expect(component().includes('tone: surfaceTone = "neutral"')).toBe(false);
  });

  it("hides exactly two things from a reader, both of them decoration", () => {
    const source = component();
    expect((source.match(/aria-hidden/g) ?? []).length).toBe(2);
    expect((source.match(/aria-[a-z]+=/g) ?? []).length).toBe(2);
  });

  it("never forwards its own loading to the surface it sits on", () => {
    const source = component();
    const tag = /<Panel[\s\S]*?>/.exec(source);
    expect(tag === null).toBe(false);
    expect(tag![0]).not.toContain("loading");
    expect(tag![0]).toContain("raisedSurface={raisedSurface}");
    expect(tag![0]).toContain("corner={corner}");
  });

  it("quotes the literals the a11y topic prints, word for word", () => {
    const source = squash(component());
    for (const excerpt of LITERALS_EXCERPTS) {
      expect(source.includes(squash(excerpt)), excerpt).toBe(true);
    }
  });

  it("keeps the geometry, the recipe and the caps the fixture quotes", () => {
    const source = squash(component());
    expect(source).toContain(`<Chart.Svg height={${DONUT_HEIGHT_PX}}>`);
    expect(source).toContain(`innerRadius={${INNER_RADIUS}}`);
    expect(source).toContain(`padAngle={${PAD_ANGLE}}`);
    expect(source).toContain(`cornerRadius={${CORNER_RADIUS}}`);
    expect(source).toContain('valueField="value"');
    expect(source).toContain('categoryField="label"');
    expect(source).toContain('colors={items.map((item) => item.tone ?? "blue")}');
    expect(source).toContain("getTrueColorDotClass(item.tone ?? \"blue\")");
    expect(source).toContain(
      `Math.max(items.length, ${SKELETON_MIN_ROWS})`,
    );
    expect(source).toContain(`.slice(0, ${SKELETON_MAX_ROWS})`);
    expect(source).toContain(
      "width={`${" + SKELETON_BAR_START + " - index * " + SKELETON_BAR_STEP + "}%`}",
    );
    expect(source).toContain("SURFACE_TO_BUTTON_VARIANT[variant]");
    expect(source).toContain(`displayName = "BreakdownCard"`);
    expect(source).toContain(`trailingIcon="${CTA_ICON}"`);
    expect(source).toContain(`size="sm"`);
    expect(source).toContain(PIE_CENTER_LABEL);
    expect(source).toContain(PARTS_SUFFIX.trim());
    expect(source).toContain(SHARE_SUFFIX);
    for (const columns of GRID_COLS) {
      expect(source).toContain(`grid-cols-${columns}`);
    }
  });

  it("names the donut with the chart's own fallback word, not the card's title", () => {
    const root = squash(chartRoot());
    const source = component();
    expect(root).toContain('summary.title ?? ariaLabel ?? "Chart"');
    expect(root).toContain('role="img"');
    expect(root).toContain("aria-label={aria}");
    // Nothing the card passes could change that name.
    expect(source).not.toContain("ariaLabel");
    expect(source).not.toContain("<Chart.Title");
    expect(DONUT_FALLBACK_NAME).toBe("Chart");
  });

  it("answers the pointer only, and paints the centre as an HTML overlay", () => {
    const root = chartRoot();
    expect(root).toContain("onPointerMove={handlePointerMove}");
    expect(root).toContain("onPointerLeave={handlePointerLeave}");
    expect(root).not.toContain("onKeyDown");
    expect(root).not.toContain("onFocus=");
    expect(hover()).toContain("return null;");
    const centre = squash(pieCenter());
    expect(centre).toContain('position: "absolute"');
    expect(centre).toContain('pointerEvents: "none"');
    expect(centre).toContain("formatSI");
  });

  it("keeps the surface map the page prints in the theme module", () => {
  const theme = squash(themeSource()).replace(/"([^"]+)":/g, "$1:");
    for (const [surface, variant] of Object.entries(SURFACE_TO_BUTTON)) {
      expect(theme, `${surface} → ${variant}`).toContain(`${surface}: "${variant}"`);
    }
  });
});

/* ------------------------------------------------------------ the page's shape */

describe("the page", () => {
  it("is a default-exported page with the engine stage inside it", () => {
    expect(pageCode).toContain("export default function BreakdownCardPage()");
    expect(pageCode).toContain("<BreakdownCardPlayground />");
    expect(stageCode).toContain("export default function BreakdownCardPlayground()");
    expect(stageCode).toContain("<Playground");
    expect(stageCode).toContain("usePlayground(");
    expect(stageCode).toContain("MutationObserver");
  });

  it("documents every prop the component declares, in one table or the next", () => {
    const documented: PropDoc[] = [
      ...BREAKDOWN_CARD_PROPS,
      ...BREAKDOWN_PART_PROPS,
      ...BREAKDOWN_DRAWN_PROPS,
    ];
    const named = new Set(documented.map((row) => row.name));
    for (const key of declaredKeys(component(), "BreakdownCardProps")) {
      expect(named.has(key), `${key} is undocumented`).toBe(true);
    }
    for (const row of documented) {
      expect(row.type, row.name).not.toBe("");
      const said = textOf(row.description);
      expect(said.length, row.name).toBeGreaterThan(20);
      expect(hasCitation(said), row.name).toBe(false);
    }
  });

  it("carries the examples it shows, with a file each to copy", () => {
    for (const [filename, code] of EXAMPLES) {
      expect(pageCode, filename).toContain(`./examples/${filename}?raw`);
      expect(pageCode).toContain(`filename="${filename}"`);
      expect(code, filename).toContain("export default function");
      expect(code).toContain("BreakdownCard");
    }
    expect((pageCode.match(/<ExampleCard/g) ?? []).length).toBe(EXAMPLES.length);
  });

  it("shows each example the way the component expects to be shown", () => {
    const allowed = new Set(declaredKeys(component(), "BreakdownCardProps"));
    for (const [filename, code] of EXAMPLES) {
      const tag = /<BreakdownCard[\s\S]*?\/>/.exec(code);
      expect(tag === null, filename).toBe(false);
      for (const name of attrNames(tag![0])) {
        expect(allowed.has(name), `${name} in ${filename}`).toBe(true);
      }
    }
  });

  it("keeps the examples free of source citations in their comments", () => {
    for (const [filename, code] of EXAMPLES) {
      const comments = [...code.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g)]
        .map((m) => m[0])
        .join("\n");
      expect(hasCitation(comments), filename).toBe(false);
    }
  });

  it("tells the reader about screen readers, keys and other languages", () => {
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("<A11ySection>");
    expect((pageCode.match(/<PropsTable/g) ?? []).length).toBe(3);
    expect((pageCode.match(/<KeyboardSupportTable/g) ?? []).length).toBe(2);
  });

  it("documents no binding the component does not really install", () => {
    const rows = [...BREAKDOWN_KEYS, ...BREAKDOWN_KEYLESS];
    expect(rows.length).toBe(3);
    for (const row of rows) {
      expect(row.keys.length, textOf(row.action)).toBeGreaterThan(0);
      expect(hasCitation(textOf(row.action)), textOf(row.action).slice(0, 40)).toBe(
        false,
      );
      for (const key of row.keys) {
        if (key === "—") continue;
        expect(["Tab", "Enter", "Space"], key).toContain(key);
      }
    }
    const keys = rows.flatMap((row) => row.keys).filter((key) => key !== "—");
    expect(keys.sort()).toEqual(["Enter", "Space", "Tab"]);
    // The row that names what is missing is where the absence is admitted.
    const unkeyed = BREAKDOWN_KEYLESS.map((row) => textOf(row.action)).join(" ");
    for (const missing of ["pointer", "focusable", "arrow"]) {
      expect(unkeyed.toLowerCase(), missing).toContain(missing);
    }
  });

  it("lists only labels the component really puts on the DOM", () => {
    const source = squash(component());
    expect(BREAKDOWN_LABELS.length).toBe(5);
    for (const row of BREAKDOWN_LABELS) {
      expect(row.node.length, row.said).toBeGreaterThan(0);
      expect(row.when.length, row.said).toBeGreaterThan(0);
      expect(hasCitation(`${row.node} ${row.when}`), row.said).toBe(false);
      const said = row.said;
      if (said.startsWith("aria-")) {
        expect(source, said).toContain(said.split(/[\s=]/)[0]);
        continue;
      }
      if (said.includes("{") || said.includes("/")) continue;
      expect(source.includes(squash(said)), `${said} (${row.node})`).toBe(true);
    }
    expect(source).toContain("aria-hidden");
    expect(source).toContain("getTrueColorDotClass");
    expect(source).toContain("ChevronRight");
  });

  it("keeps every reader-facing string free of a citation", () => {
    for (const group of BREAKDOWN_GROUPS)
      expect(hasCitation(group.title), group.id).toBe(false);
    for (const control of BREAKDOWN_FIELDS) {
      expect(hasCitation(control.label), control.id).toBe(false);
      if (control.kind === "choice") {
        for (const option of control.options) {
          expect(hasCitation(option.label), control.id).toBe(false);
        }
      }
    }
    for (const text of [HEADLINE, LOG_EMPTY_TEXT, STAGE_HINT, STRIP_CAPTION]) {
      expect(hasCitation(text)).toBe(false);
    }
    for (const label of Object.values(LOCALE_LABEL)) {
      expect(hasCitation(label)).toBe(false);
    }
    for (const deck of Object.values(DATASETS)) {
      expect(hasCitation(deck.title)).toBe(false);
      expect(hasCitation(deck.caption)).toBe(false);
      expect(hasCitation(deck.cta)).toBe(false);
      for (const item of deck.items) {
        expect(hasCitation(item.label), item.id).toBe(false);
      }
      for (const stat of deck.stats) {
        expect(hasCitation(stat.label), stat.label).toBe(false);
      }
    }
  });

  it("describes the caption without citing a file at the reader", () => {
    const spoken: StageFacts[] = [
      {
        title: "Cloud spend by service",
        rows: 5,
        slices: 5,
        donut: "Chart",
        shares: "56%, 24%, 12%, 6%, 3%",
        stats: 3,
        cta: "See the whole story",
        stops: 1,
        skeletonRows: 0,
        skeleton: false,
      },
      {
        title: "Booked by tier",
        rows: 1,
        slices: 0,
        donut: "Chart",
        shares: "—",
        stats: 0,
        cta: null,
        stops: 0,
        skeletonRows: 0,
        skeleton: false,
      },
      {
        title: "Requests by channel",
        rows: 0,
        slices: 0,
        donut: null,
        shares: "",
        stats: 0,
        cta: null,
        stops: 0,
        skeletonRows: 3,
        skeleton: true,
      },
    ];
    for (const facts of spoken) {
      for (const deck of ["spend", "leads", "empty"] as const) {
        const line = captionOf(facts, deck);
        expect(hasCitation(line), line).toBe(false);
        expect(line.length).toBeGreaterThan(20);
      }
    }
    expect(captionOf(spoken[2], "spend")).toContain("in flight");
    expect(captionOf(spoken[1], "empty")).toContain("no strip");
    expect(captionOf(spoken[1], "empty")).toContain("no button");
  });

  it("prints a hint that never quotes the source at the reader", () => {
    for (const settings of MATRIX) {
      const said = hintFor(seeds(settings));
      expect(hasCitation(said), JSON.stringify(settings)).toBe(false);
      expect(said.length, JSON.stringify(settings)).toBeGreaterThan(40);
    }
    expect(hintFor(seeds({ loading: true }))).toContain("aria-hidden");
    expect(hintFor(seeds({ dataset: "empty" }))).toContain("dash");
    expect(hintFor(seeds({ format: false }))).toContain("displayValue");
    expect(hintFor(seeds({ stats: false }))).toContain("strip");
    expect(hintFor(seeds({ cta: false }))).toContain("focusable");
    expect(hintFor(seeds({ ctaVariant: "solid" }))).toContain("outline");
    expect(hintFor(seeds({ language: "de" }))).toContain("no locale prop");
    expect(hintFor(seeds({}))).toBe(STAGE_HINT);
  });

  it("keeps the preview-only levers out of the props it prints", () => {
    const previewOnly = BREAKDOWN_FIELDS.filter((field) => field.prop === null);
    expect(previewOnly.map((field) => field.id).sort()).toEqual([
      "format",
      "language",
      "report",
    ]);
    const allowed = new Set([
      ...declaredKeys(component(), "BreakdownCardProps"),
      ...printedAttributes(),
    ]);
    for (const field of BREAKDOWN_FIELDS) {
      if (typeof field.prop !== "string") continue;
      expect(allowed.has(field.prop), `${field.id} prints ${field.prop}`).toBe(true);
    }
  });
});
