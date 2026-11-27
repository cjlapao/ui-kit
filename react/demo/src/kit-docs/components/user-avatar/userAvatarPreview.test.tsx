import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { UserAvatarPlayground } from "./UserAvatarPlayground";
import { KEYBOARD, USER_AVATAR_PROPS, UserAvatarPage } from "./UserAvatarPage";
import Clickable from "./examples/Clickable";
import Content from "./examples/Content";
import Fallbacks from "./examples/Fallbacks";
import Sizes from "./examples/Sizes";
import { STAGE_CLASS } from "./userAvatarStage";
import { BROKEN, PORTRAIT } from "./userAvatarFixture";

/**
 * The preview is this page’s claim: the avatar on screen is the avatar the Code
 * view prints, its wrapper is the one named node, and its content obeys the
 * precedence the source writes. So these tests read the DOM the component
 * produced — tags, `role`s, `aria-*`s, inline sizes — rather than trusting the
 * caption.
 *
 * What jsdom cannot do is not asserted: a data URI is never fetched, so a broken
 * picture is provoked with `fireEvent.error` the way a real network would, and
 * the `focus-visible` ring is the browser’s business.
 */

afterEach(cleanup);

const open = (): ReturnType<typeof render> => {
  const view = render(<UserAvatarPlayground />);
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

/** The avatar’s own wrapper — the one node that carries the name. */
const specimen = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>("button, [role='img']");
  if (!node) throw new Error("no avatar on the stage");
  return node;
};

const picture = (view: ReturnType<typeof render>): HTMLImageElement | null =>
  specimen(view).querySelector<HTMLImageElement>("img");

/** CustomIcon puts the size on the wrapper it draws around the glyph. */
const iconBox = (view: ReturnType<typeof render>): string =>
  glyphs(view)[0]?.parentElement?.getAttribute("class") ?? "";

const glyphs = (view: ReturnType<typeof render>): SVGSVGElement[] =>
  Array.from(specimen(view).querySelectorAll<SVGSVGElement>("svg"));

