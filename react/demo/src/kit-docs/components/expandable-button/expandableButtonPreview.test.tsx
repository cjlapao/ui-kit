import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { ExpandableButtonPlayground } from "./ExpandableButtonPlayground";
import { ExpandableButtonPage, EXPANDABLE_BUTTON_PROPS, KEYBOARD } from "./ExpandableButtonPage";
import Naming from "./examples/Naming";
import { FALLBACK_NAME, STAGE_CLASS } from "./expandableButtonStage";

/**
 * The preview is this page's claim: one `<button>` whose label springs out, named
 * by one of three sources, opened by one of five triggers. So these tests read the
 * DOM the component produced — its `data-*` plumbing, its `aria-*`, its inline
 * custom properties — rather than trusting what the caption says about it. Where a
 * claim depends on the browser (the pointer modes reveal on `:focus-visible`, which
 * jsdom cannot report), the test pins the jsdom-visible half of it and says so.
 */

const open = (): ReturnType<typeof render> => {
  const view = render(<ExpandableButtonPlayground />);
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

/** The one control the page is about. */
const theButton = (view: ReturnType<typeof render>): HTMLButtonElement => {
  const node = stage(view).querySelector<HTMLButtonElement>("button");
  if (!node) throw new Error("no expandable button on the stage");
  return node;
};

const attr = (view: ReturnType<typeof render>, name: string): string | null =>
  theButton(view).getAttribute(name);

const caption = (view: ReturnType<typeof render>): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent?.trim() ?? "";

const readout = (view: ReturnType<typeof render>, which: string): string =>
  stage(view).querySelector<HTMLElement>(`[data-report="${which}"]`)?.textContent?.trim() ?? "";

const srOnly = (view: ReturnType<typeof render>): string =>
  theButton(view).querySelector<HTMLElement>(".sr-only")?.textContent ?? "";

const glyph = (view: ReturnType<typeof render>): HTMLElement => {
  const node = theButton(view).querySelector<HTMLElement>(".eb-icon");
  if (!node) throw new Error("no glyph slot on the button");
  return node;
};

const labelTrack = (view: ReturnType<typeof render>): HTMLElement => {
  const node = theButton(view).querySelector<HTMLElement>(".eb-label-track");
  if (!node) throw new Error("no label track on the button");
  return node;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: ReturnType<typeof render>, label: string): HTMLElement[] =>
  Array.from(view.container.querySelectorAll("span, div"))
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

const showCode = (view: ReturnType<typeof render>): string => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Code" }));
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view rendered no <pre>");
  return pre.textContent ?? "";
};

// The reader-facing labels, spelled exactly as the config spells them.
const REVEAL = "Reveal — what brings the label out";
const COLLAPSE =
  "collapseDelay (ms) — how long the pointer may wander before the label lets go";
const EXPANDED = "expanded — a caller-set value owns the control outright";
const DEFAULT_EXPANDED = "defaultExpanded — where the uncontrolled click mode starts";
const HOW = "How the icon arrives";
const LABEL_TEXT =
  "label — the text that slides out, and the last resort for the accessible name";
const SIDE = "Label side";
const ICON_COLOR =
  "iconColor — omitted, the glyph inherits the button’s text colour";
const SPRING_DURATION = "springDuration — overrides the preset's own duration";
const FADE = "fadeDuration — the label's own opacity ramp, which does not overshoot";
const GAP = "labelGap — the gap the label opens into, as a CSS length";
const SLIDE = "labelSlide — how far back the label starts its run-up";
const ELEVATE = "elevate — a resting shadow that deepens on the same open switch";
const SQUISH = "squish — the press feedback that takes the button to 94%";
const MOTION = "Glyph motion — what the icon does while the label leaves";
const VARIANT = "Variant";
const SIZE = "Size";
const CORNER = "Corner";
const BOX =
  "customSizeClass — replaces the computed padding class outright; prefer Size";
