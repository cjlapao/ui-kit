/**
 * Alert's snippet guards, and the page's claims checked against the files that
 * have to support them.
 *
 * The Code view is the part of this page a reader copies, so every line it prints
 * is asserted against a source outside this folder: the attributes against
 * `AlertProps` as it is written in `react/src`, the defaults against the render's
 * own destructuring, the intent table against `ALERT_INTENT_CONFIG` in `common/`,
 * the keyboard rows against a scan of `Alert.tsx` that expects to find no key
 * handler, and the one English sentence the component contains against all five
 * catalogues, where it is expecting to find nothing.
 *
 * Three printed lines are composed rather than read off a prop — `icon`, the
 * folded `description`, and `open` — and the shape of that composition is guarded
 * here too: a composed line is the easiest place for a snippet to start telling a
 * story the stage does not act out.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  ALERT_CONFIG,
  ALERT_EMITTED_IDS,
  ALERT_FIELDS,
  ALERT_FILENAME,
  ALERT_GROUPS,
  ALERT_LEVER_IDS,
  UNKNOWN_ICON,
  alertCode,
} from "./alertPlayground";
import {
  ICON_NONE,
  ICON_CUSTOM,
  ICON_PLACEHOLDER,
  KIT_DISMISS_LABEL,
  LONG_BODY,
  PAUSE_SENTENCE,
  PRIMARY_ACTION,
  RESTAGE_BUTTON,
  SCENARIO_BODY,
  SECONDARY_ACTION,
  STAGE_CAPTION,
  STAGE_DISMISS_HINT,
  UNCONTROLLED,
  UNSET,
  FROM_INTENT,
} from "./alertFixture";
import { ALERT_PROPS, KEYBOARD_BINDINGS, TRANSLATED_PROPS } from "./AlertPage";
import bodyOnlyCode from "./examples/BodyOnly.tsx?raw";
import iconAlignmentCode from "./examples/IconAlignment.tsx?raw";
import intentsCode from "./examples/Intents.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import withActionsCode from "./examples/WithActions.tsx?raw";
import pageCode from "./AlertPage.tsx?raw";
import schemaCode from "./alertPlayground.ts?raw";
import fixtureCode from "./alertFixture.ts?raw";
import stageCode from "./AlertPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const source = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const KIT_COMPONENT = source("../../../../../src/components/Alert.tsx");
const CUSTOM_ICON = source("../../../../../src/components/CustomIcon.tsx");
const THEME = source("../../../../../../common/theme/Theme.ts");

/** The five files that together make the page, plus the component they describe. */
const DEMO_SOURCES: readonly [string, string][] = [
  ["alertPlayground.ts", schemaCode],
  ["alertFixture.ts", fixtureCode],
  ["AlertPlayground.tsx", stageCode],
  ["AlertPage.tsx", pageCode],
];

const EXAMPLES: readonly [string, string][] = [
  ["Intents.tsx", intentsCode],
  ["Variants.tsx", variantsCode],
  ["IconAlignment.tsx", iconAlignmentCode],
  ["BodyOnly.tsx", bodyOnlyCode],
  ["WithActions.tsx", withActionsCode],
];

/** Every field's opening value, taken from the schema rather than remembered. */
const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of ALERT_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return alertCode({ state, data: {}, h: createEmitter(ALERT_CONFIG, state) });
};

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { intent: "danger" },
  { intent: "warning", live: "polite" },
  { color: "red" },
  { variant: "solid", color: "blue" },
  { variant: "glass" },
  { variant: "liquid-glass", specularMode: "classic", vibrancy: "high", glassOpacity: "clear" },
  { size: "xs" },
  { size: "xl", corner: "rounded-xl" },
  { title: "Deployment paused" },
  { description: PAUSE_SENTENCE },
  { description: PAUSE_SENTENCE, longBody: true },
  { longBody: true },
  { iconMode: ICON_NONE },
  { iconMode: ICON_CUSTOM, iconName: "CheckCircle" },
  { iconMode: ICON_CUSTOM, iconName: UNKNOWN_ICON },
  { iconSize: "lg" },
  { iconAlign: "center" },
  { iconAlign: "bottom", longBody: true, description: PAUSE_SENTENCE },
  { dismissible: true },
  { dismissible: true, dismissLabel: "Close this notice" },
  { dismissible: true, openMode: "kept" },
  { openMode: "hidden" },
  { withActions: true },
  { withActions: true, dismissible: true, intent: "danger", title: "Disk almost full" },
  { onGlass: true, variant: "liquid-glass" },
];

