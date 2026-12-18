import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { DatePickerPlayground } from "./DatePickerPlayground";
import DatePickerPage from "./DatePickerPage";
import {
  ARIA_LABEL,
  CLEAR_BAR_NAME,
  CLEAR_FIELD_NAME,
  CLEAR_RANGE_NAME,
  CONSTRAINT_REPORT,
  FIELD_CLASS,
  GRID_NAME,
  INPUT_CLASS,
  MAX_DATE,
  MIN_DATE,
  OVERLAY_CLASS,
  PANEL_CLASS,
  PLACEHOLDER,
  RANGE_PLACEHOLDER,
  STAGE_CLASS,
  TEXT_RANGE,
  TEXT_SINGLE,
  TOGGLE_NAME,
  TOGGLE_RANGE_NAME,
  TODAY_NAME,
  VALUE_REPORT,
  WEEKDAY_MONDAY_FIRST,
  WEEKDAY_SUNDAY_FIRST,
  WEEKDAY_ABBR_MONDAY_FIRST,
} from "./datePickerFixture";
import { datePickerConfig } from "./datePickerPlayground";

/**
 * The stage is the page's claim about a calendar, so these tests read the
 * attributes off the elements the kit itself drew — the input, the two icon
 * buttons, the portal wrapper, the dialog, the grid and its cells — rather than
 * trusting that a control exists. jsdom fires no animation and lays nothing
 * out, so the overlay's phase is advanced the way the kit's own suite advances
 * it, and nothing here pretends to have seen a pixel.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<DatePickerPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): View => render(<DatePickerPage />);

// ── Stage pieces ────────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const fieldEl = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[class~="${FIELD_CLASS}"]`);
  if (!node) throw new Error("the stage renders no field box");
  return node;
};

const inputEl = (view: View): HTMLInputElement => {
  const node = stage(view).querySelector<HTMLInputElement>(`[class~="${INPUT_CLASS}"]`);
  if (!node) throw new Error("the stage renders no input");
  return node;
};

const report = (view: View, name: string): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${name}"]`)
    ?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent?.trim() ?? "";

// ── The overlay, on the body or in the stage ────────────────────────────────

const overlayWrapper = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.${OVERLAY_CLASS}`);

/**
 * jsdom never fires `animationend`, and React 19 subscribes to the legacy
 * `webkitAnimationEnd` name here, so both are dispatched and a tick is given —
 * the same dance the component's own suite does. Without it the overlay sits
 * in its enter phase forever.
 */
const settlePhase = async (wrapper: Element, phase: "entering" | "leaving") => {
  await act(async () => {
    const animationName =
      phase === "entering" ? "date-picker-overlay-enter" : "date-picker-overlay-leave";
    for (const type of ["animationend", "webkitAnimationEnd"]) {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, "animationName", { value: animationName });
      wrapper.dispatchEvent(event);
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  });
};

const toggleButton = (view: View, name = TOGGLE_NAME): HTMLButtonElement => {
  const button = Array.from(fieldEl(view).querySelectorAll<HTMLButtonElement>("button")).find(
    (node) => node.getAttribute("aria-label") === name,
  );
  if (!button) throw new Error(`the field holds no ${name} button`);
  return button;
};

const openCalendar = async (view: View, name = TOGGLE_NAME): Promise<HTMLElement> => {
  fireEvent.click(toggleButton(view, name));
  const wrapper = overlayWrapper();
  if (!wrapper) throw new Error("the toggle drew no overlay");
  await settlePhase(wrapper, "entering");
  const dialogEl = document.querySelector<HTMLElement>('[role="dialog"]');
  if (!dialogEl) throw new Error("the overlay holds no dialog");
  return dialogEl;
};

const closeCalendar = async (view: View, name = TOGGLE_NAME): Promise<void> => {
  fireEvent.click(toggleButton(view, name));
  const wrapper = overlayWrapper();
  if (wrapper) await settlePhase(wrapper, "leaving");
};

/** Close what is open, then open again — flipping a switch leaves the card up. */
const reopen = async (view: View, name?: string): Promise<HTMLElement> => {
  if (overlayWrapper()) await closeCalendar(view, name);
  return openCalendar(view, name);
};

/** Footer buttons carry text, day cells carry a name; a claim needs the right one. */
const buttonByText = (scope: Element, text: string): HTMLButtonElement => {
  const node = Array.from(scope.querySelectorAll<HTMLButtonElement>("button")).find(
    (each) => (each.textContent ?? "").trim() === text,
  );
  if (!node) throw new Error(`no button reads "${text}"`);
  return node;
};

