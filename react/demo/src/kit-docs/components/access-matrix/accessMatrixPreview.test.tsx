import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { TRUE_COLORS } from "@cjlapao/ui-kit";
import { AccessMatrixPlayground } from "./AccessMatrixPlayground";
import type { PlaygroundField } from "../../shared/playground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { accessMatrixConfig } from "./accessMatrixPlayground";
import {
  ACTION_LABELS,
  CELLS_REPORT,
  COPY,
  FOLD_REPORT,
  GRID_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_CLASS,
  ROLE_PLAN,
  countsOf,
  dataRowsOf,
  datasetOf,
  emptyLineOf,
  foldCountOf,
  foldIsOpen,
  foldNameOf,
  groupRowsOf,
  headerLabelsOf,
  permissionsOf,
  showMoreLabel,
} from "./accessMatrixFixture";

/* ------------------------------------------------------------------------- *
 * The preview, driven the way a reader drives it: the controls are clicked, a
 * group row is clicked, the button under the card is pressed, and the three
 * hidden spans beside the grid are read back. Every claim below is something
 * the rendered grid itself says — the reports are the stage's words about its
 * own DOM, never the fixture's.
 * ------------------------------------------------------------------------- */

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

/** One playground, with every control group unfolded. */
const open = (): ReturnType<typeof render> => {
  const view = render(<AccessMatrixPlayground />);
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
  if (!node) throw new Error("no rendered matrix");
  return node;
};

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const grid = (view: ReturnType<typeof render>): string => report(view, GRID_REPORT);
const cells = (view: ReturnType<typeof render>): string => report(view, CELLS_REPORT);
const folds = (view: ReturnType<typeof render>): string => report(view, FOLD_REPORT);

const caption = (view: ReturnType<typeof render>): string =>
  stage(view).querySelector<HTMLElement>(`[data-stage-caption]`)?.textContent ?? "";

/** The controls column's trailing sentence. */
const hint = (view: ReturnType<typeof render>): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const classOf = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

const field = (id: string): PlaygroundField => {
  const found = accessMatrixConfig.fields.find((each) => each.id === id);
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

/* ---------------------------------------------------- the grid, as it arrives */

const bands = (view: ReturnType<typeof render>): HTMLElement[] => groupRowsOf(root(view));
const bodies = (view: ReturnType<typeof render>): HTMLElement[] => dataRowsOf(root(view));

/** The fold for a role, so a test can name the row it clicked. */
const foldFor = (view: ReturnType<typeof render>, role: string): HTMLElement => {
  const found = bands(view).find((row) => foldNameOf(row) === role);
  if (!found) throw new Error(`no fold for ${role}`);
  return found;
};

const pressButton = (view: ReturnType<typeof render>): void => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.moreButton);
  if (!node) throw new Error("no button under the card");
  fireEvent.click(node);
};

/** Granted cells among the rows the limit lets through, counted from the plan. */
const grantedAboveTheLimit = (limit: number): number => {
  const visible = new Set<string>();
  for (const plan of ROLE_PLAN.slice(0, limit)) {
    for (const entry of plan.resources) visible.add(`${plan.role}::${entry.resource}`);
  }
  return permissionsOf("all").filter(
    (row) => visible.has(`${row.group}::${row.resource}`) && row.enabled,
  ).length;
};

/* ------------------------------------------------ the grid the reader is handed */

