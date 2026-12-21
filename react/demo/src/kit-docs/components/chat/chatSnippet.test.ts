/**
 * Guards for the Chat playground's Code view, and for every claim this page makes
 * about the component.
 *
 * Three sources of truth, none of them memory: what `chatCode` really prints, what
 * `ChatProps` really declares in `react/src/components/Chat.tsx`, and what the
 * conversation really does — which is where the uncomfortable findings live. The
 * transcript has no live region, so tokens arrive in silence; the model picker has
 * no name and paints a model the component is not holding; the word "Thinking" sits
 * on a span with no role while the Spinner beside it carries the only status region
 * the card ever makes; and none of Chat's own sentences — the empty state, the
 * paging button, the apology about the endpoint — is in any of the five catalogs,
 * while the one phrase that *is* translatable belongs to the Spinner, not to Chat.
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
  CHAT_FIELDS,
  CHAT_GROUPS,
  LOCALE_LABEL,
  chatAttributes,
  chatCode,
  chatConfig,
  printedAttributes,
} from "./chatPlayground";
import {
  ARCHIVE_MESSAGES,
  CHAT_EVENT_TYPES,
  CHAT_KEYS,
  CHAT_KEYLESS,
  CHAT_LABELS,
  CHAT_MESSAGE_PROPS,
  CHAT_PROPS,
  CHAT_STORAGE_PROPS,
  CHAT_VARIANTS,
  COPY_FEEDBACK_MS,
  DATASETS,
  DATASET_ORDER,
  DEFAULT_FOLDER_TONE,
  DEFAULT_HEIGHT,
  DEFAULT_KEEP_IN_MEMORY,
  DEFAULT_PAGE_SIZE,
  HARD_CODED_COPY,
  HEADLINE,
  JUMP_THRESHOLD_PX,
  LITERALS_CODE,
  LITERALS_EXCERPTS,
  LOG_EMPTY_TEXT,
  MAX_STORED_MESSAGES,
  PINNED_MODELS,
  PREVIEW_CHARS,
  SENT_TEXT,
  SPINNER_EXCERPTS,
  STAGE_HINT,
  STICK_THRESHOLD_PX,
  STORAGE_KEY_PREFIX,
  STRIP_CAPTION,
  SUBHEAD,
  TITLE_FROM_FIRST_USER_CHARS,
  bagEntries,
  bootChatId,
  bootModel,
  captionOf,
  messagesOf,
  type StageFacts,
} from "./chatFixture";
import { hintFor } from "./ChatPlayground";

import customBubbleCode from "./examples/CustomBubble.tsx?raw";
import localChatCode from "./examples/LocalChat.tsx?raw";
import pagedArchiveCode from "./examples/PagedArchive.tsx?raw";
import restRecipeCode from "./examples/RestRecipe.tsx?raw";
import streamingCode from "./examples/Streaming.tsx?raw";
import pageCode from "./ChatPage.tsx?raw";
import stageCode from "./ChatPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of CHAT_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return chatCode({ state, data: {}, h: createEmitter(chatConfig, state) });
};

/** The element itself, from `<Chat` to its `/>`, for one setting of the knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<Chat[\s/>]/.exec(code);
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
  const consts = [...code.matchAll(/^\s*const ([A-Za-z][A-Za-z0-9_]*)\b/gm)].map((m) => m[1]);
  const hooks = [...code.matchAll(/const \[([^\]]+)\] =/g)].flatMap((m) =>
    m[1].split(",").map((name) => name.trim()),
  );
  const functions = [...code.matchAll(/^\s*(?:async )?function ([A-Za-z][A-Za-z0-9_]*)\b/gm)].map(
    (m) => m[1],
  );
  return [...consts, ...hooks, ...functions];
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
  { deck: "archive" },
  { deck: "empty" },
  { deck: "archive", keepInMemory: 400 },
  { deck: "empty", showRail: false },
  { height: 320 },
  { showRail: false },
  { pageSize: 20 },
  { keepInMemory: 20 },
  { modelsMode: "hidden" },
  { modelsMode: "discovered" },
  { modelsMode: "discovered", baseUrl: "https://api.acme.test/v1" },
  { defaultModel: "docs-nova" },
  { modelsMode: "hidden", defaultModel: "docs-nova" },
  { baseUrl: "https://api.acme.test/v1" },
  { baseUrl: "https://api.acme.test/v1", apiKey: "sk-demo" },
  { apiKey: "sk-demo" },
  { placeholder: "Ask anything" },
  { placeholder: "" },
  { renderMessage: true },
  { renderMessage: true, deck: "empty" },
  { report: true },
  { report: true, deck: "archive" },
  { variant: "glass" },
  { tone: "emerald" },
  { padding: "md" },
  { raisedSurface: true },
  { language: "de" },
  { language: "fr", deck: "empty" },
  {
    deck: "archive",
    report: true,
    renderMessage: true,
    tone: "amber",
    variant: "tonal",
    padding: "lg",
    raisedSurface: true,
    language: "de",
    defaultModel: "docs-slow",
  },
];

/* ----------------------------------------------------- what the source says */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/Chat.tsx");
const spinner = (): string => read("../../../../../../react/src/components/Spinner.tsx");
const chatTypes = (): string => read("../../../../../../common/chat/types.ts");
const chatStorage = (): string => read("../../../../../../common/chat/storage.ts");
const chatMarkdown = (): string => read("../../../../../../common/chat/markdown.ts");
const themeSource = (): string => read("../../../../../../common/theme/Theme.ts");

