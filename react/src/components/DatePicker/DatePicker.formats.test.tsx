import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DatePicker from "./DatePicker";
import { DATEPICKER_FORMATS } from "./types";
import { COMPONENT_FORMATS } from "../../theme/Theme";

/**
 * The rung tests for the calendar. The overlay's enter/leave classes only
 * complete via `animationend`, which jsdom never fires on its own, so opening
 * means clicking and then advancing the state machine by hand — the same helper
 * the main suite uses, dispatched under both the prefixed and unprefixed name
 * because jsdom's CSSStyleDeclaration exposes `webkitAnimation` and so React 19
 * subscribes to the legacy name.
 */
const completeOverlayPhase = (wrapper: Element, phase: "entering" | "leaving") =>
  act(async () => {
    const animationName =
      phase === "entering"
        ? "date-picker-overlay-enter"
        : "date-picker-overlay-leave";
    for (const type of ["animationend", "webkitAnimationEnd"]) {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, "animationName", { value: animationName });
      wrapper.dispatchEvent(event);
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  });

const openOverlay = async () => {
  fireEvent.click(screen.getByRole("button", { name: /Choose a date/ }));
  const wrapper = document.querySelector<HTMLElement>(".dp-date-picker-overlay");
  expect(wrapper).not.toBeNull();
  await completeOverlayPhase(wrapper as Element, "entering");
};

const dayCells = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="grid"] button'));
const navButton = (name: RegExp) => screen.getByRole("button", { name });
const input = () => screen.getByRole("textbox");
const dialog = () => screen.getByRole("dialog");
const fieldBox = () => input().closest("span") as HTMLElement;

/** The class list of every part the rung is allowed to touch. */
const dress = async () => {
  await openOverlay();
  return {
    days: dayCells().map((cell) => cell.className),
    prev: navButton(/Previous month/).className,
    next: navButton(/Next month/).className,
    monthTitle: navButton(/Choose month/).className,
    yearTitle: navButton(/Choose year/).className,
    input: input().className,
    box: fieldBox().className,
  };
};