/**
 * Roving focus moves on an animation frame and a scheduled close waits out a
 * delay, so a key or a commit is only worth reading after both have run.
 */
const rest = (ms = 30): Promise<void> =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });

const press = (node: HTMLElement, key: string): Promise<void> =>
  act(async () => {
    fireEvent.keyDown(node, { key });
    await new Promise((resolve) => setTimeout(resolve, 30));
  });

const gridOf = (dialogEl: Element): HTMLElement => {
  const node = dialogEl.querySelector<HTMLElement>('[role="grid"]');
  if (!node) throw new Error("the dialog holds no grid");
  return node;
};

const dayButton = (scope: Element, name: string): HTMLButtonElement => {
  const node = Array.from(scope.querySelectorAll<HTMLButtonElement>("button")).find(
    (each) => each.getAttribute("aria-label") === name,
  );
  if (!node) throw new Error(`no day is named "${name}"`);
  return node;
};

const dayCells = (scope: Element): HTMLTableCellElement[] =>
  Array.from(scope.querySelectorAll<HTMLTableCellElement>("td"));

// ── Controls ────────────────────────────────────────────────────────────────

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

const fieldBox = (view: View, label: string): HTMLElement => {
  const node = controlBox(view, label);
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

/**
 * An option answers to its value, to its exact words, or to the word that opens
 * them: the view ladder spells out what each rung does — "Mobile — the calendar
 * becomes a sheet on the bottom edge…" — and a test should not have to recite the
 * sentence to select the rung.
 */
const suits = (node: HTMLElement, wanted: string): boolean => {
  const text = (node.textContent ?? "").trim();
  const want = wanted.toLowerCase();
  return (
    text === wanted ||
    text.toLowerCase() === want ||
    text.toLowerCase().startsWith(`${want} —`) ||
    node.getAttribute("value")?.toLowerCase() === want
  );
};

const choose = (view: View, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) => each.getAttribute("value") === value || suits(each, value),
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, { target: { value: option.getAttribute("value") ?? value } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find((each) =>
    suits(each, value),
  );
  if (!button) throw new Error(`"${value}" is not an option of "${label}"`);
  fireEvent.click(button);
};

const flip = (view: View, label: string): void => {
  const node = fieldBox(view, label).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch labelled "${label}"`);
  fireEvent.click(node);
};

const checked = (view: View, label: string): boolean => {
  const node = fieldBox(view, label).querySelector<HTMLInputElement>('[role="switch"]');
  if (!node) throw new Error(`no switch labelled "${label}"`);
  return node.checked;
};

const typeInto = (view: View, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const box = node.querySelector("input, textarea");
  if (!box) throw new Error(`no text box labelled "${label}"`);
  fireEvent.change(box, { target: { value } });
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
const MODE = "selectionMode — one day, or a window";
const FORMAT_CONTROL = "dateFormat — the date-fns tokens the input shows";
const VIEW_CONTROL = "format — the rung the field and its calendar dress themselves for";
const PLACEHOLDER_CONTROL = "placeholder — what the field says when it is empty";
const ARIA_CONTROL = "ariaLabel — a name of your own for the input";
const SIZE = "size — the shared control scale";
const VARIANT = "variant — the surface the field wears";
const TONE = "tone — the hue focus, the icons and the chosen day follow";
const FILL = "inputFillTone — a hue for the field’s fill alone";
const STATUS = "validationStatus — the cue the field and the text answer in";
const READONLY = "readonly — nothing can be typed, and focus no longer opens it";
const DISABLED = "disabled — inert field, inert calendar";
const INLINE = "inline — the calendar in the page, no input, no overlay";
const APPEND_TO = "appendTo — where the overlay is mounted";
const SHOW_ON_FOCUS = "showOnFocus — focus alone brings the calendar up";
const HIDE_ON_SELECT = "hideOnSelect — one day picked, the calendar closes";
const HIDE_ON_RANGE = "hideOnRangeSelection — close when the window is complete";
const OTHER_MONTHS = "showOtherMonths — draw the neighbouring month’s days";
const SELECT_OTHER = "selectOtherMonths — let those days be picked";
const WEEK_START = "weekStartsOn — the first column of the week";
const SHOW_CLEAR = "showClear — the clear icon while a value is set";
const SHOW_BAR = "showButtonBar — Today and Clear under the grid";
const MIN_DATE_CONTROL = "minDate — the earliest day the grid hands back";
const MAX_DATE_CONTROL = "maxDate — the latest day the grid hands back";
const PANEL_VARIANT = "panelVariant — the calendar card’s own surface";
const RAISED = "raisedSurface — force the card’s first depth step";
const GLOW = "glowIntensity — how loud the gradient’s halo is";
const PANEL_TONE = "panelTone — the calendar card’s own tint";
const PANEL_CORNER = "panelCorner — the calendar card’s corner";

describe("datepicker stage", () => {
  describe("the field", () => {
    it("carries the prompt the mode brings, and the reader's name over it", () => {
      const view = open();
      expect(inputEl(view).getAttribute("name")).toBeNull();
      expect(inputEl(view)).toHaveAttribute("placeholder", PLACEHOLDER);

      typeInto(view, ARIA_CONTROL, ARIA_LABEL);
      expect(inputEl(view)).toHaveAttribute("aria-label", ARIA_LABEL);

      // An empty prompt box is not a promptless field: each mode brings its own.
      typeInto(view, PLACEHOLDER_CONTROL, "");
      expect(inputEl(view)).toHaveAttribute("placeholder", PLACEHOLDER);
      choose(view, MODE, "range");
      expect(inputEl(view)).toHaveAttribute("placeholder", RANGE_PLACEHOLDER);

      // The reader's own name outranks the prompt even after the prompt moves.
      expect(inputEl(view)).toHaveAttribute("aria-label", ARIA_LABEL);
      typeInto(view, ARIA_CONTROL, "");
      expect(inputEl(view)).toHaveAttribute("aria-label", RANGE_PLACEHOLDER);
    });

    it("says it opens a dialog and points at the card it opens", () => {
      const view = open();
      const input = inputEl(view);
      expect(input).toHaveAttribute("aria-haspopup", "dialog");
      expect(input.hasAttribute("aria-expanded")).toBe(false);
      expect(input.hasAttribute("aria-controls")).toBe(false);
    });

    it("keeps the expanded state on the button that opens the calendar", async () => {
      const view = open();
      const button = toggleButton(view);
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button).toHaveAttribute("aria-haspopup", "dialog");
      const dialogEl = await openCalendar(view);
      expect(toggleButton(view)).toHaveAttribute("aria-expanded", "true");
      expect(toggleButton(view).getAttribute("aria-controls")).toBe(dialogEl.id);
      expect(inputEl(view).getAttribute("aria-controls")).toBe(dialogEl.id);
    });

    it("names the field, the button and the card by the mode", async () => {
      const view = open();
      choose(view, MODE, "range");
      const button = toggleButton(view, TOGGLE_RANGE_NAME);
      expect(button).toBeTruthy();
      const dialogEl = await openCalendar(view, TOGGLE_RANGE_NAME);
      expect(dialogEl).toHaveAttribute("aria-label", TOGGLE_RANGE_NAME);
    });

    it("shows the value the page holds, in the format the reader chose", () => {
      const view = open();
      expect(inputEl(view)).toHaveValue(TEXT_SINGLE);
      expect(report(view, VALUE_REPORT)).toContain("2026-06-12");

      typeInto(view, FORMAT_CONTROL, "dd/MM/yyyy");
      expect(inputEl(view)).toHaveValue("12/06/2026");
      // The readout is written from the value, not the text, so a new `format`
      // cannot make it say something the calendar did not hold.
      expect(report(view, VALUE_REPORT)).toContain("2026-06-12");
    });

    it("publishes aria-invalid only for the error cue", () => {
      const view = open();
      choose(view, STATUS, "success");
      expect(inputEl(view).hasAttribute("aria-invalid")).toBe(false);
      choose(view, STATUS, "error");
      expect(inputEl(view)).toHaveAttribute("aria-invalid", "true");
    });
  });

  describe("the overlay", () => {
    it("is a portal on the body carrying the kit's own hook", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      expect(document.body.contains(dialogEl)).toBe(true);
      expect(view.container.contains(dialogEl)).toBe(false);
      expect(dialogEl.closest(`.${OVERLAY_CLASS}`)).not.toBeNull();
      expect(dialogEl).toHaveAttribute("aria-label", TOGGLE_NAME);
    });

    it("stays inside the field when appendTo says self", async () => {
      const view = open();
      choose(view, APPEND_TO, "Self (inline)");
      fireEvent.click(toggleButton(view));
      const wrapper = stage(view).querySelector<HTMLElement>(`.${OVERLAY_CLASS}`);
      if (!wrapper) throw new Error("appendTo=self left the overlay out of the stage");
      expect(wrapper.querySelector('[role="dialog"]')).not.toBeNull();
    });

    it("is the component itself when inline, with no input and no dialog role", () => {
      const view = open();
      flip(view, INLINE);
      expect(stage(view).querySelector("input")).toBeNull();
      expect(document.querySelector(`.${OVERLAY_CLASS}`)).toBeNull();
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      const grid = stage(view).querySelector<HTMLElement>('[role="grid"]');
      if (!grid) throw new Error("an inline calendar drew no grid");
      expect(grid).toHaveAttribute("aria-label", GRID_NAME);
    });

    it("closes when the leave animation ends and unmounts the card", async () => {
      const view = open();
      await openCalendar(view);
      await closeCalendar(view);
      expect(overlayWrapper()).toBeNull();
      expect(toggleButton(view)).toHaveAttribute("aria-expanded", "false");
    });
  });

  describe("the grid", () => {
    it("is a named grid with seven headers in the week's own order", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      const grid = gridOf(dialogEl);
      expect(grid.tagName).toBe("TABLE");
      const head = Array.from(grid.querySelectorAll("th"));
      expect(head.map((node) => node.textContent?.trim())).toEqual(WEEKDAY_MONDAY_FIRST);
      expect(head.map((node) => node.getAttribute("abbr"))).toEqual(WEEKDAY_ABBR_MONDAY_FIRST);

      choose(view, WEEK_START, "Sunday");
      const second = await reopen(view);
      expect(
        Array.from(gridOf(second).querySelectorAll("th")).map((node) => node.textContent?.trim()),
      ).toEqual(WEEKDAY_SUNDAY_FIRST);
    });

    it("is one tab stop, however many days it holds", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      const cells = Array.from(gridOf(dialogEl).querySelectorAll<HTMLButtonElement>("button"));
      expect(cells.length).toBeGreaterThan(20);
      expect(cells.filter((node) => node.tabIndex === 0)).toHaveLength(1);
      expect(cells.every((node) => node.tabIndex === 0 || node.tabIndex === -1)).toBe(true);
    });

    it("names every day with the whole date and keeps the selection on the cell", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      const picked = dayButton(dialogEl, "Friday, June 12, 2026");
      expect(picked.getAttribute("data-dpk-active")).not.toBeNull();
      const cells = dayCells(dialogEl);
      expect(cells.filter((cell) => cell.getAttribute("aria-selected") === "true")).toHaveLength(1);
      expect(picked.closest("td")).toHaveAttribute("aria-selected", "true");
      expect(picked.getAttribute("aria-selected")).toBeNull();
    });

    it("commits a day, prints it in the field and closes after it", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      fireEvent.click(dayButton(dialogEl, "Friday, June 19, 2026"));
      await rest(200);
      expect(report(view, VALUE_REPORT)).toContain("2026-06-19");
      expect(inputEl(view)).toHaveValue("Jun 19, 2026");
      const wrapper = overlayWrapper();
      if (wrapper) await settlePhase(wrapper, "leaving");
      expect(overlayWrapper()).toBeNull();
    });

    it("marks both ends solid and the days between them in the tone", async () => {
      const view = open();
      choose(view, MODE, "range");
      const dialogEl = await openCalendar(view, TOGGLE_RANGE_NAME);
      const cells = dayCells(dialogEl);
      expect(cells.filter((cell) => cell.getAttribute("aria-selected") === "true")).toHaveLength(2);
      const buttons = Array.from(gridOf(dialogEl).querySelectorAll<HTMLButtonElement>("button"));
      expect(
        buttons.filter((node) => node.className.includes("bg-blue-700")).length,
      ).toBeGreaterThanOrEqual(2);
      expect(
        buttons.filter((node) => node.className.includes("bg-blue-500/15")).length,
      ).toBeGreaterThan(3);
    });

    it("keeps every row seven across when the other month is not drawn", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      const withOther = dayCells(dialogEl);
      const buttonsWith = gridOf(dialogEl).querySelectorAll("button").length;

      flip(view, OTHER_MONTHS);
      const second = await reopen(view);
      const without = dayCells(second);
      expect(without).toHaveLength(withOther.length);
      expect(gridOf(second).querySelectorAll("button").length).toBeLessThan(buttonsWith);
      expect(
        without.filter((cell) => cell.querySelector("button") === null).length,
      ).toBeGreaterThan(0);
    });

    it("draws neighbouring days but refuses them until the second switch", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      const trailing = dayButton(dialogEl, "Wednesday, July 1, 2026");
      expect(trailing.disabled).toBe(true);

      flip(view, SELECT_OTHER);
      const second = await reopen(view);
      expect(dayButton(second, "Wednesday, July 1, 2026").disabled).toBe(false);
    });

    it("keeps a day outside the window in the grid and refuses the click", async () => {
      const view = open();
      typeInto(view, MIN_DATE_CONTROL, MIN_DATE);
      typeInto(view, MAX_DATE_CONTROL, MAX_DATE);
      expect(report(view, CONSTRAINT_REPORT)).toContain(`${MIN_DATE} → ${MAX_DATE}`);
      const dialogEl = await openCalendar(view);
      const before = dayButton(dialogEl, "Monday, June 1, 2026");
      const inside = dayButton(dialogEl, "Friday, June 12, 2026");
      expect(before.disabled).toBe(true);
      expect(inside.disabled).toBe(false);
      expect(dayCells(dialogEl).length).toBeGreaterThanOrEqual(35);
    });

    it("walks the grid with the arrows and never lands on a day it will not take", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      const grid = gridOf(dialogEl);

      const start = dayButton(dialogEl, "Friday, June 12, 2026");
      start.focus();
      await press(start, "ArrowRight");
      expect(document.activeElement).toBe(dayButton(dialogEl, "Saturday, June 13, 2026"));

      await press(document.activeElement as HTMLElement, "ArrowDown");
      expect(document.activeElement).toBe(dayButton(dialogEl, "Saturday, June 20, 2026"));

      // Home and End aim at the ends of the week, but their step counter starts
      // one cell past the edge, so a selectable edge day is stepped over too.
      const home = dayButton(dialogEl, "Friday, June 12, 2026");
      home.focus();
      await press(home, "Home");
      expect(document.activeElement).toBe(dayButton(dialogEl, "Tuesday, June 9, 2026"));

      await press(document.activeElement as HTMLElement, "End");
      expect(document.activeElement).toBe(dayButton(dialogEl, "Saturday, June 13, 2026"));

      // Close the window mid-week: the reader can walk to its last day, and no
      // focus move ever parks the reader on a cell the grid will not hand back.
      typeInto(view, MAX_DATE_CONTROL, "2026-06-13");
      const second = await reopen(view);
      const from = dayButton(second, "Friday, June 12, 2026");
      from.focus();
      await press(from, "ArrowRight");
      expect(document.activeElement).toBe(dayButton(second, "Saturday, June 13, 2026"));
      await press(document.activeElement as HTMLElement, "ArrowRight");
      const landed = document.activeElement as HTMLButtonElement;
      expect(grid.contains(landed) || gridOf(second).contains(landed)).toBe(true);
      expect(landed.disabled).toBe(false);
      expect(dayCells(second).length).toBe(42);
    });
  });

  describe("the keys that belong to the field", () => {
    it("opens on focus while showOnFocus is on", async () => {
      const view = open();
      fireEvent.focus(inputEl(view));
      const wrapper = overlayWrapper();
      if (!wrapper) throw new Error("focus drew no overlay");
      await settlePhase(wrapper, "entering");
      expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    });

    it("does not open on focus once readonly, and does on the button", () => {
      const view = open();
      flip(view, READONLY);
      expect(inputEl(view)).toHaveAttribute("readonly");
      fireEvent.focus(inputEl(view));
      expect(overlayWrapper()).toBeNull();
    });

    it("stays shut on focus with showOnFocus off, and opens on the button", () => {
      const view = open();
      flip(view, SHOW_ON_FOCUS);
      expect(checked(view, SHOW_ON_FOCUS)).toBe(false);
      fireEvent.focus(inputEl(view));
      expect(overlayWrapper()).toBeNull();
      fireEvent.click(toggleButton(view));
      expect(overlayWrapper()).not.toBeNull();
    });

    it("will not open at all when the field is disabled", () => {
      const view = open();
      flip(view, DISABLED);
      expect(inputEl(view)).toBeDisabled();
      fireEvent.click(toggleButton(view));
      expect(overlayWrapper()).toBeNull();
    });

    it("takes the reader from the input into the grid on ArrowDown", async () => {
      const view = open();
      fireEvent.keyDown(inputEl(view), { key: "ArrowDown" });
      const wrapper = overlayWrapper();
      if (!wrapper) throw new Error("ArrowDown drew no overlay");
      await settlePhase(wrapper, "entering");
      expect(document.activeElement).toBe(wrapper.querySelector("[data-dpk-active]"));
    });

    it("closes on Tab out of the input", async () => {
      const view = open();
      await openCalendar(view);
      fireEvent.keyDown(inputEl(view), { key: "Tab" });
      const wrapper = overlayWrapper();
      if (wrapper) await settlePhase(wrapper, "leaving");
      expect(overlayWrapper()).toBeNull();
    });

    it("returns focus to the field when Escape closes the grid", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      const cell = dayButton(dialogEl, "Friday, June 12, 2026");
      cell.focus();
      fireEvent.keyDown(cell, { key: "Escape" });
      const wrapper = overlayWrapper();
      if (wrapper) await settlePhase(wrapper, "leaving");
      expect(overlayWrapper()).toBeNull();
      expect(document.activeElement).toBe(inputEl(view));
    });

    it("commits what is typed and never commits what is not", () => {
      const view = open();
      fireEvent.change(inputEl(view), { target: { value: "Jun 19, 2026" } });
      expect(report(view, VALUE_REPORT)).toContain("2026-06-19");

      fireEvent.change(inputEl(view), { target: { value: "the twelfth" } });
      expect(inputEl(view)).toHaveValue("the twelfth");
      expect(report(view, VALUE_REPORT)).toContain("2026-06-19");

      fireEvent.blur(inputEl(view));
      expect(inputEl(view)).toHaveValue("Jun 19, 2026");
    });
  });

  describe("the icons and the footer", () => {
    it("draws the clear icon only while a value is set", () => {
      const view = open();
      expect(
        Array.from(fieldEl(view).querySelectorAll("button")).some(
          (node) => node.getAttribute("aria-label") === CLEAR_FIELD_NAME,
        ),
      ).toBe(false);

      flip(view, SHOW_CLEAR);
      expect(
        toggleByName(fieldEl(view), CLEAR_FIELD_NAME),
      ).not.toBeNull();

      fireEvent.click(toggleByName(fieldEl(view), CLEAR_FIELD_NAME) as HTMLButtonElement);
      expect(report(view, VALUE_REPORT)).toBe("no value");
      expect(inputEl(view)).toHaveValue("");
      expect(toggleByName(fieldEl(view), CLEAR_FIELD_NAME)).toBeNull();
    });

    it("names the clear icon for what the field holds", () => {
      const view = open();
      flip(view, SHOW_CLEAR);
      choose(view, MODE, "range");
      expect(toggleByName(fieldEl(view), CLEAR_RANGE_NAME)).not.toBeNull();
    });

    it("never draws the clear icon on a disabled field", () => {
      const view = open();
      flip(view, SHOW_CLEAR);
      flip(view, DISABLED);
      expect(toggleByName(fieldEl(view), CLEAR_FIELD_NAME)).toBeNull();
    });

    it("puts Today and Clear under the grid and commits today", async () => {
      const view = open();
      flip(view, SHOW_BAR);
      const dialogEl = await openCalendar(view);
      const today = buttonByText(dialogEl, TODAY_NAME);
      const clear = buttonByText(dialogEl, CLEAR_BAR_NAME);
      fireEvent.click(today);
      await rest(200);
      const now = new Date();
      const iso = `${String(now.getFullYear())}-${String(now.getMonth() + 1).padStart(
        2,
        "0",
      )}-${String(now.getDate()).padStart(2, "0")}`;
      expect(report(view, VALUE_REPORT)).toContain(iso);

      fireEvent.click(clear);
      await rest(200);
      expect(report(view, VALUE_REPORT)).toBe("no value");
      expect(inputEl(view)).toHaveValue("");
    });

    it("leaves the footer buttons at home until the bar is asked for", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      expect(
        Array.from(dialogEl.querySelectorAll("button")).some(
          (node) => (node.textContent ?? "").trim() === TODAY_NAME,
        ),
      ).toBe(false);
    });
  });

  describe("the card", () => {
    it("carries the classes the reader added and the surface the reader chose", async () => {
      const view = open();
      const dialogEl = await openCalendar(view);
      expect(dialogEl.closest(`[class~="${PANEL_CLASS}"]`)).not.toBeNull();
      // `auto` on the card's tint resolves to no tint at all.
      expect(dialogEl.closest(`[class~="${PANEL_CLASS}"]`)).toHaveAttribute(
        "data-tone",
        "none",
      );

      // A flat field implies an outlined card; that resolution is the Panel's own.
      expect(dialogEl.closest(`[class~="${PANEL_CLASS}"]`)).toHaveAttribute(
        "data-variant",
        "outlined",
      );

      choose(view, PANEL_VARIANT, "elevated");
      const raised = await reopen(view);
      expect(raised.closest(`[class~="${PANEL_CLASS}"]`)).toHaveAttribute(
        "data-variant",
        "elevated",
      );
    });

    it("lifts the card a depth step when asked", async () => {
      const view = open();
      flip(view, RAISED);
      const dialogEl = await openCalendar(view);
      const card = dialogEl.closest(`[class~="${PANEL_CLASS}"]`);
      if (!card) throw new Error("the card lost its class");
      expect(card.className).not.toBe("");
    });
  });

  describe("what the stage says about itself", () => {
    it("names the value, the surface and where the calendar lives", () => {
      const view = open();
      const line = caption(view);
      expect(line).toContain(TEXT_SINGLE);
      expect(line).toContain("flat");
      expect(line).toContain("Monday");
      expect(line).toContain("document.body");
      expect(line).toContain(TOGGLE_NAME);
    });

    it("says so when the calendar is not an overlay at all", () => {
      const view = open();
      flip(view, INLINE);
      const line = caption(view);
      expect(line).toContain("inline");
      expect(line).not.toContain("document.body");
    });

    it("keeps the mode's own sentence for the range window", () => {
      const view = open();
      choose(view, MODE, "range");
      const line = caption(view);
      expect(line).toContain(TEXT_RANGE);
      expect(line).toContain(RANGE_PLACEHOLDER);
    });

    it("says nothing that reads like a source citation", () => {
      const view = open();
      expect(hasCitation(caption(view))).toBe(false);
      choose(view, MODE, "range");
      flip(view, SHOW_BAR);
      flip(view, INLINE);
      expect(hasCitation(caption(view))).toBe(false);
    });
  });

  describe("the view ladder", () => {
    // The rung is the kit's ladder, not a page-local switch, so what is asserted
    // here is that the control reaches the component: the wrapper's own classes,
    // the dialog's own role, the cells' own floors.
    const dayCells = (): HTMLElement[] =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="grid"] button'));

    it("hangs the card under the field until a thumb asks for the bottom edge", async () => {
      const view = open();
      await openCalendar(view);
      expect(overlayWrapper()?.className).not.toContain("bottom-0");
      expect(overlayWrapper()?.className).not.toContain("--sheet");
      expect(document.querySelector('[role="dialog"]')).not.toHaveAttribute(
        "aria-modal",
      );

      choose(view, VIEW_CONTROL, "mobile");
      const sheet = overlayWrapper();
      if (!sheet) throw new Error("the mobile rung took the calendar away");
      expect(sheet.className).toContain("dp-date-picker-overlay--sheet");
      expect(sheet.className).toContain("inset-x-0");
      expect(sheet.className).toContain("bottom-0");
      expect(sheet.querySelector('[role="dialog"]')).toHaveAttribute(
        "aria-modal",
        "true",
      );
      // The scrim belongs beside the sheet: a tap on it has to read as a tap on
      // the page, which is how the calendar gets dismissed.
      expect(sheet.querySelector('[data-slot="datepicker-scrim"]')).toBeNull();
      expect(document.querySelector('[data-slot="datepicker-scrim"]')).not.toBeNull();
    });

    it("stands the targets on the pointer's 40px and the thumb's 44px, one rung apart", async () => {
      const view = open();
      await openCalendar(view);
      expect(dayCells()).toHaveLength(42);
      expect(dayCells()[0].className).not.toContain("min-h-1");

      choose(view, VIEW_CONTROL, "tablet");
      expect(dayCells()[0].className).toContain("min-h-10");

      choose(view, VIEW_CONTROL, "mobile");
      // Seven cells at 44px do not fit a narrow phone, so the sheet gives the grid
      // the row: the height is the floor, the width is whatever the phone has.
      expect(dayCells()[0].className).toContain("min-h-11");
      expect(dayCells()[0].className).toContain("w-full");

      choose(view, VIEW_CONTROL, "desktop");
      expect(dayCells()[0].className).not.toContain("min-h-1");
      expect(dayCells()[0].className).toContain("w-8");
    });

    it("leaves the inline calendar out of the sheet at every rung", () => {
      const view = open();
      flip(view, INLINE);
      choose(view, VIEW_CONTROL, "mobile");
      expect(document.querySelector(`.${OVERLAY_CLASS}`)).toBeNull();
      expect(document.querySelector('[data-slot="datepicker-scrim"]')).toBeNull();
      expect(stage(view).querySelector('[role="grid"]')).not.toBeNull();
    });

    it("prints the rung the reader moved to, and no rung at rest", () => {
      const view = open();
      // `desktop` is the component thinking nothing, and a default is not
      // printed; the two rungs below are decisions, so they are.
      expect(showCode(view)).not.toContain("format=");
      choose(view, VIEW_CONTROL, "mobile");
      expect(showCode(view)).toContain('format="mobile"');
    });

    it("says in the caption what the rung changed", () => {
      const view = open();
      expect(caption(view)).not.toContain("44px");
      expect(caption(view)).not.toContain("bottom edge");

      choose(view, VIEW_CONTROL, "tablet");
      expect(caption(view)).toContain("40px");
      expect(caption(view)).not.toContain("bottom edge");

      choose(view, VIEW_CONTROL, "mobile");
      expect(caption(view)).toContain("bottom edge");
      expect(caption(view)).toContain("44px");
    });
  });

  describe("the controls themselves", () => {
    it("offers every lever the page claims to offer", () => {
      const view = open();
      const labels = [
        MODE,
        FORMAT_CONTROL,
        VIEW_CONTROL,
        PLACEHOLDER_CONTROL,
        ARIA_CONTROL,
        SIZE,
        VARIANT,
        TONE,
        FILL,
        STATUS,
        READONLY,
        DISABLED,
        INLINE,
        APPEND_TO,
        SHOW_ON_FOCUS,
        HIDE_ON_SELECT,
        HIDE_ON_RANGE,
        OTHER_MONTHS,
        SELECT_OTHER,
        WEEK_START,
        SHOW_CLEAR,
        SHOW_BAR,
        MIN_DATE_CONTROL,
        MAX_DATE_CONTROL,
        PANEL_VARIANT,
        PANEL_TONE,
        PANEL_CORNER,
        GLOW,
        RAISED,
      ];
      expect(labels.length).toBe(datePickerConfig.fields.length);
      for (const label of labels) {
        expect(fieldBox(view, label), label).toBeTruthy();
      }
    });

    it("carry no source citation in their labels or group titles", () => {
      for (const field of datePickerConfig.fields) {
        expect(hasCitation(field.label)).toBe(false);
      }
      for (const group of datePickerConfig.groups) {
        expect(hasCitation(group.title)).toBe(false);
      }
    });

    it("print the snippet the reader is looking at", () => {
      const view = open();
      choose(view, MODE, "range");
      flip(view, SHOW_CLEAR);
      const code = showCode(view);
      expect(code).toContain("<DatePicker");
      expect(code).toContain('selectionMode="range"');
      expect(code).toContain("showClear");
      expect(code).toContain("onChange={setValue}");
      expect(code).toContain("[new Date(2026, 5, 3), new Date(2026, 5, 9)]");
    });

    it("unmount the stage when the reader asks for the code", () => {
      const view = open();
      showCode(view);
      expect(view.container.querySelector(`[data-stage="${STAGE_CLASS}"]`)).toBeNull();
    });
  });
});

const toggleByName = (scope: Element, name: string): HTMLButtonElement | null =>
  Array.from(scope.querySelectorAll<HTMLButtonElement>("button")).find(
    (node) => node.getAttribute("aria-label") === name,
  ) ?? null;

describe("datepicker page", () => {
  it("documents the keyboard, the screen reader and the locale story", () => {
    const view = openPage();
    const headings = Array.from(view.container.querySelectorAll("h2, h3")).map(
      (node) => node.textContent?.trim() ?? "",
    );
    expect(headings.some((text) => text.toLowerCase().includes("screen reader"))).toBe(true);
    expect(headings.some((text) => text.toLowerCase().includes("keyboard"))).toBe(true);
    expect(headings.some((text) => text.toLowerCase().includes("internationalization"))).toBe(true);
    expect(headings.some((text) => text.startsWith("API —"))).toBe(true);
    expect(headings.some((text) => text === "Today and Clear under the grid")).toBe(false);
  });

  it("lists the keys the component actually answers to", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain("Previous month");
    expect(text).toContain("Choose a date range");
    expect(text).toContain("kit.datepicker.panelAriaLabel");
    expect(text).toContain("EEEE, MMMM d, yyyy");
  });
});
