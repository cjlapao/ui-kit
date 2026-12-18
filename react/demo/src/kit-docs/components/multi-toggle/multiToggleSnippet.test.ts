import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  MULTI_TOGGLE_FIELDS,
  multiToggleCode,
  multiToggleConfig,
} from "./multiTogglePlayground";
import { multiToggleCaption } from "./multiToggleFixture";
import hiddenDisabledCode from "./examples/HiddenDisabled.tsx?raw";
import longLabelsCode from "./examples/LongLabels.tsx?raw";
import separatorsCode from "./examples/Separators.tsx?raw";
import sizesCode from "./examples/Sizes.tsx?raw";
import tonesCode from "./examples/Tones.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels.
 * A segmented control documents badly in four specific ways, and all four are
 * checked here:
 *
 *   • at rest the tag is the smallest honest call — an options list, the selection
 *     and the listener that makes it movable — because every surface prop already
 *     sits where the reader is looking;
 *   • the five controls that decide *who is in the row* are shape controls, not
 *     attributes: the options they describe are printed as the array the caller
 *     would write, and the controls themselves never leave an attribute behind;
 *   • a control whose label names a prop moves that attribute and only it, and the
 *     numbers the component would rather not be given stay unprinted at zero;
 *   • nothing the kit already decided — the deprecated aliases, the segment
 *     attributes the component owns — appears in the printed page at all.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of multiToggleConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(multiToggleConfig, state);
  return multiToggleCode({ state, data: {}, h });
};

/** The end of the `<MultiToggle …>` tag, quotes and braces respected. */
const openEnd = (text: string): number => {
  const start = text.indexOf("<MultiToggle");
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
  return text.slice(text.indexOf("<MultiToggle"), openEnd(text));
};

