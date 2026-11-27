import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  fileUploadCode,
  fileUploadConfig,
} from "./fileUploadPlayground";
import {
  COVER_IMAGE,
  NOTES_TEXT,
  REJECTION_SENTENCES,
  SPEC_PDF,
} from "./fileUploadFixture";
import {
  FILE_UPLOAD_LABEL_PROPS,
  FILE_UPLOAD_PROPS,
} from "./FileUploadPage";

/**
 * The Code view is this page’s promise: the snippet is the uploader on screen, and
 * every attribute it prints is a row of the API table. These tests drive the emitter
 * directly — no DOM — because the promise is about text.
 *
 * Five rules are checked rather than assumed:
 *   • the uploader is printed uncontrolled, so `defaultValue` is the only list
 *     attribute and `value`, `files` and `files.length` never appear;
 *   • the hoisted `ATTACHMENTS` are the very `File`s the stage mounts, printed with
 *     the byte counts the rows and the ceilings are measured against;
 *   • an attribute appears only where the reader deviated from the documented
 *     default — a `preview` left on, a `maxSize` left unlimited, a `maxFiles` left at
 *     twenty all print nothing;
 *   • the browse action’s five levers and the seven copy fields each print as one
 *     object attribute, never as five or seven invented props;
 *   • a field hidden by `when` prints nothing at all, even when its state is set.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of fileUploadConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(fileUploadConfig, state);
  return fileUploadCode({ state, data: {}, h });
};

/** The `<FileUpload …>` tag itself, so the demo wrapper cannot read as its own. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<FileUpload");
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<FileUpload".length; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return rest.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${rest}`);
};

/** Attribute names on the opening tag, quote- and brace-aware. */
const attributes = (code: string): string[] => {
  const opening = openingTag(code);
  const names: string[] = [];
  let quote = "";
  let token = "";
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && /^[A-Za-z][A-Za-z0-9-]*$/.test(token)) {
      names.push(token);
    }
    token = "";
  };
  for (let index = 0; index < opening.length; index += 1) {
    const char = opening[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") {
      push();
      continue;
    }
    if (/\s/.test(char)) {
      push();
      precededBySpace = true;
      continue;
    }
    if (char === "=" || char === "/") {
      push();
      precededBySpace = false;
      continue;
    }
    token += char;
  }
  push();
  return names;
};

/** The hoisted `const ATTACHMENTS = […];`, or nothing when there is no list. */
const attachmentsDeclaration = (code: string): string | null => {
  const start = code.indexOf("const ATTACHMENTS = ");
  if (start < 0) return null;
  return code.slice(start, code.indexOf("];", start) + 2);
};

const declares = (code: string, name: string): boolean =>
  new RegExp(`^const ${name} = `, "m").test(code);

/** The value part of one printed attribute. */
const valueOf = (code: string, name: string): string | null => {
  const opening = openingTag(code);
  const equal = opening.indexOf(`${name}=`);
  if (equal < 0) return null;
  let index = equal + name.length + 1;
  if (opening[index] === "{") {
    let depth = 0;
    const from = index;
    for (; index < opening.length; index += 1) {
      if (opening[index] === "{") depth += 1;
      else if (opening[index] === "}") {
        depth -= 1;
        if (depth === 0) return opening.slice(from, index + 1);
      }
    }
    throw new Error(`unbalanced braces after ${name}`);
  }
  const quote = opening[index];
  const end = opening.indexOf(quote, index + 1);
  return opening.slice(index, end + 1);
};

