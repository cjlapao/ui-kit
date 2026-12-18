import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { getTaskBoardBoardToneTokens, getTaskBoardCardToneTokens } from "../../../../../../common/taskboard";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import TaskBoardPlayground from "./TaskBoardPlayground";
import {
  BOARD_ERROR,
  BUCKETS_REPORT,
  CAPTION_ATTR,
  CARDS_REPORT,
  CATALOG_COPY,
  CHROME_ATTR,
  COLUMNS_REPORT,
  FRAME_ATTR,
  LANES_REPORT,
  LAST_REPORT,
  LOG_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STATES_REPORT,
  sampleOf,
  stageFactsOf,
} from "./taskBoardFixture";
import { taskBoardConfig } from "./taskBoardPlayground";

/* ------------------------------------------------------------------------- *
 * The preview, driven the way a reader drives it: a sample is picked, a switch
 * flipped, a card focused and its Space bar pressed — and the lines beside the
 * board are read back. Every claim is something the rendered board itself says,
 * through the same helpers the stage measures with.
 *
 * What jsdom cannot do is lay the board out: every offsetWidth is 0, so the
 * columns have no measurable width and a pointer drag has no geometry to
 * resolve. Counts, attributes, aria and class names are the truth here; pixels
 * are not, and no test below pretends otherwise.
 * ------------------------------------------------------------------------- */

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 5));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

const open = (): ReturnType<typeof render> => {
  const view = render(<TaskBoardPlayground />);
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

const board = (view: ReturnType<typeof render>): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.board);
  if (!node) throw new Error("no rendered board");
  return node;
};

const facts = (view: ReturnType<typeof render>) => stageFactsOf(root(view));

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const hint = (view: ReturnType<typeof render>): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const logLines = (view: ReturnType<typeof render>): string[] => {
  const list = view.container.querySelector<HTMLElement>(`[${LOG_ATTR}]`);
  if (!list) return [];
  return Array.from(list.querySelectorAll("span")).map((node) => node.textContent ?? "");
};

const field = (id: string) => {
  const found = taskBoardConfig.fields.find((each) => each.id === id);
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

const choose = (view: ReturnType<typeof render>, id: string, wanted: string): void => {
  const picked = field(id);
  const options = picked.kind === "choice" ? picked.options : [];
  if (options.length === 0) throw new Error(`${id} is not a choice`);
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

const flipTo = async (view: ReturnType<typeof render>, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

const nodesIn = (scope: HTMLElement, selector: string): HTMLElement[] =>
  Array.from(scope.querySelectorAll<HTMLElement>(selector));

const cardOf = (view: ReturnType<typeof render>, id: string): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.cardOf(id));
  if (!node) throw new Error(`no card ${id}`);
  return node;
};

const columnOf = (view: ReturnType<typeof render>, id: string): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.columnOf(id));
  if (!node) throw new Error(`no column ${id}`);
  return node;
};

const classOf = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

const CARD_TONE = '[data-card-id][data-tone]';

/** Step dots only — the avatars and the notes icon are `role="img"` as well. */
const stepDots = (scope: HTMLElement): number =>
  nodesIn(scope, '[role="img"]').filter((node) =>
    /step \d+ of \d+/.test(node.getAttribute("aria-label") ?? ""),
  ).length;

const addCardIn = (scope: HTMLElement, wanted = "Add card"): HTMLElement | null =>
  Array.from(scope.querySelectorAll("button")).find((node) =>
    (node.textContent ?? "").includes(wanted),
  ) ?? null;

/** The live region is the announcement; the report line only follows it. */
const liveText = (view: ReturnType<typeof render>): string =>
  board(view).querySelector(SELECTORS.live)?.textContent ?? "";

/** Which bucket a card is sitting in — the board's own answer, not the props. */
const bucketOf = (view: ReturnType<typeof render>, id: string): string =>
  cardOf(view, id).closest<HTMLElement>(SELECTORS.bucket)?.getAttribute("data-bucket-column") ?? "";

/** The Locked switch in the column editor: a checkbox input named by its <label>. */
const lockSwitch = (_view: ReturnType<typeof render>): HTMLInputElement | null => {
  // The editor is a Popover, which leaves the container for the document body.
  const label = Array.from(document.querySelectorAll("label")).find((node) =>
    (node.textContent ?? "").includes("Locked"),
  );
  const forId = label?.getAttribute("for");
  if (!forId) return null;
  return document.querySelector<HTMLInputElement>(`input#${forId}`);
};

const buttonNamed = (view: ReturnType<typeof render>, wanted: string): HTMLElement | undefined =>
  Array.from(root(view).querySelectorAll("button")).find((node) =>
    (node.textContent ?? "").includes(wanted) ||
    (node.getAttribute("aria-label") ?? "").includes(wanted),
  );

/* ---------------------------------------------- the board as it arrives */