/** Attributes the toggles can print without a value. */
const TOGGLES = MULTI_TOGGLE_FIELDS.filter(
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
const AT_REST = ["aria-label", "onChange", "options", "value"];

/** Source citations belong in tables and prose, never in generated code. */
const CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;

const EXAMPLES: Array<[string, string]> = [
  ["HiddenDisabled.tsx", hiddenDisabledCode],
  ["LongLabels.tsx", longLabelsCode],
  ["Separators.tsx", separatorsCode],
  ["Sizes.tsx", sizesCode],
  ["Tones.tsx", tonesCode],
  ["Variants.tsx", variantsCode],
];

describe("Multi Toggle snippet — the smallest honest call", () => {
  it("prints an options list, a selection and the listener that makes it movable", () => {
    expect(attributesOf(element())).toEqual(AT_REST);
    expect(element()).toContain("options={[");
    expect(element()).toContain('{ value: "day", label: "Day" }');
  });

  it("keeps the selection in the page, because value and onChange are required", () => {
    const text = snippet();
    expect(text).toContain('const [value, setValue] = useState("month");');
    expect(element()).toContain("value={value}");
    expect(element()).toContain("onChange={setValue}");
  });

  it("names the row once, on the group", () => {
    expect(element()).toContain('aria-label="View period"');
  });

  it("follows the value control without printing the value it was handed", () => {
    expect(snippet({ value: "year" })).toContain(
      'const [value, setValue] = useState("year");',
    );
    expect(element({ value: "year" })).toContain("value={value}");
    expect(element({ value: "year" })).not.toContain('value="year"');
  });
});

describe("Multi Toggle snippet — the row is a list, not an attribute", () => {
  it("leaves the seven row controls out of the tag entirely", () => {
    const shapes = MULTI_TOGGLE_FIELDS.filter((field) => field.prop === null);
    expect(shapes.map((field) => field.id).sort()).toEqual([
      "disableMonth",
      "hideQuarter",
      "optionToneDots",
      "optionTones",
      "permissionValue",
      "shape",
      "value",
    ]);
    // …and none of them can print, whichever way they are set.
    expect(attributesOf(element({ hideQuarter: true }))).toEqual(AT_REST);
    expect(attributesOf(element({ disableMonth: true }))).toEqual(AT_REST);
    expect(attributesOf(element({ shape: "icons" }))).toEqual(AT_REST);
    expect(attributesOf(element({ optionTones: '{"day":"red"}' }))).toEqual(AT_REST);
    expect(
      attributesOf(element({ optionTones: '{"day":"red"}', optionToneDots: '{"day":true}' })),
    ).toEqual(AT_REST);
    expect(
      attributesOf(element({ shape: "permission", permissionValue: "deny" })),
    ).toEqual(AT_REST);
  });

  it("writes a picked tone into the option it belongs to, not onto the group", () => {
    const text = element({ optionTones: '{"day":"red","week":"teal"}' });
    expect(text).toContain('{ value: "day", label: "Day", tone: "red" }');
    expect(text).toContain('{ value: "week", label: "Week", tone: "teal" }');
    // Untouched segments print without a tone, and the group never grows a
    // `tone=` attribute from a per-segment decision.
    expect(text).toContain('{ value: "month", label: "Month" }');
    expect(text).not.toMatch(/\stone=/);
    // Handing every hue back clears the array of tones entirely.
    expect(element({ optionTones: "" })).not.toMatch(/\btone:/);
  });

  it("prints the dot switch inside the toned option, never bare", () => {
    const suppressed = element({
      optionTones: '{"day":"red"}',
      optionToneDots: '{"day":true}',
    });
    expect(suppressed).toContain(
      '{ value: "day", label: "Day", tone: "red", showToneDot: false }',
    );
    // Dot on is the component's default, so it prints nothing; and a
    // suppression on an untoned segment is noise an option cannot carry,
    // so it stays unprinted too.
    const shown = element({ optionTones: '{"day":"red"}' });
    expect(shown).toContain('{ value: "day", label: "Day", tone: "red" }');
    expect(shown).not.toContain("showToneDot");
    expect(element({ optionToneDots: '{"week":true}' })).not.toContain(
      "showToneDot",
    );
  });

  it("keeps the free picker off the permission row, whose tones are its meaning", () => {
    const picker = MULTI_TOGGLE_FIELDS.find(
      (field) => field.id === "optionTones",
    ) as PlaygroundField;
    // The control is hidden on the row whose tones are fixed, and a hidden
    // control cannot emit: stale day-row hues never leak into its options.
    expect(picker.when).toBeTypeOf("function");
    const visible = (state: PlaygroundState): string[] =>
      MULTI_TOGGLE_FIELDS.filter((field) => !field.when || field.when(state)).map(
        (field) => field.id,
      );
    expect(visible({ shape: "plain" })).toContain("optionTones");
    expect(visible({ shape: "permission" })).not.toContain("optionTones");
    // The dot map never renders a control of its own — its switch lives
    // inside the row it belongs to — but it stays a declared field.
    expect(visible({ shape: "plain" })).not.toContain("optionToneDots");
    expect(visible({ shape: "permission" })).not.toContain("optionToneDots");
    // Stale day-row hues can never leak into the permission row: with the
    // picker hidden, its printed array is byte-identical to the untouched one
    // — green, red and amber belong to the fixture, not to the caller.
    expect(element({ shape: "permission", optionTones: '{"day":"red"}' })).toEqual(
      element({ shape: "permission" }),
    );
  });

  it("writes the hidden option into the array rather than onto the group", () => {
    const text = element({ hideQuarter: true });
    expect(text).toContain('{ value: "quarter", label: "Quarter", hidden: true }');
    expect(text).not.toMatch(/\shidden=/);
  });

  it("dims one option inside the array, not with a group attribute", () => {
    const text = element({ disableMonth: true });
    expect(text).toContain('{ value: "month", label: "Month", disabled: true }');
    // The group's own `disabled` stays unprinted: nobody locked the row.
    expect(text).not.toMatch(/\sdisabled(?=[\s>/])/);
  });

  it("draws the hairline as a separator entry between the two groups", () => {
    const text = element({ shape: "split" });
    expect(text).toContain('{ type: "separator" }');
    expect(text.indexOf('{ type: "separator" }')).toBeGreaterThan(
      text.indexOf('{ value: "month"'),
    );
    expect(text.indexOf('{ type: "separator" }')).toBeLessThan(
      text.indexOf('{ value: "quarter"'),
    );
  });

  it("puts a registry glyph on every segment when the row is asked to", () => {
    const text = element({ shape: "icons" });
    expect(text).toContain('{ value: "day", label: "Day", icon: "Calendar" }');
    expect(text.match(/icon: "/g)).toHaveLength(5);
  });

  it("keeps the long labels honest, and says what the narrow parent is for", () => {
    const text = snippet({ shape: "long" });
    expect(text).toContain('label: "The month we are standing in"');
    expect(text).toContain("// A narrow parent is what the truncation is for");
    expect(snippet({ shape: "plain" })).not.toContain("// A narrow parent");
  });
});

describe("Multi Toggle snippet — the permission row and its tones", () => {
  it("prints three answers, each permanently queued by its tone", () => {
    const text = element({ shape: "permission" });
    expect(text).toContain(
      '{ value: "allow", label: "Allow", icon: "Check", tone: "green" }',
    );
    expect(text).toContain(
      '{ value: "deny", label: "Deny", icon: "Blocked", tone: "red" }',
    );
    expect(text).toContain(
      '{ value: "ask", label: "Ask", icon: "Help", tone: "amber" }',
    );
    // No separators, no hidden entries, no day vocabulary in sight.
    expect(text).not.toContain("separator");
    expect(text).not.toContain('"quarter"');
  });

  it("starts on Ask and moves with the permission control, not the day one", () => {
    expect(snippet({ shape: "permission" })).toContain(
      'const [value, setValue] = useState("ask");',
    );
    expect(
      snippet({ shape: "permission", permissionValue: "deny" }),
    ).toContain('const [value, setValue] = useState("deny");');
    // The day-row `value` control has no say over the permission row…
    expect(
      snippet({ shape: "permission", value: "quarter" }),
    ).toContain('const [value, setValue] = useState("ask");');
  });

  it("puts each vocabulary behind its own shape gate", () => {
    const visible = (state: PlaygroundState): string[] =>
      MULTI_TOGGLE_FIELDS.filter((field) => !field.when || field.when(state)).map(
        (field) => field.id,
      );
    // Under the permission row the day-row controls are gone, and its own
    // control appears — a control that cannot be seen cannot be set, which is
    // how the printed `value` can never name a segment the row lacks.
    expect(visible({ shape: "permission" })).toContain("permissionValue");
    expect(visible({ shape: "permission" })).not.toContain("value");
    expect(visible({ shape: "permission" })).not.toContain("hideQuarter");
    expect(visible({ shape: "permission" })).not.toContain("disableMonth");
    // And the reverse: the permission control is invisible on every day row.
    expect(visible({ shape: "plain" })).toContain("value");
    expect(visible({ shape: "plain" })).not.toContain("permissionValue");
  });

  it("says what the queue means, and only on the row that has one", () => {
    const caption = multiToggleCaption(
      Object.assign(seeds(), { shape: "permission" }) as PlaygroundState,
    );
    expect(caption).toContain("“Allow” queues green");
    expect(caption).toContain("“Deny” queues red");
    expect(caption).toContain("“Ask” queues amber");
    // The default selection spends its tone on the active state…
    expect(caption).toContain("“Ask” is checked the pill, its label and the focus ring all wear amber");
    // …while a day row talks about none of this.
    expect(multiToggleCaption(seeds())).not.toContain("queues");
  });
});

describe("Multi Toggle snippet — a day row's own queued tones", () => {
  it("says what the picker queued and what the selection spends", () => {
    const caption = multiToggleCaption(
      Object.assign(seeds(), {
        optionTones: '{"day":"red","week":"teal"}',
        value: "day",
      }) as PlaygroundState,
    );
    expect(caption).toContain("segments queue meaning of their own");
    expect(caption).toContain("“Day” queues red");
    expect(caption).toContain("“Week” queues teal");
    expect(caption).toContain(
      "“Day” is checked the pill, its label and the focus ring all wear red",
    );
    // An untoned day row — the shape the page opens with — says none of this,
    // beyond the permission row's own fixed queue.
    expect(multiToggleCaption(seeds())).not.toContain("queues");
  });

  it("claims nothing about the pill when the toned segment is not the checked one", () => {
    const caption = multiToggleCaption(
      Object.assign(seeds(), { optionTones: '{"day":"red"}' }) as PlaygroundState,
    );
    expect(caption).toContain("“Day” queues red");
    // Month is checked and untoned: the stage reads the pill's hue off the
    // DOM; the caption may only state what the state itself proves.
    expect(caption).not.toContain("is checked the pill");
  });

  it("says when a queued tone keeps its dot hidden — and still spends the hue", () => {
    const caption = multiToggleCaption(
      Object.assign(seeds(), {
        optionTones: '{"day":"red"}',
        optionToneDots: '{"day":true}',
        value: "day",
      }) as PlaygroundState,
    );
    expect(caption).toContain("“Day” queues red with its dot hidden");
    // The switch owns the dot only: the spend clause is the tone's as ever.
    expect(caption).toContain(
      "“Day” is checked the pill, its label and the focus ring all wear red",
    );
  });
});

describe("Multi Toggle snippet — one control, one attribute", () => {
  it("takes the track's surface away with one word", () => {
    expect(element({ background: false })).toContain("background={false}");
    expect(attributesOf(element({ background: true }))).toEqual(AT_REST);
  });

  it("prints the surface, the indicator and the corner only when they leave the default", () => {
    expect(element({ variant: "glass" })).toContain('variant="glass"');
    expect(element({ indicator: "tonal" })).toContain('indicator="tonal"');
    expect(element({ rounded: "full" })).toContain('rounded="full"');
    expect(element()).not.toMatch(/\s(variant|indicator|rounded)=/);
  });

  it("keeps a number at zero out of the tag, so the size's own value stands", () => {
    for (const prop of ["gap", "separatorPadding", "optionMaxWidth", "springDuration"]) {
      expect(element()).not.toMatch(new RegExp(`\\s${prop}=`));
    }
    const text = element({ gap: 6, optionMaxWidth: 140 });
    expect(text).toContain("gap={6}");
    expect(text).toContain("optionMaxWidth={140}");
    expect(text).not.toMatch(/\sseparatorPadding=/);
  });

  it("hands the hairline's padding to the only control that can ask for it", () => {
    const padding = MULTI_TOGGLE_FIELDS.find(
      (field) => field.id === "separatorPadding",
    ) as PlaygroundField;
    // The control is hidden with no hairline in the row, and a hidden control
    // cannot emit: the stage must not pass what the tag does not print either.
    expect(padding.when).toBeTypeOf("function");
    expect(element({ shape: "plain", separatorPadding: 16 })).not.toMatch(
      /\sseparatorPadding=/,
    );
    expect(element({ shape: "split", separatorPadding: 16 })).toContain(
      "separatorPadding={16}",
    );
  });

  it("keeps the two hues out of the tag until the reader picks one", () => {
    expect(element()).not.toMatch(/\s(tone|accentTone)=/);
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');
    expect(element({ accentTone: "blue" })).toContain('accentTone="blue"');
    // Picking the default tone back is the same as not naming one.
    expect(element({ tone: "blue" })).not.toMatch(/\stone=/);
  });

  it("prints the label's own toggles and nothing else", () => {
    expect(element({ showOnlyActiveLabel: true })).toMatch(/\sshowOnlyActiveLabel[\s>/]/);
    expect(element({ fullWidth: true })).toMatch(/\sfullWidth[\s>/]/);
    expect(element({ adaptiveWidth: true })).toMatch(/\sadaptiveWidth[\s>/]/);
    expect(element({ disabled: true })).toMatch(/\sdisabled[\s>/]/);
    expect(element({ truncateOverflow: false })).toContain("truncateOverflow={false}");
    expect(attributesOf(element({ truncateOverflow: true }))).toEqual(AT_REST);
  });

  it("leaves what the kit owns out of the printed page", () => {
    const text = element({
      variant: "tonal",
      tone: "emerald",
      accentTone: "amber",
      gap: 8,
      activeWidthStrategy: "max",
    });
    // The deprecated aliases, the segment attributes the component holds, and the
    // option shape's `type` all stay unprinted.
    for (const forbidden of ["color=", "accentColor=", "tabIndex=", "aria-checked="]) {
      expect(text).not.toContain(forbidden);
    }
    expect(text).not.toMatch(/\stype=/);
  });
});

describe("Multi Toggle snippet — nothing the reader has to decode", () => {
  it("keeps source citations out of every control label and group title", () => {
    for (const field of MULTI_TOGGLE_FIELDS) {
      expect(hasCitation(field.label), field.label).toBe(false);
    }
    for (const group of multiToggleConfig.groups) {
      expect(hasCitation(group.title), group.title).toBe(false);
    }
  });

  it("keeps them out of the caption, the generated page and every example", () => {
    expect(CITATION.test(multiToggleCaption(seeds()))).toBe(false);
    expect(CITATION.test(snippet())).toBe(false);
    for (const [name, code] of EXAMPLES) {
      expect(CITATION.test(code), name).toBe(false);
    }
  });
});
