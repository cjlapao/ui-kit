/**
 * Guards for the Alert stage.
 *
 * `Alert` is a component whose most important behaviour is invisible: the intent
 * decides not only a colour but the live-region role, and the two props with no
 * default — `open` and `live` — do more than any colour choice. So the assertions
 * here read the attributes the kit actually wrote on the rendered div, and where a
 * claim cannot be read off the DOM it is read off the kit's own source: the
 * keyboard table is only honest if `Alert.tsx` really has no key handler, and the
 * only way to know that is to look.
 *
 * Three things are checked against the stage rather than the component, because
 * they are the stage's promises: the panel frame the page has always had, the
 * self-dismiss line that only appears when a dismiss button exists, and the fact
 * that every control the reader moves reaches the callout — the Code view is
 * guarded by the sibling snippet test, this file guards the pixels.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { AlertPlayground } from "./AlertPlayground";
import { ALERT_CONFIG, ALERT_FIELDS, ALERT_GROUPS } from "./alertPlayground";
import {
  ICON_PLACEHOLDER,
  KIT_DISMISS_LABEL,
  LONG_BODY,
  PAUSE_SENTENCE,
  RESTAGE_BUTTON,
  STAGE_CAPTION,
  STAGE_DISMISS_HINT,
  UNKNOWN_ICON_NAME,
  isGlassVariant,
} from "./alertFixture";

/** The kit's own source, read the way the other page tests read theirs. */
const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const ALERT_SOURCE = kitSource("../../../../../src/components/Alert.tsx");

afterEach(cleanup);

const error = console.error;
beforeAll(() => {
  /* The icon registry warns once per unknown name, which is the behaviour a test
     below asserts; React's own noise about keys is not ours to produce. */
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const text = String(args[0] ?? "");
    if (text.includes('unique "key"') || text.includes("not wrapped in act")) return;
    error(...args);
  });
});

type View = ReturnType<typeof render>;

const settle = async (rounds = 3): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 20));
    });
  }
};

/** The accordion keeps six groups collapsed, so opening means clicking until a control from the last one arrives. */
const open = async (): Promise<View> => {
  const view = render(<AlertPlayground />);
  await expandAll(view, "iconAlign");
  return view;
};

/** A group the reader only reveals by changing a variant is still collapsed, so reveal it again. */
const expandAll = async (view: View, wanted: string): Promise<void> => {
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, wanted)) break;
  }
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = ALERT_CONFIG.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const candidate = node.parentElement;
    if (candidate) seen.add(candidate);
  }
  return [...seen];
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const candidate = labelBoxes(view, fieldOf(id).label).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!candidate) throw new Error(`no control labelled "${fieldOf(id).label}"`);
  return candidate;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, fieldOf(id).label).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const field = fieldOf(id);
  const option =
    field.kind === "choice"
      ? (field.options ?? []).find((each) => each.value === wanted)
      : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const found = Array.from(select.querySelectorAll("option")).find(
      (each) => each.getAttribute("value") === wanted,
    );
    if (!found) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: found.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === String(option.label ?? option.value),
  );
  if (!button) throw new Error(`"${wanted}" is not a button of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id);
  const toggle =
    node.querySelector<HTMLElement>('[role="switch"]') ??
    node.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const input = fieldBox(view, id).querySelector<HTMLInputElement>(
    "input:not([type]), input[type='text'], textarea",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

// ── Reading the rendered callout ─────────────────────────────────────────────

const stageOf = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>('[data-alert-stage="true"]');
  if (!node) throw new Error("the stage lost its preview handle");
  return node;
};

/** The rendered `<div>` the component returns, or null when it declined to render. */
const callout = (view: View): HTMLElement | null =>
  stageOf(view).querySelector<HTMLElement>("div");

const box = (view: View): HTMLElement => {
  const node = callout(view);
  if (!node) throw new Error("the callout is not on the page");
  return node;
};

const bodyText = (view: View): string | null => {
  const node = box(view).querySelector<HTMLElement>(".leading-relaxed");
  return node ? (node.textContent ?? "") : null;
};

const titleText = (view: View): string | null => {
  const id = box(view).getAttribute("aria-labelledby");
  if (!id) return null;
  const node = view.container.querySelector<HTMLElement>(`#${id}`);
  return node ? (node.textContent ?? "") : null;
};

