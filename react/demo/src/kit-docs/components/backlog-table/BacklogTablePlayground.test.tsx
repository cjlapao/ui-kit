import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ts from "typescript";
import { createEmitter } from "../../shared/playground/emit";
import { BacklogTablePlayground, backlogCode, backlogPlaygroundConfig } from "./BacklogTablePlayground";
import { initialItems } from "./fixture";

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
  it("prints a compilable snippet with the current items and settings", () => {
    const state = { title: "Sprint", subtitle: "Team", expanded: false, editable: false, customSchema: false, showTitle: false, showTypeIcons: false, showItemPopovers: true, popoverDelay: 500, variant: "glass", density: "minimal", itemsJson: JSON.stringify([initialItems[1]]) };
    const code = backlogCode({ state, data: {}, h: createEmitter(backlogPlaygroundConfig, state) });
    expect(code).toContain('title="Sprint"');
    expect(code).toContain("Platform reliability");
    expect(code).not.toContain("onItemsChange={setItems}");
    expect(code).toContain("showTitle={false}");
    expect(code).toContain('variant="glass"');
    expect(code).toContain('density="minimal"');
    expect(code).toContain("showTypeIcons={false}");
    expect(code).toContain("popoverDelay={500}");
    const result = ts.transpileModule(code, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX }, reportDiagnostics: true, fileName: "demo.tsx" });
    expect(result.diagnostics).toEqual([]);
  });
});
