import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import { radioConfig } from "./radioPlayground";
import { radioCode } from "./RadioPlayground";
import { RADIOGROUP_PROPS } from "./RadioPage";
import {
  DIRECTION_DEFAULT,
  DESCRIPTION_EXAMPLE,
  FIRST_OPTION,
  LABEL_DEFAULT,
  MESSAGE_EXAMPLE,
  SIZE_DEFAULT,
  TONE_DEFAULT,
  VALIDATION_DEFAULT,
  VARIANT_DEFAULT,
} from "./radioStage";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";

/**
 * The snippet is this page's claim about a `Radio` + `RadioGroup` pair, so it
 * is tested as a claim: a group at rest asks for one thing — its heading —
 * every attribute that appears is a row of the API table, the option tag only
 * ever says what an option *is*, and nothing the components decide for
 * themselves (the `type` they render, the `aria-hidden` they stamp on their
 * own drawings, the `peer-*` classes that light the circle up) leaks into the
 * tag a reader is handed.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of radioConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(radioConfig, state);
  return radioCode({ state, data: {}, h });
};

/** The `<RadioGroup …>` opening tag, so children cannot read as attributes. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<RadioGroup");
  expect(start).toBeGreaterThanOrEqual(0);
  const tag = code.slice(start);
  const head = "<RadioGroup".length;
  let depth = 0;
  for (let index = head; index < tag.length; index += 1) {
    const char = tag[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return tag.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${tag}`);
};

/** Attribute names on a tag, braced- and quote-aware. */
const attributes = (fragment: string): string[] => {
  const names: string[] = [];
  let depth = 0;
  let quote = "";
  let token = "";
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && /^[A-Za-z][A-Za-z0-9-]*$/.test(token)) {
      names.push(token);
    }
    token = "";
  };
  for (let index = 0; index < fragment.length; index += 1) {
    const char = fragment[index];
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
    if (depth === 0 && /[A-Za-z0-9-]/.test(char)) {
      token += char;
      continue;
    }
    if (depth === 0 && char === "=") {
      push();
      continue;
    }
    if (depth === 0 && /\s/.test(fragment[index])) {
      push();
      precededBySpace = true;
      continue;
    }
    precededBySpace = false;
  }
  push();
  return names;
};

/** The `<Radio … />` inside the map — one option's whole vocabulary. */
const optionAttributes = (code: string): string[] => {
  const start = code.indexOf("<Radio ");
  expect(start).toBeGreaterThanOrEqual(0);
  const end = code.indexOf("/>", start);
  expect(end).toBeGreaterThanOrEqual(0);
  // Slice past the tag name, or the parser reads `Radio` as an attribute.
  return attributes(code.slice(start + "<Radio".length, end + 2));
};

/** The props the API table vouches for. */
const documented = (): Set<string> => {
  const names = new Set<string>();
  for (const prop of RADIOGROUP_PROPS) {
    for (const part of prop.name.split(" / ")) names.add(part.trim());
  }
  return names;
};

/** One decision per knob — the states a reader can actually arrive at. */
const EVERY_STATE: Array<[string, Partial<PlaygroundState>]> = [
  ["variant", { variant: "elevated" }],
  ["size", { size: "lg" }],
  ["direction", { direction: "horizontal" }],
  ["fullWidth", { fullWidth: true }],
  ["tone", { tone: "emerald" }],
  ["legacyColor", { tone: "emerald", legacyColor: true }],
  ["activeColor", { activeColor: "emerald" }],
  ["hoverColor", { hoverColor: "amber" }],
  ["label", { label: "Delivery method" }],
  ["description", { description: DESCRIPTION_EXAMPLE }],
  ["aria-label", { ariaLabel: "Pick one" }],
  ["validationStatus", { validationStatus: "error" }],
  [
    "validationMessage",
    { validationStatus: "error", validationMessage: MESSAGE_EXAMPLE },
  ],
  ["required", { required: true }],
  ["disabled", { disabled: true }],
  ["startsSelected", { startsSelected: true }],
  ["controlled", { controlled: true }],
];

/** Every lever at once, which is also the only tag long enough to wrap. */
const HEAVY: Partial<PlaygroundState> = {
  variant: "elevated",
  size: "lg",
  direction: "horizontal",
  fullWidth: true,
  tone: "emerald",
  activeColor: "amber",
  hoverColor: "rose",
  label: "Delivery method",
  description: DESCRIPTION_EXAMPLE,
  ariaLabel: "Pick one",
  validationStatus: "error",
  validationMessage: MESSAGE_EXAMPLE,
  required: true,
  disabled: true,
  startsSelected: true,
  controlled: true,
};