/** The printed element, brace- and quote-aware, so a nested `/>` cannot end it early. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<Alert[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no callout");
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
  throw new Error("the printed callout never closes");
};

/** The attribute names a tag carries: expressions emptied, strings emptied, and the
 *  component's own name dropped — a component is not a prop. */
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
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)(?:=|(?=\s)|(?=>|\/$))/g;
  let found: RegExpExecArray | null;
  const body = flat.slice(flat.search(/\s/));
  while ((found = pattern.exec(body)) !== null) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] =>
  attrNames(tagOf(changes));

/** Every `<Alert` in a file, so an example cannot hide an undocumented prop. */
const alertsIn = (code: string): string[] => {
  const found: string[] = [];
  const opener = /<Alert[\s/>]/g;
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

/** Comments only: where a line reference hides when it is not meant for a reader. */
const commentsOf = (code: string): string[] =>
  [
    ...code.matchAll(/\/\*([\s\S]*?)\*\//g),
    ...code.matchAll(/\/\/([^\n]*)/g),
  ]
    .map((match) => (match[1] ?? match[0]).replace(/\s+/g, " ").trim())
    .filter((text) => text !== "");

/** The keys one exported interface declares, read out of the file that owns them. */
const declaredKeys = (code: string, iface: string): string[] => {
  const start = code.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in its own file`).toBeGreaterThan(-1);
  const block = code.slice(start, code.indexOf("\n}", start));
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm)].map((match) => match[1]);
};

/** The render's own parameter list, which is where a default either exists or does not. */
const destructuring = KIT_COMPONENT.slice(
  KIT_COMPONENT.indexOf("const Alert = React.forwardRef"),
  KIT_COMPONENT.indexOf("}: AlertProps)"),
);

/** Every string any catalogue contains, however deep the namespace. */
const catalogValues = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(catalogValues);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(catalogValues);
  }
  return [];
};

const CATALOGS: readonly [string, unknown][] = [
  ["en", EN_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

/** A quoted literal that reads as something the component wrote for a reader. */
const sentencesIn = (code: string): string[] =>
  [
    ...code.matchAll(/"([^"\\\n]*)"/g),
    ...code.matchAll(/'([^'\\\n]*)'/g),
  ]
    .map((match) => match[1])
    .filter((text) => /^[A-Z][a-z]+ [a-z]/.test(text));

const atHead = (path: string): string =>
  execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8", cwd: repoRoot() });

/** Walk up from the test's working directory to the checkout that owns it. */
const repoRoot = (): string => {
  let dir = process.cwd();
  for (let step = 0; step < 8; step += 1) {
    if (existsSync(join(dir, ".git"))) return dir;
    dir = dirname(dir);
  }
  throw new Error("no git checkout above the test");
};

/**
 * Parse the snippet the way a bundler would. `transpileModule` does not report
 * diagnostics unless it is told to, and a guard that never receives any is not a
 * guard — hence `reportDiagnostics` here and the negative control beside it. This
 * is a syntax check, not a type check: the snippet's identifiers belong to a
 * program this file does not build.
 */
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

/* ------------------------------------------------- what the Code view prints */

describe("the snippet is code", { timeout: 30000 }, () => {
  it("parses at every setting of the knobs", () => {
    for (const settings of MATRIX) {
      expect(transpile(snippet(settings)), JSON.stringify(settings)).toEqual([]);
    }
  });

  it("would have noticed if it did not", () => {
    // The guard above is only worth anything if a broken snippet cannot pass it:
    // an unterminated element, which is the mistake a hand-written snippet makes.
    expect(transpile(`${snippet()}\nconst broken = <Alert`)).not.toEqual([]);
    expect(transpile(`${snippet()}\nconst broken = ;`)).not.toEqual([]);
  });

  it("parses every example file the page ships", () => {
    for (const [name, code] of EXAMPLES) {
      expect(transpile(code), name).toEqual([]);
    }
  });

  it("imports Alert, and Button only beside an actions row", () => {
    for (const settings of MATRIX) {
      const line = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(settings));
      const names = (line?.[1] ?? "")
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "");
      const wanted = settings.withActions ? ["Alert", "Button"] : ["Alert"];
      expect(names, JSON.stringify(settings)).toEqual(wanted);
    }
  });

  it("is filed under the name the Code view shows", () => {
    expect(ALERT_FILENAME).toBe("Alert.tsx");
    expect(stageCode).toContain(`filename={ALERT_FILENAME}`);
  });
});

/* ------------------------------------------------------- the opening element */

describe("the element the controls open on", () => {
  it("prints nothing, because the kit's own defaults are the opening values", () => {
    expect(tagOf()).toBe("<Alert />");
    expect(attributesOf()).toEqual([]);
    for (const [name, value] of [
      ["intent", '"neutral"'],
      ["variant", '"subtle"'],
      ["size", '"md"'],
      ["iconAlign", '"top"'],
      ["dismissible", "false"],
      ["dismissLabel", `"${KIT_DISMISS_LABEL}"`],
      ["vibrancy", '"medium"'],
      ["glassOpacity", '"frosted"'],
      ["specularMode", '"none"'],
    ] as const) {
      const field = ALERT_FIELDS.find((each) => each.id === name);
      const printed = typeof field?.default === "string" ? `"${field.default}"` : String(field?.default);
      expect(printed, name).toBe(value);
      expect(destructuring, `${name} is not defaulted in the render`).toContain(`${name} = ${value}`);
    }
    // The four props with no default are the four whose absence is a behaviour.
    for (const name of ["color", "live", "iconSize", "open"]) {
      expect(destructuring, `${name} is defaulted in the render after all`).not.toMatch(
        new RegExp(`\\b${name} = `),
      );
    }
  });

  it("prints exactly the one attribute a moved field stands for", () => {
    const moved: [string, Partial<PlaygroundState>, string, string[]][] = [
      ["intent", { intent: "danger" }, 'intent="danger"', ["intent"]],
      ["variant", { variant: "solid" }, 'variant="solid"', ["variant"]],
      ["size", { size: "xs" }, 'size="xs"', ["size"]],
      ["corner", { corner: "rounded-xl" }, 'corner="rounded-xl"', ["corner"]],
      ["iconAlign", { iconAlign: "center" }, 'iconAlign="center"', ["iconAlign"]],
      ["iconSize", { iconSize: "lg" }, 'iconSize="lg"', ["iconSize"]],
      ["live", { live: "off" }, 'live="off"', ["live"]],
      ["color", { color: "red" }, 'color="red"', ["color"]],
      ["title", { title: "Disk almost full" }, 'title="Disk almost full"', ["title"]],
      ["dismissible", { dismissible: true }, "dismissible", ["dismissible"]],
      // The three glass props are gated on the variants that read them, so the
      // reader has to pick one before these can print — and then the tag carries
      // exactly the two lines those two knobs stand for, and no more.
      [
        "specularMode",
        { variant: "glass", specularMode: "classic" },
        'specularMode="classic"',
        ["variant", "specularMode"],
      ],
      [
        "vibrancy",
        { variant: "glass", vibrancy: "high" },
        'vibrancy="high"',
        ["variant", "vibrancy"],
      ],
      [
        "glassOpacity",
        { variant: "glass", glassOpacity: "clear" },
        'glassOpacity="clear"',
        ["variant", "glassOpacity"],
      ],
    ];
    for (const [id, changes, printed, names] of moved) {
      const code = snippet(changes);
      expect(code, id).toContain(printed);
      // One knob moved is one attribute printed: no field leaks a line the reader
      // never chose, including the gated ones.
      expect(attributesOf(changes), id).toEqual(names);
    }
  });

  it("names only props the component declares", () => {
    const declared = new Set(declaredKeys(KIT_COMPONENT, "AlertProps"));
    for (const settings of MATRIX) {
      for (const attribute of attributesOf(settings)) {
        expect(declared.has(attribute), `${attribute} in ${JSON.stringify(settings)}`).toBe(true);
      }
    }
  });

  it("prints the two three-state props as expressions, never as strings", () => {
    expect(snippet({ openMode: "kept" })).toContain("open={true}");
    expect(snippet({ openMode: "hidden" })).toContain("open={false}");
    expect(snippet({ openMode: UNCONTROLLED })).not.toContain("open=");
    expect(snippet({ dismissible: true, openMode: "kept" })).toContain("dismissible");
    for (const settings of MATRIX) {
      expect(snippet(settings), JSON.stringify(settings)).not.toMatch(/open="|live="true"/);
    }
  });

  it("leaves the announcement alone until the reader overrides it", () => {
    expect(snippet({ live: UNSET })).not.toContain("live=");
    expect(snippet({ live: "assertive" })).toContain('live="assertive"');
    expect(snippet({ color: FROM_INTENT })).not.toContain("color=");
  });
});

/* ------------------------------------------------------------- the five levers */

describe("the levers that are not props", () => {
  it("never reaches the snippet as an attribute of its own", () => {
    expect(ALERT_LEVER_IDS).toEqual(["longBody", "withActions", "iconMode", "iconName", "onGlass"]);
    for (const settings of MATRIX) {
      const names = attributesOf(settings);
      for (const lever of ALERT_LEVER_IDS) {
        expect(names, `${lever} in ${JSON.stringify(settings)}`).not.toContain(lever);
      }
      expect(snippet(settings), JSON.stringify(settings)).not.toMatch(
        /\b(longBody|withActions|iconMode|iconName|onGlass)=/,
      );
    }
  });

  it("folds the long body into the one description line rather than adding another", () => {
    const folded = snippet({ description: PAUSE_SENTENCE, longBody: true });
    expect(folded.match(/description=/g) ?? []).toHaveLength(1);
    expect(folded).toContain(PAUSE_SENTENCE);
    expect(folded).toContain(LONG_BODY);
    expect(snippet({ longBody: true })).toContain(SCENARIO_BODY.slice(0, 24));
    expect(snippet({ description: PAUSE_SENTENCE })).not.toContain(LONG_BODY);
  });

  it("composes the icon from the two icon controls and nothing else", () => {
    expect(ALERT_EMITTED_IDS).toEqual(["description", "iconMode", "openMode"]);
    expect(snippet({ iconMode: "none" })).toContain("icon={false}");
    expect(snippet({ iconMode: ICON_CUSTOM, iconName: "CheckCircle" })).toContain('icon="CheckCircle"');
    // Blank name means "the intent's glyph", which is what the kit renders when
    // the prop is absent — so the snippet has to leave it out, not print "".
    expect(snippet({ iconMode: ICON_CUSTOM })).not.toContain("icon=");
    expect(snippet({ iconMode: ICON_CUSTOM, iconName: UNKNOWN_ICON })).toContain(
      `icon="${UNKNOWN_ICON}"`,
    );
    expect(snippet()).not.toContain("icon=");
  });

  it("keeps the stage's own glass frame out of the snippet", () => {
    for (const settings of MATRIX) {
      if (!settings.onGlass) continue;
      expect(snippet(settings)).not.toContain("Panel");
    }
  });
});

/* ------------------------------------------------------------ the actions row */

describe("the actions row the demo brings", () => {
  it("names the resource as an expression, with the markup that made it above", () => {
    const code = snippet({ withActions: true });
    expect(code).toContain("actions={ACTIONS}");
    expect(code).toContain("const ACTIONS = <div");
    expect(code).toContain(PRIMARY_ACTION);
    expect(code).toContain(SECONDARY_ACTION);
    expect(code.indexOf("const ACTIONS")).toBeLessThan(code.indexOf("actions={ACTIONS}"));
    // The hoist arrives with its provenance, so a reader copying the snippet
    // learns whose buttons they are taking before they take them.
    expect(code).toContain("// Actions row — the demo's own buttons; the kit only places them");
  });

  it("is not printed at all while the switch is off", () => {
    for (const settings of MATRIX) {
      if (settings.withActions) continue;
      expect(snippet(settings), JSON.stringify(settings)).not.toContain("actions=");
      expect(snippet(settings), JSON.stringify(settings)).not.toContain("const ACTIONS");
    }
    expect(snippet()).not.toContain("Button");
  });

  it("says whose buttons they are, because the kit only places them", () => {
    const source = ALERT_CONFIG.data?.[0];
    expect(source?.prop).toBe("actions");
    expect(source?.constName).toBe("ACTIONS");
    expect(source?.label).toBe("Actions row");
    expect(String(source?.note)).toContain("the kit only places them");
    expect(hasCitation(String(source?.note))).toBe(false);
  });
});

/* ----------------------------------------------------------- the keyboard table */

describe("the keyboard table", () => {
  it("carries the three rows the sources support, and no other", () => {
    const rows = KEYBOARD_BINDINGS.map((binding) => binding.keys);
    expect(rows).toEqual([["Tab"], ["Enter"], ["Space"]]);
    expect((pageCode.match(/<KeyboardSupportTable/g) ?? []).length).toBe(1);
    // Read out of the page too, so the table cannot exist only in an import.
    const keys = [...pageCode.matchAll(/keys:\s*\[([^\]]*)\]/g)].map((match) =>
      match[1]
        .split(",")
        .map((key) => key.trim().replace(/^["']|["']$/g, ""))
        .filter((key) => key !== ""),
    );
    expect(keys).toEqual([["Tab"], ["Enter"], ["Space"]]);
  });

  it("is right that no key handler exists anywhere in the component", () => {
    const handlers = /onKeyDown|onKeyUp|onKeyPress|onKeyDownCapture|addEventListener\(\s*["']key/i;
    expect(handlers.test(KIT_COMPONENT)).toBe(false);
    expect(KIT_COMPONENT).not.toContain("tabIndex");
    expect(KIT_COMPONENT).not.toContain("autoFocus");
    expect(pageCode).toContain("no key handler");
  });

  it("is right that the button is a native button with a click handler", () => {
    expect(KIT_COMPONENT.match(/<button/g) ?? []).toHaveLength(1);
    expect(KIT_COMPONENT).toContain('type="button"');
    expect(KIT_COMPONENT).toContain("onClick={handleDismiss}");
    // What the button actually does, read from the render rather than from folklore:
    // it hides itself only while nobody else is holding the flag.
    expect(KIT_COMPONENT).toContain("if (!isControlled) setSelfDismissed(true);");
    expect(KIT_COMPONENT).toContain("onDismiss?.();");
  });

  it("is right that Escape does nothing, because nothing listens for it", () => {
    expect(KIT_COMPONENT).not.toContain("Escape");
    expect(pageCode).toContain("Escape");
    expect(pageCode).toContain("does nothing at all");
  });

  it("is right that the glyph cannot take focus either", () => {
    expect(CUSTOM_ICON).toContain("aria-hidden");
    expect(CUSTOM_ICON).toContain("focusable");
    expect(CUSTOM_ICON).not.toMatch(/tabIndex|onKeyDown/);
  });
});

/* ------------------------------------------------------- the words it speaks */

describe("the words the alert says", () => {
  it("has exactly one English sentence in the component, and it is the button's name", () => {
    const found = sentencesIn(KIT_COMPONENT);
    expect([...new Set(found)]).toEqual([KIT_DISMISS_LABEL]);
    // The destructure and the `@default` tag; nothing else speaks a sentence.
    expect(found).toHaveLength(2);
    expect(KIT_COMPONENT).toContain(`dismissLabel = "${KIT_DISMISS_LABEL}"`);
    expect(KIT_COMPONENT).toContain(`aria-label={dismissLabel}`);
  });

  it("is in no catalogue, in any language", () => {
    for (const [language, catalog] of CATALOGS) {
      expect(catalogValues(catalog).includes(KIT_DISMISS_LABEL), language).toBe(false);
      expect(JSON.stringify(catalog), language).not.toContain(KIT_DISMISS_LABEL);
    }
  });

  it("never asks the dictionary for anything", () => {
    const machinery = /useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./;
    expect(machinery.test(KIT_COMPONENT)).toBe(false);
    expect(KIT_COMPONENT).not.toMatch(/\btranslate\(/);
  });

  it("puts that sentence in the application's hands, and says so", () => {
    const topic = pageCode.slice(
      pageCode.indexOf('A11yTopic title="Internationalization"'),
      pageCode.indexOf("</A11yTopic>", pageCode.indexOf('A11yTopic title="Internationalization"')),
    );
    expect(topic.length).toBeGreaterThan(400);
    expect(topic).toContain(KIT_DISMISS_LABEL);
    expect(topic).toContain("dismissLabel");
    expect(topic.replace(/\s+/g, " ")).toContain("no built-in catalogue in any locale");
    for (const prop of TRANSLATED_PROPS) expect(topic, prop).toContain(`<C>${prop}</C>`);
  });

  it("says what happens to that copy when nothing is announced", () => {
    expect(pageCode).toContain('live="off"');
    expect(pageCode).toContain("none of");
  });
});

/* ------------------------------------------ text a reader sees, cited or not */

describe("reader-facing text", () => {
  it("carries no source citation in any control", () => {
    const printed: string[] = [];
    for (const group of ALERT_GROUPS) printed.push(group.title);
    for (const field of ALERT_FIELDS) {
      printed.push(field.label);
      if (field.kind === "choice") {
        for (const option of field.options) printed.push(option.label);
      }
      if (field.kind === "text" && field.placeholder) printed.push(field.placeholder);
    }
    for (const item of ALERT_CONFIG.data ?? []) {
      printed.push(item.label);
      if (item.note) printed.push(item.note);
    }
    expect(printed.length).toBeGreaterThan(60);
    expect(printed.filter((text) => hasCitation(text))).toEqual([]);
  });

  it("carries no source citation in the stage's words", () => {
    for (const text of [
      STAGE_CAPTION,
      STAGE_DISMISS_HINT,
      RESTAGE_BUTTON,
      ICON_PLACEHOLDER,
      KIT_DISMISS_LABEL,
      PRIMARY_ACTION,
      SECONDARY_ACTION,
    ]) {
      expect(hasCitation(text), text).toBe(false);
    }
  });

  it("hides no citation in a comment beside the schema, the stage, the fixture or the page", () => {
    for (const [name, code] of [...DEMO_SOURCES, ["Alert.tsx", KIT_COMPONENT]] as const) {
      expect(commentsOf(code).filter(hasCitation), name).toEqual([]);
    }
  });

  it("hides no citation in the examples a reader copies", () => {
    for (const [name, code] of EXAMPLES) {
      expect(commentsOf(code).filter(hasCitation), name).toEqual([]);
    }
  });

  it("keeps the shipped examples inside the declared API", () => {
    const allowed = new Set([...declaredKeys(KIT_COMPONENT, "AlertProps"), "key", "className"]);
    for (const [name, code] of EXAMPLES) {
      const alerts = alertsIn(code);
      expect(alerts.length, name).toBeGreaterThan(0);
      for (const tag of alerts) {
        for (const attribute of attrNames(tag)) {
          expect(allowed.has(attribute), `${attribute} in ${name}`).toBe(true);
        }
      }
    }
  });

  it("uses only values the kit publishes", () => {
    const intents = [...THEME.matchAll(/^ {2}(info|success|warning|danger|neutral): \{ tone:/gm)].map(
      (match) => match[1],
    );
    expect(intents.sort()).toEqual(["danger", "info", "neutral", "success", "warning"]);
    const variants = /export const ALERT_VARIANTS[^=]*= \[([^\]]*)\]/.exec(THEME)?.[1] ?? "";
    const sizes = /export const CONTROL_SIZES[^=]*= \[([^\]]*)\]/.exec(THEME)?.[1] ?? "";
    const aligns = /export const ALERT_ICON_ALIGNMENTS[^=]*= \[([^\]]*)\]/.exec(THEME)?.[1] ?? "";
    const code = EXAMPLES.map(([, text]) => text).join("\n");
    for (const [, value] of code.matchAll(/intent=\{?"([a-z-]+)"\}?/g)) {
      expect(intents, value).toContain(value);
    }
    for (const [, value] of code.matchAll(/variant=\{?"([a-z-]+)"\}?/g)) {
      expect(variants, value).toContain(`"${value}"`);
    }
    for (const [, value] of code.matchAll(/size=\{?"([a-z]+)"\}?/g)) {
      expect(sizes, value).toContain(`"${value}"`);
    }
    for (const [, value] of code.matchAll(/iconAlign=\{?"([a-z]+)"\}?/g)) {
      expect(aligns, value).toContain(`"${value}"`);
    }
    for (const [, value] of code.matchAll(/live=\{?"([a-z]+)"\}?/g)) {
      expect(["assertive", "polite", "off"], value).toContain(value);
    }
    for (const [, value] of code.matchAll(/color=\{?"([a-z]+)"\}?/g)) {
      expect(THEME, value).toContain(`"${value}"`);
    }
  });
});

/* --------------------------------------------------------- the API section */

describe("the API table describes the interface", () => {
  it("has one row per declared member, and no invented one", () => {
    expect([...ALERT_PROPS.map((row) => row.name)].sort()).toEqual(
      [...declaredKeys(KIT_COMPONENT, "AlertProps")].sort(),
    );
  });

  it("documents a default only where the render applies one, with its value", () => {
    const cornerDefault = /export const DEFAULT_SURFACE_CORNER[^=]*=\s*\n?\s*"([^"]+)"/.exec(
      THEME,
    )?.[1];
    for (const row of ALERT_PROPS) {
      const declared = new RegExp(`\\b${row.name}\\s*=\\s*("[^"]+"|[A-Za-z_][\\w.]*)`).exec(
        destructuring,
      );
      if (row.default === undefined) {
        expect(declared, `${row.name} is defaulted in the render but not documented`).toBeNull();
        continue;
      }
      expect(declared, `${row.name} carries a default the render does not`).not.toBeNull();
      let value = declared?.[1]?.replace(/^"|"$/g, "");
      if (value === "DEFAULT_SURFACE_CORNER") value = cornerDefault;
      expect(row.default.replace(/^"|"$/g, ""), row.name).toBe(value);
    }
  });

  it("says something true about every row", () => {
    for (const row of ALERT_PROPS) {
      expect(row.type.length, row.name).toBeGreaterThan(0);
      const described = String(row.description);
      expect(described.length, row.name).toBeGreaterThan(20);
      expect(described, row.name).not.toBe("—");
    }
    const documented = ALERT_PROPS.map((row) => row.name);
    for (const field of ALERT_FIELDS) {
      if (field.prop === null) continue;
      expect(documented, field.id).toContain(field.prop);
    }
    expect(documented).toContain("children");
    expect(String(ALERT_PROPS.find((row) => row.name === "tone")?.description)).toContain(
      "Deprecated",
    );
  });

  it("repeats the intent config exactly, because the page leans on it twice", () => {
    const config = THEME.slice(
      THEME.indexOf("export const ALERT_INTENT_CONFIG"),
      THEME.indexOf("};", THEME.indexOf("export const ALERT_INTENT_CONFIG")),
    );
    for (const intent of ["info", "success", "warning", "danger", "neutral"]) {
      const entry = new RegExp(`\\b${intent}: \\{ tone: "([a-z]+)", icon: "([A-Za-z]+)", live: "([a-z]+)" \\}`).exec(
        config,
      );
      expect(entry, `${intent} is not in the config the way the page says`).not.toBeNull();
      const [, tone, icon, live] = entry as RegExpExecArray;
      expect([intent, tone, icon, live]).toEqual([intent, EXPECTED[intent][0], EXPECTED[intent][1], EXPECTED[intent][2]]);
      expect(pageCode, intent).toContain(intent);
    }
    expect(KIT_COMPONENT).toContain("ALERT_INTENT_CONFIG[intent] ?? ALERT_INTENT_CONFIG.neutral");
    expect(pageCode).toContain("falls back to neutral");
  });

  it("keeps the claims about what color and live do apart", () => {
    expect(KIT_COMPONENT).toContain("color ?? tone ?? config.tone");
    expect(KIT_COMPONENT).toContain("const politeness = live ?? config.live;");
    expect(KIT_COMPONENT).toMatch(/politeness === "assertive"\s*\n?\s*\? "alert"/);
    // The page's claim is that `off` renders neither a role nor a live attribute.
    // The attribute does appear in the JSX and is suppressed to `undefined`, which
    // is how React drops it — so the honest check is the suppression, not the text.
    expect(KIT_COMPONENT).toContain('aria-live={politeness === "off" ? undefined : politeness}');
    expect(KIT_COMPONENT).toContain("role={role}");
    expect(pageCode).toContain("renders neither a role nor an");
  });
});

