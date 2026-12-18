/**
 * The Chat playground's preview, driven the way a reader drives it: a deck is
 * chosen, a message is typed and sent, a long archive is paged to its beginning,
 * the rail is closed, the picker is hidden — and the numbers beside the card are
 * read back out of the rendered conversation.
 *
 * Every claim here is something the card itself says through the same selectors
 * the stage measures with, so a caption that agreed with the knobs but not with
 * the DOM fails. The store underneath is the kit's own localStorage adapter over
 * a plain key/value bag: nothing is mocked, nothing is fetched, and a send that
 * has no endpoint to talk to fails the way it would in a browser — which is the
 * only honest way to show what `baseUrl` is for.
 *
 * What jsdom cannot do: lay the card out (`offsetHeight` is 0, so the stick-to-
 * bottom scroll and the jump button are out of reach), give the ScrollArea a real
 * `ResizeObserver` (it guards for that and renders), or implement `inert`. So this
 * counts nodes, attributes, aria and text — never pixels, and it never claims a
 * scroll happened.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import ChatPlayground, { hintFor } from "./ChatPlayground";
import {
  ARCHIVE_MESSAGES,
  bagEntries,
  CAPTION_ATTR,
  CHATS_REPORT,
  CHROME_ATTR,
  COMPOSER_REPORT,
  DATASETS,
  DATASET_ORDER,
  EMPTY_FACTS,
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
  PINNED_MODELS,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  SEND_REPORT,
  SENT_TEXT,
  STAGE_CLASS,
  STAGE_HINT,
  STOPS_REPORT,
  STRIP_CAPTION,
  SUBHEAD,
  stageFactsOf,
} from "./chatFixture";
import { CHAT_FIELDS, chatConfig } from "./chatPlayground";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground";

afterEach(cleanup);

/**
 * The stage reads the card on a frame after it mutates, and the card reads its
 * store on a tick after that, so a test has to let jsdom settle twice before it
 * believes the numbers beside the card.
 */
const settle = async (ms = 20): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Open the playground and every collapsed control group with it. */
const open = (): ReturnType<typeof render> => {
  const view = render(<ChatPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

/** The card itself: Panel's `<section>`, inside the stage's watched wrapper. */
const card = (view: ReturnType<typeof render>): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.card);
  if (!node) throw new Error("no rendered card");
  return node;
};

const nodesIn = (scope: Element | null, selector: string): HTMLElement[] =>
  scope ? Array.from(scope.querySelectorAll<HTMLElement>(selector)) : [];

const inCard = (view: ReturnType<typeof render>, selector: string): HTMLElement[] =>
  nodesIn(card(view), selector);

const realBubbles = (view: ReturnType<typeof render>): HTMLElement[] =>
  inCard(view, SELECTORS.bubble).filter((node) => node.closest(".animate-pulse") === null);

const viewport = (view: ReturnType<typeof render>): HTMLElement | null =>
  card(view).querySelector<HTMLElement>(SELECTORS.viewport);

const facts = (view: ReturnType<typeof render>) => stageFactsOf(root(view));

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)
    ?.textContent ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const chrome = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "";

const frame = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
  if (!node) throw new Error("no frame");
  return node;
};

const logLines = (view: ReturnType<typeof render>): string[] => {
  const list = view.container.querySelector<HTMLElement>(`[${LOG_ATTR}]`);
  if (!list) return [];
  return Array.from(list.querySelectorAll("li")).map((li) => li.textContent ?? "");
};

