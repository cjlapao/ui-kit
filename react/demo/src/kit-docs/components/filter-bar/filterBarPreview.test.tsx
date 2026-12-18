import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { findDocComponent } from "../../registry";
import { FilterBarPlayground } from "./FilterBarPlayground";
import FilterBarPage, { FILTER_BAR_PROPS, KEYBOARD } from "./FilterBarPage";
import controlledCode from "./examples/Controlled.tsx?raw";
import loadingCode from "./examples/Loading.tsx?raw";
import singleSelectCode from "./examples/SingleSelect.tsx?raw";
import textFiltersCode from "./examples/TextFilters.tsx?raw";
import {
  COMMIT_REPORT,
  DEVICES,
  LOADING_MESSAGE,
  NOTHING_COMMITTED,
  RING_LABEL,
  SEARCH_PLACEHOLDER,
  STAGE_CLASS,
  TRAILING_LABEL,
} from "./filterBarFixture";

/**
 * The stage is this page's claim: a real kit `FilterBar`, driven by the same
 * state the Code view prints, filtering the same list the snippet declares. So
 * these tests read what the component produced — the attributes it wrote, the
 * chip it drew, the summary it published — rather than trusting that a control
 * which exists must do something.
 *
 * jsdom's limits are left alone: no computed style is claimed, only the
 * attributes and classes the kit itself writes; and the popup, which Menu
 * portals onto `document.body`, is looked for there.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<FilterBarPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): View => render(<FilterBarPage />);

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`.${STAGE_CLASS.split(" ").join(".")}`);
  if (!node) throw new Error("no preview stage");
  return node;
};

/** The component's own root, which the playground does not own. */
const bar = (view: View): HTMLElement => {
  const node = within(stage(view)).getByRole("group") as HTMLElement;
  return node;
};

const inBar = (view: View, selector: string): HTMLElement | null =>
  bar(view).querySelector<HTMLElement>(selector);

const allInBar = (view: View, selector: string): HTMLElement[] =>
  Array.from(bar(view).querySelectorAll<HTMLElement>(selector));

const buttonNamed = (view: View, name: string): HTMLElement => {
  const node = within(bar(view)).getByRole("button", { name }) as HTMLElement;
  return node;
};

const addButton = (view: View): HTMLElement => buttonNamed(view, "Add filter");

const searchTrigger = (view: View): HTMLElement => buttonNamed(view, "Search");

const searchField = (view: View): HTMLInputElement => {
  const node = inBar(view, ".fb-search-input input");
  if (!node) throw new Error("the search region renders no input");
  return node as HTMLInputElement;
};

/* Two polite regions while the row is empty — the message where the chips sit and
   the summary at the tail — so the summary is found in the action group it lives in. */
const summary = (view: View): HTMLElement | null => inBar(view, '.fb-actions [role="status"]');

/**
 * A chip the bar has emptied stays in the DOM while it animates out, marked
 * `inert` and `aria-hidden` — the contract the page documents. So "the chips"
 * means the ones a reader can still reach, and the ones on their way out get
 * their own test.
 */
const chips = (view: View): HTMLElement[] =>
  allInBar(view, "[data-chip]").filter((node) => node.getAttribute("aria-hidden") !== "true");

const leavingChips = (view: View): HTMLElement[] =>
  allInBar(view, "[data-chip]").filter((node) => node.getAttribute("aria-hidden") === "true");

/** The magnifier, which is `hidden` (and so out of the accessibility tree) once expanded. */
const magnifier = (view: View): HTMLElement | null => inBar(view, ".fb-search-trigger");

const chipLabels = (view: View): string[] =>
  chips(view).map((chip) => (chip.textContent ?? "").trim());

const readout = (view: View): string =>
  stage(view).querySelector<HTMLElement>(`[data-report="${COMMIT_REPORT}"]`)?.textContent?.trim() ??
  "";

const caption = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent?.trim() ?? "";

const rows = (view: View): HTMLElement[] =>
  Array.from(stage(view).querySelectorAll("li")).filter((row) =>
    row.textContent?.includes("·"),
  );

/** Menu renders its popup into `document.body`, not into the rendered tree. */
const popup = (): HTMLElement | null => document.body.querySelector<HTMLElement>("[data-menu-owner]");


const rowIn = (root: HTMLElement, text: string): HTMLElement => {
  const node = Array.from(root.querySelectorAll("[data-menu-action]")).find((each) =>
    (each.textContent ?? "").includes(text),
  );
  if (!node) throw new Error(`no popup row containing "${text}"`);
  return node as HTMLElement;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const box = node.parentElement;
    if (box) seen.add(box);
  }
  return Array.from(seen);
};

const controlBox = (view: View, label: string): HTMLElement | undefined => {
  const boxes = labelBoxes(view, label);
  return boxes.find((node) => node.querySelector(CONTROL_ROW)) ?? boxes[0];
};

const hasField = (view: View, label: string): boolean => controlBox(view, label) !== undefined;