/** The keys one exported interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const start = source.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm)].map((m) => m[1]);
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
  ["LocalChat.tsx", localChatCode],
  ["PagedArchive.tsx", pagedArchiveCode],
  ["Streaming.tsx", streamingCode],
  ["RestRecipe.tsx", restRecipeCode],
  ["CustomBubble.tsx", customBubbleCode],
];

/* ------------------------------------------------------ the snippet compiles */

describe("what the snippet prints compiles", () => {
  it("transpiles every setting of the knobs without a single diagnostic", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          strict: true,
        },
        reportDiagnostics: true,
        fileName: "ChatDemo.tsx",
      });
      expect(
        (result.diagnostics ?? []).map((diagnostic) =>
          ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
        ),
        `the snippet broke on ${JSON.stringify(settings)}`,
      ).toEqual([]);
    }
  });

  it("prints one import line from the kit, sorted and without repeats", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const lines = code.split("\n").filter((line) => line.includes("@cjlapao/ui-kit"));
      expect(lines).toHaveLength(1);
      const names = kitImports(settings);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
      expect(names).toEqual([...new Set(names)]);
    }
  });

  it("never imports a name the printed code does not use", () => {
    for (const settings of MATRIX) {
      const code = stripped(snippet(settings));
      for (const name of kitImports(settings)) {
        const bare = name.replace(/^type\s+/, "");
        const uses = code
          .split("\n")
          .filter((line) => !line.includes("@cjlapao/ui-kit"))
          .some((line) => new RegExp(`\\b${bare}\\b`).test(line));
        expect(uses, `${bare} is imported for nothing`).toBe(true);
      }
    }
  });

  it("keeps React's own import out of the kit's import line", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const reactLine = /import \{ useState \} from "react";/.test(code);
      expect(reactLine).toBe(settings["report"] === true);
      expect(code).not.toContain('from "@cjlapao/ui-kit";\nimport { useState }');
    }
  });
});

/* ------------------------------------------------ what the tag is allowed to say */

