/**
 * The Chat stage's own vocabulary: the attributes the stage writes, the selectors
 * it measures with, the transcripts it seeds, and the facts it reads back out of
 * a rendered conversation.
 *
 * Everything here is a claim about `react/src/components/Chat.tsx`,
 * `common/chat/storage.ts` and `common/chat/stream.ts`, and the snippet test
 * reads those files to check every one of them — a claim that stops being true
 * stops being writable here.
 *
 * The stage never fakes a server. It uses the kit's own localStorage adapter
 * through the `storage` seam that adapter exists to provide, seeded from the
 * decks below, and it leaves `baseUrl` alone unless the reader types one — which
 * is why the honest thing an unanswered send does here is say so.
 */
import type { ReactNode } from "react";
import type { ChatFolder, ChatMessage, ChatMeta } from "@cjlapao/ui-kit";
import { C, type PropDoc } from "../../shared/A11ySections";

/* ── the stage's own hooks into the DOM ───────────────────────────────────── */

export const STAGE_CLASS = "kit-docs-chat-stage";
export const ROOT_ATTR = "data-chat-demo-root";
export const FRAME_ATTR = "data-chat-frame";
export const CHROME_ATTR = "data-chat-chrome";
export const CAPTION_ATTR = "data-stage-caption";
export const LOG_ATTR = "data-chat-event-log";

export const REPORT_ATTR = "data-report";
export const CHATS_REPORT = "data-chats";
export const FOLDERS_REPORT = "data-folders";
export const MESSAGES_REPORT = "data-messages";
export const ERRORS_REPORT = "data-error-bubbles";
export const OLDER_REPORT = "data-earlier";
export const MODEL_REPORT = "data-model";
export const COMPOSER_REPORT = "data-composer";
export const SEND_REPORT = "data-send";
export const STOPS_REPORT = "data-tab-stops";
export const LIVE_REPORT = "data-live-regions";

/**
 * What the transcript really is, as `Chat` builds it: a `Panel` around a rail
 * (`<aside>`) and a `<main>`, the messages inside the ScrollArea's own slots,
 * each bubble a rounded div, the composer a bare `<textarea aria-label>`.
 */
export const SELECTORS = {
  root: `[${ROOT_ATTR}]`,
  /** The Panel's own section — Chat renders no second one. */
  card: "section",
  rail: "aside",
  main: "main",
  header: "main > header",
  viewport: '[data-slot="scrollarea-viewport"]',
  /** Each transcript row: an avatar beside one bubble. */
  row: '[data-slot="scrollarea-content"] div[class*="items-end"]',
  bubble: 'div[class*="rounded-2xl"]',
  userBubble: 'div[class*="bg-blue-600"]',
  errorBubble: 'div[class*="bg-red-50"]',
  /** The `<details>` a reasoning model earns. */
  thinking: "details",
  /** The spinner's own span, which is labelled without being a labelled thing. */
  spinner: 'span[aria-label="Thinking"]',
  markdown: '[data-slot="scrollarea-content"] pre',
  railToggle: 'button[aria-label="Hide chat list"], button[aria-label="Show chat list"]',
  newChat: 'button[class*="flex-1"]',
  newFolder: 'button[aria-label="New folder"]',
  folderButton: 'aside button[title^="New chat in"]',
  chatRow: "aside button.text-left:not([title])",
  kebab: 'button[aria-label$="actions"]',
  renameChat: 'button[aria-label="Rename chat"]',
  jump: 'button[aria-label="Jump to latest"]',
  modelSelect: "select",
  composer: "textarea",
  totals: '[class*="tabular-nums"]',
  /** Any live region at all — the count this page keeps honest about. */
  live: '[aria-live], [role="log"], [role="status"], [aria-relevant]',
} as const;

/* ── the transcripts the stage seeds ──────────────────────────────────────── */

export type ChatDeckId = "inbox" | "archive" | "empty";

export const DATASET_ORDER: ChatDeckId[] = ["inbox", "archive", "empty"];

export interface ChatDeck {
  id: ChatDeckId;
  label: string;
  /** The prefix the snippet hands `createLocalChatStorage`. */
  prefix: string;
  /** How this data came to be, in the reader's words — printed with the const. */
  note: string;
  folders: readonly ChatFolder[];
  chats: readonly ChatMeta[];
  /** Seeded transcript, keyed by chat id. */
  messages: Readonly<Record<string, readonly ChatMessage[]>>;
  /** A generated transcript instead of a literal one, when the deck has one. */
  generated?: { chatId: string; count: number };
}

