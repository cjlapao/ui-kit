/**
 * AI Orb's snippet guards, and the page's claims checked against the files that
 * have to support them.
 *
 * `AiOrb` has no DOM to interrogate — one canvas, one CSS gradient — so the Code
 * view is where this page's honesty is most exposed: it prints props, an
 * `appearance` object assembled from six levers, and a borrowed audio resource the
 * orb never asks for itself. Every one of those is asserted against a source
 * outside this folder: the props against `AiOrbProps` as it is written in
 * `react/src`, the appearance keys against `AiOrbAppearance` in `common/aiOrb`, the
 * printed analyser graph against the hook in this folder that really builds one,
 * the keyboard table against a scan for handlers that is expecting to find none,
 * and the one English sentence the implementation contains against all five
 * catalogues, where it is expecting to find nothing.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { AI_ORB_PRESETS } from "@cjlapao/ui-kit";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  AI_ORB_AUDIO_OPTIONS,
  AI_ORB_CONFIG,
  AI_ORB_FIELDS,
  AI_ORB_FILENAME,
  AI_ORB_LEVER_IDS,
  INDEPENDENT_PLACEHOLDER,
  aiOrbCode,
} from "./aiOrbPlayground";
import {
  AI_ORB_APPEARANCE_TABLE,
  AI_ORB_PROPS_TABLE,
  KIT_NO_WEB_AUDIO,
  MICROPHONE_PROP_TYPE,
  MODE_AMBIENT,
  MODE_SIMULATED,
  SOURCE_PREFIX,
  STAGE_CAPTION,
  STAGE_PAUSED,
  VOICE_ANALYSER_NAME,
  VOICE_ANALYSER_NOTE,
  appearanceEntriesOf,
  hexOf,
  safeSizeOf,
} from "./aiOrbFixture";
import audioSourceCode from "./examples/AudioSource.tsx?raw";
import compactCode from "./examples/CompactDefinition.tsx?raw";
import presetsCode from "./examples/Presets.tsx?raw";
import pageCode from "./AiOrbPage.tsx?raw";
import stageCode from "./AiOrbPlayground.tsx?raw";
import schemaCode from "./aiOrbPlayground.ts?raw";
import fixtureCode from "./aiOrbFixture.ts?raw";
import hookCode from "./useDemoAudio.ts?raw";

/* ------------------------------------------------------------------ harness */

/** The four files the orb is made of. Nothing here takes their word for anything. */
const source = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const KIT_COMPONENT = source("../../../../../src/components/AiOrb/AiOrb.tsx");
const RENDERER = source("../../../../../../common/aiOrb/renderer.ts");
const AUDIO_ADAPTER = source("../../../../../../common/aiOrb/audio.ts");
const MODEL = source("../../../../../../common/aiOrb/model.ts");
const ORB_SOURCES: readonly [string, string][] = [
  ["AiOrb.tsx", KIT_COMPONENT],
  ["renderer.ts", RENDERER],
  ["audio.ts", AUDIO_ADAPTER],
  ["model.ts", MODEL],
];

const EXAMPLES: readonly [string, string][] = [
  ["Presets.tsx", presetsCode],
  ["CompactDefinition.tsx", compactCode],
  ["AudioSource.tsx", audioSourceCode],
];

/** Every field's opening value, taken from the schema rather than remembered. */
const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of AI_ORB_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return aiOrbCode({ state, data: {}, h: createEmitter(AI_ORB_CONFIG, state) });
};

