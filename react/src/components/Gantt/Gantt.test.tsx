import { describe, it, expect, vi } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Gantt, type GanttProps } from "./Gantt";
import { getSurfaceTextTokens, getSurfaceVariantClasses, SURFACE_GLASS_RIM } from "../../theme/Theme";
import {
  sampleGanttTasks,
  sampleGanttLanes,
  sampleGanttLinks,
  buildRows,
  clampViewRange,
  dateToX,
  effectiveViewHorizon,
  GANTT_RUNG_HORIZONS,
  rungForZoom,
  zoomForSpan,
  toMs,
  computeViewRange,
  computeLinkPaths,
  laneRollupProgress,
  taskRollupProgress,
  applyRowReorder,
  LINK_RIGHT_GUTTER,
  MS_PER_DAY,
} from "../../../../common/gantt";
import type { GanttTask, GanttBarGeometry } from "../../../../common/gantt";

const NOW = new Date("2026-08-30T12:00:00Z");
const tasks = sampleGanttTasks(NOW);
const links = sampleGanttLinks();

const bar = (id: string) =>
  document.querySelector<HTMLElement>(`[data-gantt-bar="${id}"]`)!;

function pointer(win: Window & typeof globalThis, type: string, x: number, y: number) {
  fireEvent(win, new PointerEvent(type, { clientX: x, clientY: y, bubbles: true }));
}