describe("the printed attributes are the component's own", () => {
  it("prints only names ChatProps declares", () => {
    const declared = declaredKeys(component(), "ChatProps");
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings))
        expect(declared, `${name} is not a prop of Chat`).toContain(name);
    }
  });

  it("prints only names this page admits to printing", () => {
    const admitted = printedAttributes();
    for (const settings of MATRIX) {
      for (const name of attributesOf(settings)) expect(admitted).toContain(name);
    }
  });

  it("documents every prop the interface declares, and invents none", () => {
    const declared = declaredKeys(component(), "ChatProps");
    const documented = CHAT_PROPS.map((row) => row.name);
    expect(documented.filter((name) => !declared.includes(name))).toEqual([]);
    expect(declared.filter((name) => !documented.includes(name))).toEqual([]);
  });

  it("documents the storage contract exactly as the interface writes it", () => {
    const declared = declaredKeys(chatTypes(), "ChatStorage");
    const documented = CHAT_STORAGE_PROPS.map((row) => row.name);
    expect(documented).toEqual(declared);
  });

  it("documents the turn exactly as the record writes it", () => {
    const declared = declaredKeys(chatTypes(), "ChatMessage");
    const documented = CHAT_MESSAGE_PROPS.map((row) => row.name);
    expect(documented).toEqual(declared);
  });

  it("leaves the props a reader did not touch off the tag", () => {
    expect(attributesOf({})).toEqual(["storage", "models"]);
    const tag = tagOf({});
    for (const name of ["height", "pageSize", "keepInMemory", "placeholder", "variant", "tone", "padding", "raisedSurface", "showRail", "onEvent", "renderMessage", "baseUrl", "apiKey", "defaultModel"])
      expect(tag, `${name} printed at its default`).not.toContain(`${name}=`);
  });

  it("prints the numbers as numbers, not as strings", () => {
    const tag = tagOf({ height: 320, pageSize: 20, keepInMemory: 20 });
    expect(tag).toContain("height={320}");
    expect(tag).toContain("pageSize={20}");
    expect(tag).toContain("keepInMemory={20}");
  });

  it("prints a closed rail as the false it is", () => {
    expect(tagOf({ showRail: false })).toContain("showRail={false}");
    expect(tagOf({ showRail: true })).not.toContain("showRail");
  });

  it("keeps an API key off the tag until there is an endpoint to send it to", () => {
    expect(tagOf({ apiKey: "sk-demo" })).not.toContain("apiKey");
    expect(tagOf({ apiKey: "sk-demo", baseUrl: "https://api.acme.test/v1" })).toContain(
      'apiKey="sk-demo"',
    );
  });

  it("prints the picker's three states as the three things they are", () => {
    expect(tagOf({ modelsMode: "pinned" })).toContain("models={MODELS}");
    expect(tagOf({ modelsMode: "hidden" })).toContain("models={false}");
    expect(tagOf({ modelsMode: "discovered" })).not.toContain("models=");
  });

  it("declares the pinned list only when the picker is wearing it", () => {
    expect(declaredIn({ modelsMode: "pinned" })).toContain("MODELS");
    expect(declaredIn({ modelsMode: "hidden" })).not.toContain("MODELS");
    expect(declaredIn({ modelsMode: "discovered" })).not.toContain("MODELS");
  });

  it("prints only the five surfaces the prop admits, and no others", () => {
    expect(chatAttributes(seeds({ variant: "glass" }))).toContain('variant="glass"');
    expect(chatAttributes(seeds({ variant: "liquid-glass" }))).not.toContain("variant=");
    const union = /variant\?: "outlined" \| "subtle" \| "elevated" \| "tonal" \| "glass"/;
    expect(component()).toMatch(union);
  });
});

/* ------------------------------------------------------- the store it prints */

