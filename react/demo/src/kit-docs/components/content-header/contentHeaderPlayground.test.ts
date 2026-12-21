import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { contentHeaderCode, contentHeaderConfig } from "./ContentHeaderPlayground";

function snippet(changes: Partial<PlaygroundState> = {}) {
  const state: PlaygroundState = {};
  for (const field of contentHeaderConfig.fields) state[field.id] = field.default as PlaygroundValue;
  Object.assign(state, changes);
  return contentHeaderCode({ state, data: {}, h: createEmitter(contentHeaderConfig, state) });
}

describe("ContentHeader playground", () => {
  it("prints the default content and action without an explicit size", () => {
    const code = snippet();
    expect(code).toContain('title="Models"');
    expect(code).toContain('eyebrow="Agents & access"');
    expect(code).toContain('label="Add model"');
    expect(code).not.toContain('size=');
    expect(code).not.toContain('width=');
  });
  it("prints adjusted props, help settings and the selected action set", () => {
    const code = snippet({ size: "sm", format: "mobile", headingLevel: "2", reserveMargin: 25, actions: "three", helpProps: '{"placement":"bottom"}', ariaLabel: "Models section" });
    expect(code).toContain('size="sm"');
    expect(code).toContain('format="mobile"');
    expect(code).toContain('headingLevel={2}');
    expect(code).toContain('reserveMargin={25}');
    expect(code).toContain('helpProps={{"placement":"bottom"}}');
    expect(code).toContain('label="Edit model"');
    expect(code).toContain('aria-label="Models section"');
  });
  it("omits absent optional content and action imports", () => {
    const code = snippet({ eyebrow: "", description: "", help: "", actions: "none" });
    expect(code).not.toContain('eyebrow=');
    expect(code).not.toContain('description=');
    expect(code).not.toContain('help=');
    expect(code).not.toContain('ExpandableButton');
  });
});