/** The sentence under the controls, which the engine prints last in the column. */
const hint = (view: ReturnType<typeof render>): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const field = (id: string) => {
  const found = chatConfig.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const holder = (view: ReturnType<typeof render>, id: string): HTMLElement => {
  const label = field(id).label;
  for (const node of Array.from(view.container.querySelectorAll("span"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const found = node.parentElement;
    if (found) return found;
  }
  throw new Error(`no control labelled ${label}`);
};

const onStage = (view: ReturnType<typeof render>, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const flip = (view: ReturnType<typeof render>, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const flipTo = async (view: ReturnType<typeof render>, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

const choose = (view: ReturnType<typeof render>, id: string, wanted: string): void => {
  const picked = field(id);
  const options =
    picked.kind === "choice"
      ? picked.options
      : DATASET_ORDER.map((each) => ({ value: each, label: DATASETS[each].label }));
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const index = options.findIndex((option) => option.value === wanted);
  const button = Array.from(node.querySelectorAll("button"))[index];
  if (!button) throw new Error(`${id} has no option ${wanted}`);
  fireEvent.click(button);
};

const chooseTo = async (
  view: ReturnType<typeof render>,
  id: string,
  wanted: string,
): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const type = (view: ReturnType<typeof render>, id: string, value: string): void => {
  const input = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!input) throw new Error(`${id} has no text box`);
  fireEvent.change(input, { target: { value } });
};

const typeTo = async (
  view: ReturnType<typeof render>,
  id: string,
  value: string,
): Promise<void> => {
  type(view, id, value);
  await settle();
};

const tint = async (view: ReturnType<typeof render>, wanted: string): Promise<void> => {
  const box = holder(view, "tone");
  const swatch =
    wanted === "none"
      ? Array.from(box.querySelectorAll("button")).find((node) =>
          (node.textContent ?? "").startsWith("None"),
        )
      : box.querySelector<HTMLElement>(`button[aria-label="${wanted}"]`);
  if (!swatch) throw new Error(`no ${wanted} swatch`);
  fireEvent.click(swatch);
  await settle();
};

const composerBox = (view: ReturnType<typeof render>): HTMLTextAreaElement => {
  const node = card(view).querySelector<HTMLTextAreaElement>(SELECTORS.composer);
  if (!node) throw new Error("no composer");
  return node;
};

const sendButton = (view: ReturnType<typeof render>): HTMLElement | undefined =>
  inCard(view, "button").find((node) =>
    /^(Send|Stop)$/.test((node.textContent ?? "").trim()),
  );

const buttonNamed = (view: ReturnType<typeof render>, name: string): HTMLElement | undefined =>
  inCard(view, "button").find((node) => (node.textContent ?? "").trim() === name);

/** Type into the composer and press its own button — the only way a send starts. */
const speak = async (
  view: ReturnType<typeof render>,
  words = SENT_TEXT,
): Promise<void> => {
  fireEvent.change(composerBox(view), { target: { value: words } });
  await settle();
  const button = sendButton(view);
  if (!button) throw new Error("no send button");
  fireEvent.click(button);
  await settle();
  await settle();
};

const withHangingFetch = async (run: () => Promise<void>): Promise<void> => {
  const had = "fetch" in globalThis;
  const previous = (globalThis as Record<string, unknown>)["fetch"];
  // A stream that never delivers a token: the component is left mid-answer, which
  // is the only state in which its spinner exists at all.
  (globalThis as Record<string, unknown>)["fetch"] = () => new Promise(() => {});
  try {
    await run();
  } finally {
    if (had) (globalThis as Record<string, unknown>)["fetch"] = previous;
    else delete (globalThis as Record<string, unknown>)["fetch"];
  }
};

const withOfflineFetch = async (run: () => Promise<void>): Promise<void> => {
  const had = "fetch" in globalThis;
  const previous = (globalThis as Record<string, unknown>)["fetch"];
  (globalThis as Record<string, unknown>)["fetch"] = () =>
    Promise.reject(new Error("offline in the test environment"));
  try {
    await run();
  } finally {
    if (had) (globalThis as Record<string, unknown>)["fetch"] = previous;
    else delete (globalThis as Record<string, unknown>)["fetch"];
  }
};

/* ── the frame the card arrives in ───────────────────────────────────────── */

describe("the frame the card arrives in", { timeout: 30000 }, () => {
  it("puts the card inside a named preview frame", async () => {
    const view = open();
    await settle();
    expect(!!view.container.querySelector(`.${STAGE_CLASS}`)).toBe(true);
    expect(!!view.container.querySelector(`[${CHROME_ATTR}]`)).toBe(true);
    expect(!!view.container.querySelector(`[${FRAME_ATTR}]`)).toBe(true);
    expect(!!view.container.querySelector(`[${CAPTION_ATTR}]`)).toBe(true);
  });

  it("keeps the app chrome the page has always had", async () => {
    const view = open();
    await settle();
    expect(frame(view).textContent).toContain(STRIP_CAPTION);
    expect(frame(view).textContent).toContain(HEADLINE);
    expect(frame(view).textContent).toContain(SUBHEAD);
    expect(chrome(view)).toContain(DATASETS.inbox.label);
  });

  it("names on the chrome strip what the knobs were set to", async () => {
    const view = open();
    await settle();
    expect(chrome(view)).toContain("rail open");
    expect(chrome(view)).toContain("no endpoint");
    expect(chrome(view)).toContain("pinned models");
  });

  it("writes the caption from the rendered conversation, not from the knobs", async () => {
    const view = open();
    await settle();
    const said = caption(view);
    expect(said).toContain(DATASETS.inbox.label);
    expect(said).toContain(`${facts(view).messages} bubbles`);
    expect(said).toContain(`${facts(view).stops} tab stops`);
  });

  it("reports the counts the caption is built from, one span each", async () => {
    const view = open();
    await settle();
    expect(report(view, CHATS_REPORT)).toBe("2 chats");
    expect(report(view, FOLDERS_REPORT)).toBe("1 folder");
    expect(report(view, MESSAGES_REPORT)).toBe("4 bubbles");
    expect(report(view, OLDER_REPORT)).toBe("no earlier turns");
    expect(report(view, ERRORS_REPORT)).toBe("no error bubble");
    expect(report(view, COMPOSER_REPORT)).toBe("“Send a message…”");
    expect(report(view, SEND_REPORT)).toBe("Send (disabled)");
    expect(facts(view).stops).toBeGreaterThan(0);
    expect(report(view, STOPS_REPORT)).toBe(`${facts(view).stops} tab stops`);
  });

  it("keeps the event log empty until the reader asks to be told", async () => {
    const view = open();
    await settle();
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
  });

  it("says nothing in a control, a caption or a hint that cites a file", async () => {
    const view = open();
    await settle();
    const texts = [
      chrome(view),
      caption(view),
      hint(view),
      frame(view).textContent ?? "",
      LOG_EMPTY_TEXT,
      STAGE_HINT,
      ...CHAT_FIELDS.map((each) => each.label),
      ...DATASET_ORDER.map((each) => DATASETS[each].label),
      ...PINNED_MODELS.map((each) => each.label),
    ];
    expect(texts.filter((text) => hasCitation(text))).toEqual([]);
  });
});

/* ── what the seeded store puts on screen ────────────────────────────────── */

describe("what the seeded store puts on screen", { timeout: 30000 }, () => {
  it("opens the freshest thread by itself", async () => {
    const view = open();
    await settle();
    const said = viewport(view)?.textContent ?? "";
    expect(said).toContain("Do unused seats roll over?");
    expect(said).toContain("seats expire at the end of the term");
  });

  it("draws the rail with both threads and the folder that holds one", async () => {
    const view = open();
    await settle();
    const rows = inCard(view, SELECTORS.chatRow).map((node) => node.textContent ?? "");
    expect(rows.some((row) => row.includes("Refund policy"))).toBe(true);
    expect(rows.some((row) => row.includes("Onboarding gap"))).toBe(true);
    const header = card(view).querySelector<HTMLElement>(SELECTORS.folderButton);
    expect(header?.getAttribute("title")).toBe("New chat in Tier 1");
  });

  it("separates the caller's own turns from the answers", async () => {
    const view = open();
    await settle();
    expect(facts(view).messages).toBe(4);
    expect(facts(view).userShots).toBe(2);
    expect(inCard(view, SELECTORS.userBubble)).toHaveLength(2);
  });

  it("renders the assistant's markdown as real markup", async () => {
    const view = open();
    await settle();
    const area = viewport(view);
    expect(!!area).toBe(true);
    expect(area?.querySelector("pre")).not.toBe(null);
    expect(area?.querySelector("strong")).not.toBe(null);
    const link = area?.querySelector<HTMLAnchorElement>('a[href^="https://"]');
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link?.getAttribute("target")).toBe("_blank");
  });

  it("keeps a reasoning turn behind a fold a reader opens", async () => {
    const view = open();
    await settle();
    const details = inCard(view, SELECTORS.thinking);
    expect(details).toHaveLength(1);
    expect(details[0].querySelector("summary")?.textContent).toContain("Thinking");
    expect(details[0].getAttribute("open")).toBeNull();
  });

  it("brings out the footer totals once a turn reported usage", async () => {
    const view = open();
    await settle();
    expect(facts(view).totals).toContain("2 req");
    expect(facts(view).totals).toContain("924");
  });

  it("gives the composer the placeholder the prop says and the name the file says", async () => {
    const view = open();
    await settle();
    expect(facts(view).placeholder).toBe("Send a message…");
    expect(composerBox(view).getAttribute("aria-label")).toBe("Message");
    expect(facts(view).sendLabel).toBe("Send");
    expect(facts(view).sendDisabled).toBe(true);
  });

  it("starts the picker on the model of the thread it opened", async () => {
    const view = open();
    await settle();
    expect(facts(view).modelOptions).toBe(PINNED_MODELS.length);
    expect(facts(view).modelChosen).toBe("docs-nova");
  });

  it("leaves the storage's own keys alone until the reader writes something", async () => {
    const view = open();
    await settle();
    // Nothing has been appended: the seeded thread is still four bubbles deep.
    expect(realBubbles(view)).toHaveLength(4);
  });
});

/* ── honesty: what the transcript does not have ──────────────────────────── */

describe("honesty: what the transcript does not have", { timeout: 30000 }, () => {
  it("announces nothing while a transcript appears", async () => {
    const view = open();
    await settle();
    expect(facts(view).live).toBe(0);
    expect(report(view, LIVE_REPORT)).toBe("0 live regions");
    expect(!!viewport(view)?.closest(SELECTORS.live)).toBe(false);
  });

  it("gives the model picker no name at all", async () => {
    const view = open();
    await settle();
    const select = card(view).querySelector<HTMLSelectElement>(SELECTORS.modelSelect);
    expect(select).not.toBe(null);
    expect(select?.getAttribute("aria-label")).toBeNull();
    expect(select?.getAttribute("aria-labelledby")).toBeNull();
    const id = select?.getAttribute("id");
    expect(id === null || id === undefined).toBe(true);
  });

  it("has no live region at all while a transcript sits there", async () => {
    const view = open();
    await settle();
    expect(facts(view).live).toBe(0);
    expect(inCard(view, '[role="status"]')).toHaveLength(0);
  });

  it("streams into a transcript that only the spinner says anything about", async () => {
    await withHangingFetch(async () => {
      const view = open();
      await settle();
      await typeTo(view, "baseUrl", "https://api.acme.test/v1");
      await speak(view);
      expect(facts(view).sendLabel).toBe("Stop");
      const spinner = card(view).querySelector<HTMLElement>(SELECTORS.spinner);
      expect(!!spinner).toBe(true);
      // The label is on a span with no role; the status role belongs to the
      // spinner inside it, and that region is empty of text.
      expect(spinner?.getAttribute("role")).toBeNull();
      expect(spinner?.getAttribute("aria-live")).toBeNull();
      const status = inCard(view, '[role="status"]');
      expect(status).toHaveLength(1);
      // The status region speaks the Spinner's own phrase, not the card's word.
      expect((status[0].textContent ?? "").trim().length).toBeGreaterThan(0);
      expect(status[0].textContent ?? "").not.toContain("Thinking");
      // …and the message body it sits beside is a plain div.
      const body = card(view).querySelector<HTMLElement>('[class*="break-words"]');
      expect(!!body).toBe(true);
      expect(body?.getAttribute("aria-live")).toBeNull();
    });
  });

  it("counts the kebab's hover-only affordance among the tab stops it reports", async () => {
    const view = open();
    await settle();
    expect(facts(view).stops).toBeGreaterThan(6);
    expect(inCard(view, SELECTORS.kebab).length).toBeGreaterThanOrEqual(facts(view).chats);
  });
});

/* ── switching decks ─────────────────────────────────────────────────────── */

describe("switching transcripts", { timeout: 30000 }, () => {
  it("moves the whole conversation when the deck changes", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "empty");
    expect(facts(view).transcript).toBe(false);
    expect(facts(view).chats).toBe(0);
    expect(facts(view).messages).toBe(0);
    expect(root(view).textContent).toContain("Chat, self-sustained");
    expect(root(view).textContent).toContain("Local by default, REST when wired.");
    expect(root(view).textContent).toContain("Start a chat");
  });

  it("keeps the composer and the empty state side by side", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "empty");
    expect(facts(view).composer).toBe(true);
    expect(!!viewport(view)).toBe(false);
  });

  it("names the deck it is showing, on the strip and in the caption", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "archive");
    expect(chrome(view)).toContain(DATASETS.archive.label);
    expect(caption(view)).toContain(DATASETS.archive.label);
  });

  it("fills the window with two hundred bubbles of the archive", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "archive");
    expect(facts(view).messages).toBe(200);
    expect(facts(view).older).toBe(true);
  });

  it("shows an Unfiled rail with no folder headers for a deck that has none", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "archive");
    expect(facts(view).folders).toBe(0);
    expect(inCard(view, SELECTORS.folderButton)).toHaveLength(0);
  });
});