/** A spread of the knobs, so a guard that says "whatever the settings" means it. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { state: "speaking" },
  { state: "thinking" },
  { state: "listening", paused: true },
  { preset: "ember" },
  { quality: "high" },
  { size: 96 },
  { size: 0 },
  { label: "Assistant speaking" },
  { glow: "0.5", motionIntensity: "0", definition: "0.25" },
  { coreColor: "#abc", accentColor: "crimson", glowColor: "#ffe9a8" },
  { coreColor: "rgba(0, 0, 0, 0.5)" },
  { audioSource: "analyser" },
  { audioSource: "stream" },
  { audioSource: "analyser", state: "speaking", size: 64, definition: "1" },
  { audioSource: "stream", preset: "ion", label: "Voice assistant" },
];

/** The printed element, brace- and quote-aware, so a nested `/>` cannot end it early. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<AiOrb[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no orb");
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
  throw new Error("the printed orb never closes");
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

/** Every `<AiOrb>` in a file, so an example cannot hide an undocumented prop. */
const orbsIn = (code: string): string[] => {
  const found: string[] = [];
  const opener = /<AiOrb[\s/>]/g;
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

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const line = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return line
    ? line[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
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
    expect(transpile(`${snippet()}\nconst broken = <AiOrb`)).not.toEqual([]);
    expect(transpile(`${snippet()}\nconst broken = ;`)).not.toEqual([]);
  });

  it("parses every example file the page ships", () => {
    for (const [name, code] of EXAMPLES) {
      expect(transpile(code), name).toEqual([]);
    }
  });

  it("imports the one component it uses, once", () => {
    for (const settings of MATRIX) {
      expect(kitImports(settings), JSON.stringify(settings)).toEqual(["AiOrb"]);
    }
  });

  it("is filed under the name the Code view shows", () => {
    expect(AI_ORB_FILENAME).toBe("AiOrb.tsx");
    expect(stageCode).toContain(`filename={AI_ORB_FILENAME}`);
  });
});

/* ------------------------------------------------------- the opening element */

describe("the element the controls open on", () => {
  it("prints nothing, because the kit's own defaults are the opening values", () => {
    expect(tagOf()).toBe("<AiOrb />");
    expect(attributesOf()).toEqual([]);
    const destructuring = KIT_COMPONENT.slice(
      KIT_COMPONENT.indexOf("export const AiOrb = memo"),
      KIT_COMPONENT.indexOf("}: AiOrbProps)"),
    );
    for (const [name, value] of [
      ["state", '"idle"'],
      ["preset", '"solar"'],
      ["size", "240"],
      ["quality", '"balanced"'],
      ["paused", "false"],
    ] as const) {
      const field = AI_ORB_FIELDS.find((each) => each.id === name);
      const printed = typeof field?.default === "string" ? `"${field.default}"` : String(field?.default);
      expect(printed, name).toBe(value);
      expect(destructuring, `${name} is not defaulted in the render`).toContain(`${name} = ${value}`);
    }
  });

  it("prints exactly the one attribute a moved field stands for", () => {
    const moved: [string, string, string][] = [
      ["state", "speaking", 'state="speaking"'],
      ["state", "thinking", 'state="thinking"'],
      ["preset", "ember", 'preset="ember"'],
      ["quality", "high", 'quality="high"'],
      ["paused", "true", "paused"],
      ["size", "96", "size={96}"],
      ["label", "Assistant", 'label="Assistant"'],
    ];
    for (const [id, value, printed] of moved) {
      const parsed: PlaygroundValue =
        id === "size" ? Number(value) : id === "paused" ? true : value;
      const code = snippet({ [id]: parsed });
      const field = AI_ORB_FIELDS.find((each) => each.id === id);
      expect(attributesOf({ [id]: parsed }), id).toEqual([field?.prop ?? id]);
      expect(code, id).toContain(printed);
    }
  });

  it("names only props the component declares and the page documents", () => {
    const declared = declaredKeys(KIT_COMPONENT, "AiOrbProps");
    const documented = AI_ORB_PROPS_TABLE.map((row) => row.name);
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) {
        expect(declared, `${name} in ${JSON.stringify(settings)}`).toContain(name);
        expect(documented, `${name} in ${JSON.stringify(settings)}`).toContain(name);
      }
    }
  });

  it("prints a number as an expression, and prints it even when the kit ignores it", () => {
    const code = snippet({ size: 0 });
    expect(code).toContain("size={0}");
    expect(code).not.toContain('size="0"');
    // The guard is in the render, so the snippet keeps the request and the page
    // says what the pixels are: 240 of them.
    expect(safeSizeOf({ size: 0 })).toBe(240);
    expect(KIT_COMPONENT).toContain("Number.isFinite(size) && size > 0 ? size : 240");
  });

  it("leaves an unnamed orb out of the snippet, which is how it leaves the tree", () => {
    expect(tagOf({ label: "" })).toBe("<AiOrb />");
    expect(tagOf({ label: "Voice assistant" })).toContain('label="Voice assistant"');
    expect(KIT_COMPONENT).toContain('aria-hidden={label ? undefined : true}');
  });
});

/* ------------------------------------------------------ the appearance object */

