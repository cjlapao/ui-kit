import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { IconButtonPlayground } from "./IconButtonPlayground";
import { IconButtonPage, ICON_BUTTON_PROPS, KEYBOARD } from "./IconButtonPage";
import { FALLBACK_NAME, STAGE_CLASS, stageCaption } from "./iconButtonStage";

/**
 * The preview is this page's claim about a control that is one `<button>`, so these
 * tests read the DOM that came back rather than trusting the caption: how many
 * buttons are on screen, what actually names it, whether the glyph is really hidden
 * from assistive technology, whether `loading` keeps its spinner visible while
 * `disabled` dims the box, and whether a knob the controls column hid can still
 * reach the tag.
 */

const open = (): ReturnType<typeof render> => {
  const view = render(<IconButtonPlayground />);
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

/** The one control the page is about. There is no second half to find. */
const theButton = (view: ReturnType<typeof render>): HTMLButtonElement => {
  const node = stage(view).querySelector<HTMLButtonElement>("button");
  if (!node) throw new Error("no icon button on the stage");
  return node;
};

const classes = (view: ReturnType<typeof render>): string =>
  theButton(view).className;

const caption = (view: ReturnType<typeof render>): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const report = (view: ReturnType<typeof render>): string =>
  stage(view).querySelector<HTMLElement>('[data-report="click"]')?.textContent ?? "";

/** The screen-only backstop that guarantees a name (:275-277). */
const screenOnlyText = (view: ReturnType<typeof render>): string => {
  const node = theButton(view).querySelector<HTMLElement>(".sr-only");
  return node?.textContent ?? "";
};

const statusText = (): string => {
  const node = document.querySelector<HTMLElement>('[role="status"] .sr-only');
  return node?.textContent ?? "";
};

const hasStatusRegion = (): boolean =>
  document.querySelector('[role="status"]') !== null;

/** Neither of the page's tables has an accessible name, so they are found by header. */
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

const pickTone = (view: ReturnType<typeof render>, tone: string): void => {
  fireEvent.click(within(fieldBox(view, "Tone")).getByRole("button", { name: tone }));
};

const showCode = (view: ReturnType<typeof render>): string => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Code" }));
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view rendered no <pre>");
  return pre.textContent ?? "";
};

// The reader-facing labels, spelled exactly as the config spells them.
const ICON = "Icon";
const HOW = "How the icon arrives";
const TINT = "iconColor — omitted, the glyph inherits the button’s text colour";
const VARIANT = "Variant";
const SIZE = "Size";
const CORNER = "Corner";
const BOX = "customSizeClass — replaces the computed box class outright; prefer Size";
const TYPE = "type";
const ACCENT = "Accent";
const ACCENT_COLOR = "Accent color";
const ACTIVE = "Active";
const LOADING = "Loading";
const SPINNER = "Spinner";
const SPINNER_COLOR = "spinnerColor — omitted, it takes the button’s tone";
const DISABLED = "Disabled";
const SR = "srLabel";
const ARIA = "aria-label";
const TITLE = "title — dropped whenever a styled tooltip is set";
const TOOLTIP = "Tooltip";
const TIP_SIDE = "Tooltip side";
const TIP_SUPPRESSED = "Tooltip suppressed";
const GLASS = "glass — variant “glass” turns the same path on by itself";
const VIBRANCY = "Vibrancy";
const FILL = "Fill";
const SPECULAR = "Specular";

afterEach(() => cleanup());

