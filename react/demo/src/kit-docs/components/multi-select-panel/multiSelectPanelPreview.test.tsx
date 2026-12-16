import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { MultiSelectPanelPlayground } from "./MultiSelectPanelPlayground";
import MultiSelectPanelPage from "./MultiSelectPanelPage";
import { multiSelectPanelConfig } from "./multiSelectPanelPlayground";
import {
  DISABLED_VALUE,
  FIELD_CLASS,
  FIRST_USABLE_VALUE,
  GROUP_DESCRIPTION,
  GROUP_LABEL,
  OPTIONS,
  PRESETS,
  ROLE_REPORT,
  STAGE_CLASS,
  SUBMIT_REPORT,
  TABSTOP_REPORT,
} from "./multiSelectPanelFixture";

/**
 * The stage is the page’s claim about what a card group is, so these tests read
 * the attributes off the elements the kit itself drew — the fieldset, the
 * sections, the hidden inputs, the grid — rather than trusting that a control
 * exists. jsdom lays no card out and paints no class, so nothing here pretends
 * to have seen a pixel: a sentence about what a key does is tested by firing that
 * key, one about a submit by handing the form to `FormData`, and one about a
 * class list by reading the class list.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<MultiSelectPanelPlayground />);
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

const group = (view: View): HTMLFieldSetElement => {
  const node = stage(view).querySelector<HTMLFieldSetElement>(
    `[class~="${FIELD_CLASS}"]`,
  );
  if (!node) throw new Error("the stage renders no group at all");
  return node;
};

const form = (view: View): HTMLFormElement => {
  const node = stage(view).querySelector<HTMLFormElement>("form");
  if (!node) throw new Error("the stage puts the group in no form");
  return node;
};

const cards = (view: View): HTMLElement[] =>
  Array.from(group(view).querySelectorAll<HTMLElement>("section[data-multiselect-card]"));

const cardFor = (view: View, value: string): HTMLElement => {
  const node = group(view).querySelector<HTMLElement>(
    `section[data-multiselect-card="${value}"]`,
  );
  if (!node) throw new Error(`no card for "${value}"`);
  return node;
};

/** The inert `Checkbox` inputs the values travel on. */
const carriers = (view: View): HTMLInputElement[] =>
  Array.from(group(view).querySelectorAll<HTMLInputElement>("input"));

const carrierFor = (view: View, value: string): HTMLInputElement => {
  const node = cardFor(view, value).querySelector<HTMLInputElement>("input");
  if (!node) throw new Error(`the "${value}" card carries no input`);
  return node;
};

/** The grid is the element whose tracks the component writes inline. */
const grid = (view: View): HTMLElement => {
  const node = group(view).querySelector<HTMLElement>(
    "div[style*='grid-template-columns']",
  );
  if (!node) throw new Error("the group draws no grid");
  return node;
};

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const rawValue = (view: View): string =>
  stage(view).querySelector("pre")?.textContent?.trim() ?? "";

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const submitted = (view: View): string =>
  Array.from(new FormData(form(view)).entries())
    .map(([key, value]) => `${key}=${String(value)}`)
    .join("&");

// ── Controls ────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = multiSelectPanelConfig.fields.find((each) => each.id === id);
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

/** Choose by the option's value; a short list answers to its label instead. */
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
      // A long option label answers to the word that opens it: the view ladder
      // spells out what each rung does — "Mobile — one card per row…" — and a
      // test should not have to recite the sentence to select the rung.
      (each.textContent ?? "").trim().toLowerCase().startsWith(`${wanted.toLowerCase()} —`) ||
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

const MODE = "One — radios";

const titleOf = (value: string): string =>
  String(OPTIONS.find((option) => option.value === value)?.title ?? value);

// ── What the group is at rest ───────────────────────────────────────────────

