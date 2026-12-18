import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { TagPickerPlayground } from "./TagPickerPlayground";
import TagPickerPage from "./TagPickerPage";
import { tagPickerConfig } from "./tagPickerPlayground";
import {
  CHEVRON_SELECTOR,
  LIST_REPORT,
  NEW_WORD,
  PILLS_REPORT,
  POPUP_SELECTOR,
  SEARCH_REPORT,
  STAGE_CLASS,
  TAG_WORD,
  TRIGGER_REPORT,
} from "./tagPickerFixture";

/**
 * The stage is this page's claim about what a TagPicker does to the document, so every
 * test asks the DOM rather than the props: whether the field body is interactive at all,
 * where the popup actually lives, how many rows answered `aria-selected`, what a
 * keystroke did to the cursor, how many pills were painted against how many ids are in
 * `value`, and which words on the screen came from the kit.
 *
 * Four things could not be read off a prop list and are why this file exists: the field
 * body is a plain div and only the chevron is a button; the popup is a portal the caller
 * cannot open or name; every row answers `aria-selected`, `false` included, and the
 * listbox answers `aria-multiselectable="false"` rather than staying quiet; and a
 * confirmed creation lands in the caller's array as raw text, which is the only place a
 * free-text value ever lives.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<TagPickerPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

/** The field body — a div, and the only div in the stage carrying a cursor class. */
const fieldBox_ = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>("div[class*='cursor-']");
  if (!node) throw new Error("the stage renders no field body");
  return node;
};

const chevron = (view: View): HTMLButtonElement => {
  const node = stage(view).querySelector<HTMLButtonElement>(CHEVRON_SELECTOR);
  if (!node) throw new Error("the stage renders no chevron button");
  return node;
};

/** The popup the reader just opened — the most recently portalled one in the document. */
const freshestPopup = (): HTMLElement | null => {
  const all = document.querySelectorAll<HTMLElement>(POPUP_SELECTOR);
  return all.length > 0 ? (all[all.length - 1] as HTMLElement) : null;
};

/** Click whatever the reader would click, then ask for one more reading. */
const nudge = (view: View): void => {
  // The field lights its first row from an effect of its own, one commit after the
  // popup appears, so a reading taken the instant the click lands is already stale.
  // One more keystroke the component ignores is what asks the stage to read again.
  const box = freshestPopup()?.querySelector('input[role="combobox"]');
  fireEvent.keyDown(box ?? chevron(view), { key: "Shift" });
};

const clickField = (view: View): void => {
  fireEvent.click(fieldBox_(view));
  nudge(view);
};

const clickChevron = (view: View): void => {
  fireEvent.click(chevron(view));
  nudge(view);
};

/** The popup is a portal on `document.body`, so it is not under the stage. */
const popup = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(POPUP_SELECTOR);

const mustPopup = (): HTMLElement => {
  const node = popup();
  if (!node) throw new Error("the popup is not in the document");
  return node;
};

const list = (): HTMLElement => {
  const node = mustPopup().querySelector<HTMLElement>('[role="listbox"]');
  if (!node) throw new Error("the popup holds no listbox");
  return node;
};

const options = (): HTMLElement[] =>
  Array.from(mustPopup().querySelectorAll<HTMLElement>('[role="option"]'));

/** The rows that are real options — the Create row is a `role="option"` too. */
const rows = (): HTMLElement[] =>
  options().filter((row) => !(row.textContent ?? "").trim().startsWith("Create"));

const createRow = (): HTMLElement | undefined =>
  options().find((row) => (row.textContent ?? "").trim().startsWith("Create"));

const row = (title: string): HTMLElement => {
  const node = rows().find((each) => (each.textContent ?? "").includes(title));
  if (!node) throw new Error(`no option for "${title}"`);
  return node;
};

const searchBox = (): HTMLInputElement => {
  const node = mustPopup().querySelector<HTMLInputElement>('input[role="combobox"]');
  if (!node) throw new Error("the popup holds no combobox input");
  return node;
};

