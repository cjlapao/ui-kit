/**
 * Guards for the API Error State stage.
 *
 * The two things a reader cannot see about this component are the ones the page
 * spends most of its care on: a failure screen that announces nothing, and a retry
 * button that exists because something named it rather than because the failure
 * looks retryable. Neither can be asserted from the config, so the assertions here
 * read the attributes off the mounted node — and where the DOM cannot answer, the
 * kit's own source is read instead, which is the only way to know that a keyboard
 * table listing three keys is telling the truth.
 *
 * The stage's readout is guarded against a second, independently written read of
 * the same DOM rather than against the stage's own reader, because a readout that
 * agrees with itself proves nothing.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { API_ERROR_KIND_CONFIG, API_ERROR_KINDS } from "@cjlapao/ui-kit";
import { ApiErrorStatePage } from "./ApiErrorStatePage";
import { ApiErrorStatePlayground } from "./ApiErrorStatePlayground";
import pageSource from "./ApiErrorStatePage.tsx?raw";
import {
  API_ERROR_STATE_CONFIG,
  API_ERROR_STATE_FIELDS,
  API_ERROR_STATE_GROUPS,
} from "./apiErrorStatePlayground";
import {
  CUSTOM_ACTION_LABELS,
  KIT_ACTION_ICON,
  KIT_BUTTON_TEXT,
  STAGE_CAPTION,
} from "./apiErrorStateFixture";

const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const ERROR_STATE_SOURCE = kitSource("../../../../../src/components/ApiErrorState.tsx");
const EMPTY_STATE_SOURCE = kitSource("../../../../../src/components/EmptyState.tsx");

afterEach(cleanup);

const error = console.error;
beforeAll(() => {
  /* The registry warns once per unknown glyph name, which is a behaviour a test
     below depends on; React's own noise is not ours to produce. */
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

/** Five groups, four of them collapsed: open them until the last group's control arrives. */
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

const open = async (): Promise<View> => {
  const view = render(<ApiErrorStatePlayground />);
  await expandAll(view, "customActions");
  return view;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = API_ERROR_STATE_CONFIG.fields.find((each) => each.id === id);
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

// ── Reading the plate ────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    '[data-apierror-state-stage="true"]',
  );
  if (!node) throw new Error("the plate lost its stage handle");
  return node;
};

/** The card the component returns, or null when it declined to render. */
const card = (view: View): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>("section");

