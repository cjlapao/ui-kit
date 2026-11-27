import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  identityPickerCode,
  identityPickerConfig,
} from "./identityPickerPlayground";
import { BROKEN_SRC, LOGO_SRC } from "./identityPickerFixture";
import { IDENTITY_PICKER_LABEL_PROPS, IDENTITY_PICKER_PROPS } from "./IdentityPickerPage";

/**
 * The Code view is this page’s promise: what it prints is the card on screen, and
 * every attribute it prints is a row of the API table. These tests drive the
 * emitter directly — no DOM — because the promise is about text.
 *
 * Four rules are checked rather than assumed:
 *   • the card is printed uncontrolled, so `defaultValue` is the only identity
 *     attribute and `value` never appears;
 *   • the `IDENTITY` object the Code view hoists is the very member of the union
 *     the stage mounts, with a long `src` pointing at a hoisted const instead of
 *     smearing a URI through the object a reader has to parse;
 *   • an attribute appears only where the reader deviated from the documented
 *     default, unless the field has its own `emit`, which decides for itself;
 *   • a field hidden by `when` prints nothing at all, even when its state is set.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of identityPickerConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(identityPickerConfig, state);
  return identityPickerCode({ state, data: {}, h });
};

/** The `<IdentityPicker …>` tag itself, so the demo wrapper cannot read as its own. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<IdentityPicker");
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<IdentityPicker".length; index < rest.length; index += 1) {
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

/** The printed `IDENTITY` object, comment lines and all, so assertions stay local. */
const identityDeclaration = (code: string): string => {
  const start = code.indexOf("const IDENTITY = ");
  expect(start).toBeGreaterThanOrEqual(0);
  return code.slice(start, code.indexOf(";", start) + 1);
};

const declares = (code: string, name: string): boolean =>
  code.includes(`const ${name} = `);

const valueOf = (field: PlaygroundField, state: PlaygroundState) =>
  state[field.id] ?? field.default;

