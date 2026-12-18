import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { MultiTogglePlayground } from "./MultiTogglePlayground";
import MultiTogglePage from "./MultiTogglePage";
import { multiToggleConfig } from "./multiTogglePlayground";
import {
  GROUP_REPORT,
  INDICATOR_REPORT,
  LABELS_REPORT,
  SELECTION_REPORT,
  STAGE_CLASS,
  TRACK_CLASS,
} from "./multiToggleFixture";

/**
 * The stage is this page's claim about what a segmented control does, so every test
 * reads what the DOM really says: how many segments became radios, which one carries
 * `aria-checked`, which one is the single tab stop, what the pill's own inline custom
 * properties report, and what the hairline is wearing. Nothing trusts the stage's own
 * `value` — the row is controlled, but "controlled" means the caller asked; it does
 * not mean the component drew what was asked. That gap is exactly where this page
 * could lie, so the tests keep walking into it: a hidden option that is still the
 * selection leaves the row with no checked segment and a pill reading zero alpha, while
 * the Code view still prints the value.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<MultiTogglePlayground />);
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

/** The track — the element that carries the group's role. */
const track = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(
    `[role="radiogroup"][class~="${TRACK_CLASS}"]`,
  );
  if (!node) throw new Error("the stage renders no track");
  return node;
};

const radios = (view: View): HTMLButtonElement[] => Array.from(
  track(view).querySelectorAll<HTMLButtonElement>('[role="radio"]'),
);

const textOf = (node: Element): string => (node.textContent ?? "").trim();

const segment = (view: View, label: string): HTMLButtonElement => {
  const node = radios(view).find((each) => textOf(each) === label);
  if (!node) throw new Error(`no segment labelled "${label}"`);
  return node;
};

const checkedSegment = (view: View): HTMLButtonElement | null =>
  radios(view).find(
    (each) => each.getAttribute("aria-checked") === "true",
  ) ?? null;

const pill = (view: View): HTMLElement => {
  const node = track(view).querySelector<HTMLElement>(".multi-toggle-indicator");
  if (!node) throw new Error("the track draws no indicator");
  return node;
};

const pillFace = (view: View): HTMLElement => {
  const node = pill(view).querySelector<HTMLElement>("span");
  if (!node) throw new Error("the indicator has no face");
  return node;
};

const separators = (view: View): HTMLElement[] => Array.from(
  track(view).querySelectorAll<HTMLElement>('[role="separator"]'),
);

const labelSpans = (view: View): HTMLElement[] => Array.from(
  track(view).querySelectorAll<HTMLElement>("[data-multi-toggle-label]"),
);

/** A keystroke on the segment that currently holds the selection. */
const press = (view: View, key: string): boolean => {
  const node = checkedSegment(view) ?? radios(view)[0];
  act(() => {
    node.focus();
  });
  return fireEvent.keyDown(node, { key });
};

const checkedLabel = (view: View): string | null => {
  const node = checkedSegment(view);
  return node ? textOf(node) : null;
};

const clickSegment = (view: View, label: string): void => {
  fireEvent.click(segment(view, label));
};

const valueSelect = (view: View): HTMLSelectElement => {
  const node = fieldBox(view, "value").querySelector("select");
  if (!node) throw new Error("the value control is not a dropdown");
  return node;
};

const token = (node: Element, name: string): boolean =>
  (node.getAttribute("class") ?? "").split(/\s+/).includes(name);

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = multiToggleConfig.fields.find((each) => each.id === id);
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

/** Choices of four or more render as a dropdown; shorter ones as a segmented row. */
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
      (each.textContent ?? "").trim() === wanted ||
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