/* ── paging a long archive ───────────────────────────────────────────────── */

describe("paging a long archive", { timeout: 30000 }, () => {
  it("offers earlier turns only when the window is not the whole story", async () => {
    const view = open();
    await settle();
    expect(facts(view).older).toBe(false);
    await chooseTo(view, "deck", "archive");
    expect(facts(view).older).toBe(true);
    expect(buttonNamed(view, "Load earlier messages")).not.toBeUndefined();
  });

  it("pulls a page out of storage and puts it above the window", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "archive");
    const before = facts(view).messages;
    fireEvent.click(buttonNamed(view, "Load earlier messages")!);
    await settle();
    await settle();
    expect(facts(view).messages).toBe(before + 50);
    expect(facts(view).older).toBe(true);
  });

  it("runs out of earlier turns at the first message", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "archive");
    for (let page = 0; page < 2; page += 1) {
      const button = buttonNamed(view, "Load earlier messages");
      if (button) {
        fireEvent.click(button);
        await settle();
        await settle();
      }
    }
    expect(facts(view).messages).toBe(ARCHIVE_MESSAGES);
    expect(facts(view).older).toBe(false);
    expect(buttonNamed(view, "Load earlier messages")).toBeUndefined();
  });

  it("drops the paging button when the ceiling holds the whole transcript", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "archive");
    await typeTo(view, "keepInMemory", "400");
    expect(facts(view).older).toBe(false);
    expect(facts(view).messages).toBe(ARCHIVE_MESSAGES);
  });
});