const TYPE = "type — the native attribute the kit overrides";
const ACCENT = "accent — takes the fill away and puts a focus ring in its place";
const LOADING =
  "loading — a spinner in place of the glyph, and the real disabled attribute";
const SPINNER = "Spinner";
const SPINNER_COLOR = "spinnerColor — omitted, it follows the tone";
const DISABLED = "disabled — the attribute, not a look";
const SR_LABEL = "srLabel — the name that survives the label being clipped away";
const ARIA_LABEL = "aria-label — wins the name over srLabel and over the label text";
const TITLE = "title — dropped whenever a styled tooltip is set";
const TOOLTIP = "tooltip — a styled tip, which is why the native title steps aside";
const GLASS = "glass — the “glass” variant turns the same path on by itself";
const VIBRANCY = "Vibrancy";
const FILL = "Fill";
const SPECULAR = "Specular";
const RAIL = "Sidebar rail — stage only; this is the habitat the control is built for";
const BACKDROP = "Coloured backdrop — stage only; glass and specular need something to blur";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Expandable Button preview — the control on the stage", () => {
  it("renders one real button, of the type the kit defaults to", () => {
    const view = open();
    expect(stage(view).querySelectorAll("button")).toHaveLength(1);
    expect(theButton(view).tagName).toBe("BUTTON");
    expect(attr(view, "type")).toBe("button");
  });

  it("is one tab stop, with nothing focusable hiding in it", () => {
    const view = open();
    const focusable = theButton(view).querySelectorAll(
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    expect(focusable).toHaveLength(0);
  });

  it("hides the glyph, the hit box and the label from assistive technology", () => {
    const view = open();
    expect(glyph(view).getAttribute("aria-hidden")).toBe("true");
    expect(labelTrack(view).getAttribute("aria-hidden")).toBe("true");
    // The pointer modes hang a rectangular hit box off the button (:584).
    expect(
      theButton(view).querySelector('.eb-hitbox[aria-hidden="true"]'),
    ).not.toBeNull();
  });

  it("names itself with the label text, in the attribute and on screen", () => {
    const view = open();
    expect(attr(view, "aria-label")).toBe("New message");
    expect(srOnly(view)).toBe("New message");
  });

  it("lets srLabel take the name away from the label text", () => {
    const view = open();
    typeInto(view, SR_LABEL, "Compose a new message");
    expect(attr(view, "aria-label")).toBe("Compose a new message");
    expect(srOnly(view)).toBe("Compose a new message");
  });

  it("lets aria-label outrank both", () => {
    const view = open();
    typeInto(view, SR_LABEL, "ignored");
    typeInto(view, ARIA_LABEL, "Ship it");
    expect(attr(view, "aria-label")).toBe("Ship it");
    expect(srOnly(view)).toBe("Ship it");
  });

  it("falls back to the example's own label when the text box is emptied", () => {
    const view = open();
    typeInto(view, LABEL_TEXT, "Ship it");
    expect(attr(view, "aria-label")).toBe("Ship it");
    expect(srOnly(view)).toBe("Ship it");
    typeInto(view, LABEL_TEXT, "");
    // The stage keeps a label on the control — an expandable button with nothing
    // to say is not a state a reader should ever see on this page.
    expect(attr(view, "aria-label")).toBe("New message");
    expect(theButton(view).textContent).toContain("New message");
  });

  it("hands the glyph over to the reader's own element, snippet included", () => {
    const view = open();
    const before = glyph(view).innerHTML;
    choose(view, HOW, "Your own element");
    expect(glyph(view).innerHTML).not.toBe(before);
    const code = showCode(view);
    expect(code).toContain("const ICON_ELEMENT = <CustomIcon icon=\"Rocket\" size=\"lg\" />;");
    expect(code).toContain("icon={ICON_ELEMENT}");
    expect(code).not.toContain('icon="Send"');
    expect(code).toContain("CustomIcon");
  });

  it("passes the native type through, the kit's default aside", () => {
    const view = open();
    expect(attr(view, "type")).toBe("button");
    choose(view, TYPE, "submit");
    expect(attr(view, "type")).toBe("submit");
  });

  it("gives the native title the same name, until a styled tooltip arrives", () => {
    const view = open();
    expect(attr(view, "title")).toBe("New message");
    typeInto(view, TOOLTIP, "Sends the draft");
    expect(attr(view, "title")).toBeNull();
    expect(attr(view, "aria-label")).toBe("New message");
  });

  it("passes a caller's own title through while no tooltip is set", () => {
    const view = open();
    typeInto(view, TITLE, "My own tip");
    expect(attr(view, "title")).toBe("My own tip");
    typeInto(view, TOOLTIP, "A styled one");
    expect(attr(view, "title")).toBeNull();
  });
});

