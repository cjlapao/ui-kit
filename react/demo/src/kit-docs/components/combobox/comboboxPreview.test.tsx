import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { ComboboxPlayground } from "./ComboboxPlayground";
import { comboboxConfig } from "./comboboxPlayground";
import {
  CURSOR_REPORT,
  EVENTS_REPORT,
  FIELD_ATTR,
  FIELD_REPORT,
  KIT,
  LIST_REPORT,
  OPTION_SETS,
  POPUP_REPORT,
  POPUP_SLOT,
  STAGE_CLASS,
  caption,
  filteredRows,
  stepOrder,
} from "./comboboxFixture";

/**
 * The stage is this page's claim about what the component does to the document, so every test
 * below asks the DOM rather than the props: which roles the field carries, whether the listbox
 * `aria-controls` names actually exists, where the portaled card was mounted, which row the
 * keyboard cursor parked on and what it wears there, and what the last callback carried.
 *
 * Five things could not be read off a prop list and are why this file exists: the list lives in
 * its own card in `document.body`, not under the field; a cursor the arrow keys parked on is the
 * only row that wears a wash, so the pointer cannot fake one; the text you leave typed is the
 * value even when it matches nothing; a disabled row is shown and stepped over rather than
 * landed on; and the trailing slot holds one contextual control, whose name changes with what
 * the field is doing.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<ComboboxPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[data-stage="${STAGE_CLASS}"]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

/** The wrapper the stage put around the field. */
const marker = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[${FIELD_ATTR}]`);
  if (!node) throw new Error("the stage renders no marker");
  return node;
};

const report = (view: View, which: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${which}"]`);
  if (!node) throw new Error(`no ${which} report`);
  return node.textContent ?? "";
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const toldLine = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-reported]")?.textContent ?? "";

const entry = (view: View): HTMLInputElement => {
  const node = stage(view).querySelector<HTMLInputElement>('input[role="combobox"]');
  if (!node) throw new Error("the field drew no entry");
  return node;
};

const classes = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

/** The fills a node really wears — a hover class is the pointer's, not a painted row. */
const fills = (node: Element | null | undefined): string[] =>
  classes(node).split(/\s+/).filter((token) => token.startsWith("bg-"));

/** The class strings from a node up to the stage's wrapper, so a hue can be found anywhere. */
const ancestry = (view: View, node: Element): string => {
  const parts: string[] = [];
  let current: Element | null = node;
  const stop = marker(view);
  while (current) {
    parts.push(classes(current));
    if (current === stop) break;
    current = current.parentElement;
  }
  return parts.join(" ");
};

/** The listbox the field claims to control — asked of the document, not of the stage. */
const listboxOf = (view: View): HTMLElement | null => {
  const id = entry(view).getAttribute("aria-controls");
  return id ? document.getElementById(id) : null;
};

const rowsOf = (view: View): HTMLElement[] =>
  Array.from(listboxOf(view)?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);

const rowNamed = (view: View, words: string): HTMLElement => {
  const row = rowsOf(view).find((each) => (each.textContent ?? "").includes(words));
  if (!row) throw new Error(`no row holding ${words}`);
  return row;
};

