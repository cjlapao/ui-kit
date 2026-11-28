import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  PASSWORD_INPUT_FIELDS,
  passwordInputCode,
  passwordInputConfig,
} from "./passwordInputPlayground";
import { passwordInputCaption } from "./passwordInputFixture";
import asInputCode from "./examples/AsInput.tsx?raw";
import sizesCode from "./examples/Sizes.tsx?raw";
import statesCode from "./examples/States.tsx?raw";

/**
 * The Code view is the page's promise, so this file reads text and never pixels.
 * A password field documents badly in two specific ways, and both are checked here:
 *
 *   • the snippet at rest is the smallest honest call — the secret, a name and a
 *     label — because every surface prop already sits where the reader is looking;
 *   • a controlled `revealed` with no listener is a lie about a working eye, so the
 *     printed page has to carry the `useState` and the callback the stage really
 *     keeps;
 *   • a control whose label names a prop moves that attribute and only it, and the
 *     decisions the kit already makes stay unprinted;
 *   • the emitter stays hidden while the surface has no halo to feed.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of passwordInputConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(passwordInputConfig, state);
  return passwordInputCode({ state, data: {}, h });
};

/** The end of the `<PasswordInput …>` tag, quotes and braces respected. */
const openEnd = (text: string): number => {
  const start = text.indexOf("<PasswordInput");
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
  throw new Error(`the field tag never closes:\n${text}`);
};

const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  return text.slice(text.indexOf("<PasswordInput"), openEnd(text));
};

/** Attributes the toggles can print without a value. */
const TOGGLES = PASSWORD_INPUT_FIELDS.filter(
  (field) => field.kind === "toggle" && field.prop !== null,
).map((field) => String(field.prop));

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

/** What the tag carries with nobody having touched a control. */
const AT_REST = ["aria-label", "defaultValue", "name"];

const beyond = (changes: Partial<PlaygroundState>, extra: string[]): string[] => {
  const got = attributesOf(element(changes));
  expect(got.filter((name) => !AT_REST.includes(name)).sort()).toEqual(
    [...extra].sort(),
  );
  return got;
};

