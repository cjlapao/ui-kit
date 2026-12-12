/**
 * Guards for the Action Panel stage.
 *
 * A panel is a surface, and a surface mostly speaks in class names. So the
 * claims here are made in three registers. The section's own attributes are read
 * directly — role, tabindex, aria-busy, aria-labelledby — because those are the
 * whole keyboard and screen-reader story and they come from the node the kit
 * rendered, not from the props this stage passed it. The picture is read out of
 * the classes the kit wrote, which is how `corner` deciding the edge width, or
 * `size` deciding the type scale but not the icon box, becomes a measurement
 * instead of an opinion. And the report column under the panel is checked against
 * the DOM it claims to report, so the page cannot show a reader a tidy summary
 * that has drifted from the panel above it.
 *
 * Nothing here drives the panel through the stage's own props: every change comes
 * from a control in the accordion, which is what a reader would do.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { resetA11yWarned } from "../../../../../../common/a11y/warn";
import { ActionPanelPlayground } from "./ActionPanelPlayground";
import {
  ACTION_PANEL_CONFIG,
  ACTION_PANEL_FIELDS,
  ACTION_PANEL_FIELD_IDS,
  ACTION_PANEL_LEVER_IDS,
} from "./actionPanelPlayground";
import {
  DESCRIPTION_TEXT,
  GLYPH_ATTRS,
  ICON_CUSTOM,
  ICON_NONE,
  NO_REPORT_VALUE,
  REPORT_KEYS,
  SUBTITLE_TEXT,
  TITLE_TEXT,
} from "./actionPanelFixture";

/** The kit's own source, read the way the other page tests read theirs. */
const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const PANEL_SOURCE = kitSource("../../../../../src/components/Panel.tsx");
const COMPONENT_SOURCE = kitSource("../../../../../src/components/ActionPanel.tsx");
const INTERACTIVE_SOURCE = kitSource("../../../../../../common/a11y/interactive.ts");

afterEach(cleanup);

// ── The controls column ──────────────────────────────────────────────────────

type View = ReturnType<typeof render>;

const fieldOf = (id: string) => {
  const field = ACTION_PANEL_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const box = node.parentElement;
    if (box && !seen.has(box)) seen.add(box);
  }
  return [...seen];
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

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
    if (!found) throw new Error(`"${wanted}" is not in the "${id}" list`);
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const segment = Array.from(node.querySelectorAll<HTMLElement>("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!segment) throw new Error(`"${id}" has no segment "${option.label}"`);
  fireEvent.click(segment);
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
  const node = fieldBox(view, id).querySelector("input");
  if (!node) throw new Error(`"${id}" has no box to type into`);
  fireEvent.change(node, { target: { value } });
};

const setHue = (view: View, id: string, hue: string): void => {
  const node = fieldBox(view, id);
  const swatch = Array.from(node.querySelectorAll<HTMLElement>("button")).find(
    (each) =>
      each.getAttribute("aria-label") === hue ||
      (each.getAttribute("class") ?? "").includes(`bg-${hue}-500`),
  );
  if (!swatch) throw new Error(`"${id}" has no swatch for "${hue}"`);
  fireEvent.click(swatch);
};

const settle = async (rounds = 3): Promise<void> => {
  for (let round = 0; round < rounds; round++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 30));
    });
  }
};

const open = async (): Promise<View> => {
  const view = render(<ActionPanelPlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "variant") && has(view, "clickable")) break;
  }
  return view;
};

// ── Reading the panel and the report column ──────────────────────────────────

const panel = (view: View): HTMLElement => {
  /*
   * Read from the plate, never from the first section in the view: the playground
   * frame around it is a panel too, and the loading state strips the part markers
   * that would otherwise be the easy way in.
   */
  const section = view.container.querySelector<HTMLElement>(
    "[data-panel-stage] section[data-variant]",
  );
  if (!section) throw new Error("no panel section on the stage");
  return section;
};

