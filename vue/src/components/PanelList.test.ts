import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { h, nextTick } from "vue";
import PanelList from "./PanelList.vue";
import type { PanelListItem, PanelListProps } from "./PanelList.vue";
import { resetDevWarned } from "../../../common/devWarn";

const item = (
  id: string,
  extra: Partial<PanelListItem> = {},
): PanelListItem => ({
  id,
  body: h("span", `${id} body`),
  ...extra,
});

const ITEMS = [item("alpha"), item("beta"), item("gamma")];

/** Stubbed DataTransfer: jsdom has none, and the handlers talk to it. */
const makeDataTransfer = () => {
  const store = new Map<string, string>();
  return {
    effectAllowed: "none",
    dropEffect: "none",
    setData: vi.fn((type: string, value: string) => void store.set(type, value)),
    getData: (type: string) => store.get(type) ?? "",
  };
};

const rectAt = (top: number, height: number): DOMRect =>
  ({
    top,
    height,
    bottom: top + height,
    left: 0,
    right: 0,
    width: 0,
    x: 0,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

/**
 * jsdom has no constructible DragEvent: build a plain cancellable Event and
 * hang the drag payload on it directly (SmartGridLayout's lesson — the init
 * object is dropped for properties the interface does not carry).
 */
const fire = (
  el: Element,
  type: string,
  init: Record<string, unknown> = {},
) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  for (const [key, value] of Object.entries(init)) {
    Object.defineProperty(event, key, { value });
  }
  el.dispatchEvent(event);
};

const fireKey = (el: Element, key: string) => {
  el.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
};

/** Drain the `setTimeout(…, 0)` hand-off plus Vue's render queue. */
const settle = async () => {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  await nextTick();
  await flushPromises();
};

const rowIds = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>("[data-pl-row]")).map(
    (row) => row.getAttribute("data-pl-row"),
  );

const orderWithGhost = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<HTMLElement>("[data-pl-row], [data-pl-ghost]"),
  ).map((el) => el.getAttribute("data-pl-row") ?? "ghost");

const mounted: VueWrapper[] = [];

const setup = (
  props: Partial<PanelListProps> = {},
  items: PanelListItem[] = ITEMS,
) => {
  const wrapper = mount(PanelList, {
    props: { items, maxHeight: 300, ...props },
    attachTo: document.body,
  });
  mounted.push(wrapper);
  const container = wrapper.element as HTMLElement;
  const rows = Array.from(
    container.querySelectorAll<HTMLElement>("[data-pl-row]"),
  );
  const stack = container.querySelector<HTMLElement>('[role="list"]')!;
  // Rows stack 100px tall from y=0; viewport covers 0..300.
  rows.forEach((row, i) => {
    row.getBoundingClientRect = () => rectAt(i * 100, 100);
  });
  return {
    wrapper,
    container,
    rows,
    stack,
    ghost: () => container.querySelector<HTMLElement>("[data-pl-ghost]"),
    dragStartGrip: (index: number) => {
      const grip = rows[index].querySelector<HTMLElement>("[data-pl-grip]")!;
      // The draggable surface is the item Panel (its full rect is the
      // browser's drag-image clone); only a press that began on the grip
      // is honoured, so stage one first.
      fire(grip, "pointerdown");
      const panel = rows[index].firstElementChild as HTMLElement;
      const dt = makeDataTransfer();
      fire(panel, "dragstart", { dataTransfer: dt, clientY: 0 });
      return dt;
    },
    dragOverStackAt: (clientY: number) => {
      fire(stack, "dragover", {
        clientY,
        dataTransfer: { dropEffect: "none" },
      });
    },
    dropStack: (dt: ReturnType<typeof makeDataTransfer>) => {
      fire(stack, "drop", { dataTransfer: dt });
    },
    liveRegion: () => container.querySelector<HTMLElement>("[aria-live]"),
  };
};

const grips = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>("[data-pl-grip]"));

