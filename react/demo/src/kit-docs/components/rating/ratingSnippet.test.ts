import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { ratingCode, ratingConfig } from "./ratingPlayground";
import { DEFAULT_PRESET, PRESETS } from "./ratingFixture";
import { ratingCaption } from "./ratingFixture";
import basicCode from "./examples/Basic.tsx?raw";
import controlledCode from "./examples/Controlled.tsx?raw";
import customIconsCode from "./examples/CustomIcons.tsx?raw";
import disabledCode from "./examples/Disabled.tsx?raw";
import emojiCode from "./examples/Emoji.tsx?raw";
import halfStarsCode from "./examples/HalfStars.tsx?raw";
import readOnlyCode from "./examples/ReadOnly.tsx?raw";
import sampleCode from "./examples/Sample.tsx?raw";
import starCountCode from "./examples/StarCount.tsx?raw";
import verticalCode from "./examples/Vertical.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never
 * pixels. One config prints one component, which keeps the question narrow: does
 * each control move the attribute its label names, and only that one?
 *
 *   • the snippet at rest is the smallest honest call — a value, its handler, and
 *     nothing else, because every other prop already defaults to what the reader
 *     is being shown;
 *   • every attribute printed is one the page documents, and none of them belongs
 *     to a control the reader never touched;
 *   • the two stage-only controls — what the stars hold, and whether the second
 *     rating borrows the name — never reach the snippet, while the number handed
 *     to `useState` is the same one the stars show;
 *   • what the tag says, the tables on the page say too.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of ratingConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(ratingConfig, state);
  return ratingCode({ state, data: {}, h });
};

/** The `<Rating … />` element alone, without the demo scaffolding. */
const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  const start = text.indexOf("<Rating");
  const end = text.indexOf(" />", start);
  if (start === -1 || end === -1) throw new Error(`no element printed:\n${text}`);
  return text.slice(start, end + 3);
};

/** Attribute names the printed element carries, bare flags included. */
const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  for (const match of text.matchAll(/\s([a-zA-Z][a-zA-Z0-9]*)=/g)) {
    names.add(match[1]);
  }
  for (const flag of ["allowHalf", "invalid", "disabled", "readOnly"]) {
    if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(text)) names.add(flag);
  }
  return [...names].sort();
};

/** The attribute set the config produces with nobody having touched a control. */
const AT_REST = ["onChange", "value"];

const beyond = (changes: Partial<PlaygroundState>, extra: string[]): string[] => {
  const got = attributesOf(element(changes));
  expect(got.filter((name) => !AT_REST.includes(name)).sort()).toEqual(
    [...extra].sort(),
  );
  return got;
};

describe("Rating snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const text = element();
    expect(text).toContain("<Rating");
    expect(text).toContain("value={value}");
    expect(text).toContain("onChange={setValue}");
    expect(attributesOf(text)).toEqual(AT_REST);
  });

  it("leaves off everything the component already defaults", () => {
    const text = element();
    for (const absent of [
      "stars=",
      "allowHalf",
      "size=",
      "orientation=",
      "tone=",
      "onIcon=",
      "offIcon=",
      "invalid",
      "disabled",
      "readOnly",
      "name=",
      "ariaLabel=",
    ]) {
      expect(text, `the snippet prints ${absent} at rest`).not.toContain(absent);
    }
  });

  it("prints a star count bare, and not at all at the documented five", () => {
    expect(element({ stars: 7 })).toContain("stars={7}");
    expect(element({ stars: 7 })).not.toContain('stars="7"');
    expect(element({ stars: 5 })).not.toContain("stars=");
  });

  it("keeps the stage-only controls out of the snippet, and seeds the value from them", () => {
    expect(element({ preset: PRESETS.all, sameName: true })).not.toContain(
      "preset=",
    );
    expect(element({ preset: PRESETS.all, sameName: true })).not.toContain(
      "sameName=",
    );
    // Halfway over five stars, with halves off, is two stars.
    expect(snippet()).toContain("useState(2)");
    // The same half of the row, with halves on, is a half star — and the
    // component only keeps that precision when told to.
    expect(snippet({ allowHalf: true })).toContain("useState(2.5)");
    expect(snippet({ preset: PRESETS.none })).toContain("useState(0)");
    expect(snippet({ preset: PRESETS.all })).toContain("useState(5)");
    expect(snippet({ preset: PRESETS.all, stars: 9 })).toContain("useState(9)");
  });

  it("moves exactly the attribute each control names", () => {
    beyond({ allowHalf: true }, ["allowHalf"]);
    beyond({ size: "lg" }, ["size"]);
    expect(element({ size: "lg" })).toContain('size="lg"');

    beyond({ orientation: "vertical" }, ["orientation"]);
    expect(element({ orientation: "vertical" })).toContain(
      'orientation="vertical"',
    );

    beyond({ onIcon: "ThumbsUp" }, ["onIcon"]);
    expect(element({ onIcon: "ThumbsUp" })).toContain('onIcon="ThumbsUp"');

    beyond({ offIcon: "Sun" }, ["offIcon"]);

    beyond({ ariaLabel: "Overall" }, ["ariaLabel"]);
    expect(element({ ariaLabel: "Overall" })).toContain('ariaLabel="Overall"');

    beyond({ fieldName: "score" }, ["name"]);
    expect(element({ fieldName: "score" })).toContain('name="score"');

    for (const toggle of ["invalid", "disabled", "readOnly"] as const) {
      beyond({ [toggle]: true }, [toggle]);
      // A flag the reader switched back off prints nothing, not `={false}`.
      expect(element({ [toggle]: false })).not.toContain(`${toggle}={false}`);
    }
  });

  it("prints no tone for the decision the kit already makes", () => {
    // The swatch row offers an explicit amber and a "the kit decides" button,
    // and both of them land on the same rendered result, so neither prints.
    expect(element({ tone: "" })).not.toContain("tone=");
    expect(element({ tone: "amber" })).not.toContain("tone=");
    beyond({ tone: "emerald" }, ["tone"]);
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');
  });

  it("keeps source line numbers out of the reader's copy", () => {
    for (const field of ratingConfig.fields as PlaygroundField[]) {
      expect(
        hasCitation(field.label),
        `label "${field.label}" cites the source`,
      ).toBe(false);
    }
    for (const group of ratingConfig.groups) {
      expect(
        hasCitation(group.title),
        `group "${group.title}" cites the source`,
      ).toBe(false);
    }
    // The caption is reader-facing copy too, and the examples are read as code.
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(citation.test(ratingCaption(seeds(), 2))).toBe(false);
    expect(DEFAULT_PRESET).toBeTruthy();
    for (const source of [
      basicCode,
      controlledCode,
      customIconsCode,
      disabledCode,
      emojiCode,
      halfStarsCode,
      readOnlyCode,
      sampleCode,
      starCountCode,
      verticalCode,
    ]) {
      expect(citation.test(source)).toBe(false);
    }
  });
});