describe("the store the snippet hands over", () => {
  it("always builds the store itself, under the deck's own prefix", () => {
    for (const deck of DATASET_ORDER) {
      const code = snippet({ deck });
      expect(code).toContain(
        `const storage = createLocalChatStorage({ prefix: "${DATASETS[deck].prefix}" });`,
      );
      expect(code).toContain("storage={storage}");
    }
  });

  it("declares the rows a seeded deck is made of, with their real ids", () => {
    const code = snippet({ deck: "inbox" });
    expect(declaredIn({ deck: "inbox" })).toEqual(
      expect.arrayContaining(["CHATS", "FOLDERS", "MESSAGES", "storage", "MODELS"]),
    );
    for (const chat of DATASETS.inbox.chats) expect(code).toContain(`"id": "${chat.id}"`);
    for (const folder of DATASETS.inbox.folders) expect(code).toContain(`"name": "${folder.name}"`);
    for (const message of messagesOf(DATASETS.inbox, "chat-refunds"))
      expect(code).toContain(`"id": "${message.id}"`);
  });

  it("seeds through the storage contract rather than behind it", () => {
    const code = snippet({ deck: "inbox" });
    expect(code).toContain("void seed();");
    for (const verb of ["saveFolder(", "createChat(", "updateChat(", "appendMessage("])
      expect(code).toContain(verb);
    // Newest-last-in-the-index is what puts the freshest thread at the top.
    expect(code).toContain("[...CHATS].reverse()");
    expect(code).toContain("if ((await storage.listChats({ top: 1 })).items.length > 0) return;");
  });

  it("generates a long archive instead of printing two hundred and sixty literals", () => {
    const code = snippet({ deck: "archive" });
    expect(code).toContain(`const TRANSCRIPT: ChatMessage[] = Array.from({ length: ${ARCHIVE_MESSAGES} }`);
    expect(code).not.toContain("const MESSAGES");
    expect(code).toContain("for (const message of TRANSCRIPT)");
  });

  it("prints nothing but the store for a room with nothing in it", () => {
    const code = snippet({ deck: "empty" });
    expect(code).not.toContain("const CHATS");
    expect(code).not.toContain("const MESSAGES");
    expect(code).not.toContain("void seed();");
    expect(code).toContain("createLocalChatStorage");
    expect(kitImports({ deck: "empty" })).not.toContain("type ChatMeta");
  });

  it("keeps the printed transcripts and the staged ones the same length", () => {
    expect(messagesOf(DATASETS.inbox, "chat-refunds")).toHaveLength(4);
    expect(messagesOf(DATASETS.archive, "chat-rollout")).toHaveLength(ARCHIVE_MESSAGES);
    expect(messagesOf(DATASETS.empty, "chat-rollout")).toEqual([]);
    expect(bootChatId(DATASETS.inbox)).toBe("chat-refunds");
    expect(bootModel(DATASETS.inbox)).toBe("docs-nova");
    expect(bootModel(DATASETS.archive)).toBeUndefined();
    const keys = bagEntries(DATASETS.archive, DATASETS.archive.prefix).map(([key]) => key);
    expect(keys).toEqual([
      "docs.chat.long-archive.index",
      "docs.chat.long-archive.folders",
      "docs.chat.long-archive.chat.chat-rollout",
    ]);
  });

  it("seeds the archive with alternating turns, so the page and the loop agree", () => {
    const turns = messagesOf(DATASETS.archive, "chat-rollout");
    expect(turns[0].role).toBe("user");
    expect(turns[1].role).toBe("assistant");
    expect(turns[1].content).toContain("Deploy 1:");
    expect(turns[258].content).toContain("Deploy 130:");
    expect(turns.every((message) => message.status === "done")).toBe(true);
    expect(turns.every((message) => message.chatId === "chat-rollout")).toBe(true);
  });

  it("gives every printed message a role the union allows", () => {
    const roles = new Set<string>();
    for (const deck of DATASET_ORDER)
      for (const chat of DATASETS[deck].chats)
        for (const message of messagesOf(DATASETS[deck], chat.id)) roles.add(message.role);
    expect([...roles].sort()).toEqual(["assistant", "user"]);
    expect(chatTypes()).toContain('export type ChatRole = "system" | "user" | "assistant"');
  });

  it("prints the reader's own bubble only when they asked for the seam", () => {
    expect(declaredIn({ renderMessage: true })).toContain("renderBubble");
    expect(snippet({ renderMessage: true })).toContain("renderMessage={renderBubble}");
    expect(snippet({ renderMessage: true })).toContain(
      "function renderBubble(message: ChatMessage, state: { streaming: boolean }) {",
    );
    expect(declaredIn({})).not.toContain("renderBubble");
    expect(kitImports({ renderMessage: true, deck: "empty" })).toContain("type ChatMessage");
  });
});

/* --------------------------------------------------------------- the event log */