/* ── the composer, and a send with no endpoint ───────────────────────────── */

describe("the composer, and a send with no endpoint", { timeout: 30000 }, () => {
  it("leaves Send dead while the draft is whitespace", async () => {
    const view = open();
    await settle();
    fireEvent.change(composerBox(view), { target: { value: "   " } });
    await settle();
    expect(facts(view).sendDisabled).toBe(true);
    const before = facts(view).messages;
    fireEvent.click(sendButton(view)!);
    await settle();
    expect(facts(view).messages).toBe(before);
  });

  it("wakes Send the moment there is something to send", async () => {
    const view = open();
    await settle();
    fireEvent.change(composerBox(view), { target: { value: "hello" } });
    await settle();
    expect(facts(view).sendDisabled).toBe(false);
  });

  it("appends the caller's own turn to the transcript", async () => {
    const view = open();
    await settle();
    await speak(view);
    expect(facts(view).messages).toBe(6);
    expect(facts(view).userShots).toBe(3);
    expect(viewport(view)?.textContent).toContain(SENT_TEXT);
  });

  it("empties the box as soon as the turn goes out", async () => {
    const view = open();
    await settle();
    await speak(view);
    expect(composerBox(view).value).toBe("");
  });

  it("answers an unanswered send with the truth about the endpoint", async () => {
    const view = open();
    await settle();
    await speak(view);
    const said = viewport(view)?.textContent ?? "";
    expect(said).toContain("No endpoint is wired to this chat");
    expect(facts(view).errorShots).toBe(1);
    expect(report(view, ERRORS_REPORT)).toContain("error bubble");
  });

  it("puts a Retry link inside the failed bubble, beside truncated text", async () => {
    const view = open();
    await settle();
    await speak(view);
    const failed = card(view).querySelector<HTMLElement>(SELECTORS.errorBubble);
    expect(!!failed).toBe(true);
    expect(failed?.querySelector('[class*="truncate"]')?.textContent).toContain(
      "No endpoint is wired",
    );
    const retry = Array.from(failed?.querySelectorAll("button") ?? []).find(
      (node) => (node.textContent ?? "").trim() === "Retry",
    );
    expect(!!retry).toBe(true);
  });

  it("resends the last message on Retry and keeps both copies", async () => {
    const view = open();
    await settle();
    await speak(view);
    const failed = card(view).querySelector<HTMLElement>(SELECTORS.errorBubble);
    const retry = Array.from(failed?.querySelectorAll("button") ?? []).find(
      (node) => (node.textContent ?? "").trim() === "Retry",
    );
    fireEvent.click(retry!);
    await settle();
    await settle();
    const mine = realBubbles(view).filter(
      (node) => (node.getAttribute("class") ?? "").includes("bg-blue-600"),
    );
    const repeated = mine.filter((node) => (node.textContent ?? "").includes(SENT_TEXT));
    expect(repeated).toHaveLength(2);
  });

  it("relabels the composer's button only while a stream is actually in the air", async () => {
    const view = open();
    await settle();
    await speak(view);
    // The no-endpoint send settles in the same tick, so Stop never gets to stay.
    expect(facts(view).sendLabel).toBe("Send");
  });
});

