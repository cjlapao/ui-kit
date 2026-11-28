/**
 * Guards for the Terminal playground's Code view. Every claim the snippet makes is
 * checked against three sources of truth: the emitter's real output, the defaults and
 * strings written into react/src/components/Terminal/*, and the types the component
 * declares. Nothing here asserts what the snippet should print from memory — the
 * expectations were read off the emitter and off the component.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  TERMINAL_FIELDS,
  printedAttributes,
  terminalCode,
  terminalConfig,
} from "./terminalPlayground";
import {
  SESSIONS,
  TERMINAL_HANDLE_PROPS,
  TERMINAL_PROPS,
  TERMINAL_SESSION_PROPS,
  TERMINAL_SURFACE_PROPS,
  TERMINAL_TABS_PROPS,
  THEME_PRESETS,
  TRANSCRIPTS,
  factsOf,
  sessionsOf,
  sessionIdsOf,
  transcriptOf,
} from "./terminalFixture";

import readOnlyCode from "./examples/ReadOnlyOutput.tsx?raw";
import sessionDeckCode from "./examples/SessionDeck.tsx?raw";
import streamingCode from "./examples/StreamingHandle.tsx?raw";
import twoSchemesCode from "./examples/TwoSchemes.tsx?raw";
import emptyDeckCode from "./examples/EmptyDeck.tsx?raw";
import gridAndSizeCode from "./examples/GridAndSize.tsx?raw";
import pageCode from "./TerminalPage.tsx?raw";
import stageCode from "./TerminalPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TERMINAL_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return terminalCode({ state, data: {}, h: createEmitter(terminalConfig, state) });
};

const card = (changes: Partial<PlaygroundState> = {}): string =>
  snippet({ deck: "card", ...changes });
const deck = (changes: Partial<PlaygroundState> = {}): string =>
  snippet({ deck: "deck", ...changes });

/** The element itself, from `<Terminal` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<(Terminal|TerminalTabs)[\s/>]/.exec(code);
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
    if (depth === 0 && code.startsWith("/>", index)) return code.slice(match.index, index + 2);
  }
  throw new Error("the printed card never closes");
};

/** Just the attribute names the tag carries, outside every { … } value. */
const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] => {
  const tag = tagOf(changes);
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
  while ((found = pattern.exec(flat.slice(flat.indexOf(" "))) ?? null)) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

/** The lines the snippet prints between the imports and the component. */
const dataSection = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const start = code.indexOf("// ");
  const end = code.indexOf("export default function");
  return start < 0 || end < 0 ? "" : code.slice(start, end);
};

const importsOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  return code.slice(0, code.indexOf("export default function"));
};

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const cardSource = (): string =>
  read("../../../../../../react/src/components/Terminal/Terminal.tsx");
const tabsSource = (): string =>
  read("../../../../../../react/src/components/Terminal/TerminalTabs.tsx");
const viewportSource = (): string =>
  read("../../../../../../react/src/components/Terminal/TerminalViewport.tsx");
const themesSource = (): string =>
  read("../../../../../../react/src/components/Terminal/themes.ts");
const engineSource = (): string =>
  read("../../../../../../react/src/components/Terminal/engine.ts");
const typesSource = (): string =>
  read("../../../../../../react/src/components/Terminal/types.ts");
const tabsControlSource = (): string => read("../../../../../../react/src/components/Tabs.tsx");
const dictionary = (): string => read("../../../../../../common/i18n/builtIn/en.ts");

/** The keys one interface in types.ts declares. */
const interfaceKeys = (name: string): string[] => {
  const body = typesSource();
  const start = body.indexOf(`export interface ${name}`);
  if (start < 0) throw new Error(`types.ts declares no ${name}`);
  const end = body.indexOf("\n}", start);
  return [...body.slice(start, end).matchAll(/^ {2}(\w+)\??:/gm)].map((match) => match[1]);
};