describe("the log a reader opts into", () => {
  it("prints no listener at all until the knob is thrown", () => {
    expect(snippet({})).not.toContain("onEvent");
    expect(declaredIn({})).not.toContain("events");
  });

  it("writes the handler the way the component expects it", () => {
    const code = snippet({ report: true });
    expect(code).toContain(
      "onEvent={(event) => setEvents((prev) => [...prev.slice(-3), event.type])}",
    );
    expect(declaredIn({ report: true })).toEqual(expect.arrayContaining(["events", "setEvents"]));
    expect(code).toContain("{events.map((line, index) => (");
    expect(code).toContain("<li key={`${index}:${line}`}>{line}</li>");
  });

  it("names exactly the events the union declares", () => {
    const source = chatTypes();
    const start = source.indexOf("export type ChatEvent");
    expect(start).toBeGreaterThan(-1);
    const block = source.slice(start, source.indexOf("\nexport", start + 20));
    const declared = [...block.matchAll(/type: "([a-z-]+)"/g)].map((m) => m[1]);
    expect([...declared].sort()).toEqual([...CHAT_EVENT_TYPES].sort());
    expect(CHAT_EVENT_TYPES).toHaveLength(9);
  });

  it("wraps the card in a provider only when the reader changed the language", () => {
    for (const settings of MATRIX) {
      const code = snippet(settings);
      const wanted = (settings["language"] ?? "en") !== "en";
      expect(code.includes("<I18nProvider")).toBe(wanted);
      expect(code.includes("</I18nProvider>")).toBe(wanted);
      expect(kitImports(settings).includes("I18nProvider")).toBe(wanted);
    }
  });

  it("holds the provider to a wrapper that cannot touch the document", () => {
    const code = snippet({ language: "de" });
    expect(code).toContain(
      '<I18nProvider locales={{}} locale="de" detect={false} updateDocument={false}>',
    );
  });
});

/* ------------------------------------------------- honesty: what the page says */

