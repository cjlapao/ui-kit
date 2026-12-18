import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { TreePlayground } from "./TreePlayground";
import type { PlaygroundField } from "../../shared/playground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { treeConfig } from "./treePlayground";
import {
  CAPTION_ATTR,
  KEYBOARD_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECT_REPORT,
  SELECTORS,
  STAGE_CLASS,
  TREE_REPORT,
  boxesIn,
  chevronsIn,
  checkedOf,
  containerOf,
  countsOf,
  disabledOf,
  drawnShapeOf,
  emptyWordsOf,
  expandedOf,
  groupsIn,
  idsOfKind,
  keptIdsOf,
  levelOf,
  padLeftOf,
  rowIdOf,
  rowLabelOf,
  rowsIn,
  selectedOf,
  tabIndexOf,
} from "./treeFixture";

/* ------------------------------------------------------------------------- *
 * The preview, driven the way a reader drives it: the controls are clicked, a
 * chevron is pressed, a row is clicked and an arrow key is pressed, and the three
 * hidden spans beside the tree are read back. Every claim below is something the
 * rendered tree itself says — the reports are the stage's words about its own DOM,
 * never the fixture's.
 * ------------------------------------------------------------------------- */

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

/** One playground, with every control group unfolded. */
const open = (): ReturnType<typeof render> => {
  const view = render(<TreePlayground />);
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
  if (!node) throw new Error("no rendered tree");
  return node;
};

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const drawn = (view: ReturnType<typeof render>): string => report(view, TREE_REPORT);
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
  const found = treeConfig.fields.find((each) => each.id === id);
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

/* ------------------------------------------------------ reading the rendered tree */

const shape = (view: ReturnType<typeof render>): string[] => drawnShapeOf(root(view));
const rowCount = (view: ReturnType<typeof render>): number => rowsIn(root(view)).length;

/** The row for a label, so a test can name the row it clicked. */
const rowFor = (view: ReturnType<typeof render>, label: string): HTMLElement => {
  const found = rowsIn(root(view)).find((row) => rowLabelOf(row) === label);
  if (!found) throw new Error(`no row labelled ${label} — drew ${shape(view).join(", ")}`);
  return found;
};

/** Press the pointer-only chevron of a branch row. */
const press = (view: ReturnType<typeof render>, label: string): void => {
  const row = rowFor(view, label);
  const button = row.querySelector<HTMLElement>(SELECTORS.chevron);
  if (!button) throw new Error(`${label} has no chevron`);
  fireEvent.click(button);
};

const clickRow = (view: ReturnType<typeof render>, label: string): void => {
  fireEvent.click(rowFor(view, label));
};

const pressKey = (view: ReturnType<typeof render>, label: string, key: string): void => {
  fireEvent.keyDown(rowFor(view, label), { key });
};

const focused = (): string =>
  (document.activeElement as HTMLElement | null)?.dataset?.treeId ?? "";

/** Every open-all state at once: rows, groups and chevrons all have something to say. */
const everywhere = (view: ReturnType<typeof render>): void => {
  choose(view, "startExpanded", "all");
};

/* ------------------------------------------------- the rows as they arrive */

