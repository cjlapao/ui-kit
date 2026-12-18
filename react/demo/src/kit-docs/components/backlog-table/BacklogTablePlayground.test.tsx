import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ts from "typescript";
import { createEmitter } from "../../shared/playground/emit";
import { BacklogTablePlayground, backlogCode, backlogPlaygroundConfig } from "./BacklogTablePlayground";
import { initialItems } from "./fixture";
import { backlogItemMenuProps } from "./backlogItemMenuPlayground";
import { backlogFilterBarProps } from "./backlogFilterBarPlayground";

describe("BacklogTable playground", () => {
  it("renders the shared controls and resets a move in the live preview", () => {
    render(<BacklogTablePlayground />);
    expect(screen.getByText("Customer onboarding")).toBeTruthy();
    const handle = screen.getByRole("button", { name: "Move Customer onboarding" });
    fireEvent.keyDown(handle, { key: " " });
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    fireEvent.keyDown(handle, { key: " " });
    const labels = () => Array.from(document.querySelectorAll("[data-backlog-row]")).map(node => node.getAttribute("data-backlog-row"));
    expect(labels()[0]).toBe("102");
    fireEvent.click(screen.getByRole("button", { name: /reset/i }));
    expect(labels()[0]).toBe("101");
  });
  it("uses hidden counts by default and emits changed filter bar settings", () => {
    expect(backlogFilterBarProps({})).toEqual({});
    const state = { title: "Backlog", subtitle: "Team", itemsJson: JSON.stringify(initialItems), fb_showResultCount: true, fb_showMenuCounts: true, fb_variant: "glass", fb_search_placeholder: "Find work", fb_search_debounceMs: 300 };
    expect(backlogFilterBarProps(state)).toEqual({ showResultCount: true, showMenuCounts: true, variant: "glass", searchProps: { placeholder: "Find work", debounceMs: 300 } });
    const code = backlogCode({ state, data: {}, h: createEmitter(backlogPlaygroundConfig, state) });
    expect(code).toContain("showResultCount: true");
    expect(code).toContain('placeholder: "Find work"');
    expect(ts.transpileModule(code, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true, fileName: "demo.tsx" }).diagnostics).toEqual([]);
  });
  it("provides menu settings and emits changed overrides", () => {
    expect(backlogItemMenuProps({})).toEqual({});
    expect(backlogItemMenuProps({ menu_size: "lg", menu_padding: "sm", menu_itemPadding: "md" })).toEqual({ size: "lg", padding: "sm", itemPadding: "md" });
  });
  it("prints a compilable snippet with the current items and settings", () => {
    const state = { title: "Sprint", subtitle: "Team", expanded: false, editable: false, customSchema: false, showTitle: false, fullHeight: true, showItemIds: true, showItemType: true, showItemMenu: true, menu_size: "lg", showTypeIcons: false, showItemPopovers: true, popoverDelay: 500, variant: "glass", density: "minimal", itemsJson: JSON.stringify([initialItems[1]]) };
    const code = backlogCode({ state, data: {}, h: createEmitter(backlogPlaygroundConfig, state) });
    expect(code).toContain('title="Sprint"');
    expect(code).toContain("Platform reliability");
    expect(code).not.toContain("onItemsChange={setItems}");
    expect(code).toContain("showTitle={false}");
    expect(code).toContain('variant="glass"');
    expect(code).toContain('density="minimal"');
    expect(code).toContain("showItemIds");
    expect(code).toContain("showItemType");
    expect(code).toContain("showItemMenu");
    expect(code).toContain("getItemMenu=");
    expect(code).toContain('size: "lg"');
    expect(code).toContain("fullHeight");
    expect(code).toContain('className="h-96"');
    expect(code).toContain("showTypeIcons={false}");
    expect(code).toContain("popoverDelay={500}");
    const result = ts.transpileModule(code, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true, fileName: "demo.tsx" });
    expect(result.diagnostics).toEqual([]);
  });
});