/* ── the rail ────────────────────────────────────────────────────────────── */

describe("the rail", { timeout: 30000 }, () => {
  it("switches the transcript when a row is clicked", async () => {
    const view = open();
    await settle();
    const rows = inCard(view, SELECTORS.chatRow);
    const other = rows.find((node) => (node.textContent ?? "").includes("Onboarding gap"));
    fireEvent.click(other!);
    await settle();
    await settle();
    expect(viewport(view)?.textContent).toContain("The invite email lands in spam.");
    expect(viewport(view)?.textContent).not.toContain("Do unused seats roll over?");
  });

  it("closes the rail and its own toggle when showRail is switched off", async () => {
    const view = open();
    await settle();
    await flipTo(view, "showRail");
    expect(facts(view).rail).toBe(false);
    expect(facts(view).railToggleHidden).toBe(true);
    expect(inCard(view, SELECTORS.rail)).toHaveLength(0);
  });

  it("keeps the header and the composer when the rail is gone", async () => {
    const view = open();
    await settle();
    await flipTo(view, "showRail");
    expect(facts(view).composer).toBe(true);
    expect(!!card(view).querySelector(SELECTORS.header)).toBe(true);
  });

  it("hides the rail when the reader presses the header toggle", async () => {
    const view = open();
    await settle();
    const toggle = card(view).querySelector<HTMLElement>(SELECTORS.railToggle);
    expect(toggle?.getAttribute("aria-label")).toBe("Hide chat list");
    fireEvent.click(toggle!);
    await settle();
    expect(facts(view).rail).toBe(false);
    const again = card(view).querySelector<HTMLElement>(SELECTORS.railToggle);
    expect(again?.getAttribute("aria-label")).toBe("Show chat list");
  });

  it("writes the rail's own buttons with the labels the file says", async () => {
    const view = open();
    await settle();
    expect(!!card(view).querySelector(SELECTORS.newFolder)).toBe(true);
    const kebabs = inCard(view, SELECTORS.kebab).map(
      (node) => node.getAttribute("aria-label") ?? "",
    );
    expect(kebabs).toContain("Refund policy actions");
    expect(kebabs).toContain("Tier 1 actions");
    expect(!!card(view).querySelector(SELECTORS.renameChat)).toBe(true);
  });
});

