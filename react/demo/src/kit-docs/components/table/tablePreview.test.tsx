import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { TablePlayground } from "./TablePlayground";
import type { PlaygroundField } from "../../shared/playground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { tableConfig } from "./tablePlayground";
import {
  COPY,
  EVENTS_REPORT,
  FOOTER_REPORT,
  HEADER_REPORT,
  LEDGER,
  REPORT_ATTR,
  ROOT_ATTR,
  ROWS_REPORT,
  SELECTORS,
  WIDE_COLUMNS,
  STAGE_CLASS,
} from "./tableFixture";

/* ------------------------------------------------------------------------- *
 * The preview, driven the way a reader drives it: the controls are clicked,
 * the table is clicked, and the four hidden spans beside the card are read
 * back. Every claim below is something the rendered table itself says — the
 * reports are the stage's own words about its own DOM, never the fixture's.
 * ------------------------------------------------------------------------- */

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

/** One playground, with every control group unfolded — nothing else touched. */
const unfolded = (): ReturnType<typeof render> => {
  const view = render(<TablePlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

/** The stage the page actually opens with: caption, full bar, twelve columns. */
const asShipped = unfolded;

/** Click a switch until it reads what the test asked for, instead of blindly
 *  clicking it. A test that wants grouping switched on should not care whether the
 *  page happened to start with it on. */
const setSwitch = (view: ReturnType<typeof render>, id: string, wanted: boolean): void => {
  const node = holder(view, id).querySelector<HTMLInputElement>('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  if (node.checked !== wanted) fireEvent.click(node);
};

/* The controls the page opens *on* and the component itself leaves off. The playground
 * shows the table with its command bar up and the ledger wide — see the defaults tests —
 * but a test about sorting, grouping, paging or the empty state is not looking at twelve
 * columns, and a 2,100px table only adds numbers such a test would have to explain. So
 * `open` hands back the plain table; `asShipped` is the real default state. */
const PAGE_OWN_DEFAULTS = [
  "wideTable",
  "headerActions",
  "showColumnSelector",
  "groupable",
  "userStickyColumns",
  "resizableColumns",
];

/** One playground, every group unfolded, and the table on its own: what `Table` ships. */
const open = (): ReturnType<typeof render> => {
  const view = unfolded();
  type(view, "headerTitle", "");
  for (const id of PAGE_OWN_DEFAULTS) setSwitch(view, id, false);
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
  if (!node) throw new Error("no rendered table");
  return node;
};

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const rows = (view: ReturnType<typeof render>): string => report(view, ROWS_REPORT);
const head = (view: ReturnType<typeof render>): string => report(view, HEADER_REPORT);
const foot = (view: ReturnType<typeof render>): string => report(view, FOOTER_REPORT);
const told = (view: ReturnType<typeof render>): string => report(view, EVENTS_REPORT);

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
  const found = tableConfig.fields.find((each) => each.id === id);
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

const bodyRows = (view: ReturnType<typeof render>): HTMLElement[] =>
  Array.from(root(view).querySelectorAll<HTMLElement>(SELECTORS.row));

const headerCells = (view: ReturnType<typeof render>): HTMLElement[] =>
  Array.from(root(view).querySelectorAll<HTMLElement>(SELECTORS.headerCell));

const barButton = (view: ReturnType<typeof render>, ariaLabel: string): HTMLElement => {
  const node = Array.from(root(view).querySelectorAll<HTMLElement>("button")).find(
    (button) => button.getAttribute("aria-label") === ariaLabel,
  );
  if (!node) throw new Error(`no button ${ariaLabel}`);
  return node;
};

/** A control inside the menu the kit portals out of the card. */
const menuInput = (
  view: ReturnType<typeof render>,
  kind: "checkbox" | "radio",
  named: string,
): HTMLElement => {
  void view;
  const node = Array.from(
    document.querySelectorAll<HTMLInputElement>(`[data-slot="table-menu"] input[type="${kind}"]`),
  ).find((each) => (each.closest("label")?.textContent ?? "").includes(named));
  if (!node) throw new Error(`no ${kind} for ${named} in any open menu`);
  return node;
};

const sortButtonOf = (view: ReturnType<typeof render>, title: string): HTMLElement => {
  const cell = headerCells(view).find((node) => (node.textContent ?? "").includes(title));
  const node = cell?.querySelector("button");
  if (!node) throw new Error(`no sort button under ${title}`);
  return node;
};

/* ------------------------------------------------------------------ the card */

describe("the stage", () => {
  it("draws one table with the columns the page declares", () => {
    const view = open();
    const table = root(view).querySelector("table");
    expect(table === null).toBe(false);
    expect(headerCells(view)).toHaveLength(6);
    expect(rows(view)).toBe("24 rows across 6 columns");
  });

  it("keeps the group bands out of the row count", async () => {
    const view = open();
    choose(view, "groupBy", "owner");
    await settle();
    const bands = bodyRows(view).filter(
      (rowEl) => rowEl.querySelector(SELECTORS.groupToggle) !== null,
    );
    expect(bands.length).toBeGreaterThan(0);
    const counted = Number(rows(view).split(" ")[0]);
    expect(counted).toBe(bodyRows(view).length - bands.length);
  });

  it("counts the body it really drew after the reader clicks a row", async () => {
    const view = open();
    flip(view, "selection");
    await settle();
    fireEvent.click(bodyRows(view)[3]);
    await settle();
    expect(rows(view)).toContain("2 rows carry the chosen wash");
    expect(told(view)).toContain("2 rows are picked");
  });
});

/* ------------------------------------------------------------------- sorting */

describe("the headers", () => {
  it("reads the column titles, not the words on the buttons inside them", () => {
    const view = open();
    expect(head(view)).toContain(
      `the header reads “Service”, “Owner”, “Region”, “Channel”, “Uptime”, “Status”`,
    );
    expect(head(view)).not.toContain("Toggle sort");
  });

  it("starts unordered, with the sortable headers sitting at aria-sort=other", () => {
    const view = open();
    expect(head(view)).toContain("no column carries a sort direction");
    expect(headerCells(view)[0].getAttribute("aria-sort")).toBe("other");
  });

  it("orders the body and says which column it ordered, ascending first", async () => {
    const view = open();
    fireEvent.click(sortButtonOf(view, "Uptime"));
    await settle();
    expect(head(view)).toContain('“Uptime” carries aria-sort="ascending"');
    expect(told(view)).toBe("Sorted by uptime lowest first");
    expect(root(view).querySelector("tbody tr td")?.textContent).toBe("migrations");
  });

  it("turns the same click into a descending pass, then clears it", async () => {
    const view = open();
    const button = sortButtonOf(view, "Uptime");
    fireEvent.click(button);
    await settle();
    fireEvent.click(button);
    await settle();
    expect(head(view)).toContain('“Uptime” carries aria-sort="descending"');
    expect(told(view)).toBe("Sorted by uptime highest first");
    expect(root(view).querySelector("tbody tr td")?.textContent).toBe("auth");
    fireEvent.click(button);
    await settle();
    expect(head(view)).toContain("no column carries a sort direction");
    expect(told(view)).toBe("Sort cleared");
    expect(root(view).querySelector("tbody tr td")?.textContent).toBe("api-gateway");
  });

  it("opens on the column and direction the control picked", () => {
    const view = open();
    choose(view, "defaultSort", "uptime");
    choose(view, "sortDirection", "desc");
    expect(head(view)).toContain('“Uptime” carries aria-sort="descending"');
    expect(root(view).querySelector("tbody tr td")?.textContent).toBe("auth");
  });

  it("leaves the re-ordering to the caller when sorting is manual", async () => {
    const view = open();
    flip(view, "manualSorting");
    await settle();
    fireEvent.click(sortButtonOf(view, "Uptime"));
    await settle();
    expect(told(view)).toContain("Sorted by uptime");
    /* The header still says which column the caller was asked to order — marking
     * the header is the component's job, re-ordering the rows is not. */
    expect(head(view)).toContain('“Uptime” carries aria-sort="ascending"');
    expect(root(view).querySelector("tbody tr td")?.textContent).toBe("api-gateway");
  });
});

/* ------------------------------------------------------------------ grouping */

describe("the folds", () => {
  it("puts every row under a fold once the page groups the rows", async () => {
    const view = open();
    choose(view, "groupBy", "owner");
    await settle();
    const owners = new Set(LEDGER.map((row) => row.owner));
    expect(rows(view)).toBe(
      `24 rows sit under ${owners.size} folds, across 6 columns`,
    );
  });

  it("names each fold with the kit's own words and closes it on a click", async () => {
    const view = open();
    choose(view, "groupBy", "owner");
    await settle();
    const fold = root(view).querySelector<HTMLElement>(SELECTORS.groupToggle);
    expect(fold?.getAttribute("aria-expanded")).toBe("true");
    /* The band's own text carries the name and a count; the label is the kit's
     * template with the group's name put back into it. */
    expect(fold?.getAttribute("aria-label")).toBe(
      COPY.collapseGroup.replace("{name}", LEDGER[0].owner),
    );
    fireEvent.click(fold as HTMLElement);
    await settle();
    expect(rows(view)).toMatch(/(\d+) rows sit under 9 folds/);
    expect(Number(rows(view).split(" ")[0])).toBeLessThan(24);
  });

  it("keeps every fold shut when the page asks the groups to start closed", async () => {
    const view = open();
    choose(view, "groupBy", "owner");
    flip(view, "defaultGroupExpanded");
    await settle();
    const folds = Array.from(root(view).querySelectorAll<HTMLElement>(SELECTORS.groupToggle));
    expect(folds.length).toBeGreaterThan(0);
    expect(folds.every((node) => node.getAttribute("aria-expanded") === "false")).toBe(true);
    expect(rows(view)).toBe(`${folds.length} folds are shut, nothing open under them`);
  });

  it("opens a Group by menu full of radios, one per groupable column", async () => {
    const view = open();
    flip(view, "groupable");
    await settle();
    fireEvent.click(barButton(view, COPY.configureGrouping));
    await settle();
    expect(head(view)).toContain("1 menu is open above the card");
    const offered = Array.from(
      document.querySelectorAll("[data-slot='table-menu'] input[type='radio']"),
    ).map((node) => (node.closest("label")?.textContent ?? "").trim());
    expect(offered.length).toBeGreaterThan(1);
    expect(offered).toContain(COPY.none);
    expect(offered).toContain("Owner");
  });
});

/* ----------------------------------------------------------------- the menus */

describe("the header bar", () => {
  it("offers the menus the controls switch on, and only those", async () => {
    const view = open();
    expect(head(view)).not.toContain(COPY.toggleColumnVisibility);
    flip(view, "showColumnSelector");
    await settle();
    expect(head(view)).toContain(`the bar offers “${COPY.toggleColumnVisibility}”`);
    expect(head(view)).not.toContain(COPY.configureSticky);
    flip(view, "userStickyColumns");
    await settle();
    expect(head(view)).toContain(`“${COPY.configureSticky}”`);
  });

  it("hides a column through the Columns menu", async () => {
    const view = open();
    flip(view, "showColumnSelector");
    await settle();
    fireEvent.click(barButton(view, COPY.toggleColumnVisibility));
    await settle();
    fireEvent.click(menuInput(view, "checkbox", "Channel"));
    await settle();
    expect(rows(view)).toContain("across 5 columns");
    expect(head(view)).not.toContain("“Channel”");
  });

  it("only shows a caption once the bar has something else to hold", async () => {
    const view = open();
    type(view, "headerTitle", "Ledger");
    await settle();
    expect(head(view)).not.toContain("the bar is captioned");
    expect(head(view)).toContain("“Ledger” waits outside the card");
    flip(view, "headerActions");
    await settle();
    expect(head(view)).toContain('the bar is captioned “Ledger”');
  });

  it("puts the caller's button in the bar", () => {
    const view = open();
    flip(view, "headerActions");
    const deploy = Array.from(root(view).querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Deploy",
    );
    expect(deploy === undefined).toBe(false);
  });

  it("replaces the footer with what the caller wrote", async () => {
    const view = open();
    expect(foot(view)).toBe("no footer is drawn");
    flip(view, "footer");
    await settle();
    expect(foot(view)).toBe('the footer reads “Uptime is measured over the last 30 days.”');
  });
});

/* ---------------------------------------------------------------- the surface */

describe("the card itself", () => {
  it("densities change the padding of the cells, not what they hold", async () => {
    const view = open();
    const before = classOf(bodyRows(view)[0]);
    choose(view, "density", "compact");
    await settle();
    const after = classOf(bodyRows(view)[0]);
    expect(before).not.toBe(after);
    expect(after).toContain("px-4");
    expect(classOf(bodyRows(view)[0].querySelector("td") as Element)).toContain("pl-4");
    choose(view, "density", "minimal");
    await settle();
    expect(classOf(bodyRows(view)[0].querySelector("td") as Element)).toContain("pl-3");
  });

  it("tints the header band with the tone the reader picked", async () => {
    const view = open();
    expect(classOf(headerCells(view)[0])).toContain("bg-neutral-50");
    choose(view, "tone", "emerald");
    await settle();
    expect(classOf(headerCells(view)[0])).toContain("bg-emerald-50");
  });

  it("pins the header row and the last column when asked", async () => {
    const view = open();
    flip(view, "stickyHeader");
    flip(view, "stickyActions");
    await settle();
    expect(classOf(headerCells(view)[0])).toContain("sticky top-0");
    const cells = bodyRows(view)[0].querySelectorAll("td");
    expect(classOf(cells[cells.length - 1])).toContain("sticky right-0");
  });

  it("gives every header edge a drag handle when columns can be dragged", async () => {
    const view = open();
    expect(root(view).querySelectorAll(SELECTORS.separator)).toHaveLength(0);
    flip(view, "resizableColumns");
    await settle();
    expect(root(view).querySelectorAll(SELECTORS.separator)).toHaveLength(6);
    expect(head(view)).toContain('6 edges carry a role="separator" drag handle');
  });

  it("gives the Service column the width the page asked for", async () => {
    const view = open();
    flip(view, "columnWidths");
    await settle();
    expect(headerCells(view)[0].getAttribute("style")).toContain("260px");
  });

  it("drops a column the page starts hidden", async () => {
    const view = open();
    flip(view, "hideChannel");
    await settle();
    expect(rows(view)).toContain("across 5 columns");
    expect(head(view)).not.toContain("“Channel”");
  });
});

/* ------------------------------------------------------------------- loading */

describe("loading", () => {
  const degraded = LEDGER.filter((row) => row.status === "degraded").length;

  it("marks the busy region and turns the default spinner over it", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    expect(root(view).querySelectorAll(SELECTORS.skeleton).length).toBeGreaterThan(0);
    expect(rows(view)).toContain(`the body is marked aria-busy while “${COPY.loading}” turns over the rows`);
    expect(caption(view)).toContain("spinner treatment");
  });

  it("publishes the number the progress bar reports", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "progress");
    await settle();
    type(view, "loaderProgress", "45");
    await settle();
    const bar = root(view).querySelector<HTMLElement>('[role="progressbar"]');
    expect(bar === null).toBe(false);
    expect(bar?.getAttribute("aria-valuenow")).toBe("45");
  });

  it("stands the rows down for placeholders under the skeleton", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "skeleton");
    await settle();
    const pulses = root(view).querySelectorAll(SELECTORS.pulse).length;
    expect(pulses).toBeGreaterThan(0);
    expect(rows(view)).toBe(
      `the rows stand down for ${pulses} pulsing placeholder ${pulses === 1 ? "block" : "blocks"} and the region is marked aria-busy`,
    );
    expect(head(view)).toContain("no header cells are drawn");
    expect(caption(view)).toContain("standing down behind pulsing placeholders");
  });

  it("says what the caller says is loading", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    type(view, "loadingMessage", "Reading the ledger");
    await settle();
    expect(rows(view)).toContain(`while “Reading the ledger” turns over the rows`);
    /* The Loader says its message as the last line of the status region, the
     * spinner's own word sitting above it — so read what the region ends with. */
    const status = root(view).querySelector<HTMLElement>(SELECTORS.status);
    const lines = (status?.textContent ?? "")
      .split(/\s+/u)
      .filter((line) => line.length > 0);
    expect(lines[lines.length - 1]).toBe("ledger");
    expect(status?.textContent ?? "").toContain("Reading the ledger");
  });

  it("washes the rows that changed and dims the ones the caller dims", async () => {
    const view = open();
    flip(view, "rowHighlight");
    flip(view, "rowClassName");
    await settle();
    expect(rows(view)).toContain(`${degraded} rows are washed as the ones that changed`);
    expect(rows(view)).toContain("the paused rows are dimmed by classes the caller supplies");
    const paused = bodyRows(view).find((rowEl) => classOf(rowEl).includes("opacity-60"));
    expect(paused === undefined).toBe(false);
  });
});

