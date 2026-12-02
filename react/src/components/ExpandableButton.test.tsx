import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import ExpandableButton from "./ExpandableButton";

// Mock the IconContext so useIconRenderer doesn't throw (mirrors IconButton.test)
vi.mock("../contexts/IconContext", () => ({
  useIconRenderer: () => vi.fn((icon) => icon),
}));

vi.mock("./TooltipWrapper", () => ({
  default: ({
    children,
    text,
  }: {
    children: React.ReactNode;
    text?: string;
    position?: string;
  }) => (
    <div data-testid="tooltip-wrapper" data-text={text}>
      {children}
    </div>
  ),
}));

const button = (container: HTMLElement) =>
  container.querySelector("button") as HTMLButtonElement;
const track = (container: HTMLElement) =>
  container.querySelector(".eb-label-track") as HTMLElement;
const label = (container: HTMLElement) =>
  container.querySelector(".eb-label") as HTMLElement;
const iconSlot = (container: HTMLElement) =>
  container.querySelector(".eb-icon") as HTMLElement;

describe("ExpandableButton — structure", () => {
  it("renders a button with the label inside the elastic track", () => {
    const { container } = render(<ExpandableButton icon="Search" label="Quick Search" />);

    expect(button(container)).not.toBeNull();
    expect(track(container)).not.toBeNull();
    expect(label(container)).toHaveTextContent("Quick Search");
  });

  it("names the button from the label and keeps the glyph decorative", () => {
    render(<ExpandableButton icon="Search" label="Quick Search" />);

    // The visible label is aria-hidden (it is 0-width when closed, so the
    // a11y tree would not be able to rely on it); the sr-only span names it.
    expect(screen.getByRole("button")).toHaveAccessibleName("Quick Search");
    const rendered = screen.getByRole("button");
    expect(rendered.querySelector(".eb-label-track")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(rendered.querySelector(".eb-icon")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("defaults type to button", () => {
    const { container } = render(<ExpandableButton icon="Search" label="Go" />);
    expect(button(container)).toHaveAttribute("type", "button");
  });

  it("merges a custom className alongside the elastic base", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" className="my-custom" />,
    );
    expect(button(container).className).toContain("eb-btn");
    expect(button(container).className).toContain("my-custom");
  });
});

describe("ExpandableButton — expansion triggers", () => {
  it('defaults to the CSS hover trigger ("hover")', () => {
    const { container } = render(<ExpandableButton icon="Search" label="Go" />);
    expect(button(container)).toHaveAttribute("data-expand-hover", "true");
    expect(button(container)).toHaveAttribute("data-expand-focus", "false");
    expect(button(container)).toHaveAttribute("data-expanded", "false");
  });

  it('maps "focus" to the focus trigger only', () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" expandOn="focus" />,
    );
    expect(button(container)).toHaveAttribute("data-expand-hover", "false");
    expect(button(container)).toHaveAttribute("data-expand-focus", "true");
  });

  it('maps "hover+focus" to both CSS triggers', () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" expandOn="hover+focus" />,
    );
    expect(button(container)).toHaveAttribute("data-expand-hover", "true");
    expect(button(container)).toHaveAttribute("data-expand-focus", "true");
  });

  it('renders open from the start with "always"', () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" expandOn="always" />,
    );
    expect(button(container)).toHaveAttribute("data-expanded", "true");
    // Open by definition, so the pointer must not be able to close it.
    expect(button(container)).toHaveAttribute("data-expand-hover", "false");
  });

  it('toggles the open state on click with "click"', () => {
    const onExpandedChange = vi.fn();
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        expandOn="click"
        onExpandedChange={onExpandedChange}
      />,
    );

    expect(button(container)).toHaveAttribute("data-expanded", "false");
    expect(button(container)).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(button(container));
    expect(button(container)).toHaveAttribute("data-expanded", "true");
    expect(button(container)).toHaveAttribute("aria-expanded", "true");
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);

    fireEvent.click(button(container));
    expect(button(container)).toHaveAttribute("data-expanded", "false");
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  it('respects defaultExpanded in "click" mode', () => {
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        expandOn="click"
        defaultExpanded
      />,
    );
    expect(button(container)).toHaveAttribute("data-expanded", "true");
  });

  it("leaves the open state to the caller when controlled", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" expanded />,
    );
    expect(button(container)).toHaveAttribute("data-expanded", "true");
    expect(button(container)).toHaveAttribute("aria-expanded", "true");
    // The CSS triggers would fight the prop, so they are switched off.
    expect(button(container)).toHaveAttribute("data-expand-hover", "false");
    expect(button(container)).toHaveAttribute("data-expand-focus", "false");
  });

  it("reports hover and focus transitions with immediate collapse when configured", () => {
    const onExpandedChange = vi.fn();
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        expandOn="hover+focus"
        collapseDelay={0}
        onExpandedChange={onExpandedChange}
      />,
    );

    fireEvent.mouseEnter(button(container));
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);
    fireEvent.mouseLeave(button(container));
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
    fireEvent.focus(button(container));
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);
    // data-expanded remains reserved for click, always, and controlled state.
    expect(button(container)).toHaveAttribute("data-expanded", "false");
  });

  it("still calls the caller's own pointer handlers", () => {
    const onMouseEnter = vi.fn();
    const onClick = vi.fn();
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        expandOn="click"
        onMouseEnter={onMouseEnter}
        onClick={onClick}
      />,
    );
    fireEvent.mouseEnter(button(container));
    fireEvent.click(button(container));
    expect(onMouseEnter).toHaveBeenCalled();
    expect(onClick).toHaveBeenCalled();
  });
});