const ARCHIVE_CHAT = "chat-rollout";
/** The count the stage stores, and the generator in the snippet reproduces. */
export const ARCHIVE_MESSAGES = 260;

const assistantMarkdown = [
  "Short answer: **no** — seats expire at the end of the term.",
  "",
  "- Annual plans keep the seat count, not the unused seats.",
  "- Monthly plans bill only what is active.",
  "",
  "See [the billing notes](https://docs.acme.test/billing).",
  "",
  "```ts",
  "const billable = seats.filter((s) => s.active);",
  "```",
].join("\n");

const INBOX_MESSAGES: Readonly<Record<string, readonly ChatMessage[]>> = {
  "chat-refunds": [
    {
      id: "msg-refunds-1",
      chatId: "chat-refunds",
      role: "user",
      content: "Do unused seats roll over?",
      createdAt: "2026-01-09T09:12:00.000Z",
      status: "done",
    },
    {
      id: "msg-refunds-2",
      chatId: "chat-refunds",
      role: "assistant",
      content: assistantMarkdown,
      createdAt: "2026-01-09T09:13:00.000Z",
      status: "done",
      model: "docs-nova",
      usage: { prompt_tokens: 412, completion_tokens: 96, total_tokens: 508 },
    },
    {
      id: "msg-refunds-3",
      chatId: "chat-refunds",
      role: "user",
      content: "And a seat cancelled mid-month?",
      createdAt: "2026-01-09T09:18:00.000Z",
      status: "done",
    },
    {
      id: "msg-refunds-4",
      chatId: "chat-refunds",
      role: "assistant",
      content: "It stays open until the period ends, then drops.",
      reasoning: "The customer means proration, not cancellation — answer the money.",
      createdAt: "2026-01-09T09:20:00.000Z",
      status: "done",
      model: "docs-nova",
      usage: { prompt_tokens: 512, completion_tokens: 38, total_tokens: 550 },
    },
  ],
  "chat-onboarding": [
    {
      id: "msg-onboarding-1",
      chatId: "chat-onboarding",
      role: "user",
      content: "The invite email lands in spam.",
      createdAt: "2026-01-08T15:00:00.000Z",
      status: "done",
    },
  ],
};

/**
 * The archive transcript, generated — deterministically, and the Code view
 * prints this same loop rather than 260 literals.
 */
export function archiveMessages(chatId: string, count = ARCHIVE_MESSAGES): ChatMessage[] {
  return Array.from({ length: count }, (_unused, index) => {
    const fromUser = index % 2 === 0;
    const turn = Math.floor(index / 2) + 1;
    return {
      id: `${chatId}-${index}`,
      chatId,
      role: fromUser ? "user" : "assistant",
      content: fromUser
        ? `Deploy ${turn}: what broke in the edge region?`
        : `Deploy ${turn}: the cache was stale for ninety seconds, then drained.`,
      createdAt: new Date(
        Date.UTC(2026, 0, 1 + Math.floor(index / 12), 9, (index % 12) * 5),
      ).toISOString(),
      status: "done",
    } satisfies ChatMessage;
  });
}

export const DATASETS: Record<ChatDeckId, ChatDeck> = {
  inbox: {
    id: "inbox",
    label: "Support inbox",
    prefix: "docs.chat.support-inbox",
    note: "two threads and one folder, written out by hand so the page always shows the same five messages",
    folders: [
      {
        id: "folder-tier1",
        name: "Tier 1",
        tone: "sky",
        createdAt: "2026-01-05T08:00:00.000Z",
      },
    ],
    chats: [
      {
        id: "chat-refunds",
        title: "Refund policy",
        folderId: "folder-tier1",
        createdAt: "2026-01-09T09:12:00.000Z",
        updatedAt: "2026-01-09T09:20:00.000Z",
        model: "docs-nova",
        preview: "And a seat cancelled mid-month?",
        messageTotal: 4,
      },
      {
        id: "chat-onboarding",
        title: "Onboarding gap",
        folderId: null,
        createdAt: "2026-01-08T15:00:00.000Z",
        updatedAt: "2026-01-08T15:05:00.000Z",
        preview: "The invite email lands in spam.",
        messageTotal: 1,
      },
    ],
    messages: INBOX_MESSAGES,
  },
  archive: {
    id: "archive",
    label: "Long archive",
    prefix: "docs.chat.long-archive",
    note: `${ARCHIVE_MESSAGES} turns appended through the storage contract itself — the same loop the Code view prints`,
    folders: [],
    chats: [
      {
        id: ARCHIVE_CHAT,
        title: "Rollout log",
        folderId: null,
        createdAt: "2026-01-02T07:00:00.000Z",
        updatedAt: "2026-01-06T18:40:00.000Z",
        preview: "Deploy 130: the cache was stale for ninety seconds, then drained.",
        messageTotal: ARCHIVE_MESSAGES,
      },
    ],
    messages: {},
    generated: { chatId: ARCHIVE_CHAT, count: ARCHIVE_MESSAGES },
  },
  empty: {
    id: "empty",
    label: "Empty room",
    prefix: "docs.chat.empty-room",
    note: "nothing stored at all — the state a fresh install meets",
    folders: [],
    chats: [],
    messages: {},
  },
};

