import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { TimelinePanelPlayground } from "./TimelinePanelPlayground";
import type { PlaygroundField } from "../../shared/playground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { timelinePanelConfig } from "./timelinePanelPlayground";
import {
  CAPTION_ATTR,
  RAIL_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  ROWS_REPORT,
  SELECTORS,
  STAGE_CLASS,
  STATE_REPORT,
  buttonsIn,
  emptyOf,
  headerChipOf,
  headerOf,
  iconSlotsIn,
  overflowIn,
  railOf,
  rowDelay,
  rowHasChip,
  rowIndent,
  rowsIn,
  skeletonAnchorsIn,
  skeletonBarsIn,
  skeletonIconsIn,
  skeletonOf,
  subtitlesIn,
  titlesIn,
} from "./timelinePanelFixture";

/* ------------------------------------------------------------------------- *
 * The preview, driven the way a reader drives it: a control is moved, a switch is
 * flipped, the ⋮ menu is opened and its keys are pressed — and the three hidden spans
 * beside the card are read back. Every claim below is something the rendered card itself
 * says. The one thing this environment cannot show is the rail: jsdom hands out no
 * offsetHeight, and the component measures the rows before it draws a rail, so the rail
 * report is what carries the truth about it.
 * ------------------------------------------------------------------------- */

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

const open = (): ReturnType<typeof render> => {
  const view = render(<TimelinePanelPlayground />);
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

const root = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no rendered panel");
  return node;
};

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const rowsSaid = (view: ReturnType<typeof render>): string => report(view, ROWS_REPORT);
const railSaid = (view: ReturnType<typeof render>): string => report(view, RAIL_REPORT);
const stateSaid = (view: ReturnType<typeof render>): string => report(view, STATE_REPORT);

const caption = (view: ReturnType<typeof render>): string =>
  stage(view).querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const hint = (view: ReturnType<typeof render>): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const card = (view: ReturnType<typeof render>): HTMLElement => {
  const node = root(view).firstElementChild as HTMLElement | null;
  if (!node) throw new Error("the card rendered nothing");
  return node;
};

const classOf = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

const field = (id: string): PlaygroundField => {
  const found = timelinePanelConfig.fields.find((each) => each.id === id);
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

const type = (view: ReturnType<typeof render>, id: string, value: string): void => {
  const node = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!node) throw new Error(`${id} is not a box`);
  fireEvent.change(node, { target: { value } });
};

/* ------------------------------------------------- the card as it arrives */

describe("the card as it arrives", () => {
  it("draws the four rows it was handed, in the order they were written", async () => {
    const view = open();
    expect(rowsIn(root(view)).length).toBe(4);
    expect(titlesIn(root(view)).map((node) => node.textContent)).toEqual([
      "Initial snapshot",
      "Post-migration",
      "Container baseline",
      "Live environment",
    ]);
  });

  it("gives the card the heading the page wrote, and only that", async () => {
    const view = open();
    expect(headerOf(root(view))?.textContent).toBe("Snapshots");
    expect(headerOf(root(view))?.tagName).toBe("H3");
  });

  it("leaves the rows as plain divs — no role, no tabindex, nothing focusable", async () => {
    const view = open();
    for (const row of rowsIn(root(view))) {
      expect(row.tagName).toBe("DIV");
      expect(row.getAttribute("role")).toBe(null);
      expect(row.getAttribute("tabindex")).toBe(null);
    }
  });

  it("has no rail to show, and the report says why rather than inventing one", async () => {
    const view = open();
    expect(railOf(root(view)) === null).toBe(true);
    expect(railSaid(view)).toContain("no rail");
    expect(railSaid(view)).toContain("measures the rows before it draws one");
    expect(railSaid(view)).not.toContain("trunk segment");
  });

  it("counts the tab stops it really has and says the rows are not among them", async () => {
    const view = open();
    expect(stateSaid(view)).toContain("are tab stops and the rows themselves are not");
    expect(stateSaid(view)).toContain("5");
    expect(buttonsIn(root(view)).length).toBe(5);
  });

  it("tells the truth in its caption about a rail the reader cannot see yet", async () => {
    const view = open();
    expect(caption(view)).toContain("4 rows on a trunk that turns dashed past the current anchor");
    expect(caption(view)).toContain("the row under the current anchor is drawn like any other row");
    expect(caption(view)).toContain("2 rows hang off it with an elbow");
  });

  it("opens with the rail's own neutral palette, and says so", async () => {
    const view = open();
    expect(hint(view)).toContain("Neutral by default");
    expect(onStage(view, "trunkDots")).toBe(true);
    expect(onStage(view, "lineColor")).toBe(true);
    expect(onStage(view, "actionSize")).toBe(true);
  });

  it("keeps the knobs that could not do anything off the list", async () => {
    const view = open();
    expect(onStage(view, "loaderType")).toBe(false);
    expect(onStage(view, "skeletonRows")).toBe(false);
    expect(onStage(view, "specularMode")).toBe(false);
    expect(onStage(view, "vibrancy")).toBe(false);
    expect(onStage(view, "glassOpacity")).toBe(false);
    expect(onStage(view, "emptyWords")).toBe(false);
  });
});