const setNumber = (view: View, id: string, value: number): void => {
  const node = fieldBox(view, id).querySelector('input[type="number"]');
  if (!node) throw new Error(`no number box for "${id}"`);
  fireEvent.change(node, { target: { value: String(value) } });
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

// ── The row the stage opens with ─────────────────────────────────────────────

describe("the row the stage opens with", () => {
  it("is one radiogroup, named once by the caller", () => {
    const view = open();
    const el = track(view);
    expect(el.getAttribute("role")).toBe("radiogroup");
    expect(el.getAttribute("aria-disabled")).toBe("false");
    expect(el.getAttribute("aria-label")).toBe("View period");
    expect(el.querySelector('[role="radiogroup"]')).toBeNull();
  });

  it("turns every option into a real button that cannot submit", () => {
    const view = open();
    const list = radios(view);
    expect(list).toHaveLength(5);
    for (const node of list) {
      expect(node.tagName).toBe("BUTTON");
      expect(node.getAttribute("type")).toBe("button");
      expect(node.getAttribute("aria-checked")).not.toBeNull();
      expect(node.hasAttribute("aria-pressed")).toBe(false);
    }
  });

  it("checks the segment the value names and only that one", () => {
    const view = open();
    const checked = radios(view).filter(
      (each) => each.getAttribute("aria-checked") === "true",
    );
    expect(checked).toHaveLength(1);
    expect(textOf(checked[0])).toBe("Month");
  });

  it("keeps exactly one tab stop, and it is the checked segment", () => {
    const view = open();
    const stops = radios(view).filter((each) => each.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(textOf(stops[0])).toBe("Month");
    expect(segment(view, "Day").tabIndex).toBe(-1);
  });

  it("gives every segment a label that may ellipsise", () => {
    const view = open();
    const spans = labelSpans(view);
    expect(spans).toHaveLength(5);
    for (const span of spans) {
      expect(token(span, "truncate")).toBe(true);
      expect(token(span, "whitespace-nowrap")).toBe(false);
    }
  });

  it("draws the pill as an inert overlay on the track", () => {
    const view = open();
    const el = pill(view);
    expect(el.tagName).toBe("SPAN");
    expect(token(el, "pointer-events-none")).toBe(true);
    expect(token(el, "absolute")).toBe(true);
    expect(el.style.getPropertyValue("--mt-opacity")).toBe("1");
  });

  it("writes the chosen spring onto the track itself", () => {
    const view = open();
    expect(track(view).style.getPropertyValue("--mt-spring-duration")).toBe("600ms");
  });

  it("says in its own words what the row reports about itself", () => {
    const view = open();
    expect(report(view, SELECTION_REPORT)).toContain(
      "5 of the 5 options handed over are radios",
    );
    expect(report(view, SELECTION_REPORT)).toContain("Month");
    expect(report(view, INDICATOR_REPORT)).toContain("--mt-opacity");
    expect(report(view, LABELS_REPORT)).toContain("5 segments carry a label span");
    expect(report(view, GROUP_REPORT)).toContain('role="radiogroup"');
    expect(captionOf(view)).toContain("subtle surface");
    expect(captionOf(view)).toContain("bouncy spring");
  });
});

// ── The keys the page promises ───────────────────────────────────────────────

describe("the keys the page promises", () => {
  it("moves and commits with ArrowRight, taking the tab stop along", () => {
    const view = open();
    expect(press(view, "ArrowRight")).toBe(false);
    const checked = checkedSegment(view);
    expect(checked && textOf(checked)).toBe("Quarter");
    const stops = radios(view).filter((each) => each.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0]).toBe(checked);
    expect(document.activeElement).toBe(checked);
    expect(report(view, SELECTION_REPORT)).toContain("ArrowRight");
  });

  it("walks backwards with ArrowLeft and wraps off the front", () => {
    const view = open();
    expect(press(view, "ArrowLeft")).toBe(false);
    expect(checkedLabel(view)).toBe("Week");
    expect(press(view, "ArrowLeft")).toBe(false);
    expect(checkedLabel(view)).toBe("Day");
    expect(press(view, "ArrowLeft")).toBe(false);
    expect(checkedLabel(view)).toBe("Year");
  });

  it("treats ArrowDown and ArrowUp as the same walk", () => {
    const view = open();
    press(view, "ArrowDown");
    expect(checkedLabel(view)).toBe("Quarter");
    press(view, "ArrowUp");
    expect(checkedLabel(view)).toBe("Month");
  });

  it("jumps to the ends with Home and End", () => {
    const view = open();
    press(view, "Home");
    expect(checkedLabel(view)).toBe("Day");
    press(view, "End");
    expect(checkedLabel(view)).toBe("Year");
    expect(press(view, "End")).toBe(false);
  });

  it("keeps the page from scrolling sideways under the keys", () => {
    const view = open();
    // A handled key calls preventDefault, which is what fireEvent reports as false.
    for (const key of ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"]) {
      expect(press(view, key), key).toBe(false);
    }
    const node = checkedSegment(view) ?? radios(view)[0];
    expect(fireEvent.keyDown(node, { key: "a" })).toBe(true);
  });

  it("steps over a dimmed option without stopping on it", () => {
    const view = open();
    flip(view, "disableMonth");
    const dimmed = radios(view).find((each) => textOf(each) === "Month");
    expect(dimmed?.disabled).toBe(true);
    expect(dimmed?.tabIndex).toBe(-1);
    press(view, "Home");
    expect(checkedLabel(view)).toBe("Day");
    press(view, "ArrowRight");
    expect(checkedLabel(view)).toBe("Week");
  });

  it("never lets the keyboard reach a hidden option", () => {
    const view = open();
    flip(view, "hideQuarter");
    expect(
      radios(view).some((each) => textOf(each) === "Quarter"),
    ).toBe(false);
    press(view, "Home");
    expect(checkedLabel(view)).toBe("Day");
    press(view, "ArrowRight");
    expect(checkedLabel(view)).toBe("Week");
    press(view, "ArrowRight");
    expect(checkedLabel(view)).toBe("Month");
    press(view, "ArrowRight");
    expect(checkedLabel(view)).toBe("Year");
  });

  it("leaves the selection alone while the whole row is locked", () => {
    const view = open();
    flip(view, "disabled");
    press(view, "ArrowRight");
    expect(checkedLabel(view)).toBe("Month");
    expect(radios(view).every((each) => each.tabIndex === -1)).toBe(true);
    expect(track(view).getAttribute("aria-disabled")).toBe("true");
    expect(report(view, GROUP_REPORT)).toContain("the whole row is locked");
  });

  it("answers a click the same way it answers a key", () => {
    const view = open();
    clickSegment(view, "Year");
    expect(checkedLabel(view)).toBe("Year");
    expect(valueSelect(view).value).toBe("year");
  });

  it("does nothing when the chosen segment is clicked again", () => {
    const view = open();
    clickSegment(view, "Month");
    expect(checkedLabel(view)).toBe("Month");
    expect(valueSelect(view).value).toBe("month");
  });

  it("follows the value control, because the row is controlled", () => {
    const view = open();
    choose(view, "value", "week");
    expect(checkedLabel(view)).toBe("Week");
    expect(radios(view).find((each) => each.tabIndex === 0) && textOf(radios(view).find((each) => each.tabIndex === 0)!)).toBe("Week");
  });

  it("ignores a click on a dimmed segment", () => {
    const view = open();
    flip(view, "disableMonth");
    clickSegment(view, "Month");
    expect(checkedLabel(view)).toBe("Month");
    expect(report(view, SELECTION_REPORT)).toContain("is in the row but dimmed");
    expect(captionOf(view)).toContain("dimmed in place");
  });
});

// ── Who is in the row ────────────────────────────────────────────────────────

describe("who is in the row", () => {
  it("takes a hidden option out of the tree altogether", () => {
    const view = open();
    flip(view, "hideQuarter");
    expect(radios(view)).toHaveLength(4);
    expect(track(view).textContent).not.toContain("Quarter");
    expect(report(view, SELECTION_REPORT)).toContain("never appeared");
  });

  it("keeps a dimmed option in the row, unlike a hidden one", () => {
    const view = open();
    flip(view, "disableMonth");
    expect(radios(view)).toHaveLength(5);
    expect(track(view).textContent).toContain("Month");
    choose(view, "value", "day");
    const dimmed = radios(view).find((each) => textOf(each) === "Month");
    expect(dimmed?.getAttribute("aria-checked")).toBe("false");
    expect(dimmed?.disabled).toBe(true);
    expect(dimmed?.tabIndex).toBe(-1);
  });

  it("draws no check and withdraws the pill when the selected option is hidden", () => {
    const view = open();
    choose(view, "value", "quarter");
    flip(view, "hideQuarter");
    expect(checkedSegment(view)).toBeNull();
    expect(pill(view).style.getPropertyValue("--mt-opacity")).toBe("0");
    expect(report(view, SELECTION_REPORT)).toContain("not one segment is checked");
    expect(report(view, INDICATOR_REPORT)).toContain("withdraws instead of sitting");
  });

  it("rules a hairline between the two groups that is not a segment", () => {
    const view = open();
    expect(separators(view)).toHaveLength(0);
    choose(view, "shape", "split");
    const rule = separators(view);
    expect(rule).toHaveLength(1);
    expect(rule[0].getAttribute("aria-orientation")).toBe("vertical");
    expect(rule[0].tagName).toBe("SPAN");
    expect(rule[0].querySelector("button")).toBeNull();
    expect(radios(view)).toHaveLength(5);
  });

  it("spaces the hairline with its own padding, never the item gap", () => {
    const view = open();
    choose(view, "shape", "split");
    setNumber(view, "separatorPadding", 16);
    const rule = separators(view)[0];
    expect(rule.style.paddingLeft).toBe("16px");
    expect(rule.style.paddingRight).toBe("16px");
    setNumber(view, "gap", 6);
    expect(track(view).style.columnGap).toBe("6px");
    expect(separators(view)[0].style.marginLeft).toBe("-6px");
    expect(report(view, GROUP_REPORT)).toContain("cancel the gap on both sides");
  });

  it("hides the hairline's padding control when there is no hairline", () => {
    const view = open();
    expect(has(view, "separatorPadding")).toBe(false);
    choose(view, "shape", "split");
    expect(has(view, "separatorPadding")).toBe(true);
  });

  it("puts a glyph in every segment when the row is asked to", () => {
    const view = open();
    choose(view, "shape", "icons");
    expect(track(view).querySelectorAll("svg")).toHaveLength(5);
    expect(segment(view, "Day").querySelector("svg")).not.toBeNull();
    // The glyph is drawn at the size the row was handed, not at a fixed box.
    expect(segment(view, "Day").innerHTML).toContain("h-5");
    choose(view, "size", "xs");
    expect(segment(view, "Day").innerHTML).toContain("h-3.5");
  });

  it("keeps the row's size on the shared scale", () => {
    const view = open();
    expect(token(track(view), "h-9")).toBe(true);
    choose(view, "size", "xs");
    expect(token(track(view), "h-7")).toBe(true);
    expect(token(segment(view, "Day"), "px-1.5")).toBe(true);
    expect(captionOf(view)).toContain("xs scale");
  });
});

// ── What the track and the pill wear ─────────────────────────────────────────

describe("what the track and the pill wear", () => {
  it("starts on the subtle surface and can switch to any Panel one", () => {
    const view = open();
    expect(token(track(view), "shadow-sm")).toBe(true);
    choose(view, "variant", "glass");
    expect(token(track(view), "backdrop-blur-xl")).toBe(true);
    expect(token(track(view), "border")).toBe(true);
    expect(captionOf(view)).toContain("glass surface");
  });

  it("takes the track's paint away without touching the segments", () => {
    const view = open();
    flip(view, "background");
    const el = track(view);
    expect(token(el, "shadow-sm")).toBe(false);
    expect(token(el, "ring-1")).toBe(false);
    expect(radios(view)).toHaveLength(5);
    expect(captionOf(view)).toContain("there is no track");
  });

  it("paints the pill's edge from the tone it was given", () => {
    const view = open();
    expect(token(pillFace(view), "border-blue-300")).toBe(true);
    swatch(view, "tone", "emerald");
    expect(token(pillFace(view), "border-emerald-300")).toBe(true);
    expect(token(pillFace(view), "border-blue-300")).toBe(false);
  });

  it("lets the accent hue colour only the active label", () => {
    const view = open();
    swatch(view, "accentTone", "emerald");
    const checked = checkedSegment(view);
    expect(checked && token(checked, "text-emerald-600")).toBe(true);
    expect(token(pillFace(view), "border-blue-300")).toBe(true);
  });

  it("keeps the indicator's corner one step tighter than the track's", () => {
    const view = open();
    expect(token(track(view), "rounded-lg")).toBe(true);
    expect(token(pillFace(view), "rounded-md")).toBe(true);
    choose(view, "rounded", "none");
    expect(token(pillFace(view), "rounded-md")).toBe(false);
  });

  it("draws the three indicators differently from one another", () => {
    const view = open();
    expect(token(pillFace(view), "bg-white")).toBe(true);
    choose(view, "indicator", "tonal — the most washed of the three");
    expect(token(pillFace(view), "bg-white")).toBe(false);
    expect(token(pillFace(view), "border-blue-400/40")).toBe(true);
  });

  it("shares the width out evenly when asked", () => {
    const view = open();
    expect(token(segment(view, "Day"), "flex-initial")).toBe(true);
    flip(view, "fullWidth");
    expect(token(track(view), "w-full")).toBe(true);
    expect(token(segment(view, "Day"), "flex-1")).toBe(true);
  });

  it("leaves only the chosen label in the tree", () => {
    const view = open();
    flip(view, "showOnlyActiveLabel");
    expect(labelSpans(view)).toHaveLength(1);
    expect(textOf(labelSpans(view)[0])).toBe("Month");
    expect(report(view, LABELS_REPORT)).toContain("the rest are hidden");
  });

  it("stops ellipsising when truncateOverflow is off, without wrapping", () => {
    const view = open();
    flip(view, "truncateOverflow");
    for (const span of labelSpans(view)) {
      expect(token(span, "truncate")).toBe(false);
      expect(token(span, "whitespace-nowrap")).toBe(true);
    }
    expect(captionOf(view)).toContain("kept on one line");
  });

  it("mounts the off-screen measuring element only when it has something to measure", () => {
    const view = open();
    choose(view, "activeWidthStrategy", "max — every segment takes the widest label");
    expect(track(view).querySelector('[aria-hidden]')).toBeNull();
    flip(view, "adaptiveWidth");
    expect(track(view).querySelector('[aria-hidden]')).not.toBeNull();
    expect(report(view, LABELS_REPORT)).toContain("off-screen measuring element");
  });

  it("writes the ceiling only on the path that sizes a segment itself", () => {
    const view = open();
    // Flex items get no inline ceiling: asking for one without switching the row to
    // self-sizing changes nothing, and the stage says so rather than pretending.
    setNumber(view, "optionMaxWidth", 140);
    expect(segment(view, "Day").style.maxWidth).toBe("");
    flip(view, "adaptiveWidth");
    expect(segment(view, "Day").style.maxWidth).toBe("140px");
    setNumber(view, "optionMaxWidth", 0);
    expect(segment(view, "Day").style.maxWidth).toBe("");
  });

  it("overrides the travel without changing the curve", () => {
    const view = open();
    setNumber(view, "springDuration", 500);
    expect(track(view).style.getPropertyValue("--mt-spring-duration")).toBe("500ms");
    setNumber(view, "springDuration", 0);
    choose(view, "spring", "precise — no overshoot, 320ms");
    expect(track(view).style.getPropertyValue("--mt-spring-duration")).toBe("320ms");
    expect(captionOf(view)).toContain("precise spring");
  });
});

// ── What the stage says about itself ─────────────────────────────────────────

describe("what the stage says about itself", () => {
  it("fills all four lines with something the DOM can be checked against", () => {
    const view = open();
    for (const name of [SELECTION_REPORT, INDICATOR_REPORT, LABELS_REPORT, GROUP_REPORT]) {
      expect(report(view, name).length, name).toBeGreaterThan(20);
    }
  });

  it("reports the row's name from the element, not from the control", () => {
    const view = open();
    expect(report(view, GROUP_REPORT)).toContain("View period");
    write(view, "ariaLabel", "Reporting period");
    expect(track(view).getAttribute("aria-label")).toBe("Reporting period");
    expect(report(view, GROUP_REPORT)).toContain("Reporting period");
  });

  it("says where the caller's classes actually landed", () => {
    const view = open();
    write(view, "className", "mt-4");
    expect(token(track(view), "mt-4")).toBe(true);
    expect(report(view, GROUP_REPORT)).toContain("landed on the track itself");
  });

  it("keeps the caption honest about the surface it was asked to drop", () => {
    const view = open();
    expect(captionOf(view)).toContain("subtle surface");
    flip(view, "background");
    expect(captionOf(view)).toContain("there is no track");
    expect(captionOf(view)).not.toContain("subtle surface");
  });

  it("keeps the caption honest about who is holding the selection", () => {
    const view = open();
    choose(view, "value", "year");
    expect(captionOf(view)).toContain("the row is holding “Year”");
    flip(view, "hideQuarter");
    expect(captionOf(view)).toContain(
      "with “Quarter” out of the row entirely",
    );
  });

  it("never reports a tab stop the row does not have", () => {
    const view = open();
    flip(view, "disabled");
    expect(report(view, SELECTION_REPORT)).toContain("no tab stop at all");
  });
});

// ── The permission row: the tone queues, the selection spends ───────────────

describe("the permission row and its tones", () => {
  const permissionRow = (): View => {
    const view = open();
    choose(view, "shape", "permission");
    return view;
  };

  it("queues three answers with permanent dots, read straight off the DOM", () => {
    const view = permissionRow();
    expect(radios(view)).toHaveLength(3);
    const dots = track(view).querySelectorAll<HTMLElement>(
      '[role="radio"] [data-multi-toggle-dot]',
    );
    expect(dots).toHaveLength(3);
    expect(dots[0].getAttribute("data-multi-toggle-dot")).toBe("green");
    expect(dots[1].getAttribute("data-multi-toggle-dot")).toBe("red");
    expect(dots[2].getAttribute("data-multi-toggle-dot")).toBe("amber");
    // The dot is the segment's first child — the queue leads, then glyph, then word.
    const denyDot = segment(view, "Deny").querySelector<HTMLElement>(
      "[data-multi-toggle-dot]",
    );
    expect(denyDot).not.toBeNull();
    expect(denyDot?.parentElement?.firstElementChild).toBe(denyDot);
    // And the stage says so in the indicator's own report.
    expect(report(view, INDICATOR_REPORT)).toContain("segments queue a dot");
    expect(report(view, INDICATOR_REPORT)).toContain("“Deny” in red");
  });

  it("starts on Ask wearing amber and recrosses the pill when the answer changes", () => {
    const view = permissionRow();
    expect(checkedLabel(view)).toBe("Ask");
    const face = pillFace(view);
    expect(face.className).toContain("border-amber-300");
    expect(face.className).toContain("multi-toggle-indicator-fill");
    // The pill left the group's blue behind; the track never wore it anyway.
    expect(face.className).not.toMatch(/border-blue-\d{3}/);
    clickSegment(view, "Deny");
    expect(checkedLabel(view)).toBe("Deny");
    expect(pillFace(view).className).toContain("border-red-300");
    expect(report(view, INDICATOR_REPORT)).toContain("the chosen option’s own");
  });

  it("selects through its own control and gates the day-row controls out", () => {
    const view = permissionRow();
    expect(has(view, "value")).toBe(false);
    expect(has(view, "hideQuarter")).toBe(false);
    expect(has(view, "disableMonth")).toBe(false);
    expect(has(view, "permissionValue")).toBe(true);
    // Three choices render as a segmented row, so the button is named in full.
    choose(view, "permissionValue", "Allow — a green yes");
    expect(checkedLabel(view)).toBe("Allow");
    expect(pillFace(view).className).toContain("border-green-300");
    // The day-row controls are back the moment the day-row vocabulary is.
    choose(view, "shape", "plain");
    expect(has(view, "value")).toBe(true);
    expect(has(view, "permissionValue")).toBe(false);
  });

  it("keeps one tab stop under tones, and explains the queue in the caption", () => {
    const view = permissionRow();
    const stops = radios(view).filter((node) => node.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0].getAttribute("aria-checked")).toBe("true");
    const caption = captionOf(view);
    expect(caption).toContain("“Allow” queues green");
    expect(caption).toContain("“Deny” queues red");
    expect(caption).toContain("“Ask” is checked the pill, its label and the focus ring all wear amber");
  });
});

