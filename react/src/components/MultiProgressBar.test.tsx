import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import MultiProgressBar from "./MultiProgressBar";
import { getColorPalette, getColorPaletteNames } from "../theme";
import { CONTROL_SIZES } from "../theme/Theme";

const SERIES = [
  { key: "a", label: "Running", value: 3 },
  { key: "b", label: "Stopped", value: 1 },
];

describe("MultiProgressBar", () => {
  it("gives the stacked bar a text alternative naming every slice", () => {
    // The chart used to be invisible to a screen reader: no role, no label,
    // and the numbers existed only inside a hover tooltip.
    render(<MultiProgressBar label="Capsules" total={4} series={SERIES} />);
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAccessibleName("Capsules");
    const valueText = meter.getAttribute("aria-valuetext")!;
    expect(valueText).toContain("Running: 3");
    expect(valueText).toContain("Stopped: 1");
  });

  it("assigns a tone per series from the shared palette", () => {
    const { container } = render(
      <MultiProgressBar label="C" total={4} series={SERIES} />,
    );
    const [first, second] = getColorPaletteNames(2);
    expect(container.innerHTML).toContain(`bg-${first}-500`);
    expect(container.innerHTML).toContain(`bg-${second}-500`);
  });

  it("lets a series name its own tone", () => {
    const { container } = render(
      <MultiProgressBar
        label="C"
        total={4}
        series={[{ key: "a", label: "A", value: 1, tone: "fuchsia" }]}
      />,
    );
    expect(container.innerHTML).toContain("bg-fuchsia-500");
  });

  it("still honours a raw `color` class for existing call sites", () => {
    const { container } = render(
      <MultiProgressBar
        label="C"
        total={4}
        series={[{ key: "a", label: "A", value: 1, color: "bg-rose-500" }]}
      />,
    );
    expect(container.innerHTML).toContain("bg-rose-500");
  });

  it("takes every control size", () => {
    for (const size of CONTROL_SIZES) {
      const { unmount } = render(
        <MultiProgressBar label="C" total={4} series={SERIES} size={size} />,
      );
      expect(screen.getByRole("meter")).toBeTruthy();
      unmount();
    }
  });

  describe("absorbed from MeterGroup", () => {
    it("is a meter, with the range published", () => {
      // MeterGroup's semantics: a stacked bar is one quantity split into
      // shares, so `meter` with min/max/now is more accurate than `img`.
      render(
        <MultiProgressBar label="C" min={0} max={20} series={SERIES} />,
      );
      const meter = screen.getByRole("meter");
      expect(meter.getAttribute("aria-valuemin")).toBe("0");
      expect(meter.getAttribute("aria-valuemax")).toBe("20");
      expect(meter.getAttribute("aria-valuenow")).toBe("4");
      // …and the slices are still named, which MeterGroup did not do.
      expect(meter.getAttribute("aria-valuetext")).toContain("Running: 3");
    });

    it("takes min/max, with `total` still working as the old name for max", () => {
      const { container: withMax, unmount } = render(
        <MultiProgressBar label="C" max={4} series={SERIES} />,
      );
      const maxWidths = Array.from(
        withMax.querySelectorAll<HTMLElement>("[data-meter-segment]"),
      ).map((el) => el.style.width);
      unmount();

      const { container: withTotal } = render(
        <MultiProgressBar label="C" total={4} series={SERIES} />,
      );
      const totalWidths = Array.from(
        withTotal.querySelectorAll<HTMLElement>("[data-meter-segment]"),
      ).map((el) => el.style.width);
      expect(maxWidths).toEqual(totalWidths);
      expect(maxWidths[0]).toBe("75%");
    });

    it("renders vertically, with the track length as height", () => {
      const { container } = render(
        <MultiProgressBar
          label="C"
          max={4}
          series={SERIES}
          orientation="vertical"
          height={300}
          barSize={16}
        />,
      );
      expect(screen.getByRole("meter").getAttribute("data-orientation")).toBe(
        "vertical",
      );
      const segs = container.querySelectorAll<HTMLElement>("[data-meter-segment]");
      // Vertical segments size on height, not width.
      expect(segs[0].style.height).toBe("75%");
      expect(segs[0].style.width).toBe("");
    });

    it("places the legend before or after the bar", () => {
      const { container: end, unmount } = render(
        <MultiProgressBar label="C" max={4} series={SERIES} />,
      );
      expect(end.innerHTML).not.toContain("flex-col-reverse");
      unmount();
      const { container: start } = render(
        <MultiProgressBar label="C" max={4} series={SERIES} labelPosition="start" />,
      );
      expect(start.innerHTML).toContain("flex-col-reverse");
    });

    it("lays the legend out in a column when asked", () => {
      const { container } = render(
        <MultiProgressBar
          label="C"
          max={4}
          series={SERIES}
          labelOrientation="vertical"
        />,
      );
      expect(
        container.querySelector('[aria-label="Breakdown"]')!.className,
      ).toContain("flex-col");
    });

    it("shows a per-segment icon instead of the dot", () => {
      const { container } = render(
        <MultiProgressBar
          label="C"
          max={4}
          series={[{ key: "a", label: "A", value: 1, icon: "Rocket" }]}
        />,
      );
      // The colour dot is gone for that row.
      expect(container.querySelector("[aria-hidden] .rounded-full")).toBeNull();
    });

    it("can show each share as a percentage", () => {
      render(
        <MultiProgressBar label="C" max={4} series={SERIES} showPercent />,
      );
      expect(screen.getByText("(75%)")).toBeTruthy();
    });

    it("renders a loading skeleton, an error and an empty state", () => {
      const { container: busy, unmount } = render(
        <MultiProgressBar label="C" max={4} series={SERIES} loading />,
      );
      expect(busy.innerHTML).toContain("animate-pulse");
      expect(screen.getByRole("meter").getAttribute("aria-busy")).toBe("true");
      unmount();

      const { unmount: u2 } = render(
        <MultiProgressBar label="C" max={4} series={SERIES} error="Boom" />,
      );
      expect(screen.getByText("Boom")).toBeTruthy();
      u2();

      render(<MultiProgressBar label="C" max={4} series={[]} />);
      expect(screen.getByText("No items to display.")).toBeTruthy();
    });

    it("takes an explicit accessible name", () => {
      render(
        <MultiProgressBar label="C" max={4} series={SERIES} ariaLabel="Capsule states" />,
      );
      expect(screen.getByRole("meter")).toHaveAccessibleName("Capsule states");
    });
  });

  it("can hide the legend", () => {
    const { container, rerender } = render(
      <MultiProgressBar label="C" total={4} series={SERIES} />,
    );
    expect(container.textContent).toContain("Running");
    rerender(
      <MultiProgressBar label="C" total={4} series={SERIES} hideLegend />,
    );
    expect(container.textContent).not.toContain("Running");
  });

  describe("maxVisibleLabels — a legend that opens at a page and reads on", () => {
    const MANY = Array.from({ length: 10 }, (_, i) => ({
      key: `s${i}`,
      label: `Series ${i}`,
      value: i + 1,
    }));

    const list = (container: HTMLElement) =>
      container.querySelector<HTMLElement>('[aria-label="Breakdown"]');
    const rows = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('[aria-label="Breakdown"] > li'));
    const frame = (container: HTMLElement) =>
      container.querySelector<HTMLElement>('[data-slot="scrollarea"]');
    const viewport = (container: HTMLElement) =>
      container.querySelector<HTMLElement>(
        '[data-slot="scrollarea-viewport"]',
      );

    const renderCapped = (
      maxVisibleLabels?: number,
      series = MANY,
      total = 55,
    ) => render(<MultiProgressBar label="C" max={total} series={series} maxVisibleLabels={maxVisibleLabels} />);

    it("renders every row and grows no control when the cap is unset or unreachable", () => {
      // The off state has to be *this* file's old render, not a capped render
      // that merely happens to look full: no wrapper, no scroller, no button.
      for (const cap of [undefined, 0, -1, 10, 12]) {
        const { container, unmount } = renderCapped(cap);
        expect(rows(container)).toHaveLength(10);
        expect(frame(container)).toBeNull();
        expect(viewport(container)).toBeNull();
        expect(screen.queryByRole("button")).toBeNull();
        unmount();
      }
    });

    it("opens at the cap with the button outside the window, not inside it", () => {
      const { container } = renderCapped(4);
      expect(rows(container)).toHaveLength(4);
      expect(container.textContent).toContain("Series 3");
      expect(container.textContent).not.toContain("Series 4");

      const ol = list(container)!;
      const box = frame(container)!;
      const button = screen.getByRole("button", { name: "Load more" });
      // Four items of window plus the button: the button is a sibling of the
      // frame, so its height never eats one of the four.
      expect(box.contains(ol)).toBe(true);
      expect(box.contains(button)).toBe(false);
      expect(ol.contains(button)).toBe(false);
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button).toHaveAttribute("aria-controls", ol.id);
    });

    it("reveals a page at a time and folds back with Show less", () => {
      const { container } = renderCapped(4);
      const button = () => screen.getByRole("button");

      fireEvent.click(button());
      expect(rows(container)).toHaveLength(8);
      expect(button()).toHaveAccessibleName("Load more");

      fireEvent.click(button());
      expect(rows(container)).toHaveLength(10);
      expect(button()).toHaveAccessibleName("Show less");
      expect(button()).toHaveAttribute("aria-expanded", "true");

      fireEvent.click(button());
      expect(rows(container)).toHaveLength(4);
      expect(button()).toHaveAccessibleName("Load more");
    });

    it("takes its two labels from the caller", () => {
      render(
        <MultiProgressBar
          label="C"
          max={55}
          series={MANY}
          maxVisibleLabels={4}
          loadMoreLabel="Read on"
          showLessLabel="Enough"
        />,
      );
      const button = screen.getByRole("button");
      expect(button).toHaveAccessibleName("Read on");
      fireEvent.click(button);
      fireEvent.click(button);
      expect(button).toHaveAccessibleName("Enough");
    });

    it("freezes the window at the height the first page measured — on the frame only", () => {
      // jsdom lays nothing out, so `offsetHeight` is where a test gets to say
      // what the four rows measured. It has to be the <ol>'s own height, and
      // it has to land on the scroller's frame: on the list it would cap the
      // rows themselves and the window would scroll nothing.
      const stub = vi
        .spyOn(HTMLOListElement.prototype, "offsetHeight", "get")
        .mockReturnValue(64);
      try {
        const { container } = renderCapped(4);
        expect(frame(container)!.style.maxHeight).toBe("64px");
        expect(list(container)!.style.maxHeight).toBe("");

        fireEvent.click(screen.getByRole("button"));
        expect(rows(container)).toHaveLength(8);
        expect(frame(container)!.style.maxHeight).toBe("64px");
      } finally {
        stub.mockRestore();
      }
    });

    it("has a whole first page to measure when the cap lands on a mounted bar", () => {
      // How many rows are open is state, and a cap that arrives after mount —
      // a knob, a setting, a value that was not known yet — reaches this
      // render before the effect that seeds that state does. The first page is
      // owed its rows in that frame anyway, or the legend is an empty list
      // under a control, and the height the window caches is measured off
      // nothing at all.
      const measured: number[] = [];
      const stub = vi
        .spyOn(HTMLOListElement.prototype, "offsetHeight", "get")
        .mockImplementation(function (this: HTMLOListElement) {
          // A height that follows the row count, so a window measured off the
          // wrong page shows up in the number rather than hiding behind a
          // constant.
          const open = this.querySelectorAll("li").length;
          measured.push(open);
          return open * 16;
        });
      try {
        const { container, rerender } = renderCapped(undefined);
        expect(rows(container)).toHaveLength(10);

        rerender(
          <MultiProgressBar label="C" max={55} series={MANY} maxVisibleLabels={3} />,
        );
        expect(rows(container)).toHaveLength(3);
        // The window froze off the three rows the reader was owed, and off
        // those alone — not off the empty list this render began with.
        expect(measured[0]).toBe(3);
        expect(frame(container)!.style.maxHeight).toBe("48px");

        fireEvent.click(screen.getByRole("button"));
        expect(rows(container)).toHaveLength(6);
        // The page that just arrived scrolls inside the height the first page
        // measured. Measuring again here would grow the window under the
        // reader, which is the one thing a Load more must not do.
        expect(frame(container)!.style.maxHeight).toBe("48px");
      } finally {
        stub.mockRestore();
      }
    });

    it("keeps the reading position when a page arrives, and resets it when folding back", () => {
      const { container } = renderCapped(4);
      const vp = viewport(container)!;
      const writes: number[] = [];
      Object.defineProperty(vp, "scrollTop", {
        configurable: true,
        get: () => 30,
        set: (value: number) => writes.push(value),
      });

      fireEvent.click(screen.getByRole("button"));
      fireEvent.click(screen.getByRole("button"));
      // The window is already the height it will stay, so nothing moves under
      // a pointer that just clicked.
      expect(writes).toEqual([]);

      fireEvent.click(screen.getByRole("button")); // Show less
      expect(writes).toEqual([0]);
    });

    it("re-caps when the caller moves the number, and never clips an uncapped bar", () => {
      const { container, rerender } = renderCapped(4);
      expect(rows(container)).toHaveLength(4);

      rerender(
        <MultiProgressBar label="C" max={55} series={MANY} maxVisibleLabels={2} />,
      );
      expect(rows(container)).toHaveLength(2);
      expect(screen.getByRole("button")).toHaveAccessibleName("Load more");

      rerender(<MultiProgressBar label="C" max={55} series={MANY} />);
      expect(rows(container)).toHaveLength(10);
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("keeps what the reader revealed when the breakdown grows", () => {
      const twelve = [...MANY, { key: "s10", label: "Series 10", value: 1 }, { key: "s11", label: "Series 11", value: 1 }];
      const { container, rerender } = renderCapped(4);
      fireEvent.click(screen.getByRole("button")); // 8 of 10 open
      expect(rows(container)).toHaveLength(8);

      rerender(<MultiProgressBar label="C" max={66} series={twelve} maxVisibleLabels={4} />);
      // Still the eight they asked for, with the two newcomers offered.
      expect(rows(container)).toHaveLength(8);
      expect(screen.getByRole("button")).toHaveAccessibleName("Load more");

      rerender(<MultiProgressBar label="C" max={66} series={twelve} />);
      expect(rows(container)).toHaveLength(12);
    });

    it("stays out of the way of the legend's own switches and states", () => {
      for (const hidden of [
        { showLabels: true, hideLegend: true },
        { showLabels: false, hideLegend: false },
      ]) {
        const { container, unmount } = render(
          <MultiProgressBar
            label="C"
            max={55}
            series={MANY}
            maxVisibleLabels={4}
            showLabels={hidden.showLabels}
            hideLegend={hidden.hideLegend}
          />,
        );
        expect(frame(container)).toBeNull();
        expect(screen.queryByRole("button")).toBeNull();
        unmount();
      }

      // …and the skeleton is not a data list: it paints one chip per series as
      // it always did and never grows a control.
      const { container, unmount } = render(
        <MultiProgressBar
          label="C"
          max={55}
          series={MANY}
          maxVisibleLabels={4}
          loading
        />,
      );
      expect(container.innerHTML).toContain("animate-pulse");
      expect(screen.getByRole("meter").getAttribute("aria-busy")).toBe("true");
      expect(screen.queryByRole("button")).toBeNull();
      unmount();
    });
  });
});

describe("colour palette helpers", () => {
  it("are a pure function of the count, past the end of the spectrum", () => {
    // They used to fall back to a *random* colour beyond 21 entries, so a
    // chart repainted differently on every render, and a component calling
    // this twice (bar + legend) got two different palettes for one dataset.
    expect(getColorPaletteNames(30)).toEqual(getColorPaletteNames(30));
    expect(getColorPalette(30)).toEqual(getColorPalette(30));
    expect(getColorPalette(30, "text")).toEqual(getColorPalette(30, "text"));
  });

  it("cycles the spectrum instead of inventing colours", () => {
    const names = getColorPaletteNames(25);
    expect(names.slice(21)).toEqual(getColorPaletteNames(4));
  });
});
