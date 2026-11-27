import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { SlugInputPlayground } from "./SlugInputPlayground";
import SlugInputPage, { KEYBOARD, SLUG_INPUT_PROPS } from "./SlugInputPage";
import Basic from "./examples/Basic";
import CustomRules from "./examples/CustomRules";
import Validation from "./examples/Validation";
import {
  CASE_OPTIONS,
  CUSTOM_LABEL,
  DEFAULT_PLACEHOLDER,
  DEFAULT_TITLE,
  ERROR_TEXT,
  HELP_TEXT,
  HINT_TEXT,
  MODE_OPTIONS,
  READOUT_PAIR,
  SEPARATOR_OPTIONS,
  SLUG_LABEL_OPTIONS,
  STATUS_OPTIONS,
  SURFACE_OPTIONS,
  TRANSFORM_OPTIONS,
  UNTYPED,
  VARIANT_OPTIONS,
  STAGE_CLASS,
} from "./slugFixture";

/**
 * The preview is this page’s claim: the field on screen derives its slug the way the
 * component does, the notes obey the rules the source states, and nothing the caption
 * says is a story the DOM contradicts.
 *
 * So these tests read what the component produced — the slug paragraph’s text, the
 * `aria-describedby` list, the class list of the box and each note — rather than trusting
 * that a control which exists does something. jsdom’s limits are left alone: no computed
 * style is claimed, only the classes and attributes the kit itself writes.
 */

afterEach(cleanup);

const open = (): ReturnType<typeof render> => {
  const view = render(<SlugInputPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): ReturnType<typeof render> => render(<SlugInputPage />);

const stage = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `.${STAGE_CLASS.split(" ").join(".")}`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const field = (view: ReturnType<typeof render>): HTMLInputElement => {
  const node = stage(view).querySelector<HTMLInputElement>("input");
  if (!node) throw new Error("the stage renders no input element");
  return node;
};

/** The presentational box the surface is painted on. */
const box = (view: ReturnType<typeof render>): HTMLElement => {
  const parent = field(view).parentElement;
  if (!parent) throw new Error("the input has no field box");
  return parent;
};

/** The component’s own root column, which the playground does not own. */
const column = (view: ReturnType<typeof render>): HTMLElement => {
  const node = box(view).parentElement;
  if (!node) throw new Error("the field box has no parent");
  return node;
};

const slugLine = (view: ReturnType<typeof render>): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>("[data-slug]");

const slugText = (view: ReturnType<typeof render>): string =>
  slugLine(view)?.textContent?.trim() ?? "";

const note = (view: ReturnType<typeof render>, kind: string): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>(`[id$="-${kind}"]`);

const describedBy = (view: ReturnType<typeof render>): string[] =>
  (field(view).getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);

const readout = (view: ReturnType<typeof render>): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${READOUT_PAIR}"]`)
    ?.textContent?.trim() ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  stage(view)
    .querySelector<HTMLElement>("[data-stage-caption]")
    ?.textContent?.trim() ?? "";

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
    const boxNode = node.parentElement;
    if (boxNode) seen.add(boxNode);
  }
  return Array.from(seen);
};

const controlBox = (
  view: ReturnType<typeof render>,
  label: string,
): HTMLElement | undefined => {
  const boxes = labelBoxes(view, label);
  return boxes.find((node) => node.querySelector(CONTROL_ROW)) ?? boxes[0];
};

const fieldBox = (view: ReturnType<typeof render>, label: string): HTMLElement => {
  const node = controlBox(view, label);
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

const hasField = (view: ReturnType<typeof render>, label: string): boolean =>
  controlBox(view, label) !== undefined;

/** A choice, however the chrome chose to render it: a `MultiToggle` or a `Select`. */
const choose = (view: ReturnType<typeof render>, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase() ||
        each.getAttribute("value") === value,
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? value },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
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
  const node = fieldBox(view, label);
  const input = node.querySelector("input, textarea");
  if (!input) throw new Error(`no text box for "${label}"`);
  fireEvent.change(input, { target: { value } });
};