describe("File Upload snippet — the uploader as printed", () => {
  it("imports what the snippet actually uses", () => {
    const code = snippet();
    expect(code).toContain(
      'import { FileUpload, type FileRejection } from "@cjlapao/ui-kit";',
    );
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain("useState<File[]>([])");
    expect(code).toContain("useState<FileRejection[]>([])");
    expect(code).toContain("onChange={(files) => setFiles(files)}");
    expect(code).toContain("onReject={(rejections) => setRejections(rejections)}");
  });

  it("prints the card uncontrolled, and only the two callbacks beside it", () => {
    const rest = attributes(snippet()).filter(
      (name) => name !== "onChange" && name !== "onReject",
    );
    expect(rest).toEqual(["defaultValue"]);
  });

  it("never prints the controlled prop or the specimen’s own plumbing", () => {
    const code = snippet({ multiple: true, files: "batch" });
    expect(code).not.toMatch(/\bvalue=/);
    expect(code).not.toMatch(/\bfiles=/);
    expect(code).not.toContain("files.length");
    expect(code).not.toMatch(/\bdata=/);
  });

  it("hoists the list the stage really mounts, with its real byte counts", () => {
    const code = snippet({ files: "batch" });
    const declaration = attachmentsDeclaration(code);
    expect(declaration).toContain("cover.png");
    expect(declaration).toContain(`new ArrayBuffer(${COVER_IMAGE.size})`);
    expect(declaration).toContain(`new ArrayBuffer(${SPEC_PDF.size})`);
    expect(declaration).toContain('"application/pdf"');
    expect(code.indexOf("const ATTACHMENTS")).toBeLessThan(
      code.indexOf("export default function Demo"),
    );
    expect(valueOf(code, "defaultValue")).toBe("{ATTACHMENTS}");
  });

  it("says nothing about a list when there is no list", () => {
    const code = snippet({ files: "none" });
    expect(attachmentsDeclaration(code)).toBeNull();
    expect(declares(code, "ATTACHMENTS")).toBe(false);
    expect(attributes(code)).not.toContain("defaultValue");
  });

  it("prints the batch rule as the reader left it", () => {
    expect(attributes(snippet())).not.toContain("multiple");
    expect(snippet({ multiple: true })).toMatch(/\bmultiple\b(?!={)/);
    // Twenty is the documented default, so a batch of twenty prints no number.
    expect(attributes(snippet({ multiple: true }))).not.toContain("maxFiles");
    expect(valueOf(snippet({ multiple: true, maxFiles: 3 }), "maxFiles")).toBe("{3}");
    // A single card never consults the count, so a hidden field prints nothing.
    expect(attributes(snippet({ maxFiles: 3 }))).not.toContain("maxFiles");
  });

  it("prints the accept list and the ceiling only when one is set", () => {
    expect(attributes(snippet())).not.toContain("accept");
    expect(valueOf(snippet({ accept: "image/*" }), "accept")).toBe('"image/*"');
    expect(valueOf(snippet({ accept: ".csv" }), "accept")).toBe('".csv"');
    expect(attributes(snippet())).not.toContain("maxSize");
    expect(valueOf(snippet({ maxSize: "0" }), "maxSize")).toBeNull();
    expect(valueOf(snippet({ maxSize: "5242880" }), "maxSize")).toBe("{5242880}");
  });

  it("keeps a preview the reader never turned off out of the snippet", () => {
    expect(attributes(snippet())).not.toContain("preview");
    expect(snippet({ preview: false })).toMatch(/\bpreview=\{false\}/);
  });

  it("prints the layout flags as flags, not as ={true}", () => {
    expect(attributes(snippet())).not.toContain("compact");
    expect(snippet({ compact: true })).toMatch(/\bcompact\b(?!={)/);
    expect(snippet({ embedded: true })).toMatch(/\bembedded\b(?!={)/);
  });

  it("prints the card’s wear only where the reader chose it", () => {
    const untouched = attributes(snippet());
    for (const prop of ["size", "variant", "tone", "padding", "corner", "raisedSurface"]) {
      expect(untouched, `${prop} printed at its default`).not.toContain(prop);
    }
    expect(valueOf(snippet({ size: "xl" }), "size")).toBe('"xl"');
    expect(valueOf(snippet({ variant: "tonal" }), "variant")).toBe('"tonal"');
    expect(valueOf(snippet({ tone: "blue" }), "tone")).toBe('"blue"');
    expect(valueOf(snippet({ tone: "none" }), "tone")).toBeNull();
    expect(valueOf(snippet({ padding: "lg" }), "padding")).toBe('"lg"');
    expect(valueOf(snippet({ corner: "rounded-xl" }), "corner")).toBe('"rounded-xl"');
    expect(snippet({ raisedSurface: true })).toMatch(/\braisedSurface\b(?!={)/);
  });

  it("gathers the browse action’s five levers into one object", () => {
    expect(attributes(snippet())).not.toContain("browseButton");
    expect(attributes(snippet())).not.toContain("browseWeight");
    expect(attributes(snippet())).not.toContain("browseColor");
    const only = snippet({ browseColor: "emerald" });
    expect(valueOf(only, "browseButton")).toContain('color: "emerald"');
    expect(only).not.toMatch(/\bbrowseColor=/);
    const whole = snippet({
      browseVariant: "solid",
      browseWeight: "semibold",
      browseColor: "indigo",
      browseFullWidth: true,
      browseIcon: "Attached",
    });
    const printed = valueOf(whole, "browseButton") ?? "";
    expect(printed).toContain('variant: "solid"');
    expect(printed).toContain('color: "indigo"');
    expect(printed).toContain('weight: "semibold"');
    expect(printed).toContain("fullWidth: true");
    expect(printed).toContain('leadingIcon: "Attached"');
    // The order the reader set them, which is the order the component reads them.
    expect(printed.indexOf("variant:")).toBeLessThan(printed.indexOf("color:"));
    expect(printed.indexOf("color:")).toBeLessThan(printed.indexOf("weight:"));
    expect(printed.indexOf("weight:")).toBeLessThan(printed.indexOf("fullWidth:"));
    expect(printed.indexOf("fullWidth:")).toBeLessThan(printed.indexOf("leadingIcon:"));
  });

  it("gathers the seven copy fields into one labels object, or none", () => {
    expect(attributes(snippet())).not.toContain("labels");
    expect(attributes(snippet({ copyEmpty: "Rien ici" }))).toContain("labels");
    const printed = valueOf(snippet({ copyBrowse: "Choisir", copyEmpty: "Rien ici" }), "labels");
    expect(printed).toContain('browse: "Choisir"');
    expect(printed).toContain('empty: "Rien ici"');
    expect(printed?.indexOf("browse:")).toBeLessThan(printed?.indexOf("empty:") ?? 0);
    // The seven are never printed as seven props of the card.
    const code = snippet({ copyTitle: "Joindre", copyDescription: "Glissez." });
    expect(code).not.toMatch(/\btitle=/);
    expect(code).not.toMatch(/\bdescription=/);
    expect(valueOf(code, "labels")).toContain('title: "Joindre"');
  });

  it("hoists the app’s own rejection sentence with the prop that uses it", () => {
    expect(attributes(snippet())).not.toContain("rejectionMessage");
    expect(declares(snippet(), "explain")).toBe(false);
    const code = snippet({ rejectionCopy: true });
    expect(code).toMatch(/\brejectionMessage=\{explain\}/);
    expect(declares(code, "explain")).toBe(true);
    for (const sentence of Object.values(REJECTION_SENTENCES)) {
      expect(code).toContain(JSON.stringify(sentence));
    }
    expect(code.indexOf("const explain")).toBeLessThan(
      code.indexOf("export default function Demo"),
    );
  });

  it("prints the name, the class and the error the reader typed", () => {
    expect(valueOf(snippet({ ariaLabel: "Joindre des fichiers" }), "aria-label")).toBe(
      '"Joindre des fichiers"',
    );
    expect(valueOf(snippet({ className: "kit-docs-upload" }), "className")).toBe(
      '"kit-docs-upload"',
    );
    expect(valueOf(snippet({ error: "Scan is unreadable." }), "error")).toBe(
      '"Scan is unreadable."',
    );
    expect(attributes(snippet())).not.toContain("error");
  });

  it("locks, but never claims to be uploading", () => {
    expect(snippet({ disabled: true })).toMatch(/\bdisabled\b(?!={)/);
    expect(snippet({ loading: true })).toMatch(/\bloading\b(?!={)/);
    const code = snippet();
    for (const lie of ["onUpload", "uploadUrl", "action=", "method=", "fetch("]) {
      expect(code, `${lie} is not this component’s`).not.toContain(lie);
    }
  });

  it("prints the attributes in the order the controls are read", () => {
    const code = snippet({
      files: "batch",
      multiple: true,
      maxFiles: 4,
      accept: "image/*",
      maxSize: "262144",
      compact: true,
      embedded: true,
      preview: false,
      size: "lg",
      variant: "subtle",
      tone: "teal",
      padding: "md",
      corner: "rounded-lg",
      raisedSurface: true,
      browseVariant: "solid",
      disabled: true,
      loading: true,
      error: "Nope.",
      rejectionCopy: true,
      copyTitle: "Joindre",
      ariaLabel: "Plans",
      className: "kit-docs-upload",
    });
    expect(attributes(code)).toEqual([
      "defaultValue",
      "multiple",
      "maxFiles",
      "accept",
      "maxSize",
      "compact",
      "embedded",
      "preview",
      "size",
      "variant",
      "tone",
      "padding",
      "corner",
      "raisedSurface",
      "browseButton",
      "disabled",
      "loading",
      "error",
      "rejectionMessage",
      "labels",
      "aria-label",
      "className",
      "onChange",
      "onReject",
    ]);
  });

  it("keeps every printed attribute a documented row of the table it is read with", () => {
    const code = snippet({
      files: "batch",
      multiple: true,
      maxFiles: 4,
      accept: "image/*",
      maxSize: "262144",
      compact: true,
      embedded: true,
      preview: false,
      size: "xl",
      variant: "tonal",
      tone: "violet",
      padding: "lg",
      corner: "rounded-xl",
      raisedSurface: true,
      browseVariant: "solid",
      disabled: true,
      loading: true,
      error: "Nope.",
      rejectionCopy: true,
      copyTitle: "Joindre",
      ariaLabel: "Plans",
      className: "kit-docs-upload",
    });
    const rows = new Set(
      [...FILE_UPLOAD_PROPS, ...FILE_UPLOAD_LABEL_PROPS].map((row) =>
        row.name.replace(/ .*/, ""),
      ),
    );
    // The surface props are documented as one row, which is how the component
    // declares them; the playground hands each one out separately.
    for (const surface of [
      "variant",
      "tone",
      "padding",
      "corner",
      "glassOpacity",
      "transparency",
      "vibrancy",
      "specularMode",
      "raisedSurface",
    ]) {
      rows.add(surface);
    }
    for (const prop of attributes(code)) {
      if (prop === "onChange" || prop === "onReject") continue;
      expect(rows.has(prop), `${prop} has no PropsTable row`).toBe(true);
    }
  });

  it("documents every prop the playground can print, and nothing it cannot", () => {
    const printable = new Set<string>();
    for (const field of fileUploadConfig.fields) {
      if (field.prop === null) continue;
      printable.add(field.prop ?? field.id);
    }
    for (const source of fileUploadConfig.data ?? []) {
      if (source.prop) printable.add(source.prop);
    }
    const documented = new Set(
      FILE_UPLOAD_PROPS.map((row) => row.name.replace(/ .*/, "")),
    );
    // One row covers the nine surface props, as the component declares them.
    for (const surface of ["variant", "tone", "padding", "corner", "raisedSurface"]) {
      documented.add(surface);
    }
    for (const prop of printable) {
      expect(documented.has(prop), `${prop} is printed but not documented`).toBe(true);
    }
    expect(documented.has("labels")).toBe(true);
    expect(documented.has("rejectionMessage")).toBe(true);
    expect(documented.has("aria-label")).toBe(true);
  });

  it("leaves a hidden field silent even when its state is set", () => {
    // Not multiple: the count field is hidden, so its value must not reach the page.
    const code = snippet({ multiple: false, maxFiles: 2 });
    expect(code).not.toContain("maxFiles");
    // A specimen with no files leaves neither a declaration nor an attribute.
    expect(snippet({ files: "none", maxSize: "0" })).not.toContain("ATTACHMENTS");
  });

  it("keeps the two hoisted declarations above the component, in the order they are read", () => {
    const code = snippet({ files: "batch", rejectionCopy: true });
    expect(code.indexOf("const ATTACHMENTS")).toBeLessThan(code.indexOf("const explain"));
    expect(code.indexOf("const explain")).toBeLessThan(
      code.indexOf("export default function Demo"),
    );
  });

  it("names the real files it prints, so the prose cannot drift", () => {
    const code = snippet({ files: "mark" });
    expect(code).toContain(NOTES_TEXT.name);
    expect(code).toContain("mark.svg");
    expect(attachmentsDeclaration(code)).toContain('"image/svg+xml"');
  });
});
