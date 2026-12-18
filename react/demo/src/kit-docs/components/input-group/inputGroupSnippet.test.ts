import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { INPUT_GROUP_FIELDS, inputGroupCode, inputGroupConfig } from "./inputGroupPlayground";
import { inputGroupCaption } from "./inputGroupFixture";
import compoundCode from "./examples/Compound.tsx?raw";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import urlBuilderCode from "./examples/UrlBuilder.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels.
 * A group documents badly when the snippet shows the props but not the children,
 * because half of what the component does happens to the children — so both halves
 * are checked here.
 *
 *   • the snippet at rest is the smallest honest call: two addons and a named,
 *     labelled field, because every other prop already sits where the reader is
 *     being shown it;
 *   • the shape controls move markup, not attributes, and the printed children
 *     change with them — including the difference between passing `null` for a side
 *     and not passing it;
 *   • a control whose label names a prop moves that attribute and only it;
 *   • the emitter stays hidden while the surface has no emitter to feed.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of inputGroupConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(inputGroupConfig, state);
  return inputGroupCode({ state, data: {}, h });
};

/** The end of the `<InputGroup …>` opening tag, quotes and braces respected. */
const openEnd = (text: string): number => {
  const start = text.indexOf("<InputGroup");
  if (start === -1) throw new Error(`no element printed:\n${text}`);
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (char === ">" && depth === 0) return i + 1;
  }
  throw new Error(`the group tag never closes:\n${text}`);
};

const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  return text.slice(text.indexOf("<InputGroup"), openEnd(text));
};

/** The children block, which is where the group's other half is documented. */
const children = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  const from = openEnd(text);
  const to = text.indexOf("</InputGroup>", from);
  if (to === -1) throw new Error(`the group never closes:\n${text}`);
  return text.slice(from, to);
};

/** Attributes the config can print without a value, all of them flags. */
const TOGGLES = INPUT_GROUP_FIELDS.filter((field) => field.kind === "toggle").map(
  (field) => String(field.prop),
);

const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  for (const match of text.matchAll(/\s([a-zA-Z][a-zA-Z0-9-]*)=/g)) {
    names.add(match[1]);
  }
  for (const flag of TOGGLES) {
    if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(text)) names.add(flag);
  }
  return [...names].sort();
};

/** What the group tag carries with nobody having touched a control. */
const AT_REST = ["leadingAddon", "trailingAddon"];

const beyond = (changes: Partial<PlaygroundState>, extra: string[]): string[] => {
  const got = attributesOf(element(changes));
  expect(got.filter((name) => !AT_REST.includes(name)).sort()).toEqual(
    [...extra].sort(),
  );
  return got;
};

