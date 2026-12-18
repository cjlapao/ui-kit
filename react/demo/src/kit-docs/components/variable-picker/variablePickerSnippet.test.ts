import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { variablePickerCode, variablePickerConfig } from "./variablePickerPlayground";

const snippet = (changes: Partial<PlaygroundState> = {}) => {
  const state: PlaygroundState = {};
  for (const field of variablePickerConfig.fields) if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  Object.assign(state, changes);
  return variablePickerCode({ state, data: {}, h: createEmitter(variablePickerConfig, state) });
};

describe("VariablePicker playground code", () => {
  it("prints the current controlled field API", () => {
    const code = snippet();
    expect(code).toContain("value={value}");
    expect(code).toContain("onChange={setValue}");
    expect(code).not.toMatch(/\bonSelect=|\bonClose=|\binitialSearch=/);
  });
  it("prints field and dropdown styles independently", () => {
    const code = snippet({ variant: "glass", corner: "rounded-xl", panelVariant: "outlined", panelCorner: "rounded-lg" });
    for (const attr of ['variant="glass"', 'corner="rounded-xl"', 'panelVariant="outlined"', 'panelCorner="rounded-lg"']) expect(code).toContain(attr);
  });
  it("includes a resolver only when selected", () => {
    expect(snippet()).toContain("resolve={resolveVariable}");
    expect(snippet({ resolve: false })).not.toContain("resolveVariable");
  });
  it("prints separate input fill and row hover tones", () => {
    const code = snippet({ inputFillTone: "rose", optionHoverTone: "selected" });
    expect(code).toContain('inputFillTone="rose"');
    expect(code).toContain('optionHoverTone="selected"');
  });
  it("names the rung only once the card leaves the desktop position it docks to by default", () => {
    expect(snippet()).not.toMatch(/\sformat=/);
    expect(snippet({ format: "tablet" })).toContain('format="tablet"');
    expect(snippet({ format: "mobile" })).toContain('format="mobile"');
  });
});