describe("Password Input snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const tag = element();
    expect(tag).toContain("<PasswordInput");
    expect(tag).toContain('defaultValue="hunter2"');
    expect(tag).toContain('name="password"');
    expect(tag).toContain('aria-label="Password"');
    expect(attributesOf(tag)).toEqual(AT_REST);
  });

  it("leaves off everything the component already defaults", () => {
    const tag = element();
    for (const absent of [
      "variant=",
      "size=",
      "tone=",
      "fillTone=",
      "glowIntensity",
      "gradientFrom",
      "gradientTo",
      "validationStatus",
      "leadingIcon=",
      "revealable",
      "disabled",
      "readOnly",
      "trailingIconLabel=",
      "placeholder=",
      "className=",
      "inputClassName=",
    ]) {
      expect(tag, `the snippet prints ${absent} at rest`).not.toContain(absent);
    }
  });

  it("keeps the stage-only controls out of the attributes", () => {
    const tag = element({ holder: "eye" });
    for (const absent of ["holder=", "revealed=", "revealed={"]) {
      expect(tag, `the snippet prints ${absent}`).not.toContain(absent);
    }
  });

  it("prints the page that really holds the flag, and only when it does", () => {
    const own = snippet();
    expect(own).not.toContain("useState");
    expect(own).not.toContain('from "react"');
    expect(own).toContain("// Uncontrolled: the eye keeps its own flag");

    const held = snippet({ holder: "page" });
    expect(held).toContain('import { useState } from "react";');
    expect(held).toContain("const [revealed, setRevealed] = useState(false);");
    expect(held).toContain("onRevealedChange={setRevealed}");
    expect(held).toContain("revealed={false}");

    const open = snippet({ holder: "page", revealed: true });
    expect(open).toContain("const [revealed, setRevealed] = useState(true);");
    expect(open).toContain("revealed={revealed}");
    expect(open).not.toContain("revealed={false}");
  });

  it("says when the eye is withdrawn without printing a prop that is already on", () => {
    expect(element({ revealable: true })).not.toContain("revealable");
    beyond({ revealable: false }, ["revealable"]);
    expect(element({ revealable: false })).toContain("revealable={false}");

    beyond({ disabled: true }, ["disabled"]);
    expect(element({ disabled: false })).not.toContain("disabled={false}");

    beyond({ readOnly: true }, ["readOnly"]);
    expect(element({ readOnly: false })).not.toContain("readOnly={false}");
  });

  it("prints the label the caller asks for, and not the empty one", () => {
    beyond({ eyeLabel: "Reveal it" }, ["trailingIconLabel"]);
    expect(element({ eyeLabel: "Reveal it" })).toContain(
      'trailingIconLabel="Reveal it"',
    );
    expect(element({ eyeLabel: "" })).not.toContain("trailingIconLabel=");
  });

  it("moves exactly the attribute each control names", () => {
    beyond({ variant: "glass" }, ["variant"]);
    expect(element({ variant: "glass" })).toContain('variant="glass"');

    beyond({ size: "xl" }, ["size"]);
    expect(element({ size: "xl" })).toContain('size="xl"');

    beyond({ tone: "emerald" }, ["tone"]);
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');

    beyond({ fillTone: "rose" }, ["fillTone"]);
    expect(element({ fillTone: "rose" })).toContain('fillTone="rose"');

    beyond({ validationStatus: "error" }, ["validationStatus"]);
    expect(element({ validationStatus: "error" })).toContain(
      'validationStatus="error"',
    );

    beyond({ leadingIcon: "Key" }, ["leadingIcon"]);
    expect(element({ leadingIcon: "Key" })).toContain('leadingIcon="Key"');

    beyond({ className: "mt-4" }, ["className"]);
    expect(element({ className: "mt-4" })).toContain('className="mt-4"');

    beyond({ inputClassName: "text-base" }, ["inputClassName"]);
    expect(element({ inputClassName: "text-base" })).toContain(
      'inputClassName="text-base"',
    );

    beyond({ placeholder: "Your password" }, ["placeholder"]);
    expect(element({ placeholder: "Your password" })).toContain(
      'placeholder="Your password"',
    );
  });

  it("prints no attribute for the decisions the kit already makes", () => {
    expect(element({ tone: "" })).not.toContain("tone=");
    expect(element({ tone: "blue" })).not.toContain("tone=");
    expect(element({ fillTone: "" })).not.toContain("fillTone=");
    expect(element({ fillTone: "none" })).not.toContain("fillTone=");
    expect(element({ leadingIcon: "none" })).not.toContain("leadingIcon=");
    expect(element({ className: "" })).not.toContain("className=");
    expect(element({ inputClassName: "" })).not.toContain("inputClassName=");
    expect(element({ placeholder: "" })).not.toContain("placeholder=");
  });

  it("hides the emitter until the surface has a halo to feed", () => {
    expect(
      element({ glowIntensity: "strong", gradientFrom: "red" }),
    ).not.toContain("glowIntensity");
    expect(element({ gradientTo: "blue" })).not.toContain("gradientTo");

    beyond({ variant: "gradient", glowIntensity: "strong" }, [
      "variant",
      "glowIntensity",
    ]);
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

  it("keeps the props it cannot accept out of the snippet", () => {
    for (const forbidden of ["type=", "trailingIcon=", "onTrailingIconClick="]) {
      expect(
        element({ variant: "gradient", holder: "page", revealed: true }),
        `the snippet prints ${forbidden}`,
      ).not.toContain(forbidden);
    }
  });

  it("keeps source line numbers out of the reader's copy", () => {
    for (const field of passwordInputConfig.fields as PlaygroundField[]) {
      expect(
        hasCitation(field.label),
        `label "${field.label}" cites the source`,
      ).toBe(false);
    }
    for (const group of passwordInputConfig.groups) {
      expect(
        hasCitation(group.title),
        `group "${group.title}" cites the source`,
      ).toBe(false);
    }
    // The caption is reader-facing copy too, and the examples are read as code.
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    for (const state of [
      seeds(),
      Object.assign(seeds(), { holder: "page", disabled: true }) as PlaygroundState,
    ]) {
      expect(citation.test(passwordInputCaption(state))).toBe(false);
    }
    for (const source of [asInputCode, sizesCode, statesCode]) {
      expect(citation.test(source)).toBe(false);
    }
  });

  it("gives every control a group the accordion can open", () => {
    const groups = passwordInputConfig.groups.map((group) => group.id);
    for (const field of passwordInputConfig.fields) {
      expect(groups, `field ${field.id} has no group`).toContain(field.group);
    }
  });
});