describe("ExpandableButton — the physics", () => {
  it("exposes the spring preset as custom properties", () => {
    const { container } = render(<ExpandableButton icon="Search" label="Go" />);
    const style = button(container).style;
    expect(style.getPropertyValue("--eb-spring-easing")).toContain(
      "cubic-bezier(0.34, 1.56, 0.64, 1)",
    );
    expect(style.getPropertyValue("--eb-spring-duration")).toBe("600ms");
  });

  it("switches the curve with the spring preset", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" spring="precise" />,
    );
    expect(button(container).style.getPropertyValue("--eb-spring-easing")).toContain(
      "cubic-bezier(0.4, 0, 0.2, 1)",
    );
    expect(button(container).style.getPropertyValue("--eb-spring-duration")).toBe(
      "320ms",
    );
  });

  it("overrides only the duration with springDuration", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" spring="gentle" springDuration={250} />,
    );
    expect(button(container).style.getPropertyValue("--eb-spring-duration")).toBe(
      "250ms",
    );
    expect(button(container).style.getPropertyValue("--eb-spring-easing")).toContain(
      "cubic-bezier(0.34, 1.28, 0.5, 1)",
    );
  });

  it("carries the motion, elevation, squish and placement hooks for the stylesheet", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" labelPlacement="before" />,
    );
    expect(button(container)).toHaveAttribute("data-icon-motion", "pop-tilt");
    expect(button(container)).toHaveAttribute("data-elevate", "false");
    expect(button(container)).toHaveAttribute("data-squish", "true");
    expect(button(container)).toHaveAttribute("data-label-placement", "before");
  });

  it("turns the extras off", () => {
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        iconMotion="none"
        elevate={false}
        squish={false}
      />,
    );
    expect(button(container)).toHaveAttribute("data-icon-motion", "none");
    expect(button(container)).toHaveAttribute("data-elevate", "false");
    expect(button(container)).toHaveAttribute("data-squish", "false");
  });
});

describe("ExpandableButton — the IconButton palette", () => {
  it("applies the variant, colour and size tokens", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" variant="solid" color="violet" size="lg" />,
    );
    const btn = button(container);
    expect(btn).toHaveAttribute("data-variant", "solid");
    expect(btn).toHaveAttribute("data-color", "violet");
    expect(btn).toHaveAttribute("data-size", "lg");
    expect(btn.className).toContain("text-base");
  });

  it("defaults to a rounded-full pill with the shared control padding", () => {
    const { container } = render(<ExpandableButton icon="Search" label="Go" />);
    expect(button(container).className).toContain("rounded-full");
    // Symmetric padding, so the closed control is a circle and not a pill.
    expect(button(container).className).toContain("p-2.5");
  });

  it("honours customSizeClass over the computed padding", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" customSizeClass="p-7" />,
    );
    expect(button(container).className).toContain("p-7");
    expect(button(container).className).not.toContain("p-2.5");
  });

  it("tints only the glyph with iconColor", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" iconColor="#60a5fa" />,
    );
    const tint = iconSlot(container).querySelector("span[style]") as HTMLElement;
    expect(tint.style.color).toBe("rgb(96, 165, 250)");
  });

  it("applies accent classes instead of the variant fill", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" accent accentColor="amber" />,
    );
    expect(button(container).className).toContain("bg-transparent");
    expect(button(container).className).toContain("focus-visible:ring-amber-500");
  });

  it("renders a spinner and blocks clicks while loading", () => {
    const onClick = vi.fn();
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" loading onClick={onClick} />,
    );
    expect(button(container)).toBeDisabled();
    // The glyph must not animate behind the spinner.
    expect(button(container)).toHaveAttribute("data-icon-motion", "none");
    fireEvent.click(button(container));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("dims a disabled button but never a loading one", () => {
    const { container } = render(<ExpandableButton icon="Search" label="Go" disabled />);
    expect(button(container).className).toContain("disabled:opacity-50");

    const { container: loading } = render(
      <ExpandableButton icon="Search" label="Go" loading />,
    );
    expect(button(loading).className).not.toContain("disabled:opacity-50");
  });
});