/** The transcript one deck holds for one chat, generated or literal. */
export function messagesOf(deck: ChatDeck, chatId: string): ChatMessage[] {
  if (deck.generated && deck.generated.chatId === chatId)
    return archiveMessages(chatId, deck.generated.count);
  return [...(deck.messages[chatId] ?? [])];
}

/** The model the freshest chat carries, which is what the picker lands on. */
export function bootModel(deck: ChatDeck): string | undefined {
  const id = bootChatId(deck);
  if (id === null) return undefined;
  return deck.chats.find((chat) => chat.id === id)?.model;
}

/** The id of the chat the component will open by itself — the freshest one. */
export function bootChatId(deck: ChatDeck): string | null {
  if (deck.chats.length === 0) return null;
  return [...deck.chats].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0].id;
}

/**
 * The keys `createLocalChatStorage` keeps its data under, exactly as it writes
 * them. Seeding them is how the stage shows a full transcript without a server,
 * a mock or a lie.
 */
export function bagEntries(deck: ChatDeck, prefix: string): [string, string][] {
  const lines: [string, string][] = [
    [`${prefix}.index`, JSON.stringify(deck.chats)],
    [`${prefix}.folders`, JSON.stringify(deck.folders)],
  ];
  for (const chat of deck.chats)
    lines.push([`${prefix}.chat.${chat.id}`, JSON.stringify(messagesOf(deck, chat.id))]);
  return lines;
}

/* ── the chrome the stage wears ───────────────────────────────────────────── */

export const STRIP_CAPTION = "Chat";
export const HEADLINE = "Support console";
export const SUBHEAD = "Bring your own store — the rail, the folders and the window are the component's";
export const LOG_EMPTY_TEXT =
  "Nothing has happened yet — send a message, open a folder, or ask for earlier turns.";
export const STAGE_HINT =
  "The conversation is the component's own: it opens the freshest chat, keeps its rail, and writes every turn to the store you handed it. The endpoint box is empty on purpose — with no baseUrl a send stores the turn and answers with an honest error.";

/** The pinned picker the stage offers when `models` is not discovered or hidden. */
export const PINNED_MODELS: readonly { id: string; label: string }[] = [
  { id: "docs-nova", label: "Docs Nova" },
  { id: "docs-nova-mini", label: "Docs Nova Mini" },
  { id: "docs-slow", label: "Docs Slow" },
];

/** What the stage types into the composer when a test asks it to speak. */
export const SENT_TEXT = "Does the annual plan prorate?";

/* ── the facts, read off the rendered conversation ────────────────────────── */

export interface StageFacts {
  /** Whether the card mounted at all — nothing else in here means anything. */
  mounted: boolean;
  /** Rows in the rail, folder headers excluded. */
  chats: number;
  /** Folder headers — each one is also a "New chat in …" button. */
  folders: number;
  /** Bubbles in the transcript. */
  messages: number;
  /** Bubbles painted as the caller's own. */
  userShots: number;
  /** Bubbles carrying a failure, inside the transcript. */
  errorShots: number;
  /** Whether the "Load earlier messages" button is on screen. */
  older: boolean;
  /** Whether the `<aside>` rail is rendered at all. */
  rail: boolean;
  /** Whether the rail toggle is display:none — `showRail={false}` hides it too. */
  railToggleHidden: boolean;
  /** Options in the model picker. */
  modelOptions: number;
  /** The picker's current value: "" is no selection at all. */
  modelChosen: string | null;
  /** Whether the composer textarea exists. */
  composer: boolean;
  placeholder: string | null;
  /** The composer's button: Send, or Stop while a stream is in the air. */
  sendLabel: string | null;
  sendDisabled: boolean;
  /** Focusable nodes inside the card, right now. */
  stops: number;
  /** Live regions in the card. This page keeps this number in the light. */
  live: number;
  /** Whether the transcript is showing (vs the empty state). */
  transcript: boolean;
  /** `<details>` blocks openable — one per reasoning turn. */
  reasonings: number;
  /** Fenced code blocks the markdown renderer produced. */
  codeBlocks: number;
  /** The footer's token line, when any turn reported usage. */
  totals: string | null;
}