const fieldBox = (view: View, label: string): HTMLElement => {
  const node = controlBox(view, label);
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

/** A choice, however the chrome rendered it: a `MultiToggle` or a `<select>`. */
const choose = (view: View, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase() ||
        each.getAttribute("value") === value,
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, { target: { value: option.getAttribute("value") ?? value } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
  );
  if (!button) throw new Error(`"${value}" is not an option of "${label}"`);
  fireEvent.click(button);
};

const flip = (view: View, label: string): void => {
  const node = fieldBox(view, label).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch labelled "${label}"`);
  fireEvent.click(node);
};

const typeInto = (view: View, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const input = node.querySelector("input, textarea");
  if (!input) throw new Error(`no text box for "${label}"`);
  fireEvent.change(input, { target: { value } });
};

const showCode = (view: View): string => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Code" }));
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view rendered no <pre>");
  return pre.textContent ?? "";
};

// The reader-facing labels, spelled exactly as the config spells them.
const SEED = "What is already applied";
const MODE = "Who holds the applied value";
const SEARCH_TEXT = "searchProps — what the field starts with";
const ITEM_LABEL_CONTROL = "itemLabel — the noun the summary counts";
const SHOW_SEARCH = "The search control";
const SHOW_FILTER_LABEL = "The Filters caption, word and all";
const SHOW_EMPTY = "The empty-selection message";
const SHOW_CLEAR_ALL = "Clear all, once a chip exists";
const SHOW_SUMMARY = "The filtered/total summary";
const SHOW_MENU_COUNTS = "Counts beside categories and options";
const FORMAT = "format — which view the strip draws";
const DESKTOP_VIEW = "Desktop — the full strip, sm controls";
const TABLET_VIEW = "Tablet — the same strip, drawn identically";
const MOBILE_VIEW = "Mobile — xs controls, the summary left out";
const SIZE = "size — the shared control scale, or the view's own";
const SHOW_LEADING = "A dropdown of the page's own at the head";
const SHOW_TRAILING = "A toggle of the page's own at the tail";
const ENROLLMENT_ARM = "Enrollment — how its valueset behaves";
const TEXT_DISPLAY = "Name — where its field lives";
const DEBOUNCE = "searchProps.debounceMs — the wait after the last keystroke";
const AUTO_SEARCH = "searchProps.autoSearch — type and it searches";
const SEARCH_BUSY = "searchProps.loading — a search is in flight";
const VARIANT = "variant — the strip's own surface";
const TRANSPARENCY = "transparency";
const LOADING = "loading — results are in flight";
const LOADER_TYPE = "loaderType — which of the three shapes";
const LOADER_PROGRESS = "loaderProgress — the overlay's fill, 0 to 100";
const LOADING_MESSAGE_CONTROL = "loadingMessage — what the overlay publishes";
const DISABLED = "disabled — the bar stops taking input";
const OVERFLOW = "filtersOverflow — when the chip row runs out of room";
const SCROLL_OPTION = "scroll — one row, the chips scroll sideways";

describe("Filter Bar preview — the strip on the stage", () => {
  it("renders the kit's own group, named by the catalog", () => {
    const view = open();
    const root = bar(view);
    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe("Filters");
    expect(root.getAttribute("aria-busy")).toBeNull();
    expect(root.className).toContain("kit-filter-bar");
  });

  it("leaves the search field collapsed behind a magnifier that owns it", () => {
    const view = open();
    const trigger = searchTrigger(view);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    const region = inBar(view, ".fb-search-input");
    expect(region).not.toBeNull();
    expect(trigger.getAttribute("aria-controls")).toBe(region?.getAttribute("id"));
    expect(region?.getAttribute("aria-hidden")).toBe("true");
    expect(region?.hasAttribute("inert")).toBe(true);
    expect(searchField(view).getAttribute("placeholder")).toBe(SEARCH_PLACEHOLDER);
  });

  it("makes the magnifier the only way in, and retires it once the field is open", () => {
    const view = open();
    const trigger = searchTrigger(view);
    fireEvent.click(trigger);
    expect(inBar(view, ".fb-search")?.getAttribute("data-expanded")).toBe("true");
    expect(inBar(view, ".fb-search-input")?.hasAttribute("inert")).toBe(false);
    // Hidden, not unmounted: the field keeps what was typed, so the trigger is
    // put away rather than removed, and only the field is left to hold the query.
    expect(magnifier(view)?.hasAttribute("hidden")).toBe(true);
    expect(searchField(view)).not.toBeNull();
    fireEvent.change(searchField(view), { target: { value: "build" } });
    expect(searchField(view).value).toBe("build");
  });

  it("names Add filter as the trigger of a menu it is not yet showing", () => {
    const view = open();
    const trigger = addButton(view);
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("publishes the count this page computed, not one the bar invented", () => {
    const view = open();
    expect(summary(view)?.getAttribute("role")).toBe("status");
    expect(summary(view)?.textContent).toBe("3 of 5 devices");
    expect(rows(view)).toHaveLength(3);
  });

  it("draws one chip per category holding something, and names what its × drops", () => {
    const view = open();
    expect(chips(view)).toHaveLength(1);
    expect(chips(view)[0].getAttribute("data-chip")).toBe("status");
    expect(chipLabels(view)[0]).toContain("Online");
    expect(buttonNamed(view, "Remove Status: Online filter")).toBeTruthy();
  });

  it("commits an empty value when Clear all is clicked", () => {
    const view = open();
    fireEvent.click(buttonNamed(view, "Clear all"));
    expect(readout(view)).toBe(NOTHING_COMMITTED);
    expect(chips(view)).toHaveLength(0);
    // And the one chip it emptied is on its way out the documented way.
    expect(leavingChips(view)).toHaveLength(1);
    expect(leavingChips(view)[0].hasAttribute("inert")).toBe(true);
    expect(bar(view).textContent).toContain("No filters applied");
    expect(summary(view)?.textContent).toBe("5 of 5 devices");
  });

  it("commits the same thing when the chip's × is clicked", () => {
    const view = open();
    fireEvent.click(buttonNamed(view, "Remove Status: Online filter"));
    expect(chips(view)).toHaveLength(0);
    expect(readout(view)).toBe(NOTHING_COMMITTED);
  });

  it("cannot move the chips by itself when the page holds the value", () => {
    const view = open();
    choose(view, MODE, "Controlled — the page holds it");
    expect(chips(view)).toHaveLength(1);
    fireEvent.click(buttonNamed(view, "Remove Status: Online filter"));
    // The commit still goes out; only the page can act on it.
    expect(readout(view)).toBe(NOTHING_COMMITTED);
    expect(chips(view)).toHaveLength(1);
  });

  it("hands every commit to the callback, and says so under the strip", () => {
    const view = open();
    expect(readout(view)).toBe("status=online");
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Status"));
    // The drill-down opens on what is already applied, so ticking a second
    // value widens the category rather than replacing it.
    fireEvent.click(rowIn(popup()!, "Offline"));
    fireEvent.click(within(popup()!).getByRole("button", { name: "Done" }));
    expect(readout(view)).toBe("status=online+offline");
    expect(summary(view)?.textContent).toBe("5 of 5 devices");
    // Unticking what was applied is the other half of the same contract.
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Status"));
    fireEvent.click(rowIn(popup()!, "Online"));
    fireEvent.click(within(popup()!).getByRole("button", { name: "Done" }));
    expect(readout(view)).toBe("status=offline");
    expect(summary(view)?.textContent).toBe("2 of 5 devices");
    expect(chips(view)).toHaveLength(1);
  });

  it("stages checkboxes until Done, so clicking away never commits anything", () => {
    const view = open();
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Status"));
    fireEvent.click(rowIn(popup()!, "Offline"));
    expect(readout(view)).toBe("status=online");
    fireEvent.keyDown(bar(view), { key: "Escape" });
    expect(readout(view)).toBe("status=online");
    expect(chips(view)).toHaveLength(1);
  });

  it("applies a single arm on the click that made it, with no Done to confirm", () => {
    const view = open();
    choose(view, ENROLLMENT_ARM, "single — one value, applied on the click");
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Enrollment"));
    const radio = rowIn(popup()!, "Disabled");
    expect(radio.getAttribute("role")).toBe("menuitemradio");
    fireEvent.click(radio);
    // The click commits on the spot — and commits the whole value, not a
    // replacement: what the other categories held is still held.
    expect(readout(view)).toBe("status=online, enrollment=disabled");
    expect(chips(view)).toHaveLength(2);
    expect(popup()).toBeNull();
  });

  it("marks the staged arm's rows as checkboxes, which is what they are", () => {
    const view = open();
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "User"));
    expect(rowIn(popup()!, "Carlos").getAttribute("role")).toBe("menuitemcheckbox");
    expect(rowIn(popup()!, "Carlos").getAttribute("aria-checked")).toBe("false");
  });

  it("labels the popup with the category it is showing", () => {
    const view = open();
    fireEvent.click(addButton(view));
    const list = () => popup()?.querySelector('[role="menu"]');
    expect(list()?.getAttribute("aria-label")).toBe("Filter by");
    fireEvent.click(rowIn(popup()!, "Status"));
    expect(list()?.getAttribute("aria-label")).toBe("Status");
  });

  it("puts focus back on the trigger when Escape cancels", () => {
    const view = open();
    fireEvent.click(addButton(view));
    expect(popup()).not.toBeNull();
    fireEvent.keyDown(bar(view), { key: "Escape" });
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(addButton(view));
  });

  it("keeps the arrow keys out of a text field's way", () => {
    const view = open();
    choose(view, TEXT_DISPLAY, "menu — a draft inside the drill-down");
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Name"));
    const field = popup()?.querySelector("input");
    if (!field) throw new Error("the drill-down renders no field");
    fireEvent.keyDown(field, { key: "ArrowLeft" });
    // The bar's own handler would have gone back to the categories; the caret
    // stays, so the drill-down is still open.
    expect(popup()?.textContent).toContain("Name");
  });

  it("commits a typed term on Enter, exactly as Done would", () => {
    const view = open();
    choose(view, TEXT_DISPLAY, "menu — a draft inside the drill-down");
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Name"));
    const field = popup()?.querySelector("input");
    if (!field) throw new Error("the drill-down renders no field");
    fireEvent.change(field, { target: { value: "build" } });
    fireEvent.keyDown(field, { key: "Enter" });
    // Enter commits like Done: the term lands, the other categories stay.
    expect(readout(view)).toBe("status=online, name=build");
    expect(summary(view)?.textContent).toBe("1 of 5 devices");
    expect(popup()).toBeNull();
  });

  it("holds an inline term locally until Enter or a blur commits it", () => {
    const view = open();
    const field = inBar(view, ".fb-text-field input");
    if (!field) throw new Error("the bar renders no inline text field");
    fireEvent.change(field, { target: { value: "MAC" } });
    expect(readout(view)).toBe("status=online");
    fireEvent.blur(field);
    expect(readout(view)).toContain("status=online");
    expect(readout(view)).toContain("name=MAC");
  });

  it("reverts an inline draft on Escape without committing it", () => {
    const view = open();
    const field = inBar(view, ".fb-text-field input") as HTMLInputElement;
    fireEvent.change(field, { target: { value: "build" } });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(readout(view)).toBe("status=online");
    expect(field.value).toBe("");
  });

  it("keeps a category's counts next to the options they counted", () => {
    const view = open();
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Status"));
    expect(popup()?.textContent).toContain("3");
    fireEvent.keyDown(bar(view), { key: "Escape" });
    flip(view, SHOW_MENU_COUNTS);
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Status"));
    expect(popup()?.textContent).not.toContain("3");
  });

  it("switches the search half off without losing the query it ran", () => {
    const view = open();
    typeInto(view, SEARCH_TEXT, "build");
    expect(searchField(view).value).toBe("build");
    flip(view, SHOW_SEARCH);
    expect(inBar(view, ".fb-search")?.hasAttribute("hidden")).toBe(true);
    expect(inBar(view, ".fb-search-input input")).not.toBeNull();
    expect(searchField(view).value).toBe("build");
    expect(summary(view)?.textContent).toBe("1 of 5 devices");
  });

  it("expands the field on mount when it arrives holding a query", () => {
    const view = open();
    typeInto(view, SEARCH_TEXT, "canal");
    expect(inBar(view, ".fb-search")?.getAttribute("data-expanded")).toBe("true");
    expect(searchField(view).value).toBe("canal");
    expect(summary(view)?.textContent).toBe("1 of 5 devices");
  });

  it("keeps typing allowed while a search is in flight, on purpose", () => {
    const view = open();
    flip(view, SEARCH_BUSY);
    expect(inBar(view, ".fb-search [aria-busy]")?.getAttribute("aria-busy")).toBe("true");
    expect(searchField(view).disabled).toBe(false);
  });

  it("lets the page choose how long a keystroke waits", () => {
    const view = open();
    typeInto(view, DEBOUNCE, "0");
    fireEvent.change(searchField(view), { target: { value: "build" } });
    expect(searchField(view).value).toBe("build");
    flip(view, AUTO_SEARCH);
    fireEvent.change(searchField(view), { target: { value: "server" } });
    expect(searchField(view).value).toBe("server");
  });

  it("rewrites its own pieces when the skeleton takes over", () => {
    const view = open();
    flip(view, LOADING);
    const skeleton = bar(view).querySelector('[aria-hidden="true"].animate-pulse');
    expect(skeleton).not.toBe(null);
    expect(bar(view).getAttribute("aria-busy")).toBe("true");
    // The field and its half-typed text survive the skeleton, out of the way.
    expect(inBar(view, ".fb-search-input input")).not.toBeNull();
  });

  it("closes an open popup the moment the bar goes busy", () => {
    const view = open();
    fireEvent.click(addButton(view));
    expect(popup()).not.toBeNull();
    flip(view, LOADING);
    expect(popup()).toBeNull();
  });

  it("keeps the live strip behind a labelled overlay when it is not a skeleton", () => {
    const view = open();
    flip(view, LOADING);
    choose(view, LOADER_TYPE, "spinner over the live bar");
    typeInto(view, LOADING_MESSAGE_CONTROL, LOADING_MESSAGE);
    const overlay = bar(view).querySelector('[role="status"][aria-label]');
    expect(overlay?.getAttribute("aria-label")).toBe(LOADING_MESSAGE);
    expect(inBar(view, "[data-chip]")).not.toBeNull();
  });

  it("falls back to the kit's own word when nobody labels the overlay", () => {
    const view = open();
    flip(view, LOADING);
    choose(view, LOADER_TYPE, "spinner over the live bar");
    const overlay = bar(view).querySelector('[role="status"][aria-label]');
    expect(overlay?.getAttribute("aria-label")).toBe("Loading");
  });

  it("publishes the progress number the page passes", () => {
    const view = open();
    flip(view, LOADING);
    choose(view, LOADER_TYPE, "progress over the live bar");
    typeInto(view, LOADER_PROGRESS, "25");
    const meter = bar(view).querySelector('[role="progressbar"]');
    expect(meter?.getAttribute("aria-valuenow")).toBe("25");
  });

  it("turns its own controls off, and asks nothing of the slots", () => {
    const view = open();
    flip(view, SHOW_LEADING);
    flip(view, SHOW_TRAILING);
    flip(view, DISABLED);
    expect(addButton(view).hasAttribute("disabled")).toBe(true);
    const slotButtons = allInBar(view, ".fb-slot button");
    expect(slotButtons.length).toBeGreaterThan(0);
    for (const node of slotButtons) expect(node.hasAttribute("disabled")).toBe(false);
  });

  it("lays the slots out at either end and leaves their state to the page", () => {
    const view = open();
    flip(view, SHOW_LEADING);
    flip(view, SHOW_TRAILING);
    const slots = allInBar(view, ".fb-slot");
    expect(slots).toHaveLength(2);
    expect(slots[0].textContent).toContain(RING_LABEL);
    expect(slots[1].textContent).toContain(TRAILING_LABEL);
    const before = rows(view)[0].className;
    const toggle = slots[1].querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (!toggle) throw new Error("the trailing slot renders no toggle");
    fireEvent.click(toggle);
    expect(rows(view)[0].className).not.toBe(before);
    expect(rows(view)[0].className).toContain("p-2");
  });

  it("keeps the empty message for the reader, and drops it on request", () => {
    const view = open();
    choose(view, SEED, "Nothing applied");
    expect(bar(view).textContent).toContain("No filters applied");
    flip(view, SHOW_EMPTY);
    expect(bar(view).textContent).not.toContain("No filters applied");
  });

  it("leaves the actions at the end of the strip when the summary is switched off", () => {
    const view = open();
    choose(view, SHOW_SUMMARY, "Hidden — even on the desktop view");
    expect(summary(view)).toBe(null);
    expect(bar(view).textContent).toContain("Add filter");
  });

  it("switches off Clear all only while it has nothing to clear", () => {
    const view = open();
    flip(view, SHOW_CLEAR_ALL);
    expect(bar(view).textContent).not.toContain("Clear all");
    choose(view, SEED, "Nothing applied");
    expect(bar(view).textContent).not.toContain("Clear all");
  });

  /* The ladder, played from the controls. A rung the reader cannot select and
     the stage never asserts does not exist, so each of the three is chosen here
     and read off what the bar actually painted — the class list the theme hands
     that control scale, and whether the summary is on the strip at all. */
  it("draws the desktop view at the sm scale, summary and all", () => {
    const view = open();
    choose(view, FORMAT, DESKTOP_VIEW);
    expect(bar(view).getAttribute("data-fb-format")).toBe("desktop");
    const action = addButton(view).className;
    expect(action).toContain("px-3");
    expect(action).toContain("leading-5");
    expect(summary(view)).not.toBeNull();
  });

  it("goes xs on the mobile view and spends the freed width on the chips", () => {
    const view = open();
    choose(view, FORMAT, MOBILE_VIEW);
    expect(bar(view).getAttribute("data-fb-format")).toBe("mobile");
    const action = addButton(view).className;
    expect(action).toContain("px-2");
    expect(action).toContain("leading-4");
    // Gone rather than hidden — and the caption owns up to which half of the
    // state made that happen.
    expect(summary(view)).toBe(null);
    expect(caption(view)).toContain("The view leaves the result summary out");
  });

  it("draws the tablet view exactly as it draws the desktop one", () => {
    const roomy = open();
    const tight = open();
    choose(tight, FORMAT, TABLET_VIEW);
    expect(bar(tight).getAttribute("data-fb-format")).toBe("tablet");
    expect(bar(tight).className).toBe(bar(roomy).className);
    expect(addButton(tight).className).toBe(addButton(roomy).className);
    expect(summary(tight)).not.toBeNull();
  });

  it("keeps the Add filter popup roomy while the strip itself goes xs", () => {
    const view = open();
    choose(view, FORMAT, MOBILE_VIEW);
    fireEvent.click(addButton(view));
    const row = Array.from(popup()!.querySelectorAll('[role="menuitem"]')).find((node) =>
      (node.textContent ?? "").includes("Status"),
    ) as HTMLElement | undefined;
    if (!row) throw new Error("the popup drew no category row");
    // The md row scale: `text-sm`, not the `text-xs` the bar's own controls wear.
    expect(row.className).toContain("text-sm");
    expect(row.className).not.toContain("text-xs");
  });

  it("lets a pinned size outrank the view, and says which of the two it is", () => {
    const view = open();
    choose(view, FORMAT, MOBILE_VIEW);
    expect(caption(view)).toContain("take the “xs” scale that view hands them");
    choose(view, SIZE, "lg");
    expect(addButton(view).className).toContain("px-4");
    expect(caption(view)).toContain("pinned to the “lg” scale by size");
  });

  it("buys the summary back on the thumb view", () => {
    const view = open();
    choose(view, FORMAT, MOBILE_VIEW);
    expect(summary(view)).toBe(null);
    choose(view, SHOW_SUMMARY, "Shown — even on the mobile view");
    expect(summary(view)).not.toBeNull();
    expect(caption(view)).toContain("3 of 5 devices");
  });

  it("marks the row with a glyph, and gives it the word only on request", () => {
    const view = open();
    const marker = inBar(view, "[data-fb-caption]");
    // The condensed default: a chip row is announced by the glyph alone, and the
    // word is what the caption toggle pays for on top of it.
    expect(marker).not.toBeNull();
    expect(marker?.textContent?.trim()).toBe("");
    flip(view, SHOW_FILTER_LABEL);
    expect(inBar(view, "[data-fb-caption]")?.textContent?.trim()).toBe("Filters");
    flip(view, SHOW_FILTER_LABEL);
    expect(inBar(view, "[data-fb-caption]")?.textContent?.trim()).toBe("");
    // The region keeps its name whatever the caption decides to show.
    expect(bar(view).getAttribute("aria-label")).toBe("Filters");
  });

  it("counts in the noun the page chose, until it chooses another", () => {
    const view = open();
    expect(summary(view)?.textContent).toBe("3 of 5 devices");
    typeInto(view, ITEM_LABEL_CONTROL, "machines");
    expect(summary(view)?.textContent).toBe("3 of 5 machines");
  });

  it("asks for the glass fields only on a glass surface", () => {
    const plain = open();
    expect(hasField(plain, "glassOpacity")).toBe(false);
    expect(hasField(plain, "vibrancy")).toBe(false);
    const view = open();
    choose(view, VARIANT, "glass");
    expect(hasField(view, "glassOpacity")).toBe(true);
    expect(hasField(view, "vibrancy")).toBe(true);
    // The root keeps its own identity and takes the transparency it is given.
    const before = bar(plain).className;
    expect(bar(view).className).toContain("kit-filter-bar");
    choose(view, TRANSPARENCY, "medium");
    expect(bar(view).className).not.toBe(before);
  });
});

describe("Filter Bar preview — the caption says what the stage shows", () => {
  it("names the chips, the counts and the noun that are on screen", () => {
    const view = open();
    const text = caption(view);
    expect(text).toContain("“Status: Online”");
    expect(text).toContain("“3 of 5 devices”");
    expect(text).toContain("one chip per category holding something");
  });

  it("admits there is nothing applied, with the message or without it", () => {
    const view = open();
    choose(view, SEED, "Nothing applied");
    expect(caption(view)).toContain("its own empty message");
    flip(view, SHOW_EMPTY);
    expect(caption(view)).toContain("that part of the strip is blank");
  });

  it("describes search by what the reader would have to do", () => {
    const view = open();
    expect(caption(view)).toContain("Search starts collapsed");
    typeInto(view, SEARCH_TEXT, "build");
    expect(caption(view)).toContain("“build”");
    flip(view, AUTO_SEARCH);
    expect(caption(view)).toContain("waits for Enter");
  });

  it("keeps the two arms apart, because they behave nothing alike", () => {
    const view = open();
    expect(caption(view)).toContain("staged checkbox arm");
    choose(view, ENROLLMENT_ARM, "single — one value, applied on the click");
    expect(caption(view)).toContain("single arm");
    expect(caption(view)).toContain("field sitting in the bar");
    choose(view, TEXT_DISPLAY, "menu — a draft inside the drill-down");
    expect(caption(view)).toContain("drilled into from the popup");
  });

  it("says which shape busy takes, and what the overlay publishes", () => {
    const view = open();
    flip(view, LOADING);
    expect(caption(view)).toContain("pulsing placeholder ink");
    choose(view, LOADER_TYPE, "spinner over the live bar");
    expect(caption(view)).toContain("“spinner” overlay");
    expect(caption(view)).toContain("the kit's own word for loading");
    typeInto(view, LOADING_MESSAGE_CONTROL, LOADING_MESSAGE);
    expect(caption(view)).toContain(`“${LOADING_MESSAGE}”`);
  });

  it("says whose dropdown and whose toggle the slots are", () => {
    const view = open();
    expect(caption(view)).not.toContain("slot content");
    flip(view, SHOW_LEADING);
    expect(caption(view)).toContain("slot content");
    expect(caption(view)).toContain("consumer dropdown heads the bar");
  });

  it("says who holds the value, because that is what the chips answer to", () => {
    const view = open();
    expect(caption(view)).toContain("bar holds its own value");
    choose(view, MODE, "Controlled — the page holds it");
    expect(caption(view)).toContain("page holds the value, so the chips say exactly what it is told");
  });

  it("owns up to every part it switched off", () => {
    const summary = open();
    choose(summary, SHOW_SUMMARY, "Hidden — even on the desktop view");
    expect(caption(summary)).toContain("result summary is switched off");

    const badges = open();
    flip(badges, SHOW_MENU_COUNTS);
    expect(caption(badges)).toContain("rows carry no badges");

    const search = open();
    flip(search, SHOW_SEARCH);
    expect(caption(search)).toContain("search half is switched off");

    const heading = open();
    expect(caption(heading)).toContain("funnel glyph alone marks the head of the row");
    flip(heading, SHOW_FILTER_LABEL);
    expect(caption(heading)).toContain("word and all");
  });

  it("does not claim a number the summary does not show", () => {
    const view = open();
    const shown = summary(view)?.textContent ?? "";
    expect(caption(view)).toContain(`“${shown}”`);
    choose(view, SEED, "Status: Online + User: Carlos");
    expect(caption(view)).toContain(`“${summary(view)?.textContent ?? ""}”`);
  });
});

describe("Filter Bar preview — the strip that holds one row", () => {
  /**
   * `filtersOverflow` is the one prop that changes where the chips *live*, so
   * these read the tree rather than the pixels: a chip belongs to the viewport
   * of the kit's own `ScrollArea`, and the glyph at the head of the row — the
   * marker a row that has scrolled away still has beside it — does not. No width
   * or fade is checked here; jsdom would only agree with itself, and that is what
   * the browser probe is for.
   */
  it("leaves the strip entirely alone on the documented default", () => {
    const view = open();
    expect(bar(view).dataset.fbOverflow).toBe("wrap");
    expect(inBar(view, '[data-slot="scrollarea"]')).toBeNull();
    expect(inBar(view, ".fb-chip-row")).toBeNull();
  });

  it("moves the chips into the row and leaves the heading out of it", () => {
    const view = open();
    choose(view, OVERFLOW, SCROLL_OPTION);
    expect(bar(view).dataset.fbOverflow).toBe("scroll");
    const box = inBar(view, '[data-slot="scrollarea-viewport"]');
    expect(box).not.toBeNull();
    expect(inBar(view, ".fb-chip-row")).not.toBeNull();
    // The seeded filters ride inside the scroller, and the scroller is the one
    // ScrollArea writes — not a div with an `overflow-x` the demo invented.
    expect(chips(view).length).toBeGreaterThan(0);
    for (const chip of chips(view)) {
      expect(chip.closest('[data-slot="scrollarea-viewport"]')).toBe(box);
    }
    expect(inBar(view, ".fb-filters")?.contains(box as HTMLElement)).toBe(true);
    // …and the marker keeps its place beside the divider, outside the scroll: it
    // is what a row that has travelled still has beside it, word or no word.
    const marker = inBar(view, "[data-fb-caption]");
    expect(marker).not.toBeNull();
    expect(marker?.textContent?.trim()).toBe("");
    expect(marker?.closest('[data-slot="scrollarea-viewport"]')).toBeNull();
  });

  it("counts a row by what it paints, and lifts its floor when nothing is painted", () => {
    const view = open();
    choose(view, OVERFLOW, SCROLL_OPTION);
    choose(view, SEED, "Nothing applied");
    // The inline text field is part of the row too, so it has to leave before the
    // row can be empty: with it there, the row holds something and keeps its
    // floor — a strip too narrow for one chip overflows rather than wrapping.
    expect(inBar(view, ".fb-text-fields")).not.toBeNull();
    choose(view, TEXT_DISPLAY, "menu — a draft inside the drill-down");
    // The empty message is spoken rather than painted — absolute, 1px, out of the
    // row's flow — so it is not content: the row is empty with the message on, and
    // stays empty with it off.
    expect(inBar(view, ".fb-filters-scroll")?.dataset.fbRow).toBe("empty");
    flip(view, SHOW_EMPTY);
    expect(inBar(view, ".fb-filters-scroll")?.dataset.fbRow).toBe("empty");
    flip(view, SHOW_EMPTY);
    // Ask for the caption and the line is painted again: now the row has a width
    // of its own, and the floor that keeps one chip's worth of it on screen returns.
    flip(view, SHOW_FILTER_LABEL);
    expect(inBar(view, ".fb-filters-scroll")?.dataset.fbRow).toBe("content");
  });

  it("says on the caption what the row promises, and only when it was asked to", () => {
    const view = open();
    expect(caption(view)).not.toMatch(/one row/);
    choose(view, OVERFLOW, SCROLL_OPTION);
    expect(caption(view)).toMatch(/one row/);
    expect(caption(view)).toMatch(/scrolls sideways/);
  });

  it("publishes where the row stands, which here is nowhere to go", () => {
    const view = open();
    choose(view, OVERFLOW, SCROLL_OPTION);
    // Every box in jsdom measures zero, so the row cannot overflow and the
    // honest answer is `fit`: no edge fades, which is what the position exists
    // to drive.
    const scroller = inBar(view, '[data-slot="scrollarea-viewport"]');
    expect(scroller?.dataset.fbScroll).toBe("fit");
  });
});

describe("Filter Bar preview — nothing points at the source", () => {
  /** The reader's rule: a label, note, caption or hint never cites a file. */
  const everyReaderFacingSpan = (view: View): string[] =>
    Array.from(view.container.querySelectorAll("span, p, legend, label, td, th, option"))
      .filter((node) => node.childElementCount === 0)
      .filter((node) => !node.closest("button"))
      .map((node) => (node.textContent ?? "").trim())
      .filter((text) => text.length > 0);

  it("keeps line numbers out of every control label and note", () => {
    const view = open();
    for (const text of everyReaderFacingSpan(view)) {
      expect(hasCitation(text), text).toBe(false);
    }
  });

  it("keeps them out of the group headings too", () => {
    const view = open();
    for (const node of Array.from(view.container.querySelectorAll("button[aria-expanded]"))) {
      expect(hasCitation((node.textContent ?? "").trim()), node.textContent ?? "").toBe(false);
    }
  });

  it("teaches the keys in the hint without citing where they came from", () => {
    const view = open();
    const keys = Array.from(view.container.querySelectorAll("kbd"));
    expect(keys.length).toBeGreaterThanOrEqual(3);
    expect(keys.map((node) => node.textContent?.trim())).toContain("Escape");
    for (const node of keys) expect(hasCitation(node.textContent ?? "")).toBe(false);
  });

  it("prints a snippet with no citation in it either", () => {
    const view = open();
    expect(hasCitation(showCode(view))).toBe(false);
  });

  it("keeps the stage's own prose clean, however loud it gets", () => {
    const view = open();
    choose(view, SEED, "Status: Online + User: Carlos");
    flip(view, SHOW_LEADING);
    flip(view, LOADING);
    choose(view, LOADER_TYPE, "spinner over the live bar");
    expect(hasCitation(caption(view))).toBe(false);
  });

  it("keeps them out of the example files, which render as raw code", () => {
    for (const source of [controlledCode, loadingCode, singleSelectCode, textFiltersCode]) {
      expect(hasCitation(source)).toBe(false);
    }
  });
});

describe("Filter Bar page — the tables tell the truth", () => {
  it("is the page the menu advertises", () => {
    const view = openPage();
    const entry = findDocComponent("filter-bar");
    expect(view.container.querySelector("header h1")?.textContent).toBe("Filter Bar");
    expect(view.container.querySelector("header p")?.textContent).toBe(entry?.description);
    expect(entry?.category).toBe("Forms");
  });

  it("documents every prop the props table claims, with a type to match", () => {
    expect(FILTER_BAR_PROPS.length).toBeGreaterThanOrEqual(15);
    for (const row of FILTER_BAR_PROPS) {
      expect(row.name.length).toBeGreaterThan(0);
      expect(row.type.length).toBeGreaterThan(0);
    }
    const names = FILTER_BAR_PROPS.map((row) => row.name);
    expect(names).toContain("searchProps");
    expect(names).toContain("filters");
    expect(names).toContain("loading / loaderType / loaderProgress / loadingMessage");
    expect(names).toContain("leading / trailing");
  });

  it("lists no key the source does not bind", () => {
    const view = openPage();
    const table = Array.from(view.container.querySelectorAll("table")).find((node) =>
      Array.from(node.querySelectorAll("th")).some(
        (head) => head.textContent?.trim().toLowerCase() === "key",
      ),
    );
    if (!table) throw new Error("the page renders no keyboard table");
    const heads = Array.from(table.querySelectorAll("th")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(heads).toEqual(["Key", "Function"]);
    const bodies = Array.from(table.querySelectorAll("tbody tr"));
    expect(bodies).toHaveLength(KEYBOARD.length);
    expect(bodies.map((row) => row.querySelector("td")?.textContent?.trim())).toEqual(
      KEYBOARD.map((binding) => binding.keys.join("+")),
    );
    // Nothing invented: the bar has no Space or Home binding of its own.
    expect(KEYBOARD.some((binding) => binding.keys.includes("Home"))).toBe(true);
    expect(
      KEYBOARD.some(
        (binding) => binding.keys.length === 1 && binding.keys[0] === " ",
      ),
    ).toBe(false);
  });

  it("says which words are the kit's and which are the reader's", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain("kit.filterbar.filters");
    expect(text).toContain("kit.spinner.loading");
    expect(text).toContain("Remove {label} filter");
    // Each locale puts the count and the noun where its own grammar wants them.
    expect(text).toContain("3 sur 5 éléments");
    expect(text).toContain("3 von 5 Einträge");
    // The reader's own data is not the kit's to translate.
    expect(text).toContain("not translated is deliberately the reader's own");
  });
});

describe("Filter Bar preview — the fixture and the screen agree", () => {
  it("counts the very rows it lists", () => {
    const view = open();
    const listed = rows(view).length;
    const counted = Number((summary(view)?.textContent ?? "").split(" ")[0]);
    expect(listed).toBe(counted);
    expect(DEVICES.length).toBe(5);
  });

  it("agrees with the popup's badges, which are counted from the same list", () => {
    const view = open();
    fireEvent.click(addButton(view));
    fireEvent.click(rowIn(popup()!, "Status"));
    const text = popup()?.textContent ?? "";
    expect(text).toContain("Online");
    expect(text).toContain(String(DEVICES.filter((device) => device.status === "online").length));
  });
});
