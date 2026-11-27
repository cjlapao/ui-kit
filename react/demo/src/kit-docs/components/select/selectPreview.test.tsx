import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { SelectPlayground } from "./SelectPlayground";
import SelectPage from "./SelectPage";
import { selectConfig } from "./selectPlayground";
import {
  BOX_REPORT,
  CLICK_REPORT,
  REGIONS,
  SELECT_CLASS,
  STAGE_CLASS,
  SUBMIT_REPORT,
  VALUE_REPORT,
} from "./selectFixture";

/**
 * The stage is this page's claim about what a select does, so these tests read
 * what the platform and the component really produced: the control's own `value`
 * and `selectedIndex`, a `FormData` built from the live form, which element
 * carries which class, and whether a click on the caret ended with the control
 * focused. Nothing here trusts the stage's own state.
 *
 * jsdom has no `showPicker`, which is exactly the condition the component's
 * fallback exists for — so that absence is a case rather than an obstacle.
 */

afterEach(cleanup);

beforeAll(() => {
  // Some jsdom builds ship a stub; the component's fallback is only honest if the
  // test controls whether the method is there at all.
  delete (HTMLSelectElement.prototype as unknown as { showPicker?: unknown })
    .showPicker;
});

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<SelectPlayground />);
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

const control = (view: View): HTMLSelectElement => {
  const node = stage(view).querySelector<HTMLSelectElement>("select");
  if (!node) throw new Error("the stage renders no select");
  return node;
};

const wrapper = (view: View): HTMLElement => {
  const node = control(view).closest<HTMLElement>(`[class~="${SELECT_CLASS}"]`);
  if (!node) throw new Error("the control has no wrapper of its own");
  return node;
};

const options = (view: View): HTMLOptionElement[] =>
  Array.from(control(view).options);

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
  const field = selectConfig.fields.find((each) => each.id === id);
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

const has = (view: View, id: string): boolean =>
  labelBoxes(view, labelOf(id)).length > 0;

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

const pick = (view: View, value: string): void => {
  fireEvent.change(control(view), { target: { value } });
};

/** Tick a row the way a reader does: mark the option, then let the change fire. */
const tick = (view: View, value: string): void => {
  const el = control(view);
  const option = Array.from(el.options).find((each) => each.value === value);
  if (!option) throw new Error(`"${value}" is not a row`);
  option.selected = true;
  fireEvent.change(el, {});
};

const caret = (view: View): HTMLElement | null =>
  wrapper(view).querySelector<HTMLElement>('[class~="ml-2"]');

const leading = (view: View): HTMLElement | null =>
  wrapper(view).querySelector<HTMLElement>('[class~="mr-2"]');

/** The ScrollArea frame the kit wraps around a list, when there is one. */
const scroller = (view: View): HTMLElement | null =>
  control(view).closest<HTMLElement>('[class~="max-h-[18rem]"]');

// ── The field the stage opens with ──────────────────────────────────────────