describe("the grid the reader is handed", () => {
  it("puts the resource column first and one centred column per action", () => {
    const view = open();
    expect(headerLabelsOf(root(view))).toEqual([COPY.resourceColumn, ...ACTION_LABELS]);
  });

  it("draws five folds and the twelve rows they hold, not seven roles' worth", () => {
    const view = open();
    expect(bands(view).map(foldNameOf)).toEqual(["Owner", "Admin", "Editor", "Commenter", "Viewer"]);
    expect(bodies(view).length).toBe(12);
  });

  it("opens every fold before the reader touches anything", () => {
    const view = open();
    expect(bands(view).every(foldIsOpen)).toBe(true);
    expect(folds(view)).toBe("5 folds and every one of them is open");
  });

  it("pins the resource column to the left edge of the body", () => {
    const view = open();
    const leading = bodies(view)[0].querySelector("td");
    expect(classOf(leading)).toContain("sticky");
    expect(classOf(leading)).toContain("left-0");
  });

  it("names the button under the card in its own words", () => {
    const view = open();
    expect(root(view).querySelector(SELECTORS.moreButton)?.textContent).toBe(showMoreLabel(2));
    expect(grid(view)).toContain(`the button below reads “${showMoreLabel(2)}”`);
  });

  it("counts the cells the drawn rows carry", () => {
    const view = open();
    const granted = root(view).querySelectorAll(SELECTORS.enabled).length;
    const refused = root(view).querySelectorAll(SELECTORS.disabled).length;
    expect(granted + refused).toBe(bodies(view).length * ACTION_LABELS.length);
    expect(granted).toBe(grantedAboveTheLimit(5));
    expect(cells(view)).toContain(`${granted} of the ${granted + refused} drawn cells`);
  });

  it("lets three cells say it in words and still counts every one", async () => {
    const view = open();
    flip(view, "cellTexts");
    await settle();
    const granted = root(view).querySelectorAll(SELECTORS.enabled).length;
    const refused = root(view).querySelectorAll(SELECTORS.disabled).length;
    const texted = root(view).querySelectorAll(SELECTORS.texted).length;
    // the words stand where three ticks were, so nothing else moves
    expect(texted).toBe(countsOf("all").texted);
    expect(granted + refused + texted).toBe(bodies(view).length * ACTION_LABELS.length);
    expect(granted).toBe(grantedAboveTheLimit(5) - texted);
    const said = Array.from(root(view).querySelectorAll(SELECTORS.texted)).map(
      (node) => node.textContent,
    );
    expect(said).toEqual(["Full control", "Team only", "Read only"]);
    expect(cells(view)).toContain(`${texted} say it in words`);
  });

  it("says above the card what the card is holding", () => {
    const view = open();
    expect(caption(view)).toContain(`${countsOf("all").roles} roles`);
    expect(caption(view)).toContain("held back below the card");
  });

  it("points at the button while roles are still held back", () => {
    const view = open();
    expect(hint(view)).toContain("The button under the card is the only way to the last 2 roles");
  });
});

/* ------------------------------------------------------------- shutting a fold */

