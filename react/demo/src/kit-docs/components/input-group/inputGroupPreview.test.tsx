import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { InputGroupPlayground } from "./InputGroupPlayground";
import InputGroupPage from "./InputGroupPage";
import { inputGroupConfig } from "./inputGroupPlayground";
import {
  EDGE_REPORT,
  FOCUS_REPORT,
  GROUP_CLASS,
  INSIDE_REPORT,
  PREFIX,
  SECOND_UNIT,
  STAGE_CLASS,
  SUBMIT_REPORT,
  SUFFIX,
  VALUE_SEED,
} from "./inputGroupFixture";

/**
 * The stage is this page's claim about what a group does, so these tests read what
 * the platform and the component really produced: a `FormData` built from the live
 * form, which element carries which class token, whether an addon span exists at
 * all, and what the halo's inline opacity says while focus sits inside the box.
 * Nothing here trusts the stage's own state — it claims, the DOM decides.
 *
 * The clone rule gets the most attention because it is invisible in the props: a
 * field comes back bare, a Button comes back untouched, and only the markup shows
 * which is which.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<InputGroupPlayground />);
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

const box = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[class~="${GROUP_CLASS}"]`);
  if (!node) throw new Error("the stage renders no group box");
  return node;
};

/** The row the group puts its children into. */
const row = (view: View): Element => {
  const node = box(view).querySelector("div");
  if (!node) throw new Error("the group box has no children row");
  return node;
};

const fieldInput = (view: View): HTMLInputElement => {
  const node = box(view).querySelector<HTMLInputElement>("input");
  if (!node) throw new Error("the group holds no field");
  return node;
};

const spanOn = (view: View, side: "leading" | "trailing"): HTMLElement | null =>
  box(view).querySelector<HTMLElement>(
    `[class~="${side === "leading" ? "border-r" : "border-l"}"]`,
  );

const halo = (view: View): HTMLElement | null =>
  box(view).parentElement?.querySelector<HTMLElement>('[style*="box-shadow"]') ??
  null;

const token = (node: Element, name: string): boolean =>
  node.className.split(/\s+/).includes(name);

/** The paint a field would wear if the group had not taken it away. */
const PAINT = /border-|bg-|rounded|ring-|shadow/;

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
  const field = inputGroupConfig.fields.find((each) => each.id === id);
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

/** A keystroke, as a browser delivers one: the input event, then the change. */
const type = (view: View, value: string): void => {
  const node = fieldInput(view);
  fireEvent.input(node, { target: { value } });
  fireEvent.change(node, { target: { value } });
};

const focusField = (view: View): void => {
  const node = fieldInput(view);
  act(() => {
    node.focus();
  });
};

const blurField = (view: View): void => {
  const node = fieldInput(view);
  act(() => {
    node.blur();
  });
};

// ── The group the stage opens with ──────────────────────────────────────────

describe("the group the stage opens with", () => {
  it("welds both addons to one named, labelled field", () => {
    const view = open();
    const el = fieldInput(view);
    expect(el.tagName).toBe("INPUT");
    expect(el.value).toBe(VALUE_SEED);
    expect(el.name).toBe("website");
    expect(el.getAttribute("aria-label")).toBe("Website");
    expect(el.placeholder).toBe(VALUE_SEED);
    expect(row(view).children).toHaveLength(1);
    expect(spanOn(view, "leading")?.textContent).toBe(PREFIX);
    expect(spanOn(view, "trailing")?.textContent).toBe(SUFFIX);
  });

  it("paints the edge on the box and the fill on the addons", () => {
    const view = open();
    const group = box(view);
    expect(token(group, "outline")).toBe(true);
    expect(token(group, "overflow-hidden")).toBe(true);
    expect(group.className).toContain("outline-blue-200/70");
    expect(token(spanOn(view, "leading")!, "bg-blue-50/80")).toBe(true);
    expect(token(spanOn(view, "leading")!, "text-sm")).toBe(true);
  });

  it("reports what a real submit would carry", () => {
    const view = open();
    expect(report(view, SUBMIT_REPORT)).toBe(
      `a submit would carry ${"website"}=${VALUE_SEED}`,
    );
  });

  it("reports that the field inside came back bare", () => {
    const view = open();
    const inside = report(view, INSIDE_REPORT);
    expect(inside).toContain("inside sit 1 element");
    expect(inside).toContain("a field");
    expect(inside).toContain("came back bare");
    expect(PAINT.test(row(view).children[0].className)).toBe(false);
  });

  it("reports who wears the edge and what each side reads", () => {
    const view = open();
    const edge = report(view, EDGE_REPORT);
    expect(edge).toContain("an outline in blue");
    expect(edge).toContain('data-status="none"');
    expect(edge).toContain('data-disabled="false"');
    expect(edge).toContain(`the leading span reads “${PREFIX}”`);
    expect(edge).toContain(`the trailing span reads “${SUFFIX}”`);
  });

  it("says who is watching focus when nothing is", () => {
    const view = open();
    expect(report(view, FOCUS_REPORT)).toContain("CSS focus-within");
  });
});

