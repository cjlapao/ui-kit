import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { RatingPlayground } from "./RatingPlayground";
import RatingPage from "./RatingPage";
import { ratingConfig } from "./ratingPlayground";
import {
  COUNT_REPORT,
  GROUP_CLASS,
  NAME_REPORT,
  PICKED_REPORT,
  SECOND_GROUP_CLASS,
  STAGE_CLASS,
} from "./ratingFixture";

/**
 * The stage is this page's claim about what a rating is, so these tests read the
 * attributes off the elements the kit drew. jsdom implements no radio-group
 * arrow-key behaviour of its own, so nothing here pretends the component
 * implements either: the keyboard promise is tested where the component actually
 * keeps it — by being absent — and the group promise is tested on the shared
 * `name` every radio carries.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<RatingPlayground />);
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

const groupIn = (view: View, selector: string): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[class~="${selector}"]`);
  if (!node) throw new Error(`the stage renders no group matching ${selector}`);
  return node;
};

const group = (view: View): HTMLElement => groupIn(view, GROUP_CLASS);
const secondGroup = (view: View): HTMLElement =>
  groupIn(view, SECOND_GROUP_CLASS);

const radiosIn = (node: HTMLElement): HTMLInputElement[] =>
  Array.from(node.querySelectorAll<HTMLInputElement>("input[type=radio]"));

const radios = (view: View): HTMLInputElement[] => radiosIn(group(view));

const radiosSecond = (view: View): HTMLInputElement[] =>
  radiosIn(secondGroup(view));

const glyph = (view: View, index: number): HTMLElement => {
  const node = radios(view)[index]?.parentElement?.querySelector<HTMLElement>(
    "[aria-hidden]",
  );
  if (!node) throw new Error(`no glyph behind radio ${index}`);
  return node;
};

const starSpan = (view: View, index: number): HTMLElement => {
  const node = radios(view)[index]?.closest("span.group");
  if (!node) throw new Error(`radio ${index} sits in no star box`);
  return node as HTMLElement;
};

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const held = (view: View): string[] =>
  Array.from(stage(view).querySelectorAll("strong")).map(
    (node) => node.textContent ?? "",
  );

const pick = (view: View, index: number, second = false): void => {
  const node = (second ? radiosSecond : radios)(view)[index];
  if (!node) throw new Error(`no radio at index ${index}`);
  fireEvent.click(node);
};

const clear = (view: View): void => {
  const node = Array.from(stage(view).querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === "Clear it",
  );
  if (!node) throw new Error("the stage offers no way to clear the rating");
  fireEvent.click(node);
};

// ── Controls ────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = ratingConfig.fields.find((each) => each.id === id);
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

// ── What the group is at rest ───────────────────────────────────────────────

describe("the group of radios the stage opens with", () => {
  it("is a radiogroup of five radios, one per star", () => {
    const view = open();
    const node = group(view);
    expect(node.getAttribute("role")).toBe("radiogroup");
    expect(node.getAttribute("aria-label")).toBe("Rating");
    expect(node.getAttribute("tabindex")).toBe("-1");

    const cells = radios(view);
    expect(cells).toHaveLength(5);
    expect(cells.map((radio) => radio.value)).toEqual(["1", "2", "3", "4", "5"]);
    expect(report(view, COUNT_REPORT)).toBe(
      "5 radios for 5 stars — one per star",
    );
  });

  it("names itself out of the catalog, radio by radio", () => {
    const view = open();
    expect(radios(view).map((radio) => radio.getAttribute("aria-label"))).toEqual([
      "1 star",
      "2 stars",
      "3 stars",
      "4 stars",
      "5 stars",
    ]);
    // The plural is the catalog's, so the single is singular and nothing else.
    expect(report(view, PICKED_REPORT)).toBe(
      'the checked radio names itself “2 stars”',
    );
  });

  it("keeps exactly one radio checked, which is what makes one tab stop", () => {
    const view = open();
    const checked = radios(view).filter((radio) => radio.checked);
    expect(checked).toHaveLength(1);
    expect(checked[0].value).toBe("2");
    expect(checked[0].getAttribute("class")).toContain("sr-only");
    expect(held(view)[0]).toBe("2");
  });

  it("generates a name when the reader has not given one", () => {
    const view = open();
    const names = new Set(radios(view).map((radio) => radio.name));
    expect(names.size).toBe(1);
    const [name] = [...names];
    expect(name.startsWith("rating-")).toBe(true);
    expect(report(view, NAME_REPORT)).toContain(
      "generated by the kit because no name was given",
    );
    // Two ratings, two groups — the reason the generated name exists.
    const secondNames = new Set(radiosSecond(view).map((radio) => radio.name));
    expect(secondNames.size).toBe(1);
    expect(secondNames.has(name)).toBe(false);
    expect(report(view, NAME_REPORT)).toContain("the two groups stay 2 groups");
  });

  it("lights the stars up to the value and leaves the rest off", () => {
    const view = open();
    expect(glyph(view, 0).className).toContain("text-amber-400");
    expect(glyph(view, 1).className).toContain("text-amber-400");
    for (const index of [2, 3, 4]) {
      expect(glyph(view, index).className).toContain("text-neutral-300");
    }
  });

  it("hides the glyph from a reader and the radio from the eye", () => {
    const view = open();
    expect(glyph(view, 0).getAttribute("aria-hidden")).toBe("true");
    // What sits in it is decoration: the glyph, which no reader needs said.
    expect(glyph(view, 0).querySelector("svg")).toBeTruthy();
  });
});

// ── Picking, previewing and clearing ────────────────────────────────────────

describe("what a rating does with a pick", () => {
  it("takes the value of the radio clicked and lights that star", () => {
    const view = open();
    pick(view, 3);
    expect(held(view)[0]).toBe("4");
    expect(radios(view)[3].checked).toBe(true);
    expect(glyph(view, 3).className).toContain("text-amber-400");
    expect(report(view, PICKED_REPORT)).toBe(
      'the checked radio names itself “4 stars”',
    );
  });

  it("is no change at all when the picked radio is the checked one", () => {
    const view = open();
    pick(view, 1);
    expect(held(view)[0]).toBe("2");
    expect(radios(view).filter((radio) => radio.checked)).toHaveLength(1);
    expect(captionOf(view).toLowerCase()).toContain(
      "picking the value it already holds is no change at all",
    );
  });

  it("clears only because the page asks, never because a key did", () => {
    const view = open();
    clear(view);
    expect(held(view)[0]).toBe("0");
    expect(radios(view).some((radio) => radio.checked)).toBe(false);
    expect(report(view, PICKED_REPORT)).toBe(
      "no radio is checked, so nothing is picked",
    );
    expect(captionOf(view).toLowerCase()).toContain(
      "cannot be cleared from the keyboard",
    );
  });

  it("installs no key handling of its own, so a key does nothing", () => {
    const view = open();
    const node = radios(view)[1];
    act(() => node.focus());
    for (const key of ["ArrowRight", "ArrowLeft", " ", "Home", "End"]) {
      expect(
        fireEvent.keyDown(node, { key, target: node }),
        `${key} should reach no handler`,
      ).toBe(true);
    }
    expect(held(view)[0]).toBe("2");
  });

  it("previews on hover and puts the stars back when the pointer leaves", () => {
    const view = open();
    const fifth = radios(view)[4].parentElement;
    if (!fifth) throw new Error("the fifth radio sits in no label");
    expect(glyph(view, 4).className).toContain("text-neutral-300");

    fireEvent.mouseEnter(fifth);
    expect(glyph(view, 4).className).toContain("text-amber-400");
    // A preview is not a pick: the checked radio has not moved.
    expect(radios(view).filter((radio) => radio.checked)[0].value).toBe("2");

    fireEvent.mouseLeave(group(view));
    expect(glyph(view, 4).className).toContain("text-neutral-300");
  });

  it("keeps the two ratings apart until the name says otherwise", () => {
    const view = open();
    pick(view, 2, true);
    expect(held(view)[1]).toBe("3");
    expect(held(view)[0]).toBe("2");
    expect(secondGroup(view).getAttribute("aria-label")).toBe(
      "A second rating on the same page",
    );
  });
});

// ── The controls, measured against the DOM ──────────────────────────────────

describe("the controls move what their labels say they move", () => {
  it("splits every star into two radios when allowHalf is on", () => {
    const view = open();
    flip(view, "allowHalf");
    const cells = radios(view);
    expect(cells).toHaveLength(10);
    expect(cells.map((radio) => radio.value)).toEqual([
      "0.5",
      "1",
      "1.5",
      "2",
      "2.5",
      "3",
      "3.5",
      "4",
      "4.5",
      "5",
    ]);
    expect(report(view, COUNT_REPORT)).toContain("10 radios for 5 stars — two per star");
    for (const radio of cells) {
      const label = radio.parentElement;
      expect(label?.className).toContain("w-1/2");
      expect(label?.className).toContain("overflow-hidden");
    }
    // A half step is a real value, said with the decimal the catalog keeps.
    pick(view, 4);
    expect(held(view)[0]).toBe("2.5");
    expect(report(view, PICKED_REPORT)).toContain("2.5 stars");
  });

  it("keeps a half value the caller passes only when told to", () => {
    const view = open();
    flip(view, "allowHalf");
    choose(view, "preset", "Halfway");
    expect(held(view)[0]).toBe("2.5");
    flip(view, "allowHalf");
    // Halves off: the same preset can no longer land on a half star.
    expect(held(view)[0]).toBe("2");
  });

  it("counts stars, and refuses to draw a wall", () => {
    const view = open();
    write(view, "stars", "9");
    expect(radios(view)).toHaveLength(9);
    expect(captionOf(view)).toContain("9 stars");

    write(view, "stars", "99");
    expect(radios(view)).toHaveLength(15);
    expect(captionOf(view)).toContain("clamps into its 1–15 range");
  });

  it("sizes the glyphs and the gap on the shared ladder", () => {
    const view = open();
    expect(starSpan(view, 0).className).toContain("h-5");
    expect(group(view).className).toContain("gap-1.5");
    choose(view, "size", "lg");
    expect(starSpan(view, 0).className).toContain("h-7");
    expect(group(view).className).toContain("gap-2");
    choose(view, "size", "xs");
    expect(starSpan(view, 0).className).toContain("h-3.5");
    expect(group(view).className).toContain("gap-1");
  });

  it("stacks the stars when the orientation is a column", () => {
    const view = open();
    expect(group(view).className).toContain("flex-row");
    choose(view, "orientation", "vertical");
    expect(group(view).className).toContain("flex-col");
    expect(captionOf(view).toLowerCase()).toContain("stacked in a column");
  });

  it("follows the tone for the lit colour and the focus ring together", () => {
    const view = open();
    expect(glyph(view, 0).className).toContain("text-amber-400");
    expect(starSpan(view, 0).className).toContain("group-focus-within:ring-amber-400");

    choose(view, "tone", "emerald");
    expect(glyph(view, 0).className).toContain("text-emerald-400");
    expect(starSpan(view, 0).className).toContain(
      "group-focus-within:ring-emerald-400",
    );

    // "The kit decides" is a decision: it lands back on amber, unsaid.
    choose(view, "tone", "Amber — the kit’s own default");
    expect(glyph(view, 0).className).toContain("text-amber-400");
  });

  it("answers for both with the error colour when invalid", () => {
    const view = open();
    flip(view, "invalid");
    expect(glyph(view, 0).className).toContain("text-rose-500");
    expect(starSpan(view, 0).className).toContain(
      "group-focus-within:ring-rose-400",
    );
    expect(captionOf(view).toLowerCase()).toContain(
      "invalid answers for the lit colour and the focus ring",
    );
  });

  it("swaps the glyph the stars wear, lit and unlit apart", () => {
    const view = open();
    choose(view, "onIcon", "ThumbsUp");
    expect(glyph(view, 0).querySelector("svg")).toBeTruthy();
    choose(view, "offIcon", "Sun");
    // An unlit star wears the other glyph, in the same box.
    const box = glyph(view, 4);
    expect(box.className).toContain("h-5");
    expect(box.querySelector("svg")).toBeTruthy();
    expect(glyph(view, 0).querySelector("svg")).not.toBe(box.querySelector("svg"));
  });

  it("hands the name over when one is typed, and merges the groups on request", () => {
    const view = open();
    write(view, "fieldName", "score");
    for (const radio of radios(view)) expect(radio.name).toBe("score");
    expect(report(view, NAME_REPORT)).toContain("“score”");
    expect(report(view, NAME_REPORT)).not.toContain("generated by the kit");

    flip(view, "sameName");
    for (const radio of radiosSecond(view)) expect(radio.name).toBe("score");
    expect(report(view, NAME_REPORT)).toContain(
      "10 radios, one group to the browser",
    );
    expect(captionOf(view).toLowerCase()).toContain(
      "the arrow keys walk the stars of both as a single row",
    );
  });

  it("names the group without touching what a radio is called", () => {
    const view = open();
    write(view, "ariaLabel", "Overall");
    expect(group(view).getAttribute("aria-label")).toBe("Overall");
    expect(radios(view)[1].getAttribute("aria-label")).toBe("2 stars");
    expect(captionOf(view)).toContain("Overall");
  });

  it("takes the stars out of the running when disabled", () => {
    const view = open();
    flip(view, "disabled");
    for (const radio of radios(view)) expect(radio.disabled).toBe(true);
    expect(group(view).className).toContain("opacity-60");
    expect(group(view).hasAttribute("aria-readonly")).toBe(false);
    pick(view, 4);
    expect(held(view)[0]).toBe("2");
    expect(captionOf(view).toLowerCase()).toContain("sixty per cent opacity");
  });

  it("says what a read-only rating is, instead of only looking dim", () => {
    const view = open();
    flip(view, "readOnly");
    for (const radio of radios(view)) expect(radio.disabled).toBe(true);
    expect(group(view).getAttribute("aria-readonly")).toBe("true");
    expect(group(view).className).toContain("opacity-60");
    pick(view, 4);
    expect(held(view)[0]).toBe("2");
    expect(captionOf(view).toLowerCase()).toContain("aria-readonly");
  });

  it("re-seeds the rating with the preset, and the readout follows", () => {
    const view = open();
    choose(view, "preset", "All of them");
    expect(held(view)[0]).toBe("5");
    expect(radios(view).filter((radio) => radio.checked)[0].value).toBe("5");
    choose(view, "preset", "Nothing picked yet");
    expect(held(view)[0]).toBe("0");
    expect(report(view, PICKED_REPORT)).toContain("nothing is picked");
  });
});

// ── What the page itself promises ───────────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly three topics", () => {
    const view = render(<RatingPage />);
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

  it("names no binding the browser does not already provide", () => {
    const view = render(<RatingPage />);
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
      "ArrowDown",
      "ArrowLeft",
      "ArrowUp",
      "Space",
    ]) {
      expect(spoken, `the table is missing ${key}`).toContain(key);
    }
    // A radio group is given none of these, so no row may claim them.
    for (const absent of ["Escape", "Delete", "Home", "End", "Enter", "PageUp"]) {
      expect(spoken, `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<RatingPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of ratingConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    view.unmount();
  });
});
