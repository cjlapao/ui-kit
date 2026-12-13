import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { getButtonColorClasses, getSurfaceCornerClass, getSurfaceVariantClasses } from "../theme";
import ActivityFeed, {
  type ActivityFeedItem,
  type ActivityFeedProps,
  type ActivityFeedSubItem,
} from "./ActivityFeed";
import { SUB_ROW_PADDING } from "../../../common/theme/nestedPanel";

const items: ActivityFeedItem[] = [
  {
    id: "1",
    title: "deployed the release",
    actor: "Ada",
    timestamp: "3m ago",
    tone: "green",
    category: "deploys",
    code: "#412",
  },
  {
    id: "2",
    title: "flagged a slow query",
    actor: "Bot",
    timestamp: "1h ago",
    tone: "amber",
    category: "alerts",
    count: 3,
  },
  { id: "3", title: "joined the workspace", actor: "Grace", timestamp: "2h ago", tone: "blue" },
];

/**
 * jsdom has no IntersectionObserver. This stub records every instance so a
 * test can drive the sentinel directly (same shape the InfiniteScrollPanel
 * suite uses).
 */
const observers: Array<{ trigger: (isIntersecting: boolean) => void }> = [];

class IO {
  private callback: IntersectionObserverCallback;
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    observers.push({
      trigger: (isIntersecting) =>
        this.callback(
          [{ isIntersecting }] as unknown as IntersectionObserverEntry[],
          this as unknown as IntersectionObserver,
        ),
    });
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("IntersectionObserver", IO);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ActivityFeed", () => {
  it("renders the default title and every item", () => {
    render(<ActivityFeed items={items} />);
    expect(screen.getByText("Recent activity")).toBeInTheDocument();
    expect(screen.getByText(/deployed the release/)).toBeInTheDocument();
    expect(screen.getByText(/flagged a slow query/)).toBeInTheDocument();
    expect(screen.getByText(/joined the workspace/)).toBeInTheDocument();
    expect(screen.getByText("#412")).toBeInTheDocument();
    expect(screen.getByText("3m ago")).toBeInTheDocument();
  });