/* ------------------------------------------------------ the pieces of a row */

describe("the pieces of a row", () => {
  it("draws an icon slot on every row, and a tinted chip under three of them", async () => {
    const view = open();
    expect(iconSlotsIn(root(view)).length).toBe(4);
    expect(rowsIn(root(view)).filter(rowHasChip).length).toBe(3);
  });

  it("takes the icons away and leaves the rows exactly as they were", async () => {
    const view = open();
    flip(view, "icons");
    const words = titlesIn(root(view)).map((node) => node.textContent);
    expect(iconSlotsIn(root(view)).length).toBe(0);
    expect(words).toEqual([
      "Initial snapshot",
      "Post-migration",
      "Container baseline",
      "Live environment",
    ]);
    expect(rowsIn(root(view)).length).toBe(4);
  });

  it("takes the chips away without taking the icons with them", async () => {
    const view = open();
    flip(view, "chips");
    expect(rowsIn(root(view)).filter(rowHasChip).length).toBe(0);
    expect(iconSlotsIn(root(view)).length).toBe(4);
  });

  it("gives every row its second line, and then none", async () => {
    const view = open();
    expect(subtitlesIn(root(view)).length).toBe(4);
    flip(view, "subtitles");
    expect(subtitlesIn(root(view)).length).toBe(0);
    expect(titlesIn(root(view)).length).toBe(4);
  });

  it("shifts the content by a 44px column per depth, rail gap first", async () => {
    const view = open();
    expect(rowsIn(root(view)).map(rowIndent)).toEqual([28, 72, 116, 28]);
  });

  it("flattens every row when the page refuses the indentation", async () => {
    const view = open();
    flip(view, "nesting");
    expect(rowsIn(root(view)).map(rowIndent)).toEqual([28, 28, 28, 28]);
  });

  it("puts a button on the right of three rows, and a disabled one among them", async () => {
    const view = open();
    expect(buttonsIn(root(view)).length).toBe(5);
    const disabled = buttonsIn(root(view)).filter(
      (button) => button.getAttribute("aria-disabled") === "true" || button.disabled,
    );
    expect(disabled.length).toBe(1);
  });

  it("takes the row buttons away and keeps the header's", async () => {
    const view = open();
    flip(view, "actions");
    expect(buttonsIn(root(view)).length).toBe(1);
    expect(buttonsIn(root(view))[0].textContent).toBe("New snapshot");
    expect(rowsIn(root(view)).length).toBe(4);
  });

  it("leaves no ⋮ button behind when the menu is off", async () => {
    const view = open();
    expect(overflowIn(root(view)).length).toBe(0);
    flip(view, "overflow");
    expect(overflowIn(root(view)).length).toBe(1);
    expect(overflowIn(root(view))[0].getAttribute("aria-label")).toBe("More actions");
  });

  it("names the stagger in the rows and takes it away with one switch", async () => {
    const view = open();
    expect(rowsIn(root(view)).map(rowDelay)).toEqual([0, 45, 90, 135]);
    flip(view, "animate");
    expect(rowsIn(root(view)).map(rowDelay)).toEqual([0, 0, 0, 0]);
  });

  it("says in the report which rows were staggered", async () => {
    const view = open();
    expect(rowsSaid(view)).toContain("3 rows staggered");
  });
});