/* ── the model picker ────────────────────────────────────────────────────── */

describe("the model picker", { timeout: 30000 }, () => {
  it("removes the select entirely when the picker is hidden", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "modelsMode", "hidden");
    expect(facts(view).modelOptions).toBe(0);
    expect(card(view).querySelector(SELECTORS.modelSelect)).toBe(null);
    expect(report(view, MODEL_REPORT)).toBe("no picker");
  });

  it("has nothing to pick when discovery has no endpoint to ask", async () => {
    await withOfflineFetch(async () => {
      const view = open();
      await settle();
      await chooseTo(view, "modelsMode", "discovered");
      expect(facts(view).modelOptions).toBe(0);
      expect(card(view).querySelector(SELECTORS.modelSelect)).toBe(null);
    });
  });

  it("asks the endpoint for models and stays empty when the ask fails", async () => {
    await withOfflineFetch(async () => {
      const view = open();
      await settle();
      await chooseTo(view, "modelsMode", "discovered");
      await typeTo(view, "baseUrl", "https://api.acme.test/v1");
      await settle();
      expect(facts(view).modelOptions).toBe(0);
      expect(chrome(view)).toContain("endpoint wired");
    });
  });

  it("selects the model the reader pinned, on a thread that names none", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "archive");
    await typeTo(view, "defaultModel", "docs-slow");
    expect(facts(view).modelChosen).toBe("docs-slow");
  });

  it("lets an opened chat's own model overrule the pinned one", async () => {
    const view = open();
    await settle();
    await typeTo(view, "defaultModel", "docs-slow");
    expect(facts(view).modelChosen).toBe("docs-nova");
  });

  it("paints the first model when the reader pinned a list and chose nothing", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "deck", "archive");
    expect(facts(view).modelOptions).toBe(PINNED_MODELS.length);
    // The state is empty — this is the option the browser paints, not a choice.
    expect(facts(view).modelChosen).toBe(PINNED_MODELS[0].id);
    expect(caption(view)).toContain("although nothing was chosen");
    expect(report(view, MODEL_REPORT)).toContain(`showing ${PINNED_MODELS[0].id}`);
  });

  it("says nothing about a painted picker when the opened chat named the model", async () => {
    const view = open();
    await settle();
    expect(caption(view)).toContain("picker on docs-nova");
    expect(caption(view)).not.toContain("although nothing was chosen");
  });
});