// ── The per-item tone picker ─────────────────────────────────────────────────

describe("toning any segment from the picker", () => {
  const toneRow = (view: View, value: string): HTMLElement => {
    const node = view.container.querySelector<HTMLElement>(
      `[data-option-tone="${value}"]`,
    );
    if (!node) throw new Error(`no tone row for "${value}"`);
    return node;
  };

  const pickTone = (view: View, value: string, tone: string): void => {
    const button = Array.from(toneRow(view, value).querySelectorAll("button")).find(
      (each) => each.getAttribute("aria-label") === tone,
    );
    if (!button) throw new Error(`no ${tone} swatch in the "${value}" row`);
    fireEvent.click(button);
  };

  const clearTone = (view: View, value: string, label: string): void => {
    const button = toneRow(view, value).querySelector<HTMLElement>(
      `[aria-label="no tone for ${label}"]`,
    );
    if (!button) throw new Error(`no none button in the "${value}" row`);
    fireEvent.click(button);
  };

  const dotOf = (view: View, label: string): Element | null =>
    segment(view, label).querySelector<HTMLElement>("[data-multi-toggle-dot]");

  const dotButton = (view: View, label: string): HTMLElement | null =>
    toneRow(view, label.toLowerCase()).querySelector<HTMLElement>(
      `[aria-label="dot for ${label}"]`,
    );

  it("hides the permanent dot with the row's switch while the tone still spends on selection", () => {
    const view = open();
    pickTone(view, "day", "red");
    expect(dotOf(view, "Day")?.getAttribute("data-multi-toggle-dot")).toBe("red");
    const toggle = dotButton(view, "Day");
    expect(toggle).not.toBeNull();
    fireEvent.click(toggle!);
    // The dot is gone from the segment — and the queue line says so.
    expect(dotOf(view, "Day")).toBeNull();
    expect(captionOf(view)).toContain("“Day” queues red with its dot hidden");
    // The tone itself is untouched: checking the segment still spends it.
    clickSegment(view, "Day");
    expect(checkedLabel(view)).toBe("Day");
    expect(pillFace(view).className).toContain("border-red-300");
    // Switching it back queues the dot again — same state, no reload.
    fireEvent.click(dotButton(view, "Day")!);
    expect(dotOf(view, "Day")?.getAttribute("data-multi-toggle-dot")).toBe("red");
  });

  it("offers the dot switch only to rows that carry a tone, and forgets it with the tone", () => {
    const view = open();
    // No tone, no dot to hide: the row is just label, none and swatches.
    expect(dotButton(view, "Day")).toBeNull();
    pickTone(view, "day", "teal");
    expect(dotButton(view, "Day")).not.toBeNull();
    fireEvent.click(dotButton(view, "Day")!);
    // Clearing the tone takes the switch with it — and the stale suppression,
    // so a fresh hue arrives with its dot, not silently muted.
    clearTone(view, "day", "Day");
    expect(dotButton(view, "Day")).toBeNull();
    pickTone(view, "day", "teal");
    expect(dotOf(view, "Day")?.getAttribute("data-multi-toggle-dot")).toBe("teal");
  });

  it("queues a permanent dot on the segment alone, not on the row", () => {
    const view = open();
    expect(toneRow(view, "day")).not.toBeNull();
    expect(toneRow(view, "year")).not.toBeNull();
    expect(dotOf(view, "Day")).toBeNull();
    pickTone(view, "day", "red");
    expect(dotOf(view, "Day")?.getAttribute("data-multi-toggle-dot")).toBe("red");
    // The queue is the segment's own and permanent: its neighbours stay bare,
    // and the checked segment is still Month, so the pill stays on the group.
    expect(dotOf(view, "Week")).toBeNull();
    expect(dotOf(view, "Month")).toBeNull();
    expect(checkedLabel(view)).toBe("Month");
    expect(pillFace(view).className).toContain("border-blue-300");
    // The stage says so in the indicator's own report, read off the DOM.
    expect(report(view, INDICATOR_REPORT)).toContain("segments queue a dot");
    expect(report(view, INDICATOR_REPORT)).toContain("“Day” in red");
  });

  it("spends the tone the moment its segment is the checked one", () => {
    const view = open();
    pickTone(view, "day", "red");
    clickSegment(view, "Day");
    expect(checkedLabel(view)).toBe("Day");
    expect(pillFace(view).className).toContain("border-red-300");
    expect(pillFace(view).className).not.toMatch(/border-blue-\d{3}/);
    expect(report(view, INDICATOR_REPORT)).toContain("the chosen option’s own");
    expect(captionOf(view)).toContain("“Day” queues red");
  });

  it("hands the hue back when none is clicked, dot and pill alike", () => {
    const view = open();
    pickTone(view, "day", "teal");
    expect(dotOf(view, "Day")?.getAttribute("data-multi-toggle-dot")).toBe("teal");
    clearTone(view, "day", "Day");
    expect(dotOf(view, "Day")).toBeNull();
    clickSegment(view, "Day");
    expect(pillFace(view).className).toContain("border-blue-300");
    expect(captionOf(view)).not.toContain("“Day” queues");
  });

  it("keeps the free picker out of the permission row, whose tones are its meaning", () => {
    const view = open();
    choose(view, "shape", "split");
    expect(toneRow(view, "month")).not.toBeNull();
    choose(view, "shape", "permission");
    expect(has(view, "optionTones")).toBe(false);
    expect(view.container.querySelector("[data-option-tone]")).toBeNull();
  });
});

