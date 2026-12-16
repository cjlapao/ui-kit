import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { PickerPlayground } from "./PickerPlayground";
import PickerPage from "./PickerPage";
import { pickerConfig } from "./pickerPlayground";
import {
  LIST_REPORT,
  POPUP_SELECTOR,
  ROWS,
  SEARCH_REPORT,
  STAGE_CLASS,
  TRIGGER_REPORT,
  WORDS_REPORT,
} from "./pickerFixture";

/**
 * The stage is this page's claim about what a Picker does to the document, so every
 * test asks the DOM rather than the props: whether a popup exists at all, whether it
 * is under the field or on `document.body`, how many rows became `role="option"`,
 * which of them say `aria-selected`, where `aria-activedescendant` points, what a
 * keystroke moved it to and what the search box is really showing as its hint.
 *
 * Three things could not be read off a prop list and are the reason this file exists:
 * an unpicked option in single mode carries no `aria-selected` at all; the popup is a
 * portal the caller cannot open, position or name; and the keyboard cursor is not the
 * focus — the search input keeps focus while the list moves underneath it.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<PickerPlayground />);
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

/** The trigger button — the stage's host div holds nothing else that is focusable. */
const trigger = (view: View): HTMLButtonElement => {
  const node = stage(view).querySelector<HTMLButtonElement>("button");
  if (!node) throw new Error("the stage renders no trigger");
  return node;
};

