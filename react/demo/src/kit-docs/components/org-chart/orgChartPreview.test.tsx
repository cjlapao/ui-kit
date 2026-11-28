import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { OrgChartPlayground } from "./OrgChartPlayground";
import type { PlaygroundField } from "../../shared/playground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { orgChartConfig } from "./orgChartPlayground";
import {
  CAPTION_ATTR,
  CHART_REPORT,
  KEYBOARD_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECT_REPORT,
  SELECTORS,
  STAGE_CLASS,
  badgeOf,
  boxesIn,
  cardIdOf,
  cardLabelOf,
  cardsIn,
  checkedOf,
  connectorsIn,
  containerOf,
  disabledOf,
  badgesIn,
  drawnShapeOf,
  emptyWordsOf,
  expandedOf,
  groupLabelOf,
  groupsIn,
  levelOf,
  posinsetOf,
  selectedOf,
  setsizeOf,
  tabIndexOf,
  toggleNameOf,
  togglesIn,
} from "./orgChartFixture";

/* ------------------------------------------------------------------------- *
 * The preview, driven the way a reader drives it: a control is moved, a toggle is
 * pressed, a card is clicked and a key is pressed, and the three hidden spans beside the
 * chart are read back. Every claim below is something the rendered chart itself says — the
 * reports are the stage's words about its own DOM, never the fixture's.
 * ------------------------------------------------------------------------- */

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