describe("the rows as they arrive", () => {
  it("draws the roots and nothing below a shut branch", () => {
    const view = open();
    expect(shape(view)).toEqual(["Content@1", "Assets@1", "Settings@1", "README.md@1"]);
    expect(groupsIn(root(view)).length).toBe(0);
    expect(chevronsIn(root(view)).length).toBe(3);
  });

  it("does not hide the files under a shut branch, it never renders them", () => {
    const view = open();
    const words = containerOf(root(view))?.textContent ?? "";
    for (const missing of ["Home.mdx", "logo.svg", "theme.json"]) {
      expect(words, missing).not.toContain(missing);
    }
    expect(rowsIn(root(view)).some((row) => rowIdOf(row) === "home")).toBe(false);
  });

  it("publishes where each row sits, counted over the rows it drew", () => {
    const view = open();
    everywhere(view);
    const rows = rowsIn(root(view));
    const content = rows.find((row) => rowIdOf(row) === "pages");
    expect(content?.getAttribute("aria-setsize")).toBe("2");
    expect(content?.getAttribute("aria-posinset")).toBe("1");
    expect(rows.map(levelOf)).toEqual([
      1, 2, 3, 3, 2, 3, 3, 1, 2, 3, 3, 2, 3, 1, 2, 2, 1,
    ]);
  });

  it("gives a file row no aria-expanded at all, and a branch one of true or false", () => {
    const view = open();
    expect(expandedOf(rowFor(view, "README.md"))).toBe(null);
    expect(expandedOf(rowFor(view, "Content"))).toBe("false");
    expect(rowFor(view, "README.md").querySelector(SELECTORS.chevron)).toBe(null);
  });

  it("keeps exactly one row reachable by Tab and names the region", () => {
    const view = open();
    const stops = rowsIn(root(view)).filter((row) => tabIndexOf(row) === 0);
    expect(stops.map(rowLabelOf)).toEqual(["Content"]);
    expect(rowsIn(root(view)).every((row) => tabIndexOf(row) === 0 || tabIndexOf(row) === -1)).toBe(
      true,
    );
    expect(containerOf(root(view))?.getAttribute("aria-label")).toBe("Site export");
    // The rows carry the roving tabindex; the region itself is not a tab stop.
    expect(containerOf(root(view))?.getAttribute("tabindex")).toBe("-1");
    expect(rowFor(view, "Content").getAttribute("aria-label")).toBe("Content");
  });

  it("indents a level by inline pixels, not by a class", () => {
    const view = open();
    everywhere(view);
    expect(padLeftOf(rowFor(view, "Content"))).toBe("8px");
    expect(padLeftOf(rowFor(view, "Pages"))).toBe("28px");
    expect(padLeftOf(rowFor(view, "Home.mdx"))).toBe("48px");
  });

  it("tightens the rows and the indent together", () => {
    const view = open();
    everywhere(view);
    expect(classOf(rowFor(view, "Content"))).toContain("h-9");
    choose(view, "size", "sm");
    expect(classOf(rowFor(view, "Content"))).toContain("h-8");
    expect(padLeftOf(rowFor(view, "Content"))).toBe("4px");
    expect(padLeftOf(rowFor(view, "Pages"))).toBe("20px");
  });

  it("hands the icon over as decoration, which a screen reader never hears", () => {
    const view = open();
    expect(rowFor(view, "README.md").querySelector("svg") === null).toBe(false);
    flip(view, "showIcons");
    expect(rowFor(view, "README.md").querySelector("svg") === null).toBe(true);
    expect(rowFor(view, "README.md").getAttribute("aria-label")).toBe("README.md");
    expect(rowCount(view)).toBe(4);
  });
});

/* ------------------------------------------------------ opening and shutting */