const part = (view: View, name: string): HTMLElement | null =>
  panel(view).querySelector<HTMLElement>(`[data-action-panel-part="${name}"]`);

const parts = (view: View): string[] =>
  Array.from(panel(view).querySelectorAll("[data-action-panel-part]")).map((node) =>
    node.getAttribute("data-action-panel-part") ?? "",
  );

const classes = (view: View, name: string): string =>
  part(view, name)?.getAttribute("class") ?? "";

/**
 * The row the panel lays its parts around. It is the element that carries the
 * inset and the edge's reserve, not the copy column, so a claim about padding or
 * about the space the edge leaves has to be read here.
 */
const rowClasses = (view: View): string => {
  const row = Array.from(panel(view).querySelectorAll("div")).find((node) =>
    (node.getAttribute("class") ?? "").includes("sm:flex-row"),
  );
  return row?.getAttribute("class") ?? "";
};

const report = (view: View, key: string): string => {
  const node = view.container.querySelector<HTMLElement>(`[data-report="${key}"]`);
  if (!node) throw new Error(`no report for "${key}"`);
  return (node.textContent ?? "").trim();
};

const activations = (view: View): number => Number(report(view, "activations"));

/** Every field default the stage opens with, as the schema states it. */
const defaultOf = (id: string): unknown => fieldOf(id).default;

// ── The frame the page shipped with ──────────────────────────────────────────

describe("the stage a reader lands on", () => {
  it("renders one panel inside the plate, with the report column under it", async () => {
    const view = await open();
    await settle();
    expect(view.container.querySelectorAll("[data-action-panel-part]")).not.toHaveLength(0);
    for (const key of REPORT_KEYS) {
      expect(view.container.querySelector(`[data-report="${key}"]`)).not.toBeNull();
    }
  });

  it("shows all seven parts on the opening picture", async () => {
    const view = await open();
    await settle();
    expect(parts(view).sort()).toEqual(
      ["accent", "actions", "content", "description", "icon", "subtitle", "title"].sort(),
    );
  });

  it("opens on the documented defaults, which is what the report column says", async () => {
    const view = await open();
    await settle();
    expect(report(view, "tone")).toBe("none");
    expect(report(view, "accent")).toBe("neutral");
    expect(report(view, "role")).toBe(NO_REPORT_VALUE);
    expect(report(view, "tabindex")).toBe(NO_REPORT_VALUE);
    expect(report(view, "busy")).toBe("false");
    expect(report(view, "activations")).toBe("0");
  });

  it("reports what the section really carries rather than what the stage passed", async () => {
    const view = await open();
    await settle();
    const section = panel(view);
    expect(report(view, "role")).toBe(section.getAttribute("role") ?? NO_REPORT_VALUE);
    expect(report(view, "tabindex")).toBe(
      section.getAttribute("tabindex") ?? NO_REPORT_VALUE,
    );
    expect(report(view, "busy")).toBe(section.getAttribute("aria-busy") ?? NO_REPORT_VALUE);
    expect(report(view, "tone")).toBe(section.getAttribute("data-tone") ?? NO_REPORT_VALUE);
  });

  it("names every control, group and caption it shows, and cites nothing", async () => {
    const view = await open();
    await settle();
    const reader = [
      ...ACTION_PANEL_FIELDS.map((field) => field.label),
      ...ACTION_PANEL_CONFIG.groups.map((group) => group.title),
      ...ACTION_PANEL_FIELDS.filter((field) => field.kind === "choice").flatMap(
        (field) => (field.options ?? []).map((option) => option.label),
      ),
      ...ACTION_PANEL_FIELDS.filter((field) => field.kind === "text").map(
        (field) => field.placeholder ?? "",
      ),
      ...(ACTION_PANEL_CONFIG.data ?? []).map(
        (source) => `${source.label} ${source.note ?? ""}`,
      ),
    ];
    expect(reader.length).toBeGreaterThan(40);
    for (const text of reader) expect(hasCitation(text)).toBe(false);

    const hint = view.container.textContent ?? "";
    expect(hint).toContain("absolutely painted");
    expect(hasCitation(hint)).toBe(false);
  });
});