/* -------------------------------------------------------------------- paging */

describe("the two ways through the rows", () => {
  it("reads the kit's own footer once paging is switched on", async () => {
    const view = open();
    flip(view, "pagination");
    await settle();
    expect(foot(view)).toContain(`the footer reads “${COPY.showingResults.replace("{from}", "1").replace("{to}", "10").replace("{total}", "24")}`);
    expect(foot(view)).toContain(COPY.pageOf.replace("{page}", "1").replace("{pages}", "3"));
    expect(caption(view)).toBe("Page 1 of 3 of 24 services — 10 rows on this one.");
  });

  it("moves the page and tells the reader where they landed", async () => {
    const view = open();
    flip(view, "pagination");
    await settle();
    const next = Array.from(root(view).querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === COPY.next,
    );
    if (!next) throw new Error("no Next button");
    fireEvent.click(next);
    await settle();
    expect(foot(view)).toContain("Showing 11 to 20 of 24 results");
    expect(told(view)).toContain("Page 2");
    expect(caption(view)).toBe("Page 2 of 3 of 24 services — 10 rows on this one.");
    expect(bodyRows(view)).toHaveLength(10);
  });

  it("appends a page at the bottom instead, when that is what was asked", async () => {
    const view = open();
    flip(view, "infiniteScroll");
    await settle();
    expect(foot(view)).toContain(`the append region is quiet, offering “${COPY.loadMore}”`);
    const more = Array.from(root(view).querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === COPY.loadMore,
    );
    if (!more) throw new Error("no Load more button");
    fireEvent.click(more);
    await settle();
    expect(rows(view)).toBe("30 rows across 6 columns");
    expect(told(view)).toBe("Appended 6 more rows");
    expect(foot(view)).toContain(`the append region announces “${COPY.endOfResults}”`);
  });

  it("lets the footer pager win when both were asked for", async () => {
    const view = open();
    flip(view, "pagination");
    flip(view, "infiniteScroll");
    await settle();
    expect(foot(view)).toContain("the footer reads");
    expect(foot(view)).not.toContain("append region");
    expect(root(view).querySelector(SELECTORS.status) === null).toBe(true);
    expect(hint(view)).toContain("the footer pager wins");
  });
});

