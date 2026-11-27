import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { DropdownButtonPlayground } from "./DropdownButtonPlayground";
import { DROPDOWN_BUTTON_PROPS, DropdownButtonPage, KEYBOARD } from "./DropdownButtonPage";
import { STAGE_CLASS } from "./dropdownButtonStage";

/**
 * The preview is this page's claim about a control that is two buttons plus a
 * portalled menu, so these tests read the DOM that came back rather than trusting
 * the caption: how many buttons are on screen, what the caret is named, whether
 * the roving tabindex really moves, whether a caret click leaked into the primary
 * action, and what the empty menu actually renders.
 */

const open = (): ReturnType<typeof render> => {
  const view = render(<DropdownButtonPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `.${STAGE_CLASS.split(" ").join(".")}`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

/** The `inline-flex items-stretch` wrapper both halves live in (:91-95,:194-205). */
const wrapper = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(
    '[class*="inline-flex"][class*="items-stretch"]',
  );
  if (!node) throw new Error("no control wrapper in the preview");
  return node;
};

const theCaret = (view: ReturnType<typeof render>): HTMLButtonElement => {
  const node = wrapper(view).querySelector<HTMLButtonElement>("[data-dropdown-caret]");
  if (!node) throw new Error("no caret button (:159)");
  return node;
};

const thePrimary = (view: ReturnType<typeof render>): HTMLButtonElement => {
  const node = Array.from(wrapper(view).querySelectorAll("button")).find(
    (candidate) => !candidate.hasAttribute("data-dropdown-caret"),
  );
  if (!node) throw new Error("no primary button in the preview");
  return node as HTMLButtonElement;
};

/** The menu is portalled to `document.body` (Menu:49,:464), so it is not in the container. */
const theMenu = (): HTMLElement => {
  const node = document.body.querySelector<HTMLElement>('[role="menu"]');
  if (!node) throw new Error("no open menu");
  return node;
};

const menuItems = (): HTMLButtonElement[] =>
  Array.from(document.body.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));

const isClosed = (): boolean =>
  document.body.querySelector('[role="menu"]') === null;

/** Open the menu the way a pointer does: focus lands on the caret first (:190). */
const openMenu = (view: ReturnType<typeof render>): void => {
  const caret = theCaret(view);
  caret.focus();
  fireEvent.click(caret);
};

/** The focus-on-open hop is deferred one frame (Menu:195-197). */
const frame = async (): Promise<void> => {
  await act(async () => {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  });
};

const report = (view: ReturnType<typeof render>, kind: "click" | "pick"): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${kind}"]`);
  return node?.textContent ?? "";
};

/** Every line the stage writes under the control. */
const notes = (view: ReturnType<typeof render>): string =>
  Array.from(stage(view).querySelectorAll("p"))
    .map((node) => (node.getAttribute("data-report") ? "" : node.textContent ?? ""))
    .join(" ");

/** Neither of the page's tables carries an accessible name, so they are found by header. */
const tableWithHeader = (
  view: ReturnType<typeof render>,
  header: string,
): HTMLElement => {
  const table = Array.from(view.container.querySelectorAll("table")).find(
    (node) => (node.querySelector("thead th")?.textContent ?? "").trim() === header,
  );
  if (!table) throw new Error(`no table headed "${header}"`);
  return table as HTMLElement;
};

/**
 * The controls column prints a field label in a `<span>`, and an accordion
 * group title is a `<span>` too — so a field named "Source" and a group named
 * "Source" are otherwise interchangeable. The group title lives inside the
 * disclosure button (`Accordion.tsx:343`, `:383`); a field label never does.
 */
const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: ReturnType<typeof render>, label: string): HTMLElement[] =>
  Array.from(view.container.querySelectorAll("span"))
    .filter(
      (node) =>
        (node.textContent ?? "").trim() === label &&
        !node.closest("button") &&
        !node.closest("[aria-expanded]"),
    )
    .map((span) => span.parentElement)
    .filter((box): box is HTMLElement => box !== null);

const controlBox = (
  view: ReturnType<typeof render>,
  label: string,
): HTMLElement | undefined => {
  const boxes = labelBoxes(view, label);
  return boxes.find((box) => box.querySelector(CONTROL_ROW)) ?? boxes[0];
};

const fieldBox = (view: ReturnType<typeof render>, label: string): HTMLElement => {
  const box = controlBox(view, label);
  if (!box) throw new Error(`no control labelled "${label}" in the controls`);
  return box;
};

const hasField = (view: ReturnType<typeof render>, label: string): boolean =>
  controlBox(view, label) !== undefined;