describe("opening and shutting", () => {
  it("opens a branch at the chevron and turns the glyph a quarter", () => {
    const view = open();
    expect(rowFor(view, "Content").querySelector('span[class*="rotate-90"]') === null).toBe(true);
    press(view, "Content");
    expect(expandedOf(rowFor(view, "Content"))).toBe("true");
    expect(rowFor(view, "Content").querySelector('span[class*="rotate-90"]') === null).toBe(false);
    expect(shape(view)).toEqual([
      "Content@1",
      "Pages@2",
      "Blog@2",
      "Assets@1",
      "Settings@1",
      "README.md@1",
    ]);
    expect(groupsIn(root(view)).length).toBe(1);
  });

  it("shuts it again at the same place", () => {
    const view = open();
    press(view, "Content");
    press(view, "Content");
    expect(expandedOf(rowFor(view, "Content"))).toBe("false");
    expect(rowCount(view)).toBe(4);
    expect(groupsIn(root(view)).length).toBe(0);
  });

  it("does not open anything at the row itself while choosing is off", () => {
    const view = open();
    clickRow(view, "Content");
    expect(expandedOf(rowFor(view, "Content"))).toBe("false");
    expect(rowCount(view)).toBe(4);
  });

  it("opens at ArrowRight and only then walks into the child", async () => {
    const view = open();
    await settle();
    pressKey(view, "Content", "ArrowRight");
    expect(expandedOf(rowFor(view, "Content"))).toBe("true");
    expect(focused()).not.toBe("pages");
    pressKey(view, "Content", "ArrowRight");
    await settle();
    expect(focused()).toBe("pages");
  });

  it("shuts at ArrowLeft, and climbs to the parent when there is nothing to shut", async () => {
    const view = open();
    everywhere(view);
    await settle();
    pressKey(view, "Home.mdx", "ArrowLeft");
    await settle();
    expect(focused()).toBe("pages");
    pressKey(view, "Pages", "ArrowLeft");
    expect(expandedOf(rowFor(view, "Pages"))).toBe("false");
    expect(rowsIn(root(view)).some((row) => rowIdOf(row) === "home")).toBe(false);
  });

  it("does nothing at ArrowLeft on a row with no parent", async () => {
    const view = open();
    await settle();
    pressKey(view, "README.md", "ArrowLeft");
    expect(focused()).not.toBe("readme");
    expect(rowCount(view)).toBe(4);
  });

  it("walks the drawn rows and clamps at both ends", async () => {
    const view = open();
    await settle();
    pressKey(view, "Content", "ArrowDown");
    await settle();
    expect(focused()).toBe("assets");
    pressKey(view, "Assets", "ArrowDown");
    await settle();
    expect(focused()).toBe("settings");
    pressKey(view, "README.md", "ArrowDown");
    await settle();
    expect(focused()).toBe("readme");
    pressKey(view, "README.md", "ArrowUp");
    await settle();
    expect(focused()).toBe("settings");
  });

  it("jumps to the ends at Home and End", async () => {
    const view = open();
    everywhere(view);
    await settle();
    pressKey(view, "Content", "End");
    await settle();
    expect(focused()).toBe("readme");
    pressKey(view, "README.md", "Home");
    await settle();
    expect(focused()).toBe("content");
  });

  it("wraps the children of an open branch in a group", () => {
    const view = open();
    everywhere(view);
    const groups = groupsIn(root(view));
    expect(groups.length).toBe(7);
    expect(groups.every((group) => group.getAttribute("role") === "group")).toBe(true);
  });
});

/* ------------------------------------------------------------------ choosing */

