/**
 * The Chat playground's declarative layer: one field list that produces the
 * controls column, the preview's props and the printed snippet.
 *
 * Chat has sixteen own props and all of them are here. Three fields are levers
 * into the data rather than into the component — `Transcript` chooses which
 * store the card is handed, `Event log` decides whether the card's own life gets
 * written down, `Provider language` wraps the stage in a locale the component
 * never reads — and each of them says so in the snippet it prints, or the Code
 * view would be describing a page the reader cannot rebuild.
 *
 * Nothing here reaches the network. `baseUrl` starts empty, which is the
 * component's own default and the state in which it says, in an error bubble,
 * that it stores but does not answer.
 */
import { createElement } from "react";
import { MultiToggle, type ChatEvent, type SurfaceTone } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import {
  DATASETS,
  DATASET_ORDER,
  DEFAULT_KEEP_IN_MEMORY,
  DEFAULT_PAGE_SIZE,
  PINNED_MODELS,
  type ChatDeckId,
} from "./chatFixture";

/* ── option lists, in the order the controls show them ────────────────────── */

const option = (value: string, label?: string) => ({
  value,
  label: label ?? value[0].toUpperCase() + value.slice(1),
});

const VARIANTS = ["outlined", "subtle", "elevated", "tonal", "glass"];
const PADDINGS = ["none", "xs", "sm", "md", "lg", "xl"];
const MODES = [
  { value: "pinned", label: "Pinned list" },
  { value: "discovered", label: "Discover" },
  { value: "hidden", label: "Hidden" },
];
export const LOCALES = ["en", "de", "fr"] as const;
export type ChatLocale = (typeof LOCALES)[number];
export const LOCALE_LABEL: Record<ChatLocale, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
};

/* ── readers: the state, spoken as the component's own types ──────────────── */

const text = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const isOn = (state: PlaygroundState, id: string): boolean => state[id] === true;

const numberOf = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

export function deckOf(state: PlaygroundState): ChatDeckId {
  const value = text(state, "deck");
  return (DATASET_ORDER as string[]).includes(value) ? (value as ChatDeckId) : "inbox";
}

export function modelsModeOf(state: PlaygroundState): "pinned" | "discovered" | "hidden" {
  const value = text(state, "modelsMode");
  return value === "discovered" || value === "hidden" ? value : "pinned";
}

export function toneOf(state: PlaygroundState): SurfaceTone {
  const value = text(state, "tone");
  return (value === "none" || value === "" ? "none" : value) as SurfaceTone;
}

export function localeOf(state: PlaygroundState): ChatLocale {
  const value = text(state, "language");
  return (LOCALES as readonly string[]).includes(value) ? (value as ChatLocale) : "en";
}

/** Whether the reader asked to be told what the component is doing. */
export const isReporting = (state: PlaygroundState): boolean => isOn(state, "report");

/** One log line per event, in the event's own words. */
export function describeEvent(event: ChatEvent): string {
  switch (event.type) {
    case "message-sent":
      return `message-sent · ${event.message.role}`;
    case "message-received":
      return `message-received · ${event.message.status}`;
    case "chat-created":
      return `chat-created · ${event.chat.title}`;
    case "chat-selected":
      return `chat-selected · ${event.id}`;
    case "chat-deleted":
      return `chat-deleted · ${event.id}`;
    case "chat-moved":
      return `chat-moved · ${event.folderId ?? "Unfiled"}`;
    case "stream-aborted":
      return "stream-aborted";
    case "stream-error":
      return `stream-error · ${event.error}`;
    case "storage-error":
      return `storage-error · ${event.error}`;
    default:
      return String((event as { type?: unknown }).type ?? "event");
  }
}

/* ── the attributes, printed only when they differ from the component ─────── */

/** Every attribute name this module is allowed to put on the tag. */
export function printedAttributes(): string[] {
  return [
    "storage",
    "baseUrl",
    "apiKey",
    "defaultModel",
    "models",
    "pageSize",
    "keepInMemory",
    "height",
    "showRail",
    "placeholder",
    "renderMessage",
    "onEvent",
    "variant",
    "tone",
    "padding",
    "raisedSurface",
  ];
}

const DEFAULT_PLACEHOLDER = "Send a message…";
const DEFAULT_HEIGHT = 480;