describe("Gantt component", () => {
  it("renders lanes, tasks, bars, scale and the today marker", () => {
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} today={NOW} zoom={16} />,
    );
    // Lane headers.
    expect(screen.getByText("Design")).toBeTruthy();
    expect(screen.getByText("Engineering")).toBeTruthy();
    expect(screen.getByText("Launch")).toBeTruthy();
    // Task names (at least the top-level ones).
    expect(screen.getAllByText("API contracts").length).toBeGreaterThan(0);
    // Bars exist for tasks; the milestone renders its own bar node.
    expect(container.querySelector('[data-gantt-bar="api"]')).toBeTruthy();
    expect(container.querySelector('[data-gantt-bar="ship"]')).toBeTruthy();
    // Two-line time header: month-name label + full-year sublabel (no
    // two-digit year, which read as a day number at day zoom) + a today chip.
    expect(screen.getAllByText("Aug").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2026").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Aug\s*26/)).toBeNull();
    expect(screen.getByText("Today")).toBeTruthy();
    // Lane progress renders in the Progress column (inside the sticky left
    // block), not at the right edge of the row.
    const laneRow = container.querySelector('[data-row-key="lane:design"]');
    expect(laneRow).toBeTruthy();
    const laneLeft = laneRow!.querySelector(":scope > div.sticky");
    const laneTimeline = laneRow!.querySelector(":scope > div.relative");
    expect(laneLeft?.textContent).toMatch(/%$/);
    expect(laneTimeline?.textContent ?? "").not.toContain("%");
    // Column headers.
    expect(screen.getByText("Owner")).toBeTruthy();
    expect(screen.getByText("Progress")).toBeTruthy();
  });

  it("keeps the fixed columns opaque and gap-free so scrolled content can't bleed through", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} />);
    // The row divider lives on each half (sticky block + timeline cell), not
    // on the row root: each half spans the full row height, so there is no
    // 1px strip under the sticky block that scrolled links/grid lines could
    // poke through.
    const taskRow = container.querySelector<HTMLElement>('[data-row-key="task:research"]')!;
    expect(taskRow.className).not.toContain("border-b");
    // The row root must stay overflow-visible: an overflow-hidden row would
    // become the sticky halves' (non-scrolling) scrollport and stop them
    // pinning to the left edge while the timeline scrolls.
    expect(taskRow.className).not.toContain("overflow-hidden");
    const sticky = taskRow.querySelector<HTMLElement>(":scope > div.sticky")!;
    expect(sticky.className).toContain("border-b");
    // The pinned block wears the card, not its own paint: the stylesheet's
    // sticky-cell base composites the panel surface to full alpha, so a tinted
    // chart keeps its hue across the fixed columns.
    expect(sticky.className).toContain("ui-table-sticky-cell");
    expect(sticky.className).toContain("bg-transparent");
    // The sticky halves clip their own content to the row height.
    expect(sticky.className).toContain("overflow-hidden");
    const timelineHalf = taskRow.children[taskRow.children.length - 1] as HTMLElement;
    expect(timelineHalf.className).toContain("border-b");
    // The lane tint sits on an opaque surface inside the sticky block (the
    // translucent band is an overlay on the blended card base), so scrolling
    // never shows through the fixed lane cells.
    const laneRow = container.querySelector<HTMLElement>('[data-row-key="lane:design"]')!;
    const laneSticky = laneRow.querySelector<HTMLElement>(":scope > div.sticky")!;
    expect(laneSticky.className).toContain("ui-table-sticky-cell");
    expect(laneSticky.className).not.toContain("bg-violet-50/70");
    const overlay = laneSticky.querySelector<HTMLElement>(":scope > div.absolute");
    expect(overlay).toBeTruthy();
    expect(overlay!.className).toContain("bg-violet-50/70");
    // Every fixed-column divider (header cells, the header sticky edge, the
    // lane/task sticky edges) carries the same surface-divider token — one
    // line style, same width, same position on every row.
    const dividerToken = getSurfaceTextTokens("elevated").divider.split(" ")[0];
    const headerRow = [...container.querySelectorAll<HTMLElement>('[class*="border-b"]')].find(
      (el) => el.style.height === "52px",
    )!;
    const headerLeft = headerRow.children[0] as HTMLElement;
    expect(headerLeft.className).toContain("border-r");
    expect(headerLeft.className).toContain(dividerToken);
    const headerCell = headerLeft.children[1] as HTMLElement;
    expect(headerCell.className).toContain(dividerToken);
    expect(headerCell.className).not.toContain("/70");
    expect(sticky.className).toContain("border-r");
    expect(laneSticky.className).toContain("border-r");
    expect(laneSticky.className).toContain("overflow-hidden");
  });

  it("hands the pinned blocks the card's blended surface when the chart is tinted", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} variant="tonal" tone="red" />,
    );
    // The panel publishes its precomposed fill — the same variable the
    // stylesheet's sticky-cell base reads, so pinned blocks and card agree.
    const card = container.querySelector<HTMLElement>("[data-gantt]")!;
    expect(card.className).toContain("ui-surface-fill");
    expect(card.className).toContain("dark:[--ui-surface-color:var(--color-red-500)]");
    expect(card.className).toContain("[--ui-surface-base:var(--color-white)]");
    const wearsTheCard = (el: HTMLElement | null) => {
      expect(el).toBeTruthy();
      expect(el!.className).toContain("ui-table-sticky-cell");
      expect(el!.className).toContain("bg-transparent");
      expect(el!.className).not.toContain("bg-neutral-900");
    };
    wearsTheCard(container.querySelector<HTMLElement>("[data-gantt-columns]"));
    wearsTheCard(
      container
        .querySelector<HTMLElement>('[data-row-key="task:research"]')!
        .querySelector<HTMLElement>(":scope > div.sticky"),
    );
    wearsTheCard(
      container
        .querySelector<HTMLElement>('[data-row-key="lane:design"]')!
        .querySelector<HTMLElement>(":scope > div.sticky"),
    );
  });

  it("renders the optional chart header above the column header", () => {
    const { container } = render(
      <Gantt
        tasks={tasks}
        icon={<span data-gantt-chart-icon>R</span>}
        subtitle="Vendor onboarding · REQ-4128"
        title="Northwind Logistics GmbH"
        actions={<span data-gantt-chart-actions>LIVE</span>}
      />,
    );
    expect(screen.getByText("Northwind Logistics GmbH")).toBeTruthy();
    expect(screen.getByText("Vendor onboarding · REQ-4128")).toBeTruthy();
    expect(container.querySelector("[data-gantt-chart-icon]")).toBeTruthy();
    expect(container.querySelector("[data-gantt-chart-actions]")).toBeTruthy();
    // The strip sits directly above the (52px) column header strip.
    const scroller = container.querySelector(".gantt-scroller")!;
    // One up: the scroller lives in the body's relative box (loader anchor).
    const columnHeader = scroller.parentElement!.previousElementSibling!;
    const chartHeader = columnHeader.previousElementSibling!;
    expect(chartHeader.textContent).toContain("Northwind Logistics GmbH");
    expect(chartHeader.textContent).not.toContain("Owner");
    // The zoom selector moves into the header (after the actions) and the
    // floating overlay over the scale window is suppressed.
    expect(chartHeader.textContent).toContain("Quarter");
    expect(columnHeader.textContent).not.toContain("Quarter");
  });

  it("renders header actions between the live pill and the zoom selector", () => {
    const { container } = render(
      <Gantt
        tasks={tasks}
        title="Roadmap"
        actions={<span data-gantt-chart-actions>LIVE</span>}
        headerActions={
          <>
            <button data-gantt-header-btn>By epic</button>
            <button>By priority</button>
          </>
        }
      />,
    );
    const group = container.querySelector('[data-gantt-header-region="end"]')!;
    expect(group.textContent).toContain("By epic");
    expect(group.textContent).toContain("By priority");
    // Strip order: pill → buttons → span selector.
    const pill = container.querySelector("[data-gantt-chart-actions]")!;
    expect(pill.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const hour = screen.getByText("Hour");
    expect(
      group.compareDocumentPosition(hour) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("aligns header actions to the left zone, flush left without a title", () => {
    const { container } = render(
      <Gantt
        tasks={tasks}
        headerActions={<button data-gantt-header-btn>By epic</button>}
        headerActionsAlign="start"
      />,
    );
    const group = container.querySelector('[data-gantt-header-region="start"]')!;
    expect(container.querySelector('[data-gantt-header-region="end"]')).toBeNull();
    // The group rides the flex-1 left zone (flush left — nothing precedes it)
    // and stays before the right-side zoom selector.
    expect((group.parentElement as HTMLElement).className).toContain("flex-1");
    expect(
      group.compareDocumentPosition(screen.getByText("Hour")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("always renders the header strip with the zoom selector, even without header props", () => {
    const { container } = render(<Gantt tasks={tasks} />);
    const scroller = container.querySelector(".gantt-scroller")!;
    const columnHeader = scroller.parentElement!.previousElementSibling!;
    const chartHeader = columnHeader.previousElementSibling!;
    // The strip is always present and carries the zoom selector — it never
    // floats over the scale window.
    expect(chartHeader.textContent).toContain("Quarter");
    expect(chartHeader.textContent).not.toContain("Northwind");
    expect(columnHeader.textContent).not.toContain("Quarter");
  });

  it("shows the empty state when there are no tasks", () => {
    const { container } = render(<Gantt tasks={[]} />);
    expect(screen.getByText("No tasks to display")).toBeTruthy();
    expect(container.querySelector("[data-gantt-empty]")).toBeTruthy();
  });

  it("lets emptyState replace the built-in message", () => {
    render(<Gantt tasks={[]} emptyState={<span>Nothing scheduled</span>} />);
    expect(screen.getByText("Nothing scheduled")).toBeTruthy();
    expect(screen.queryByText("No tasks to display")).toBeNull();
  });

  it("shows a loading skeleton when loading", () => {
    const { container } = render(<Gantt tasks={tasks} loading />);
    expect(container.querySelector("[data-gantt-skeleton]")).toBeTruthy();
    expect(container.querySelector('[data-gantt-bar="api"]')).toBeNull();
    expect(container.querySelector("[data-gantt]")?.getAttribute("aria-busy")).toBe("true");
  });

  it("lets loadingState replace the built-in skeleton", () => {
    const { container } = render(
      <Gantt tasks={tasks} loading loadingState={<div data-testid="custom-loader">Fetching…</div>} />,
    );
    expect(screen.getByTestId("custom-loader")).toBeTruthy();
    expect(container.querySelector("[data-gantt-skeleton]")).toBeNull();
  });

  it("floats a loader over the rows for a non-skeleton loaderType", () => {
    const { container } = render(<Gantt tasks={tasks} loading loaderType="spinner" />);
    const overlay = container.querySelector("[data-gantt-loader]");
    expect(overlay).toBeTruthy();
    expect(overlay?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("[data-gantt-skeleton]")).toBeNull();
    // Existing rows stay visible under the loader — the point of the
    // spinner mode: refreshing a loaded chart never blanks it.
    expect(container.querySelector('[data-gantt-bar="api"]')).toBeTruthy();
  });

  it("prioritizes loading over the empty state", () => {
    const { container } = render(<Gantt tasks={[]} loading />);
    expect(screen.queryByText("No tasks to display")).toBeNull();
    expect(container.querySelector("[data-gantt-empty]")).toBeNull();
    expect(container.querySelector("[data-gantt-skeleton]")).toBeTruthy();
  });

  it("disables the span selector and hides actions while loading", () => {
    const { container } = render(
      <Gantt
        tasks={tasks}
        loading
        actions={<button type="button">LIVE pill</button>}
        headerActions={<button type="button">By epic</button>}
      />,
    );
    // Action regions are host chrome — they vanish against unfinished data.
    expect(screen.queryByText("LIVE pill")).toBeNull();
    expect(screen.queryByText("By epic")).toBeNull();
    // The span selector stays visible, but nothing in it is operable.
    expect(container.querySelector("[data-gantt-toolbar]")).toBeTruthy();
    expect((screen.getByText("Hour") as HTMLButtonElement).disabled).toBe(true);
    expect(
      (container.querySelector('[aria-label="Zoom in"]') as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("freezes every zoom path while loading", () => {
    const { container } = render(<Gantt tasks={tasks} loading />);
    const buttons = [...container.querySelectorAll("[data-gantt-toolbar] button")];
    const preset = (label: string) => buttons.find((b) => b.textContent === label)!;
    // Default zoom (192 px/day, the 12-hour rung) is Week — the active pill.
    expect(preset("Week").className).toContain("bg-white");
    // Disabled buttons never receive a click, and the setter itself guards
    // the paths that bypass them (keyboard +/−, ctrl+wheel): the zoom must
    // not budge while loading.
    fireEvent.click(preset("Hour"));
    fireEvent.keyDown(container.querySelector("[data-gantt]")!, { key: "+" });
    expect(preset("Hour").className).not.toContain("bg-white");
    expect(preset("Week").className).toContain("bg-white");
  });

  it("keeps the skeleton and empty as one fixed block outside the scroller", () => {
    const { container, rerender } = render(<Gantt tasks={tasks} loading />);
    // The skeleton is THE body — no scroller alongside it to reflow.
    expect(container.querySelector(".gantt-scroller")).toBeNull();
    expect(container.querySelector("[data-gantt-skeleton]")!.closest(".gantt-scroller")).toBeNull();
    // A rung jump (host-driven while loading) must not reshape it.
    rerender(<Gantt tasks={tasks} loading zoom={1152} />);
    expect(container.querySelectorAll("[data-gantt-skeleton]")).toHaveLength(1);
    expect(container.querySelector(".gantt-scroller")).toBeNull();
    rerender(<Gantt tasks={[]} loading={false} />);
    const empty = container.querySelector("[data-gantt-empty]")!;
    expect(empty).toBeTruthy();
    expect(empty.closest(".gantt-scroller")).toBeNull();
    expect(container.querySelector(".gantt-scroller")).toBeNull();
  });

  it("runs the open scroll when loading flips off, not while loading", () => {
    const calls: ScrollToOptions[] = [];
    const original = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (opts?: ScrollToOptions | number) {
      if (typeof opts === "object" && opts) calls.push(opts);
    } as typeof Element.prototype.scrollTo;
    try {
      const { rerender } = render(
        <Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={1152} loading />,
      );
      // Nothing to center on — the scroller is untouched while loading.
      expect(calls).toHaveLength(0);
      rerender(<Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={1152} loading={false} />);
      // Data arrived: the open scroll runs then.
      expect(calls).toHaveLength(1);
      expect(calls[0].behavior).toBe("auto");
    } finally {
      if (original) Element.prototype.scrollTo = original;
      else delete (Element.prototype as unknown as { scrollTo?: unknown }).scrollTo;
    }
  });

  it("selects a task on click", () => {
    const onSelect = vi.fn();
    render(<Gantt tasks={tasks} lanes={sampleGanttLanes} onSelect={onSelect} />);
    fireEvent.click(bar("api"));
    expect(onSelect).toHaveBeenCalledWith("api");
  });

  it("moves a task by dragging the bar (snapped, duration preserved)", () => {
    const onTasksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} zoom={16} />,
    );
    expect(container.querySelector('[data-gantt-bar="api"]')).toBeTruthy();

    fireEvent.pointerDown(bar("api"), { clientX: 0, clientY: 0, button: 0 });
    // 160px @ 16px/day = 10 days, snapped to the day.
    pointer(window, "pointermove", 160, 0);
    pointer(window, "pointerup", 160, 0);

    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    const api = next.find((t) => t.id === "api")!;
    const apiOrig = tasks.find((t) => t.id === "api")!;
    expect(toMs(api.start)).toBe(toMs(apiOrig.start) + 10 * MS_PER_DAY);
    expect(toMs(api.end)).toBe(toMs(apiOrig.end) + 10 * MS_PER_DAY);
  });

  it("resizes a task by dragging its start edge", () => {
    const onTasksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} zoom={16} />,
    );
    const api = container.querySelector('[data-gantt-bar="api"]')!;
    const handle = api.querySelector('[title="Resize start"]') as HTMLElement;
    expect(handle).toBeTruthy();

    fireEvent.pointerDown(handle, { clientX: 0, clientY: 0, button: 0 });
    pointer(window, "pointermove", 32, 0); // +2 days on the start edge
    pointer(window, "pointerup", 32, 0);

    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    const apiNext = next.find((t) => t.id === "api")!;
    const apiOrig = tasks.find((t) => t.id === "api")!;
    expect(toMs(apiNext.start)).toBe(toMs(apiOrig.start) + 2 * MS_PER_DAY);
    expect(toMs(apiNext.end)).toBe(toMs(apiOrig.end)); // end unchanged
  });

  it("previews progress live while dragging the knob, committing only on drop", () => {
    const onTasksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} zoom={16} />,
    );
    // webapp-screens is a leaf (groups display their children's roll-up and
    // expose no knob).
    const barEl = container.querySelector<HTMLElement>('[data-gantt-bar="webapp-screens"]')!;
    const knob = barEl.querySelector('[title="Adjust progress"]') as HTMLElement;
    expect(knob).toBeTruthy();

    const left = parseFloat(barEl.style.left);
    const width = parseFloat(barEl.style.width);
    expect(width).toBeGreaterThan(0);

    // Start a progress drag from the knob (webapp-screens is at 20%).
    fireEvent.pointerDown(knob, { clientX: left + width * 0.2, clientY: 100, button: 0 });

    // Mid-drag: the pointer at 80% of the bar — the fill, the knob and the
    // live % chip follow in real time, and the Progress column cell updates;
    // nothing is committed yet.
    pointer(window, "pointermove", left + width * 0.8, 100);
    const overlay = barEl.querySelector<HTMLElement>("[class*='rounded-l-md']")!;
    // The fill is px-true to the FULL task span, not a % of the visible box.
    expect(parseFloat(overlay.style.width)).toBeCloseTo(width * 0.8, 0);
    const chip = barEl.querySelector<HTMLElement>("[class*='bg-neutral-900']");
    expect(chip?.textContent).toBe("80%");
    // Chip (on the bar) + the live Progress column cell both read 80%.
    expect(screen.getAllByText("80%").length).toBe(2);
    expect(onTasksChange).not.toHaveBeenCalled();

    // Drop commits the pointer's value.
    pointer(window, "pointerup", left + width * 0.8, 100);
    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    expect(next.find((t) => t.id === "webapp-screens")!.progress).toBe(0.8);
  });

  it("shows the children's roll-up on group rows — read-only, no progress knob", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} editable zoom={16} />,
    );
    const webapp = tasks.find((t) => t.id === "webapp")!;
    const rollup = taskRollupProgress(tasks, "webapp")!;
    // The roll-up differs from the group's own (now-ignored) progress.
    expect(rollup).not.toBeCloseTo(webapp.progress ?? 0, 5);
    const row = container.querySelector<HTMLElement>('[data-row-key="task:webapp"]')!;
    expect(row.textContent).toContain(`${Math.round(rollup * 100)}%`);
    // The bar's progress overlay is the roll-up width…
    const bar = container.querySelector<HTMLElement>('[data-gantt-bar="webapp"]')!;
    const overlay = ([...bar.children] as HTMLElement[]).find((c) => c.style.width)!;
    expect(parseFloat(overlay.style.width)).toBeCloseTo(
      rollup * parseFloat(bar.style.width),
      0,
    );
    // …and the group exposes no progress knob (its percentage is derived).
    expect(bar.querySelector('[title="Adjust progress"]')).toBeNull();
  });

  it("re-rolls the parent group's progress live while dragging a child's knob", () => {
    const onTasksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} />,
    );
    const barEl = container.querySelector<HTMLElement>('[data-gantt-bar="webapp-screens"]')!;
    const knob = barEl.querySelector('[title="Adjust progress"]') as HTMLElement;
    const groupRow = container.querySelector<HTMLElement>('[data-row-key="task:webapp"]')!;

    const screens = tasks.find((t) => t.id === "webapp-screens")!;
    const groupCommitted = taskRollupProgress(tasks, "webapp")!;
    const groupLive = taskRollupProgress(tasks, "webapp", { ...screens, progress: 0.8 })!;
    expect(Math.round(groupLive * 100)).not.toBe(Math.round(groupCommitted * 100));

    const left = parseFloat(barEl.style.left);
    const width = parseFloat(barEl.style.width);
    fireEvent.pointerDown(knob, { clientX: left + width * 0.2, clientY: 100, button: 0 });
    pointer(window, "pointermove", left + width * 0.8, 100);
    // Mid-drag: the parent group's Progress cell shows the re-rolled %.
    expect(groupRow.textContent).toContain(`${Math.round(groupLive * 100)}%`);
    expect(onTasksChange).not.toHaveBeenCalled();

    pointer(window, "pointerup", left + width * 0.8, 100);
    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    // Committed roll-up holds on re-render (the group's own progress is still
    // whatever it was — the displayed value is the roll-up).
    const c2 = render(
      <Gantt tasks={next} lanes={sampleGanttLanes} onTasksChange={onTasksChange} />,
    ).container;
    expect(
      c2.querySelector('[data-row-key="task:webapp"]')!.textContent,
    ).toContain(`${Math.round(taskRollupProgress(next, "webapp")! * 100)}%`);
  });

  it("re-rolls the lane progress live while dragging a child's knob", () => {
    const onTasksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} />,
    );
    // webapp-screens is a leaf of the eng lane (a group's own progress is
    // ignored by the leaf-based roll-up).
    const barEl = container.querySelector<HTMLElement>('[data-gantt-bar="webapp-screens"]')!;
    const knob = barEl.querySelector('[title="Adjust progress"]') as HTMLElement;
    const laneRow = container.querySelector<HTMLElement>('[data-row-key="lane:eng"]')!;

    const screens = tasks.find((t) => t.id === "webapp-screens")!;
    const committed = laneRollupProgress(tasks, "webapp-screens")!;
    const live = laneRollupProgress(tasks, "webapp-screens", { ...screens, progress: 0.8 })!;
    // The previewed edit actually moves the lane's roll-up (test guard).
    expect(Math.round(live.progress * 100)).not.toBe(Math.round(committed.progress * 100));

    const left = parseFloat(barEl.style.left);
    const width = parseFloat(barEl.style.width);
    fireEvent.pointerDown(knob, { clientX: left + width * 0.2, clientY: 100, button: 0 });
    pointer(window, "pointermove", left + width * 0.8, 100);
    // Mid-drag: the lane header reads the re-rolled %, nothing is committed.
    expect(laneRow.textContent).toContain(`${Math.round(live.progress * 100)}%`);
    expect(onTasksChange).not.toHaveBeenCalled();

    pointer(window, "pointerup", left + width * 0.8, 100);
    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    expect(next.find((t) => t.id === "webapp-screens")!.progress).toBe(0.8);
    // Re-render with the committed tasks: the lane keeps the re-rolled value.
    const c2 = render(
      <Gantt tasks={next} lanes={sampleGanttLanes} onTasksChange={onTasksChange} />,
    ).container;
    expect(c2.querySelector('[data-row-key="lane:eng"]')!.textContent).toContain(
      `${Math.round(live.progress * 100)}%`,
    );
  });

  it("re-rolls the lane progress live while resizing a child bar (duration weights)", () => {
    const onTasksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} zoom={16} />,
    );
    const barEl = container.querySelector<HTMLElement>('[data-gantt-bar="api"]')!;
    const handle = barEl.querySelector('[title="Resize start"]') as HTMLElement;
    const laneRow = container.querySelector<HTMLElement>('[data-row-key="lane:eng"]')!;

    const api = tasks.find((t) => t.id === "api")!;
    const committed = laneRollupProgress(tasks, "api")!;
    // Start edge +2 days shrinks api's duration; api is 100% done, so the
    // lane's duration-weighted roll-up shifts.
    const live = laneRollupProgress(
      tasks,
      "api",
      { ...api, start: toMs(api.start) + 2 * MS_PER_DAY },
    )!;
    expect(Math.round(live.progress * 100)).not.toBe(Math.round(committed.progress * 100));

    fireEvent.pointerDown(handle, { clientX: 0, clientY: 0, button: 0 });
    pointer(window, "pointermove", 32, 0); // +2 days on the start edge
    expect(laneRow.textContent).toContain(`${Math.round(live.progress * 100)}%`);
    expect(onTasksChange).not.toHaveBeenCalled();

    pointer(window, "pointerup", 32, 0);
    expect(onTasksChange).toHaveBeenCalledTimes(1);
  });

  it("previews a move on the dragged bar only — other bars keep their geometry", () => {
    const onTasksChange = vi.fn();
    render(<Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} zoom={16} />);

    const otherIds = ["research", "wireframes", "visual-tokens", "visual-flow", "qa", "docs"];
    const before = new Map<string, string>([["api", bar("api").style.left]]);
    for (const id of otherIds) before.set(id, bar(id).style.left);

    // Start a move drag on "api" and pull it 160px right (10 days @ 16px/day).
    fireEvent.pointerDown(bar("api"), { clientX: 0, clientY: 0, button: 0 });
    pointer(window, "pointermove", 160, 0);

    // The dragged bar previews its new position…
    expect(bar("api").style.left).not.toBe(before.get("api"));
    // …and no other bar picks up the preview (the live dates must not broadcast).
    for (const id of otherIds) {
      expect(bar(id).style.left, id).toBe(before.get(id));
    }

    // Commit: only the dragged task's dates change.
    pointer(window, "pointerup", 160, 0);
    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    for (const t of next) {
      if (t.id === "api") continue;
      expect(t, t.id).toEqual(tasks.find((o) => o.id === t.id));
    }
  });

  it("reorders rows by dragging the row grip", () => {
    const onReorder = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onReorder={onReorder} />,
    );
    // Row geometry from the engine (same inputs the component uses).
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const webappRow = rows.find((r) => r.key === "task:webapp")!;
    const apiRow = rows.find((r) => r.key === "task:api")!;

    const grip = container.querySelector(
      `[data-row-key="task:webapp"] [title="Drag to reorder"]`,
    ) as HTMLElement;
    expect(grip).toBeTruthy();
    fireEvent.pointerDown(grip, { clientX: 0, clientY: 0, button: 0 });
    // Drop in the upper half of the "api" row (before its midpoint) →
    // before api.
    pointer(window, "pointermove", 0, apiRow.top + apiRow.height * 0.25);
    pointer(window, "pointerup", 0, apiRow.top + apiRow.height * 0.25);

    expect(onReorder).toHaveBeenCalledTimes(1);
    const order = onReorder.mock.calls[0][0] as string[];
    expect(order.indexOf("webapp")).toBeLessThan(order.indexOf("api"));
    expect(webappRow.top).toBeGreaterThan(0);
    // A grip press starts a reorder — it must not leave the moved row
    // selected, or the selection tint lingers on it after the drop.
    const movedRow = container.querySelector<HTMLElement>('[data-row-key="task:webapp"]');
    expect(movedRow!.className).not.toMatch(/bg-/);
  });

  it("moves a row down once the pointer crosses the next row's midpoint", () => {
    const onReorder = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onReorder={onReorder} />,
    );
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const apiRow = rows.find((r) => r.key === "task:api")!;
    const qaRow = rows.find((r) => r.key === "task:qa")!;

    const grip = containerGrip(container, "task:webapp");
    fireEvent.pointerDown(grip, { clientX: 0, clientY: 0, button: 0 });
    // Past api's midpoint → after api (webapp drops below api, above qa) —
    // a one-row-down move that used to require reaching qa's band.
    pointer(window, "pointermove", 0, apiRow.top + apiRow.height * 0.75);
    pointer(window, "pointerup", 0, apiRow.top + apiRow.height * 0.75);

    expect(onReorder).toHaveBeenCalledTimes(1);
    const order = onReorder.mock.calls[0][0] as string[];
    const idx = (id: string) => order.indexOf(id);
    expect(idx("api")).toBeLessThan(idx("webapp"));
    expect(idx("webapp")).toBeLessThan(idx("qa"));
    expect(qaRow.top).toBeGreaterThan(0);
  });

  it("does not emit a reorder when the pointer never leaves the dragged block", () => {
    const onReorder = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onReorder={onReorder} />,
    );
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const webappRow = rows.find((r) => r.key === "task:webapp")!;
    const shellRow = rows.find((r) => r.key === "task:webapp-shell")!;
    const grip = containerGrip(container, "task:webapp");
    // Press inside the webapp row; small jitters that stay over the dragged
    // object (its row and its children) never decide a target → nothing to
    // emit.
    fireEvent.pointerDown(grip, { clientX: 0, clientY: 0, button: 0 });
    pointer(window, "pointermove", 0, webappRow.top + webappRow.height * 0.5);
    pointer(window, "pointermove", 0, shellRow.top + shellRow.height * 0.5);
    pointer(window, "pointerup", 0, shellRow.top + shellRow.height * 0.5);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("lifts the dragged block into a floating clone with a full-height ghost slot", () => {
    const onReorder = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onReorder={onReorder} />,
    );
    const taskKeys = () =>
      [...container.querySelectorAll<HTMLElement>('[data-row-key^="task:"]')]
        // Exclude the floating clone (it duplicates the dragged block's keys).
        .filter((r) => !r.closest('[data-gantt-drag-clone="true"]'))
        .map((r) => r.dataset.rowKey!);
    const before = taskKeys();
    expect(before.indexOf("task:webapp")).toBeGreaterThan(before.indexOf("task:api"));

    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const apiRow = rows.find((r) => r.key === "task:api")!;
    const webappRow = rows.find((r) => r.key === "task:webapp")!;
    const pressClientY = webappRow.top + webappRow.height * 0.5;
    const grip = containerGrip(container, "task:webapp");
    fireEvent.pointerDown(grip, { clientX: 12, clientY: pressClientY, button: 0 });

    // Press alone: the block's relative order is untouched (no immediate
    // shift), the in-flow rows close up (webapp's children travel to the
    // clone), and a dashed ghost slot spanning the whole expanded block
    // (webapp + 3 children = 4 × 44px) marks the slot.
    const afterPress = taskKeys();
    expect(afterPress).toEqual(
      before.filter(
        (k) =>
          k !== "task:webapp-shell" &&
          k !== "task:webapp-screens" &&
          k !== "task:webapp-polish",
      ),
    );
    expect(afterPress.indexOf("task:webapp")).toBeGreaterThan(
      afterPress.indexOf("task:api"),
    );
    const ghost = container.querySelector<HTMLElement>(
      '[data-row-key="task:webapp"][data-gantt-ghost="true"]',
    );
    expect(ghost).toBeTruthy();
    // The ghost slot is an empty dashed placeholder at the block's height.
    expect(ghost!.querySelector("div")).toBeTruthy();
    expect(ghost!.textContent ?? "").toBe("");
    expect(ghost!.style.height).toBe(`${4 * 44}px`);
    // The floating clone carries the whole expanded block (4 rows) with the
    // accent grip on the group row. It is portaled to document.body — the
    // variant surface's backdrop-filter would otherwise clip the fixed clone.
    const clone = document.querySelector<HTMLElement>(
      '[data-gantt-drag-clone="true"]',
    );
    expect(clone).toBeTruthy();
    expect(
      clone!.querySelectorAll<HTMLElement>('[data-row-key^="task:"]').length,
    ).toBe(4);
    const cloneGrip = clone!.querySelector<HTMLElement>(
      '[title="Drag to reorder"]',
    );
    expect(cloneGrip).toBeTruthy();
    expect(cloneGrip!.style.color).toContain("var(--color-");
    expect(cloneGrip!.style.color).toContain("-500");
    // (jsdom row rects are 0×0, so the grab offset equals the press pointer
    // position — the clone's top tracks `pointerY − grabY`.)
    expect(clone!.style.top).toBe("0px");
    // No insertion line before the pointer decides a target.
    expect(containerLine(container)).toBeFalsy();

    // Into api's upper half (past its midpoint is not needed yet) → the
    // preview commits: webapp (and its children) shifts above api, the line
    // tracks api's new top edge, and the clone follows the pointer.
    pointer(window, "pointermove", 12, apiRow.top + apiRow.height * 0.25);
    let live = taskKeys();
    expect(live.indexOf("task:webapp")).toBeLessThan(live.indexOf("task:api"));
    expect(live.indexOf("task:webapp-shell")).toBeLessThan(live.indexOf("task:api"));
    const liveRows = buildRows(
      tasks,
      sampleGanttLanes,
      applyRowReorder(tasks, "webapp", "api", undefined).order,
      44,
    ).rows;
    expect(containerLine(container)?.style.top).toBe(
      `${liveRows.find((r) => r.key === "task:api")!.top}px`,
    );
    expect(clone!.style.top).toBe(
      `${apiRow.top + apiRow.height * 0.25 - pressClientY}px`,
    );
    expect(onReorder).not.toHaveBeenCalled();

    // Back into api's lower half → the preview reverts to the natural slot
    // (after api, before qa): moving down one happens past api's midpoint.
    // (The pointer tracks the *live* geometry — after the shift, api sits
    // one block lower, and a pointer inside the moved object's band keeps
    // the current target, so no oscillation.)
    const liveApi = liveRows.find((r) => r.key === "task:api")!;
    pointer(window, "pointermove", 12, liveApi.top + liveApi.height * 0.75);
    live = taskKeys();
    expect(live.indexOf("task:api")).toBeLessThan(live.indexOf("task:webapp"));
    expect(live.indexOf("task:webapp")).toBeLessThan(live.indexOf("task:qa"));

    // Drop → the previewed order commits (the no-op order here), and the
    // clone/ghost/line clear.
    pointer(window, "pointerup", 12, liveApi.top + liveApi.height * 0.75);
    expect(onReorder).toHaveBeenCalledTimes(1);
    const order = onReorder.mock.calls[0][0] as string[];
    expect(order.indexOf("api")).toBeLessThan(order.indexOf("webapp"));
    expect(order.indexOf("webapp")).toBeLessThan(order.indexOf("qa"));
    expect(document.querySelector('[data-gantt-drag-clone="true"]')).toBeNull();
    expect(container.querySelector('[data-gantt-ghost="true"]')).toBeNull();
    expect(containerLine(container)).toBeFalsy();
  });

  it("caps the floating clone to the chart box width", () => {
    // Long chart: the default rung (12h, ±1w window) makes the content
    // thousands of px wide, and an uncapped clone spans all of it — far
    // past what the user can see. The clone takes the chart box's width,
    // pinned over the chart and scrolled to the live window. Pinning (not
    // pointer-offset) is the fix: on a scrolled chart the row's content
    // origin sits at −scrollLeft, and a width-capped clone anchored there
    // walked off-screen entirely — the drag lost its visible item.
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} onReorder={vi.fn()} />,
    );
    const grip = containerGrip(container, "task:webapp");
    // Uncapped (unmeasured host): the clone spans the whole scroll content
    // and still tracks the pointer at the grab offset.
    fireEvent.pointerDown(grip, { clientX: 12, clientY: 0, button: 0 });
    pointer(window, "pointermove", 12, 8);
    const wide = document.querySelector<HTMLElement>('[data-gantt-drag-clone="true"]');
    expect(wide).toBeTruthy();
    expect(parseFloat(wide!.style.width) > 600).toBe(true);
    // Row content origin at x=0, grabbed at 12 → clone left edge at 0.
    expect(wide!.style.left).toBe("0px");
    pointer(window, "pointerup", 12, 8);
    // Measured chart box (600px) with the body scrolled to 1300: the clone
    // pins over the chart box, caps at its width, and shows the same
    // window (its inert viewport scrolled to 1300).
    const proto = HTMLElement.prototype;
    const saved = {
      clientWidth: Object.getOwnPropertyDescriptor(proto, "clientWidth"),
      scrollLeft: Object.getOwnPropertyDescriptor(proto, "scrollLeft"),
      getBoundingClientRect: Object.getOwnPropertyDescriptor(proto, "getBoundingClientRect"),
    };
    let applied = 0;
    Object.defineProperty(proto, "clientWidth", { configurable: true, get: () => 600 });
    Object.defineProperty(proto, "scrollLeft", {
      configurable: true,
      get: () => applied,
      set: (v: number) => {
        applied = v;
      },
    });
    // The scrolled body: row elements sit at x=−1300 (content origin), the
    // chart box itself stays at x=0 — the geometry a real browser reports.
    Object.defineProperty(proto, "getBoundingClientRect", {
      configurable: true,
      value: function (this: HTMLElement) {
        const left = this.hasAttribute("data-row-key") ? -1300 : 0;
        return { left, top: 0, right: left, bottom: 0, width: 0, height: 0, x: left, y: 0, toJSON() {} };
      },
    });
    try {
      applied = 1300; // the body is scrolled — the clone mirrors this window
      const grip2 = containerGrip(container, "task:webapp");
      fireEvent.pointerDown(grip2, { clientX: 12, clientY: 0, button: 0 });
      pointer(window, "pointermove", 12, 8);
      const capped = document.querySelector<HTMLElement>('[data-gantt-drag-clone="true"]');
      expect(capped).toBeTruthy();
      expect(capped!.style.width).toBe("600px");
      // The disappearance: the old pointer-offset put the clone at the
      // row's (scrolled) origin, −1300 — fully off-screen once capped.
      expect(capped!.style.left).toBe("0px"); // pinned to the chart box
      const viewport = document.querySelector<HTMLElement>("[data-gantt-clone-viewport]");
      expect(viewport).toBeTruthy();
      expect(viewport!.scrollLeft).toBe(1300);
      // The rows must live on a full-content-width track (like the live
      // body): shrunk to the capped card, the sticky name block would sit
      // outside the row's own box and the clone would look empty.
      const track = viewport!.firstElementChild as HTMLElement;
      expect(parseFloat(track.style.width) > 600).toBe(true);
      pointer(window, "pointerup", 12, 8);
    } finally {
      for (const key of ["clientWidth", "scrollLeft", "getBoundingClientRect"] as const) {
        const d = saved[key];
        if (d) Object.defineProperty(proto, key, d);
        else delete (proto as unknown as Record<string, unknown>)[key];
      }
    }
  });

  it("reorders a child among its siblings and commits through the tasks channel", () => {
    const onTasksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} />,
    );
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const flowRow = rows.find((r) => r.key === "task:visual-flow")!;

    const grip = containerGrip(container, "task:visual-tokens");
    fireEvent.pointerDown(grip, { clientX: 0, clientY: 0, button: 0 });
    // Below the sibling's midpoint → after it (end of the sibling list).
    pointer(window, "pointermove", 0, flowRow.top + flowRow.height * 0.75);
    pointer(window, "pointerup", 0, flowRow.top + flowRow.height * 0.75);

    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    const kids = next.filter((t) => t.parent === "visual").map((t) => t.id);
    expect(kids).toEqual(["visual-flow", "visual-tokens"]);
  });

  it("resizes the task and owner columns by dragging their header edges", () => {
    const onColumnWidthChange = vi.fn();
    const { container } = render(
      <Gantt
        tasks={tasks}
        lanes={sampleGanttLanes}
        resizableColumns
        onColumnWidthChange={onColumnWidthChange}
      />,
    );
    // Only the task and owner columns are resizable — the progress column
    // has a fixed layout and the grip column is structural.
    const handles = container.querySelectorAll("[data-gantt-col-resize]");
    expect(handles.length).toBe(2);
    expect(container.querySelector('[data-gantt-col-resize="name"]')).toBeTruthy();
    expect(container.querySelector('[data-gantt-col-resize="owner"]')).toBeTruthy();
    expect(container.querySelector('[data-gantt-col-resize="progress"]')).toBeNull();

    const nameHandle = container.querySelector<HTMLElement>(
      '[data-gantt-col-resize="name"]',
    )!;
    // The handle reaches the cell's border box (-right-px) so its line
    // paints on the column border itself.
    expect(nameHandle.className).toContain("-right-px");
    fireEvent.pointerDown(nameHandle, { clientX: 0, clientY: 0, button: 0 });
    // +30px.
    pointer(window, "pointermove", 30, 0);
    pointer(window, "pointerup", 30, 0);

    expect(onColumnWidthChange).toHaveBeenCalledTimes(1);
    const widths = onColumnWidthChange.mock.calls[0][0] as Record<string, number>;
    expect(widths).toEqual({ name: 250, owner: 120, progress: 110 });
    // The body cells follow the new width (sticky block = grip + new sizes).
    const sticky = container.querySelector<HTMLElement>('[data-row-key="task:research"] > div.sticky')!;
    expect(sticky.style.width).toBe(`${36 + 250 + 120 + 110}px`);
    const nameCell = sticky.children[1] as HTMLElement;
    expect(nameCell.style.width).toBe("250px");
  });

  it("clamps a resized column at the minimum width", () => {
    const onColumnWidthChange = vi.fn();
    const { container } = render(
      <Gantt
        tasks={tasks}
        lanes={sampleGanttLanes}
        resizableColumns
        onColumnWidthChange={onColumnWidthChange}
      />,
    );
    const nameHandle = container.querySelector<HTMLElement>(
      '[data-gantt-col-resize="name"]',
    )!;
    fireEvent.pointerDown(nameHandle, { clientX: 0, clientY: 0, button: 0 });
    // Far left — well past the 80px floor.
    pointer(window, "pointermove", -400, 0);
    pointer(window, "pointerup", -400, 0);
    const widths = onColumnWidthChange.mock.calls[0][0] as Record<string, number>;
    expect(widths.name).toBe(80);
  });

  it("passes the surface corner and padding down to the panel", () => {
    const { container, rerender } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} />,
    );
    const root = () => container.querySelector("section[data-gantt]")!;
    // Defaults: the rounded-sm token (semantically 0.5rem → the rounded-lg
    // class) and no padding — today's chrome.
    expect(root().className).toContain("rounded-lg");
    expect(root().className).toContain("p-0");
    rerender(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} corner="rounded-xl" padding="md" />,
    );
    // Token names are semantic steps — the rounded-xl token paints
    // rounded-4xl; the md padding step is p-6 sm:p-8.
    expect(root().className).toContain("rounded-4xl");
    expect(root().className).toContain("p-6");
  });

  it("fills a bounded parent with fullHeight, stepping height down to a min-height", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} fullHeight />);
    const root = container.querySelector<HTMLElement>("section[data-gantt]")!;
    expect(root.className).toContain("h-full");
    // The fixed height style is dropped; the default 520 stays as the floor.
    expect(root.style.height).toBe("");
    expect(root.style.minHeight).toBe("520px");
  });

  it("honours the height prop as the fullHeight floor", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} fullHeight height={400} />,
    );
    expect(container.querySelector<HTMLElement>("section[data-gantt]")!.style.minHeight).toBe(
      "400px",
    );
  });

  it("defaults to the fixed height — no fill class, no floor", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} />);
    const root = container.querySelector<HTMLElement>("section[data-gantt]")!;
    expect(root.className).not.toContain("h-full");
    expect(root.style.height).toBe("520px");
    expect(root.style.minHeight).toBe("");
  });

  it("fullWidth asks the panel for the full width", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} fullWidth />);
    expect(container.querySelector("section[data-gantt]")!.className).toContain("w-full");
  });

  it("renders the none variant without card paint", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} variant="none" />,
    );
    const root = container.querySelector("section[data-gantt]")!;
    expect(root).toHaveAttribute("data-variant", "none");
    expect(container.innerHTML).not.toContain("bg-none-");
    expect(root.className).not.toContain("shadow");
  });

  it("controlsVariant and controlsTone pin the zoom pill independently of the chart", () => {
    const { container } = render(
      <Gantt
        tasks={tasks}
        lanes={sampleGanttLanes}
        variant="none"
        controlsVariant="elevated"
        controlsTone="blue"
      />,
    );
    // The chart itself stays unpainted…
    expect(container.querySelector("section[data-gantt]")!).toHaveAttribute(
      "data-variant",
      "none",
    );
    // …while the pill wears the pinned elevated + blue chrome.
    const pill = container.querySelector<HTMLElement>("[data-gantt-toolbar]")!;
    expect(pill.className).toContain(getSurfaceVariantClasses("elevated", "blue"));
  });

  it("the zoom pill still follows the chart surface when the controls props are unset", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} variant="tonal" />);
    const pill = container.querySelector<HTMLElement>("[data-gantt-toolbar]")!;
    expect(pill.className).toContain(getSurfaceVariantClasses("tonal", "none"));
  });

  it("columnEdges boxes the fixed table — left line plus the always-on seam", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} columnEdges />,
    );
    // Task-row and lane-row sticky blocks…
    const taskSticky = container.querySelector<HTMLElement>(
      '[data-row-key="task:research"] > div.sticky',
    )!;
    const laneSticky = container.querySelector<HTMLElement>(
      '[data-row-key="lane:design"] > div.sticky',
    )!;
    expect(taskSticky.className).toContain("border-l");
    expect(laneSticky.className).toContain("border-l");
    // …and the header column strip line up on the same x.
    expect(container.querySelector<HTMLElement>("[data-gantt-columns]")!.className).toContain(
      "border-l",
    );
    // The right seam is always painted, so the table reads as boxed.
    expect(taskSticky.className).toContain("border-r");
  });

  it("column edges are off by default (no left line anywhere in the table)", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} />);
    const taskSticky = container.querySelector<HTMLElement>(
      '[data-row-key="task:research"] > div.sticky',
    )!;
    expect(taskSticky.className).not.toContain("border-l");
    expect(container.querySelector<HTMLElement>("[data-gantt-columns]")!.className).not.toContain(
      "border-l",
    );
  });

  it("the none surface frames the table — rounded column-header strip over a closed body", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} variant="none" />,
    );
    const parts = [...container.querySelectorAll<HTMLElement>("[data-gantt-frame]")];
    expect(parts).toHaveLength(2);
    const [head, body] = parts;
    // Top half: the column-header strip carries the top border and the
    // rounded top corners (default rounded-sm token = 0.5rem), and clips
    // its opaque children to the round.
    expect(head.className).toContain("border-t");
    expect(head.className).toContain("border-x");
    expect(head.className).toContain("overflow-hidden");
    expect(head.style.borderRadius.startsWith("0.5rem 0.5rem 0 0")).toBe(true);
    // Bottom half: the body scroller closes the box.
    expect(body.className).toContain("border-b");
    expect(body.className).toContain("border-x");
    expect(body.style.borderRadius.startsWith("0 0 0.5rem 0.5rem")).toBe(true);
    // The seam under the chart header is the frame's own top border — the
    // chart header strip adds no border of its own, so the line never
    // doubles at the table's top.
    const chartHeader = head.previousElementSibling!;
    expect(chartHeader.className).not.toContain("border-b");
  });

  it("the table frame's corners follow the corner prop on both halves", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} variant="none" corner="rounded-xl" />,
    );
    const [head, body] = [...container.querySelectorAll<HTMLElement>("[data-gantt-frame]")];
    expect(head.style.borderRadius).toContain("2rem");
    expect(body.style.borderRadius).toContain("2rem");
  });

  it("column edges on a framed table draw one line, not two", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} variant="none" columnEdges />,
    );
    // The frame's border-x is the table's left line — the sticky blocks and
    // header strip must not stack their own beside it.
    const taskSticky = container.querySelector<HTMLElement>(
      '[data-row-key="task:research"] > div.sticky',
    )!;
    expect(taskSticky.className).not.toContain("border-l");
    expect(container.querySelector<HTMLElement>("[data-gantt-columns]")!.className).not.toContain(
      "border-l",
    );
    // The fixed/timeline seam still belongs to the rows.
    expect(taskSticky.className).toContain("border-r");
  });

  it("painted variants draw no table frame — the card is already the box", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} />);
    expect(container.querySelector("[data-gantt-frame]")).toBeNull();
  });

  it("honours the initial columnWidths prop", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} columnWidths={{ name: 300 }} />,
    );
    const sticky = container.querySelector<HTMLElement>('[data-row-key="task:research"] > div.sticky')!;
    // 36 (grip) + 300 (name) + 120 (owner) + 110 (progress).
    expect(sticky.style.width).toBe("566px");
    // Without resizableColumns no resize handles render.
    expect(container.querySelectorAll("[data-gantt-col-resize]").length).toBe(0);
  });

  /** Grip of a task row (shared by the grip drag tests). */
  function containerGrip(container: HTMLElement, rowKey: string) {
    const grip = container.querySelector(
      `[data-row-key="${rowKey}"] [title="Drag to reorder"]`,
    ) as HTMLElement;
    expect(grip).toBeTruthy();
    return grip;
  }

  /** The reorder insertion line, if any. */
  function containerLine(container: HTMLElement) {
    return [...container.querySelectorAll("div")].find(
      (d) => d.className.includes("h-0.5") && d.className.includes("z-30"),
    ) as HTMLElement | undefined;
  }

  it("creates a dependency by dragging from a bar edge handle", () => {
    const onLinksChange = vi.fn();
    const { container } = render(
      <Gantt
        tasks={tasks}
        links={[]}
        lanes={sampleGanttLanes}
        onLinksChange={onLinksChange}
        zoom={16}
      />,
    );
    const range = computeViewRange(
      tasks.map((t) => toMs(t.start)),
      tasks.map((t) => toMs(t.end)),
    );
    const apiGeom = (() => {
      const api = tasks.find((t) => t.id === "api")!;
      const left = dateToX(toMs(api.start), range.start, 16);
      const width = Math.max(6, dateToX(toMs(api.end), range.start, 16) - left);
      return { left, width };
    })();
    const webappGeom = (() => {
      const w = tasks.find((t) => t.id === "webapp")!;
      const left = dateToX(toMs(w.start), range.start, 16);
      return { left, width: Math.max(6, dateToX(toMs(w.end), range.start, 16) - left) };
    })();
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const webappRow = rows.find((r) => r.key === "task:webapp")!;

    const handle = container.querySelector(
      '[aria-label="Create dependency from end of API contracts"]',
    ) as HTMLElement;
    expect(handle).toBeTruthy();
    fireEvent.pointerDown(handle, { clientX: apiGeom.left + apiGeom.width, clientY: 0, button: 0 });
    // Drop inside the webapp bar.
    pointer(window, "pointermove", webappGeom.left + 10, webappRow.top + 10);
    pointer(window, "pointerup", webappGeom.left + 10, webappRow.top + 10);

    expect(onLinksChange).toHaveBeenCalledTimes(1);
    const next = onLinksChange.mock.calls[0][0];
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ source: "api", target: "webapp", type: "fs" });
  });

  it("shows a collision-free rubber preview while dragging a dependency", () => {
    const { container } = render(
      <Gantt tasks={tasks} links={[]} lanes={sampleGanttLanes} onLinksChange={() => {}} zoom={16} />,
    );
    const range = computeViewRange(
      tasks.map((t) => toMs(t.start)),
      tasks.map((t) => toMs(t.end)),
    );
    const api = tasks.find((t) => t.id === "api")!;
    const apiGeom = {
      left: dateToX(toMs(api.start), range.start, 16),
      width: Math.max(6, dateToX(toMs(api.end), range.start, 16) - dateToX(toMs(api.start), range.start, 16)),
    };
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const webappRow = rows.find((r) => r.key === "task:webapp")!;
    const w = tasks.find((t) => t.id === "webapp")!;
    const webappGeom = {
      left: dateToX(toMs(w.start), range.start, 16),
      width: Math.max(6, dateToX(toMs(w.end), range.start, 16) - dateToX(toMs(w.start), range.start, 16)),
    };

    const handle = container.querySelector(
      '[aria-label="Create dependency from end of API contracts"]',
    ) as HTMLElement;
    fireEvent.pointerDown(handle, { clientX: apiGeom.left + apiGeom.width, clientY: 0, button: 0 });
    // Move over the webapp bar — before releasing, the rubber preview is live.
    pointer(window, "pointermove", webappGeom.left + 10, webappRow.top + 10);

    const rubberPath = Array.from(container.querySelectorAll("path")).find(
      (p) => p.getAttribute("stroke-dasharray") === "5 3",
    );
    expect(rubberPath).toBeTruthy(); // the preview is drawn
    const d = rubberPath!.getAttribute("d")!;
    expect(d).toMatch(/^M /); // a real routed path
    // Port nodes are drawn at both ends (source right edge + target left edge / pointer).
    const circles = Array.from(container.querySelectorAll("circle"));
    expect(circles.length).toBeGreaterThanOrEqual(4);
    const srcPortX = apiGeom.left + apiGeom.width;
    expect(
      circles.some((c) => Math.abs(Number(c.getAttribute("cx")) - srcPortX) < 1),
    ).toBe(true); // the source port node sits on the source's right edge

    pointer(window, "pointerup", webappGeom.left + 10, webappRow.top + 10);
  });

  it("fans out the ports of links sharing a source (16px slots, no stacking)", () => {
    const fanTasks: GanttTask[] = [
      { id: "fa", name: "A", start: "2026-08-10", end: "2026-08-14", lane: "fl" },
      { id: "fb", name: "B", start: "2026-08-20", end: "2026-08-24", lane: "fl" },
      { id: "fc", name: "C", start: "2026-08-24", end: "2026-08-28", lane: "fl" },
    ];
    const { container } = render(
      <Gantt
        tasks={fanTasks}
        links={[
          { id: "f1", source: "fa", target: "fb" },
          { id: "f2", source: "fa", target: "fc" },
        ]}
        lanes={[{ id: "fl", label: "Lane" }]}
      />,
    );
    // Port dots: group by cx (each x position = one bar edge). The source's
    // right edge carries both links — its two distinct cy's differ by the
    // 16px fan spacing instead of stacking on one point.
    const circles = Array.from(container.querySelectorAll("circle"));
    const byX = new Map<number, Set<number>>();
    for (const c of circles) {
      const x = Number(c.getAttribute("cx"));
      const y = Number(c.getAttribute("cy"));
      const set = byX.get(x) ?? new Set<number>();
      set.add(y);
      byX.set(x, set);
    }
    const fanned = [...byX.values()].find((ys) => ys.size === 2);
    expect(fanned).toBeTruthy();
    const [y1, y2] = [...fanned!];
    expect(Math.abs(y1 - y2)).toBeCloseTo(16, 5);
  });

  it("selects a link (revealing a delete control) and removes it via the Delete key", () => {
    const onLinksChange = vi.fn();
    const { container } = render(
      <Gantt
        tasks={tasks}
        links={[{ source: "research", target: "wireframes", type: "fs" }]}
        lanes={sampleGanttLanes}
        onLinksChange={onLinksChange}
      />,
    );
    const ganttRoot = container.querySelector("[data-gantt]") as HTMLElement;
    // Click the connector to select it (its <title> names the pair).
    const path = Array.from(container.querySelectorAll("path")).find(
      (p) => p.querySelector("title")?.textContent?.includes("→"),
    ) as SVGPathElement;
    expect(path).toBeTruthy();
    fireEvent.click(path);

    // A delete control appears and the chart gains focus (so Delete works).
    const chip = container.querySelector(
      'button[title="Remove this dependency (or press Delete)"]',
    );
    expect(chip).toBeTruthy();
    expect(document.activeElement).toBe(ganttRoot);

    // The Delete key removes the selected link.
    fireEvent.keyDown(ganttRoot, { key: "Delete" });
    expect(onLinksChange).toHaveBeenCalledTimes(1);
    expect(onLinksChange.mock.calls[0][0]).toHaveLength(0);
  });

  it("removes the selected link by clicking its delete control", () => {
    const onLinksChange = vi.fn();
    const { container } = render(
      <Gantt
        tasks={tasks}
        links={[{ source: "research", target: "wireframes", type: "fs" }]}
        lanes={sampleGanttLanes}
        onLinksChange={onLinksChange}
      />,
    );
    const path = Array.from(container.querySelectorAll("path")).find(
      (p) => p.querySelector("title")?.textContent?.includes("→"),
    ) as SVGPathElement;
    fireEvent.click(path);
    const chip = container.querySelector(
      'button[title="Remove this dependency (or press Delete)"]',
    ) as HTMLButtonElement;
    expect(chip).toBeTruthy();
    fireEvent.click(chip);
    expect(onLinksChange).toHaveBeenCalledTimes(1);
    expect(onLinksChange.mock.calls[0][0]).toHaveLength(0);
  });

  it("clears the link selection (and its delete control) when clicking outside", () => {
    const { container } = render(
      <Gantt
        tasks={tasks}
        links={[{ source: "research", target: "wireframes", type: "fs" }]}
        lanes={sampleGanttLanes}
        onLinksChange={vi.fn()}
      />,
    );
    const path = Array.from(container.querySelectorAll("path")).find(
      (p) => p.querySelector("title")?.textContent?.includes("→"),
    ) as SVGPathElement;
    fireEvent.click(path);
    const chip = container.querySelector(
      'button[title="Remove this dependency (or press Delete)"]',
    );
    expect(chip).toBeTruthy();
    // Pressing a bar (outside the connector) → the selection clears.
    // (Pointerdown, not click: interactive bars suppress the click event.)
    fireEvent.pointerDown(document.querySelector('[data-gantt-bar="api"]')!);
    expect(
      container.querySelector('button[title="Remove this dependency (or press Delete)"]'),
    ).toBeNull();
    // Re-select, then press the chart background → clears again.
    fireEvent.click(path);
    expect(chip).toBeTruthy();
    fireEvent.pointerDown(container.querySelector("[data-gantt]")!);
    expect(
      container.querySelector('button[title="Remove this dependency (or press Delete)"]'),
    ).toBeNull();
  });

  it("selects a link by clicking a few px off the stroke (hit radius)", () => {
    const onLinksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} onLinksChange={onLinksChange} />,
    );

    // Mirror the component's link geometry (same engine inputs).
    const range = computeViewRange(
      tasks.map((t) => toMs(t.start)),
      tasks.map((t) => toMs(t.end)),
    );
    const zoom = 16;
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const bars = new Map<string, GanttBarGeometry>();
    for (const row of rows) {
      if (!row.task) continue;
      const t = row.task;
      const milestone = t.type === "milestone";
      const left = dateToX(toMs(t.start), range.start, zoom);
      const width = milestone ? 0 : Math.max(6, dateToX(toMs(t.end), range.start, zoom) - left);
      bars.set(t.id, { taskId: t.id, left, width, top: row.top, height: row.height, milestone });
    }
    const paths = computeLinkPaths(links, bars, "blue");

    // Aim at a horizontal leg's middle, 3px below it — outside the 1.5px
    // stroke (previously unselectable), inside the hit radius.
    let aim: { index: number; x: number; y: number } | null = null;
    paths.forEach((p, index) => {
      if (aim) return;
      for (let i = 0; i + 1 < p.points.length; i++) {
        const [x1, y1] = p.points[i];
        const [x2, y2] = p.points[i + 1];
        if (y1 === y2 && Math.abs(x2 - x1) > 40) {
          aim = { index, x: (x1 + x2) / 2, y: y1 + 3 };
          return;
        }
      }
    });
    expect(aim).toBeTruthy();
    const a = aim!;

    // jsdom reports zero rects, so client coords == local svg coords.
    const hitPath = container.querySelectorAll("[data-gantt-link-hit]")[a.index] as SVGPathElement;
    expect(hitPath).toBeTruthy();
    fireEvent.click(hitPath, { clientX: a.x, clientY: a.y });

    // The off-stroke click selects the aimed link: exactly one visible path is
    // thickened (2.5) and its delete chip is visible.
    const chip = container.querySelector(
      'button[title="Remove this dependency (or press Delete)"]',
    );
    expect(chip).toBeTruthy();
    const visible = Array.from(
      container.querySelectorAll("path[data-gantt-keep-link-selection]"),
    ).filter((p) => (p.getAttribute("stroke-width") ?? "1.5") === "2.5");
    expect(visible.length).toBe(1);
  });

  it("re-routes a dependency live while its source bar is dragged", () => {
    const onTasksChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} onTasksChange={onTasksChange} zoom={16} />,
    );
    // The VISIBLE stroke path (the hit path also carries the same <title>).
    const visibleOf = (pair: string) =>
      Array.from(container.querySelectorAll("path"))
        .filter((p) => p.querySelector("title")?.textContent?.includes(pair))
        .pop() as SVGPathElement;
    const startX = (d: string) => Number(d.match(/^M\s*([\d.-]+)/)![1]);
    const endXY = (d: string) => {
      const n = d.match(/-?\d+(\.\d+)?/g)!;
      return [Number(n[n.length - 2]), Number(n[n.length - 1])] as const;
    };

    const dBefore = visibleOf("research → wireframes").getAttribute("d")!;
    const endBefore = endXY(dBefore);

    // Drag the source bar 160px right (10 days @ 16px/day) — mid-drag.
    fireEvent.pointerDown(bar("research"), { clientX: 0, clientY: 0, button: 0 });
    pointer(window, "pointermove", 160, 0);

    const dMid = visibleOf("research → wireframes").getAttribute("d")!;
    expect(dMid).not.toBe(dBefore);
    // The route departs from the source port, which moved with the bar…
    expect(startX(dMid) - startX(dBefore)).toBeCloseTo(160, 1);
    // …while it still lands on the (unmoved) target port.
    expect(endXY(dMid)).toEqual(endBefore);

    pointer(window, "pointerup", 160, 0);
    expect(onTasksChange).toHaveBeenCalledTimes(1);
  });

  it("uses one route-derived width for the body content and dependency layer", () => {
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} />,
    );
    const scroller = container.querySelector<HTMLElement>(".gantt-scroller")!;
    // ScrollArea owns the viewport; the sized content is its content slot's
    // single child (`.gantt-scroller` stays on the ScrollArea frame).
    const content = scroller.querySelector<HTMLElement>(
      '[data-slot="scrollarea-content"] > div',
    )!;
    const layer = container.querySelector<HTMLElement>("[data-gantt-link-layer]")!;
    const contentWidth = Number.parseFloat(content.style.width);
    const layerLeft = Number.parseFloat(layer.style.left);
    const layerWidth = Number.parseFloat(layer.style.width);
    expect(contentWidth).toBeCloseTo(layerLeft + layerWidth, 5);
  });

  it("moves a focused task with the arrow keys", () => {
    const onTasksChange = vi.fn();
    render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} zoom={96} />,
    );
    const el = bar("api");
    el.focus();
    fireEvent.keyDown(el, { key: "ArrowRight" });
    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    const api = next.find((t) => t.id === "api")!;
    const apiOrig = tasks.find((t) => t.id === "api")!;
    expect(toMs(api.start)).toBe(toMs(apiOrig.start) + MS_PER_DAY);
  });

  it("nudges by the visible cell: a nudge follows the current rung", () => {
    const onTasksChange = vi.fn();
    render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} onTasksChange={onTasksChange} today={NOW} zoom={1152} />,
    );
    const el = bar("api");
    el.focus();
    // On the 1-hour rung the grid is hourly, so a day-snap nudge steps an hour.
    fireEvent.keyDown(el, { key: "ArrowRight" });
    expect(onTasksChange).toHaveBeenCalledTimes(1);
    const next = onTasksChange.mock.calls[0][0] as GanttTask[];
    const api = next.find((t) => t.id === "api")!;
    const apiOrig = tasks.find((t) => t.id === "api")!;
    expect(toMs(api.start)).toBe(toMs(apiOrig.start) + 3_600_000);
  });

  it("collapses a lane via its caret", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} />);
    const before = container.querySelectorAll('[data-gantt-bar]').length;
    const engCaret = screen.getByLabelText("Collapse Engineering");
    fireEvent.click(engCaret);
    const after = container.querySelectorAll('[data-gantt-bar]').length;
    expect(after).toBeLessThan(before);
  });

  it("zooms to a preset through the toolbar (controlled)", () => {
    const onZoomChange = vi.fn();
    render(
      <Gantt
        tasks={tasks}
        lanes={sampleGanttLanes}
        zoom={16}
        onZoomChange={onZoomChange}
      />,
    );
    fireEvent.click(screen.getByText("Month"));
    expect(onZoomChange).toHaveBeenCalledWith(96);
  });

  it("zooms to the Hour preset through the toolbar (controlled)", () => {
    const onZoomChange = vi.fn();
    render(
      <Gantt
        tasks={tasks}
        lanes={sampleGanttLanes}
        zoom={48}
        onZoomChange={onZoomChange}
      />,
    );
    fireEvent.click(screen.getByText("Hour"));
    expect(onZoomChange).toHaveBeenCalledWith(1152);
  });

  it("jumps to the new 10 min preset through the toolbar (controlled)", () => {
    const onZoomChange = vi.fn();
    render(
      <Gantt
        tasks={tasks}
        lanes={sampleGanttLanes}
        zoom={192}
        onZoomChange={onZoomChange}
      />,
    );
    fireEvent.click(screen.getByText("10 min"));
    expect(onZoomChange).toHaveBeenCalledWith(2880);
  });

  it("labels every hour on the hour rung — and quantizes an off-rung zoom first", () => {
    // 500 px/day is not a rung; the chart renders on its nearest one (384)
    // and the stepper steps from there.
    const onZoomChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={500} onZoomChange={onZoomChange} />,
    );
    fireEvent.click(container.querySelector('[aria-label="Zoom in"]')!);
    expect(onZoomChange).toHaveBeenCalledWith(1152); // next rung up from 384
    const { container: hourView } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={1152} />,
    );
    // 48px hour columns: every hour carries its own label (labelSpan 1).
    const spans = hourView.querySelectorAll("[data-gantt-label-span]");
    expect(spans.length).toBeGreaterThan(0);
    for (const el of spans) expect(el.getAttribute("data-gantt-label-span")).toBe("1");
    // Labels escape their narrow column box: nowrap overlays, no truncation.
    const label = spans[0].firstElementChild as HTMLElement;
    expect(label.textContent).toMatch(/^\d+$/);
    expect(label.className).toContain("whitespace-nowrap");
  });

  it("walks the ladder one rung per zoom action", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} initialZoom={192} />,
    );
    const root = container.querySelector("[data-gantt]")!;
    const active = () =>
      [...container.querySelectorAll("[data-gantt-toolbar] button")].find((b) =>
        b.className.includes("bg-white"),
      )?.textContent;
    expect(active()).toBe("Week");
    // One keypress = one rung: Week(192) → Day(384).
    fireEvent.keyDown(root, { key: "+" });
    expect(active()).toBe("Day");
    fireEvent.keyDown(root, { key: "-" });
    expect(active()).toBe("Week");
    // The stepper buttons move a single rung too.
    fireEvent.click(container.querySelector('[aria-label="Zoom in"]')!);
    expect(active()).toBe("Day");
  });

  it("steps one rung per accumulated pinch gesture", () => {
    const onZoomChange = vi.fn();
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={192} onZoomChange={onZoomChange} />,
    );
    const scroller = container.querySelector('[data-slot="scrollarea-viewport"]')!;
    const wheel = (deltaY: number) =>
      scroller.dispatchEvent(
        new WheelEvent("wheel", { deltaY, ctrlKey: true, bubbles: true, cancelable: true }),
      );
    // Half a gesture does nothing; the ladder is not a runaway.
    wheel(-60);
    expect(onZoomChange).not.toHaveBeenCalled();
    wheel(-60);
    expect(onZoomChange).toHaveBeenLastCalledWith(384); // one rung in
    // A direction change restarts the accumulator — 200px is a fresh full
    // gesture, one rung out.
    wheel(200);
    expect(onZoomChange).toHaveBeenLastCalledWith(96);
    expect(onZoomChange).toHaveBeenCalledTimes(2);
    // A trailing 60px in the new direction hasn't paid for a rung yet.
    wheel(60);
    expect(onZoomChange).toHaveBeenCalledTimes(2);
  });

  it("auto-scrolls to today on open and on tier jumps, never on fine zoom", () => {
    // No other component in the chart calls `scrollTo` (the scroller sync
    // only reads/writes `scrollLeft`), so every recorded call is ours.
    const calls: ScrollToOptions[] = [];
    const original = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (opts?: ScrollToOptions | number) {
      if (typeof opts === "object" && opts) calls.push(opts);
    } as typeof Element.prototype.scrollTo;
    const ganttCalls = () => calls;
    try {
      const { rerender } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={288} />);
      // Opening jumps to "now" instantly — no animation from the initial edge.
      expect(ganttCalls()).toHaveLength(1);
      expect(ganttCalls()[0].behavior).toBe("auto");
      // 288 and 384 are the same rung (6h) — stepping within a scale never
      // re-centers, it keeps the user's manual scroll.
      rerender(<Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={384} />);
      expect(ganttCalls()).toHaveLength(1);
      // A rung jump (6h → 1d) re-centers, animated.
      rerender(<Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={48} />);
      expect(ganttCalls()).toHaveLength(2);
      expect(ganttCalls()[1].behavior).toBe("smooth");
    } finally {
      if (original) Element.prototype.scrollTo = original;
      else delete (Element.prototype as unknown as { scrollTo?: unknown }).scrollTo;
    }
  });

  it("lands on today when a span jump goes from the week rung to a finer rung", () => {
    // The reported bug: viewing the far right of the quarter scale, then
    // switching span — the window stayed anchored on the *viewed* date, so
    // today fell outside the clamped window: no today line, and the scroll
    // clamped at the window's left edge over empty grid.
    const proto = HTMLElement.prototype;
    const saved = {
      clientWidth: Object.getOwnPropertyDescriptor(proto, "clientWidth"),
      scrollWidth: Object.getOwnPropertyDescriptor(proto, "scrollWidth"),
      scrollLeft: Object.getOwnPropertyDescriptor(proto, "scrollLeft"),
    };
    let applied = 0;
    const calls: ScrollToOptions[] = [];
    Object.defineProperty(proto, "clientWidth", { configurable: true, get: () => 600 });
    Object.defineProperty(proto, "scrollWidth", { configurable: true, get: () => 5000 });
    Object.defineProperty(proto, "scrollLeft", {
      configurable: true,
      get: () => applied,
      set: (v: number) => {
        applied = v;
      },
    });
    const originalScrollTo = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (this: HTMLElement, opts?: ScrollToOptions | number) {
      const left =
        typeof opts === "object" && opts ? opts.left ?? 0 : typeof opts === "number" ? opts : 0;
      calls.push(typeof opts === "object" && opts ? opts : { left });
      (this as HTMLElement).scrollLeft = left;
    } as typeof Element.prototype.scrollTo;
    try {
      const { container } = render(
        <Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} initialZoom={16} />,
      );
      // The user pans all the way right — no zoom action, so the window
      // anchor must NOT follow (that invariant is what this jump tripped on).
      applied = 5000 - 600;
      const hour = Array.from(container.querySelectorAll("[data-gantt-toolbar] button")).find(
        (b) => b.textContent === "Hour",
      )!;
      fireEvent.click(hour);
      const jump = calls[calls.length - 1];
      expect(jump.behavior).toBe("smooth");
      // Landed on the window the jump opens: re-anchored to today, and
      // scrolled so the today line sits centre-screen.
      const grid = container.querySelector<HTMLElement>("[data-gantt-grid]")!;
      const leftWidth = parseFloat(grid.style.left);
      const zoom = zoomForSpan("hour");
      const horizon = GANTT_RUNG_HORIZONS[rungForZoom(zoom).id]!;
      const window = clampViewRange(
        effectiveViewHorizon(horizon, zoom, Math.max(0, 600 - leftWidth)),
        NOW.getTime(),
      );
      expect(jump.left).toBe(
        Math.max(
          0,
          Math.min(
            dateToX(NOW.getTime(), window.start, zoom) - Math.max(0, 600 - leftWidth) / 2,
            5000 - 600,
          ),
        ),
      );
    } finally {
      Element.prototype.scrollTo = originalScrollTo;
      for (const key of ["clientWidth", "scrollWidth", "scrollLeft"] as const) {
        const d = saved[key];
        if (d) Object.defineProperty(proto, key, d);
        else delete (proto as unknown as Record<string, unknown>)[key];
      }
    }
  });

  it("opens centered on today when the scroller measures scrollable at mount", () => {
    // jsdom reports 0 sizes; stand up a real scrollable box so the open
    // scroll exercises its full centering math — and the landed check
    // (viewport > 0, scrollable, scrollLeft === requested) lets it finish.
    const proto = HTMLElement.prototype;
    const saved = {
      clientWidth: Object.getOwnPropertyDescriptor(proto, "clientWidth"),
      scrollWidth: Object.getOwnPropertyDescriptor(proto, "scrollWidth"),
      scrollLeft: Object.getOwnPropertyDescriptor(proto, "scrollLeft"),
    };
    let applied = 0;
    const calls: ScrollToOptions[] = [];
    Object.defineProperty(proto, "clientWidth", { configurable: true, get: () => 600 });
    Object.defineProperty(proto, "scrollWidth", { configurable: true, get: () => 5000 });
    Object.defineProperty(proto, "scrollLeft", {
      configurable: true,
      get: () => applied,
      set: (v: number) => {
        applied = v;
      },
    });
    const originalScrollTo = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (this: HTMLElement, opts?: ScrollToOptions | number) {
      const left =
        typeof opts === "object" && opts ? opts.left ?? 0 : typeof opts === "number" ? opts : 0;
      calls.push({ left });
      (this as HTMLElement).scrollLeft = left;
    } as typeof Element.prototype.scrollTo;
    try {
      render(<Gantt tasks={tasks} lanes={sampleGanttLanes} />);
      // One commit — centered on a positive offset, not the unmeasured clamp
      // to the edge. The pin survives resizes, but the inert test RO never
      // reports and nobody touches the scroller, so nothing else scrolls.
      expect(calls).toHaveLength(1);
      expect((calls[0].left as number) > 0).toBe(true);
      expect(applied).toBe(calls[0].left);
    } finally {
      Element.prototype.scrollTo = originalScrollTo;
      for (const key of ["clientWidth", "scrollWidth", "scrollLeft"] as const) {
        const d = saved[key];
        if (d) Object.defineProperty(proto, key, d);
        else delete (proto as unknown as Record<string, unknown>)[key];
      }
    }
  });

  it("does not touch the scroller with autoScrollToToday disabled", () => {
    const calls: unknown[] = [];
    const original = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (opts?: ScrollToOptions | number) {
      calls.push(opts);
    } as typeof Element.prototype.scrollTo;
    try {
      render(
        <Gantt tasks={tasks} lanes={sampleGanttLanes} zoom={288} autoScrollToToday={false} />,
      );
      expect(calls).toHaveLength(0);
    } finally {
      if (original) Element.prototype.scrollTo = original;
      else delete (Element.prototype as unknown as { scrollTo?: unknown }).scrollTo;
    }
  });

  it("opens at the named initialSpan; numeric initialZoom wins when both are given", () => {
    // Uncontrolled open at the hour span → per-hour label markers.
    const { container, unmount } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} initialSpan="hour" />,
    );
    expect(container.querySelectorAll("[data-gantt-label-span]").length).toBeGreaterThan(0);
    unmount();
    // The 10 min span renders its minute grid with clock labels every cell.
    const fast = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} initialSpan="10min" />);
    expect(fast.container.querySelectorAll("[data-gantt-label-span]").length).toBeGreaterThan(0);
    expect(
      (fast.container.querySelector("[data-gantt-label-span]")!.firstElementChild as HTMLElement)
        .textContent,
    ).toMatch(/^\d{2}:\d{2}$/);
    unmount();
    // The day rung renders no label-span markers at all (numeric zoom wins).
    const day = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} initialSpan="hour" initialZoom={48} />,
    );
    expect(day.container.querySelectorAll("[data-gantt-label-span]").length).toBe(0);
  });

  it("emits nothing from a locked task drag", () => {
    const onTasksChange = vi.fn();
    const locked = tasks.map((t) => (t.id === "api" ? { ...t, locked: true } : t));
    render(<Gantt tasks={locked} lanes={sampleGanttLanes} onTasksChange={onTasksChange} />);
    fireEvent.pointerDown(bar("api"), { clientX: 0, clientY: 0, button: 0 });
    pointer(window, "pointermove", 160, 0);
    pointer(window, "pointerup", 160, 0);
    expect(onTasksChange).not.toHaveBeenCalled();
  });

  // ── Panel chrome + detached header ─────────────────────────────────────────

  it("renders as a Panel with the elevated surface by default", () => {
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} />,
    );
    const root = container.querySelector<HTMLElement>("[data-gantt]")!;
    expect(root.tagName).toBe("SECTION");
    expect(root.getAttribute("data-variant")).toBe("elevated");
    // Panel defaults to no tint, independently of task accent colors.
    expect(root.getAttribute("data-tone")).toBe("none");
  });

  it("keeps the toolbar and the today marker in the detached header, out of the body scroller", () => {
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} today={NOW} />,
    );
    const scroller = container.querySelector<HTMLElement>(".gantt-scroller")!;
    expect(scroller).toBeTruthy();

    // Zoom toolbar sits in the header strip, not the scrolling body.
    const weekBtn = screen.getByText("Week").closest("button")!;
    expect(scroller.contains(weekBtn)).toBe(false);

    // The Today chip rides today's column in the header.
    const chip = screen.getByText("Today");
    expect(scroller.contains(chip)).toBe(false);

    // Two today lines: one in the header scale window, one in the body.
    const todayLines = [...container.querySelectorAll<HTMLElement>('[class*="border-l-2"]')];
    expect(todayLines.length).toBe(2);
    expect(todayLines.some((el) => !scroller.contains(el))).toBe(true);
  });

  it("does not duplicate the task column label in the header", () => {
    const { container } = render(<Gantt tasks={tasks} lanes={sampleGanttLanes} />);
    const root = container.querySelector<HTMLElement>("[data-gantt]")!;
    const taskLabels = [...root.querySelectorAll("span")].filter(
      (el) => el.textContent === "Task",
    );
    expect(taskLabels.length).toBe(1);
  });

  it("propagates a non-default variant to the container, header hairline and toolbar", () => {
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} variant="glass" />,
    );
    const root = container.querySelector<HTMLElement>("[data-gantt]")!;
    expect(root.getAttribute("data-variant")).toBe("glass");

    // The header hairline follows the translucent surface divider.
    const header = [...container.querySelectorAll<HTMLElement>('[class*="border-b"]')].find(
      (el) => el.style.height === "52px",
    )!;
    expect(header.className).toContain(getSurfaceTextTokens("glass").divider.split(" ")[0]);

    // The toolbar pill follows the shared surface-variant chrome (glass rim).
    const pill = screen.getByText("Week").closest("[class*='pointer-events-auto']")!;
    expect(pill.className).toContain(getSurfaceVariantClasses("glass", "none"));
    expect(pill.className).toContain(SURFACE_GLASS_RIM.split(" ")[0]);

    // Row hairlines follow the divider token (solid → neutral-200 hairline by
    // default, the translucent divider on glass) — carried by the row's sticky
    // half, which owns the bottom border.
    const row = container.querySelector<HTMLElement>("[data-row-key]")!;
    const rowSticky = row.querySelector<HTMLElement>(":scope > div.sticky") ?? row.firstElementChild as HTMLElement;
    expect(rowSticky.className).toContain(getSurfaceTextTokens("glass").divider.split(" ")[0]);
  });

  // ── Fine-rung view horizon ───────────────────────────────────────────────
  const horizonTasks = (start: number, end: number): GanttTask[] => [
    { id: "wide", name: "Wide", start: new Date(start), end: new Date(end) },
  ];

  it("clamps the window to ±30 minutes at the minute rung", () => {
    // A 40-day data spread would be ~57k minute columns; the horizon holds
    // the grid to 60 (240px at 4px/cell), centred on today.
    const { container } = render(
      <Gantt tasks={horizonTasks(NOW.getTime() - 20 * MS_PER_DAY, NOW.getTime() + 20 * MS_PER_DAY)} today={NOW} zoom={5760} />,
    );
    const grid = container.querySelector<HTMLElement>("[data-gantt-grid]")!;
    expect(grid.style.width).toBe("240px");
    // Every fine column is one minute, label-merged every 5.
    expect(grid.querySelectorAll(":scope > div.border-r").length).toBe(60);
  });

  it("centres the clamped window on today — bars read off the same origin", () => {
    const { container } = render(
      <Gantt tasks={horizonTasks(NOW.getTime() - 20 * MS_PER_DAY, NOW.getTime() + 20 * MS_PER_DAY)} today={NOW} zoom={1152} />,
    );
    const grid = container.querySelector<HTMLElement>("[data-gantt-grid]")!;
    expect(grid.style.width).toBe("1152px"); // ±12h of 48px hours
    // A bar starting exactly at today sits at the window's middle.
    const { container: mid } = render(
      <Gantt tasks={[{ id: "noon", name: "Noon", start: NOW, end: new Date(NOW.getTime() + 3_600_000) }]} today={NOW} zoom={1152} />,
    );
    expect(parseFloat(mid.querySelector<HTMLElement>('[data-gantt-bar="noon"]')!.style.left)).toBe(576);
  });

  it("anchors on the data's middle when today lies outside the data", () => {
    const then = Date.parse("2020-06-15T00:00:00Z");
    const full = computeViewRange([then - 30 * MS_PER_DAY], [then + 30 * MS_PER_DAY]);
    // Day-aligned padding makes the padded span an odd number of days, so
    // the middle sits an hour off `then` — the mid task starts exactly there
    // (the component's anchor) to land centred, not at the edge.
    const midStart = (full.start + full.end) / 2;
    const tasks2020: GanttTask[] = [
      { id: "wide", name: "Wide", start: new Date(then - 30 * MS_PER_DAY), end: new Date(then + 30 * MS_PER_DAY) },
      { id: "mid", name: "Middle", start: new Date(midStart), end: new Date(midStart + 600_000) },
    ];
    const { container } = render(<Gantt tasks={tasks2020} today={NOW} zoom={5760} />);
    const grid = container.querySelector<HTMLElement>("[data-gantt-grid]")!;
    expect(grid.style.width).toBe("240px");
    // The bar starting at the anchor sits at the window's middle — an
    // today-anchored window would strand it ~130k px back.
    const middle = clampViewRange(30 * 60_000, midStart);
    expect(parseFloat(container.querySelector<HTMLElement>('[data-gantt-bar="mid"]')!.style.left)).toBe(
      dateToX(midStart, middle.start, 5760),
    );
  });

  it("leaves the week rung unclamped — the full padded window renders", () => {
    const full = computeViewRange(tasks.map((t) => toMs(t.start)), tasks.map((t) => toMs(t.end)));
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} today={NOW} zoom={16} />,
    );
    const grid = container.querySelector<HTMLElement>("[data-gantt-grid]")!;
    expect(grid.style.width).toBe(`${((full.end - full.start) / MS_PER_DAY) * 16}px`);
  });
});