/** `TerminalSurfaceProps` is a `Pick<PanelProps, …>`, so its keys are a string list. */
const surfaceKeys = (): string[] => {
  const body = typesSource();
  const start = body.indexOf("TerminalSurfaceProps = Pick<");
  if (start < 0) throw new Error("types.ts declares no TerminalSurfaceProps");
  const end = body.indexOf(">;", start);
  return [...body.slice(start, end).matchAll(/"(\w+)"/g)].map((match) => match[1]);
};

const SURFACE_KEYS = surfaceKeys();
const CONNECTION_KEYS = interfaceKeys("TerminalConnectionProps");
const SESSION_KEYS = interfaceKeys("TerminalSession");

/** What `<Terminal>` may be handed, straight out of types.ts. */
const cardProps = (): string[] => [
  ...SURFACE_KEYS,
  ...CONNECTION_KEYS,
  "height",
  "ref",
];

/** What `<TerminalTabs>` may be handed: the surface, minus what the deck takes per session. */
const tabsProps = (): string[] => {
  const own = interfaceKeys("TerminalTabsProps");
  const omitted = [
    "initialData",
    "onData",
    "onResize",
    "onReady",
    "onError",
    "onDispose",
  ];
  return [
    ...SURFACE_KEYS,
    ...CONNECTION_KEYS.filter((key) => !omitted.includes(key)),
    ...own,
    "ref",
  ];
};

/** The `name = value` a component destructures, which is where its defaults live. */
const shippedDefault = (source: string, name: string): string | undefined => {
  const match = new RegExp(`${name}\\s*=\\s*("[^"]*"|\\[[^\\]]*\\]|true|false|[\\w.]+|\\d+)`).exec(
    source,
  );
  return match?.[1];
};

