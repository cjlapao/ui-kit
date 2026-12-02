import { beforeEach, describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import ExpandableButton from "./ExpandableButton";
import ContentActions from "./ContentActions";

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
 * `ContentActions actionsWidth="stable"` holds the row at `Σ resting widths +
 * the widest single reveal`, so a title or description beside the row stops
 * changing its line count under the cursor. Two things make that work, and both
 * live on the control: a pinned pair of renders that prices one reveal honestly
 * (only the real render knows the font, the label gap and the caller's own
 * classes, and only a *pinned* render is not caught mid-animation), and a single
 * slot that lets one action reveal at a time — the pool is spent, not stacked, so
 * two labels out at once is the row growing past its own box.
 */
describe("ExpandableButton — in a stable actions row", () => {
  const row = (container: HTMLElement) =>
    container.querySelector('[data-slot="content-actions-actions"]') as HTMLElement;
  const pool = (container: HTMLElement) =>
    row(container).style.getPropertyValue("--ca-pool");
  const base = (container: HTMLElement) =>
    row(container).style.getPropertyValue("--ca-base");
  const measure = (cell: Element) =>
    (cell.querySelector(".eb-action") ?? cell).querySelector(".eb-measure") as HTMLElement;
  // The two pinned boxes, in the order the component writes them: closed, then
  // open. Their widths are the whole arithmetic, and neither is the live control.
  const donorBoxes = (cell: Element) =>
    Array.from(
      (cell.querySelector(".eb-action") ?? cell).querySelectorAll(".eb-measure-inner"),
    ) as HTMLElement[];
  const donorOf = (cell: Element) =>
    donorBoxes(cell).map((box) => box.querySelector("button") as HTMLButtonElement);
  const controlOf = (cell: Element) =>
    Array.from(cell.querySelectorAll("button")).find(
      (node) => !node.closest(".eb-measure"),
    ) as HTMLButtonElement;
  const cells = (container: HTMLElement) =>
    Array.from(row(container).children) as HTMLElement[];

  // The measurement is a ResizeObserver contract, so the tests hold the observer
  // and fire it themselves: mount measures once synchronously, everything after
  // that — a font swap, a renamed label — arrives through the callback.
  const observers: Array<{ fire: () => void }> = [];
  class FakeResizeObserver {
    private callback: () => void;
    constructor(callback: () => void) {
      this.callback = callback;
      observers.push({ fire: () => this.callback() });
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  const stubWidth = (node: Element | null, width: number) => {
    Object.defineProperty(node, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ width }),
    });
  };
  /** Pin closed width, open width per action — what the two donor boxes cost. */
  const reportWidths = (container: HTMLElement, pairs: Array<[number, number]>) => {
    cells(container).forEach((cell, index) => {
      const pair = pairs[index];
      if (!pair) return;
      const [closed, open] = donorBoxes(cell);
      stubWidth(closed, pair[0]);
      stubWidth(open, pair[1]);
    });
    act(() => observers.forEach((observer) => observer.fire()));
  };

  beforeEach(() => {
    observers.length = 0;
  });

  const stable = (actions: React.ReactNode) =>
    render(<ContentActions actionsWidth="stable" actions={actions}><h3>Brainstormer</h3></ContentActions>);

  it("renders exactly what it rendered before outside a stable row", () => {
    const { container } = render(<ExpandableButton icon="Edit" label="Edit agent" />);

    expect(container.querySelector(".eb-action")).toBeNull();
    expect(container.querySelector(".eb-measure")).toBeNull();
    expect(container.querySelectorAll("button")).toHaveLength(1);
    // Nothing priced it, so nothing tells its label how far to go: the track keeps
    // `0fr → 1fr` and opens to its own natural width, as it always did.
    const control = container.querySelector("button") as HTMLButtonElement;
    expect(control.style.getPropertyValue("--_eb-cols-open")).toBe("");
    expect(control.style.getPropertyValue("--_eb-cols-closed")).toBe("");
  });

  it("prices one reveal from its own render, and the row holds the widest", () => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const { container } = stable(<>
      <ExpandableButton icon="Edit" label="Edit agent" />
      <ExpandableButton icon="Trash" label="Delete" />
    </>);

    // Nothing measured yet: a margin on nothing is still nothing, and the pool is
    // 0 rather than a guess.
    expect(pool(container)).toBe("0px");

    // Pinned closed at 36 and open at 128 is a 92px reveal, and 36 → 74 a 38px
    // one. The row holds one label's room — not the two of them, and not what the
    // icons cost — plus the default 10% headroom on it: ceil(92 × 1.1) is 102.
    reportWidths(container, [[36, 128], [36, 74]]);
    expect(pool(container)).toBe("102px");

    // A longer label arrives (a different locale, a renamed action): the row
    // re-prices itself rather than clipping the reveal.
    reportWidths(container, [[36, 200], [36, 74]]);
    expect(pool(container)).toBe("181px");
    vi.unstubAllGlobals();
  });

  it("takes the caller's headroom on the room and not out of the label", () => {
    // The room is a measurement the row has to trust for the rest of its life, so
    // the caller is allowed to ask for more of it. What the money must never buy
    // is a wider reveal: the control prices its own track off `deltaOf`, and a
    // label that grew with the margin would be a label nobody measured.
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const { container } = render(
      <ContentActions
        actionsWidth="stable"
        reserveMargin={50}
        actions={<ExpandableButton icon="Edit" label="Edit agent" />}
      >
        <h3>Brainstormer</h3>
      </ContentActions>,
    );
    reportWidths(container, [[36, 128]]);

    expect(base(container)).toBe("36px");          // measured, so untouchable
    expect(pool(container)).toBe("138px");          // 92, half again
    const control = controlOf(cells(container)[0]);
    expect(control.style.getPropertyValue("--_eb-cols-open")).toBe("92px");
    vi.unstubAllGlobals();
  });

  it("prices the reveal once, and lets the reveal itself change nothing", () => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const { container } = stable(<ExpandableButton icon="Edit" label="Edit agent" />);
    reportWidths(container, [[36, 128]]);
    expect(pool(container)).toBe("102px");

    // The control's own box is the thing a reveal moves, so it is not in the
    // arithmetic. Read mid-spring it reports a fraction of the reveal: that is the
    // bug the browser run caught — a 92px reveal priced itself at 11px halfway
    // through and 0 once the label was fully out: the pool dropped to the next
    // action's price and the row grew by a whole label. The same reading taken off
    // the live boxes would pin the row at 128 — a box sized for a reveal that has
    // already finished, with no room left for the next one. Whatever the control
    // is doing, both numbers hold.
    stubWidth(controlOf(cells(container)[0]), 128);
    act(() => observers.forEach((observer) => observer.fire()));
    expect(pool(container)).toBe("102px");
    expect(base(container)).toBe("36px");

    // The control is priced with the number the row parked the room at, both ends
    // of the trip. `1fr` is the label's own natural width, which is nearly the
    // same number and only nearly: the room is the donor pair's difference with
    // the caller's headroom on it, and the track is that difference alone — the
    // margin widens the room, never the reveal, because a label stretched past
    // what it measured is a reveal that has left the truth behind. What must never
    // happen is the track running past the room: a reveal that has left it makes
    // the row, packed `safe flex-end`, move the whole cluster to the other edge.
    const control = controlOf(cells(container)[0]);
    expect(control.style.getPropertyValue("--_eb-cols-closed")).toBe("0px");
    expect(control.style.getPropertyValue("--_eb-cols-open")).toBe("92px");
    // Priced renders are priced too, so the pair measures what the control does.
    for (const donor of donorOf(cells(container)[0])) {
      expect(donor.style.getPropertyValue("--_eb-cols-open")).toBe("92px");
    }
    vi.unstubAllGlobals();
  });

  it("renders the measuring copy as geometry, not as a second control", () => {
    const onClick = vi.fn();
    const { container } = stable(
      <ExpandableButton
        id="edit-agent"
        data-testid="edit"
        title="Edit the agent"
        icon="Edit"
        label="Edit agent"
        onClick={onClick}
      />,
    );
    const cell = cells(container)[0];
    const [closed, open] = donorOf(cell);

    expect(container.querySelectorAll("button")).toHaveLength(3);
    expect(measure(cell)).toHaveAttribute("aria-hidden", "true");
    expect(donorBoxes(cell)).toHaveLength(2);
    // Pinned by `data-expanded` — the branch of the open selector list that
    // `:disabled` does not gate — and by nothing the pointer or keyboard drives,
    // which is what makes either box safe to measure at any moment.
    expect(closed).toHaveAttribute("data-expanded", "false");
    expect(open).toHaveAttribute("data-expanded", "true");
    for (const donor of [closed, open]) {
      expect(donor).toHaveAttribute("data-hovered", "false");
      expect(donor.querySelector(".eb-hitbox")).toBeNull();
      expect(donor).not.toHaveAttribute("aria-expanded");
    }
    // One name, one tab stop, one thing that answers to the cursor.
    expect(controlOf(cell)).toHaveAttribute("id", "edit-agent");
    for (const donor of [closed, open]) {
      expect(donor).not.toHaveAttribute("id");
      expect(donor).not.toHaveAttribute("data-testid");
      expect(donor).not.toHaveAttribute("title");
    }
    fireEvent.click(closed);
    fireEvent.click(open);
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(controlOf(cell));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not price a control that cannot reveal on the pointer", () => {
    // `always` is already open, so its resting width is its open width: there is
    // no reveal to reserve room for, and no measuring copy to measure it with.
    const { container } = stable(<ExpandableButton icon="Edit" label="Edit agent" expandOn="always" />);

    expect(container.querySelector(".eb-measure")).toBeNull();
    expect(container.querySelectorAll("button")).toHaveLength(1);
    expect(pool(container)).toBe("0px");
  });

  it("hands the reveal over instead of running two labels side by side", () => {
    vi.useFakeTimers();
    try {
      const { container } = stable(<>
        <ExpandableButton icon="Edit" label="Edit agent" />
        <ExpandableButton icon="Copy" label="Duplicate agent" />
      </>);
      const [a, b] = cells(container).map(controlOf);

      fireEvent.mouseEnter(a);
      expect(a).toHaveAttribute("data-hovered", "true");
      expect(b).toHaveAttribute("data-hovered", "false");

      // The grace period protects a cursor still wandering over the action it just
      // opened; it does not protect it from a sibling arriving, which is the whole
      // reason the pool can be one label wide.
      fireEvent.mouseEnter(b);
      expect(b).toHaveAttribute("data-hovered", "true");
      expect(a).toHaveAttribute("data-hovered", "false");

      fireEvent.mouseLeave(b);
      expect(b).toHaveAttribute("data-hovered", "true");
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(b).toHaveAttribute("data-hovered", "false");
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports the open state it actually shows through the hand-off", () => {
    vi.useFakeTimers();
    try {
      const first = vi.fn();
      const second = vi.fn();
      const { container } = stable(<>
        <ExpandableButton icon="Edit" label="Edit agent" onExpandedChange={first} />
        <ExpandableButton icon="Copy" label="Duplicate agent" onExpandedChange={second} />
      </>);
      const [a, b] = cells(container).map(controlOf);
      const published = row(container).getAttribute("style");

      fireEvent.mouseEnter(a);
      expect(first).toHaveBeenLastCalledWith(true);
      fireEvent.mouseEnter(b);
      expect(first).toHaveBeenLastCalledWith(false);
      expect(second).toHaveBeenLastCalledWith(true);

      fireEvent.mouseLeave(b);
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(second).toHaveBeenLastCalledWith(false);
      // A whole hover cycle, and the row never had anything to say about it. The
      // box is pinned, so the hand-off moves the cluster *inside* it: nothing
      // follows the holder any more, which is the difference between this and the
      // padding that used to give the width back as the label took it.
      expect(row(container).getAttribute("style")).toBe(published);
    } finally {
      vi.useRealTimers();
    }
  });
});