const iconBoxes = (view: View): HTMLElement[] =>
  Array.from(box(view).querySelectorAll<HTMLElement>("div")).filter((node) =>
    (node.getAttribute("class") ?? "").includes("flex-shrink-0"),
  );

/** The glyph's actual artwork, so a test can tell one registry icon from another. */
const glyphPaths = (view: View): string[] => {
  const node = iconBoxes(view)[0];
  if (!node) return [];
  return Array.from(node.querySelectorAll("path")).map(
    (path) => path.getAttribute("d") ?? "",
  );
};

/** The dismiss control is the one button the kit names for the reader. */
const dismissButton = (view: View): HTMLButtonElement | null =>
  box(view).querySelector<HTMLButtonElement>("button[aria-label]");

const stageButtons = (view: View): HTMLButtonElement[] =>
  Array.from(view.container.querySelectorAll<HTMLButtonElement>("button")).filter(
    (node) => !node.closest('[aria-expanded]') && !isControlColumn(node),
  );

/** The controls column is everything the accordion owns; the stage is not in it. */
const isControlColumn = (node: HTMLElement): boolean =>
  Boolean(node.closest('[data-playground-controls]')) ||
  (node.textContent ?? "").trim() === "Expand all";

// ── The frame the page shipped with ──────────────────────────────────────────

describe("the stage keeps the frame the page has always had", () => {
  it("sits on a panel and names the preview above the callout", async () => {
    const view = await open();
    expect(view.container.textContent).toContain(STAGE_CAPTION);
    expect(callout(view)).not.toBeNull();
    expect(box(view).getAttribute("class")).toContain("w-full");
  });

  it("moves the callout onto a glass panel when asked", async () => {
    const view = await open();
    const before = view.container.innerHTML;
    flip(view, "onGlass");
    await settle();
    expect(view.container.innerHTML).not.toBe(before);
    expect(view.container.textContent).toContain(STAGE_CAPTION);
  });

  it("shows the self-dismiss line only once a dismiss button exists", async () => {
    const view = await open();
    expect(view.container.textContent).not.toContain(STAGE_DISMISS_HINT);
    flip(view, "dismissible");
    await settle();
    expect(view.container.textContent).toContain(STAGE_DISMISS_HINT);
  });
});

// ── The opening state is the component's own defaults ────────────────────────

describe("the untouched playground renders the component's defaults", () => {
  it("renders a neutral, subtle, medium callout with the intent's glyph", async () => {
    const view = await open();
    const node = box(view);
    expect(node.getAttribute("class")).toContain("bg-neutral-50");
    expect(node.getAttribute("class")).toContain("border-neutral-200");
    expect(node.getAttribute("class")).toContain("px-4 py-3");
    // The prop names a token, not a class: `rounded-md` on the container scale
    // is a 1rem radius, which the kit renders as `rounded-2xl`.
    expect(node.getAttribute("class")).toContain("rounded-2xl");
    expect(iconBoxes(view)).toHaveLength(1);
    expect(iconBoxes(view)[0].querySelector("svg")).not.toBeNull();
  });

  it("prints no title, no body and no label, because none were asked for", async () => {
    const view = await open();
    expect(box(view).getAttribute("aria-labelledby")).toBeNull();
    expect(bodyText(view)).toBeNull();
    expect(titleText(view)).toBeNull();
  });

  it("leaves the copy fields empty, so a reader types rather than deletes", async () => {
    const view = await open();
    const title = fieldBox(view, "title").querySelector<HTMLInputElement>("input:not([type])");
    const body = fieldBox(view, "description").querySelector("textarea");
    expect(title?.value ?? "").toBe("");
    expect(body?.value ?? "").toBe("");
  });
});