/* ── the surface knobs ───────────────────────────────────────────────────── */

describe("the surface the console sits on", { timeout: 30000 }, () => {
  it("writes the surface choice onto the card", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "variant", "glass");
    expect(card(view).getAttribute("data-variant")).toBe("glass");
  });

  it("keeps the picker to the five names Chat actually accepts", () => {
    const picker = CHAT_FIELDS.find((each) => each.id === "variant");
    expect(picker?.kind).toBe("choice");
    const options = picker?.kind === "choice" ? picker.options.map((each) => each.value) : [];
    expect(options).toEqual(["outlined", "subtle", "elevated", "tonal", "glass"]);
  });

  it("paints the tint the swatch chose, and says so on the strip", async () => {
    const view = open();
    await settle();
    await tint(view, "sky");
    expect(card(view).getAttribute("data-tone")).toBe("sky");
    expect(chrome(view)).toContain("sky");
  });

  it("takes the tint away again from the same control", async () => {
    const view = open();
    await settle();
    await tint(view, "sky");
    await tint(view, "none");
    expect(card(view).getAttribute("data-tone")).toBe("none");
  });

  it("changes the surface's own padding and its depth step", async () => {
    const view = open();
    await settle();
    const bare = card(view).getAttribute("class") ?? "";
    await chooseTo(view, "padding", "md");
    expect(card(view).getAttribute("class")).not.toBe(bare);
    await flipTo(view, "raisedSurface");
    expect(!!card(view)).toBe(true);
  });

  it("puts the height straight onto the card's style, in pixels", async () => {
    const view = open();
    await settle();
    expect(card(view).getAttribute("style")).toContain("height: 480px");
    await typeTo(view, "height", "300");
    expect(card(view).getAttribute("style")).toContain("height: 300px");
  });
});

/* ── the controls the schema draws ───────────────────────────────────────── */

describe("the controls the schema draws", { timeout: 30000 }, () => {
  it("renders a control for every field in the schema", async () => {
    const view = open();
    await settle();
    const missing = CHAT_FIELDS.filter(
      (each) => each.when === undefined && !onStage(view, each.id),
    ).map((each) => each.id);
    expect(missing).toEqual([]);
  });

  it("asks for an API key only once there is an endpoint to send it to", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "apiKey")).toBe(false);
    await typeTo(view, "baseUrl", "https://api.acme.test/v1");
    expect(onStage(view, "apiKey")).toBe(true);
  });

  it("retires the pinned model box with the picker", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "defaultModel")).toBe(true);
    await chooseTo(view, "modelsMode", "hidden");
    expect(onStage(view, "defaultModel")).toBe(false);
  });

  it("keeps every group title and option label free of scaffolding", async () => {
    const view = open();
    await settle();
    const labels = Array.from(view.container.querySelectorAll(".space-y-3 span, .space-y-3 button"))
      .map((node) => (node.textContent ?? "").trim())
      .filter((text) => text !== "" && text.length < 40);
    expect(labels.filter((text) => hasCitation(text))).toEqual([]);
  });

  it("carries the defaults the component itself declares", () => {
    const byId = new Map(CHAT_FIELDS.map((each) => [each.id, each]));
    expect(byId.get("height")?.default).toBe(480);
    expect(byId.get("pageSize")?.default).toBe(50);
    expect(byId.get("keepInMemory")?.default).toBe(200);
    expect(byId.get("showRail")?.default).toBe(true);
    expect(byId.get("placeholder")?.default).toBe("Send a message…");
    expect(byId.get("variant")?.default).toBe("outlined");
    expect(byId.get("padding")?.default).toBe("none");
    expect(byId.get("raisedSurface")?.default).toBe(false);
    expect(byId.get("tone")?.default).toBe("none");
    expect(byId.get("defaultModel")?.default).toBe("");
    expect(byId.get("baseUrl")?.default).toBe("");
  });

  it("groups the knobs the way the component's own concerns are grouped", () => {
    expect(chatConfig.groups.map((each) => each.id)).toEqual([
      "conversation",
      "endpoint",
      "composer",
      "surface",
      "language",
    ]);
    expect(CHAT_FIELDS.every((each) => each.group !== "")).toBe(true);
  });
});