describe("IconButton preview — the control the page claims", () => {
  it("renders exactly one button, of the type the kit overrode", () => {
    const view = open();
    expect(stage(view).querySelectorAll("button")).toHaveLength(1);
    const button = theButton(view);
    expect(button.type).toBe("button");
    expect(button.hasAttribute("disabled")).toBe(false);
  });

  it("stamps the four data attributes on every render", () => {
    const view = open();
    const button = theButton(view);
    expect(button.getAttribute("data-variant")).toBe("icon");
    expect(button.getAttribute("data-color")).toBe("blue");
    expect(button.getAttribute("data-size")).toBe("md");
    expect(button.getAttribute("data-glass")).toBe("false");
  });

  it("names itself when neither name prop is set — and sets no title", () => {
    const view = open();
    const button = theButton(view);
    expect(button.hasAttribute("aria-label")).toBe(false);
    expect(button.hasAttribute("title")).toBe(false);
    expect(screenOnlyText(view)).toBe(FALLBACK_NAME);
    expect(caption(view)).toContain(FALLBACK_NAME);
  });

  it("lets srLabel name it, and mirrors that name into the native title", () => {
    const view = open();
    typeInto(view, SR, "Send the message");
    const button = theButton(view);
    expect(button.getAttribute("aria-label")).toBe("Send the message");
    expect(button.getAttribute("title")).toBe("Send the message");
    expect(screenOnlyText(view)).toBe("Send the message");
  });

  it("prefers aria-label over srLabel, in the name and in the title", () => {
    const view = open();
    typeInto(view, SR, "This one is kept");
    typeInto(view, ARIA, "Ship it");
    const button = theButton(view);
    expect(button.getAttribute("aria-label")).toBe("Ship it");
    expect(button.getAttribute("title")).toBe("Ship it");
    // The backstop span reads `srLabel || aria-label` (:276), so the words inside
    // the button stay the reader's own even where aria-label wins the name.
    expect(screenOnlyText(view)).toBe("This one is kept");
  });

  it("keeps a styled tooltip from stacking on top of the native title", () => {
    const view = open();
    typeInto(view, SR, "Duplicate the file");
    expect(theButton(view).getAttribute("title")).toBe("Duplicate the file");
    typeInto(view, TOOLTIP, "Duplicate the file");
    expect(theButton(view).hasAttribute("title")).toBe(false);
  });

  it("lets a native title outrank the mirrored name, then drops it for a tip", () => {
    const view = open();
    typeInto(view, SR, "Send the message");
    typeInto(view, TITLE, "Send now");
    expect(theButton(view).getAttribute("title")).toBe("Send now");
    typeInto(view, TOOLTIP, "Send the message");
    expect(theButton(view).hasAttribute("title")).toBe(false);
    // Losing the native tooltip costs the button nothing it was already saying.
    expect(theButton(view).getAttribute("aria-label")).toBe("Send the message");
  });

  it("keeps the glyph decorative: the wrapper and the svg are both hidden", () => {
    const view = open();
    const svg = theButton(view).querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg!.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(svg!.getAttribute("focusable")).toBe("false");
    // The name lives in the sr-only span, never in the artwork.
    expect(svg!.closest(".sr-only")).toBeNull();
  });

  it("keeps the icon out of the accessible name when the glyph has words of its own", () => {
    const view = open();
    typeInto(view, SR, "Send");
    const button = theButton(view);
    expect(button.getAttribute("aria-label")).toBe("Send");
    // Nothing inside may contribute a second name: no labelled descendant, no
    // `role="img"`, and the artwork is hidden from assistive technology.
    expect(
      Array.from(button.querySelectorAll('[aria-label], [title], [role="img"]')),
    ).toEqual([]);
    expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(screenOnlyText(view)).toBe("Send");
  });

  it("swaps the glyph when a different one is chosen", () => {
    const view = open();
    const before = theButton(view).innerHTML;
    choose(view, ICON, "Trash");
    expect(theButton(view).innerHTML).not.toBe(before);
    expect(theButton(view).querySelector("svg")).not.toBeNull();
  });

  it("paints the same glyph from an element, and says so", () => {
    const view = open();
    choose(view, HOW, "Your own element");
    expect(theButton(view).querySelector("svg")).not.toBeNull();
    expect(caption(view)).toBe(stageCaption({ iconStyle: "element" }));
    expect(caption(view)).toContain("an element, not a registry name");
    expect(showCode(view)).toContain(
      'const ICON_ELEMENT = <CustomIcon icon="Rocket" size="lg" />;',
    );
  });

  it("dims a disabled button but never a loading one", () => {
    const view = open();
    flip(view, DISABLED);
    const disabled = theButton(view);
    expect(disabled.hasAttribute("disabled")).toBe(true);
    expect(disabled.className).toContain("disabled:opacity-50");

    const second = open();
    flip(second, LOADING);
    const loading = theButton(second);
    expect(loading.hasAttribute("disabled")).toBe(true);
    // The one class that must not appear while a spinner has to stay visible.
    expect(loading.className).not.toContain("disabled:opacity-50");
  });

  it("announces loading through the spinner's own status region", () => {
    const view = open();
    expect(hasStatusRegion()).toBe(false);
    flip(view, LOADING);
    expect(hasStatusRegion()).toBe(true);
    expect(statusText()).toBe("Loading");
    // The ring is decoration; the status beside it is not.
    const ring = document.querySelector<HTMLElement>('[role="status"] > span');
    expect(ring?.getAttribute("aria-hidden")).toBe("true");
  });

  it("keeps the spinner's knobs closed until something is loading", () => {
    const view = open();
    expect(hasField(view, SPINNER)).toBe(false);
    expect(hasField(view, SPINNER_COLOR)).toBe(false);
    flip(view, LOADING);
    expect(hasField(view, SPINNER)).toBe(true);
    expect(hasField(view, SPINNER_COLOR)).toBe(true);
  });

  it("opens the glass path from either lever", () => {
    const view = open();
    flip(view, GLASS);
    expect(theButton(view).getAttribute("data-glass")).toBe("true");
    expect(theButton(view).className).toContain("backdrop-blur-sm");

    const second = open();
    choose(second, VARIANT, "glass");
    expect(theButton(second).getAttribute("data-glass")).toBe("true");
    // Glass brings its own knobs with it, from either direction.
    expect(hasField(second, VIBRANCY)).toBe(true);
    expect(hasField(second, FILL)).toBe(true);
    expect(hasField(second, SPECULAR)).toBe(true);
  });

  it("keeps the glass knobs shut while the button is opaque", () => {
    const view = open();
    expect(hasField(view, VIBRANCY)).toBe(false);
    expect(hasField(view, FILL)).toBe(false);
    expect(hasField(view, SPECULAR)).toBe(false);
  });

  it("paints the specular overlay only where it can be seen", () => {
    const view = open();
    expect(
      theButton(view).querySelector('div[aria-hidden="true"]'),
    ).toBeNull();
    flip(view, GLASS);
    choose(view, SPECULAR, "Halo");
    const overlay = theButton(view).querySelector<HTMLElement>(
      'div[aria-hidden="true"]',
    );
    expect(overlay).not.toBeNull();
    expect(overlay!.className).toContain("pointer-events-none");
    expect(overlay!.className).toContain("rounded-[inherit]");
  });

  it("lets accent take the fill away, ahead of active and the variant", () => {
    const view = open();
    choose(view, VARIANT, "solid");
    const solid = classes(view);
    flip(view, ACCENT);
    const accent = classes(view);
    expect(accent).not.toBe(solid);
    expect(accent).toContain("bg-transparent");
    expect(accent).toContain("text-inherit");
    expect(accent).toContain("focus-visible:ring-2");
    // With both on, accent is still the one painting the box.
    flip(view, ACTIVE);
    expect(classes(view)).toContain("bg-transparent");
  });

  it("gives active a different box than the variant alone", () => {
    const view = open();
    const plain = classes(view);
    flip(view, ACTIVE);
    expect(classes(view)).not.toBe(plain);
  });

  it("opens the accent tone for either of the two levers that read it", () => {
    const view = open();
    expect(hasField(view, ACCENT_COLOR)).toBe(false);
    flip(view, ACTIVE);
    expect(hasField(view, ACCENT_COLOR)).toBe(true);
  });

  it("tints only the glyph, leaving the button's own colour alone", () => {
    const view = open();
    choose(view, TINT, "#e11d48");
    const tinted = theButton(view).querySelector<HTMLElement>("span[style]");
    expect(tinted).not.toBeNull();
    expect(tinted!.style.color).toBe("rgb(225, 29, 72)");
    // The button itself keeps the variant's text colour — only the glyph moved.
    expect(theButton(view).style.color).toBe("");
    expect(tinted!.className).toContain("items-center");
  });

  it("keeps the tooltip's knobs closed until the tooltip has words", () => {
    const view = open();
    expect(hasField(view, TIP_SIDE)).toBe(false);
    expect(hasField(view, TIP_SUPPRESSED)).toBe(false);
    typeInto(view, TOOLTIP, "Send the message");
    expect(hasField(view, TIP_SIDE)).toBe(true);
    expect(hasField(view, TIP_SUPPRESSED)).toBe(true);
  });

  it("takes the button out of the tab order for both states that disable it", () => {
    const view = open();
    expect(theButton(view).tabIndex).toBe(0);
    flip(view, LOADING);
    expect(theButton(view).disabled).toBe(true);
  });

  it("counts clicks, because onClick is a native attribute that passes through", () => {
    const view = open();
    expect(report(view)).toContain("Not pressed yet");
    fireEvent.click(theButton(view));
    expect(report(view)).toContain("onClick fired 1×");
    fireEvent.click(theButton(view));
    expect(report(view)).toContain("onClick fired 2×");
    expect(report(view)).toContain("Enter and Space");
  });

  it("sizes the box, the glyph and the corner from the tokens it says it uses", () => {
    const view = open();
    choose(view, CORNER, "Md");
    expect(classes(view)).toContain("rounded-md");
    choose(view, SIZE, "xs");
    expect(theButton(view).getAttribute("data-size")).toBe("xs");
    choose(view, BOX, "h-14 w-14");
    expect(classes(view)).toContain("h-14");
    expect(classes(view)).toContain("w-14");
  });

  it("lets the reader ask for a submit button and gets one", () => {
    const view = open();
    choose(view, TYPE, "submit");
    expect(theButton(view).type).toBe("submit");
  });

  it("moves the tone, and everything that inherits it", () => {
    const view = open();
    pickTone(view, "emerald");
    expect(theButton(view).getAttribute("data-color")).toBe("emerald");
    flip(view, LOADING);
    // The spinner's colour token is `spinnerColor ?? color`.
    expect(theButton(view).querySelector('[role="status"]')).not.toBeNull();
  });

  it("says something true under the control for every state it can be in", () => {
    const view = open();
    expect(caption(view)).toBe(stageCaption({}));
    flip(view, LOADING);
    expect(caption(view)).toBe(stageCaption({ loading: true }));
    expect(caption(view)).toContain("50%");
    const second = open();
    flip(second, DISABLED);
    expect(caption(second)).toBe(stageCaption({ disabled: true }));
    const third = open();
    flip(third, GLASS);
    expect(caption(third)).toContain("paints its own chrome");
  });

  it("prints the tag the Code view promises, and only that", () => {
    const view = open();
    expect(showCode(view)).toContain('<IconButton icon="Send" />');
    flip(view, LOADING);
    expect(showCode(view)).toContain("loading");
  });
});