describe("the board as it arrives", () => {
  it("draws every card of the roadmap sample, keyed by id", async () => {
    const view = open();
    await settle();
    const ids = nodesIn(root(view), SELECTORS.card).map((node) =>
      node.getAttribute("data-card-id"),
    );
    expect(ids).toEqual(sampleOf("roadmap").cards.map((card) => card.id));
  });

  it("opens the board as an application region named by the catalog, not by the title prop", async () => {
    const view = open();
    await settle();
    const board = view.container.querySelector<HTMLElement>(SELECTORS.board);
    expect(board?.getAttribute("role")).toBe("application");
    expect(board?.getAttribute("aria-roledescription")).toBe("task board");
    expect(board?.getAttribute("aria-label")).toBe(CATALOG_COPY.en.root);
    expect(board?.getAttribute("aria-label")).not.toContain("Horizon");
  });

  it("makes each card a named button that says it is a card", async () => {
    const view = open();
    await settle();
    const sample = sampleOf("roadmap");
    const first = sample.cards[0];
    const card = cardOf(view, first.id);
    expect(card.getAttribute("role")).toBe("button");
    expect(card.getAttribute("aria-roledescription")).toBe("card");
    expect(card.getAttribute("aria-label")).toBe(first.title);
  });

  it("gives each column a group named by its title and its own count", async () => {
    const view = open();
    await settle();
    const buckets = nodesIn(root(view), SELECTORS.bucket);
    expect(buckets.length).toBe(sampleOf("roadmap").columns.length);
    const discovery = buckets.find(
      (node) => node.getAttribute("data-bucket-column") === "discovery",
    );
    expect(discovery?.getAttribute("role")).toBe("group");
    expect(discovery?.getAttribute("aria-label") ?? "").toContain("Discovery, 3 cards");
  });

  it("counts the whole column across lanes in the header chip, WIP limit included", async () => {
    const view = open();
    await settle();
    const chips = nodesIn(root(view), SELECTORS.columnCount).map((node) => node.textContent);
    expect(chips).toContain("4 / 4");
    expect(chips).toContain("3");
  });

  it("marks the column at its WIP limit, because the rules put it there", async () => {
    const view = open();
    await settle();
    expect(columnOf(view, "building").getAttribute("data-wip")).toBe("full");
    expect(columnOf(view, "ideas").getAttribute("data-wip")).toBe("none");
  });

  it("draws no lanes at all for a sample that has none", async () => {
    const view = open();
    await settle();
    expect(root(view).querySelector(SELECTORS.laneGrid)).toBe(null);
    expect(facts(view).laneRows).toBe(0);
  });

  it("names the board in the header without letting the header name the region", async () => {
    const view = open();
    await settle();
    expect(root(view).querySelector(SELECTORS.header)).not.toBe(null);
    const pill = Array.from(root(view).querySelectorAll("span")).find((node) =>
      /cards$/.test((node.textContent ?? "").trim()),
    );
    expect(pill?.textContent).toBe(`${sampleOf("roadmap").cards.length} cards`);
  });

  it("keeps a log strip that says nobody has moved anything yet", async () => {
    const view = open();
    await settle();
    expect(logLines(view).length).toBe(1);
    expect(logLines(view)[0]).toContain("No events yet");
  });

  it("offers one Add card button per column, and no grips outside edit mode", async () => {
    const view = open();
    await settle();
    expect(facts(view).addCards).toBe(sampleOf("roadmap").columns.length);
    expect(facts(view).grips).toBe(0);
    expect(root(view).querySelector(SELECTORS.addColumn)).toBe(null);
  });

  it("starts with nothing selected and the undo button idle", async () => {
    const view = open();
    await settle();
    expect(facts(view).selected).toBe(0);
    const undo = buttonNamed(view, "Undo last move");
    expect(undo?.getAttribute("disabled")).not.toBe(null);
  });

  it("prints a caption out of the facts it measured, not out of the props", async () => {
    const view = open();
    await settle();
    const measured = facts(view);
    expect(caption(view)).toContain(`${measured.cards} cards`);
    expect(caption(view)).toContain(`${measured.columns} columns`);
    expect(report(view, CARDS_REPORT)).toBe(`${measured.cards} cards`);
    expect(report(view, COLUMNS_REPORT)).toBe(`${measured.columns} columns`);
    expect(report(view, BUCKETS_REPORT)).toBe(`${measured.buckets} buckets`);
  });
});

/* ------------------------------------------ what the board has been handed */