describe("ExpandableButton — glass", () => {
  it('applies fill, vibrancy and chrome for variant="glass"', () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" variant="glass" color="blue" />,
    );
    const btn = button(container);
    expect(btn).toHaveAttribute("data-glass", "true");
    expect(btn.className).toContain("backdrop-blur-sm");
    expect(btn.className).toContain("bg-blue-200/30");
    expect(btn.className).toContain("dark:bg-blue-500/10");
    expect(btn.className).toContain("backdrop-saturate-[1.2]");
  });

  it("honours glassOpacity and vibrancy", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" glass color="green" glassOpacity="frosted" vibrancy="high" />,
    );
    expect(button(container).className).toContain("bg-green-200/65");
    expect(button(container).className).toContain("backdrop-saturate-[1.4]");
  });

  it("renders the specular overlay only when a mode is set", () => {
    const { container: bare } = render(
      <ExpandableButton icon="Search" label="Go" glass color="blue" />,
    );
    expect(
      bare.querySelectorAll('div[aria-hidden="true"].pointer-events-none'),
    ).toHaveLength(0);

    const { container: spec } = render(
      <ExpandableButton icon="Search" label="Go" glass color="blue" specularMode="classic" />,
    );
    const overlay = spec.querySelector(
      'div[aria-hidden="true"].pointer-events-none',
    );
    expect(overlay).not.toBeNull();
    expect(overlay!.className).toContain("rounded-[inherit]");
  });
});

describe("ExpandableButton — labelling and tooltip", () => {
  it("prefers aria-label over srLabel and the label text", () => {
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Quick Search"
        srLabel="sr label"
        aria-label="aria label"
      />,
    );
    expect(button(container)).toHaveAttribute("aria-label", "aria label");
    expect(button(container)).toHaveAttribute("title", "aria label");
  });

  it("falls back to srLabel, then to the label text", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Quick Search" srLabel="sr label" />,
    );
    expect(button(container)).toHaveAttribute("aria-label", "sr label");
  });

  it("wraps in a tooltip and drops the native title when tooltip is set", () => {
    const { getByTestId } = render(
      <ExpandableButton icon="Search" label="Go" tooltip="Find things" />,
    );
    expect(getByTestId("tooltip-wrapper")).toHaveAttribute(
      "data-text",
      "Find things",
    );
    expect(screen.getByRole("button")).not.toHaveAttribute("title");
  });

  it("spreads native attributes to the button", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" data-testid="eb" name="eb-name" />,
    );
    expect(button(container)).toHaveAttribute("data-testid", "eb");
    expect(button(container)).toHaveAttribute("name", "eb-name");
  });
});

describe("ExpandableButton — style does not kill the spring", () => {
  it("keeps the inline spring when the caller passes its own style", () => {
    const { container } = render(
      <ExpandableButton icon="Search" label="Go" spring="snappy" style={{ marginTop: 8 }} />,
    );
    const style = button(container).style;
    expect(style.marginTop).toBe("8px");
    // A bare `{...rest}` spread used to replace this object wholesale, leaving
    // the control silently on the stylesheet's default curve.
    expect(style.getPropertyValue("--eb-spring-duration")).toBe("380ms");
    expect(style.getPropertyValue("--eb-spring-easing")).toContain(
      "cubic-bezier(0.22, 1.35, 0.36, 1)",
    );
  });

  it("lets an explicit custom property in style win", () => {
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        style={{ "--eb-spring-duration": "90ms" } as React.CSSProperties}
      />,
    );
    expect(button(container).style.getPropertyValue("--eb-spring-duration")).toBe(
      "90ms",
    );
  });

  it("exposes the remaining stylesheet knobs as props", () => {
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        fadeDuration={120}
        labelGap="1rem"
        labelSlide="20px"
      />,
    );
    const style = button(container).style;
    expect(style.getPropertyValue("--eb-fade-duration")).toBe("120ms");
    expect(style.getPropertyValue("--eb-label-gap")).toBe("1rem");
    expect(style.getPropertyValue("--eb-label-slide")).toBe("20px");
  });
});