// ── What assistive technology is told ────────────────────────────────────────

describe("the intent decides how the callout is announced", () => {
  const POLITE = ["info", "success", "neutral"];
  const ASSERTIVE = ["warning", "danger"];

  for (const intent of [...POLITE, ...ASSERTIVE]) {
    it(`renders ${intent} with the politeness the intent config resolves`, async () => {
      const view = await open();
      choose(view, "intent", intent);
      await settle();
      const node = box(view);
      const assertive = ASSERTIVE.includes(intent);
      expect(node.getAttribute("role")).toBe(assertive ? "alert" : "status");
      expect(node.getAttribute("aria-live")).toBe(assertive ? "assertive" : "polite");
    });
  }

  it("keeps the tone and the announcement apart, so a red info callout stays polite", async () => {
    const view = await open();
    choose(view, "intent", "info");
    choose(view, "color", "red");
    await settle();
    const node = box(view);
    expect(node.getAttribute("class")).toContain("bg-red-50");
    expect(node.getAttribute("role")).toBe("status");
    expect(node.getAttribute("aria-live")).toBe("polite");
  });

  it("says nothing at all when the reader picks the off announcement", async () => {
    const view = await open();
    choose(view, "live", "off");
    await settle();
    const node = box(view);
    expect(node.getAttribute("role")).toBeNull();
    expect(node.getAttribute("aria-live")).toBeNull();
    expect(node.getAttribute("class")).toContain("bg-neutral-50");
  });

  it("interrupts a polite intent when the reader asks for assertive", async () => {
    const view = await open();
    choose(view, "live", "assertive");
    await settle();
    expect(box(view).getAttribute("role")).toBe("alert");
    expect(box(view).getAttribute("aria-live")).toBe("assertive");
  });
});