const cursorId = (): string | null => searchBox().getAttribute("aria-activedescendant");

const type = (value: string): void => {
  fireEvent.change(searchBox(), { target: { value } });
};

const press = (key: string): boolean => fireEvent.keyDown(searchBox(), { key });

const labelUnderCursor = (): string => {
  const id = cursorId();
  const node = id ? options().find((each) => each.id === id) : undefined;
  return (node?.textContent ?? "(nothing)").trim();
};

const pills = (view: View): HTMLElement[] => {
  const wrap = fieldBox_(view).querySelector<HTMLElement>(
    "span[class*='flex-1'][class*='flex-wrap']",
  );
  if (!wrap) return [];
  return Array.from(wrap.children).filter(
    (child) => child.tagName === "SPAN",
  ) as HTMLElement[];
};

const pillLabels = (view: View): string[] =>
  pills(view).map((pill) => (pill.textContent ?? "").trim());

const removeButtons = (view: View): HTMLButtonElement[] =>
  Array.from(
    fieldBox_(view).querySelectorAll<HTMLButtonElement>('button[aria-label^="Remove "]'),
  );

const moreButton = (view: View): HTMLButtonElement | null =>
  fieldBox_(view).querySelector<HTMLButtonElement>('button[aria-label^="Show "]');

const classListOf = (node: Element): string[] =>
  (node.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);

const hasToken = (node: Element, name: string): boolean =>
  classListOf(node).includes(name);

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

// ── The controls, addressed by the label they show ───────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = tagPickerConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const holder = node.parentElement;
    if (holder) seen.add(holder);
  }
  return Array.from(seen);
};

const control = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const boxes = labelBoxes(view, label);
  const node = boxes.find((each) => each.querySelector(CONTROL_ROW)) ?? boxes[0];
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, labelOf(id)).length > 0;

const suits = (node: HTMLElement, wanted: string): boolean => {
  const text = (node.textContent ?? "").trim();
  const wanted_ = wanted.toLowerCase();
  return (
    text === wanted ||
    text.toLowerCase() === wanted_ ||
    text.toLowerCase().startsWith(`${wanted_} —`) ||
    node.getAttribute("aria-label")?.toLowerCase() === wanted_ ||
    node.getAttribute("title")?.toLowerCase() === wanted_
  );
};

const choose = (view: View, id: string, wanted: string): void => {
  const node = control(view, id);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) => each.getAttribute("value") === wanted || suits(each, wanted),
    );
    if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? wanted },
    });
    return;
  }
  const btn = Array.from(node.querySelectorAll("button")).find((each) =>
    suits(each, wanted),
  );
  if (!btn) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(btn);
};