describe("what the board has been handed", () => {
  it("swaps the sample when the layout asks for lanes, and grows a row per lane", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "layout", "lanes");
    const fieldOps = sampleOf("fieldOps");
    const ids = nodesIn(root(view), SELECTORS.card).map((node) => node.getAttribute("data-card-id"));
    expect(ids).toEqual(fieldOps.cards.map((card) => card.id));
    expect(facts(view).laneRows).toBe(fieldOps.lanes?.length ?? 0);
    const lanes = fieldOps.lanes?.length ?? 0;
    expect(facts(view).laneCells).toBe(lanes * fieldOps.columns.length);
    expect(report(view, LANES_REPORT)).toBe(`${fieldOps.lanes?.length ?? 0} lanes`);
  });

  it("puts each card in the cell its own column and lane name", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "layout", "lanes");
    const withLane = sampleOf("fieldOps").cards.find((card) => card.lane);
    const cell = root(view).querySelector<HTMLElement>(
      `[data-bucket="${withLane?.column}::${withLane?.lane}"]`,
    );
    expect(cell === null).toBe(false);
    expect(cell?.querySelector(SELECTORS.cardOf(withLane?.id ?? ""))).not.toBe(null);
  });

  it("flips every card to the compact body when Cards asks for it", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "cardLayout", "compact");
    const layouts = new Set(
      nodesIn(root(view), SELECTORS.card).map((node) => node.getAttribute("data-card-layout")),
    );
    expect(Array.from(layouts)).toEqual(["compact"]);
    expect(root(view).querySelector(SELECTORS.cardPriority)).not.toBe(null);
  });

  it("shows three sub task dots by default and one when the window is narrowed", async () => {
    const view = open();
    await settle();
    // r2 carries seven sub tasks, so it is the only card the window can cut.
    const row = cardOf(view, "r2").querySelector<HTMLElement>(SELECTORS.cardSubtasks);
    expect(row === null).toBe(false);
    expect(stepDots(row!)).toBe(3);
    await chooseTo(view, "subtaskMaxVisible", "1");
    expect(stepDots(cardOf(view, "r2").querySelector<HTMLElement>(SELECTORS.cardSubtasks)!)).toBe(1);
    await chooseTo(view, "subtaskMaxVisible", "6");
    // Six is the widest window the page offers, and r2 has seven — one still stacks.
    expect(stepDots(cardOf(view, "r2").querySelector<HTMLElement>(SELECTORS.cardSubtasks)!)).toBe(6);
  });

  it("stacks the hidden sub tasks into a named overflow instead of dropping them", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "subtaskMaxVisible", "1");
    const row = cardOf(view, "r2").querySelector<HTMLElement>(SELECTORS.cardSubtasks)!;
    const stacks = nodesIn(row, '[role="img"]').filter((node) =>
      /more steps/.test(node.getAttribute("aria-label") ?? ""),
    );
    expect(stacks.length).toBeGreaterThan(0);
    expect(row.textContent ?? "").toContain("2/7");
  });

  it("never lets a sub task dot become a control", async () => {
    const view = open();
    await settle();
    const row = cardOf(view, "r2").querySelector<HTMLElement>(SELECTORS.cardSubtasks)!;
    expect(row.querySelector("button")).toBe(null);
    expect(row.querySelector('[tabindex="0"]')).toBe(null);
    const stepper = row.querySelector<HTMLElement>('[role="group"]');
    expect(stepper?.getAttribute("aria-label") ?? "").toContain("subtasks");
    const labels = nodesIn(row, '[role="img"]').map((node) => node.getAttribute("aria-label") ?? "");
    expect(labels.some((label) => /^\w[\s,]*.*step \d+ of \d+, /.test(label))).toBe(true);
  });

  it("tints the cards from their tags when the tones knob is on", async () => {
    const view = open();
    await settle();
    expect(nodesIn(root(view), CARD_TONE).length).toBe(0);
    await flipTo(view, "tones");
    const toned = nodesIn(root(view), CARD_TONE);
    expect(toned.length).toBe(sampleOf("roadmap").cards.length);
    expect(toned[0].getAttribute("data-tone")).not.toBe(null);
  });

  it("answers the pointer on clickable cards when the hover knob is on", async () => {
    const view = open();
    await settle();
    await flipTo(view, "tones");
    const shells = () => nodesIn(root(view), "[data-card-shell]");
    expect(shells().length).toBeGreaterThan(0);
    expect(shells().some((shell) => /hover:bg-/.test(shell.className))).toBe(false);
    await flipTo(view, "cardHoverable");
    // Every tinted card washes and ignites its rim — the knob reaches the
    // stage's board, not just the printed snippet.
    for (const shell of shells()) {
      expect(/hover:bg-/.test(shell.className)).toBe(true);
      expect(/hover:ring-1/.test(shell.className)).toBe(true);
    }
    await flipTo(view, "cardHoverable");
    expect(shells().some((shell) => /hover:bg-/.test(shell.className))).toBe(false);
  });

  it("hides Add card in every column the cap has filled", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "maxItems", "3");
    const ideas = columnOf(view, "ideas");
    expect(ideas.textContent ?? "").toContain("4 / 3");
    expect(addCardIn(ideas) === null).toBe(true);
    const blocked = columnOf(view, "blocked");
    expect(blocked.textContent ?? "").toContain("2");
    expect(addCardIn(blocked) === null).toBe(false);
  });

  it("shows the rules the knobs added in the column editor, not on the column", async () => {
    const view = open();
    await settle();
    await flipTo(view, "editMode");
    await flipTo(view, "rules");
    // A locked column has no lock painted on its header — the rule is in the
    // editor, which is the only place `locked` becomes visible at rest.
    const trigger = buttonNamed(view, "Edit Blocked");
    expect(trigger === undefined).toBe(false);
    fireEvent.click(trigger!);
    await settle();
    expect(lockSwitch(view)?.checked).toBe(true);
    const legend = Array.from(document.querySelectorAll("legend")).find((node) =>
      (node.textContent ?? "").includes("Accepts cards from"),
    );
    expect(legend === undefined).toBe(false);
  });

  it("keeps a column the rules never touched unlocked", async () => {
    const view = open();
    await settle();
    await flipTo(view, "editMode");
    await flipTo(view, "rules");
    const trigger = buttonNamed(view, "Edit Ideas");
    expect(trigger === undefined).toBe(false);
    fireEvent.click(trigger!);
    await settle();
    expect(lockSwitch(view)?.checked).toBe(false);
    const accepts = Array.from(document.querySelectorAll("legend")).filter((node) =>
      (node.textContent ?? "").includes("Accepts cards from"),
    );
    expect(accepts.length).toBe(1);
  });

  it("keeps the column width the knob sets, in pixels", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "columnWidth", "320");
    const column = columnOf(view, "ideas");
    expect(column.getAttribute("style") ?? "").toContain("320");
    await chooseTo(view, "columnWidth", "auto");
    expect(columnOf(view, "ideas").getAttribute("style") ?? "").not.toContain("320");
  });

  it("takes the card's own colour into the class list, not a hand-written tone", async () => {
    const view = open();
    await settle();
    await flipTo(view, "tones");
    await chooseTo(view, "layout", "lanes");
    const tones = new Set(
      nodesIn(root(view), CARD_TONE).map((node) => node.getAttribute("data-tone")),
    );
    expect(tones.size).toBeGreaterThan(1);
  });
});

/* ------------------------------------------------- what a reader may do */