describe("the six appearance levers", () => {
  const levers = ["glow", "motionIntensity", "definition", "coreColor", "accentColor", "glowColor"];

  it("never reaches the snippet as an attribute of its own", () => {
    for (const id of levers) {
      const value = ["glow", "motionIntensity", "definition"].includes(id) ? "0.5" : "#123456";
      const settings = { [id]: value };
      expect(attributesOf(settings), id).toEqual(["appearance"]);
      for (const lever of levers) {
        expect(snippet(settings), `${lever} in ${id}`).not.toContain(`${lever}=`);
      }
    }
  });

  it("arrives as the one object the stage is really passing", () => {
    const code = snippet({
      coreColor: "#123456",
      accentColor: "#654321",
      glowColor: "#abcdef",
      glow: "0.25",
      motionIntensity: "0.75",
      definition: "0.5",
    });
    expect(code).toContain(
      "appearance={{ coreColor: \"#123456\", accentColor: \"#654321\", glowColor: \"#abcdef\", glow: 0.25, motionIntensity: 0.75, definition: 0.5 }}",
    );
    expect(attributesOf({ coreColor: "#123456", glow: "0.25" })).toEqual(["appearance"]);
  });

  it("leaves an untouched lever out, so the preset still supplies it", () => {
    expect(snippet({ glow: "0.5" })).toContain("appearance={{ glow: 0.5 }}");
    expect(snippet({ glow: "0.5" })).not.toContain("definition");
    expect(snippet({ coreColor: "#ffffff" })).toContain('appearance={{ coreColor: "#ffffff" }}');
    // Every lever at the preset's own value is not an override at all.
    expect(tagOf()).toBe("<AiOrb />");
    expect(appearanceEntriesOf({})).toEqual([]);
  });

  it("prints a colour exactly as it was typed, including one the kit will drop", () => {
    const rejected = snippet({ coreColor: "rgba(0, 0, 0, 0.5)" });
    expect(rejected).toContain('coreColor: "rgba(0, 0, 0, 0.5)"');
    // The page's own answer for what happens next, from the row that says it.
    const row = AI_ORB_PROPS_TABLE.find((each) => each.name === "appearance");
    expect(String(row?.description)).toContain("discarded");
  });

  it("prints a shorthand as typed while the caption shows the widened form", () => {
    const code = snippet({ accentColor: "#abc" });
    expect(code).toContain('accentColor: "#abc"');
    expect(hexOf("#abc", "#000000")).toBe("#aabbcc");
    expect(hexOf("crimson", "#000000")).toBe("#000000");
    expect(MODEL).toContain("/^#(?:[\\da-f]{3}|[\\da-f]{6})$/i");
  });

  it("is a lever list that was dumped, not typed", () => {
    expect([...AI_ORB_LEVER_IDS].sort()).toEqual(
      ["audioSource", "coreColor", "definition", "glow", "glowColor", "independent", "accentColor", "motionIntensity"].sort(),
    );
    for (const id of AI_ORB_LEVER_IDS) {
      const field = AI_ORB_FIELDS.find((each) => each.id === id);
      expect(field?.prop, id).toBeNull();
    }
  });
});

/* --------------------------------------------------- the borrowed resource */