describe("the field the stage opens with", () => {
  it("is one real select holding the value the page was given", () => {
    const view = open();
    const el = control(view);
    expect(el.tagName).toBe("SELECT");
    expect(el.value).toBe("eu-west-1");
    // Index 1, because index 0 is the hidden placeholder the kit adds.
    expect(el.selectedIndex).toBe(1);
    expect(options(view)).toHaveLength(REGIONS.length + 1);
    expect(el.name).toBe("region");
    expect(el.getAttribute("aria-label")).toBe("Region");
    expect(el.hasAttribute("multiple")).toBe(false);
    expect(el.hasAttribute("aria-invalid")).toBe(false);
  });

  it("makes the placeholder an option nobody can pick", () => {
    const view = open();
    const [first] = options(view);
    expect(first.value).toBe("");
    expect(first.disabled).toBe(true);
    expect(first.hidden).toBe(true);
    expect(first.textContent).toBe("Choose a region");
  });

  it("reads the submit off a real FormData", () => {
    const view = open();
    expect(report(view, SUBMIT_REPORT)).toBe("a submit would carry region=eu-west-1");
  });

  it("says which option the control is pointing at", () => {
    const view = open();
    expect(report(view, VALUE_REPORT)).toBe(
      "the control answers “eu-west-1”, the option labelled “eu-west-1” — number 2 of 13 in the list",
    );
  });

  it("shows who wears the surface and who wears none", () => {
    const view = open();
    const el = control(view);
    const box = wrapper(view);
    expect(box.className).toContain("rounded-lg");
    expect(box.className).toContain("border");
    expect(el.className).toContain("appearance-none");
    expect(el.className).toContain("bg-transparent");
    expect(el.className).toContain("border-none");
    expect(report(view, BOX_REPORT)).toContain("the surface is on the wrapper");
    expect(caret(view)).toBeTruthy();
    expect(caret(view)?.querySelector("svg")).toBeTruthy();
    expect(caret(view)?.className).toContain("pointer-events-none");
  });

  it("has not been clicked yet", () => {
    const view = open();
    expect(report(view, CLICK_REPORT)).toContain("nothing has been clicked yet");
  });

  it("tells the truth about the value it was handed", () => {
    const caption = captionOf(open());
    expect(caption).toContain("a single select, so the value is one string");
    expect(caption).toContain("the page holds “eu-west-1”");
    expect(caption).toContain("because the page already holds a value");
    expect(caption).toContain("the name is “region”");
    expect(caption).toContain("called “Region” by the caller");
  });

  it("follows the reader's pick, because the page holds the value", () => {
    const view = open();
    pick(view, "us-east-1");
    expect(control(view).value).toBe("us-east-1");
    expect(report(view, SUBMIT_REPORT)).toBe("a submit would carry region=us-east-1");
    expect(report(view, VALUE_REPORT)).toContain("the control answers “us-east-1”");
    expect(report(view, VALUE_REPORT)).toContain("number 5 of 13");
  });
});

// ── The seed nobody passed ──────────────────────────────────────────────────

describe("the preset that passes nothing at all", () => {
  it("lets the component seed the empty value behind a placeholder", () => {
    const view = open();
    choose(view, "preset", "Nothing passed at all");
    const el = control(view);
    expect(el.value).toBe("");
    expect(el.selectedIndex).toBe(0);
    expect(report(view, VALUE_REPORT)).toContain("the control answers the empty string");
    expect(report(view, VALUE_REPORT)).toContain('defaultValue="" seed buys');
    expect(captionOf(view)).toContain("the browser picks the first option");
  });

  it("starts on the first region once the placeholder is gone", () => {
    const view = open();
    choose(view, "preset", "Nothing passed at all");
    write(view, "placeholder", "");
    const el = control(view);
    expect(el.value).toBe(REGIONS[0]);
    expect(options(view)).toHaveLength(REGIONS.length);
    expect(report(view, VALUE_REPORT)).toContain("number 1 of 12");
    expect(captionOf(view)).toContain("with no placeholder there is no extra option");
  });

  it("lets the browser keep an uncontrolled selection the page cannot see", () => {
    const view = open();
    choose(view, "preset", "Nothing passed at all");
    pick(view, "sa-east-1");
    expect(report(view, VALUE_REPORT)).toContain("the control answers “sa-east-1”");
    expect(report(view, SUBMIT_REPORT)).toBe("a submit would carry region=sa-east-1");
  });
});

// ── Two ends of the box ─────────────────────────────────────────────────────