export const EMPTY_FACTS: StageFacts = {
  mounted: false,
  chats: 0,
  folders: 0,
  messages: 0,
  userShots: 0,
  errorShots: 0,
  older: false,
  rail: false,
  railToggleHidden: false,
  modelOptions: 0,
  modelChosen: null,
  composer: false,
  placeholder: null,
  sendLabel: null,
  sendDisabled: true,
  stops: 0,
  live: 0,
  transcript: false,
  reasonings: 0,
  codeBlocks: 0,
  totals: null,
};

const focusable = (node: HTMLElement): boolean =>
  node.getAttribute("tabindex") !== "-1" &&
  node.getAttribute("aria-hidden") !== "true" &&
  !node.hasAttribute("disabled") &&
  // jsdom does not implement `inert`; read the mark instead of the behaviour.
  !node.closest("[inert]");

const isReal = (node: HTMLElement): boolean =>
  node.closest(".animate-pulse") === null && node.closest("aside") === null;

export function stageFactsOf(root: Element | null): StageFacts {
  const card = root?.querySelector(SELECTORS.card);
  if (!card) return EMPTY_FACTS;
  const select = card.querySelector<HTMLSelectElement>(SELECTORS.modelSelect);
  const toggle = card.querySelector<HTMLElement>(SELECTORS.railToggle);
  const composer = card.querySelector<HTMLTextAreaElement>(SELECTORS.composer);
  const buttons = Array.from(card.querySelectorAll<HTMLButtonElement>("button"));
  const send =
    buttons.find((button) => /^Stop$/.test((button.textContent ?? "").trim())) ??
    buttons.find((button) => /^Send$/.test((button.textContent ?? "").trim())) ??
    null;
  const stops = Array.from(
    card.querySelectorAll<HTMLElement>("button, textarea, select, a[href], input"),
  ).filter(focusable);
  const viewport = card.querySelector(SELECTORS.viewport);
  const totals = Array.from(card.querySelectorAll<HTMLElement>(SELECTORS.totals))
    .map((node) => node.textContent?.trim() ?? "")
    .filter((text) => /\breq\b/.test(text))
    .join(" ");
  return {
    mounted: true,
    chats: card.querySelectorAll(SELECTORS.chatRow).length,
    folders: card.querySelectorAll(SELECTORS.folderButton).length,
    messages: Array.from(card.querySelectorAll<HTMLElement>(SELECTORS.bubble)).filter(isReal)
      .length,
    userShots: Array.from(card.querySelectorAll<HTMLElement>(SELECTORS.userBubble)).filter(
      isReal,
    ).length,
    errorShots: viewport
      ? viewport.querySelectorAll(SELECTORS.errorBubble).length
      : 0,
    older: buttons.some((button) =>
      /Load earlier messages/.test(button.textContent ?? ""),
    ),
    rail: !!card.querySelector(SELECTORS.rail),
    railToggleHidden: (toggle?.getAttribute("class") ?? "").includes("hidden"),
    modelOptions: select ? select.options.length : 0,
    modelChosen: select ? select.value : null,
    composer: !!composer,
    placeholder: composer?.getAttribute("placeholder") ?? null,
    sendLabel: send?.textContent?.trim() ?? null,
    sendDisabled: !!send?.hasAttribute("disabled"),
    stops: stops.length,
    live: card.querySelectorAll(SELECTORS.live).length,
    transcript: !!viewport,
    reasonings: card.querySelectorAll(SELECTORS.thinking).length,
    codeBlocks: viewport ? viewport.querySelectorAll(SELECTORS.markdown).length : 0,
    totals: totals === "" ? null : totals,
  };
}

/**
 * The sentence under the card, assembled from what the card is actually doing.
 * `unchosen` is the one the picker cannot tell on its own: a controlled select
 * with nothing in its value still paints its first option, so what the reader
 * sees and what a send asks for are different things.
 */