const clickField = (view: View): void => {
  fireEvent.click(trigger(view));
  // The field lights its first row from an effect of its own, one commit after the
  // popup appears, so a reading taken the instant the click lands is already stale.
  // One more keystroke the component ignores is what asks the stage to read again.
  const search = popup()?.querySelector('input[role="combobox"]');
  fireEvent.keyDown(search ?? trigger(view), { key: "Shift" });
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

const row = (title: string): HTMLElement => {
  const node = options().find((each) => (each.textContent ?? "").includes(title));
  if (!node) throw new Error(`no option for "${title}"`);
  return node;
};

const headers = (): HTMLButtonElement[] =>
  Array.from(mustPopup().querySelectorAll<HTMLButtonElement>('[role="checkbox"]'));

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

const titleUnderCursor = (): string => {
  const id = cursorId();
  const node = id ? options().find((each) => each.id === id) : undefined;
  return node?.textContent ?? "(nothing)";
};

/** The gradient variant's halo: an absolutely placed emitter beside the field. */
const emitter = (view: View): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>('[style*="box-shadow"]');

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
  const field = pickerConfig.fields.find((each) => each.id === id);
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

const fieldBox = (view: View, id: string): HTMLElement => {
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
  const node = fieldBox(view, id);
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
  const node = fieldBox(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch for "${id}"`);
  fireEvent.click(node);
};

const write = (view: View, id: string, value: string): void => {
  const node = fieldBox(view, id).querySelector("input, textarea");
  if (!node) throw new Error(`no box for "${id}"`);
  fireEvent.change(node, { target: { value } });
};

const numberOf = (view: View, id: string): string => {
  const node = fieldBox(view, id).querySelector("input");
  if (!node) throw new Error(`no number box for "${id}"`);
  return (node as HTMLInputElement).value;
};

const swatch = (view: View, id: string, tone: string): void => {
  const node = Array.from(fieldBox(view, id).querySelectorAll("button")).find(
    (each) =>
      each.getAttribute("aria-label")?.toLowerCase() === tone.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === tone.toLowerCase(),
  );
  if (!node) throw new Error(`no ${tone} swatch under "${id}"`);
  fireEvent.click(node);
};

const multiGrouped = (view: View): void => {
  flip(view, "multi");
  choose(view, "shape", "grouped");
  flip(view, "groupSelectable");
};

// ── The field before anyone opens it ─────────────────────────────────────────

describe("the field before anyone opens it", () => {
  it("is a button that says who is picked and hides its own decoration", () => {
    const view = open();
    const field = trigger(view);
    expect(field.tagName).toBe("BUTTON");
    expect(field.getAttribute("type")).toBe("button");
    expect(field.textContent).toContain(ROWS[0].title);
    expect(field.getAttribute("aria-haspopup")).toBe("listbox");
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(field.hasAttribute("aria-controls")).toBe(false);
    expect(field.hasAttribute("aria-label")).toBe(false);
    expect(report(view, TRIGGER_REPORT)).toContain(
      'it answers aria-haspopup="listbox" and aria-expanded="false"',
    );
    expect(report(view, TRIGGER_REPORT)).toContain(
      "and names no listbox — aria-controls only appears while the popup is open",
    );
    const icons = Array.from(field.querySelectorAll("svg"));
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(icon.getAttribute("aria-hidden"), "a visible icon").toBe("true");
    }
  });

  it("has no popup to inspect until its own click puts one in the document", () => {
    const view = open();
    expect(popup() === null).toBe(true);
    expect(report(view, LIST_REPORT)).toContain(
      "there is no popup in the document — the trigger’s own click puts it there, and no prop can do it for the reader",
    );
    expect(report(view, SEARCH_REPORT)).toContain(
      "the search box does not exist until the popup does",
    );
    clickField(view);
    expect(popup() === null).toBe(false);
    expect(trigger(view).getAttribute("aria-expanded")).toBe("true");
  });

  it("says in four readings what the closed field is holding", () => {
    const view = open();
    expect(report(view, WORDS_REPORT)).toContain(
      "the only sentence in the document is the trigger’s",
    );
    expect(captionOf(view)).toContain("The trigger is a plain button whose accessible name");
    expect(captionOf(view)).toContain("Every word on show is one the kit supplies");
  });
});

// ── The popup, read where it actually lives ─────────────────────────────────

describe("the popup the trigger opens", () => {
  it("is a portal on document.body, not a child of the field", () => {
    const view = open();
    clickField(view);
    const card = mustPopup();
    expect(stage(view).contains(card)).toBe(false);
    expect(document.body.contains(card)).toBe(true);
    expect(report(view, LIST_REPORT)).toContain(
      "the popup is a portal on document.body, not a child of the field",
    );
  });

  it("names its listbox and hands the trigger a handle on it", () => {
    const view = open();
    clickField(view);
    expect(list().getAttribute("aria-label")).toBe("Options");
    expect(trigger(view).getAttribute("aria-controls")).toBe(list().id);
    expect(list().hasAttribute("aria-multiselectable")).toBe(false);
  });

  it("makes every row an option and gives an unpicked one no aria-selected at all", () => {
    const view = open();
    clickField(view);
    expect(options().length).toBe(ROWS.length);
    const picked = options().filter(
      (each) => each.getAttribute("aria-selected") === "true",
    );
    expect(picked.length).toBe(1);
    expect(picked[0].textContent).toContain(ROWS[0].title);
    const other = row(ROWS[1].title);
    expect(other.hasAttribute("aria-selected")).toBe(false);
    expect(report(view, LIST_REPORT)).toContain(
      "and an unpicked option carries no aria-selected attribute at all, rather than a false one",
    );
  });

  it("drives the list from the search box, which keeps the focus", () => {
    const view = open();
    clickField(view);
    const search = searchBox();
    expect(search.getAttribute("aria-expanded")).toBe("true");
    expect(search.getAttribute("aria-controls")).toBe(list().id);
    expect(search.getAttribute("aria-label")).toBe("Search options");
    // In single mode the kit lights the selected row on open, and says so.
    expect(cursorId()).toBe(row(ROWS[0].title).id);
    expect(row(ROWS[0].title).getAttribute("data-active")).toBe("true");
    expect(report(view, LIST_REPORT)).toContain(
      "with aria-activedescendant, so the typed query survives while the cursor walks",
    );
  });

  it("filters through the search box and says its own sentence when nothing matches", () => {
    const view = open();
    clickField(view);
    type("auth");
    expect(options().length).toBe(1);
    expect(options()[0].textContent).toContain(ROWS[1].title);
    type("nothing like a workspace");
    expect(options().length).toBe(0);
    expect(report(view, LIST_REPORT)).toContain(
      "everything was filtered out, and “No items match your search.” is what the kit says when a search runs dry",
    );
    const clear = mustPopup().querySelector('button[aria-label="Clear search"]');
    expect(clear === null).toBe(false);
    fireEvent.click(clear as HTMLButtonElement);
    expect(searchBox().value).toBe("");
    expect(options().length).toBe(ROWS.length);
  });
});

// ── The keys the popup really answers to ────────────────────────────────────

describe("the keys the popup answers to", () => {
  it("moves the cursor with the arrow keys and swallows the keystroke", () => {
    const view = open();
    clickField(view);
    expect(press("ArrowDown")).toBe(false);
    expect(cursorId()).toBe(row(ROWS[1].title).id);
    expect(row(ROWS[1].title).getAttribute("data-active")).toBe("true");
    expect(row(ROWS[0].title).hasAttribute("data-active")).toBe(false);
    expect(report(view, LIST_REPORT)).toContain(
      "the popup answered “ArrowDown” by moving the cursor from “@api-gateway",
    );
  });

  it("stops at both ends instead of wrapping around", () => {
    const view = open();
    clickField(view);
    for (let step = 0; step < ROWS.length + 2; step += 1) press("ArrowDown");
    expect(cursorId()).toBe(row(ROWS[ROWS.length - 1].title).id);
    expect(titleUnderCursor()).toContain(ROWS[ROWS.length - 1].title);
    for (let step = 0; step < ROWS.length + 2; step += 1) press("ArrowUp");
    expect(cursorId()).toBe(row(ROWS[0].title).id);
  });

  it("jumps with Home and End, but only over the rows the query left", () => {
    const view = open();
    clickField(view);
    expect(press("End")).toBe(false);
    expect(titleUnderCursor()).toContain(ROWS[ROWS.length - 1].title);
    expect(press("Home")).toBe(false);
    expect(titleUnderCursor()).toContain(ROWS[0].title);
    type("gateway");
    expect(options().length).toBe(1);
    expect(press("End")).toBe(false);
    expect(cursorId()).toBe(options()[0].id);
  });

  it("commits the row under the cursor with Enter and closes the popup", () => {
    const view = open();
    clickField(view);
    press("ArrowDown");
    expect(press("Enter")).toBe(false);
    expect(popup() === null).toBe(true);
    expect(trigger(view).textContent).toContain(ROWS[1].title);
  });

  it("ignores Enter while nothing is under the cursor", () => {
    const view = open();
    flip(view, "multi");
    write(view, "pickedCount", "0");
    clickField(view);
    expect(cursorId() === null).toBe(true);
    expect(press("Enter")).toBe(true);
    expect(options().filter((each) => each.getAttribute("aria-selected")).length).toBe(
      0,
    );
    expect(report(view, LIST_REPORT)).toContain(
      "nothing is under the keyboard cursor yet",
    );
  });

  it("closes on Escape and forgets what was typed", () => {
    const view = open();
    clickField(view);
    type("auth");
    expect(press("Escape")).toBe(true);
    expect(popup() === null).toBe(true);
    clickField(view);
    expect(searchBox().value).toBe("");
    expect(options().length).toBe(ROWS.length);
  });

  it("reads no keys on the rows themselves, which is what keeps the query alive", () => {
    const view = open();
    clickField(view);
    type("auth");
    const before = cursorId();
    fireEvent.keyDown(row(ROWS[1].title), { key: "Enter" });
    fireEvent.keyDown(row(ROWS[1].title), { key: "ArrowDown" });
    expect(cursorId()).toBe(before);
    expect(searchBox().value).toBe("auth");
  });
});

// ── Multi mode ───────────────────────────────────────────────────────────────

describe("what multi changes", () => {
  it("turns the list into a multiselectable one and the trigger into chips", () => {
    const view = open();
    flip(view, "multi");
    clickField(view);
    expect(list().getAttribute("aria-multiselectable")).toBe("true");
    expect(options().filter((each) => each.getAttribute("aria-selected")).length).toBe(
      3,
    );
    const chips = Array.from(trigger(view).querySelectorAll("span")).filter((span) =>
      (span.getAttribute("class") ?? "").includes("leading-none"),
    );
    expect(chips.length).toBe(3);
    expect(chips[0].textContent).toContain(ROWS[0].title);
    expect(report(view, TRIGGER_REPORT)).toContain("3 tinted chips");
    expect(report(view, LIST_REPORT)).toContain(
      'aria-multiselectable="true" is on the list',
    );
  });

  it("counts the chips the trigger has room for and shows the rest as a number", () => {
    const view = open();
    flip(view, "multi");
    write(view, "pickedCount", "6");
    const chips = Array.from(trigger(view).querySelectorAll("span")).filter((span) =>
      (span.getAttribute("class") ?? "").includes("leading-none"),
    );
    expect(chips.length).toBe(4);
    expect(chips[3].textContent).toBe("+3");
    expect(report(view, TRIGGER_REPORT)).toContain(
      'plus the counter “+3”, which is what the pill cap leaves behind',
    );
    write(view, "maxPillsShown", "5");
    const wider = Array.from(trigger(view).querySelectorAll("span")).filter((span) =>
      (span.getAttribute("class") ?? "").includes("leading-none"),
    );
    expect(wider.length).toBe(6);
    expect(wider[5].textContent).toBe("+1");
    expect(report(view, TRIGGER_REPORT)).toContain('plus the counter “+1”');
  });

  it("adds the row a click lands on and keeps the popup open for another", () => {
    const view = open();
    flip(view, "multi");
    write(view, "pickedCount", "3");
    clickField(view);
    fireEvent.click(row(ROWS[4].title));
    expect(popup() === null).toBe(false);
    expect(numberOf(view, "pickedCount")).toBe("4");
    expect(row(ROWS[4].title).getAttribute("aria-selected")).toBe("true");
  });

  it("keeps the picked-count row painted but invisible while nothing is picked", () => {
    const view = open();
    flip(view, "multi");
    write(view, "pickedCount", "0");
    clickField(view);
    const countRow = mustPopup().querySelector<HTMLElement>(
      'button[class~="justify-between"]',
    );
    expect(countRow === null).toBe(false);
    expect(hasToken(countRow as HTMLElement, "invisible")).toBe(true);
    expect(countRow?.textContent).toContain("0 selected");
    expect(report(view, WORDS_REPORT)).toContain(
      "painted but invisible while nothing is picked, so the list never shifts when the first row is chosen",
    );
    fireEvent.click(row(ROWS[3].title));
    expect(hasToken(row(ROWS[3].title), "invisible")).toBe(false);
  });
});

// ── Group headers ────────────────────────────────────────────────────────────

describe("the value the list may be told to offer", () => {
  /** The offer row, if the popup is holding one. */
  const offer = (): HTMLElement | null =>
    options().find((each) => (each.id ?? "").endsWith("-option-create")) ?? null;

  it("is not in the list until the caller allows it", () => {
    const view = open();
    clickField(view);
    type("a workspace nobody named");
    expect(options().length).toBe(0);
    expect(offer()).toBe(null);
    expect(report(view, LIST_REPORT)).toContain("everything was filtered out");
  });

  it("is one more option in the same listbox, not a card below it", () => {
    const view = open();
    flip(view, "allowCreate");
    clickField(view);
    type("a workspace nobody named");
    // The dead end is gone: the offer is the list.
    expect(options().length).toBe(1);
    const row = offer() as HTMLElement;
    expect(row).toBeTruthy();
    // Inside the listbox, which is what makes it reachable: a footer below the
    // list is a thing readers click and keyboard users never find.
    expect(list().contains(row)).toBe(true);
    expect(row.getAttribute("role")).toBe("option");
    expect(row.getAttribute("aria-selected")).toBe(null);
    expect(row.getAttribute("aria-label")).toBe(
      "Add “a workspace nobody named” as a new value",
    );
    expect(row.textContent).toContain("Add");
    expect(row.textContent).toContain("a workspace nobody named");
    expect(report(view, LIST_REPORT)).toContain("the kit’s own offer");
  });

  it("is the ring’s last stop, and Enter commits it like any other row", () => {
    const view = open();
    flip(view, "allowCreate");
    clickField(view);
    type("auth"); // one row matches, so the offer is the second stop
    expect(options().length).toBe(2);
    expect(titleUnderCursor()).toContain(ROWS[1].title);
    expect(press("ArrowDown")).toBe(false);
    expect(cursorId()).toBe((offer() as HTMLElement).id);
    expect(hasToken(offer() as HTMLElement, "bg-neutral-900/5")).toBe(true);
    // Clamped, not wrapped: the ring stops at the offer.
    press("ArrowDown");
    expect(cursorId()).toBe((offer() as HTMLElement).id);
    expect(press("End")).toBe(false);
    expect(cursorId()).toBe((offer() as HTMLElement).id);
    expect(press("Home")).toBe(false);
    expect(titleUnderCursor()).toContain(ROWS[1].title);
    // Enter on the offer is Enter on a row: the same key, the same result. Single
    // select closes on it, and the field wears a value the caller never supplied —
    // the trigger names it from the id because no row carries it.
    press("End");
    expect(press("Enter")).toBe(false);
    expect(popup()).toBe(null);
    expect(trigger(view).textContent).toContain("auth");
  });

  it("becomes an ordinary row once the caller takes it into the catalogue", () => {
    const view = open();
    flip(view, "multi");
    write(view, "pickedCount", "0");
    flip(view, "allowCreate");
    clickField(view);
    type("a workspace nobody named");
    expect(press("Enter")).toBe(false);
    // The stage is the caller here, and it appended: the row is now one of the
    // items, so it wears the picked-row hue and nothing marks it as invented.
    expect(options().length).toBe(1);
    const row = options()[0];
    expect(row.getAttribute("aria-selected")).toBe("true");
    expect(hasToken(row, "bg-blue-50")).toBe(true);
    expect(hasToken(row, "bg-emerald-50")).toBe(false);
    expect(row.textContent).not.toContain("new");
    expect(trigger(view).textContent).toContain("a workspace nobody named");
    // And a value ticked off keeps its row, so it can be ticked back on rather
    // than being typed a second time.
    fireEvent.click(row);
    expect(options().length).toBe(1);
    expect(options()[0].getAttribute("aria-selected")).toBe(null);
    expect(offer()).toBe(null);
    fireEvent.click(options()[0]);
    expect(options()[0].getAttribute("aria-selected")).toBe("true");
  });

  it("withdraws for a value the list already has, whatever the case", () => {
    const view = open();
    flip(view, "allowCreate");
    clickField(view);
    type(ROWS[1].title);
    expect(offer()).toBe(null);
    type(ROWS[1].title.toUpperCase());
    expect(offer()).toBe(null);
    expect(options().length).toBe(1);
    // Nothing typed, nothing to offer.
    type("");
    expect(offer()).toBe(null);
  });
});

describe("the group headers", () => {
  it("stay plain rows until groupSelectable is asked for", () => {
    const view = open();
    flip(view, "multi");
    choose(view, "shape", "grouped");
    clickField(view);
    expect(headers().length).toBe(0);
    expect(options().length).toBe(ROWS.length);
  });

  it("are checkboxes in the list, tri-state, and not options", () => {
    const view = open();
    multiGrouped(view);
    write(view, "pickedCount", "1");
    clickField(view);
    const heads = headers();
    expect(heads.length).toBe(3);
    expect(options().length).toBe(ROWS.length);
    expect(heads.map((each) => each.getAttribute("aria-checked"))).toEqual([
      "mixed",
      "false",
      "false",
    ]);
    for (const head of heads) {
      const wrapper = head.parentElement;
      expect(wrapper?.getAttribute("role")).toBe("presentation");
    }
    expect(report(view, LIST_REPORT)).toContain(
      'sit in the list as a li with role="presentation" wrapping a role="checkbox"',
    );
  });

  it("pick the members of their own group and leave the popup open", () => {
    const view = open();
    multiGrouped(view);
    write(view, "pickedCount", "1");
    clickField(view);
    const archived = headers()[2];
    fireEvent.click(archived);
    expect(popup() === null).toBe(false);
    // The archived pair joined the one row that was already picked — the header
    // selected its own members, not the leading rows of the array.
    expect(numberOf(view, "pickedCount")).toBe("3");
    expect(row(ROWS[5].title).getAttribute("aria-selected")).toBe("true");
    expect(row(ROWS[4].title).getAttribute("aria-selected")).toBe("true");
    expect(row(ROWS[0].title).getAttribute("aria-selected")).toBe("true");
    expect(headers()[2].getAttribute("aria-checked")).toBe("true");
    expect(headers()[0].getAttribute("aria-checked")).toBe("mixed");
  });
});

// ── The slice the caller can preselect ──────────────────────────────────────

describe("the slice the caller can preselect", () => {
  it("opens on the filtered rows and names that slice in the hint", () => {
    const view = open();
    flip(view, "defaultFilter");
    clickField(view);
    expect(options().length).toBe(3);
    expect(searchBox().getAttribute("placeholder")).toBe("Search stable items…");
    expect(report(view, SEARCH_REPORT)).toContain(
      "the slice toggle reads “Stable”, the label the caller passed to defaultFilter",
    );
  });

  it("shows the whole list again under a word written into the component", () => {
    const view = open();
    flip(view, "defaultFilter");
    clickField(view);
    const toggle = Array.from(mustPopup().querySelectorAll("button")).find((each) =>
      ["Stable", "All"].includes((each.textContent ?? "").trim()),
    );
    if (!toggle) throw new Error("no slice toggle in the popup");
    fireEvent.click(toggle);
    expect(options().length).toBe(ROWS.length);
    expect((toggle as HTMLButtonElement).textContent).toBe("All");
    expect(searchBox().getAttribute("placeholder")).toBe("Search all items…");
    expect(report(view, SEARCH_REPORT)).toContain(
      "the slice toggle reads “All”, a word written into the component rather than the catalogue",
    );
  });

  it("prefers a hint the caller typed, and says who supplied each sentence", () => {
    const view = open();
    clickField(view);
    expect(searchBox().getAttribute("placeholder")).toBe("Search…");
    expect(report(view, SEARCH_REPORT)).toContain(
      "the caller left searchPlaceholder alone, so those are the kit’s words",
    );
    write(view, "searchPlaceholder", "Filter workspaces…");
    expect(searchBox().getAttribute("placeholder")).toBe("Filter workspaces…");
    expect(report(view, SEARCH_REPORT)).toContain(
      "because the caller typed that into searchPlaceholder",
    );
    expect(captionOf(view)).toContain("came from the caller");
  });
});

// ── The sentences the kit owns ───────────────────────────────────────────────

describe("the sentences the kit owns", () => {
  it("fills the empty list with the kit's own sentence, until asked otherwise", () => {
    const view = open();
    choose(view, "shape", "empty");
    clickField(view);
    expect(options().length).toBe(0);
    expect(mustPopup().textContent).toContain("No items found.");
    expect(report(view, LIST_REPORT)).toContain(
      "the sentence the kit chose — “No items found.” — is what fills it, because no emptyMessage was passed",
    );
    write(view, "emptyMessage", "Nothing here yet.");
    expect(mustPopup().textContent).toContain("Nothing here yet.");
    expect(report(view, LIST_REPORT)).toContain(
      "after the caller’s own words were asked for",
    );
  });

  it("speaks the kit's placeholder while nothing is picked, the caller's once typed", () => {
    const view = open();
    choose(view, "selection", "none");
    expect(trigger(view).textContent).toContain("Select an item…");
    expect(report(view, WORDS_REPORT)).toContain(
      "with nothing picked the trigger speaks the kit’s own placeholder, “Select an item…”",
    );
    write(view, "placeholder", "Pick a workspace");
    expect(trigger(view).textContent).toContain("Pick a workspace");
    expect(report(view, WORDS_REPORT)).toContain(
      "the trigger’s words are the caller’s",
    );
  });

  it("names the list and the search box from the catalogue", () => {
    const view = open();
    clickField(view);
    expect(report(view, WORDS_REPORT)).toContain(
      "the list is named “Options” and the search box “Search options”",
    );
  });
});

// ── The states that change what the field will do ───────────────────────────

describe("the states that change what the field will do", () => {
  it("refuses to open while it is loading, and says why with aria-busy", () => {
    const view = open();
    flip(view, "loading");
    const field = trigger(view);
    expect(field.disabled).toBe(true);
    expect(field.getAttribute("aria-busy")).toBe("true");
    expect(field.getAttribute("class")).toContain("cursor-wait");
    expect(field.querySelector("svg[data-picker-caret]") === null).toBe(false);
    clickField(view);
    expect(popup() === null).toBe(true);
    expect(report(view, TRIGGER_REPORT)).toContain(
      "the field will not open while it is loading — a spinner is doing the talking",
    );
  });

  it("drops out of the tab order when switched off, and dims for it", () => {
    const view = open();
    flip(view, "disabled");
    const field = trigger(view);
    expect(field.disabled).toBe(true);
    expect(field.hasAttribute("aria-busy")).toBe(false);
    expect(field.getAttribute("class")).toContain("cursor-not-allowed");
    clickField(view);
    expect(popup() === null).toBe(true);
    expect(report(view, TRIGGER_REPORT)).toContain(
      "the field is switched off, and the browser will not let it be reached",
    );
  });

  it("adds aria-invalid only for the error status", () => {
    const view = open();
    expect(trigger(view).hasAttribute("aria-invalid")).toBe(false);
    choose(view, "validationStatus", "error");
    expect(trigger(view).getAttribute("aria-invalid")).toBe("true");
    expect(report(view, TRIGGER_REPORT)).toContain('and as invalid with aria-invalid="true"');
    choose(view, "validationStatus", "success");
    expect(trigger(view).hasAttribute("aria-invalid")).toBe(false);
  });
});

// ── The surface, read back off the elements ─────────────────────────────────

describe("the surface, read back off the elements", () => {
  it("puts the caller's class on the trigger and nowhere else", () => {
    const view = open();
    write(view, "className", "mt-4");
    expect(hasToken(trigger(view), "mt-4")).toBe(true);
    clickField(view);
    expect(mustPopup().querySelector(".mt-4") === null).toBe(true);
  });

  it("paints the open state with the tone the field was given", () => {
    const view = open();
    swatch(view, "tone", "emerald");
    clickField(view);
    expect(trigger(view).getAttribute("class")).toContain("border-emerald-400");
    expect(trigger(view).getAttribute("class")).toContain("ring-emerald-400");
  });

  it("tints the picked rows with the hue asked for, not the field's own", () => {
    const view = open();
    swatch(view, "optionSelectedTone", "amber");
    clickField(view);
    expect(row(ROWS[0].title).getAttribute("class")).toContain("amber");
    expect(row(ROWS[1].title).getAttribute("class")).not.toContain("amber");
    expect(captionOf(view)).toContain("the picked rows inside the popup follow their own hue");
  });

  it("adds a leading icon when one is named and hides the caret on request", () => {
    const view = open();
    const before = trigger(view).querySelectorAll("svg").length;
    write(view, "leadingIcon", "Server");
    expect(trigger(view).querySelectorAll("svg").length).toBe(before + 1);
    const wrapper = trigger(view).querySelector('[aria-hidden="true"]');
    expect(wrapper === null).toBe(false);
    flip(view, "hideCaret");
    expect(trigger(view).querySelector("svg[data-picker-caret]") === null).toBe(true);
    expect(report(view, TRIGGER_REPORT)).toContain(
      "it holds 1 svg, each of them aria-hidden",
    );
  });

  it("paints a glow only for the gradient variant", () => {
    const view = open();
    expect(has(view, "glowIntensity")).toBe(false);
    expect(emitter(view) === null).toBe(true);
    choose(view, "variant", "gradient");
    expect(has(view, "glowIntensity")).toBe(true);
    const halo = emitter(view);
    if (!halo) throw new Error("the gradient variant paints no halo");
    // The halo is an emitter of its own beside the field, not a shadow on the
    // button: its stops are the tone's own shades and its opacity follows the open.
    expect(halo.style.boxShadow).toContain("var(--color-blue-600)");
    expect(halo.style.boxShadow).toContain("var(--color-blue-400)");
    expect(halo.style.opacity).toBe("0.1");
    clickField(view);
    expect(halo.style.opacity).toBe("0.22");
    const quiet = halo.style.boxShadow;
    choose(view, "glowIntensity", "strong");
    expect(emitter(view)?.style.boxShadow).not.toBe(quiet);
    choose(view, "variant", "flat");
    expect(has(view, "glowIntensity")).toBe(false);
    expect(emitter(view) === null).toBe(true);
  });

  it("follows the field's own variant into the popup's card", () => {
    const view = open();
    choose(view, "panelVariant", "glass");
    clickField(view);
    expect(mustPopup().innerHTML).toContain("backdrop-blur");
    choose(view, "panelVariant", "none");
    expect(mustPopup().innerHTML).not.toContain("backdrop-blur");
  });
});

// ── The page's own account of itself ────────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly four topics", () => {
    const view = render(<PickerPage />);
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

  it("claims only the keys the search input's handler reads", () => {
    const view = render(<PickerPage />);
    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter(
        (table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key",
      )
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys).toEqual([
      "ArrowDown+ArrowUp",
      "Home",
      "End",
      "Enter",
      "Escape",
      "Enter+Space",
    ]);
    for (const absent of ["PageUp", "PageDown", "Alt", "Shift", "Tab"]) {
      expect(keys.join(" "), `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<PickerPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of pickerConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    for (const extra of [
      "items",
      "selectedId",
      "onSelect",
      "selectedIds",
      "onMultiChange",
      "defaultFilter",
      "multi",
      "groupSelectable",
      "lines",
      "body",
      "textValue",
      "escapeBoundary",
      "item.tone",
    ]) {
      expect(documented, `the props tables never name "${extra}"`).toContain(extra);
    }
    // What the component puts on its own elements and no caller can pass is not API,
    // so it belongs to the topics rather than the tables — but it had better be there.
    const prose = view.container.textContent ?? "";
    for (const owned of [
      "aria-haspopup",
      "aria-expanded",
      "aria-controls",
      "aria-busy",
      "aria-invalid",
      "aria-selected",
      "aria-multiselectable",
      "aria-activedescendant",
      "data-active",
    ]) {
      expect(prose, `the page never names the ${owned} the component owns`).toContain(
        owned,
      );
    }
    view.unmount();
  });

  it("says which words are the kit's and which are written into the component", () => {
    const view = render(<PickerPage />);
    const text = view.container.textContent ?? "";
    expect(text).toContain("kit.picker.placeholder");
    expect(text).toContain("selectedCount");
    expect(text).toContain("One visible word is the exception");
    expect(text).toContain("spreads no HTML attributes");
    view.unmount();
  });

  it("keeps the caption honest about the mode it is showing", () => {
    const view = open();
    flip(view, "multi");
    write(view, "pickedCount", "1");
    expect(captionOf(view)).toContain("holding one chip");
    flip(view, "multi");
    write(view, "emptyMessage", "Nothing here yet.");
    choose(view, "shape", "empty");
    expect(captionOf(view)).toContain("the kit’s own empty sentence is what appears");
  });
});

