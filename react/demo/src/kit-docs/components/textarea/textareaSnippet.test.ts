import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { textareaCode, textareaConfig } from "./textareaPlayground";
import { DEFAULT_TEXT, FIELD_LABEL, HELP, LIMIT, PLACEHOLDER } from "./textareaFixture";
import { TEXTAREA_PROPS } from "./TextareaPage";
import uncontrolledCountCode from "./examples/UncontrolledCount.tsx?raw";

/**
 * The Code view is this page's promise, so these tests read text rather than
 * pixels: the snippet has to be the field on screen, and every attribute in it
 * has to be a row of the API table. Four rules are checked rather than assumed:
 *
 *   • the counter only moves when the page holds the text, so the snippet
 *     prints the whole wiring — `value` + `onChange` — or one `defaultValue`,
 *     never a field that looks controlled and is not;
 *   • a limit is a number: `maxLength={200}`, and nothing at all when the page
 *     asked for no limit;
 *   • the Panel around the field is the page's own box, so its props are never
 *     written onto the field's tag;
 *   • an attribute appears only where the reader moved off the documented
 *     default, and a lever hidden by `when` prints nothing even when set.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of textareaConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(textareaConfig, state);
  return textareaCode({ state, data: {}, h });
};

/** The `<Textarea …>` tag alone, so the panel cannot read as its own. */
const TAG = /<Textarea[\s>]/;