export function chatAttributes(state: PlaygroundState): string[] {
  const attributes: string[] = ["storage={storage}"];
  const endpoint = text(state, "baseUrl").trim();
  const key = text(state, "apiKey").trim();
  const model = text(state, "defaultModel").trim();
  const mode = modelsModeOf(state);

  if (endpoint !== "") attributes.push(`baseUrl=${JSON.stringify(endpoint)}`);
  if (endpoint !== "" && key !== "") attributes.push(`apiKey=${JSON.stringify(key)}`);
  if (model !== "") attributes.push(`defaultModel=${JSON.stringify(model)}`);
  if (mode === "pinned") attributes.push("models={MODELS}");
  if (mode === "hidden") attributes.push("models={false}");

  const pageSize = numberOf(state, "pageSize", DEFAULT_PAGE_SIZE);
  if (pageSize !== DEFAULT_PAGE_SIZE) attributes.push(`pageSize={${pageSize}}`);
  const keep = numberOf(state, "keepInMemory", DEFAULT_KEEP_IN_MEMORY);
  if (keep !== DEFAULT_KEEP_IN_MEMORY) attributes.push(`keepInMemory={${keep}}`);
  const height = numberOf(state, "height", DEFAULT_HEIGHT);
  if (height !== DEFAULT_HEIGHT) attributes.push(`height={${height}}`);
  if (!isOn(state, "showRail")) attributes.push("showRail={false}");

  const placeholder = text(state, "placeholder");
  if (placeholder !== DEFAULT_PLACEHOLDER)
    attributes.push(`placeholder=${JSON.stringify(placeholder)}`);

  if (isOn(state, "renderMessage")) attributes.push("renderMessage={renderBubble}");
  if (isReporting(state))
    attributes.push(
      "onEvent={(event) => setEvents((prev) => [...prev.slice(-3), event.type])}",
    );

  const variant = text(state, "variant");
  if (variant !== "" && variant !== "outlined") attributes.push(`variant=${JSON.stringify(variant)}`);
  const tone = toneOf(state);
  if (tone !== "none") attributes.push(`tone=${JSON.stringify(tone)}`);
  const padding = text(state, "padding");
  if (padding !== "" && padding !== "none") attributes.push(`padding=${JSON.stringify(padding)}`);
  if (isOn(state, "raisedSurface")) attributes.push("raisedSurface");

  return attributes;
}

/* ── the declarations the snippet needs above the component ───────────────── */

const literal = (value: unknown, indent = "    "): string =>
  JSON.stringify(value, null, 2).replace(/\n/g, `\n${indent}`);

/** The rows the deck holds, typed, with the transcript they belong to. */
export function dataDecls(state: PlaygroundState): string[] {
  const deck = DATASETS[deckOf(state)];
  const decls: string[] = [];
  if (deck.chats.length === 0) return decls;

  decls.push(
    [
      `const CHATS: ChatMeta[] = ${literal(deck.chats)};`,
      `const FOLDERS: ChatFolder[] = ${literal(deck.folders)};`,
    ].join("\n"),
  );

  if (deck.generated) {
    const { chatId, count } = deck.generated;
    decls.push(
      [
        `const TRANSCRIPT: ChatMessage[] = Array.from({ length: ${count} }, (_unused, index) => {`,
        "  const fromUser = index % 2 === 0;",
        "  const turn = Math.floor(index / 2) + 1;",
        "  return {",
        `    id: "${chatId}-\${index}",`,
        `    chatId: "${chatId}",`,
        "    role: fromUser ? \"user\" : \"assistant\",",
        "    content: fromUser",
        "      ? `Deploy \${turn}: what broke in the edge region?`",
        "      : `Deploy \${turn}: the cache was stale for ninety seconds, then drained.`,",
        "    createdAt: new Date(",
        "      Date.UTC(2026, 0, 1 + Math.floor(index / 12), 9, (index % 12) * 5),",
        "    ).toISOString(),",
        "    status: \"done\",",
        "  } satisfies ChatMessage;",
        "});",
      ].join("\n"),
    );
    return decls;
  }

  const lines = ["const MESSAGES: Record<string, ChatMessage[]> = {"];
  for (const chat of deck.chats) {
    lines.push(`  "${chat.id}": ${literal(deck.messages[chat.id] ?? [], "    ")},`);
  }
  lines.push("};");
  decls.push(lines.join("\n"));
  return decls;
}