// ── The accent edge ──────────────────────────────────────────────────────────

describe("the accent edge", () => {
  it("is a hidden decoration pinned to the leading inset", async () => {
    const view = await open();
    await settle();
    const accent = part(view, "accent");
    expect(accent).not.toBeNull();
    expect(accent?.getAttribute("aria-hidden")).toBe("true");
    const list = (accent?.getAttribute("class") ?? "").split(" ");
    expect(list).toContain("absolute");
    expect(list).toContain("inset-y-0");
    expect(list).toContain("left-0");
    expect(list).toContain("pointer-events-none");
  });

  it("takes the hue of the tone when no accent colour is set", async () => {
    const view = await open();
    await settle();
    expect(classes(view, "accent")).toContain("bg-neutral-500");
    setHue(view, "tone", "amber");
    await settle();
    expect(classes(view, "accent")).toContain("bg-amber-500");
    expect(report(view, "accent")).toBe("amber");
    expect(report(view, "tone")).toBe("amber");
  });

  it("lets accentColor answer for both edge and chip", async () => {
    const view = await open();
    await settle();
    setHue(view, "accentColor", "blue");
    await settle();
    expect(classes(view, "accent")).toContain("bg-blue-500");
    expect(classes(view, "icon")).toContain("bg-blue-");
  });

  it("draws the edge as wide as the radius allows, and no wider", async () => {
    const view = await open();
    await settle();
    const width = () => classes(view, "accent").split(" ").filter((name) => /^w-/.test(name));
    expect(width()).toEqual(["w-1"]);
    choose(view, "corner", "none");
    await settle();
    expect(width()).toEqual(["w-0.5"]);
    choose(view, "corner", "rounded-xl");
    await settle();
    expect(width()).toEqual(["w-2"]);
  });

  it("keeps the medium edge when the radius follows the theme", async () => {
    const view = await open();
    await settle();
    choose(view, "corner", "auto");
    await settle();
    expect(classes(view, "accent")).toContain("w-1");
  });

  it("leaves no trace of the edge or its reserve when accent is off", async () => {
    const view = await open();
    await settle();
    expect(rowClasses(view).split(" ")).toContain("ml-1");
    flip(view, "accent");
    await settle();
    expect(part(view, "accent")).toBeNull();
    const row = rowClasses(view).split(" ");
    expect(row).not.toContain("ml-1");
    expect(row).not.toContain("mr-1");
  });

  it("hides the edge at rest and moves the copy when it animates in", async () => {
    const view = await open();
    await settle();
    flip(view, "animateAccent");
    await settle();
    const accent = classes(view, "accent");
    expect(accent).toContain("scale-x-0");
    expect(accent).toContain("group-hover/action-panel:scale-x-100");
    expect(accent).toContain("group-focus-within/action-panel:opacity-100");
    /*
     * The step-aside belongs to the row, and it is a reserve plus a peel: the
     * space is left at rest and the edge slides into it, which is why the copy
     * never moves when the reader prefers reduced motion — the edge simply stays
     * where it was painted.
     */
    const row = rowClasses(view).split(" ");
    expect(row).toContain("mr-1");
    expect(row).toContain("group-hover/action-panel:translate-x-1");
    expect(row).toContain("motion-reduce:transition-none");
    expect(row).not.toContain("ml-1");
  });
});

// ── The two scales ───────────────────────────────────────────────────────────