describe("the name of the region comes from the title and nothing else", () => {
  it("labels the callout with the heading once a title is typed", async () => {
    const view = await open();
    typeInto(view, "title", "Disk almost full");
    await settle();
    const node = box(view);
    const id = node.getAttribute("aria-labelledby");
    expect(id).toBeTruthy();
    const heading = view.container.querySelector<HTMLElement>(`#${id}`);
    expect(heading?.textContent).toBe("Disk almost full");
    expect(heading?.getAttribute("class")).toContain("font-semibold");
  });

  it("drops the label and the heading together when the title is cleared", async () => {
    const view = await open();
    typeInto(view, "title", "Disk almost full");
    await settle();
    typeInto(view, "title", "");
    await settle();
    expect(box(view).getAttribute("aria-labelledby")).toBeNull();
    expect(view.container.textContent).not.toContain("Disk almost full");
  });

  it("hides the glyph from the reader, because it is decoration", async () => {
    const view = await open();
    const svg = iconBoxes(view)[0].querySelector("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("focusable")).toBe("false");
  });
});

// ── The one control the component owns ───────────────────────────────────────

describe("the dismiss button is the only thing the component makes focusable", () => {
  it("adds nothing focusable while the callout is not dismissible", async () => {
    const view = await open();
    expect(box(view).querySelector("button")).toBeNull();
    expect(
      box(view).querySelector("a, input, select, textarea, [tabindex]"),
    ).toBeNull();
  });

  it("names the button with the kit's own sentence when nothing is typed", async () => {
    const view = await open();
    flip(view, "dismissible");
    await settle();
    const button = dismissButton(view);
    expect(button).not.toBeNull();
    expect(button?.getAttribute("aria-label")).toBe(KIT_DISMISS_LABEL);
    expect(button?.getAttribute("type")).toBe("button");
  });

  it("renames the button with what the reader typed", async () => {
    const view = await open();
    flip(view, "dismissible");
    await settle();
    typeInto(view, "dismissLabel", "Close this notice");
    await settle();
    expect(dismissButton(view)?.getAttribute("aria-label")).toBe("Close this notice");
  });

  it("leaves the caller's actions alone in their own row", async () => {
    const view = await open();
    flip(view, "withActions");
    await settle();
    const buttons = Array.from(box(view).querySelectorAll<HTMLButtonElement>("button"));
    expect(buttons.map((node) => node.textContent?.trim())).toEqual([
      "Resume rollout",
      "Snooze",
    ]);
    expect(dismissButton(view)).toBeNull();
  });

  it("counts every focusable thing inside the callout, including the caller's", async () => {
    const view = await open();
    flip(view, "withActions");
    flip(view, "dismissible");
    await settle();
    const focusable = Array.from(
      box(view).querySelectorAll("button, a, input, select, textarea, [tabindex]"),
    );
    expect(focusable).toHaveLength(3);
  });
});

describe("dismissing", () => {
  it("hides the callout itself when open was never passed", async () => {
    const view = await open();
    flip(view, "dismissible");
    await settle();
    fireEvent.click(dismissButton(view) as HTMLButtonElement);
    await settle();
    expect(callout(view)).toBeNull();
    expect(view.container.textContent).toContain(STAGE_DISMISS_HINT);
  });

  it("brings it back by mounting a new one, since the kit has no reopen prop", async () => {
    const view = await open();
    flip(view, "dismissible");
    await settle();
    fireEvent.click(dismissButton(view) as HTMLButtonElement);
    await settle();
    expect(callout(view)).toBeNull();
    const again = stageButtons(view).find(
      (node) => (node.textContent ?? "").trim() === RESTAGE_BUTTON,
    );
    expect(again).toBeDefined();
    fireEvent.click(again as HTMLButtonElement);
    await settle();
    expect(callout(view)).not.toBeNull();
  });

  it("ignores Escape, because the component listens for no keys", async () => {
    const view = await open();
    flip(view, "dismissible");
    await settle();
    fireEvent.keyDown(box(view), { key: "Escape", code: "Escape" });
    fireEvent.keyDown(dismissButton(view) as HTMLButtonElement, { key: "Escape" });
    await settle();
    expect(callout(view)).not.toBeNull();
  });

  it("renders nothing when the caller keeps it dismissed", async () => {
    const view = await open();
    flip(view, "dismissible");
    await settle();
    choose(view, "openMode", "hidden");
    await settle();
    expect(callout(view)).toBeNull();
  });

  it("stays put when the caller keeps it open, because the button cannot close it", async () => {
    const view = await open();
    flip(view, "dismissible");
    await settle();
    choose(view, "openMode", "kept");
    await settle();
    fireEvent.click(dismissButton(view) as HTMLButtonElement);
    await settle();
    expect(callout(view)).not.toBeNull();
  });
});

// ── The keyboard table's evidence ───────────────────────────────────────────

describe("the keyboard table is grounded in what the source actually has", () => {
  it("has no key handler anywhere in the component", () => {
    for (const needle of [
      "onKeyDown",
      "onKeyUp",
      "onKeyPress",
      "addEventListener",
      "tabIndex",
      "autoFocus",
    ]) {
      expect(ALERT_SOURCE).not.toContain(needle);
    }
  });

  it("has exactly one button, and it is a native button with a click handler", () => {
    const buttons = ALERT_SOURCE.match(/<button/g) ?? [];
    expect(buttons).toHaveLength(1);
    expect(ALERT_SOURCE).toContain('type="button"');
    expect(ALERT_SOURCE).toContain("onClick={handleDismiss}");
  });

  it("writes the button's name from dismissLabel, whose default is the kit's sentence", () => {
    expect(ALERT_SOURCE).toContain(`aria-label={dismissLabel}`);
    expect(ALERT_SOURCE).toContain(`dismissLabel = "${KIT_DISMISS_LABEL}"`);
  });
});

// ── Copy ─────────────────────────────────────────────────────────────────────

describe("the copy the reader types is the copy the callout renders", () => {
  it("renders a body line only once there is something to render", async () => {
    const view = await open();
    expect(bodyText(view)).toBeNull();
    typeInto(view, "description", PAUSE_SENTENCE);
    await settle();
    expect(bodyText(view)).toBe(PAUSE_SENTENCE);
  });

  it("appends the demo's long body, which is what makes the alignment choice visible", async () => {
    const view = await open();
    typeInto(view, "description", PAUSE_SENTENCE);
    await settle();
    flip(view, "longBody");
    await settle();
    const rendered = bodyText(view) ?? "";
    expect(rendered).toBe(`${PAUSE_SENTENCE} ${LONG_BODY}`);
    expect(rendered.length).toBeGreaterThan(PAUSE_SENTENCE.length + LONG_BODY.length - 2);
  });

  it("switches on the whole scenario when only the long body was asked for", async () => {
    const view = await open();
    flip(view, "longBody");
    await settle();
    expect(bodyText(view)).toContain("12% of traffic");
  });

  it("drops the body node entirely when the field is cleared", async () => {
    const view = await open();
    typeInto(view, "description", PAUSE_SENTENCE);
    await settle();
    typeInto(view, "description", "");
    await settle();
    expect(bodyText(view)).toBeNull();
  });
});

// ── The icon ─────────────────────────────────────────────────────────────────

describe("the icon", () => {
  it("takes the glyph from the intent when nothing is chosen", async () => {
    const view = await open();
    choose(view, "intent", "success");
    await settle();
    const svg = iconBoxes(view)[0].querySelector("svg");
    expect(svg).not.toBeNull();
    expect(iconBoxes(view)[0].getAttribute("class")).toContain("text-emerald-600");
  });

  it("leaves no glyph at all when the reader says none", async () => {
    const view = await open();
    choose(view, "iconMode", "none");
    await settle();
    expect(iconBoxes(view)).toHaveLength(0);
  });

  it("paints a custom registry glyph when given a name the registry knows", async () => {
    const view = await open();
    const intentGlyph = glyphPaths(view);
    choose(view, "iconMode", "custom");
    await settle();
    expect(has(view, "iconName")).toBe(true);
    typeInto(view, "iconName", "CheckCircle");
    await settle();
    expect(iconBoxes(view)).toHaveLength(1);
    const customGlyph = glyphPaths(view);
    expect(customGlyph.length).toBeGreaterThan(0);
    // The point of the field is that it *replaces* the glyph; a control that
    // left the intent's own icon on screen would pass a `not.toBeNull` check.
    expect(customGlyph).not.toEqual(intentGlyph);
  });

  it("falls back to the intent's glyph when the custom name is left blank", async () => {
    const view = await open();
    const intentGlyph = glyphPaths(view);
    choose(view, "iconMode", "custom");
    await settle();
    expect(glyphPaths(view)).toEqual(intentGlyph);
  });

  it("keeps the icon box and shows the initial of a name the registry does not know", async () => {
    const view = await open();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    choose(view, "iconMode", "custom");
    await settle();
    typeInto(view, "iconName", UNKNOWN_ICON_NAME);
    await settle();
    const node = iconBoxes(view)[0];
    expect(node.querySelector("svg")).toBeNull();
    expect(node.textContent).toContain(UNKNOWN_ICON_NAME.charAt(0).toUpperCase());
    expect(warn.mock.calls.some((args) => String(args[0]).includes(UNKNOWN_ICON_NAME))).toBe(true);
    warn.mockRestore();
  });

  it("hides the name field until the reader asks for a custom icon", async () => {
    const view = await open();
    expect(has(view, "iconName")).toBe(false);
    choose(view, "iconMode", "custom");
    await settle();
    expect(has(view, "iconName")).toBe(true);
  });

  it("relaxes the glyph's box to a floor once the reader sizes it", async () => {
    const view = await open();
    expect(iconBoxes(view)[0].getAttribute("class")).toMatch(/\bh-5\b/);
    choose(view, "iconSize", "lg");
    await settle();
    expect(iconBoxes(view)[0].getAttribute("class")).toContain("min-h-5");
  });

  it("moves the glyph against the copy at the three documented places", async () => {
    const view = await open();
    for (const [align, className] of [
      ["top", "self-start"],
      ["center", "self-center"],
      ["bottom", "self-end"],
    ] as const) {
      choose(view, "iconAlign", align);
      await settle();
      expect(iconBoxes(view)[0].getAttribute("class")).toContain(className);
    }
  });
});

// ── Surface ──────────────────────────────────────────────────────────────────

describe("the surface", () => {
  it("sizes the callout from the shared control scale", async () => {
    const view = await open();
    choose(view, "size", "xl");
    await settle();
    expect(box(view).getAttribute("class")).toContain("px-6 py-5");
    choose(view, "size", "xs");
    await settle();
    expect(box(view).getAttribute("class")).toContain("px-2.5 py-1.5");
  });

  it("rounds the container on the container scale, not the control scale", async () => {
    const view = await open();
    choose(view, "corner", "rounded-xl");
    await settle();
    // Two steps up the radius scale again: the widest token is a 2rem radius.
    expect(box(view).getAttribute("class")).toContain("rounded-4xl");
  });

  it("puts the glass controls where the two see-through variants are the only ones that read them", async () => {
    const view = await open();
    expect(has(view, "vibrancy")).toBe(false);
    choose(view, "variant", "glass");
    await settle();
    await expandAll(view, "vibrancy");
    expect(has(view, "vibrancy")).toBe(true);
    expect(isGlassVariant({ variant: "glass" })).toBe(true);
    expect(box(view).getAttribute("class")).toContain("backdrop-blur-sm");
    choose(view, "variant", "liquid-glass");
    await settle();
    expect(box(view).getAttribute("class")).toContain("backdrop-blur-md");
  });

  it("lays the specular highlight over the fill as something the reader cannot hit", async () => {
    const view = await open();
    choose(view, "variant", "glass");
    await settle();
    await expandAll(view, "specularMode");
    expect(box(view).querySelector('[aria-hidden="true"].pointer-events-none')).toBeNull();
    choose(view, "specularMode", "classic");
    await settle();
    const layer = box(view).querySelector<HTMLElement>('[aria-hidden="true"]');
    expect(layer).not.toBeNull();
    expect(layer?.getAttribute("class")).toContain("pointer-events-none");
  });

  it("keeps the opaque variants opaque however the glass controls are set", async () => {
    const view = await open();
    choose(view, "variant", "solid");
    choose(view, "color", "red");
    await settle();
    const node = box(view);
    expect(node.getAttribute("class")).toContain("bg-red-700");
    expect(node.getAttribute("class")).not.toContain("backdrop-blur");
  });
});

// ── Nothing reader-facing carries a citation ────────────────────────────────

describe("reader-facing text", () => {
  it("carries no source citation in any control, group title, option or stage string", () => {
    const swept: string[] = [];
    for (const group of ALERT_GROUPS) swept.push(group.title);
    for (const field of ALERT_FIELDS) {
      swept.push(field.label);
      if (field.kind === "choice") {
        for (const option of field.options) swept.push(option.label);
      }
      if (field.kind === "text" && field.placeholder) swept.push(field.placeholder);
    }
    for (const source of ALERT_CONFIG.data ?? []) {
      swept.push(source.label);
      if (source.note) swept.push(source.note);
    }
    swept.push(
      STAGE_CAPTION,
      STAGE_DISMISS_HINT,
      RESTAGE_BUTTON,
      ICON_PLACEHOLDER,
      KIT_DISMISS_LABEL,
      PAUSE_SENTENCE,
      LONG_BODY,
    );
    expect(swept.length).toBeGreaterThan(60);
    const offenders = swept.filter((text) => hasCitation(text));
    expect(offenders).toEqual([]);
  });
});