describe("the checkbox group the stage opens with", () => {
  it("is a fieldset named by its legend and described by its helper", () => {
    const view = open();
    const node = group(view);
    expect(node.tagName).toBe("FIELDSET");
    expect(node.getAttribute("role")).toBeNull();

    const legendNode = node.querySelector("legend");
    expect(legendNode?.textContent).toBe(GROUP_LABEL);
    const labelledBy = node.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    expect(node.querySelector(`#${CSS.escape(String(labelledBy))}`)).toBe(legendNode);

    // Unlike the pill group, this one really does wire its helper line.
    const describedBy = node.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(
      node.querySelector(`#${CSS.escape(String(describedBy))}`)?.textContent,
    ).toBe(GROUP_DESCRIPTION);
  });

  it("draws one role=checkbox section per card and marks what is picked", () => {
    const view = open();
    const nodes = cards(view);
    expect(nodes).toHaveLength(OPTIONS.length);
    for (const node of nodes) expect(node.tagName).toBe("SECTION");
    for (const value of PRESETS.some) {
      expect(cardFor(view, value).getAttribute("aria-checked")).toBe("true");
    }
    expect(cardFor(view, "code").getAttribute("aria-checked")).toBe("false");
  });

  it("names each card by its title alone, and describes it with the subtitle", () => {
    const view = open();
    const card = cardFor(view, "text");
    const namedBy = card.getAttribute("aria-labelledby");
    expect(namedBy).toBeTruthy();
    const named = card.querySelector(`#${CSS.escape(String(namedBy))}`);
    expect(named?.textContent).toBe(titleOf("text"));
    // The label pill is inside the card but not part of its name.
    expect(card.textContent).toContain("Text");
    expect(card.textContent).not.toBe(titleOf("text"));

    const describedBy = card.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(
      card.querySelector(`#${CSS.escape(String(describedBy))}`)?.textContent,
    ).toBe("Prompt in, prose out");
  });

  it("carries the value on an input nobody is meant to reach", () => {
    const view = open();
    expect(carriers(view)).toHaveLength(OPTIONS.length);
    for (const input of carriers(view)) {
      expect(input.getAttribute("type")).toBe("checkbox");
      expect(input.getAttribute("name")).toBe("modality[]");
      expect(input.getAttribute("tabindex")).toBe("-1");
      expect(input.getAttribute("aria-hidden")).toBe("true");
      expect(input.style.display).toBe("none");
    }
    // Only a card that is off itself disables its field; the group is the
    // fieldset's business, and the fieldset handles it.
    expect(carrierFor(view, DISABLED_VALUE).disabled).toBe(true);
    expect(carrierFor(view, "text").disabled).toBe(false);
  });

  it("submits exactly what the caption says it submits", () => {
    const view = open();
    expect(submitted(view)).toBe("modality[]=text&modality[]=image");
    expect(report(view, SUBMIT_REPORT)).toBe(
      "a submit would carry modality[]=text&modality[]=image",
    );
    // The card that is off never reaches a form.
    expect(submitted(view)).not.toContain(DISABLED_VALUE);
    expect(submitted(view)).not.toContain("code");
  });

  it("leaves the drawn box alone, so Panel has nothing to warn about", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    open();
    const noise = [...warn.mock.calls, ...error.mock.calls]
      .map((call) => call.map(String).join(" "))
      .join("\n");
    expect(noise).not.toContain("clickable Panel");
    warn.mockRestore();
    error.mockRestore();
  });

  it("gives every usable card its own tab stop, and the disabled one none", () => {
    const view = open();
    const stops = cards(view).filter((node) => node.tabIndex === 0);
    expect(stops).toHaveLength(OPTIONS.filter((o) => !o.disabled).length);
    expect(cardFor(view, DISABLED_VALUE).tabIndex).toBe(-1);
    expect(cardFor(view, DISABLED_VALUE).getAttribute("aria-disabled")).toBe(
      "true",
    );
    expect(report(view, TABSTOP_REPORT)).toContain("Tab reaches each of the 4");
  });

  it("hands the arrows nothing in a checkbox group", () => {
    const view = open();
    const before = rawValue(view);
    const card = cardFor(view, "code");
    act(() => card.focus());
    expect(
      fireEvent.keyDown(card, { key: "ArrowRight", target: card }),
    ).toBe(true);
    expect(rawValue(view)).toBe(before);
  });

  it("presses a card with Enter and with Space", () => {
    const view = open();
    const card = cardFor(view, "code");
    act(() => card.focus());
    expect(fireEvent.keyDown(card, { key: " ", target: card })).toBe(false);
    expect(rawValue(view)).toBe(
      JSON.stringify([...PRESETS.some, "code"]),
    );
    const picked = cardFor(view, "structured");
    act(() => picked.focus());
    fireEvent.keyDown(picked, { key: "Enter", target: picked });
    expect(rawValue(view)).toBe(
      JSON.stringify([...PRESETS.some, "code", "structured"]),
    );
  });

  it("will not let a click on the card that is off change anything", () => {
    const view = open();
    const before = rawValue(view);
    fireEvent.click(cardFor(view, DISABLED_VALUE));
    expect(rawValue(view)).toBe(before);
  });
});

// ── The radio group the same controls build ─────────────────────────────────