/* ---------------------------------------------------------------- card view */

describe("the card view", () => {
  it("swaps the rows for the caller's own cards on the bar's second button", async () => {
    const view = open();
    flip(view, "panelItem");
    await settle();
    expect(rows(view)).toBe("24 rows across 6 columns");
    expect(head(view)).toContain(`“${COPY.switchToPanelView}”`);
    fireEvent.click(barButton(view, COPY.switchToPanelView));
    await settle();
    expect(rows(view)).toContain("24 cards stand where the rows were");
    expect(head(view)).toContain("no header cells are drawn");
    expect(told(view)).toContain("Card view opened");
  });

  it("opens on cards when the page says to", async () => {
    const view = open();
    flip(view, "panelItem");
    choose(view, "defaultView", "panel");
    await settle();
    expect(rows(view)).toContain("cards stand where the rows were");
  });

  it("lays the cards on the grid the caller sized", async () => {
    const view = open();
    flip(view, "panelItem");
    choose(view, "defaultView", "panel");
    await settle();
    type(view, "panelMinItemWidth", "240");
    await settle();
    const grid = Array.from(root(view).querySelectorAll<HTMLElement>("[style]")).find((node) =>
      (node.getAttribute("style") ?? "").includes("grid-template-columns"),
    );
    expect(grid === undefined).toBe(false);
    expect(grid?.getAttribute("style")).toContain("minmax(min(240px, 100%), 1fr)");
    expect(rows(view)).toContain("laid out at");
    type(view, "panelGap", "24");
    await settle();
    expect(grid?.getAttribute("style")).toContain("gap: 24px");
  });
});