const flip = (view: View, id: string): void => {
  const node = control(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch for "${id}"`);
  fireEvent.click(node);
};

const write = (view: View, id: string, value: string): void => {
  const node = control(view, id).querySelector("input, textarea");
  if (!node) throw new Error(`no box for "${id}"`);
  fireEvent.change(node, { target: { value } });
};

const swatch = (view: View, id: string, tone: string): void => {
  const node = Array.from(control(view, id).querySelectorAll("button")).find(
    (each) =>
      each.getAttribute("aria-label")?.toLowerCase() === tone.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === tone.toLowerCase(),
  );
  if (!node) throw new Error(`no ${tone} swatch under "${id}"`);
  fireEvent.click(node);
};

// ── The field before anyone opens it ─────────────────────────────────────────

describe("the field before anyone opens it", () => {
  it("is a plain div, and the only thing a keyboard can reach is the chevron", () => {
    const view = open();
    const body = fieldBox_(view);
    expect(body.tagName).toBe("DIV");
    expect(body.hasAttribute("role")).toBe(false);
    expect(body.hasAttribute("tabindex")).toBe(false);
    expect(chevron(view).tagName).toBe("BUTTON");
    expect(chevron(view).getAttribute("aria-label")).toBe("Toggle options");
    expect(chevron(view).getAttribute("aria-haspopup")).toBe("listbox");
    expect(chevron(view).getAttribute("aria-expanded")).toBe("false");
    expect(chevron(view).hasAttribute("aria-controls")).toBe(false);
  });

  it("says so in the stage's own words", () => {
    const view = open();
    const said = report(view, TRIGGER_REPORT);
    expect(said).toContain("the field itself is a plain div");
    expect(said).toContain('aria-expanded="false"');
    expect(said).toContain("aria-controls only appears while the popup is open");
  });

  it("paints one pill per id in value, each with its own named remove button", () => {
    const view = open();
    expect(pillLabels(view)).toEqual(["prod", "staging"]);
    expect(removeButtons(view).map((node) => node.getAttribute("aria-label"))).toEqual([
      "Remove prod",
      "Remove staging",
    ]);
    expect(report(view, PILLS_REPORT)).toContain("2 pills painted for 2 ids");
  });

  it("holds no popup and says the chevron is the only thing that can make one", () => {
    const view = open();
    expect(popup()).toBe(null);
    expect(report(view, LIST_REPORT)).toContain("there is no popup in the document");
    expect(report(view, SEARCH_REPORT)).toContain(
      "the search box does not exist until the popup does",
    );
  });

  it("with nothing in value it paints no pill and speaks the kit's placeholder", () => {
    const view = open();
    write(view, "pickedCount", "0");
    expect(pills(view)).toHaveLength(0);
    expect(fieldBox_(view).textContent).toContain("Select…");
    expect(report(view, PILLS_REPORT)).toContain(
      'the kit’s placeholder word “Select…”',
    );
  });

  it("takes the caller's word for it when placeholder is filled in", () => {
    const view = open();
    write(view, "pickedCount", "0");
    write(view, "placeholder", "Pick a target");
    expect(fieldBox_(view).textContent).toContain("Pick a target");
    expect(report(view, PILLS_REPORT)).toContain(
      'the caller’s placeholder word “Pick a target”',
    );
  });
});

describe("opening it", () => {
  it("puts the popup on document.body, not inside the field", () => {
    const view = open();
    clickChevron(view);
    const node = mustPopup();
    expect(stage(view).contains(node)).toBe(false);
    expect(node.parentElement).toBe(document.body);
    expect(chevron(view).getAttribute("aria-expanded")).toBe("true");
  });

  it("opens from the chevron’s own key, which is ArrowDown and nothing else", () => {
    const view = open();
    expect(fireEvent.keyDown(chevron(view), { key: "ArrowUp" })).toBe(true);
    expect(popup()).toBe(null);
    expect(fireEvent.keyDown(chevron(view), { key: "ArrowDown" })).toBe(false);
    expect(popup() === null).toBe(false);
    expect(chevron(view).getAttribute("aria-expanded")).toBe("true");
  });

  it("names the listbox through aria-controls only while it is open", () => {
    const view = open();
    clickChevron(view);
    const named = chevron(view).getAttribute("aria-controls");
    expect(named).toBeTruthy();
    expect(list().id).toBe(named);
    clickChevron(view);
    expect(chevron(view).hasAttribute("aria-controls")).toBe(false);
  });

  it("gives the list a name, a role and a multiselect answer", () => {
    const view = open();
    clickChevron(view);
    expect(list().getAttribute("role")).toBe("listbox");
    expect(list().getAttribute("aria-label")).toBe("Options");
    expect(list().getAttribute("aria-multiselectable")).toBe("true");
  });

  it("asks the search box to complete a list, in the kit's words", () => {
    const view = open();
    clickChevron(view);
    const box = searchBox();
    expect(box.getAttribute("role")).toBe("combobox");
    expect(box.getAttribute("aria-label")).toBe("Search tags");
    expect(box.getAttribute("aria-autocomplete")).toBe("list");
    expect(box.getAttribute("placeholder")).toBe("Search…");
    expect(report(view, SEARCH_REPORT)).toContain(
      "because the caller left searchPlaceholder alone",
    );
  });

  it("lets the caller supply the search hint instead", () => {
    const view = open();
    write(view, "searchPlaceholder", "Find a tag");
    clickChevron(view);
    expect(searchBox().getAttribute("placeholder")).toBe("Find a tag");
    expect(report(view, SEARCH_REPORT)).toContain("typed into searchPlaceholder");
  });

  it("opens unlit in multi when nothing is picked, and lit on the first tick", () => {
    const view = open();
    clickChevron(view);
    expect(cursorId()).toBe(row("prod").id);
    expect(labelUnderCursor()).toContain("prod");

    const other = open();
    write(other, "pickedCount", "0");
    clickChevron(other);
    expect(report(other, SEARCH_REPORT)).toContain(
      "nothing is under the keyboard cursor yet",
    );
  });
});

describe("the list and what it answers", () => {
  it("every row answers aria-selected, false included", () => {
    const view = open();
    clickChevron(view);
    const every = rows();
    expect(every).toHaveLength(6);
    for (const each of every) {
      expect(each.hasAttribute("aria-selected")).toBe(true);
    }
    expect(every.filter((each) => each.getAttribute("aria-selected") === "true")).toHaveLength(
      2,
    );
    expect(report(view, LIST_REPORT)).toContain("say false rather than staying quiet");
  });

  it("single mode answers aria-multiselectable=false rather than nothing at all", () => {
    const view = open();
    flip(view, "multi");
    clickChevron(view);
    expect(list().getAttribute("aria-multiselectable")).toBe("false");
    expect(report(view, LIST_REPORT)).toContain("a plain false rather than an absent attribute");
  });

  it("clicking a row ticks it and keeps the popup open in multi", () => {
    const view = open();
    clickChevron(view);
    fireEvent.click(row("docker"));
    expect(row("docker").getAttribute("aria-selected")).toBe("true");
    expect(popup() === null).toBe(false);
    expect(pillLabels(view)).toContain("docker");
  });

  it("clicking a ticked row unticks it", () => {
    const view = open();
    clickChevron(view);
    fireEvent.click(row("prod"));
    expect(pillLabels(view)).toEqual(["staging"]);
  });

  it("single mode replaces the value and closes itself", () => {
    const view = open();
    flip(view, "multi");
    clickChevron(view);
    fireEvent.click(row("beta"));
    expect(popup()).toBe(null);
    expect(pillLabels(view)).toEqual(["beta"]);
  });

  it("rows listen for clicks only — focus never leaves the search box", () => {
    const view = open();
    clickChevron(view);
    for (const each of rows()) expect(each.hasAttribute("tabindex")).toBe(false);
    const box = searchBox();
    box.focus();
    press("ArrowDown");
    expect(document.activeElement).toBe(box);
  });
});

describe("the keyboard, which lives in the search box", () => {
  it("ArrowDown and ArrowUp walk the filtered rows and answer to nothing else", () => {
    const view = open();
    clickChevron(view);
    expect(press("ArrowDown")).toBe(false);
    expect(labelUnderCursor()).toContain("staging");
    expect(press("ArrowUp")).toBe(false);
    expect(labelUnderCursor()).toContain("prod");
    expect(report(view, SEARCH_REPORT)).toContain(
      'the popup answered “ArrowUp” by moving the cursor to',
    );
  });

  it("clamps at both ends rather than wrapping", () => {
    const view = open();
    clickChevron(view);
    for (let index = 0; index < 9; index += 1) press("ArrowDown");
    expect(labelUnderCursor()).toContain("beta");
    for (let index = 0; index < 9; index += 1) press("ArrowUp");
    expect(labelUnderCursor()).toContain("prod");
  });

  it("Enter toggles the row under the cursor", () => {
    const view = open();
    clickChevron(view);
    press("ArrowDown");
    press("ArrowDown");
    press("Enter");
    expect(row("preview").getAttribute("aria-selected")).toBe("true");
    expect(pillLabels(view)).toContain("preview");
  });

  it("Enter with a query and no cursor takes the first match", () => {
    const view = open();
    clickChevron(view);
    type("beta");
    expect(cursorId()).toBe(null);
    press("Enter");
    expect(row("beta").getAttribute("aria-selected")).toBe("true");
  });

  it("Backspace on an empty box drops the last pill", () => {
    const view = open();
    clickChevron(view);
    expect(pillLabels(view)).toEqual(["prod", "staging"]);
    press("Backspace");
    expect(pillLabels(view)).toEqual(["prod"]);
  });

  it("Backspace with text in the box edits the text instead", () => {
    const view = open();
    clickChevron(view);
    type("prod");
    press("Backspace");
    expect(pillLabels(view)).toEqual(["prod", "staging"]);
  });

  it("Escape closes the popup and forgets the query", () => {
    const view = open();
    clickChevron(view);
    type("prod");
    press("Escape");
    expect(popup()).toBe(null);
    clickChevron(view);
    expect(searchBox().value).toBe("");
  });
});

describe("the search box, which filters two ways", () => {
  it("narrows to the rows whose label contains the query", () => {
    const view = open();
    clickChevron(view);
    type("gpu");
    const found = rows();
    expect(found).toHaveLength(1);
    expect(found[0].textContent ?? "").toContain("gpu-a100");
  });

  it("narrows by tag as well, which no prop list mentions", () => {
    const view = open();
    clickChevron(view);
    type(TAG_WORD);
    const found = rows();
    expect(found).toHaveLength(1);
    expect(found[0].textContent ?? "").toContain("docker");
    expect(found[0].textContent ?? "").toContain(TAG_WORD);
  });

  it("clears itself through the button that only exists with a query", () => {
    const view = open();
    clickChevron(view);
    expect(
      mustPopup().querySelector('button[aria-label="Clear search"]'),
    ).toBe(null);
    type("prod");
    const clear = mustPopup().querySelector<HTMLButtonElement>(
      'button[aria-label="Clear search"]',
    );
    if (!clear) throw new Error("no clear button");
    fireEvent.click(clear);
    expect(searchBox().value).toBe("");
  });

  it("says the kit's own sentence when a search runs dry", () => {
    const view = open();
    clickChevron(view);
    type("nothing-matches-this");
    expect(rows()).toHaveLength(0);
    expect(mustPopup().textContent).toContain("No items match your search.");
  });

  it("says the kit's own sentence for a list that was never given rows", () => {
    const view = open();
    choose(view, "shape", "empty");
    clickChevron(view);
    expect(rows()).toHaveLength(0);
    expect(mustPopup().textContent).toContain("No items found.");
    expect(report(view, LIST_REPORT)).toContain(
      "because no emptyMessage was passed",
    );
  });

  it("and the caller's sentence when one was passed", () => {
    const view = open();
    choose(view, "shape", "empty");
    write(view, "emptyMessage", "Nothing here at all");
    clickChevron(view);
    expect(mustPopup().textContent).toContain("Nothing here at all");
    expect(report(view, LIST_REPORT)).toContain("the caller’s own words");
  });
});

describe("the pills, and what tagLimit decides", () => {
  it("hides the surplus behind a button that expands in place", () => {
    const view = open();
    write(view, "pickedCount", "5");
    expect(pills(view)).toHaveLength(3);
    const more = moreButton(view);
    if (!more) throw new Error("no +N button");
    expect(more.getAttribute("aria-label")).toBe("Show 2 more tags");
    expect(more.textContent).toContain("+2");
    fireEvent.click(more);
    expect(pills(view)).toHaveLength(5);
    const less = fieldBox_(view).querySelector<HTMLButtonElement>(
      'button[aria-label="Show less"]',
    );
    if (!less) throw new Error("the collapse button never appeared");
    fireEvent.click(less);
    expect(pills(view)).toHaveLength(3);
  });

  it("paints every pill when tagLimit is 0, with nothing to expand", () => {
    const view = open();
    write(view, "pickedCount", "5");
    write(view, "tagLimit", "0");
    expect(pills(view)).toHaveLength(5);
    expect(moreButton(view)).toBe(null);
    expect(captionOf(view)).toContain("tagLimit is 0");
  });

  it("removes through the button on the pill, not through the list", () => {
    const view = open();
    fireEvent.click(removeButtons(view)[1]);
    expect(pillLabels(view)).toEqual(["prod"]);
  });

  it("leaves the pills bare in single mode, where the list is the only way out", () => {
    const view = open();
    flip(view, "multi");
    expect(pillLabels(view)).toEqual(["prod"]);
    expect(removeButtons(view)).toHaveLength(0);
    expect(report(view, PILLS_REPORT)).toContain("a single value is changed from the list");
  });

  it("strips every remove button under readOnly and refuses to open at all", () => {
    const view = open();
    flip(view, "readOnly");
    expect(removeButtons(view)).toHaveLength(0);
    expect(hasToken(fieldBox_(view), "opacity-75")).toBe(true);
    expect(captionOf(view)).toContain("readOnly is on");
    clickChevron(view);
    expect(popup()).toBe(null);
    clickField(view);
    expect(popup()).toBe(null);
    expect(pillLabels(view)).toEqual(["prod", "staging"]);
    expect(report(view, TRIGGER_REPORT)).toContain(
      "neither the field nor the chevron will open the popup",
    );
  });

  it("lets itemColor own the pills and nothing else", () => {
    const view = open();
    swatch(view, "itemColor", "amber");
    const painted = pills(view).map((pill) => pill.querySelector("span")?.getAttribute("class") ?? "");
    expect(painted.every((each) => each.includes("amber"))).toBe(true);
  });
});

describe("creating a value the list never knew", () => {
  it("offers a Create row that answers aria-selected=false", () => {
    const view = open();
    flip(view, "allowCreate");
    clickChevron(view);
    type(NEW_WORD);
    const created = createRow();
    if (!created) throw new Error("no create row");
    expect(created.getAttribute("role")).toBe("option");
    expect(created.getAttribute("aria-selected")).toBe("false");
    expect(created.textContent).toContain(NEW_WORD);
    expect(report(view, LIST_REPORT)).toContain("a Create row sits in the same list");
  });

  it("without onCreateItem the word goes straight into value, emerald and all", () => {
    const view = open();
    flip(view, "allowCreate");
    clickChevron(view);
    type(NEW_WORD);
    press("Enter");
    expect(pillLabels(view)).toContain(NEW_WORD);
    const fresh = pills(view)[pills(view).length - 1];
    expect((fresh.querySelector("span")?.getAttribute("class") ?? "").includes("emerald")).toBe(
      true,
    );
  });

  it("does not paint a new pill when the caller takes persistence over", () => {
    const view = open();
    flip(view, "allowCreate");
    flip(view, "keepNew");
    clickChevron(view);
    type(NEW_WORD);
    press("Enter");
    expect(pillLabels(view)).not.toContain(NEW_WORD);
    expect(report(view, LIST_REPORT)).toContain("onCreateItem reported");
  });

  it("normalizeValue decides what actually lands in value", () => {
    const view = open();
    flip(view, "allowCreate");
    flip(view, "normalize");
    clickChevron(view);
    type(NEW_WORD);
    press("Enter");
    expect(pillLabels(view)).toContain(NEW_WORD.toUpperCase());
  });

  it("keeps the row out of the list while allowCreate is off", () => {
    const view = open();
    clickChevron(view);
    type(NEW_WORD);
    expect(createRow()).toBe(undefined);
    press("Enter");
    expect(pillLabels(view)).toEqual(["prod", "staging"]);
  });

  it("hides the hand-off control when there is nothing to hand over", () => {
    const view = open();
    expect(has(view, "keepNew")).toBe(false);
    flip(view, "allowCreate");
    expect(has(view, "keepNew")).toBe(true);
  });
});

describe("what the component owns", () => {
  it("refuses to open while loading, and says so with aria-busy", () => {
    const view = open();
    flip(view, "loading");
    expect(chevron(view).getAttribute("aria-busy")).toBe("true");
    expect(chevron(view).getAttribute("aria-disabled")).toBe("true");
    expect(fieldBox_(view).textContent).toContain("Loading…");
    clickField(view);
    expect(popup()).toBe(null);
  });

  it("takes the loading sentence from the caller when one is given", () => {
    const view = open();
    flip(view, "loading");
    write(view, "loadingMessage", "Fetching targets");
    expect(fieldBox_(view).textContent).toContain("Fetching targets");
  });

  it("switches off with aria-disabled rather than a disabled attribute", () => {
    const view = open();
    flip(view, "disabled");
    expect(chevron(view).disabled).toBe(false);
    expect(chevron(view).getAttribute("aria-disabled")).toBe("true");
    expect(hasToken(fieldBox_(view), "opacity-50")).toBe(true);
    clickField(view);
    expect(popup()).toBe(null);
  });

  it("marks the chevron invalid when the field is answering a failed check", () => {
    const view = open();
    choose(view, "validationStatus", "error");
    expect(chevron(view).getAttribute("aria-invalid")).toBe("true");
    expect(report(view, TRIGGER_REPORT)).toContain('aria-invalid="true"');
  });

  it("wears the caller's classes on the field body only", () => {
    const view = open();
    write(view, "className", "mt-4");
    expect(hasToken(fieldBox_(view), "mt-4")).toBe(true);
    clickChevron(view);
    expect(mustPopup().getAttribute("class") ?? "").not.toContain("mt-4");
  });

  it("accents the open field with the tone, border and ring together", () => {
    const view = open();
    swatch(view, "tone", "emerald");
    clickChevron(view);
    expect(hasToken(fieldBox_(view), "border-emerald-400")).toBe(true);
    expect((fieldBox_(view).getAttribute("class") ?? "").includes("ring-emerald-400")).toBe(
      true,
    );
  });

  it("paints the picked rows with optionSelectedTone and leaves the rest alone", () => {
    const view = open();
    swatch(view, "optionSelectedTone", "amber");
    clickChevron(view);
    const picked = rows().filter((each) => each.getAttribute("aria-selected") === "true");
    const unpicked = rows().filter((each) => each.getAttribute("aria-selected") === "false");
    expect(picked.length).toBeGreaterThan(0);
    expect(unpicked.length).toBeGreaterThan(0);
    expect(
      picked.every((each) => (each.getAttribute("class") ?? "").includes("amber")),
    ).toBe(true);
    expect(
      unpicked.some((each) => (each.getAttribute("class") ?? "").includes("bg-amber-50")),
    ).toBe(false);
  });

  it("gives the popup the card the caller asked for", () => {
    const view = open();
    choose(view, "panelVariant", "glass");
    clickChevron(view);
    expect(mustPopup().innerHTML).toContain("backdrop-blur");
  });
});

describe("the page's own account of itself", () => {
  it("promises exactly four topics", () => {
    const view = render(<TagPickerPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    // ExampleCard titles are h3 too; the topics close the page.
    expect(titles.slice(-4)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Contrast",
      "Internationalization",
    ]);
    view.unmount();
  });

  it("claims only the keys the two handlers actually read", () => {
    const view = render(<TagPickerPage />);
    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter(
        (table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key",
      )
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys).toEqual(["ArrowDown", "ArrowUp", "Enter", "Backspace", "Escape"]);
    for (const absent of ["Home", "End", "PageUp", "PageDown", "Space", "Tab"]) {
      expect(keys.join(" "), `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<TagPickerPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of tagPickerConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    for (const extra of [
      "items",
      "value",
      "onChange",
      "onCreateItem",
      "normalizeValue",
      "panelTone",
      "gradientFrom",
      "gradientTo",
      "color",
      "escapeBoundary",
      "tags",
      "icon",
    ]) {
      expect(documented, `the props tables never name "${extra}"`).toContain(extra);
    }
    // What the component puts on its own elements and no caller can pass is not API, so
    // it belongs to the topics rather than the tables — but it had better be there.
    const prose = view.container.textContent ?? "";
    for (const owned of [
      "aria-haspopup",
      "aria-expanded",
      "aria-controls",
      "aria-disabled",
      "aria-busy",
      "aria-invalid",
      "aria-selected",
      "aria-multiselectable",
      "aria-activedescendant",
      "aria-autocomplete",
    ]) {
      expect(prose, `the page never names the ${owned} the component owns`).toContain(
        owned,
      );
    }
    view.unmount();
  });

  it("names the catalogue rather than retyping its words", () => {
    const view = render(<TagPickerPage />);
    const prose = view.container.textContent ?? "";
    for (const needed of [
      "kit.tagpicker.",
      "Optionen umschalten",
      "prod entfernen",
      "Auswählen…",
    ]) {
      expect(prose, `the i18n topic never mentions ${needed}`).toContain(needed);
    }
    view.unmount();
  });

  it("tells the truth about what the stage is showing", () => {
    const view = open();
    write(view, "pickedCount", "5");
    expect(captionOf(view)).toContain("tagLimit is 3");
    flip(view, "multi");
    expect(captionOf(view)).toContain("multi is off");
    flip(view, "loading");
    expect(captionOf(view)).toContain("The field is reading");
  });
});

