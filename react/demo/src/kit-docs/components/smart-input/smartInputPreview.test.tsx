import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { SmartInputPlayground } from "./SmartInputPlayground";
import SmartInputPage from "./SmartInputPage";
import { smartInputConfig } from "./smartInputPlayground";
import {
  ARIA_LABEL,
  CATALOG,
  CUSTOM_VALUES,
  GROUPS,
  FIELD_CLASS,
  FIRST_GROUP,
  MISSING_REPORT,
  PICKER,
  PLACEHOLDER,
  ROWS_REPORT,
  SEED_VALUE,
  STAGE_CLASS,
  TOKENS_REPORT,
  UNRESOLVED_NAME,
  UNRESOLVED_TOKEN,
  VIEW_REPORT,
  missingBadge,
  missingSentence,
  couldNotResolveTitle,
  tokensSentence,
} from "./smartInputFixture";

/**
 * The stage is the page's claim about a value that carries tokens, so these
 * tests read the attributes off the elements the kit itself drew — the preview,
 * the field, the two icon buttons, the badges, the picker portal — rather than
 * trusting that a control exists. jsdom fires no animation, lays no card out
 * and types no keystroke on its own, so nothing here pretends to have seen a
 * pixel; a sentence about what a key does is tested by firing that key.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<SmartInputPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): View => render(<SmartInputPage />);

// ── Stage pieces ────────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const fieldEl = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[class~="${FIELD_CLASS}"]`);
  if (!node) throw new Error("the stage renders no field at all");
  return node;
};

const preview = (view: View): HTMLElement =>
  within(stage(view)).getByRole("button", { name: ARIA_LABEL });

const named = (view: View, name: string): HTMLElement => {
  const node = Array.from(stage(view).querySelectorAll("button")).find(
    (each) => each.getAttribute("aria-label") === name,
  );
  if (!node) throw new Error(`no button in the stage is named "${name}"`);
  return node;
};

const editField = (view: View): HTMLInputElement | HTMLTextAreaElement => {
  const node = within(stage(view)).getByRole("textbox", { name: ARIA_LABEL });
  return node as HTMLInputElement;
};

/** The whole string the kit drew in the mono box under the field. */
const rawValue = (view: View): string =>
  stage(view).querySelector("pre")?.textContent?.trim() ?? "";

const report = (view: View, name: string): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${name}"]`)
    ?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  stage(view)
    .querySelector<HTMLElement>("[data-stage-caption]")
    ?.textContent?.trim() ?? "";

/** Leaf nodes only: a wrapper around the text is the same statement twice. */
const textIn = (view: View, text: string): number =>
  Array.from(stage(view).querySelectorAll("span, div, p, code")).filter(
    (node) => node.childElementCount === 0 && (node.textContent ?? "").trim() === text,
  ).length;

const snapshot = (view: View): string => fieldEl(view).className;

// ── The picker, which is a portal on document.body ──────────────────────────

const pickerHeading = (): HTMLElement | null =>
  Array.from(document.body.querySelectorAll("h3")).find(
    (node) => (node.textContent ?? "").trim() === PICKER.title,
  ) ?? null;

/**
 * The card itself. It carries no `role` — that is one of the page's claims — so
 * the heading is what the tests find their way in by, and the Panel's own
 * `data-tone` is where the surface props land.
 */
const pickerCard = (): HTMLElement | null => {
  const heading = pickerHeading();
  const card = heading?.closest<HTMLElement>("[data-tone]");
  if (!card) return null;
  return card;
};

const pickerScope = (): HTMLElement => {
  const card = pickerCard();
  if (!card) throw new Error("the picker is not open");
  return card;
};

/** The picker's search box, which the kit draws as a plain text input. */
const searchBox = (): HTMLInputElement =>
  within(pickerScope()).getByRole("textbox") as HTMLInputElement;

const pickerButtons = (): HTMLButtonElement[] =>
  Array.from(pickerScope().querySelectorAll<HTMLButtonElement>("button"));

