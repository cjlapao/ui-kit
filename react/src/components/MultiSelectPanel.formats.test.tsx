import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import MultiSelectPanel, {
  MULTI_SELECT_PANEL_FORMATS,
} from "./MultiSelectPanel";
import type { MultiSelectPanelOption } from "./MultiSelectPanel";
import { COMPONENT_FORMATS } from "../theme/Theme";
import { resetA11yWarned } from "../../../common/a11y/warn";

const OPTIONS: MultiSelectPanelOption[] = [
  { value: "text", title: "Text", subtitle: "Plain text in and out" },
  { value: "image", title: "Image", subtitle: "Raster and vector", labels: ["Beta"] },
  { value: "speech", title: "Speech", subtitle: "Audio either way" },
];

const card = (name: string | RegExp) => screen.getByRole("checkbox", { name });
const cards = () => screen.getAllByRole("checkbox");
/** The grid is the element whose tracks are an inline style. */
const grid = () =>
  document.querySelector<HTMLElement>("[style*='grid-template-columns']");
const tracks = () => grid()?.style.gridTemplateColumns ?? "";

const renderGroup = (
  props: Partial<React.ComponentProps<typeof MultiSelectPanel>> = {},
) =>
  render(
    <MultiSelectPanel
      name="io"
      options={OPTIONS}
      label="Input and output"
      {...props}
    />,
  );

// The card *is* the control — `Panel` carries the role, the state and the
// click — so the className on these elements is the tap target's own class
// list. jsdom lays nothing out: for a rung whose claim is a height, the floor
// class is the claim, and "measuring" here would measure nothing. The column
// claim, by contrast, is real: the tracks are an inline style jsdom does keep.
describe("MultiSelectPanel — mobile format", () => {
  beforeEach(() => resetA11yWarned());
  afterEach(() => vi.restoreAllMocks());

  it("collapses an unpinned grid to one column on the 44px floor", () => {
    renderGroup({ format: "mobile" });
    expect(tracks()).toBe("repeat(1, minmax(0, 1fr))");
    for (const c of cards()) expect(c.className).toContain("min-h-11");
  });

  it("keeps a caller's column count — the rung is the default, not the override", () => {
    // The claim AGENTS.md makes about rungs, checked on the one rung that would
    // be tempting to hard-override.
    renderGroup({ format: "mobile", columns: 3 });
    expect(tracks()).toBe("repeat(3, minmax(0, 1fr))");
    for (const c of cards()) expect(c.className).toContain("min-h-11");
  });

  it("still renders and still selects every card it grew", () => {
    const onChange = vi.fn();
    renderGroup({ format: "mobile", onChange });
    expect(screen.getByText("Plain text in and out")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
    expect(screen.getByText("Input and output")).toBeInTheDocument();
    fireEvent.click(card("Text"));
    expect(onChange).toHaveBeenCalledWith(["text"]);
    expect(card("Text")).toHaveAttribute("aria-checked", "true");
  });
});

describe("MultiSelectPanel — tablet format", () => {
  beforeEach(() => resetA11yWarned());

  it("keeps the columns and floors the cards at 40px, not 44", () => {
    renderGroup({ format: "tablet" });
    expect(tracks()).toBe("repeat(2, minmax(0, 1fr))");
    for (const c of cards()) {
      expect(c.className).toContain("min-h-10");
      expect(c.className).not.toContain("min-h-11");
    }
  });
});

describe("MultiSelectPanel — desktop is what it was", () => {
  beforeEach(() => resetA11yWarned());

  // The house guard for "the rung did not move the default view": an explicit
  // `desktop` must render the string — and the inline tracks — the unpinned twin
  // renders.
  it("renders the unpinned twin byte for byte", () => {
    const { unmount } = renderGroup();
    const beforeCards = cards().map((c) => c.className);
    const beforeTracks = grid()?.getAttribute("style") ?? "";
    unmount();
    renderGroup({ format: "desktop" });
    expect(cards().map((c) => c.className)).toEqual(beforeCards);
    expect(grid()?.getAttribute("style")).toBe(beforeTracks);
  });

  it("puts no floor on any card and two tracks on the grid", () => {
    renderGroup();
    expect(tracks()).toBe("repeat(2, minmax(0, 1fr))");
    for (const c of cards()) {
      expect(c.className).not.toContain("min-h-11");
      expect(c.className).not.toContain("min-h-10");
      expect(c.className).toContain("h-full");
    }
  });

  it("is the theme's ladder, not a copy of it", () => {
    expect(MULTI_SELECT_PANEL_FORMATS).toBe(COMPONENT_FORMATS);
  });
});