/* -------------------------------------------------- the ⋮ menu and its keys */

describe("the ⋮ menu", () => {
  const openMenu = async (view: ReturnType<typeof render>): Promise<HTMLElement> => {
    flip(view, "overflow");
    await settle();
    const trigger = overflowIn(root(view))[0];
    if (!trigger) throw new Error("no ⋮ button");
    trigger.focus();
    fireEvent.click(trigger);
    await settle();
    const menu = document.body.querySelector<HTMLElement>('[role="menu"]');
    if (!menu) throw new Error("the menu did not open");
    return menu;
  };

  it("is the kit's menu, portalled out of the card", async () => {
    const view = open();
    const menu = await openMenu(view);
    expect(menu.closest(`[${ROOT_ATTR}]`)).toBe(null);
    expect(menu.getAttribute("role")).toBe("menu");
    expect(document.body.querySelectorAll('[role="menuitem"]').length).toBe(3);
  });

  it("keeps exactly one item a tab stop, and moves it with the arrows", async () => {
    const view = open();
    await openMenu(view);
    const stops = () =>
      Array.from(document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')).map(
        (item) => item.getAttribute("tabindex"),
      );
    expect(stops()).toEqual(["0", "-1", "-1"]);
    fireEvent.keyDown(document.body.querySelector('[role="menu"]')!, { key: "ArrowDown" });
    await settle();
    expect(stops()).toEqual(["-1", "0", "-1"]);
    fireEvent.keyDown(document.body.querySelector('[role="menu"]')!, { key: "End" });
    await settle();
    expect(stops()).toEqual(["-1", "-1", "0"]);
  });

  it("closes on Escape and hands focus back to the button that opened it", async () => {
    const view = open();
    const menu = await openMenu(view);
    const trigger = overflowIn(root(view))[0];
    fireEvent.keyDown(menu, { key: "Escape" });
    await settle();
    expect(document.body.querySelector('[role="menu"]') === null).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on Tab rather than trapping focus inside a menu", async () => {
    const view = open();
    const menu = await openMenu(view);
    const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    menu.dispatchEvent(event);
    await settle();
    expect(event.defaultPrevented).toBe(true);
    expect(document.body.querySelector('[role="menu"]') === null).toBe(true);
  });

  it("does nothing at all when a row is clicked", async () => {
    const view = open();
    const before = rowsIn(root(view)).map((row) => row.textContent);
    fireEvent.click(rowsIn(root(view))[0]);
    await settle();
    expect(rowsIn(root(view)).map((row) => row.textContent)).toEqual(before);
    expect(document.body.querySelector('[role="menu"]') === null).toBe(true);
  });
});

/* ------------------------------------------------------------ the datasets */

describe("the datasets the reader can pick", () => {
  it("draws three rows for a deploy log, one of them a branch", async () => {
    const view = open();
    await chooseTo(view, "dataset", "deploys");
    expect(rowsIn(root(view)).length).toBe(3);
    expect(rowsIn(root(view)).map(rowIndent)).toEqual([28, 72, 28]);
    expect(rowsSaid(view)).toContain("1 indented row");
  });

  it("draws five rows for a release list with nothing indented at all", async () => {
    const view = open();
    await chooseTo(view, "dataset", "releases");
    expect(rowsIn(root(view)).length).toBe(5);
    expect(rowsIn(root(view)).map(rowIndent)).toEqual([28, 28, 28, 28, 28]);
    expect(caption(view)).toContain("no current anchor");
    expect(caption(view)).toContain("every segment is solid");
  });

  it("pays three indent columns and asks for five", async () => {
    const view = open();
    await chooseTo(view, "dataset", "nested");
    expect(rowsIn(root(view)).map(rowIndent)).toEqual([28, 72, 116, 160, 160]);
    expect(caption(view)).toContain("the fourth and fifth rows sit in the same column");
    expect(caption(view)).toContain("160px, of which 28 is the rail");
    expect(hint(view)).toContain("caps it at three");
  });

  it("draws one row and still calls it a row", async () => {
    const view = open();
    await chooseTo(view, "dataset", "single");
    expect(rowsIn(root(view)).length).toBe(1);
    expect(rowsSaid(view)).toContain("1 row drawn");
  });

  it("writes the report for the rows on the card, not the ones before them", async () => {
    const view = open();
    expect(rowsSaid(view)).toContain("4 rows drawn");
    await chooseTo(view, "dataset", "releases");
    expect(rowsSaid(view)).toContain("5 rows drawn");
    await chooseTo(view, "dataset", "single");
    expect(rowsSaid(view)).toContain("1 row drawn");
  });
});