export function captionOf(
  facts: StageFacts,
  deck: ChatDeckId,
  unchosen = false,
): string {
  const label = DATASETS[deck].label;
  if (!facts.mounted) return `${label} — the card is not mounted.`;
  const parts: string[] = [];
  parts.push(
    facts.transcript
      ? `${facts.messages} bubbles (${facts.userShots} yours)`
      : "no transcript — the empty state is showing",
  );
  if (facts.rail)
    parts.push(
      `${facts.chats} chats in the rail${facts.folders > 0 ? `, ${facts.folders} folder header${facts.folders === 1 ? "" : "s"}` : ", no folders"}`,
    );
  else parts.push("the rail is closed");
  parts.push(
    facts.older
      ? "earlier turns still in storage"
      : "the whole transcript is in the window",
  );
  parts.push(
    facts.modelOptions === 0
      ? "no model picker"
      : unchosen
        ? `picker painted ${facts.modelChosen} although nothing was chosen`
        : `picker on ${facts.modelChosen}`,
  );
  if (facts.errorShots > 0)
    parts.push(`${facts.errorShots} bubble${facts.errorShots === 1 ? "" : "s"} saying the truth about the endpoint`);
  if (facts.reasonings > 0) parts.push(`${facts.reasonings} foldable reasoning block${facts.reasonings === 1 ? "" : "s"}`);
  if (facts.codeBlocks > 0) parts.push(`${facts.codeBlocks} fenced code block${facts.codeBlocks === 1 ? "" : "s"}`);
  parts.push(`${facts.stops} tab stops`);
  parts.push(`${facts.live} live region${facts.live === 1 ? "" : "s"}`);
  return `${label} — ${parts.join("; ")}.`;
}

/* ── the component's surface, as its own file declares it ─────────────────── */

export const CHAT_PROPS: PropDoc[] = [
  {
    name: "storage",
    type: "ChatStorage",
    default: "createLocalChatStorage()",
    description:
      "The persistence contract, bring your own. The two built-ins speak the same OData-flavoured paging; the local one also takes an injectable key/value bag, which is how this stage arrives fully populated without a server.",
  },
  {
    name: "baseUrl",
    type: "string",
    description:
      "The OpenAI-compatible root a send posts to. Without it the chat honestly archives your turn and answers with an error bubble reading No endpoint is wired to this chat — it stores, but does not answer.",
  },
  {
    name: "apiKey",
    type: "string",
    description:
      "Sent as a Bearer header on both the completion request and model discovery. It is a prop in your bundle, which is the whole argument for a proxy.",
  },
  {
    name: "defaultModel",
    type: "string",
    default: '""',
    description:
      "The model a send asks for, and what the picker starts on. Left empty with a pinned models list the picker renders its options with nothing selected — the discovery path is the only thing that ever picks one for you.",
  },
  {
    name: "models",
    type: "ChatModel[] | false",
    description:
      "Pin the picker's list, pass false to hide it, or omit it and let the component ask baseUrl/models. Discovery that fails returns an empty list, and an empty list means no picker.",
  },
  {
    name: "pageSize",
    type: "number",
    default: "50",
    description:
      "Messages fetched per page, in both directions — the page Load earlier asks storage for.",
  },
  {
    name: "keepInMemory",
    type: "number",
    default: "200",
    description:
      "The ceiling on what the component holds. Older turns stay in storage and reappear through paging; raising it above what is stored is what makes the Load earlier button disappear.",
  },
  {
    name: "height",
    type: "number | string",
    default: "480",
    description:
      "Written straight onto the surface's style, so a number is pixels and a string is whatever CSS accepts. The transcript scrolls inside it; the page does not.",
  },
  {
    name: "showRail",
    type: "boolean",
    default: "true",
    description:
      "Whether the rail opens with the card. It is an initial value, not a grip — the header's toggle owns the rail afterwards, and passing false hides that toggle too, so a closed rail cannot be reopened.",
  },
  {
    name: "placeholder",
    type: "string",
    default: '"Send a message…"',
    description:
      "The composer's placeholder. The textarea's accessible name is the hard-coded Message, so this is decoration, never a label.",
  },
  {
    name: "renderMessage",
    type: "(message: ChatMessage, state: &#123; streaming: boolean &#125;) => ReactNode",
    description:
      "Take the bubble over entirely. Nothing else in the component changes — the rail, the paging and the streaming all keep running underneath whatever you draw.",
  },
  {
    name: "onEvent",
    type: "(event: ChatEvent) => void",
    description:
      "Every observable thing that happens, as a discriminated union: chat-created, chat-selected, chat-deleted, chat-moved, message-sent, message-received, stream-aborted, stream-error, storage-error. The seam the component grows through.",
  },
  {
    name: "variant",
    type: '"outlined" | "subtle" | "elevated" | "tonal" | "glass"',
    default: '"outlined"',
    description:
      "The surface the whole console sits on. Five names, not the nine a Panel accepts — this prop is narrower than Panel's own, by declaration.",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: '"none" in code, "neutral" by comment',
    description:
      "The tint. Its JSDoc promises neutral and the code says none, so the tint you get with no prop is no tint at all; the playground shows the difference rather than repeating the comment.",
  },
  {
    name: "padding",
    type: "SurfacePadding",
    default: '"none"',
    description:
      "The surface's padding, on the shared control scale. None by default because the rail, the header and the composer each bring their own.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Forwarded to the surface it sits on, which forces the first nested-panels depth step — the tinted-card-on-a-matching-background fix.",
  },
];