describe("ExpandableButton — what onExpandedChange reports", () => {
  it("reports the composite state, not the event stream", () => {
    const onExpandedChange = vi.fn();
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        expandOn="hover+focus"
        collapseDelay={0}
        onExpandedChange={onExpandedChange}
      />,
    );

    fireEvent.mouseEnter(button(container));
    fireEvent.focus(button(container));
    // Both point at the same fact, so it is said once.
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
    expect(onExpandedChange).toHaveBeenLastCalledWith(true);

    // The pointer leaves but focus still holds the label open — no report.
    fireEvent.mouseLeave(button(container));
    expect(onExpandedChange).toHaveBeenCalledTimes(1);

    fireEvent.blur(button(container));
    expect(onExpandedChange).toHaveBeenCalledTimes(2);
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
  });

  it("says nothing in always mode, and names the state in aria", () => {
    const onExpandedChange = vi.fn();
    const { container } = render(
      <ExpandableButton
        icon="Search"
        label="Go"
        expandOn="always"
        onExpandedChange={onExpandedChange}
      />,
    );
    expect(onExpandedChange).not.toHaveBeenCalled();
    expect(button(container)).toHaveAttribute("aria-expanded", "true");
  });
});


describe("ExpandableButton — hover stability", () => {
  it("opens immediately and waits 500ms outside before collapsing", () => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const { container } = render(<ExpandableButton icon="Search" label="Go" onExpandedChange={change} />);
      const target = button(container);
      expect(target.querySelector(".eb-hitbox")).not.toBeNull();
      fireEvent.mouseEnter(target);
      expect(target).toHaveAttribute("data-hovered", "true");
      fireEvent.mouseLeave(target);
      act(() => vi.advanceTimersByTime(499));
      expect(target).toHaveAttribute("data-hovered", "true");
      act(() => vi.advanceTimersByTime(1));
      expect(target).toHaveAttribute("data-hovered", "false");
      expect(change.mock.calls).toEqual([[true], [false]]);
    } finally { vi.useRealTimers(); }
  });

  it("cancels collapse when the pointer returns through the rectangular hit area", () => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const { container } = render(<ExpandableButton icon="Search" label="Go" onExpandedChange={change} />);
      fireEvent.mouseEnter(button(container));
      fireEvent.mouseLeave(button(container));
      act(() => vi.advanceTimersByTime(300));
      fireEvent.mouseEnter(container.querySelector(".eb-hitbox")!);
      act(() => vi.advanceTimersByTime(1000));
      expect(button(container)).toHaveAttribute("data-hovered", "true");
      expect(change.mock.calls).toEqual([[true]]);
    } finally { vi.useRealTimers(); }
  });

  it("holds focus while the hover grace period expires", () => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const { container } = render(<ExpandableButton icon="Search" label="Go" expandOn="hover+focus" onExpandedChange={change} />);
      fireEvent.mouseEnter(button(container));
      fireEvent.focus(button(container));
      fireEvent.mouseLeave(button(container));
      act(() => vi.advanceTimersByTime(500));
      expect(change.mock.calls).toEqual([[true]]);
      fireEvent.blur(button(container));
      expect(change.mock.calls).toEqual([[true], [false]]);
    } finally { vi.useRealTimers(); }
  });

  it("keeps keyboard focus holding hover mode open after the grace period", () => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const { container } = render(<ExpandableButton icon="Search" label="Go" onExpandedChange={change} />);
      const target = button(container);
      vi.spyOn(target, "matches").mockReturnValue(true);
      fireEvent.mouseEnter(target);
      fireEvent.focus(target);
      fireEvent.mouseLeave(target);
      act(() => vi.advanceTimersByTime(500));
      expect(change.mock.calls).toEqual([[true]]);
      fireEvent.blur(target);
      expect(change.mock.calls).toEqual([[true], [false]]);
    } finally { vi.useRealTimers(); }
  });

  it("keeps the grace period when focus leaves before the pointer timeout", () => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const { container } = render(<ExpandableButton icon="Search" label="Go" expandOn="hover+focus" onExpandedChange={change} />);
      fireEvent.mouseEnter(button(container));
      fireEvent.focus(button(container));
      fireEvent.mouseLeave(button(container));
      fireEvent.blur(button(container));
      expect(change.mock.calls).toEqual([[true]]);
      act(() => vi.advanceTimersByTime(500));
      expect(change.mock.calls).toEqual([[true], [false]]);
    } finally { vi.useRealTimers(); }
  });

  it("uses the configured delay", () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<ExpandableButton icon="Search" label="Go" collapseDelay={800} />);
      fireEvent.mouseEnter(button(container));
      fireEvent.mouseLeave(button(container));
      act(() => vi.advanceTimersByTime(799));
      expect(button(container)).toHaveAttribute("data-hovered", "true");
      act(() => vi.advanceTimersByTime(1));
      expect(button(container)).toHaveAttribute("data-hovered", "false");
    } finally { vi.useRealTimers(); }
  });

  it.each([{ disabled: true }, { loading: true }, { expandOn: "click" as const }, { expanded: false }])("clears pending hover when behavior changes: %j", (next) => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const { container, rerender } = render(<ExpandableButton icon="Search" label="Go" onExpandedChange={change} />);
      fireEvent.mouseEnter(button(container));
      fireEvent.mouseLeave(button(container));
      rerender(<ExpandableButton icon="Search" label="Go" onExpandedChange={change} {...next} />);
      expect(button(container)).toHaveAttribute("data-hovered", "false");
      expect(vi.getTimerCount()).toBe(0);
      act(() => vi.advanceTimersByTime(1000));
      expect(change.mock.calls).toEqual([[true]]);
    } finally { vi.useRealTimers(); }
  });

  it("cleans up the timer on unmount", () => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const { container, unmount } = render(<ExpandableButton icon="Search" label="Go" onExpandedChange={change} />);
      fireEvent.mouseEnter(button(container));
      fireEvent.mouseLeave(button(container));
      unmount();
      expect(vi.getTimerCount()).toBe(0);
      act(() => vi.advanceTimersByTime(1000));
      expect(change.mock.calls).toEqual([[true]]);
    } finally { vi.useRealTimers(); }
  });
});