afterEach(() => {
  while (mounted.length > 0) mounted.pop()!.unmount();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("PanelList — rendering", () => {
  it("is exported from the component barrel", async () => {
    const barrel = await import("./index");
    expect(barrel.PanelList).toBeTruthy();
  }, 30_000);

  it("renders each item body in a listitem row", () => {
    const { container } = setup();
    expect(rowIds(container)).toEqual(["alpha", "beta", "gamma"]);
    expect(container.textContent).toContain("alpha body");
    expect(container.textContent).toContain("beta body");
    expect(container.textContent).toContain("gamma body");
    expect(container.querySelectorAll('[role="listitem"]')).toHaveLength(3);
  });

  it("shows a grip per item only while sortable with more than one row", () => {
    const { container } = setup();
    expect(container.querySelectorAll("[data-pl-grip]")).toHaveLength(3);

    const staticView = mount(PanelList, {
      props: { items: ITEMS, sortable: false },
    });
    mounted.push(staticView);
    expect(
      staticView.element.querySelectorAll("[data-pl-grip]"),
    ).toHaveLength(0);

    const single = mount(PanelList, {
      props: { items: [item("solo")] },
    });
    mounted.push(single);
    expect(single.element.querySelectorAll("[data-pl-grip]")).toHaveLength(0);
  });

  it("shows no grip for a non-draggable item", () => {
    const { container } = setup(
      {},
      [item("alpha"), item("beta", { draggable: false }), item("gamma")],
    );
    const grips = container.querySelectorAll("[data-pl-grip]");
    expect(grips).toHaveLength(2);
    const betaRow = container.querySelector('[data-pl-row="beta"]')!;
    expect(betaRow.querySelector("[data-pl-grip]")).toBeNull();
  });

  it("raises item panels with the nested-surface wash by default", () => {
    // Items default to tonal/neutral — a paintable surface — and
    // raisedSurface (default true) forces the nested wash: rows visibly pop
    // off the flat ("none") list floor with zero configuration.
    const { container } = setup();
    const rows = container.querySelectorAll<HTMLElement>("[data-pl-row]");
    expect(rows).toHaveLength(3);
    rows.forEach((row) => {
      expect(row.querySelector("[data-nested-panel-wash]")).not.toBeNull();
    });
    // The container itself is the floor: exactly one wash per row, none on
    // the list Panel.
    expect(
      container.querySelectorAll("[data-nested-panel-wash]"),
    ).toHaveLength(3);
  });

  it("renders no wash when raisedSurface is off or an item opts out", () => {
    const off = setup({ raisedSurface: false });
    expect(off.container.querySelector("[data-nested-panel-wash]")).toBeNull();

    const perItem = setup({}, [
      item("alpha"),
      item("beta", { raisedSurface: false }),
      item("gamma"),
    ]);
    expect(
      perItem.container
        .querySelector<HTMLElement>('[data-pl-row="beta"]')
        ?.querySelector("[data-nested-panel-wash]"),
    ).toBeNull();
    expect(
      perItem.container
        .querySelector<HTMLElement>('[data-pl-row="alpha"]')
        ?.querySelector("[data-nested-panel-wash]"),
    ).not.toBeNull();
  });

  it("paints an accent bar on every row via itemAccentBar, overridable per item", () => {
    const { container } = setup({ itemAccentBar: "amber" }, [
      item("alpha"),
      item("beta", { accentBar: "rose" }),
      item("gamma"),
    ]);
    expect(container.querySelectorAll("[data-accent-bar]")).toHaveLength(3);
    const barOf = (id: string) =>
      container
        .querySelector<HTMLElement>(`[data-pl-row="${id}"]`)!
        .querySelector<HTMLElement>("[data-accent-bar]")!;
    expect(barOf("beta").className).toContain("bg-rose-500"); // item beats list
    expect(barOf("alpha").className).toContain("bg-amber-500"); // list default
  });

  it("item surface props steer the rows without touching the floor", () => {
    // itemVariant/itemTone reach rows only: variant "none" still paints
    // when a tone rides it (items default to "neutral"), so the tone goes
    // too — tone-less none is the documented paint no-op and every wash
    // vanishes while the container keeps its flat floor.
    const flat = setup({ itemVariant: "none", itemTone: "none" });
    expect(
      flat.container.querySelectorAll("[data-nested-panel-wash]"),
    ).toHaveLength(0);

    // Padding splits both ways: the container wears lg, the rows go bare.
    // Panel wears its padding class on its root element.
    const split = setup({ padding: "lg", itemPadding: "none" });
    split.rows.forEach((row) => {
      expect(row.firstElementChild!.className).toContain("p-0");
    });
    // The Vue harness container IS the container Panel's root section.
    expect(split.container.className).toContain("p-8");
  });

  it("rows follow an explicitly-set list variant", () => {
    // subtle is tinted (paintable), items inherit it (no itemVariant),
    // and the raisedSurface default forces the wash — container excluded.
    const { container } = setup({ variant: "subtle" });
    expect(
      container.querySelectorAll("[data-nested-panel-wash]"),
    ).toHaveLength(3);
  });

  it("warns once in dev about duplicate ids", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setup({}, [item("dupe"), item("dupe"), item("gamma")]);
    expect(
      warn.mock.calls.some((call) =>
        String(call[0]).includes("duplicate item ids"),
      ),
    ).toBe(true);
  });
});

describe("PanelList — pointer drag", () => {
  it("hides the dragged row next frame and shows a tone-tinted ghost", async () => {
    const { container, dragStartGrip } = setup({ tone: "emerald" });
    dragStartGrip(0);
    expect(
      container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden,
    ).toBe(false);
    await settle();
    expect(
      container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden,
    ).toBe(true);
    const ghost = container.querySelector<HTMLElement>("[data-pl-ghost]")!;
    expect(ghost.className).toContain("border-dashed");
    expect(ghost.className).toContain("border-emerald-300");
    expect(ghost.className).toContain("bg-emerald-500/10");
  });

  it("ghost wears the dragged row's own tone and corner, not the list's", async () => {
    // The ghost is the row's silhouette: the row ladder picks tone and
    // corner, so an emerald list with a rose/none-cornered row drags a
    // rose square ghost.
    const { container, dragStartGrip } = setup({ tone: "emerald" }, [
      item("alpha", { tone: "rose", corner: "none" }),
      item("beta"),
      item("gamma"),
    ]);
    dragStartGrip(0);
    await settle();
    const ghost = container.querySelector<HTMLElement>("[data-pl-ghost]")!;
    expect(ghost.className).toContain("border-rose-300");
    expect(ghost.className).not.toContain("border-emerald-300");
    expect(ghost.className).toContain("rounded-none");
  });

  it("an unset row drags a ghost in its own neutral tone, not the blue fallback", async () => {
    // The ghost rides the row ladder to its "neutral" terminal — the
    // default row renders neutral, so its ghost must be neutral too.
    // Blue is reserved for the explicit tone-less "none" row.
    const { container, dragStartGrip } = setup();
    dragStartGrip(0);
    await settle();
    const ghost = container.querySelector<HTMLElement>("[data-pl-ghost]")!;
    expect(ghost.className).toContain("border-neutral-300");
    expect(ghost.className).not.toContain("border-blue-300");
  });

  it("gives the container a square floor while rows keep Panel's radius", () => {
    // corner defaults to "none" at the container only; rows fall through
    // to Panel's own default (token "rounded-md" → rounded-2xl).
    const { container, rows } = setup();
    // The Vue harness container IS the container Panel's root section.
    expect(container.className).toContain("rounded-none");
    rows.forEach((row) => {
      expect(row.firstElementChild!.className).toContain("rounded-2xl");
    });
  });

  it("moves the ghost to the pointer's slot with the midpoint rule", async () => {
    const { dragStartGrip, dragOverStackAt, ghost, container } = setup();
    dragStartGrip(0); // dragging alpha (slot 0 = its home among beta, gamma)
    await settle();
    expect(ghost()).toBeTruthy();

    // Below gamma's midpoint (250) → slot 2 → ghost last.
    dragOverStackAt(280);
    await nextTick();
    expect(orderWithGhost(container)).toEqual([
      "alpha",
      "beta",
      "gamma",
      "ghost",
    ]);

    // Above beta's midpoint (150) with margin → back toward the top.
    dragOverStackAt(20);
    await nextTick();
    expect(orderWithGhost(container)).toEqual([
      "alpha",
      "ghost",
      "beta",
      "gamma",
    ]);
  });

  it("does not let the ghost hop until the pointer clearly crosses the boundary", async () => {
    const { dragStartGrip, dragOverStackAt, container } = setup();
    dragStartGrip(0);
    await settle();
    // Beta midpoint is 150; +16 hysteresis must be exceeded to take slot 2.
    dragOverStackAt(155); // naive says 1, but… it was 0; check what lands
    await nextTick();
    const order = orderWithGhost(container);
    // Naive slot here: alpha hidden; clientY 155 > beta mid 150 → naive 1.
    // Boundary candidate for 0→1 is candidates[0] = beta, mid 150; 155 < 166
    // → vetoed, ghost stays home (slot 0).
    expect(order[0]).toBe("alpha"); // hidden row first
    expect(order[1]).toBe("ghost");
  });

  it("reorders on drop and emits reorder with the new order", async () => {
    const { wrapper, dragStartGrip, dragOverStackAt, dropStack, ghost } =
      setup();
    const dt = dragStartGrip(0);
    await settle();
    expect(ghost()).toBeTruthy();
    dragOverStackAt(280); // below gamma's midpoint → last slot
    await nextTick();
    dropStack(dt);
    await nextTick();
    const calls = wrapper.emitted("reorder");
    expect(calls).toHaveLength(1);
    expect(
      (calls![0][0] as PanelListItem[]).map((i) => i.id),
    ).toEqual(["beta", "gamma", "alpha"]);
    expect(ghost()).toBeNull();
  });

  it("does not emit reorder when the row lands where it started", async () => {
    const { wrapper, dragStartGrip, dragOverStackAt, dropStack } = setup();
    const dt = dragStartGrip(1); // beta starts at candidate slot 1 (before gamma)
    dragOverStackAt(120); // stays above gamma's midpoint → same slot
    dropStack(dt);
    await nextTick();
    expect(wrapper.emitted("reorder")).toBeUndefined();
  });

  it("ignores drags that are not ours", async () => {
    const { wrapper, container, stack, dropStack } = setup();
    // No dragstart from a grip: dragover/drop from a foreign source must be
    // inert — no ghost, no preventDefault-driven affordances, no reorder.
    fire(stack, "dragover");
    await nextTick();
    expect(container.querySelector("[data-pl-ghost]")).toBeNull();
    dropStack({
      getData: () => "someone-elses-payload",
    } as unknown as ReturnType<typeof makeDataTransfer>);
    await nextTick();
    expect(wrapper.emitted("reorder")).toBeUndefined();
  });

  it("resets cleanly on dragend (no drop)", async () => {
    const { wrapper, container, rows, ghost, dragStartGrip } = setup();
    dragStartGrip(0);
    await settle();
    expect(
      container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden,
    ).toBe(true);
    const grip = rows[0].querySelector<HTMLElement>("[data-pl-grip]")!;
    fire(grip, "dragend");
    await nextTick();
    expect(ghost()).toBeNull();
    expect(
      container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden,
    ).toBe(false);
    expect(wrapper.emitted("reorder")).toBeUndefined();
  });

  it("cancels a drag pulled from the panel body without a grip press", async () => {
    const { container, rows } = setup();
    const panel = rows[0].firstElementChild as HTMLElement;
    const dt = makeDataTransfer();
    fire(panel, "dragstart", { dataTransfer: dt, clientY: 0 });
    await settle();
    // The gate never stamped a grip press: the drag is cancelled before
    // any payload is written, so no drag state exists to move the ghost.
    expect(dt.setData).not.toHaveBeenCalled();
    expect(
      container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden,
    ).toBe(false);
  });

  it("drops a stale grip press when the body is pressed before dragging", async () => {
    const { rows } = setup();
    const panel = rows[0].firstElementChild as HTMLElement;
    fire(rows[0].querySelector("[data-pl-grip]")!, "pointerdown");
    // Press lands on the panel body (not the grip) — invalidates the press.
    fire(panel, "pointerdown");
    const dt = makeDataTransfer();
    fire(panel, "dragstart", { dataTransfer: dt, clientY: 0 });
    await settle();
    expect(dt.setData).not.toHaveBeenCalled();
  });

  it("cancels when the items key set changes under the drag", async () => {
    const { wrapper, container, dragStartGrip, ghost } = setup();
    dragStartGrip(0);
    await settle();
    expect(
      container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden,
    ).toBe(true);
    expect(ghost()).toBeTruthy();
    // Caller replaces the list (a refetch): the snapshot is void, so the
    // drag is cancelled — no ghost, nothing hidden, no reorder committed.
    await wrapper.setProps({
      items: [item("gamma"), item("beta"), item("delta")],
    });
    await nextTick();
    expect(ghost()).toBeNull();
    Array.from(container.querySelectorAll<HTMLElement>("[data-pl-row]")).forEach(
      (row) =>
      expect(row.hidden).toBe(false),
    );
    expect(wrapper.emitted("reorder")).toBeUndefined();
  });

  it("emits drag state changes", async () => {
    const { wrapper, dragStartGrip, rows } = setup();
    dragStartGrip(0);
    await nextTick();
    const events = wrapper.emitted("dragStateChange");
    expect(events).toContainEqual(["alpha"]);
    const grip = rows[0].querySelector("[data-pl-grip]")!;
    fire(grip, "dragend");
    await nextTick();
    const all = wrapper.emitted("dragStateChange")!;
    expect(all[all.length - 1]).toEqual([null]);
  });
});

describe("PanelList — keyboard drag", () => {
  it("picks up on Space: ghost appears, grip reports pressed, live region narrates", async () => {
    const { container, ghost, liveRegion } = setup();
    fireKey(grips(container)[1], " ");
    await nextTick();
    expect(grips(container)[1].getAttribute("aria-pressed")).toBe("true");
    await settle();
    expect(
      container.querySelector<HTMLElement>('[data-pl-row="beta"]')?.hidden,
    ).toBe(true);
    expect(ghost()).toBeTruthy();
    expect(liveRegion()?.textContent).toContain("row 2 of 3");
  });

  it("moves the insertion point with arrows and commits on Space", async () => {
    const { wrapper, container, ghost, liveRegion } = setup();
    const grip = grips(container)[0]; // alpha
    fireKey(grip, " ");
    await settle();
    expect(ghost()).toBeTruthy();

    fireKey(grips(container)[0], "ArrowDown");
    await nextTick();
    fireKey(grips(container)[0], "ArrowDown");
    await nextTick();
    expect(liveRegion()?.textContent).toContain("Row 3 of 3");

    fireKey(grips(container)[0], " ");
    await nextTick();
    const calls = wrapper.emitted("reorder");
    expect(calls).toHaveLength(1);
    expect(
      (calls![0][0] as PanelListItem[]).map((i) => i.id),
    ).toEqual(["beta", "gamma", "alpha"]);
    // Focus rides with the moved item's grip, not the old DOM position.
    await settle();
    const focused = document.activeElement as HTMLElement;
    expect(focused?.getAttribute("data-pl-grip")).toBe("true");
    expect(
      focused.closest("[data-pl-row]")?.getAttribute("data-pl-row"),
    ).toBe("alpha");
  });

  it("cancels on Escape without reordering", async () => {
    const { wrapper, container, ghost, liveRegion } = setup();
    fireKey(grips(container)[1], " ");
    await settle();
    expect(ghost()).toBeTruthy();
    fireKey(grips(container)[1], "Escape");
    await nextTick();
    expect(wrapper.emitted("reorder")).toBeUndefined();
    expect(ghost()).toBeNull();
    expect(liveRegion()?.textContent).toContain("Reorder cancelled");
  });

  it("treats non-draggable items as walls", async () => {
    const { wrapper, container, ghost } = setup(
      {},
      [item("alpha"), item("beta", { draggable: false }), item("gamma")],
    );
    fireKey(grips(container)[0], " "); // alpha
    await settle();
    expect(ghost()).toBeTruthy();
    fireKey(grips(container)[0], "ArrowDown");
    await nextTick();
    fireKey(grips(container)[0], " "); // drop
    await nextTick();
    // alpha cannot pass locked beta; same position means no reorder.
    expect(wrapper.emitted("reorder")).toBeUndefined();
  });

  it("uses the item label in announcements when provided", async () => {
    const { container, liveRegion } = setup(
      {},
      [item("alpha", { label: "First task" }), item("beta"), item("gamma")],
    );
    fireKey(grips(container)[0], " ");
    await nextTick();
    expect(liveRegion()?.textContent).toContain("First task");
  });

  it("grip exposes the sortable roledescription and an accessible name", () => {
    const { container } = setup();
    const grip = grips(container)[0];
    expect(grip.getAttribute("aria-roledescription")).toBe("sortable");
    expect(grip.getAttribute("aria-label")).toContain("Reorder item 1");
  });
});

describe("PanelList — auto-scroll", () => {
  const withViewport = (
    container: HTMLElement,
    {
      scrollHeight,
      clientHeight,
      top = 0,
    }: { scrollHeight: number; clientHeight: number; top?: number },
  ) => {
    const viewport = container.querySelector<HTMLElement>(
      '[data-slot="scrollarea-viewport"]',
    )!;
    Object.defineProperty(viewport, "scrollHeight", {
      value: scrollHeight,
      configurable: true,
    });
    Object.defineProperty(viewport, "clientHeight", {
      value: clientHeight,
      configurable: true,
    });
    viewport.getBoundingClientRect = () => rectAt(top, clientHeight);
    return viewport;
  };

  /**
   * The auto-scroll rAF loop must be stubbed: queue the frame callbacks and
   * run them manually, awaiting the Vue render queue each round so state the
   * frame sets (the edge announcement) is in the DOM before asserting.
   */
  const frameQueue = (onCancel?: () => void) => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", () => onCancel?.());
    const flush = async (n = 1) => {
      for (let i = 0; i < n; i++) {
        const pending = frames.splice(0, frames.length);
        pending.forEach((cb) => cb(performance.now()));
        await nextTick();
        await flushPromises();
      }
    };
    return flush;
  };

  it("scrolls down while the pointer sits in the bottom zone", async () => {
    const { container, dragStartGrip, dragOverStackAt } = setup();
    const viewport = withViewport(container, {
      scrollHeight: 600,
      clientHeight: 300,
    });
    viewport.scrollTop = 10;
    const flush = frameQueue();
    dragStartGrip(0);
    await settle();
    dragOverStackAt(290); // inside the bottom zone (252..300)
    await flush(3);
    expect(viewport.scrollTop).toBeGreaterThan(10);
  });

  it("scrolls up while the pointer sits in the top zone", async () => {
    const { container, dragStartGrip, dragOverStackAt } = setup();
    const viewport = withViewport(container, {
      scrollHeight: 600,
      clientHeight: 300,
    });
    viewport.scrollTop = 200;
    const flush = frameQueue();
    dragStartGrip(0);
    await settle();
    dragOverStackAt(10); // inside the top zone (0..48)
    await flush(3);
    expect(viewport.scrollTop).toBeLessThan(200);
  });

  it("never starts the loop when the content fits", async () => {
    const { container, dragStartGrip, dragOverStackAt } = setup();
    const viewport = withViewport(container, {
      scrollHeight: 300,
      clientHeight: 300,
    });
    viewport.scrollTop = 0;
    const flush = frameQueue();
    dragStartGrip(0);
    await settle();
    dragOverStackAt(10);
    await flush(3);
    expect(viewport.scrollTop).toBe(0);
  });

  it("announces the edge once when the scroll zone is entered", async () => {
    const { container, dragStartGrip, dragOverStackAt, liveRegion } = setup();
    withViewport(container, { scrollHeight: 600, clientHeight: 300 });
    const flush = frameQueue();
    dragStartGrip(0);
    await settle();
    dragOverStackAt(295);
    await flush(2);
    expect(liveRegion()?.textContent).toContain("Edge of the list");
  });

  it("cancels its animation frame when the drag ends", async () => {
    const cancel = vi.fn();
    const { container, dragStartGrip, rows } = setup();
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      void cb;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", cancel);
    dragStartGrip(0);
    await settle();
    expect(
      container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden,
    ).toBe(true);
    fire(rows[0].querySelector("[data-pl-grip]")!, "dragend");
    await nextTick();
    expect(cancel).toHaveBeenCalled();
  });
});