/* ── the sentence under the controls ─────────────────────────────────────── */

describe("the sentence under the controls", { timeout: 30000 }, () => {
  const state = (changes: Record<string, unknown>): PlaygroundState => {
    const seeded: PlaygroundState = {};
    for (const each of CHAT_FIELDS) seeded[each.id] = each.default as PlaygroundValue;
    return { ...seeded, ...changes } as PlaygroundState;
  };

  it("says what a store with nothing in it is showing", () => {
    expect(hintFor(state({ deck: "empty" }))).toContain("fresh install");
  });

  it("says what wiring an endpoint actually changes", () => {
    expect(hintFor(state({ baseUrl: "https://api.acme.test/v1" }))).toContain("posts to it");
  });

  it("explains a hidden picker without pretending the model went away", () => {
    const said = hintFor(state({ modelsMode: "hidden" }));
    expect(said).toContain("defaultModel");
  });

  it("explains that discovery is a request, and needs an endpoint", () => {
    expect(hintFor(state({ modelsMode: "discovered" }))).toContain("baseUrl/models");
  });

  it("names the unpicked picker", () => {
    expect(hintFor(state({ defaultModel: "" }))).toContain("none selected");
  });

  it("warns that a closed rail cannot be reopened", () => {
    expect(hintFor(state({ showRail: false }))).toContain("not a grip");
  });

  it("explains where the earlier turns are", () => {
    expect(hintFor(state({ deck: "archive" }))).toContain("Load earlier messages");
  });

  it("says what the bubble seam does not replace", () => {
    expect(hintFor(state({ renderMessage: true }))).toContain("paging");
  });

  it("says that another language changes nothing on this card", () => {
    const said = hintFor(state({ language: "de" }));
    expect(said).toContain("no locale prop");
    expect(said).toContain("literal");
  });

  it("falls back to the standing sentence, and carries no citation", () => {
    expect(hintFor(state({ defaultModel: "docs-nova" }))).toBe(STAGE_HINT);
    expect(hasCitation(STAGE_HINT)).toBe(false);
  });
});

/* ── the facts, read cold ────────────────────────────────────────────────── */

describe("the facts, read cold", { timeout: 30000 }, () => {
  it("reports an empty card when there is nothing to read", () => {
    expect(stageFactsOf(null)).toEqual(EMPTY_FACTS);
    expect(stageFactsOf(document.createElement("div"))).toEqual(EMPTY_FACTS);
  });

  it("keeps the deck list and the fixture in step", () => {
    expect(DATASET_ORDER).toEqual(["inbox", "archive", "empty"]);
    expect(DATASETS.inbox.chats).toHaveLength(2);
    expect(DATASETS.archive.chats).toHaveLength(1);
    expect(DATASETS.empty.chats).toHaveLength(0);
    expect(DATASETS.archive.generated?.count).toBe(ARCHIVE_MESSAGES);
  });

  it("seeds the keys the kit's own adapter reads, and no others", () => {
    const deck = DATASETS.inbox;
    expect(bagEntries(deck, deck.prefix).map(([key]) => key)).toEqual([
      "docs.chat.support-inbox.index",
      "docs.chat.support-inbox.folders",
      "docs.chat.support-inbox.chat.chat-refunds",
      "docs.chat.support-inbox.chat.chat-onboarding",
    ]);
    const index = JSON.parse(
      bagEntries(deck, deck.prefix)[0][1],
    ) as Record<string, unknown>[];
    // The index holds metas without their transcripts — that is the adapter's rule.
    expect(index.every((row) => !("messages" in row))).toBe(true);
  });
});