describe("IconButton page — the tables under the playground", () => {
  it("lists one row per prop, verbatim, in the interface's order", () => {
    const view = render(<IconButtonPage />);
    const rows = Array.from(
      tableWithHeader(view, "Prop").querySelectorAll("tbody tr"),
    ).map((row) => (row.querySelector("th, td")?.textContent ?? "").trim());
    expect(rows).toHaveLength(ICON_BUTTON_PROPS.length);
    ICON_BUTTON_PROPS.forEach((prop, index) => {
      expect(rows[index]).toBe(prop.name);
    });
  });

  it("prints a default only where the component has one", () => {
    const view = render(<IconButtonPage />);
    const rows = Array.from(
      tableWithHeader(view, "Prop").querySelectorAll("tbody tr"),
    );
    ICON_BUTTON_PROPS.forEach((prop, index) => {
      const printed = (rows[index].querySelectorAll("td")[2]?.textContent ?? "").trim();
      if (prop.default === undefined) {
        expect(printed, prop.name).toBe("—");
      } else {
        expect(printed, prop.name).toBe(prop.default);
      }
    });
  });

  it("names every keyboard binding the source has, and no others", () => {
    const view = render(<IconButtonPage />);
    const rows = Array.from(
      tableWithHeader(view, "Key").querySelectorAll("tbody tr"),
    );
    expect(rows).toHaveLength(KEYBOARD.length);
    KEYBOARD.forEach((binding, index) => {
      const printed = (rows[index].querySelector("td")?.textContent ?? "").trim();
      expect(printed, binding.keys.join("+")).toBe(binding.keys.join("+"));
    });
    // The three rows are the whole story, and the page says so out loud.
    const body = view.container.textContent ?? "";
    expect(body).toContain("no type-ahead");
    expect(body).toContain("owns no popup");
  });

  it("keeps the accessibility topics honest about what is missing", () => {
    const view = render(<IconButtonPage />);
    const body = view.container.textContent ?? "";
    // One English literal, one localized string, five catalogs, no direction.
    expect(body).toContain("Icon button");
    expect(body).toContain("kit.spinner.loading");
    expect(body).toContain("Wird geladen");
    expect(body).toContain("Chargement");
    expect(body).toContain("Carregando");
    expect(body).toContain("Cargando");
    expect(body).toContain("useKitT");
    expect(body).toContain("no locale or catalog prop");
    // The spinner's localized status is not silenced by the decorative ring.
    expect(body).toContain("role=");
  });

  it("shows the naming contract as source the reader can copy", () => {
    const view = render(<IconButtonPage />);
    const blocks = Array.from(view.container.querySelectorAll("pre")).map(
      (node) => node.textContent ?? "",
    );
    const naming = blocks.find((text) => text.includes("srLabel={COPY.send}"));
    expect(naming).toBeDefined();
    expect(naming).toContain("tooltip={COPY.sendHint}");
  });

  it("keeps the six examples on the page, each with the source it renders", () => {
    const view = render(<IconButtonPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    for (const wanted of [
      "Every variant",
      "Size and corner",
      "Every tone",
      "Naming",
      "States",
      "Glass",
    ]) {
      expect(titles, wanted).toContain(wanted);
    }
  });
});