/* ---------------------------------------------------------------- rows & copy */

describe("what the rows hold", () => {
  it("shrinks to the handful when the reader picks a smaller ledger", async () => {
    const view = open();
    choose(view, "dataset", "handful");
    await settle();
    expect(rows(view)).toBe("3 rows across 6 columns");
    expect(caption(view)).toContain("3 services");
  });

  it("says so in the kit's own words when nothing has arrived", async () => {
    const view = open();
    choose(view, "dataset", "none");
    await settle();
    expect(rows(view)).toBe(`no row is drawn and the body reads “${COPY.empty}”`);
    expect(caption(view)).toContain("the body says so in the kit's own words");
    expect(hint(view)).toContain("read the empty state");
  });

  it("gives the pointer to every row when a row can be clicked", async () => {
    const view = open();
    flip(view, "rowClick");
    await settle();
    expect(rows(view)).toContain("every row takes the pointer as a target");
    fireEvent.click(bodyRows(view)[1]);
    await settle();
    expect(told(view)).toBe(`Clicked ${LEDGER[1].service}, owned by ${LEDGER[1].owner}`);
  });

  it("treats a click as a pick while the wash is on", async () => {
    const view = open();
    flip(view, "selection");
    await settle();
    expect(rows(view)).toContain("1 row carries the chosen wash");
    fireEvent.click(bodyRows(view)[1]);
    await settle();
    expect(told(view)).toContain("Picked billing");
    fireEvent.click(bodyRows(view)[1]);
    await settle();
    expect(told(view)).toContain("Unpicked billing");
  });
});