/* --------------------------------------------------------- an empty card */

describe("a card with nothing in it", () => {
  it("shows the kit's own English when the page wrote nothing", async () => {
    const view = open();
    await chooseTo(view, "dataset", "none");
    expect(rowsIn(root(view)).length).toBe(0);
    expect(emptyOf(root(view))?.textContent).toBe("Nothing to show yet.");
    expect(stateSaid(view)).toContain("the card shows “Nothing to show yet.”");
  });

  it("says the page's own words when it wrote some", async () => {
    const view = open();
    await chooseTo(view, "dataset", "none");
    type(view, "emptyWords", "No snapshots yet — create one.");
    await settle();
    expect(emptyOf(root(view))?.textContent).toBe("No snapshots yet — create one.");
    expect(caption(view)).toContain("the card says “No snapshots yet — create one.”");
  });

  it("gives the control back as soon as there is nothing to say it about", async () => {
    const view = open();
    expect(onStage(view, "emptyWords")).toBe(false);
    await chooseTo(view, "dataset", "none");
    expect(onStage(view, "emptyWords")).toBe(true);
  });

  it("reports no row and no rail, and keeps the header alive", async () => {
    const view = open();
    await chooseTo(view, "dataset", "none");
    expect(rowsSaid(view)).toContain("no row is drawn");
    expect(railSaid(view)).toContain("with no rows there is no height to draw one at");
    expect(buttonsIn(root(view)).length).toBe(1);
  });

  it("does not print a placeholder note above rows that are there", async () => {
    const view = open();
    await chooseTo(view, "dataset", "none");
    type(view, "emptyWords", "Nope");
    await settle();
    await chooseTo(view, "dataset", "snapshots");
    expect(rowsIn(root(view)).length).toBe(4);
    expect(emptyOf(root(view)) === null).toBe(true);
  });
});

/* ------------------------------------------------------------ while it loads */