describe("choosing rows", () => {
  it("chooses nothing at all while the mode says none", () => {
    const view = open();
    everywhere(view);
    clickRow(view, "Home.mdx");
    expect(selectedOf(rowFor(view, "Home.mdx"))).toBe(null);
    expect(checkedOf(rowFor(view, "Home.mdx"))).toBe(null);
    expect(chosen(view)).toBe("choosing is off, so no row carries aria-selected or aria-checked");
  });

  it("replaces in single mode and never clears", async () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "single");
    clickRow(view, "Home.mdx");
    expect(selectedOf(rowFor(view, "Home.mdx"))).toBe("true");
    clickRow(view, "Pricing.mdx");
    expect(selectedOf(rowFor(view, "Home.mdx"))).toBe("false");
    expect(selectedOf(rowFor(view, "Pricing.mdx"))).toBe("true");
    clickRow(view, "Pricing.mdx");
    await settle();
    expect(selectedOf(rowFor(view, "Pricing.mdx"))).toBe("true");
    expect(chosen(view)).toBe("“Pricing.mdx” reads as chosen");
  });

  it("adds and removes in multiple mode", async () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "multiple");
    clickRow(view, "Home.mdx");
    clickRow(view, "Pricing.mdx");
    await settle();
    expect(chosen(view)).toBe("“Home.mdx”, “Pricing.mdx” read as chosen");
    clickRow(view, "Home.mdx");
    await settle();
    expect(selectedOf(rowFor(view, "Home.mdx"))).toBe("false");
    expect(selectedOf(rowFor(view, "Pricing.mdx"))).toBe("true");
  });

  it("publishes aria-checked instead of aria-selected in checkbox mode", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "checkbox");
    expect(boxesIn(root(view)).length).toBe(rowCount(view));
    expect(checkedOf(rowFor(view, "Home.mdx"))).toBe("false");
    expect(selectedOf(rowFor(view, "Home.mdx"))).toBe(null);
    clickRow(view, "Home.mdx");
    expect(checkedOf(rowFor(view, "Home.mdx"))).toBe("true");
    expect(checkedOf(rowFor(view, "Home.mdx"))).toBe("true");
  });

  it("fills a branch from its files, mixed on the way and true at the end", async () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "checkbox");
    clickRow(view, "Home.mdx");
    expect(checkedOf(rowFor(view, "Pages"))).toBe("mixed");
    await settle();
    expect(chosen(view)).toBe(
      "“Home.mdx” reads as chosen; “Content”, “Pages” as partly chosen",
    );
    clickRow(view, "Pricing.mdx");
    expect(checkedOf(rowFor(view, "Pages"))).toBe("true");
    await settle();
    expect(chosen(view)).toContain("“Pages”");
    expect(checkedOf(rowFor(view, "Content"))).toBe("mixed");
  });

  it("does not push a hand-chosen branch down onto its files", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "checkbox");
    clickRow(view, "Pages");
    expect(checkedOf(rowFor(view, "Pages"))).toBe("true");
    expect(checkedOf(rowFor(view, "Home.mdx"))).toBe("false");
    expect(checkedOf(rowFor(view, "Pricing.mdx"))).toBe("false");
  });

  it("chooses at Enter and Space on the focused row, and at nothing in none", () => {
    const view = open();
    everywhere(view);
    pressKey(view, "Home.mdx", "Enter");
    expect(chosen(view)).toBe("choosing is off, so no row carries aria-selected or aria-checked");
    choose(view, "selectionMode", "multiple");
    pressKey(view, "Home.mdx", "Enter");
    expect(selectedOf(rowFor(view, "Home.mdx"))).toBe("true");
    pressKey(view, "Pricing.mdx", " ");
    expect(selectedOf(rowFor(view, "Pricing.mdx"))).toBe("true");
  });

  it("tints a chosen row and takes its hover fill away with it", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "single");
    const before = classOf(rowFor(view, "Home.mdx"));
    // An unchosen row already warms to the tone it will be chosen in.
    expect(before).toContain("hover:bg-blue-100/70");
    expect(before).toContain("dark:hover:bg-blue-500/15");
    clickRow(view, "Home.mdx");
    const after = classOf(rowFor(view, "Home.mdx"));
    expect(after).toContain("bg-blue-50/80");
    expect(after).not.toContain("hover:bg-blue-100/70");
  });

  it("fills the chosen row solid when the reader moves the wear", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "single");
    choose(view, "variant", "solid");
    clickRow(view, "Home.mdx");
    const chosenRow = classOf(rowFor(view, "Home.mdx"));
    // The glyph-fill recipe: the tone as the bar, the inversion as the ink.
    expect(chosenRow).toContain("bg-blue-700");
    expect(chosenRow).toContain("text-white");
    expect(chosenRow).toContain("dark:bg-blue-400");
    expect(chosenRow).toContain("dark:text-blue-950");
    // An unchosen row only previews the fill under the pointer.
    expect(classOf(rowFor(view, "Pricing.mdx"))).toContain("hover:bg-blue-500/25");
  });

  it("chooses the files the page seeded, and starts the tab stop on one of them", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "multiple");
    choose(view, "startSelected", "one");
    expect(selectedOf(rowFor(view, "Home.mdx"))).toBe("true");
    expect(rowsIn(root(view)).filter((row) => tabIndexOf(row) === 0).map(rowLabelOf)).toEqual([
      "Home.mdx",
    ]);
  });

  it("derives a whole branch from the files it was seeded with", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "checkbox");
    choose(view, "startSelected", "branch");
    for (const label of ["Home.mdx", "Pricing.mdx", "Release notes.mdx", "Interview.mdx"]) {
      expect(checkedOf(rowFor(view, label)), label).toBe("true");
    }
    for (const label of ["Pages", "Blog", "Content"]) {
      expect(checkedOf(rowFor(view, label)), label).toBe("true");
    }
    expect(checkedOf(rowFor(view, "logo.svg"))).toBe("false");
  });

  it("dyes the chosen row with the tone the reader picked", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "single");
    choose(view, "tone", "emerald");
    clickRow(view, "Home.mdx");
    expect(classOf(rowFor(view, "Home.mdx"))).toContain("bg-emerald-50/80");
  });
});