const readout = (view: ReturnType<typeof render>, which: string): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${which}"]`)
    ?.textContent?.trim() ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  stage(view)
    .querySelector<HTMLElement>("[data-stage-caption]")
    ?.textContent?.trim() ?? "";

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: ReturnType<typeof render>, label: string): HTMLElement[] => {
  // `Control` renders one leaf <span> per label above one control (:277-284), so
  // the label is matched on a childless node — a group container whose whole text
  // happens to equal a lone field’s label would otherwise answer for it.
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
const choose = (view: ReturnType<typeof render>, label: string, value: string): void => {
  const box = fieldBox(view, label);
  const select = box.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (node) =>
        (node.textContent ?? "").trim().toLowerCase() === value.toLowerCase() ||
        node.getAttribute("value") === value,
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

const chooseSwatch = (view: ReturnType<typeof render>, tone: string): void => {
  fireEvent.click(within(fieldBox(view, TONE)).getByRole("button", { name: tone }));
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
const PERSON = "Who the avatar represents";
const PICTURE = "image — what the picture slot is handed";
const SIZE = "size — the ladder, or PrimeVue’s names";
const PIXELS = "Exact pixel box — a number outranks every name";
const TONE = "tone — the chip the label, icon, initial and glyph are painted on";
const SHAPE = "shape";
const VARIANT = "variant — the deprecated spelling of shape";
const LABEL = "label — text drawn on the chip";
const ICON = "icon — a registry name, or your own element";
const CLICKABLE = "onClick — the avatar becomes a real button";
const DISABLED = "disabled — only a button can be inert";
const TEMPLATE = "children — the template slot, inside and all";
const CLASS_NAME = "className — added to the wrapper";
const ARIA_LABEL = "aria-label — the name, if you would rather name it yourself";
const TITLE = "title — the tooltip, which otherwise repeats the name";

describe("User Avatar preview — the specimen at rest", () => {
  it("renders one avatar, named by the person behind it", () => {
    const view = open();
    const wrapper = specimen(view);
    expect(wrapper.getAttribute("role")).toBe("img");
    expect(wrapper.getAttribute("aria-label")).toBe("Ada Lovelace");
    // `title` falls through to the identifier (:244).
    expect(wrapper.getAttribute("title")).toBe("Ada Lovelace");
  });

  it("draws the portrait decoratively inside the named wrapper", () => {
    const view = open();
    const img = picture(view);
    expect(img).not.toBeNull();
    expect(img?.getAttribute("alt")).toBe("");
    expect(img?.getAttribute("src")).toBe(PORTRAIT);
    // Decorative, so nothing inside the wrapper adds a second name.
    expect(specimen(view).querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it("makes the box the ladder rung the reader picked", () => {
    const view = open();
    expect(specimen(view).style.width).toBe("32px");
    choose(view, SIZE, "Xl");
    expect(specimen(view).style.width).toBe("48px");
    expect(specimen(view).style.height).toBe("48px");
  });

  it("takes an exact pixel box and lets it win", () => {
    const view = open();
    choose(view, SIZE, "Xl");
    typeInto(view, PIXELS, "72");
    expect(specimen(view).style.width).toBe("72px");
    expect(caption(view)).toContain("72 pixels square");
  });

  it("leaves the ladder in charge while the pixel box is empty", () => {
    const view = open();
    typeInto(view, PIXELS, "0");
    expect(specimen(view).style.width).toBe("32px");
    expect(caption(view)).toContain("on the “md” rung");
  });

  it("paints the chip in the tone, and only the chip", () => {
    const view = open();
    // No label, no icon, no picture: the initial is what sits on the chip.
    choose(view, PICTURE, "An empty string");
    const chip = specimen(view).querySelector("div");
    expect(chip?.className).toContain("bg-");
    expect(chip?.className).not.toContain("emerald");
    chooseSwatch(view, "emerald");
    expect(specimen(view).querySelector("div")?.className).toContain("emerald");
    // The wrapper never takes the tone — it is the chip that is painted.
    expect(specimen(view).className).not.toContain("emerald");
  });

  it("rounds the corners the shape says, on the wrapper and the picture alike", () => {
    const view = open();
    expect(specimen(view).className).toContain("rounded-full");
    choose(view, SHAPE, "Square");
    expect(specimen(view).className).toContain("rounded-none");
    expect(picture(view)?.className).toContain("rounded-none");
  });

  it("lets the deprecated variant resolve only when shape is left alone", () => {
    const view = open();
    // `shape ?? variant ?? "circle"` (:164): with `shape` still at its default
    // the stage withholds it, so the deprecated spelling is what lands.
    choose(view, VARIANT, "Square");
    expect(specimen(view).className).toContain("rounded-none");
    choose(view, SHAPE, "Rounded");
    expect(specimen(view).className).toContain("rounded-md");
  });
});

describe("User Avatar preview — the order the content is chosen", () => {
  it("puts the label above the icon and the picture", () => {
    const view = open();
    typeInto(view, LABEL, "AR");
    expect(specimen(view).textContent).toContain("AR");
    expect(picture(view)).toBeNull();
    // Still named: the wrapper carries it, whatever is drawn.
    expect(specimen(view).getAttribute("aria-label")).toBe("Ada Lovelace");
  });

  it("puts the icon above the picture, and keeps it decorative", () => {
    const view = open();
    choose(view, ICON, "Users");
    expect(picture(view)).toBeNull();
    expect(glyphs(view).length).toBeGreaterThan(0);
    expect(specimen(view).textContent).not.toContain("Users");
  });

  it("scales a registry icon with the rung of the box", () => {
    const view = open();
    choose(view, ICON, "Star");
    // The icon is drawn at the ladder rung the box is on (:198), the rung nearest
    // the pixel box (:126-132) — h-6 at md, h-8 at xl.
    expect(iconBox(view)).toContain("h-6 w-6");
    choose(view, SIZE, "Xl");
    expect(iconBox(view)).toContain("h-8 w-8");
  });

  it("pins the fallback glyph to one size whatever the box", () => {
    const view = open();
    choose(view, PERSON, "Nobody — the user is null");
    // Unlike `icon`, the glyph is rendered at a fixed "xs" (:217): a big chip with
    // a small figure on it, which the playground shows rather than hides.
    expect(iconBox(view)).toContain("h-4 w-4");
    choose(view, SIZE, "Xl");
    expect(iconBox(view)).toContain("h-4 w-4");
  });

  it("takes an element for an icon, not only a name", () => {
    const view = open();
    choose(view, ICON, "Your own element");
    const mark = glyphs(view)[0];
    expect(mark).toBeDefined();
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
  });

  it("hands the whole inside to children", () => {
    const view = open();
    flip(view, TEMPLATE);
    expect(specimen(view).textContent).toContain("🎨");
    expect(picture(view)).toBeNull();
    // The wrapper keeps its box, its shape and its name (:189-191).
    expect(specimen(view).getAttribute("aria-label")).toBe("Ada Lovelace");
    expect(specimen(view).style.width).toBe("32px");
  });

  it("takes the initial from whichever identifier survives", () => {
    const view = open();
    choose(view, PERSON, "Katherine — an e-mail only");
    expect(picture(view)).toBeNull();
    expect(specimen(view).textContent?.trim()).toBe("K");
    expect(specimen(view).getAttribute("aria-label")).toBe("katherine@nasa.gov");
  });

  it("prefers the name to the handle and the handle to the e-mail", () => {
    const view = open();
    choose(view, PERSON, "Grace — a handle and an e-mail");
    expect(specimen(view).getAttribute("aria-label")).toBe("ghopper");
    expect(specimen(view).textContent?.trim()).toBe("G");
  });

  it("shows the generic glyph and the translated name when there is nobody", () => {
    const view = open();
    choose(view, PERSON, "Nobody — the user is null");
    expect(specimen(view).getAttribute("aria-label")).toBe("User avatar");
    const hidden = specimen(view).querySelector('[aria-hidden="true"]');
    expect(hidden).not.toBeNull();
    expect(hidden?.querySelector("svg")).not.toBeNull();
  });

  it("blocks the person’s portrait with an empty-string image", () => {
    const view = open();
    // `image ?? user.avatarUrl` (:155): an empty string is a value, so nothing
    // falls through to the person’s own picture.
    choose(view, PICTURE, "An empty string");
    expect(picture(view)).toBeNull();
    expect(specimen(view).textContent?.trim()).toBe("A");
  });

  it("falls back to the initial when the link fails, and says so", () => {
    const view = open();
    choose(view, PICTURE, "A link that cannot load");
    const img = picture(view);
    expect(img?.getAttribute("src")).toBe(BROKEN);
    fireEvent.error(img as HTMLImageElement);
    expect(picture(view)).toBeNull();
    expect(specimen(view).textContent?.trim()).toBe("A");
    expect(readout(view, "error")).toContain("the link failed");
  });

  it("forgets a failed link when a new picture arrives", () => {
    const view = open();
    choose(view, PICTURE, "A link that cannot load");
    fireEvent.error(picture(view) as HTMLImageElement);
    choose(view, PICTURE, "A portrait of its own");
    expect(picture(view)?.getAttribute("src")).toBe(PORTRAIT);
    expect(readout(view, "error")).toBe("Last image error nothing yet");
  });

  it("falls to the glyph when the link fails and there is nobody to name", () => {
    const view = open();
    choose(view, PERSON, "Nobody — the user is null");
    choose(view, PICTURE, "A link that cannot load");
    fireEvent.error(picture(view) as HTMLImageElement);
    expect(picture(view)).toBeNull();
    expect(specimen(view).getAttribute("aria-label")).toBe("User avatar");
  });
});

describe("User Avatar preview — the two wrappers", () => {
  it("is content, outside the tab order, until a handler arrives", () => {
    const view = open();
    const wrapper = specimen(view);
    expect(wrapper.tagName).toBe("DIV");
    expect(wrapper.hasAttribute("tabindex")).toBe(false);
    expect(readout(view, "role")).toContain("div — role=img");
  });

  it("becomes a real button when onClick is on", () => {
    const view = open();
    flip(view, CLICKABLE);
    const wrapper = specimen(view);
    expect(wrapper.tagName).toBe("BUTTON");
    expect(wrapper.getAttribute("type")).toBe("button");
    expect(readout(view, "role")).toContain("button");
    fireEvent.click(wrapper);
    expect(readout(view, "clicks")).toContain("1");
  });

  it("hides the disabled switch until there is a button to disable", () => {
    const view = open();
    expect(hasField(view, DISABLED)).toBe(false);
    flip(view, CLICKABLE);
    expect(hasField(view, DISABLED)).toBe(true);
  });

  it("starts the tally again for a new specimen and keeps a disabled one inert", () => {
    const view = open();
    flip(view, CLICKABLE);
    fireEvent.click(specimen(view));
    expect(readout(view, "clicks")).toContain("1");
    flip(view, DISABLED);
    const wrapper = specimen(view);
    expect(wrapper.tagName).toBe("BUTTON");
    expect((wrapper as HTMLButtonElement).disabled).toBe(true);
    // A new specimen is a new button, so the tally the reader was building is
    // forgotten rather than carried over onto a different avatar — and a native
    // disabled button never fires its handler (:239-241).
    expect(readout(view, "clicks")).toBe("Clicks 0");
    fireEvent.click(wrapper);
    expect(readout(view, "clicks")).toBe("Clicks 0");
    expect(readout(view, "role")).toContain("button — disabled");
  });

  it("hides the picture’s own name inside a button", () => {
    const view = open();
    choose(view, PICTURE, "A portrait of its own");
    expect(specimen(view).querySelector('[aria-hidden="true"]')).toBeNull();
    flip(view, CLICKABLE);
    // The button wraps its artwork in an aria-hidden span (:262-265).
    expect(specimen(view).querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});

describe("User Avatar preview — what the page says about it", () => {
  it("says who names the avatar, in the reader’s words", () => {
    const view = open();
    expect(readout(view, "name-source")).toContain("the person’s name");
    typeInto(view, ARIA_LABEL, "Profile of Ada");
    expect(readout(view, "name-source")).toContain("the aria-label you passed");
    expect(specimen(view).getAttribute("aria-label")).toBe("Profile of Ada");
  });

  it("falls back to the label text when the person is gone", () => {
    const view = open();
    choose(view, PERSON, "Nobody — the user is null");
    typeInto(view, LABEL, "AR");
    expect(readout(view, "name-source")).toContain("the label text");
    expect(specimen(view).getAttribute("aria-label")).toBe("AR");
  });

  it("keeps every caption and control label free of source citations", () => {
    const view = open();
    const labels = Array.from(view.container.querySelectorAll("span, div, p"))
      .filter((node) => node.childElementCount === 0)
      .map((node) => (node.textContent ?? "").trim())
      .filter((text) => text.length > 0);
    expect(labels.length).toBeGreaterThan(20);
    for (const text of labels) {
      expect(text, `"${text}" carries a citation`).not.toMatch(/\(:\d/);
    }
    expect(caption(view)).not.toMatch(/\(:\d/);
  });

  it("describes the specimen the caption claims it is", () => {
    const view = open();
    expect(caption(view)).toContain("A circle avatar");
    expect(caption(view)).toContain("on the “md” rung");
    expect(caption(view)).toContain("role=img");
    choose(view, SHAPE, "Square");
    flip(view, CLICKABLE);
    expect(caption(view)).toContain("A square avatar");
    expect(caption(view)).toContain("tab stop");
  });

  it("names the tooltip the component fills in for pointer users", () => {
    const view = open();
    typeInto(view, TITLE, "Open Ada’s profile");
    expect(specimen(view).getAttribute("title")).toBe("Open Ada’s profile");
    // Cleared, `title` falls back to the identifier (:244) — the tooltip repeats
    // what a reader already heard.
    typeInto(view, TITLE, "");
    expect(specimen(view).getAttribute("title")).toBe("Ada Lovelace");
  });

  it("adds the reader’s classes without replacing the component’s own", () => {
    const view = open();
    typeInto(view, CLASS_NAME, "ring-1");
    expect(specimen(view).className).toContain("ring-1");
    expect(specimen(view).className).toContain("overflow-hidden");
  });

  it("prints the tag the specimen is, once the reader switches to Code", () => {
    const view = open();
    choose(view, SIZE, "Lg");
    choose(view, SHAPE, "Square");
    typeInto(view, LABEL, "AL");
    flip(view, CLICKABLE);
    const code = showCode(view);
    expect(code).toContain('size="lg"');
    expect(code).toContain('shape="square"');
    expect(code).toContain('label="AL"');
    expect(code).toContain("onClick={() => setProfileOpen(true)}");
    expect(code).toContain("const [profileOpen, setProfileOpen] = useState(false);");
    expect(code).toContain("const USER = {");
  });
});

describe("User Avatar page — the tables", () => {
  const openPage = (): ReturnType<typeof render> => {
    const view = render(<UserAvatarPage />);
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    return view;
  };

  it("lists exactly the keys a button has, and no invented ones", () => {
    const view = openPage();
    const tables = Array.from(view.container.querySelectorAll("table"));
    const keyboard = tables.find((table) =>
      Array.from(table.querySelectorAll("th")).some((head) =>
        (head.textContent ?? "").trim().toLowerCase() === "key",
      ),
    );
    if (!keyboard) throw new Error("no keyboard table on the page");
    const rows = Array.from(keyboard.querySelectorAll("tbody tr"));
    expect(rows.map((row) => row.querySelector("td")?.textContent?.trim())).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
    expect(KEYBOARD).toHaveLength(3);
    const text = keyboard.textContent ?? "";
    expect(text).not.toContain("Arrow");
  });

  it("documents every prop the playground can print", () => {
    const view = openPage();
    const named = new Set(
      Array.from(view.container.querySelectorAll("table td code")).map((node) =>
        (node.textContent ?? "").trim(),
      ),
    );
    for (const field of [
      "size",
      "tone",
      "shape",
      "variant",
      "label",
      "icon",
      "onClick",
      "disabled",
      "image",
      "className",
      "aria-label",
      "title",
    ]) {
      expect(named.has(field), `${field} has no row`).toBe(true);
    }
    for (const prop of USER_AVATAR_PROPS) {
      expect(prop.type, `${prop.name} has no type`).toBeTruthy();
    }
  });

  it("says in which languages the one string the kit owns is written", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    for (const phrase of [
      "User avatar",
      "Avatar de usuario",
      "Avatar d’utilisateur",
      "Benutzer-Avatar",
      "Avatar do usuário",
      "kit.useravatar.fallback",
    ]) {
      expect(text, `${phrase} is missing`).toContain(phrase);
    }
  });

  it("keeps the keyboard section honest about having no handlers", () => {
    const view = openPage();
    expect(view.container.textContent).toContain("no");
    const tables = Array.from(view.container.querySelectorAll("table"));
    expect(tables.length).toBeGreaterThanOrEqual(3);
  });
});

describe("User Avatar examples", () => {
  it("mounts the four contents side by side", () => {
    const view = render(<Content />);
    const wrappers = Array.from(
      view.container.querySelectorAll<HTMLElement>("div[role='img']"),
    );
    expect(wrappers).toHaveLength(4);
    expect(wrappers[0].textContent).toContain("AR");
    expect(wrappers[1].querySelector("svg")).not.toBeNull();
    expect(wrappers[2].querySelector("img")?.getAttribute("alt")).toBe("");
    expect(wrappers[3].textContent).toContain("🎨");
    for (const wrapper of wrappers) {
      expect(wrapper.getAttribute("aria-label")).toBeTruthy();
    }
  });

  it("walks the ladder, the number and the PrimeVue names", () => {
    const view = render(<Sizes />);
    const widths = Array.from(
      view.container.querySelectorAll<HTMLElement>("div[role='img']"),
    ).map((node) => node.style.width);
    expect(widths.slice(0, 5)).toEqual(["20px", "24px", "32px", "40px", "48px"]);
    expect(widths).toContain("72px");
    // normal / large / xlarge land on md / lg / xl (:104-108).
    expect(widths.slice(-3)).toEqual(["32px", "40px", "48px"]);
  });

  it("names every fallback it shows", () => {
    const view = render(<Fallbacks />);
    const wrappers = Array.from(
      view.container.querySelectorAll<HTMLElement>("div[role='img']"),
    );
    expect(wrappers).toHaveLength(4);
    expect(wrappers.map((node) => node.getAttribute("aria-label"))).toEqual([
      "Ada Lovelace",
      "grace@example.com",
      "User avatar",
      "Broken",
    ]);
    expect(wrappers[0].textContent?.trim()).toBe("A");
    expect(wrappers[1].textContent?.trim()).toBe("G");
    expect(wrappers[2].querySelector("svg")).not.toBeNull();
  });

  it("makes only the two with handlers reachable", () => {
    const view = render(<Clickable />);
    const buttons = Array.from(view.container.querySelectorAll("button"));
    expect(buttons).toHaveLength(2);
    expect((buttons[1] as HTMLButtonElement).disabled).toBe(true);
    const live = view.container.querySelector('[aria-live="polite"]');
    expect(live?.textContent).toContain("Nothing opened yet");
    fireEvent.click(buttons[0]);
    expect(live?.textContent).toContain("Opened Ada Lovelace’s profile.");
  });

  it("keeps the third example out of the tab order", () => {
    const view = render(<Clickable />);
    const images = Array.from(view.container.querySelectorAll("[role='img']"));
    expect(images).toHaveLength(1);
    expect(images[0].hasAttribute("tabindex")).toBe(false);
    expect(images[0].getAttribute("aria-label")).toBe("Katherine Johnson");
  });
});