describe("the radiogroup single mode is", () => {
  const single = (): View => {
    const view = open();
    choose(view, "selectionMode", MODE);
    return view;
  };

  it("is one fieldset wearing role=radiogroup over role=radio cards", () => {
    const view = single();
    expect(group(view).getAttribute("role")).toBe("radiogroup");
    for (const node of cards(view)) expect(node.getAttribute("role")).toBe("radio");
    expect(report(view, ROLE_REPORT)).toBe(
      'one fieldset wearing role="radiogroup" over 5 role="radio" cards',
    );
  });

  it("opens with one value, because the component keeps what it is handed", () => {
    const view = single();
    expect(rawValue(view)).toBe('["text"]');
    const stops = cards(view).filter((node) => node.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0].getAttribute("data-multiselect-card")).toBe("text");
    expect(report(view, TABSTOP_REPORT)).toContain("Tab reaches one card");
  });

  it("posts a plain field, with no brackets on it", () => {
    const view = single();
    expect(carrierFor(view, "text").getAttribute("name")).toBe("modality");
    expect(carrierFor(view, "text").getAttribute("type")).toBe("checkbox");
    expect(submitted(view)).toBe("modality=text");
    expect(report(view, SUBMIT_REPORT)).toBe("a submit would carry modality=text");
  });

  it("picks as the arrows move, wrapping and stepping over the card that is off", () => {
    const view = single();
    const card = cardFor(view, "text");
    act(() => card.focus());
    expect(fireEvent.keyDown(card, { key: "ArrowRight", target: card })).toBe(
      false,
    );
    expect(rawValue(view)).toBe('["image"]');
    expect(document.activeElement?.getAttribute("data-multiselect-card")).toBe(
      "image",
    );

    fireEvent.keyDown(cardFor(view, "image"), { key: "ArrowDown", target: cardFor(view, "image") });
    expect(rawValue(view)).toBe('["code"]');

    fireEvent.keyDown(cardFor(view, "code"), { key: "ArrowRight", target: cardFor(view, "code") });
    expect(rawValue(view)).toBe('["structured"]');
    // One more forward lands on the last usable card: the disabled one is skipped.
    // One more forward steps over the card that is off and wraps to the first
    // usable one — which is also the point at which the row says it has 4 cards.
    fireEvent.keyDown(cardFor(view, "structured"), {
      key: "ArrowRight",
      target: cardFor(view, "structured"),
    });
    expect(rawValue(view)).toBe('["text"]');
    expect(document.activeElement?.getAttribute("data-multiselect-card")).toBe(
      "text",
    );
  });

  it("wraps backwards, and answers Home and End", () => {
    const view = single();
    const first = cardFor(view, FIRST_USABLE_VALUE);
    act(() => first.focus());
    // Backwards off the front lands on the last card a reader can reach.
    fireEvent.keyDown(first, { key: "ArrowLeft", target: first });
    expect(rawValue(view)).toBe('["structured"]');

    const last = cardFor(view, "structured");
    fireEvent.keyDown(last, { key: "Home", target: last });
    expect(rawValue(view)).toBe('["text"]');
    expect(document.activeElement?.getAttribute("data-multiselect-card")).toBe(
      "text",
    );

    const front = cardFor(view, FIRST_USABLE_VALUE);
    fireEvent.keyDown(front, { key: "End", target: front });
    expect(rawValue(view)).toBe('["structured"]');
    expect(document.activeElement?.getAttribute("data-multiselect-card")).toBe(
      "structured",
    );
  });

  it("keeps one card picked while allowDeselect is off", () => {
    const view = single();
    flip(view, "allowDeselect");
    fireEvent.click(cardFor(view, "text"));
    expect(rawValue(view)).toBe('["text"]');
    expect(submitted(view)).toBe("modality=text");

    // The arrows still move and pick, and they never clear either.
    const card = cardFor(view, "text");
    fireEvent.keyDown(card, { key: "ArrowRight", target: card });
    expect(rawValue(view)).toBe('["image"]');
    const next = cardFor(view, "image");
    fireEvent.keyDown(next, { key: "ArrowRight", target: next });
    expect(rawValue(view)).toBe('["code"]');
    const back = cardFor(view, "code");
    fireEvent.keyDown(back, { key: "ArrowLeft", target: back });
    expect(rawValue(view)).toBe('["image"]');
  });

  it("clears the group on a click of the picked card when it may", () => {
    const view = single();
    fireEvent.click(cardFor(view, "text"));
    expect(rawValue(view)).toBe("[]");
    expect(submitted(view)).toBe("");
    expect(report(view, SUBMIT_REPORT)).toContain(
      "nothing — an empty radio group submits no key at all",
    );
    // With nothing picked, the first usable card is the one tab stop again.
    const stops = cards(view).filter((node) => node.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0].getAttribute("data-multiselect-card")).toBe(
      FIRST_USABLE_VALUE,
    );
  });

  it("clears when Home or End lands on the card already picked", () => {
    const view = single();
    const front = cardFor(view, FIRST_USABLE_VALUE);
    act(() => front.focus());
    // End targets the last usable card: a different one, so it picks it.
    fireEvent.keyDown(front, { key: "End", target: front });
    expect(rawValue(view)).toBe('["structured"]');

    // Pressing End from there targets the card that is already picked, and that
    // is a click like any other — so the group empties while allowDeselect is on.
    const last = cardFor(view, "structured");
    expect(fireEvent.keyDown(last, { key: "End", target: last })).toBe(false);
    expect(rawValue(view)).toBe("[]");

    // Require the choice and the same key changes nothing — while still being
    // swallowed, so End on a card never scrolls the page underneath it.
    flip(view, "allowDeselect");
    const now = cardFor(view, FIRST_USABLE_VALUE);
    fireEvent.keyDown(now, { key: "Home", target: now });
    expect(rawValue(view)).toBe('["text"]');
    expect(fireEvent.keyDown(now, { key: "Home", target: now })).toBe(false);
    expect(rawValue(view)).toBe('["text"]');
  });

  it("says so in the caption, in the same words the tests just proved", () => {
    const view = single();
    const text = captionOf(view);
    expect(text.toLowerCase()).toContain('role="radiogroup"');
    expect(text.toLowerCase()).toContain("the arrow keys and home/end move");
    expect(text.toLowerCase()).toContain("clicking the picked card clears");
    flip(view, "allowDeselect");
    expect(captionOf(view).toLowerCase()).toContain("allowdeselect is off");
  });
});