/* ---------------------------------------------------- infinite scroll */

/**
 * jsdom has no IntersectionObserver, and the behaviour under test is the
 * observer's contract, so this one records every instance — root, rootMargin,
 * what it observed, whether it was disconnected — plus a `trigger()` that
 * plays the callback by hand (the `TableInfiniteScroll.test.ts` idiom). A stub
 * cannot emulate "a disconnected observer stays silent", so the drag cases
 * assert *liveness* instead: a live observer exists, none is live mid-gesture.
 */
interface StubObserver {
  trigger: (isIntersecting?: boolean) => void;
  root: Element | Document | null | undefined;
  margin: string | undefined;
  target?: Element;
  observed: number;
  disconnected: boolean;
  disconnect: () => void;
}

let observers: StubObserver[] = [];

class StubIntersectionObserver {
  entry: StubObserver;

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    const entry: StubObserver = {
      root: options?.root,
      margin: options?.rootMargin,
      observed: 0,
      disconnected: false,
      trigger: (isIntersecting = true) =>
        callback(
          [{ isIntersecting }] as unknown as IntersectionObserverEntry[],
          this as unknown as IntersectionObserver,
        ),
      disconnect: () => {
        entry.disconnected = true;
      },
    };
    this.entry = entry;
    observers.push(entry);
  }

  observe(target: Element): void {
    this.entry.observed += 1;
    this.entry.target = target;
  }

  unobserve(): void {
    /* recorded through `disconnect` only */
  }

  disconnect(): void {
    this.entry.disconnect();
  }
}

