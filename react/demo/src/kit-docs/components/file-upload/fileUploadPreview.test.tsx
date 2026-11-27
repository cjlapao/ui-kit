import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { FileUploadPlayground } from "./FileUploadPlayground";
import FileUploadPage, {
  FILE_UPLOAD_LABEL_PROPS,
  FILE_UPLOAD_PROPS,
  KEYBOARD,
} from "./FileUploadPage";
import CompactRow from "./examples/CompactRow";
import Guardrails from "./examples/Guardrails";
import LocalisedCopy from "./examples/LocalisedCopy";
import LocalSelection from "./examples/LocalSelection";
import {
  CLIP_VIDEO,
  COVER_IMAGE,
  MARK_SVG,
  NOTES_TEXT,
  SPEC_PDF,
} from "./fileUploadFixture";
import {
  READOUT_FILES,
  READOUT_REJECTIONS,
  STAGE_CLASS,
} from "./fileUploadStage";

/**
 * The preview is this page’s claim: the uploader on screen is the uploader the Code
 * view prints, one list of `File`s drives the rows, the byte column, the previews and
 * the guardrails together, and what the card hands back is what the readouts say. So
 * these tests read the DOM the component produced — `role`s, `aria-*`s, class tokens,
 * the two callbacks’ payloads — rather than trusting the caption.
 *
 * What jsdom cannot do is not pretended at. A `File` cannot come out of a control, so
 * the reader picks a stand-in list and the tests hand files to the card the two ways a
 * user can: the hidden input and the drop zone. No image is ever fetched, so the
 * preview is asserted as the glyph fallback the component itself falls back to when
 * `URL.createObjectURL` is missing (ImagePreview.tsx:21,:32), and no platform picker
 * opens, so the action is asserted by the click it forwards (:99).
 */

afterEach(cleanup);

// The reader-facing labels, spelled exactly as the config spells them.
const FILES = "files — the list the card opens with";
const MULTIPLE = "multiple — a batch appends, a single pick replaces";
const MAX_FILES = "maxFiles — how many a batch may hold";
const ACCEPT = "accept — which files are allowed in at all";
const MAX_SIZE = "maxSize — the ceiling one file may have";
const COMPACT = "compact — glyph, prompt and action in one row";
const EMBEDDED = "embedded — no Panel of its own";
const PREVIEW = "preview — draw an image where one can be drawn";
const SIZE = "size — the rung the drop zone, rows and action all follow";
const VARIANT = "variant — how the card is drawn";
const TONE = "tone — the card, its accent and the action’s colour";
const PADDING = "padding — otherwise the card keeps its sm";
const CORNER = "corner — the drop zone follows this too";
const RAISED = "raisedSurface — the card on a background of its own tint";
const BROWSE_VARIANT = "browseButton.variant — the action’s own wear";
const BROWSE_WEIGHT = "browseButton.weight — the weight of its text";
const BROWSE_COLOR = "browseButton.color — omit it and the action follows the card";
const BROWSE_FULL = "browseButton.fullWidth — the action takes the row";
const BROWSE_ICON = "browseButton.leadingIcon — a glyph before the words";
const DISABLED = "disabled";
const LOADING = "loading — the same lock, and the prompt says it is busy";
const ERROR = "error — what the card reports below the list";
const REJECTION_COPY =
  "rejectionMessage — turn files away in the app’s own sentences";
const COPY_TITLE = "labels.title — the prompt above the action";
const COPY_DESCRIPTION = "labels.description — the line under the prompt";
const COPY_BROWSE = "labels.browse — the action’s own words";
const COPY_REMOVE = "labels.remove — the first word of each remove name";
const COPY_LOADING = "labels.loading — what the prompt says while busy";
const COPY_EMPTY = "labels.empty — the caption when nothing is picked";
const COPY_SELECTED = "labels.selectedFiles — the list’s accessible name";
const ARIA = "aria-label — the drop zone’s name, when the prompt is not it";
const CLASS_NAME = "className — added to the card";