/** The seed loop — the storage contract used the way a reader's app would. */
export function seedDecl(state: PlaygroundState): string | null {
  const deck = DATASETS[deckOf(state)];
  if (deck.chats.length === 0) return null;
  const transcript = deck.generated ? "TRANSCRIPT" : `MESSAGES[chat.id] ?? []`;
  return [
    "async function seed(): Promise<void> {",
    "  if ((await storage.listChats({ top: 1 })).items.length > 0) return;",
    "  for (const folder of FOLDERS) await storage.saveFolder(folder);",
    "  // Newest first in the rail means newest last into the index, so the deck",
    "  // is created backwards and the card opens the thread the page shows.",
    "  for (const chat of [...CHATS].reverse()) {",
    "    const record = await storage.createChat({ folderId: chat.folderId });",
    "    await storage.updateChat({",
    "      id: record.id,",
    "      title: chat.title,",
    "      ...(chat.model ? { model: chat.model } : {}),",
    "    });",
    `    for (const message of ${transcript})`,
    "      await storage.appendMessage(record.id, { ...message, chatId: record.id });",
    "  }",
    "}",
    "",
    "void seed();",
  ].join("\n");
}

/** The bubble the reader took over, when they asked to. */
export function bubbleDecl(): string {
  return [
    "function renderBubble(message: ChatMessage, state: { streaming: boolean }) {",
    "  return (",
    "    <div",
    "      className={",
    "        message.role === \"user\"",
    "          ? \"max-w-[80%] rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm\"",
    "          : \"max-w-[80%] rounded-lg border border-neutral-200 px-3 py-2 text-sm\"",
    "      }",
    "    >",
    "      <span className=\"whitespace-pre-wrap\">{message.content}</span>",
    "      {state.streaming && <span className=\"ms-1 opacity-60\">…</span>}",
    "    </div>",
    "  );",
    "}",
  ].join("\n");
}

/* ── the snippet ──────────────────────────────────────────────────────────── */

export function chatCode({ state, h }: PlaygroundCodeContext): string {
  const deck = DATASETS[deckOf(state)];
  const language = localeOf(state);
  const reporting = isReporting(state);

  const imports: string[] = ["Chat", "createLocalChatStorage"];
  if (deck.chats.length > 0) {
    imports.push("type ChatMeta", "type ChatFolder");
    if (deck.generated || deck.chats.some((chat) => (deck.messages[chat.id] ?? []).length > 0))
      imports.push("type ChatMessage");
  }
  // The reader's own bubble is typed against the turn, so the type is needed even
  // when the deck itself has nothing to print.
  if (isOn(state, "renderMessage") && !imports.includes("type ChatMessage"))
    imports.push("type ChatMessage");
  if (language !== "en") imports.push("I18nProvider");

  const decls: string[] = [
    `const storage = createLocalChatStorage({ prefix: ${JSON.stringify(deck.prefix)} });`,
  ];
  decls.push(...dataDecls(state));
  const seed = seedDecl(state);
  if (seed !== null) decls.push(seed);
  if (modelsModeOf(state) === "pinned") {
    decls.push(
      `const MODELS = ${JSON.stringify(PINNED_MODELS, null, 2).replace(/\n/g, "\n    ")};`,
    );
  }
  if (isOn(state, "renderMessage")) decls.push(bubbleDecl());

  const body: string[] = [];
  body.push("export default function ChatDemo() {");
  if (reporting) body.push("  const [events, setEvents] = useState<string[]>([]);");
  body.push("  return (");
  body.push('    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">');
  if (language !== "en")
    body.push(
      `      <I18nProvider locales={{}} locale="${language}" detect={false} updateDocument={false}>`,
    );
  const attributes = chatAttributes(state);
  if (attributes.length === 1) {
    body.push("        <Chat storage={storage} />");
  } else {
    body.push("        <Chat");
    for (const attribute of attributes) body.push(`          ${attribute}`);
    body.push("        />");
  }
  if (reporting) {
    body.push('        <ul className="flex flex-col gap-1 font-mono text-[11px] text-neutral-500">');
    body.push("          {events.map((line, index) => (");
    body.push('            <li key={`${index}:${line}`}>{line}</li>');
    body.push("          ))}");
    body.push("        </ul>");
  }
  if (language !== "en") body.push("      </I18nProvider>");
  body.push("    </div>");
  body.push("  );");
  body.push("}");

  if (reporting) decls.unshift('import { useState } from "react";');

  return h.snippet({ imports, decls, body: body.join("\n") });
}

/* ── the fields ───────────────────────────────────────────────────────────── */

const hasEndpoint = (state: PlaygroundState): boolean => text(state, "baseUrl").trim() !== "";
const pickerVisible = (state: PlaygroundState): boolean => modelsModeOf(state) !== "hidden";

