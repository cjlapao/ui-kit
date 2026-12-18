/**
 * Guards for what the Badge Code view prints.
 *
 * The Code view is the part of this page a reader copies, so the rules here are
 * strict on purpose: every attribute it prints must be a row of the page's own
 * `PropsTable` *and* a member of the real `BadgeProps` interface; a field sitting on
 * the component's documented default must not appear at all; the markup the reader
 * put in `children` must print as children with its `const` hoisted above it, since
 * a snippet that references an undeclared name does not run; and every snippet must
 * parse — with `reportDiagnostics` on, because without it the parser reports nothing
 * and the guard passes on any text.
 *
 * The last group reads the sources rather than the render: the keyboard table is
 * only honest if the component really has no handlers, and a label is only honest
 * if no reader-facing string carries the scaffolding that audits this page.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  BADGE_CONFIG,
  BADGE_FIELDS,
  BADGE_FILENAME,
  BADGE_LEVER_IDS,
  badgeCode,
} from "./badgePlayground";
import { CUSTOM_CLASS, CUSTOM_WORD, DECORATIVE_AUTO, DECORATIVE_OFF, DECORATIVE_ON, STAGE_CAPTION, captionOf } from "./badgeFixture";
import { BADGE_PROPS, KEYBOARD_BINDINGS } from "./BadgePage";

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

/** The component's own file — the only place the prop list can be checked against. */
const BADGE_SOURCE = read("../../../../../src/components/Badge.tsx");

/** The four files that make the page, for the comment sweep. */
const DEMO_SOURCES: readonly [string, string][] = [
  ["badgePlayground.ts", read("./badgePlayground.ts")],
  ["badgeFixture.ts", read("./badgeFixture.ts")],
  ["BadgePlayground.tsx", read("./BadgePlayground.tsx")],
  ["BadgePage.tsx", read("./BadgePage.tsx")],
];

const EXAMPLES: readonly [string, string][] = [
  ["Counts.tsx", read("./examples/Counts.tsx")],
  ["Dots.tsx", read("./examples/Dots.tsx")],
  ["EveryVariant.tsx", read("./examples/EveryVariant.tsx")],
  ["EveryTone.tsx", read("./examples/EveryTone.tsx")],
  ["SizeLadder.tsx", read("./examples/SizeLadder.tsx")],
  ["Overflow.tsx", read("./examples/Overflow.tsx")],
  ["OnIconButtons.tsx", read("./examples/OnIconButtons.tsx")],
  ["RingOverlap.tsx", read("./examples/RingOverlap.tsx")],
];

// ── The prop list, read out of the component ─────────────────────────────────

/** The members `BadgeProps` declares, in source order. */
const interfaceMembers = (source: string): string[] => {
  const start = source.indexOf("export interface BadgeProps");
  if (start < 0) throw new Error("BadgeProps is not in the component file");
  const body = source.slice(start, source.indexOf("\n}", start));
  return [...body.matchAll(/^ {2}([A-Za-z0-9_]+)\??:/gm)].map((match) => match[1]);
};

/** The names the render destructures with a `= value`, i.e. the documented defaults. */
const destructuredDefaults = (source: string): string[] => {
  const start = source.indexOf("export const Badge");
  const body = source.slice(start, source.indexOf("}) =>", start));
  return [...body.matchAll(/([A-Za-z0-9_]+) = [^,\n]+/g)].map((match) => match[1]);
};

const INTERFACE_MEMBERS = interfaceMembers(BADGE_SOURCE);
const DOCUMENTED = new Set(
  BADGE_PROPS.flatMap((row) => row.name.split(/ · | \/ /)).map((name) => name.trim()),
);

const rowNames = new Set(BADGE_PROPS.map((row) => row.name));

// ── Printing ─────────────────────────────────────────────────────────────────

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of BADGE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return badgeCode({ state, data: {}, h: createEmitter(BADGE_CONFIG, state) });
};

/**
 * Read the attribute names of a JSX tag by walking it, skipping everything inside a
 * quoted value or a `{ … }` expression: a scan that matched identifiers naively
 * found `right-0` inside `className="absolute right-0"` and called it a prop.
 * Returns every `name=` and every bare `name` at the top level of the tag.
 */