/* ---------------------------------------------------------- the controls column */

describe("the controls column", () => {
  it("points the reader at the header while nothing unusual is on", () => {
    const view = open();
    expect(hint(view)).toBe("Click a sortable header and read the aria-sort it leaves behind.");
  });

  it("changes its sentence with the state, and only with the state", async () => {
    const view = open();
    choose(view, "dataset", "none");
    await settle();
    expect(hint(view)).toContain("Nothing has arrived");
    choose(view, "dataset", "ledger");
    flip(view, "loading");
    await settle();
    expect(hint(view)).toContain("aria-busy");
  });

  it("hides the knobs that only answer to another knob", async () => {
    const view = open();
    expect(() => holder(view, "panelGap")).toThrow();
    flip(view, "panelItem");
    await settle();
    expect(() => holder(view, "panelGap")).toThrow();
    type(view, "panelMinItemWidth", "240");
    await settle();
    expect(holder(view, "panelGap").textContent).toContain("Gap between cards");
  });

  it("names every control without a source citation in it", () => {
    for (const item of tableConfig.fields) {
      expect(hasCitation(item.label), item.id).toBe(false);
      expect(item.label, item.id).not.toContain("&");
    }
    for (const group of tableConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });
});

/* ------------------------------------------------------------- remembering */

describe("remembering", () => {
  /* Only the reader's own settings are persisted — which columns are hidden, how
   * wide they are, which fold is open. A sort is a caller question, not a setting. */
  const hideChannelThroughTheMenu = async (view: ReturnType<typeof render>): Promise<void> => {
    flip(view, "showColumnSelector");
    await settle();
    fireEvent.click(barButton(view, COPY.toggleColumnVisibility));
    await settle();
    fireEvent.click(menuInput(view, "checkbox", "Channel"));
    await settle();
  };

  it("writes what the reader changed under the key the page chose", async () => {
    localStorage.clear();
    const view = open();
    type(view, "storageKey", "fleet-ledger");
    await settle();
    await hideChannelThroughTheMenu(view);
    expect(Object.keys(localStorage).some((key) => key.includes("fleet-ledger"))).toBe(true);
  });

  it("keeps the kit's own prefix until the page names another", async () => {
    localStorage.clear();
    const view = open();
    type(view, "storageKey", "fleet-ledger");
    await settle();
    await hideChannelThroughTheMenu(view);
    const stored = Object.keys(localStorage).filter((key) => key.includes("fleet-ledger"));
    expect(stored.length).toBeGreaterThan(0);
    expect(stored.every((key) => key.startsWith("ui-kit:table:"))).toBe(true);
    type(view, "storagePrefix", "docs");
    await settle();
    /* The menu is still open from the last click, so the next box is reached
     * directly — clicking the bar button again would only shut it. */
    fireEvent.click(menuInput(view, "checkbox", "Uptime"));
    await settle();
    expect(Object.keys(localStorage).some((key) => key.startsWith("docs:fleet-ledger"))).toBe(true);
  });
});

/* ---------------------------------------------- the way the playground opens */

/* Everything above reaches the table through `open`, which takes the page's two
 * additions back off. What follows leaves them on, because they are what a reader
 * lands on: a card with its command bar up and a ledger wide enough to have to
 * scroll. These are the defaults the page ships, so they are tested as shipped. */

describe("the way the playground opens", () => {
  it("draws the whole ledger, twelve columns wide", async () => {
    const view = asShipped();
    await settle();
    expect(headerCells(view)).toHaveLength(WIDE_COLUMNS.length);
    expect(rows(view)).toContain(`across ${WIDE_COLUMNS.length} columns`);
    for (const title of ["Tier", "Version", "P95 latency", "Error rate", "Last deploy", "Notes"]) {
      expect(head(view), title).toContain(`“${title}”`);
    }
  });

  it("puts every control the bar can hold in the card", async () => {
    const view = asShipped();
    await settle();
    expect(head(view)).toContain("the bar is captioned “Service ledger”");
    for (const label of [COPY.toggleColumnVisibility, COPY.configureGrouping, COPY.configureSticky]) {
      expect(head(view), label).toContain(`“${label}”`);
    }
    // Twelve draggable edges, one per column, and the caller's own button.
    expect(head(view)).toContain(`${WIDE_COLUMNS.length} edges carry a role="separator"`);
    const deploy = Array.from(root(view).querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Deploy",
    );
    expect(deploy === undefined).toBe(false);
  });

  it("is wide on purpose: the columns cannot fit the card", async () => {
    // A table that fits is a table whose horizontal scroll nobody exercises. The
    // minimum widths are what the component honours when nothing has been dragged,
    // so their total is the narrowest the ledger can be — wider than any card the
    // docs page puts it in. Read off the headers the component actually styled.
    const view = asShipped();
    await settle();
    const floors = headerCells(view).map((cell) => Number.parseFloat(cell.style.minWidth ?? "0"));
    expect(floors).toHaveLength(WIDE_COLUMNS.length);
    expect(floors.every((px) => px > 0)).toBe(true);
    expect(floors.reduce((sum, px) => sum + px, 0)).toBeGreaterThan(1600);
  });

  it("groups on a column that only the wide ledger has", async () => {
    const view = asShipped();
    await settle();
    fireEvent.click(barButton(view, COPY.configureGrouping));
    await settle();
    const offered = Array.from(
      document.querySelectorAll("[data-slot='table-menu'] input[type='radio']"),
    ).map((node) => (node.closest("label")?.textContent ?? "").trim());
    expect(offered).toContain("Tier");
    expect(offered).toContain("Version");
  });

  it("goes back to six columns when the wide ledger is switched off", async () => {
    const view = asShipped();
    setSwitch(view, "wideTable", false);
    await settle();
    expect(headerCells(view)).toHaveLength(6);
    expect(rows(view)).toContain("across 6 columns");
    expect(head(view)).not.toContain("“Tier”");
  });

  it("draws the notes as prose that wraps rather than a clipped line", async () => {
    // String cells are drawn nowrap by the component and can only be clipped; the
    // notes cell has to be JSX that wraps, or the ledger is wide for nothing.
    const view = asShipped();
    await settle();
    const cells = bodyRows(view)[0]?.querySelectorAll<HTMLElement>(SELECTORS.cell);
    const cell = cells?.[cells.length - 1]?.querySelector<HTMLElement>("span");
    expect(cell?.getAttribute("class") ?? "").toContain("whitespace-normal");
  });
});