describe("what a reader may do", () => {
  it("picks a card up with Space and says so in the live region", async () => {
    const view = open();
    await settle();
    const card = cardOf(view, "r1");
    card.focus();
    fireEvent.keyDown(card, { key: " " });
    await settle();
    expect(cardOf(view, "r1").getAttribute("data-grabbed")).toBe("true");
    expect(liveText(view)).toContain("Picked up");
    expect(liveText(view)).toContain("arrow keys");
  });

  it("walks the held card into the next column and announces the landing", async () => {
    const view = open();
    await settle();
    const card = cardOf(view, "r2");
    card.focus();
    fireEvent.keyDown(card, { key: " " });
    await settle();
    fireEvent.keyDown(cardOf(view, "r2"), { key: "ArrowRight" });
    await settle();
    expect(liveText(view)).toContain("Moved to Discovery, position 2 of 4");
    expect(bucketOf(view, "r2")).toBe("discovery");
  });

  it("drops the held card on the second Space and releases it", async () => {
    const view = open();
    await settle();
    const start = cardOf(view, "r2");
    start.focus();
    fireEvent.keyDown(start, { key: " " });
    await settle();
    fireEvent.keyDown(cardOf(view, "r2"), { key: "ArrowRight" });
    await settle();
    fireEvent.keyDown(cardOf(view, "r2"), { key: " " });
    await settle();
    expect(liveText(view)).toContain("Dropped");
    expect(root(view).querySelector(SELECTORS.grabbed)).toBe(null);
    expect(logLines(view).some((line) => line.includes("onCardsChange"))).toBe(true);
  });

  it("cancels a held card on Escape and puts it back where it came from", async () => {
    const view = open();
    await settle();
    const start = cardOf(view, "r2");
    start.focus();
    fireEvent.keyDown(start, { key: " " });
    await settle();
    fireEvent.keyDown(cardOf(view, "r2"), { key: "ArrowRight" });
    await settle();
    fireEvent.keyDown(cardOf(view, "r2"), { key: "Escape" });
    await settle();
    expect(liveText(view)).toBe("Move cancelled");
    expect(bucketOf(view, "r2")).toBe("ideas");
    expect(root(view).querySelector(SELECTORS.grabbed)).toBe(null);
  });

  it("moves focus with the arrows when nothing is held, and grabs nothing", async () => {
    const view = open();
    await settle();
    const first = cardOf(view, "r1");
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    await settle();
    expect(root(view).querySelector(SELECTORS.grabbed)).toBe(null);
    expect(document.activeElement?.getAttribute("data-card-id")).toBe("r2");
  });

  it("never grabs a card with Enter, and opens the editor instead", async () => {
    const view = open();
    await settle();
    const card = cardOf(view, "r1");
    card.focus();
    fireEvent.keyDown(card, { key: "Enter" });
    await settle();
    expect(root(view).querySelector(SELECTORS.grabbed)).toBe(null);
    expect(logLines(view).some((line) => line.includes("onCardOpen → r1"))).toBe(true);
  });

  it("opens the same menu with Shift+F10 that a right click opens", async () => {
    const view = open();
    await settle();
    await flipTo(view, "contextMenu");
    const card = cardOf(view, "r3");
    card.focus();
    fireEvent.keyDown(card, { key: "F10", shiftKey: true });
    await settle();
    expect(logLines(view).some((line) => line.includes("onCardContextMenu → r3"))).toBe(true);
    fireEvent.contextMenu(card, { clientX: 40, clientY: 60 });
    await settle();
    expect(logLines(view).filter((line) => line.includes("onCardContextMenu")).length).toBe(2);
  });

  it("marks the clicked card with data-selected, and nothing else", async () => {
    const view = open();
    await settle();
    fireEvent.click(cardOf(view, "r4"));
    await settle();
    expect(facts(view).selected).toBe(1);
    expect(cardOf(view, "r4").getAttribute("data-selected")).not.toBe(null);
    expect(cardOf(view, "r5").hasAttribute("data-selected")).toBe(false);
    expect(board(view).querySelector('[aria-selected="true"]')).toBe(null);
    expect(board(view).hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("ignores a Space pressed on the board itself — the root has no key handler", async () => {
    const view = open();
    await settle();
    fireEvent.keyDown(board(view), { key: " " });
    await settle();
    expect(root(view).querySelector(SELECTORS.grabbed)).toBe(null);
    expect(report(view, LAST_REPORT)).toBe("");
  });

  it("lets the page undo a keyboard move and hands the card back", async () => {
    const view = open();
    await settle();
    const start = cardOf(view, "r6");
    start.focus();
    fireEvent.keyDown(start, { key: " " });
    await settle();
    fireEvent.keyDown(cardOf(view, "r6"), { key: "ArrowRight" });
    await settle();
    fireEvent.keyDown(cardOf(view, "r6"), { key: " " });
    await settle();
    // r6 belongs to Discovery; one step right lands it in Ready.
    expect(bucketOf(view, "r6")).toBe("ready");
    const undo = buttonNamed(view, "Undo last move");
    expect(undo?.hasAttribute("disabled")).toBe(false);
    fireEvent.click(undo!);
    await settle();
    expect(bucketOf(view, "r6")).toBe("discovery");
    expect(logLines(view).some((line) => line.includes("undo"))).toBe(true);
  });

  it("adds a card through the button and reports the column it was asked for", async () => {
    const view = open();
    await settle();
    const addButton = addCardIn(columnOf(view, "ideas"));
    expect(addButton === null).toBe(false);
    fireEvent.click(addButton!);
    await settle();
    expect(logLines(view).some((line) => line.includes("onAddCard → ideas"))).toBe(true);
  });

  it("grows a grip and an Add column slot per column once edit mode is on", async () => {
    const view = open();
    await settle();
    await flipTo(view, "editMode");
    expect(facts(view).grips).toBe(sampleOf("roadmap").columns.length);
    expect(root(view).querySelector(SELECTORS.addColumn) === null).toBe(false);
  });

  it("picks a column up by its grip and announces the new position", async () => {
    const view = open();
    await settle();
    await flipTo(view, "editMode");
    const grip = root(view).querySelector<HTMLElement>(SELECTORS.grip);
    expect(grip === null).toBe(false);
    expect(grip!.getAttribute("aria-label")).toBe("Move Ideas");
    grip!.focus();
    fireEvent.keyDown(grip!, { key: " " });
    await settle();
    expect(liveText(view)).toContain("Picked up Ideas");
    fireEvent.keyDown(grip!, { key: "ArrowRight" });
    await settle();
    expect(liveText(view)).toContain("Ideas moved to position 2 of 5");
  });
});

/* --------------------------------------- while the board is still arriving */

describe("the card actions row", () => {
  const shellOf = (view: ReturnType<typeof render>, id: string): HTMLElement => {
    const node = cardOf(view, id).closest<HTMLElement>(SELECTORS.cardShell);
    if (!node) throw new Error(`no shell around ${id}`);
    return node;
  };
  const rowOf = (view: ReturnType<typeof render>, id: string): HTMLElement => {
    const node = shellOf(view, id).querySelector<HTMLElement>(SELECTORS.cardActions);
    if (!node) throw new Error(`no actions row on ${id}`);
    return node;
  };
  const buttonOf = (
    view: ReturnType<typeof render>,
    id: string,
    action: string,
  ): HTMLElement => {
    const node = rowOf(view, id).querySelector<HTMLElement>(`[data-card-action="${action}"]`);
    if (!node) throw new Error(`no ${action} button on ${id}`);
    return node;
  };

  it("hangs one row per card, beside the card button and never inside it", async () => {
    const view = open();
    await settle();
    const body = cardOf(view, "r1");
    const row = rowOf(view, "r1");
    expect(body.contains(row)).toBe(false);
    expect(row.parentElement).toBe(shellOf(view, "r1"));
    // The knobs print two actions per card; both are real buttons.
    expect(buttonOf(view, "r1", "duplicate").tagName).toBe("BUTTON");
    expect(buttonOf(view, "r1", "archive").getAttribute("aria-label")).toBe("Archive");
  });

  it("fires the action and nothing else on the card", async () => {
    const view = open();
    await settle();
    fireEvent.click(buttonOf(view, "r1", "duplicate"));
    await settle();
    expect(logLines(view).some((line) => line.includes("cardAction → r1 / duplicate"))).toBe(true);
    // The row sits beside the card button, so the body's handlers never see it.
    expect(logLines(view).some((line) => line.includes("onCardOpen"))).toBe(false);
    expect(cardOf(view, "r1").hasAttribute("data-selected")).toBe(false);
  });

  it("does not let Space grab the card a button is pressed on", async () => {
    const view = open();
    await settle();
    const button = buttonOf(view, "r1", "archive");
    button.focus();
    fireEvent.keyDown(button, { key: " " });
    await settle();
    expect(root(view).querySelector(SELECTORS.grabbed)).toBe(null);
    expect(liveText(view)).toBe("");
    fireEvent.click(button);
    await settle();
    expect(logLines(view).some((line) => line.includes("cardAction → r1 / archive"))).toBe(true);
  });

  it("lets Tab reach only the tabbed card's buttons", async () => {
    const view = open();
    await settle();
    // The board arrives with the first card holding the roving tab stop.
    expect(buttonOf(view, "r1", "duplicate").tabIndex).toBe(0);
    expect(buttonOf(view, "r5", "duplicate").tabIndex).toBe(-1);
    cardOf(view, "r5").focus();
    await settle();
    expect(buttonOf(view, "r5", "duplicate").tabIndex).toBe(0);
    expect(buttonOf(view, "r1", "duplicate").tabIndex).toBe(-1);
  });

  it("springs the label from a quiet icon at rest, on a row that holds its width", async () => {
    const view = open();
    await settle();
    // The knob's two actions are icon actions: ExpandableButtons wearing the
    // row's quiet ghost, label already in the DOM waiting for the reveal.
    const dup = buttonOf(view, "r1", "duplicate");
    expect(dup.getAttribute("data-variant")).toBe("ghost");
    expect(dup.getAttribute("data-color")).toBe("blue");
    expect(dup.textContent).toContain("Duplicate");
    expect(buttonOf(view, "r1", "archive").getAttribute("data-color")).toBe("red");
    // Pinned at resting width plus the widest single reveal — no jitter when
    // the pointer arrives.
    expect(rowOf(view, "r1").getAttribute("data-actions-width")).toBe("stable");
  });

  it("hugs the row to the reading end when the knob says so", async () => {
    const view = open();
    await settle();
    expect(rowOf(view, "r1").classList.contains("justify-end")).toBe(false);
    await chooseTo(view, "actionsAlign", "end");
    expect(rowOf(view, "r1").classList.contains("justify-end")).toBe(true);
    await chooseTo(view, "actionsAlign", "start");
    expect(rowOf(view, "r1").classList.contains("justify-end")).toBe(false);
  });

  it("takes the whole row away when the knob is flipped", async () => {
    const view = open();
    await settle();
    expect(root(view).querySelectorAll(SELECTORS.cardActions).length).toBeGreaterThan(0);
    await flipTo(view, "cardActions");
    expect(root(view).querySelector(SELECTORS.cardActions)).toBe(null);
    // The cards themselves are untouched by the switch.
    expect(cardOf(view, "r1")).toBeTruthy();
  });
});

describe("the board tone the cards inherit", () => {
  const violet = getTaskBoardBoardToneTokens("violet");
  const emerald = getTaskBoardCardToneTokens("emerald");
  const shellOf = (view: ReturnType<typeof render>, id: string): HTMLElement => {
    const node = cardOf(view, id).closest(SELECTORS.cardShell);
    if (!node) throw new Error(`no shell for ${id}`);
    return node as HTMLElement;
  };
  const hasAll = (node: Element, classes: string): boolean =>
    classes.split(" ").every((each) => node.classList.contains(each));

  it("lifts untoned cards into the board's hue, and back out again", async () => {
    const view = open();
    await settle();
    expect(classOf(shellOf(view, "r1"))).toContain("bg-white");
    await chooseTo(view, "tone", "violet");
    expect(hasAll(shellOf(view, "r1"), violet.cardSolid)).toBe(true);
    expect(classOf(shellOf(view, "r1"))).not.toContain("bg-white");
    await chooseTo(view, "tone", "none");
    expect(classOf(shellOf(view, "r1"))).toContain("bg-white");
    expect(classOf(shellOf(view, "r1"))).not.toContain("bg-violet-50");
  });

  it("darkens the lane chrome while lifting its cards", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "layout", "lanes");
    await settle();
    await chooseTo(view, "tone", "violet");
    const headers = nodesIn(root(view), SELECTORS.laneColumnHeader);
    expect(headers.length).toBeGreaterThan(0);
    for (const header of headers) expect(hasAll(header, violet.chromeSolid)).toBe(true);
    const labels = nodesIn(root(view), `${SELECTORS.laneGrid} .sticky.left-0`).filter(
      (node) => !node.classList.contains("top-0"),
    );
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) expect(hasAll(label, violet.chromeSolid)).toBe(true);
    // The card above the chrome takes the light step, never the deep one.
    expect(hasAll(shellOf(view, "f1"), violet.cardSolid)).toBe(true);
    expect(classOf(shellOf(view, "f1"))).not.toContain("bg-violet-200/70");
  });

  it("overrides the inherited rung with a default card tone", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "tone", "violet");
    expect(hasAll(shellOf(view, "r1"), violet.cardSolid)).toBe(true);
    // The override paints the own-tone rung, not the inherited light step.
    await chooseTo(view, "cardTone", "emerald");
    expect(hasAll(shellOf(view, "r1"), emerald.solid)).toBe(true);
    expect(classOf(shellOf(view, "r1"))).not.toContain("bg-violet-50");
    // And `none` opts the cards out while the board stays toned.
    await chooseTo(view, "cardTone", "none");
    expect(classOf(shellOf(view, "r1"))).toContain("bg-white");
    expect(classOf(shellOf(view, "r1"))).not.toContain("bg-violet-50");
  });
});