const rowFor = (name: string): HTMLButtonElement => {
  const node = pickerButtons().find(
    (each) => (each.textContent ?? "").includes(name),
  );
  if (!node) throw new Error(`the picker offers no row for "${name}"`);
  return node;
};

const openPicker = (view: View): void => {
  fireEvent.click(named(view, CATALOG.insertVariable));
  if (!pickerHeading()) throw new Error("the + button opened no picker");
};

// ── Controls ────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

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

const controlBox = (view: View, label: string): HTMLElement | undefined => {
  const boxes = labelBoxes(view, label);
  return boxes.find((node) => node.querySelector(CONTROL_ROW)) ?? boxes[0];
};

const fieldBox = (view: View, label: string): HTMLElement => {
  const node = controlBox(view, label);
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

const choose = (view: View, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase() ||
        each.getAttribute("value") === value,
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, { target: { value: option.getAttribute("value") ?? value } });
    return;
  }
  const byText = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
  );
  const byName = Array.from(node.querySelectorAll("button")).find(
    (each) => each.getAttribute("aria-label")?.toLowerCase() === value.toLowerCase(),
  );
  const button = byText ?? byName;
  if (!button) throw new Error(`"${value}" is not an option of "${label}"`);
  fireEvent.click(button);
};

const flip = (view: View, label: string): void => {
  const node = fieldBox(view, label).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch labelled "${label}"`);
  fireEvent.click(node);
};

const typeInto = (view: View, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const box = node.querySelector("input, textarea");
  if (!box) throw new Error(`no text box labelled "${label}"`);
  fireEvent.change(box, { target: { value } });
};

/**
 * jsdom parks the caret at zero unless a range is laid down, and both the
 * autocomplete trigger and the insertion read the caret — so the range is pinned
 * where a real keystroke would leave it before the keystroke is fired.
 */
const typeAtTheEnd = (
  input: HTMLInputElement | HTMLTextAreaElement,
  next: string,
): void => {
  Object.defineProperty(input, "selectionStart", {
    configurable: true,
    get: () => next.length,
  });
  Object.defineProperty(input, "selectionEnd", {
    configurable: true,
    get: () => next.length,
  });
  fireEvent.change(input, { target: { value: next } });
};

const enterEditMode = (view: View): HTMLInputElement => {
  const node = preview(view);
  fireEvent.click(node);
  const input = editField(view);
  act(() => {
    input.focus();
  });
  return input as HTMLInputElement;
};

// ── The labels the config ships, spelled out so a rename breaks a test ──────

const SAMPLE = "value — the string the field opens with";
const VIEW = "defaultViewMode — which view the preview opens in";
const AUTOCOMPLETE = "autocomplete — typing the opening braces opens the picker";
const FLAG = "flagMissing — dash the tokens that name nothing, and count them";
const RESOLVER = "resolve — hand the component a resolver of the demo’s own";
const MULTILINE = "multiline — a textarea instead of a single-line field";
const ROWS = "rows — how many lines tall the textarea is";
const DISABLED = "disabled — nothing opens, and the control leaves the tab order";
const PLACEHOLDER_LABEL = "placeholder — the prompt, the empty preview and its name";
const ARIA_LABEL_LABEL = "aria-label — the name the preview button carries";
const VARIANT = "variant — the shared field surface, glass and gradient included";
const TONE = "tone — the accent focus, the icons and the trigger follow";
const FILL = "inputFillTone — a hue for the field’s fill alone";
const SIZE = "size — the shared control scale, field and both buttons";
const CORNER = "corner — the field’s radius; auto is the theme’s control corner";
const GLOW = "glowIntensity — how loud the gradient’s two-lobe halo is";
const PANEL_VARIANT = "panelVariant — the picker card’s surface; auto follows the field";
const PANEL_TONE = "panelTone — the picker card’s tint; auto leaves it to the picker";
const PANEL_CORNER = "panelCorner — the picker card’s radius; auto is the container corner";
const HOST = "host — what the demo puts the field inside";
const SPECULAR = "specularMode — the sheen the demo’s glass card paints";
const VIBRANCY = "vibrancy — how much the demo’s glass card saturates";
const OPACITY = "glassOpacity — how sheer the demo’s glass card is";

const FEATURE_FLAGS_TOKEN = "{{ var::global::FEATURE_FLAGS }}";

const LEVERS = [
  SAMPLE,
  VIEW,
  AUTOCOMPLETE,
  FLAG,
  RESOLVER,
  MULTILINE,
  ROWS,
  DISABLED,
  PLACEHOLDER_LABEL,
  ARIA_LABEL_LABEL,
  VARIANT,
  TONE,
  FILL,
  SIZE,
  CORNER,
  GLOW,
  PANEL_VARIANT,
  PANEL_TONE,
  PANEL_CORNER,
  HOST,
  SPECULAR,
  VIBRANCY,
  OPACITY,
];

describe("smart-input preview", () => {
  it("renders the stage with the kit's own field in it", () => {
    const view = open();
    expect(stage(view)).toBeTruthy();
    expect(fieldEl(view)).toBeTruthy();
    expect(rawValue(view)).toBe(SEED_VALUE);
  });

  it("is one named preview at rest, not an unlabelled blob of badges", () => {
    const view = open();
    const node = preview(view);
    expect(node.getAttribute("role")).toBe("button");
    expect(node.getAttribute("tabindex")).toBe("0");
    expect(textIn(view, "VAR:APP_NAME")).toBe(2);
  });

  it("falls back along the naming chain as the label is cleared", () => {
    const view = open();
    typeInto(view, ARIA_LABEL_LABEL, "");
    expect(within(stage(view)).getByRole("button", { name: PLACEHOLDER })).toBeTruthy();
    typeInto(view, PLACEHOLDER_LABEL, "");
    expect(
      within(stage(view)).getByRole("button", { name: CATALOG.editValue }),
    ).toBeTruthy();
  });

  it("names the two icon buttons from the catalogue", () => {
    const view = open();
    expect(named(view, CATALOG.insertVariable).getAttribute("aria-expanded")).toBe(
      "false",
    );
    expect(named(view, CATALOG.showValues)).toBeTruthy();
  });

  it("counts the token that names nothing, in the kit's own words", () => {
    const view = open();
    expect(textIn(view, missingBadge(1))).toBe(1);
    const badge = Array.from(stage(view).querySelectorAll("span")).find(
      (node) => (node.textContent ?? "").trim() === missingBadge(1),
    );
    expect(badge?.getAttribute("title")).toBe(couldNotResolveTitle(1));
    // A badge is not a live region: no role, no aria-label of its own.
    expect(badge?.getAttribute("role")).toBeNull();
    expect(stage(view).querySelector('[role="status"], [aria-live]')).toBeNull();
  });

  it("agrees with itself about the string it is holding", () => {
    const view = open();
    expect(report(view, TOKENS_REPORT)).toBe(tokensSentence(SEED_VALUE));
    expect(report(view, MISSING_REPORT)).toBe(missingSentence(SEED_VALUE, true, false));
    expect(report(view, VIEW_REPORT)).toContain("tokens themselves");
    expect(report(view, ROWS_REPORT)).toBe("");
  });

  it("leaves the flag alone when the reader turns it off", () => {
    const view = open();
    flip(view, FLAG);
    expect(textIn(view, missingBadge(1))).toBe(0);
    expect(report(view, MISSING_REPORT)).toContain("flagMissing is off");
  });

  it("answers only Enter and Space on the preview", () => {
    const view = open();
    fireEvent.keyDown(preview(view), { key: "a" });
    expect(stage(view).querySelector("input")).toBeNull();
    fireEvent.keyDown(preview(view), { key: "Enter" });
    expect(editField(view)).toBeTruthy();
  });

  it("opens the picker from the + button and gives it a real heading", () => {
    const view = open();
    openPicker(view);
    const heading = pickerHeading();
    expect(heading?.textContent?.trim()).toBe(PICKER.title);
    expect(searchBox()).toBeTruthy();
  });

  it("gives the picker one tab per declared group", () => {
    const view = open();
    openPicker(view);
    const tabs = Array.from(document.body.querySelectorAll('[role="tab"]')).map(
      (node) => (node.textContent ?? "").trim(),
    );
    // Each tab wears its group's name and how many variables that group holds.
    expect(tabs.map((text) => text.replace(/\d+$/, ""))).toEqual([
      FIRST_GROUP.label,
      GROUPS[1].label,
      GROUPS[2].label,
    ]);
    expect(tabs.map((text) => text.replace(/\D+/g, ""))).toEqual(
      GROUPS.map((group) => String(group.variables.length)),
    );
  });

  it("offers rows that are buttons naming the whole token", () => {
    const view = open();
    openPicker(view);
    const row = rowFor("APP_NAME");
    expect(row.tagName).toBe("BUTTON");
    expect(row.textContent).toContain("Application name");
  });

  it("inserts a token from a row and hands the whole string back", () => {
    const view = open();
    openPicker(view);
    fireEvent.click(rowFor("APP_NAME"));
    expect(report(view, TOKENS_REPORT)).toContain("5 tokens");
    expect(rawValue(view).split("var::global::APP_NAME").length - 1).toBe(2);
    expect(pickerHeading()).toBeNull();
  });

  it("opens the picker on its own when the braces are typed", () => {
    const view = open();
    const input = enterEditMode(view);
    typeAtTheEnd(input, `${SEED_VALUE}{{ APP`);
    expect(pickerHeading()).toBeTruthy();
    expect(searchBox().value).toBe("APP");
  });

  it("replaces the partial token the reader typed rather than stacking braces", () => {
    const view = open();
    const input = enterEditMode(view);
    typeAtTheEnd(input, `${SEED_VALUE}{{ APP`);
    fireEvent.click(rowFor("APP_NAME"));
    expect(rawValue(view).endsWith("{{ var::global::APP_NAME }}")).toBe(true);
    expect(rawValue(view).endsWith("{{ APP")).toBe(false);
  });

  it("keeps the braces inert while autocomplete is off", () => {
    const view = open();
    flip(view, AUTOCOMPLETE);
    const input = enterEditMode(view);
    typeAtTheEnd(input, `${SEED_VALUE}{{ APP`);
    expect(pickerHeading()).toBeNull();
  });

  it("closes the picker on Escape in the field, the only key it answers", () => {
    const view = open();
    openPicker(view);
    const input = editField(view);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(pickerHeading()).toBeNull();
    // Escape is the whole key map: nothing else the field sees closes anything.
    fireEvent.keyDown(input, { key: "Enter" });
    expect(rawValue(view)).toBe(SEED_VALUE);
  });

  it("swaps the preview between tokens and values on the eye button", () => {
    const view = open();
    expect(textIn(view, "orchestrator-api")).toBe(0);
    fireEvent.click(named(view, CATALOG.showValues));
    expect(textIn(view, "orchestrator-api")).toBe(1);
    expect(named(view, CATALOG.showTokens)).toBeTruthy();
  });

  it("opens in values view when the reader asks for it", () => {
    const view = open();
    choose(view, VIEW, "Values");
    // The twin keeps its own token view, so a value appears once, in the field.
    expect(textIn(view, "orchestrator-api")).toBe(1);
    expect(textIn(view, "VAR:APP_NAME")).toBe(1);
  });

  it("masks a secret in values view", () => {
    const view = open();
    choose(view, SAMPLE, "multiline");
    choose(view, VIEW, "Values");
    expect(textIn(view, "••••••")).toBeGreaterThan(0);
  });

  it("marks a declared variable with no value apart from a typo", () => {
    const view = open();
    choose(view, VIEW, "Values");
    // The three states the kit draws apart: a value, a declared variable with
    // no value, and a name no group declares. Only the titles say so.
    const titles = Array.from(stage(view).querySelectorAll("[title]")).map(
      (node) => node.getAttribute("title"),
    );
    expect(titles).toContain(`${FEATURE_FLAGS_TOKEN} — no value`);
    expect(titles).toContain(`${UNRESOLVED_TOKEN} — no such variable`);
    expect(titles.some((title) => (title ?? "").includes("[BUILD_ID]"))).toBe(true);
    const said = stage(view).textContent ?? "";
    expect(said).toContain(CATALOG.emptyValue);
    expect(said).toContain(CATALOG.notFound);
  });

  it("swaps the single-line field for a textarea and counts its lines", () => {
    const view = open();
    // At rest there is no field at all — the control is a preview either way.
    expect(stage(view).querySelector("textarea")).toBeNull();
    expect(stage(view).querySelector("input")).toBeNull();
    expect(() => fieldBox(view, ROWS)).toThrow();
    flip(view, MULTILINE);
    expect(() => fieldBox(view, ROWS)).not.toThrow();
    enterEditMode(view);
    const area = stage(view).querySelector("textarea");
    expect(area).toBeTruthy();
    expect(area?.getAttribute("rows")).toBe("4");
    typeInto(view, ROWS, "6");
    expect(stage(view).querySelector("textarea")?.getAttribute("rows")).toBe("6");
    expect(report(view, ROWS_REPORT)).toContain("6 lines");
  });

  it("keeps disabled out of the tab order and out of the field", () => {
    const view = open();
    flip(view, DISABLED);
    expect(preview(view).getAttribute("tabindex")).toBe("-1");
    fireEvent.click(preview(view));
    expect(stage(view).querySelector("input")).toBeNull();
    fireEvent.click(named(view, CATALOG.insertVariable));
    expect(pickerHeading()).toBeNull();
  });

  it("moves the surface into the classes the kit drew", () => {
    const view = open();
    const flat = snapshot(view);
    choose(view, VARIANT, "glass");
    expect(snapshot(view)).not.toBe(flat);
    choose(view, VARIANT, "gradient");
    // The glow is a separate span, and the only aria-hidden thing in the control.
    expect(stage(view).querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it("lets the tone move the focus ring and the fill disagree with it", () => {
    const view = open();
    expect(snapshot(view)).toContain("focus-within:border-blue-400");
    choose(view, TONE, "amber");
    expect(snapshot(view)).toContain("focus-within:border-amber-400");
    choose(view, FILL, "rose");
    expect(snapshot(view)).toContain("bg-rose-50");
    expect(snapshot(view)).toContain("focus-within:border-amber-400");
  });

  it("sizes the field and its buttons from one scale", () => {
    const view = open();
    const trigger = named(view, CATALOG.insertVariable);
    // The scale shows up as padding and text size on the preview; the container
    // is where the surface is painted instead.
    expect(preview(view).className).toContain("px-3");
    expect(preview(view).className).toContain("text-sm");
    expect(trigger.getAttribute("data-size")).toBe("sm");
    choose(view, SIZE, "lg");
    expect(preview(view).className).toContain("px-4");
    expect(preview(view).className).toContain("text-base");
    // The honest half of the claim: the icon step the two buttons ask for stops
    // climbing at `md`, so a bigger field keeps the same buttons above it.
    expect(named(view, CATALOG.insertVariable).getAttribute("data-size")).toBe("sm");
    choose(view, SIZE, "xs");
    expect(preview(view).className).toContain("px-2");
    expect(named(view, CATALOG.insertVariable).getAttribute("data-size")).toBe("xs");
  });

  it("rounds the field without touching the picker", () => {
    const view = open();
    choose(view, CORNER, "rounded-md");
    // `rounded-md` on the corner scale is the theme's `rounded-2xl`, two rungs
    // looser than the control corner the field wears at `auto`.
    expect(snapshot(view)).toContain("rounded-2xl");
  });

  it("paints the picker card the reader chose, not the field's", () => {
    const view = open();
    choose(view, PANEL_TONE, "teal");
    choose(view, PANEL_VARIANT, "glass");
    openPicker(view);
    const card = pickerCard();
    expect(card?.getAttribute("data-tone")).toBe("teal");
    expect(card?.getAttribute("data-variant")).toBe("glass");
  });

  it("keeps the picker card the field's own until it is overruled", () => {
    const view = open();
    openPicker(view);
    const card = pickerCard();
    // `auto` is the picker's answer, and PANEL_TONE_FOR_FIELD is `none`, not a
    // neutral tint — so the card arrives untinted while the field stays blue.
    expect(card?.getAttribute("data-tone")).toBe("none");
    expect(snapshot(view)).toContain("focus-within:border-blue-400");
  });

  it("puts the field inside a card of the demo's own", () => {
    const view = open();
    expect(stage(view).querySelector("section")).toBeNull();
    choose(view, HOST, "A card");
    expect(stage(view).querySelector("section")).toBeTruthy();
    choose(view, HOST, "A glass card");
    expect(() => fieldBox(view, SPECULAR)).not.toThrow();
    expect(() => fieldBox(view, VIBRANCY)).not.toThrow();
    expect(() => fieldBox(view, OPACITY)).not.toThrow();
    choose(view, OPACITY, "clear");
    choose(view, VIBRANCY, "Low");
    choose(view, SPECULAR, "Halo");
    expect(stage(view).querySelector("section")).toBeTruthy();
  });

  it("hands the component a resolver the reader can see working", () => {
    const view = open();
    choose(view, VIEW, "Values");
    expect(textIn(view, CUSTOM_VALUES.BUILD_ID)).toBe(0);
    flip(view, RESOLVER);
    expect(textIn(view, CUSTOM_VALUES.BUILD_ID)).toBeGreaterThan(0);
    // The typo is still missing: a resolver is not an excuse.
    expect(report(view, MISSING_REPORT)).toContain(UNRESOLVED_NAME);
  });

  it("says in prose what the attributes say", () => {
    const view = open();
    const said = caption(view);
    expect(said).toContain("role=\"button\"");
    expect(said).toContain("aria-expanded");
    expect(said).toContain("4 tokens");
    expect(said).toContain("1 missing");
    flip(view, DISABLED);
    expect(caption(view).toLowerCase()).toContain("tabindex is -1");
  });

  it("renders the page's tables and topics", () => {
    const view = openPage();
    const headings = Array.from(view.container.querySelectorAll("h2")).map(
      (node) => (node.textContent ?? "").trim(),
    );
    expect(headings).toContain("API — The value and its resolver");
    expect(headings).toContain("API — The field you type into");
    expect(headings).toContain("API — The surface and the picker card");
    expect(headings).toContain("Key Accessibility");
    const topics = Array.from(view.container.querySelectorAll("h3")).map(
      (node) => (node.textContent ?? "").trim().toLowerCase(),
    );
    expect(topics).toContain("keyboard support");
    expect(topics).toContain("internationalization");
    expect(topics.some((title) => title.includes("screen reader"))).toBe(true);
    const heads = Array.from(view.container.querySelectorAll("th")).map(
      (node) => (node.textContent ?? "").trim(),
    );
    expect(heads).toContain("Key");
    expect(heads).toContain("Function");
  });

  it("documents exactly the controls the config ships", () => {
    const view = open();
    const hidden = smartInputConfig.fields.filter((field) => field.when).map((f) => f.id);
    const labelled = LEVERS.filter((label) => labelBoxes(view, label).length > 0);
    expect(LEVERS).toHaveLength(smartInputConfig.fields.length);
    // Everything the reader can reach without changing anything is on show; the
    // controls that answer to another choice are not in the panel until it does.
    expect(labelled).toHaveLength(LEVERS.length - hidden.length);
    expect(labelled).not.toContain(ROWS);
    expect(labelled).not.toContain(GLOW);
    expect(hidden).toContain("rows");
    expect(hidden).toContain("glow");
    expect(labelled).toContain(SAMPLE);
  });

  it("keeps source references out of every reader-facing word", () => {
    const view = open();
    for (const field of smartInputConfig.fields) {
      expect(hasCitation(field.label), field.label).toBe(false);
    }
    for (const group of smartInputConfig.groups) {
      expect(hasCitation(group.title), group.title).toBe(false);
    }
    expect(hasCitation(caption(view)), "the stage caption").toBe(false);
  });
});