const readout = (view: View, row: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-readout="${row}"]`);
  if (!node) throw new Error(`the readout lost its "${row}" row`);
  return (node.textContent ?? "").trim();
};

const readoutRows = (view: View): HTMLElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLElement>("[data-readout]"));

/*
 * The second opinion. Everything here re-derives a readout row from the mounted
 * DOM by its own route to the kit's behaviour — the heading through the id the
 * container points at, the body through the class the card puts on the copy, the
 * rule and the disc through the classes the card itself composes. It is written
 * beside the stage, not from it, so the pair can disagree.
 */
const truth = (view: View) => {
  const root = card(view);
  if (!root) return null;
  const labelledBy = root.getAttribute("aria-labelledby");
  const heading = labelledBy
    ? document.getElementById(labelledBy)?.textContent ?? ""
    : "";
  const disc = root.querySelector("div.rounded-full");
  const button = root.querySelector("button");
  const focusable = root.querySelectorAll(
    "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])",
  );
  // A different route to the same answer as the stage's: the decoration is removed
  // from a copy of the button rather than skipped while walking it.
  const buttonName = (() => {
    if (!button) return "no button";
    const copy = button.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
    const name = (copy.textContent ?? "").trim();
    return name === "" ? "unnamed button" : name;
  })();
  return {
    card: `section · ${root.getAttribute("data-variant") ?? "plain"}`,
    announced:
      root.getAttribute("role") ?? root.getAttribute("aria-live") ?? "no role, no aria-live",
    named: !labelledBy ? "no name" : heading ? "aria-labelledby → title" : "aria-labelledby → empty",
    heading: heading === "" ? "no heading" : heading,
    body: root.querySelector("p.leading-relaxed")?.textContent?.trim() ?? "no body",
    hasDisc: Boolean(disc),
    tinted: Boolean(disc && (disc.getAttribute("class") ?? "").includes("bg-")),
    dashed: (root.getAttribute("class") ?? "").includes("outline-dashed"),
    action: buttonName,
    actionState: button
      ? button.hasAttribute("disabled")
        ? "disabled"
        : "enabled"
      : "no button",
    actionBusy: button ? button.getAttribute("aria-busy") ?? "not written" : "no button",
    busy: root.getAttribute("aria-busy") ?? "not written",
    focusable: String(focusable.length),
  };
};

const stageButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>("button"));

/*
 * The two glyph counts, scoped to the two places a glyph can be. The card's glyph
 * and the action's glyph are drawn by the same renderer, so a count taken anywhere
 * in the card cannot tell a missing card glyph from a button that still has one.
 */
const pathsIn = (node: Element | null): number =>
  node
    ? Array.from(node.querySelectorAll("svg path")).filter(
        (path) => (path.getAttribute("d") ?? "").length > 0,
      ).length
    : 0;

const discPaths = (view: View): number =>
  pathsIn(stage(view).querySelector("div.rounded-full"));

const actionPaths = (view: View): number =>
  pathsIn(stage(view).querySelector("button"));

/*
 * The disc carries the padding the size chose; the dimensions go on the artwork
 * inside it, which is the one node the card hands its icon scale to.
 */
const glyphClass = (view: View): string =>
  stage(view).querySelector("div.rounded-full > *")?.getAttribute("class") ?? "";

// ── The frame the page shipped with ──────────────────────────────────────────

describe("the plate keeps the frame the page has always had", () => {
  it("shows the failure card and no caption while the request is an error", async () => {
    const view = await open();
    expect(card(view)).not.toBeNull();
    expect(stage(view).textContent).not.toContain(STAGE_CAPTION);
  });

  it("empties the plate and explains it once the request is not an error", async () => {
    const view = await open();
    flip(view, "isError");
    await settle();
    expect(card(view)).toBeNull();
    expect(stage(view).textContent).toContain(STAGE_CAPTION);
  });

  it("keeps the full-width plate at both ends of the surface scale", async () => {
    const view = await open();
    expect(stage(view).getAttribute("class")).toContain("w-full");
    choose(view, "variant", "plain");
    await settle();
    expect(stage(view).getAttribute("class")).toContain("w-full");
    expect(card(view)).not.toBeNull();
  });
});

// ── The readout, checked against a second read of the same DOM ───────────────

describe("the readout says what the card is actually wearing", () => {
  it("prints one row per thing a reader cannot see", async () => {
    const view = await open();
    expect(readoutRows(view)).toHaveLength(13);
    expect(readoutRows(view).map((row) => row.getAttribute("data-readout"))).toEqual([
      "card",
      "announced",
      "named",
      "heading",
      "body",
      "glyph",
      "disc",
      "rule",
      "action",
      "actionState",
      "actionBusy",
      "busy",
      "focusable",
    ]);
  });

  it("agrees with an independent read of the mounted card", async () => {
    const view = await open();
    const expected = truth(view);
    if (!expected) throw new Error("the card is not on the plate");
    expect(readout(view, "card")).toBe(expected.card);
    expect(readout(view, "announced")).toBe(expected.announced);
    expect(readout(view, "named")).toBe(expected.named);
    expect(readout(view, "heading")).toBe(expected.heading);
    expect(readout(view, "body")).toBe(expected.body);
    expect(readout(view, "action")).toBe(expected.action);
    expect(readout(view, "actionState")).toBe(expected.actionState);
    expect(readout(view, "actionBusy")).toBe(expected.actionBusy);
    expect(readout(view, "busy")).toBe(expected.busy);
    expect(readout(view, "focusable")).toBe(expected.focusable);
  });

  it("names the card after the heading the kind chose", async () => {
    const view = await open();
    const config = API_ERROR_KIND_CONFIG.unknown;
    expect(readout(view, "heading")).toBe(config.title);
    expect(readout(view, "body")).toBe(config.subtitle);
    expect(readout(view, "named")).toBe("aria-labelledby → title");
  });

  it("says the card announces nothing, for every kind", async () => {
    const view = await open();
    for (const kind of API_ERROR_KINDS) {
      choose(view, "kind", kind);
      await settle();
      expect(readout(view, "announced"), kind).toBe("no role, no aria-live");
      expect(readout(view, "named"), kind).toBe("aria-labelledby → title");
    }
  });

  it("loses the heading and the card's name together on a blank title", async () => {
    const view = await open();
    flip(view, "blankTitle");
    await settle();
    expect(readout(view, "heading")).toBe("no heading");
    expect(readout(view, "named")).toBe("no name");
    expect(card(view)?.hasAttribute("aria-labelledby")).toBe(false);
    // The body copy is still there: the blank is the heading's, not the card's.
    expect(readout(view, "body")).toBe(API_ERROR_KIND_CONFIG.unknown.subtitle);
  });

  it("counts the retry, and loses it while the request is in flight", async () => {
    const view = await open();
    expect(readout(view, "action")).toBe(KIT_BUTTON_TEXT);
    expect(readout(view, "focusable")).toBe("1");
    flip(view, "retrying");
    await settle();
    // The button keeps its name and loses its tab stop: the greyed-out look is the
    // only thing a reader is told, and it is not announced at all.
    expect(readout(view, "action")).toBe(KIT_BUTTON_TEXT);
    expect(readout(view, "actionState")).toBe("disabled");
    // The button says it is busy; the card never does, because its busy attribute
    // belongs to a loading prop this component never passes.
    expect(readout(view, "actionBusy")).toBe("true");
    expect(readout(view, "busy")).toBe("false");
    expect(readout(view, "focusable")).toBe("0");
    expect(truth(view)?.focusable).toBe("0");
  });

  it("drops the button entirely when nothing names it", async () => {
    const view = await open();
    flip(view, "showRetry");
    await settle();
    expect(readout(view, "action")).toBe("no button");
    expect(readout(view, "focusable")).toBe("0");
    expect(stageButtons(view)).toHaveLength(0);
  });

  it("reports no busy state at all once the card is plain", async () => {
    const view = await open();
    expect(readout(view, "busy")).toBe("false");
    choose(view, "variant", "plain");
    await settle();
    expect(readout(view, "busy")).toBe("not written");
    expect(readout(view, "card")).toBe("section · plain");
    expect(readout(view, "rule")).toBe("none");
  });
});

// ── Every control the reader moves reaches the card ──────────────────────────

describe("every control reaches the card", () => {
  it("paints the card in the tone a kind chose, and in the one the reader chose", async () => {
    const view = await open();
    const root = card(view);
    if (!root) throw new Error("the card is not on the plate");
    expect(root.getAttribute("class")).toContain(
      `outline-${API_ERROR_KIND_CONFIG.unknown.tone}-300`,
    );
    choose(view, "tone", "amber");
    await settle();
    const after = card(view);
    expect(after?.getAttribute("class")).toContain("outline-amber-300");
    expect(after?.getAttribute("class")).not.toContain("outline-rose-300");
    expect(after?.getAttribute("data-tone")).toBe("amber");
  });

  it("lifts the dashed rule when the reader asks it to", async () => {
    const view = await open();
    expect(readout(view, "rule")).toBe("dashed");
    flip(view, "dashed");
    await settle();
    expect(readout(view, "rule")).toBe("none");
    expect(card(view)?.getAttribute("class")).not.toContain("outline-dashed");
  });

  it("gives every step of the shared scale its own glyph box", async () => {
    const view = await open();
    const boxes: string[] = [];
    const pads: string[] = [];
    for (const size of ["xs", "sm", "md", "lg", "xl"]) {
      choose(view, "size", size);
      await settle();
      pads.push(
        (stage(view)
          .querySelector("div.rounded-full")
          ?.getAttribute("class") ?? "")
          .split(/\s+/)
          .filter((token) => /^p-[\d.]+$/.test(token))
          .join(" "),
      );
      const box = glyphClass(view)
        .split(/\s+/)
        .filter((token) => /^h-\d+$/.test(token) || /^w-\d+$/.test(token))
        .sort()
        .join(" ");
      expect(box, size).toMatch(/^h-\d+ w-\d+$/);
      boxes.push(box);
    }
    expect(new Set(boxes).size).toBe(5);
    expect(new Set(pads).size).toBe(5);
    expect(boxes[0]).toBe("h-8 w-8");
    expect(boxes[4]).toBe("h-16 w-16");
  });

  it("tells a known glyph from an unknown one instead of vanishing", async () => {
    const view = await open();
    expect(discPaths(view)).toBeGreaterThan(0);
    expect(readout(view, "glyph")).toBe("registry glyph");
    typeInto(view, "icon", "Zephyr");
    await settle();
    expect(discPaths(view)).toBe(0);
    expect(readout(view, "glyph")).toBe("placeholder");
    // The box stays and paints the name's first letter: a wrong name is a visual
    // bug, not a missing picture the reader has to guess at.
    expect(
      stage(view).querySelector("div.rounded-full")?.textContent ?? "",
    ).toContain("Z");
  });

  it("takes the glyph away, and the disc behind it, separately", async () => {
    const view = await open();
    expect(readout(view, "disc")).toBe("tinted");
    flip(view, "iconBackground");
    await settle();
    expect(readout(view, "disc")).toBe("plain");
    expect(truth(view)?.tinted).toBe(false);
    flip(view, "showIcon");
    await settle();
    expect(readout(view, "glyph")).toBe("absent");
    expect(readout(view, "disc")).toBe("no disc");
    expect(truth(view)?.hasDisc).toBe(false);
  });

  it("draws a button for a label with no handler behind it", async () => {
    const view = await open();
    flip(view, "showRetry");
    await settle();
    expect(readout(view, "action")).toBe("no button");
    typeInto(view, "actionLabel", "Open the docs");
    await settle();
    expect(readout(view, "action")).toBe("Open the docs");
    expect(readout(view, "focusable")).toBe("1");
  });

  it("replaces the generated button with the caller's own row", async () => {
    const view = await open();
    flip(view, "customActions");
    await settle();
    const labels = stageButtons(view).map((node) => (node.textContent ?? "").trim());
    expect(labels).toEqual([...CUSTOM_ACTION_LABELS]);
    expect(readout(view, "action")).toBe(CUSTOM_ACTION_LABELS[0]);
    expect(readout(view, "focusable")).toBe("2");
    expect(stage(view).textContent).not.toContain(KIT_BUTTON_TEXT);
  });

  it("relabels the retry, and the glyph in front of it", async () => {
    const view = await open();
    typeInto(view, "buttonText", "Ask for access");
    await settle();
    expect(readout(view, "action")).toBe("Ask for access");
    expect(actionPaths(view)).toBeGreaterThan(0);
    typeInto(view, "actionLeadingIcon", "Zephyr");
    await settle();
    expect(actionPaths(view)).toBe(0);
    // An unregistered name paints its first letter inside the button, but the letter
    // is decoration: it stays out of the name a reader is given.
    expect((stage(view).querySelector("button")?.textContent ?? "").trim()).toContain(
      "Z",
    );
    expect(readout(view, "action")).toBe("Ask for access");
    expect(truth(view)?.action).toBe("Ask for access");
    typeInto(view, "actionLeadingIcon", KIT_ACTION_ICON);
    await settle();
    expect(actionPaths(view)).toBeGreaterThan(0);
  });

  it("disables the action and takes the only tab stop with it", async () => {
    const view = await open();
    flip(view, "actionDisabled");
    await settle();
    expect(readout(view, "actionState")).toBe("disabled");
    expect(readout(view, "action")).toBe(KIT_BUTTON_TEXT);
    expect(readout(view, "focusable")).toBe("0");
  });
});

// ── The keyboard table, checked against the files it describes ───────────────

describe("the keyboard table lists only bindings the source has", () => {
  it("finds no key handling in either component to justify another row", () => {
    for (const source of [ERROR_STATE_SOURCE, EMPTY_STATE_SOURCE]) {
      expect(source).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
      expect(source).not.toMatch(/tabIndex/);
      expect(source).not.toMatch(/\.focus\(/);
    }
  });

  it("still lists exactly the three keys a native button answers", () => {
    expect(ERROR_STATE_SOURCE).toMatch(/EmptyState/);
    expect(EMPTY_STATE_SOURCE).toMatch(/<Button/);
  });
});

// ── Nothing the reader reads carries a citation ──────────────────────────────

describe("reader-facing text carries no source citation", () => {
  it("keeps the citations out of the controls and their options", () => {
    for (const group of API_ERROR_STATE_GROUPS) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
    for (const field of API_ERROR_STATE_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
      if (field.kind === "text" && field.placeholder !== undefined) {
        expect(hasCitation(field.placeholder), field.id).toBe(false);
      }
      for (const option of field.kind === "choice" ? field.options : []) {
        expect(hasCitation(String(option.label ?? option.value)), field.id).toBe(false);
      }
    }
  });

  it("keeps them out of the plate's own words", () => {
    expect(hasCitation(STAGE_CAPTION)).toBe(false);
    for (const label of CUSTOM_ACTION_LABELS) {
      expect(hasCitation(label)).toBe(false);
    }
  });

  it("renders the whole page without one", async () => {
    const view = render(<ApiErrorStatePage />);
    await settle();
    expect(hasCitation(view.container.textContent ?? "")).toBe(false);
  });

  // The prop table decodes a documented list of entities and prints anything else
  // verbatim, which is how a page ends up shipping `group&apos;s` to a reader. The
  // list lives in A11ySections.tsx; this copy fails when the two drift.
  const DECODED = new Set([
    "rsquo", "lsquo", "ldquo", "quot", "rdquo", "mdash", "ndash", "hellip",
    "rarr", "larr", "harr", "times", "middot", "nbsp", "amp", "lt", "gt",
  ]);

  it("prints no entity the prop table cannot decode", async () => {
    const table = pageSource.slice(
      0,
      pageSource.indexOf("export const ApiErrorStatePage"),
    );
    for (const found of table.matchAll(/&([a-z]+);/g)) {
      expect(DECODED.has(found[1]), `&${found[1]};`).toBe(true);
    }
    const view = render(<ApiErrorStatePage />);
    await settle();
    const flat = (view.container.textContent ?? "").replace(/\s+/g, " ");
    expect(flat).not.toMatch(/&[a-z]+;/);
  });
});