describe("what sits at either end", () => {
  it("adds a leading glyph that cannot eat a click", () => {
    const view = open();
    expect(leading(view)).toBeNull();
    choose(view, "leadingIcon", "Globe");
    const glyph = leading(view);
    expect(glyph).toBeTruthy();
    expect(glyph?.querySelector("svg")).toBeTruthy();
    expect(glyph?.className).toContain("pointer-events-none");
  });

  it("drops the caret when asked and says so", () => {
    const view = open();
    expect(caret(view)).toBeTruthy();
    flip(view, "hideCaret");
    expect(caret(view)).toBeNull();
    expect(report(view, BOX_REPORT)).toContain("no caret is drawn");
    expect(report(view, BOX_REPORT)).toContain("appearance-none");
  });
});

// ── The surface ─────────────────────────────────────────────────────────────

describe("what the box wears", () => {
  it("keeps the fill and the states on two different hues", () => {
    const view = open();
    choose(view, "tone", "emerald");
    choose(view, "fillTone", "rose");
    const el = control(view);
    const box = wrapper(view);
    // The popup's accents travel as variables from the tone…
    expect(el.getAttribute("style")).toContain("--ui-select-accent: var(--color-emerald-500)");
    // …while the box's own paint follows the fill.
    expect(box.className).toContain("bg-rose-50");
    expect(box.className).not.toContain("bg-emerald-50");
    expect(box.className).toContain("emerald");
    expect(captionOf(view)).toContain("fillTone disagrees on purpose");
  });

  it("takes the explicit default back without leaving a trace", () => {
    const view = open();
    choose(view, "tone", "emerald");
    choose(view, "tone", "Blue — the kit’s own default");
    expect(control(view).getAttribute("style")).toContain(
      "--ui-select-accent: var(--color-blue-500)",
    );
    choose(view, "fillTone", "rose");
    choose(view, "fillTone", "The variant’s own fill");
    expect(wrapper(view).className).not.toContain("bg-rose-50");
  });

  it("replaces the radius with the token the reader picked", () => {
    const view = open();
    expect(wrapper(view).className).toContain("rounded-lg");
    choose(view, "corner", "rounded-md");
    // The token named `rounded-md` really produces `rounded-2xl`.
    expect(wrapper(view).className).toContain("rounded-2xl");
    expect(captionOf(view)).toContain("corner pins the radius to “rounded-md”");
  });

  it("follows the size scale into the option rows", () => {
    const view = open();
    expect(control(view).className).toContain("[&>option]:leading-5");
    choose(view, "size", "xs");
    expect(control(view).className).toContain("[&>option]:leading-4");
    choose(view, "size", "xl");
    expect(control(view).className).toContain("[&>option]:leading-6");
    // The boxed value is still forced to the centring line height.
    expect(control(view).className).toContain("leading-6");
  });

  it("answers for the border, the ring and the glyphs together when invalid", () => {
    const view = open();
    choose(view, "validationStatus", "Error — a rose border and ring");
    const el = control(view);
    expect(el.getAttribute("aria-invalid")).toBe("true");
    expect(wrapper(view).className).toContain("border-rose-500");
    expect(caret(view)?.className).toContain("text-rose-500");
    expect(report(view, VALUE_REPORT)).toContain('aria-invalid="true"');
    expect(captionOf(view)).toContain("replaces that focus pair with the status surface");
  });

  it("puts one halo behind the box for the gradient surface only", () => {
    const view = open();
    const glowOf = () =>
      Array.from(
        stage(view).querySelectorAll<HTMLElement>('[aria-hidden="true"]'),
      ).find((node) => (node.getAttribute("style") ?? "").includes("box-shadow"));
    expect(glowOf()).toBeFalsy();
    expect(has(view, "glowIntensity")).toBe(false);

    choose(view, "variant", "gradient");
    expect(has(view, "glowIntensity")).toBe(true);
    const glow = glowOf();
    expect(glow).toBeTruthy();
    expect(glow?.getAttribute("style")).toContain("var(--color-blue-600)");
    write(view, "gradientFrom", "red");
    expect(glowOf()?.getAttribute("style")).toContain("red");

    // A field with no surface has nothing for a halo to sit behind.
    flip(view, "unstyled");
    expect(glowOf()).toBeFalsy();
    expect(has(view, "glowIntensity")).toBe(false);
  });
});

