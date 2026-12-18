/**
 * Guards for the empty state's stage.
 *
 * Four claims matter here and none of them can be seen in a screenshot: whether the
 * card is a named region, whether the glyph the plate is showing is a real icon or
 * the kit's missing-glyph placeholder, whether the action is a tab stop, and whether
 * the props the reader cannot see are actually absent from the mount. So every
 * assertion reads the attributes and classes the kit wrote — the readout beside the
 * card is itself checked against the DOM, never trusted as the source of truth.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { EmptyState } from "@cjlapao/ui-kit";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { EmptyStatePlayground } from "./EmptyStatePlayground";
import EmptyStatePage, { EMPTY_STATE_PROPS } from "./EmptyStatePage";
import {
  EMPTY_STATE_CONFIG,
  EMPTY_STATE_EMITTED_IDS,
  EMPTY_STATE_FIELDS,
  EMPTY_STATE_FIELD_IDS,
  EMPTY_STATE_GROUPS,
  EMPTY_STATE_LEVER_IDS,
} from "./emptyStatePlayground";
import {
  ACTION_LABEL_TEXT,
  SUBTITLE_TEXT,
  TITLE_TEXT,
  UNKNOWN_ICON_NAME,
  captionOf,
} from "./emptyStateFixture";

const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const EMPTY_STATE_SOURCE = kitSource("../../../../../src/components/EmptyState.tsx");
const STAGE_SOURCE = kitSource("./EmptyStatePlayground.tsx");
const PAGE_SOURCE = kitSource("./EmptyStatePage.tsx");

afterEach(cleanup);

type View = ReturnType<typeof render>;

const settle = async (rounds = 3): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 20));
    });
  }
};

const fieldOf = (id: string) => {
  const field = EMPTY_STATE_CONFIG.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    // The hint below the accordion names controls in prose; a prose mention is
    // not a control, and counting one would let a field read as visible when the
    // component had hidden it.
    if (node.closest("[data-playground-hint]")) continue;
    const candidate = node.parentElement;
    if (candidate) seen.add(candidate);
  }
  return [...seen];
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, fieldOf(id).label).length > 0;

/** The accordion starts collapsed, so opening means clicking until a late control arrives. */
const open = async (): Promise<View> => {
  const view = render(<EmptyStatePlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "transparentBackground")) break;
  }
  return view;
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
    fireEvent.change(select, { target: { value: wanted } });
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

const boxOf = (view: View, id: string): HTMLInputElement => {
  const node = fieldBox(view, id).querySelector<HTMLInputElement>(
    "input:not([type]), input[type='text'], textarea",
  );
  if (!node) throw new Error(`"${id}" has no text input`);
  return node;
};
// ── Reading the mounted card ─────────────────────────────────────────────────

const stageOf = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    '[data-empty-state-stage="true"]',
  );
  if (!node) throw new Error("the stage lost its preview handle");
  return node;
};

const sectionOf = (view: View): HTMLElement => {
  const node = stageOf(view).querySelector<HTMLElement>("section");
  if (!node) throw new Error("the empty state mounted no section");
  return node;
};

const buttonsOf = (view: View): HTMLButtonElement[] =>
  Array.from(stageOf(view).querySelectorAll("button"));

const headingOf = (view: View): HTMLElement | null =>
  stageOf(view).querySelector<HTMLElement>("p[id]");