/** One playground, with every control group unfolded. */
const open = (): ReturnType<typeof render> => {
  const view = render(<OrgChartPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[data-stage="${STAGE_CLASS}"]`);
  if (!node) throw new Error("no stage");
  return node;
};

/** The element the page wraps the component in — never the controls column. */
const root = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no rendered chart");
  return node;
};

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const drawn = (view: ReturnType<typeof render>): string => report(view, CHART_REPORT);
const chosen = (view: ReturnType<typeof render>): string => report(view, SELECT_REPORT);
const keys = (view: ReturnType<typeof render>): string => report(view, KEYBOARD_REPORT);

const caption = (view: ReturnType<typeof render>): string =>
  stage(view).querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

/** The controls column's trailing sentence. */
const hint = (view: ReturnType<typeof render>): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const classOf = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

const field = (id: string): PlaygroundField => {
  const found = orgChartConfig.fields.find((each) => each.id === id);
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

const type = (view: ReturnType<typeof render>, id: string, value: string): void => {
  const node = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!node) throw new Error(`${id} is not a box`);
  fireEvent.change(node, { target: { value } });
};

/* ------------------------------------------------------ reading the rendered chart */

const shape = (view: ReturnType<typeof render>): string[] => drawnShapeOf(root(view));
const cardCount = (view: ReturnType<typeof render>): number => cardsIn(root(view)).length;

/** The card for a label, so a test can name the card it clicked. */
const cardFor = (view: ReturnType<typeof render>, label: string): HTMLElement => {
  const found = cardsIn(root(view)).find((card) => cardLabelOf(card) === label);
  if (!found) throw new Error(`no card labelled ${label} — drew ${shape(view).join(", ")}`);
  return found;
};

/** Press the pointer-only round toggle hanging under a card. */
const press = (view: ReturnType<typeof render>, label: string): void => {
  const card = cardFor(view, label);
  const button = card.querySelector<HTMLElement>(SELECTORS.toggle);
  if (!button) throw new Error(`${label} has no toggle`);
  fireEvent.click(button);
};

const badgesInCount = (view: ReturnType<typeof render>): number => badgesIn(root(view)).length;

const clickCard = (view: ReturnType<typeof render>, label: string): void => {
  fireEvent.click(cardFor(view, label));
};

const pressKey = (view: ReturnType<typeof render>, label: string, key: string): void => {
  fireEvent.keyDown(cardFor(view, label), { key });
};

/** Every branch open, which is also what the component ships. */
const everywhere = (view: ReturnType<typeof render>): void => {
  choose(view, "startExpanded", "all");
};

/* -------------------------------------------------- the chart as it arrives */

describe("the chart as it arrives", () => {
  it("draws every card of the org, because everything ships open", () => {
    const view = open();
    expect(cardCount(view)).toBe(13);
    expect(shape(view).slice(0, 4)).toEqual([
      "Dana Whitfield@1",
      "Engineering@2",
      "Platform@3",
      "Ada Lovelace@4",
    ]);
  });

  it("draws nothing below a shut branch — not hidden, never rendered", async () => {
    const view = open();
    press(view, "Engineering");
    await settle();
    const words = containerOf(root(view))?.textContent ?? "";
    for (const missing of ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Platform"]) {
      expect(words, missing).not.toContain(missing);
    }
    expect(cardsIn(root(view)).some((card) => cardIdOf(card) === "eng")).toBe(true);
    expect(cardsIn(root(view)).some((card) => cardIdOf(card) === "ada")).toBe(false);
    // Engineering's own subtree — two branches and four reports — is simply not there.
    expect(cardCount(view)).toBe(7);
  });

  it("starts with everything shut when the page asks for it", () => {
    const view = open();
    choose(view, "startExpanded", "none");
    expect(shape(view)).toEqual(["Dana Whitfield@1"]);
    expect(groupsIn(root(view)).length).toBe(0);
    expect(connectorsIn(root(view)).length).toBe(0);
  });

  it("opens only the top branches when the page hands over that list", () => {
    const view = open();
    choose(view, "startExpanded", "roots");
    expect(cardCount(view)).toBe(4);
    expect(cardsIn(root(view)).map((card) => expandedOf(card))).toEqual([
      "true",
      "false",
      "false",
      "false",
    ]);
  });

  it("publishes where each card sits, counted over the cards it drew", () => {
    const view = open();
    everywhere(view);
    const cards = cardsIn(root(view));
    expect(cards.map(levelOf)).toEqual([1, 2, 3, 4, 4, 3, 4, 4, 2, 3, 3, 2, 3]);
    const engineering = cards.find((card) => cardIdOf(card) === "eng");
    expect(setsizeOf(engineering ?? new HTMLElement())).toBe("3");
    expect(posinsetOf(engineering ?? new HTMLElement())).toBe("1");
    const grace = cards.find((card) => cardIdOf(card) === "grace");
    expect(setsizeOf(grace ?? new HTMLElement())).toBe("2");
    expect(posinsetOf(grace ?? new HTMLElement())).toBe("2");
  });

  it("gives a report card no aria-expanded at all, and a branch one of true or false", () => {
    const view = open();
    expect(expandedOf(cardFor(view, "Ada Lovelace"))).toBe(null);
    expect(expandedOf(cardFor(view, "Engineering"))).toBe("true");
    expect(cardFor(view, "Ada Lovelace").querySelector(SELECTORS.toggle)).toBe(null);
  });

  it("names the group of children after the card that owns them", () => {
    const view = open();
    const groups = groupsIn(root(view));
    expect(groups.length).toBe(6);
    const owned = groups.map((node) => groupLabelOf(node));
    expect(owned).toContain(cardFor(view, "Platform").id);
    expect(owned).toContain(cardFor(view, "Design").id);
    // Every group points at a card the chart actually drew, by that card's own id.
    const ids = new Set(cardsIn(root(view)).map((card) => card.id));
    expect(owned.every((label) => ids.has(label ?? ""))).toBe(true);
  });

  it("makes every enabled card a tab stop of its own and names the region", () => {
    const view = open();
    const cards = cardsIn(root(view));
    expect(cards.every((card) => tabIndexOf(card) === 0)).toBe(true);
    expect(containerOf(root(view))?.getAttribute("role")).toBe("tree");
    expect(containerOf(root(view))?.getAttribute("aria-label")).toBe("Company");
    expect(containerOf(root(view))?.getAttribute("aria-multiselectable")).toBe(null);
  });

  it("counts what a shut toggle is hiding, and says nothing while it is open", async () => {
    const view = open();
    expect(badgeOf(cardFor(view, "Engineering"))).toBe(null);
    press(view, "Design");
    await settle();
    expect(badgeOf(cardFor(view, "Design"))).toBe("2");
    expect(badgeOf(cardFor(view, "Operations"))).toBe(null);
    expect(badgesInCount(view)).toBe(1);
  });

  it("draws the elbow lines only while the branch above them is open", () => {
    const view = open();
    // One stub under each open branch, one above each child, and a horizontal run only
    // when a branch has more than one child: 7 + 5 + 5 + 5 + 5 + 2.
    expect(connectorsIn(root(view)).length).toBe(29);
  });

  it("draws no connector at all for a chart of one card", () => {
    const view = open();
    choose(view, "dataset", "single");
    expect(cardCount(view)).toBe(1);
    expect(togglesIn(root(view)).length).toBe(0);
    expect(groupsIn(root(view)).length).toBe(0);
    expect(connectorsIn(root(view)).length).toBe(0);
  });

  it("takes a second line off a card that has nothing to say", () => {
    const view = open();
    expect(cardFor(view, "Dana Whitfield").textContent).toContain("Chief Executive");
    flip(view, "showDescriptions");
    expect(cardFor(view, "Dana Whitfield").textContent).not.toContain("Chief Executive");
    expect(cardFor(view, "Dana Whitfield").getAttribute("aria-label")).toBe("Dana Whitfield");
  });

  it("takes the icon off a card when the page has none to give", () => {
    const view = open();
    const svgBefore = cardFor(view, "Engineering").querySelector("button svg");
    expect(svgBefore === null).toBe(false);
    const iconOf = (label: string): Element | null =>
      Array.from(cardFor(view, label).querySelectorAll("svg")).find(
        (node) => node.closest("button") === null,
      ) ?? null;
    expect(iconOf("Engineering") === null).toBe(false);
    flip(view, "showIcons");
    expect(iconOf("Engineering") === null).toBe(true);
    expect(cardFor(view, "Engineering").querySelector("button svg") === null).toBe(false);
  });

  it("keeps the card's own name whatever the page draws on it", () => {
    const view = open();
    flip(view, "customContent");
    const card = cardFor(view, "Dana Whitfield");
    expect(card.getAttribute("role")).toBe("treeitem");
    expect(card.getAttribute("aria-level")).toBe("1");
    expect(card.textContent).toContain("L1");
    expect(card.textContent).toContain("Chief Executive");
    expect(card.querySelector(SELECTORS.toggle) === null).toBe(false);
  });

  it("says in its own words what it drew", () => {
    const view = open();
    expect(drawn(view)).toContain("13 cards drawn");
    expect(drawn(view)).toContain("6 groups");
    expect(drawn(view)).toContain("6 toggles, 6 open, 0 shut");
    expect(drawn(view)).toContain("deepest level 4");
    expect(drawn(view)).toContain(`${connectorsIn(root(view)).length} connector lines drawn`);
  });

  it("says a wide chart scrolls in its own box, not in the page", () => {
    const view = open();
    expect(caption(view)).toContain("13 cards drawn, the deepest at level 4");
    expect(caption(view)).toContain("the box itself scrolls sideways");
    expect(caption(view)).toContain("overflow-x-auto lives on the chart container");
  });

  it("speaks plainly about a chart that is tall and narrow", () => {
    const view = open();
    choose(view, "dataset", "deep");
    expect(caption(view)).toContain("6 cards drawn from 1 root");
    expect(caption(view)).toContain("every enabled card is a tab stop of its own");
    expect(caption(view)).not.toContain("scrolls sideways");
  });
});

/* -------------------------------------------------- one card, one branch, none at all */

describe("the orgs the page can hand over", () => {
  it("walks six levels deep without inventing a level of its own", () => {
    const view = open();
    choose(view, "dataset", "deep");
    expect(cardCount(view)).toBe(6);
    expect(cardsIn(root(view)).map(levelOf)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(groupsIn(root(view)).length).toBe(5);
  });

  it("puts nine reports in one row under one partner", () => {
    const view = open();
    choose(view, "dataset", "wide");
    const cards = cardsIn(root(view));
    expect(cards.length).toBe(10);
    expect(cards.map(levelOf)).toEqual([1, ...Array.from({ length: 9 }, () => 2)]);
    expect(setsizeOf(cards[1])).toBe("9");
    expect(posinsetOf(cards[9])).toBe("9");
    // One branch, nine children: a stub under the parent, one above each child and a
    // horizontal run for every child, because there is more than one.
    expect(connectorsIn(root(view)).length).toBe(19);
  });

  it("says what a chart of one card has in common with a list of one", () => {
    const view = open();
    choose(view, "dataset", "single");
    expect(cardFor(view, "Freelance designer").getAttribute("aria-setsize")).toBe("1");
    expect(cardFor(view, "Freelance designer").getAttribute("aria-posinset")).toBe("1");
    expect(cardFor(view, "Freelance designer").getAttribute("aria-expanded")).toBe(null);
  });

  it("keeps the named container when the org goes and words were written", () => {
    const view = open();
    choose(view, "dataset", "none");
    expect(cardsIn(root(view)).length).toBe(0);
    expect(containerOf(root(view))?.getAttribute("role")).toBe("tree");
    expect(emptyWordsOf(root(view))).toBe("");
    type(view, "emptyMessage", "No org chart yet");
    expect(emptyWordsOf(root(view))).toBe("No org chart yet");
    expect(caption(view)).toContain("No org chart yet");
  });

  it("holds nothing at all when the org goes and nobody wrote a line", () => {
    const view = open();
    choose(view, "dataset", "none");
    expect(containerOf(root(view))?.textContent?.trim()).toBe("");
    expect(caption(view)).toContain("nothing at all");
    expect(keys(view)).toBe("there is no card for Tab to reach");
    expect(drawn(view)).toContain("no card is drawn");
  });

  it("promises no live region for the empty state, and keeps that promise", () => {
    const view = open();
    choose(view, "dataset", "none");
    type(view, "emptyMessage", "No org chart yet");
    expect(root(view).querySelectorAll('[role="status"], [aria-live]').length).toBe(0);
  });

  it("brings the empty-line control only where an empty line can appear", () => {
    const view = open();
    expect(onStage(view, "emptyMessage")).toBe(false);
    choose(view, "dataset", "none");
    expect(onStage(view, "emptyMessage")).toBe(true);
    choose(view, "dataset", "wide");
    expect(onStage(view, "emptyMessage")).toBe(false);
  });

  it("hides the unreachable card control when there is no branch to refuse", () => {
    const view = open();
    expect(onStage(view, "disabledBranch")).toBe(true);
    choose(view, "dataset", "single");
    expect(onStage(view, "disabledBranch")).toBe(false);
  });
});

/* -------------------------------------------------- choosing a card */

describe("choosing a card", () => {
  it("does nothing at all while choosing is off", async () => {
    const view = open();
    clickCard(view, "Ada Lovelace");
    await settle();
    expect(cardsIn(root(view)).every((card) => selectedOf(card) === null)).toBe(true);
    expect(cardsIn(root(view)).every((card) => checkedOf(card) === null)).toBe(true);
    expect(chosen(view)).toContain("choosing is off");
  });

  it("does nothing at all when Enter is pressed with choosing off", () => {
    const view = open();
    pressKey(view, "Ada Lovelace", "Enter");
    expect(chosen(view)).toContain("choosing is off");
  });

  it("replaces rather than toggles in single, so a second click cannot clear it", async () => {
    const view = open();
    choose(view, "selectionMode", "single");
    clickCard(view, "Ada Lovelace");
    await settle();
    expect(selectedOf(cardFor(view, "Ada Lovelace"))).toBe("true");
    clickCard(view, "Ada Lovelace");
    await settle();
    expect(selectedOf(cardFor(view, "Ada Lovelace"))).toBe("true");
    clickCard(view, "Grace Hopper");
    await settle();
    expect(selectedOf(cardFor(view, "Ada Lovelace"))).toBe("false");
    expect(selectedOf(cardFor(view, "Grace Hopper"))).toBe("true");
    expect(chosen(view)).toContain("“Grace Hopper” reads as chosen");
  });

  it("adds and removes in multiple, and keeps both cards' attributes honest", async () => {
    const view = open();
    choose(view, "selectionMode", "multiple");
    clickCard(view, "Ada Lovelace");
    await settle();
    clickCard(view, "Dieter Rams");
    await settle();
    expect(selectedOf(cardFor(view, "Ada Lovelace"))).toBe("true");
    expect(selectedOf(cardFor(view, "Dieter Rams"))).toBe("true");
    expect(containerOf(root(view))?.getAttribute("aria-multiselectable")).toBe("true");
    clickCard(view, "Ada Lovelace");
    await settle();
    expect(selectedOf(cardFor(view, "Ada Lovelace"))).toBe("false");
    expect(chosen(view)).toContain("“Dieter Rams” reads as chosen");
  });

  it("reads Enter and Space the only two keys it reads", async () => {
    const view = open();
    choose(view, "selectionMode", "multiple");
    pressKey(view, "Alan Turing", "Enter");
    await settle();
    expect(selectedOf(cardFor(view, "Alan Turing"))).toBe("true");
    pressKey(view, "Alan Turing", " ");
    await settle();
    expect(selectedOf(cardFor(view, "Alan Turing"))).toBe("false");
  });

  it("ignores every other key a reader tries", async () => {
    const view = open();
    choose(view, "selectionMode", "multiple");
    for (const key of ["ArrowDown", "ArrowRight", "Home", "End", "a"]) {
      pressKey(view, "Alan Turing", key);
      await settle();
    }
    expect(selectedOf(cardFor(view, "Alan Turing"))).toBe("false");
    expect(chosen(view)).toContain("nothing is chosen yet");
  });

  it("cascades a checkbox click over the whole branch in one go", async () => {
    const view = open();
    choose(view, "selectionMode", "checkbox");
    clickCard(view, "Platform");
    await settle();
    for (const label of ["Platform", "Ada Lovelace", "Grace Hopper"]) {
      expect(checkedOf(cardFor(view, label)), label).toBe("true");
    }
    expect(checkedOf(cardFor(view, "Engineering"))).toBe("mixed");
    expect(checkedOf(cardFor(view, "Dana Whitfield"))).toBe("mixed");
    expect(boxesIn(root(view)).length).toBe(13);
    expect(chosen(view)).toContain("as partly chosen");
  });

  it("clears the whole branch with the same click that filled it", async () => {
    const view = open();
    choose(view, "selectionMode", "checkbox");
    clickCard(view, "Platform");
    await settle();
    clickCard(view, "Platform");
    await settle();
    for (const label of ["Platform", "Ada Lovelace", "Grace Hopper"]) {
      expect(checkedOf(cardFor(view, label)), label).toBe("false");
    }
    expect(chosen(view)).toContain("choosing is on (checkbox) and nothing is chosen yet");
  });

  it("fills a branch from its reports without ever choosing the branch", async () => {
    const view = open();
    choose(view, "selectionMode", "checkbox");
    for (const label of ["Ada Lovelace", "Grace Hopper"]) {
      clickCard(view, label);
      await settle();
    }
    expect(checkedOf(cardFor(view, "Platform"))).toBe("true");
    expect(selectedOf(cardFor(view, "Platform"))).toBe(null);
    expect(boxesIn(root(view)).length).toBe(13);
  });

  it("draws the box only in the mode that publishes aria-checked", () => {
    const view = open();
    expect(boxesIn(root(view)).length).toBe(0);
    choose(view, "selectionMode", "multiple");
    expect(boxesIn(root(view)).length).toBe(0);
    choose(view, "selectionMode", "checkbox");
    expect(boxesIn(root(view)).length).toBe(13);
    expect(classOf(cardFor(view, "Platform"))).toContain("pr-7");
  });

  it("tints a chosen card with the tone the reader picked", async () => {
    const view = open();
    choose(view, "selectionMode", "multiple");
    choose(view, "tone", "emerald");
    clickCard(view, "Susan Kare");
    await settle();
    expect(classOf(cardFor(view, "Susan Kare"))).toContain("border-emerald-500");
    expect(classOf(cardFor(view, "Susan Kare"))).toContain("bg-emerald-50/80");
    expect(classOf(cardFor(view, "Dieter Rams"))).not.toContain("border-emerald-500");
  });

  it("seeds a selection only once a mode is standing to receive it", async () => {
    const view = open();
    expect(onStage(view, "startSelected")).toBe(false);
    choose(view, "selectionMode", "multiple");
    expect(onStage(view, "startSelected")).toBe(true);
    choose(view, "startSelected", "one");
    await settle();
    expect(selectedOf(cardFor(view, "Ada Lovelace"))).toBe("true");
    expect(chosen(view)).toContain("“Ada Lovelace” reads as chosen");
  });

  it("seeds a whole branch of reports and lets the branch read as filled", async () => {
    const view = open();
    choose(view, "selectionMode", "checkbox");
    choose(view, "startSelected", "branch");
    await settle();
    expect(checkedOf(cardFor(view, "Ada Lovelace"))).toBe("true");
    expect(checkedOf(cardFor(view, "Office manager"))).toBe("true");
    expect(checkedOf(cardFor(view, "Dana Whitfield"))).toBe("true");
  });
});

/* -------------------------------------------------- opening and shutting a branch */

describe("opening and shutting a branch", () => {
  it("shuts a branch from its toggle and reports the new count", async () => {
    const view = open();
    press(view, "Applications");
    await settle();
    expect(expandedOf(cardFor(view, "Applications"))).toBe("false");
    expect(drawn(view)).toContain("6 toggles, 5 open, 1 shut");
    expect(cardsIn(root(view)).some((card) => cardIdOf(card) === "alan")).toBe(false);
  });

  it("opens it again from the same button", async () => {
    const view = open();
    press(view, "Applications");
    await settle();
    press(view, "Applications");
    await settle();
    expect(expandedOf(cardFor(view, "Applications"))).toBe("true");
    expect(cardsIn(root(view)).some((card) => cardIdOf(card) === "margaret")).toBe(true);
  });

  it("names the toggle in English and turns the arrow with the branch", async () => {
    const view = open();
    expect(toggleNameOf(cardFor(view, "Design"))).toBe("Collapse Design");
    const arrow = cardFor(view, "Design").querySelector("button span");
    expect(classOf(arrow)).toContain("rotate-90");
    press(view, "Design");
    await settle();
    expect(toggleNameOf(cardFor(view, "Design"))).toBe("Expand Design");
    expect(classOf(cardFor(view, "Design").querySelector("button span"))).not.toContain(
      "rotate-90",
    );
  });

  it("toggles a branch without choosing the card it belongs to", async () => {
    const view = open();
    choose(view, "selectionMode", "multiple");
    press(view, "Engineering");
    await settle();
    expect(cardsIn(root(view)).every((card) => selectedOf(card) !== "true")).toBe(true);
    expect(chosen(view)).toContain("nothing is chosen yet");
  });

  it("leaves no pointer way in at all when the page says branches do not shut", () => {
    const view = open();
    flip(view, "collapsible");
    expect(togglesIn(root(view)).length).toBe(0);
    expect(badgesInCount(view)).toBe(0);
    const branches = cardsIn(root(view)).filter((card) => expandedOf(card) !== null);
    expect(branches.length).toBe(6);
    expect(branches.every((card) => card.querySelector(SELECTORS.toggle) === null)).toBe(true);
    expect(caption(view)).toContain("no pointer way");
    expect(hint(view)).toContain("never be shut by hand");
  });

  it("keeps the open list of a branch the reader cannot reach", async () => {
    const view = open();
    flip(view, "collapsible");
    choose(view, "startExpanded", "roots");
    await settle();
    expect(cardsIn(root(view)).length).toBe(4);
    expect(expandedOf(cardFor(view, "Dana Whitfield"))).toBe("true");
  });

  it("holds the reader's shut branch across a change that is not about the org", async () => {
    const view = open();
    press(view, "Design");
    await settle();
    choose(view, "selectionMode", "multiple");
    await settle();
    expect(cardsIn(root(view)).some((card) => cardIdOf(card) === "dieter")).toBe(false);
  });

  it("hands the open list back when the org itself changes", async () => {
    const view = open();
    press(view, "Design");
    await settle();
    choose(view, "dataset", "deep");
    await settle();
    choose(view, "dataset", "full");
    await settle();
    expect(cardsIn(root(view)).some((card) => cardIdOf(card) === "dieter")).toBe(true);
    expect(drawn(view)).toContain("6 open, 0 shut");
  });
});

/* -------------------------------------------------- the card the page refuses */

describe("the card the page refuses", () => {
  it("keeps its drawing and its toggle and refuses everything else", async () => {
    const view = open();
    flip(view, "disabledBranch");
    const card = cardFor(view, "Design");
    expect(disabledOf(card)).toBe("true");
    expect(tabIndexOf(card)).toBe(-1);
    expect(classOf(card)).toContain("cursor-not-allowed");
    expect(card.querySelector(SELECTORS.toggle) === null).toBe(false);
    expect(caption(view)).toContain("“Design”");
  });

  it("refuses the card click, the toggle and Enter alike", async () => {
    const view = open();
    flip(view, "disabledBranch");
    choose(view, "selectionMode", "multiple");
    clickCard(view, "Design");
    pressKey(view, "Design", "Enter");
    const before = cardCount(view);
    press(view, "Design");
    await settle();
    expect(cardsIn(root(view)).every((card) => selectedOf(card) !== "true")).toBe(true);
    expect(cardCount(view)).toBe(before);
  });

  it("steps over it when Tab walks the chart", () => {
    const view = open();
    flip(view, "disabledBranch");
    const stops = cardsIn(root(view)).filter((card) => tabIndexOf(card) === 0);
    expect(stops.some((card) => cardLabelOf(card) === "Design")).toBe(false);
    expect(stops.length).toBe(12);
    expect(keys(view)).toContain("“Design” is stepped over");
  });

  it("says so in the report beside the chart", () => {
    const view = open();
    flip(view, "disabledBranch");
    expect(drawn(view)).toContain("“Design” is unreachable");
  });
});

/* -------------------------------------------------- what the controls say back */

describe("what the controls say back", () => {
  it("keeps source citations out of every reader-facing sentence", () => {
    const view = open();
    const sentences = [caption(view), hint(view), drawn(view), chosen(view), keys(view)];
    choose(view, "selectionMode", "checkbox");
    sentences.push(caption(view), hint(view), drawn(view), chosen(view), keys(view));
    choose(view, "dataset", "none");
    sentences.push(caption(view), hint(view), drawn(view), chosen(view), keys(view));
    for (const sentence of sentences) {
      expect(hasCitation(sentence), sentence).toBe(false);
    }
  });

  it("tells the reader the truth about the keys it has", () => {
    const view = open();
    expect(keys(view)).toContain("13 cards drawn");
    expect(keys(view)).toContain("all 13 of them tab stops");
    expect(keys(view)).toContain("Enter and Space are the only keys");
  });

  it("says what choosing being off actually means", () => {
    const view = open();
    expect(hint(view)).toContain("Nothing is selectable here");
    choose(view, "selectionMode", "single");
    expect(hint(view)).toContain("Clicking the same card twice keeps it chosen");
    choose(view, "selectionMode", "checkbox");
    expect(hint(view)).toContain("writes its own id and every descendant");
  });

  it("warns about a chart that has nothing to draw", () => {
    const view = open();
    choose(view, "dataset", "none");
    expect(hint(view)).toContain("has no word of its own");
  });

  it("explains a chart of cards that are all leaves", () => {
    const view = open();
    choose(view, "dataset", "single");
    expect(hint(view)).toContain("no toggle anywhere");
  });

  it("speaks for the custom card while the reader is looking at one", () => {
    const view = open();
    flip(view, "customContent");
    expect(hint(view)).toContain("The page draws the icon");
    expect(drawn(view)).toContain("13 cards drawn");
  });

  it("puts the classes the reader types on the scrolling container", () => {
    const view = open();
    type(view, "className", "max-h-96");
    expect(classOf(containerOf(root(view)))).toContain("overflow-x-auto");
    expect(classOf(containerOf(root(view)))).toContain("max-h-96");
  });

  it("names the chart only while the box holds a name", () => {
    const view = open();
    expect(containerOf(root(view))?.getAttribute("aria-label")).toBe("Company");
    type(view, "ariaLabel", "");
    expect(containerOf(root(view))?.getAttribute("aria-label")).toBe(null);
    type(view, "ariaLabel", "Hospital staff");
    expect(containerOf(root(view))?.getAttribute("aria-label")).toBe("Hospital staff");
  });

  it("shows every control that is on stage, under the name it was given", () => {
    const view = open();
    const text = view.container.textContent ?? "";
    for (const item of orgChartConfig.fields) {
      if (!onStage(view, item.id)) continue;
      expect(text, item.id).toContain(item.label);
      expect(hasCitation(item.label), item.id).toBe(false);
    }
  });
});
