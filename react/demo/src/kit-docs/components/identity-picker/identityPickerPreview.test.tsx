import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { IdentityPickerPlayground } from "./IdentityPickerPlayground";
import IdentityPickerPage, {
  IDENTITY_PICKER_LABEL_PROPS,
  IDENTITY_PICKER_PROPS,
  KEYBOARD,
} from "./IdentityPickerPage";
import BareLogo from "./examples/BareLogo";
import LocalisedCopy from "./examples/LocalisedCopy";
import OfferedModes from "./examples/OfferedModes";
import ProjectIdentity from "./examples/ProjectIdentity";
import { BROKEN_SRC, LOGO_SRC } from "./identityPickerFixture";
import { READOUT_VALUE, STAGE_CLASS } from "./identityPickerStage";

/**
 * The preview is this page’s claim: the card on screen is the card the Code view
 * prints, one union value drives the avatar, the tiles, the dropzone and the
 * initials field together, and what the card hands back is what the readout says.
 * So these tests read the DOM the component produced — `role`s, `aria-*`s,
 * `aria-pressed`, the composed subtitle — rather than trusting the caption.
 *
 * What jsdom cannot do is not asserted: no image is ever fetched, so a broken
 * `src` is provoked with `fireEvent.error` the way a real network would, and the
 * grid’s column count is whatever jsdom computes (nothing), which is exactly the
 * case the handler’s own fallback is written for (:196).
 */

afterEach(cleanup);

const open = (): ReturnType<typeof render> => {
  const view = render(<IdentityPickerPlayground />);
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

const readout = (view: ReturnType<typeof render>): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${READOUT_VALUE}"]`)
    ?.textContent?.trim() ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  stage(view)
    .querySelector<HTMLElement>("[data-stage-caption]")
    ?.textContent?.trim() ?? "";

/** The header avatar’s own box, whether it is a named div or an <img>. */
const avatarBox = (view: ReturnType<typeof render>): HTMLElement => {
  const img = stage(view).querySelector<HTMLImageElement>("img");
  if (img?.parentElement) return img.parentElement;
  const named = stage(view).querySelector<HTMLElement>(
    '[role="img"][aria-label^="Identity preview:"]',
  );
  if (named) return named;
  const fallback = stage(view).querySelector<HTMLElement>(
    '[role="img"][aria-label="Identity preview"]',
  );
  if (fallback?.parentElement) return fallback.parentElement;
  throw new Error("no identity avatar on the stage");
};

const tile = (view: ReturnType<typeof render>, label: string): HTMLButtonElement => {
  const node = stage(view).querySelector<HTMLButtonElement>(
    `div[aria-label="Emoji picker"] button[aria-label="${label}"]`,
  );
  if (!node) throw new Error(`no tile labelled "${label}" in the grid`);
  return node;
};

const tileLabels = (view: ReturnType<typeof render>): string[] =>
  Array.from(
    stage(view).querySelectorAll<HTMLButtonElement>(
      'div[aria-label="Emoji picker"] button[aria-label]',
    ),
  ).map((node) => node.getAttribute("aria-label") ?? "");

const grid = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>('div[aria-label="Emoji picker"]');
  if (!node) throw new Error("no emoji grid on the stage");
  return node;
};

/** The card’s own search field, which is specimen furniture, not a control. */
const search = (view: ReturnType<typeof render>, value: string): void => {
  const field = stage(view).querySelector<HTMLInputElement>(
    'input[placeholder="Search emoji (e.g. rocket, fire, code)"]',
  );
  if (!field) throw new Error("the card renders no search field");
  fireEvent.change(field, { target: { value } });
};