const readout = (view: View, name: string): string => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-readout="${name}"]`,
  );
  if (!node) throw new Error(`no readout row "${name}"`);
  return (node.textContent ?? "").trim();
};

/** The Code view is a tab: opening it swaps the stage for the printed source. */
const showCode = async (view: View): Promise<void> => {
  const toggle = Array.from(view.container.querySelectorAll("button")).find(
    (node) =>
      (node.textContent ?? "").trim() === "Code" ||
      (node.getAttribute("aria-label") ?? "").trim() === "Code",
  );
  if (!toggle) throw new Error("the playground lost its Code switch");
  fireEvent.click(toggle);
  await settle(1);
};

const codeOf = (view: View): string => {
  const block = view.container.querySelector("pre code");
  if (!block) throw new Error("the Code view never opened");
  const text = block.textContent ?? "";
  if (!text.includes("<EmptyState")) throw new Error(`no element in:\n${text}`);
  return text;
};

const classes = (node: Element): string[] =>
  (node.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);

// ── The schema ───────────────────────────────────────────────────────────────

describe("the field list is the component's own", () => {
  it("dumps ids, levers and emissions from the list rather than by hand", () => {
    expect(EMPTY_STATE_FIELD_IDS).toEqual(EMPTY_STATE_FIELDS.map((field) => field.id));
    expect(EMPTY_STATE_LEVER_IDS).toEqual(
      EMPTY_STATE_FIELDS.filter((field) => field.prop === null).map((f) => f.id),
    );
    expect(EMPTY_STATE_EMITTED_IDS).toEqual(
      EMPTY_STATE_FIELDS.filter(
        (field) => (field as { emit?: unknown }).emit !== undefined,
      ).map((f) => f.id),
    );
    expect([...EMPTY_STATE_LEVER_IDS].sort()).toEqual(
      ["customFooter", "fillCopy", "onGlass"].sort(),
    );
    // `onAction` because a handler is not a literal, and `actionLabel` because the
    // footer supersedes it — a snippet printing a superseded prop is a lie.
    expect([...EMPTY_STATE_EMITTED_IDS].sort()).toEqual(["actionLabel", "onAction"]);
  });

  it("has one entry per id and every field sits in a declared group", () => {
    expect(new Set(EMPTY_STATE_FIELD_IDS).size).toBe(EMPTY_STATE_FIELD_IDS.length);
    const groups = EMPTY_STATE_GROUPS.map((group) => group.id);
    for (const field of EMPTY_STATE_FIELDS) {
      expect(groups, `${field.id} has no group`).toContain(field.group);
    }
    for (const group of groups) {
      expect(
        EMPTY_STATE_FIELDS.some((field) => field.group === group),
        `group ${group} holds nothing`,
      ).toBe(true);
    }
  });

  it("labels every control in the reader's language and cites no source line in one", () => {
    const labels = EMPTY_STATE_FIELDS.map((field) => field.label);
    expect(new Set(labels).size).toBe(labels.length);
    for (const field of EMPTY_STATE_FIELDS) {
      expect(hasCitation(field.label), field.label).toBe(false);
      for (const option of field.kind === "choice" ? field.options : []) {
        expect(hasCitation(String(option.label ?? option.value)), option.value).toBe(
          false,
        );
      }
    }
    for (const group of EMPTY_STATE_GROUPS) {
      expect(hasCitation(group.title), group.title).toBe(false);
    }
    // The one line that could smuggle a citation in is the stage's own caption.
    expect(hasCitation(captionOf({} as never))).toBe(false);
    // …and the API section is one table, not a table under a hand-typed heading.
    expect(PAGE_SOURCE.match(/<PropsTable/g) ?? []).toHaveLength(1);
    expect(PAGE_SOURCE).not.toMatch(/>\s*API\s*</);
  });

  it("puts nothing on the plate that the component cannot read", () => {
    const propFields = EMPTY_STATE_FIELDS.filter((field) => field.prop !== null);
    expect(propFields.length).toBeGreaterThanOrEqual(30);
    for (const field of propFields) {
      expect(
        EMPTY_STATE_SOURCE,
        `${field.prop} is not read by the component`,
      ).toMatch(new RegExp(`\\b${field.prop}\\b`));
    }
  });
});

// ── The opening plate ────────────────────────────────────────────────────────

describe("the plate opens on the component's own defaults", () => {
  it("mounts a titled, dashed card with no copy and no action", async () => {
    const view = await open();
    const section = sectionOf(view);
    expect(classes(section)).toContain("min-h-0"); // Panel's own root class
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(headingOf(view)).toBeNull();
    expect(buttonsOf(view)).toHaveLength(0);
    expect(readout(view, "heard")).toBe("nothing — no words to hear");
    expect(readout(view, "named")).toBe("unnamed section — not a landmark");
    expect(readout(view, "surface")).toBe("Panel card");
    expect(readout(view, "rule")).toBe("dashed outline");
  });

  it("prints a bare element while nothing is moved", async () => {
    const view = await open();
    await showCode(view);
    expect(codeOf(view).replace(/\s+/g, " ")).toContain("<EmptyState />");
  });

  it("shows the default glyph as decoration, never as content", async () => {
    const view = await open();
    expect(stageOf(view).querySelector("svg")).not.toBeNull();
    expect(stageOf(view).querySelector("[aria-hidden='true']")).not.toBeNull();
    expect(readout(view, "icon")).toContain("glyph");
    expect(readout(view, "icon")).toContain("aria-hidden");
  });

  it("calls the placeholder what it is when the registry has no such name", async () => {
    const view = await open();
    choose(view, "icon", UNKNOWN_ICON_NAME);
    await settle(2);
    const placeholder = stageOf(view).querySelector("span.uppercase");
    expect(placeholder).not.toBeNull();
    expect(placeholder?.textContent).toBe(UNKNOWN_ICON_NAME.charAt(0).toUpperCase());
    expect(readout(view, "icon")).toContain("placeholder");
    // Still invisible to a reader: the placeholder is decorated away too.
    expect(stageOf(view).querySelector("[aria-hidden='true']")).not.toBeNull();
  });
});

// ── The readout is the DOM, not the state ────────────────────────────────────

describe("the readout reports what is mounted", () => {
  it("names the region once the copy gives it a heading", async () => {
    const view = await open();
    typeInto(view, "title", TITLE_TEXT);
    await settle(2);
    const section = sectionOf(view);
    const heading = headingOf(view);
    expect(heading?.textContent).toBe(TITLE_TEXT);
    expect(section.getAttribute("aria-labelledby")).toBe(heading?.id);
    expect(readout(view, "named")).toBe("section titled by its heading");
    expect(readout(view, "heard")).toContain(TITLE_TEXT);
  });

  it("hears the subtitle too, and the button label with it", async () => {
    const view = await open();
    typeInto(view, "title", TITLE_TEXT);
    typeInto(view, "subtitle", SUBTITLE_TEXT);
    typeInto(view, "actionLabel", ACTION_LABEL_TEXT);
    await settle(2);
    const heard = readout(view, "heard");
    expect(heard).toContain(TITLE_TEXT);
    expect(heard).toContain(SUBTITLE_TEXT);
    expect(heard).toContain(ACTION_LABEL_TEXT);
    expect(heard.split(" · ")).toHaveLength(3);
  });

  it("drops to an unnamed section when the title is erased", async () => {
    const view = await open();
    typeInto(view, "title", TITLE_TEXT);
    await settle(2);
    typeInto(view, "title", "");
    await settle(2);
    expect(headingOf(view)).toBeNull();
    expect(sectionOf(view).hasAttribute("aria-labelledby")).toBe(false);
    expect(readout(view, "named")).toBe("unnamed section — not a landmark");
  });

  it("says plain when the card stops being a card", async () => {
    const view = await open();
    choose(view, "variant", "plain");
    await settle(2);
    expect(readout(view, "surface")).toBe("bare section — no card");
    expect(readout(view, "rule")).toBe("no rule");
    expect(classes(sectionOf(view))).not.toContain("min-h-0");
  });
});

// ── Props the reader cannot see must not reach the mount ──────────────────────

describe("a hidden control is an absent prop", () => {
  it("takes the card controls away with the card", async () => {
    const view = await open();
    expect(has(view, "corner")).toBe(true);
    expect(has(view, "raisedSurface")).toBe(true);
    choose(view, "variant", "plain");
    await settle(2);
    expect(has(view, "corner")).toBe(false);
    expect(has(view, "padding")).toBe(false);
    expect(has(view, "raisedSurface")).toBe(false);
    expect(has(view, "dashed")).toBe(false);
    expect(has(view, "glassOpacity")).toBe(false);
  });

  it("keeps a raised-surface opinion out of a card that has no panel to raise", async () => {
    const view = await open();
    flip(view, "raisedSurface");
    await settle(2);
    expect(classes(sectionOf(view)).join(" ")).toContain("min-h-0");
    choose(view, "variant", "plain");
    await settle(2);
    // The plain branch is the component's own markup, so the test is that the
    // section is the plain one and the code has stopped promising a raised card.
    expect(classes(sectionOf(view)).join(" ")).not.toContain("min-h-0");
    await showCode(view);
    const code = codeOf(view);
    expect(code).not.toContain("raisedSurface");
    expect(code).not.toContain("corner=");
  });

  it("brings the see-through controls back only for a variant that can be see-through", async () => {
    const view = await open();
    expect(has(view, "glassOpacity")).toBe(false);
    expect(has(view, "vibrancy")).toBe(false);
    choose(view, "variant", "glass");
    await settle(2);
    expect(has(view, "glassOpacity")).toBe(true);
    expect(has(view, "vibrancy")).toBe(true);
    choose(view, "variant", "elevated");
    await settle(2);
    expect(has(view, "glassOpacity")).toBe(false);
  });

  it("hides the action controls behind the footer that replaces them", async () => {
    const view = await open();
    typeInto(view, "actionLabel", ACTION_LABEL_TEXT);
    await settle(2);
    expect(has(view, "actionVariant")).toBe(true);
    flip(view, "customFooter");
    await settle(2);
    expect(has(view, "actionVariant")).toBe(false);
    expect(has(view, "actionColor")).toBe(false);
    expect(has(view, "onAction")).toBe(false);
  });
});

// ── The action ───────────────────────────────────────────────────────────────

describe("the generated action", () => {
  it("is a real button the browser activates", async () => {
    const view = await open();
    typeInto(view, "actionLabel", ACTION_LABEL_TEXT);
    flip(view, "onAction");
    await settle(2);
    const button = buttonsOf(view)[0];
    expect(button.textContent).toBe(ACTION_LABEL_TEXT);
    expect(button.getAttribute("type")).toBe("button");
    expect(readout(view, "action")).toContain(`type=button`);

    button.focus();
    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.click(button);
    await settle(2);
    expect(readout(view, "action")).toContain("presses 1");
  });

  it("leaves the tab order when the reader asks for a waiting or disabled action", async () => {
    const view = await open();
    typeInto(view, "actionLabel", ACTION_LABEL_TEXT);
    await settle(2);
    expect(buttonsOf(view)[0].disabled).toBe(false);

    flip(view, "actionDisabled");
    await settle(2);
    expect(buttonsOf(view)[0].disabled).toBe(true);
    expect(readout(view, "action")).toContain("out of the tab order");
  });

  it("says busy, not loading, and dims nothing while in flight", async () => {
    const view = await open();
    typeInto(view, "actionLabel", ACTION_LABEL_TEXT);
    choose(view, "actionLeadingIcon", "Add");
    await settle(2);
    expect(stageOf(view).querySelector("button svg")).not.toBeNull();

    flip(view, "actionLoading");
    await settle(2);
    const button = buttonsOf(view)[0];
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(readout(view, "action")).toContain("aria-busy");
    // The spinner is the kit's own spinning span, hidden from a reader, and it
    // took the leading icon's slot.
    const spinner = button.querySelector("span[aria-hidden='true']");
    expect(spinner).not.toBeNull();
    expect((spinner?.getAttribute("class") ?? "")).toContain("animate-spin");
    expect(button.querySelector("svg")).toBeNull();
    // Loading deliberately skips the dimming class the disabled state uses.
    expect(classes(button).join(" ")).not.toContain("disabled:opacity-50");
  });

  it("paints the accent the component picked, not the tone the card wears", async () => {
    const view = await open();
    typeInto(view, "actionLabel", ACTION_LABEL_TEXT);
    await settle(2);
    const untouched = classes(buttonsOf(view)[0]).join(" ");
    expect(untouched).toContain("neutral");
    // The literal `"none"` is not a colour, so it must not reach the button even
    // when the card wears it — the accent mapping is what stops it.
    expect(untouched).not.toMatch(/\b(?:bg|text|ring)-none\b/);

    choose(view, "tone", "emerald");
    await settle(2);
    expect(classes(buttonsOf(view)[0]).join(" ")).toContain("emerald");

    choose(view, "actionColor", "amber");
    await settle(2);
    expect(classes(buttonsOf(view)[0]).join(" ")).toContain("amber");
  });

  it("hands the footer over to the app when the reader asks for one", async () => {
    const view = await open();
    flip(view, "customFooter");
    await settle(2);
    const labels = buttonsOf(view).map((node) => (node.textContent ?? "").trim());
    expect(labels).toEqual(["Import data", "Read the guide"]);
    expect(readout(view, "action")).toContain("type=button");
    expect(stageOf(view).textContent).toContain("Import data");
  });

  it("mounts no action at all while the label stays empty", async () => {
    const view = await open();
    flip(view, "customFooter");
    await settle(2);
    expect(buttonsOf(view)).toHaveLength(2);
    flip(view, "customFooter");
    await settle(2);
    expect(buttonsOf(view)).toHaveLength(0);
  });
});

// ── The levers ───────────────────────────────────────────────────────────────

describe("the demo-only levers", () => {
  const fillButton = (view: View): HTMLButtonElement => {
    const node = Array.from(view.container.querySelectorAll("button")).find(
      (each) => (each.textContent ?? "").trim() === "Fill the copy",
    );
    if (!node) throw new Error("the plate lost its fill-copy lever");
    return node as HTMLButtonElement;
  };

  it("writes the copy into the fields a reader would have typed it into", async () => {
    const view = await open();
    fireEvent.click(fillButton(view));
    await settle(2);
    expect(boxOf(view, "title").value).toBe(TITLE_TEXT);
    expect(boxOf(view, "subtitle").value).toBe(SUBTITLE_TEXT);
    expect(boxOf(view, "actionLabel").value).toBe(ACTION_LABEL_TEXT);
    expect(headingOf(view)?.textContent).toBe(TITLE_TEXT);
    // …and the Code view moved with it, rather than describing a copy the plate
    // painted behind the reader's back.
    await showCode(view);
    const code = codeOf(view);
    expect(code).toContain(`title="${TITLE_TEXT}"`);
    expect(code).toContain(`subtitle="${SUBTITLE_TEXT}"`);
    expect(code).toContain(`actionLabel="${ACTION_LABEL_TEXT}"`);
  });

  it("dresses the frame without ever reaching the snippet", async () => {
    // Two plates: opening the Code view swaps a stage for its source, so the
    // frame is measured on the plate that is still showing the picture.
    const reference = await open();
    await showCode(reference);
    const before = codeOf(reference);

    const view = await open();
    const frame = () => stageOf(view).closest("section");
    const frameBefore = frame()?.getAttribute("class");
    expect(frameBefore).toBeTruthy();
    expect(frameBefore).not.toContain("backdrop-blur");

    flip(view, "onGlass");
    await settle(2);
    expect(frame()?.getAttribute("class")).not.toBe(frameBefore);
    expect(frame()?.className).toContain("backdrop-blur");

    await showCode(view);
    for (const id of EMPTY_STATE_LEVER_IDS) {
      expect(codeOf(view)).not.toMatch(new RegExp(`\\s${id}=`));
    }
    expect(codeOf(view)).toBe(before);
  });
});

// ── Language and keys ────────────────────────────────────────────────────────

describe("what the stage claims in words", () => {
  it("keeps source citations out of everything the reader reads", () => {
    expect(hasCitation(captionOf({ title: TITLE_TEXT } as never))).toBe(false);
    for (const text of [TITLE_TEXT, SUBTITLE_TEXT, ACTION_LABEL_TEXT]) {
      expect(hasCitation(text)).toBe(false);
    }
    for (const match of STAGE_SOURCE.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
      expect(match[1]).not.toMatch(/\.tsx:\d+/);
    }
  });

  it("author no string of its own, in any locale", () => {
    for (const source of [EMPTY_STATE_SOURCE]) {
      expect(source).not.toMatch(/useTranslation|translate\(/);
    }
    // The strings the reader hears are the caller's, so no locale file holds them.
    const catalogue = JSON.stringify(EN_KIT_CATALOG);
    expect(catalogue).not.toContain(TITLE_TEXT);
    expect(catalogue).not.toContain(SUBTITLE_TEXT);
    expect(catalogue).not.toContain(ACTION_LABEL_TEXT);
  });

  it("renders the component bare with no props at all and stays a card", () => {
    const view = render(<EmptyState />);
    const section = view.container.querySelector("section");
    expect(section).not.toBeNull();
    expect(section?.getAttribute("class") ?? "").toContain("min-h-0");
    expect(section?.hasAttribute("aria-labelledby")).toBe(false);
    expect(view.container.querySelectorAll("button")).toHaveLength(0);
  });
});

// ── The page around the playground ───────────────────────────────────────────

describe("the page around the playground", () => {
  const EXAMPLES = ["NoResults", "SizeLadder", "VariantGallery", "GlassAndPlain"];
  const TITLES = ["No results", "Size ladder", "Variant gallery", "Glass and plain"];

  const renderPage = async (): Promise<View> => {
    const view = render(<EmptyStatePage />);
    await settle(3);
    return view;
  };

  it("renders, which is how a sentence that is not valid JSX gets caught", async () => {
    // Two of this page's own bugs only ever surfaced when the module was mounted:
    // a `<C>` holding a bare `{…}`, and a backtick inside an `A11yCode` template.
    // Reading the file as text sees neither.
    const view = await renderPage();
    const headings = Array.from(view.container.querySelectorAll("h2")).map(
      (node) => node.textContent ?? "",
    );
    expect(headings).toContain("Key Accessibility");
    expect(headings).toContain("API — EmptyStateProps");
    expect(headings.filter((text) => text.startsWith("API"))).toHaveLength(1);
    expect(headings.filter((text) => text === "API")).toHaveLength(0);
  });

  it("keeps the four examples and the source that ships beside them", async () => {
    const view = await renderPage();
    const titles = Array.from(view.container.querySelectorAll("h3")).map(
      (node) => node.textContent ?? "",
    );
    for (const title of TITLES) expect(titles).toContain(title);
    const codes = Array.from(view.container.querySelectorAll("pre")).map((node) =>
      (node.textContent ?? "").replace(/\s+/g, " ").trim(),
    );
    for (const name of EXAMPLES) {
      const source = kitSource(`./examples/${name}.tsx`).replace(/\s+/g, " ").trim();
      expect(codes, `${name}.tsx is not the code the card shows`).toContain(source);
    }
  });

  it("keeps the stage in the page, rather than only in its own file", async () => {
    const view = await renderPage();
    expect(view.container.querySelector("[data-empty-state-stage]")).not.toBeNull();
    expect(
      view.container.querySelector("dl[data-empty-state-readout]"),
    ).not.toBeNull();
    // The control column came with it, so the conversion did not trade the frame
    // away for a picture and a table.
    expect(view.container.textContent).toContain("Expand all");
    // The copy boxes open empty — an empty title is not a title — but they suggest
    // real copy rather than a lorem ipsum, from the same fixture the tests type.
    const box = view.container.querySelector<HTMLInputElement>(
      `input[placeholder="${TITLE_TEXT}"]`,
    );
    expect(box).not.toBeNull();
    expect(box?.value).toBe("");
  });

  it("prints the table the page declares, in the order it declares it", async () => {
    const view = await renderPage();
    const tables = Array.from(view.container.querySelectorAll("table"));
    const keyboard = tables[0];
    expect(
      Array.from(keyboard.querySelectorAll("tbody tr")).map(
        (row) => row.querySelector("td")?.textContent ?? "",
      ),
    ).toEqual(["Tab", "Enter+Space", "Any other key"]);
    const api = tables[tables.length - 1];
    expect(
      Array.from(api.querySelectorAll("tbody tr")).map(
        (row) => row.querySelector("td code")?.textContent ?? "",
      ),
    ).toEqual(EMPTY_STATE_PROPS.map((row) => row.name));
  });
});