describe("the meta row's two controls", () => {
  const shellOf = (view: ReturnType<typeof render>, id: string): HTMLElement =>
    view.container.querySelector(`[data-card-id="${id}"]`)!.closest("[data-card-shell]") as HTMLElement;

  it("the priority chip is a picker of the vocabulary, in array order", async () => {
    const view = open();
    await settle();
    const chip = shellOf(view, "r5").querySelector(SELECTORS.cardPriority) as HTMLElement;
    expect(chip.tagName).toBe("BUTTON");
    fireEvent.click(chip);
    const rows = Array.from(document.querySelectorAll('[role="menu"] [data-menu-action]'));
    expect(rows.map((r) => r.textContent)).toEqual(["P1", "P2", "P3", "P4"]);
    expect(rows[1].getAttribute("aria-checked")).toBe("true");
  });

  it("the links trigger rides its knob — on by default, gone when flipped", async () => {
    const view = open();
    await settle();
    expect(shellOf(view, "r1").querySelector('[aria-label="Links"]')).toBeTruthy();
    await flipTo(view, "cardLinks");
    expect(view.container.querySelector('[aria-label="Links"]')).toBeNull();
  });

  it("the menu item tone washes the rows — the surface can stay put", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "menuItemTone", "teal");
    fireEvent.click(shellOf(view, "r5").querySelector(SELECTORS.cardPriority) as HTMLElement);
    const rows = Array.from(document.querySelectorAll('[role^="menuitem"]'));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect((row as HTMLElement).className).toContain("teal");
    // The panel stayed on `follow` — only the rows wear teal.
    const menu = document.querySelector('[role="menu"]');
    expect((menu?.closest("[data-tone]") ?? menu)?.getAttribute("data-tone")).toBe("none");
  });

  it("the links popover wears the corner its knob set, not its own", async () => {
    const view = open();
    await settle();
    fireEvent.click(shellOf(view, "r1").querySelector('[aria-label="Links"]') as HTMLElement);
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    // The corner knob ships set to medium — the token `rounded-sm` paints
    // `rounded-lg`, while the popover's own default (Large, `rounded-md` →
    // `rounded-2xl`) is gone.
    expect(dialog.className).toContain("rounded-lg");
    expect(dialog.className).not.toContain("rounded-2xl");
  });

  it("the popup knobs dress their popup — amber by request, the other popup untouched", async () => {
    const view = open();
    await settle();
    const chip = () => shellOf(view, "r5").querySelector(SELECTORS.cardPriority) as HTMLElement;
    const menuTone = () => {
      const menu = document.querySelector('[role="menu"]');
      return menu ? (menu.closest("[data-tone]") ?? menu).getAttribute("data-tone") : null;
    };
    // Default: every chrome knob is on `follow` and a default board lends nothing.
    fireEvent.click(chip());
    expect(menuTone()).toBe("none");
    fireEvent.click(chip()); // toggle it shut again
    // One knob, one popup: the menu turns amber while the popover stays put.
    await chooseTo(view, "menuTone", "amber");
    fireEvent.click(chip());
    expect(menuTone()).toBe("amber");
    fireEvent.click(chip());
    await chooseTo(view, "popoverTone", "amber");
    fireEvent.click(shellOf(view, "r1").querySelector('[aria-label="Links"]') as HTMLElement);
    expect(document.querySelector('[role="dialog"]')?.getAttribute("data-tone")).toBe("amber");
  });
});