// ── Who the group rewrites ──────────────────────────────────────────────────

describe("what sits inside", () => {
  it("adds a select and lets it carry its own value", () => {
    const view = open();
    choose(view, "inside", "A field and a select");
    expect(row(view).children).toHaveLength(2);
    expect(box(view).querySelector("select")?.value).toBe(SECOND_UNIT);
    expect(report(view, SUBMIT_REPORT)).toContain(`unit=${SECOND_UNIT}`);
    expect(report(view, INSIDE_REPORT)).toContain("a select");
    expect(PAINT.test(row(view).children[1].className)).toBe(false);
  });

  it("leaves a button exactly as it was written", () => {
    const view = open();
    choose(view, "inside", "A field and a button");
    const button = row(view).querySelector("button");
    expect(button?.textContent).toBe("Go");
    // Not a field, so the group never touched it: its own surface survives.
    expect(PAINT.test(button!.className)).toBe(true);
    expect(button!.tabIndex).toBeGreaterThanOrEqual(0);
    const inside = report(view, INSIDE_REPORT);
    expect(inside).toContain("a button");
    expect(inside).toContain("kept its own surface");
  });

  it("never makes an addon a tab stop", () => {
    const view = open();
    expect(spanOn(view, "leading")?.tabIndex).toBe(-1);
    expect(box(view).getAttribute("tabindex")).toBeNull();
  });
});

// ── Who keeps what is typed ─────────────────────────────────────────────────

describe("holding the value", () => {
  it("follows the reader's typing while the page holds it", () => {
    const view = open();
    type(view, "acme");
    expect(fieldInput(view).value).toBe("acme");
    expect(report(view, SUBMIT_REPORT)).toContain("website=acme");
  });

  it("still follows it when the field holds it itself", () => {
    const view = open();
    choose(view, "holder", "The field holds it itself");
    type(view, "acme");
    expect(fieldInput(view).value).toBe("acme");
    expect(report(view, SUBMIT_REPORT)).toContain("website=acme");
  });

  it("loses the entry entirely when the field is unnamed", () => {
    const view = open();
    write(view, "name", "");
    expect(fieldInput(view).hasAttribute("name")).toBe(false);
    expect(report(view, SUBMIT_REPORT)).toContain("carries nothing at all");
    expect(report(view, SUBMIT_REPORT)).toContain("the field has no name");
  });

  it("loses it too when one field locks itself", () => {
    const view = open();
    flip(view, "lockOneChild");
    expect(fieldInput(view).disabled).toBe(true);
    expect(token(box(view), "opacity-60")).toBe(false);
    expect(box(view).dataset.disabled).toBe("false");
    const line = report(view, SUBMIT_REPORT);
    expect(line).toContain("carries nothing at all");
    expect(line).toContain("every field inside is disabled");
  });

  it("hides the single-lock control once the whole group is disabled", () => {
    const view = open();
    expect(has(view, "lockOneChild")).toBe(true);
    flip(view, "disabled");
    expect(has(view, "lockOneChild")).toBe(false);
  });
});

// ── Whether the group answers ───────────────────────────────────────────────

