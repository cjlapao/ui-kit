/**
 * The Chat playground.
 *
 * The card arrives in the frame the page has always given it — a support console
 * with a chrome strip, a headline, an event log under the card and one line of
 * caption written from what the DOM actually holds — and it arrives already
 * populated: each deck is a seeded key/value bag handed to the kit's own
 * localStorage adapter through the `storage` seam that adapter exists to
 * provide. No server, no mock, no fake timer.
 *
 * The stage never drives the conversation. The reader sends the message, opens a
 * folder, asks for earlier turns; the component pages its own window, decides
 * whether a bubble is a failure, and picks which thread to open first. Everything
 * under the card is read back out of the rendered DOM with a MutationObserver,
 * because a caption that recited the props would still be true if the component
 * stopped honouring them — including the two claims this page exists to make: that
 * a transcript of tokens arrives with no live region around it, and that the model
 * picker in the header has no name.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Chat,
  createLocalChatStorage,
  I18nProvider,
  Pill,
  type ChatModel,
  type SurfacePadding,
  type SurfaceTone,
  type TrueColor,
} from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  chatAttributes,
  deckOf,
  describeEvent,
  isReporting,
  localeOf,
  modelsModeOf,
  toneOf,
  chatCode,
  chatConfig,
} from "./chatPlayground";
import {
  bagEntries,
  bootModel,
  CAPTION_ATTR,
  CHAT_VARIANTS,
  captionOf,
  CHATS_REPORT,
  CHROME_ATTR,
  COMPOSER_REPORT,
  DATASETS,
  EMPTY_FACTS,
  PINNED_MODELS,
  ERRORS_REPORT,
  FOLDERS_REPORT,
  FRAME_ATTR,
  HEADLINE,
  LIVE_REPORT,
  LOG_ATTR,
  LOG_EMPTY_TEXT,
  MESSAGES_REPORT,
  MODEL_REPORT,
  OLDER_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  SEND_REPORT,
  STAGE_CLASS,
  STAGE_HINT,
  STOPS_REPORT,
  STRIP_CAPTION,
  SUBHEAD,
  stageFactsOf,
  type StageFacts,
} from "./chatFixture";

type ChatVariant = "outlined" | "subtle" | "elevated" | "tonal" | "glass";

const MONO =
  "font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400";

/**
 * The sentence under the controls. Each branch states something the reader can
 * check on the screen in front of them, and none of them cites a file: the
 * snippet test holds this prose to that.
 */
export function hintFor(state: PlaygroundState): string {
  const deck = deckOf(state);
  const endpoint = (state["baseUrl"] as string | undefined)?.trim() ?? "";
  if (deck === "empty") {
    return "Nothing is stored at all, which is the state a fresh install meets: the card fills its own frame with a title, a subtitle and a button, all four of them the component's words rather than yours.";
  }
  if (endpoint !== "") {
    return "An endpoint is wired now, and nothing about the card changed — a send posts to it, the request fails, and the failure comes back as an error bubble that truncates beside a Retry link. Wiring a baseUrl is a prop, not a mode.";
  }
  if (modelsModeOf(state) === "hidden") {
    return "The picker is gone, which is the only models value that removes it: the send still asks for a model, it just asks for the one you named in defaultModel.";
  }
  if (modelsModeOf(state) === "discovered") {
    return "Left alone, the model list is a request to baseUrl/models — and with no endpoint there is nothing to discover, so the header renders no select at all rather than an empty one.";
  }
  if ((state["showRail"] as boolean | undefined) === false) {
    return "The rail is closed, and so is the toggle that would have opened it again — showRail is an initial value, not a grip, and it takes the escape hatch with it.";
  }
  if (deck === "archive") {
    return "Two hundred and sixty turns are stored and only the last window is in memory, which is what puts Load earlier messages above the transcript: the button asks storage for the slice just before the window it holds.";
  }
  if ((state["renderMessage"] as boolean | undefined) === true) {
    return "The bubble is yours now. The rail, the paging, the streaming and the footer totals all keep running underneath it — the seam replaces one element, not the component.";
  }
  if (localeOf(state) !== "en") {
    return "The provider is set to another language and the card has not moved: Chat has no locale prop, and every string on it — the empty state, the paging button, the endpoint apology — is a literal.";
  }
  if ((state["defaultModel"] as string | undefined)?.trim() === "") {
    return "The picker has three models in it and none selected: the list is a prop, but the choice is state, and nothing picks for you until a chat with a model on it opens.";
  }
  return STAGE_HINT;
}

/* ── the stage ────────────────────────────────────────────────────────────── */