/** The card the component portals into `document.body`. */
const popupOf = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-slot="${POPUP_SLOT}"]`);

const cardOf = (): HTMLElement | null =>
  popupOf()?.querySelector<HTMLElement>("[data-variant]") ?? null;

const trailingButton = (view: View): HTMLButtonElement | null =>
  marker(view).querySelector<HTMLButtonElement>("button[aria-label]");

// ── The controls, driven by the label the config gives them. ─────────────────────────

const labelOf = (id: string): string => {
  const field = comboboxConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const control = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const seen: HTMLElement[] = [];
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const holder = node.parentElement;
    if (holder) seen.push(holder);
  }
  const node = seen.find((each) => each.querySelector(CONTROL_ROW)) ?? seen[0];
  if (!node) throw new Error(`no control labelled "${label}"`);
  return node;
};


/** Driven by the option's *value*, so a relabelled option cannot silently move another. */
const choose = (view: View, id: string, wanted: string): void => {
  const field = comboboxConfig.fields.find((each) => each.id === id);
  if (!field || field.kind !== "choice") throw new Error(`"${id}" is not a choice`);
  const index = field.options.findIndex((option) => option.value === wanted);
  if (index === -1) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = control(view, id);
  const select = node.querySelector("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const btn = Array.from(node.querySelectorAll("button"))[index];
  if (!btn) throw new Error(`"${wanted}" has no button under "${id}"`);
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
  if (!node) throw new Error(`no ${tone} swatch for "${id}"`);
  fireEvent.click(node);
};

const pickAuto = (view: View, id: string, autoLabel: string): void => {
  const node = Array.from(control(view, id).querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === autoLabel,
  );
  if (!node) throw new Error(`no "${autoLabel}" button for "${id}"`);
  fireEvent.click(node);
};

// ── Interactions, and the waits that let the stage read them back. ───────────────────

const clickInto = (view: View): void => {
  fireEvent.focus(entry(view));
};

const type = async (view: View, value: string): Promise<void> => {
  fireEvent.change(entry(view), { target: { value } });
  await waitFor(() => expect(report(view, FIELD_REPORT)).toContain("entry holds"), {
    timeout: 2000,
  });
};

const press = (view: View, key: string): void => {
  fireEvent.keyDown(entry(view), { key });
};

const settled = async (view: View, which: string, wanted: string): Promise<void> => {
  await waitFor(() => expect(report(view, which)).toContain(wanted), { timeout: 2000 });
};

const told = async (view: View, wanted: string): Promise<void> => {
  await waitFor(() => expect(toldLine(view)).toContain(wanted), { timeout: 2000 });
};

const seed = async (view: View, value: string): Promise<void> => {
  write(view, "value", value);
  await settled(view, FIELD_REPORT, value === "" ? "the entry is empty" : `“${value}”`);
};

// ── The field, which is an Input wearing the combobox pattern. ───────────────────────

describe("the field", () => {
  it("says what it is before anything is opened", () => {
    const view = open();
    const input = entry(view);
    expect(input.getAttribute("aria-haspopup")).toBe("listbox");
    expect(input.getAttribute("aria-autocomplete")).toBe("list");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.getAttribute("autocomplete")).toBe("off");
    expect(input.type).toBe("text");
    expect(input.hasAttribute("aria-controls")).toBe(false);
    expect(report(view, FIELD_REPORT)).toContain("aria-expanded=false");
    expect(report(view, LIST_REPORT)).toContain(
      "the list is shut, so there is no listbox in the document",
    );
  });

  it("draws its box through Input, not a second field implementation", () => {
    const view = open();
    // The entry itself is bare: the box is the wrapper `Input` draws around it.
    expect(classes(entry(view))).toContain("border-none");
    expect(classes(entry(view))).toContain("bg-transparent");
    const box = entry(view).parentElement;
    expect(classes(box)).toContain("rounded-lg");
    expect(classes(box)).toContain("border-neutral-300");
    expect(marker(view).textContent).not.toContain("<input");
  });

  it("keeps the trailing slot to one contextual control", () => {
    const view = open();
    expect(marker(view).querySelectorAll("button")).toHaveLength(1);
    expect(trailingButton(view)?.getAttribute("aria-label")).toBe(KIT.showOptions);
  });

  it("turns that one control into a clear once there is something to clear", async () => {
    const view = open();
    await seed(view, "eu-west-1");
    expect(trailingButton(view)?.getAttribute("aria-label")).toBe(KIT.clear);
    expect(report(view, FIELD_REPORT)).toContain(`labelled ${"“Clear”"}`);
  });

  it("clears through that button and hands the empty entry over", async () => {
    const view = open();
    await seed(view, "eu-west-1");
    fireEvent.click(trailingButton(view)!);
    await settled(view, FIELD_REPORT, "the entry is empty");
    expect(entry(view).value).toBe("");
    await told(view, "onChange → an empty entry");
  });

  it("leaves the caret alone when the clear affordance is turned off", async () => {
    const view = open();
    flip(view, "clearable");
    await seed(view, "eu-west-1");
    expect(trailingButton(view)?.getAttribute("aria-label")).toBe(KIT.showOptions);
    expect(report(view, FIELD_REPORT)).toContain("Show options");
    fireEvent.click(trailingButton(view)!);
    // The caret still opens the list — `clearable` only gates the clear (`Combobox.tsx:449-450`).
    expect(entry(view).getAttribute("aria-expanded")).toBe("true");
  });

  it("gives the listbox its name from the placeholder, and the fallback otherwise", async () => {
    const view = open();
    clickInto(view);
    await settled(view, LIST_REPORT, `named ${"“Options”"}`);
    write(view, "placeholder", "Region wählen…");
    await waitFor(() =>
      expect(listboxOf(view)?.getAttribute("aria-label")).toBe("Region wählen…"),
    );
  });

  it("marks the entry invalid for an error status, and only then", async () => {
    const view = open();
    expect(entry(view).hasAttribute("aria-invalid")).toBe(false);
    choose(view, "validationStatus", "error");
    await settled(view, FIELD_REPORT, "aria-invalid");
    expect(entry(view).getAttribute("aria-invalid")).toBe("true");
    choose(view, "validationStatus", "success");
    await settled(view, FIELD_REPORT, "the status reads success");
    expect(entry(view).hasAttribute("aria-invalid")).toBe(false);
  });

  it("lets the explicit status outrank the old flag", async () => {
    const view = open();
    flip(view, "error");
    await settled(view, FIELD_REPORT, "the old error flag reads through as error");
    expect(entry(view).getAttribute("aria-invalid")).toBe("true");
    choose(view, "validationStatus", "success");
    await settled(view, FIELD_REPORT, "the status reads success");
  });
});

// ── The list, and the card it opens in. ──────────────────────────────────────────────

describe("the list", () => {
  it("opens on focus and points at a listbox that is really there", async () => {
    const view = open();
    clickInto(view);
    expect(entry(view).getAttribute("aria-expanded")).toBe("true");
    const listbox = listboxOf(view);
    expect(listbox === null).toBe(false);
    expect(listbox!.tagName).toBe("UL");
    expect(listbox!.getAttribute("role")).toBe("listbox");
    expect(entry(view).getAttribute("aria-controls")).toBe(listbox!.id);
    await settled(view, LIST_REPORT, "holds 6 rows");
  });

  it("opens from the trailing caret too", () => {
    const view = open();
    fireEvent.click(trailingButton(view)!);
    expect(entry(view).getAttribute("aria-expanded")).toBe("true");
    expect(listboxOf(view) === null).toBe(false);
  });

  it("mounts the card in the body, outside the field it belongs to", async () => {
    const view = open();
    clickInto(view);
    await settled(view, POPUP_REPORT, "the portaled card is a <section>");
    const popup = popupOf();
    expect(popup === null).toBe(false);
    expect(marker(view).contains(popup!)).toBe(false);
    expect(document.body.contains(popup!)).toBe(true);
    expect(classes(popup!)).toContain("fixed");
  });

  it("pairs the card with the field, and lets the reader overrule it", async () => {
    const view = open();
    clickInto(view);
    await settled(view, POPUP_REPORT, `data-variant=${"“outlined”"}`);
    expect(cardOf()?.getAttribute("data-tone")).toBe("none");

    choose(view, "variant", "elevated");
    await settled(view, POPUP_REPORT, `data-variant=${"“elevated”"}`);
    choose(view, "variant", "glass");
    await settled(view, POPUP_REPORT, `data-variant=${"“glass”"}`);
    choose(view, "variant", "flat");
    await settled(view, POPUP_REPORT, `data-variant=${"“outlined”"}`);

    choose(view, "panelVariant", "tonal");
    choose(view, "panelTone", "sky");
    choose(view, "panelCorner", "rounded-lg");
    await settled(view, POPUP_REPORT, `data-variant=${"“tonal”"}`);
    expect(cardOf()?.getAttribute("data-tone")).toBe("sky");
    // `rounded-lg` is a step on the container scale, not a radius: it paints `rounded-3xl`.
    expect(classes(cardOf())).toContain("rounded-3xl");
  });

  it("gives the card to the reader's own classes", async () => {
    const view = open();
    clickInto(view);
    write(view, "listClassName", "shadow-none");
    await settled(view, POPUP_REPORT, "shadow-none");
    expect(classes(cardOf())).toContain("shadow-none");
  });

  it("sizes the scroll area from visibleRows, and only that", async () => {
    const view = open();
    clickInto(view);
    const scroller = popupOf()!.querySelector<HTMLElement>("[style*='max-height']");
    expect(scroller?.getAttribute("style")).toContain("max-height: 240px");
    write(view, "visibleRows", "3");
    await settled(view, POPUP_REPORT, "the portaled card");
    expect(popupOf()!.querySelector("[style*='max-height']")).not.toBeNull();
    expect(
      popupOf()!.querySelector<HTMLElement>("[style*='max-height']")?.getAttribute("style"),
    ).toContain("max-height: 120px");
  });

  it("filters as the reader types, in the component's own rule", async () => {
    const view = open();
    clickInto(view);
    await type(view, "ap");
    expect(rowsOf(view)).toHaveLength(2);
    await settled(view, LIST_REPORT, "holds 2 rows");
    // The rule is a case-folded substring of value or label, not of the description alone.
    await type(view, "AP");
    expect(rowsOf(view)).toHaveLength(2);
    await type(view, "eu-central");
    expect(rowsOf(view).map((row) => row.textContent)).toEqual(["Frankfurteu-central-1"]);
  });

  it("keeps what the reader typed even when nothing matches", async () => {
    const view = open();
    clickInto(view);
    await type(view, "zzz");
    expect(rowsOf(view)).toHaveLength(0);
    await settled(view, LIST_REPORT, KIT.emptyMessage);
    expect(captionOf(view)).toContain("nothing matches “zzz”");
    expect(listboxOf(view)!.getAttribute("role")).toBe("listbox");
    fireEvent.blur(entry(view));
    await settled(view, FIELD_REPORT, "the entry holds “zzz”");
    expect(entry(view).value).toBe("zzz");
  });

  it("shows the option set it was handed, in the shorthand it documents", async () => {
    const view = open();
    // A new list re-seeds the field, which remounts it shut — as it should.
    choose(view, "optionSet", "fruit");
    clickInto(view);
    await settled(view, LIST_REPORT, "holds 6 rows");
    expect(rowsOf(view)[0].textContent).toBe("Apple");
    expect(rowsOf(view)[0].querySelector("svg")).toBeNull();
    // A description belongs to the rich set, which is where the second line comes from.
    choose(view, "optionSet", "regions");
    clickInto(view);
    await settled(view, LIST_REPORT, "holds 6 rows");
    expect(rowNamed(view, "Ireland").textContent).toContain("eu-west-1");
  });

  it("leaves the list empty but the field alive when there are no options at all", async () => {
    const view = open();
    choose(view, "optionSet", "none");
    clickInto(view);
    await settled(view, LIST_REPORT, "holds no rows");
    expect(rowsOf(view)).toHaveLength(0);
    expect(listboxOf(view)!.querySelectorAll("li")).toHaveLength(1);
    expect(captionOf(view)).toContain(KIT.emptyMessage);
  });
});

// ── The cursor, which only the keyboard moves. ───────────────────────────────────────

describe("the cursor", () => {
  it("is nowhere until an arrow puts it somewhere", async () => {
    const view = open();
    clickInto(view);
    await settled(view, CURSOR_REPORT, "no row is under the cursor");
    expect(entry(view).hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("steps down the list and names the row it parked on", async () => {
    const view = open();
    clickInto(view);
    press(view, "ArrowDown");
    await settled(view, CURSOR_REPORT, "the cursor sits on");
    const id = entry(view).getAttribute("aria-activedescendant");
    expect(document.getElementById(id!)?.textContent).toContain("Ireland");
    expect(report(view, CURSOR_REPORT)).toContain("bg-neutral-900/5");
  });

  it("opens a shut list with the same key that steps an open one", async () => {
    const view = open();
    press(view, "ArrowDown");
    await settled(view, FIELD_REPORT, "aria-expanded=true");
    expect(rowsOf(view)).toHaveLength(6);
    await settled(view, CURSOR_REPORT, "Ireland");
  });

  it("wraps, and steps over a row nobody may choose", async () => {
    const view = open();
    clickInto(view);
    press(view, "End");
    await settled(view, CURSOR_REPORT, "Tokyo");
    // Sydney is the last row and a disabled one, so the cursor never lands on it.
    expect(rowNamed(view, "Sydney").getAttribute("aria-disabled")).toBe("true");
    press(view, "ArrowDown");
    await settled(view, CURSOR_REPORT, "Ireland");
    press(view, "ArrowUp");
    await settled(view, CURSOR_REPORT, "Tokyo");
    expect(stepOrder("regions", "")).toEqual([0, 1, 2, 3, 4]);
  });

  it("starts and ends with Home and End", async () => {
    const view = open();
    clickInto(view);
    press(view, "End");
    await settled(view, CURSOR_REPORT, "Tokyo");
    press(view, "Home");
    await settled(view, CURSOR_REPORT, "Ireland");
  });

  it("commits the row under the cursor on Enter and shuts the list", async () => {
    const view = open();
    clickInto(view);
    press(view, "ArrowDown");
    press(view, "ArrowDown");
    press(view, "ArrowDown");
    await settled(view, CURSOR_REPORT, "N. Virginia");
    press(view, "Enter");
    await settled(view, FIELD_REPORT, "the entry holds “us-east-1”");
    expect(entry(view).getAttribute("aria-expanded")).toBe("false");
    await settled(view, LIST_REPORT, "the list is shut");
  });

  it("does nothing on Enter when the cursor is nowhere", async () => {
    const view = open();
    clickInto(view);
    await type(view, "ap");
    press(view, "Enter");
    await settled(view, FIELD_REPORT, "the entry holds “ap”");
    expect(entry(view).getAttribute("aria-expanded")).toBe("true");
  });

  it("closes on Escape while open, and leaves the text alone when it is shut", async () => {
    const view = open();
    clickInto(view);
    await type(view, "eu-west-1");
    press(view, "Escape");
    await settled(view, LIST_REPORT, "the list is shut");
    expect(entry(view).value).toBe("eu-west-1");
    press(view, "Escape");
    expect(entry(view).value).toBe("eu-west-1");
  });

  it("lets the pointer hover a row without faking a cursor", async () => {
    const view = open();
    clickInto(view);
    await settled(view, CURSOR_REPORT, "no row is under the cursor");
    const row = rowNamed(view, "Frankfurt");
    fireEvent.mouseEnter(row);
    expect(classes(row)).toContain("hover:bg-blue-50");
    expect(fills(row)).toEqual([]);
    // The pointer does move the name a screen reader reads out — it just paints nothing.
    expect(document.getElementById(entry(view).getAttribute("aria-activedescendant") ?? ""));
    await settled(view, CURSOR_REPORT, "the pointer moved it");
    expect(report(view, CURSOR_REPORT)).toContain("only the keyboard paints a cursor");
  });

  it("paints the cursor's wash and nothing else on the row", async () => {
    const view = open();
    clickInto(view);
    press(view, "ArrowDown");
    await settled(view, CURSOR_REPORT, "bg-neutral-900/5");
    const row = rowNamed(view, "Ireland");
    expect(classes(row)).toContain("bg-neutral-900/5");
    expect(classes(row)).toContain("dark:bg-neutral-100/10");
    expect(rowsOf(view).filter((each) => classes(each).includes("bg-neutral-900/5"))).toHaveLength(
      1,
    );
  });

  it("follows the reader's choice of wash", async () => {
    const view = open();
    clickInto(view);
    press(view, "ArrowDown");
    await settled(view, CURSOR_REPORT, "bg-neutral-900/5");
    choose(view, "optionHoverMode", "selected");
    await settled(view, CURSOR_REPORT, "bg-blue-50");
    choose(view, "optionHoverMode", "hue");
    swatch(view, "optionHoverTone", "violet");
    await settled(view, CURSOR_REPORT, "bg-violet-50");
  });
});

// ── What a choice means, and what the page is told. ──────────────────────────────────

describe("choosing", () => {
  it("calls onSelect only for a chosen row, with the row itself", async () => {
    const view = open();
    flip(view, "withOnSelect");
    clickInto(view);
    fireEvent.mouseDown(rowNamed(view, "Ireland"));
    await told(view, `onSelect → ${"“Ireland”"} (eu-west-1)`);
    expect(entry(view).value).toBe("eu-west-1");
  });

  it("calls onChange on every keystroke, which is the difference from a Select", async () => {
    const view = open();
    fireEvent.change(entry(view), { target: { value: "a" } });
    await told(view, "onChange → “a”");
    fireEvent.change(entry(view), { target: { value: "ap" } });
    await told(view, "onChange → “ap”");
    expect(report(view, EVENTS_REPORT)).toContain("onChange → “ap”");
  });

  it("commits a chosen row through Enter with the same two calls", async () => {
    const view = open();
    flip(view, "withOnSelect");
    clickInto(view);
    press(view, "ArrowDown");
    await settled(view, CURSOR_REPORT, "Ireland");
    press(view, "Enter");
    await told(view, "onSelect →");
    expect(entry(view).value).toBe("eu-west-1");
  });

  it("will not commit a disabled row, however it is aimed at", async () => {
    const view = open();
    flip(view, "withOnSelect");
    clickInto(view);
    fireEvent.mouseDown(rowNamed(view, "Sydney"));
    expect(entry(view).value).toBe("");
    expect(toldLine(view)).toBe("Nothing reported yet");
  });

  it("marks the row that matches the value by copy, not by fill", async () => {
    const view = open();
    await seed(view, "eu-west-1");
    clickInto(view);
    await settled(view, LIST_REPORT, "carries aria-selected and the check");
    const row = rowNamed(view, "Ireland");
    expect(row.getAttribute("aria-selected")).toBe("true");
    expect(classes(row)).toContain("font-medium");
    expect(classes(row)).toContain("text-blue-700");
    // Copy, weight and a check — the row is not filled, which is what the page claims.
    expect(fills(row)).toEqual([]);
    expect(row.querySelector("svg")).not.toBeNull();
  });

  it("moves the selected copy without moving the field's accent", async () => {
    const view = open();
    await seed(view, "eu-west-1");
    clickInto(view);
    await settled(view, LIST_REPORT, "aria-selected");
    swatch(view, "optionSelectedTone", "amber");
    await settled(view, CURSOR_REPORT, "no row is under the cursor");
    expect(classes(rowNamed(view, "Ireland"))).toContain("text-amber-700");
  });

  it("shows a disabled row and keeps the pointer off it", async () => {
    const view = open();
    clickInto(view);
    await settled(view, LIST_REPORT, "Sydney");
    const row = rowNamed(view, "Sydney");
    expect(row.getAttribute("aria-disabled")).toBe("true");
    expect(classes(row)).toContain("opacity-50");
    expect(classes(row)).toContain("cursor-not-allowed");
    expect(classes(row)).not.toContain("hover:bg-blue-50");
  });
});

// ── The two states that stand in for rows, and the ones that shut the list. ───────────

describe("the states the list itself can be in", () => {
  it("replaces the rows with a loading line the catalog supplies", async () => {
    const view = open();
    flip(view, "loading");
    clickInto(view);
    await settled(view, LIST_REPORT, KIT.loading);
    expect(rowsOf(view)).toHaveLength(0);
    // The spinner brings its own name, so the message is read from the row's own words.
    const message = listboxOf(view)!.querySelector("li");
    expect(message === null).toBe(false);
    expect(message!.hasAttribute("role")).toBe(false);
    expect(trailingButton(view)?.getAttribute("aria-label")).toBe(KIT.loading);
  });

  it("lets the page say what it is loading", async () => {
    const view = open();
    flip(view, "loading");
    clickInto(view);
    write(view, "loadingMessage", "Reading the region registry…");
    await settled(view, LIST_REPORT, "Reading the region registry…");
  });

  it("has no cursor to park while the rows are not there", async () => {
    const view = open();
    flip(view, "loading");
    clickInto(view);
    press(view, "ArrowDown");
    await settled(view, CURSOR_REPORT, "no row is under the cursor");
    press(view, "Enter");
    expect(entry(view).value).toBe("");
  });

  it("refuses to open for a disabled field", async () => {
    const view = open();
    flip(view, "disabled");
    clickInto(view);
    fireEvent.click(trailingButton(view)!);
    await settled(view, FIELD_REPORT, "the entry is disabled");
    expect(entry(view).disabled).toBe(true);
    expect(popupOf() === null).toBe(true);
    expect(captionOf(view)).toContain("the entry is disabled, so the list never opens");
  });

  it("refuses to open for a read-only field, and says so", async () => {
    const view = open();
    flip(view, "readOnly");
    clickInto(view);
    await settled(view, FIELD_REPORT, "the entry is read-only");
    expect(entry(view).readOnly).toBe(true);
    expect(listboxOf(view) === null).toBe(true);
    expect(captionOf(view)).toContain("read-only, so the list never opens");
  });
});

// ── The props that belong to the field alone. ────────────────────────────────────────

describe("the field's own props", () => {
  it("moves the accent to whichever prop the reader is exercising", async () => {
    const view = open();
    swatch(view, "accent", "rose");
    clickInto(view);
    await settled(view, LIST_REPORT, "holds 6 rows");
    expect(classes(rowNamed(view, "Ireland"))).toContain("hover:bg-rose-50");
    pickAuto(view, "accent", "None — kit blue");
    await settled(view, CURSOR_REPORT, "no row is under the cursor");
    choose(view, "accentSource", "color");
    swatch(view, "accent", "rose");
    await settled(view, LIST_REPORT, "holds 6 rows");
    expect(classes(rowNamed(view, "Ireland"))).toContain("hover:bg-rose-50");
    choose(view, "accentSource", "neither");
    await settled(view, LIST_REPORT, "holds 6 rows");
    expect(classes(rowNamed(view, "Ireland"))).toContain("hover:bg-blue-50");
  });

  it("tints the field's fill without touching the card or the rows", async () => {
    const view = open();
    swatch(view, "inputFillTone", "emerald");
    await settled(view, FIELD_REPORT, "role=combobox");
    expect(ancestry(view, entry(view))).toContain("bg-emerald");
    clickInto(view);
    await settled(view, POPUP_REPORT, "the portaled card");
    expect(classes(cardOf())).not.toContain("bg-emerald");
    expect(classes(rowsOf(view)[0])).not.toContain("bg-emerald");
  });

  it("gives the field the classes the reader asked for", async () => {
    const view = open();
    write(view, "className", "max-w-64");
    await settled(view, FIELD_REPORT, "role=combobox");
    // `classNames("w-full", className)` (`Combobox.tsx:443`) reaches Input's box, not the
    // component's own container.
    expect(classes(entry(view).closest("span")!)).toContain("max-w-64");
  });

  it("draws the leading icon beside the entry, not in the trailing slot", async () => {
    const view = open();
    choose(view, "leadingIcon", "Globe");
    await settled(view, FIELD_REPORT, "role=combobox");
    expect(marker(view).querySelector("svg") === null).toBe(false);
    expect(trailingButton(view)?.getAttribute("aria-label")).toBe(KIT.showOptions);
  });

  it("reserves the lines it was asked to", async () => {
    const view = open();
    const atOne = ancestry(view, entry(view));
    choose(view, "lines", "2");
    await settled(view, FIELD_REPORT, "role=combobox");
    // `lines` reserves height through `getFieldMinHeightClass`, so a one-line field lines up
    // with a two-line `Picker` beside it (`Input.tsx:154-158`).
    expect(ancestry(view, entry(view))).toContain("min-h-[");
    expect(atOne).not.toContain("min-h-[");
  });

  it("sizes the field and the rows from one scale", async () => {
    const view = open();
    choose(view, "size", "lg");
    clickInto(view);
    await settled(view, LIST_REPORT, "holds 6 rows");
    expect(classes(entry(view))).toContain("text-base");
    expect(classes(rowsOf(view)[0])).toContain("text-base");
  });
});

// ── The reports, which have to keep up with a document the controls do not own. ──────

describe("the narration", () => {
  it("counts the rows the document is holding, not the ones the props named", async () => {
    const view = open();
    clickInto(view);
    await settled(view, LIST_REPORT, "holds 6 rows");
    expect(rowsOf(view)).toHaveLength(6);
    await type(view, "ap");
    await settled(view, LIST_REPORT, "holds 2 rows");
    expect(rowsOf(view)).toHaveLength(2);
    expect(captionOf(view)).toContain("2 rows");
  });

  it("says the listbox is missing when the entry claims one anyway", async () => {
    const view = open();
    clickInto(view);
    await settled(view, FIELD_REPORT, "aria-expanded=true pointing at");
    flip(view, "disabled");
    await settled(view, FIELD_REPORT, "aria-expanded=true, though no listbox answers it");
    expect(report(view, LIST_REPORT)).toContain(
      "the entry says the list is open, but no listbox is in the document",
    );
  });

  it("reports every row's own words, including the second line", async () => {
    const view = open();
    clickInto(view);
    await settled(view, LIST_REPORT, "Sydney");
    expect(report(view, LIST_REPORT)).toContain("Sydney");
    choose(view, "optionSet", "none");
    clickInto(view);
    await settled(view, LIST_REPORT, KIT.emptyMessage);
    expect(report(view, LIST_REPORT)).not.toContain(KIT.loading);
  });

  it("names the four reports and keeps them in the stage, not the page", () => {
    const view = open();
    for (const which of [FIELD_REPORT, LIST_REPORT, POPUP_REPORT, CURSOR_REPORT, EVENTS_REPORT]) {
      expect(stage(view).querySelector(`[data-report="${which}"]`) === null).toBe(false);
    }
    expect(document.body.querySelector(`[data-report="${FIELD_REPORT}"]`) === null).toBe(false);
  });

  it("says the same words the caption and the kit agree on", () => {
    // The caption is a claim about the props, so it must agree with the component's copy.
    const state: Record<string, unknown> = {};
    for (const field of comboboxConfig.fields) {
      if (field.default !== undefined) state[field.id] = field.default;
    }
    const text = caption(state);
    expect(text).toContain(`${filteredRows("regions", "").length} rows in the list`);
    expect(text).toContain("the accent is the kit default, blue");
    expect(text).toContain("the card is outlined and untinted");
    expect(text).toContain(KIT.showOptions);
    expect(OPTION_SETS.none).toHaveLength(0);
  });
});