// ── The controls, measured against the DOM ──────────────────────────────────

describe("the controls move what their labels say they move", () => {
  it("lays the grid out with the tracks, the row height and the gap it prints", () => {
    const view = open();
    const box = grid(view);
    expect(box.style.gridTemplateColumns).toBe("repeat(2, minmax(0, 1fr))");
    expect(box.style.gridAutoRows).toBe("1fr");
    expect(box.className).toContain("gap-3");

    choose(view, "columns", "4");
    expect(grid(view).style.gridTemplateColumns).toBe("repeat(4, minmax(0, 1fr))");
    choose(view, "gap", "lg");
    expect(grid(view).className).toContain("gap-4");
  });

  it("wears the card surface, the corner and the hue it is told to", () => {
    const view = open();
    expect(cardFor(view, "text").getAttribute("data-tone")).toBe("blue");
    choose(view, "variant", "tonal");
    expect(cardFor(view, "text").getAttribute("data-variant")).toBe("tonal");
    choose(view, "tone", "emerald");
    expect(cardFor(view, "text").getAttribute("data-tone")).toBe("emerald");
  });

  it("keeps a card that is pulsing from pulsing once the group is off", () => {
    const view = open();
    expect(cardFor(view, "text").className).not.toContain("panel-pulse");
    flip(view, "pulse");
    for (const node of cards(view)) {
      if (node.getAttribute("data-multiselect-card") === DISABLED_VALUE) {
        expect(node.className).not.toContain("panel-pulse");
        continue;
      }
      expect(node.className).toContain("panel-pulse");
    }
    flip(view, "disabled");
    for (const node of cards(view)) expect(node.className).not.toContain("panel-pulse");
  });

  it("lets the box wear a hue the card does not", () => {
    const view = open();
    const card = cardFor(view, "text");
    expect(card.querySelector('[class*="emerald"]')).toBeNull();
    choose(view, "checkboxTone", "emerald");
    expect(cardFor(view, "text").querySelector('[class*="emerald"]')).not.toBeNull();
    // The card itself is still the group's blue; only the box moved.
    expect(cardFor(view, "text").getAttribute("data-tone")).toBe("blue");
  });

  it("moves the label pills to the trailing edge, and only there", () => {
    const view = open();
    const before = cardFor(view, "image").innerHTML;
    expect(before).not.toContain("ms-auto");
    choose(view, "labelAlign", "right");
    const after = cardFor(view, "image").innerHTML;
    expect(after).toContain("ms-auto");
    expect(after).toContain("justify-end");
  });

  it("takes the legend and the helper away when their boxes are emptied", () => {
    const view = open();
    write(view, "description", "");
    expect(group(view).getAttribute("aria-describedby")).toBeNull();
    expect(group(view).querySelector("legend")).not.toBeNull();

    write(view, "label", "");
    expect(group(view).getAttribute("aria-labelledby")).toBeNull();
    expect(group(view).querySelector("legend")).toBeNull();
    expect(captionOf(view).toLowerCase()).toContain("unnamed fieldset");
  });

  it("pulls the whole group out of the form when disabled", () => {
    const view = open();
    flip(view, "disabled");
    expect(group(view).disabled).toBe(true);
    const before = rawValue(view);
    fireEvent.click(cardFor(view, "code"));
    expect(rawValue(view)).toBe(before);
    for (const node of cards(view)) {
      expect(node.getAttribute("aria-disabled")).toBe("true");
    }
    expect(report(view, TABSTOP_REPORT)).toContain("no card takes the tab key");
    expect(captionOf(view).toLowerCase()).toContain("no card answers a pointer");
  });

  it("asks about the glass trio only once a card can be seen through", () => {
    const view = open();
    // An opaque card has no sheen to tune, so the controls are not rendered.
    expect(labelBoxes(view, labelOf("glassOpacity"))).toHaveLength(0);
    expect(labelBoxes(view, labelOf("vibrancy"))).toHaveLength(0);

    choose(view, "variant", "glass");
    expect(labelBoxes(view, labelOf("glassOpacity")).length).toBeGreaterThan(0);
    expect(labelBoxes(view, labelOf("specularMode")).length).toBeGreaterThan(0);

    // A see-through card under the grid counts too: the trio is about what is
    // behind the card, and a glass card of the demo's own supplies that.
    const other = open();
    choose(other, "host", "A glass card");
    expect(labelBoxes(other, labelOf("glassOpacity")).length).toBeGreaterThan(0);
  });
});

