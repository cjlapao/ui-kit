import { beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach } from "vitest";
import { SliderPlayground } from "./SliderPlayground";
import SliderPage from "./SliderPage";
import { sliderConfig } from "./sliderPlayground";
import {
  FILL_REPORT,
  HANDLES_REPORT,
  MOVE_REPORT,
  SLIDER_CLASS,
  STAGE_CLASS,
  VALUE_REPORT,
} from "./sliderFixture";

/**
 * The stage is this page's claim about what a slider does, so these tests read
 * the attributes off the elements the kit drew — `aria-valuenow` rather than the
 * stage's own state, the fill's inline geometry rather than a described percentage.
 *
 * Two things jsdom does not provide are stubbed or worked around, and both are
 * noted where they bite: `setPointerCapture` does not exist there at all, and a
 * layout box is all zeroes, so a pointer in jsdom always reads as the far end of
 * the track. Neither is the component's doing, and neither is hidden in an
 * assertion.
 */

afterEach(cleanup);

beforeAll(() => {
  // jsdom implements no pointer capture; the component asks for it the way the
  // platform does, so the API is what is missing here, not the call.
  const proto = HTMLElement.prototype as HTMLElement & {
    setPointerCapture?: () => void;
    releasePointerCapture?: () => void;
  };
  proto.setPointerCapture = () => {};
  proto.releasePointerCapture = () => {};
});

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<SliderPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

// ── Stage pieces ────────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const root = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[class~="${SLIDER_CLASS}"]`);
  if (!node) throw new Error("the stage renders no slider root");
  return node;
};

const handles = (view: View): HTMLElement[] =>
  Array.from(root(view).querySelectorAll<HTMLElement>('[role="slider"]'));

const handle = (view: View, index = 0): HTMLElement => {
  const node = handles(view)[index];
  if (!node) throw new Error(`no handle at index ${index}`);
  return node;
};

const valueOf = (view: View, index = 0): string | null =>
  handle(view, index).getAttribute("aria-valuenow");

const fill = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>('[aria-hidden="true"]');
  if (!node) throw new Error("the track draws no painted run");
  return node;
};

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

// ── Controls ────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = sliderConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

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

const fieldBox = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const boxes = labelBoxes(view, label);
  const box = boxes.find((node) => node.querySelector(CONTROL_ROW)) ?? boxes[0];
  if (!box) throw new Error(`no control labelled "${label}" in the controls`);
  return box;
};