describe("edge continuation (horizon clipping)", () => {
  const base = NOW.getTime();
  const at = (min: number) => new Date(base + min * 60_000);
  const contTasks: GanttTask[] = [
    { id: "inside", name: "Inside", start: at(-10), end: at(10) },
    { id: "tail", name: "Tail", start: at(20), end: at(120) },
    { id: "head", name: "Head", start: at(-120), end: at(-20) },
    { id: "across", name: "Across", start: at(-120), end: at(120), progress: 0.75 },
    { id: "past", name: "Past", start: at(-180), end: at(-60) },
    { id: "miles", name: "Ship", type: "milestone", start: at(120), end: at(120) },
  ];
  // 1h rung (±30 min horizon): the window is [NOW−30m, NOW+30m] — a 240 px
  // day of hours. jsdom measures 0 px, so no viewport growth.
  const renderCont = (props: { continuationStyle?: "chevron" | "fade" | "hatch" } = {}) =>
    render(
      <Gantt
        tasks={contTasks}
        today={NOW}
        zoom={5760}
        editable
        {...props}
      />,
    );

  it("clips bars at the window edge and marks the cut ends", () => {
    const { container } = renderCont();
    const tail = container.querySelector<HTMLElement>('[data-gantt-bar="tail"]')!;
    // Cut on the right only: the bar stops at the window edge, squares off
    // that end and carries the right-cut marker.
    expect(tail.dataset.continuation).toBe("right");
    expect(parseFloat(tail.style.width)).toBe(10 * 240 / 60); // NOW+20m..NOW+30m
    expect(tail.className).toContain("rounded-l-md");
    expect(tail.className).not.toContain("rounded-r-md");
    const chevrons = container.querySelectorAll('[data-gantt-bar="tail"] [data-continuation-marker="chevron"]');
    expect(chevrons.length).toBe(1);
    expect(chevrons[0].textContent).toBe("»");
    // Off-window handles are hidden — they cannot be grabbed.
    expect(tail.querySelector('[title="Resize end"]')).toBeNull();
    expect(tail.querySelector('[title="Resize start"]')).toBeTruthy();
    // Both ends cut.
    const across = container.querySelector<HTMLElement>('[data-gantt-bar="across"]')!;
    expect(across.dataset.continuation).toBe("both");
    expect(across.querySelectorAll('[data-continuation-marker="chevron"]').length).toBe(2);
    expect(across.style.left).toBe("0px");
    // A fully in-window bar keeps its rounded capsule and no markers.
    const inside = container.querySelector<HTMLElement>('[data-gantt-bar="inside"]')!;
    expect(inside.dataset.continuation).toBeUndefined();
    expect(inside.className).toContain("rounded-md");
    expect(inside.querySelector("[data-continuation-marker]")).toBeNull();
    // Left-cut bar mirrors.
    const head = container.querySelector<HTMLElement>('[data-gantt-bar="head"]')!;
    expect(head.dataset.continuation).toBe("left");
    expect(head.querySelectorAll('[data-continuation-marker="chevron"]')[0].textContent).toBe("«");
  });

  it("renders fully off-window bars and milestones as edge chips", () => {
    const { container } = renderCont();
    expect(container.querySelector('[data-gantt-bar="past"]')).toBeNull();
    const chip = container.querySelector<HTMLElement>('[data-gantt-edge-chip="left"]')!;
    expect(chip.dataset.ganttEdgeChipKind).toBe("bar");
    expect(chip.getAttribute("title")).toContain("Past");
    // The off-window milestone is a chip too — never a stray diamond.
    expect(container.querySelector('[data-gantt-bar="miles"]')).toBeNull();
    const mChip = container.querySelector<HTMLElement>('[data-gantt-edge-chip="right"]')!;
    expect(mChip.dataset.ganttEdgeChipKind).toBe("milestone");
    expect(mChip.getAttribute("title")).toContain("Ship");
    // Chips are decorative — the row's information stays in titles.
    expect(chip.getAttribute("aria-hidden")).toBe("true");
  });

  it("switches the whole vocabulary with the continuationStyle prop", () => {
    const { container, rerender } = renderCont();
    expect(container.querySelectorAll('[data-continuation-marker="chevron"]').length).toBeGreaterThan(0);
    rerender(
      <Gantt tasks={contTasks} today={NOW} zoom={5760} editable continuationStyle="hatch" />,
    );
    expect(container.querySelector('[data-continuation-marker="chevron"]')).toBeNull();
    expect(container.querySelectorAll('[data-continuation-marker="hatch"]').length).toBe(4);
    rerender(
      <Gantt tasks={contTasks} today={NOW} zoom={5760} editable continuationStyle="fade" />,
    );
    // Fade dissolves the edge with the bar's own mask — no extra markers.
    expect(container.querySelector("[data-continuation-marker]")).toBeNull();
    expect(container.querySelector<HTMLElement>('[data-gantt-bar="tail"]')!.dataset.continuation).toBe("right");
  });

  it("keeps the progress fill true to the full task span under clipping", () => {
    const { container } = renderCont();
    // "across" spans NOW−2h..NOW+2h at 75 %: the fill reaches NOW+1h, which
    // is past the window edge, so the visible fill runs to the edge.
    const across = container.querySelector<HTMLElement>('[data-gantt-bar="across"]')!;
    const overlay = ([...across.children] as HTMLElement[]).find(
      (c) => c.style.width && !c.dataset.continuationMarker,
    )!;
    // Visible span is the whole window (30+30 min); the 75 % fill covers it.
    expect(parseFloat(overlay.style.width)).toBeCloseTo(parseFloat(across.style.width), 5);
  });

  it("does not reserve scroll width for links whose far end is off-window", () => {
    const linkTasks: GanttTask[] = [
      { id: "a", name: "A", start: at(-20), end: at(-10) },
      { id: "far", name: "Far off", start: at(12 * 60), end: at(13 * 60) },
    ];
    const { container } = render(
      <Gantt
        tasks={linkTasks}
        links={[{ id: "l1", source: "a", target: "far" }]}
        today={NOW}
        zoom={5760}
      />,
    );
    // The scroll content ends at the window edge + the minimum gutter — the
    // off-window route (x ≈ 2 880) is clipped, so it reserves nothing.
    const grid = container.querySelector<HTMLElement>("[data-gantt-grid]")!;
    const content = grid.parentElement!.parentElement as HTMLElement;
    // Content = sticky block + link layer; past the block, only the gutter.
    const block = parseFloat(grid.style.left);
    expect(parseFloat(content.style.width) - block - parseFloat(grid.style.width)).toBe(
      LINK_RIGHT_GUTTER,
    );
  });

  it("clips links that leave the window and marks the cut side with a stub", () => {    const linkTasks: GanttTask[] = [
      { id: "a", name: "A", start: at(-20), end: at(-10) },
      { id: "b", name: "B", start: at(-5), end: at(5) },
      { id: "far", name: "Far off", start: at(75), end: at(180) },
    ];
    const { container } = render(
      <Gantt
        tasks={linkTasks}
        links={[{ id: "l1", source: "a", target: "b" }, { id: "l2", source: "a", target: "far" }]}
        today={NOW}
        zoom={5760}
      />,
    );
    // The in-window route is untouched (no clip wrapper); the off-window
    // route is clipped and gets a stub outside the clip, in the gutter.
    expect(container.querySelectorAll("clipPath").length).toBe(1);
    const stubs = container.querySelectorAll<HTMLElement>("[data-gantt-link-stub]");
    expect(stubs.length).toBe(1);
    expect(stubs[0].dataset.ganttLinkStub).toBe("right");
  });
});

