import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { slugCode, slugConfig } from "./slugPlayground";
import {
  CUSTOM_LABEL,
  DEFAULT_PLACEHOLDER,
  DEFAULT_TITLE,
  ERROR_TEXT,
  HELP_TEXT,
  HINT_TEXT,
} from "./slugFixture";
import { SLUG_INPUT_PROPS } from "./SlugInputPage";

/**
 * The Code view is this page’s promise: the snippet is the field on screen, and every
 * attribute it prints is a row of the API table. These tests drive the emitter directly
 * — no DOM — because the promise is about text.
 *
 * Five rules are checked rather than assumed:
 *   • the four rules are one prop: `slugifyOptions` prints as a single object, and no
 *     invented `separator=` or `case=` attribute can reach the page;
 *   • an attribute appears only where the reader deviated from the documented default —
 *     a `showSlug` left on, a `tone` left blue, a `size` left on `md` all print nothing;
 *   • `slugLabel` prints bare for the kit’s `id:` and quoted for the reader’s own text,
 *     because those are the two things the prop takes;
 *   • the levers that are not props — who holds the text, what surface the notes are on
 *     — print markup or nothing, never an invented prop;
 *   • a field hidden by `when` prints nothing at all, even when its state is set, which
 *     is how the rules stay out of the snippet once `slugify` has replaced them.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of slugConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(slugConfig, state);
  return slugCode({ state, data: {}, h });
};

/** The `<SlugInput …>` tag itself, so the demo wrapper cannot read as its own. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<SlugInput");
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<SlugInput".length; index < rest.length; index += 1) {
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
  let depth = 0;
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && depth === 0) {
      if (/^[A-Za-z][A-Za-z0-9-]*$/.test(token)) names.push(token);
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
      depth += 1;
      continue;
    }
    if (char === "}") {
      push();
      depth -= 1;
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

const valueOf = (code: string, name: string): string | undefined => {
  const opening = openingTag(code);
  const at = opening.indexOf(`${name}=`);
  if (at < 0) return undefined;
  const rest = opening.slice(at + name.length + 1);
  if (rest.startsWith('"')) {
    const end = rest.indexOf('"', 1);
    return rest.slice(1, end);
  }
  let depth = 0;
  for (let index = 0; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return rest.slice(0, index + 1);
    } else if (/\s/.test(char) && depth === 0) {
      return rest.slice(0, index);
    }
  }
  return rest;
};

/** Every lever off its documented default, except the two that fight each other. */
const EVERY_LEVER: PlaygroundState = {
  defaultValue: "Release v1.2.3 Final",
  placeholder: "Post title",
  disabled: true,
  readOnly: true,
  required: true,
  ariaLabel: "Post title",
  showSlug: false,
  slugLabelMode: "kit",
  separator: "-",
  casing: "upper",
  allowed: ".",
  transform: "and",
  showError: true,
  showHint: true,
  showHelpText: true,
  variant: "glass",
  size: "lg",
  tone: "rose",
  fillTone: "amber",
  validationStatus: "success",
};

