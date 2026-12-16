import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import MultiSelectPills, { MULTI_SELECT_PILLS_FORMATS } from "./MultiSelectPills";
import { COMPONENT_FORMATS } from "../theme/Theme";

const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma", description: "a note" },
];

// Each option *is* the control: `Pill` renders a `<button>` because it is given
// an `onClick`, and the hidden submit input is `aria-hidden`. So the checkboxes
// these queries find are the tap targets themselves — the thing the rung is
// about. jsdom lays nothing out, which is why the floor class is asserted
// directly: for a rung whose whole claim is a height, the class pair *is* the
// claim, and a test that "measured" in jsdom would be measuring nothing.
const pills = () => screen.getAllByRole("checkbox");
const pillFor = (label: string) => screen.getByRole("checkbox", { name: label });

describe("MultiSelectPills — mobile format", () => {
  it("stands every pill on the 44px thumb floor", () => {
    render(
      <MultiSelectPills name="t" options={OPTIONS} legend="Tags" format="mobile" />,
    );
    for (const pill of pills()) expect(pill.className).toContain("min-h-11");
    expect(pills()).toHaveLength(3);
  });

  it("renders the same information the desktop rung renders", () => {
    // The rung's claim is that it grows targets and removes nothing, so the
    // claim has to be checkable: no option, no per-option description, no
    // legend, no helper text disappears on a phone.
    render(
      <MultiSelectPills
        name="t"
        options={OPTIONS}
        legend="Tags"
        description="Pick the tags"
        format="mobile"
      />,
    );
    expect(screen.getByText("Tags")).toBeInTheDocument();
    expect(screen.getByText("Pick the tags")).toBeInTheDocument();
    expect(screen.getByText("Gamma")).toBeInTheDocument();
    expect(screen.getByText("a note")).toBeInTheDocument();
    expect(screen.queryByText(/\+\d/)).toBeNull();
  });

  it("keeps the group's own semantics while it grows", () => {
    const { container } = render(
      <MultiSelectPills name="t" options={OPTIONS} legend="Tags" format="mobile" />,
    );
    // Growing the target must not have traded away the form control: still a
    // fieldset group, still checkboxes reporting their state.
    expect(container.querySelector("fieldset")).not.toBeNull();
    expect(pillFor("Alpha")).toHaveAttribute("aria-checked", "false");
  });
});

describe("MultiSelectPills — tablet format", () => {
  it("floors the pills at the pointer's 40px, not the thumb's 44", () => {
    render(<MultiSelectPills name="t" options={OPTIONS} format="tablet" />);
    for (const pill of pills()) {
      expect(pill.className).toContain("min-h-10");
      expect(pill.className).not.toContain("min-h-11");
    }
  });
});

describe("MultiSelectPills — desktop is what it was", () => {
  // The house guard for "the rung did not move the default view": an explicit
  // `desktop` must render the string the unpinned twin renders.
  it("renders the unpinned twin byte for byte", () => {
    const { unmount } = render(<MultiSelectPills name="t" options={OPTIONS} />);
    const before = pills().map((pill) => pill.className);
    unmount();
    render(
      <MultiSelectPills name="t" options={OPTIONS} format="desktop" />,
    );
    expect(pills().map((pill) => pill.className)).toEqual(before);
  });

  it("puts no floor on any pill at the default rung", () => {
    render(<MultiSelectPills name="t" options={OPTIONS} />);
    for (const pill of pills()) {
      expect(pill.className).not.toContain("min-h-11");
      expect(pill.className).not.toContain("min-h-10");
      // The size scale still owns the pill: `md` is a 24px box.
      expect(pill.className).toContain("h-6");
    }
  });

  it("is the theme's ladder, not a copy of it", () => {
    expect(MULTI_SELECT_PILLS_FORMATS).toBe(COMPONENT_FORMATS);
  });
});