beforeEach(() => {
  cleanup();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 7, 18, 12, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe("DatePicker — mobile format", () => {
  it("stands every day cell on the 44px floor without shrinking the grid", async () => {
    render(<DatePicker format="mobile" />);
    await openOverlay();
    // 6×7 cells; a rung that made the grid wider than the phone would be a
    // rung nobody can ship, so the count is part of the claim.
    expect(dayCells()).toHaveLength(42);
    for (const cell of dayCells()) {
      expect(cell.className).toContain("min-h-11");
      // No width floor on the rung, deliberately: 7 × 44px plus the panel's own
      // 24px of padding is 332px, which a 320px screen cannot spare — and the
      // sheet clips what does not fit, taking a weekday column with it. The sheet
      // gives the row to the grid instead, so a cell is as wide as the phone has.
      expect(cell.className).toContain("w-full");
      expect(cell.className).not.toContain("min-w-11");
    }
  });

  it("floors the field's two smallest targets and sets the input's text", async () => {
    render(<DatePicker format="mobile" defaultValue={new Date(2026, 7, 18)} />);
    await openOverlay();
    expect(navButton(/Choose a date/).className).toContain("min-h-11");
    // 16px, because iOS zooms the page when a focused field is smaller — the one
    // typographic change in the batch, and it replaces the size token rather than
    // sitting beside it.
    expect(input().className).toContain("text-base");
    expect(input().className).not.toContain("text-sm");
    expect(fieldBox().className).toContain("min-h-11");
  });

  it("floors the month tiles", async () => {
    render(<DatePicker format="mobile" />);
    await openOverlay();
    fireEvent.click(navButton(/Choose month/));
    // Named by their own text — the short month name the panel renders.
    expect(
      screen.getByRole("button", { name: "Mar" }).className,
    ).toContain("min-h-11");
  });

  it("floors the year tiles", async () => {
    render(<DatePicker format="mobile" />);
    await openOverlay();
    // The year view is reached from the date view, whose header is the only one
    // with the two title buttons.
    fireEvent.click(navButton(/Choose year/));
    expect(
      screen.getByRole("button", { name: "2021" }).className,
    ).toContain("min-h-11");
  });

  it("leaves the Today and Clear buttons to the size scale", async () => {
    // The rung grows what the calendar's own grid and chrome are; the bar's
    // `Button`s follow `size`, and growing them here would make the footer the
    // loudest thing in the sheet.
    render(<DatePicker format="mobile" showButtonBar />);
    await openOverlay();
    const today = screen.getByRole("button", { name: /today/i });
    expect(today.className).not.toContain("min-h-11");
    expect(screen.getByRole("button", { name: /clear/i }).className).not.toContain(
      "min-h-11",
    );
  });
});

describe("DatePicker — tablet format", () => {
  it("floors the calendar at the pointer's 40px, not the thumb's 44", async () => {
    render(<DatePicker format="tablet" />);
    await openOverlay();
    for (const cell of dayCells()) {
      expect(cell.className).toContain("min-h-10");
      expect(cell.className).not.toContain("min-h-11");
    }
    expect(navButton(/Previous month/).className).toContain("min-w-10");
  });

  it("leaves the input's text size to the size scale", () => {
    // A tablet viewport does not zoom on a focused field the way phone Safari
    // does, so `text-base` is not this rung's business.
    render(<DatePicker format="tablet" />);
    expect(input().className).toContain("text-sm");
    expect(input().className).not.toContain("text-base");
  });
});

describe("the field's glyphs and gaps follow the boxes they live in", () => {
  // Flooring a box without dressing what sits in it is how a thumb-sized field ends
  // up reading as a padded one: a 20px glyph centred in a 44px box has 12px of air
  // each side, and the `ml-2` that once separated two 20px boxes stacks on top of
  // it. So the rung grows the glyph a step and lets the gap go. Desktop must be
  // exactly what it always was.
  const toggle = () => screen.getByRole("button", { name: /Choose a date/ });
  const clear = () => screen.getByRole("button", { name: "Clear date" });
  // The size lives on `CustomIcon`'s wrapper, not the svg — the svg is `h-full
  // w-full` inside it, which is how a glyph fills whatever box the rung gave it.
  const glyph = (node: HTMLElement) =>
    node.firstElementChild?.getAttribute("class") ?? "";

  it("leaves the glyph and the margin alone at desktop", () => {
    render(<DatePicker defaultValue={new Date(2026, 7, 18)} showClear />);
    expect(toggle().className).toContain("ml-2");
    expect(toggle().className).not.toContain("ml-0");
    // 20px glyph in a 20px box: the box is filled, which is the proportion the
    // rung has to bring back once it has grown the box.
    expect(glyph(toggle())).toContain("h-5 w-5");
    expect(glyph(clear())).toContain("h-5 w-5");
  });

  it("does not stack the size token's padding on top of the floor", () => {
    // The floored button lives *inside* the field's padding, so flooring the button
    // and keeping `py-2` produced a 61px field with 24px of air above the text where
    // the desktop field has 13 — the field's own `min-h-11` never got to be the
    // answer, because the child it floors already overflowed it. At the rungs the
    // floor is the height and the vertical padding is nothing.
    render(<DatePicker defaultValue={new Date(2026, 7, 18)} />);
    expect(fieldBox().className).toContain("py-2");
    expect(fieldBox().className).not.toContain("py-0");

    for (const rung of ["tablet", "mobile"] as const) {
      cleanup();
      render(<DatePicker format={rung} defaultValue={new Date(2026, 7, 18)} />);
      expect(fieldBox().className).toContain("py-0");
      expect(fieldBox().className).not.toContain("py-2");
      // The height now comes from the floor alone.
      expect(fieldBox().className).toContain(
        rung === "mobile" ? "min-h-11" : "min-h-10",
      );
      // The horizontal inset belongs to the size scale and never moves: 12px at
      // `md` on every rung, which is why the text's left edge lines up across all
      // three. Only the vertical axis is the rung's to change.
      expect(fieldBox().className).toContain("px-3");
    }
  });

  it("takes the padding out of the underline field the same way", () => {
    // The underline carries its own bottom room (`pb-3`) for the rule, and the same
    // floored button inside it. The rule still sits on the box's bottom edge.
    render(<DatePicker variant="underline" defaultValue={new Date(2026, 7, 18)} />);
    expect(fieldBox().className).toContain("pt-2");
    cleanup();
    render(
      <DatePicker
        variant="underline"
        format="mobile"
        defaultValue={new Date(2026, 7, 18)}
      />,
    );
    expect(fieldBox().className).toContain("py-0");
    expect(fieldBox().className).not.toContain("pb-3");
  });

  it("grows the glyph and collapses the margin at both rungs", () => {
    for (const rung of ["tablet", "mobile"] as const) {
      cleanup();
      render(
        <DatePicker
          format={rung}
          defaultValue={new Date(2026, 7, 18)}
          showClear
        />,
      );
      const floor = rung === "mobile" ? "min-w-11" : "min-w-10";
      for (const button of [toggle(), clear()]) {
        expect(button.className).toContain(floor);
        expect(button.className).toContain("ml-0");
        expect(button.className).not.toContain("ml-2");
        // 24px — the kit's `md`, and the size a `lg` field already draws.
        expect(glyph(button)).toContain("h-6 w-6");
      }
    }
  });
});

describe("DatePicker — desktop is what it was", () => {
  // The house guard for "the rung did not move the default view": an explicit
  // `desktop` must render the strings the unpinned twin renders, on every element
  // the ladder is allowed to touch.
  it("renders the unpinned twin byte for byte", async () => {
    const { unmount } = render(<DatePicker />);
    const before = await dress();
    unmount();
    render(<DatePicker format="desktop" />);
    const after = await dress();
    expect(after).toEqual(before);
  });

  it("puts no floor anywhere and keeps the size token's text", async () => {
    render(<DatePicker />);
    await openOverlay();
    for (const cell of dayCells()) {
      expect(cell.className).not.toContain("min-h-");
      expect(cell.className).toContain("h-8 w-8");
    }
    expect(navButton(/Previous month/).className).not.toContain("min-h-");
    expect(navButton(/Choose month/).className).not.toContain("min-h-");
    expect(input().className).toContain("text-sm");
    expect(fieldBox().className).not.toContain("min-h-");
  });

  it("is the theme's ladder, not a copy of it", () => {
    expect(DATEPICKER_FORMATS).toBe(COMPONENT_FORMATS);
  });
});

// ── The sheet: the mobile rung's one structural change ──────────────────────
//
// The claims worth testing are the ones that could quietly break the desktop
// card while making the sheet: that the wrapper is still the element the phase
// machine animates and the tests query, that its first child is still the Panel
// card, that the scrim dismisses without being swallowed by the overlay's own
// outside-click exemption, and that `inline` never becomes a sheet at all.
describe("DatePicker — mobile opens as a bottom sheet", () => {
  const wrapper = () =>
    document.querySelector<HTMLElement>(".dp-date-picker-overlay");
  const scrim = () =>
    document.querySelector<HTMLElement>('[data-slot="datepicker-scrim"]');

  it("sits at the bottom of the viewport instead of under the field", async () => {
    render(<DatePicker format="mobile" />);
    await openOverlay();
    const el = wrapper() as HTMLElement;
    expect(el.className).toContain("dp-date-picker-overlay--sheet");
    expect(el.className).toContain("inset-x-0");
    expect(el.className).toContain("bottom-0");
    // The hook is still called — hooks are not conditional — but its answer to
    // "where under the field" is not this view's answer.
    expect(el.style.top).toBe("");
    expect(el.style.left).toBe("");
    expect(el.style.visibility).not.toBe("hidden");
  });

  it("puts the scrim beside the sheet, never inside it", async () => {
    render(<DatePicker format="mobile" />);
    await openOverlay();
    const el = wrapper() as HTMLElement;
    const s = scrim() as HTMLElement;
    expect(s).not.toBeNull();
    expect(el.contains(s)).toBe(false);
    // The invariant the whole suite leans on: the wrapper's first child is the
    // calendar card, sheet or no sheet.
    expect(el.firstElementChild).not.toBe(s);
    expect(el.firstElementChild?.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it("dismisses on a tap on the scrim", async () => {
    render(<DatePicker format="mobile" />);
    await openOverlay();
    // The scrim is outside `overlayRef` by construction, so the existing
    // document-level pointer-down handler treats it as the page it is.
    fireEvent.pointerDown(scrim() as HTMLElement);
    await completeOverlayPhase(wrapper() as Element, "leaving");
    expect(wrapper()).toBeNull();
  });

  it("holds the page behind it still while it is open", async () => {
    render(<DatePicker format="mobile" />);
    expect(document.body.style.overflow).toBe("");
    await openOverlay();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.pointerDown(scrim() as HTMLElement);
    await completeOverlayPhase(wrapper() as Element, "leaving");
    expect(document.body.style.overflow).toBe("");
  });

  it("claims the grabber as decoration and the dialog as modal", async () => {
    render(<DatePicker format="mobile" />);
    await openOverlay();
    const grabber = (wrapper() as HTMLElement).querySelector<HTMLElement>(
      "div[aria-hidden='true'].flex",
    );
    expect(grabber).not.toBeNull();
    expect(grabber?.className).toContain("justify-center");
    expect(dialog().getAttribute("aria-modal")).toBe("true");
  });

  it("takes focus into the grid and hands it back to the field", async () => {
    render(<DatePicker format="mobile" defaultValue={new Date(2026, 7, 18)} />);
    await openOverlay();
    expect(document.activeElement?.hasAttribute("data-dpk-active")).toBe(true);
    const day = screen.getByRole("button", {
      name: new Date(2026, 7, 20).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    });
    fireEvent.click(day);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
    });
    if (wrapper()) await completeOverlayPhase(wrapper() as Element, "leaving");
    expect(document.activeElement).toBe(input());
  });
});

describe("DatePicker — the sheet never leaks into the other views", () => {
  it("renders no sheet, scrim or grabber inline", () => {
    render(<DatePicker inline format="mobile" />);
    expect(document.querySelector(".dp-date-picker-overlay")).toBeNull();
    expect(document.querySelector('[data-slot="datepicker-scrim"]')).toBeNull();
    // The inline calendar is the component: 6×7 days plus the weekday header's
    // share and the two nav buttons, none of them sheet furniture.
    expect(screen.getAllByRole("button").length).toBeGreaterThan(40);
  });

  it("keeps the card a card on appendTo=self, even at mobile", async () => {
    render(<DatePicker appendTo="self" format="mobile" />);
    await openOverlay();
    const el = document.querySelector<HTMLElement>(
      ".dp-date-picker-overlay",
    ) as HTMLElement;
    expect(el.className).not.toContain("--sheet");
    expect(el.className).toContain("absolute");
    expect(el.className).toContain("top-full");
    expect(document.querySelector('[data-slot="datepicker-scrim"]')).toBeNull();
    expect(dialog().hasAttribute("aria-modal")).toBe(false);
    // In flow there is no sheet viewport to share, so the day cell keeps the
    // width it was designed at: a percentage of a max-content card is nothing,
    // and the height floor is the rung's own promise.
    const cells = dayCells();
    expect(cells[0]?.className).toContain("min-h-11");
    expect(cells[0]?.className).toContain("w-8");
    expect(cells[0]?.className).not.toContain("w-full");
  });
});