describe("shutting a fold", () => {
  it("takes a role's rows away when its row is clicked", async () => {
    const view = open();
    fireEvent.click(foldFor(view, "Owner"));
    await settle();
    expect(bodies(view).length).toBe(12 - 3);
    expect(bands(view).length).toBe(5);
    expect(foldIsOpen(foldFor(view, "Owner"))).toBe(false);
  });

  it("puts them back on the second click", async () => {
    const view = open();
    const row = foldFor(view, "Owner");
    fireEvent.click(row);
    await settle();
    fireEvent.click(foldFor(view, "Owner"));
    await settle();
    expect(bodies(view).length).toBe(12);
    expect(folds(view)).toBe("5 folds and every one of them is open");
  });

  it("names the shut folds in the report and in the line above the card", async () => {
    const view = open();
    fireEvent.click(foldFor(view, "Owner"));
    await settle();
    fireEvent.click(foldFor(view, "Viewer"));
    await settle();
    expect(folds(view)).toContain("2 are shut");
    expect(folds(view)).toContain("“Owner”");
    expect(folds(view)).toContain("“Viewer”");
    expect(caption(view)).toContain("2 of 5 folds shut");
  });

  it("carries the count of resources the fold hides", () => {
    const view = open();
    expect(foldCountOf(foldFor(view, "Owner"))).toBe("3");
    expect(foldCountOf(foldFor(view, "Viewer"))).toBe("1");
  });

  it("cannot be reached from the keyboard, which is what the page says", () => {
    const view = open();
    const row = foldFor(view, "Owner");
    expect(row.getAttribute("tabindex") === null).toBe(true);
    expect(row.getAttribute("role")).toBe("row");
    expect(row.querySelector('[role="button"]') === null).toBe(true);
    expect(row.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("leaves the shut folds shut while the same list is on screen", async () => {
    const view = open();
    fireEvent.click(foldFor(view, "Admin"));
    await settle();
    choose(view, "tone", "emerald");
    await settle();
    expect(foldIsOpen(foldFor(view, "Admin"))).toBe(false);
    expect(bodies(view).length).toBe(12 - 4);
  });
});

/* ---------------------------------------------------- the button under the card */

describe("the button under the card", () => {
  it("brings the held-back roles onto the grid and takes them back", async () => {
    const view = open();
    pressButton(view);
    await settle();
    expect(bands(view).length).toBe(7);
    expect(root(view).querySelector(SELECTORS.moreButton)?.textContent).toBe(COPY.showLess);
    pressButton(view);
    await settle();
    expect(bands(view).length).toBe(5);
    expect(root(view).querySelector(SELECTORS.moreButton)?.textContent).toBe(showMoreLabel(2));
  });

  it("is not drawn at all when nothing is held back", async () => {
    const view = open();
    choose(view, "dataset", "authored");
    await settle();
    expect(bands(view).length).toBe(4);
    expect(root(view).querySelector(SELECTORS.moreButton) === null).toBe(true);
    expect(grid(view)).not.toContain("the button below reads");
  });

  it("says how many roles it is about to reveal", async () => {
    const view = open();
    type(view, "limit", "1");
    await settle();
    expect(bands(view).length).toBe(1);
    expect(root(view).querySelector(SELECTORS.moreButton)?.textContent).toBe(showMoreLabel(6));
    expect(hint(view)).toContain("the last 6 roles");
  });

  it("goes quiet once the limit covers the whole list", async () => {
    const view = open();
    type(view, "limit", "7");
    await settle();
    expect(bands(view).length).toBe(7);
    expect(root(view).querySelector(SELECTORS.moreButton) === null).toBe(true);
    expect(hint(view)).toContain("Click a group row");
  });

  it("leaves the empty line as the only thing on the card when the limit is below one", async () => {
    const view = open();
    type(view, "limit", "0");
    await settle();
    expect(bands(view).length).toBe(0);
    expect(emptyLineOf(root(view))).toBe(COPY.empty);
    expect(folds(view)).toBe("there is no fold to shut");
    expect(grid(view)).toContain("7 of them past the limit");
    expect(grid(view)).toContain("the button is the only way in");
    expect(hint(view)).toContain("A limit below one");
  });

  it("keeps a single role quiet about buttons entirely", async () => {
    const view = open();
    choose(view, "dataset", "single");
    await settle();
    expect(bands(view).map(foldNameOf)).toEqual(["Owner"]);
    expect(root(view).querySelector(SELECTORS.moreButton) === null).toBe(true);
    expect(bodies(view).length).toBe(3);
  });
});

/* --------------------------------------------------------------- an empty list */

describe("an empty list", () => {
  it("answers in the component's own words", async () => {
    const view = open();
    choose(view, "dataset", "none");
    await settle();
    expect(emptyLineOf(root(view))).toBe(COPY.empty);
    expect(bands(view).length).toBe(0);
    expect(bodies(view).length).toBe(0);
    expect(grid(view)).toContain(`the body answers “${COPY.empty}”`);
    expect(hint(view)).toContain("emptyState");
  });

  it("takes the page's own line when the page writes one", async () => {
    const view = open();
    choose(view, "dataset", "none");
    await settle();
    expect(onStage(view, "emptyCopy")).toBe(true);
    type(view, "emptyCopy", "No role has been granted anything yet.");
    await settle();
    expect(emptyLineOf(root(view))).toBe("No role has been granted anything yet.");
  });

  it("falls back to the component's line when the box is cleared", async () => {
    const view = open();
    choose(view, "dataset", "none");
    await settle();
    type(view, "emptyCopy", "Nothing at all");
    await settle();
    type(view, "emptyCopy", "");
    await settle();
    expect(emptyLineOf(root(view))).toBe(COPY.empty);
  });

  it("has nothing left to limit", async () => {
    const view = open();
    expect(onStage(view, "limit")).toBe(true);
    choose(view, "dataset", "none");
    await settle();
    expect(onStage(view, "limit")).toBe(false);
  });
});

/* --------------------------------------------------------------------- waiting */

describe("waiting", () => {
  const withLoading = (): ReturnType<typeof render> => {
    const view = open();
    flip(view, "loading");
    return view;
  };

  it("lays the overlay over the rows the grid already holds", async () => {
    const view = withLoading();
    await settle();
    expect(root(view).querySelector(SELECTORS.status) === null).toBe(false);
    expect(bodies(view).length).toBe(12);
    expect(caption(view)).toContain("with the spinner treatment laid over them");
  });

  it("says what the caller asked it to say", async () => {
    const view = withLoading();
    await settle();
    type(view, "loadingMessage", "Reading the role directory…");
    await settle();
    expect(root(view).querySelector(SELECTORS.status)?.textContent).toContain(
      "Reading the role directory…",
    );
  });

  it("takes the rows away for the skeleton, and nothing else", async () => {
    const view = withLoading();
    await settle();
    choose(view, "loaderType", "skeleton");
    await settle();
    expect(root(view).querySelector(SELECTORS.skeleton) === null).toBe(false);
    expect(bodies(view).length).toBe(0);
    expect(root(view).querySelector(SELECTORS.status) === null).toBe(true);
    expect(cells(view)).toBe("no cell is drawn, so nothing is granted or refused");
    expect(caption(view)).toContain("pulsing placeholders");
  });

  it("publishes the bar's percentage to the accessibility tree", async () => {
    const view = withLoading();
    await settle();
    choose(view, "loaderType", "progress");
    await settle();
    expect(root(view).querySelector(SELECTORS.progress) === null).toBe(false);
    expect(onStage(view, "loaderProgress")).toBe(true);
    type(view, "loaderProgress", "40");
    await settle();
    expect(root(view).querySelector(SELECTORS.progress)?.getAttribute("aria-valuenow")).toBe("40");
  });

  it("keeps the treatment, the percentage and the message shut while loading is off", () => {
    const view = open();
    expect(onStage(view, "loaderType")).toBe(false);
    expect(onStage(view, "loaderProgress")).toBe(false);
    expect(onStage(view, "loadingMessage")).toBe(false);
  });

  it("takes the message away when the treatment has no room for one", async () => {
    const view = withLoading();
    await settle();
    choose(view, "loaderType", "skeleton");
    await settle();
    expect(onStage(view, "loadingMessage")).toBe(false);
  });
});

/* --------------------------------------------------------- the card it sits on */

describe("the card it sits on", () => {
  it("publishes the surface it was given on the section itself", async () => {
    const view = open();
    expect(root(view).querySelector(SELECTORS.panel)?.getAttribute("data-variant")).toBe("outlined");
    choose(view, "variant", "glass");
    await settle();
    expect(root(view).querySelector(SELECTORS.panel)?.getAttribute("data-variant")).toBe("glass");
  });

  it("bands every other row, counting the folds, and none of them until asked", async () => {
    const view = open();
    const plain = bodies(view).map(classOf);
    expect(plain.some((each) => each.includes("bg-neutral-50/55"))).toBe(false);
    flip(view, "striped");
    await settle();
    const banded = bodies(view);
    // The zebra counts the whole body, folds included, so the first resource row
    // sits on a band and its neighbour does not.
    expect(classOf(banded[0])).toContain("bg-neutral-50/55");
    expect(classOf(banded[1])).not.toContain("bg-neutral-50/55");
    // The banded row's pinned cell lets the band through instead of painting over it.
    expect(classOf(banded[0].querySelector("td"))).toContain("bg-transparent");
    expect(classOf(banded[1].querySelector("td"))).toContain("bg-white");
  });

  it("answers the pointer only when the reader asks resource rows to", async () => {
    const view = open();
    const actionCell = (row: HTMLElement): Element => row.querySelectorAll("td")[1];
    // A resource row's hover lives on its cells, so `hoverable` is what puts it there.
    expect(classOf(actionCell(bodies(view)[0]))).not.toContain("group-hover/table-row:");
    expect(classOf(bodies(view)[0])).not.toContain("hover:bg-");
    // The fold darkens either way: the matrix writes that fill into the row itself.
    expect(classOf(bands(view)[0])).toContain("hover:bg-neutral-300");
    flip(view, "hoverable");
    await settle();
    expect(classOf(actionCell(bodies(view)[0]))).toContain("group-hover/table-row:bg-");
    // With the switch on, the cell-level fill reaches a fold's pinned column too.
    expect(classOf(bands(view)[0].querySelector("td"))).toContain("group-hover/table-row:bg-");
  });

  it("tints the check marks with the tone, and stays neutral without one", async () => {
    const view = open();
    const mark = root(view).querySelector<HTMLElement>(`${SELECTORS.enabled} svg`);
    expect(classOf(mark)).toContain("text-neutral-500");
    choose(view, "tone", "emerald");
    await settle();
    expect(classOf(root(view).querySelector(`${SELECTORS.enabled} svg`))).toContain(
      "text-emerald-500",
    );
    // The dash keeps its own colour whatever the tone is.
    expect(classOf(root(view).querySelector(`${SELECTORS.disabled} svg`))).toContain(
      "text-slate-300",
    );
  });

  it("tightens the rows at a compact density", async () => {
    const view = open();
    const roomy = classOf(bodies(view)[0]);
    choose(view, "density", "compact");
    await settle();
    expect(classOf(bodies(view)[0])).not.toBe(roomy);
  });

  it("lets the card show through the pinned column, and not before", async () => {
    const view = open();
    const leading = bodies(view)[0].querySelector("td");
    expect(classOf(leading)).toContain("bg-white");
    choose(view, "stickyBackground", "transparent");
    await settle();
    expect(classOf(bodies(view)[0].querySelector("td"))).toContain("bg-transparent");
  });

  it("fills the parent and gives the body something to scroll", async () => {
    const view = open();
    flip(view, "fullHeight");
    await settle();
    expect(root(view).innerHTML).toContain("h-full");
  });
});

/* ------------------------------------------------------- what is not in the grid */

describe("what is not in the grid", () => {
  it("announces itself as unsorted, because nothing here can be sorted", () => {
    const view = open();
    const heads = Array.from(root(view).querySelectorAll<HTMLElement>("thead th"));
    expect(heads.length).toBe(ACTION_LABELS.length + 1);
    expect(heads.every((th) => th.getAttribute("aria-sort") === "none")).toBe(true);
    expect(root(view).querySelectorAll("thead button").length).toBe(0);
    // Clicking a header changes the order of nothing, because there is no button there.
    const before = bodies(view).map((row) => row.textContent);
    fireEvent.click(heads[1]);
    expect(bodies(view).map((row) => row.textContent)).toEqual(before);
  });

  it("holds exactly one button while the list is over the limit", () => {
    const view = open();
    expect(root(view).querySelectorAll("button").length).toBe(1);
    choose(view, "dataset", "authored");
    void grid(view);
    expect(root(view).querySelectorAll("button").length).toBe(0);
  });

  it("traps no key, because it has nothing to close", async () => {
    const view = open();
    fireEvent.keyDown(root(view), { key: "Escape" });
    await settle();
    expect(bands(view).length).toBe(5);
    expect(folds(view)).toBe("5 folds and every one of them is open");
  });

  it("labels every cell with which of the two it is", () => {
    const view = open();
    const marked = Array.from(root(view).querySelectorAll("[aria-label]")).filter((node) =>
      ["Enabled", "Disabled"].includes(node.getAttribute("aria-label") ?? ""),
    );
    expect(marked.length).toBe(bodies(view).length * ACTION_LABELS.length);
    expect(marked.every((node) => classOf(node).includes("justify-center"))).toBe(true);
  });
});

/* --------------------------------------------------------- the controls themselves */

describe("the controls", () => {
  it("names each one without a source citation in it", () => {
    for (const item of accessMatrixConfig.fields) {
      expect(hasCitation(item.label), item.id).toBe(false);
    }
    for (const group of accessMatrixConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("asks for the dataset by what it is rather than by its key", () => {
    const view = open();
    const picked = field("dataset");
    const labels = (picked.kind === "choice" ? picked.options : []).map((option) => option.label);
    expect(labels).toContain("Seven roles — the button appears");
    expect(labels).toContain("An empty list");
    expect(holder(view, "dataset").textContent).toContain(picked.label);
    expect(datasetOf({})).toBe("all");
  });
});

/* ---------------------------------------------------- the swatch tone pickers */

describe("the tone knobs are swatch pickers", () => {
  const dotsUnder = (view: ReturnType<typeof render>, id: string): HTMLElement[] => {
    const group = holder(view, id).querySelector('[role="group"][aria-label="Colour swatches"]');
    if (!group) throw new Error(`no swatch strip under ${id}`);
    // The strip also holds its own overflow chip; the hue dots are the buttons
    // whose accessible name is one of the twenty-one palette names.
    return Array.from(group.querySelectorAll<HTMLElement>("button[aria-label]")).filter((dot) =>
      (TRUE_COLORS as readonly string[]).includes(dot.getAttribute("aria-label") ?? ""),
    );
  };

  it("spreads all twenty-one hues under each tone label", () => {
    const view = open();
    for (const id of ["tone", "checkTone", "dashTone"]) {
      expect(dotsUnder(view, id).map((dot) => dot.getAttribute("aria-label")), id).toEqual([
        ...TRUE_COLORS,
      ]);
    }
  });

  it("drives the card from a dot and back from the sentinel", async () => {
    const view = open();
    await settle();
    const control = holder(view, "tone");
    const rose = control.querySelector('button[aria-label="rose"]')!;
    fireEvent.click(rose);
    await settle();
    expect(rose.getAttribute("aria-pressed")).toBe("true");
    expect(stage(view).outerHTML).toMatch(/bg-rose-50\b/);
    const none = Array.from(control.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "none",
    )!;
    fireEvent.click(none);
    await settle();
    expect(rose.getAttribute("aria-pressed")).toBe("false");
    expect(none.getAttribute("aria-pressed")).toBe("true");
    expect(stage(view).outerHTML).not.toMatch(/bg-rose-50\b/);
  });

  it("tints the tick and the dash independently of the card", async () => {
    const view = open();
    await settle();
    const tick = holder(view, "checkTone").querySelector('button[aria-label="fuchsia"]')!;
    fireEvent.click(tick);
    await settle();
    expect(tick.getAttribute("aria-pressed")).toBe("true");
    let html = stage(view).outerHTML;
    expect(html).toMatch(/text-fuchsia-500\b/);
    expect(html).not.toMatch(/bg-fuchsia-50\b/); // the card itself stayed uncoloured
    const dash = holder(view, "dashTone").querySelector('button[aria-label="amber"]')!;
    fireEvent.click(dash);
    await settle();
    html = stage(view).outerHTML;
    // The dash deliberately wears the faint 300 step, not the tick's 500.
    expect(html).toMatch(/text-amber-300\b/);
    expect(html).toMatch(/text-fuchsia-500\b/); // the tick kept its own hue
  });
});

/* ---------------------------------------------------------------------------
 * The comparison. The same stage, one different list: plans across the top,
 * tilde and dot saying what a tick alone cannot — and the reader's own words
 * over the marks when they ask for them.
 * --------------------------------------------------------------------------- */

describe("the products list on the stage", () => {
  const plans = async (view: ReturnType<typeof render>): Promise<void> => {
    choose(view, "dataset", "products");
    await settle();
  };

  it("draws four mark families over plan columns", async () => {
    const view = open();
    await plans(view);
    const stage = root(view);
    expect(headerLabelsOf(stage).filter((l) => l !== COPY.resourceColumn)).toEqual([
      "Pro",
      "Team",
      "Free",
    ]);
    expect(stage.querySelectorAll('path[d^="M6.2 10.5q"]').length).toBe(4); // tilde
    expect(stage.querySelectorAll('[aria-label="Not applicable"] circle[r="1.75"]').length).toBe(4);
    expect(stage.querySelectorAll('[aria-label="Not applicable"] circle[r="9"]').length).toBe(0);
    // the report speaks the plan's language, and counts every family
    expect(grid(view)).toContain("3 plan columns");
    expect(grid(view)).toContain("2 categories on the list");
    expect(grid(view)).toContain("5 feature rows");
    expect(cells(view)).toContain('carry “Partial”');
    expect(cells(view)).toContain('carry “Not applicable”');
  });

  it("lets two cells carry a hue of their own", async () => {
    const view = open();
    await plans(view);
    const row = Array.from(root(view).querySelectorAll("tbody tr")).find((tr) =>
      tr.textContent?.includes("Realtime cursors"),
    )!;
    const cellsIn = Array.from(row.querySelectorAll("td"));
    // sticky resource cell first, then Pro, Team, Free
    expect(cellsIn[2].innerHTML).toMatch(/text-amber-500\b/u); // the partial's own hue
    expect(cellsIn[3].innerHTML).toMatch(/text-rose-300\b/u); // the refused cell's own hue
    expect(cellsIn[1].innerHTML).toMatch(/text-neutral-500\b/u); // its sibling keeps the card's
  });

  it("answers in product words when the reader asks", async () => {
    const view = open();
    await plans(view);
    flip(view, "comparisonLabels");
    await settle();
    expect(root(view).querySelectorAll('[aria-label="Partial"]').length).toBe(0);
    expect(root(view).querySelectorAll('[aria-label="Limited"]').length).toBe(4);
    expect(root(view).querySelectorAll('[aria-label="Yes"]').length).toBe(5);
    expect(root(view).querySelectorAll('[aria-label="—"]').length).toBe(4);
    expect(cells(view)).toContain('carry “Limited”');
  });

  it("stands a registry glyph where the tick was, label and all", async () => {
    const view = open();
    await plans(view);
    choose(view, "checkIcon", "Star");
    await settle();
    const ticks = Array.from(root(view).querySelectorAll('[aria-label="Enabled"]'));
    expect(ticks.length).toBe(5);
    for (const cell of ticks) {
      expect(cell.querySelector('path[d^="M6.5"]')).toBeNull(); // the shipped tick stepped aside
      expect(cell.querySelector("svg")).not.toBeNull(); // and something stands there
    }
  });
});