/* ----------------------------------------------------------------- the filter */

describe("the filter", () => {
  it("keeps the matches and the ancestors that lead to them", () => {
    const view = open();
    type(view, "filter", "mdx");
    expect(shape(view)).toEqual([
      "Content@1",
      "Pages@2",
      "Home.mdx@3",
      "Pricing.mdx@3",
      "Blog@2",
      "Release notes.mdx@3",
      "Interview.mdx@3",
    ]);
    const kept = keptIdsOf("full", "mdx");
    expect(rowsIn(root(view)).map(rowIdOf).sort()).toEqual([...(kept ?? [])].sort());
    expect(emptyWordsOf(root(view))).toBe("");
  });

  it("does not search the icon or the id, only the label", () => {
    const view = open();
    // "Library", "Script" and "Code" are icon names in the data and appear nowhere in a label.
    for (const needle of ["library", "script", "code"]) {
      type(view, "filter", needle);
      expect(rowCount(view), needle).toBe(0);
    }
    type(view, "filter", "home");
    expect(shape(view)).toEqual(["Content@1", "Pages@2", "Home.mdx@3"]);
  });

  it("is case-insensitive", () => {
    const view = open();
    type(view, "filter", "MDX");
    expect(rowCount(view)).toBe(7);
  });

  it("draws a branch kept by its own name as a plain row", () => {
    const view = open();
    type(view, "filter", "mdx");
    expect(rowsIn(root(view)).every((row) => expandedOf(row) !== "false")).toBe(true);
    type(view, "filter", "assets");
    expect(shape(view)).toEqual(["Assets@1"]);
    const row = rowFor(view, "Assets");
    expect(expandedOf(row)).toBe(null);
    expect(row.querySelector(SELECTORS.chevron) === null).toBe(true);
    expect(caption(view)).toContain("drawn as a plain row");
    expect(hint(view)).toContain("no chevron, no children");
  });

  it("re-numbers the rows it kept", () => {
    const view = open();
    type(view, "filter", "mdx");
    const blog = rowsIn(root(view)).find((row) => rowIdOf(row) === "blog");
    expect(blog?.getAttribute("aria-setsize")).toBe("2");
    expect(blog?.getAttribute("aria-posinset")).toBe("2");
  });

  it("leaves the reader's own folds alone", () => {
    const view = open();
    press(view, "Settings");
    type(view, "filter", "mdx");
    type(view, "filter", "");
    expect(expandedOf(rowFor(view, "Settings"))).toBe("true");
    expect(expandedOf(rowFor(view, "Content"))).toBe("false");
  });

  it("falls through to the empty branch when nothing matches", () => {
    const view = open();
    type(view, "filter", "zzz");
    expect(rowCount(view)).toBe(0);
    expect(onStage(view, "emptyMessage")).toBe(true);
    type(view, "emptyMessage", "No label holds that");
    expect(emptyWordsOf(root(view))).toBe("No label holds that");
    expect(containerOf(root(view))?.getAttribute("aria-live") ?? null).toBe(null);
    expect(drawn(view)).toContain("the region says “No label holds that”");
  });

  it("says nothing at all for an empty result with no message", () => {
    const view = open();
    type(view, "filter", "zzz");
    expect(emptyWordsOf(root(view))).toBe("");
    expect(drawn(view)).toContain("“nothing at all”");
    expect(caption(view)).toContain("no word from the kit");
  });
});

/* --------------------------------------------------- the empty tree, several ways */