describe("Expandable Button preview — how the label is revealed", () => {
  it("keeps the open state in CSS while the pointer does the work", () => {
    const view = open();
    expect(attr(view, "data-expand-hover")).toBe("true");
    expect(attr(view, "data-expand-focus")).toBe("false");
    expect(attr(view, "data-expanded")).toBe("false");
    // Not the component's state to announce, so no aria-expanded (:533).
    expect(theButton(view).hasAttribute("aria-expanded")).toBe(false);
  });

  it("opens on hover, and holds the label for the grace period after the pointer leaves", () => {
    const view = open();
    fireEvent.mouseEnter(theButton(view));
    expect(attr(view, "data-hovered")).toBe("true");
    expect(readout(view, "expand")).toBe("onExpandedChange reported true");

    fireEvent.mouseLeave(theButton(view));
    expect(attr(view, "data-hovered")).toBe("true"); // still in the grace period

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(attr(view, "data-hovered")).toBe("false");
    expect(readout(view, "expand")).toBe("onExpandedChange reported false");
  });

  it("lets a shorter collapseDelay release the label sooner", () => {
    const view = open();
    typeInto(view, COLLAPSE, "0");
    fireEvent.mouseEnter(theButton(view));
    expect(attr(view, "data-hovered")).toBe("true");
    fireEvent.mouseLeave(theButton(view));
    expect(attr(view, "data-hovered")).toBe("false");
  });

  it("refuses the pointer's answer while the button is disabled", () => {
    const view = open();
    flip(view, DISABLED);
    fireEvent.mouseEnter(theButton(view));
    expect(attr(view, "data-hovered")).toBe("false");
    expect(readout(view, "expand")).not.toContain("true");
  });

  it("answers plain focus in the focus mode, and only keyboard-looking focus in the pointer modes", () => {
    const view = open();
    // jsdom never reports :focus-visible and never matches (hover: none), so in
    // the pointer modes a focus event is not a keyboard arrival (:563-565)…
    fireEvent.focus(theButton(view));
    expect(readout(view, "expand")).not.toContain("true");

    choose(view, REVEAL, "focus");
    expect(attr(view, "data-expand-focus")).toBe("true");
    expect(attr(view, "data-expand-hover")).toBe("false");
    fireEvent.focus(theButton(view));
    expect(readout(view, "expand")).toBe("onExpandedChange reported true");
    fireEvent.blur(theButton(view));
    expect(readout(view, "expand")).toBe("onExpandedChange reported false");
  });

  it("owns the open state outright in click mode, attribute and all", () => {
    const view = open();
    choose(view, REVEAL, "click");
    expect(attr(view, "data-expand-hover")).toBe("false");
    expect(attr(view, "data-expand-focus")).toBe("false");
    expect(attr(view, "data-expanded")).toBe("false");
    expect(attr(view, "aria-expanded")).toBe("false");

    fireEvent.click(theButton(view));
    expect(attr(view, "aria-expanded")).toBe("true");
    expect(attr(view, "data-expanded")).toBe("true");
    expect(readout(view, "expand")).toBe("onExpandedChange reported true");
    expect(readout(view, "click")).toContain("onClick fired 1×");
    expect(readout(view, "click")).toContain("each press flips the label");

    fireEvent.click(theButton(view));
    expect(attr(view, "aria-expanded")).toBe("false");
    expect(readout(view, "expand")).toBe("onExpandedChange reported false");
  });

  it("takes a press without budging the label under any other trigger", () => {
    const view = open();
    fireEvent.click(theButton(view));
    expect(attr(view, "data-expanded")).toBe("false");
    expect(theButton(view).hasAttribute("aria-expanded")).toBe(false);
    expect(readout(view, "click")).toContain("the label stays wherever its trigger put it");
    expect(readout(view, "expand")).toContain("has not fired");
  });

  it("seeds an uncontrolled click mode from defaultExpanded by remounting", () => {
    const view = open();
    choose(view, REVEAL, "click");
    flip(view, DEFAULT_EXPANDED);
    expect(attr(view, "aria-expanded")).toBe("true");
    expect(attr(view, "data-expanded")).toBe("true");
    // Seeded, not announced: nothing has toggled yet.
    expect(readout(view, "expand")).toContain("has not fired");
  });

  it("holds it open from the first paint in always mode, without any pointer plumbing", () => {
    const view = open();
    choose(view, REVEAL, "always");
    expect(attr(view, "data-expanded")).toBe("true");
    expect(attr(view, "aria-expanded")).toBe("true");
    expect(attr(view, "data-expand-hover")).toBe("false");
    expect(readout(view, "expand")).toContain("has not fired");
  });

  it("hands the state to a caller when expanded is set, and stops toggling", () => {
    const view = open();
    choose(view, REVEAL, "click");
    choose(view, EXPANDED, "true — held open");
    expect(attr(view, "aria-expanded")).toBe("true");
    expect(attr(view, "data-expand-hover")).toBe("false");
    // A caller-owned control asks, it does not take: the attribute stays where
    // the caller put it, and `onExpandedChange` is handed the value to move to.
    fireEvent.click(theButton(view));
    expect(attr(view, "aria-expanded")).toBe("true");
    expect(readout(view, "expand")).toBe("onExpandedChange reported false");
  });

  it("keeps the keys out of it — no binding changes the open state", () => {
    const view = open();
    choose(view, REVEAL, "click");
    for (const key of ["ArrowDown", "ArrowLeft", "Escape", "Home", "End"] as const) {
      fireEvent.keyDown(theButton(view), { key });
      fireEvent.keyUp(theButton(view), { key });
    }
    expect(attr(view, "aria-expanded")).toBe("false");
    expect(attr(view, "data-expanded")).toBe("false");
    expect(readout(view, "expand")).toContain("has not fired");
  });
});