export const CHAT_STORAGE_PROPS: PropDoc[] = [
  {
    name: "listChats",
    type: "(query?: ChatListQuery) => Promise<ChatPage<ChatMeta>>",
    description:
      "The rail's rows. folderId scopes to one folder, null means Unfiled only, and search matches title and preview — all before skip/top.",
  },
  {
    name: "getChat",
    type: "(id: string) => Promise<ChatRecord | null>",
    description:
      "One chat with its whole transcript. The component windows it itself, so a store that returns everything is doing its job.",
  },
  {
    name: "createChat",
    type: "(init?: &#123; folderId?: string | null; model?: string &#125;) => Promise<ChatRecord>",
    description:
      "New thread, optionally inside a folder. The local adapter titles it New chat and lets the first user turn rename it.",
  },
  {
    name: "updateChat",
    type: "(patch: &#123; id: string; title?: string; folderId?: string | null; model?: string &#125;) => Promise<void>",
    description:
      "Rename, move or switch model. Passing the folderId key moves the chat, and null moves it to the Unfiled shelf.",
  },
  {
    name: "deleteChat",
    type: "(id: string) => Promise<void>",
    description:
      "Gone. The component re-reads the list and opens the freshest survivor if it was the open one.",
  },
  {
    name: "listMessages",
    type: "(chatId: string, query?: MessageListQuery) => Promise<ChatPage<ChatMessage>>",
    description:
      "Oldest-first pages. Load earlier asks for the slice just before the in-memory window, which is the whole paging story.",
  },
  {
    name: "appendMessage",
    type: "(chatId: string, message: ChatMessage) => Promise<void>",
    description:
      "One turn, appended. Both the user's line and the settled assistant turn go through here; failures land in the red banner, not in the transcript.",
  },
  {
    name: "replaceMessages",
    type: "(chatId: string, messages: ChatMessage[]) => Promise<void>",
    description:
      "The whole transcript at once — the streaming commit. The component itself never calls it; a store that batches writes may want it.",
  },
  {
    name: "listFolders",
    type: "() => Promise<ChatFolder[]>",
    description:
      "The rail's groups, sorted by name in the local adapter. A chat whose folderId matches nothing is treated as Unfiled rather than lost.",
  },
  {
    name: "saveFolder",
    type: "(folder: &#123; id?: string; name: string; tone?: TrueColor &#125;) => Promise<ChatFolder>",
    description:
      "Upsert: an id updates, its absence creates. An empty name is refused before anything is written, so the field never stores whitespace.",
  },
  {
    name: "deleteFolder",
    type: "(id: string) => Promise<void>",
    description:
      "The folder goes, its chats stay — they surface on the Unfiled shelf instead of vanishing with it.",
  },
];

export const CHAT_MESSAGE_PROPS: PropDoc[] = [
  {
    name: "id",
    type: "string",
    description:
      "The row key and the handle streaming updates patch by. Storage owns it, which is why the seed above spells them out.",
  },
  {
    name: "chatId",
    type: "string",
    description: "Which thread the turn belongs to — carried on the message as well as keyed by it.",
  },
  {
    name: "role",
    type: '"system" | "user" | "assistant"',
    description:
      "Which side of the table. User turns go right in blue, everything else goes left; a system turn renders on the assistant's side and is dropped before the wire sees it.",
  },
  {
    name: "content",
    type: "string",
    description:
      "The body. Yours is printed as-is; the assistant's goes through the kit's dependency-free markdown — escaped first, then fenced code, tables, headings, lists and https links, so the only HTML in the bubble is the renderer's.",
  },
  {
    name: "reasoning",
    type: "string",
    description:
      "Chain-of-thought a reasoning model surfaced, kept out of content and shown in a details element a reader opens deliberately.",
  },
  {
    name: "createdAt",
    type: "string",
    description:
      "ISO, storage's clock being the source of truth. The bubble prints it through the runtime's own locale, so the same transcript shows a different time format per machine.",
  },
  {
    name: "status",
    type: '"streaming" | "done" | "error"',
    description:
      "A turn still arriving, finished, or failed. Only done turns go back to the model, which is what stops a half-streamed answer from poisoning the next request.",
  },
  {
    name: "usage",
    type: "ChatUsage",
    description:
      "Tokens as the model reported them. The first bubble that carries them brings out the per-bubble counter and the footer's totals line, formatted by a helper that hard-codes one decimal and a Latin k.",
  },
  {
    name: "model",
    type: "string",
    description: "Which model answered, so a mixed-model thread can say so turn by turn.",
  },
  {
    name: "error",
    type: "string",
    description:
      "Set with an error status: the bubble reddens, the text truncates beside a Retry link that drops the failed turn and resends the last user message.",
  },
];