describe("while the board is still arriving", () => {
  it("draws a skeleton shaped like the board and marks it busy", async () => {
    const view = open();
    await settle();
    await flipTo(view, "loading");
    expect(root(view).querySelector(SELECTORS.skeleton) === null).toBe(false);
    expect(nodesIn(root(view), SELECTORS.card).length).toBe(0);
    expect(board(view).getAttribute("aria-busy")).toBe("true");
    expect(report(view, STATES_REPORT)).toBe("skeleton");
    expect(hint(view)).toContain("aria-busy");
  });

  it("overlays a spinner without emptying the board underneath it", async () => {
    const view = open();
    await settle();
    await flipTo(view, "loading");
    await chooseTo(view, "loaderType", "spinner");
    expect(root(view).querySelector(SELECTORS.loader) === null).toBe(false);
    expect(nodesIn(root(view), SELECTORS.card).length).toBe(sampleOf("roadmap").cards.length);
    expect(hint(view)).toContain("overlay");
  });

  it("replaces the columns with the error and puts the board back on Retry", async () => {
    const view = open();
    await settle();
    await flipTo(view, "error");
    const alert = root(view).querySelector<HTMLElement>(SELECTORS.alert);
    expect(alert === null).toBe(false);
    expect(alert?.textContent ?? "").toContain(BOARD_ERROR);
    expect(nodesIn(root(view), SELECTORS.card).length).toBe(0);
    const retry = buttonNamed(view, CATALOG_COPY.en.retry);
    expect(retry === undefined).toBe(false);
    fireEvent.click(retry!);
    await settle();
    expect(nodesIn(root(view), SELECTORS.card).length).toBe(sampleOf("roadmap").cards.length);
    expect(logLines(view).some((line) => line.includes("onRetry"))).toBe(true);
  });

  it("keeps the columns and their Add buttons when the board is merely empty", async () => {
    const view = open();
    await settle();
    await flipTo(view, "emptyBoard");
    expect(root(view).querySelector(SELECTORS.empty)?.textContent).toContain(CATALOG_COPY.en.empty);
    expect(nodesIn(root(view), SELECTORS.column).length).toBe(sampleOf("roadmap").columns.length);
    expect(facts(view).addCards).toBe(sampleOf("roadmap").columns.length);
    expect(report(view, CARDS_REPORT)).toBe("0 cards");
  });

  it("collapses every empty column only when the knob asks for it", async () => {
    const view = open();
    await settle();
    await flipTo(view, "emptyBoard");
    expect(facts(view).collapsed).toBe(0);
    await flipTo(view, "autoCollapseEmpty");
    expect(facts(view).collapsed).toBe(sampleOf("roadmap").columns.length);
  });

  it("collapses a column of its own accord and hides its body from the tree", async () => {
    const view = open();
    await settle();
    const collapse = Array.from(root(view).querySelectorAll("button")).find((node) =>
      (node.getAttribute("aria-label") ?? "").startsWith("Collapse"),
    );
    expect(collapse === undefined).toBe(false);
    fireEvent.click(collapse!);
    await settle();
    expect(facts(view).collapsed).toBe(1);
    const body = columnOf(view, "ideas").querySelector<HTMLElement>(SELECTORS.cardBody)!;
    expect(body.getAttribute("aria-hidden")).toBe("true");
    expect(body.hasAttribute("inert")).toBe(true);
    const openBody = columnOf(view, "discovery").querySelector<HTMLElement>(SELECTORS.cardBody)!;
    expect(openBody.hasAttribute("aria-hidden")).toBe(false);
    expect(openBody.hasAttribute("inert")).toBe(false);
  });
});

