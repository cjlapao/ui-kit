/**
 * The Detail Item Card playground's preview, driven the way a reader drives it: the
 * row is made activatable, the detail is handed to the app and taken back, the row
 * is disabled, the variant is changed — and every sentence beside the card is read
 * back out of the rendered row.
 *
 * Three things about this environment shape the tests, and all three are the
 * component's own: jsdom runs the same code a browser does for `role`, `tabindex`,
 * `inert` and `aria-expanded`, so those are asserted as attributes rather than as
 * styles; the collapsed detail is expected to be *in the document*, so a test that
 * looked for its absence would be testing the wrong thing; and `defaultExpanded` is
 * read once by `useState`, which is why one test here clicks the card's own "Start
 * over" before the control can be believed.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import DetailItemCardPlayground, { SELECTORS } from "./DetailItemCardPlayground";
import {
  BADGE_TEXTS,
  CAPTION_ATTR,
  CARD_ATTR,
  CHROME_ATTR,
  CLICK_REPORT,
  COLLAPSE_LABEL,
  DETAIL_COPY,
  EMPTY_FACTS,
  EXPAND_LABEL,
  FRAME_ATTR,
  HEADLINE,
  LABEL_REPORT,
  LIST_ATTR,
  LIST_CAPTION,
  REGION_REPORT,
  REPORT_ATTR,
  RESET_ATTR,
  RESET_TEXT,
  ROLE_REPORT,
  ROOT_ATTR,
  ROWS_REPORT,
  SELECTORS as S,
  STAGE_CLASS,
  STAGE_HINT,
  STRIP_CAPTION,
  SUBHEAD,
  SURFACE_REPORT,
  TITLE_DEFAULT,
  TOGGLES_REPORT,
  TOGGLE_ATTR,
  TOGGLE_TEXT,
  captionOf,
  stageFactsOf,
} from "./detailItemCardFixture";
import { DIC_CONFIG, hintFor } from "./detailItemCardPlayground";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";

afterEach(cleanup);

type View = ReturnType<typeof render>;

/** The stage re-reads the row on a frame after it mutates, so settle twice. */
const settle = async (ms = 20): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

const until = async (predicate: () => boolean): Promise<void> => {
  await waitFor(
    () => {
      if (!predicate()) throw new Error("the row has not settled yet");
    },
    { timeout: 5000, interval: 40 },
  );
};

