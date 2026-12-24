import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import {
  createEvent,
  fireEvent,
  act,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { PanelList } from "./PanelList";
import type { PanelListItem, PanelListProps } from "./PanelList";
import { resetDevWarned } from "../../../common/devWarn";

const item = (
  id: string,
  extra: Partial<PanelListItem> = {},
): PanelListItem => ({
  id,
  body: <span>{id} body</span>,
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

interface DragHarness {
  rows: HTMLElement[];
  stack: HTMLElement;
  ghost: () => HTMLElement | null;
  dragStartGrip: (index: number) => ReturnType<typeof makeDataTransfer>;
  dragOverStackAt: (clientY: number) => void;
  dropStack: (dt: ReturnType<typeof makeDataTransfer>) => void;
  liveRegion: () => HTMLElement | null;
}

const setup = (
  props: Partial<PanelListProps> = {},
  items: PanelListItem[] = ITEMS,
): DragHarness & {
  onReorder: ReturnType<typeof vi.fn>;
  container: HTMLElement;
  rerender: (props: Partial<PanelListProps>, items?: PanelListItem[]) => void;
} => {
  const onReorder = vi.fn();
  const view = render(
    <PanelList items={items} onReorder={onReorder} maxHeight={300} {...props} />,
  );
  const container = view.container;
  const rows = Array.from(
    container.querySelectorAll<HTMLElement>("[data-pl-row]"),
  );
  const stack = container.querySelector<HTMLElement>('[role="list"]')!;
  // Rows stack 100px tall from y=0; viewport covers 0..300.
  rows.forEach((row, i) => {
    row.getBoundingClientRect = () => rectAt(i * 100, 100);
  });
  return {
    container,
    onReorder,
    rerender: (nextProps, nextItems) =>
      view.rerender(
        <PanelList
          items={nextItems ?? items}
          onReorder={onReorder}
          maxHeight={300}
          {...props}
          {...nextProps}
        />,
      ),
    rows,
    stack,
    ghost: () => container.querySelector<HTMLElement>("[data-pl-ghost]"),
    dragStartGrip: (index) => {
      const grip = rows[index].querySelector<HTMLElement>("[data-pl-grip]")!;
      // The draggable surface is the item Panel (its full rect is the
      // browser's drag-image clone); only a press that began on the grip
      // is honoured, so stage one first.
      fireEvent.pointerDown(grip);
      const panel = rows[index].firstElementChild as HTMLElement;
      const dt = makeDataTransfer();
      fireEvent.dragStart(panel, { dataTransfer: dt });
      return dt;
    },
    dragOverStackAt: (clientY) => {
      // jsdom has no constructible DragEvent: RTL's fallback drops clientY
      // from the init, so define it directly (SmartGridLayout's lesson).
      const event = createEvent.dragOver(stack);
      Object.defineProperty(event, "clientY", { value: clientY });
      Object.defineProperty(event, "dataTransfer", { value: { dropEffect: "none" } });
      fireEvent(stack, event);
    },
    dropStack: (dt) => {
      const event = createEvent.drop(stack);
      Object.defineProperty(event, "dataTransfer", { value: dt });
      fireEvent(stack, event);
    },
    liveRegion: () => container.querySelector<HTMLElement>("[aria-live]"),
  };
};

const orderWithGhost = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll<HTMLElement>("[data-pl-row], [data-pl-ghost]"),
  ).map((el) => el.getAttribute("data-pl-row") ?? "ghost");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("PanelList — rendering", () => {
  it("is exported from the component barrel", async () => {
    const barrel = await import("./index");
    expect(barrel.PanelList).toBeTypeOf("function");
  }, 30_000);

  it("renders each item body in a listitem row", () => {
    setup();
    expect(screen.getByText("alpha body")).toBeTruthy();
    expect(screen.getByText("beta body")).toBeTruthy();
    expect(screen.getByText("gamma body")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("shows a grip per item only while sortable with more than one row", () => {
    const { container } = setup();
    expect(container.querySelectorAll("[data-pl-grip]")).toHaveLength(3);

    const staticView = render(
      <PanelList items={ITEMS} onReorder={vi.fn()} sortable={false} />,
    );
    expect(
      staticView.container.querySelectorAll("[data-pl-grip]"),
    ).toHaveLength(0);

    const single = render(
      <PanelList items={[item("solo")]} onReorder={vi.fn()} />,
    );
    expect(single.container.querySelectorAll("[data-pl-grip]")).toHaveLength(0);
  });

  it("shows no grip for a non-draggable item", () => {
    const { container } = setup(
      {},
      [item("alpha"), item("beta", { draggable: false }), item("gamma")],
    );
    const grips = container.querySelectorAll("[data-pl-grip]");
    expect(grips).toHaveLength(2);
    const betaRow = container.querySelector<HTMLElement>('[data-pl-row="beta"]')!;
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
    expect(
      off.container.querySelector("[data-nested-panel-wash]"),
    ).toBeNull();

    const perItem = setup({}, [
      item("alpha"),
      item("beta", { raisedSurface: false }),
      item("gamma"),
    ]);
    expect(
      perItem.container.querySelector<HTMLElement>('[data-pl-row="beta"]')?.querySelector(
        "[data-nested-panel-wash]",
      ),
    ).toBeNull();
    expect(
      perItem.container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.querySelector(
        "[data-nested-panel-wash]",
      ),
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
    expect(split.container.firstElementChild!.className).toContain("p-8");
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
      warn.mock.calls.some((call) => String(call[0]).includes("duplicate item ids")),
    ).toBe(true);
  });
});

describe("PanelList — pointer drag", () => {
  it("hides the dragged row next frame and shows a tone-tinted ghost", async () => {
    const { container, dragStartGrip } = setup({ tone: "emerald" });
    dragStartGrip(0);
    expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(false);
    await waitFor(() => {
      expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(true);
    });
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
    await waitFor(() =>
      expect(container.querySelector("[data-pl-ghost]")).toBeTruthy(),
    );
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
    await waitFor(() =>
      expect(container.querySelector("[data-pl-ghost]")).toBeTruthy(),
    );
    const ghost = container.querySelector<HTMLElement>("[data-pl-ghost]")!;
    expect(ghost.className).toContain("border-neutral-300");
    expect(ghost.className).not.toContain("border-blue-300");
  });

  it("gives the container a square floor while rows keep Panel's radius", () => {
    // corner defaults to "none" at the container only; rows fall through
    // to Panel's own default (token "rounded-md" → rounded-2xl).
    const { container, rows } = setup();
    expect(container.firstElementChild!.className).toContain("rounded-none");
    rows.forEach((row) => {
      expect(row.firstElementChild!.className).toContain("rounded-2xl");
    });
  });

  it("moves the ghost to the pointer's slot with the midpoint rule", async () => {
    const { dragStartGrip, dragOverStackAt, ghost, container } = setup();
    dragStartGrip(0); // dragging alpha (slot 0 = its home among beta, gamma)
    await waitFor(() => expect(ghost()).toBeTruthy());

    // Below gamma's midpoint (250) → slot 2 → ghost last.
    dragOverStackAt(280);
    await waitFor(() => {
      expect(orderWithGhost(container)).toEqual(["alpha", "beta", "gamma", "ghost"]);
    });

    // Above beta's midpoint (150) with margin → back toward the top.
    dragOverStackAt(20);
    await waitFor(() => {
      expect(orderWithGhost(container)).toEqual(["alpha", "ghost", "beta", "gamma"]);
    });
  });

  it("does not let the ghost hop until the pointer clearly crosses the boundary", () => {
    const { dragStartGrip, dragOverStackAt, container } = setup();
    dragStartGrip(0);
    // Beta midpoint is 150; +16 hysteresis must be exceeded to take slot 2.
    dragOverStackAt(155); // naive says 1, but… it was 0; check what lands
    const order = orderWithGhost(container);
    // Naive slot here: alpha hidden; clientY 155 > beta mid 150 → naive 1.
    // Boundary candidate for 0→1 is candidates[0] = beta, mid 150; 155 < 166
    // → vetoed, ghost stays home (slot 0).
    expect(order[0]).toBe("alpha"); // hidden row first
    expect(order[1]).toBe("ghost");
  });

  it("reorders on drop and calls onReorder with the new order", async () => {
    const { dragStartGrip, dragOverStackAt, dropStack, onReorder, ghost } = setup();
    const dt = dragStartGrip(0);
    await waitFor(() => expect(ghost()).toBeTruthy());
    dragOverStackAt(280); // below gamma's midpoint → last slot
    dropStack(dt);
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder.mock.calls[0][0].map((i: PanelListItem) => i.id)).toEqual([
      "beta",
      "gamma",
      "alpha",
    ]);
    expect(ghost()).toBeNull();
  });

  it("does not call onReorder when the row lands where it started", async () => {
    const { dragStartGrip, dragOverStackAt, dropStack, onReorder } = setup();
    const dt = dragStartGrip(1); // beta starts at candidate slot 1 (before gamma)
    dragOverStackAt(120); // stays above gamma's midpoint → same slot
    dropStack(dt);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("ignores drags that are not ours", () => {
    const { container, stack, dropStack, onReorder } = setup();
    // No dragstart from a grip: dragover/drop from a foreign source must be
    // inert — no ghost, no preventDefault-driven affordances, no reorder.
    fireEvent.dragOver(stack);
    expect(container.querySelector("[data-pl-ghost]")).toBeNull();
    dropStack({ getData: () => "someone-elses-payload" } as never);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("resets cleanly on dragend (no drop)", async () => {
    const { container, rows, ghost, onReorder, dragStartGrip } = setup();
    dragStartGrip(0);
    await waitFor(() => {
      expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(true);
    });
    // dragend fires on the draggable source (the Panel); bubbling from a
    // child reaches the same handler a real browser would deliver to it.
    fireEvent.dragEnd(rows[0].querySelector("[data-pl-grip]")!);
    expect(ghost()).toBeNull();
    expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(false);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("cancels a drag pulled from the panel body without a grip press", () => {
    const { rows } = setup();
    const panel = rows[0].firstElementChild as HTMLElement;
    const dt = makeDataTransfer();
    fireEvent.dragStart(panel, { dataTransfer: dt });
    // The gate never stamped a grip press: the drag is cancelled before
    // any payload is written, so no drag state exists to move the ghost.
    expect(dt.setData).not.toHaveBeenCalled();
    expect(rows[0].hidden).toBe(false);
  });

  it("drops a stale grip press when the body is pressed before dragging", () => {
    const { rows } = setup();
    const panel = rows[0].firstElementChild as HTMLElement;
    fireEvent.pointerDown(rows[0].querySelector("[data-pl-grip]")!);
    // Press lands on the panel body (not the grip) — invalidates the press.
    fireEvent.pointerDown(panel);
    const dt = makeDataTransfer();
    fireEvent.dragStart(panel, { dataTransfer: dt });
    expect(dt.setData).not.toHaveBeenCalled();
  });

  it("cancels when the items key set changes under the drag", async () => {
    const { container, dragStartGrip, ghost, onReorder, rerender } = setup();
    dragStartGrip(0);
    await waitFor(() =>
      expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(true),
    );
    expect(ghost()).toBeTruthy();
    // Caller replaces the list (a refetch): the snapshot is void, so the
    // drag is cancelled — no ghost, nothing hidden, no reorder committed.
    rerender({}, [item("gamma"), item("beta"), item("delta")]);
    expect(ghost()).toBeNull();
    Array.from(container.querySelectorAll<HTMLElement>("[data-pl-row]")).forEach((row) =>
      expect(row.hidden).toBe(false),
    );
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("announces drag state changes", async () => {
    const onDragStateChange = vi.fn();
    const { dragStartGrip, rows } = setup({ onDragStateChange });
    dragStartGrip(0);
    expect(onDragStateChange).toHaveBeenCalledWith("alpha");
    fireEvent.dragEnd(rows[0].querySelector("[data-pl-grip]")!);
    expect(onDragStateChange).toHaveBeenLastCalledWith(null);
  });
});

describe("PanelList — keyboard drag", () => {
  const grips = (container: HTMLElement) =>
    Array.from(container.querySelectorAll<HTMLElement>("[data-pl-grip]"));

  it("picks up on Space: ghost appears, grip reports pressed, live region narrates", async () => {
    const { container, ghost, liveRegion } = setup();
    fireEvent.keyDown(grips(container)[1], { key: " " });
    expect(grips(container)[1].getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => {
      expect(container.querySelector<HTMLElement>('[data-pl-row="beta"]')?.hidden).toBe(true);
    });
    expect(ghost()).toBeTruthy();
    expect(liveRegion()?.textContent).toContain("row 2 of 3");
  });

  it("moves the insertion point with arrows and commits on Space", async () => {
    const { container, ghost, onReorder, liveRegion } = setup();
    const grip = grips(container)[0]; // alpha
    fireEvent.keyDown(grip, { key: " " });
    await waitFor(() => expect(ghost()).toBeTruthy());

    fireEvent.keyDown(grips(container)[0], { key: "ArrowDown" });
    fireEvent.keyDown(grips(container)[0], { key: "ArrowDown" });
    expect(liveRegion()?.textContent).toContain("Row 3 of 3");

    fireEvent.keyDown(grips(container)[0], { key: " " });
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder.mock.calls[0][0].map((i: PanelListItem) => i.id)).toEqual([
      "beta",
      "gamma",
      "alpha",
    ]);
    // Focus rides with the moved item's grip, not the old DOM position.
    await waitFor(() => {
      const focused = document.activeElement as HTMLElement;
      expect(focused?.getAttribute("data-pl-grip")).toBe("true");
      expect(focused.closest("[data-pl-row]")?.getAttribute("data-pl-row")).toBe(
        "alpha",
      );
    });
  });

  it("cancels on Escape without reordering", async () => {
    const { container, ghost, onReorder, liveRegion } = setup();
    fireEvent.keyDown(grips(container)[1], { key: " " });
    await waitFor(() => expect(ghost()).toBeTruthy());
    fireEvent.keyDown(grips(container)[1], { key: "Escape" });
    expect(onReorder).not.toHaveBeenCalled();
    expect(ghost()).toBeNull();
    expect(liveRegion()?.textContent).toContain("Reorder cancelled");
  });

  it("treats non-draggable items as walls", async () => {
    const { container, ghost, onReorder } = setup(
      {},
      [item("alpha"), item("beta", { draggable: false }), item("gamma")],
    );
    fireEvent.keyDown(grips(container)[0], { key: " " }); // alpha
    await waitFor(() => expect(ghost()).toBeTruthy());
    fireEvent.keyDown(grips(container)[0], { key: "ArrowDown" });
    fireEvent.keyDown(grips(container)[0], { key: " " }); // drop
    // alpha cannot pass locked beta; same position means no onReorder.
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("uses the item label in announcements when provided", async () => {
    const { container, liveRegion } = setup(
      {},
      [item("alpha", { label: "First task" }), item("beta"), item("gamma")],
    );
    fireEvent.keyDown(grips(container)[0], { key: " " });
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
    { scrollHeight, clientHeight, top = 0 }: { scrollHeight: number; clientHeight: number; top?: number },
  ) => {
    const viewport = container.querySelector<HTMLElement>(
      '[data-slot="scrollarea-viewport"]',
    )!;
    Object.defineProperty(viewport, "scrollHeight", { value: scrollHeight, configurable: true });
    Object.defineProperty(viewport, "clientHeight", { value: clientHeight, configurable: true });
    viewport.getBoundingClientRect = () => rectAt(top, clientHeight);
    return viewport;
  };

  const frameQueue = () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", () => void 0);
    const flush = (n = 1) => {
      for (let i = 0; i < n; i++) {
        // Frames run inside act: the loop may setState (edge announcement),
        // and a queued update outside act would not render before the assert.
        act(() => {
          const pending = frames.splice(0, frames.length);
          pending.forEach((cb) => cb(performance.now()));
        });
      }
    };
    return flush;
  };

  it("scrolls down while the pointer sits in the bottom zone", async () => {
    const { container, dragStartGrip, dragOverStackAt } = setup();
    const viewport = withViewport(container, { scrollHeight: 600, clientHeight: 300 });
    viewport.scrollTop = 10;
    const flush = frameQueue();
    dragStartGrip(0);
    await waitFor(() =>
      expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(true),
    );
    dragOverStackAt(290); // inside the bottom zone (252..300)
    flush(3);
    expect(viewport.scrollTop).toBeGreaterThan(10);
  });

  it("scrolls up while the pointer sits in the top zone", async () => {
    const { container, dragStartGrip, dragOverStackAt } = setup();
    const viewport = withViewport(container, { scrollHeight: 600, clientHeight: 300 });
    viewport.scrollTop = 200;
    const flush = frameQueue();
    dragStartGrip(0);
    await waitFor(() =>
      expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(true),
    );
    dragOverStackAt(10); // inside the top zone (0..48)
    flush(3);
    expect(viewport.scrollTop).toBeLessThan(200);
  });

  it("never starts the loop when the content fits", async () => {
    const { container, dragStartGrip, dragOverStackAt } = setup();
    const viewport = withViewport(container, { scrollHeight: 300, clientHeight: 300 });
    viewport.scrollTop = 0;
    const flush = frameQueue();
    dragStartGrip(0);
    await waitFor(() =>
      expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(true),
    );
    dragOverStackAt(10);
    flush(3);
    expect(viewport.scrollTop).toBe(0);
  });

  it("announces the edge once when the scroll zone is entered", async () => {
    const { container, dragStartGrip, dragOverStackAt, liveRegion } = setup();
    withViewport(container, { scrollHeight: 600, clientHeight: 300 });
    const flush = frameQueue();
    dragStartGrip(0);
    await waitFor(() =>
      expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(true),
    );
    dragOverStackAt(295);
    flush(2);
    expect(liveRegion()?.textContent).toContain("Edge of the list");
  });

  it("cancels its animation frame when the drag ends", async () => {
    const { container, dragStartGrip, rows } = setup();
    const cancel = vi.fn();
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", cancel);
    dragStartGrip(0);
    await waitFor(() =>
      expect(container.querySelector<HTMLElement>('[data-pl-row="alpha"]')?.hidden).toBe(true),
    );
    fireEvent.dragEnd(rows[0].querySelector("[data-pl-grip]")!);
    expect(cancel).toHaveBeenCalled();
  });
});

/* ---------------------------------------------------------------------------
 * Infinite scroll. jsdom has no IntersectionObserver, and the behaviour under
 * test here is *which* observer is live when — so the stub records its root,
 * its margin and whether it was disconnected. A disconnected observer never
 * calls back in a browser; a stub cannot emulate that, so the tests assert
 * liveness rather than try to trigger a dead one.
 * ------------------------------------------------------------------------ */

interface StubObserver {
  root: unknown;
  margin: string | undefined;
  observed: number;
  disconnected: boolean;
  trigger: (isIntersecting: boolean) => void;
}

let observers: StubObserver[] = [];

class IO {
  root: unknown;
  margin: string | undefined;
  observed = 0;
  disconnected = false;
  trigger: (isIntersecting: boolean) => void;

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.root = options?.root ?? null;
    this.margin = options?.rootMargin as string | undefined;
    this.trigger = (isIntersecting) =>
      callback(
        [{ isIntersecting }] as unknown as IntersectionObserverEntry[],
        this as unknown as IntersectionObserver,
      );
    observers.push(this);
  }
  observe() {
    this.observed += 1;
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
}

const PAGE = { hasMore: true, onLoadMore: async () => {} };

describe("PanelList — infinite scroll", () => {
  beforeEach(() => {
    observers = [];
    vi.stubGlobal("IntersectionObserver", IO);
    resetDevWarned();
  });

  const viewportOf = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[data-slot="scrollarea-viewport"]')!;

  const live = () => {
    const alive = observers.filter((observer) => !observer.disconnected);
    return alive[alive.length - 1];
  };

  /**
   * `useScrollOverflow` reads the viewport in a layout effect keyed on the
   * content fingerprint, so the metrics go on the element and a fresh `items`
   * identity is what makes the measurement happen again.
   */
  const withScroll = (
    view: ReturnType<typeof setup>,
    scrollHeight: number,
    clientHeight: number,
  ) => {
    const viewport = viewportOf(view.container);
    Object.defineProperty(viewport, "scrollHeight", {
      value: scrollHeight,
      configurable: true,
    });
    Object.defineProperty(viewport, "clientHeight", {
      value: clientHeight,
      configurable: true,
    });
    view.rerender({}, ITEMS.map((entry) => item(entry.id)));
    return viewport;
  };

  it("renders the untouched list byte for byte when unset", () => {
    const twin = render(<PanelList items={ITEMS} onReorder={vi.fn()} maxHeight={300} />);
    const pinned = render(
      <PanelList
        items={ITEMS}
        onReorder={vi.fn()}
        maxHeight={300}
        infiniteScroll={undefined}
      />,
    );
    // The house byte-identical rule, with one allowance: `ScrollArea` mints a
    // `useId` per instance for the thumb's `aria-controls`, so two renders of
    // the same list can only differ by that counter.
    const markup = (container: HTMLElement) =>
      container.innerHTML.replace(/_r_\d+/g, "_r_");
    expect(markup(pinned.container)).toBe(markup(twin.container));
    expect(pinned.container.querySelector("[data-pl-sentinel]")).toBeNull();
    expect(observers).toHaveLength(0);
    // The tail is static text, so `aria-busy` is the machine-readable signal —
    // and it appears with the feature, never without it.
    expect(twin.container.querySelector("[data-slot=scrollarea]")).not.toHaveAttribute("aria-busy");
    expect(pinned.container.querySelector("[data-slot=scrollarea]")).not.toHaveAttribute("aria-busy");
  });

  it("watches its sentinel inside the list's own viewport", () => {
    const { container } = setup({ infiniteScroll: { ...PAGE, rootMargin: 120 } });
    const sentinel = container.querySelector<HTMLElement>("[data-pl-sentinel]");
    // A sibling of the stack, never a child: a `role="list"` owns listitems only.
    expect(sentinel?.parentElement?.getAttribute("role")).not.toBe("list");
    expect(sentinel?.getAttribute("aria-hidden")).toBe("true");
    // Loading state rides the scroller frame, not a second live region.
    expect(
      container.querySelector<HTMLElement>("[data-slot=scrollarea]")?.getAttribute("aria-busy"),
    ).not.toBeNull();
    const observer = live();
    expect(observer.root).toBe(viewportOf(container));
    expect(observer.margin).toBe("0px 0px 120px 0px");
    expect(observer.observed).toBe(1);
  });

  it("puts the sentinel away once there is nothing more to load", () => {
    const { container } = setup({
      infiniteScroll: { hasMore: false, onLoadMore: async () => {} },
    });
    expect(container.querySelector("[data-pl-sentinel]")).toBeNull();
    expect(observers.filter((observer) => !observer.disconnected)).toHaveLength(0);
  });

  it("asks for one page per intersection, and says so in the tail", async () => {
    const onLoadMore = vi.fn(async () => {});
    const { container } = setup({ infiniteScroll: { ...PAGE, onLoadMore } });
    expect(container.textContent).toContain("Loading more...");
    await act(async () => {
      live().trigger(true);
    });
    await act(async () => {
      live().trigger(true);
    });
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("offers a retry when a page fails", async () => {
    const onLoadMore = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValue(undefined);
    const onError = vi.fn();
    const { container } = setup({
      infiniteScroll: { hasMore: true, onLoadMore, onError },
    });
    await act(async () => {
      live().trigger(true);
    });
    expect(container.textContent).toContain("Could not load more items.");
    expect(onError).toHaveBeenCalledTimes(1);
    const retry = Array.from(container.querySelectorAll("button")).find(
      (button) => button.textContent?.includes("Try again"),
    )!;
    await act(async () => {
      fireEvent.click(retry);
    });
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    expect(container.textContent).not.toContain("Could not load more items.");
  });

  it("keeps the end marker to itself until the caller asks for it", () => {
    const finished = { hasMore: false, onLoadMore: async () => {} };

    // Opt-in, which is where the list parts company with the table: a stack the
    // reader is arranging does not need to be told it has a bottom. jsdom
    // reports no metrics at all, which the overflow hook reads as
    // "unmeasurable" — i.e. overflowing — so this is the very case that would
    // show the line, and it stays hidden because nobody asked for it.
    const unasked = setup({ infiniteScroll: finished });
    expect(unasked.container.textContent).not.toContain("You have reached the end");

    // Asked for, and the tail says it — in the kit's words, from `kit.table`.
    const asked = setup({
      infiniteScroll: { ...finished, showEndMarker: true },
    });
    expect(asked.container.textContent).toContain("You have reached the end");
    expect(asked.container.querySelector('[data-slot="scrollarea"]')).toBeTruthy();
  });

  it("marks the end only once there was more than a page to scroll", () => {
    const finished = { hasMore: false, onLoadMore: async () => {} };
    // The opt-in is not a guarantee: a list whose rows all fit the cap simply
    // ends, marker asked for or not — a footer must never be the thing that
    // makes the content overflow.
    const asked = setup({
      infiniteScroll: { hasMore: false, onLoadMore: async () => {}, showEndMarker: true },
    });
    expect(asked.container.textContent).toContain("You have reached the end");

    const fits = setup({
      infiniteScroll: { hasMore: false, onLoadMore: async () => {}, showEndMarker: true },
    });
    withScroll(fits, 300, 300);
    expect(fits.container.textContent).not.toContain("You have reached the end");

    // And `false` is not merely the default, it is a decision: the same object
    // with the line refused shows nothing, exactly as the un-asked-for one.
    const refused = setup({
      infiniteScroll: { ...finished, showEndMarker: false },
    });
    expect(refused.container.textContent).not.toContain("You have reached the end");
  });

  it("holds the fetch back while a drag is live and fires it once after the drop", async () => {
    const onLoadMore = vi.fn(async () => {});
    const view = setup({ infiniteScroll: { ...PAGE, onLoadMore } });
    expect(live()).toBeDefined();

    const dt = view.dragStartGrip(0);
    await waitFor(() => expect(view.ghost()).not.toBeNull());
    // The sentinel goes with the observer: nothing can ask for a page mid-gesture.
    expect(view.container.querySelector("[data-pl-sentinel]")).toBeNull();
    expect(observers.filter((observer) => !observer.disconnected)).toHaveLength(0);
    expect(onLoadMore).not.toHaveBeenCalled();

    view.dragOverStackAt(250);
    view.dropStack(dt);
    await waitFor(() => expect(view.ghost()).toBeNull());
    expect(onLoadMore).not.toHaveBeenCalled();

    // Re-mounted, re-observed: a real observer fires its initial callback for a
    // newly watched target, which is the deferred page. The stub has no such
    // callback of its own, so the test delivers it.
    const observer = live();
    expect(observer).toBeDefined();
    await act(async () => {
      observer.trigger(true);
    });
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("lets a page land mid-drag without cancelling the gesture", async () => {
    const view = setup({ infiniteScroll: PAGE });
    const dt = view.dragStartGrip(0);
    await waitFor(() => expect(view.ghost()).not.toBeNull());
    view.dragOverStackAt(150);

    // A page arrives while the ghost is live: the same leading rows, more after
    // them. That is the same order, so the drag lives.
    view.rerender({ maxHeight: 300 }, [...ITEMS, item("delta")]);
    expect(view.ghost()).not.toBeNull();

    const rows = Array.from(
      view.container.querySelectorAll<HTMLElement>("[data-pl-row]"),
    );
    rows.forEach((row, index) => {
      row.getBoundingClientRect = () => rectAt(index * 100, 100);
    });
    view.dragOverStackAt(350);
    view.dropStack(dt);

    await waitFor(() => expect(view.ghost()).toBeNull());
    expect(view.onReorder).toHaveBeenCalledTimes(1);
    expect(
      view.onReorder.mock.calls[0][0].map((moved: PanelListItem) => moved.id),
    ).toEqual(["beta", "gamma", "alpha", "delta"]);
  });

  it("still cancels when the order itself moves mid-drag", async () => {
    const view = setup({ infiniteScroll: PAGE });
    const dt = view.dragStartGrip(0);
    await waitFor(() => expect(view.ghost()).not.toBeNull());

    view.rerender(
      { maxHeight: 300 },
      [item("gamma"), item("beta"), item("alpha")],
    );
    await waitFor(() => expect(view.ghost()).toBeNull());
    view.dropStack(dt);
    expect(view.onReorder).not.toHaveBeenCalled();
  });

  it("warns once when infiniteScroll has nothing to scroll", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<PanelList items={ITEMS} onReorder={vi.fn()} infiniteScroll={PAGE} />);
    render(<PanelList items={ITEMS} onReorder={vi.fn()} infiniteScroll={PAGE} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("no maxHeight");

    warn.mockClear();
    render(
      <PanelList items={ITEMS} onReorder={vi.fn()} maxHeight={300} infiniteScroll={PAGE} />,
    );
    expect(warn).not.toHaveBeenCalled();
  });
});