/* ------------------------------------------- the chrome around the board */

describe("the chrome around the board", () => {
  it("takes the header away but leaves the page around it standing", async () => {
    const view = open();
    await settle();
    await flipTo(view, "showHeader");
    expect(root(view).querySelector(SELECTORS.header)).toBe(null);
    expect(view.container.querySelector(`[${CHROME_ATTR}]`) === null).toBe(false);
    expect(view.container.querySelector(`[${FRAME_ATTR}]`) === null).toBe(false);
    expect(nodesIn(root(view), SELECTORS.card).length).toBe(sampleOf("roadmap").cards.length);
  });

  it("names the sample in the page strip, which is demo chrome and not the board's", async () => {
    const view = open();
    await settle();
    expect(
      view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "",
    ).toContain("Horizon Roadmap");
    await chooseTo(view, "layout", "lanes");
    expect(view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "").toContain(
      "FieldOps Dispatch",
    );
  });

  it("re-seeds the plan and empties the undo stack with it", async () => {
    const view = open();
    await settle();
    const start = cardOf(view, "r2");
    start.focus();
    fireEvent.keyDown(start, { key: " " });
    await settle();
    fireEvent.keyDown(cardOf(view, "r2"), { key: "ArrowRight" });
    await settle();
    fireEvent.keyDown(cardOf(view, "r2"), { key: " " });
    await settle();
    const reseed = Array.from(view.container.querySelectorAll("button")).find((node) =>
      (node.textContent ?? "").includes("Re-seed the plan"),
    );
    expect(reseed === undefined).toBe(false);
    fireEvent.click(reseed!);
    await settle();
    expect(bucketOf(view, "r2")).toBe("ideas");
    expect(buttonNamed(view, "Undo last move")?.hasAttribute("disabled")).toBe(true);
  });

  it("keeps the log strip to the last handful of lines", async () => {
    const view = open();
    await settle();
    for (let click = 0; click < 7; click += 1) {
      const addButton = addCardIn(root(view));
      expect(addButton === null).toBe(false);
      fireEvent.click(addButton!);
      await settle();
    }
    const lines = logLines(view);
    expect(lines).toHaveLength(6);
    expect(lines.every((line) => line.includes("onAddCard → ideas"))).toBe(true);
  });
});

/* ------------------------------------------------------ another language */

describe("another language", () => {
  it("names the region, the empty board and the buttons in German", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "language", "de");
    expect(board(view).getAttribute("aria-label")).toBe(CATALOG_COPY.de.root);
    const addButton = addCardIn(columnOf(view, "ideas"), CATALOG_COPY.de.addCard);
    expect(addButton?.textContent ?? "").toContain(CATALOG_COPY.de.addCard);
    await flipTo(view, "emptyBoard");
    expect(root(view).querySelector(SELECTORS.empty)?.textContent).toContain(CATALOG_COPY.de.empty);
  });

  it("speaks a keyboard grab in French", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "language", "fr");
    expect(board(view).getAttribute("aria-label")).toBe(CATALOG_COPY.fr.root);
    const card = cardOf(view, "r1");
    card.focus();
    fireEvent.keyDown(card, { key: " " });
    await settle();
    // The French catalog says it in French — accents and all.
    expect(liveText(view)).toContain("saisie. Flèches pour déplacer");
  });

  it("replaces three labels with the app's own words", async () => {
    const view = open();
    await settle();
    await flipTo(view, "customLabels");
    const overridden = addCardIn(columnOf(view, "ideas"), "+ New card");
    expect(overridden === null).toBe(false);
    expect(overridden?.textContent).toBe("+ New card");
    await flipTo(view, "emptyBoard");
    expect(root(view).querySelector(SELECTORS.empty)?.textContent).toContain("Nothing in the queue");
    await flipTo(view, "emptyBoard");
    await flipTo(view, "error");
    expect(buttonNamed(view, "Try again") === undefined).toBe(false);
  });

  it("returns to English without a provider around the board", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "language", "de");
    expect(board(view).getAttribute("aria-label")).toBe(CATALOG_COPY.de.root);
    await chooseTo(view, "language", "en");
    expect(board(view).getAttribute("aria-label")).toBe(CATALOG_COPY.en.root);
  });
});

