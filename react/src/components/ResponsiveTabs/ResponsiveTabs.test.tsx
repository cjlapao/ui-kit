import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { ResponsiveTabs, type ResponsiveTabItem } from "./ResponsiveTabs";
import Tabs from "../Tabs";

let width = 260;
let callbacks: Array<() => void> = [];
const notifyResize = () => callbacks.forEach(callback => callback());
const items: ResponsiveTabItem[] = [
  { id: "step", label: "Step" }, { id: "files", label: "Files" },
  { id: "changes", label: "Changes", badge: 1 }, { id: "documents", label: "Documents" },
  { id: "tasks", label: "Tasks" }, { id: "agents", label: "Agents" },
];
function Fixture() {
  const [value, setValue] = useState("step");
  return <ResponsiveTabs items={items} value={value} onChange={setValue}><span>{value} content</span></ResponsiveTabs>;
}
function setup() {
  width = 260;
  callbacks = [];
  vi.stubGlobal("ResizeObserver", class { callback: () => void; constructor(callback: ResizeObserverCallback) { this.callback = () => callback([], this as unknown as ResizeObserver); callbacks.push(this.callback); } observe() {} disconnect() { callbacks = callbacks.filter(item => item !== this.callback); } });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    let w = 0;
    if (this.classList.contains("relative") && this.classList.contains("items-center") && this.querySelector('[data-overflow-measure]')) w = width;
    if (this.getAttribute("role") === "tab") w = 50;
    if (this.hasAttribute("data-overflow-measure")) w = 100;
    return { width: w, height: 30, x: 0, y: 0, left: 0, right: w, top: 0, bottom: 30, toJSON() {} };
  });
  return render(<Fixture />);
}
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("ResponsiveTabs", () => {
  it("selects hidden views, preserves selection through resize, and restores More", async () => {
    setup();
    expect(screen.getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Step", "Files", "Changes1"]);
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    const menu = await screen.findByRole("menu");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Agents" }));
    expect(screen.getByText("agents content")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More, Agents selected" })).toHaveFocus();
    width = 700;
    act(() => { notifyResize(); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
    expect(screen.getByRole("tab", { name: "Agents" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("button", { name: /More/ })).toBeNull();
    width = 260;
    act(() => { notifyResize(); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
    expect(screen.getByRole("button", { name: "More, Agents selected" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Files" }));
    expect(screen.getByRole("button", { name: "More" })).toBeInTheDocument();
    expect(screen.getByText("files content")).toBeInTheDocument();
  });
  it("moves focus to overflow when a focused tab no longer fits", async () => {
    setup();
    screen.getByRole("tab", { name: /Changes/ }).focus();
    width = 150;
    act(() => { notifyResize(); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
    await waitFor(() => expect(screen.getByRole("button", { name: "More" })).toHaveFocus());
    expect(screen.getByText("step content")).toBeInTheDocument();
  });
  it("keeps every view accessible when none of the tabs fit", async () => {
    setup();
    width = 100;
    act(() => { notifyResize(); });
    await waitFor(() => expect(screen.queryAllByRole("tab")).toHaveLength(0));
    fireEvent.click(screen.getByRole("button", { name: "More, Step selected" }));
    const menu = await screen.findByRole("menu");
    expect(within(menu).getByRole("menuitemradio", { name: "Step" })).toHaveAttribute("aria-checked", "true");
    expect(within(menu).getByText("1")).toBeInTheDocument();
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.getByRole("button", { name: "More, Step selected" })).toHaveFocus();
  });
  it("fits the overflow control when its longest label is wider than the panel", async () => {
    setup();
    width = 80;
    act(() => { notifyResize(); });
    await waitFor(() => expect(screen.getByRole("button", { name: "More, Step selected" }).parentElement?.style.transform).toBe("scale(0.8)"));
    expect(screen.getByText("step content")).toBeInTheDocument();
  });
  it("exposes the menu behavior through Tabs and preserves panel state", async () => {
    setup();
    const { rerender, unmount } = render(<Tabs overflow="menu" items={items.map(item => ({ ...item, panel: <input aria-label={`${item.label} input`} defaultValue="" /> }))} />);
    const tablists = screen.getAllByRole("tablist");
    const list = tablists[tablists.length - 1];
    expect(within(list).getByRole("tab", { name: "Step" })).toBeInTheDocument();
    const inputs = screen.getAllByRole("textbox", { name: "Step input" });
    const input = inputs[inputs.length - 1];
    fireEvent.change(input, { target: { value: "preserved" } });
    const triggers = screen.getAllByRole("button", { name: "More" });
    fireEvent.click(triggers[triggers.length - 1]);
    const menu = await screen.findByRole("menu");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Agents" }));
    expect(input).toHaveValue("preserved");
    expect(input.parentElement).toHaveAttribute("hidden");
    rerender(<Tabs overflow="menu" items={items.map(item => ({ ...item, panel: <input aria-label={`${item.label} input`} defaultValue="" /> }))} />);
    expect(input).toHaveValue("preserved");
    unmount();
  });
  it("forwards overflow menu appearance while preserving selection", async () => {
    setup();
    render(<Tabs overflow="menu" items={items} overflowMenuProps={{ menuVariant: "tonal", menuTone: "rose", menuCorner: "none", menuPadding: "lg", itemTone: "blue", menuClassName: "custom-overflow-menu" }} />);
    const triggers = screen.getAllByRole("button", { name: "More" });
    fireEvent.click(triggers[triggers.length - 1]);
    const menu = await screen.findByRole("menu");
    const surface = menu.closest('[data-menu-owner]')?.querySelector('[data-variant="tonal"]');
    expect(surface).toHaveAttribute("data-variant", "tonal");
    expect(surface).toHaveAttribute("data-tone", "rose");
    expect(surface).toHaveClass("custom-overflow-menu", "rounded-none");
    expect(surface?.querySelector('[data-menu-padding]')).toHaveClass("p-4");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Agents" }));
    expect(screen.getByRole("button", { name: "More, Agents selected" })).toHaveFocus();
  });
});