const open = (): ReturnType<typeof render> => {
  const view = render(<FileUploadPlayground />);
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

const caption = (view: ReturnType<typeof render>): string =>
  stage(view)
    .querySelector<HTMLElement>("[data-stage-caption]")
    ?.textContent?.trim() ?? "";

const readout = (view: ReturnType<typeof render>, which: string): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${which}"]`)
    ?.textContent?.trim() ?? "";

const zoneEl = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>('[role="group"]');
  if (!node) throw new Error("no drop zone on the stage");
  return node;
};

const fileInput = (view: ReturnType<typeof render>): HTMLInputElement => {
  const node = stage(view).querySelector<HTMLInputElement>('input[type="file"]');
  if (!node) throw new Error("the card renders no file input");
  return node;
};

const browseAction = (view: ReturnType<typeof render>): HTMLButtonElement =>
  within(stage(view)).getByRole("button", { name: /Choose files|Choisir/ });

const rows = (view: ReturnType<typeof render>): HTMLLIElement[] =>
  Array.from(
    stage(view).querySelectorAll<HTMLLIElement>('ul[aria-label="Selected files"] > li'),
  );

/** Hand files to the card the way the platform picker would (:97). */
const pickFiles = (view: ReturnType<typeof render>, files: File[]): void => {
  const input = fileInput(view);
  Object.defineProperty(input, "files", {
    configurable: true,
    writable: true,
    value: files,
  });
  fireEvent.change(input);
};

/**
 * Hand files to the card the way a drag would (:89-94). jsdom has no `DataTransfer`,
 * so the property is defined on the event the way the browser would hand it over —
 * the component only ever reads `files` and `items` off it, and writes `dropEffect`.
 */
const drag = (
  view: ReturnType<typeof render>,
  type: "dragenter" | "dragover" | "dragleave" | "drop",
  files: File[] = [],
): void => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", {
    value: { files, items: [] },
  });
  // Through `fireEvent`, so React’s root listener sees it inside an act() scope.
  fireEvent(zoneEl(view), event);
};

const alertBox = (view: ReturnType<typeof render>): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>('[role="alert"]');

const statusBox = (view: ReturnType<typeof render>): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>('[role="status"]');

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