/* ── what the component puts on the DOM, and what it never puts there ────── */

export interface LabelRow {
  node: string;
  said: string;
  when: string;
}

export const CHAT_LABELS: LabelRow[] = [
  {
    node: "textarea",
    said: "aria-label=\"Message\"",
    when: "always — the composer's only name, whatever the placeholder says",
  },
  {
    node: "button",
    said: "aria-label=\"New folder\"",
    when: "the rail's library glyph, which is the only way in: there is no visible text",
  },
  {
    node: "button",
    said: "aria-label=\"Hide chat list\" / \"Show chat list\"",
    when: "the header toggle, named for the state it will move to — and display:none when showRail is false",
  },
  {
    node: "button",
    said: "aria-label=\"&#123;chat.title&#125; actions\"",
    when: "each row's kebab, painted at opacity-0 until hover or focus",
  },
  {
    node: "button",
    said: "aria-label=\"Rename chat\"",
    when: "beside the open chat's title in the header",
  },
  {
    node: "button",
    said: "aria-label=\"Jump to latest\"",
    when: "only once you have scrolled more than 240px from the bottom",
  },
  {
    node: "span",
    said: "aria-label=\"Thinking\"",
    when: "around the spinner while an answer has not landed — the label sits on a span with no role, so it is the Spinner inside that carries role=status, and what a reader hears is the Spinner's own word for loading, not this card's word for thinking",
  },
  {
    node: "select",
    said: "nothing",
    when: "the model picker in the header: no label, no aria-label, no visible name — and painted on the first model even when the component holds none",
  },
];

export interface KeyRow {
  keys: string[];
  action: ReactNode;
}

/** Only what `Chat.tsx` really installs. Everything else is the browser's. */
export const CHAT_KEYS: KeyRow[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the rail's rows and kebabs, the header toggle, rename, picker, each transcript control and the composer. The ScrollArea viewport is focusable only when it is actually overflowing, so whether the transcript itself is a stop depends on the height you chose.",
  },
  {
    keys: ["Enter"],
    action: (
      <>
        Sends the draft from the composer — the kit&rsquo;s <C>Textarea</C> field hears
        the chord through <C>onSend</C>, prevents the newline and hands the raw text to
        the card, whose <C>send</C> clears the box — and commits the text in the two
        inline fields: renaming a chat and naming a folder. Each treats Enter as yes.
      </>
    ),
  },
  {
    keys: ["Shift", "Enter"],
    action:
      "Puts a newline in the composer. The kit's field only ever prevents plain Enter, so the newline is the textarea's own behaviour, not a feature anyone implemented. A blank composer and a plain Enter is also nothing at all — no send, no newline.",
  },
  {
    keys: ["Escape"],
    action:
      "Cancels the rename field and the folder field, leaving the transcript untouched. Nothing else in the card listens for it — an open kebab menu is DropdownMenu's business, not Chat's.",
  },
];

/** What no key does, said in the same table so nobody has to discover it. */
export const CHAT_KEYLESS: KeyRow[] = [
  {
    keys: ["—"],
    action: (
      <>
        Nothing beyond those four comes from the card: no key walks the transcript and no
        key copies a code block — the copy affordance is a click listener delegated on the
        list, so the fenced block that invites a click is a mouse feature wearing no name.
        The browser does lend a hand where the markup is native: the reasoning fold is a
        real <C>details</C>, so its summary is a tab stop with Enter and Space for free,
        the markdown links are real anchors, and the model picker answers arrows because it
        is a native <C>select</C> — with no name to hear.
      </>
    ),
  },
];

/* ── the strings the component says in its own voice ─────────────────────── */

export interface CopyRow {
  text: string;
  where: string;
  note: string;
}