export const CHAT_FIELDS: PlaygroundField[] = [
  {
    id: "deck",
    label: "Transcript",
    group: "conversation",
    kind: "custom",
    default: "inbox",
    prop: null,
    // One knob chooses the store, and the store is the transcript, the folders
    // and the rail together — a control that changed only one of them would
    // print a page that cannot exist.
    render: ({ state, set }) =>
      createElement(MultiToggle, {
        fullWidth: true,
        size: "sm",
        options: DATASET_ORDER.map((id) => option(id, DATASETS[id].label)),
        value: deckOf(state),
        onChange: (next: string) => {
          set(
            "deck",
            (DATASET_ORDER as string[]).includes(next) ? next : "inbox",
          );
        },
      }),
  },
  {
    id: "height",
    label: "Height (px)",
    group: "conversation",
    kind: "number",
    default: DEFAULT_HEIGHT,
    min: 240,
    max: 720,
    step: 20,
    prop: "height",
  },
  {
    id: "showRail",
    label: "Rail open at first",
    group: "conversation",
    kind: "toggle",
    default: true,
    prop: "showRail",
  },
  {
    id: "pageSize",
    label: "Messages per page",
    group: "conversation",
    kind: "number",
    default: DEFAULT_PAGE_SIZE,
    min: 10,
    max: 200,
    step: 10,
    prop: "pageSize",
  },
  {
    id: "keepInMemory",
    label: "Kept in memory",
    group: "conversation",
    kind: "number",
    default: DEFAULT_KEEP_IN_MEMORY,
    min: 20,
    max: 400,
    step: 20,
    prop: "keepInMemory",
  },
  {
    id: "modelsMode",
    label: "Model picker",
    group: "endpoint",
    kind: "choice",
    default: "pinned",
    options: MODES,
    control: "segments",
    prop: "models",
    emit: (value) => {
      if (value === "hidden") return "models={false}";
      if (value === "pinned") return "models={MODELS}";
      return null;
    },
  },
  {
    id: "defaultModel",
    label: "Default model",
    group: "endpoint",
    kind: "text",
    default: "",
    placeholder: "docs-nova",
    prop: "defaultModel",
    when: pickerVisible,
  },
  {
    id: "baseUrl",
    label: "Endpoint",
    group: "endpoint",
    kind: "text",
    default: "",
    placeholder: "https://api.acme.test/v1",
    prop: "baseUrl",
  },
  {
    id: "apiKey",
    label: "API key",
    group: "endpoint",
    kind: "text",
    default: "",
    placeholder: "sk-…",
    prop: "apiKey",
    when: hasEndpoint,
  },
  {
    id: "placeholder",
    label: "Placeholder",
    group: "composer",
    kind: "text",
    default: DEFAULT_PLACEHOLDER,
    prop: "placeholder",
  },
  {
    id: "renderMessage",
    label: "Draw the bubble yourself",
    group: "composer",
    kind: "toggle",
    default: false,
    prop: "renderMessage",
    emit: (value) => (value === true ? "renderMessage={renderBubble}" : null),
  },
  {
    id: "report",
    label: "Write down what happens",
    group: "composer",
    kind: "toggle",
    default: false,
    prop: null,
  },
  {
    id: "variant",
    label: "Surface",
    group: "surface",
    kind: "choice",
    default: "outlined",
    options: VARIANTS.map((value) => option(value)),
    prop: "variant",
  },
  {
    id: "tone",
    label: "Tint",
    group: "surface",
    kind: "custom",
    default: "none",
    prop: "tone",
    emit: (value) =>
      value === "none" || value === "" ? null : `tone=${JSON.stringify(value)}`,
    render: ({ state, set }) =>
      createElement(SurfaceToneSwatches, {
        value: toneOf(state),
        onSelect: (next: unknown) => set("tone", String(next)),
      }),
  },
  {
    id: "padding",
    label: "Padding",
    group: "surface",
    kind: "choice",
    default: "none",
    options: PADDINGS.map((value) => option(value)),
    control: "select",
    prop: "padding",
  },
  {
    id: "raisedSurface",
    label: "Raised surface",
    group: "surface",
    kind: "toggle",
    default: false,
    prop: "raisedSurface",
  },
  {
    id: "language",
    label: "Provider language",
    group: "language",
    kind: "choice",
    default: "en",
    options: LOCALES.map((value) => option(value, LOCALE_LABEL[value])),
    prop: null,
  },
];

export const CHAT_GROUPS: PlaygroundGroup[] = [
  { id: "conversation", title: "The conversation", defaultOpen: true },
  { id: "endpoint", title: "The endpoint", defaultOpen: true },
  { id: "composer", title: "The composer", defaultOpen: false },
  { id: "surface", title: "The surface", defaultOpen: false },
  { id: "language", title: "Language", defaultOpen: false },
];

export const chatConfig: PlaygroundConfig = {
  groups: CHAT_GROUPS,
  fields: CHAT_FIELDS,
  data: [],
};