describe("the borrowed audio", () => {
  it("names the resource as an expression, with the graph that made it above", () => {
    const code = snippet({ audioSource: "analyser" });
    expect(code).toContain(`audioSource={${VOICE_ANALYSER_NAME}}`);
    // An expression, not a string: the resource is an object the page holds.
    expect(code).not.toContain(`audioSource="${VOICE_ANALYSER_NAME}"`);
    const constLine = code.indexOf(`const ${VOICE_ANALYSER_NAME} = `);
    const element = code.indexOf("<AiOrb");
    expect(constLine).toBeGreaterThan(-1);
    expect(constLine).toBeLessThan(element);
    expect(code.slice(0, constLine)).toContain(`// ${VOICE_ANALYSER_NOTE}`);
  });

  it("prints the graph the demo actually builds, not a description of one", () => {
    const code = snippet({ audioSource: "analyser" });
    for (const fragment of [
      "new AudioContext()",
      "createAnalyser()",
      "fftSize = 256",
      "createOscillator()",
      "frequency.value = 170",
      "gain.value = 0.13",
      "frequency.value = 2.7",
      "gain.value = 0.12",
      "createGain()",
      "context.destination",
    ]) {
      expect(code, fragment).toContain(fragment);
      expect(hookCode, `${fragment} is not in the hook either`).toContain(fragment);
    }
    // Inaudible is not a nicety the snippet is allowed to forget.
    expect(code).toContain("gain.value = 0;");
  });

  it("says who built the graph, because the orb did not", () => {
    expect(VOICE_ANALYSER_NOTE).toContain("the application built this graph");
    expect(snippet({ audioSource: "analyser" })).toContain(VOICE_ANALYSER_NOTE);
    // The adapter borrows; it never goes and asks for a microphone of its own.
    expect(AUDIO_ADAPTER).not.toContain("getUserMedia");
    // And a borrowed analyser is left connected: only a context the adapter owns
    // gets its graph taken apart, which is what the API row promises.
    expect(AUDIO_ADAPTER).toMatch(/if \(owned\) \{\s*analyser\?\.disconnect\(\);/);
  });

  it("takes the microphone from the caller and never asks the browser for it", () => {
    const code = snippet({ audioSource: "stream" });
    expect(code).toContain(`export default function Demo(${MICROPHONE_PROP_TYPE})`);
    expect(code).toContain("audioSource={stream}");
    expect(code).not.toContain("getUserMedia");
    expect(code).not.toContain("mediaDevices");
    expect(code).not.toContain("new AudioContext");
    expect(AUDIO_ADAPTER).toContain("getByteTimeDomainData");
  });

  it("offers the error route only beside a source", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const asked = settings.audioSource !== undefined && settings.audioSource !== "none";
      expect(code.includes("onAudioError"), JSON.stringify(settings)).toBe(asked);
      expect(code.includes("audioSource="), JSON.stringify(settings)).toBe(asked);
    }
    // The handler is the kit's Error reaching the application, message and all.
    expect(snippet({ audioSource: "analyser" })).toContain(
      "onAudioError={(error) => setAudioWarning(error.message)}",
    );
  });

  it("prints no audio at all for the source the controls open on", () => {
    const code = snippet();
    expect(code).not.toContain("audioSource");
    expect(code).not.toContain("AudioContext");
    expect(code).not.toContain("Analyser");
    for (const option of AI_ORB_AUDIO_OPTIONS) {
      expect(hasCitation(String(option.label)), option.value).toBe(false);
    }
  });
});

/* --------------------------------------------------- what no key can reach */