describe("what the card really does", () => {
  it("has no live region anywhere in the file", () => {
    const source = component();
    expect(source).not.toContain("aria-live");
    expect(source).not.toContain('role="log"');
    expect(source).not.toContain('role="status"');
    expect(source).not.toContain("aria-relevant");
  });

  it("gives the model picker nothing to be named by", () => {
    const source = component();
    const start = source.indexOf("<Select");
    expect(start).toBeGreaterThan(-1);
    const block = source.slice(start, source.indexOf("</Select>", start));
    expect(block).not.toContain("aria-label");
    expect(block).not.toContain("<label");
    expect(block).toContain('className="w-44"');
  });

  it("labels a span for Thinking and lets the Spinner carry the only status", () => {
    const source = component();
    for (const excerpt of LITERALS_EXCERPTS) expect(source).toContain(excerpt);
    const spinnerSource = spinner();
    for (const excerpt of SPINNER_EXCERPTS) expect(spinnerSource).toContain(excerpt);
  });

  it("installs only the keys this page lists, and no arrows", () => {
    const source = component();
    // The composer is a kit field now: the card's file names no keys there,
    // it hands the chord to the kit's `Textarea` through `onSend`.
    expect(source).toContain("onSend={(text) => void send(text)}");
    expect(source).not.toContain("!event.shiftKey");
    // The two inline fields still listen for their own keys by name.
    expect(source).toContain('event.key === "Enter"');
    expect(source).toContain('event.key === "Escape"');
    expect(source).not.toMatch(/event\.key === "Arrow/);
    for (const row of CHAT_KEYS) expect(row.keys.length).toBeGreaterThan(0);
    // Every key this page claims is one the file really listens for, or a browser default.
    expect(CHAT_KEYS.map((row) => row.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Shift+Enter",
      "Escape",
    ]);
    expect(CHAT_KEYLESS).toHaveLength(1);
  });

  it("keeps its own copy out of every catalog, and the Spinner's phrase inside them", () => {
    const all = CATALOGS.flatMap(([, catalog]) => catalogValues(catalog));
    const collisions: string[] = [];
    for (const row of HARD_CODED_COPY) {
      const said = row.text.trim().toLowerCase();
      if (all.some((value) => value.trim().toLowerCase() === said)) collisions.push(row.text);
      expect(component(), `${row.text} is not in the file`).toContain(row.text);
    }
    // Exactly two words on this card also exist in the kit's dictionaries — and both
    // belong to other components. Chat never asks a dictionary anything, so the
    // coincidence translates nothing: the label a reader hears here is the literal.
    expect(collisions).toEqual(["Retry", "Copied"]);
    expect(all.some((value) => value.toLowerCase() === "loading")).toBe(true);
  });

  it("escapes before it renders the assistant's markdown, and only allows http", () => {
    const source = chatMarkdown();
    expect(component()).toContain("renderChatMarkdown(message.content)");
    expect(component()).toContain("dangerouslySetInnerHTML");
    expect(source).toContain("const escapeHtml =");
    expect(source).toContain("const safeHref =");
    expect(source).toMatch(/\/\^https\?:/);
    expect(source).toContain("noopener noreferrer");
  });

  it("quotes numbers the file really writes", () => {
    const source = squash(component());
    for (const excerpt of LITERALS_CODE.split("\n")) {
      if (excerpt.startsWith("//")) continue;
      expect(squash(source), `${excerpt} is not in the file`).toContain(squash(excerpt));
    }
  });

  it("keeps every documented default in step with the code", () => {
    const source = component();
    expect(source).toContain(`pageSize = ${DEFAULT_PAGE_SIZE},`);
    expect(source).toContain(`keepInMemory = ${DEFAULT_KEEP_IN_MEMORY},`);
    expect(source).toContain(`height = ${DEFAULT_HEIGHT},`);
    expect(source).toContain("showRail = true,");
    expect(source).toContain('placeholder = "Send a message…",');
    expect(source).toContain('variant = "outlined",');
    expect(source).toContain('padding = "none",');
    expect(source).toContain("raisedSurface = false,");
    // The one default the comment and the code disagree about.
    expect(source).toContain('/** @default "neutral" */');
    expect(source).toContain('tone: surfaceTone = "none",');
  });

  it("keeps the storage adapter's own numbers honest", () => {
    const source = chatStorage();
    expect(source).toContain(`options.prefix ?? "${STORAGE_KEY_PREFIX}"`);
    expect(source).toContain("options.maxStoredMessages ?? 1000");
    expect(MAX_STORED_MESSAGES).toBe(1000);
    expect(source).toContain(`slice(0, ${TITLE_FROM_FIRST_USER_CHARS})`);
    expect(source).toContain(`slice(0, ${PREVIEW_CHARS})`);
    expect(source).toContain('"New chat"');
    expect(source).toContain(`tone ?? "${DEFAULT_FOLDER_TONE}"`);
  });

  it("keeps the scroll numbers the page quotes in the file", () => {
    const source = component();
    expect(source).toContain(`distance < ${STICK_THRESHOLD_PX}`);
    expect(source).toContain(`distance > ${JUMP_THRESHOLD_PX}`);
    expect(source).toContain(`setCopied(false), ${COPY_FEEDBACK_MS});`);
  });

  it("is narrower than the surface it sits on, on purpose", () => {
    const theme = squash(themeSource());
    const listed = /SURFACE_VARIANTS = \[([^\]]*)\]/.exec(theme);
    expect(listed).not.toBeNull();
    const all = (listed?.[1] ?? "")
      .split(",")
      .map((value) => value.trim().replace(/["']/g, ""))
      .filter((value) => value !== "");
    expect(all.length).toBeGreaterThan(CHAT_VARIANTS.length);
    for (const variant of CHAT_VARIANTS) expect(all).toContain(variant);
  });
});

/* --------------------------------------------------------- the reader's strings */

describe("nothing the reader reads cites a file", () => {
  it("keeps the snippet free of scaffolding, whatever the knobs", () => {
    for (const settings of MATRIX) expect(hasCitation(snippet(settings))).toBe(false);
  });

  it("keeps every documented row's prose clean", () => {
    const rows: PropDoc[] = [...CHAT_PROPS, ...CHAT_STORAGE_PROPS, ...CHAT_MESSAGE_PROPS];
    for (const row of rows) {
      expect(typeof row.description).toBe("string");
      expect(hasCitation(`${row.name} ${row.type} ${row.default ?? ""} ${row.description}`)).toBe(
        false,
      );
    }
  });

  it("keeps the a11y tables, the copy table and the labels clean", () => {
    const texts = [
      ...CHAT_LABELS.flatMap((row) => [row.node, row.said, row.when]),
      ...CHAT_KEYS.flatMap((row) => [row.keys.join("+"), textOf(row.action)]),
      ...CHAT_KEYLESS.flatMap((row) => [row.keys.join("+"), textOf(row.action)]),
      ...HARD_CODED_COPY.flatMap((row) => [row.text, row.where, row.note]),
    ];
    expect(texts.filter((text) => hasCitation(text))).toEqual([]);
  });

  it("keeps the stage's own sentences clean", () => {
    const texts = [
      STAGE_HINT,
      HEADLINE,
      SUBHEAD,
      STRIP_CAPTION,
      LOG_EMPTY_TEXT,
      SENT_TEXT,
      ...DATASET_ORDER.map((deck) => DATASETS[deck].label),
      ...DATASET_ORDER.map((deck) => DATASETS[deck].note),
      ...DATASET_ORDER.map((deck) => captionOf({ ...({} as StageFacts), mounted: true }, deck)),
      ...Object.values(LOCALE_LABEL),
      ...PINNED_MODELS.map((model) => model.label),
    ];
    expect(texts.filter((text) => hasCitation(text))).toEqual([]);
  });

  it("keeps every hint the stage can print free of scaffolding", () => {
    for (const settings of MATRIX) {
      const said = hintFor({ ...seeds(), ...settings } as PlaygroundState);
      expect(hasCitation(said), said).toBe(false);
    }
  });

  it("keeps the control labels, group titles and option labels clean", () => {
    const texts = [
      ...CHAT_FIELDS.map((row) => row.label),
      ...CHAT_GROUPS.map((row) => row.title),
      ...CHAT_FIELDS.flatMap((row) =>
        row.kind === "choice" ? row.options.map((option) => option.label ?? option.value) : [],
      ),
    ];
    expect(texts.filter((text) => hasCitation(text))).toEqual([]);
  });

  it("keeps the example files' comments free of scaffolding, too", () => {
    for (const [name, code] of EXAMPLES) {
      const comments = [...code.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g)].map((m) => m[0]);
      expect(comments.filter((text) => hasCitation(text)), name).toEqual([]);
    }
  });
});

/* ------------------------------------------------------------ the page's shape */

describe("the page itself", () => {
  it("puts the playground, the tables and the topics on one page", () => {
    expect(pageCode).toContain("export default function ChatPage");
    expect(pageCode).toContain('<ChatPlayground');
    expect(pageCode).toContain('from "./ChatPlayground"');
    expect((pageCode.match(/<PropsTable/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(pageCode).toContain("<KeyboardSupportTable");
    expect((pageCode.match(/<ExampleCard/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("describes every example with a plain sentence, not markup", () => {
    const descriptions = [...pageCode.matchAll(/description=\{?"([^"]*)"/g)].map((m) => m[1]);
    expect(descriptions.length).toBeGreaterThanOrEqual(5);
    for (const text of descriptions) expect(hasCitation(text)).toBe(false);
  });

  it("shows the transcripts the playground shows, as files a reader can open", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, name).toContain("export default function");
      expect(code, name).toContain("<Chat");
      expect(code, name).toContain('"@cjlapao/ui-kit"');
    }
  });

  it("compiles every example on its own", () => {
    for (const [name, code] of EXAMPLES) {
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2020,
          module: ts.ModuleKind.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
          strict: true,
        },
        reportDiagnostics: true,
        fileName: name,
      });
      expect(
        (result.diagnostics ?? []).map((diagnostic) =>
          ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
        ),
        `${name} does not compile`,
      ).toEqual([]);
    }
  });

  it("keeps the stage's attribute names inside the schema it declares", () => {
    expect(stageCode).toContain("preview={Stage}");
    expect(stageCode).toContain('filename="ChatDemo.tsx"');
    expect(stageCode).toContain("code={chatCode}");
    expect(chatAttributes(seeds({}))).toEqual(["storage={storage}", "models={MODELS}"]);
  });

  it("writes the caption and the picker line under the attributes tests read", () => {
    expect(stageCode).toContain(`{...{ [CAPTION_ATTR]: "" }}`);
    expect(stageCode).toContain(`{...{ [REPORT_ATTR]: MODEL_REPORT }}`);
  });
});