// ── The rung a thumb is given ────────────────────────────────────────────────

describe("the view a thumb is given", () => {
  it("lays the popup on the bottom edge and leaves one pill on the field", () => {
    const view = open();
    write(view, "pickedCount", "3");
    choose(view, "format", "mobile");
    clickField(view);
    const sheet = mustPopup();
    expect(hasToken(sheet, "inset-x-0")).toBe(true);
    expect(hasToken(sheet, "bottom-0")).toBe(true);
    expect(hasToken(sheet, "max-h-[72vh]")).toBe(true);
    expect(sheet.getAttribute("role")).toBe("dialog");
    expect(sheet.getAttribute("aria-modal")).toBe("true");
    expect(sheet.style.top).toBe("");
    // One pill, the rest behind the counter: the rung's cap, no `tagLimit` typed.
    expect(removeButtons(view)).toHaveLength(1);
    expect(moreButton(view)?.getAttribute("aria-label")).toBe("Show 2 more tags");
    expect(hasToken(options()[0], "min-h-11")).toBe(true);
    expect(captionOf(view)).toContain("the mobile rung caps the row at 1");
  });

  it("lets two pills through on the tablet rung and leaves the card hanging", () => {
    const view = open();
    write(view, "pickedCount", "3");
    choose(view, "format", "tablet");
    expect(removeButtons(view)).toHaveLength(2);
    clickField(view);
    expect(hasToken(mustPopup(), "inset-x-0")).toBe(false);
    expect(mustPopup().getAttribute("role")).toBeNull();
    expect(hasToken(options()[0], "min-h-11")).toBe(false);
    expect(captionOf(view)).toContain("tablet rung");
  });

  it("changes nothing on the desktop rung, pills included", () => {
    const view = open();
    write(view, "pickedCount", "3");
    expect(removeButtons(view)).toHaveLength(3);
    clickField(view);
    expect(hasToken(mustPopup(), "inset-x-0")).toBe(false);
    expect(mustPopup().getAttribute("role")).toBeNull();
    // Three of three fit, so nothing is hidden and the caption says so plainly.
    expect(captionOf(view)).toContain("painted as 3 soft pills");
  });
});