const namesInTag = (tag: string): string[] => {
  const names: string[] = [];
  let depth = 0;
  let index = 0;
  while (index < tag.length) {
    const char = tag[index];
    if (char === '"' || char === "'" || char === "`") {
      index += 1;
      while (index < tag.length && tag[index] !== char) index += 1;
      index += 1;
      continue;
    }
    if (char === "{") {
      depth += 1;
      index += 1;
      continue;
    }
    if (char === "}") {
      depth -= 1;
      index += 1;
      continue;
    }
    if (depth === 0 && /[A-Za-z_]/.test(char)) {
      const word = /^[A-Za-z0-9_-]+/.exec(tag.slice(index))?.[0] ?? "";
      const after = tag[index + word.length];
      const before = tag[index - 1] ?? " ";
      const isName = /[\s<(]/.test(before) && (after === "=" || /[\s/>]/.test(after ?? " "));
      if (isName && word !== "Badge") names.push(word);
      index += word.length;
      if (after === "=") index += 1;
      continue;
    }
    index += 1;
  }
  return names;
};

/** The attribute names on the printed `<Badge>` tag, shorthand included. */
const attributesOf = (code: string): string[] => {
  const start = code.indexOf("<Badge");
  if (start < 0) throw new Error(`no <Badge> in:\n${code}`);
  let index = start;
  let depth = 0;
  while (index < code.length) {
    const char = code[index];
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (char === ">" && depth === 0) break;
    index += 1;
  }
  return namesInTag(code.slice(start, index));
};

const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { count: "7" },
  { count: "new" },
  { count: "150", maxCount: 20 },
  { count: "0", showZero: true },
  { count: "-3" },
  { dot: true },
  { dot: true, label: "Online", decorative: DECORATIVE_OFF },
  { tone: "rose" },
  { tone: "emerald", variant: "soft" },
  { variant: "outline" },
  { size: "xl" },
  { size: "xs", dot: true },
  { ring: false },
  { pulse: true },
  { label: "seven unread" },
  { decorative: DECORATIVE_ON },
  { decorative: DECORATIVE_OFF },
  { withCustom: true },
  { withCustom: true, count: "7" },
  { withCustom: true, dot: true },
  { onGlass: true },
  {
    count: "42",
    maxCount: 50,
    tone: "sky",
    variant: "soft",
    size: "lg",
    ring: false,
    pulse: true,
    label: "unread",
    decorative: DECORATIVE_OFF,
    withCustom: true,
    onGlass: true,
  },
];

/* --------------------------------------------------------------- what prints */

