import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import ContentHeader from "./ContentHeader";
import ExpandableButton from "./ExpandableButton";
import { ContentHeader as PublicContentHeader } from "../index";

describe("ContentHeader", () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it("exports the component and omits optional regions", () => {
    expect(PublicContentHeader).toBe(ContentHeader);
    const { container } = render(<ContentHeader title="Models" />);
    expect(screen.getByRole("heading", { level: 1, name: "Models" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="content-header-eyebrow"]')).toBeNull();
    expect(container.querySelector('[data-slot="content-header-description"]')).toBeNull();
    expect(container.querySelector('[data-slot="content-actions-actions"]')).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["desktop", "px-8", "text-4xl", "text-lg"],
    ["tablet", "px-6", "text-3xl", "text-base"],
    ["mobile", "px-4", "text-2xl", "text-xs"],
  ] as const)("renders the full %s composition", (format, padding, titleSize, descriptionSize) => {
    const click = vi.fn();
    const { container } = render(<ContentHeader format={format} title="Models" eyebrow="Agents & access" description="Available models" help="Model help" headingLevel={2} actions={<button onClick={click}>Add</button>} id="models" />);
    const root = container.querySelector("#models")!;
    const heading = screen.getByRole("heading", { level: 2, name: "Models" });
    const row = root.querySelector('[data-slot="content-actions"]')!;
    const description = screen.getByText("Available models");
    expect(root).toHaveClass(padding);
    expect(heading).toHaveClass(titleSize);
    expect(screen.getByText("Agents & access")).toHaveClass("uppercase");
    expect(within(row as HTMLElement).getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(description).toHaveClass(descriptionSize);
    expect(row.contains(description)).toBe(false);
    expect(row.nextElementSibling).toBe(description);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(click).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: /show help/i }));
    expect(screen.getByText("Model help")).toBeInTheDocument();
  });

  it.each([
    ["xs", "text-lg", "text-xs", "text-[0.625rem]"],
    ["sm", "text-xl", "text-sm", "text-xs"],
    ["md", "text-2xl", "text-base", "text-sm"],
    ["lg", "text-3xl", "text-lg", "text-base"],
    ["xl", "text-4xl", "text-xl", "text-lg"],
  ] as const)("applies %s typography without changing mobile spacing", (size, title, description, eyebrow) => {
    const { container } = render(<ContentHeader format="mobile" size={size} title="Models" description="Description" eyebrow="Section" />);
    expect(container.querySelector('[data-slot="content-header"]')).toHaveClass("px-4", "py-4");
    expect(screen.getByRole("heading", { name: "Models" })).toHaveClass(title);
    expect(screen.getByText("Description")).toHaveClass(description);
    expect(screen.getByText("Section")).toHaveClass(eyebrow);
  });

  it("stacks above half the available width and returns inline on resize or action changes", () => {
    let available = 400;
    let actionWidth = 200;
    const callbacks: ResizeObserverCallback[] = [];
    class Observer {
      constructor(callback: ResizeObserverCallback) { callbacks.push(callback); }
      observe() {}
      disconnect() {}
      unobserve() {}
    }
    vi.stubGlobal("ResizeObserver", Observer);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const width = this.querySelector(':scope > [data-slot="content-actions"]') ? available : this.tagName === "BUTTON" ? actionWidth : 0;
      return { width, height: 0, x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, toJSON: () => ({}) };
    });
    const { container } = render(<ContentHeader title="Models" description="Description" actions={<button>Add</button>} />);
    const layout = container.querySelector('[data-slot="content-actions"]')!;
    const actions = container.querySelector('[data-slot="content-actions-actions"]')!;
    const notify = () => act(() => callbacks.slice().forEach((callback) => callback([], {} as ResizeObserver)));
    expect(layout).toHaveAttribute("data-actions-layout", "inline");
    available = 399;
    notify();
    expect(layout).toHaveAttribute("data-actions-layout", "stacked");
    expect(actions.querySelector('[data-slot="scrollarea-viewport"]')).toBeInTheDocument();
    expect(layout.nextElementSibling).toHaveTextContent("Description");
    available = 500;
    notify();
    expect(layout).toHaveAttribute("data-actions-layout", "inline");
    actionWidth = 260;
    notify();
    expect(layout).toHaveAttribute("data-actions-layout", "stacked");
    actionWidth = 100;
    notify();
    expect(layout).toHaveAttribute("data-actions-layout", "inline");
  });

  it("uses stacked styles that reset the reserved width on the vertical axis", () => {
    const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../styles.css"), "utf8");
    const root = css.match(/\[data-slot="content-actions"\]\[data-actions-layout="stacked"\]\s*\{([^}]*)\}/)?.[1];
    const regions = css.match(/\[data-slot="content-actions"\]\[data-actions-layout="stacked"\] > \[data-slot="content-actions-actions"\]\s*\{([^}]*)\}/)?.[1];
    expect(root).toContain("flex-direction: column");
    expect(root).toContain("align-items: stretch");
    expect(regions).toContain("flex: none");
    expect(regions).toContain("width: 100%");
  });

  it("uses a horizontal ScrollArea that becomes keyboard-scrollable on overflow", () => {
    const { container } = render(<ContentHeader title="Models" actions={<><button>First</button><button>Second</button></>} />);
    const area = container.querySelector('[data-slot="scrollarea"]')!;
    const viewport = area.querySelector<HTMLElement>('[data-slot="scrollarea-viewport"]')!;
    expect(viewport).toContainElement(screen.getByRole("button", { name: "First" }));
    expect(viewport).toHaveAttribute("tabindex", "-1");
    expect(viewport).toHaveStyle({ overflowY: "hidden" });
    expect(area.querySelector('[data-orientation="horizontal"]')).toBeInTheDocument();
    expect(area.querySelector('[data-orientation="vertical"]')).toBeNull();
    Object.defineProperty(viewport, "clientWidth", { configurable: true, value: 100 });
    Object.defineProperty(viewport, "scrollWidth", { configurable: true, value: 300 });
    fireEvent.scroll(viewport);
    expect(viewport).toHaveAttribute("tabindex", "0");
    expect(viewport).toHaveAttribute("data-overflow-x");
  });

  it("uses the stable expandable action coordinator", () => {
    const { container } = render(<ContentHeader title="Models" actions={<ExpandableButton icon="Add" label="Add model" />} reserveMargin={20} />);
    const row = container.querySelector<HTMLElement>('[data-slot="content-actions-actions"]')!;
    expect(row).toHaveAttribute("data-actions-width", "stable");
    expect(row.style.getPropertyValue("--ca-pool")).toBe("0px");
    expect(container.querySelector('[data-slot="content-actions-measured-row"] .eb-measure')).toBeInTheDocument();
    expect(container.querySelector<HTMLElement>('[data-slot="content-actions-measured-row"]')?.style.minWidth).toContain("--ca-pool");
  });
});