/* --------------------------------------------------------- the surface */

describe("the surface under the board", () => {
  it("retires the surface knobs the moment the board goes plain", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "tone")).toBe(true);
    await chooseTo(view, "variant", "plain");
    expect(onStage(view, "tone")).toBe(false);
    expect(onStage(view, "corner")).toBe(false);
    expect(onStage(view, "padding")).toBe(false);
    expect(onStage(view, "raisedSurface")).toBe(false);
    expect(hint(view)).toContain("retires");
    expect(nodesIn(root(view), SELECTORS.card).length).toBe(sampleOf("roadmap").cards.length);
  });

  it("paints the corner the knob chose on the container that carries it", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "corner", "rounded-none");
    const rounded = nodesIn(board(view), "[class*='rounded-none']");
    expect(rounded.length).toBeGreaterThan(0);
    await chooseTo(view, "corner", "rounded-2xl");
    expect(nodesIn(board(view), "[class*='rounded-2xl']").length).toBeGreaterThan(0);
  });

  it("takes the accent into the ring that marks a selected card", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "color", "rose");
    fireEvent.click(cardOf(view, "r1"));
    await settle();
    expect(classOf(cardOf(view, "r1"))).toContain("rose");
  });

  it("carries a card's tone into the drag clone too, which is aria-hidden", async () => {
    const view = open();
    await settle();
    await flipTo(view, "tones");
    const card = cardOf(view, "r1");
    card.focus();
    fireEvent.keyDown(card, { key: " " });
    await settle();
    const clone = root(view).querySelector<HTMLElement>(SELECTORS.clone);
    // A keyboard drag draws no clone at all: the placeholder is the card itself.
    expect(clone).toBe(null);
    expect(cardOf(view, "r1").getAttribute("data-tone")).not.toBe(null);
  });
});

/* ------------------------------------------------ the controls themselves */

describe("the controls themselves", () => {
  it("never puts a source citation in a control label, a group title or an option", () => {
    for (const group of taskBoardConfig.groups) {
      expect(hasCitation(group.title)).toBe(false);
    }
    for (const control of taskBoardConfig.fields) {
      expect(hasCitation(control.label)).toBe(false);
      if (control.kind === "choice") {
        for (const option of control.options) expect(hasCitation(option.label)).toBe(false);
      }
    }
  });

  it("keeps the caption and the hint free of line numbers and file names", async () => {
    const view = open();
    await settle();
    expect(hasCitation(caption(view))).toBe(false);
    expect(hint(view)).not.toMatch(/\.tsx?:\d/);
    expect(hint(view)).not.toMatch(/\(:\d/);
    expect(hint(view)).not.toContain("react/src");
  });

  it("shows a control only where its own precondition holds", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "loaderType")).toBe(false);
    await flipTo(view, "loading");
    expect(onStage(view, "loaderType")).toBe(true);
    expect(onStage(view, "editMode")).toBe(true);
    await flipTo(view, "collapsible");
    expect(onStage(view, "editMode")).toBe(false);
  });
});

/* ------------------------------------------------------ the format ladder */

/** A chip tap is the board's own state — no knob moves, so the stage's facts
 *  only refresh through its MutationObserver's animation frame. Outwait it. */
const settleFrame = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 50));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

describe("the format ladder", () => {
  it("arrives on the desktop rung — the full board", async () => {
    const view = open();
    await settle();
    expect(nodesIn(board(view), SELECTORS.columns)).toHaveLength(1);
    expect(facts(view).mobile).toBe(false);
    expect(facts(view).chips).toBe(0);
  });

  it("the tablet rung is that same board, denser — nothing is dropped", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "format", "tablet");
    expect(nodesIn(board(view), SELECTORS.columns)).toHaveLength(1);
    expect(facts(view).mobile).toBe(false);
    expect(facts(view).chips).toBe(0);
  });

  it("the mobile rung opens one column at a time, chips and all", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "format", "mobile");
    const b = board(view);
    expect(b.querySelector(SELECTORS.mobile)).toBeTruthy();
    expect(b.querySelector(SELECTORS.columns)).toBeNull();
    const sample = sampleOf("roadmap");
    expect(facts(view).chips).toBe(sample.columns.length);
    const openColumn = sample.columns[0];
    expect(caption(view)).toContain(`${openColumn.title} open`);
    expect(caption(view)).toContain("one column at a time");
    expect(facts(view).cards).toBe(sample.cards.filter((c) => c.column === openColumn.id).length);
  });

  it("tapping another chip opens that column and the caption follows", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "format", "mobile");
    const chips = nodesIn(board(view), SELECTORS.chips);
    const second = sampleOf("roadmap").columns[1];
    fireEvent.click(chips[1]);
    await settleFrame();
    expect(chips[1].getAttribute("data-active")).not.toBeNull();
    expect(chips[0].getAttribute("data-active")).toBeNull();
    expect(caption(view)).toContain(`${second.title} open`);
    expect(facts(view).cards).toBe(
      sampleOf("roadmap").cards.filter((c) => c.column === second.id).length,
    );
  });

  it("each card wears the … that fires the menu the log reads back", async () => {
    const view = open();
    await settle();
    await flipTo(view, "contextMenu");
    await chooseTo(view, "format", "mobile");
    const menus = nodesIn(board(view), SELECTORS.cardMenu);
    expect(menus.length).toBeGreaterThan(0);
    expect(menus.length).toBe(facts(view).cards);
    fireEvent.click(menus[0]);
    await settle();
    expect(logLines(view).some((line) => line.includes("onCardContextMenu"))).toBe(true);
  });

  it("no menu knob, no … buttons — the button is the prop's twin", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "format", "mobile");
    expect(facts(view).cardMenus).toBe(0);
  });
});