const cardText = (view: ReturnType<typeof render>, selector: string): string =>
  stage(view).querySelector<HTMLElement>(selector)?.textContent?.trim() ?? "";

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: ReturnType<typeof render>, label: string): HTMLElement[] => {
  // One leaf <span> per label above one control, so the label is matched on a
  // childless node — a container whose whole text happens to equal a lone
  // field’s label would otherwise answer for it.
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

/** Any option that is not the blank “not passed” one, whatever the list holds. */
const chooseOther = (view: ReturnType<typeof render>, label: string): string => {
  const box = fieldBox(view, label);
  const option = Array.from(box.querySelectorAll("option")).find(
    (node) => (node.getAttribute("value") ?? "") !== "",
  );
  if (!option) throw new Error(`"${label}" offers nothing but its blank option`);
  const value = option.getAttribute("value") ?? "";
  fireEvent.change(box.querySelector("select")!, { target: { value } });
  return value;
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

/** The `modes` row is its own custom control: one checkbox per kind. */
const offer = (view: ReturnType<typeof render>, mode: string, on: boolean): void => {
  const box = fieldBox(view, MODES);
  const checkbox = Array.from(box.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).find(
    (node) => (node.parentElement?.textContent ?? "").trim() === mode,
  );
  if (!checkbox) throw new Error(`no checkbox for the "${mode}" kind`);
  if (checkbox.checked !== on) fireEvent.click(checkbox);
};

const pickSwatch = (view: ReturnType<typeof render>, label: string, hue: string): void => {
  fireEvent.click(within(fieldBox(view, label)).getByRole("button", { name: hue }));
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
const KIND = "the identity — which kind the card is showing";
const EMOJI = "emoji — a mark from the bundled catalogue";
const IMAGE = "image — what the saved src points at";
const MONOGRAM = "monogram — the letters, drawn upper-cased";
const NAME = "name — the source for automatic initials";
const MODES = "modes — the kinds the card is allowed to offer";
const COMPACT = "compact — category beside search, fields inline";
const VARIANT = "variant";
const TONE = "tone — the card, and the tiles, chips, selector segments and avatar on it";
const SIZE = "size — the card’s own rung";
const ICON_SIZE = "iconSize — the header avatar on a rung of its own";
const PADDING = "padding — otherwise the card picks from compact";
const CORNER = "corner — the avatar and the tiles follow it too";
const RAISED = "raisedSurface — the card on a background of its own tint";
const TRACK_VARIANT = "trackVariant — the segmented selector’s own surface";
const TRACK_TONE = "trackTone — the selector’s accent, over the card’s";
const TRACK_BG = "trackBackground — the selector’s track painted at all";
const BARE = "bareImagePreview — an image sits as drawn, wash and hairline gone";
const INPUT_TONE = "inputTone — what the nested fields focus in";
const INPUT_FILL = "inputFillTone — the hue the nested fields are filled with";
const DISABLED = "disabled";
const LOADING = "loading — the same lock, and the card says it is busy";
const ERROR = "error — the message the card reports below its controls";
const TITLE = "labels.title — the card’s heading, when English is not what you need";
const CLASS_NAME = "className — added to the card";

describe("Identity Picker preview — one value, four surfaces", () => {
  it("says what the card is and what it offers", () => {
    const view = open();
    expect(cardText(view, "h3")).toBe("Project identity");
    expect(
      Array.from(stage(view).querySelectorAll("p")).map((node) =>
        (node.textContent ?? "").trim(),
      ),
    ).toContain("Choose an emoji, upload an image, or use monogram initials.");
    const segments = Array.from(stage(view).querySelectorAll('[role="radio"]')).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(segments).toEqual(["Emoji picker", "Upload image", "Monogram"]);
  });

  it("names the avatar for the identity it carries", () => {
    const view = open();
    const box = avatarBox(view);
    expect(box.getAttribute("role")).toBe("img");
    expect(box.getAttribute("aria-label")).toBe("Identity preview: ⚡");
    // The glyph inside is decorative, so it is never said twice.
    expect(box.querySelector('[aria-hidden="true"]')?.textContent).toBe("⚡");
  });

  it("presses only the tile the identity is", () => {
    const view = open();
    expect(tile(view, "Lightning").getAttribute("aria-pressed")).toBe("true");
    expect(tile(view, "Rocket").getAttribute("aria-pressed")).toBe("false");
    // Named by the catalogue’s label, not by the picture.
    expect(tile(view, "Rocket").textContent).toBe("🚀");
  });

  it("starts on Recommended and lets a search cross categories", async () => {
    const view = open();
    // Target is in the catalogue but not flagged recommended.
    expect(tileLabels(view)).not.toContain("Target");
    search(view, "goal");
    await waitFor(() => expect(tileLabels(view)).toContain("Target"));
  });

  it("finds an emoji by a keyword no label contains", async () => {
    const view = open();
    search(view, "launch");
    await waitFor(() => expect(tileLabels(view)).toEqual(["Rocket"]));
  });

  it("says out loud when a search empties the grid", async () => {
    const view = open();
    search(view, "zzzzz");
    await waitFor(() =>
      expect(stage(view).querySelector('[role="status"]')?.textContent).toContain(
        "No emoji match your search.",
      ),
    );
  });

  it("gives the compact chooser a name and the roomy one chips", () => {
    const view = open();
    expect(
      stage(view).querySelector('select[aria-label="Emoji categories"]'),
    ).not.toBeNull();
    flip(view, COMPACT);
    expect(stage(view).querySelector('select[aria-label="Emoji categories"]')).toBeNull();
    const chip = Array.from(stage(view).querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Recommended",
    );
    expect(chip?.getAttribute("aria-pressed")).toBe("true");
  });

  it("swaps the named avatar for an image with an alt", () => {
    const view = open();
    choose(view, KIND, "image");
    const img = stage(view).querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("alt")).toBe("Identity preview");
    expect(img?.getAttribute("src")).toBe(LOGO_SRC);
    // Seated against the card: the hairline is on.
    expect(avatarBox(view).className).toContain("border");
  });

  it("takes the wash and the hairline off a bare image, and keeps the shape", () => {
    const view = open();
    choose(view, KIND, "image");
    pickSwatch(view, TONE, "blue");
    const seated = avatarBox(view).className;
    flip(view, BARE);
    const bare = avatarBox(view).className;
    expect(bare).not.toContain("border");
    expect(seated).toContain("border");
    // The shape is still the component’s.
    expect(bare).toContain("overflow-hidden");
  });

  it("falls back to the kit’s file glyph when the saved src will not load", () => {
    const view = open();
    choose(view, KIND, "image");
    choose(view, IMAGE, "A src that cannot load");
    const img = stage(view).querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(BROKEN_SRC);
    // jsdom never fetches, so the failure is provoked the way a network would.
    fireEvent.error(img!);
    const fallback = stage(view).querySelector('[aria-label="Identity preview"]');
    expect(fallback?.getAttribute("role")).toBe("img");
    expect(fallback?.querySelector("svg")).not.toBeNull();
  });

  it("upper-cases what the reader types as a monogram", () => {
    const view = open();
    choose(view, KIND, "monogram");
    typeInto(view, MONOGRAM, "gh");
    expect(avatarBox(view).getAttribute("aria-label")).toBe("Identity preview: GH");
    const field = Array.from(stage(view).querySelectorAll<HTMLInputElement>("input")).find(
      (node) => node.getAttribute("aria-label") === "Initials",
    );
    expect(field?.value).toBe("GH");
  });

  it("derives automatic initials from the name, and hands them back on request", () => {
    const view = open();
    choose(view, KIND, "none");
    typeInto(view, NAME, "Grace Hopper");
    expect(avatarBox(view).getAttribute("aria-label")).toBe("Identity preview: GH");
    fireEvent.click(within(stage(view)).getByRole("radio", { name: "Monogram" }));
    fireEvent.click(
      within(stage(view)).getByRole("button", { name: "Use automatic initials" }),
    );
    expect(readout(view)).toContain('"type":"monogram"');
    expect(readout(view)).toContain('"text":"GH"');
  });

  it("asks a question mark when there is no name to take a letter from", () => {
    const view = open();
    choose(view, KIND, "none");
    expect(avatarBox(view).getAttribute("aria-label")).toBe("Identity preview: ?");
  });

  it("hands back null when Reset is pressed", () => {
    const view = open();
    fireEvent.click(within(stage(view)).getByRole("button", { name: "Reset" }));
    expect(readout(view)).toContain("null, which is what Reset hands back");
    expect(tileLabels(view).length).toBeGreaterThan(0);
    expect(
      Array.from(grid(view).querySelectorAll("button[aria-pressed=true]")),
    ).toHaveLength(0);
  });

  it("starts the tally again for a new specimen and keeps a locked one inert", () => {
    const view = open();
    fireEvent.click(tile(view, "Rocket"));
    expect(readout(view)).toContain("🚀");
    // A card seeded with another identity is another card.
    choose(view, KIND, "monogram");
    expect(readout(view)).toContain("nothing yet");
    flip(view, DISABLED);
    choose(view, KIND, "emoji");
    fireEvent.click(tile(view, "Rocket"));
    expect(readout(view)).toContain("nothing yet");
  });

  it("locks every control it renders and stops handing anything back", () => {
    const view = open();
    flip(view, DISABLED);
    const buttons = Array.from(stage(view).querySelectorAll<HTMLButtonElement>("button"));
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((node) => node.disabled)).toBe(true);
    fireEvent.click(tile(view, "Rocket"));
    expect(readout(view)).toContain("nothing yet");
  });

  it("says it is busy while it is loading", () => {
    const view = open();
    flip(view, LOADING);
    const busy = stage(view).querySelector('[aria-busy="true"]');
    expect(busy).not.toBeNull();
    expect(
      (
        within(stage(view).querySelector('[aria-busy="true"]') ?? stage(view)).getByRole(
          "button",
          { name: "Reset" },
        ) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it("reports an error in an alert that stays outside the lock", () => {
    const view = open();
    typeInto(view, ERROR, "That identity is already taken. Choose another.");
    flip(view, DISABLED);
    const alert = stage(view).querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("That identity is already taken.");
  });

  it("drops the segmented selector when only one kind is offered, and writes a shorter subtitle", () => {
    const view = open();
    offer(view, "image", false);
    offer(view, "monogram", false);
    expect(stage(view).querySelector('[role="radiogroup"]')).toBeNull();
    expect(
      Array.from(stage(view).querySelectorAll("p")).map((node) =>
        (node.textContent ?? "").trim(),
      ),
    ).toContain("Choose an emoji.");
    expect(stage(view).querySelector("input[type=file]")).toBeNull();
  });

  it("leaves only the header and Reset when nothing is offered", () => {
    const view = open();
    for (const mode of ["emoji", "image", "monogram"]) offer(view, mode, false);
    expect(stage(view).querySelector('[role="radiogroup"]')).toBeNull();
    expect(stage(view).querySelector("input")).toBeNull();
    expect(within(stage(view)).getByRole("button", { name: "Reset" })).not.toBeNull();
    expect(caption(view)).toContain("no kind at all");
  });

  it("follows one value across the avatar, the tiles and the initials field", () => {
    const view = open();
    fireEvent.click(tile(view, "Rocket"));
    expect(avatarBox(view).getAttribute("aria-label")).toBe("Identity preview: 🚀");
    expect(tile(view, "Rocket").getAttribute("aria-pressed")).toBe("true");
    expect(readout(view)).toContain("🚀");
  });
});

describe("Identity Picker preview — what the caption and the Code view say", () => {
  it("describes the card in the reader’s own words, and cites nothing", () => {
    const view = open();
    expect(caption(view)).toContain("outlined card with no hue of its own");
    expect(caption(view)).toContain("all three kinds");
    pickSwatch(view, TONE, "blue");
    choose(view, SIZE, "lg");
    expect(caption(view)).toContain("tinted blue");
    expect(caption(view)).toContain("lg");
    // Citations belong to the tables and the prose, never to reader-facing text.
    expect(caption(view)).not.toMatch(/\(:\d/);
    const hint = Array.from(view.container.querySelectorAll("p")).find((node) =>
      (node.textContent ?? "").includes("walk the grid"),
    );
    expect(hint).toBeDefined();
    expect(hint?.textContent ?? "").not.toMatch(/\(:\d/);
  });

  it("names the nested fields’ own accents when the reader gives them one", () => {
    const view = open();
    pickSwatch(view, INPUT_TONE, "amber");
    expect(caption(view)).toContain("answer their own accents");
  });

  it("lets the segmented selector wear a surface, an accent, and no track at all", () => {
    const view = open();
    pickSwatch(view, TRACK_TONE, "rose");
    const tinted = stage(view).querySelector('[role="radiogroup"]');
    expect(tinted?.className).toContain("bg-rose-50/80");
    expect(caption(view)).toContain("takes its accent from rose");
    choose(view, TRACK_VARIANT, "glass");
    const painted = stage(view).querySelector('[role="radiogroup"]');
    expect(painted?.className).toContain("backdrop-blur-xl");
    expect(caption(view)).toContain("wears a glass track");
    flip(view, TRACK_BG);
    const bare = stage(view).querySelector('[role="radiogroup"]');
    expect(bare).not.toBeNull();
    expect(bare?.className).not.toContain("bg-rose-50/80");
    expect(caption(view)).toContain("has no track at all");
    const code = showCode(view);
    expect(code).toContain('trackVariant="glass"');
    expect(code).toContain('trackTone="rose"');
    expect(code).toContain("trackBackground={false}");
  });

  it("prints the card that is on the screen, down to the hoisted src", () => {
    const view = open();
    choose(view, KIND, "image");
    flip(view, BARE);
    pickSwatch(view, TONE, "blue");
    choose(view, SIZE, "lg");
    choose(view, ICON_SIZE, "xl");
    // DOM first: the Code view unmounts the stage.
    expect(stage(view).querySelector("img")).not.toBeNull();
    const code = showCode(view);
    expect(code).toContain('tone="blue"');
    expect(code).toContain('size="lg"');
    expect(code).toContain('iconSize="xl"');
    expect(code).toMatch(/\bbareImagePreview\b(?!={)/);
    expect(code).toContain("const LOGO_SRC = ");
    expect(code).toContain("src: LOGO_SRC");
  });

  it("shows the reader only the controls that mean something right now", () => {
    const view = open();
    expect(hasField(view, EMOJI)).toBe(true);
    expect(hasField(view, IMAGE)).toBe(false);
    expect(hasField(view, MONOGRAM)).toBe(false);
    choose(view, KIND, "monogram");
    expect(hasField(view, EMOJI)).toBe(false);
    expect(hasField(view, MONOGRAM)).toBe(true);
  });

  it("prints the card’s wear, the raised depth and the fields’ own fill", () => {
    const view = open();
    choose(view, VARIANT, "glass");
    flip(view, RAISED);
    pickSwatch(view, INPUT_FILL, "rose");
    const seated = avatarBox(view).className;
    expect(seated).toContain("border");
    const code = showCode(view);
    expect(code).toContain('variant="glass"');
    expect(code).toMatch(/\braisedSurface\b(?!={)/);
    expect(code).toContain('inputFillTone="rose"');
  });

  it("moves the mark along the catalogue and keeps the avatar in step", () => {
    const view = open();
    choose(view, EMOJI, "🚀 Rocket");
    expect(avatarBox(view).getAttribute("aria-label")).toBe("Identity preview: 🚀");
    expect(tile(view, "Rocket").getAttribute("aria-pressed")).toBe("true");
    const code = showCode(view);
    expect(code).toContain('emoji: "🚀"');
  });

  it("keeps a prop the reader never touched out of the snippet", () => {
    const view = open();
    const code = showCode(view);
    expect(code).not.toContain("modes=");
    expect(code).not.toContain("compact=");
    expect(code).not.toContain("padding=");
    expect(code).not.toContain("corner=");
    expect(code).not.toContain("error=");
    expect(code).not.toContain("className=");
  });

  it("prints what the checkboxes and the copy box decide", () => {
    const view = open();
    offer(view, "image", false);
    typeInto(view, TITLE, "Brand mark");
    const code = showCode(view);
    expect(code).toContain('modes={["emoji","monogram"]}');
    expect(code).toContain('labels={{ title: "Brand mark" }}');
  });

  it("hands the class the reader typed to the card", () => {
    const view = open();
    typeInto(view, CLASS_NAME, "kit-docs-max-width-check");
    expect(stage(view).querySelector(".kit-docs-max-width-check")).not.toBeNull();
  });

  it("lets the corner and padding stay the card’s until the reader picks one", () => {
    const view = open();
    const corner = chooseOther(view, CORNER);
    const padding = chooseOther(view, PADDING);
    const code = showCode(view);
    expect(code).toContain(`corner="${corner}"`);
    expect(code).toContain(`padding="${padding}"`);
  });
});

describe("Identity Picker examples", () => {
  it("keeps the value of a controlled card where the app put it", () => {
    const view = render(<ProjectIdentity />);
    const live = view.container.querySelector<HTMLElement>('[aria-live="polite"]');
    if (!live) throw new Error("the example renders no live region");
    expect(live.textContent).toContain("Nothing saved yet.");
    fireEvent.click(within(view.container).getByRole("button", { name: "Rocket" }));
    expect(live.textContent).toContain("the emoji 🚀");
    fireEvent.click(within(view.container).getByRole("button", { name: "Reset" }));
    expect(live.textContent).toContain("no identity");
  });

  it("offers what each card was told to offer, and no more", () => {
    const view = render(<OfferedModes />);
    expect(within(view.container).getAllByRole("radiogroup")).toHaveLength(1);
    const text = view.container.textContent ?? "";
    expect(text).toContain("Choose an emoji.");
    expect(text).toContain("Upload an image or use monogram initials.");
  });

  it("draws the same mark seated once and bare once", () => {
    const view = render(<BareLogo />);
    const images = Array.from(view.container.querySelectorAll("img"));
    expect(images).toHaveLength(2);
    const seated = images[0].parentElement?.className ?? "";
    const bare = images[1].parentElement?.className ?? "";
    expect(seated).toContain("border");
    expect(bare).not.toContain("border");
  });

  it("draws every string of a localised card from the app’s copy", () => {
    const view = render(<LocalisedCopy />);
    const text = view.container.textContent ?? "";
    expect(text).toContain("Identité du projet");
    expect(text).toContain("Téléverser une image");
    expect(text).toContain("Réinitialiser");
    // The composed subtitle is gone, replaced by the app’s own sentence.
    expect(text).not.toContain("Choose an emoji");
    expect(view.container.querySelector('[lang="fr"]')).not.toBeNull();
  });
});

describe("Identity Picker page — the tables", () => {
  const openPage = (): ReturnType<typeof render> => {
    const view = render(<IdentityPickerPage />);
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    return view;
  };

  it("lists exactly the keys the grid handler has and the browser gives, and no invented ones", () => {
    const view = openPage();
    const tables = Array.from(view.container.querySelectorAll("table"));
    const keyboard = tables.find((table) =>
      Array.from(table.querySelectorAll("th")).some(
        (head) => (head.textContent ?? "").trim().toLowerCase() === "key",
      ),
    );
    if (!keyboard) throw new Error("no keyboard table on the page");
    const rows = Array.from(keyboard.querySelectorAll("tbody tr"));
    expect(rows.map((row) => row.querySelector("td")?.textContent?.trim())).toEqual([
      "Tab",
      "Enter",
      "Space",
      "ArrowRight",
      "ArrowLeft",
      "ArrowDown",
      "ArrowUp",
      "Home",
      "End",
      "Any other key",
    ]);
    expect(KEYBOARD).toHaveLength(10);
    const text = keyboard.textContent ?? "";
    expect(view.container.textContent ?? "").toContain("roving focus");
    // Nothing the source does not do.
    expect(text).not.toContain("Escape");
    expect(text).not.toContain("Ctrl+");
  });

  it("documents every prop the playground can print", () => {
    const view = openPage();
    const named = new Set(
      Array.from(view.container.querySelectorAll("table td code")).map((node) =>
        (node.textContent ?? "").trim(),
      ),
    );
    for (const prop of [
      "value",
      "defaultValue",
      "onChange",
      "onReject",
      "name",
      "emojis",
      "fontFamily",
      "size",
      "iconSize",
      "bareImagePreview",
      "compact",
      "inputTone",
      "inputFillTone",
      "modes",
      "disabled",
      "loading",
      "error",
      "maxImageSize",
      "labels",
      "uploadLabels",
      "className",
    ]) {
      expect(named.has(prop), `${prop} has no row`).toBe(true);
    }
    for (const prop of IDENTITY_PICKER_PROPS) {
      expect(prop.type, `${prop.name} has no type`).toBeTruthy();
    }
  });

  it("lists all fourteen strings the app can take over", () => {
    const view = openPage();
    expect(IDENTITY_PICKER_LABEL_PROPS).toHaveLength(14);
    const text = view.container.textContent ?? "";
    expect(text).toContain("Identity preview");
    expect(text).toContain("No emoji match your search.");
    expect(text).toContain("Use automatic initials");
  });

  it("says plainly that the kit owns none of the copy on the card", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain("Internationalization");
    expect(text).toContain("owns no copy");
    expect(text).toContain("no entry in any built-in catalog");
    // The two locale-sensitive behaviours, named as such.
    expect(text).toContain("toLocaleUpperCase()");
    expect(text).toContain("128-entry");
    expect(text).toContain("escape hatch");
  });

  it("names the roles the card really carries, including the ones that do not land", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain("Identity preview: 🚀");
    expect(text).toContain('role="status"');
    expect(text).toContain('role="alert"');
    expect(text).toContain("aria-pressed");
    // The two names that do not survive: a div carrying aria-label with no role.
    expect(text).toContain("is not a valid target for it");
  });

  it("keeps source citations out of the controls the reader clicks", () => {
    const view = openPage();
    const labels = Array.from(view.container.querySelectorAll("span")).filter(
      (node) => node.childElementCount === 0 && !node.closest("button"),
    );
    const texts = labels.map((node) => (node.textContent ?? "").trim());
    expect(texts.length).toBeGreaterThan(20);
    for (const text of texts) {
      expect(text, `label "${text}" carries a citation`).not.toMatch(/\(:\d+/);
    }
  });
});