const PAGE = { hasMore: true, onLoadMore: async () => {} };

describe("PanelList — infinite scroll", () => {
  beforeEach(() => {
    observers = [];
    vi.stubGlobal("IntersectionObserver", StubIntersectionObserver);
    resetDevWarned();
  });

  const viewportOf = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[data-slot="scrollarea-viewport"]')!;

  const live = () => {
    const alive = observers.filter((observer) => !observer.disconnected);
    return alive[alive.length - 1];
  };

  /**
   * `useScrollOverflow` reads the viewport in a post-flush watcher keyed on the
   * content fingerprint, so the metrics go on the element and a fresh `items`
   * identity is what makes the measurement happen again.
   */
  const withScroll = async (
    wrapper: VueWrapper,
    scrollHeight: number,
    clientHeight: number,
  ) => {
    const viewport = viewportOf(wrapper.element as HTMLElement);
    Object.defineProperty(viewport, "scrollHeight", {
      value: scrollHeight,
      configurable: true,
    });
    Object.defineProperty(viewport, "clientHeight", {
      value: clientHeight,
      configurable: true,
    });
    await wrapper.setProps({ items: ITEMS.map((entry) => item(entry.id)) });
    await flushPromises();
    return viewport;
  };

  it("renders the untouched list byte for byte when unset", () => {
    const twin = setup();
    const pinned = setup({ infiniteScroll: undefined });
    // The house byte-identical rule, with one allowance: `ScrollArea` mints a
    // `useId` per instance for the thumb's `aria-controls`, so two renders of
    // the same list can only differ by that counter.
    const markup = (element: Element) =>
      element.innerHTML
        .replace(/\s(?:id|aria-controls)="[^"]*"/g, ' $1="@generated@"')
        .replace(/v-\d+/g, "v-");
    expect(markup(pinned.wrapper.element)).toBe(markup(twin.wrapper.element));
    expect(pinned.container.querySelector("[data-pl-sentinel]")).toBeNull();
    expect(observers).toHaveLength(0);
    // Unset means no `aria-busy` either — nothing is ever busy in a plain stack.
    expect(
      twin.wrapper.find('[data-slot="scrollarea"]').attributes("aria-busy"),
    ).toBeUndefined();
  });

  it("watches its sentinel inside the list's own viewport", async () => {
    const { container, wrapper } = setup({
      infiniteScroll: { ...PAGE, rootMargin: 120 },
    });
    await flushPromises();
    const sentinel = container.querySelector<HTMLElement>("[data-pl-sentinel]");
    // A sibling of the stack, never a child: a `role="list"` owns listitems only.
    expect(sentinel?.parentElement?.getAttribute("role")).not.toBe("list");
    expect(sentinel?.getAttribute("aria-hidden")).toBe("true");
    const viewport = viewportOf(container);
    expect(viewport.contains(sentinel)).toBe(true);
    const observer = live()!;
    expect(observer.root).toBe(viewport);
    expect(observer.margin).toBe("0px 0px 120px 0px");
    expect(observer.observed).toBe(1);
    // With the feature on, the frame carries the machine-readable state
    // (`aria-busy`) the tail's static text deliberately does not.
    expect(
      wrapper.find('[data-slot="scrollarea"]').attributes("aria-busy"),
    ).toBeDefined();
  });

  it("puts the sentinel away once there is nothing more to load", async () => {
    const { container } = setup({
      infiniteScroll: { hasMore: false, onLoadMore: async () => {} },
    });
    await flushPromises();
    expect(container.querySelector("[data-pl-sentinel]")).toBeNull();
    expect(observers.filter((observer) => !observer.disconnected)).toHaveLength(
      0,
    );
  });

  it("asks for one page per intersection, and says so in the tail", async () => {
    const onLoadMore = vi.fn(async () => {});
    const { wrapper } = setup({ infiniteScroll: { ...PAGE, onLoadMore } });
    await flushPromises();
    expect(wrapper.text()).toContain("Loading more...");
    live()!.trigger();
    live()!.trigger();
    await flushPromises();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("offers a retry when a page fails", async () => {
    const onLoadMore = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValue(undefined);
    const onError = vi.fn();
    const { wrapper } = setup({
      infiniteScroll: { hasMore: true, onLoadMore, onError },
    });
    await flushPromises();
    live()!.trigger();
    await flushPromises();
    expect(wrapper.text()).toContain("Could not load more items.");
    expect(onError).toHaveBeenCalledTimes(1);
    const retry = wrapper
      .findAll("button")
      .find((node) => node.text().includes("Try again"))!;
    await retry.trigger("click");
    await flushPromises();
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).not.toContain("Could not load more items.");
  });

  it("keeps the end marker to itself until the caller asks for it", async () => {
    const finished = { hasMore: false, onLoadMore: async () => {} };

    // Opt-in, which is where the list parts company with the table: a stack the
    // reader is arranging does not need to be told it has a bottom. And jsdom
    // reports no metrics at all, which the overflow hook reads as "unmeasurable"
    // — i.e. overflowing — so this is the very case that would show the line,
    // and it stays hidden because nobody asked for it.
    const unasked = setup({ infiniteScroll: finished });
    await flushPromises();
    expect(unasked.wrapper.text()).not.toContain("You have reached the end");

    const asked = setup({
      infiniteScroll: { ...finished, showEndMarker: true },
    });
    await flushPromises();
    expect(asked.wrapper.text()).toContain("You have reached the end");
  });

  it("marks the end only once there was more than a page to scroll", async () => {
    const finished = { hasMore: false, onLoadMore: async () => {} };
    const asked = { hasMore: false, onLoadMore: async () => {}, showEndMarker: true };

    // The opt-in is not a guarantee: a list whose rows all fit the cap simply
    // ends, marker asked for or not — a footer must never be the thing that
    // makes the content overflow.
    const overflowing = setup({ infiniteScroll: asked });
    await flushPromises();
    expect(overflowing.wrapper.text()).toContain("You have reached the end");

    const fits = setup({ infiniteScroll: asked });
    await flushPromises();
    await withScroll(fits.wrapper, 300, 300);
    expect(fits.wrapper.text()).not.toContain("You have reached the end");

    // And `false` is not merely the default, it is a decision.
    const refused = setup({
      infiniteScroll: { ...finished, showEndMarker: false },
    });
    await flushPromises();
    expect(refused.wrapper.text()).not.toContain("You have reached the end");
  });

  it("holds the fetch back while a drag is live and fires it once after the drop", async () => {
    const onLoadMore = vi.fn(async () => {});
    const view = setup({ infiniteScroll: { ...PAGE, onLoadMore } });
    await flushPromises();
    expect(live()).toBeDefined();

    const dt = view.dragStartGrip(0);
    await settle();
    expect(view.ghost()).toBeTruthy();
    // The sentinel goes with the observer: nothing can ask for a page mid-gesture.
    expect(view.container.querySelector("[data-pl-sentinel]")).toBeNull();
    expect(
      observers.filter((observer) => !observer.disconnected),
    ).toHaveLength(0);
    expect(onLoadMore).not.toHaveBeenCalled();

    view.dragOverStackAt(250);
    await nextTick();
    view.dropStack(dt);
    await settle();
    expect(view.ghost()).toBeNull();
    expect(onLoadMore).not.toHaveBeenCalled();

    // Re-mounted, re-observed: a real observer fires its initial callback for a
    // newly watched target, which is the deferred page. The stub has no such
    // callback of its own, so the test delivers it.
    const observer = live()!;
    expect(observer).toBeDefined();
    observer.trigger();
    await flushPromises();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("lets a page land mid-drag without cancelling the gesture", async () => {
    const view = setup({ infiniteScroll: PAGE });
    const dt = view.dragStartGrip(0);
    await settle();
    expect(view.ghost()).toBeTruthy();
    view.dragOverStackAt(150);
    await nextTick();

    // A page arrives while the ghost is live: the same leading rows, more after
    // them. That is the same order, so the drag lives.
    await view.wrapper.setProps({ items: [...ITEMS, item("delta")] });
    await nextTick();
    expect(view.ghost()).not.toBeNull();

    const rows = Array.from(
      view.container.querySelectorAll<HTMLElement>("[data-pl-row]"),
    );
    rows.forEach((row, index) => {
      row.getBoundingClientRect = () => rectAt(index * 100, 100);
    });
    view.dragOverStackAt(350);
    await nextTick();
    view.dropStack(dt);
    await settle();

    expect(view.ghost()).toBeNull();
    const calls = view.wrapper.emitted("reorder");
    expect(calls).toHaveLength(1);
    expect((calls![0][0] as PanelListItem[]).map((moved) => moved.id)).toEqual([
      "beta",
      "gamma",
      "alpha",
      "delta",
    ]);
  });

  it("still cancels when the order itself moves mid-drag", async () => {
    const view = setup({ infiniteScroll: PAGE });
    const dt = view.dragStartGrip(0);
    await settle();
    expect(view.ghost()).toBeTruthy();

    await view.wrapper.setProps({
      items: [item("gamma"), item("beta"), item("alpha")],
    });
    await settle();
    expect(view.ghost()).toBeNull();
    view.dropStack(dt);
    await nextTick();
    expect(view.wrapper.emitted("reorder")).toBeUndefined();
  });

  it("warns once when infiniteScroll has nothing to scroll", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setup({ infiniteScroll: PAGE, maxHeight: undefined });
    setup({ infiniteScroll: PAGE, maxHeight: undefined });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("no maxHeight");

    warn.mockClear();
    setup({ infiniteScroll: PAGE });
    expect(warn).not.toHaveBeenCalled();
  });
});