describe("Slug Input snippet — what the Code view prints", () => {
  it("opens with the field and the one callback that reads it back", () => {
    const code = snippet();
    expect(attributes(code)).toEqual(["defaultValue", "placeholder", "onValueChange"]);
    expect(code).toContain(`defaultValue="${DEFAULT_TITLE}"`);
    expect(code).toContain(`placeholder="${DEFAULT_PLACEHOLDER}"`);
    expect(code).toContain('import { SlugInput } from "@cjlapao/ui-kit";');
    expect(code).toContain('import { useState } from "react";');
  });

  it("prints nothing the reader left on the documented default", () => {
    const code = snippet();
    for (const name of [
      "showSlug",
      "slugLabel",
      "slugifyOptions",
      "slugify",
      "error",
      "hint",
      "helpText",
      "variant",
      "size",
      "tone",
      "fillTone",
      "validationStatus",
      "disabled",
      "readOnly",
      "required",
      "aria-label",
      "value",
    ]) {
      expect(code, `${name} printed at its default`).not.toContain(`${name}=`);
    }
  });

  it("keeps the four rules inside one object", () => {
    const code = snippet({ separator: "-", casing: "upper", allowed: "." });
    const object = valueOf(code, "slugifyOptions");
    expect(object).toBeDefined();
    expect(object).toContain('separator: "-"');
    expect(object).toContain('case: "upper"');
    expect(object).toContain('allowed: "."');
    // The rules are a single prop, so no invented attribute carries them.
    const names = attributes(code);
    expect(names).not.toContain("separator");
    expect(names).not.toContain("case");
    expect(names).not.toContain("allowed");
    expect(names).not.toContain("transform");
  });

  it("prints the transform only when the reader asked for one", () => {
    expect(snippet({ separator: "-" })).not.toContain("transform");
    const code = snippet({ transform: "and" });
    expect(valueOf(code, "slugifyOptions")).toContain(
      'transform: (value) => value.replace(/&/g, " and ")',
    );
  });

  it("lets the override take the rules out of the snippet entirely", () => {
    const code = snippet({ customSlugify: true, separator: "-", casing: "upper" });
    expect(code).toContain("slugify={(value) =>");
    expect(code).not.toContain("slugifyOptions");
    expect(code).not.toContain('separator: "-"');
  });

  it("prints the kit’s label bare and the reader’s label quoted", () => {
    const kit = snippet({ slugLabelMode: "kit" });
    expect(valueOf(kit, "slugLabel")).toBeUndefined();
    expect(openingTag(kit)).toMatch(/\sslugLabel(?=[\s/>])/);

    const custom = snippet({ slugLabelMode: "custom", slugLabelText: CUSTOM_LABEL });
    expect(valueOf(custom, "slugLabel")).toBe(CUSTOM_LABEL);

    const off = snippet({ slugLabelMode: "off", slugLabelText: CUSTOM_LABEL });
    expect(off).not.toContain("slugLabel");
  });

  it("drops the prefix’s text field the moment the prefix is off", () => {
    // `when` is the same gate the controls use, so a hidden control cannot print.
    const code = snippet({ slugLabelMode: "off", slugLabelText: "Whatever" });
    expect(code).not.toContain("Whatever");
  });

  it("prints the three notes as the sentences the stage is showing", () => {
    const code = snippet({ showError: true, showHint: true, showHelpText: true });
    expect(valueOf(code, "error")).toBe(ERROR_TEXT);
    expect(valueOf(code, "hint")).toBe(HINT_TEXT);
    expect(valueOf(code, "helpText")).toBe(HELP_TEXT);
  });

  it("switches the slug line off with a false flag, not a missing prop", () => {
    const code = snippet({ showSlug: false });
    expect(valueOf(code, "showSlug")).toBe("{false}");
  });

  it("hands the field’s text to the app when the reader says the app holds it", () => {
    const code = snippet({ mode: "controlled" });
    expect(valueOf(code, "value")).toBe("{text}");
    expect(code).not.toContain("defaultValue=");
    expect(code).toContain('const [text, setText] = useState("Hello, World! Foo_Bar 2024");');
    expect(code).toContain("onChange={(event) => setText(event.target.value)}");
  });

  it("keeps the uncontrolled form free of a value that would freeze it", () => {
    const code = snippet();
    expect(code).not.toContain("value=");
    expect(code).not.toContain("setText");
  });

  it("prints the surface the notes are drawn on as markup, never as a prop", () => {
    const glass = snippet({ surface: "glass" });
    expect(glass).toContain('import { SlugInput, SurfaceProvider } from "@cjlapao/ui-kit";');
    expect(glass).toContain('<SurfaceProvider variant="glass">');
    expect(glass).not.toContain("surface=");

    const solid = snippet({ surface: "solid" });
    expect(solid).not.toContain("SurfaceProvider");
  });

  it("splits the hue into the two props it is, and no invented colour prop", () => {
    const both = snippet({ tone: "rose", fillTone: "amber" });
    expect(valueOf(both, "tone")).toBe("rose");
    expect(valueOf(both, "fillTone")).toBe("amber");
    expect(both).not.toMatch(/color=/);
    expect(both).not.toMatch(/backgroundColor=/);
    // The kit’s own default hue prints nothing, because it is what the field does anyway.
    expect(snippet({ tone: "blue" })).not.toContain("tone=");
  });

  it("prints every attribute the reader set, in the order the config lists them", () => {
    const code = snippet(EVERY_LEVER);
    expect(attributes(code)).toEqual([
      "defaultValue",
      "placeholder",
      "disabled",
      "readOnly",
      "required",
      "aria-label",
      "showSlug",
      "slugLabel",
      "slugifyOptions",
      "error",
      "hint",
      "helpText",
      "variant",
      "size",
      "tone",
      "fillTone",
      "validationStatus",
      "onValueChange",
    ]);
  });

  it("never prints a playground lever as a prop the component does not take", () => {
    const code = snippet(EVERY_LEVER);
    for (const invented of [
      "mode",
      "surface",
      "showError",
      "showHint",
      "showHelpText",
      "slugLabelMode",
      "slugLabelText",
      "customSlugify",
      "ariaLabel",
    ]) {
      expect(code, `${invented} printed as a prop`).not.toContain(`${invented}=`);
    }
  });

  it("gives every printed attribute a row in the API table", () => {
    const documented = new Set(
      SLUG_INPUT_PROPS.flatMap((row) => row.name.split("/").map((each) => each.trim())),
    );
    for (const name of attributes(snippet(EVERY_LEVER))) {
      expect(documented.has(name), `${name} has no PropsTable row`).toBe(true);
    }
  });

  it("keeps line numbers out of the snippet the reader copies", () => {
    const code = snippet(EVERY_LEVER);
    expect(code).not.toMatch(/\(:\d+\)/);
    expect(code).not.toMatch(/\.tsx?:\d+/);
  });
});