const typeField = (view: ReturnType<typeof render>, value: string): void => {
  fireEvent.change(field(view), { target: { value } });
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

/** The option’s reader-facing label, so a test never retypes one. */
const labelFor = (
  list: readonly { value: string; label: string }[],
  value: string,
): string => {
  const option = list.find((each) => each.value === value);
  if (!option) throw new Error(`no option "${value}"`);
  return option.label;
};

// The reader-facing labels, spelled exactly as the config spells them.
const DEFAULT_VALUE = "defaultValue — the text the field opens with";
const MODE = "who holds the text — the browser, or the app";
const PLACEHOLDER = "placeholder — what an empty field hints";
const DISABLED = "disabled — off, and out of the tab order";
const READ_ONLY = "readOnly — readable, selectable, uneditable";
const REQUIRED = "required — the browser insists on a value";
const ARIA_LABEL = "aria-label — the field’s name, when no label element carries it";
const SHOW_SLUG = "showSlug — the line under the box";
const SLUG_LABEL = "slugLabel — a prefix in front of the slug";
const SLUG_LABEL_TEXT = "the prefix’s own text";
const SLUGIFY = "slugify — replace the whole algorithm";
const SEPARATOR = "separator — what whitespace runs collapse to";
const CASING = "case — applied last, so it can keep what was typed";
const ALLOWED = "allowed — extra characters kept beside letters and digits";
const TRANSFORM = "transform — a rewrite before the rules run";
const ERROR = "error — the rose note that also implies the error state";
const HINT = "hint — the muted note an error takes the place of";
const HELP_NOTE = "helpText — the note that survives an error";
const VARIANT = "variant — which of the six surfaces";
const SIZE = "size — the shared rung, and the notes’ type scale";
const TONE = "tone — the hue focus and the glow follow";
const FILL_TONE = "fillTone — a hue for the fill alone";
const STATUS = "validationStatus — the field’s own verdict";
const SURFACE = "the surface the notes are drawn on";

const BASE_SLUG = "hello_world_foo_bar_2024";

describe("Slug Input preview — the field on the stage", () => {
  it("mounts a real input seeded with the text the snippet prints", () => {
    const view = open();
    const input = field(view);
    expect(input.tagName).toBe("INPUT");
    expect(input.value).toBe(DEFAULT_TITLE);
    expect(input.getAttribute("readonly")).toBeNull();
    expect(input.getAttribute("disabled")).toBeNull();
  });

  it("stacks the field, the slug line and the notes in the component’s own column", () => {
    const view = open();
    const root = column(view);
    expect(root.tagName).toBe("SPAN");
    expect(root.className).toContain("flex-col");
    const paragraphs = Array.from(root.querySelectorAll("p"));
    expect(root.firstElementChild).toBe(box(view));
    expect(paragraphs).toHaveLength(1);
    expect(paragraphs[0]).toBe(slugLine(view));
  });

  it("shows the slug the kit’s own algorithm derives, as one text node", () => {
    const view = open();
    const line = slugLine(view);
    if (!line) throw new Error("no slug line rendered");
    expect(line.tagName).toBe("P");
    expect(line.getAttribute("data-slug")).toBe("true");
    expect(line.getAttribute("aria-live")).toBe("polite");
    expect(slugText(view)).toBe(BASE_SLUG);
    // No child element: the prefix and the slug are one string, not two styled runs.
    expect(line.childElementCount).toBe(0);
  });

  it("names the slug line to the field, first in the described-by list", () => {
    const view = open();
    const ids = describedBy(view);
    expect(ids).toHaveLength(1);
    expect(ids[0]).toMatch(/-slug$/);
    expect(
      view.container.querySelector(`[id="${ids[0]}"]`)?.textContent,
    ).toContain(BASE_SLUG);
  });

  it("takes the id out of the list when the line is switched off", () => {
    const view = open();
    flip(view, SHOW_SLUG);
    expect(slugLine(view)).toBeNull();
    expect(describedBy(view)).toEqual([]);
    // The field itself is untouched by a purely visual switch.
    expect(field(view).value).toBe(DEFAULT_TITLE);
    expect(caption(view)).toContain("switched off");
  });

  it("keeps saying what the value would slug to, even when it is hidden", () => {
    const view = open();
    flip(view, SHOW_SLUG);
    expect(caption(view)).toContain(`“${BASE_SLUG}”`);
  });

  it("draws no slug line at all when nothing survives the rules", () => {
    const view = open();
    typeInto(view, DEFAULT_VALUE, "  !!! ");
    expect(slugLine(view)).toBeNull();
    expect(describedBy(view)).toEqual([]);
    expect(caption(view)).toContain("nothing sluggable");
  });

  it("re-derives the slug on every keystroke, Unicode intact", () => {
    const view = open();
    typeField(view, "Café  Über  Straße!!");
    expect(slugText(view)).toBe("cafe_uber_straße");
  });

  it("reports the pair onValueChange handed over, and says so when it has not", () => {
    const view = open();
    expect(readout(view)).toBe(UNTYPED);
    typeField(view, "Release Notes");
    expect(readout(view)).toContain("Release Notes");
    expect(readout(view)).toContain("release_notes");
  });

  it("mounts a fresh field when the text it opens with changes", () => {
    const view = open();
    typeInto(view, DEFAULT_VALUE, "My Second Post");
    expect(field(view).value).toBe("My Second Post");
    expect(slugText(view)).toBe("my_second_post");
  });

  it("prefixes the slug with the kit’s own label, then with the reader’s", () => {
    const view = open();
    choose(view, SLUG_LABEL, labelFor(SLUG_LABEL_OPTIONS, "kit"));
    expect(slugText(view)).toBe(`id: ${BASE_SLUG}`);

    choose(view, SLUG_LABEL, labelFor(SLUG_LABEL_OPTIONS, "custom"));
    expect(slugText(view)).toBe(`${CUSTOM_LABEL} ${BASE_SLUG}`);

    typeInto(view, SLUG_LABEL_TEXT, "   ");
    expect(slugText(view)).toBe(BASE_SLUG);

    choose(view, SLUG_LABEL, labelFor(SLUG_LABEL_OPTIONS, "off"));
    expect(slugText(view)).toBe(BASE_SLUG);
  });

  it("hides the prefix’s own text until the prefix needs it", () => {
    const view = open();
    expect(hasField(view, SLUG_LABEL_TEXT)).toBe(false);
    choose(view, SLUG_LABEL, labelFor(SLUG_LABEL_OPTIONS, "custom"));
    expect(hasField(view, SLUG_LABEL_TEXT)).toBe(true);
  });
});

describe("Slug Input preview — the rules the slug is derived by", () => {
  it("collapses whitespace to the separator the reader chose", () => {
    const view = open();
    choose(view, SEPARATOR, labelFor(SEPARATOR_OPTIONS, "-"));
    expect(slugText(view)).toBe("hello-world-foobar-2024");
    expect(caption(view)).toContain("collapse to a dash");
  });

  it("runs the words together when the separator is nothing at all", () => {
    const view = open();
    choose(view, SEPARATOR, labelFor(SEPARATOR_OPTIONS, ""));
    // An empty separator removes nothing, so the whitespace simply disappears.
    expect(slugText(view)).toBe("helloworldfoobar2024");
    expect(caption(view)).toContain("no separator at all");
  });

  it("applies casing last, so preserve keeps what was typed", () => {
    const view = open();
    choose(view, CASING, labelFor(CASE_OPTIONS, "upper"));
    expect(slugText(view)).toBe(BASE_SLUG.toUpperCase());
    choose(view, CASING, labelFor(CASE_OPTIONS, "preserve"));
    expect(slugText(view)).toBe("Hello_World_Foo_Bar_2024");
    expect(caption(view)).toContain("kept exactly as it was typed");
  });

  it("keeps an allowed character beside letters and digits", () => {
    const view = open();
    typeInto(view, DEFAULT_VALUE, "Release v1.2.3 Final");
    typeInto(view, ALLOWED, ".");
    expect(slugText(view)).toBe("release_v1.2.3_final");
    expect(caption(view)).toContain("kept alongside letters and digits");
  });

  it("drops symbols rather than turning them into separators", () => {
    const view = open();
    typeField(view, "Tea & Biscuits");
    expect(slugText(view)).toBe("tea_biscuits");
  });

  it("runs the transform before the rules, so a rewrite can add words", () => {
    const view = open();
    choose(view, TRANSFORM, labelFor(TRANSFORM_OPTIONS, "and"));
    typeField(view, "Tea & Biscuits");
    expect(slugText(view)).toBe("tea_and_biscuits");
    expect(caption(view)).toContain("before the rules run");
  });

  it("lets the override replace the algorithm and hides the rules with it", () => {
    const view = open();
    flip(view, SLUGIFY);
    expect(slugText(view)).toBe("hello,-world");
    for (const label of [SEPARATOR, CASING, ALLOWED, TRANSFORM]) {
      expect(hasField(view, label), `${label} still offered`).toBe(false);
    }
    expect(caption(view)).toContain("never consulted");
  });

  it("prints the rules as the one object they are, in the Code view", () => {
    const view = open();
    choose(view, SEPARATOR, labelFor(SEPARATOR_OPTIONS, "-"));
    choose(view, CASING, labelFor(CASE_OPTIONS, "upper"));
    typeInto(view, ALLOWED, ".");
    // The stage first, because the Code view unmounts it.
    const derived = slugText(view);
    const code = showCode(view);
    expect(code).toContain(
      'slugifyOptions={{ separator: "-", case: "upper", allowed: "." }}',
    );
    // The stage and the snippet agree on the same slug.
    expect(derived).toBe("HELLO-WORLD-FOOBAR-2024");
  });
});

describe("Slug Input preview — what the field says about itself", () => {
  it("paints an error rose and lets it imply the invalid state", () => {
    const view = open();
    flip(view, ERROR);
    const line = note(view, "error");
    if (!line) throw new Error("no error note rendered");
    expect(line.textContent).toContain(ERROR_TEXT);
    expect(line.className).toContain("text-rose-600");
    expect(field(view).getAttribute("aria-invalid")).toBe("true");
    expect(box(view).className).toContain("border-rose-500");
    expect(caption(view)).toContain("that note which puts the rose border on the box");
  });

  it("keeps the saturated rose on a translucent surface, unlike the muted copy", () => {
    const view = open();
    flip(view, ERROR);
    const solid = note(view, "error")!.className;

    choose(view, SURFACE, labelFor(SURFACE_OPTIONS, "glass"));
    expect(note(view, "error")!.className).toBe(solid);
    expect(slugLine(view)!.className).toContain("text-neutral-700");
    expect(caption(view)).toContain("translucent card");
  });

  it("replaces the hint with the error, and keeps the help text above it", () => {
    const view = open();
    flip(view, HINT);
    flip(view, HELP_NOTE);
    flip(view, ERROR);
    expect(note(view, "hint")).toBeNull();
    expect(note(view, "error")).not.toBeNull();
    const help = note(view, "help");
    if (!help) throw new Error("no help text rendered");
    expect(help.textContent).toContain(HELP_TEXT);

    const paragraphs = Array.from(column(view).querySelectorAll("p")) as HTMLElement[];
    expect(paragraphs.indexOf(help)).toBeLessThan(
      paragraphs.indexOf(note(view, "error")!),
    );
    // The set the reader asked for is the set the field names, hint included.
    expect(describedBy(view).some((id) => id.endsWith("-hint"))).toBe(true);
    expect(caption(view)).toContain("only one of them renders");
  });

  it("colours the hint by the verdict, emerald in success", () => {
    const view = open();
    flip(view, HINT);
    expect(note(view, "hint")!.className).toContain("text-neutral-500");
    choose(view, STATUS, labelFor(STATUS_OPTIONS, "success"));
    expect(note(view, "hint")!.textContent).toContain(HINT_TEXT);
    expect(note(view, "hint")!.className).toContain("text-emerald-600");
    expect(box(view).className).toContain("border-emerald-500");
    // The slug line never takes the verdict’s colour.
    expect(slugLine(view)!.className).not.toContain("emerald");
  });

  it("paints the border from validationStatus when there is no note to blame", () => {
    const view = open();
    choose(view, STATUS, labelFor(STATUS_OPTIONS, "error"));
    expect(field(view).getAttribute("aria-invalid")).toBe("true");
    expect(box(view).className).toContain("border-rose-500");
    expect(note(view, "error")).toBeNull();
    expect(caption(view)).toContain("because validationStatus said so");
  });

  it("strips the variant’s own border colour when a verdict takes over", () => {
    const view = open();
    expect(box(view).className).toContain("border-neutral-300");
    flip(view, ERROR);
    expect(box(view).className).not.toContain("border-neutral-300");
    expect(box(view).className).toContain("border-rose-500");
  });

  it("keeps the notes and the slug where they are when the field is switched off", () => {
    const view = open();
    flip(view, ERROR);
    flip(view, DISABLED);
    expect(field(view).disabled).toBe(true);
    expect(box(view).className).toContain("opacity-60");
    expect(slugText(view)).toBe(BASE_SLUG);
    expect(note(view, "error")).not.toBeNull();
    expect(caption(view)).toContain("stays where it is");
  });

  it("reads and selects but does not edit a read-only field", () => {
    const view = open();
    flip(view, READ_ONLY);
    expect(field(view).readOnly).toBe(true);
    expect(slugLine(view)).not.toBeNull();
  });

  it("asks the browser to insist on a value", () => {
    const view = open();
    flip(view, REQUIRED);
    expect(field(view).required).toBe(true);
  });

  it("names the field from aria-label when nothing else does", () => {
    const view = open();
    typeInto(view, ARIA_LABEL, "Post title");
    expect(field(view).getAttribute("aria-label")).toBe("Post title");
  });

  it("leaves the placeholder attribute out when the reader clears it", () => {
    const view = open();
    expect(field(view).getAttribute("placeholder")).toBe(DEFAULT_PLACEHOLDER);
    typeInto(view, PLACEHOLDER, "");
    expect(field(view).getAttribute("placeholder")).toBeNull();
  });
});

describe("Slug Input preview — the surface Input brings along", () => {
  it("draws the six surfaces the reader can pick from", () => {
    const view = open();
    expect(box(view).className).toContain("rounded-lg");
    choose(view, VARIANT, labelFor(VARIANT_OPTIONS, "underline"));
    expect(box(view).className).toContain("border-b");
    expect(box(view).className).not.toContain("rounded-lg");
    choose(view, VARIANT, labelFor(VARIANT_OPTIONS, "gradient"));
    expect(stage(view).querySelector('[class*="rounded-[28px]"]')).not.toBeNull();
    expect(stage(view).querySelector('span[aria-hidden="true"][style]')).not.toBeNull();
  });

  it("splits the hue into the two props it is", () => {
    const view = open();
    pickSwatch(view, TONE, "rose");
    expect(box(view).className).toContain("focus-within:border-rose-400");
    pickSwatch(view, FILL_TONE, "amber");
    expect(box(view).className).toContain("bg-amber-50");
    expect(box(view).className).toContain("focus-within:border-rose-400");
    expect(caption(view)).toContain("rose owns focus and amber owns the fill");
  });

  it("gives the ghost variant its wash from the tone", () => {
    const view = open();
    choose(view, VARIANT, labelFor(VARIANT_OPTIONS, "ghost"));
    expect(box(view).className).toContain("bg-blue-100");
    pickSwatch(view, TONE, "gray");
    expect(box(view).className).toContain("bg-gray-200");
  });

  it("types the notes on the field’s own rung, at the note scale", () => {
    const view = open();
    expect(slugLine(view)!.className).toContain("text-sm");
    choose(view, SIZE, "xs");
    expect(slugLine(view)!.className).toContain("text-xs");
    expect(field(view).className).toContain("text-xs");
  });

  it("steps the notes darker on a translucent surface", () => {
    const view = open();
    expect(slugLine(view)!.className).toContain("text-neutral-500");
    choose(view, SURFACE, labelFor(SURFACE_OPTIONS, "glass"));
    expect(slugLine(view)!.className).toContain("text-neutral-700");
    expect(slugLine(view)!.className).toContain("dark:text-neutral-200");
  });
});

describe("Slug Input preview — who holds the text", () => {
  it("hands the text to the app, and writes back what the app decides", () => {
    const view = open();
    choose(view, MODE, labelFor(MODE_OPTIONS, "controlled"));
    expect(field(view).value).toBe(DEFAULT_TITLE);
    typeField(view, "Written back");
    expect(field(view).value).toBe("Written back");
    expect(slugText(view)).toBe("written_back");
    expect(caption(view)).toContain("app holds the text");
  });

  it("keeps the uncontrolled field free of a value that would freeze it", () => {
    const view = open();
    expect(showCode(view)).not.toContain("value={");
    choose(view, MODE, labelFor(MODE_OPTIONS, "controlled"));
    const code = showCode(view);
    expect(code).toContain("value={text}");
    expect(code).not.toContain("defaultValue=");
  });

  it("prints the surface as markup and the field’s own name as an attribute", () => {
    const view = open();
    typeInto(view, ARIA_LABEL, "Post title");
    choose(view, SURFACE, labelFor(SURFACE_OPTIONS, "glass"));
    const code = showCode(view);
    expect(code).toContain('aria-label="Post title"');
    expect(code).toContain('<SurfaceProvider variant="glass">');
    expect(code).not.toContain("surface=");
  });
});

describe("Slug Input preview — what the controls may and may not say", () => {
  it("keeps every rule lever visible until the override takes them away", () => {
    const view = open();
    for (const label of [SEPARATOR, CASING, ALLOWED, TRANSFORM]) {
      expect(hasField(view, label), `${label} missing`).toBe(true);
    }
    flip(view, SLUGIFY);
    expect(hasField(view, SEPARATOR)).toBe(false);
  });

  it("says nothing with a line number in it, however loud the stage gets", () => {
    const view = open();
    flip(view, SHOW_SLUG);
    flip(view, DISABLED);
    flip(view, READ_ONLY);
    flip(view, REQUIRED);
    flip(view, ERROR);
    flip(view, HINT);
    flip(view, HELP_NOTE);
    flip(view, SLUGIFY);
    expect(hasCitation(caption(view))).toBe(false);

    const loud = open();
    flip(loud, ERROR);
    flip(loud, HINT);
    flip(loud, HELP_NOTE);
    choose(loud, SEPARATOR, labelFor(SEPARATOR_OPTIONS, "-"));
    choose(loud, CASING, labelFor(CASE_OPTIONS, "upper"));
    choose(loud, TRANSFORM, labelFor(TRANSFORM_OPTIONS, "and"));
    choose(loud, VARIANT, labelFor(VARIANT_OPTIONS, "gradient"));
    choose(loud, SIZE, "xl");
    choose(loud, STATUS, labelFor(STATUS_OPTIONS, "success"));
    choose(loud, SURFACE, labelFor(SURFACE_OPTIONS, "glass"));
    choose(loud, SLUG_LABEL, labelFor(SLUG_LABEL_OPTIONS, "custom"));
    expect(hasCitation(caption(loud))).toBe(false);
    expect(caption(loud)).toContain("is rewritten to");
  });

  it("lists exactly the keys the source binds, and no invented ones", () => {
    const view = openPage();
    const keyboard = Array.from(view.container.querySelectorAll("table")).find(
      (table) =>
        Array.from(table.querySelectorAll("th")).some(
          (head) => (head.textContent ?? "").trim().toLowerCase() === "key",
        ),
    );
    if (!keyboard) throw new Error("no keyboard table on the page");
    expect(
      Array.from(keyboard.querySelectorAll("tbody tr")).map(
        (row) => row.querySelector("td")?.textContent?.trim(),
      ),
    ).toEqual(["Tab", "Enter+Space", "Any other key"]);
    expect(KEYBOARD).toHaveLength(3);
    const said = keyboard.textContent ?? "";
    // Neither component attaches a key handler, so nothing else may appear.
    expect(said).not.toContain("Escape");
    expect(said).not.toContain("Arrow");
    expect(said).not.toContain("Ctrl+");
    expect(said).not.toContain("Tab+");
  });

  it("keeps source citations out of everything the reader reads", () => {
    const view = openPage();
    const spans = Array.from(view.container.querySelectorAll("span")).filter(
      (node) => node.childElementCount === 0 && !node.closest("button"),
    );
    const texts = spans.map((node) => (node.textContent ?? "").trim());
    expect(texts.length).toBeGreaterThan(20);
    for (const text of texts) {
      // The same definition the inventory audit applies, so a label cannot pass
      // one and fail the other: `(:44,:139)` is scaffolding, not a name.
      expect(hasCitation(text), `label "${text}" carries a citation`).toBe(false);
    }
    expect(hasCitation(caption(view))).toBe(false);
  });

  it("documents every prop the playground can put in the snippet", () => {
    const documented = SLUG_INPUT_PROPS.flatMap((row) =>
      row.name.split("/").map((each) => each.trim()),
    );
    for (const name of [
      "showSlug",
      "slugLabel",
      "slugifyOptions",
      "slugify",
      "onValueChange",
      "error",
      "hint",
      "helpText",
      "size",
      "validationStatus",
      "variant",
      "tone",
      "fillTone",
      "disabled",
      "readOnly",
      "required",
      "placeholder",
      "lines",
      "unstyled",
      "ref",
    ]) {
      expect(documented, `${name} has no row`).toContain(name);
    }
  });

  it("tells the reader the algorithm is exported on its own", () => {
    const view = openPage();
    expect(view.container.textContent).toContain("slugify(value, options)");
    expect(view.container.textContent).toContain("common/utils/slugify.ts");
  });
});

describe("Slug Input examples — the claims the page makes", () => {
  it("shows the derived line and the pair the callback received", () => {
    const view = render(<Basic />);
    const input = view.container.querySelector("input");
    if (!input) throw new Error("Basic renders no field");
    expect(input.value).toBe(DEFAULT_TITLE);
    const line = view.container.querySelector("[data-slug]");
    if (!line) throw new Error("Basic renders no slug line");
    expect(line.textContent).toBe(BASE_SLUG);
    expect(view.container.textContent).toContain("onValueChange last saw value");
  });

  it("bends the rules four ways, including the wholesale override", () => {
    const view = render(<CustomRules />);
    const lines = Array.from(
      view.container.querySelectorAll<HTMLElement>("[data-slug]"),
    ).map((node) => node.textContent?.trim() ?? "");
    expect(lines).toHaveLength(4);
    // The separator is the only survivor, so a stray underscore goes with the commas.
    expect(lines[0]).toBe("hello-world-foobar-2024");
    expect(lines[1]).toBe("HELLO_WORLD");
    expect(lines[2]).toBe("Release_v1.2.3_Final");
    expect(lines[3]).toBe("truncated-un");
  });

  it("paints the verdict and explains it in words under the slug", () => {
    const view = render(<Validation />);
    const inputs = Array.from(view.container.querySelectorAll("input"));
    expect(inputs).toHaveLength(3);
    expect(inputs[0].getAttribute("aria-invalid")).toBe("true");
    expect(inputs[0].parentElement!.className).toContain("border-rose-500");
    expect(inputs[1].parentElement!.className).toContain("border-emerald-500");
    expect(view.container.textContent).toContain("That handle is not available.");
    expect(view.container.textContent).toContain("Handles are free to change later.");
  });

  it("lets a verdict colour the hint, and drops the line when nothing survives", () => {
    const view = render(<Validation />);
    const lines = Array.from(
      view.container.querySelectorAll<HTMLElement>("[data-slug]"),
    ).map((node) => node.textContent?.trim() ?? "");
    // The third field is all symbols, so it has a hint and no slug line.
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe("jane_doe");
    const hints = Array.from(
      view.container.querySelectorAll<HTMLElement>('[id$="-hint"]'),
    );
    expect(hints).toHaveLength(2);
    expect(hints[0].className).toContain("text-emerald-600");
    expect(hints[1].className).toContain("text-rose-600");
  });
});