describe("disabling the group", () => {
  it("dims the box and takes its fields out of the form", () => {
    const view = open();
    flip(view, "disabled");
    const group = box(view);
    expect(group.dataset.disabled).toBe("true");
    expect(token(group, "opacity-60")).toBe(true);
    expect(token(group, "cursor-not-allowed")).toBe(true);
    expect(fieldInput(view).disabled).toBe(true);
    expect(report(view, SUBMIT_REPORT)).toContain("carries nothing at all");
  });

  it("gives the entry back when it is enabled again", () => {
    const view = open();
    flip(view, "disabled");
    flip(view, "disabled");
    expect(fieldInput(view).disabled).toBe(false);
    expect(report(view, SUBMIT_REPORT)).toContain(`website=${VALUE_SEED}`);
  });
});

// ── What is welded to the sides ─────────────────────────────────────────────

describe("the two sides", () => {
  it("draws neither span when neither side is passed", () => {
    const view = open();
    choose(view, "addonShape", "Neither side passed");
    expect(spanOn(view, "leading")).toBeNull();
    expect(spanOn(view, "trailing")).toBeNull();
    const edge = report(view, EDGE_REPORT);
    expect(edge).toContain("no leading span is drawn at all");
    expect(edge).toContain("no trailing span is drawn at all");
  });

  it("draws an empty bordered span for a side passed as null", () => {
    const view = open();
    choose(view, "addonShape", "Leading side passed as null");
    const empty = spanOn(view, "leading");
    expect(empty).not.toBeNull();
    expect((empty?.textContent ?? "").trim()).toBe("");
    expect(token(empty!, "border-r")).toBe(true);
    expect(report(view, EDGE_REPORT)).toContain(
      "still drew a bordered span, empty as it stands",
    );
  });

  it("does the same to the trailing side", () => {
    const view = open();
    choose(view, "addonShape", "Trailing side passed as null");
    expect(spanOn(view, "trailing")).not.toBeNull();
    expect(spanOn(view, "leading")?.textContent).toBe(PREFIX);
    expect(report(view, EDGE_REPORT)).toContain("the trailing side was passed as null");
  });

  it("drops a span as soon as its text is emptied", () => {
    const view = open();
    write(view, "leading", "");
    expect(spanOn(view, "leading")).toBeNull();
    expect(spanOn(view, "trailing")?.textContent).toBe(SUFFIX);
    expect(report(view, EDGE_REPORT)).toContain("no leading span is drawn at all");
  });
});

// ── What the box wears ───────────────────────────────────────────────────────

describe("the surface", () => {
  it("trades the outline for a rule under the underline variant", () => {
    const view = open();
    choose(view, "variant", "underline");
    const group = box(view);
    expect(token(group, "outline")).toBe(false);
    // The box pads nothing: the addons keep the size's own padding, the field
    // keeps its own, and the variant only decides the rule.
    expect(token(group, "px-3")).toBe(false);
    expect(token(spanOn(view, "leading")!, "px-3")).toBe(true);
    expect(report(view, EDGE_REPORT)).toContain("a rule on one side");
  });

  it("replaces the tone edge with the status one rather than stacking it", () => {
    const view = open();
    choose(view, "validationStatus", "Error — a rose edge");
    const group = box(view);
    expect(group.dataset.status).toBe("error");
    expect(group.className).toContain("outline-rose-400/70");
    expect(group.className).not.toContain("outline-blue-200/70");
    expect(report(view, EDGE_REPORT)).toContain(
      "drawn by the status in place of the tone",
    );
  });

  it("pushes the chosen tone into the edge and the addons together", () => {
    const view = open();
    choose(view, "tone", "emerald");
    const group = box(view);
    expect(group.className).toContain("outline-emerald-200/70");
    expect(token(spanOn(view, "leading")!, "bg-emerald-50/80")).toBe(true);
  });

  it("lets a second hue paint the fill alone", () => {
    const view = open();
    choose(view, "fillTone", "rose");
    const group = box(view);
    expect(group.className).toContain("bg-rose-");
    // The edge still answers the tone, because state colours never follow this.
    expect(group.className).toContain("outline-blue-200/70");
  });

  it("lands the caller's classes on the box itself", () => {
    const view = open();
    write(view, "className", "mt-4");
    expect(token(box(view), "mt-4")).toBe(true);
    expect(report(view, EDGE_REPORT)).toContain("the caller’s own classes landed");
  });
});