export const HARD_CODED_COPY: CopyRow[] = [
  {
    text: "New chat",
    where: "the rail's primary button",
    note: "also the title a fresh chat carries until the first user turn renames it",
  },
  {
    text: "Unfiled",
    where: "the shelf header above chats with no folder",
    note: "only drawn when folders exist, because otherwise nothing needs contrasting",
  },
  {
    text: "No chats yet — start one.",
    where: "the empty rail",
    note: "the rail's whole message, with no action attached to it",
  },
  {
    text: "Load earlier messages",
    where: "above the transcript when the window is not the whole story",
    note: "the paging affordance, and the only text the component writes for it",
  },
  {
    text: "Chat, self-sustained",
    where: "the empty state's title, with its own subtitle",
    note: "a marketing line in the component, untranslatable and unavoidable",
  },
  {
    text: "Send",
    where: "the composer's button, replaced by Stop while a stream runs",
    note: "the pair that tells you whether the component is waiting for you or for a model",
  },
  {
    text: "Retry",
    where: "inside a failed bubble",
    note: "drops the failed turn and resends the last user message, with no confirm",
  },
  {
    text: "No endpoint is wired to this chat — it stores, but does not answer.",
    where: "the error bubble a send produces with no baseUrl",
    note: "the most useful sentence in the file, and the one you cannot reword",
  },
  {
    text: "Thinking",
    where: "twice: the spinner's span, and the summary of a reasoning fold",
    note: "one is a label on an unlabelled element, the other readable text",
  },
  {
    text: "Copied",
    where: "the pill that appears for 1200ms after a code block is clicked",
    note: "the only feedback a copy gets, and it is a colour, not a live region",
  },
];

/** Verbatim lines the a11y topic quotes; the test checks each against the file. */
export const LITERALS_EXCERPTS: string[] = [
  'placeholder = "Send a message…"',
  'aria-label="Message"',
  'aria-label={railOpen ? "Hide chat list" : "Show chat list"}',
  'aria-label={`${chat.title} actions`}',
  '"No endpoint is wired to this chat — it stores, but does not answer."',
  'new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })',
  'n >= 1000 ? `${(n / 1000).toFixed(1)}k`',
  'totals.cost > 0 && <span>${totals.cost.toFixed(3)}</span>',
  '{totals.requests} req',
  '"(stopped)"',
  'aria-label="Thinking"',
];

/** The Spinner's own line, checked against its file by the snippet test. */
export const SPINNER_EXCERPTS: string[] = [
  '<span className="inline-flex items-center gap-2" role="status">',
  '<span className="sr-only">{t("kit.spinner.loading")}</span>',
];

export const LITERALS_CODE = [
  "// react/src/components/Chat.tsx — in the component's own voice",
  'placeholder = "Send a message…"',
  'aria-label="Message"',
  'aria-label={railOpen ? "Hide chat list" : "Show chat list"}',
  'aria-label={`${chat.title} actions`}',
  '"No endpoint is wired to this chat — it stores, but does not answer."',
  '"Chat, self-sustained"',
  'Load earlier messages',
  '"(stopped)"',
  '<span className="flex items-center gap-1 py-1" aria-label="Thinking">',
  '// and the numbers:',
  'new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })',
  'n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n)',
  '<span>${totals.cost.toFixed(3)}</span>',
  "{totals.requests} req",
].join("\n");

/* ── numbers the page quotes, kept where the tests can check them ───────── */

export const DEFAULT_PAGE_SIZE = 50;
export const DEFAULT_KEEP_IN_MEMORY = 200;
export const DEFAULT_HEIGHT = 480;
export const STICK_THRESHOLD_PX = 80;
export const JUMP_THRESHOLD_PX = 240;
export const COPY_FEEDBACK_MS = 1200;
export const MAX_STORED_MESSAGES = 1000;
export const STORAGE_KEY_PREFIX = "uikit.chat.v1";
export const TITLE_FROM_FIRST_USER_CHARS = 60;
export const PREVIEW_CHARS = 80;
export const DEFAULT_FOLDER_TONE = "blue";
export const CHAT_VARIANTS: readonly string[] = [
  "outlined",
  "subtle",
  "elevated",
  "tonal",
  "glass",
];
export const CHAT_EVENT_TYPES: readonly string[] = [
  "chat-created",
  "chat-selected",
  "chat-deleted",
  "chat-moved",
  "message-sent",
  "message-received",
  "stream-aborted",
  "stream-error",
  "storage-error",
];
export const CHAT_EVENT_COUNT = CHAT_EVENT_TYPES.length;