// ── The view a thumb is given ───────────────────────────────────────────────

describe("the view a thumb is given", () => {
  it("floors the cards at the thumb’s 44px and lets the rung answer for the tracks", () => {
    const view = open();
    // Nobody pinned the tracks at rest, so it is the rung that answers — 2 on a
    // desk, and nothing floored because a mouse does not need flooring.
    expect(grid(view).style.gridTemplateColumns).toContain("repeat(2,");
    expect(cards(view)[0].className).not.toContain("min-h-1");

    choose(view, "format", "tablet");
    expect(cards(view)[0].className).toContain("min-h-10");
    expect(grid(view).style.gridTemplateColumns).toContain("repeat(2,");

    choose(view, "format", "mobile");
    expect(cards(view)[0].className).toContain("min-h-11");
    expect(cards(view)[0].className).not.toContain("min-h-10");
    expect(grid(view).style.gridTemplateColumns).toContain("repeat(1,");
    expect(captionOf(view)).toContain("mobile rung");
  });

  it("keeps the tracks a caller pinned, awkward as the phone will find them", () => {
    const view = open();
    choose(view, "columns", "3");
    choose(view, "format", "mobile");
    // The rung is the default a silent caller gets, never an override of a
    // decided one — so the floor arrives and the three tracks stay.
    expect(grid(view).style.gridTemplateColumns).toContain("repeat(3,");
    expect(cards(view)[0].className).toContain("min-h-11");
    expect(captionOf(view)).toContain("not an override");
  });

  it("changes nothing at all on the desktop rung", () => {
    const view = open();
    const before = cards(view).map((node) => node.className);
    const tracks = grid(view).style.gridTemplateColumns;
    choose(view, "format", "desktop");
    expect(cards(view).map((node) => node.className)).toEqual(before);
    expect(grid(view).style.gridTemplateColumns).toBe(tracks);
    expect(captionOf(view)).not.toContain("rung");
  });

// ── What the page itself promises ───────────────────────────────────────────


});

describe("the page's own account of itself", () => {
  it("promises exactly four topics, and no binding the source lacks", () => {
    const view = render(<MultiSelectPanelPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    // ExampleCard titles are h3 too; the topics close the page.
    expect(titles.slice(-4)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Colour that carries state",
      "Internationalization",
    ]);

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
      "Space",
      "Enter",
      "ArrowRight",
      "ArrowDown",
      "ArrowLeft",
      "ArrowUp",
      "Home",
      "End",
    ]) {
      expect(spoken, `the table is missing ${key}`).toContain(key);
    }
    // The component answers no key for these, so no row may name them.
    for (const absent of ["Escape", "PageUp", "PageDown", "Delete", "Backspace"]) {
      expect(spoken, `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<MultiSelectPanelPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of multiSelectPanelConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    view.unmount();
  });
});