describe("while it loads", () => {
  it("keeps the rows under a glass overlay and stops them answering the pointer", async () => {
    const view = open();
    flip(view, "loading");
    expect(rowsIn(root(view)).length).toBe(4);
    expect(classOf(card(view).querySelector('[class*="pointer-events-none"]'))).toContain(
      "pointer-events-none",
    );
    expect(stateSaid(view)).toContain("a glass overlay on top, pointer events off underneath");
  });

  it("publishes the busy state on the card itself, and nowhere else", async () => {
    const view = open();
    expect(card(view).getAttribute("aria-busy")).toBe("false");
    flip(view, "loading");
    expect(card(view).getAttribute("aria-busy")).toBe("true");
    expect(root(view).querySelectorAll("[aria-busy]").length).toBe(1);
  });

  it("only lets the page choose a loader once something is loading", async () => {
    const view = open();
    expect(onStage(view, "loaderType")).toBe(false);
    flip(view, "loading");
    expect(onStage(view, "loaderType")).toBe(true);
  });

  it("draws placeholders in the rows' own geometry when they are what is wanted", async () => {
    const view = open();
    await chooseTo(view, "dataset", "none");
    flip(view, "loading");
    choose(view, "loaderType", "skeleton");
    await settle();
    const skeleton = skeletonOf(root(view));
    expect(skeleton === null).toBe(false);
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");
    expect(rowsSaid(view)).toContain("4 placeholder rows");
    expect(rowsSaid(view)).toContain("with a chip where the header button was");
    expect(headerChipOf(root(view)) === null).toBe(false);
    expect(buttonsIn(root(view)).length).toBe(0);
    expect(skeletonIconsIn(root(view)).length).toBe(4);
    expect(skeletonAnchorsIn(root(view)).length).toBe(4);
    expect(skeletonBarsIn(root(view)).length).toBe(4);
  });

  it("counts the placeholders the page asks for, and only for an empty card", async () => {
    const view = open();
    await chooseTo(view, "dataset", "none");
    flip(view, "loading");
    choose(view, "loaderType", "skeleton");
    await settle();
    expect(onStage(view, "skeletonRows")).toBe(true);
    const box = holder(view, "skeletonRows").querySelector<HTMLInputElement>("input");
    expect(box === null).toBe(false);
    fireEvent.change(box!, { target: { value: "2" } });
    await settle();
    expect(rowsSaid(view)).toContain("2 placeholder rows");
    await chooseTo(view, "dataset", "snapshots");
    expect(onStage(view, "skeletonRows")).toBe(false);
  });

  it("says the header button has stepped out, rather than pretending it is still there", async () => {
    const view = open();
    await chooseTo(view, "dataset", "none");
    flip(view, "loading");
    expect(stateSaid(view)).toContain("a loader sits alone in the body where the rows would be");
    choose(view, "loaderType", "skeleton");
    return settle().then(() => {
      expect(stateSaid(view)).toContain("aria-busy is on the card");
      expect(stateSaid(view)).toContain("the header button has stepped out for a chip");
    });
  });

  it("leaves a card that is loading, and empty, saying so in the caption", async () => {
    const view = open();
    await chooseTo(view, "dataset", "none");
    flip(view, "loading");
    expect(caption(view)).toContain("there is no empty message to read");
    expect(emptyOf(root(view)) === null).toBe(true);
    expect(stateSaid(view)).toContain("a loader sits alone in the body");
  });

  it("withholds the header button for as long as the card is loading", async () => {
    const view = open();
    expect(
      buttonsIn(root(view)).some((button) => button.textContent === "New snapshot"),
    ).toBe(true);
    flip(view, "loading");
    expect(
      buttonsIn(root(view)).some((button) => button.textContent === "New snapshot"),
    ).toBe(false);
    expect(headerOf(root(view))?.textContent).toBe("Snapshots");
  });

  it("stops the row buttons reaching the reader while the overlay is up", async () => {
    const view = open();
    flip(view, "loading");
    expect(classOf(card(view))).toContain("min-h-0");
    expect(rowsSaid(view)).toContain("pointer-events are off");
  });
});

/* ------------------------------------------------------- the card it sits in */

describe("the card it sits in", () => {
  it("ships as a flat white card, because that is what the Panel's defaults are", async () => {
    const view = open();
    const classes = classOf(card(view));
    expect(classes).toContain("bg-white");
    expect(classes).toContain("rounded-none");
    expect(classes).toContain("p-4");
  });

  it("puts a blur behind the card and asks for the see-through knobs", async () => {
    const view = open();
    await chooseTo(view, "variant", "glass");
    expect(classOf(card(view))).toContain("backdrop-blur-xl");
    expect(onStage(view, "vibrancy")).toBe(true);
    expect(onStage(view, "glassOpacity")).toBe(true);
    expect(onStage(view, "specularMode")).toBe(true);
  });

  it("paints a tinted card in the hue the reader chose", async () => {
    const view = open();
    await chooseTo(view, "variant", "tonal");
    await chooseTo(view, "tone", "teal");
    const classes = classOf(card(view));
    expect(classes).toContain("ui-surface-fill");
    expect(classes).toContain("--ui-surface-color:var(--color-teal-200)");
  });

  it("pads and rounds on the kit's own scales", async () => {
    const view = open();
    await chooseTo(view, "padding", "md");
    await chooseTo(view, "corner", "rounded-lg");
    const classes = classOf(card(view));
    expect(classes).toContain("p-6");
    expect(classes).toContain("rounded-3xl");
  });

  it("lifts on hover and fills the width it is given, on request", async () => {
    const view = open();
    flip(view, "hoverShadow");
    flip(view, "fullWidth");
    await settle();
    const classes = classOf(card(view));
    expect(classes).toContain("hover:shadow-xl");
    expect(classes).toMatch(/(^|\s)w-full(\s|$)/);
  });

  it("adds the reader's own classes to the Panel's list", async () => {
    const view = open();
    const before = classOf(card(view));
    type(view, "className", "max-w-md");
    expect(classOf(card(view))).toContain("max-w-md");
    expect(classOf(card(view))).toContain(before.split(" ")[0]);
  });

  it("changes nothing here when the nested-panel step is forced, because nothing is nested", async () => {
    const view = open();
    const before = classOf(card(view));
    flip(view, "raisedSurface");
    expect(classOf(card(view))).toBe(before);
    expect(onStage(view, "raisedSurface")).toBe(true);
  });
});