function Stage({ state }: PlaygroundPreviewProps) {
  const deck = DATASETS[deckOf(state)];
  const watched = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const [events, setEvents] = useState<string[]>([]);
  const reporting = isReporting(state);
  const language = localeOf(state);
  const mode = modelsModeOf(state);
  const showRail = state["showRail"] !== false;
  const defaultModel = ((state["defaultModel"] as string | undefined) ?? "").trim();
  const height = typeof state["height"] === "number" ? state["height"] : 480;
  const endpoint = ((state["baseUrl"] as string | undefined) ?? "").trim();
  const apiKey = ((state["apiKey"] as string | undefined) ?? "").trim();
  const placeholder = typeof state["placeholder"] === "string" ? state["placeholder"] : undefined;
  const pinned = mode === "pinned";

  const write = useRef<(line: string) => void>(() => {});
  write.current = (line: string) => setEvents((prev) => [...prev.slice(-3), line]);

  /**
   * A fresh bag per deck, seeded with the keys the kit's own adapter reads. It is
   * built once per deck because the adapter caches nothing but the component does:
   * a bag rebuilt on every keystroke would look like a store that forgets.
   */
  const storage = useMemo(() => {
    const bag = new Map<string, string>();
    for (const [key, value] of bagEntries(deck, deck.prefix)) bag.set(key, value);
    return createLocalChatStorage({
      prefix: deck.prefix,
      storage: {
        getItem: (key) => bag.get(key) ?? null,
        setItem: (key, value) => {
          bag.set(key, value);
        },
        removeItem: (key) => {
          bag.delete(key);
        },
      },
    });
  }, [deck]);

  // Read the card as the browser left it, after each mutation it makes itself.
  useEffect(() => {
    const node = watched.current;
    if (!node) return;
    let frame = 0;
    const read = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setFacts(stageFactsOf(node));
      });
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(node, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: [
        "class",
        "style",
        "disabled",
        "aria-label",
        "aria-hidden",
        "aria-live",
        "role",
        "tabindex",
        "open",
        "placeholder",
      ],
    });
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // `storage`, the picker's initial list and the rail's initial openness are all
  // read once, at mount. Re-mounting the card on those three is what lets a knob
  // move behave like the code the reader is about to write.
  const keepInMemory = typeof state["keepInMemory"] === "number" ? state["keepInMemory"] : undefined;
  const mountKey = `${deck.id}|${mode}|${showRail ? 1 : 0}|${defaultModel}|${keepInMemory ?? 200}`;

  const models: ChatModel[] | false | undefined = pinned
    ? PINNED_MODELS.map((model) => ({ id: model.id, label: model.label }))
    : mode === "hidden"
      ? false
      : undefined;

  const card = (
    <div className="w-full">
      <Chat
        key={mountKey}
        storage={storage}
        models={models}
        defaultModel={defaultModel === "" ? undefined : defaultModel}
        baseUrl={endpoint === "" ? undefined : endpoint}
        apiKey={endpoint !== "" && apiKey !== "" ? apiKey : undefined}
        height={height}
        showRail={showRail}
        placeholder={placeholder}
        pageSize={typeof state["pageSize"] === "number" ? state["pageSize"] : undefined}
        keepInMemory={keepInMemory}
        renderMessage={
          state["renderMessage"] === true
            ? (message, streamingState) => (
                <div
                  className={
                    message.role === "user"
                      ? "max-w-[80%] rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm"
                      : "max-w-[80%] rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                  }
                >
                  <span className="whitespace-pre-wrap">{message.content}</span>
                  {streamingState.streaming && (
                    <span className="ms-1 opacity-60">…</span>
                  )}
                </div>
              )
            : undefined
        }
        onEvent={reporting ? (event) => write.current(describeEvent(event)) : undefined}
        variant={
          (CHAT_VARIANTS as readonly string[]).includes(state["variant"] as string)
            ? (state["variant"] as ChatVariant)
            : "outlined"
        }
        tone={toneOf(state) as SurfaceTone}
        padding={(state["padding"] as SurfacePadding | undefined) ?? "none"}
        raisedSurface={state["raisedSurface"] === true}
      />
    </div>
  );

  const tone = toneOf(state);
  // The picker's own lie, made visible: a controlled select with an empty value
  // still paints its first option, so the header can be reading a model that no
  // send will ever ask for. Only the deck knows whether the opened chat named one.
  const unchosen =
    defaultModel === "" &&
    facts.modelOptions > 0 &&
    (facts.modelChosen ?? "") !== "" &&
    bootModel(deck) === undefined;

  return (
    <div className={`${STAGE_CLASS} flex w-full flex-col gap-3`}>
      <div
        {...{ [CHROME_ATTR]: "" }}
        className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border border-b-0 border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <span className={MONO}>Preview · {deck.label}</span>
        <span className="flex items-center gap-2">
          <Pill size="sm" variant="soft" tone="slate">
            {showRail ? "rail open" : "rail closed"}
          </Pill>
          <Pill size="sm" variant="soft" tone="sky">
            {endpoint === "" ? "no endpoint" : "endpoint wired"}
          </Pill>
          <Pill size="sm" variant="soft" tone="slate">
            {mode === "pinned" ? "pinned models" : mode === "hidden" ? "no picker" : "discovered"}
          </Pill>
          {tone !== "none" && (
            <Pill size="sm" variant="soft" tone={tone as TrueColor}>
              {tone}
            </Pill>
          )}
          {reporting && (
            <Pill size="sm" variant="soft" tone="violet">
              logging
            </Pill>
          )}
        </span>
      </div>

      <div
        {...{ [FRAME_ATTR]: "" }}
        className="flex w-full flex-col gap-4 rounded-b-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div className="flex flex-col gap-1">
          <span className={MONO}>{STRIP_CAPTION}</span>
          <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {HEADLINE}
          </h3>
          <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            {SUBHEAD}
          </p>
        </div>

        <div {...{ [ROOT_ATTR]: "", ref: watched }} className="w-full">
          {language === "en" ? (
            card
          ) : (
            <I18nProvider locales={{}} locale={language} detect={false} updateDocument={false}>
              {card}
            </I18nProvider>
          )}
        </div>

        <ul
          {...{ [LOG_ATTR]: "" }}
          className="flex min-h-[52px] w-full flex-col gap-1 rounded-lg border border-dashed border-neutral-300 p-2 text-[11px] dark:border-neutral-700"
        >
          {events.length === 0 ? (
            <li className="font-mono text-neutral-400 dark:text-neutral-500">
              {LOG_EMPTY_TEXT}
            </li>
          ) : (
            events.map((line, index) => (
              <li
                key={`${index}:${line}`}
                className="font-mono text-neutral-500 dark:text-neutral-400"
              >
                {line}
              </li>
            ))
          )}
        </ul>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
          <span {...{ [REPORT_ATTR]: CHATS_REPORT }}>
            {facts.chats} chat{facts.chats === 1 ? "" : "s"}
          </span>
          <span {...{ [REPORT_ATTR]: FOLDERS_REPORT }}>
            {facts.folders} folder{facts.folders === 1 ? "" : "s"}
          </span>
          <span {...{ [REPORT_ATTR]: MESSAGES_REPORT }}>
            {facts.messages} bubble{facts.messages === 1 ? "" : "s"}
          </span>
          <span {...{ [REPORT_ATTR]: ERRORS_REPORT }}>
            {facts.errorShots === 0 ? "no error bubble" : `${facts.errorShots} error bubble`}
          </span>
          <span {...{ [REPORT_ATTR]: OLDER_REPORT }}>
            {facts.older ? "earlier turns offered" : "no earlier turns"}
          </span>
          <span {...{ [REPORT_ATTR]: MODEL_REPORT }}>
            {facts.modelOptions === 0
              ? "no picker"
              : `${facts.modelOptions} models, showing ${facts.modelChosen ?? "nothing"}`}
          </span>
          <span {...{ [REPORT_ATTR]: COMPOSER_REPORT }}>
            {facts.composer ? `“${facts.placeholder ?? "no placeholder"}”` : "no composer"}
          </span>
          <span {...{ [REPORT_ATTR]: SEND_REPORT }}>
            {facts.sendLabel === null
              ? "no send button"
              : `${facts.sendLabel}${facts.sendDisabled ? " (disabled)" : ""}`}
          </span>
          <span {...{ [REPORT_ATTR]: STOPS_REPORT }}>{facts.stops} tab stops</span>
          <span {...{ [REPORT_ATTR]: LIVE_REPORT }}>
            {facts.live} live region{facts.live === 1 ? "" : "s"}
          </span>
        </div>

        <p
          {...{ [CAPTION_ATTR]: "" }}
          className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
        >
          {captionOf(facts, deck.id, unchosen)}
        </p>
      </div>
    </div>
  );
}

export default function ChatPlayground() {
  const playground = usePlayground(chatConfig);
  return (
    <Playground
      playground={playground}
      code={chatCode}
      preview={Stage}
      filename="ChatDemo.tsx"
      hint={hintFor}
    />
  );
}

export { SELECTORS, chatAttributes };