// ── Whether it answers ──────────────────────────────────────────────────────

describe("the states that stop the field", () => {
  it("takes the field out of the form entirely when disabled", () => {
    const view = open();
    flip(view, "disabled");
    const el = control(view);
    expect(el.disabled).toBe(true);
    expect(wrapper(view).className).toContain("opacity-60");
    expect(wrapper(view).className).toContain("cursor-not-allowed");
    expect(report(view, SUBMIT_REPORT)).toContain("a submit carries nothing at all");
    expect(report(view, SUBMIT_REPORT)).toContain("left out of a submit entirely");
    expect(report(view, CLICK_REPORT)).toContain("there is nothing to open here");
  });

  it("leaves the wrapper bare when unstyled, and keeps the caret a sibling", () => {
    const view = open();
    flip(view, "unstyled");
    const box = wrapper(view);
    expect(box.className).not.toContain("border-neutral");
    expect(box.className).not.toContain("shadow");
    expect(caret(view)).toBeTruthy();
    expect(report(view, BOX_REPORT)).toContain("unstyled left the wrapper bare");
    expect(captionOf(view)).toContain("unstyled strips the surface");
  });

  it("reserves the floor the reader asked for", () => {
    const view = open();
    expect(wrapper(view).className).not.toContain("min-h-[54px]");
    choose(view, "lines", "Two lines — a floor, not a textarea");
    expect(wrapper(view).className).toContain("min-h-[54px]");
    expect(captionOf(view)).toContain("lines reserves a floor of 2 text lines");
  });

  it("blurs away after a pick only when asked to", () => {
    const view = open();
    const el = control(view);
    act(() => el.focus());
    pick(view, "us-west-1");
    expect(document.activeElement).toBe(el);

    flip(view, "closeOnSelect");
    act(() => el.focus());
    pick(view, "ca-central-1");
    expect(document.activeElement).not.toBe(el);
  });
});

// ── A list of rows ──────────────────────────────────────────────────────────

describe("multiple", () => {
  it("turns the value into an array and the box into a list", () => {
    const view = open();
    flip(view, "multiple");
    const el = control(view);
    expect(el.multiple).toBe(true);
    // The preset still holds one region; a list asked for the same value ticks
    // exactly one row, which is the honest answer and not an empty one.
    expect(Array.from(el.selectedOptions).map((each) => each.value)).toEqual([
      "eu-west-1",
    ]);
    expect(report(view, SUBMIT_REPORT)).toBe("a submit would carry region=eu-west-1");
    expect(report(view, VALUE_REPORT)).toBe(
      "the control answers 1 row — “eu-west-1”",
    );
    expect(captionOf(view)).toContain("one entry per row");

    choose(view, "preset", "A handful chosen");
    expect(Array.from(control(view).selectedOptions).map((each) => each.value)).toEqual(
      ["eu-west-1", "us-east-2"],
    );
    expect(report(view, SUBMIT_REPORT)).toBe(
      "a submit would carry region=eu-west-1&region=us-east-2",
    );
    expect(report(view, VALUE_REPORT)).toBe(
      "the control answers 2 rows — “eu-west-1”, “us-east-2”",
    );
  });

  it("has no caret, and a frame that owns the scrollbar", () => {
    const view = open();
    flip(view, "multiple");
    expect(caret(view)).toBeNull();
    expect(scroller(view)).toBeTruthy();
    expect(control(view).className).toContain("min-h-[3.25rem]");
    expect(report(view, BOX_REPORT)).toContain("no caret is drawn");
    expect(report(view, BOX_REPORT)).toContain("capped at 18rem");
  });

  it("keeps a list the page holds in the page", () => {
    const view = open();
    flip(view, "multiple");
    choose(view, "preset", "A handful chosen");
    tick(view, "sa-east-1");
    expect(Array.from(control(view).selectedOptions).map((each) => each.value)).toEqual(
      ["eu-west-1", "us-east-2", "sa-east-1"],
    );
    expect(report(view, SUBMIT_REPORT)).toBe(
      "a submit would carry region=eu-west-1&region=us-east-2&region=sa-east-1",
    );
  });

  it("opens with one row ticked, or with none at all", () => {
    const view = open();
    flip(view, "multiple");
    choose(view, "preset", "One region chosen");
    expect(Array.from(control(view).selectedOptions).map((each) => each.value)).toEqual(
      ["eu-west-1"],
    );
    choose(view, "preset", "Nothing passed at all");
    expect(Array.from(control(view).selectedOptions)).toHaveLength(0);
    expect(report(view, VALUE_REPORT)).toContain("no rows at all");
    expect(report(view, SUBMIT_REPORT)).toContain("no row is ticked");
    expect(captionOf(view)).toContain("the list starts with nothing selected");
  });

  it("still offers the placeholder as a row, which is not a placeholder any more", () => {
    const view = open();
    flip(view, "multiple");
    const [first] = options(view);
    expect(first.textContent).toBe("Choose a region");
    expect(first.disabled).toBe(true);
    expect(captionOf(view)).toContain("one more row to select from");
  });
});