const has = (view: View, id: string): boolean => labelBoxes(view, labelOf(id)).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted ||
        (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase(),
    );
    if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) =>
      (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase() ||
      each.getAttribute("aria-label")?.toLowerCase() === wanted.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === wanted.toLowerCase(),
  );
  if (!button) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch for "${id}"`);
  fireEvent.click(node);
};

const write = (view: View, id: string, value: string): void => {
  const node = fieldBox(view, id).querySelector("input, textarea");
  if (!node) throw new Error(`no text box for "${id}"`);
  fireEvent.change(node, { target: { value } });
};

// ── Keyboard and pointer ────────────────────────────────────────────────────

const press = (view: View, key: string, index = 0): boolean => {
  const node = handle(view, index);
  act(() => node.focus());
  return fireEvent.keyDown(node, { key, target: node });
};

const drag = (view: View, index = 0): void => {
  const node = handle(view, index);
  fireEvent.pointerDown(node, { clientX: 40, clientY: 12, pointerId: 1 });
  fireEvent.pointerMove(node, { clientX: 120, clientY: 12, pointerId: 1 });
  fireEvent.pointerUp(node, { clientX: 120, clientY: 12, pointerId: 1 });
};

// ── The slider the stage opens with ─────────────────────────────────────────

describe("the slider the stage opens with", () => {
  it("is one real role=slider carrying its bounds", () => {
    const view = open();
    const node = handle(view);
    expect(handles(view)).toHaveLength(1);
    expect(node.getAttribute("aria-valuenow")).toBe("50");
    expect(node.getAttribute("aria-valuemin")).toBe("0");
    expect(node.getAttribute("aria-valuemax")).toBe("100");
    expect(node.getAttribute("aria-orientation")).toBe("horizontal");
    expect(node.getAttribute("aria-label")).toBe("Slider");
    expect(node.getAttribute("tabindex")).toBe("0");
    expect(node.hasAttribute("aria-disabled")).toBe(false);
    expect(node.hasAttribute("aria-readonly")).toBe(false);
  });

  it("says what the handles say, in the handles' own words", () => {
    const view = open();
    expect(report(view, VALUE_REPORT)).toBe("the handles say 50 of 0 to 100");
    expect(report(view, HANDLES_REPORT)).toBe(
      "one handle — “Slider” at 50, every one of them a tab stop",
    );
  });

  it("reads the painted run and the root's own attributes off the DOM", () => {
    const view = open();
    expect(fill(view).getAttribute("style")).toContain("left: 0%");
    expect(fill(view).getAttribute("style")).toContain("width: 50%");
    expect(report(view, FILL_REPORT)).toBe(
      'the painted run starts at 0% and covers 50% of the track, wearing the solid recipe; the root itself says data-variant="solid" data-color="blue"',
    );
  });

  it("says what one key is worth on this axis", () => {
    const view = open();
    expect(report(view, MOVE_REPORT)).toContain(
      "one arrow key moves 1, PageUp and PageDown move 10, Home goes to 0 and End to 100",
    );
    expect(report(view, MOVE_REPORT)).toContain(
      "no pointer release has happened yet, and a key never fires onSlideEnd anyway",
    );
  });

  it("tells the truth about the seed it was handed", () => {
    const view = open();
    const caption = captionOf(view);
    expect(caption).toContain("a single handle");
    expect(caption).toContain("the axis runs 0 to 100 on a grid of 1");
    expect(caption).toContain("the page asks for 50, which is already on the grid");
  });
});

// ── The keyboard, which is the component's own ──────────────────────────────

describe("the keys the component answers", () => {
  it("steps by one step and swallows the key", () => {
    const view = open();
    expect(press(view, "ArrowRight")).toBe(false);
    expect(valueOf(view)).toBe("51");
    expect(press(view, "ArrowLeft")).toBe(false);
    expect(valueOf(view)).toBe("50");
  });

  it("answers the other axis too, because it reads the key and not the track", () => {
    const view = open();
    press(view, "ArrowUp");
    expect(valueOf(view)).toBe("51");
    press(view, "ArrowDown");
    expect(valueOf(view)).toBe("50");
  });

  it("jumps ten steps with the page keys and goes to the bounds with Home and End", () => {
    const view = open();
    press(view, "PageUp");
    expect(valueOf(view)).toBe("60");
    press(view, "PageDown");
    expect(valueOf(view)).toBe("50");
    press(view, "End");
    expect(valueOf(view)).toBe("100");
    press(view, "Home");
    expect(valueOf(view)).toBe("0");
  });

  it("stops at the ends of the axis and still swallows the key there", () => {
    const view = open();
    press(view, "Home");
    expect(press(view, "ArrowLeft")).toBe(false);
    expect(valueOf(view)).toBe("0");
  });

  it("leaves the keys it does not know to the browser", () => {
    const view = open();
    for (const key of [" ", "Enter", "a", "Escape"]) {
      expect(press(view, key), `${key} should not be handled`).toBe(true);
    }
    expect(valueOf(view)).toBe("50");
  });

  it("moves by the step the reader set, and says so", () => {
    const view = open();
    write(view, "step", "5");
    expect(press(view, "ArrowRight")).toBe(false);
    expect(valueOf(view)).toBe("55");
    expect(report(view, MOVE_REPORT)).toContain("one arrow key moves 5");
    expect(report(view, MOVE_REPORT)).toContain("PageUp and PageDown move 50");
  });

  it("refuses a step of zero and says what it used instead", () => {
    const view = open();
    write(view, "step", "0");
    expect(press(view, "ArrowRight")).toBe(false);
    expect(valueOf(view)).toBe("51");
    expect(captionOf(view)).toContain("a step of 0 is not a step");
    expect(report(view, MOVE_REPORT)).toContain(
      "one arrow key moves 1 (a step of 0 is not a step, so one arrow moves 1)",
    );
  });
});

// ── The axis, and what the component does to a value ────────────────────────

describe("the axis", () => {
  it("snaps a value onto the grid it was given", () => {
    const view = open();
    write(view, "step", "7");
    // 50 was asked for; the grid of 7 from 0 takes it to 49.
    expect(valueOf(view)).toBe("49");
    expect(captionOf(view)).toContain(
      "the page asks for 50 and the grid takes it to 49",
    );
  });

  it("holds max at or above min and says that it did", () => {
    const view = open();
    write(view, "min", "20");
    write(view, "max", "10");
    expect(handle(view).getAttribute("aria-valuemin")).toBe("20");
    expect(handle(view).getAttribute("aria-valuemax")).toBe("20");
    expect(valueOf(view)).toBe("20");
    expect(captionOf(view)).toContain("a max below min is held up to it");
  });

  it("keeps a value inside the axis rather than losing it", () => {
    const view = open();
    write(view, "max", "30");
    // The page still asks for 50 — shrinking the axis is no reason to forget
    // what the page holds — so what the handle shows is 50 clamped to 30.
    expect(valueOf(view)).toBe("30");
    // At the top of a shorter axis, an arrow is swallowed and changes nothing.
    expect(press(view, "ArrowRight")).toBe(false);
    expect(valueOf(view)).toBe("30");
    expect(press(view, "Home")).toBe(false);
    expect(valueOf(view)).toBe("0");
  });
});

// ── Range mode ──────────────────────────────────────────────────────────────

describe("two handles", () => {
  it("turns the value into a named pair", () => {
    const view = open();
    flip(view, "range");
    expect(handles(view)).toHaveLength(2);
    expect(handles(view).map((node) => node.getAttribute("aria-label"))).toEqual([
      "Minimum",
      "Maximum",
    ]);
    expect(valueOf(view, 0)).toBe("25");
    expect(valueOf(view, 1)).toBe("75");
    expect(report(view, VALUE_REPORT)).toBe("the handles say 25 to 75 of 0 to 100");
    expect(captionOf(view)).toContain("onChange carries the pair");
  });

  it("shows the range-only controls only in range mode", () => {
    const view = open();
    expect(has(view, "minStepsBetweenHandles")).toBe(false);
    expect(has(view, "disabledMinHandle")).toBe(false);
    flip(view, "range");
    expect(has(view, "minStepsBetweenHandles")).toBe(true);
    expect(has(view, "disabledMaxHandle")).toBe(true);
  });

  it("will not let the lower handle cross the upper one", () => {
    const view = open();
    flip(view, "range");
    press(view, "End", 0);
    expect(valueOf(view, 0)).toBe("75");
    expect(valueOf(view, 1)).toBe("75");
  });

  it("keeps the pair as far apart as it was told, in steps not in units", () => {
    const view = open();
    flip(view, "range");
    write(view, "step", "5");
    write(view, "minStepsBetweenHandles", "4");
    // Twenty units apart: the lower handle tops out at 55 while the upper holds 75.
    expect(valueOf(view, 0)).toBe("25");
    press(view, "End", 0);
    expect(valueOf(view, 0)).toBe("55");
    expect(valueOf(view, 1)).toBe("75");
    expect(captionOf(view)).toContain("kept 4 steps apart wherever a handle is moved");
  });

  it("does not police a pair it was handed, only one it was asked to move", () => {
    const view = open();
    flip(view, "range");
    write(view, "minStepsBetweenHandles", "25");
    // The stage asks for [25, 75]; a pair at the same point is not policed, so
    // pressing End on the lower handle is what finally reveals the gap.
    press(view, "Home", 0);
    expect(valueOf(view, 0)).toBe("0");
    press(view, "End", 0);
    expect(valueOf(view, 0)).toBe("50");
  });

  it("freezes one handle and leaves the other live", () => {
    const view = open();
    flip(view, "range");
    flip(view, "disabledMaxHandle");
    const upper = handle(view, 1);
    expect(upper.getAttribute("tabindex")).toBe("-1");
    expect(upper.getAttribute("aria-disabled")).toBe("true");
    expect(upper.className).toContain("cursor-not-allowed");
    expect(upper.className).toContain("opacity-50");
    expect(handle(view, 0).getAttribute("tabindex")).toBe("0");
    expect(press(view, "ArrowRight", 1)).toBe(true);
    expect(valueOf(view, 1)).toBe("75");
    expect(press(view, "ArrowRight", 0)).toBe(false);
    expect(valueOf(view, 0)).toBe("26");
    expect(report(view, HANDLES_REPORT)).toContain("out of the tab order");
  });
});

// ── What the slider wears ───────────────────────────────────────────────────

describe("the paint", () => {
  it("follows the tone into the run, the handle and the ring together", () => {
    const view = open();
    expect(fill(view).className).toContain("bg-blue-500");
    choose(view, "tone", "emerald");
    expect(fill(view).className).toContain("bg-emerald-500");
    expect(handle(view).className).toContain("border-emerald-500");
    expect(handle(view).className).toContain("focus-visible:ring-emerald-500");
    expect(root(view).getAttribute("data-color")).toBe("emerald");
  });

  it("takes the explicit default back without changing anything", () => {
    const view = open();
    choose(view, "tone", "emerald");
    choose(view, "tone", "Blue — the kit’s own default");
    expect(fill(view).className).toContain("bg-blue-500");
    expect(root(view).getAttribute("data-color")).toBe("blue");
  });

  it("gives ghost a rim of its own while the run keeps the tone", () => {
    const view = open();
    choose(view, "variant", "ghost");
    expect(fill(view).className).toContain("bg-blue-500/20");
    expect(handle(view).className).toContain("border-neutral-300");
    expect(handle(view).className).not.toContain("border-blue-500");
    expect(root(view).getAttribute("data-variant")).toBe("ghost");
    expect(captionOf(view)).toContain("gives the handle a rim of its own");
  });

  it("frosts the run in glass without changing the ring's hue", () => {
    const view = open();
    choose(view, "variant", "glass");
    expect(fill(view).className).toContain("backdrop-blur-sm");
    expect(handle(view).className).toContain("border-white/70");
    expect(handle(view).className).toContain("focus-visible:ring-blue-400");
  });

  it("answers for all three parts at once when invalid", () => {
    const view = open();
    flip(view, "invalid");
    expect(fill(view).className).toContain("bg-rose-500");
    expect(handle(view).className).toContain("border-rose-400");
    expect(handle(view).className).toContain("focus-visible:ring-rose-400");
    expect(report(view, FILL_REPORT)).toContain("wearing the error colour");
    expect(captionOf(view)).toContain(
      "invalid answers for all three painted parts at once",
    );
  });

  it("turns the track into a column, geometry and all", () => {
    const view = open();
    choose(view, "orientation", "vertical");
    expect(handle(view).getAttribute("aria-orientation")).toBe("vertical");
    expect(handle(view).getAttribute("style")).toContain("bottom:");
    expect(fill(view).getAttribute("style")).toContain("bottom: 0%");
    expect(fill(view).getAttribute("style")).toContain("height: 50%");
    expect(root(view).className).toContain("h-64");
    expect(captionOf(view)).toContain("no className at all");
  });
});

// ── Frozen, and merely read-only ────────────────────────────────────────────

describe("the states that stop a handle", () => {
  it("dims and de-tabs the whole slider when disabled", () => {
    const view = open();
    flip(view, "disabled");
    expect(root(view).className).toContain("opacity-60");
    const node = handle(view);
    expect(node.getAttribute("tabindex")).toBe("-1");
    expect(node.getAttribute("aria-disabled")).toBe("true");
    expect(node.className).toContain("opacity-50");
    expect(press(view, "ArrowRight")).toBe(true);
    expect(valueOf(view)).toBe("50");
    expect(captionOf(view)).toContain("they leave the tab order and are marked aria-disabled");
  });

  it("changes nothing you can see when read-only, and says it in one attribute", () => {
    const view = open();
    flip(view, "readOnly");
    const node = handle(view);
    expect(node.getAttribute("aria-readonly")).toBe("true");
    expect(node.hasAttribute("aria-disabled")).toBe(false);
    expect(node.getAttribute("tabindex")).toBe("0");
    expect(node.className).toContain("cursor-grab");
    expect(root(view).className).not.toContain("opacity-60");
    expect(press(view, "ArrowRight")).toBe(true);
    expect(valueOf(view)).toBe("50");
    expect(report(view, HANDLES_REPORT)).toContain(
      "aria-readonly is what says they will not move",
    );
  });
});

// ── The seed nobody passed ──────────────────────────────────────────────────

describe("the preset that passes nothing at all", () => {
  it("lets the kit seed a single handle at the bottom", () => {
    const view = open();
    choose(view, "preset", "Nothing passed at all");
    expect(valueOf(view)).toBe("0");
    expect(report(view, VALUE_REPORT)).toContain(
      "the page holds nothing, because nothing was passed",
    );
    expect(captionOf(view)).toContain(
      "the kit seeds the handle at the bottom of the axis, 0",
    );
  });

  it("lets the kit fill a whole range, which is the default nobody expects", () => {
    const view = open();
    flip(view, "range");
    choose(view, "preset", "Nothing passed at all");
    expect(valueOf(view, 0)).toBe("0");
    expect(valueOf(view, 1)).toBe("100");
    expect(captionOf(view)).toContain("the kit seeds the pair with the whole span");
  });

  it("moves the handles to where the preset points", () => {
    const view = open();
    choose(view, "preset", "At the end");
    expect(valueOf(view)).toBe("100");
    choose(view, "preset", "At the start");
    expect(valueOf(view)).toBe("0");
  });
});

// ── A pointer on the track ──────────────────────────────────────────────────

describe("a pointer drag", () => {
  it("carries the handle to where the pointer is and reports the release", () => {
    const view = open();
    // jsdom lays every box out at zero width, so the pointer always reads as the
    // far end of the track — which is enough to prove the drag path is wired up
    // and that releasing is what fires onSlideEnd.
    drag(view);
    expect(valueOf(view)).toBe("0");
    expect(report(view, MOVE_REPORT)).toContain("the last release reported 0");
  });
});

// ── The words ───────────────────────────────────────────────────────────────

describe("the name the handles carry", () => {
  it("names a lone handle with the caller's words", () => {
    const view = open();
    write(view, "ariaLabel", "Volume");
    expect(handle(view).getAttribute("aria-label")).toBe("Volume");
    expect(captionOf(view)).toContain("named “Volume” by the caller");
  });

  it("wraps a range pair in the catalog's phrase rather than gluing English on", () => {
    const view = open();
    flip(view, "range");
    write(view, "ariaLabel", "Volume");
    expect(handles(view).map((node) => node.getAttribute("aria-label"))).toEqual([
      "Volume min",
      "Volume max",
    ]);
  });

  it("leaves a bare pair to the catalog", () => {
    const view = open();
    flip(view, "range");
    expect(handles(view).map((node) => node.getAttribute("aria-label"))).toEqual([
      "Minimum",
      "Maximum",
    ]);
    expect(captionOf(view)).toContain("“Minimum” and “Maximum”");
  });
});

// ── What the page itself promises ───────────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly three topics", () => {
    const view = render(<SliderPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    // ExampleCard titles are h3 too; the topics close the page.
    expect(titles.slice(-3)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Internationalization",
    ]);
    view.unmount();
  });

  it("names every key the component really reads, and no others", () => {
    const view = render(<SliderPage />);
    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter((table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key")
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys.length).toBeGreaterThan(0);
    const spoken = keys.join(" ");
    for (const key of [
      "Tab",
      "ArrowRight",
      "ArrowUp",
      "ArrowLeft",
      "ArrowDown",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ]) {
      expect(spoken, `the table is missing ${key}`).toContain(key);
    }
    // None of these reaches the switch in the component, so no row may claim it.
    for (const absent of ["Space", "Enter", "Escape", "Delete", "Shift"]) {
      expect(spoken, `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<SliderPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of sliderConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    view.unmount();
  });
});