/** The five intents as `common/theme` defines them, spelled out so a silent change
 *  in the shared record has to be noticed by whoever makes it. */
const EXPECTED: Record<string, [string, string, string]> = {
  info: ["blue", "Info", "polite"],
  success: ["emerald", "CheckCircle", "polite"],
  warning: ["amber", "Warning", "assertive"],
  danger: ["red", "Error", "assertive"],
  neutral: ["neutral", "Info", "polite"],
};

/* ------------------------------------------------------ what the pass may not break */

describe("the shipped page", () => {
  it("keeps all five example cards byte-for-byte as they were", () => {
    const head = atHead("react/demo/src/kit-docs/components/alert/AlertPage.tsx");
    const cardsOf = (code: string): string[] =>
      code.match(/[ ]*<ExampleCard\b[\s\S]*?<\/ExampleCard>/g) ?? [];
    const before = cardsOf(head);
    const after = cardsOf(pageCode);
    expect(before).toHaveLength(5);
    expect(after).toHaveLength(5);
    expect(after).toEqual(before);
  });

  it("leaves the example files exactly as they were", () => {
    // The `?raw` imports are the files, so comparing them against `HEAD` is the
    // byte-for-byte check — and the one that matters, because they are what the
    // page renders.
    for (const [name, code] of EXAMPLES) {
      const path = `react/demo/src/kit-docs/components/alert/examples/${name}`;
      expect(atHead(path), name).toBe(code);
    }
  });

  it("still ships the playground, the examples and the four topics in that order", () => {
    expect(stageCode).toContain("<Playground");
    expect(stageCode).toContain("usePlayground(ALERT_CONFIG)");
    const order = [
      "<AlertPlayground />",
      "Examples",
      'A11yTopic title="API"',
      'A11yTopic title="Screen reader"',
      'A11yTopic title="Keyboard"',
      'A11yTopic title="Internationalization"',
    ];
    let cursor = -1;
    for (const needle of order) {
      const at = pageCode.indexOf(needle, cursor + 1);
      expect(at, needle).toBeGreaterThan(cursor);
      cursor = at;
    }
  });

  it("shows the preview's own claims in the hint, where a reader is told them", () => {
    expect(stageCode).toContain("<Hint");
    expect(stageCode).toContain("role");
    expect(stageCode).toContain("aria-labelledby");
    expect(stageCode).toContain("registry");
  });
});