describe("Expandable Button preview — loading, disabled, and their look", () => {
  it("replaces the glyph with a spinner and takes the button out of service", () => {
    const view = open();
    flip(view, LOADING);
    expect(theButton(view).disabled).toBe(true);
    expect(glyph(view).querySelector('[role="status"]')).not.toBeNull();
    expect(glyph(view).querySelector("svg")).toBeNull();
    // The status region sits inside the aria-hidden slot, so it is not announced.
    expect(glyph(view).getAttribute("aria-hidden")).toBe("true");
    expect(attr(view, "data-icon-motion")).toBe("none");
    // …and keeps the dim that would otherwise say "unavailable" off the tag (:394).
    expect(theButton(view).className).not.toContain("disabled:opacity-50");
  });

  it("dims a disabled button instead, and leaves the glyph's motion alone", () => {
    const view = open();
    flip(view, DISABLED);
    expect(theButton(view).disabled).toBe(true);
    expect(theButton(view).className).toContain("disabled:opacity-50");
    expect(attr(view, "data-icon-motion")).toBe("pop-tilt");
    expect(glyph(view).querySelector("svg")).not.toBeNull();
  });

  it("hides the spinner's own knobs while the glyph is in place", () => {
    const view = open();
    expect(hasField(view, SPINNER)).toBe(false);
    expect(hasField(view, SPINNER_COLOR)).toBe(false);
    flip(view, LOADING);
    expect(hasField(view, SPINNER)).toBe(true);
    expect(hasField(view, SPINNER_COLOR)).toBe(true);
  });
});