describe("Input Group snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const tag = element();
    expect(tag).toContain("<InputGroup");
    expect(tag).toContain('leadingAddon="https://"');
    expect(tag).toContain('trailingAddon=".com"');
    expect(attributesOf(tag)).toEqual(AT_REST);

    const inner = children();
    expect(inner).toContain("<Input");
    expect(inner).toContain('name="website"');
    expect(inner).toContain('aria-label="Website"');
    expect(inner).toContain('placeholder="your-company"');
    expect(inner).toContain("value={value}");
    expect(inner).toContain("onChange={(event) => setValue(event.target.value)}");
  });

  it("leaves off everything the component already defaults", () => {
    const tag = element();
    for (const absent of [
      "variant=",
      "size=",
      "tone=",
      "fillTone=",
      "corner=",
      "glowIntensity",
      "gradientFrom",
      "gradientTo",
      "validationStatus",
      "disabled",
      "className=",
    ]) {
      expect(tag, `the snippet prints ${absent} at rest`).not.toContain(absent);
    }
  });

  it("keeps the stage-only controls out of the attributes", () => {
    const tag = element({ inside: "fieldAndButton", addonShape: "none" });
    for (const absent of ["inside=", "holder=", "addonShape=", "shape="]) {
      expect(tag, `the snippet prints ${absent}`).not.toContain(absent);
    }
  });

  it("says whether the page or the field keeps what is typed", () => {
    const held = snippet();
    expect(held).toContain('import { useState } from "react";');
    expect(held).toContain('const [value, setValue] = useState("your-company");');

    const own = snippet({ holder: "field" });
    expect(own).not.toContain("useState");
    expect(own).not.toContain('from "react"');
    expect(own).toContain('defaultValue="your-company"');
    expect(children({ holder: "field" })).not.toContain("value={value}");
  });

  it("prints the children it really renders, for each shape inside", () => {
    const list = snippet({ inside: "twoFields" });
    expect(list).toContain('import { Input, InputGroup, Select } from "@cjlapao/ui-kit";');
    expect(children({ inside: "twoFields" })).toContain(
      '<Select name="unit" aria-label="Currency" defaultValue="USD">',
    );
    expect(children({ inside: "twoFields" })).toContain("<option>GBP</option>");

    const withButton = snippet({ inside: "fieldAndButton" });
    expect(withButton).toContain(
      'import { Button, Input, InputGroup } from "@cjlapao/ui-kit";',
    );
    expect(children({ inside: "fieldAndButton" })).toContain(
      '<Button size="md" variant="solid">',
    );
    expect(children({ inside: "fieldAndButton" })).toContain("Go");
  });

  it("tells null apart from nothing at all", () => {
    expect(element({ addonShape: "none" })).not.toContain("Addon");
    expect(element({ addonShape: "leadingNull" })).toContain("leadingAddon={null}");
    expect(element({ addonShape: "leadingNull" })).not.toContain('leadingAddon="');
    expect(element({ addonShape: "trailingNull" })).toContain("trailingAddon={null}");
    expect(element({ addonShape: "trailingNull" })).not.toContain('trailingAddon="');
    // An emptied text box stops asking for the side, exactly as the stage does.
    expect(element({ leading: "" })).not.toContain("leadingAddon");
    expect(element({ trailing: "" })).not.toContain("trailingAddon");
  });

  it("moves exactly the attribute each control names", () => {
    beyond({ variant: "glass" }, ["variant"]);
    expect(element({ variant: "glass" })).toContain('variant="glass"');

    beyond({ size: "xl" }, ["size"]);
    expect(element({ size: "xl" })).toContain('size="xl"');

    beyond({ corner: "rounded-md" }, ["corner"]);
    expect(element({ corner: "rounded-md" })).toContain('corner="rounded-md"');

    beyond({ validationStatus: "error" }, ["validationStatus"]);
    expect(element({ validationStatus: "error" })).toContain(
      'validationStatus="error"',
    );

    beyond({ tone: "emerald" }, ["tone"]);
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');

    beyond({ fillTone: "rose" }, ["fillTone"]);
    expect(element({ fillTone: "rose" })).toContain('fillTone="rose"');

    beyond({ className: "mt-4" }, ["className"]);
    expect(element({ className: "mt-4" })).toContain('className="mt-4"');

    beyond({ disabled: true }, ["disabled"]);
    expect(element({ disabled: false })).not.toContain("disabled={false}");
  });

  it("prints no attribute for the decisions the kit already makes", () => {
    expect(element({ tone: "" })).not.toContain("tone=");
    expect(element({ tone: "blue" })).not.toContain("tone=");
    expect(element({ fillTone: "" })).not.toContain("fillTone=");
    expect(element({ fillTone: "none" })).not.toContain("fillTone=");
    expect(element({ className: "" })).not.toContain("className=");
  });

  it("locks one field without locking the group", () => {
    const inner = children({ lockOneChild: true });
    expect(inner).toContain("disabled");
    expect(element({ lockOneChild: true })).not.toContain("disabled");

    // When the group is the one that is disabled, the component pushes the prop
    // down, so the caller's source never mentions it on the child.
    const frozen = children({ disabled: true, lockOneChild: true });
    expect(frozen).not.toContain("disabled");
    expect(element({ disabled: true, lockOneChild: true })).toMatch(/\sdisabled(?=[\s>/])/);
  });

  it("names the field only when the caller does", () => {
    expect(children({ name: "" })).not.toContain("name=");
    expect(children({ ariaLabel: "" })).not.toContain("aria-label=");
    expect(children({ name: "", ariaLabel: "" })).toContain('placeholder="your-company"');
  });

  it("hides the emitter until the surface has one to feed", () => {
    expect(element({ glowIntensity: "strong", gradientFrom: "red" })).not.toContain(
      "glowIntensity",
    );
    expect(element({ gradientTo: "blue" })).not.toContain("gradientTo");

    beyond({ variant: "gradient", glowIntensity: "strong" }, ["variant", "glowIntensity"]);
    expect(element({ variant: "gradient", glowIntensity: "strong" })).toContain(
      'glowIntensity="strong"',
    );
    beyond({ variant: "gradient", gradientFrom: "red", gradientTo: "blue" }, [
      "variant",
      "gradientFrom",
      "gradientTo",
    ]);
    expect(element({ variant: "gradient", gradientFrom: "red" })).toContain(
      'gradientFrom="red"',
    );
  });

  it("keeps source line numbers out of the reader's copy", () => {
    for (const field of inputGroupConfig.fields as PlaygroundField[]) {
      expect(
        hasCitation(field.label),
        `label "${field.label}" cites the source`,
      ).toBe(false);
    }
    for (const group of inputGroupConfig.groups) {
      expect(
        hasCitation(group.title),
        `group "${group.title}" cites the source`,
      ).toBe(false);
    }
    // The caption is reader-facing copy too, and the examples are read as code.
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(citation.test(inputGroupCaption(seeds()))).toBe(false);
    for (const source of [
      compoundCode,
      sizeLadderCode,
      urlBuilderCode,
      variantsCode,
    ]) {
      expect(citation.test(source)).toBe(false);
    }
  });
});