// ── Format ladder rungs (spec 2026-12-15) ───────────────────────────────────

describe("Gantt — mobile format", () => {
  // Local-date fixtures: the suite runs on a Europe/London host, so UTC
  // near-midnight ISO stamps would drift across the day boundary.
  const M_NOW = new Date(2026, 7, 30, 12, 0); // Sunday, Aug 30 2026, local noon
  const at = (dayOffset: number, h = 9, m = 0) =>
    new Date(2026, 7, 30 + dayOffset, h, m).getTime();
  const mTasks: GanttTask[] = [
    { id: "run", name: "Polish onboarding", start: at(0, 4, 30), end: at(0, 16), progress: 0.4, lane: "design" },
    { id: "soon", name: "Write launch copy", start: at(1, 9), end: at(2, 17), lane: "design" },
    { id: "done", name: "Audit contrast", start: at(-1, 5, 10), end: at(0, 5, 42), progress: 1, lane: "launch" },
    { id: "ms", name: "Beta cut", start: at(0, 15), end: at(0, 15), type: "milestone", lane: "launch" },
  ];
  const mLanes = [
    { id: "design", label: "Design" },
    { id: "launch", label: "Launch" },
  ];
  const mobile = (props: Partial<GanttProps> = {}) =>
    render(<Gantt tasks={mTasks} lanes={mLanes} today={M_NOW} format="mobile" {...props} />);

  it("renders the list instead of the chart — the chart parts are not mounted", () => {
    const { container } = mobile();
    expect(container.querySelector("[data-gantt-mobile]")).toBeTruthy();
    // Not hidden — absent. The scale, grid, column header, bars, link layer
    // and zoom toolbar never mount on this rung.
    expect(container.querySelector("[data-gantt-bar]")).toBeNull();
    expect(container.querySelector("[data-gantt-toolbar]")).toBeNull();
    expect(container.querySelector("[data-gantt-link-layer]")).toBeNull();
    expect(screen.queryByText("Owner")).toBeNull();
    expect(screen.queryByText("Progress")).toBeNull();
  });

  it("renders lane sections with count chips, roll-up percents, status pills and time sentences", () => {
    mobile();
    expect(screen.getByText("Design")).toBeTruthy();
    expect(screen.getByText("Launch")).toBeTruthy();
    expect(screen.getAllByText("2 tasks")).toHaveLength(2);
    // Lane roll-ups come from the engine's own time-weighted
    // `laneRollupProgress` — the exact numbers the chart's lane headers show.
    expect(screen.getByText("17%")).toBeTruthy();
    expect(screen.getByText("51%")).toBeTruthy();
    // Status derives from progress/type, one pill per state.
    expect(screen.getByText("Running")).toBeTruthy();
    expect(screen.getByText("Not started")).toBeTruthy();
    expect(screen.getByText("Finished")).toBeTruthy();
    expect(screen.getByText("Milestone")).toBeTruthy();
    // Humanized times, relative to `today` — and the running row carries its
    // elapsed bar with the start clock and the Now caption.
    expect(screen.getByText(/Started today, 04:30/)).toBeTruthy();
    expect(screen.getByText(/Starts tomorrow, 09:00/)).toBeTruthy();
    expect(screen.getByText(/05:10\s*–\s*05:42/)).toBeTruthy();
    expect(screen.getByText("Now")).toBeTruthy();
  });

  it("collapses a lane section and keeps the shared collapse semantics", () => {
    mobile();
    const header = screen.getByRole("button", { name: /Design/ });
    expect(header.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(header);
    expect(header.getAttribute("aria-expanded")).toBe("false");
    // Closed content is inert (not focusable, not reachable) — the contract
    // `CollapsiblePanel` keeps everywhere, animation included.
    const contentId = header.getAttribute("aria-controls")!;
    expect(document.getElementById(contentId)?.hasAttribute("inert")).toBe(true);
    fireEvent.click(header);
    expect(header.getAttribute("aria-expanded")).toBe("true");
  });

  it("scrolls the feed through the kit's ScrollArea and pages as the sentinel arrives", async () => {
    // jsdom has no IntersectionObserver — this stub records instances so the
    // test can drive the sentinel (the InfiniteScrollPanel suite's idiom).
    const observers: Array<{ trigger: (isIntersecting: boolean) => void }> = [];
    class IO {
      constructor(callback: IntersectionObserverCallback) {
        observers.push({
          trigger: (isIntersecting) =>
            callback(
              [{ isIntersecting }] as unknown as IntersectionObserverEntry[],
              this as unknown as IntersectionObserver,
            ),
        });
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", IO);
    const manyLanes = Array.from({ length: 10 }, (_, i) => ({
      id: `lane-${i}`,
      label: `Lane ${i}`,
    }));
    const manyTasks = Array.from({ length: 10 }, (_, i) => ({
      id: `t-${i}`,
      name: `Task ${i}`,
      start: at(0, 9),
      end: at(0, 17),
      lane: `lane-${i}`,
    }));
    const { container } = render(
      <Gantt tasks={manyTasks} lanes={manyLanes} today={M_NOW} format="mobile" />,
    );
    // The kit's own scrollbar — not the bare `overflow-y-auto` div the
    // first build scrolled with.
    expect(
      container.querySelector("[data-gantt-mobile] [data-slot='scrollarea']"),
    ).toBeTruthy();
    // Only the first page of lane cards is mounted.
    expect(container.querySelectorAll("[data-gantt-lane-card]").length).toBe(8);
    // The sentinel entering the viewport reveals the rest.
    act(() => {
      observers[observers.length - 1]?.trigger(true);
    });
    await waitFor(() =>
      expect(container.querySelectorAll("[data-gantt-lane-card]").length).toBe(10),
    );
    vi.unstubAllGlobals();
  });

  it("the phone feed scrolls without a thumb smudging the lane cards", () => {
    const observers: Array<{ trigger: (isIntersecting: boolean) => void }> = [];
    class IO {
      constructor(callback: IntersectionObserverCallback) {
        observers.push({
          trigger: (isIntersecting) =>
            callback(
              [{ isIntersecting }] as unknown as IntersectionObserverEntry[],
              this as unknown as IntersectionObserver,
            ),
        });
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", IO);
    const manyLanes = Array.from({ length: 10 }, (_, i) => ({
      id: `lane-${i}`,
      label: `Lane ${i}`,
    }));
    const manyTasks = Array.from({ length: 10 }, (_, i) => ({
      id: `t-${i}`,
      name: `Task ${i}`,
      start: at(0, 9),
      end: at(0, 17),
      lane: `lane-${i}`,
    }));
    const { container } = render(
      <Gantt tasks={manyTasks} lanes={manyLanes} today={M_NOW} format="mobile" />,
    );
    // The tabs strip above the feed owns an earlier ScrollArea; pin to the
    // feed's own wrapper class so the gesture lands on the right region.
    const wrap = container.querySelector(".gantt-mobile-scroll") as HTMLElement;
    const frame = wrap.querySelector(
      "[data-slot='scrollarea']",
    ) as HTMLElement;
    const feed = wrap.querySelector(
      "[data-slot='scrollarea-viewport']",
    ) as HTMLElement;
    // Overflow the feed and hover it — the gesture that summons an `auto`
    // thumb. The phone rung must stay clean: the thumb floating over the
    // cards' right edge read as a selection cut short of its own card.
    Object.defineProperty(feed, "scrollHeight", { configurable: true, value: 1000 });
    Object.defineProperty(feed, "clientHeight", { configurable: true, value: 100 });
    fireEvent.scroll(feed);
    fireEvent.pointerEnter(frame);
    const bars = frame.querySelectorAll("[role='scrollbar']");
    expect(bars.length).toBeGreaterThan(0);
    for (const bar of bars) {
      expect(bar.getAttribute("data-state")).toBe("hidden");
    }
    vi.unstubAllGlobals();
  });

  it("a lane card wears its lane's hue on the Panel surface scale", () => {
    const { container } = mobile({
      lanes: [
        { id: "design", label: "Design", color: "rose" },
        { id: "launch", label: "Launch" },
      ],
    });
    const card = container.querySelector('[data-gantt-lane-card="design"]');
    expect(card).toBeTruthy();
    // Tonal fill from the theme's panel palette — the lane's own colour on
    // the surface custom-property fill (`--ui-surface-color`) with its tint
    // rim — not a bespoke border. The untinted lane falls back to the chart
    // colour, so it cannot carry the rose hue.
    expect(card!.className).toContain("--ui-surface-color:var(--color-rose-200)");
    expect(card!.className).toContain("border-rose-300");
    // ...and the items are Panels on the lane's tone, not rows between
    // rules: the nesting ladder lifts a top-level item a rung off the
    // card (the wash), and the row still carries the kit's focus ring in
    // the lane's colour — never the browser's white box.
    const roseSection = card!.querySelector("[data-gantt-section]");
    expect(roseSection!.className).not.toContain("divide-y");
    const items = card!.querySelectorAll("[data-gantt-item]");
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]!.className).toContain(
      "--ui-surface-color:var(--color-rose-200)",
    );
    expect(items[0]!.querySelector("[data-nested-panel-wash]")).toBeTruthy();
    const roseRow = card!.querySelector("[data-row-key] button");
    expect(roseRow!.className).toContain("focus-visible:ring-rose-400");
    const plain = container.querySelector('[data-gantt-lane-card="launch"]');
    expect(plain!.className).not.toContain("rose");
  });

  it("nests sub items inside their parent's panel — containment by surface, chevron inside the header", () => {
    const tasks: GanttTask[] = [
      { id: "visual", name: "Visual design", start: at(-5, 0), end: at(3, 0), progress: 0.5, lane: "design" },
      { id: "tokens", name: "Design tokens", parent: "visual", start: at(-2, 0), end: at(-1, 0), progress: 1, lane: "design" },
      { id: "mocks", name: "Flow mockups", parent: "visual", start: at(-2, 0), end: at(2, 0), progress: 0.3, lane: "design" },
    ];
    const { container } = render(
      <Gantt tasks={tasks} lanes={mLanes} today={M_NOW} format="mobile" />,
    );
    const card = container.querySelector('[data-gantt-lane-card="design"]');
    const group = card!.querySelector('[data-gantt-item="task:visual"]');
    expect(group).toBeTruthy();
    // Containment: the children live inside the parent's Panel the way the
    // items live inside the card — one rung deeper on the nesting ladder
    // (their own wash), never siblings squared off by a rule.
    const kid = group!.querySelector('[data-gantt-item="task:tokens"]');
    expect(kid).toBeTruthy();
    expect(kid!.querySelector("[data-nested-panel-wash]")).toBeTruthy();
    // The inside div carries the panel's own radius, so the pressed row's
    // ring and fill curve with the item's corners instead of shearing into
    // a square box at the rim.
    const kidRow = kid!.querySelector("[data-row-key]")!;
    expect(kidRow.className).toContain("rounded-md");
    // One arc per surface: every pressed lane row — flush or nested —
    // curves with the panel underneath it. Two radii at one corner read
    // as a stray border, so ring, fill and wash share the panel's corner.
    const rowButtons = (root: Element) =>
      Array.from(root.querySelectorAll("[data-row-key] button")).filter(
        (b) => b.closest("[data-gantt-item]") === root,
      );
    // The group row's first button is the fold chevron; the row itself is
    // the last one.
    const flushBtn = rowButtons(
      card!.querySelector('[data-gantt-item="task:visual"]')!,
    ).pop()!;
    expect(flushBtn.className).toContain("rounded-2xl");
    expect(flushBtn.className).not.toContain("rounded-md");
    const kidBtn = rowButtons(kid!).pop()!;
    expect(kidBtn.className).toContain("rounded-2xl");
    expect(kidBtn.className).not.toContain("rounded-md");
    // The panels agree too: every item panel is a raised card. The kit's
    // semantic corner ladder renders corner="rounded-md" as `rounded-2xl`.
    expect(card!.querySelector('[data-gantt-item="task:visual"]')!.className).toContain("rounded-2xl");
    expect(kid!.className).toContain("rounded-2xl");
    // The fold control belongs to the header: it floats inside the header
    // box — a pressed group wears its ring around the chevron too — never a
    // loose chevron stranded outside the frame.
    const chevron = group!.querySelector("[data-row-key] [aria-expanded]");
    expect(chevron).toBeTruthy();
    expect(chevron!.className).toContain("absolute");
    expect(chevron!.className).toContain("left-1");
    expect(chevron!.className).toContain("focus-visible:ring-");
    // Folding the group takes its children with it — the item collapses to
    // its header alone.
    fireEvent.click(chevron!);
    expect(card!.querySelector('[data-gantt-item="task:tokens"]')).toBeNull();
    expect(card!.querySelector('[data-gantt-item="task:mocks"]')).toBeNull();
  });

  it("flat grouping borrows the lane card's anatomy without the shell — stacked cards, contained children", () => {
    const tasks: GanttTask[] = [
      { id: "visual", name: "Visual design", start: at(-5, 0), end: at(3, 0), progress: 0.5, lane: "design" },
      { id: "tokens", name: "Design tokens", parent: "visual", start: at(-2, 0), end: at(-1, 0), progress: 1, lane: "design" },
      { id: "mocks", name: "Flow mockups", parent: "visual", start: at(-2, 0), end: at(2, 0), progress: 0.3, lane: "design" },
    ];
    const { container } = render(
      <Gantt tasks={tasks} lanes={mLanes} today={M_NOW} format="mobile" />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Flat" }));
    // The flat rung is the lane card's design system without the shell:
    // items are Panels — a wash, a raised surface, the kit's corner —
    // children live inside their parent's panel, and the fold sits in
    // the header box. Only the lane shell is gone.
    expect(container.querySelector("[data-gantt-lane-card]")).toBeNull();
    const root = container.querySelector("[data-gantt-mobile]")!;
    const group = root.querySelector('[data-gantt-item="task:visual"]')!;
    expect(group).toBeTruthy();
    expect(group.querySelector("[data-nested-panel-wash]")).toBeTruthy();
    expect(group.className).toContain("rounded-2xl");
    // The pressed row shares its panel's arc, and the fold is inside
    // the header box — the exact anatomy the lane card draws.
    const groupBtn = [...group.querySelectorAll("[data-row-key] button")].pop()!;
    expect(groupBtn.className).toContain("rounded-2xl");
    const chevron = group.querySelector("[data-row-key] [aria-expanded]")!;
    expect(chevron.className).toContain("left-1");
    const kid = group.querySelector('[data-gantt-item="task:tokens"]')!;
    expect(kid).toBeTruthy();
    expect(kid.querySelector("[data-nested-panel-wash]")).toBeTruthy();
    // Folding the group takes its children with it — containment, not
    // indentation guessing.
    fireEvent.click(chevron);
    expect(root.querySelector('[data-gantt-item="task:tokens"]')).toBeNull();
  });

  it("keeps every lane card when every lane is collapsed — collapse is not emptiness", () => {
    const { container } = mobile();
    // The parent's model hides a closed lane's rows; the feed must not read
    // that as "no tasks" and swap the cards for the empty contract.
    fireEvent.click(screen.getByRole("button", { name: "Design" }));
    fireEvent.click(screen.getByRole("button", { name: "Launch" }));
    expect(container.querySelectorAll("[data-gantt-lane-card]").length).toBe(2);
    expect(container.querySelector("[data-gantt-empty]")).toBeNull();
    // Re-opening a shut lane hands its rows straight back.
    fireEvent.click(screen.getByRole("button", { name: "Design" }));
    expect(
      container.querySelectorAll('[data-gantt-lane-card="design"] [data-row-key]').length,
    ).toBeGreaterThan(0);
  });

  it("rules the feed with the card's tint, keeping the neutral hairline when untinted", () => {
    const tinted = render(
      <Gantt tasks={mTasks} lanes={mLanes} today={M_NOW} format="mobile" tone="amber" />,
    );
    // Strips and row rules now carry the tone's own divider pair (the
    // StatTile precedent) instead of the grey ladder.
    expect(tinted.container.querySelector("[class~='border-amber-200']")).toBeTruthy();
    expect(tinted.container.querySelector("[class~='dark:border-amber-800']")).toBeTruthy();
    const { container } = mobile();
    // `tone="none"` keeps the variant's own hairline byte-identical.
    expect(container.querySelector("[class~='border-neutral-200']")).toBeTruthy();
    expect(container.querySelector("[class~='border-amber-200']")).toBeNull();
  });

  it("flat grouping drops the sections and lists every task once", () => {
    const { container } = mobile();
    fireEvent.click(screen.getByRole("radio", { name: "Flat" }));
    expect(container.querySelectorAll("[data-row-key]").length).toBe(4);
    expect(screen.queryByText("2 tasks")).toBeNull();
    // One section per lane before the switch; none after.
  });

  it("date scope Today hides what does not overlap the day", () => {
    mobile();
    fireEvent.click(screen.getByRole("radio", { name: "Today" }));
    expect(screen.queryByText("Write launch copy")).toBeNull();
    expect(screen.getByText("Polish onboarding")).toBeTruthy();
    expect(screen.getByText("Audit contrast")).toBeTruthy();
    expect(screen.getByText("Beta cut")).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "All" }));
    expect(screen.getByText("Write launch copy")).toBeTruthy();
  });

  it("date scope Week hides the next week's tasks but keeps the ISO week", () => {
    mobile();
    fireEvent.click(screen.getByRole("radio", { name: "This week" }));
    expect(screen.getByText("Polish onboarding")).toBeTruthy();
    expect(screen.getByText("Audit contrast")).toBeTruthy();
    expect(screen.queryByText("Write launch copy")).toBeNull();
  });

  it("tapping a row selects it and reports through onSelect", () => {
    const onSelect = vi.fn();
    mobile({ onSelect });
    fireEvent.click(screen.getByText("Polish onboarding"));
    expect(onSelect).toHaveBeenCalledWith("run");
  });

  it("loading swaps in the skeleton and freezes the controls", () => {
    const { container } = mobile({ loading: true });
    expect(container.querySelector("[data-gantt]")?.getAttribute("aria-busy")).toBe("true");
    expect(container.querySelector("[data-gantt-skeleton]")).toBeTruthy();
    for (const tab of screen.getAllByRole("radio")) {
      expect(tab.hasAttribute("disabled")).toBe(true);
    }
  });

  it("empty data shows the empty contract, and emptyState overrides it", () => {
    const { container } = mobile({ tasks: [] });
    expect(container.querySelector("[data-gantt-empty]")).toBeTruthy();
    expect(screen.getByText("No tasks to display")).toBeTruthy();
    render(
      <Gantt
        tasks={[]}
        lanes={mLanes}
        today={M_NOW}
        format="mobile"
        emptyState={<span>Nothing scheduled</span>}
      />,
    );
    expect(screen.getByText("Nothing scheduled")).toBeTruthy();
  });

  it("renderMobileTask replaces the row content", () => {
    mobile({ renderMobileTask: (task) => <span>row:{task.name}</span> });
    expect(screen.getByText("row:Polish onboarding")).toBeTruthy();
    expect(screen.queryByText("Running")).toBeNull();
  });

  it("renderMobileLane replaces the section header", () => {
    mobile({
      renderMobileLane: (lane, stats) => (
        <span>{lane.label} · {stats.taskCount} · {Math.round(stats.progress * 100)}%</span>
      ),
    });
    expect(screen.getByText("Design · 2 · 17%")).toBeTruthy();
    expect(screen.queryByText("2 tasks")).toBeNull();
  });

  it("mobileStatusTones re-skins the pills without touching the chart tokens", () => {
    // Asserted through the pill's soft-fill class family — identity of the
    // tone, not of any chart token.
    const { container } = mobile({ mobileStatusTones: { running: "rose" } });
    expect(container.querySelector('[data-gantt-mobile] [class*="bg-rose-"]')).toBeTruthy();
  });

  it("the desktop default render is untouched by the fork", () => {
    // The fork is a JSX swap above the chart; the desktop tree must be
    // byte-identical with and without the pinned `format`. Ids are the only
    // volatile parts between two independent renders (useId, clip/pattern
    // urls), so they are normalized before the comparison.
    const normalize = (html: string) =>
      html
        .replace(/\s(?:id|for|aria-controls|aria-labelledby)="[^"]*"/g, "")
        .replace(/url\(#\w+\)/g, "url(#)");
    const a = normalize(
      render(<Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} zoom={16} />).container.innerHTML,
    );
    const b = normalize(
      render(
        <Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} zoom={16} format="desktop" />,
      ).container.innerHTML,
    );
    expect(a).toBe(b);
  });
});

describe("Gantt — tablet format", () => {
  const rowHeightOf = (container: HTMLElement, key: string) =>
    (container.querySelector(`[data-row-key="${key}"]`) as HTMLElement)?.style.height;

  it("is the same chart, denser: the default rows match the pinned 36px twin", () => {
    const tablet = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} zoom={16} format="tablet" />,
    ).container;
    const pinned = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} zoom={16} format="tablet" rowHeight={36} />,
    ).container;
    expect(rowHeightOf(tablet, "task:api")).toBe(rowHeightOf(pinned, "task:api"));
    expect(rowHeightOf(tablet, "task:api")).toBe("36px");
  });

  it("is NOT the desktop default — the rung really changes the density", () => {
    const tablet = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} zoom={16} format="tablet" />,
    ).container;
    const desktop = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} zoom={16} />,
    ).container;
    expect(rowHeightOf(desktop, "task:api")).toBe("44px");
    expect(rowHeightOf(tablet, "task:api")).not.toBe(rowHeightOf(desktop, "task:api"));
  });

  it("a pinned rowHeight wins over the rung default", () => {
    const { container } = render(
      <Gantt tasks={tasks} lanes={sampleGanttLanes} today={NOW} zoom={16} format="tablet" rowHeight={50} />,
    );
    expect(rowHeightOf(container, "task:api")).toBe("50px");
  });

  it("keeps every chart part mounted — tablet drops nothing", () => {
    const { container } = render(
      <Gantt tasks={tasks} links={links} lanes={sampleGanttLanes} today={NOW} zoom={16} format="tablet" />,
    );
    expect(container.querySelector("[data-gantt-bar]")).toBeTruthy();
    expect(container.querySelector("[data-gantt-toolbar]")).toBeTruthy();
    expect(container.querySelector("[data-gantt-link-layer]")).toBeTruthy();
    expect(container.querySelector("[data-gantt-mobile]")).toBeNull();
  });
});