describe("the keyboard table", () => {
  it("carries the one row the sources support, and no other", () => {
    const rows = [...pageCode.matchAll(/keys:\s*\[([^\]]*)\]/g)].map((match) =>
      match[1]
        .split(",")
        .map((key) => key.trim().replace(/^["']|["']$/g, ""))
        .filter((key) => key !== ""),
    );
    expect(rows).toEqual([["Tab"]]);
    expect((pageCode.match(/<KeyboardSupportTable/g) ?? []).length).toBe(1);
  });

  it("is right that no key handler exists anywhere in the orb", () => {
    const handlers = /onKeyDown|onKeyUp|onKeyPress|onKeyDownCapture|addEventListener\(\s*["']key/i;
    for (const [name, code] of ORB_SOURCES) {
      expect(handlers.test(code), name).toBe(false);
    }
    expect(pageCode).toContain("no key, pointer or focus handler");
  });

  it("is right that no pointer or focus handler exists either", () => {
    const handlers = /onPointerDown|onPointerUp|onClick|onMouseDown|onMouseUp|onTouchStart|onFocus|onBlur/;
    for (const [name, code] of ORB_SOURCES) {
      expect(handlers.test(code), name).toBe(false);
    }
  });

  it("is right that the only listeners are the ones the animation needs", () => {
    expect(KIT_COMPONENT).toContain('addEventListener("visibilitychange"');
    expect(KIT_COMPONENT).toContain("window.addEventListener(\"resize\"");
    expect(KIT_COMPONENT).toContain("prefers-reduced-motion: reduce");
    expect(KIT_COMPONENT).not.toMatch(/addEventListener\(\s*["'](key|click|pointer|mouse|touch)/);
  });

  it("grounds the row in the canvas's own attributes", () => {
    expect(KIT_COMPONENT).toContain("tabIndex={-1}");
    expect(KIT_COMPONENT).toMatch(/<canvas[^>]*aria-hidden/);
    expect(pageCode).toContain("tabIndex={-1}");
    expect(pageCode).toContain("aria-hidden");
  });
});

/* ------------------------------------------------------- the words it speaks */

describe("the words the orb says", () => {
  /** A string literal that reads as a sentence: a capital, a space, a full stop. */
  const sentencesIn = (code: string): string[] =>
    [
      ...code.matchAll(/"([^"\\\n]*)"/g),
      ...code.matchAll(/'([^'\\\n]*)'/g),
    ]
      .map((match) => match[1])
      .filter((text) => /^[A-Z]/.test(text) && text.includes(" ") && text.endsWith("."));

  it("has exactly one English sentence in four files", () => {
    const found = ORB_SOURCES.flatMap(([, code]) => sentencesIn(code));
    expect(found).toEqual([KIT_NO_WEB_AUDIO]);
    expect(AUDIO_ADAPTER).toContain(`new Error("${KIT_NO_WEB_AUDIO}")`);
  });

  it("is in no catalogue, in any language", () => {
    for (const [language, catalog] of CATALOGS) {
      expect(catalogValues(catalog).includes(KIT_NO_WEB_AUDIO), language).toBe(false);
      expect(JSON.stringify(catalog).toLowerCase(), language).not.toContain("orb");
    }
  });

  it("never asks the dictionary for anything", () => {
    const machinery = /useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./;
    for (const [name, code] of ORB_SOURCES) {
      expect(machinery.test(code), name).toBe(false);
    }
  });

  it("puts its one user-visible string in the application's hands, not its own", () => {
    expect(KIT_COMPONENT).toContain("aria-label={label || undefined}");
    expect(KIT_COMPONENT).not.toMatch(/>[A-Z][a-z]+ [a-z]/);
    const topic = pageCode.slice(
      pageCode.indexOf('A11yTopic title="Internationalization"'),
      pageCode.indexOf("</A11yTopic>", pageCode.indexOf('A11yTopic title="Internationalization"')),
    );
    expect(topic.length).toBeGreaterThan(200);
    expect(topic).toContain("label");
    expect(topic).toContain("AudioContext");
    expect(topic).toContain("onAudioError");
    // The claim the page used to make, which the sentence above disproves.
    expect(topic.toLowerCase()).not.toMatch(/no (built-in )?(user-facing )?strings/);
  });

  it("has nothing to mirror, so an RTL page draws the same picture", () => {
    expect(KIT_COMPONENT).toContain('inset: "34%"');
    expect(KIT_COMPONENT).not.toMatch(/\b(left|right)\s*:/);
    expect(KIT_COMPONENT).not.toContain("direction");
  });
});

/* ------------------------------------------ text a reader sees, cited or not */

describe("reader-facing text", () => {
  it("carries no source citation in any control", () => {
    const printed: string[] = [];
    for (const group of AI_ORB_CONFIG.groups) printed.push(group.title);
    for (const field of AI_ORB_FIELDS) {
      printed.push(field.label);
      if (field.kind === "choice") {
        for (const option of field.options) printed.push(option.label);
      }
      if (field.kind === "text" && field.placeholder) printed.push(field.placeholder);
    }
    for (const option of AI_ORB_AUDIO_OPTIONS) printed.push(String(option.label));
    printed.push(INDEPENDENT_PLACEHOLDER, AI_ORB_FILENAME, VOICE_ANALYSER_NOTE);
    expect(printed.length).toBeGreaterThan(20);
    expect(printed.filter((text) => hasCitation(text))).toEqual([]);
  });

  it("carries no source citation in the stage's words", () => {
    for (const text of [STAGE_CAPTION, STAGE_PAUSED, SOURCE_PREFIX, MODE_AMBIENT, MODE_SIMULATED]) {
      expect(hasCitation(text), text).toBe(false);
    }
  });

  it("hides no citation in a comment beside the schema, the stage or the fixture", () => {
    for (const [name, code] of [
      ["aiOrbPlayground.ts", schemaCode],
      ["aiOrbFixture.ts", fixtureCode],
      ["AiOrbPlayground.tsx", stageCode],
    ] as const) {
      expect(commentsOf(code).filter(hasCitation), name).toEqual([]);
    }
  });

  it("hides no citation in the examples a reader copies", () => {
    for (const [name, code] of EXAMPLES) {
      expect(commentsOf(code).filter(hasCitation), name).toEqual([]);
    }
  });

  it("keeps the shipped examples inside the declared API", () => {
    const allowed = new Set([...declaredKeys(KIT_COMPONENT, "AiOrbProps"), "key", "className"]);
    for (const [name, code] of EXAMPLES) {
      const orbs = orbsIn(code);
      expect(orbs.length, name).toBeGreaterThan(0);
      for (const tag of orbs) {
        for (const attribute of attrNames(tag)) {
          expect(allowed.has(attribute), `${attribute} in ${name}`).toBe(true);
        }
      }
    }
  });

  it("uses only states and presets the kit publishes", () => {
    const model = MODEL.slice(
      MODEL.indexOf("export type AiOrbState"),
      MODEL.indexOf("export type AiOrbQuality"),
    );
    for (const state of ["idle", "listening", "thinking", "speaking"]) {
      expect(model, state).toContain(`"${state}"`);
    }
    for (const code of [presetsCode, compactCode, audioSourceCode, pageCode]) {
      for (const [, value] of code.matchAll(/state=\{?"([a-z]+)"\}?/g)) {
        expect(["idle", "listening", "thinking", "speaking"], value).toContain(value);
      }
      for (const [, value] of code.matchAll(/preset=\{?"([a-z]+)"\}?/g)) {
        expect(Object.keys(AI_ORB_PRESETS), value).toContain(value);
      }
    }
  });
});

/* --------------------------------------------------------- the API section */

describe("the two tables describe the two interfaces", () => {
  it("has one row per declared member, and no invented one", () => {
    expect([...AI_ORB_PROPS_TABLE.map((row) => row.name)].sort()).toEqual(
      [...declaredKeys(KIT_COMPONENT, "AiOrbProps")].sort(),
    );
    expect([...AI_ORB_APPEARANCE_TABLE.map((row) => row.name)].sort()).toEqual(
      [...declaredKeys(MODEL, "AiOrbAppearance")].sort(),
    );
  });

  it("documents a default only where the render applies one, with its value", () => {
    const destructuring = KIT_COMPONENT.slice(
      KIT_COMPONENT.indexOf("export const AiOrb = memo"),
      KIT_COMPONENT.indexOf("}: AiOrbProps)"),
    );
    for (const row of AI_ORB_PROPS_TABLE) {
      const declared = new RegExp(`\\b${row.name}\\s*=\\s*("[^"]+"|[^,}\\n]+)`).exec(destructuring);
      if (row.default === undefined) {
        expect(declared, `${row.name} is defaulted in the render but not documented`).toBeNull();
        continue;
      }
      expect(declared, `${row.name} carries a default the render does not`).not.toBeNull();
      const value = declared?.[1]?.trim().replace(/^"|"$/g, "");
      expect(row.default.replace(/^"|"$/g, ""), row.name).toBe(value);
    }
  });

  it("quotes the live preset values rather than remembered ones", () => {
    const byName = new Map(AI_ORB_APPEARANCE_TABLE.map((row) => [row.name, String(row.description)]));
    for (const preset of Object.keys(AI_ORB_PRESETS) as (keyof typeof AI_ORB_PRESETS)[]) {
      const base = AI_ORB_PRESETS[preset];
      expect(byName.get("coreColor"), preset).toContain(`${preset} ${base.coreColor}`);
      expect(byName.get("accentColor"), preset).toContain(`${preset} ${base.accentColor}`);
      expect(byName.get("glowColor"), preset).toContain(`${preset} ${base.glowColor}`);
      expect(byName.get("glow"), preset).toContain(`${preset} ${base.glow}`);
      expect(byName.get("motionIntensity"), preset).toContain(`${preset} ${base.motionIntensity}`);
    }
  });

  it("says something about every row, and the field list only speaks for documented props", () => {
    for (const row of [...AI_ORB_PROPS_TABLE, ...AI_ORB_APPEARANCE_TABLE]) {
      expect(row.type.length, row.name).toBeGreaterThan(0);
      const described = String(row.description);
      expect(described.length, row.name).toBeGreaterThan(20);
      expect(described, row.name).not.toBe("—");
    }
    const documented = AI_ORB_PROPS_TABLE.map((row) => row.name);
    for (const field of AI_ORB_FIELDS) {
      if (field.prop === null) continue;
      expect(documented, field.id).toContain(field.prop);
    }
  });
});