describe("the empty tree, several ways", () => {
  it("renders a named region with nothing in it when the list is empty", () => {
    const view = open();
    choose(view, "dataset", "none");
    expect(rowCount(view)).toBe(0);
    expect(containerOf(root(view))?.getAttribute("role")).toBe("tree");
    expect(emptyWordsOf(root(view))).toBe("");
    expect(drawn(view)).toContain("no row is drawn");
    expect(keys(view)).toBe("there is no row for the arrows to walk");
    expect(hint(view)).toContain("the empty line is whatever the page writes");
  });

  it("says the page's word when the page wrote one", () => {
    const view = open();
    choose(view, "dataset", "none");
    type(view, "emptyMessage", "Nothing exported yet");
    expect(emptyWordsOf(root(view))).toBe("Nothing exported yet");
    expect(caption(view)).toContain("Nothing exported yet");
    expect(classOf(containerOf(root(view))?.firstElementChild ?? null)).toContain("text-sm");
  });

  it("shrugs at a key event with no rows to walk", () => {
    const view = open();
    choose(view, "dataset", "none");
    const container = containerOf(root(view));
    if (!container) throw new Error("no tree region");
    fireEvent.keyDown(container, { key: "ArrowDown" });
    expect(rowCount(view)).toBe(0);
  });

  it("offers no chevron anywhere when nothing has children", () => {
    const view = open();
    choose(view, "dataset", "wide");
    expect(rowCount(view)).toBe(9);
    expect(chevronsIn(root(view)).length).toBe(0);
    expect(groupsIn(root(view)).length).toBe(0);
    expect(rowsIn(root(view)).every((row) => expandedOf(row) === null)).toBe(true);
    expect(hint(view)).toContain("no chevron to click");
  });

  it("shows one shut root when the page hands over one branch", () => {
    const view = open();
    choose(view, "dataset", "single");
    expect(shape(view)).toEqual(["Content@1"]);
    expect(countsOf("single").rows).toBe(7);
    press(view, "Content");
    expect(rowCount(view)).toBe(3);
  });
});

/* ------------------------------------------- what the refused row refuses to do */

describe("the row the page refuses", () => {
  const refuse = (): ReturnType<typeof render> => {
    const view = open();
    flip(view, "disabledBranch");
    return view;
  };

  it("marks it disabled and fades it, and nothing else changes", () => {
    const view = refuse();
    everywhere(view);
    const row = rowFor(view, "Assets");
    expect(disabledOf(row)).toBe("true");
    expect(classOf(row)).toContain("cursor-not-allowed");
    expect(classOf(row)).toContain("opacity-50");
    expect(chevronsIn(root(view)).length).toBe(7);
  });

  it("keeps its chevron and still swallows the click", () => {
    const view = refuse();
    choose(view, "selectionMode", "multiple");
    clickRow(view, "Assets");
    // The row still publishes the state — as plainly not chosen.
    expect(selectedOf(rowFor(view, "Assets"))).toBe("false");
    expect(checkedOf(rowFor(view, "Assets"))).toBe(null);
    expect(disabledOf(rowFor(view, "Assets"))).toBe("true");
  });

  it("steps over it with the arrow keys", async () => {
    const view = refuse();
    await settle();
    pressKey(view, "Content", "ArrowDown");
    await settle();
    expect(focused()).toBe("settings");
    expect(keys(view)).toContain("“Assets” is stepped over");
    expect(drawn(view)).toContain("“Assets” is unreachable");
  });

  it("cannot be chosen with Enter either", () => {
    const view = refuse();
    everywhere(view);
    choose(view, "selectionMode", "single");
    pressKey(view, "Assets", "Enter");
    expect(chosen(view)).toBe("choosing is on (single) and nothing is chosen yet");
  });

  it("says in the hint what the reader cannot do there", () => {
    const view = refuse();
    expect(hint(view)).toContain("the arrow keys step over it");
  });
});

/* ------------------------------------------ what the stage says about itself */