  it("filters through the segment control, prepending All", () => {
    const onFilterChange = vi.fn();
    render(
      <ActivityFeed
        items={items}
        filters={[
          { label: "Deploys", value: "deploys" },
          { label: "Alerts", value: "alerts" },
        ]}
        onFilterChange={onFilterChange}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Alerts" }));
    expect(onFilterChange).toHaveBeenCalledWith("alerts");
    expect(screen.queryByText(/deployed the release/)).not.toBeInTheDocument();
    // Untoned-for-the-filter items fall back to tone matching via category;
    // item 3 has no category, so it only shows under All.
    fireEvent.click(screen.getByRole("radio", { name: "All" }));
    expect(screen.getByText(/joined the workspace/)).toBeInTheDocument();
  });

  it("shows the aggregate badge for counted entries", () => {
    render(<ActivityFeed items={items} />);
    expect(screen.getByText("×3")).toBeInTheDocument();
  });

  it("renders the load-more tail only with both parts and fires it", () => {
    const onLoadMore = vi.fn();
    const { rerender } = render(<ActivityFeed items={items} onLoadMore={onLoadMore} />);
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument();
    rerender(<ActivityFeed items={items} onLoadMore={onLoadMore} hasMore />);
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("shows the empty state when a filter leaves nothing", () => {
    render(
      <ActivityFeed
        items={[{ id: "x", title: "did a thing", timestamp: "now", category: "deploys" }]}
        filters={[{ label: "Alerts", value: "alerts" }]}
        defaultFilter="alerts"
      />,
    );
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("renders the header tag and link", () => {
    const onLink = vi.fn();
    render(
      <ActivityFeed
        items={items}
        tag="main"
        linkLabel="Full audit log"
        onLink={onLink}
        totalCount={98}
      />,
    );
    expect(screen.getByText("main")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Full audit log/ }));
    expect(onLink).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/98/)).toBeInTheDocument();
  });

  it("lets a toned card speak through the whole feed", () => {
    const { container } = render(
      <ActivityFeed
        items={[{ id: "quiet", title: "Quiet entry", timestamp: "now" }, ...items]}
        tone="amber"
        variant="elevated"
        linkLabel="Full audit log"
        onLink={vi.fn()}
      />,
    );
    // An untoned entry adopts the card's tone...
    expect(container.querySelector('[aria-hidden="true"].bg-amber-500')).toBeInTheDocument();
    // ...and the CTA wears both the surface's button (elevated -> solid) and its tone.
    const cta = screen.getByRole("button", { name: /Full audit log/ });
    expect(cta.className).toContain(getButtonColorClasses("solid", "amber").split(" ")[0]);
  });

  it("defaults every control to what the card's variant implies", () => {
    const { container } = render(
      <ActivityFeed
        items={items}
        linkLabel="Full audit log"
        onLink={vi.fn()}
        hasMore
        onLoadMore={vi.fn()}
        filters={[{ value: "deploys", label: "Deploys" }]}
      />,
    );
    const implied = getButtonColorClasses("outline", "blue").split(" ")[0];
    expect(screen.getByRole("button", { name: /Full audit log/ }).className).toContain(implied);
    expect(screen.getByRole("button", { name: /Load more/ }).className).toContain(implied);
    // The filter track wears the card's own surface vocabulary.
    expect(
      container.querySelector('[role="radiogroup"]')!.className,
    ).toContain(getSurfaceVariantClasses("outlined", "blue").split(" ")[0]);
  });

  it("merges className onto the card surface", () => {
    const { container } = render(<ActivityFeed items={items} className="feed-x" />);
    expect(container.querySelector(".feed-x")).toBeInTheDocument();
  });

  describe("header actions zone", () => {
    const zone = (
      <button type="button" aria-label="Export">
        Export
      </button>
    );

    it("takes the header's trailing slot", () => {
      render(<ActivityFeed items={items} actions={zone} />);
      const button = screen.getByRole("button", { name: "Export" });
      // The `ms-auto` wrapper is the link's own slot grammar.
      expect(button.closest("div")!.className).toContain("ms-auto");
    });

    it("the zone wins the slot when both it and the link are given", () => {
      render(
        <ActivityFeed
          items={items}
          linkLabel="Full audit log"
          onLink={vi.fn()}
          actions={zone}
        />,
      );
      expect(screen.getByRole("button", { name: "Export" })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Full audit log/ }),
      ).not.toBeInTheDocument();
    });

    it("yields the slot while loading, like the link does", () => {
      render(<ActivityFeed items={items} actions={zone} loading />);
      expect(screen.queryByRole("button", { name: "Export" })).not.toBeInTheDocument();
    });
  });
  it("keeps the row rhythm while loading", () => {
    const { container } = render(<ActivityFeed items={items} title="Deploy stream" loading hasMore onLoadMore={vi.fn()} />);
    expect(screen.getByText("Deploy stream")).toBeInTheDocument();
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
    expect(screen.queryByText(/rotated the signing keys/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Load more/ })).not.toBeInTheDocument();
  });

  describe("controlsTone", () => {
    const withControls: Partial<ActivityFeedProps> = {
      tag: "t",
      linkLabel: "Full audit log",
      onLink: vi.fn(),
      hasMore: true,
      onLoadMore: vi.fn(),
      filters: [{ label: "Alerts", value: "alerts" }],
    };

    it("inherits the controls' own defaults on an untoned card", () => {
      const { container } = render(<ActivityFeed items={items} {...withControls} />);
      const blue = getButtonColorClasses("outline", "blue").split(" ")[0];
      expect(screen.getByRole("button", { name: /Load more/ }).className).toContain(blue);
      expect(container.innerHTML).toContain("bg-blue-50");
    });

    it("dresses the filter, both buttons and the pill in the chosen tone", () => {
      const { container } = render(
        <ActivityFeed items={items} {...withControls} controlsTone="amber" />,
      );
      const amber = getButtonColorClasses("outline", "amber").split(" ")[0];
      expect(screen.getByRole("button", { name: /Load more/ }).className).toContain(amber);
      expect(screen.getByRole("button", { name: /Full audit log/ }).className).toContain(amber);
      expect(container.querySelector('[role="radiogroup"]')!.outerHTML).toContain("amber");
      expect(container.innerHTML).toContain("bg-amber-50");
    });

    it("wins over the card's own tone", () => {
      render(
        <ActivityFeed items={items} {...withControls} tone="violet" controlsTone="amber" />,
      );
      const amber = getButtonColorClasses("outline", "amber").split(" ")[0];
      const btn = screen.getByRole("button", { name: /Load more/ });
      expect(btn.className).toContain(amber);
      expect(btn.className).not.toContain("violet");
    });

    it("can be deliberately grey with an explicit neutral", () => {
      render(<ActivityFeed items={items} {...withControls} controlsTone="neutral" />);
      const grey = getButtonColorClasses("outline", "neutral").split(" ")[0];
      expect(screen.getByRole("button", { name: /Load more/ }).className).toContain(grey);
    });

    it("filterTone moves only the filter", () => {
      const { container } = render(
        <ActivityFeed items={items} {...withControls} controlsTone="amber" filterTone="emerald" />,
      );
      expect(container.querySelector('[role="radiogroup"]')!.outerHTML).toContain("emerald");
      const btn = screen.getByRole("button", { name: /Load more/ });
      expect(btn.className).toContain(getButtonColorClasses("outline", "amber").split(" ")[0]);
      expect(btn.className).not.toContain("emerald");
    });

    it("filterTone reaches the filter on an untoned card, leaving the buttons default", () => {
      const { container } = render(
        <ActivityFeed items={items} {...withControls} filterTone="rose" />,
      );
      expect(container.querySelector('[role="radiogroup"]')!.outerHTML).toContain("rose");
      expect(screen.getByRole("button", { name: /Load more/ }).className).toContain(
        getButtonColorClasses("outline", "blue").split(" ")[0],
      );
    });
  });

  /**
   * The two state hues. The point of each: a row may rest in neutral ink and
   * still answer the pointer, and still be the current one, in a colour the
   * caller names — with `rowVariant` and `rowTone` untouched. The hue chains
   * live in `Panel`; what these tests lock is that the feed *reaches* them,
   * that a row beats the feed, and that the follow belongs to the state and
   * not to the hue.
   */
  describe("row hover and selection hues", () => {
    const tokens = (el: HTMLElement) => el.className.split(/\s+/);
    const rows = (container: HTMLElement) =>
      Array.from(container.querySelectorAll<HTMLElement>("li > section"));
    // Hover classes only exist on a row that can be hovered, so every row here
    // carries the card action — `isHoverable` follows `onClick`.
    const row = (id: string, extra: Partial<ActivityFeedItem> = {}): ActivityFeedItem => ({
      id,
      title: `row ${id}`,
      timestamp: "now",
      onClick: () => {},
      ...extra,
    });
    const subRow = (container: HTMLElement) =>
      container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
    /**
     * A row's states are painted through the theme's `--ui-surface-color` /
     * `--ui-surface-alpha` pair (a plain `hover:bg-*` left outside that call
     * would fight `ui-surface-fill` for `background-color`), and the rim is the
     * shared `outline-{hue}-{step}` token. So a hue is read off the variable or
     * the rim, and the *step* is left out of the assertion: which rung the
     * pointer lands on is the theme's measured business, not the feed's, and
     * `themeSafelist.test.ts` is what proves the class exists at all.
     */
    const hueIn = (cls: string) => cls.match(/--color-([a-z]+)-/)?.[1] ?? null;
    const pointerHues = (el: HTMLElement) =>
      [...new Set(tokens(el).filter((c) => /^(dark:)?hover:\[--ui-surface-color:/.test(c)).map(hueIn))];
    const pressedHues = (el: HTMLElement) =>
      [...new Set(tokens(el).filter((c) => /^(dark:)?active:\[--ui-surface-color:/.test(c)).map(hueIn))];
    /** The hue the chosen state's fill wears — the resting pair, no variant. */
    const fillHues = (el: HTMLElement) =>
      [...new Set(tokens(el).filter((c) => /^(dark:)?\[--ui-surface-color:/.test(c)).map(hueIn))];
    /** The hue the chosen state's 2px inset rim wears. */
    const rimHue = (el: HTMLElement) =>
      tokens(el)
        .map((c) => c.match(/^outline-([a-z]+)-\d+$/)?.[1])
        .find((h): h is string => typeof h === "string") ?? null;

    it("hovers a neutral row in the hue the feed names", () => {
      const { container } = render(<ActivityFeed items={[row("a")]} rowHoverTone="cyan" />);
      const section = rows(container)[0]!;
      expect(pointerHues(section)).toEqual(["cyan"]);
      expect(pressedHues(section)).toEqual(["cyan"]);
      // The resting surface is untouched: no hue, no fill — `rowTone` never
      // moved, which is the whole point of asking for a hover hue alone.
      expect(fillHues(section)).toEqual([]);
    });

    it("names no hue and keeps the neutral veil, exactly as before", () => {
      const { container } = render(<ActivityFeed items={[row("a")]} />);
      const section = rows(container)[0]!;
      expect(pointerHues(section)).toEqual([]);
      // The untinted answer is the veil Panel lays down for a hueless surface;
      // it is an overlay child, not the row's own class.
      expect(container.innerHTML).toContain("group-hover:bg-black/[0.045]");
    });

    it("prefers a row's own hover hue to the feed's", () => {
      const { container } = render(
        <ActivityFeed items={[row("a", { hoverTone: "lime" })]} rowHoverTone="cyan" />,
      );
      expect(pointerHues(rows(container)[0]!)).toEqual(["lime"]);
    });

    it("dresses the chosen row's rim and fill in the hue the feed names", () => {
      const { container } = render(
        <ActivityFeed items={[row("a", { active: true })]} rowActiveTone="amber" />,
      );
      const chosen = rows(container)[0]!;
      expect(chosen.getAttribute("data-active")).toBe("true");
      expect(rimHue(chosen)).toBe("amber");
      expect(tokens(chosen)).toEqual(
        expect.arrayContaining(["outline-2", "-outline-offset-2", "dark:outline-amber-400"]),
      );
      expect(fillHues(chosen)).toEqual(["amber"]);
    });

    it("prefers a row's own active hue to the feed's", () => {
      const { container } = render(
        <ActivityFeed
          items={[row("a", { active: true, activeTone: "emerald" })]}
          rowActiveTone="amber"
        />,
      );
      const chosen = rows(container)[0]!;
      expect(rimHue(chosen)).toBe("emerald");
      expect(fillHues(chosen)).toEqual(["emerald"]);
    });

    it("follows the selection into the hover for the chosen row alone", () => {
      const { container } = render(
        <ActivityFeed items={[row("a", { active: true }), row("b")]} rowActiveTone="amber" />,
      );
      const [chosen, neighbour] = rows(container);
      // The chosen row previews what it already is…
      expect(pointerHues(chosen!)).toEqual(["amber"]);
      // …and the gate holds: a hue is not a state, so the neighbour the feed
      // handed the same `activeTone` never wears it. The rule lives in Panel
      // (`active ? activeTone : undefined`); this is the feed's lock on it, so
      // a future tidy-up cannot fold the follow back onto the hue.
      expect(pointerHues(neighbour!)).toEqual([]);
    });

    it("lets an explicit hover hue outrank the follow", () => {
      const { container } = render(
        <ActivityFeed
          items={[row("a", { active: true, hoverTone: "lime" })]}
          rowActiveTone="amber"
        />,
      );
      const chosen = rows(container)[0]!;
      expect(pointerHues(chosen)).toEqual(["lime"]);
      expect(rimHue(chosen)).toBe("amber");
    });

    it("keeps the attention glow in its own hue once the selection has one", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            row("a", { active: true, attention: true, attentionTone: "rose" }),
          ]}
          rowActiveTone="cyan"
        />,
      );
      const chosen = rows(container)[0]!;
      // Two states, two messages, two hues — which is what `pulseTone` exists
      // to license. Without it the glow would ride `activeHue` and the
      // selection hue would have repainted the urgency call.
      expect(chosen.className).toContain("panel-pulse");
      expect(rimHue(chosen)).toBe("cyan");
      expect(chosen.style.getPropertyValue("--panel-glow")).toBe("var(--color-rose-500)");
      expect(chosen.style.getPropertyValue("--panel-glow-dark")).toBe("var(--color-rose-300)");
    });

    it("keeps a pulsing row's glow out of a selection hue it never holds", () => {
      // The gate has a second half. Panel's `activeHue` feeds the glow as well
      // as the rim, and *that* chain is not gated on `active` — so handing the
      // feed's selection hue to every row painted every urgency call in it
      // (found in the browser, not in jsdom: a hue is only seen where it is
      // painted). The hue belongs to the row that holds the state.
      const { container } = render(
        <ActivityFeed
          items={[row("a", { active: true }), row("b", { attention: true })]}
          rowActiveTone="amber"
        />,
      );
      const [chosen, pulsing] = rows(container);
      expect(rimHue(chosen!)).toBe("amber");
      expect(pulsing!.className).toContain("panel-pulse");
      // Unnamed attention keeps the hue its own tone gives it — the neutral
      // card's blue floor — rather than the colour of somebody else's state.
      expect(pulsing!.style.getPropertyValue("--panel-glow")).toContain("blue");
      expect(pulsing!.style.getPropertyValue("--panel-glow")).not.toContain("amber");
    });

    it("walks the hover hue down into the sub-rows, under every closer call", () => {
      const renderFeed = (sub: ActivityFeedSubItem, parent: Partial<ActivityFeedItem> = {}) =>
        render(
          <ActivityFeed
            items={[{ id: "p", title: "parent", timestamp: "now", subItems: [sub], ...parent }]}
            rowHoverTone="cyan"
          />,
        );
      // The feed's hue reaches past the disclosure.
      expect(tokens(subRow(renderFeed({ title: "sub" }).container))).toEqual(
        expect.arrayContaining(["hover:bg-cyan-500/15", "dark:hover:bg-cyan-500/20"]),
      );
      // The parent row's hue sits above it…
      expect(tokens(subRow(renderFeed({ title: "sub" }, { hoverTone: "lime" }).container))).toContain(
        "hover:bg-lime-500/15",
      );
      // …and the sub's own hue beats both.
      const own = subRow(
        renderFeed({ title: "sub", hoverTone: "amber" }, { hoverTone: "lime" }).container,
      );
      expect(tokens(own)).toContain("hover:bg-amber-500/15");
      expect(tokens(own.querySelector<HTMLElement>("span:first-child")!)).toContain(
        "group-hover:bg-amber-500",
      );
    });
  });

  describe("infinite loading (loadMode)", () => {
    it("watches a sentinel inside the capped body instead of a button", () => {
      render(
        <ActivityFeed items={items} maxHeight={240} hasMore onLoadMore={vi.fn()} />,
      );
      // Infinite is the default: no button tail, but a live observer.
      expect(screen.queryByRole("button", { name: /Load more/ })).toBeNull();
      expect(observers.length).toBeGreaterThan(0);
    });

    it("requests the next page when the sentinel is reached", async () => {
      const onLoadMore = vi.fn(async () => {});
      render(
        <ActivityFeed items={items} maxHeight={240} hasMore onLoadMore={onLoadMore} />,
      );
      await act(async () => {
        observers[observers.length - 1].trigger(true);
      });
      await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    });

    it("keeps the explicit button tail in loadMode=\"button\"", () => {
      render(
        <ActivityFeed
          items={items}
          maxHeight={240}
          hasMore
          loadMode="button"
          onLoadMore={vi.fn()}
        />,
      );
      expect(screen.getByRole("button", { name: /Load more/ })).toBeInTheDocument();
      expect(observers.length).toBe(0);
    });

    it("degrades to the button when scroll mode has no capped body", () => {
      render(<ActivityFeed items={items} hasMore onLoadMore={vi.fn()} />);
      expect(screen.getByRole("button", { name: /Load more/ })).toBeInTheDocument();
      expect(observers.length).toBe(0);
    });

    it("offers a retry on a rejected page, not silence", async () => {
      const onLoadMore = vi.fn(async () => {
        throw new Error("boom");
      });
      const { container } = render(
        <ActivityFeed items={items} maxHeight={240} hasMore onLoadMore={onLoadMore} />,
      );
      await act(async () => {
        observers[observers.length - 1].trigger(true);
      });
      await waitFor(() =>
        expect(container.querySelector('[data-slot="activity-feed-scroll-error"]')).not.toBeNull(),
      );
      fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
      await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(2));
    });
  });

  describe("scrollable body (maxHeight)", () => {
    it("renders the full list without a scroller by default", () => {
      const { container } = render(<ActivityFeed items={items} />);
      expect(container.querySelector('[data-slot="scrollarea"]')).toBeNull();
      expect(container.querySelectorAll("li").length).toBe(items.length);
    });

    it("caps the body, scrolls the rows and keeps Load more pinned outside", () => {
      const { container } = render(
        <ActivityFeed items={items} maxHeight={240} hasMore loadMode="button" onLoadMore={vi.fn()} />,
      );
      const frame = container.querySelector('[data-slot="scrollarea"]') as HTMLElement;
      const viewport = container.querySelector('[data-slot="scrollarea-viewport"]');
      expect(frame).not.toBeNull();
      expect(frame.style.maxHeight).toBe("240px");
      expect(viewport!.querySelector("li")).not.toBeNull();
      // The tail button must survive the scroll — it is the reason for it.
      expect(
        screen.getByRole("button", { name: /Load more/ }).closest('[data-slot="scrollarea"]'),
      ).toBeNull();
    });

    it("accepts any CSS length", () => {
      const { container } = render(<ActivityFeed items={items} maxHeight="18rem" />);
      expect(
        (container.querySelector('[data-slot="scrollarea"]') as HTMLElement).style.maxHeight,
      ).toBe("18rem");
    });

    it("insets the rows so the hover wash breathes and the bar has a gutter", () => {
      // The template row's Panel carries the inset — `xs` padding, so text
      // never touches the wash edge. That padding is also the overlay
      // thumb's lane (the 4px thumb rides 3px inside the frame, under the
      // 8px inset), which is why the feed refunds `ScrollArea`'s own lane
      // with `gutter={false}`: the rows keep an even inset on both edges
      // while the bar is up instead of paying a second 10px on the right.
      const { container } = render(<ActivityFeed items={items} maxHeight={240} />);
      const panel = container.querySelector("li > section") as HTMLElement;
      expect(panel.className).toContain("p-2");
      expect(container.innerHTML).not.toContain("mask-image");
    });

    it("follows countLabel for the header count — worded, wordless, or gone", () => {
      const items = [
        { id: "a", title: "one", timestamp: "now" },
        { id: "b", title: "two", timestamp: "now" },
      ];
      const headerText = (container: HTMLElement) =>
        container.querySelector("h3")!.parentElement!.textContent;
      const { container, rerender } = render(<ActivityFeed title="Feed" items={items} />);
      // The feed's own noun agrees with the count it draws, not with a
      // `totalCount` it was never given.
      expect(headerText(container)).toContain("2 events");
      rerender(<ActivityFeed title="Feed" items={items} countLabel="pod restart" />);
      // The caller's noun rides verbatim — the kit does not pluralise what
      // it did not choose.
      expect(headerText(container)).toContain("2 pod restart");
      rerender(<ActivityFeed title="Feed" items={items} countLabel="" />);
      expect(headerText(container)).toMatch(/(^|\D)2(\D|$)/);
      expect(headerText(container)).not.toContain("event");
      rerender(<ActivityFeed title="Feed" items={items} countLabel={false} />);
      // Hidden means gone — no invisible placeholder, no layout slot.
      expect(headerText(container)).toBe("Feed");
    });

    it("hands an active row the selection rim and an attention row the pulse", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            { id: "a", title: "current", timestamp: "now", active: true },
            { id: "b", title: "urgent", timestamp: "now", attention: true },
            { id: "c", title: "plain", timestamp: "now" },
          ]}
        />,
      );
      const panels = Array.from(container.querySelectorAll("li > section")) as HTMLElement[];
      // Untinted rows activate on the kit's blue floor; the rim is the
      // shared outline token, so it never fights the variant's widths.
      expect(panels[0].getAttribute("data-active")).toBe("true");
      expect(panels[0].className).toMatch(/outline-2/);
      expect(panels[0].className).toMatch(/outline-blue-500/);
      expect(panels[1].className).toContain("panel-pulse");
      expect(panels[1].style.getPropertyValue("--panel-glow")).toBe("var(--color-blue-500)");
      expect(panels[2].className).not.toContain("panel-pulse");
      expect(panels[2].getAttribute("data-active")).toBeNull();
    });

    it("lets attentionTone move the state hue, rim and glow together", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "a",
              title: "current",
              timestamp: "now",
              active: true,
              attention: true,
              attentionTone: "amber",
            },
          ]}
        />,
      );
      const row = container.querySelector("li > section") as HTMLElement;
      // One hue for both states — the Panel's `borderColor ?? tone` rule
      // its row Panel wears, so a selected-and-pulsing row always agrees.
      expect(row.className).toMatch(/outline-amber-500/);
      expect(row.style.getPropertyValue("--panel-glow")).toBe("var(--color-amber-500)");
      expect(row.style.getPropertyValue("--panel-glow-dark")).toBe("var(--color-amber-300)");
    });

    it("swaps the list dividers for vertical air when rows carry a surface", () => {
      const plain = render(<ActivityFeed items={items} />);
      const tight = plain.container.querySelector("ol") as HTMLElement;
      expect(tight.className).toContain("divide-y");
      expect(tight.className).not.toContain("space-y");

      const styled = render(<ActivityFeed items={items} rowVariant="elevated" />);
      const gapped = styled.container.querySelector("ol") as HTMLElement;
      expect(gapped.className).not.toContain("divide-y");
      expect(gapped.className).toContain("space-y-2");
    });

    it("leaves the rows on the corner scale's xs step and lets rowCorner move them", () => {
      const plain = render(<ActivityFeed items={items} />);
      // The scale's `rounded` step is the class Tailwind calls `rounded-sm`.
      expect(
        (plain.container.querySelector("li > section") as HTMLElement).className,
      ).toContain("rounded-sm");

      const sharp = render(<ActivityFeed items={items} rowCorner="none" />);
      expect(
        (sharp.container.querySelector("li > section") as HTMLElement).className,
      ).toContain("rounded-none");
    });

    it("drives the row Panel with rowVariant/rowTone, inheriting the card tone by default", () => {
      const styled = render(<ActivityFeed items={items} rowVariant="glass" />);
      const panel = styled.container.querySelector("li > section") as HTMLElement;
      expect(panel.className).toContain("backdrop-blur"); // glass, not the default `none`

      // A row tone that does not follow the card, on the plain variant —
      // glass composites its own way and carries no surface-color token.
      const toned = render(<ActivityFeed items={items} rowTone="rose" />);
      const tonePanel = toned.container.querySelector("li > section") as HTMLElement;
      expect(/--ui-surface-color:var\(--color-rose/.test(tonePanel.className)).toBe(true);
    });

    it("inherits the card's tone on the rows when rowTone is unset", () => {
      const { container } = render(<ActivityFeed items={items} tone="blue" />);
      const panel = container.querySelector("li > section") as HTMLElement;
      expect(panel.className).not.toContain("backdrop-blur"); // default `none`
      expect(/--ui-surface-color:var\(--color-blue/.test(panel.className)).toBe(true);
    });

    it("makes a row with onClick activatable, with the Panel's hover grammar", () => {
      const onClick = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[
            { id: "a", title: "did a thing", timestamp: "now", onClick },
            { id: "b", title: "plain", timestamp: "now" },
          ]}
        />,
      );
      // The row is a Panel now: the section is the surface, the affordance
      // and the a11y node — role, tabIndex, the guarded click and the
      // toned hover wash all come from the Panel API.
      const panelA = container.querySelectorAll("li > section")[0] as HTMLElement;
      const panelB = container.querySelectorAll("li > section")[1] as HTMLElement;
      fireEvent.click(panelA);
      expect(onClick).toHaveBeenCalledTimes(1);
      // A row-activated control is keyboard-reachable too.
      expect(panelA.getAttribute("role")).toBe("button");
      expect(panelA.getAttribute("tabindex")).toBe("0");
      fireEvent.keyDown(panelA, { key: "Enter" });
      expect(onClick).toHaveBeenCalledTimes(2);
      expect(panelA.className).toContain("cursor-pointer");
      expect(panelB.className).not.toContain("cursor-pointer");
      expect(panelB.getAttribute("role")).toBeNull();
    });

    it("scrolls the skeleton too, so loading never resizes the card", () => {
      const { container } = render(<ActivityFeed items={items} maxHeight={240} loading />);
      const viewport = container.querySelector('[data-slot="scrollarea-viewport"]');
      expect(viewport!.querySelector(".animate-pulse")).not.toBeNull();
    });
  });

  describe("row raised surface", () => {
    it("lifts every row off a matching ground with rowRaisedSurface", () => {
      // The reported case: a `none` card on a neutral ground, rows toned in zinc.
      // A toned `none` row paints only the tone's `subtleBg` — `zinc-50/80` on
      // white — so without the step it is invisible; with it, every row wears the
      // ladder's own first wash, in both schemes.
      const lifted = render(
        <ActivityFeed items={items} variant="none" tone="none" rowTone="zinc" rowRaisedSurface />,
      );
      const rows = [...lifted.container.querySelectorAll("li > section")];
      expect(rows.length).toBeGreaterThan(1);
      for (const row of rows) {
        const wash = row.querySelector(":scope > [data-nested-panel-wash]");
        expect(wash?.className).toContain("bg-black/[0.04]");
        expect(wash?.className).toContain("dark:bg-white/[0.04]");
      }

      // The ask is what puts it there — the same feed, prop off, rows flat again.
      const flat = render(
        <ActivityFeed items={items} variant="none" tone="none" rowTone="zinc" />,
      );
      expect(flat.container.querySelector("li > section [data-nested-panel-wash]")).toBeNull();
    });

    it("keeps the card's raisedSurface on the card and off the rows", () => {
      // The two asks are independent, and this is the Vue wiring that used to
      // couple them: lifting the card must never decide whether its rows read.
      const { container } = render(
        <ActivityFeed items={items} variant="tonal" tone="neutral" raisedSurface />,
      );
      const card = container.querySelector("section") as HTMLElement;
      expect(
        card.querySelector(":scope > [data-nested-panel-wash]")?.className,
      ).toContain("bg-black/[0.04]");
      expect(container.querySelector("li > section [data-nested-panel-wash]")).toBeNull();

      const lifted = render(
        <ActivityFeed items={items} variant="tonal" tone="neutral" rowRaisedSurface />,
      );
      const liftedCard = lifted.container.querySelector("section") as HTMLElement;
      expect(liftedCard.querySelector(":scope > [data-nested-panel-wash]")).toBeNull();
      expect(
        lifted.container
          .querySelector("li > section > [data-nested-panel-wash]")
          ?.classList.contains("bg-black/[0.04]"),
      ).toBe(true);
    });

    it("names nothing by default, so no row carries a wash", () => {
      // The byte-identical-default proof: a feed that names neither prop renders
      // the tree it always did — the ladder's overlay appears nowhere.
      const { container } = render(<ActivityFeed items={items} />);
      expect(container.querySelector("[data-nested-panel-wash]")).toBeNull();
    });

    it("steps the rows on a tinted rowVariant too — the boolean is not none-specific", () => {
      // The variant rule lives in the ladder, not the feed; this only proves the
      // feed hands the ask to the row Panel whatever variant the rows wear.
      const { container } = render(
        <ActivityFeed items={items} rowVariant="tonal" rowRaisedSurface />,
      );
      expect(
        container
          .querySelector("li > section > [data-nested-panel-wash]")
          ?.classList.contains("bg-black/[0.04]"),
      ).toBe(true);
    });
  });

  describe("item accent bar", () => {
    /**
     * `accentBar` is `Panel`'s prop, handed to the row's own Panel: the feed adds
     * no element of its own, so these pin the *wiring* — who gets a bar, and what
     * the bar still lets the row keep. `Panel.test.tsx`'s "the accentBar edge"
     * suite owns the bar's internals.
     */
    const barsOf = (scope: ParentNode, row?: Element | null) =>
      [...(row ?? scope).querySelectorAll("[data-accent-bar]")];
    const dotOf = (row: Element | null) =>
      row?.querySelector('span[class*="size-2"][class*="rounded-full"]') ?? null;
    const rowAt = (container: HTMLElement, index: number) =>
      container.querySelectorAll("li > section")[index] ?? null;

    it("names nothing by default, so no row carries a bar", () => {
      // The byte-identical guarantee: a feed whose items name no edge renders the
      // tree it always did — and the element appears nowhere, not even on the
      // rows that are clickable, active or pulsing.
      const { container } = render(<ActivityFeed items={items} />);
      expect(barsOf(container)).toHaveLength(0);

      const states = render(
        <ActivityFeed
          items={[
            { ...items[0], onClick: () => {}, active: true },
            { ...items[1], attention: true },
            items[2],
          ]}
        />,
      );
      expect(barsOf(states.container)).toHaveLength(0);
    });

    it("hands the bar to its own row's Panel, and to nobody else's", () => {
      const { container } = render(
        <ActivityFeed
          items={[items[0], { ...items[1], accentBar: "emerald" }, items[2]]}
        />,
      );
      const bars = barsOf(container);
      expect(bars).toHaveLength(1);

      const bar = bars[0];
      // The bar is the row's, not the feed's: it hangs off that row's Panel, and
      // `closest` proves it rather than assuming the document order.
      expect(bar.closest("li > section")).toBe(rowAt(container, 1));
      expect(bar).toHaveAttribute("aria-hidden", "true");
      const cls = bar.className.split(/\s+/);
      for (const c of ["pointer-events-none", "absolute", "inset-y-0", "left-0", "z-10"]) {
        expect(cls).toContain(c);
      }
      // The kit's canonical tone paint, from the value the item named — never a
      // shade of the row's `tone`, which for this item is `amber`.
      expect(cls).toContain("bg-emerald-500");
      expect(cls).toContain("dark:bg-emerald-400");
      expect(bar.className).not.toMatch(/bg-amber/);
    });

    it("is the edge, not the status: the dot keeps drawing", () => {
      // The whole point of the ask — the bar arrives *beside* the circle, so a
      // row that grows an edge loses the one glyph that already says its status.
      const { container } = render(
        <ActivityFeed items={[items[0], { ...items[1], accentBar: "emerald" }, items[2]]} />,
      );
      const row = rowAt(container, 1);
      expect(barsOf(container, row)).toHaveLength(1);
      const dot = dotOf(row);
      expect(dot).not.toBeNull();
      expect(dot!.className).toContain("size-2");
      expect(dot!.className).toContain("rounded-full");
      // The dot stays on the tone ladder: this item's own `amber`.
      expect(dot!.className).toContain("bg-amber-500");
    });

    it("still paints the edge of a row whose content is replaced", () => {
      // `body` swaps the row's content; the bar belongs to the Panel around it,
      // so a custom row is never the exception that quietly loses the feature.
      const { container } = render(
        <ActivityFeed
          items={[{ ...items[0], body: <span>entirely custom</span>, accentBar: "violet" }]}
        />,
      );
      const row = rowAt(container, 0);
      expect(row?.textContent).toContain("entirely custom");
      expect(dotOf(row)).toBeNull(); // the custom body owns the content, dot included
      expect(barsOf(container, row)).toHaveLength(1);
      expect(barsOf(container, row)[0].className).toContain("bg-violet-500");
    });

    it("stops at the row — a sub-row never grows an edge", () => {
      // Sub-rows are wash divs, not Panels, and the stepped sub-dot is their own
      // nesting grammar. The parent's bar must not leak into the region.
      const { container } = render(
        <ActivityFeed
          items={[
            {
              ...items[0],
              accentBar: "rose",
              subItems: [
                { title: "retry 1", description: "on the runner" },
                { title: "retry 2", description: "on the runner" },
              ],
            },
          ]}
        />,
      );
      expect(barsOf(container)).toHaveLength(1); // the row's, and only the row's
      const region = container.querySelector('[role="region"]');
      expect(region).not.toBeNull();
      expect(barsOf(container, region)).toHaveLength(0);
    });

    it("lets rowCorner weigh the bar, which is how we know the width is not hardcoded", () => {
      // 2px at the rows' `rounded` step, 6px at `rounded-lg`: the weight is
      // Panel's `getSurfaceEdgeAccentWidth(corner)` reading the row's corner, so
      // the bar and the row's radius cannot drift apart.
      const thin = render(<ActivityFeed items={[{ ...items[0], accentBar: "rose" }]} />);
      expect(barsOf(thin.container)[0].className).toContain("w-0.5");

      const heavy = render(
        <ActivityFeed items={[{ ...items[0], accentBar: "rose" }]} rowCorner="rounded-lg" />,
      );
      expect(barsOf(heavy.container)[0].className).toContain("w-1.5");
    });
  });

  describe("row kebab menu", () => {
    /**
     * `menu` is `PanelMenu` handed to the row's own Panel, so these pin the
     * *feed's* half: who gets a kebab, which slot the row's content ends up in
     * (the geometry the prop buys), and what a kebab press is forbidden to
     * touch. `Panel.test.tsx`'s "Panel — kebab menu" suite owns the trigger,
     * the popup defaults and `Menu`'s disclosure; re-asserting them here would
     * only duplicate a test that already fails when they drift.
     */
    const MENU = [
      { id: "view", label: "View deployment" },
      { id: "archive", label: "Archive", danger: true },
    ];
    const rowAt = (container: HTMLElement, index: number) =>
      container.querySelectorAll("li > section")[index] ?? null;
    const kebabIn = (row: Element | null) =>
      row?.querySelector("[data-panel-menu] button") ?? null;
    const kebabCount = (container: HTMLElement) =>
      container.querySelectorAll("[data-panel-menu]").length;
    /** Panel's title-row flex: copy column left, the kebab's own box right. */
    const kebabRowOf = (row: Element | null) =>
      kebabIn(row)?.closest("div[data-panel-menu]")?.parentElement ?? null;
    /**
     * The Panel content column — the flex item that would hold a body section
     * beside the header. `closest` on `gap-4` is the honest way to name it:
     * Panel puts the header stack inside its own `space-y-3` wrapper, so the
     * kebab row's parent is not the column.
     */
    const columnOf = (row: Element | null) =>
      kebabRowOf(row)?.closest("div.gap-4") ?? null;
    /** Panel's body section, named by the `pr-1` thumb-lane refund it carries. */
    const bodyOf = (row: Element | null) => row?.querySelector("div.pr-1") ?? null;
    /** The content line — found by its dot, so no id has to be guessed. */
    const contentOf = (row: Element | null) =>
      row?.querySelector('span[class*="size-2"][class*="rounded-full"]')
        ?.parentElement ?? null;

    it("names nothing by default, so no row grows a kebab", () => {
      // The byte-identical guarantee again: a feed whose items name no menu
      // writes no trigger anywhere — not on a clickable row, not on one that
      // opens, not on a custom body.
      const { container } = render(
        <ActivityFeed
          items={[
            { ...items[0], onClick: () => {} },
            { ...items[1], subItems: [{ title: "retry 1" }] },
            { ...items[2], body: <span>custom</span> },
          ]}
        />,
      );
      expect(kebabCount(container)).toBe(0);
    });

    it("hands the kebab to its own row's Panel, disclosure and all", () => {
      const { container } = render(
        <ActivityFeed
          items={[items[0], { ...items[1], menu: { items: MENU } }, items[2]]}
        />,
      );
      expect(kebabCount(container)).toBe(1);
      const row = rowAt(container, 1);
      const trigger = kebabIn(row);
      expect(trigger).not.toBeNull();
      // The name is the kit's one word for a kebab, and the disclosure ARIA is
      // `Menu`'s own clone — a feed-side aria here would mean the wiring
      // drifted into hand-rolled chrome.
      expect(trigger).toHaveAttribute("aria-haspopup", "menu");
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(trigger).toHaveAccessibleName("More options");
      expect(kebabIn(rowAt(container, 0))).toBeNull();
      expect(kebabIn(rowAt(container, 2))).toBeNull();
    });

    it("shares the row's line instead of taking a line of its own", () => {
      // The geometry the prop exists to buy. A plain `menu` on a title-less
      // Panel takes Panel's header-block corner — a 28px button on its own row
      // above the dot — so this pins the opposite: the content and the dots are
      // siblings of one flex row, and the row's column holds nothing else.
      const { container } = render(
        <ActivityFeed items={[{ ...items[0], menu: { items: MENU } }]} />,
      );
      const row = rowAt(container, 0);
      const header = kebabRowOf(row);
      expect(header).not.toBeNull();
      for (const c of ["flex", "items-start", "justify-between"]) {
        expect(header!.className).toContain(c);
      }
      // Copy left, kebab right — the title's own text lives in the same flex
      // row as the dots, which is what "no extra row height" means here.
      expect(header!.textContent).toContain("deployed the release");
      expect(header!.textContent).toContain("3m ago");
      // And the empty-body trap: a kebab row with nothing under it holds its
      // header alone. A body section — even an empty one, which a two-null
      // `children` array would have produced — would put the content column's
      // `gap-4` 16px under the row for no reason at all.
      expect(bodyOf(row)).toBeNull();
      expect(columnOf(row)!.children).toHaveLength(1);
    });

    it("leaves a kebab-less row on the tree it always had", () => {
      // The other half of the switch: the content stays in the Panel's body
      // (behind the body's `pr-1` thumb-lane refund), with no header at all and
      // no `data-panel-menu` anywhere near it.
      const { container } = render(<ActivityFeed items={[items[0]]} />);
      const row = rowAt(container, 0);
      expect(kebabIn(row)).toBeNull();
      const content = contentOf(row);
      expect(content).not.toBeNull();
      expect(content!.className).toContain("gap-3");
      expect(content!.closest("[data-panel-menu]")).toBeNull();
      // The body wrapper is the row's only column child, and the content sits
      // inside it — the body, not a header.
      const body = bodyOf(row);
      expect(body).not.toBeNull();
      expect(body!.contains(content)).toBe(true);
    });

    it("opens its rows under the dots and routes activation through onSelect", () => {
      const onSelect = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[{ ...items[0], menu: { items: MENU, onSelect } }]}
        />,
      );
      const trigger = kebabIn(rowAt(container, 0))!;
      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      // The popup is a portal on `document.body` — `screen` reaches it, the
      // row's own subtree cannot, which is why the feed never had to carve out
      // a stacking context of its own.
      expect(
        screen.getByRole("menuitem", { name: "Archive" }),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole("menuitem", { name: "Archive" }));
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ id: "archive" }),
      );
      expect(screen.queryByRole("menu")).toBeNull();
    });

    it("never activates the row's own action", () => {
      const onClick = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[
            {
              ...items[0],
              onClick,
              menu: { items: MENU },
            },
          ]}
        />,
      );
      const row = rowAt(container, 0)!;
      fireEvent.click(kebabIn(row)!);
      expect(onClick).not.toHaveBeenCalled();
      expect(
        screen.getByRole("menuitem", { name: "View deployment" }),
      ).toBeInTheDocument();
      expect(onClick).not.toHaveBeenCalled();
    });

    it("never folds the row's disclosure", () => {
      // The other mode, and the one that can silently break: with no
      // `onClick` the toggle *is* the Panel's card action, so an unguarded
      // kebab press would fold the region the reader is looking at while they
      // reach for the dots. The guard is section-scoped, so it covers both.
      const { container } = render(
        <ActivityFeed
          items={[
            {
              ...items[0],
              subItems: [{ title: "rolled 4 pods" }],
              menu: { items: MENU },
            },
          ]}
        />,
      );
      const row = rowAt(container, 0)!;
      expect(row).toHaveAttribute("aria-expanded", "false"); // the row is the toggle
      fireEvent.click(row);
      expect(row).toHaveAttribute("aria-expanded", "true");
      fireEvent.click(kebabIn(row)!);
      expect(
        screen.getByRole("menuitem", { name: "View deployment" }),
      ).toBeInTheDocument();
      expect(row).toHaveAttribute("aria-expanded", "true");
      // Escape closes the popup and still touches no row state.
      fireEvent.keyDown(
        screen.getByRole("menuitem", { name: "View deployment" }),
        { key: "Escape" },
      );
      expect(screen.queryByRole("menu")).toBeNull();
      expect(row).toHaveAttribute("aria-expanded", "true");
    });

    it("keeps one row's kebab out of another's popup", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            { ...items[0], menu: { items: [{ id: "a", label: "Row one" }] } },
            { ...items[1], menu: { items: [{ id: "b", label: "Row two" }] } },
          ]}
        />,
      );
      const first = kebabIn(rowAt(container, 0))!;
      const second = kebabIn(rowAt(container, 1))!;
      fireEvent.click(first);
      expect(first).toHaveAttribute("aria-expanded", "true");
      expect(second).toHaveAttribute("aria-expanded", "false");
      expect(screen.getAllByRole("menu")).toHaveLength(1);
      expect(screen.queryByRole("menuitem", { name: "Row two" })).toBeNull();
    });

    it("takes the caller's name and trigger escape hatch", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              ...items[0],
              menu: {
                items: MENU,
                triggerLabel: "Deployment actions",
                triggerProps: { className: "row-kebab" },
              },
            },
          ]}
        />,
      );
      const trigger = kebabIn(rowAt(container, 0))!;
      expect(trigger).toHaveAccessibleName("Deployment actions");
      expect(trigger.className).toContain("row-kebab");
      // `triggerLabel` is Panel's, disclosure is Menu's clone and lands last:
      // a caller's escape hatch can never silence the popup.
      expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    });

    it("dresses its own popup, independently of the card and the row", () => {
      // The row's popup vocabulary is its own: `MenuProps` picks `variant` and
      // `tone` off `PanelProps`, but a row naming them dresses the popup only —
      // the row surface keeps `rowVariant`, which here is the feed's default.
      const { container } = render(
        <ActivityFeed
          items={[{ ...items[0], menu: { items: MENU, variant: "tonal", tone: "blue" } }]}
          rowVariant="elevated"
        />,
      );
      fireEvent.click(kebabIn(rowAt(container, 0))!);
      const surface = screen.getByRole("menu").closest("section")!;
      expect(surface).toHaveAttribute("data-variant", "tonal");
      expect(surface).toHaveAttribute("data-tone", "blue");
      expect(rowAt(container, 0)!.className).toContain("shadow");
    });

    it("rides a custom body too — the kebab is chrome, not content", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            { ...items[0], body: <span>entirely custom</span>, menu: { items: MENU } },
          ]}
        />,
      );
      const row = rowAt(container, 0);
      expect(row?.textContent).toContain("entirely custom");
      expect(kebabIn(row)).not.toBeNull();
      // The custom node owns the content line; the dots sit beside it, so the
      // `body` escape hatch never quietly loses the feature.
      expect(kebabRowOf(row)!.textContent).toContain("entirely custom");
    });

    it("keeps the disclosure region beside the kebab and still folds with it", () => {
      // The kebab case makes the sub-row region the body's only child, so this
      // is where an empty-body or a lost `aria-controls` would surface.
      const { container } = render(
        <ActivityFeed
          items={[
            {
              ...items[0],
              menu: { items: MENU },
              subItems: [
                { title: "rolled 4 pods", timestamp: "58m ago" },
                { title: "rolled 3 pods", timestamp: "57m ago" },
              ],
            },
          ]}
        />,
      );
      const row = rowAt(container, 0)!;
      const column = columnOf(row)!;
      expect(column.children).toHaveLength(2); // header line, then the region
      const controls = row.getAttribute("aria-controls")!;
      const region = container.querySelector(`#${CSS.escape(controls)}`);
      expect(region).not.toBeNull();
      expect(row).toHaveAttribute("aria-expanded", "false");
      expect(region).toHaveAttribute("aria-hidden", "true");
      fireEvent.click(row);
      expect(row).toHaveAttribute("aria-expanded", "true");
      expect(region).not.toHaveAttribute("aria-hidden");
      expect(region!.textContent).toContain("rolled 4 pods");
      expect(region!.textContent).toContain("rolled 3 pods");
    });

    it("opens a controlled popup without being asked", () => {
      const { container } = render(
        <ActivityFeed items={[{ ...items[0], menu: { items: MENU, open: true } }]} />,
      );
      expect(kebabIn(rowAt(container, 0))).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      expect(
        screen.getByRole("menuitem", { name: "Archive" }),
      ).toBeInTheDocument();
    });

    // ---- the row's own control scale ------------------------------------------------

    /**
     * Menu's row density as tokens, not as a className substring: `"py-1.5"`
     * contains `"py-1"`, so a substring check lets the sm set satisfy an xs
     * assertion and the size suite quietly passes the wrong scale.
     * `rowSizes` (`Menu.tsx:24`) is xs `py-1`, sm `py-1.5`, md `py-2 text-sm`,
     * lg `py-2.5 text-base`.
     */
    const popupTokens = (label: string) =>
      screen.getByRole("menuitem", { name: label }).className.split(" ");
    const sizeOf = (el: Element | null) => el?.getAttribute("data-size") ?? null;

    it("rests the row's dots at the feed's own xs", () => {
      // Panel's card rest is `sm`; a feed row is denser than a card and says
      // so. The trigger's box is the row Panel's `size`, which the feed pins
      // to `xs` unless the item names otherwise — the same 28px handle a
      // caller's own `actions` trigger already wears beside the timestamp.
      const { container } = render(
        <ActivityFeed items={[{ ...items[0], menu: { items: MENU } }]} />,
      );
      expect(sizeOf(kebabIn(rowAt(container, 0)))).toBe("xs");
    });

    it("lifts the dots and their popup together on the row's own size", () => {
      // One word from the caller, and the handle and the thing it opens read
      // as one object: `sm` takes the dots to 32px and their rows off the
      // resting xs density.
      const { container } = render(
        <ActivityFeed
          items={[{ ...items[0], size: "sm", menu: { items: MENU } }]}
        />,
      );
      const row = rowAt(container, 0);
      fireEvent.click(kebabIn(row)!);
      expect(sizeOf(kebabIn(row))).toBe("sm");
      const tokens = popupTokens("View deployment");
      expect(tokens).toContain("py-1.5");
      expect(tokens).not.toContain("py-1");
    });

    it("keeps the popup's size the popup's decision", () => {
      // The row named `sm` for its handle; the caller named `md` for the rows,
      // and that is what the rows get. The trigger is untouched by a popup
      // decision — the two halves stay separable in both directions.
      const { container } = render(
        <ActivityFeed
          items={[{ ...items[0], size: "sm", menu: { items: MENU, size: "md" } }]}
        />,
      );
      const row = rowAt(container, 0);
      fireEvent.click(kebabIn(row)!);
      expect(sizeOf(kebabIn(row))).toBe("sm");
      const tokens = popupTokens("View deployment");
      expect(tokens).toContain("py-2");
      expect(tokens).toContain("text-sm");
      expect(tokens).not.toContain("py-1.5");
    });

    it("lets menu.triggerSize step the dots off the row's size", () => {
      // The other half: a row that wants a small handle and a readable popup.
      // The row still says `lg`, so the rows stay the lg set while the trigger
      // goes back to the feed's `xs` through the named field.
      const { container } = render(
        <ActivityFeed
          items={[
            { ...items[0], size: "lg", menu: { items: MENU, triggerSize: "xs" } },
          ]}
        />,
      );
      const row = rowAt(container, 0);
      fireEvent.click(kebabIn(row)!);
      expect(sizeOf(kebabIn(row))).toBe("xs");
      const tokens = popupTokens("View deployment");
      expect(tokens).toContain("py-2.5");
      expect(tokens).toContain("text-base");
    });

    it("is not the row's density", () => {
      // `size` measures the row's controls, never its inset: a row scaled to
      // `xl` keeps the feed's `xs` padding, dot and type, byte for byte. The
      // density is the feed's to own, and this is the line the prop's JSDoc
      // draws — a row that wants a bigger handle must not also grow its copy.
      const { container } = render(
        <ActivityFeed
          items={[
            { ...items[0], id: "plain" },
            { ...items[0], id: "big", size: "xl" },
          ]}
        />,
      );
      expect(rowAt(container, 1)!.className).toBe(rowAt(container, 0)!.className);
    });
  });

  describe("full height", () => {
    /**
     * The Panel's own body wrappers, read up from the feed's card column:
     * `bodyContent` (the element `flexBody` stretches) sits inside
     * `bodySection`. `h3` is the feed's header, always the column's first
     * grandchild — the least brittle way to name the column's parent.
     */
    const wrappers = (container: HTMLElement) => {
      const column = container.querySelector("h3")!.parentElement!.parentElement!;
      return {
        root: container.querySelector("section") as HTMLElement,
        bodyContent: column.parentElement as HTMLElement,
        bodySection: column.parentElement!.parentElement as HTMLElement,
        column: column as HTMLElement,
      };
    };

    it("stretches the card and lets the body region take the rest", () => {
      const { container } = render(<ActivityFeed items={items} fullHeight />);
      const { root, bodyContent, bodySection, column } = wrappers(container);
      expect(root.className).toContain("h-full");
      expect(root.className).toContain("min-h-0");
      // The Panel's flex body — the only thing the feed's column can stretch
      // against — and the two flex children the feed adds to it.
      expect(bodyContent.className).toContain("flex-1");
      expect(bodyContent.className).toContain("min-h-0");
      expect(bodySection.className).toContain("flex-col");
      expect(bodySection.className).toContain("w-full");
      // The Panel body's own `overflow-auto` is off under `fullHeight`: a
      // second scroller would compete with the feed's.
      expect(bodySection.className).not.toContain("overflow-auto");
      expect(column.className).toContain("flex-1");
      const region = bodyContent.querySelector("div.relative") as HTMLElement;
      expect(region.className).toContain("flex-1");
      expect(region.className).toContain("min-h-0");
    });

    it("renders an untouched feed when the prop is not asked for", () => {
      const { container } = render(<ActivityFeed items={items} />);
      const { root, bodyContent, bodySection, column } = wrappers(container);
      // The negative control: no stretch anywhere, and the Panel body keeps the
      // `overflow-auto` it has carried since before this prop existed.
      expect(root.className).not.toContain("h-full");
      expect(bodyContent.className).not.toContain("flex-1");
      expect(bodySection.className).toContain("overflow-auto");
      expect(column.className).not.toContain("flex-1");
      expect(container.querySelector('[data-slot="scrollarea"]')).toBeNull();
    });

    it("turns the body region into the scroller when there is no cap", () => {
      const { container } = render(<ActivityFeed items={items} fullHeight />);
      const frame = container.querySelector('[data-slot="scrollarea"]') as HTMLElement;
      const viewport = container.querySelector('[data-slot="scrollarea-viewport"]');
      expect(frame).not.toBeNull();
      expect(frame.className).toContain("h-full");
      expect(frame.className).toContain("min-h-0");
      // Filling is not capping: the height comes from the parent, so no
      // `max-height` ever lands on the frame.
      expect(frame.style.maxHeight).toBe("");
      expect(viewport!.querySelector("li")).not.toBeNull();
    });

    it("watches the sentinel inside the filled body, not a button", async () => {
      const onLoadMore = vi.fn(async () => {});
      render(<ActivityFeed items={items} fullHeight hasMore onLoadMore={onLoadMore} />);
      // Filling is a scroller worth watching: the same contract `maxHeight`
      // has always had, and the mirror of the uncapped feed's button fallback.
      expect(screen.queryByRole("button", { name: /Load more/ })).toBeNull();
      expect(observers.length).toBeGreaterThan(0);
      await act(async () => {
        observers[observers.length - 1].trigger(true);
      });
      await waitFor(() => expect(onLoadMore).toHaveBeenCalledTimes(1));
    });

    it("lets maxHeight keep the body when both are given", () => {
      const { container } = render(
        <ActivityFeed items={items} fullHeight maxHeight={240} />,
      );
      const frame = container.querySelector('[data-slot="scrollarea"]') as HTMLElement;
      // MemoryLibrary's rule: the cap wins the body, the card still stretches.
      expect(frame.style.maxHeight).toBe("240px");
      expect(frame.className).not.toContain("h-full");
      expect((container.querySelector("section") as HTMLElement).className).toContain("h-full");
    });

    it("pins the loading overlay outside the scroller", () => {
      const { container } = render(
        <ActivityFeed items={items} fullHeight loading loaderType="spinner" />,
      );
      // The Table's rule: an `absolute inset-0` overlay inside a scroller
      // scrolls away with the content, so the Loader is a sibling of the frame.
      const overlay = container.querySelector('[role="status"]') as HTMLElement;
      expect(overlay).not.toBeNull();
      expect(overlay.closest('[data-slot="scrollarea"]')).toBeNull();
      expect(
        container.querySelector("li")!.closest('[data-slot="scrollarea"]'),
      ).not.toBeNull();
    });

    it("keeps the Load-more tail outside the filled body", () => {
      const { container } = render(
        <ActivityFeed
          items={items}
          fullHeight
          hasMore
          loadMode="button"
          onLoadMore={vi.fn()}
        />,
      );
      const button = screen.getByRole("button", { name: /Load more/ });
      expect(button.closest('[data-slot="scrollarea"]')).toBeNull();
      expect(container.querySelector('[data-slot="scrollarea"]')).not.toBeNull();
    });
  });

  describe("custom item bodies", () => {
    it("renders the item's body in place of the whole row content", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "custom",
              title: "hidden title",
              description: "hidden description",
              code: "#412",
              timestamp: "3m ago",
              body: <div>custom row UI</div>,
            },
            { id: "null-body", title: "default row", timestamp: "now", body: null },
            { id: "plain", title: "plain row", timestamp: "now" },
          ]}
        />,
      );
      const rows = container.querySelectorAll("li");
      expect(rows[0]!.textContent).toContain("custom row UI");
      // The whole default row is gone for the custom item — dot, text, code, time.
      expect(rows[0]!.textContent).not.toContain("hidden title");
      expect(rows[0]!.textContent).not.toContain("#412");
      expect(rows[0]!.querySelector("time")).toBeNull();
      expect(rows[0]!.querySelector('[aria-hidden="true"]')).toBeNull();
      // `null` falls back to the default row, exactly like the absent field.
      expect(rows[1]!.textContent).toContain("default row");
      expect(rows[1]!.querySelector("time")).not.toBeNull();
      expect(rows[2]!.textContent).toContain("plain row");
    });

    it("keeps the row wrapper — and the clickable grammar — around a custom body", () => {
      const onClick = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "custom",
              title: "ignored",
              timestamp: "now",
              onClick,
              body: <span>custom</span>,
            },
          ]}
        />,
      );
      const row = container.querySelector("li") as HTMLElement;
      // The feed still owns the row: the body is the Panel's only content,
      // and the `onClick` grammar wraps it as it wraps the default row.
      expect(row.textContent).toBe("custom");
      const panel = row.querySelector("section") as HTMLElement;
      expect(panel.className).toContain("p-2");
      expect(panel.getAttribute("role")).toBe("button");
      expect(panel.getAttribute("tabindex")).toBe("0");
      expect(panel.className).toContain("cursor-pointer");
      fireEvent.click(panel);
      expect(onClick).toHaveBeenCalledTimes(1);
      fireEvent.keyDown(panel, { key: "Enter" });
      expect(onClick).toHaveBeenCalledTimes(2);
    });
  });

  describe("sub-items disclosure", () => {
    const deploy: ActivityFeedItem = {
      id: "deploy",
      title: "deployed the release",
      actor: "CI",
      timestamp: "1h ago",
      tone: "blue",
      subItems: [
        { actor: "api", title: "rolled 4 pods", count: 4, code: "svc/api", timestamp: "59m ago" },
        { title: "cache warm-up", description: "warmed 12k keys", tone: "green" },
      ],
    };

    it("renders standard sub-rows with their fields, indented under the title", () => {
      const { container } = render(<ActivityFeed items={[deploy]} />);
      const row = container.querySelectorAll("li")[0]!;
      const region = row.querySelector('[role="region"]')!;
      // Collapsed at rest: inert + aria-hidden — never `hidden` — and the
      // grid carries 0fr, InfoRow's gesture exactly.
      expect(region.hasAttribute("inert")).toBe(true);
      expect(region.getAttribute("aria-hidden")).toBe("true");
      expect(region.hasAttribute("hidden")).toBe(false);
      const grid = region.parentElement as HTMLElement;
      expect(grid.className).toContain("transition-[grid-template-rows,opacity]");
      expect(grid.className).toContain("motion-reduce:transition-none");
      expect(grid.style.gridTemplateRows).toBe("0fr");
      expect(grid.style.opacity).toBe("");
      // The region answers to its row: labelled by the main line,
      // controlled from the toggle.
      const labelledBy = region.getAttribute("aria-labelledby")!;
      expect(document.getElementById(labelledBy)!.textContent).toContain("deployed the release");
      // Column indent = dot (size-2) + gap-3 = the title's leading edge.
      const subs = region.querySelectorAll(".pl-5 > div");
      expect(subs).toHaveLength(2);
      expect(subs[0]!.textContent).toContain("rolled 4 pods");
      expect(subs[0]!.textContent).toContain("×4");
      expect(subs[0]!.querySelector("time")!.textContent).toBe("59m ago");
      expect(subs[1]!.textContent).toContain("warmed 12k keys");
      // A sub-line without a timestamp draws no <time> at all.
      expect(subs[1]!.querySelector("time")).toBeNull();
    });

    it("resolves the sub-row dot down the ladder — sub, then parent, then card", () => {
      const { container } = render(
        <ActivityFeed
          tone="amber"
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              tone: "blue",
              subItems: [{ title: "explicit", tone: "rose" }, { title: "inherits parent" }],
            },
            {
              id: "q",
              title: "untoned parent",
              timestamp: "now",
              subItems: [{ title: "card floor" }],
            },
          ]}
        />,
      );
      const dots = Array.from(
        container.querySelectorAll<HTMLElement>('[role="region"] .pl-5 > div > span:first-child'),
      );
      expect(dots[0]!.className).toContain("bg-rose-500");
      expect(dots[1]!.className).toContain("bg-blue-500");
      expect(dots[2]!.className).toContain("bg-amber-500");
    });

    // Exact tokens, not substrings: a sub-dot's hover lift embeds
    // `group-hover:bg-{c}-500`, whose substring would let the resting step
    // drift unnoticed.
    const tokens = (el: HTMLElement) => el.className.split(/\s+/);

    it("steps sub-row dots one off the parent's in both themes", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              tone: "blue",
              subItems: [{ title: "explicit", tone: "rose" }, { title: "inherits parent" }],
            },
          ]}
        />,
      );
      const mainDot = Array.from(
        container.querySelectorAll<HTMLElement>('li [aria-hidden="true"].size-2'),
      ).find((el) => !el.closest('[role="region"]'))!;
      expect(tokens(mainDot)).toEqual(expect.arrayContaining(["bg-blue-500", "dark:bg-blue-400"]));
      const subDots = Array.from(
        container.querySelectorAll<HTMLElement>('[role="region"] .pl-5 > div > span:first-child'),
      );
      expect(tokens(subDots[0]!)).toEqual(
        expect.arrayContaining(["bg-rose-600", "dark:bg-rose-300"]),
      );
      expect(tokens(subDots[1]!)).toEqual(
        expect.arrayContaining(["bg-blue-600", "dark:bg-blue-300"]),
      );
    });

    it("washes the sub-row and lifts its dot in the hover tone", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              tone: "blue",
              subItems: [{ title: "sub", hoverTone: "amber" }],
            },
          ]}
        />,
      );
      const wrapper = container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
      expect(tokens(wrapper)).toEqual(
        expect.arrayContaining([
          "group",
          getSurfaceCornerClass("rounded-sm"),
          "transition-colors",
          "motion-reduce:transition-none",
          "hover:bg-amber-500/15",
          "dark:hover:bg-amber-500/20",
        ]),
      );
      const dot = wrapper.querySelector<HTMLElement>("span:first-child")!;
      // Resting from the parent's blue, hover in the explicit amber.
      expect(tokens(dot)).toEqual(
        expect.arrayContaining([
          "bg-blue-600",
          "dark:bg-blue-300",
          "group-hover:bg-amber-500",
          "dark:group-hover:bg-amber-400",
          "transition-colors",
          "motion-reduce:transition-none",
        ]),
      );
    });

    it("inherits the resolved tone for the hover when no hoverTone is set", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              tone: "emerald",
              subItems: [{ title: "sub" }],
            },
          ]}
        />,
      );
      const wrapper = container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
      expect(tokens(wrapper)).toEqual(
        expect.arrayContaining(["hover:bg-emerald-500/15", "dark:hover:bg-emerald-500/20"]),
      );
      const dot = wrapper.querySelector<HTMLElement>("span:first-child")!;
      expect(tokens(dot)).toEqual(
        expect.arrayContaining([
          "group-hover:bg-emerald-500",
          "dark:group-hover:bg-emerald-400",
        ]),
      );
    });

    it("washes custom-body sub-rows without drawing a dot", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              tone: "sky",
              subItems: [{ title: "ignored", body: <span>custom sub UI</span> }],
            },
          ]}
        />,
      );
      const wrapper = container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
      expect(tokens(wrapper)).toEqual(
        expect.arrayContaining(["hover:bg-sky-500/15", "dark:hover:bg-sky-500/20"]),
      );
      // The wash is the wrapper's; the custom node answers for everything inside.
      expect(wrapper.querySelector('[aria-hidden="true"]')).toBeNull();
    });

    it("rests sub-rows on the nested panels' depth step", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              subItems: [{ title: "sub" }],
            },
          ]}
        />,
      );
      // Same ladder nested Panels climb — one step off the surface they sit
      // on, lighter in dark — so subs read as their own rows, not flat ink.
      const wrapper = container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
      expect(tokens(wrapper)).toEqual(
        expect.arrayContaining(["bg-black/[0.04]", "dark:bg-white/[0.04]"]),
      );
    });

    it("corners the sub-row washes on the scale's sm step, a rung above the rows", () => {
      const { container } = render(
        <ActivityFeed
          items={[{ id: "p", title: "parent", timestamp: "now", subItems: [{ title: "sub" }] }]}
        />,
      );
      const wrapper = container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
      // Asserted through the accessor — the test rides the scale, not a
      // frozen class. The wash rests one rung above the rows' xs step.
      expect(tokens(wrapper)).toContain(getSurfaceCornerClass("rounded-sm"));
    });

    it("lets subRowCorner dial the washes' corner", () => {
      const { container } = render(
        <ActivityFeed
          subRowCorner="rounded-xl"
          items={[{ id: "p", title: "parent", timestamp: "now", subItems: [{ title: "sub" }] }]}
        />,
      );
      const wrapper = container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
      expect(tokens(wrapper)).toContain(getSurfaceCornerClass("rounded-xl"));
      expect(tokens(wrapper)).not.toContain(getSurfaceCornerClass("rounded-sm"));
    });

    it("rides the sub-row padding ladder, md at rest", () => {
      const { container } = render(
        <ActivityFeed
          items={[{ id: "p", title: "parent", timestamp: "now", subItems: [{ title: "sub" }] }]}
        />,
      );
      const wrapper = container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
      const column = container.querySelector<HTMLElement>('[role="region"] .pl-5')!;
      // Asserted through the map — the test rides the ladder, not frozen
      // classes; bleed = padding, column py = bleed + the button's spill.
      expect(tokens(wrapper)).toEqual(expect.arrayContaining(SUB_ROW_PADDING.md.row.split(/\s+/)));
      expect(tokens(column)).toEqual(
        expect.arrayContaining(SUB_ROW_PADDING.md.column.split(/\s+/)),
      );
    });

    it("lets subRowPadding grow wash, bleed, gap, and clip room in lockstep", () => {
      const { container } = render(
        <ActivityFeed
          subRowPadding="lg"
          items={[{ id: "p", title: "parent", timestamp: "now", subItems: [{ title: "sub" }] }]}
        />,
      );
      const wrapper = container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!;
      const column = container.querySelector<HTMLElement>('[role="region"] .pl-5')!;
      expect(tokens(wrapper)).toEqual(expect.arrayContaining(SUB_ROW_PADDING.lg.row.split(/\s+/)));
      expect(tokens(wrapper)).not.toContain("-mx-3");
      expect(tokens(column)).toEqual(
        expect.arrayContaining(SUB_ROW_PADDING.lg.column.split(/\s+/)),
      );
      expect(tokens(column)).not.toContain("gap-4.5");
    });

    it("fires a clickable sub-item's own onClick without folding the parent", () => {
      const onSubClick = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              defaultExpanded: true,
              subItems: [{ title: "clicky", onClick: onSubClick }],
            },
          ]}
        />,
      );
      const button = container.querySelector<HTMLButtonElement>('[role="region"] .pl-5 > button')!;
      expect(button.type).toBe("button");
      // The kit ships no preflight — the button must carry its own font
      // reset or the UA default renders it smaller than plain sub-rows.
      expect(button.className).toContain("[font:inherit]");
      fireEvent.click(button);
      expect(onSubClick).toHaveBeenCalledTimes(1);
      // The click stopped at the sub: the row never folded — its grid is
      // still fully open.
      const grid = container.querySelector('[role="region"]')!.parentElement as HTMLElement;
      expect(grid.style.gridTemplateRows).toBe("1fr");
    });

    it("fires a sub-item's onClick alone — the row's onClick stays a stranger", () => {
      const onClick = vi.fn();
      const onSubClick = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              onClick,
              subItems: [
                { title: "clicky", onClick: onSubClick },
                { title: "plain" },
              ],
            },
          ]}
        />,
      );
      fireEvent.click(container.querySelector<HTMLButtonElement>('[role="region"] .pl-5 > button')!);
      expect(onSubClick).toHaveBeenCalledTimes(1);
      expect(onClick).not.toHaveBeenCalled();
    });

    it("lets a plain sub-item's click keep bubbling to the parent's onClick", () => {
      const onClick = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              onClick,
              subItems: [{ title: "plain context" }],
            },
          ]}
        />,
      );
      fireEvent.click(container.querySelector<HTMLElement>('[role="region"] .pl-5 > div')!);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("renders plain sub-rows as plain divs — no button, no listener", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "p",
              title: "parent",
              timestamp: "now",
              subItems: [{ title: "a" }, { title: "b" }],
            },
          ]}
        />,
      );
      const rows = container.querySelectorAll<HTMLElement>("[role=\"region\"] .pl-5 > *");
      expect(Array.from(rows, (row) => row.tagName)).toEqual(["DIV", "DIV"]);
    });

    it("renders a custom-body sub-item in place of the fields, keeping the indent", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "mix",
              title: "aggregated",
              timestamp: "now",
              subItems: [
                { title: "standard sub" },
                { title: "ignored", body: <span>custom sub UI</span> },
              ],
            },
          ]}
        />,
      );
      const subs = container.querySelectorAll('[role="region"] .pl-5 > div');
      expect(subs[1]!.textContent).toBe("custom sub UI");
      expect(subs[1]!.textContent).not.toContain("ignored");
      // Same row grammar for the wrapper — the indent column holds both.
      expect(subs[1]!.className).toContain("flex items-start gap-3");
      expect(subs[0]!.textContent).toContain("standard sub");
    });

    it("leaves rows without sub-items exactly as they were — no chevron, no region, no tab stop", () => {
      const { container } = render(
        <ActivityFeed items={[{ id: "a", title: "t", timestamp: "now" }, { id: "b", title: "t2", timestamp: "now", subItems: [] }]} />,
      );
      for (const row of Array.from(container.querySelectorAll("li"))) {
        expect(row.querySelector('[role="region"]')).toBeNull();
        expect(row.querySelector("button")).toBeNull();
        // Only the dot carries aria-hidden — no chevron joined it.
        expect(row.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
      }
    });

    describe("row-is-the-toggle (no onClick)", () => {
      it("toggles through the row Panel's card action, a11y pair included", () => {
        const onToggle = vi.fn();
        const { container } = render(
          <ActivityFeed items={[{ ...deploy, onToggle }]} />,
        );
        const panel = container.querySelector("li > section") as HTMLElement;
        expect(panel.getAttribute("aria-expanded")).toBe("false");
        expect(panel.getAttribute("role")).toBe("button");
        expect(panel.getAttribute("tabindex")).toBe("0");
        expect(panel.className).toContain("cursor-pointer");
        const contentId = panel.getAttribute("aria-controls");
        expect(contentId).toBeTruthy();
        fireEvent.click(panel);
        expect(onToggle).toHaveBeenCalledWith(true);
        expect(panel.getAttribute("aria-expanded")).toBe("true");
        expect(document.getElementById(contentId!)!.hasAttribute("inert")).toBe(false);
        // The chevron is decorative here — the row is the toggle.
        const chevron = panel.querySelector(".rotate-180");
        expect(chevron).not.toBeNull();
        expect(chevron!.getAttribute("aria-hidden")).toBe("true");
        // Enter rides the same guarded path.
        fireEvent.keyDown(panel, { key: "Enter" });
        expect(onToggle).toHaveBeenCalledWith(false);
      });

      it("never folds while the reader clicks or keys inside the region", () => {
        const onToggle = vi.fn();
        const { container } = render(
          <ActivityFeed items={[{ ...deploy, defaultExpanded: true, onToggle }]} />,
        );
        const region = container.querySelector('[role="region"]')!;
        fireEvent.click(region.querySelector(".pl-5 > div")!);
        fireEvent.keyDown(region.querySelector(".pl-5 > div")!, { key: "Enter" });
        expect(onToggle).not.toHaveBeenCalled();
        expect(container.querySelector("li > section")!.getAttribute("aria-expanded")).toBe("true");
      });

      it("keeps an uncontrolled row open across a filter switch", () => {
        const both: ActivityFeedItem[] = [
          { ...deploy, category: "deploys" },
          { id: "other", title: "flagged", timestamp: "now", category: "alerts" },
        ];
        const { container } = render(
          <ActivityFeed items={both} filters={[{ label: "Deploys", value: "deploys" }, { label: "Alerts", value: "alerts" }]} />,
        );
        const panel = () => container.querySelector("li > section") as HTMLElement;
        fireEvent.click(panel()); // open
        expect(panel().getAttribute("aria-expanded")).toBe("true");
        fireEvent.click(screen.getByRole("radio", { name: "Alerts" }));
        expect(container.querySelector('[role="region"]')).toBeNull(); // hidden with its parent
        fireEvent.click(screen.getByRole("radio", { name: "All" }));
        expect(panel().getAttribute("aria-expanded")).toBe("true"); // as open as left
      });
    });

    describe("chevron-button mode (row keeps its onClick)", () => {
      it("keeps the row action and the disclosure strangers to each other", () => {
        const onClick = vi.fn();
        const onToggle = vi.fn();
        const { container } = render(
          <ActivityFeed items={[{ ...deploy, onClick, onToggle }]} />,
        );
        const panel = container.querySelector("li > section") as HTMLElement;
        // The disclosure's a11y pair lives on the chevron, not the row.
        expect(panel.getAttribute("aria-expanded")).toBeNull();
        const chevron = screen.getByRole("button", { name: "Show sub-items" });
        expect(chevron.getAttribute("aria-expanded")).toBe("false");
        fireEvent.click(panel);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onToggle).not.toHaveBeenCalled();
        fireEvent.click(chevron);
        expect(onToggle).toHaveBeenCalledWith(true);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("button", { name: "Hide sub-items" }).getAttribute("aria-expanded")).toBe("true");
      });
    });

    describe("controlled rows", () => {
      it("answer only to the prop, and only report intent", () => {
        const onToggle = vi.fn();
        const { container } = render(
          <ActivityFeed items={[{ ...deploy, expanded: true, onToggle }]} />,
        );
        const panel = container.querySelector("li > section") as HTMLElement;
        expect(panel.getAttribute("aria-expanded")).toBe("true");
        fireEvent.click(panel);
        expect(onToggle).toHaveBeenCalledWith(false);
        // The prop did not move, so neither did the row.
        expect(panel.getAttribute("aria-expanded")).toBe("true");
        expect(container.querySelector('[role="region"]')!.hasAttribute("inert")).toBe(false);
      });

      it("lets an explicit expanded win the seeding against defaultExpanded", () => {
        const { container } = render(
          <ActivityFeed items={[{ ...deploy, expanded: false, defaultExpanded: true }]} />,
        );
        expect(container.querySelector("li > section")!.getAttribute("aria-expanded")).toBe("false");
        expect(container.querySelector('[role="region"]')!.hasAttribute("inert")).toBe(true);
      });
    });

    it("never lets a sub-item match a filter — and hides them with their parent", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            { ...deploy, category: "deploys" },
            { id: "other", title: "flagged", timestamp: "now", category: "alerts" },
          ]}
          filters={[{ label: "Deploys", value: "deploys" }, { label: "Alerts", value: "alerts" }]}
          defaultFilter="alerts"
        />,
      );
      expect(screen.queryByText("rolled 4 pods")).not.toBeInTheDocument();
      expect(container.querySelector('[role="region"]')).toBeNull();
    });
  });

  describe("actions zone", () => {
    // The zone is the wrapper's own literal class list — stable to match.
    const zoneOf = (parent: Element) =>
      parent.querySelector<HTMLElement>(":scope > div.flex.h-5.shrink-0.items-center.gap-1");
    // The header carries the id the region answers to — Panel's own overlay
    // siblings make a positional selector lie about which div is the header.
    const headerOf = (container: HTMLElement) =>
      document.getElementById(
        container.querySelector('[role="region"]')!.getAttribute("aria-labelledby")!,
      )!;

    it("draws the zone on the right — before the caret, after the sub-row's time", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "act",
              title: "deployed the release",
              timestamp: "3m ago",
              actions: <span>row menu</span>,
              subItems: [
                { title: "rolled pods", timestamp: "2m ago", actions: <span>sub menu</span> },
              ],
            },
          ]}
        />,
      );
      const header = headerOf(container);
      const zone = zoneOf(header);
      expect(zone).not.toBeNull();
      expect(zone!.textContent).toBe("row menu");
      // Right before the caret — the chevron stays the header's last child.
      expect(zone!.nextElementSibling).toBe(header.lastElementChild);
      expect(header.lastElementChild!.getAttribute("aria-hidden")).toBe("true");
      // One optical line: the time, the dots and the caret all ride the
      // title's 20px first-line band, centered.
      expect(zone!.className.split(/\s+/)).toEqual(
        expect.arrayContaining(["h-5", "items-center"]),
      );
      expect(header.lastElementChild!.className.split(/\s+/)).toContain("h-5");
      // In the sub-row the zone trails the timestamp.
      const wrapper = container.querySelector('[role="region"] .pl-5 > div')!;
      const subZone = zoneOf(wrapper);
      expect(subZone).not.toBeNull();
      expect(subZone!.textContent).toBe("sub menu");
      expect(subZone!.previousElementSibling!.tagName).toBe("TIME");
    });

    it("swallows clicks and keys — the row toggle stays still", () => {
      const onToggle = vi.fn();
      const inside = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "act",
              title: "deployed",
              timestamp: "3m ago",
              onToggle,
              actions: <span onClick={inside}>row menu</span>,
              subItems: [{ title: "sub", timestamp: "2m ago" }],
            },
          ]}
        />,
      );
      const panel = container.querySelector("li > section")!;
      const zone = zoneOf(headerOf(container))!;
      // A plain span, so nothing but the zone's own swallow protects the row.
      fireEvent.click(zone.firstElementChild!);
      expect(inside).toHaveBeenCalledTimes(1);
      expect(onToggle).not.toHaveBeenCalled();
      expect(panel.getAttribute("aria-expanded")).toBe("false");
      fireEvent.keyDown(zone.firstElementChild!, { key: "Enter" });
      expect(onToggle).not.toHaveBeenCalled();
    });

    it("keeps the row action a stranger to the zone", () => {
      const onClick = vi.fn();
      const onToggle = vi.fn();
      const inside = vi.fn();
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "act",
              title: "t",
              timestamp: "now",
              onClick,
              onToggle,
              actions: <span onClick={inside}>menu</span>,
              subItems: [{ title: "sub", timestamp: "now" }],
            },
          ]}
        />,
      );
      const zone = zoneOf(headerOf(container))!;
      fireEvent.click(zone.firstElementChild!);
      expect(inside).toHaveBeenCalledTimes(1);
      expect(onClick).not.toHaveBeenCalled();
      expect(onToggle).not.toHaveBeenCalled();
      // The chevron still owns the disclosure.
      fireEvent.click(screen.getByRole("button", { name: "Show sub-items" }));
      expect(onToggle).toHaveBeenCalledWith(true);
    });

    it("draws alongside a custom body — row and sub-row", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            {
              id: "act",
              title: "t",
              timestamp: "now",
              body: <b>custom UI</b>,
              actions: <span>row menu</span>,
              subItems: [{ title: "x", body: <b>custom sub UI</b>, actions: <span>sub menu</span> }],
            },
          ]}
        />,
      );
      const header = headerOf(container);
      expect(header.querySelector("b")!.textContent).toBe("custom UI");
      expect(zoneOf(header)!.textContent).toBe("row menu");
      const wrapper = container.querySelector('[role="region"] .pl-5 > div')!;
      expect(wrapper.querySelector("b")!.textContent).toBe("custom sub UI");
      expect(zoneOf(wrapper)!.textContent).toBe("sub menu");
    });

    it("draws no zone without actions", () => {
      const { container } = render(
        <ActivityFeed
          items={[
            { id: "a", title: "t", timestamp: "now", subItems: [{ title: "s", timestamp: "now" }] },
          ]}
        />,
      );
      expect(zoneOf(container.querySelector("li > section > div")!)).toBeNull();
      expect(zoneOf(container.querySelector('[role="region"] .pl-5 > div')!)).toBeNull();
    });

    it("never makes the row's own Panel body a scroller — the xs trigger's spill survives", () => {
      // An `xs` IconButton is a 28px box in the 20px band: it spills 4px
      // above the content box. Panel's default `scrollable` body clips
      // that spill — which cut the trigger's top (the wash included). The
      // row Panel must render its body unscrollable so the spill rides
      // the row's own `xs` padding instead.
      const { container } = render(
        <ActivityFeed
          items={[
            { id: "a", title: "deployed", timestamp: "now", actions: <span>menu</span> },
          ]}
        />,
      );
      const section = container.querySelector("li > section")!;
      // Panel's scrollable body is marked by `overflow-auto` (plus the thin
      // scrollbar) on a wrapper between the section and the row's header.
      expect(section.querySelector(".overflow-auto")).toBeNull();
    });
  });

  describe("loader modes", () => {
    it("replaces the body with the feed-shaped skeleton by default", () => {
      const { container } = render(
        <ActivityFeed
          items={items}
          loading
          tag="live"
          linkLabel="Full audit log"
          filters={[{ label: "Deploys", value: "deploys" }]}
        />,
      );
      const skeleton = container.querySelector(".animate-pulse");
      expect(skeleton).not.toBeNull();
      expect(container.querySelectorAll("li")).toHaveLength(0);
      // The placeholder is shaped like the feed: one row per pending entry
      // (the auto-count), each with the dot and the right-hand time bar.
      const rows = skeleton!.querySelectorAll(":scope > div");
      expect(rows).toHaveLength(3);
      expect(rows[0]!.querySelector("time")).toBeNull();
      // Skeleton mode is a rewrite: controls yield until the events land.
      expect(container.querySelector('[role="radiogroup"]')).toBeNull();
      expect(container.textContent).not.toContain("Full audit log");
    });

    it("pins a Loader overlay over the rows for spinner, controls yielding", () => {
      const { container } = render(
        <ActivityFeed
          items={items}
          loading
          loaderType="spinner"
          tag="live"
          filters={[{ label: "Deploys", value: "deploys" }]}
        />,
      );
      // The real rows stay beneath the overlay — no skeleton swap.
      expect(container.querySelectorAll("li")).toHaveLength(items.length);
      expect(container.querySelector(".animate-pulse")).toBeNull();
      // The overlay is pinned to the feed-body wrapper, not the rows.
      const overlay = Array.from(container.querySelectorAll('[role="status"]')).find(
        (node) => node.className.includes("absolute"),
      );
      expect(overlay).toBeDefined();
      expect(overlay!.className).toContain("inset-0");
      // Any loading style clears the controls — the overlay carries a visible
      // label, so the card never reads as half-loaded.
      expect(container.querySelector('[role="radiogroup"]')).toBeNull();
      expect(container.textContent).not.toContain("live");
      expect(overlay!.textContent).toContain("Loading");
    });

    it("draws the progress bar with its fill and label", () => {
      const { container } = render(
        <ActivityFeed items={items} loading loaderType="progress" loaderProgress={40} loadingMessage="Fetching the trail" />,
      );
      const bar = container.querySelector('[role="progressbar"]');
      expect(bar).not.toBeNull();
      expect(bar!.getAttribute("aria-valuenow")).toBe("40");
      expect(container.textContent).toContain("Fetching the trail");
      expect(container.querySelectorAll("li")).toHaveLength(items.length);
      expect(container.querySelector('[role="radiogroup"]')).toBeNull();
    });

    it("lets skeletonRows pin the placeholder count", () => {
      const { container } = render(<ActivityFeed items={items} loading skeletonRows={2} />);
      expect(container.querySelectorAll(".animate-pulse > div")).toHaveLength(2);
    });
  });
});