describe("the snippet only prints what the page documents", () => {
  it("opens on a bare <Badge />, which is the empty pill on the plate", () => {
    expect(snippet()).toContain("<Badge />");
  });

  it("imports the one symbol it uses", () => {
    expect(snippet()).toContain('import { Badge } from "@cjlapao/ui-kit";');
    expect(snippet({ count: "7" })).toContain('import { Badge } from "@cjlapao/ui-kit";');
  });

  it("files the demo under the name the Code view shows", () => {
    expect(BADGE_FILENAME).toBe("Badge.tsx");
  });

  it("prints no attribute that is not a row of the page's own table", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      for (const name of attributesOf(code)) {
        expect(DOCUMENTED.has(name), `${name} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("prints no attribute that the interface does not declare", () => {
    const declared = new Set(INTERFACE_MEMBERS);
    for (const settings of MATRIX) {
      for (const name of attributesOf(snippet(settings))) {
        expect(declared.has(name), name).toBe(true);
      }
    }
  });

  it("never prints one of the stage's levers as an attribute", () => {
    expect([...BADGE_LEVER_IDS].sort()).toEqual(["onGlass", "withCustom"]);
    for (const settings of MATRIX) {
      const code = snippet(settings);
      for (const lever of BADGE_LEVER_IDS) {
        expect(code.includes(`${lever}=`), `${lever} in ${JSON.stringify(settings)}`).toBe(false);
      }
    }
  });

  it("documents exactly the members the interface declares", () => {
    expect([...rowNames].sort()).toEqual([...INTERFACE_MEMBERS].sort());
  });

  it("gives a default only where the render destructures one", () => {
    const defaulted = new Set(destructuredDefaults(BADGE_SOURCE));
    const documented = new Set(
      BADGE_PROPS.filter((row) => row.default !== undefined).map((row) => row.name),
    );
    expect([...documented].sort()).toEqual([...defaulted].sort());
  });

  it("names every default the component destructures with the value it destructures", () => {
    const rows = Object.fromEntries(
      BADGE_PROPS.filter((row) => row.default !== undefined).map((row) => [row.name, row.default]),
    );
    expect(rows).toMatchObject({
      dot: "false",
      maxCount: "99",
      showZero: "false",
      tone: `"neutral"`,
      variant: `"solid"`,
      size: `"sm"`,
      ring: "true",
      pulse: "false",
    });
  });
});

/* ------------------------------------------------------------ defaults silent */

describe("a field on its default prints nothing", () => {
  it("keeps every documented default out of the snippet", () => {
    const code = snippet();
    for (const row of BADGE_PROPS) {
      if (row.default === undefined) continue;
      expect(code.includes(`${row.name}=`), row.name).toBe(false);
    }
  });

  it("prints nothing for a value moved back to its default", () => {
    for (const field of BADGE_FIELDS) {
      if (field.default === undefined || field.prop === null) continue;
      const code = snippet({ [field.id]: field.default } as Partial<PlaygroundState>);
      expect(code.includes(`${field.prop}=`), field.id).toBe(false);
    }
  });

  it("prints exactly one attribute when exactly one field moves", () => {
    const moved: Partial<PlaygroundState>[] = [
      { count: "7" },
      { maxCount: 20 },
      { showZero: true },
      { dot: true },
      { tone: "rose" },
      { variant: "soft" },
      { size: "lg" },
      { ring: false },
      { pulse: true },
      { label: "seven unread" },
      { decorative: DECORATIVE_ON },
    ];
    for (const change of moved) {
      const code = snippet(change);
      const names = attributesOf(code);
      expect(names.length, JSON.stringify(change)).toBe(1);
    }
  });
});

/* --------------------------------------------------------------- each printing */

describe("the count prints the way it was typed", () => {
  it("prints digits as a number so the overflow rule can compare them", () => {
    expect(snippet({ count: "7" })).toContain("count={7}");
    expect(snippet({ count: "7" })).not.toContain('count="7"');
  });

  it("prints a non-numeric entry as the string it is", () => {
    expect(snippet({ count: "new" })).toContain('count="new"');
  });

  it("prints nothing for a blank box, because the component has no default", () => {
    expect(snippet({ count: "" })).not.toContain("count=");
  });

  it("collapses at the number the reader set, and prints that number", () => {
    const code = snippet({ count: "150", maxCount: 20 });
    expect(code).toContain("maxCount={20}");
    expect(code).toContain("count={150}");
    expect(code).not.toContain("maxCount={99}");
  });
});

describe("the two composed fields", () => {
  it("prints decorative only when the reader left the sentinel", () => {
    expect(snippet({ decorative: DECORATIVE_AUTO })).not.toContain("decorative");
    expect(snippet({ decorative: DECORATIVE_ON })).toContain("decorative={true}");
    expect(snippet({ decorative: DECORATIVE_OFF })).toContain("decorative={false}");
  });

  it("prints the custom markup as children, with its declaration above it", () => {
    const code = snippet({ withCustom: true });
    expect(code).toContain(`const CUSTOM_CONTENT =`);
    expect(code).toContain(CUSTOM_WORD);
    expect(code).toContain("</Badge>");
    expect(code).not.toContain("children=");
  });

  it("keeps the children declaration and the attribute off the badge when it is off", () => {
    const code = snippet({ withCustom: false });
    expect(code).not.toContain("CUSTOM_CONTENT");
    expect(code).not.toContain("</Badge>");
  });

  it("prints the class the mounted span carries, from the same fixture", () => {
    expect(snippet({ withCustom: true })).toContain(CUSTOM_CLASS);
  });
});

/* ------------------------------------------------------------- the snippet runs */

const transpile = (code: string): number[] =>
  (
    ts.transpileModule(code, {
      reportDiagnostics: true,
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
      },
    }).diagnostics ?? []
  ).map((diagnostic) => diagnostic.code);

describe("the snippet is code", { timeout: 30000 }, () => {
  it("parses at every setting of the knobs", () => {
    for (const settings of MATRIX) {
      expect(transpile(snippet(settings)), JSON.stringify(settings)).toEqual([]);
    }
  });

  it("would have noticed if it did not", () => {
    // The guard above is worth nothing unless a broken snippet fails it.
    expect(transpile(`${snippet({ count: "7" })}\nconst broken = <Badge`)).not.toEqual([]);
    expect(transpile(`${snippet({ count: "7" })}\nconst broken = ;`)).not.toEqual([]);
  });

  it("keeps a hover or a handler out of the printed tag", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      expect(code).not.toMatch(/on[A-Z][A-Za-z]+=/);
      expect(code).not.toContain("=>");
    }
  });
});

/* ------------------------------------------------------------------ the examples */

describe("the shipped examples stay inside the documented API", () => {
  it("parses", () => {
    for (const [name, code] of EXAMPLES) {
      expect(transpile(code), name).toEqual([]);
    }
  });

  it("passes only declared props to Badge", () => {
    const declared = new Set([...INTERFACE_MEMBERS, "className", "style", "key"]);
    for (const [name, code] of EXAMPLES) {
      for (const tag of code.match(/<Badge\b[\s\S]*?(?:\/>|>)/g) ?? []) {
        for (const prop of namesInTag(tag)) {
          // `aria-label` is allowed through the rest spread: the point of listing it
          // here is that the examples do it, and the page has to explain what it does.
          expect(prop === "aria-label" || declared.has(prop), `${prop} in ${name}`).toBe(true);
        }
      }
    }
  });

  it("uses only values the page publishes", () => {
    const variants = new Set(["solid", "soft", "outline"]);
    const sizes = new Set(["xs", "sm", "md", "lg", "xl"]);
    for (const [name, code] of EXAMPLES) {
      for (const match of code.matchAll(/variant=\{?"([^"]+)"\}?/g)) {
        expect(variants.has(match[1]), `${match[1]} in ${name}`).toBe(true);
      }
      for (const match of code.matchAll(/size=\{?"([^"]+)"\}?/g)) {
        expect(sizes.has(match[1]), `${match[1]} in ${name}`).toBe(true);
      }
    }
  });

  it("says nothing in its comments that a reader has to check against the sources", () => {
    for (const [name, code] of EXAMPLES) {
      for (const comment of code.match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g) ?? []) {
        expect(hasCitation(comment), `${name}: ${comment.slice(0, 40)}`).toBe(false);
      }
    }
  });
});

/* ------------------------------------------------------- the page's own claims */

describe("the keyboard table lists only what the component does", () => {
  it("is one table fed by the bindings array, and the prose names no key the table leaves out", () => {
    const page = DEMO_SOURCES.find(([name]) => name === "BadgePage.tsx")?.[1] ?? "";
    expect((page.match(/<KeyboardSupportTable/g) ?? []).length).toBe(1);
    expect((page.match(/keys:\s*\[/g) ?? []).length).toBe(KEYBOARD_BINDINGS.length);
    expect(page).toContain("bindings={KEYBOARD_BINDINGS}");
    const allowed = new Set(KEYBOARD_BINDINGS.flatMap((binding) => binding.keys));
    for (const match of page.matchAll(/<Kbd>([^<]+)<\/Kbd>/g)) {
      expect(allowed.has(match[1].trim()), match[1]).toBe(true);
    }
  });

  it("lists exactly the keys the component cannot answer", () => {
    expect(KEYBOARD_BINDINGS.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Enter+Space",
    ]);
    for (const binding of KEYBOARD_BINDINGS) {
      expect(String(binding.action).trim().length).toBeGreaterThan(20);
    }
  });

  it("has no handler behind any of them", () => {
    expect(BADGE_SOURCE).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|onClick=|tabIndex/);
  });
});

describe("the page says what the component says about language", () => {
  it("declares no string of its own to the component", () => {
    expect(BADGE_SOURCE).not.toMatch(/useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./);
  });

  it("keeps the stage's own words out of the snippet and out of the labels", () => {
    const texts = [
      STAGE_CAPTION,
      captionOf({}),
      captionOf({ count: "7" }),
      captionOf({ count: "0" }),
      captionOf({ dot: true }),
      captionOf({ withCustom: true }),
    ];
    for (const text of texts) expect(hasCitation(text)).toBe(false);
  });
});

describe("no reader-facing string carries the audit scaffolding", () => {
  it("keeps citations out of the labels, titles, options and placeholders", () => {
    const texts: string[] = [];
    for (const field of BADGE_FIELDS) {
      texts.push(field.label);
      if (field.kind === "choice") texts.push(...field.options.map((option) => option.label));
      if (field.kind === "text" && field.placeholder) texts.push(field.placeholder);
    }
    for (const source of BADGE_CONFIG.data ?? []) {
      texts.push(source.label);
      if (source.note) texts.push(source.note);
    }
    for (const text of texts) expect(hasCitation(text)).toBe(false);
  });

  it("keeps them out of every comment in the four files that make the page", () => {
    for (const [name, code] of DEMO_SOURCES) {
      for (const comment of code.match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g) ?? []) {
        expect(hasCitation(comment), `${name}: ${comment.slice(0, 60)}`).toBe(false);
      }
    }
  });

  it("keeps them out of the description of every documented prop", () => {
    for (const row of BADGE_PROPS) {
      if (typeof row.description === "string") {
        expect(hasCitation(row.description), row.name).toBe(false);
      }
    }
  });
});