// ── Where a click goes ──────────────────────────────────────────────────────

describe("a click that misses the control", () => {
  it("is handed to the platform, and falls back to focusing where there is none", () => {
    const view = open();
    const el = control(view);
    const glyph = caret(view);
    if (!glyph) throw new Error("no caret to click");
    fireEvent.click(glyph);
    expect(report(view, CLICK_REPORT)).toContain("landed outside the control");
    expect(report(view, CLICK_REPORT)).toContain("no showPicker");
    // The component's own fallback, observed: the control ended up focused.
    expect(document.activeElement).toBe(el);
  });

  it("is left to the platform when it lands on the control itself", () => {
    const view = open();
    fireEvent.click(control(view));
    expect(report(view, CLICK_REPORT)).toContain("landed on the control itself");
  });

  it("is left alone entirely for a list of rows", () => {
    const view = open();
    flip(view, "multiple");
    fireEvent.click(stage(view).querySelector("form") as HTMLElement);
    expect(report(view, CLICK_REPORT)).toContain("a list of rows has no popup");
  });
});

// ── The words ───────────────────────────────────────────────────────────────

describe("the words on the field", () => {
  it("takes the name away from a submit when the reader empties it", () => {
    const view = open();
    write(view, "name", "");
    expect(control(view).hasAttribute("name")).toBe(false);
    expect(report(view, SUBMIT_REPORT)).toContain("nothing of it can ever arrive");
    expect(captionOf(view)).toContain("with no name the field contributes nothing");
  });

  it("takes the label away too, and says who is left to name it", () => {
    const view = open();
    write(view, "ariaLabel", "");
    expect(control(view).hasAttribute("aria-label")).toBe(false);
    expect(captionOf(view)).toContain("nothing names it");
  });
});

// ── What the page itself promises ───────────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly three topics", () => {
    const view = render(<SelectPage />);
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

  it("names every key the component really leaves to the platform, and no others", () => {
    const view = render(<SelectPage />);
    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter((table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key")
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys.length).toBeGreaterThan(0);
    const spoken = keys.join(" ");
    for (const key of ["Tab", "ArrowUp", "ArrowDown", "Enter"]) {
      expect(spoken, `the table is missing ${key}`).toContain(key);
    }
    // The component owns no key handler, so nothing beyond the platform's own
    // documented basics may be claimed as a binding.
    for (const absent of ["Space", "Escape", "Delete", "Shift"]) {
      expect(spoken, `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<SelectPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of selectConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    view.unmount();
  });
});