describe("Expandable Button preview — shape, tone and the label's physics", () => {
  it("reports its own shape in data attributes and classes", () => {
    const view = open();
    expect(attr(view, "data-variant")).toBe("icon");
    expect(attr(view, "data-size")).toBe("md");
    expect(theButton(view).className).toContain("rounded-full");

    choose(view, VARIANT, "soft");
    choose(view, SIZE, "lg");
    choose(view, CORNER, "lg");
    expect(attr(view, "data-variant")).toBe("soft");
    expect(attr(view, "data-size")).toBe("lg");
    expect(theButton(view).className).toContain("rounded-lg");
    expect(theButton(view).className).not.toContain("rounded-full");
  });

  it("lets customSizeClass replace the computed box class outright", () => {
    const view = open();
    const before = theButton(view).className;
    choose(view, BOX, "h-14 w-14");
    expect(theButton(view).className).toContain("h-14");
    expect(theButton(view).className).not.toBe(before);
    choose(view, BOX, "(none)");
    expect(theButton(view).className).toBe(before);
  });

  it("tints only the glyph when iconColor is set", () => {
    const view = open();
    expect(glyph(view).querySelector("span[style]")).toBeNull();
    choose(view, ICON_COLOR, "#e11d48");
    const tint = glyph(view).querySelector<HTMLElement>("span[style]");
    expect(tint).not.toBeNull();
    expect(tint?.style.color).toBe("rgb(225, 29, 72)");
    expect(theButton(view).style.color).toBe("");
  });

  it("writes the label's physics into inline custom properties", () => {
    const view = open();
    expect(theButton(view).style.getPropertyValue("--eb-spring-duration")).toBe("600ms");
    choose(view, SPRING_DURATION, "320");
    expect(theButton(view).style.getPropertyValue("--eb-spring-duration")).toBe("320ms");
    choose(view, FADE, "600");
    expect(theButton(view).style.getPropertyValue("--eb-fade-duration")).toBe("600ms");
    choose(view, GAP, "1em");
    expect(theButton(view).style.getPropertyValue("--eb-label-gap")).toBe("1em");
    choose(view, SLIDE, "2rem");
    expect(theButton(view).style.getPropertyValue("--eb-label-slide")).toBe("2rem");
  });

  it("switches the decorative effects on their own data attributes", () => {
    const view = open();
    expect(attr(view, "data-elevate")).toBe("false");
    expect(attr(view, "data-squish")).toBe("true");
    flip(view, ELEVATE);
    expect(attr(view, "data-elevate")).toBe("true");
    flip(view, SQUISH);
    expect(attr(view, "data-squish")).toBe("false");
    choose(view, MOTION, "none");
    expect(attr(view, "data-icon-motion")).toBe("none");
  });

  it("names the side on the tag and lets the stylesheet do the turning", () => {
    const view = open();
    expect(attr(view, "data-label-placement")).toBe("after");
    const order = () =>
      Array.from(theButton(view).children).indexOf(labelTrack(view)) >
      Array.from(theButton(view).children).indexOf(glyph(view));
    expect(order()).toBe(true);

    // The markup never reshuffles: one `<button>`, glyph then track, whatever the
    // side. `row-reverse` on the flex row is what puts the label first
    // (styles.css:1252-1259), so the accessible order stays the visual one.
    choose(view, SIDE, "before");
    expect(attr(view, "data-label-placement")).toBe("before");
    expect(order()).toBe(true);
  });

  it("takes the fill away for an accent button", () => {
    const view = open();
    flip(view, ACCENT);
    expect(theButton(view).className).toContain("bg-transparent");
    expect(theButton(view).className).toContain("focus-visible:ring-2");
  });
});