describe("size, icon size and padding", () => {
  it("moves the type scale without touching the icon box", async () => {
    const view = await open();
    await settle();
    const box = () => classes(view, "icon").split(" ").find((name) => /^w-/.test(name));
    const before = box();
    choose(view, "size", "xl");
    await settle();
    expect(classes(view, "title")).toContain("text-xl");
    expect(classes(view, "subtitle")).toContain("text-lg");
    expect(classes(view, "description")).toContain("text-base");
    expect(box()).toBe(before);
  });

  it("sizes the chip on its own scale", async () => {
    const view = await open();
    await settle();
    choose(view, "iconSize", "xs");
    await settle();
    const small = classes(view, "icon");
    choose(view, "iconSize", "xl");
    await settle();
    expect(classes(view, "icon")).not.toBe(small);
  });

  it("falls back to the medium content size when the scale has no such step", async () => {
    const view = await open();
    await settle();
    choose(view, "size", "md");
    await settle();
    expect(classes(view, "title")).toContain("text-base");
  });

  it("insets the row on the compact scale, not the container one", async () => {
    const view = await open();
    await settle();
    const atRest = rowClasses(view).split(" ");
    expect(atRest).toContain("p-1");
    expect(atRest).toContain("sm:p-1.5");
    choose(view, "padding", "none");
    await settle();
    const off = rowClasses(view).split(" ");
    expect(off).toContain("p-0");
    expect(off).not.toContain("p-1");
  });
});

// ── The three lines ──────────────────────────────────────────────────────────

describe("the copy column", () => {
  it("labels the section with its own title", async () => {
    const view = await open();
    await settle();
    const title = part(view, "title");
    expect(title).not.toBeNull();
    expect(panel(view).getAttribute("aria-labelledby")).toBe(title?.id);
    expect(report(view, "named")).toBe("title");
    expect(title?.textContent).toContain("Gate awaiting signoff");
  });

  it("drops the line, the id and the name together when the title is blank", async () => {
    const view = await open();
    await settle();
    typeInto(view, "title", "");
    await settle();
    expect(part(view, "title")).toBeNull();
    expect(panel(view).hasAttribute("aria-labelledby")).toBe(false);
    expect(report(view, "named")).toBe(NO_REPORT_VALUE);
    expect(parts(view)).not.toContain("title");
  });

  it("composes the title from nodes, badge and all", async () => {
    const view = await open();
    await settle();
    expect(part(view, "title")?.querySelector('[class*="badge"], span')).not.toBeNull();
    expect(part(view, "title")?.textContent).toContain("qa-regression-v2");
    expect(part(view, "title")?.textContent).toContain("Step 3/4");
    flip(view, "richTitle");
    await settle();
    expect(part(view, "title")?.textContent).toBe(TITLE_TEXT);
  });

  it("hides the supporting line when its box is cleared", async () => {
    const view = await open();
    await settle();
    expect(part(view, "subtitle")?.textContent).toBe(SUBTITLE_TEXT);
    typeInto(view, "subtitle", "");
    await settle();
    expect(part(view, "subtitle")).toBeNull();
  });

  it("hides the long line when its box is cleared", async () => {
    const view = await open();
    await settle();
    expect(part(view, "description")?.textContent).toBe(DESCRIPTION_TEXT);
    typeInto(view, "description", "");
    await settle();
    expect(part(view, "description")).toBeNull();
  });

  it("prints what the reader typed, not what the fixture said", async () => {
    const view = await open();
    await settle();
    flip(view, "richTitle");
    await settle();
    typeInto(view, "title", "Renamed by the reader");
    await settle();
    expect(part(view, "title")?.textContent).toBe("Renamed by the reader");
  });
});

// ── The icon chip ────────────────────────────────────────────────────────────