/* --------------------------------------------- what the stage says about itself */

describe("what the stage says about itself", () => {
  it("keeps source citations out of every control the reader can see", async () => {
    const view = open();
    for (const item of timelinePanelConfig.fields) {
      if (!onStage(view, item.id)) continue;
      expect(hasCitation(item.label), item.id).toBe(false);
      if (item.kind === "text" && item.placeholder) {
        expect(hasCitation(item.placeholder), item.id).toBe(false);
      }
      if (item.kind === "choice") {
        for (const option of item.options) {
          expect(hasCitation(option.label), `${item.id}:${option.value}`).toBe(false);
        }
      }
    }
    for (const group of timelinePanelConfig.groups) expect(hasCitation(group.title)).toBe(false);
  });

  it("keeps them out of the caption, the reports and the trailing sentence", async () => {
    const view = open();
    expect(hasCitation(caption(view))).toBe(false);
    expect(hasCitation(rowsSaid(view))).toBe(false);
    expect(hasCitation(railSaid(view))).toBe(false);
    expect(hasCitation(stateSaid(view))).toBe(false);
    expect(hasCitation(hint(view))).toBe(false);
  });

  it("says something different for every kind of card it can be", async () => {
    const view = open();
    expect(hint(view)).toContain("Neutral by default");
    await chooseTo(view, "dataset", "nested");
    expect(hint(view)).toContain("44px columns");
    flip(view, "loading");
    await settle();
    expect(hint(view)).toContain("glass overlay");
    choose(view, "loaderType", "skeleton");
    await settle();
    expect(hint(view)).toContain("not a generic card");
    expect(caption(view)).toContain("borrows their geometry");
    flip(view, "loading");
    await chooseTo(view, "dataset", "none");
    expect(hint(view)).toContain("no live region");
    await chooseTo(view, "dataset", "snapshots");
    flip(view, "currentAnchor");
    await settle();
    expect(hint(view)).toContain("nothing is dashed");
    await chooseTo(view, "dataset", "releases");
    expect(onStage(view, "currentAnchor")).toBe(false);
  });

  it("writes its own reports through the current write-back, not the first one", async () => {
    const view = open();
    expect(rowsSaid(view)).toContain("4 rows drawn");
    await chooseTo(view, "dataset", "releases");
    expect(rowsSaid(view)).toContain("5 rows drawn");
    expect(rowsSaid(view)).not.toContain("4 rows drawn");
    await chooseTo(view, "dataset", "single");
    expect(rowsSaid(view)).toContain("1 row drawn");
  });

  it("keeps the caption honest about a card the page has emptied", async () => {
    const view = open();
    expect(caption(view)).toContain("4 rows on a trunk");
    await chooseTo(view, "dataset", "none");
    expect(caption(view)).toContain("Nothing was handed over");
    expect(caption(view)).not.toContain("hang off it with an elbow");
  });

  it("never lets the rail report claim a drawing the component did not make", async () => {
    const view = open();
    flip(view, "trunkDots");
    await settle();
    expect(railSaid(view)).toContain("no rail");
    expect(railSaid(view)).not.toContain("trunk dot");
  });

  it("renders a stage the page can be trusted with, and nothing invented in it", async () => {
    const view = open();
    expect(stage(view).querySelectorAll(SELECTORS.row).length).toBe(4);
    expect(stage(view).querySelector(SELECTORS.rail) === null).toBe(true);
    expect(stage(view).querySelector(SELECTORS.empty) === null).toBe(true);
    expect(((stage(view).lastChild as HTMLElement | null)?.textContent ?? "").length).toBeGreaterThan(60);
  });
});