const openingTag = (code: string): string => {
  const match = TAG.exec(code);
  if (!match) throw new Error("the snippet prints no <Textarea tag");
  const start = match.index;
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<Textarea".length; index < rest.length; index += 1) {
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

/** Every prop name the API table documents, including the combined rows. */
const documented = (): Set<string> => {
  const names = new Set<string>();
  for (const row of TEXTAREA_PROPS) {
    if (row.name.startsWith("…")) continue;
    for (const part of row.name.split("/")) names.add(part.trim());
  }
  return names;
};

const EVERY_STATE: Partial<PlaygroundState>[] = [
  { text: "Something the reader wrote" },
  { holds: "field" },
  { limit: "none" },
  { limit: "80" },
  { showCount: false },
  { label: "" },
  { helpText: "" },
  { placeholder: PLACEHOLDER },
  { variant: "flat" },
  { variant: "underline" },
  { variant: "ghost" },
  { variant: "glass" },
  { variant: "gradient" },
  { size: "xl" },
  { tone: "emerald" },
  { fillTone: "rose" },
  { resize: "none" },
  { validationStatus: "error" },
  { validationStatus: "success" },
  { glowIntensity: "strong" },
  { gradientFrom: "#059669" },
  { gradientTo: "#d946ef" },
  { disabled: true },
  { readOnly: true },
  { onSend: true },
  { fullWidth: false },
  { panel: "outlined" },
  { panel: "glass", specularMode: "halo", glassOpacity: "light", vibrancy: "high" },
  { variant: "gradient", glowIntensity: "strong", gradientFrom: "#059669" },
  { autoGrow: true },
  { autoGrow: true, minRows: 4 },
  { autoGrow: true, maxRows: 3 },
  { autoGrow: true, maxRows: 0 },
  { autoGrow: true, minRows: 10, maxRows: 20 },
];

describe("Textarea snippet — the tag the stage renders", () => {
  it("prints the default field the stage shows", () => {
    const code = snippet();
    expect(code).toContain(`label=${JSON.stringify(FIELD_LABEL)}`);
    expect(code).toContain(`helpText=${JSON.stringify(HELP.none)}`);
    expect(code).toContain(`maxLength={${LIMIT}}`);
    expect(code).toContain("showCount");
    expect(code).toContain("fullWidth");
    expect(code).toContain("<Textarea");
  });

  it("prints the whole wiring when the page holds the text", () => {
    const code = snippet();
    expect(code).toContain("value={text}");
    expect(code).toContain("onChange={(event) => setText(event.target.value)}");
    expect(code).toContain(`const [text, setText] = useState(${JSON.stringify(DEFAULT_TEXT)});`);
    expect(code).toContain('import { useState } from "react";');
    expect(code).not.toContain("defaultValue");
  });

  it("prints one defaultValue when the field holds its own text", () => {
    const code = snippet({ holds: "field" });
    expect(code).toContain("defaultValue={INITIAL_TEXT}");
    expect(code).toContain(`const INITIAL_TEXT = ${JSON.stringify(DEFAULT_TEXT)};`);
    expect(code).not.toContain("value={");
    expect(code).not.toContain("onChange");
    expect(code).not.toContain("useState");
    expect(code).not.toContain('from "react"');
  });

  it("seeds the field and the page from one literal, never two", () => {
    const code = snippet({ holds: "field", text: "The same opening line." });
    const seed = `const INITIAL_TEXT = "The same opening line.";`;
    expect(code.split("\n").filter((line) => line === seed)).toHaveLength(1);
    expect(code.match(/INITIAL_TEXT/g)).toHaveLength(2);
  });

  it("carries the seed the reader typed into both sides of the wiring", () => {
    const code = snippet({ text: "Something the reader wrote" });
    expect(code).toContain('const [text, setText] = useState("Something the reader wrote");');
  });

  it("writes the limit as a number, and not at all when there is none", () => {
    expect(snippet({ limit: "80" })).toContain("maxLength={80}");
    expect(snippet({ limit: "80" })).not.toContain('maxLength="80"');
    const none = snippet({ limit: "none" });
    expect(none).not.toContain("maxLength");
    // The counter still prints — it is the kit that hides it when there is no
    // limit to measure, and the snippet says what the page asked for.
    expect(none).toMatch(/^\s+showCount$/m);
  });

  it("says showCount is on, because the kit leaves it off", () => {
    expect(snippet()).toMatch(/^\s+showCount$/m);
    expect(snippet({ showCount: false })).toMatch(/^\s+showCount=\{false\}$/m);
  });

  it("drops a word the page erased instead of printing an empty one", () => {
    expect(snippet({ label: "" })).not.toContain("label=");
    expect(snippet({ helpText: "" })).not.toContain("helpText=");
    expect(snippet({ placeholder: "" })).not.toContain("placeholder=");
    expect(snippet({ placeholder: PLACEHOLDER })).toContain(
      `placeholder=${JSON.stringify(PLACEHOLDER)}`,
    );
  });

  it("names the surface only where the reader moved it", () => {
    const code = snippet();
    expect(code).not.toContain("variant=");
    expect(code).not.toContain("size=");
    expect(code).not.toContain("resize=");
    expect(code).not.toContain("validationStatus=");
    expect(snippet({ variant: "glass" })).toContain('variant="glass"');
    expect(snippet({ size: "xl" })).toContain('size="xl"');
    expect(snippet({ resize: "none" })).toContain('resize="none"');
    expect(snippet({ validationStatus: "error" })).toContain('validationStatus="error"');
  });

  it("keeps a hidden lever out of the snippet even when it holds a value", () => {
    const hidden = snippet({ glowIntensity: "strong", gradientFrom: "#059669" });
    expect(hidden).not.toContain("glowIntensity");
    expect(hidden).not.toContain("gradientFrom");
    const shown = snippet({ variant: "gradient", glowIntensity: "strong", gradientFrom: "#059669" });
    expect(shown).toContain('glowIntensity="strong"');
    expect(shown).toContain('gradientFrom="#059669"');
  });

  it("hands a hue to the tag, and leaves it out when the reader chose Auto", () => {
    expect(snippet({ tone: "emerald" })).toContain('tone="emerald"');
    expect(snippet({ fillTone: "rose" })).toContain('fillTone="rose"');
    expect(snippet({ tone: "" })).not.toContain("tone=");
    expect(snippet({ fillTone: "" })).not.toContain("fillTone=");
  });

  it("prints the states the kit reads as bare flags", () => {
    expect(snippet({ fullWidth: false })).toMatch(/^\s+fullWidth=\{false\}$/m);
    const code = snippet({ disabled: true, readOnly: true });
    expect(code).toMatch(/^\s+disabled$/m);
    expect(code).toMatch(/^\s+readOnly$/m);
    expect(code).not.toContain("disabled={true}");
  });

  it("prints the send the page wrote, with the function to back it", () => {
    // A callback prop has no literal, so the toggle prints the page's own
    // one-liner — and `textareaCode` must declare the identifier it leans on.
    const armed = snippet({ onSend: true });
    expect(openingTag(armed)).toContain("onSend={(text) => send(text)}");
    expect(armed).toMatch(/^\s*const send = \(text: string\) =>/m);
    // Disarmed again: no trace of a callback the page does not have.
    expect(openingTag(snippet())).not.toContain("onSend");
    // Uncontrolled fields hear the send too — clearing is the page's problem
    // either way, and the snippet says so with a one-line ear, not a lie.
    const uncontrolled = snippet({ holds: "field", onSend: true });
    expect(openingTag(uncontrolled)).toContain("onSend={(text) => send(text)}");
    expect(uncontrolled).toMatch(/^\s*const send = \(text: string\) =>/m);
  });

  it("keeps the page's own box off the field's tag", () => {
    const plain = snippet();
    expect(plain).not.toContain("<Panel");
    const boxed = snippet({ panel: "outlined" });
    expect(boxed).toContain("<Panel");
    expect(boxed).toContain("</Panel>");
    expect(boxed).toContain('variant="outlined"');
    expect(openingTag(boxed)).not.toContain("specularMode");
    expect(boxed).toContain('import { Panel, Textarea } from "@cjlapao/ui-kit";');
  });

  it("says what the glass box is made of, on the box", () => {
    const glass = snippet({ panel: "glass", specularMode: "halo", glassOpacity: "light" });
    expect(glass).toContain('variant="liquid-glass"');
    expect(glass).toContain('specularMode="halo"');
    expect(glass).toContain('glassOpacity="light"');
    expect(openingTag(glass)).not.toContain("glassOpacity");
  });

  it("prints a self-closed tag with no children to invent", () => {
    expect(openingTag(snippet()).trim().endsWith("/>")).toBe(true);
    expect(openingTag(snippet({ panel: "outlined" })).trim().endsWith("/>")).toBe(true);
  });

  it("prints the growth trio as the component reads it", () => {
    // A bare `autoGrow` — the prop is a flag, not `autoGrow={true}` — and no
    // steppers while both sit on their documented numbers.
    const grown = snippet({ autoGrow: true });
    expect(grown).toMatch(/^\s+autoGrow$/m);
    expect(grown).not.toContain("autoGrow={true}");
    expect(grown).not.toContain("minRows");
    expect(grown).not.toContain("maxRows");
    expect(snippet({ autoGrow: true, minRows: 4 })).toContain("minRows={4}");
    expect(snippet({ autoGrow: true, maxRows: 3 })).toContain("maxRows={3}");
    // A stepper that returns to its documented default prints nothing again —
    // the component holds the same numbers, so the tag would lie by noise.
    const quiet = snippet({ autoGrow: true, minRows: 1, maxRows: 8 });
    expect(quiet).not.toContain("minRows");
    expect(quiet).not.toContain("maxRows");
  });

  it("prints the uncapped ceiling literally, because it is the interesting case", () => {
    expect(snippet({ autoGrow: true, maxRows: 0 })).toContain("maxRows={0}");
  });

  it("keeps the height levers off the tag while the field wears the size floor", () => {
    // Hidden by `when`, set or not — the same rule that keeps the glow stops
    // off a field that wears no halo.
    const still = snippet({ minRows: 4, maxRows: 2 });
    expect(still).not.toContain("autoGrow");
    expect(still).not.toContain("minRows");
    expect(still).not.toContain("maxRows");
  });
});

describe("Textarea snippet — nothing that is not in the API table", () => {
  it("prints only documented props on the field", () => {
    const names = documented();
    for (const change of EVERY_STATE) {
      const code = snippet(change);
      for (const name of attributes(code)) {
        expect(names.has(name), `${name} from ${JSON.stringify(change)}`).toBe(true);
      }
    }
  });

  it("never smuggles a panel prop onto the field, in any state", () => {
    for (const change of EVERY_STATE) {
      const code = snippet(change);
      for (const name of attributes(code)) {
        expect(["specularMode", "vibrancy", "glassOpacity", "corner", "padding"], name).not.toContain(
          name,
        );
      }
    }
  });

  it("keeps line numbers out of the snippet", () => {
    for (const change of EVERY_STATE) {
      expect(hasCitation(snippet(change)), JSON.stringify(change)).toBe(false);
    }
  });

  it("keeps them out of the worked example that shows the frozen counter", () => {
    expect(hasCitation(uncontrolledCountCode)).toBe(false);
    // The example is honest about both halves of the trap.
    expect(uncontrolledCountCode).toContain("value={text}");
    expect(uncontrolledCountCode).toContain("defaultValue={SEED}");
    expect(uncontrolledCountCode).toContain("showCount");
  });
});