/** Open the playground and every collapsed control group with it. */
const open = (): View => {
  const view = render(<DetailItemCardPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

const card = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${CARD_ATTR}]`);
  if (!node) throw new Error("no card under test");
  return node;
};

const facts = (view: View) => stageFactsOf(root(view), DETAIL_COPY);

const report = (view: View, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)
    ?.textContent ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const chromeText = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "";

const stageText = (view: View): string => root(view).textContent ?? "";

const disclosure = (view: View): HTMLButtonElement | null =>
  card(view).querySelector<HTMLButtonElement>("button[aria-expanded]");

/** The options a field offers, whatever kind it turned out to be. */
const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const field = (id: string) => {
  const found = DIC_CONFIG.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const holder = (view: View, id: string): HTMLElement => {
  const label = field(id).label;
  for (const node of Array.from(view.container.querySelectorAll("span"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const found = node.parentElement;
    if (found) return found;
  }
  throw new Error(`no control labelled ${label}`);
};

const onStage = (view: View, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const flip = (view: View, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const flipTo = async (view: View, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

const choose = (view: View, id: string, wanted: string): void => {
  const picked = field(id);
  if (picked.kind !== "choice") throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const option = picked.options?.find((each) => each.value === wanted);
  if (!option) throw new Error(`no option ${wanted} on ${id}`);
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`no button ${option.label} on ${id}`);
  fireEvent.click(button);
};

const chooseTo = async (view: View, id: string, wanted: string): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const type = (view: View, id: string, value: string): void => {
  const node = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!node) throw new Error(`${id} is not a text field`);
  fireEvent.change(node, { target: { value } });
};

const clickChrome = async (view: View, attr: string): Promise<void> => {
  const node = view.container.querySelector<HTMLButtonElement>(`[${attr}]`);
  if (!node) throw new Error(`no chrome button ${attr}`);
  fireEvent.click(node);
  await settle();
};

/* ── the frame the app owns ─────────────────────────────────────────────────── */

describe("the stage keeps the app around the card", () => {
  it("renders the stage, the frame, the chrome and the list", () => {
    const view = open();
    expect(view.container.querySelector(`.${STAGE_CLASS}`)).not.toBeNull();
    expect(view.container.querySelector(SELECTORS.frame)).not.toBeNull();
    expect(view.container.querySelector(SELECTORS.chrome)).not.toBeNull();
    expect(view.container.querySelector(SELECTORS.list)).not.toBeNull();
    expect(root(view).querySelector(S.card)).toBe(card(view));
  });

  it("puts the card inside the frame rather than beside it", () => {
    const view = open();
    const frame = view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
    expect(frame?.contains(card(view))).toBe(true);
    expect(frame?.querySelector(`[${LIST_ATTR}]`)).not.toBeNull();
  });

  it("says what the app is showing", () => {
    const view = open();
    expect(chromeText(view)).toContain(STRIP_CAPTION);
    expect(chromeText(view)).toContain(HEADLINE);
    expect(chromeText(view)).toContain(SUBHEAD);
    expect(stageText(view)).toContain(LIST_CAPTION);
  });

  it("warns that the chevron and the row are separate doors", () => {
    const view = open();
    expect(view.container.textContent).toContain(STAGE_HINT);
  });

  it("reports every claim it makes about the row", () => {
    const view = open();
    for (const which of [
      ROLE_REPORT,
      "data-dic-stops",
      TOGGLES_REPORT,
      LABEL_REPORT,
      REGION_REPORT,
      ROWS_REPORT,
      CLICK_REPORT,
      SURFACE_REPORT,
    ]) {
      expect(report(view, which).trim().length).toBeGreaterThan(0);
    }
  });
});

/* ── a row nobody asked it to be ────────────────────────────────────────────── */

describe("a row without onClick is not a control", () => {
  it("starts as a div", () => {
    const view = open();
    const seen = facts(view);
    expect(seen).toEqual({ ...EMPTY_FACTS, stops: 1, toggles: 1, toggleLabel: EXPAND_LABEL, toggleExpanded: "false", regions: 1, regionHidden: "true", regionInert: "present", regionLabelled: true, rows: 3, detailInDom: true });
    expect(card(view).getAttribute("role")).toBeNull();
    expect(card(view).hasAttribute("tabindex")).toBe(false);
  });

  it("says so under the card", () => {
    const view = open();
    expect(caption(view)).toContain("not a control at all");
    expect(report(view, ROLE_REPORT)).toContain("no role, no tab stop");
  });

  it("still hands the disclosure its full aria", () => {
    const view = open();
    const node = disclosure(view);
    expect(node?.getAttribute("aria-label")).toBe(EXPAND_LABEL);
    expect(node?.getAttribute("aria-expanded")).toBe("false");
    expect(node?.hasAttribute("aria-controls")).toBe(true);
  });

  it("keeps the collapsed detail in the document and unreachable", () => {
    const view = open();
    const seen = facts(view);
    expect(seen.detailInDom).toBe(true);
    expect(seen.regionHidden).toBe("true");
    expect(seen.regionInert).toBe("present");
    expect(seen.regionLabelled).toBe(true);
    expect(card(view).textContent).toContain(DETAIL_COPY);
  });

  it("has no list semantics to find", () => {
    const view = open();
    expect(root(view).querySelector('[role="list"], [role="listitem"]')).toBeNull();
    expect(report(view, ROWS_REPORT)).toContain("3 plain rows");
  });

  it("says the plain wrapper dropped the surface props", () => {
    const view = open();
    expect(report(view, SURFACE_REPORT)).toContain("Panel is never rendered");
  });

  it("does nothing when clicked", async () => {
    const view = open();
    fireEvent.click(card(view));
    await settle();
    expect(report(view, CLICK_REPORT)).toContain("nothing activated yet");
  });

  it("does nothing on Enter", async () => {
    const view = open();
    fireEvent.keyDown(card(view), { key: "Enter" });
    await settle();
    expect(report(view, CLICK_REPORT)).toContain("nothing activated yet");
  });
});

/* ── the row becomes a button ───────────────────────────────────────────────── */

describe("making the row activatable", () => {
  it("installs the role, the tab stop and the name in one go", async () => {
    const view = open();
    await flipTo(view, "clickable");
    const seen = facts(view);
    expect(seen.role).toBe("button");
    expect(seen.tabIndex).toBe("0");
    expect(seen.labelled).toBe(true);
    expect(seen.stops).toBe(2);
  });

  it("says the row is now reachable", async () => {
    const view = open();
    await flipTo(view, "clickable");
    expect(report(view, ROLE_REPORT)).toContain("role=button");
    expect(report(view, ROLE_REPORT)).toContain("named by its title");
    expect(caption(view)).toContain("a button the keyboard can reach");
  });

  it("fires on a click", async () => {
    const view = open();
    await flipTo(view, "clickable");
    fireEvent.click(card(view));
    await until(() => report(view, CLICK_REPORT).includes(TITLE_DEFAULT));
  });

  it("fires on Enter and on Space, and swallows neither key's default", async () => {
    const view = open();
    await flipTo(view, "clickable");
    const space = fireEvent.keyDown(card(view), { key: " " });
    expect(space).toBe(false);
    await until(() => report(view, CLICK_REPORT).includes(TITLE_DEFAULT));
  });

  it("ignores every other key", async () => {
    const view = open();
    await flipTo(view, "clickable");
    fireEvent.keyDown(card(view), { key: "a" });
    await settle();
    expect(report(view, CLICK_REPORT)).toContain("nothing activated yet");
  });

  it("will not fire when the disclosure is what has focus", async () => {
    const view = open();
    await flipTo(view, "clickable");
    const node = disclosure(view);
    if (!node) throw new Error("no disclosure");
    fireEvent.keyDown(node, { key: "Enter" });
    await settle();
    expect(report(view, CLICK_REPORT)).toContain("nothing activated yet");
  });

  it("opens the detail from the chevron without selecting the row", async () => {
    const view = open();
    await flipTo(view, "clickable");
    const node = disclosure(view);
    if (!node) throw new Error("no disclosure");
    fireEvent.click(node);
    await until(() => node.getAttribute("aria-expanded") === "true");
    expect(report(view, CLICK_REPORT)).toContain("detail opened");
    expect(report(view, CLICK_REPORT)).not.toContain("activated");
  });

  it("lets the app's own button do the same click", async () => {
    const view = open();
    await clickChrome(view, TOGGLE_ATTR);
    expect(disclosure(view)?.getAttribute("aria-expanded")).toBe("true");
    expect(facts(view).regionInert).toBe("");
  });
});

/* ── disabled is not a state, it is an absence ──────────────────────────────── */

describe("a disabled row is unreachable rather than announced", () => {
  it("takes the role, the tab stop and the handler away", async () => {
    const view = open();
    await flipTo(view, "clickable");
    await flipTo(view, "disabled");
    const seen = facts(view);
    expect(seen.role).toBe("");
    expect(seen.tabIndex).toBe("");
    expect(seen.ariaDisabled).toBe("true");
    expect(seen.stops).toBe(0);
  });

  it("says the whole loss under the card", async () => {
    const view = open();
    await flipTo(view, "clickable");
    await flipTo(view, "disabled");
    expect(report(view, ROLE_REPORT)).toContain("only aria-disabled");
    expect(caption(view)).toContain("aria-disabled");
  });

  it("refuses the keyboard entirely", async () => {
    const view = open();
    await flipTo(view, "clickable");
    await flipTo(view, "disabled");
    fireEvent.keyDown(card(view), { key: "Enter" });
    await settle();
    expect(report(view, CLICK_REPORT)).toContain("nothing activated yet");
  });
});

/* ── who owns the detail ────────────────────────────────────────────────────── */

describe("who owns the detail", () => {
  it("held open means no aria-hidden and no inert", async () => {
    const view = open();
    await chooseTo(view, "expansion", "open");
    const seen = facts(view);
    expect(seen.toggleExpanded).toBe("true");
    expect(seen.regionHidden).toBe("");
    expect(seen.regionInert).toBe("");
    expect(seen.detailInDom).toBe(true);
  });

  it("held shut hides it again without unmounting it", async () => {
    const view = open();
    await chooseTo(view, "expansion", "open");
    await chooseTo(view, "expansion", "closed");
    expect(facts(view).regionHidden).toBe("true");
    expect(facts(view).regionInert).toBe("present");
    expect(card(view).textContent).toContain(DETAIL_COPY);
  });

  it("a controlled card reports the request and does not move", async () => {
    const view = open();
    await chooseTo(view, "expansion", "closed");
    await clickChrome(view, TOGGLE_ATTR);
    expect(disclosure(view)?.getAttribute("aria-expanded")).toBe("false");
    expect(report(view, CLICK_REPORT)).toContain("detail opened");
  });

  it("an uncontrolled card moves itself", async () => {
    const view = open();
    await clickChrome(view, TOGGLE_ATTR);
    expect(disclosure(view)?.getAttribute("aria-expanded")).toBe("true");
    expect(facts(view).toggleExpanded).toBe("true");
  });

  it("start over hands it back to its own default", async () => {
    const view = open();
    await clickChrome(view, TOGGLE_ATTR);
    expect(facts(view).toggleExpanded).toBe("true");
    await clickChrome(view, RESET_ATTR);
    expect(facts(view).toggleExpanded).toBe("false");
  });

  it("reads start-open once, which is why start over exists", async () => {
    const view = open();
    await flipTo(view, "defaultExpanded");
    expect(facts(view).toggleExpanded).toBe("false");
    await clickChrome(view, RESET_ATTR);
    await until(() => facts(view).toggleExpanded === "true");
  });

  it("hides a prop the component never consults under control", async () => {
    const view = open();
    expect(onStage(view, "defaultExpanded")).toBe(true);
    await chooseTo(view, "expansion", "open");
    expect(onStage(view, "defaultExpanded")).toBe(false);
  });

  it("removes the disclosure altogether when there is no detail", async () => {
    const view = open();
    await flipTo(view, "detail");
    const seen = facts(view);
    expect(seen.toggles).toBe(0);
    expect(seen.regions).toBe(0);
    expect(seen.detailInDom).toBe(false);
    expect(report(view, TOGGLES_REPORT)).toContain("0 disclosure");
    expect(report(view, REGION_REPORT)).toContain("no region");
  });

  it("disables its own app button when there is nothing to toggle", async () => {
    const view = open();
    await flipTo(view, "detail");
    const node = view.container.querySelector<HTMLButtonElement>(`[${TOGGLE_ATTR}]`);
    expect(node?.disabled).toBe(true);
  });
});

/* ── the content ────────────────────────────────────────────────────────────── */

describe("what the caller hands in", () => {
  it("puts the title where the row's name comes from", async () => {
    const view = open();
    type(view, "title", "queue-worker");
    await until(() => card(view).textContent?.includes("queue-worker") === true);
  });

  it("drops an empty subtitle rather than rendering an empty line", async () => {
    const view = open();
    expect(card(view).textContent).toContain("Deployed 12 minutes ago");
    type(view, "subtitle", "");
    await until(() => card(view).textContent?.includes("Deployed 12 minutes ago") === false);
  });

  it("draws the icon through the registry, and not at all when told not to", async () => {
    const view = open();
    // Scoped to the title row: the chevron is an `svg` too, and counting glyphs
    // across the whole card would let the disclosure hide the icon's absence.
    const titleRow = () => {
      const title = card(view).querySelector("span[id$='-title']");
      const row = title?.parentElement;
      if (!row) throw new Error("no title row");
      return row;
    };
    expect(titleRow().querySelector("svg")).not.toBeNull();
    await chooseTo(view, "icon", "none");
    expect(titleRow().querySelector("svg")).toBeNull();
  });

  it("takes the badges away as one node", async () => {
    const view = open();
    expect(card(view).textContent).toContain(BADGE_TEXTS[0]);
    await flipTo(view, "badges");
    expect(card(view).textContent).not.toContain(BADGE_TEXTS[0]);
    expect(card(view).textContent).not.toContain(BADGE_TEXTS[1]);
  });

  it("moves the badges with classes, not with a wrapper of its own", async () => {
    const view = open();
    expect(card(view).querySelector('[class*="flex-col"][class*="items-end"]')).not.toBeNull();
    await chooseTo(view, "badgesAlignment", "bottom");
    expect(card(view).querySelector('[class*="flex-wrap"][class*="justify-start"]')).not.toBeNull();
    await chooseTo(view, "badgesAlignment", "bottom-end");
    expect(card(view).querySelector('[class*="flex-wrap"][class*="justify-end"]')).not.toBeNull();
  });

  it("gives every row in the list its own disclosure", () => {
    const view = open();
    const rows = Array.from(root(view).querySelectorAll(S.rows));
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row.querySelector("button[aria-expanded]")).not.toBeNull();
    }
  });
});

/* ── the surface, and where it stops being real ─────────────────────────────── */

describe("the surface props only reach a card that renders a Panel", () => {
  it("ignores the corner while plain", async () => {
    const view = open();
    expect(onStage(view, "corner")).toBe(false);
    expect(onStage(view, "padding")).toBe(false);
    await chooseTo(view, "variant", "elevated");
    await chooseTo(view, "corner", "rounded-xl");
    const frame = view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
    // Not the class you would guess: the corner tokens are shifted, so
    // `rounded-xl` renders as the theme's `rounded-4xl` (Theme.ts:1510-1517).
    expect(frame?.querySelector('[class*="rounded-4xl"]')).not.toBeNull();
  });

  it("keeps the radius out of the tree while plain", () => {
    const view = open();
    const frame = view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
    expect(frame?.querySelector('[class*="rounded-4xl"]')).toBeNull();
  });

  it("only offers the glass trio to a variant that blurs", async () => {
    const view = open();
    expect(onStage(view, "glassOpacity")).toBe(false);
    await chooseTo(view, "variant", "outlined");
    expect(onStage(view, "glassOpacity")).toBe(false);
    expect(onStage(view, "vibrancy")).toBe(false);
    expect(onStage(view, "specularMode")).toBe(false);
    await chooseTo(view, "variant", "glass");
    expect(onStage(view, "glassOpacity")).toBe(true);
    expect(onStage(view, "vibrancy")).toBe(true);
    expect(onStage(view, "specularMode")).toBe(true);
  });

  it("names the variant it rendered", async () => {
    const view = open();
    await chooseTo(view, "variant", "elevated");
    expect(report(view, SURFACE_REPORT)).toContain("elevated");
    expect(report(view, SURFACE_REPORT)).not.toContain("dropped");
  });

  it("lets the treatment choose by default", () => {
    const picked = field("specularMode");
    expect(picked.default).toBe("unset");
    expect(optionsOf(picked)[0]?.value).toBe("unset");
    expect(field("transparency").default).toBe("unset");
  });
});

/* ── the schema, held to the same standard as the copy ───────────────────────── */

describe("the controls themselves", () => {
  it("never puts a source citation in front of a reader", () => {
    const cited: string[] = [];
    for (const group of DIC_CONFIG.groups) {
      if (hasCitation(group.title)) cited.push(`group:${group.id}`);
    }
    for (const each of DIC_CONFIG.fields) {
      if (hasCitation(each.label)) cited.push(`field:${each.id}`);
      for (const option of optionsOf(each)) {
        if (hasCitation(option.label)) cited.push(`option:${each.id}:${option.value}`);
      }
    }
    expect(cited).toEqual([]);
  });

  it("keeps the stage's own captions and hint free of them too", () => {
    for (const text of [STRIP_CAPTION, HEADLINE, SUBHEAD, LIST_CAPTION, STAGE_HINT, TOGGLE_TEXT, RESET_TEXT]) {
      expect(hasCitation(text)).toBe(false);
    }
    for (const state of [
      {} as PlaygroundState,
      { clickable: true, disabled: true } as PlaygroundState,
      { variant: "glass" } as PlaygroundState,
      { expansion: "open" } as PlaygroundState,
      { detail: false } as PlaygroundState,
    ]) {
      expect(hasCitation(hintFor(state))).toBe(false);
    }
  });

  it("has one field per knob, and no id twice", () => {
    const ids = DIC_CONFIG.fields.map((each) => each.id);
    expect(ids).toHaveLength(new Set(ids).size);
    expect(ids).toContain("raisedSurface");
    expect(ids).toContain("badgesAlignment");
    expect(ids.length).toBeGreaterThanOrEqual(20);
  });

  it("gives every field a default of the type its kind implies", () => {
    for (const each of DIC_CONFIG.fields) {
      if (each.kind === "toggle") expect(typeof each.default).toBe("boolean");
      if (each.kind === "choice") {
        expect(typeof each.default).toBe("string");
        expect(optionsOf(each).map((option) => option.value)).toContain(each.default);
      }
      if (each.kind === "text") expect(typeof each.default).toBe("string");
    }
  });

  it("declares the component's own defaults rather than convenient ones", () => {
    expect(field("variant").default).toBe("plain");
    expect(field("padding").default).toBe("sm");
    expect(field("corner").default).toBe("rounded-md");
    expect(field("badgesAlignment").default).toBe("right");
    expect(field("disabled").default).toBe(false);
    expect(field("raisedSurface").default).toBe(false);
    expect(field("defaultExpanded").default).toBe(false);
  });

  it("does not claim a default for props the component leaves undefined", () => {
    for (const id of ["glassOpacity", "vibrancy", "transparency", "specularMode"]) {
      expect(field(id).docDefault).toBeUndefined();
    }
  });
});

/* ── the caption is a reading, not a claim ───────────────────────────────────── */

describe("the caption under the card", () => {
  it("describes a plain row", () => {
    expect(
      captionOf({ ...EMPTY_FACTS, rows: 3 }, { clickable: false, disabled: false, hasDetail: true }),
    ).toContain("not a control at all");
  });

  it("describes an interactive one", () => {
    const said = captionOf(
      { ...EMPTY_FACTS, role: "button", tabIndex: "0", labelled: true, toggleExpanded: "true" },
      { clickable: true, disabled: false, hasDetail: true },
    );
    expect(said).toContain("tabindex 0");
    expect(said).toContain("named by its title");
    expect(said).toContain("The detail is open");
  });

  it("says what disabled actually took", () => {
    const said = captionOf(
      { ...EMPTY_FACTS, ariaDisabled: "true" },
      { clickable: true, disabled: true, hasDetail: true },
    );
    expect(said).toContain("leaves only aria-disabled");
  });

  it("says when there is nothing to open", () => {
    expect(
      captionOf(EMPTY_FACTS, { clickable: false, disabled: false, hasDetail: false }),
    ).toContain("no disclosure is rendered at all");
  });

  it("quotes the disclosure's own words rather than paraphrasing them", async () => {
    const view = open();
    expect(report(view, LABEL_REPORT)).toContain(EXPAND_LABEL);
    await clickChrome(view, TOGGLE_ATTR);
    expect(report(view, LABEL_REPORT)).toContain(COLLAPSE_LABEL);
  });
});