describe("File Upload preview — one list, three surfaces", () => {
  it("says what the card opens with, in the reader’s own words", () => {
    const view = open();
    const said = caption(view);
    expect(said).toContain("opens with 3 attachments");
    expect(said).toContain("cover.png, 240 KB");
    expect(said).toContain("spec.pdf, 1240 KB");
    expect(said).toContain("release-notes.txt, 1 KB");
    // Citations belong to the tables, never to what the reader reads.
    expect(said).not.toMatch(/\(:\d+/);
    expect(said).not.toMatch(/FileUpload\.tsx/);
  });

  it("draws one row per file, with the bytes the fixture carries", () => {
    const view = open();
    const list = rows(view);
    expect(list).toHaveLength(3);
    const said = list.map((row) => (row.textContent ?? "").replace(/\s+/g, " ").trim());
    expect(said[0]).toContain("cover.png");
    expect(said[0]).toContain("240 KB");
    expect(said[1]).toContain("1240 KB");
    expect(said[2]).toContain("release-notes.txt");
    // The byte column is `Math.ceil(size / 1024)` — it never graduates to MB (:103).
    expect(said[1]).not.toContain("MB");
  });

  it("names the group, the prompt and the hint the way the source does", () => {
    const view = open();
    const zone = zoneEl(view);
    expect(zone.getAttribute("aria-label")).toBe("Drop files here");
    const texts = Array.from(zone.querySelectorAll("p")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(texts).toEqual(["Drop files here", "Drag and drop, or browse your device."]);
    const hint = zone.querySelectorAll("p")[1];
    const described = fileInput(view).getAttribute("aria-describedby");
    expect(described).toBe(hint.id);
    expect(described).toBeTruthy();
  });

  it("keeps the file input hidden and lets the action beside it be the key stop", () => {
    const view = open();
    const input = fileInput(view);
    expect(input.className).toContain("hidden");
    expect(input.getAttribute("aria-label")).toBe("Choose files");
    // The action is a real button, so Enter and Space are the browser’s already (:99).
    const action = browseAction(view);
    expect(action.tagName).toBe("BUTTON");
    const click = vi.spyOn(input, "click");
    fireEvent.click(action);
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it("reflects the guardrails onto the input the platform reads", () => {
    const view = open();
    expect(fileInput(view).multiple).toBe(false);
    expect(fileInput(view).accept).toBe("");
    choose(view, ACCEPT, "Images only");
    expect(fileInput(view).accept).toBe("image/*");
    flip(view, MULTIPLE);
    expect(fileInput(view).multiple).toBe(true);
  });

  it("draws a preview for the image and a named glyph for everything else", () => {
    const view = open();
    const images = stage(view).querySelectorAll("img");
    expect(images).toHaveLength(1);
    expect(images[0].getAttribute("alt")).toBe("cover.png");
    const marks = stage(view).querySelectorAll('[role="img"]');
    expect(
      Array.from(marks).map((node) => node.getAttribute("aria-label")),
    ).toEqual(["spec.pdf", "release-notes.txt"]);
    // A PDF and a text file get the file glyph, named for the file it stands for.
    expect(marks[0].querySelector("svg, [class*=h-full]")).not.toBeNull();
  });

  it("falls back to the glyph when the preview fails to load", () => {
    const view = open();
    const image = stage(view).querySelector("img");
    if (!image) throw new Error("the image got no preview to fail");
    // The kit’s own route for a dead URL: onError records it and the row redraws.
    fireEvent.error(image);
    expect(stage(view).querySelector("img")).toBeNull();
    expect(
      Array.from(stage(view).querySelectorAll('[role="img"]')).map((node) =>
        node.getAttribute("aria-label"),
      ),
    ).toEqual(["cover.png", "spec.pdf", "release-notes.txt"]);
  });

  it("takes the previews out when the reader says so", () => {
    const view = open();
    flip(view, PREVIEW);
    expect(rows(view)).toHaveLength(3);
    expect(stage(view).querySelectorAll('[role="img"]')).toHaveLength(0);
    expect(stage(view).querySelector("img")).toBeNull();
    expect(caption(view)).toContain("leaves previews off");
  });

  it("hands the whole list back on a batch and replaces it on a single pick", () => {
    const single = open();
    pickFiles(single, [CLIP_VIDEO]);
    expect(rows(single)).toHaveLength(1);
    expect(rows(single)[0].textContent ?? "").toContain("launch-clip.mp4");
    expect(readout(single, READOUT_FILES)).toBe("launch-clip.mp4 (9216 KB)");

    const view = open();
    flip(view, MULTIPLE);
    pickFiles(view, [MARK_SVG, CLIP_VIDEO]);
    expect(rows(view)).toHaveLength(5);
    expect(readout(view, READOUT_FILES)).toBe(
      "cover.png (240 KB), spec.pdf (1240 KB), release-notes.txt (1 KB), mark.svg (3 KB), launch-clip.mp4 (9216 KB)",
    );
  });

  it("lets the app’s own write be invisible to onChange", () => {
    const view = open();
    expect(readout(view, READOUT_FILES)).toContain("has not been asked to give anything up");
    choose(view, FILES, "One image");
    // Re-seeding the specimen is the app’s write, not a selection.
    expect(readout(view, READOUT_FILES)).toContain("has not been asked to give anything up");
    expect(rows(view)).toHaveLength(1);
  });

  it("counts a batch against what is already there, not against the ceiling", () => {
    const view = open();
    flip(view, MULTIPLE);
    choose(view, FILES, "Nothing picked yet");
    typeInto(view, MAX_FILES, "2");
    pickFiles(view, [COVER_IMAGE, SPEC_PDF, NOTES_TEXT]);
    expect(rows(view)).toHaveLength(2);
    expect(readout(view, READOUT_FILES)).toBe("cover.png (240 KB), spec.pdf (1240 KB)");
    expect(readout(view, READOUT_REJECTIONS)).toBe("release-notes.txt — count");
    expect(alertBox(view)?.textContent ?? "").toContain("file limit reached.");
  });

  it("turns a wrong type away without touching the list", () => {
    const view = open();
    choose(view, ACCEPT, "Images only");
    pickFiles(view, [NOTES_TEXT]);
    expect(rows(view)).toHaveLength(3); // still the seeded batch, nothing added
    expect(readout(view, READOUT_FILES)).toContain("has not been asked to give anything up");
    expect(readout(view, READOUT_REJECTIONS)).toBe("release-notes.txt — type");
    expect(alertBox(view)?.textContent ?? "").toContain("file type is not accepted.");
    expect(fileInput(view).getAttribute("aria-invalid")).toBe("true");
  });

  it("refuses a file over the ceiling and says how much too big it is not", () => {
    const view = open();
    choose(view, MAX_SIZE, "256 KB");
    pickFiles(view, [SPEC_PDF]);
    expect(readout(view, READOUT_REJECTIONS)).toBe("spec.pdf — size");
    expect(alertBox(view)?.textContent ?? "").toContain("file is too large.");
    expect(rows(view)).toHaveLength(3);
  });

  it("says a file’s own sentence when the app supplies the sentence", () => {
    const view = open();
    choose(view, ACCEPT, "Images only");
    flip(view, REJECTION_COPY);
    pickFiles(view, [NOTES_TEXT]);
    expect(alertBox(view)?.textContent ?? "").toContain(
      "release-notes.txt: that format is not welcome here.",
    );
    expect(caption(view)).toContain("turns files away in the app’s own sentences");
    // And the Code view shows the same function it just mounted.
    expect(showCode(view)).toContain("const explain = (rejection: FileRejection) =>");
  });

  it("clears the rejections when a row is removed, because the card resets them", () => {
    const view = open();
    choose(view, ACCEPT, "A PDF");
    pickFiles(view, [NOTES_TEXT]);
    expect(alertBox(view)).not.toBeNull();
    const first = rows(view)[0].querySelector<HTMLButtonElement>("button");
    if (!first) throw new Error("a row has no remove action");
    expect(first.getAttribute("aria-label")).toBe("Remove cover.png");
    fireEvent.click(first);
    expect(rows(view)).toHaveLength(2);
    expect(alertBox(view)).toBeNull();
  });

  it("takes a row out of the list and hands the rest to the app", () => {
    const view = open();
    fireEvent.click(
      rows(view)[1].querySelector<HTMLButtonElement>("button")!,
    );
    expect(rows(view)).toHaveLength(2);
    expect(readout(view, READOUT_FILES)).toBe("cover.png (240 KB), release-notes.txt (1 KB)");
  });

  it("draws the empty caption only where the source says it, and names the list only when it exists", () => {
    const view = open();
    choose(view, FILES, "Nothing picked yet");
    expect(statusBox(view)?.textContent?.trim()).toBe("No files selected");
    expect(stage(view).querySelector('ul[aria-label="Selected files"]')).toBeNull();
    flip(view, COMPACT);
    expect(statusBox(view)).toBeNull();
    expect(caption(view)).toContain("one row");
  });

  it("announces the busy state twice — once to the tree, once to the eye", () => {
    const view = open();
    flip(view, LOADING);
    expect(zoneEl(view).getAttribute("aria-busy")).toBe("true");
    const prompts = Array.from(zoneEl(view).querySelectorAll("p")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(prompts[0]).toBe("Processing files…");
    pickFiles(view, [CLIP_VIDEO]);
    expect(readout(view, READOUT_FILES)).toContain("has not been asked to give anything up");
    expect(rows(view)).toHaveLength(3);
  });

  it("locks everything, and takes nothing, when the reader says so", () => {
    const view = open();
    flip(view, DISABLED);
    expect(fileInput(view).disabled).toBe(true);
    expect(browseAction(view).disabled).toBe(true);
    for (const row of rows(view)) {
      expect(row.querySelector<HTMLButtonElement>("button")?.disabled).toBe(true);
    }
    expect(zoneEl(view).className).toContain("opacity-50");
    pickFiles(view, [CLIP_VIDEO]);
    drag(view, "drop", [CLIP_VIDEO]);
    expect(rows(view)).toHaveLength(3);
    expect(readout(view, READOUT_FILES)).toContain("has not been asked to give anything up");
  });

  it("wears the app’s words in every place one string is read", () => {
    const view = open();
    typeInto(view, COPY_TITLE, "Joindre des fichiers");
    expect(zoneEl(view).getAttribute("aria-label")).toBe("Joindre des fichiers");
    expect(
      Array.from(zoneEl(view).querySelectorAll("p"))[0].textContent?.trim(),
    ).toBe("Joindre des fichiers");
    typeInto(view, COPY_BROWSE, "Choisir des fichiers");
    expect(browseAction(view).textContent?.trim()).toBe("Choisir des fichiers");
    expect(fileInput(view).getAttribute("aria-label")).toBe("Choisir des fichiers");
    typeInto(view, COPY_REMOVE, "Retirer");
    expect(
      rows(view)[0].querySelector<HTMLButtonElement>("button")?.getAttribute("aria-label"),
    ).toBe("Retirer cover.png");
    typeInto(view, COPY_SELECTED, "Fichiers sélectionnés");
    expect(
      stage(view).querySelector("ul")?.getAttribute("aria-label"),
    ).toBe("Fichiers sélectionnés");
    expect(caption(view)).toContain("4 of its seven strings");
  });

  it("says the app’s own busy line while the app is busy", () => {
    const view = open();
    typeInto(view, COPY_LOADING, "Traitement des fichiers…");
    flip(view, LOADING);
    expect(
      Array.from(zoneEl(view).querySelectorAll("p"))[0].textContent?.trim(),
    ).toBe("Traitement des fichiers…");
  });

  it("names the drop zone for the field it is, not for the marketing line", () => {
    const view = open();
    typeInto(view, ARIA, "Attach the plans for this job");
    expect(zoneEl(view).getAttribute("aria-label")).toBe("Attach the plans for this job");
    // The prompt stays the prompt: the two names are separate props.
    expect(
      Array.from(zoneEl(view).querySelectorAll("p"))[0].textContent?.trim(),
    ).toBe("Drop files here");
  });

  it("lets the app own the three sentences the kit would otherwise say", () => {
    const view = open();
    choose(view, MAX_SIZE, "5 MB");
    flip(view, REJECTION_COPY);
    pickFiles(view, [CLIP_VIDEO]);
    expect(alertBox(view)?.textContent ?? "").toContain(
      "launch-clip.mp4: this form does not take files that large.",
    );
    expect(alertBox(view)?.textContent ?? "").not.toContain("too large");
  });

  it("reports the app’s error instead of the rejections, as the source decides", () => {
    const view = open();
    choose(view, ACCEPT, "Images only");
    pickFiles(view, [NOTES_TEXT]);
    typeInto(view, ERROR, "The scanned copy is unreadable. Please choose another file.");
    const said = alertBox(view)?.textContent ?? "";
    expect(said).toContain("The scanned copy is unreadable.");
    expect(said).not.toContain("file type is not accepted");
    expect(fileInput(view).getAttribute("aria-invalid")).toBe("true");
  });

  it("follows the size ladder it was given, on the zone, the rows and the action", () => {
    const view = open();
    expect(zoneEl(view).className).toContain("p-4");
    expect(rows(view)[0].className).toContain("gap-3");
    choose(view, SIZE, "Xl");
    expect(zoneEl(view).className).toContain("p-6");
    expect(rows(view)[0].className).toContain("gap-5");
    expect(caption(view)).toContain("draws its drop zone at the xl rung");
  });

  it("lights the zone while something is over it, and only then", () => {
    const view = open();
    expect(zoneEl(view).className).toContain("border-neutral-300");
    drag(view, "dragenter");
    expect(zoneEl(view).className).toContain("border-current");
    drag(view, "dragleave");
    expect(zoneEl(view).className).toContain("border-neutral-300");
  });

  it("takes a dropped file the way it takes a chosen one", () => {
    const view = open();
    flip(view, MULTIPLE);
    drag(view, "drop", [MARK_SVG]);
    expect(rows(view)).toHaveLength(4);
    expect(readout(view, READOUT_FILES)).toContain("mark.svg (3 KB)");
  });

  it("wears what the reader chose for the card, and says it back", () => {
    const view = open();
    choose(view, VARIANT, "Tonal");
    pickSwatch(view, TONE, "blue");
    choose(view, PADDING, "Lg");
    choose(view, CORNER, "Extra large");
    flip(view, RAISED);
    const said = caption(view);
    expect(said).toContain("wears the tonal drawing, tinted blue");
    expect(said).toContain("corners pinned to rounded-xl");
    expect(said).toContain("padding pinned to lg");
    expect(said).toContain("sits on a background of its own tint");
    const code = showCode(view);
    for (const attribute of [
      'variant="tonal"',
      'tone="blue"',
      'padding="lg"',
      'corner="rounded-xl"',
      "raisedSurface",
    ]) {
      expect(code).toContain(attribute);
    }
  });

  it("gives the browse action its own wear without inventing a prop for each lever", () => {
    const view = open();
    choose(view, BROWSE_VARIANT, "Solid");
    choose(view, BROWSE_WEIGHT, "Semibold");
    pickSwatch(view, BROWSE_COLOR, "indigo");
    flip(view, BROWSE_FULL);
    choose(view, BROWSE_ICON, "Attached");
    const code = showCode(view);
    expect(code).toContain("browseButton={{");
    expect(code).toContain('variant: "solid"');
    expect(code).toContain('leadingIcon: "Attached"');
    expect(code).not.toContain("browseWeight");
    expect(code).not.toContain("browseFullWidth");
  });

  it("prints what the stage is showing, attribute for attribute", () => {
    const view = open();
    flip(view, MULTIPLE);
    choose(view, ACCEPT, "A .csv by extension");
    choose(view, MAX_SIZE, "256 KB");
    flip(view, COMPACT);
    const code = showCode(view);
    expect(code).toContain("<FileUpload");
    expect(code).toContain("defaultValue={ATTACHMENTS}");
    expect(code).toContain("new ArrayBuffer(245760)");
    expect(code).toContain("multiple");
    expect(code).toContain('accept=".csv"');
    expect(code).toContain("maxSize={262144}");
    expect(code).toContain("compact");
    // The Code view unmounts the stage, which is why the DOM checks come first.
    expect(view.container.querySelector(`.${STAGE_CLASS}`)).toBeNull();
  });

  it("keeps the two readouts honest about what the card handed back", () => {
    const view = open();
    expect(readout(view, READOUT_REJECTIONS)).toBe("nothing was turned away");
    choose(view, ACCEPT, "A PDF");
    pickFiles(view, [COVER_IMAGE]);
    expect(readout(view, READOUT_REJECTIONS)).toBe("cover.png — type");
    expect(readout(view, READOUT_FILES)).toContain("has not been asked to give anything up");
  });

  it("hides the control that cannot do anything in the mode the card is in", () => {
    const view = open();
    expect(hasField(view, MAX_FILES)).toBe(false);
    flip(view, MULTIPLE);
    expect(hasField(view, MAX_FILES)).toBe(true);
    flip(view, MULTIPLE);
    expect(hasField(view, MAX_FILES)).toBe(false);
  });

  it("hands the class to the card, and to the wrapper once the app drew the surface", () => {
    const view = open();
    typeInto(view, CLASS_NAME, "kit-docs-upload");
    const card = stage(view).querySelector<HTMLElement>(".kit-docs-upload");
    if (!card) throw new Error("className went nowhere");
    // On a Panel the class joins the surface’s own classes on the card root (:108),
    // where the Panel’s padding is the one that survives the merge.
    expect(card.className).toContain("ui-surface-fill");
    flip(view, EMBEDDED);
    const wrapper = stage(view).querySelector<HTMLElement>(".kit-docs-upload");
    // Embedded, the wrapper is plain markup carrying nothing but the app’s class.
    expect(wrapper?.className).toBe("kit-docs-upload");
  });

  it("puts the app’s line under the prompt and names emptiness in its words", () => {
    const view = open();
    typeInto(view, COPY_DESCRIPTION, "Glissez-déposez, ou parcourez votre appareil.");
    const hint = zoneEl(view).querySelectorAll("p")[1];
    expect(hint.textContent?.trim()).toBe(
      "Glissez-déposez, ou parcourez votre appareil.",
    );
    expect(fileInput(view).getAttribute("aria-describedby")).toBe(hint.id);
    choose(view, FILES, "Nothing picked yet");
    typeInto(view, COPY_EMPTY, "Aucun fichier sélectionné");
    expect(statusBox(view)?.textContent?.trim()).toBe("Aucun fichier sélectionné");
  });
});

describe("File Upload page — the tables the playground is read with", () => {
  const openPage = (): ReturnType<typeof render> => {
    const view = render(<FileUploadPage />);
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    return view;
  };

  it("lists exactly the keys the source and the platform give, and no invented ones", () => {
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
    ).toEqual(["Tab", "Enter+Space", "Esc", "Any other key"]);
    expect(KEYBOARD).toHaveLength(4);
    const said = keyboard.textContent ?? "";
    // The zone is not focusable and the card claims no keys of its own.
    expect(said).not.toContain("Arrow");
    expect(said).not.toContain("Ctrl+");
    expect(said).not.toContain("Tab+");
  });

  it("documents every prop the playground can print", () => {
    const view = openPage();
    const named = new Set(
      Array.from(view.container.querySelectorAll("table td code")).map((node) =>
        (node.textContent ?? "").trim(),
      ),
    );
    for (const prop of [
      "embedded",
      "compact",
      "value",
      "defaultValue",
      "onChange",
      "onReject",
      "accept",
      "maxSize",
      "multiple",
      "maxFiles",
      "size",
      "browseButton",
      "disabled",
      "loading",
      "error",
      "preview",
      "labels",
      "rejectionMessage",
      "className",
      "aria-label",
    ]) {
      expect(named.has(prop), `${prop} has no row`).toBe(true);
    }
    for (const row of FILE_UPLOAD_PROPS) {
      expect(row.type, `${row.name} has no type`).toBeTruthy();
      expect(row.description, `${row.name} has no description`).toBeTruthy();
    }
  });

  it("lists all seven strings the app can take over, with the English it replaces", () => {
    const view = openPage();
    expect(FILE_UPLOAD_LABEL_PROPS).toHaveLength(7);
    const said = view.container.textContent ?? "";
    for (const english of [
      "Drop files here",
      "Drag and drop, or browse your device.",
      "Choose files",
      "Processing files…",
      "No files selected",
      "Selected files",
    ]) {
      expect(said, `"${english}" is not quoted as a default`).toContain(english);
    }
  });

  it("says plainly which copy the kit keeps and which the app owns", () => {
    const view = openPage();
    const said = view.container.textContent ?? "";
    expect(said).toContain("Internationalization");
    expect(said).toContain("file is too large.");
    expect(said).toContain("escape hatch");
    // The two locale-sensitive behaviours, named as such.
    expect(said).toContain("toLocaleLowerCase()");
    expect(said).toContain("1240 KB");
  });

  it("names the roles the card really carries", () => {
    const view = openPage();
    const said = view.container.textContent ?? "";
    expect(said).toContain('role="group"');
    expect(said).toContain('role="status"');
    expect(said).toContain('role="alert"');
    expect(said).toContain("aria-busy");
    expect(said).toContain("aria-describedby");
    expect(said).toContain("aria-invalid");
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
    expect(caption(view)).not.toMatch(/\(:\d+/);
  });
});

describe("File Upload examples — the four claims the page makes", () => {
  it("hands the list to the app and back again, on the app’s own terms", () => {
    const view = render(<LocalSelection />);
    const live = view.container.querySelector('[aria-live="polite"]');
    expect(live?.textContent?.trim()).toBe(
      "Nothing picked yet — the app is holding an empty File[].",
    );
    fireEvent.click(view.getByRole("button", { name: "Hand over the stand-in batch" }));
    expect(live?.textContent ?? "").toContain("3 files in the app’s list");
    expect(live?.textContent ?? "").toContain("1481 KB in total");
    expect(view.getAllByRole("listitem")).toHaveLength(3);
    fireEvent.click(view.getByRole("button", { name: "Clear" }));
    expect(live?.textContent?.trim()).toBe(
      "Nothing picked yet — the app is holding an empty File[].",
    );
  });

  it("keeps its own ledger of refusals, one row per code", () => {
    const view = render(<Guardrails />);
    expect(
      view.container.querySelector("[data-rejection-count]")?.textContent?.trim(),
    ).toBe("Nothing has been turned away yet.");
    const input = view.container.querySelector('input[type="file"]')!;
    Object.defineProperty(input, "files", {
      configurable: true,
      writable: true,
      value: [NOTES_TEXT, CLIP_VIDEO],
    });
    fireEvent.change(input);
    const codes = Array.from(view.container.querySelectorAll("[data-rejection]")).map(
      (node) => node.getAttribute("data-rejection"),
    );
    expect(codes).toEqual(["type", "type"]);
    const said = Array.from(view.container.querySelectorAll("[data-rejection]")).map(
      (node) => (node.textContent ?? "").replace(/\s+/g, " ").trim(),
    );
    expect(said[0]).toContain("release-notes.txt: that format is not welcome here.");
    expect(said[1]).toContain("launch-clip.mp4: that format is not welcome here.");
    expect(view.container.querySelector("[data-rejection-count]")).toBeNull();
  });

  it("drops the empty caption in a row, and the Panel when the app drew one", () => {
    const view = render(<CompactRow />);
    expect(view.container.textContent ?? "").toContain("Attach the plan");
    expect(view.getByRole("button", { name: "Pick a scan" })).toBeTruthy();
    expect(view.getByRole("button", { name: "Choose files" })).toBeTruthy();
    // Two cards, neither with anything picked, neither saying so in a caption.
    expect(view.container.querySelectorAll('[role="status"]')).toHaveLength(0);
    expect(
      view.container.querySelector(".kit-docs-embedded-upload"),
    ).not.toBeNull();
    // The embedded wrapper carries the app’s class and none of the Panel’s padding.
    expect(
      view.container.querySelector(".kit-docs-embedded-upload")?.className,
    ).toBe("kit-docs-embedded-upload");
  });

  it("says everything in the app’s language, including the reasons", () => {
    const view = render(<LocalisedCopy />);
    const wrapper = view.container.querySelector('[lang="fr"]');
    expect(wrapper).not.toBeNull();
    const zone = wrapper!.querySelector('[role="group"]')!;
    expect(zone.getAttribute("aria-label")).toBe("Joindre des fichiers au dossier");
    expect(view.getByRole("button", { name: "Choisir des fichiers" })).toBeTruthy();
    const input = wrapper!.querySelector('input[type="file"]')!;
    Object.defineProperty(input, "files", {
      configurable: true,
      writable: true,
      value: [SPEC_PDF, COVER_IMAGE, MARK_SVG],
    });
    fireEvent.change(input);
    const said = wrapper!.querySelector('[role="alert"]')?.textContent ?? "";
    expect(said).toContain("mark.svg : le formulaire est déjà plein.");
    // `remove` names each row’s action, so the app’s word leads it.
    expect(
      wrapper!.querySelector('button[aria-label^="Retirer"]')?.getAttribute("aria-label"),
    ).toContain("Retirer");
  });
});