describe("what the stage says about itself", () => {
  it("counts the rows, groups and chevrons it drew", () => {
    const view = open();
    expect(drawn(view)).toBe("4 rows drawn; 0 groups; 3 chevrons, 0 open, 3 shut; deepest level 1");
  });

  it("counts a fully open tree down to its deepest level", () => {
    const view = open();
    everywhere(view);
    expect(drawn(view)).toBe(
      "17 rows drawn; 7 groups; 7 chevrons, 7 open, 0 shut; deepest level 3",
    );
    expect(caption(view)).toContain("every branch already open, down to level 3");
  });

  it("counts the boxes it publishes once checkboxes arrive", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "checkbox");
    expect(drawn(view)).toContain("17 boxes published on the rows");
  });

  it("names the one row the arrows can land on", () => {
    const view = open();
    expect(keys(view)).toBe("4 rows in the arrow order, and one tab stop (“Content”)");
  });

  it("tells the reader when choosing is on and nothing is chosen", () => {
    const view = open();
    choose(view, "selectionMode", "multiple");
    expect(chosen(view)).toBe("choosing is on (multiple) and nothing is chosen yet");
  });

  it("says in the caption how many rows are still shut", () => {
    const view = open();
    expect(caption(view)).toContain("3 of them are shut");
    expect(caption(view)).toContain("10 files below stay unrendered");
  });

  it("explains the pointer-only chevron only when every branch is already open", () => {
    const view = open();
    expect(hint(view)).toContain("Nothing is selectable here");
    choose(view, "selectionMode", "multiple");
    expect(hint(view)).toContain("Tab lands on exactly one row");
    everywhere(view);
    expect(hint(view)).toContain("the chevron is the only pointer way to shut one");
  });

  it("keeps source citations out of every reader-facing string the stage writes", () => {
    const view = open();
    expect(hasCitation(hint(view))).toBe(false);
    expect(hasCitation(caption(view))).toBe(false);
    for (const item of treeConfig.fields) {
      expect(hasCitation(item.label), item.id).toBe(false);
    }
    for (const group of treeConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("never takes the open list or the selection away from the tree", () => {
    const view = open();
    everywhere(view);
    choose(view, "selectionMode", "checkbox");
    const rows = rowsIn(root(view));
    expect(rows.some((row) => row.hasAttribute("aria-selected"))).toBe(false);
    press(view, "Pages");
    expect(expandedOf(rowFor(view, "Pages"))).toBe("false");
  });
});

/* ----------------------------------------- the controls and the tree they drive */

describe("the controls and the tree they drive", () => {
  it("hides a seed for a choice that cannot exist", () => {
    const view = open();
    expect(onStage(view, "startSelected")).toBe(false);
    choose(view, "selectionMode", "multiple");
    expect(onStage(view, "startSelected")).toBe(true);
  });

  it("hides the words for an empty tree while a tree is drawn", () => {
    const view = open();
    expect(onStage(view, "emptyMessage")).toBe(false);
    choose(view, "dataset", "none");
    expect(onStage(view, "emptyMessage")).toBe(true);
  });

  it("hides the branch controls for a list with no branches in it", () => {
    const view = open();
    choose(view, "dataset", "wide");
    expect(onStage(view, "startExpanded")).toBe(false);
    expect(onStage(view, "disabledBranch")).toBe(false);
  });

  it("renames the region at the box, and unnamed when the box is emptied", () => {
    const view = open();
    type(view, "ariaLabel", "Release outline");
    expect(containerOf(root(view))?.getAttribute("aria-label")).toBe("Release outline");
    type(view, "ariaLabel", "");
    expect(containerOf(root(view))?.getAttribute("aria-label") ?? null).toBe(null);
  });

  it("puts the reader's classes on the box that holds the tree", () => {
    const view = open();
    type(view, "className", "max-w-xs");
    expect(classOf(containerOf(root(view)))).toContain("max-w-xs");
  });

  it("hands the same list to the tree the snippet printed", () => {
    const view = open();
    choose(view, "dataset", "deep");
    expect(shape(view)).toEqual(["Archive@1"]);
    press(view, "Archive");
    press(view, "2025");
    expect(shape(view)).toEqual(["Archive@1", "2025@2", "Q1@3"]);
    expect(idsOfKind("deep", "branches").length).toBe(5);
  });

  it("starts open and chosen where the reader says so", () => {
    const view = open();
    choose(view, "startExpanded", "roots");
    expect(shape(view).filter((entry) => entry.endsWith("@2")).length).toBe(6);
    expect(expandedOf(rowFor(view, "Content"))).toBe("true");
    expect(expandedOf(rowFor(view, "Pages"))).toBe("false");
  });
});