/**
 * `reserved` holds the expanded width by laying an invisible, always-open copy
 * of the control in the same grid cell as the real one. Everything below is a
 * claim about that pair: the donor exists and contributes geometry only, the
 * real control is the single thing the a11y tree and the pointer see, and the
 * lane is now the hover target — because a label that collapses while the
 * cursor is still standing in the space it opened into is a bug, not a feature.
 */
describe("ExpandableButton — reserved width", () => {
  const cell = (container: HTMLElement) =>
    container.querySelector(".eb-reserved") as HTMLElement;
  const donorBox = (container: HTMLElement) =>
    container.querySelector(".eb-reserved-ghost") as HTMLElement;
  const donor = (container: HTMLElement) =>
    donorBox(container).querySelector("button") as HTMLButtonElement;
  const control = (container: HTMLElement) =>
    Array.from(container.querySelectorAll("button")).find(
      (node) => !node.closest(".eb-reserved-ghost"),
    ) as HTMLButtonElement;

  it("renders exactly what it rendered before when reserved is off", () => {
    const { container } = render(<ExpandableButton icon="Edit" label="Edit agent" />);

    expect(container.querySelector(".eb-reserved")).toBeNull();
    expect(container.querySelector(".eb-reserved-ghost")).toBeNull();
    expect(container.querySelectorAll("button")).toHaveLength(1);
  });

  it("donates the width with a copy that is geometry, not a second control", () => {
    const onClick = vi.fn();
    const { container } = render(
      <ExpandableButton
        reserved
        id="edit-agent"
        data-testid="edit"
        icon="Edit"
        label="Edit agent"
        onClick={onClick}
      />,
    );

    expect(container.querySelectorAll("button")).toHaveLength(2);
    // Pinned open by data-expanded — the one branch of the open selector list
    // that is not gated on :disabled, so the donor is open in every state.
    expect(donor(container)).toHaveAttribute("data-expanded", "true");
    // No hover switches, so no hitbox and no chance of it racing the control.
    expect(donor(container)).toHaveAttribute("data-expand-hover", "false");
    expect(donor(container).querySelector(".eb-hitbox")).toBeNull();
    // None of the consumer's DOM identity: no duplicate id, no stolen test id,
    // no handler waiting to be pressed by a stray click.
    expect(donor(container)).not.toHaveAttribute("id");
    expect(donor(container)).not.toHaveAttribute("data-testid");
    expect(donor(container)).not.toHaveAttribute("title");
    fireEvent.click(donor(container));
    expect(onClick).not.toHaveBeenCalled();
    // It is invisible by stylesheet and aria-hidden by attribute, so the tree
    // holds one button, named once.
    expect(donorBox(container)).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button")).toHaveAccessibleName("Edit agent");
    expect(screen.getByRole("button")).toHaveAttribute("id", "edit-agent");
  });

  it("aligns the cell to the side the label opens from", () => {
    const { container } = render(<ExpandableButton reserved icon="Edit" label="Edit agent" />);
    expect(cell(container)).toHaveAttribute("data-label-placement", "after");

    const { container: flipped } = render(
      <ExpandableButton reserved icon="Edit" label="Edit agent" labelPlacement="before" />,
    );
    expect(cell(flipped)).toHaveAttribute("data-label-placement", "before");
    // The donor mirrors it, or the resting glyph would not land on the donor's glyph.
    expect(donor(flipped)).toHaveAttribute("data-label-placement", "before");
  });

  it("opens from the reserved lane and keeps the label while the cursor is inside it", () => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const { container } = render(
        <ExpandableButton reserved icon="Edit" label="Edit agent" onExpandedChange={change} />,
      );

      fireEvent.mouseEnter(cell(container));
      expect(control(container)).toHaveAttribute("data-hovered", "true");
      expect(change).toHaveBeenLastCalledWith(true);

      // Walking from the glyph into the tail it opened is a move within the
      // action. React dispatches the button's own leave without walking up to
      // the common ancestor, so this is that move and not an exit: the cell's
      // collapse stays armed only by a real departure. (The donor is
      // `pointer-events: none`, so a pointer landing on the tail reports the
      // cell, not the donor, as the next target.)
      fireEvent.mouseLeave(control(container), {
        relatedTarget: cell(container),
      });
      act(() => vi.advanceTimersByTime(1000));
      expect(control(container)).toHaveAttribute("data-hovered", "true");
      expect(change).toHaveBeenLastCalledWith(true);

      // Leaving the lane is the real exit, and it still rides collapseDelay.
      fireEvent.mouseLeave(cell(container));
      act(() => vi.advanceTimersByTime(499));
      expect(control(container)).toHaveAttribute("data-hovered", "true");
      act(() => vi.advanceTimersByTime(1));
      expect(control(container)).toHaveAttribute("data-hovered", "false");
      expect(change).toHaveBeenLastCalledWith(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("leaves the caller's own pointer handlers on the control, not the lane", () => {
    const onMouseEnter = vi.fn();
    const { container } = render(
      <ExpandableButton reserved icon="Edit" label="Edit agent" onMouseEnter={onMouseEnter} />,
    );

    fireEvent.mouseEnter(cell(container));
    expect(onMouseEnter).not.toHaveBeenCalled();
    fireEvent.mouseEnter(control(container));
    expect(onMouseEnter).toHaveBeenCalledTimes(1);
  });

  it("adds nothing to the triggers that own their open state", () => {
    const { container } = render(
      <ExpandableButton reserved icon="Edit" label="Edit agent" expandOn="click" />,
    );

    expect(cell(container)).not.toBeNull();
    // No CSS hover, so the lane has no handlers to hang: a click-owned label is
    // the caller's (or the pointer's on the glyph), never a stray hover.
    fireEvent.mouseEnter(cell(container));
    expect(control(container)).toHaveAttribute("data-hovered", "false");
    fireEvent.click(control(container));
    expect(control(container)).toHaveAttribute("data-expanded", "true");
  });

  it("keeps the tooltip on the control and the control in the cell", () => {
    const { container } = render(
      <ExpandableButton reserved icon="Edit" label="Edit agent" tooltip="Edit the agent" />,
    );

    // TooltipWrapper returns a fragment, so the button stays a direct grid child.
    const wrapper = screen.getByTestId("tooltip-wrapper");
    expect(wrapper.parentElement).toBe(cell(container));
    expect(wrapper).toHaveAttribute("data-text", "Edit the agent");
    // The donor never grows a tip of its own.
    expect(donorBox(container).querySelector("[data-testid='tooltip-wrapper']")).toBeNull();
  });
});