describe("Identity Picker snippet — the card as printed", () => {
  it("prints an uncontrolled card, which is what the component is for", () => {
    const code = snippet();
    expect(code).toContain(
      'import { IdentityPicker, type IdentityValue } from "@cjlapao/ui-kit";',
    );
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain("export default function Demo()");
    expect(code).toContain("useState<IdentityValue | null>(null)");
    expect(code).toContain("onChange={(identity) => setLastIdentity(identity)}");
    // The card is seeded, never held: `defaultValue` is the identity attribute.
    expect(openingTag(code)).toContain("defaultValue={IDENTITY}");
  });

  it("prints nothing but the identity and its handler at rest", () => {
    expect(attributes(snippet())).toEqual(["defaultValue", "onChange"]);
  });

  it("never prints a controlled value or a prop the API does not have", () => {
    const code = snippet({ kind: "monogram", monogram: "pa", modes: "emoji" });
    expect(openingTag(code)).not.toMatch(/\bvalue=/);
    expect(attributes(code)).not.toContain("mode");
    expect(attributes(code)).not.toContain("uploadLabels");
  });

  it("prints the emoji member of the union", () => {
    const declaration = identityDeclaration(snippet({ emoji: "🚀" }));
    expect(declaration).toMatch(/type: "emoji"/);
    expect(declaration).toMatch(/emoji: "🚀"/);
  });

  it("prints the monogram already upper-cased, as the field that made it would", () => {
    expect(identityDeclaration(snippet({ kind: "monogram", monogram: "pa" }))).toMatch(
      /text: "PA"/,
    );
  });

  it("prints the image member with a saved src, and says which one it is", () => {
    const stored = snippet({ kind: "image", image: "stored" });
    expect(declares(stored, "LOGO_SRC")).toBe(true);
    expect(identityDeclaration(stored)).toContain("src: LOGO_SRC");
    // The 200-odd-character URI is declared once, above, and never inlined into
    // the object a reader has to read.
    expect(identityDeclaration(stored)).not.toMatch(/data:image/);

    const broken = snippet({ kind: "image", image: "broken" });
    expect(declares(broken, "BROKEN_SRC")).toBe(true);
    expect(identityDeclaration(broken)).toContain("src: BROKEN_SRC");
  });

  it("hoists the const it points at above the object that uses it", () => {
    const code = snippet({ kind: "image", image: "broken" });
    expect(code.indexOf("const BROKEN_SRC = ")).toBeLessThan(
      code.indexOf("const IDENTITY = "),
    );
    expect(code).toContain(`const BROKEN_SRC = "${BROKEN_SRC}";`);
    expect(code).toContain(`import { IdentityPicker`);
    expect(LOGO_SRC).not.toBe(BROKEN_SRC);
  });

  it("prints no identity at all when nothing is chosen, which is null", () => {
    const code = snippet({ kind: "none" });
    expect(code).not.toContain("const IDENTITY = ");
    expect(openingTag(code)).not.toContain("defaultValue");
    // …but the card is still there, and still reports what it hands back.
    expect(attributes(code)).toEqual(["onChange"]);
  });

  it("prints the name only once the reader types one", () => {
    expect(attributes(snippet())).not.toContain("name");
    expect(snippet({ name: "Project Atlas" })).toContain('name="Project Atlas"');
  });

  it("prints modes only when a kind is unticked, in the order the component keeps", () => {
    expect(attributes(snippet())).not.toContain("modes");
    expect(snippet({ modes: "emoji,image" })).toContain('modes={["emoji","image"]}');
    expect(snippet({ modes: "monogram,emoji" })).toContain(
      'modes={["emoji","monogram"]}',
    );
    expect(snippet({ modes: "" })).toContain("modes={[]}");
  });

  it("prints compact only when the roomier arrangement is asked for", () => {
    expect(attributes(snippet())).not.toContain("compact");
    expect(snippet({ compact: false })).toContain("compact={false}");
  });

  it("prints the card’s own look only where the reader left the default", () => {
    expect(attributes(snippet())).not.toContain("variant");
    expect(snippet({ variant: "glass" })).toContain('variant="glass"');
    expect(attributes(snippet())).not.toContain("tone");
    expect(snippet({ tone: "blue" })).toContain('tone="blue"');
    expect(attributes(snippet())).not.toContain("size");
    expect(snippet({ size: "lg" })).toContain('size="lg"');
    expect(snippet({ raisedSurface: true })).toMatch(/\braisedSurface\b(?!={)/);
  });

  it("prints an opt-in rung, padding or corner only when one is picked", () => {
    for (const [id, printed] of [
      ["iconSize", 'iconSize="xl"'],
      ["padding", 'padding="lg"'],
      ["corner", 'corner="rounded-xl"'],
    ] as const) {
      expect(attributes(snippet())).not.toContain(id);
      expect(snippet({ [id]: printed.split("=")[1].replace(/"/g, "") })).toContain(
        printed,
      );
    }
  });

  it("keeps the two nested-field hues silent until a hue is chosen", () => {
    expect(attributes(snippet())).not.toContain("inputTone");
    expect(snippet({ inputTone: "amber" })).toContain('inputTone="amber"');
    expect(attributes(snippet())).not.toContain("inputFillTone");
    expect(snippet({ inputFillTone: "rose" })).toContain('inputFillTone="rose"');
  });

  it("prints the lock, the busy card and the message as the reader leaves them", () => {
    expect(snippet({ disabled: true })).toMatch(/\bdisabled\b(?!={)/);
    expect(snippet({ loading: true })).toMatch(/\bloading\b(?!={)/);
    expect(attributes(snippet())).not.toContain("error");
    expect(snippet({ error: "That identity is already taken." })).toContain(
      'error="That identity is already taken."',
    );
  });

  it("prints bareImagePreview only while an image is the identity", () => {
    // The prop means something for one member of the union only, and a field the
    // reader cannot see prints nothing even with its state set.
    expect(snippet({ bareImagePreview: true })).not.toMatch(/\bbareImagePreview\b/);
    expect(snippet({ kind: "image", bareImagePreview: true })).toMatch(
      /\bbareImagePreview\b(?!={)/,
    );
  });

  it("prints the copy the app took over as a labels object", () => {
    expect(attributes(snippet())).not.toContain("labels");
    expect(snippet({ copyTitle: "Brand mark" })).toContain(
      'labels={{ title: "Brand mark" }}',
    );
  });

  it("prints className only when it carries something", () => {
    expect(attributes(snippet())).not.toContain("className");
    expect(snippet({ className: "w-96" })).toContain('className="w-96"');
  });

  it("prints attributes in the order the controls are declared", () => {
    const code = snippet({
      kind: "monogram",
      monogram: "gh",
      name: "Grace Hopper",
      modes: "emoji,monogram",
      compact: false,
      variant: "tonal",
      tone: "violet",
      size: "lg",
      iconSize: "xl",
      padding: "lg",
      corner: "rounded-xl",
      raisedSurface: true,
      inputTone: "amber",
      inputFillTone: "rose",
      disabled: true,
      loading: true,
      error: "Taken",
      copyTitle: "Brand mark",
      className: "w-96",
    });
    expect(attributes(code)).toEqual([
      "defaultValue",
      "name",
      "modes",
      "compact",
      "variant",
      "tone",
      "size",
      "iconSize",
      "padding",
      "corner",
      "raisedSurface",
      "inputTone",
      "inputFillTone",
      "disabled",
      "loading",
      "error",
      "labels",
      "className",
      "onChange",
    ]);
  });

  it("prints no attribute that the API table does not document", () => {
    const documented = new Set<string>(["defaultValue", "onChange", "labels"]);
    for (const field of identityPickerConfig.fields) {
      if (typeof field.prop === "string") documented.add(field.prop);
    }
    const states: Partial<PlaygroundState>[] = [
      {},
      { kind: "none" },
      { kind: "image", image: "broken", bareImagePreview: true },
      { kind: "monogram", monogram: "pa" },
      {
        name: "Grace Hopper",
        modes: "image",
        compact: false,
        variant: "glass",
        tone: "blue",
        size: "sm",
        iconSize: "lg",
        padding: "md",
        corner: "rounded-full",
        raisedSurface: true,
        inputTone: "emerald",
        inputFillTone: "teal",
        disabled: true,
        loading: true,
        error: "Taken",
        copyTitle: "Marque",
        className: "max-w-md",
      },
    ];
    for (const changes of states) {
      for (const name of attributes(snippet(changes))) {
        expect(documented.has(name), `${name} printed but never documented`).toBe(true);
      }
    }
  });

  it("keeps every printed prop a documented row of the table it is read with", () => {
    const rows = new Set(
      [...IDENTITY_PICKER_PROPS, ...IDENTITY_PICKER_LABEL_PROPS].map((row) =>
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
    for (const field of identityPickerConfig.fields) {
      const prop = typeof field.prop === "string" ? field.prop : field.emit ? null : field.id;
      if (!prop || prop === "labels") continue;
      // A field either maps onto a documented row, or is chrome the reader never
      // sees printed: `copyTitle` documents itself through `labels`.
      if (field.id === "copyTitle") {
        expect(rows.has("labels")).toBe(true);
        continue;
      }
      expect(rows.has(prop), `${prop} has no PropsTable row`).toBe(true);
    }
  });

  it("hides a field whose moment has not come, and still prints its default back", () => {
    const state = Object.assign(seeds(), { kind: "monogram", emoji: "🚀" });
    const h = createEmitter(identityPickerConfig, state);
    const emojiField = identityPickerConfig.fields.find((field) => field.id === "emoji")!;
    expect(emojiField.when?.(state)).toBe(false);
    // Hidden or not, the value the stage would mount is the monogram.
    expect(valueOf(emojiField, state)).toBe("🚀");
    expect(identityPickerCode({ state, data: {}, h })).not.toMatch(/"🚀"/);
  });
});