/** A table's row names, with the call parens the handle rows carry trimmed off. */
const rows = (table: { name: string }[]): string[] =>
  table.map((row) => row.name.replace(/\(.*$/, "")).filter((name) => name !== "—");

const EXAMPLES: [string, string][] = [
  ["ReadOnlyOutput.tsx", readOnlyCode],
  ["SessionDeck.tsx", sessionDeckCode],
  ["StreamingHandle.tsx", streamingCode],
  ["TwoSchemes.tsx", twoSchemesCode],
  ["EmptyDeck.tsx", emptyDeckCode],
  ["GridAndSize.tsx", gridAndSizeCode],
];

/* ------------------------------------------------ the element the Code view prints */

describe("the element the Code view prints", () => {
  it("opens a plain card with nothing but the transcript it was handed", () => {
    expect(attributesOf({ deck: "card" })).toEqual(["initialData"]);
    expect(tagOf({ deck: "card" })).toContain("initialData={TRANSCRIPT}");
  });

  it("opens a deck with the sessions it was handed and the two buttons", () => {
    expect(attributesOf({ deck: "deck" })).toEqual(["sessions", "onAdd", "onClose"]);
  });

  it("keeps every prop it did not earn out of the snippet", () => {
    const names = new Set([...attributesOf({ deck: "card" }), ...attributesOf({ deck: "deck" })]);
    for (const name of [
      "variant",
      "tone",
      "padding",
      "corner",
      "raisedSurface",
      "specularMode",
      "vibrancy",
      "glassOpacity",
      "borderColor",
      "backgroundColor",
      "maxWidth",
      "className",
      "scheme",
      "terminalTheme",
      "options",
      "readOnly",
      "defaultValue",
      "addLabel",
      "closeLabel",
      "emptyState",
    ]) {
      expect(names, name).not.toContain(name);
    }
  });

  it("prints the props the reader moves, in the component's own spelling", () => {
    const tag = tagOf({
      deck: "card",
      variant: "glass",
      tone: "teal",
      padding: "md",
      corner: "rounded-lg",
      raisedSurface: true,
      className: "shadow-2xl",
      borderColor: "slate",
      backgroundColor: "stone",
      maxWidth: "42rem",
      scheme: "dark",
      readOnly: true,
      height: 400,
      ariaLabel: "Build output",
    });
    expect(tag).toContain('variant="glass"');
    expect(tag).toContain('tone="teal"');
    expect(tag).toContain('padding="md"');
    expect(tag).toContain('corner="rounded-lg"');
    expect(tag).toContain("raisedSurface");
    expect(tag).toContain('className="shadow-2xl"');
    expect(tag).toContain('borderColor="slate"');
    expect(tag).toContain('backgroundColor="stone"');
    expect(tag).toContain('maxWidth="42rem"');
    expect(tag).toContain('scheme="dark"');
    expect(tag).toContain("readOnly");
    expect(tag).toContain("height={400}");
    expect(tag).toContain('ariaLabel="Build output"');
  });

  it("names a flag rather than assigning it true, and assigns it only to say false", () => {
    expect(tagOf({ deck: "card", readOnly: true })).toContain(" readOnly");
    expect(tagOf({ deck: "card", readOnly: false })).not.toContain("readOnly");
    expect(tagOf({ deck: "card", raisedSurface: true })).toContain("raisedSurface");
    expect(tagOf({ deck: "card", raisedSurface: false })).not.toContain("raisedSurface");
  });

  it("asks for a fill hue only of a variant that paints a fill", () => {
    // The kit ignores `backgroundColor` on the default outlined card — its ground comes
    // from that variant's own surface variables — so the Code view must not offer a hue
    // the card would quietly drop.
    expect(
      attributesOf({ deck: "card", variant: "outlined", backgroundColor: "stone" }),
    ).not.toContain("backgroundColor");
    expect(
      attributesOf({ deck: "card", variant: "tonal", backgroundColor: "stone" }),
    ).toContain("backgroundColor");
  });

  it("prints the glass knobs only on a surface you can see through", () => {
    expect(
      attributesOf({ deck: "card", variant: "outlined", glassOpacity: "clear" }),
    ).not.toContain("glassOpacity");
    expect(attributesOf({ deck: "card", variant: "glass", glassOpacity: "clear" })).toContain(
      "glassOpacity",
    );
    expect(
      attributesOf({ deck: "card", variant: "glass", glassOpacity: "clear", vibrancy: "high", specularMode: "halo" }),
    ).toEqual(expect.arrayContaining(["glassOpacity", "vibrancy", "specularMode"]));
    expect(tagOf({ deck: "card", variant: "liquid-glass", specularMode: "halo" })).toContain(
      'specularMode="halo"',
    );
  });

  it("offers the deck its button words only while the buttons are there", () => {
    expect(attributesOf({ deck: "deck", addButton: false })).not.toContain("onAdd");
    expect(attributesOf({ deck: "deck", addButton: false })).not.toContain("addLabel");
    expect(attributesOf({ deck: "deck", closeButton: false })).not.toContain("onClose");
    expect(attributesOf({ deck: "deck", closeButton: false })).not.toContain("closeLabel");
    expect(tagOf({ deck: "deck", addLabel: "Attach a shell" })).toContain(
      'addLabel="Attach a shell"',
    );
    expect(tagOf({ deck: "deck", closeLabel: "Hang up" })).toContain('closeLabel="Hang up"');
  });

  it("offers the empty sentence only to a deck with nothing in it", () => {
    expect(attributesOf({ deck: "deck", sessions: "two", emptyWords: "Nothing" })).not.toContain(
      "emptyState",
    );
    expect(tagOf({ deck: "deck", sessions: "none", emptyWords: "Nothing" })).toContain(
      'emptyState="Nothing"',
    );
    expect(tagOf({ deck: "deck", sessions: "none" })).not.toContain("emptyState");
  });

  it("names the session that opens, and only when the deck has a choice to make", () => {
    expect(attributesOf({ deck: "deck", startAt: "first" })).not.toContain("defaultValue");
    const two = sessionIdsOf("two");
    const three = sessionIdsOf("three");
    expect(tagOf({ deck: "deck", startAt: "last" })).toContain(
      `defaultValue={"${two[two.length - 1]}"}`,
    );
    expect(tagOf({ deck: "deck", sessions: "three", startAt: "second" })).toContain(
      `defaultValue={"${three[1]}"}`,
    );
    expect(attributesOf({ deck: "deck", sessions: "single", startAt: "last" })).not.toContain(
      "defaultValue",
    );
    expect(attributesOf({ deck: "card", startAt: "last" })).not.toContain("defaultValue");
  });

  it("drops the transcript entirely when the card was handed nothing", () => {
    expect(attributesOf({ deck: "card", transcript: "none" })).toEqual([]);
    expect(card({ transcript: "none" })).not.toContain("TRANSCRIPT");
  });

  it("prints the engine's own settings only when the reader moved them", () => {
    expect(card()).not.toContain("OPTIONS");
    expect(card({ optionsPreset: "large" })).toContain("const OPTIONS = {");
    expect(card({ optionsPreset: "large" })).toContain("options={OPTIONS}");
    expect(card({ optionsPreset: "kit" })).not.toContain("options=");
  });

  it("imports exactly what the snippet uses, and never React", () => {
    const plain = importsOf({ deck: "card" });
    expect(plain).toContain('import { Terminal } from "@cjlapao/ui-kit"');
    expect(plain).not.toContain("TerminalTabs");
    expect(plain).not.toContain("TerminalSession");
    expect(plain).not.toContain("TerminalTheme");
    const moved = importsOf({ deck: "deck", sessions: "two", themePreset: "night" });
    expect(moved).toContain("TerminalTabs");
    expect(moved).toContain("TerminalSession");
    expect(moved).not.toContain("Terminal }");
    expect(snippet({ deck: "card", themePreset: "paper" })).toContain(
      'import type { TerminalTheme } from "@cjlapao/ui-kit"',
    );
    for (const changes of [{ deck: "card" }, { deck: "deck" }]) {
      expect(snippet(changes)).not.toMatch(/import\s+React/);
    }
  });

  it("prints only attributes the component declares", () => {
    const declared = new Set([...cardProps(), ...tabsProps(), ...printedAttributes()]);
    for (const name of [
      ...attributesOf({
        deck: "card",
        variant: "glass",
        tone: "blue",
        readOnly: true,
        scheme: "dark",
        optionsPreset: "compact",
        themePreset: "night",
      }),
      ...attributesOf({
        deck: "deck",
        sessions: "three",
        startAt: "last",
        addButton: true,
        closeButton: true,
        addLabel: "New shell",
        closeLabel: "Hang up",
      }),
    ]) {
      expect(declared.has(name), name).toBe(true);
    }
    for (const name of printedAttributes()) {
      expect([...cardProps(), ...tabsProps()], name).toContain(name);
    }
  });

  it("names an attribute for every control the reader can move", () => {
    const moved = new Set([
      ...attributesOf({
        deck: "card",
        variant: "glass",
        tone: "blue",
        padding: "lg",
        corner: "rounded-xl",
        raisedSurface: true,
        glassOpacity: "clear",
        vibrancy: "high",
        specularMode: "halo",
        borderColor: "amber",
        backgroundColor: "teal",
        maxWidth: "40rem",
        className: "x",
        scheme: "light",
        readOnly: true,
        height: 200,
        ariaLabel: "Console",
        optionsPreset: "wide",
        themePreset: "paper",
        transcript: "deploy",
      }),
      ...attributesOf({
        deck: "deck",
        sessions: "three",
        startAt: "second",
        addButton: true,
        closeButton: true,
        addLabel: "New shell",
        closeLabel: "Hang up",
        deckHeight: 500,
        sessionsLabel: "Panes",
      }),
      ...attributesOf({ deck: "deck", sessions: "none", emptyWords: "Nothing attached" }),
    ]);
    for (const name of printedAttributes()) {
      expect(moved.has(name), name).toBe(true);
    }
  });
});

/* ----------------------------------------------- the data the snippet hands over */

describe("the data the snippet hands over", () => {
  it("prints the transcript the preview was handed, byte for byte", () => {
    const code = card({ transcript: "test" });
    expect(code).toContain(JSON.stringify(transcriptOf("test").text));
    expect(dataSection({ transcript: "test" })).toContain("//");
  });

  it("says in the comment above the transcript what the transcript is", () => {
    expect(dataSection({ transcript: "install" })).toContain(TRANSCRIPTS.install.label);
  });

  it("hands the deck every session the preset has, with the fields that make them up", () => {
    const code = deck({ sessions: "locked" });
    for (const session of sessionsOf("locked")) {
      expect(code, session.id).toContain(JSON.stringify(session.label));
    }
    expect(code).toContain("closable: false");
    expect(dataSection({ deck: "deck", sessions: "locked" })).toContain(SESSIONS.locked.label);
  });

  it("says which session cannot be typed into", () => {
    const code = deck({ sessions: "three" });
    expect(code).toContain("readOnly: true");
    expect(factsOf("three").readOnly).toBe(1);
  });

  it("prints an empty array when the deck was handed nothing", () => {
    const code = deck({ sessions: "none" });
    expect(code).toMatch(/const SESSIONS: TerminalSession\[\] = \[]/);
  });

  it("keeps every session's fields inside what one session is documented to hold", () => {
    const documented = new Set([...SESSION_KEYS, "id", "label"]);
    for (const id of Object.keys(SESSIONS) as (keyof typeof SESSIONS)[]) {
      for (const session of SESSIONS[id].sessions) {
        for (const key of Object.keys(session)) {
          expect(documented.has(key), `${id}.${key}`).toBe(true);
        }
      }
    }
  });

  it("prints only the options it names, and never the four the kit owns", () => {
    const literal = (changes: Parameters<typeof deck>[0]): string => {
      const code = deck(changes);
      const start = code.indexOf("const OPTIONS = {");
      expect(start, "the snippet printed no options").toBeGreaterThan(-1);
      return code.slice(start, code.indexOf("};", start));
    };
    const large = literal({ optionsPreset: "large" });
    expect(large).toContain("fontSize: 18");
    for (const owned of ["fontFamily", "cursorBlink", "scrollback", "screenReaderMode"]) {
      expect(large, owned).not.toContain(owned);
    }
    for (const forbidden of ["theme:", "allowTransparency", "disableStdin", "cols:", "rows:"]) {
      expect(large, forbidden).not.toContain(forbidden);
    }
    expect(literal({ optionsPreset: "compact" })).toContain("scrollback: 200");
    expect(literal({ optionsPreset: "wide" })).toContain("lineHeight: 1.6");
    expect(literal({ optionsPreset: "wide" })).not.toContain("fontSize");
  });

  it("keeps the palette small so the merge is the point", () => {
    const night = deck({ themePreset: "night" });
    expect(night).toContain("const TERMINAL_THEME: TerminalTheme = {");
    expect(night).toContain("green: ");
    expect(night.match(/: "#/g)?.length).toBe(3);
    expect(night).not.toContain("foreground: ");
    expect(night).toContain(THEME_PRESETS.night.label);
  });

  it("hoists the deck's own handlers only while the buttons that call them are on", () => {
    expect(deck()).toContain("const addSession = () => {");
    expect(deck()).toContain("const closeSession = (id: string) => {");
    expect(deck({ addButton: false })).not.toContain("addSession");
    expect(deck({ closeButton: false })).not.toContain("closeSession");
    expect(deck()).toContain("because the props exist");
  });

  it("says the same thing to the preview and to the page for every session set", () => {
    for (const id of Object.keys(SESSIONS) as (keyof typeof SESSIONS)[]) {
      const code = deck({ sessions: id });
      for (const sessionId of sessionIdsOf(id)) {
        expect(code, sessionId).toContain(JSON.stringify(sessionId));
      }
      expect(code).toContain(SESSIONS[id].label);
    }
  });
});

/* ------------------------------------------- the controls against the component */

describe("the controls against the component they drive", () => {
  it("ships the defaults the controls claim it ships", () => {
    const card_ = cardSource();
    expect(shippedDefault(card_, "height")).toBe("320");
    expect(shippedDefault(card_, "padding")).toBe('"sm"');
    expect(shippedDefault(card_, "variant")).toBe('"outlined"');
    expect(shippedDefault(card_, "tone")).toBe('"none"');
    const tabs = tabsSource();
    expect(shippedDefault(tabs, "height")).toBe("360");
    expect(shippedDefault(tabs, "padding")).toBe('"sm"');
    expect(shippedDefault(tabs, "variant")).toBe('"outlined"');
  });

  it("says the kit's own English, and only those four sentences", () => {
    const tabs = tabsSource();
    expect(shippedDefault(tabs, "ariaLabel")).toBe('"Terminal sessions"');
    expect(shippedDefault(tabs, "addLabel")).toBe('"New terminal"');
    expect(shippedDefault(tabs, "closeLabel")).toBe('"Close terminal"');
    expect(shippedDefault(tabs, "emptyState")).toBe('"No terminal sessions"');
    expect(viewportSource()).toContain('?? "Terminal"');
    expect(dictionary()).not.toMatch(/terminal/i);
  });

  it("makes the close button's name out of the prefix and the session's own label", () => {
    expect(tabsSource()).toContain("${closeLabel}: ${");
    expect(tabsSource()).toContain("closeLabel");
  });

  it("forces the engine's screen-reader mode and keeps readOnly out of options' reach", () => {
    const viewport = viewportSource();
    expect(viewport).toContain("screenReaderMode: true");
    const spread = viewport.indexOf("...p.options");
    expect(spread).toBeGreaterThan(-1);
    expect(viewport.indexOf("disableStdin: p.readOnly"), "readOnly wins over options").toBeGreaterThan(
      spread,
    );
    expect(viewport.indexOf("theme:"), "the palette wins over options").toBeGreaterThan(spread);
    expect(viewport.indexOf("screenReaderMode: true")).toBeLessThan(spread);
    expect(viewport).toContain("scrollback: 5000");
    expect(viewport).toContain("cursorBlink: true");
    expect(viewport).toContain("fontSize: 14");
    expect(viewport).toContain("allowTransparency: true");
    expect(viewport).toContain("...p.terminalTheme");
    expect(viewport).toContain("TERMINAL_DARK_THEME");
    expect(viewport).toContain("TERMINAL_LIGHT_THEME");
  });

  it("imports the engine on demand, after React's first paint", () => {
    expect(engineSource()).toContain("@xterm/xterm");
    expect(engineSource()).toContain("@xterm/addon-fit");
    expect(engineSource()).toMatch(/import\(/);
    const viewport = viewportSource();
    expect(viewport).toContain("loadTerminalEngine()");
    expect(viewport).toContain(".then(({ Terminal, FitAddon })");
    expect(viewport).toContain("requestAnimationFrame(() => handle.fit())");
    expect(viewport).toContain("ResizeObserver");
    expect(viewport).toContain('"resize"');
    expect(viewport).toContain("MutationObserver");
  });

  it("keeps every session mounted, hidden rather than unmounted", () => {
    const tabs = tabsSource();
    expect(tabs).toContain("hidden={session.id !== activeId}");
    expect(tabs).toContain('role="tabpanel"');
    expect(tabs).toContain("aria-labelledby=");
  });

  it("refits only the session on screen, and reports the grid it measured", () => {
    const viewport = viewportSource();
    expect(viewport).toContain("props.active !== false");
    expect(viewport).toContain("fit()");
    expect(viewport).toContain("onResize");
    const tabs = tabsSource();
    expect(tabs).toContain("onResize?.(session.id, size)");
  });

  it("reads the keys the tab list really answers, and no others", () => {
    const control = tabsControlSource();
    expect(control).toContain('"ArrowRight"');
    expect(control).toContain('"ArrowDown"');
    expect(control).toContain('"ArrowLeft"');
    expect(control).toContain('"ArrowUp"');
    expect(control).toContain('"Home"');
    expect(control).toContain('"End"');
    expect(control).toContain("tabIndex={isActive ? 0 : -1}");
    for (const source of [cardSource(), tabsSource(), viewportSource()]) {
      expect(source).not.toContain("onKeyDown");
      expect(source).not.toContain("Escape");
    }
  });

  it("leaves the grid alone: no key handler, no local echo, no mirrored layout", () => {
    for (const source of [cardSource(), tabsSource(), viewportSource(), themesSource()]) {
      expect(source).not.toMatch(/\brtl\b/);
      expect(source).not.toContain("dir=");
    }
    expect(viewportSource()).toContain("onData");
  });

  it("holds the API tables against the types the components declare", () => {
    for (const name of rows(TERMINAL_PROPS)) {
      expect(cardProps(), name).toContain(name);
    }
    for (const name of rows(TERMINAL_TABS_PROPS)) {
      expect(tabsProps(), name).toContain(name);
    }
    for (const name of rows(TERMINAL_SURFACE_PROPS)) {
      expect(SURFACE_KEYS, name).toContain(name);
    }
    for (const name of rows(TERMINAL_SESSION_PROPS)) {
      expect(SESSION_KEYS, name).toContain(name);
    }
    const handle = viewportSource();
    for (const name of rows(TERMINAL_HANDLE_PROPS)) {
      expect(handle + typesSource(), name).toContain(name);
    }
  });

  it("types the tables it prints, and covers what the components actually take", () => {
    const documented = new Set(rows(TERMINAL_PROPS));
    for (const key of CONNECTION_KEYS) {
      expect(documented.has(key) || key === "onDispose", key).toBe(true);
    }
    const tabRows = new Set(rows(TERMINAL_TABS_PROPS));
    for (const key of interfaceKeys("TerminalTabsProps")) {
      expect(tabRows.has(key), key).toBe(true);
    }
    for (const row of [...TERMINAL_PROPS, ...TERMINAL_TABS_PROPS, ...TERMINAL_SURFACE_PROPS]) {
      expect(row.type.length, row.name).toBeGreaterThan(2);
      expect(row.description.length, row.name).toBeGreaterThan(40);
    }
  });
});

/* ------------------------------------------------- the labels the reader is shown */

describe("the labels the reader is shown", () => {
  it("keeps source citations out of every control", () => {
    const groups = new Map(terminalConfig.groups.map((group) => [group.id, group.title]));
    for (const field of TERMINAL_FIELDS) {
      expect(hasCitation(field.label), field.label).toBe(false);
      const title = groups.get(field.group) ?? field.group;
      expect(hasCitation(title), title).toBe(false);
    }
  });

  it("keeps them out of the snippet, whatever the knobs are set to", () => {
    for (const changes of [
      { deck: "card" },
      { deck: "deck" },
      { deck: "deck", sessions: "locked", startAt: "last" },
      { deck: "card", themePreset: "paper", optionsPreset: "wide" },
      { deck: "deck", sessions: "none", emptyWords: "Nothing yet" },
    ]) {
      const code = snippet(changes);
      expect(hasCitation(code), JSON.stringify(changes)).toBe(false);
      expect(code).not.toMatch(/react\/src/);
    }
  });

  it("keeps them out of the stage's own sentences and out of the examples", () => {
    const prose = stageCode.slice(
      stageCode.indexOf("const captionFor"),
      stageCode.indexOf("/* ── The stage"),
    );
    expect(prose.length).toBeGreaterThan(500);
    expect(hasCitation(prose)).toBe(false);
    expect(hasCitation(pageCode)).toBe(false);
    for (const [name, code] of EXAMPLES) {
      expect(code, name).not.toMatch(/\.tsx?:\d/);
      expect(code, name).not.toMatch(/\(:\d/);
      expect(code, name).not.toContain("react/src");
    }
  });

  it("shows the examples the page says it shows, built out of the kit", () => {
    for (const [name] of EXAMPLES) {
      expect(pageCode, name).toContain(`./examples/${name}`);
    }
    expect(pageCode).not.toContain("TabbedTerminal");
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toContain("@cjlapao/ui-kit");
      expect(code, name).not.toContain("Math.random");
    }
    expect(sessionDeckCode).toContain("TerminalTabs");
    expect(emptyDeckCode).toContain("emptyState");
    expect(streamingCode).toContain("onReady");
    expect(gridAndSizeCode).toContain("onResize");
    expect(twoSchemesCode).toContain("terminalTheme");
    expect(readOnlyCode).toContain("readOnly");
  });
});