/** A choice, however the chrome chose to render it: a `MultiToggle` or a `Select`. */
const choose = (
  view: ReturnType<typeof render>,
  label: string,
  value: string,
): void => {
  const box = fieldBox(view, label);
  const select = box.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (node) =>
        node.textContent?.trim() === value || node.getAttribute("value") === value,
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? value },
    });
    return;
  }
  const button = Array.from(box.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
  );
  if (!button) throw new Error(`"${value}" is not an option of "${label}"`);
  fireEvent.click(button);
};

/** The chrome puts one knob's label and its switch in the same `<label>` row. */
const flip = (view: ReturnType<typeof render>, label: string): void => {
  const node = fieldBox(view, label).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch labelled "${label}"`);
  fireEvent.click(node);
};

const typeInto = (
  view: ReturnType<typeof render>,
  label: string,
  value: string,
): void => {
  const box = fieldBox(view, label);
  const field = box.querySelector("input, textarea");
  if (!field) throw new Error(`no text box for "${label}"`);
  fireEvent.change(field, { target: { value } });
};

const pickSwatch = (view: ReturnType<typeof render>, tone: string): void => {
  fireEvent.click(within(fieldBox(view, "color")).getByRole("button", { name: tone }));
};

/** The source half of the stage, which the panel only shows on request. */
const showCode = (view: ReturnType<typeof render>): string => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Code" }));
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view rendered no <pre>");
  return pre.textContent ?? "";
};

/** Back to the live half of the stage after the Code view took it over. */
const showPreview = (view: ReturnType<typeof render>): void => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Preview" }));
};

const LABEL = "label — the primary button";
const CARET_LABEL = "caretLabel";
const VARIANT = "variant";
const SIZE = "size";
const GLYPH = "dropdownIcon";
const SPLIT = "split — its own button";
const FULL_WIDTH = "fullWidth";
const WIDTH = "width — the pair together";
const MAX_WIDTH = "maxWidth";
const HIDE_EMPTY = "hideDropdownTriggerWhenEmpty";
const MENU_WIDTH = "menuWidth";
const ITEMS = "The menu's content";
const DISABLED = "disabled";
const LOADING = "loading (inherited from ButtonProps)";
const PRIMARY = "onPrimaryClick";
const PICK = "onOptionSelect";
const LOCALE = "Preview locale (not a prop)";

afterEach(() => {
  cleanup();
});

describe("dropdown button preview", () => {
  it("is two buttons when closed, with nothing portalled (:194-205)", () => {
    const view = open();
    expect(wrapper(view).querySelectorAll("button")).toHaveLength(2);
    expect(isClosed()).toBe(true);
    const primary = thePrimary(view);
    expect(primary.getAttribute("type")).toBe("button");
    expect(primary.textContent).toContain("Deploy");
    expect(primary.hasAttribute("aria-haspopup")).toBe(false);
  });

  it("names the caret from the catalog and keeps it collapsed (:155-157)", () => {
    const view = open();
    const caret = theCaret(view);
    expect(caret.getAttribute("aria-label")).toBe("Toggle dropdown menu");
    expect(caret.getAttribute("aria-haspopup")).toBe("menu");
    // Present in both states, not added on open — a reader hears "collapsed".
    expect(caret.getAttribute("aria-expanded")).toBe("false");
    expect(caret.getAttribute("type")).toBe("button");
  });

  it("speaks the caret's name in the preview locale (:155, fr.ts:349-351)", () => {
    const view = open();
    choose(view, LOCALE, "fr");
    expect(theCaret(view).getAttribute("aria-label")).toBe("Basculer le menu déroulant");
    choose(view, LOCALE, "en");
    expect(theCaret(view).getAttribute("aria-label")).toBe("Toggle dropdown menu");
  });

  it("lets caretLabel overrule the catalog, since it is caller text (:56-59)", () => {
    const view = open();
    typeInto(view, CARET_LABEL, "Deploy options");
    expect(theCaret(view).getAttribute("aria-label")).toBe("Deploy options");
  });

  it("opens a real menu from the caret and says so (:118,:157)", () => {
    const view = open();
    openMenu(view);
    expect(theCaret(view).getAttribute("aria-expanded")).toBe("true");
    expect(theMenu().getAttribute("aria-orientation")).toBe("vertical");
    expect(menuItems()).toHaveLength(3);
    expect(menuItems()[0].textContent).toContain("Deploy latest");
  });

  it("moves focus to the first row on open, one frame later (Menu:185-201)", async () => {
    const view = open();
    openMenu(view);
    await frame();
    expect(document.activeElement).toBe(menuItems()[0]);
  });

  it("skips a locked row when it picks the first stop (Menu:191-192,:497-498)", async () => {
    const view = open();
    choose(view, ITEMS, "flagged");
    openMenu(view);
    await frame();
    const [locked, first, last] = menuItems();
    expect(locked.disabled).toBe(true);
    expect(locked.tabIndex).toBe(-1);
    expect(document.activeElement).toBe(first);
    expect(first.tabIndex).toBe(0);
    expect(last.tabIndex).toBe(-1);
  });

  it("walks the list with the arrows and moves the single tab stop with it", async () => {
    const view = open();
    openMenu(view);
    await frame();
    fireEvent.keyDown(menuItems()[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(menuItems()[1]);
    expect(menuItems()[1].tabIndex).toBe(0);
    expect(menuItems()[0].tabIndex).toBe(-1);
    fireEvent.keyDown(menuItems()[1], { key: "ArrowUp" });
    expect(document.activeElement).toBe(menuItems()[0]);
  });

  it("wraps from the last row to the first, and honours Home and End", async () => {
    const view = open();
    openMenu(view);
    await frame();
    // The menu walks its own active row (Menu:226-257), so a key has to arrive
    // from the row that holds the focus — which is what a keyboard does.
    const press = (key: string): void => {
      const active = document.activeElement;
      if (!(active instanceof HTMLElement)) throw new Error("nothing is focused");
      fireEvent.keyDown(active, { key });
    };
    press("End");
    expect(document.activeElement).toBe(menuItems()[2]);
    press("ArrowDown");
    expect(document.activeElement).toBe(menuItems()[0]);
    press("End");
    press("Home");
    expect(document.activeElement).toBe(menuItems()[0]);
  });

  it("walks the live rows only, wrapping past the locked one (Menu:226-257)", async () => {
    const view = open();
    choose(view, ITEMS, "flagged");
    openMenu(view);
    await frame();
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) throw new Error("nothing is focused");
    fireEvent.keyDown(active, { key: "End" });
    expect(document.activeElement).toBe(menuItems()[2]);
    fireEvent.keyDown(menuItems()[2], { key: "Home" });
    // Home is the first *enabled* row, which is the second row of the list.
    expect(document.activeElement).toBe(menuItems()[1]);
    // Up from the first live row wraps to the last live row, never to the locked one.
    fireEvent.keyDown(menuItems()[1], { key: "ArrowUp" });
    expect(document.activeElement).toBe(menuItems()[2]);
  });

  it("activates a row by clicking it, and closes the menu (:97-100)", () => {
    const view = open();
    flip(view, PICK);
    openMenu(view);
    fireEvent.click(menuItems()[1]);
    expect(report(view, "pick")).toContain("Deploy canary");
    expect(report(view, "pick")).toContain("canary");
    expect(isClosed()).toBe(true);
    expect(theCaret(view).getAttribute("aria-expanded")).toBe("false");
  });

  it("leaves a locked row inert (Menu:497)", () => {
    const view = open();
    flip(view, PICK);
    choose(view, ITEMS, "flagged");
    openMenu(view);
    fireEvent.click(menuItems()[0]);
    expect(report(view, "pick")).toBe("");
    expect(isClosed()).toBe(false);
  });

  it("keeps a row's activation to the browser's own keys (Menu:491-498)", () => {
    const view = open();
    openMenu(view);
    const row = menuItems()[0];
    expect(row.tagName).toBe("BUTTON");
    expect(row.getAttribute("type")).toBe("button");
    // No bespoke onKeyDown: Enter and Space work because this is a button.
    expect(row.hasAttribute("tabindex")).toBe(true);
  });

  it("fires the primary action without ever opening the menu (:104-107)", () => {
    const view = open();
    flip(view, PRIMARY);
    fireEvent.click(thePrimary(view));
    expect(report(view, "click")).toContain("the primary action fired");
    expect(isClosed()).toBe(true);
  });

  it("never lets the caret reach the primary action (:109-113)", () => {
    const view = open();
    flip(view, PRIMARY);
    openMenu(view);
    expect(report(view, "click")).toBe("");
    expect(isClosed()).toBe(false);
  });

  it("closes on Escape and hands focus back to the caret (Menu:159-164,:207-219)", async () => {
    const view = open();
    openMenu(view);
    await frame();
    expect(document.activeElement).toBe(menuItems()[0]);
    fireEvent.keyDown(menuItems()[0], { key: "Escape" });
    expect(isClosed()).toBe(true);
    expect(document.activeElement).toBe(theCaret(view));
  });

  it("closes on Tab instead of trapping focus there (Menu:258-263)", async () => {
    const view = open();
    openMenu(view);
    await frame();
    fireEvent.keyDown(menuItems()[0], { key: "Tab" });
    expect(isClosed()).toBe(true);
    expect(document.activeElement).toBe(theCaret(view));
  });

  it("closes on a press outside without pulling focus back (Menu:148-157,:207-219)", async () => {
    const view = open();
    openMenu(view);
    await frame();
    expect(document.activeElement).toBe(menuItems()[0]);
    // A control the reader deliberately reaches for, outside the menu.
    const elsewhere = document.createElement("button");
    document.body.appendChild(elsewhere);
    try {
      elsewhere.focus();
      fireEvent.pointerDown(elsewhere);
      expect(isClosed()).toBe(true);
      // `closedByOutsideRef` is what keeps the restore effect quiet here.
      expect(document.activeElement).toBe(elsewhere);
    } finally {
      elsewhere.remove();
    }
  });

  it("keeps its two reports out of the DOM until something happens", () => {
    const view = open();
    expect(stage(view).querySelector('[data-report="click"]')).toBeNull();
    expect(stage(view).querySelector('[data-report="pick"]')).toBeNull();
  });

  it("hides the caret outright when the menu has nothing to show (:117,:205)", () => {
    const view = open();
    choose(view, ITEMS, "empty");
    expect(wrapper(view).querySelectorAll("button")).toHaveLength(1);
    expect(wrapper(view).hasAttribute("data-dropdown-caret")).toBe(false);
    expect(notes(view)).toContain("this is a plain Button");
  });

  it("keeps a disabled caret instead when told not to hide it (:161-166)", () => {
    const view = open();
    choose(view, ITEMS, "empty");
    flip(view, HIDE_EMPTY);
    const caret = theCaret(view);
    expect(wrapper(view).querySelectorAll("button")).toHaveLength(2);
    expect(caret.disabled).toBe(true);
    expect(caret.getAttribute("aria-expanded")).toBe("false");
    // Nothing to open, so the knob that would open it is gone too.
    expect(hasField(view, MENU_WIDTH)).toBe(false);
    expect(hasField(view, PICK)).toBe(false);
  });

  it("brings the caret-only knobs out again with items (:117)", () => {
    const view = open();
    choose(view, ITEMS, "empty");
    expect(hasField(view, GLYPH)).toBe(false);
    expect(hasField(view, CARET_LABEL)).toBe(false);
    expect(hasField(view, SPLIT)).toBe(false);
    choose(view, ITEMS, "three");
    expect(hasField(view, GLYPH)).toBe(true);
    expect(hasField(view, CARET_LABEL)).toBe(true);
    expect(hasField(view, SPLIT)).toBe(true);
  });

  it("disables the primary button for loading but leaves the caret alone (:166)", () => {
    const view = open();
    flip(view, LOADING);
    const primary = thePrimary(view);
    expect(primary.disabled).toBe(true);
    expect(primary.getAttribute("aria-busy")).toBe("true");
    expect(theCaret(view).disabled).toBe(false);
    expect(notes(view)).toContain("the caret reads only the disabled prop");
  });

  it("takes out both halves for disabled (:166,:181)", () => {
    const view = open();
    flip(view, DISABLED);
    expect(thePrimary(view).disabled).toBe(true);
    expect(theCaret(view).disabled).toBe(true);
  });

  it("puts the width on the wrapper and the ellipsis on the label (:123,:179,:190,:200)", () => {
    const view = open();
    choose(view, WIDTH, "100%");
    const box = wrapper(view);
    expect(box.style.width).toBe("100%");
    expect(thePrimary(view).className).toContain("min-w-0");
    const label = within(thePrimary(view)).getByText("Deploy");
    expect(label.tagName).toBe("SPAN");
    expect(label.className).toContain("truncate");
    expect(notes(view)).toContain("inline style sits on the wrapper");
  });

  it("leaves the wrapper styleless while nothing is sized (:198-202)", () => {
    const view = open();
    const box = wrapper(view);
    expect(box.getAttribute("style")).toBe(null);
    expect(within(thePrimary(view)).getByText("Deploy").className).not.toContain("truncate");
  });

  it("caps the control with maxWidth alone (:50-54)", () => {
    const view = open();
    choose(view, MAX_WIDTH, "200 px");
    expect(wrapper(view).style.maxWidth).toBe("200px");
  });

  it("spreads the control with fullWidth on both halves (:93,:178)", () => {
    const view = open();
    flip(view, FULL_WIDTH);
    expect(wrapper(view).className).toContain("w-full");
    expect(thePrimary(view).className).toContain("flex-1");
    // The caret keeps its own minimum instead of stretching.
    expect(theCaret(view).className).toContain("min-w-[2.5rem]");
  });

  it("seams the two halves apart only while split is on (:161-162,:177)", () => {
    const view = open();
    expect(thePrimary(view).className).toContain("rounded-r-none");
    expect(theCaret(view).className).toContain("rounded-l-none");
    flip(view, SPLIT);
    expect(thePrimary(view).className).not.toContain("rounded-r-none");
    // The caret keeps its left seam but loses the fixed minimum width.
    expect(theCaret(view).className).toContain("rounded-l-none");
    expect(theCaret(view).className).not.toContain("min-w-[2.5rem]");
  });

  it("scales the caret with the shared size rung (:131-145)", () => {
    const view = open();
    expect(theCaret(view).className).toContain("min-w-[2.5rem]");
    choose(view, SIZE, "lg");
    expect(theCaret(view).className).toContain("min-w-[2.75rem]");
  });

  it("paints both halves from one tone (:69,:152,:174)", () => {
    const view = open();
    pickSwatch(view, "emerald");
    expect(thePrimary(view).className).toContain("emerald");
    expect(theCaret(view).className).toContain("emerald");
  });

  it("renders the caret's glyph as a looked-up icon, not markup (:158)", () => {
    const view = open();
    expect(theCaret(view).querySelector("svg")).not.toBeNull();
    choose(view, GLYPH, "Cog");
    expect(theCaret(view).querySelector("svg")).not.toBeNull();
    expect(notes(view)).toContain("Cog");
  });

  it("sizes the popup with a number on width (:38,:76,:212)", () => {
    const view = open();
    choose(view, MENU_WIDTH, "280 px");
    openMenu(view);
    expect(theMenu().style.width).toBe("280px");
    expect(theMenu().style.minWidth).toBe("");
  });

  it("sizes the popup from the trigger on min-width instead (:38,:76)", () => {
    const view = open();
    choose(view, MENU_WIDTH, "Match the trigger");
    openMenu(view);
    // `trigger` answers with min-width (Menu:381-383); in jsdom nothing is laid
    // out, so the measured trigger is 0 — the property, not the number, is the claim.
    expect(theMenu().style.width).toBe("");
    expect(theMenu().style.minWidth).toBe("0px");
  });

  it("agrees with the source it prints, and comes back to life afterwards", () => {
    const view = open();
    choose(view, VARIANT, "soft");
    typeInto(view, LABEL, "Publish");
    flip(view, PICK);
    const code = showCode(view);
    expect(code).toContain("options={MENU_OPTIONS}");
    expect(code).toContain('variant="soft"');
    expect(code).toContain('label="Publish"');
    expect(code).toContain("onOptionSelect=");
    showPreview(view);
    expect(within(thePrimary(view)).getByText("Publish")).not.toBeNull();
    openMenu(view);
    expect(menuItems()).toHaveLength(3);
  });

  it("treats the backdrop toggle as workbench chrome, not a prop", () => {
    const view = open();
    const code = showCode(view);
    expect(code).not.toContain("background");
    showPreview(view);
    expect(wrapper(view).querySelectorAll("button")).toHaveLength(2);
  });

  it("lists no key binding the component does not have", () => {
    const real = new Set([
      "Tab",
      "Enter",
      "Space",
      "ArrowDown",
      "ArrowUp",
      "Home",
      "End",
      "Escape",
    ]);
    const spoken = KEYBOARD.flatMap((binding) => binding.keys);
    for (const key of spoken) {
      expect(real, `binding for ${key}`).toContain(key);
    }
    expect(new Set(KEYBOARD.map((binding) => binding.keys.join("+"))).size).toBe(
      KEYBOARD.length,
    );
  });

  it("renders the page, its keyboard table and its prop table", () => {
    const view = render(<DropdownButtonPage />);
    const keys = tableWithHeader(view, "Key");
    expect(keys.querySelectorAll("tbody tr")).toHaveLength(KEYBOARD.length);
    const props = tableWithHeader(view, "Prop");
    const rows = Array.from(props.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(DROPDOWN_BUTTON_PROPS.length);
    const printed = rows.map((row) => (row.textContent ?? "").replace(/\s+/g, " "));
    for (const prop of DROPDOWN_BUTTON_PROPS) {
      expect(
        printed.some((row) => row.includes(prop.name.replace(/\s+/g, " "))),
        prop.name,
      ).toBe(true);
    }
  });
});