describe("the icon chip", () => {
  it("hides a registry icon from assistive tech", async () => {
    const view = await open();
    await settle();
    const glyph = part(view, "icon")?.querySelector("svg");
    expect(glyph).toBeTruthy();
    expect(glyph?.getAttribute("aria-hidden")).toBe("true");
    expect(report(view, "icon")).toBe("hidden");
  });

  it("passes a node through with its own semantics intact", async () => {
    const view = await open();
    await settle();
    choose(view, "icon", ICON_CUSTOM);
    await settle();
    const glyph = part(view, "icon")?.querySelector("svg");
    expect(glyph?.getAttribute("role")).toBe(GLYPH_ATTRS.role);
    expect(glyph?.getAttribute("aria-label")).toBe(GLYPH_ATTRS["aria-label"]);
    expect(glyph?.hasAttribute("aria-hidden")).toBe(false);
    expect(report(view, "icon")).toBe("labelled");
  });

  it("removes the chip entirely when the reader picks no icon", async () => {
    const view = await open();
    await settle();
    choose(view, "icon", ICON_NONE);
    await settle();
    expect(part(view, "icon")).toBeNull();
    expect(parts(view)).not.toContain("icon");
  });

  it("keeps the chip tinted by the same hue as the edge", async () => {
    const view = await open();
    await settle();
    setHue(view, "accentColor", "violet");
    await settle();
    expect(classes(view, "accent")).toContain("bg-violet-500");
    expect(classes(view, "icon")).toContain("text-violet-");
  });
});

// ── The action column ────────────────────────────────────────────────────────

describe("the action column", () => {
  it("is absent while there is nothing to put in it", async () => {
    const view = await open();
    await settle();
    flip(view, "showActions");
    await settle();
    expect(part(view, "actions")).toBeNull();
    expect(parts(view)).not.toContain("actions");
  });

  it("grows to three controls, the third of them named for itself", async () => {
    const view = await open();
    await settle();
    expect(
      part(view, "actions")?.querySelectorAll("button").length,
    ).toBe(2);
    choose(view, "actionCount", "3");
    await settle();
    const buttons = part(view, "actions")?.querySelectorAll("button") ?? [];
    expect(buttons.length).toBe(3);
    const named = Array.from(buttons).find(
      (node) => node.getAttribute("aria-label") === "Refresh checks",
    );
    expect(named).toBeTruthy();
  });

  it("stacks the column instead of wrapping it", async () => {
    const view = await open();
    await settle();
    choose(view, "actionLayout", "stacked");
    await settle();
    const list = classes(view, "actions").split(" ");
    expect(list).toContain("flex-col");
    expect(list).toContain("w-full");
  });

  it("keeps the actions region out of the code view when it is hidden", async () => {
    const view = await open();
    await settle();
    flip(view, "showActions");
    await settle();
    expect(has(view, "actionCount")).toBe(false);
  });
});

// ── Becoming a control ───────────────────────────────────────────────────────

