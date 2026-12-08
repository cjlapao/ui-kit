import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, render, act } from "@testing-library/react";
import Tooltip from "./Tooltip";
import { TOOLTIP_POSITIONS } from "../../../common/tooltip/placement";

describe("Tooltip", () => {
  afterEach(() => {
    // No manual body clearing: the tooltip is portaled and RTL's own cleanup
    // owns those nodes — removing them here makes its unmount throw.
    vi.useRealTimers();
  });

  it("renders children untouched when there is no text", () => {
    const { container } = render(
      <Tooltip>
        <b>hi</b>
      </Tooltip>,
    );
    // No wrapper element at all — the fragment path.
    expect(container.querySelector("b")).not.toBeNull();
    expect(container.querySelector("[tabindex]")).toBeNull();
  });

  it("shows the tooltip on hover after the delay, portaled to the body", () => {
    vi.useFakeTimers();
    const { container } = render(
      <Tooltip text="Explain" delay={100}>
        label
      </Tooltip>,
    );
    const trigger = container.firstElementChild as HTMLElement;
    fireEvent.mouseEnter(trigger);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(150);
    });
    const tip = document.querySelector('[role="tooltip"]');
    expect(tip).not.toBeNull();
    expect(tip!.textContent).toContain("Explain");
    // Portaled: it is not inside the component's own container.
    expect(container.contains(tip)).toBe(false);
  });

  it("waits a full second before appearing by default", () => {
    // A tip that fires on the first twitch of a pointer crossing the page
    // mostly gets read by accident; a second of patience reads as intentional.
    vi.useFakeTimers();
    const { container } = render(
      <Tooltip text="Explain">label</Tooltip>,
    );
    const trigger = container.firstElementChild as HTMLElement;
    fireEvent.mouseEnter(trigger);
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  });

  it("opens on keyboard focus, not only on hover", () => {
    // The wrapper is a plain div, so without a tab stop a keyboard user could
    // never surface the tooltip.
    vi.useFakeTimers();
    const { container } = render(
      <Tooltip text="Explain" delay={0}>
        label
      </Tooltip>,
    );
    const trigger = container.firstElementChild as HTMLElement;
    expect(trigger.getAttribute("tabindex")).toBe("0");
    fireEvent.focus(trigger);
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  });

  it("hides again on leave", () => {
    vi.useFakeTimers();
    const { container } = render(
      <Tooltip text="Explain" delay={0}>
        label
      </Tooltip>,
    );
    const trigger = container.firstElementChild as HTMLElement;
    fireEvent.mouseEnter(trigger);
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
    fireEvent.mouseLeave(trigger);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it("drops a visible tip and blocks new ones while disabled", () => {
    // The open-menu case: the surface the trigger owns covers the tip.
    vi.useFakeTimers();
    const { container, rerender } = render(
      <Tooltip text="Explain" delay={0}>
        label
      </Tooltip>,
    );
    const trigger = container.firstElementChild as HTMLElement;
    fireEvent.mouseEnter(trigger);
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
    rerender(
      <Tooltip text="Explain" delay={0} disabled>
        label
      </Tooltip>,
    );
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    // Hovering again while suppressed shows nothing — no queued reveal either.
    fireEvent.mouseEnter(trigger);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  describe("appearance", () => {
    it("has a light look and a dark look, not one dark look for both", () => {
      // It used to be `bg-neutral-900 … dark:bg-neutral-700` — dark in both
      // themes, with no light appearance at all.
      vi.useFakeTimers();
      const { container } = render(
        <Tooltip text="Explain" delay={0}>
          label
        </Tooltip>,
      );
      fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      const tip = document.querySelector('[role="tooltip"]')!;
      expect(tip.className).toContain("bg-white");
      expect(tip.className).toContain("dark:bg-neutral-800");
    });

    it("offers an inverted variant for the classic contrast look", () => {
      vi.useFakeTimers();
      const { container } = render(
        <Tooltip text="Explain" delay={0} variant="inverted">
          label
        </Tooltip>,
      );
      fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      const tip = document.querySelector('[role="tooltip"]')!;
      expect(tip.className).toContain("bg-neutral-900");
      expect(tip.className).toContain("dark:bg-white");
    });
  });

  describe("arrow", () => {
    const openTip = (position: "top" | "bottom" | "left" | "right") => {
      vi.useFakeTimers();
      const { container } = render(
        <Tooltip text="Explain" delay={0} position={position}>
          label
        </Tooltip>,
      );
      fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      const tip = document.querySelector('[role="tooltip"]')!;
      return tip.querySelector<HTMLElement>("span[aria-hidden]")!;
    };

    it("carries an outline on every side, not just a fill", () => {
      // It was a CSS triangle built from `border-<side>-<colour>`, which has
      // no outline of its own — so on the light `surface` variant it was a
      // white shape on a white page and simply did not read. Reported as
      // "the arrows for left and right do not show".
      for (const position of TOOLTIP_POSITIONS) {
        const arrow = openTip(position);
        expect(arrow.className).toContain("border-neutral-200");
        expect(arrow.className).toContain("dark:border-neutral-700");
        // Exactly the two outward-facing edges are bordered.
        const edges = ["border-t", "border-r", "border-b", "border-l"].filter(
          (edge) =>
            arrow.className
              .split(" ")
              .some((c) => c === edge),
        );
        expect(edges).toHaveLength(2);
        vi.useRealTimers();
      }
    });

    it("shares the box fill so the inner half disappears into it", () => {
      const arrow = openTip("right");
      expect(arrow.className).toContain("bg-white");
      expect(arrow.className).toContain("dark:bg-neutral-800");
    });

    it("is rotated onto the edge matching the side actually used", () => {
      // JSDOM reports every box as zero-sized, so the requested side is not
      // guaranteed — read the side the component resolved to and assert the
      // arrow was placed to match it.
      vi.useFakeTimers();
      const { container } = render(
        <Tooltip text="Explain" delay={0} position="left">
          label
        </Tooltip>,
      );
      fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      const tip = document.querySelector('[role="tooltip"]')!;
      const arrow = tip.querySelector<HTMLElement>("span[aria-hidden]")!;
      const edge = {
        top: "top-full",
        bottom: "top-0",
        left: "left-full",
        right: "left-0",
      }[tip.getAttribute("data-side") as "top"];
      expect(arrow.style.transform).toContain("rotate(45deg)");
      expect(arrow.className).toContain(edge);
    });

    it("has no border on the inverted variant, which has no outline", () => {
      vi.useFakeTimers();
      const { container } = render(
        <Tooltip text="Explain" delay={0} variant="inverted">
          label
        </Tooltip>,
      );
      fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      const arrow = document
        .querySelector('[role="tooltip"]')!
        .querySelector<HTMLElement>("span[aria-hidden]")!;
      // Border colour equals the fill, so no rim shows.
      expect(arrow.className).toContain("bg-neutral-900");
      expect(arrow.className).toContain("border-neutral-900");
    });
  });

  describe("placement", () => {
    it("accepts all four sides", () => {
      expect(TOOLTIP_POSITIONS).toEqual(["top", "bottom", "left", "right"]);
      for (const position of TOOLTIP_POSITIONS) {
        vi.useFakeTimers();
        const { container, unmount } = render(
          <Tooltip text="x" delay={0} position={position}>
            label
          </Tooltip>,
        );
        fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
        act(() => {
          vi.advanceTimersByTime(10);
        });
        expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
        unmount();
        vi.useRealTimers();
      }
    });

    it("publishes the side it actually used", () => {
      // JSDOM reports zero-size boxes, so this asserts the attribute exists
      // and is one of the four — the geometry itself is covered exhaustively
      // in tooltipPlacement.test.ts against real numbers.
      vi.useFakeTimers();
      const { container } = render(
        <Tooltip text="x" delay={0} position="right">
          label
        </Tooltip>,
      );
      fireEvent.mouseEnter(container.firstElementChild as HTMLElement);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      const tip = document.querySelector('[role="tooltip"]')!;
      expect(TOOLTIP_POSITIONS).toContain(tip.getAttribute("data-side"));
    });
  });

  it("keeps the caller's wrapper class", () => {
    const { container } = render(
      <Tooltip text="x" wrapperClassName="w-full">
        label
      </Tooltip>,
    );
    expect((container.firstElementChild as HTMLElement).className).toContain(
      "w-full",
    );
  });

  describe("dismissal net", () => {
    /*
      The stuck-tooltip regressions: every scenario below leaves the pointer
      sitting on the trigger, so no `mouseleave` will ever arrive and the old
      mouse-event-only dismissal kept the tip up forever.
    */
    const openTip = () => {
      vi.useFakeTimers();
      const { container, unmount } = render(
        <Tooltip text="Explain" delay={0}>
          label
        </Tooltip>,
      );
      const trigger = container.firstElementChild as HTMLElement;
      fireEvent.mouseEnter(trigger);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      return { trigger, unmount };
    };

    it("dismisses when the window loses focus — the alt-tab repro", () => {
      // The reported bug: alt-tab with the cursor on the button delivered no
      // mouseleave (an inactive window gets no mouse events) and no blur (the
      // trigger stays the focused element; only the *window* blurs), and the
      // tip sat over whatever you navigated to.
      const { unmount } = openTip();
      act(() => {
        window.dispatchEvent(new Event("blur"));
      });
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      unmount();
    });

    it("dismisses when the tab goes hidden", () => {
      const { unmount } = openTip();
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => true,
      });
      act(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      delete (document as unknown as Record<string, unknown>).hidden;
      unmount();
    });

    it("dismisses on Escape even while the trigger holds focus", () => {
      vi.useFakeTimers();
      const { container, unmount } = render(
        <Tooltip text="Explain" delay={0}>
          label
        </Tooltip>,
      );
      const trigger = container.firstElementChild as HTMLElement;
      fireEvent.focus(trigger);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      act(() => {
        trigger.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        );
      });
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      unmount();
    });

    it("dismisses on a click, wherever it lands", () => {
      // Covers the click-that-disables / click-that-swaps / click-elsewhere
      // family: the pointer stays put, mouseleave never comes, the click must.
      const { trigger, unmount } = openTip();
      fireEvent.pointerDown(trigger);
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      unmount();
    });

    it("never opens on touch — a tap only activates", () => {
      vi.useFakeTimers();
      const { container, unmount } = render(
        <Tooltip text="Explain" delay={0}>
          label
        </Tooltip>,
      );
      const trigger = container.firstElementChild as HTMLElement;
      // The tap's real event, then the mouse sequence some engines synthesise
      // up to ~300 ms after it.
      fireEvent.pointerDown(trigger, { pointerType: "touch" });
      fireEvent.mouseEnter(trigger);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      unmount();
    });

    it("does not let the click's focus re-open the tip it just dismissed", () => {
      // pointerdown dismisses; the same click then focuses the trigger. If
      // that focus could arm a reveal, the tip would re-bloom under a pointer
      // that has not moved since.
      const { trigger, unmount } = openTip();
      fireEvent.pointerDown(trigger);
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      fireEvent.focus(trigger);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      unmount();
    });

    it("keeps a keyboard-opened tip up when the mouse passes over and leaves", () => {
      // One `visible` boolean used to mean a `mouseleave` killed a tooltip
      // that focus legitimately owned. The reasons are tracked apart now.
      vi.useFakeTimers();
      const { container, unmount } = render(
        <Tooltip text="Explain" delay={0}>
          label
        </Tooltip>,
      );
      const trigger = container.firstElementChild as HTMLElement;
      fireEvent.focus(trigger);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      fireEvent.mouseEnter(trigger);
      fireEvent.mouseLeave(trigger);
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      fireEvent.blur(trigger);
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      unmount();
    });

    it("tracks the trigger through scroll instead of a stale snapshot", () => {
      // The scroll/resize re-place recomputed placement from the rect
      // captured at show-time — stranded, just with better arithmetic.
      vi.useFakeTimers();
      let rect = {
        left: 100,
        top: 400,
        right: 150,
        bottom: 420,
        width: 50,
        height: 20,
        x: 100,
        y: 400,
        toJSON: () => ({}),
      };
      const spy = vi
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        // Lazy: the reassign below must be visible to the mock — a
        // mockReturnValue(rect) would pin the first rect forever.
        .mockImplementation(() => rect as unknown as DOMRect);
      const { container, unmount } = render(
        <Tooltip text="Explain" delay={0} position="bottom">
          label
        </Tooltip>,
      );
      const trigger = container.firstElementChild as HTMLElement;
      fireEvent.mouseEnter(trigger);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      const tip = document.querySelector<HTMLElement>('[role="tooltip"]')!;
      const before = tip.style.left;
      expect(before).not.toBe("");
      rect = { ...rect, left: 600, right: 650, x: 600 };
      act(() => {
        window.dispatchEvent(new Event("scroll", { bubbles: true }));
        vi.advanceTimersByTime(20); // the rAF-deferred re-measure
      });
      expect(tip.style.left).not.toBe(before);
      spy.mockRestore();
      unmount();
    });
  });
});