describe("radio snippet", () => {
  it("asks for one thing at rest — the heading — and nothing else", () => {
    expect(attributes(openingTag(snippet()))).toEqual(["label"]);
  });

  it("does not print the documented defaults", () => {
    const code = snippet();
    for (const absent of [
      'variant="',
      'size="',
      'direction="',
      'validationStatus="',
      "fullWidth",
      "required",
      "disabled",
      'tone="',
      'color="',
      'activeColor="',
      'hoverColor="',
      "defaultValue",
    ]) {
      expect(code, `default state prints ${absent}`).not.toContain(absent);
    }
    // The option tag legitimately carries `value` — these two are about the
    // group's controlled pair only.
    const tag = openingTag(code);
    expect(tag).not.toContain("value=");
    expect(tag).not.toContain("onValueChange");
  });

  it("prints a decision for each of them once it is made", () => {
    expect(snippet({ variant: "elevated" })).toContain('variant="elevated"');
    expect(snippet({ size: "lg" })).toContain('size="lg"');
    expect(snippet({ direction: "horizontal" })).toContain(
      'direction="horizontal"',
    );
    expect(snippet({ validationStatus: "error" })).toContain(
      'validationStatus="error"',
    );
  });

  it("spells the colour the deprecated way when asked to", () => {
    expect(snippet({ tone: "emerald" })).toContain('tone="emerald"');
    expect(snippet({ tone: "emerald", legacyColor: true })).toContain(
      'color="emerald"',
    );
    expect(snippet({ tone: "emerald", legacyColor: true })).not.toContain(
      "tone=",
    );
  });

  it("keeps each state hue quiet until it leaves the accent", () => {
    // Unset means "follow the tone" — the props are absent, not empty.
    expect(snippet()).not.toContain("activeColor");
    expect(snippet()).not.toContain("hoverColor");
    expect(snippet({ activeColor: "emerald" })).toContain(
      'activeColor="emerald"',
    );
    expect(snippet({ hoverColor: "amber" })).toContain('hoverColor="amber"');
  });

  it("prints a bare flag, never `={true}`", () => {
    const code = snippet({ fullWidth: true });
    expect(code).toMatch(/\sfullWidth(?=[ \/>])/);
    expect(code).not.toContain("fullWidth={true}");
    expect(code).not.toContain('fullWidth=""');
  });

  it("treats `defaultValue` as the uncontrolled seed it is", () => {
    expect(snippet({ startsSelected: true })).toContain(
      `defaultValue=${JSON.stringify(FIRST_OPTION)}`,
    );
    // A controlled group ignores the seed, so the tag must not claim both
    // (RadioGroup.tsx:154-158).
    const both = snippet({ startsSelected: true, controlled: true });
    expect(both).not.toContain("defaultValue");
    expect(both).toContain("value={plan}");
  });

  it("pairs a controlled group with the state it needs", () => {
    const code = snippet({ controlled: true });
    expect(code).toContain("value={plan}");
    expect(code).toContain("onValueChange={setPlan}");
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain(
      `const [plan, setPlan] = useState(${JSON.stringify(FIRST_OPTION)});`,
    );
  });

  it("hides the fields that belong to a state the reader has not asked for", () => {
    expect(snippet()).not.toContain("validationMessage");
    expect(snippet({ validationStatus: "error" })).toContain(
      "validationMessage=",
    );
  });

  it("quotes the caller's strings and nothing else", () => {
    const code = snippet({ label: 'Weekly & "monthly" digest' });
    expect(code).toContain('label="Weekly & \\"monthly\\" digest"');
    // The only braces on the opening tag would be an expression; the label
    // stayed a string.
    expect(openingTag(code)).not.toContain("{");
  });

  it("prints the heading even at its example value, because it is the name", () => {
    expect(snippet()).toContain(`label="${LABEL_DEFAULT}"`);
    // The option tag legitimately carries `label={option}` — the heading's
    // absence is a claim about the group's opening tag.
    expect(openingTag(snippet({ label: "" }))).not.toContain("label=");
  });

  it("names the aria-label only when someone typed one", () => {
    expect(snippet()).not.toContain("aria-label");
    expect(snippet({ ariaLabel: "Pick one" })).toContain(
      'aria-label="Pick one"',
    );
  });

  it("says nothing the component decides for itself", () => {
    const leaks = [
      "type=",
      "role=",
      "className",
      "data-state",
      "aria-hidden",
      "aria-labelledby",
      "aria-invalid",
      "aria-required",
      "peer-checked",
      "peer-focus-visible",
      "peer-disabled",
      "opacity-0",
      "appearance-none",
      "htmlFor",
      "useId",
    ];
    const printed = new Set(attributes(openingTag(snippet(HEAVY))));
    for (const leak of leaks) {
      expect([...printed], `HEAVY prints ${leak}`).not.toContain(leak);
      expect(snippet(HEAVY), `HEAVY prints ${leak}`).not.toContain(leak);
    }
  });

  it("keeps the attributes in the order the config lists them", () => {
    expect(attributes(openingTag(snippet(HEAVY)))).toEqual([
      "variant",
      "size",
      "direction",
      "fullWidth",
      "tone",
      "activeColor",
      "hoverColor",
      "label",
      "description",
      "aria-label",
      "validationStatus",
      "validationMessage",
      "required",
      "disabled",
      "value",
      "onValueChange",
    ]);
  });

  it("keeps each option to what an option is", () => {
    // An option inside a group is a value with a label — `name` and the
    // checked pair are the group's business (Radio.tsx:256-267).
    expect(optionAttributes(snippet(HEAVY))).toEqual(["key", "label", "value"]);
  });

  it("prints the ladder the options map over, not a re-derivation", () => {
    const code = snippet();
    expect(code).toContain(
      `const OPTIONS = ["Monthly", "Quarterly", "Annual"];`,
    );
    expect(code).toContain("{OPTIONS.map((option) => (");
    expect(code).toContain("<Radio key={option} label={option} value={option} />");
  });

  it("prints nothing the API table does not vouch for, in every state", () => {
    const rows = documented();
    const every: Array<[string, Partial<PlaygroundState>]> = [
      ...EVERY_STATE,
      ["everything", HEAVY],
    ];
    for (const [name, changes] of every) {
      for (const attribute of attributes(openingTag(snippet(changes)))) {
        expect(rows.has(attribute), `${name} prints ${attribute}`).toBe(true);
      }
    }
  });

  it("documents every prop the config is allowed to write", () => {
    const rows = documented();
    for (const field of radioConfig.fields) {
      if (!field.prop) continue;
      expect(rows.has(field.prop), `${field.id} writes ${field.prop}`).toBe(
        true,
      );
    }
  });

  it("pins each knob to the component's own default", () => {
    const byId = new Map(radioConfig.fields.map((field) => [field.id, field]));
    const pins: Record<string, string> = {
      variant: VARIANT_DEFAULT,
      size: SIZE_DEFAULT,
      direction: DIRECTION_DEFAULT,
      validationStatus: VALIDATION_DEFAULT,
    };
    for (const [id, documentedValue] of Object.entries(pins)) {
      const field = byId.get(id);
      expect(field, `${id} is a knob`).toBeDefined();
      expect(field?.default, `${id} starts elsewhere`).toBe(documentedValue);
      expect(field?.docDefault, `${id} is not pinned to the doc default`).toBe(
        documentedValue,
      );
    }
    expect(byId.get("tone")?.default).toBe(TONE_DEFAULT);
  });

  it("gives the scratch lever no control and no printed trace", () => {
    const report = radioConfig.fields.find((field) => field.id === "report");
    expect(report?.prop).toBeNull();
    expect(report?.when?.({} as PlaygroundState)).toBe(false);
    expect(snippet({ report: "Annual" })).toBe(snippet());
  });

  it("names Radio and RadioGroup, and nothing else", () => {
    const code = snippet(HEAVY);
    expect(code).toContain(
      'import { Radio, RadioGroup } from "@cjlapao/ui-kit";',
    );
    expect(code.match(/<[A-Z][A-Za-z]*/g)).toEqual(["<RadioGroup", "<Radio"]);
  });

  it("wraps the tag rather than printing a wall of attributes", () => {
    const code = snippet(HEAVY);
    expect(code).toMatch(/\n\s+variant="elevated"/);
    expect(code).toMatch(/\n\s+onValueChange=\{setPlan\}/);
    expect(code).not.toMatch(/ {10,}\w+=/);
  });
});