describe("the panel as a single action", () => {
  it("is not in the tab order while it is only a surface", async () => {
    const view = await open();
    await settle();
    const section = panel(view);
    expect(section.hasAttribute("role")).toBe(false);
    expect(section.hasAttribute("tabindex")).toBe(false);
  });

  it("becomes a button when it is given a click handler", async () => {
    const view = await open();
    await settle();
    flip(view, "onClick");
    await settle();
    const section = panel(view);
    expect(section.getAttribute("role")).toBe("button");
    expect(section.getAttribute("tabindex")).toBe("0");
    expect(report(view, "role")).toBe("button");
    expect(report(view, "tabindex")).toBe("0");
  });

  it("answers Enter and Space on the card itself", async () => {
    const view = await open();
    await settle();
    flip(view, "onClick");
    await settle();
    const section = panel(view);
    fireEvent.keyDown(section, { key: "Enter" });
    await settle();
    expect(activations(view)).toBe(1);
    fireEvent.keyDown(section, { key: " " });
    await settle();
    expect(activations(view)).toBe(2);
  });

  it("leaves a keystroke that came from inside alone", async () => {
    const view = await open();
    await settle();
    flip(view, "onClick");
    await settle();
    const button = part(view, "actions")?.querySelector("button");
    if (!button) throw new Error("the stage lost its action buttons");
    fireEvent.keyDown(button, { key: "Enter" });
    await settle();
    expect(activations(view)).toBe(0);
  });

  it("does not let a click on one of your controls activate the card", async () => {
    const view = await open();
    await settle();
    flip(view, "onClick");
    await settle();
    const button = part(view, "actions")?.querySelector("button");
    if (!button) throw new Error("the stage lost its action buttons");
    fireEvent.click(button);
    await settle();
    expect(activations(view)).toBe(0);
    fireEvent.click(panel(view));
    await settle();
    expect(activations(view)).toBe(1);
  });

  it("says no to the keyboard when clickable is off, and yes to the pointer", async () => {
    const view = await open();
    await settle();
    flip(view, "onClick");
    await settle();
    choose(view, "clickable", "no");
    await settle();
    const section = panel(view);
    expect(section.hasAttribute("role")).toBe(false);
    expect(section.hasAttribute("tabindex")).toBe(false);
    fireEvent.keyDown(section, { key: "Enter" });
    await settle();
    expect(activations(view)).toBe(0);
    fireEvent.click(section);
    await settle();
    expect(activations(view)).toBe(1);
  });

  it("looks like a button when clickable insists, and stays silent without a handler", async () => {
    const view = await open();
    await settle();
    choose(view, "clickable", "yes");
    await settle();
    const section = panel(view);
    expect(section.getAttribute("role")).toBe("button");
    expect(section.getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(section, { key: "Enter" });
    await settle();
    /*
     * The kit attaches its activation only to a card that actually has a handler,
     * so a card declared clickable with nothing to call is announced as a button
     * and answers no key. That asymmetry is what this test is for.
     */
    expect(activations(view)).toBe(0);
    expect(PANEL_SOURCE).toContain("isClickable && !disabled && onClick");
  });

  it("leaves the tab order but keeps its state when disabled", async () => {
    const view = await open();
    await settle();
    flip(view, "onClick");
    await settle();
    flip(view, "disabled");
    await settle();
    const section = panel(view);
    expect(section.getAttribute("tabindex")).toBe("-1");
    expect(section.getAttribute("aria-disabled")).toBe("true");
    expect(section.getAttribute("data-disabled")).toBe("true");
    fireEvent.keyDown(section, { key: "Enter" });
    await settle();
    expect(activations(view)).toBe(0);
  });
});

// ── The loading state ────────────────────────────────────────────────────────

describe("the loading state", () => {
  it("marks the section busy and replaces the body with bars", async () => {
    const view = await open();
    await settle();
    flip(view, "loading");
    await settle();
    expect(panel(view).getAttribute("aria-busy")).toBe("true");
    expect(report(view, "busy")).toBe("true");
    expect(parts(view)).not.toContain("title");
  });

  it("draws the number of bars the reader asked for", async () => {
    const view = await open();
    await settle();
    flip(view, "loading");
    await settle();
    const bars = () =>
      Array.from(panel(view).querySelectorAll("span")).filter((node) =>
        (node.getAttribute("style") ?? "").includes("width"),
      ).length;
    const before = bars();
    expect(before).toBeGreaterThan(0);
    expect(has(view, "skeletonLines")).toBe(true);
    const box = fieldBox(view, "skeletonLines").querySelector("input");
    if (!box) throw new Error("the line count has no box");
    fireEvent.change(box, { target: { value: "6" } });
    await settle();
    expect(bars()).toBeGreaterThan(before);
  });

  it("hides the line count with the loader it belongs to", async () => {
    const view = await open();
    await settle();
    expect(has(view, "skeletonLines")).toBe(false);
    flip(view, "loading");
    await settle();
    expect(has(view, "skeletonLines")).toBe(true);
    flip(view, "loading");
    await settle();
    expect(has(view, "skeletonLines")).toBe(false);
  });

  it("has no text of its own to announce", () => {
    // The kebab's trigger is the card's one aria-label (chrome, and this
    // page never mounts a kebab); the loading path stays label-free — the
    // Loader announces itself by role.
    expect(
      PANEL_SOURCE.replace(/aria-label=\{kebabLabel\}/g, ""),
    ).not.toMatch(/aria-label=|aria-live=/);
    expect(COMPONENT_SOURCE).not.toMatch(/aria-label=|aria-live=/);
  });
});

// ── The warning the kit raises for itself ────────────────────────────────────

describe("the pairing the kit warns about", () => {
  it("says so when a clickable card is given controls of its own", async () => {
    resetA11yWarned();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const view = await open();
    await settle();
    flip(view, "onClick");
    await settle();
    const shouted = warn.mock.calls
      .map((call) => call.map((arg) => String(arg)).join(" "))
      .some((line) => line.includes("clickable-nested-interactive") ||
        line.includes("announced as a single button"));
    expect(shouted).toBe(true);
    warn.mockRestore();
  });

  it("is quiet while the panel is only a surface", async () => {
    resetA11yWarned();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await open();
    await settle();
    const shouted = warn.mock.calls
      .map((call) => call.map((arg) => String(arg)).join(" "))
      .some((line) => line.includes("announced as a single button"));
    expect(shouted).toBe(false);
    warn.mockRestore();
  });
});

// ── The schema against the component ─────────────────────────────────────────

describe("the schema is the component's, not the panel's", () => {
  it("opens every field on the value the kit itself defaults it to", () => {
    const documented: Record<string, string> = {
      size: '"sm"',
      iconSize: '"sm"',
      padding: '"xs"',
      accent: "true",
      animateAccent: "false",
      actionLayout: '"inline"',
      variant: '"elevated"',
    };
    for (const [prop, literal] of Object.entries(documented)) {
      expect(COMPONENT_SOURCE).toContain(`${prop} = ${literal}`);
      expect(String(defaultOf(prop))).toBe(literal.replace(/"/g, ""));
    }
    expect(COMPONENT_SOURCE).toContain("corner = DEFAULT_SURFACE_CORNER");
    expect(defaultOf("corner")).toBe("rounded-md");
    expect(defaultOf("loading")).toBe(false);
    expect(defaultOf("disabled")).toBe(false);
    expect(defaultOf("skeletonLines")).toBe(3);
    expect(defaultOf("raisedSurface")).toBe(false);
  });

  it("keeps the content lines printed because the stage fills them", () => {
    for (const id of ["title", "subtitle", "description"]) {
      const field = fieldOf(id);
      expect(field.kind).toBe("text");
      expect(field.docDefault).toBe("");
      expect(String(field.default).length).toBeGreaterThan(8);
    }
  });

  it("lists the levers, and they are the ones with no prop of their own", () => {
    expect([...ACTION_PANEL_LEVER_IDS].sort()).toEqual(
      ["actionCount", "onClick", "richTitle", "showActions"].sort(),
    );
    for (const id of ACTION_PANEL_LEVER_IDS) expect(fieldOf(id).prop).toBeNull();
  });

  it("gives every field a group that exists, and a label worth clicking", () => {
    const groups = ACTION_PANEL_CONFIG.groups.map((group) => group.id);
    for (const id of ACTION_PANEL_FIELD_IDS) {
      const field = fieldOf(id);
      expect(groups).toContain(field.group);
      expect(field.label.length).toBeGreaterThan(2);
      expect(hasCitation(field.label)).toBe(false);
    }
  });

  it("asks for the activation to be counted by the kit's own guard", () => {
    expect(PANEL_SOURCE).toContain("isClickOwnedByDescendant(sectionRef.current");
    expect(INTERACTIVE_SOURCE).toContain("role=\"button\"");
    expect(PANEL_SOURCE).toContain('event.key !== "Enter" && event.key !== " "');
  });
});