// ── The halo only the gradient variant draws ────────────────────────────────

describe("the gradient halo", () => {
  it("has no emitter to feed on any other variant", () => {
    const view = open();
    expect(halo(view)).toBeNull();
    expect(has(view, "glowIntensity")).toBe(false);
    expect(has(view, "gradientFrom")).toBe(false);
  });

  it("lights from its idle value while focus is inside the box", () => {
    const view = open();
    choose(view, "variant", "gradient");
    expect(has(view, "glowIntensity")).toBe(true);
    const glow = halo(view);
    expect(glow).not.toBeNull();
    expect(glow?.getAttribute("aria-hidden")).toBe("true");
    expect(Number(glow?.style.opacity)).toBeCloseTo(0.1, 5);
    expect(report(view, FOCUS_REPORT)).toContain("focus outside the box");

    focusField(view);
    expect(Number(halo(view)?.style.opacity)).toBeCloseTo(0.22, 5);
    expect(report(view, FOCUS_REPORT)).toContain("focus inside the box");

    blurField(view);
    expect(Number(halo(view)?.style.opacity)).toBeCloseTo(0.1, 5);
  });

  it("keeps the halo lit as focus moves between two fields inside", () => {
    const view = open();
    choose(view, "variant", "gradient");
    choose(view, "inside", "A field and a select");
    focusField(view);
    expect(Number(halo(view)?.style.opacity)).toBeCloseTo(0.22, 5);
    // A blur whose relatedTarget is still inside must not go dark.
    fireEvent.blur(fieldInput(view), { relatedTarget: box(view) });
    expect(Number(halo(view)?.style.opacity)).toBeCloseTo(0.22, 5);
  });

  it("says how far apart its two lobes are, in the shadow it really carries", () => {
    const view = open();
    choose(view, "variant", "gradient");
    expect(halo(view)?.style.boxShadow).toContain("-10px 0 12px");
    expect(report(view, FOCUS_REPORT)).toContain("two lobes 20px apart");
    expect(report(view, FOCUS_REPORT)).toContain("blurred 12px");
  });

  it("follows the intensity and the two gradient stops", () => {
    const view = open();
    choose(view, "variant", "gradient");
    choose(view, "glowIntensity", "strong");
    expect(Number(halo(view)?.style.opacity)).toBeCloseTo(0.45, 5);
    expect(halo(view)?.style.boxShadow).toContain("32px");

    write(view, "gradientFrom", "red");
    write(view, "gradientTo", "blue");
    const shadow = halo(view)?.style.boxShadow ?? "";
    expect(shadow).toContain("red");
    expect(shadow).toContain("blue");
    expect(shadow).not.toContain("var(--color-blue-600)");
  });
});

// ── What the caption tells the reader ───────────────────────────────────────

describe("the caption", () => {
  it("says what the box is wearing and who reads what", () => {
    const view = open();
    const atRest = captionOf(view);
    expect(atRest).toContain("the box is the elevated surface");
    expect(atRest).toContain(`the leading side reads “${PREFIX}”`);
    expect(atRest).toContain("the resting edge is an outline");

    choose(view, "variant", "underline");
    expect(captionOf(view)).toContain("no box");

    choose(view, "addonShape", "Leading side passed as null");
    expect(captionOf(view)).toContain("passed as null");

    write(view, "name", "");
    expect(captionOf(view)).toContain("can never arrive anywhere");
  });
});

// ── The page's own account of itself ────────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly three topics", () => {
    const view = render(<InputGroupPage />);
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

  it("names only the key the platform owns, since the group handles none", () => {
    const view = render(<InputGroupPage />);
    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter(
        (table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key",
      )
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys).toEqual(["Tab"]);
    // No key handler exists in the source, so nothing else may be claimed.
    for (const absent of ["Enter", "Space", "Escape", "ArrowDown"]) {
      expect(keys.join(" "), `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<InputGroupPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of inputGroupConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    for (const extra of ["children", "color", "leadingAddon", "trailingAddon"]) {
      expect(documented, `the props tables never name "${extra}"`).toContain(extra);
    }
    view.unmount();
  });
});