// ── The rung a thumb is given ────────────────────────────────────────────────

describe("the view a thumb is given", () => {
  it("lays the popup on the bottom edge and moves the tally into a footer", () => {
    const view = open();
    flip(view, "multi");
    write(view, "pickedCount", "4");
    choose(view, "format", "mobile");
    clickField(view);
    const sheet = mustPopup();
    // A sheet is geometry, not a second component: the same popup, placed.
    expect(hasToken(sheet, "inset-x-0")).toBe(true);
    expect(hasToken(sheet, "bottom-0")).toBe(true);
    expect(hasToken(sheet, "max-h-[72vh]")).toBe(true);
    expect(sheet.getAttribute("role")).toBe("dialog");
    expect(sheet.getAttribute("aria-modal")).toBe("true");
    expect(sheet.style.top).toBe("");
    expect(hasToken(trigger(view), "min-h-11")).toBe(true);
    expect(hasToken(options()[0], "min-h-11")).toBe(true);
    expect(hasToken(searchBox(), "text-base")).toBe(true);
    expect(report(view, WORDS_REPORT)).toContain("moved out of the list into a footer");
    expect(captionOf(view)).toContain("mobile rung");
  });

  it("keeps the card where it hangs on the tablet rung, and tightens only the row", () => {
    const view = open();
    choose(view, "format", "tablet");
    clickField(view);
    expect(hasToken(mustPopup(), "inset-x-0")).toBe(false);
    expect(mustPopup().getAttribute("role")).toBeNull();
    expect(hasToken(options()[0], "min-h-11")).toBe(false);
    expect(captionOf(view)).toContain("tablet rung");
  });

  it("changes nothing at all on the desktop rung", () => {
    const view = open();
    clickField(view);
    expect(hasToken(mustPopup(), "inset-x-0")).toBe(false);
    expect(mustPopup().getAttribute("role")).toBeNull();
    expect(hasToken(options()[0], "min-h-11")).toBe(false);
    expect(captionOf(view)).toContain("desktop rung");
  });
});