describe("Expandable Button preview — glass and the specular overlay", () => {
  it("leaves the frost off an ordinary button", () => {
    const view = open();
    expect(attr(view, "data-glass")).toBe("false");
    expect(theButton(view).className).not.toContain("backdrop-blur-sm");
    expect(hasField(view, VIBRANCY)).toBe(false);
    expect(hasField(view, FILL)).toBe(false);
    expect(hasField(view, SPECULAR)).toBe(false);
  });

  it("paints the frost and its chrome once glass is on", () => {
    const view = open();
    flip(view, GLASS);
    expect(attr(view, "data-glass")).toBe("true");
    expect(theButton(view).className).toContain("backdrop-blur-sm");
    expect(hasField(view, VIBRANCY)).toBe(true);
  });

  it("turns the same path on from the glass variant alone", () => {
    const view = open();
    choose(view, VARIANT, "glass");
    expect(attr(view, "data-glass")).toBe("true");
    expect(theButton(view).className).toContain("backdrop-blur-sm");
  });

  it("puts the specular overlay only on glass, and only when asked", () => {
    const overlay = (v: ReturnType<typeof render>) =>
      theButton(v).querySelector('div[aria-hidden="true"].pointer-events-none');

    // No frost means no knob for it, and no overlay whatever the trigger.
    const opaque = open();
    choose(opaque, VARIANT, "soft");
    expect(hasField(opaque, SPECULAR)).toBe(false);
    expect(overlay(opaque)).toBeNull();

    const frosted = open();
    choose(frosted, VARIANT, "glass");
    expect(hasField(frosted, SPECULAR)).toBe(true);
    expect(overlay(frosted)).toBeNull();
    choose(frosted, SPECULAR, "Classic");
    expect(overlay(frosted)).not.toBeNull();
    // The overlay is decoration, not content.
    expect(overlay(frosted)?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("Expandable Button preview — what the stage adds and the snippet must not", () => {
  it("wraps the control in a rail that never reaches the tag", () => {
    const view = open();
    expect(stage(view).querySelector("[data-stage-rail]")).not.toBeNull();
    expect(theButton(view).parentElement?.hasAttribute("data-stage-rail")).toBe(true);
    flip(view, RAIL);
    expect(stage(view).querySelector("[data-stage-rail]")).toBeNull();
    expect(stage(view).querySelectorAll("button")).toHaveLength(1);
    expect(theButton(view).hasAttribute("rail")).toBe(false);
  });

  it("swaps the stage backdrop without touching the control", () => {
    const view = open();
    const plain = theButton(view).className;
    expect(plain).not.toContain("backdrop-blur");
    flip(view, BACKDROP);
    expect(theButton(view).className).toBe(plain);
    expect(
      stage(view).querySelector('[class*="bg-gradient-to-br"]'),
    ).not.toBeNull();
  });

  it("prints in the Code view what the preview is showing", () => {
    const view = open();
    choose(view, REVEAL, "click");
    choose(view, SIDE, "before");
    choose(view, MOTION, "none");
    const code = showCode(view);
    expect(code).toContain('<ExpandableButton');
    expect(code).toContain('expandOn="click"');
    expect(code).toContain('labelPlacement="before"');
    expect(code).toContain('iconMotion="none"');
    expect(code).not.toContain("rail");
    expect(code).not.toContain("backdrop");
  });

  it("says what the caption claims, in the DOM rather than in prose", () => {
    const view = open();
    expect(caption(view).length).toBeGreaterThan(0);
    choose(view, REVEAL, "click");
    expect(caption(view)).toMatch(/click/i);
    flip(view, LOADING);
    expect(caption(view)).toMatch(/spinner/i);
  });
});

describe("Expandable Button page — the two honest tables", () => {
  it("lists a row for every prop the table claims", () => {
    const view = render(<ExpandableButtonPage />);
    const table = Array.from(view.container.querySelectorAll("table")).find(
      (node) => (node.querySelector("thead th")?.textContent ?? "").trim() === "Prop",
    );
    if (!table) throw new Error("no props table on the page");
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(EXPANDABLE_BUTTON_PROPS.length);
    const names = rows.map(
      (row) => row.querySelector("td code")?.textContent?.trim(),
    );
    expect(names).toEqual(EXPANDABLE_BUTTON_PROPS.map((prop) => prop.name));
    // A row with no documented default prints an em dash rather than a guess.
    const absent = rows[EXPANDABLE_BUTTON_PROPS.findIndex((p) => p.default === undefined)];
    expect(absent?.children[2].textContent).toBe("—");
  });

  it("names only the bindings that exist — Tab, Enter, Space, and nothing invented", () => {
    const view = render(<ExpandableButtonPage />);
    const table = Array.from(view.container.querySelectorAll("table")).find(
      (node) => (node.querySelector("thead th")?.textContent ?? "").trim() === "Key",
    );
    if (!table) throw new Error("no keyboard table on the page");
    const keys = Array.from(table.querySelectorAll("tbody tr")).map(
      (row) => row.children[0]?.textContent?.trim() ?? "",
    );
    expect(keys).toEqual(KEYBOARD.map((binding) => binding.keys.join("+")));
    expect(keys).toEqual(["Tab", "Enter", "Space"]);
  });
});

describe("Expandable Button example — the naming fallback", () => {
  it("says what each swatch is really called, and the caption agrees", () => {
    const view = render(<Naming />);
    const notes = Array.from(view.container.querySelectorAll<HTMLElement>("[data-spoken]"));
    expect(notes.length).toBeGreaterThan(0);

    const claims: Array<{ id: string; name: string | null; labelled: string | null }> =
      notes.map((note) => {
      const box = note.closest("div");
      const button = box?.querySelector("button");
      if (!button) throw new Error(`no button beside "${note.getAttribute("data-spoken")}"`);
      const quoted = /\u201c(.+?)\u201d/.exec(note.textContent ?? "");
      const name = button.getAttribute("aria-label") ??
        button.querySelector(".sr-only")?.textContent ?? null;
      expect(quoted, `the caption of ${note.getAttribute("data-spoken")}`).not.toBeNull();
      expect(name, `the accessible name of ${note.getAttribute("data-spoken")}`).toBe(
        quoted?.[1],
      );
      return {
        id: note.getAttribute("data-spoken") ?? "",
        name,
        labelled: button.getAttribute("aria-label"),
      };
      });

    const claim = (id: string) => {
      const found = claims.find((entry) => entry.id === id);
      if (!found) throw new Error(`no swatch "${id}"`);
      return found;
    };
    // aria-label, then srLabel, then a string label — and the one literal the
    // kit keeps for itself when a label is markup and neither name prop is set.
    expect(claim("string-label").name).toBe("New message");
    expect(claim("srlabel-wins").name).toBe("Compose a new message");
    expect(claim("aria-label-wins").name).toBe("Ship it");
    expect(claim("markup-named").name).toBe("Compose a new message");
    // The one case with no name prop at all: no attribute on the button, and the
    // kit's own English literal doing the naming from the sr-only span (:478).
    expect(claim("markup-label").labelled).toBeNull();
    expect(claim("markup-label").name).toBe(FALLBACK_NAME);
    expect(
      notes.some((note) => (note.textContent ?? "").includes(FALLBACK_NAME)),
    ).toBe(true);
  });
});