// ── The page's own account of itself ─────────────────────────────────────────


describe("the page's own account of itself", () => {
  it("promises exactly three topics", () => {
    const view = render(<MultiTogglePage />);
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

  it("claims only the keys the group's own handler and the native button answer to", () => {
    const view = render(<MultiTogglePage />);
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
      "ArrowRight+ArrowDown",
      "ArrowLeft+ArrowUp",
      "Home",
      "End",
      "Tab",
      "Enter+Space",
    ]);
    // The source reads no other key, so the table may not invent one.
    for (const absent of ["Escape", "PageUp", "PageDown", "Shift"]) {
      expect(keys.join(" "), `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<MultiTogglePage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of multiToggleConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    for (const extra of [
      "options",
      "value",
      "onChange",
      // The two aliases the component still accepts, and the option flags the row
      // is built from, all of which the tables have to account for.
      "color",
      "accentColor",
      "hidden",
      "separatorPadding",
    ]) {
      expect(documented, `the props tables never name "${extra}"`).toContain(extra);
    }
    view.unmount();
  });

  it("says plainly that the component owns no strings", () => {
    const view = render(<MultiTogglePage />);
    const text = view.container.textContent ?? "";
    expect(text).toContain("kit.multitoggle.");
    expect(text).toContain("aria-orientation");
    expect(text).toContain("role=");
    // The page must not promise a catalogue namespace the kit does not have.
    expect(text).toContain("no catalogue strings");
    view.unmount();
  });

  it("tells the truth about the arrow keys under a mirrored page", () => {
    const view = render(<MultiTogglePage />);
    const text = view.container.textContent ?? "";
    expect(text).toContain("next option");
    expect(text).toContain("further right");
    expect(text).toContain("dir=");
    view.unmount();
  });

  it("keeps source citations out of the stage's caption and hint", () => {
    const view = open();
    const CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(CITATION.test(captionOf(view))).toBe(false);
    for (const field of multiToggleConfig.fields) {
      expect(CITATION.test(field.label), field.label).toBe(false);
    }
    for (const group of multiToggleConfig.groups) {
      expect(CITATION.test(group.title), group.title).toBe(false);
    }
  });
});
