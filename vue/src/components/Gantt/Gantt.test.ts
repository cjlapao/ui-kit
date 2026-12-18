import { describe, it, expect } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick, h } from "vue";
import Gantt from "./Gantt.vue";
import { I18nProvider } from "../../i18n";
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
  laneRollupProgress,
  taskRollupProgress,
  applyRowReorder,
  MS_PER_DAY,
} from "../../../../common/gantt";
import type { GanttTask } from "../../../../common/gantt";
import { getSurfaceTextTokens, getSurfaceVariantClasses } from "../../theme/Theme";

const NOW = new Date("2026-08-30T12:00:00Z");
const tasks = sampleGanttTasks(NOW);
const links = sampleGanttLinks();

// test-utils cannot infer the SFC's generic parameter from the props object,
// so the component is cast; the props object stays fully typed.
const mountGantt = (props: Record<string, unknown> = {}) =>
  mount(Gantt as any, {
    props: { tasks, links, lanes: sampleGanttLanes, ...props },
    attachTo: document.body,
  });

function pointer(type: string, x: number, y: number) {
  window.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true }));
}

describe("Gantt (Vue)", () => {
  it("renders lanes, tasks, bars, scale and the today marker", () => {
    // Week rung (unbounded horizon) so no bar/milestone is clipped away —
    // this test checks that everything renders, not the clipping itself.
    const w: VueWrapper = mountGantt({ zoom: 16 });
    expect(w.text()).toContain("Design");
    expect(w.text()).toContain("Engineering");
    expect(w.text()).toContain("Launch");
    expect(w.text()).toContain("API contracts");
    expect(w.find('[data-gantt-bar="api"]').exists()).toBe(true);
    expect(w.find('[data-gantt-bar="ship"]').exists()).toBe(true);
    expect(w.find('[data-gantt]').exists()).toBe(true);
    // Column headers.
    expect(w.text()).toContain("Owner");
    expect(w.text()).toContain("Progress");
    // Lane progress renders in the Progress column (inside the sticky left
    // block), not at the right edge of the row.
    const laneRow = w.element.querySelector('[data-row-key="lane:design"]');
    expect(laneRow).toBeTruthy();
    const laneLeft = laneRow?.querySelector(":scope > div.sticky");
    const laneTimeline = laneRow?.querySelector(":scope > div.relative");
    expect((laneLeft?.textContent ?? "").trim()).toMatch(/%$/);
    expect(laneTimeline?.textContent ?? "").not.toContain("%");
  });

  it("keeps the fixed columns opaque and gap-free so scrolled content can't bleed through", () => {
    const w: VueWrapper = mountGantt();
    // The row divider lives on each half (sticky block + timeline cell), not
    // on the row root: each half spans the full row height, so there is no
    // 1px strip under the sticky block that scrolled links/grid lines could
    // poke through.
    const taskRow = w.element.querySelector('[data-row-key="task:research"]')!;
    expect(taskRow.className).not.toContain("border-b");
    // The row root must stay overflow-visible: an overflow-hidden row would
    // become the sticky halves' (non-scrolling) scrollport and stop them
    // pinning to the left edge while the timeline scrolls.
    expect(taskRow.className).not.toContain("overflow-hidden");
    const sticky = taskRow.querySelector(":scope > div.sticky") as HTMLElement;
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
    const laneRow = w.element.querySelector('[data-row-key="lane:design"]')!;
    const laneSticky = laneRow.querySelector(":scope > div.sticky") as HTMLElement;
    expect(laneSticky.className).toContain("ui-table-sticky-cell");
    expect(laneSticky.className).not.toContain("bg-violet-50/70");
    const overlay = laneSticky.querySelector(":scope > div.absolute") as HTMLElement;
    expect(overlay).toBeTruthy();
    expect(overlay.className).toContain("bg-violet-50/70");
    // Every fixed-column divider (header cells, the header sticky edge, the
    // lane/task sticky edges) carries the same surface-divider token — one
    // line style, same width, same position on every row.
    const dividerToken = getSurfaceTextTokens("elevated").divider.split(" ")[0];
    // The detached header row: the only `items-stretch border-b` strip with a
    // sticky left block (first child, `border-r`) and a scale window.
    const headerRow = [...w.element.querySelectorAll("div")].find(
      (el) =>
        (el.className as string).includes("items-stretch") &&
        (el.className as string).includes("border-b") &&
        (el.children[0]?.getAttribute("class") || "").includes("border-r"),
    ) as HTMLElement;
    const headerLeft = headerRow.children[0] as HTMLElement;
    expect(headerLeft.className).toContain("border-r");
    expect(headerLeft.className).toContain(dividerToken);
    const headerCell = headerLeft.children[1] as HTMLElement;
    expect(headerCell.className).toContain(dividerToken);
    expect(headerCell.className).not.toContain("/70");
    expect(sticky.className).toContain("border-r");
    expect(laneSticky.className).toContain("border-r");
    expect(laneSticky.className).toContain("overflow-hidden");
    w.unmount();
  });

  it("hands the pinned blocks the card's blended surface when the chart is tinted", () => {
    const w = mountGantt({ variant: "tonal", tone: "red" });
    // The panel publishes its precomposed fill — the same variable the
    // stylesheet's sticky-cell base reads, so pinned blocks and card agree.
    const card = w.element.querySelector("[data-gantt]") as HTMLElement;
    expect(card.className).toContain("ui-surface-fill");
    expect(card.className).toContain("dark:[--ui-surface-color:var(--color-red-500)]");
    expect(card.className).toContain("[--ui-surface-base:var(--color-white)]");
    const wearsTheCard = (el: Element | null) => {
      expect(el).toBeTruthy();
      expect((el as HTMLElement).className).toContain("ui-table-sticky-cell");
      expect((el as HTMLElement).className).toContain("bg-transparent");
      expect((el as HTMLElement).className).not.toContain("bg-neutral-900");
    };
    // The detached header strip's first child is the fixed column-header box
    // (no data hook of its own in the twin — same lookup as the divider test).
    const headerRow = [...w.element.querySelectorAll("div")].find(
      (el) =>
        (el.className as string).includes("items-stretch") &&
        (el.className as string).includes("border-b") &&
        (el.children[0]?.getAttribute("class") || "").includes("border-r"),
    ) as HTMLElement;
    wearsTheCard(headerRow.children[0]);
    wearsTheCard(w.element.querySelector('[data-row-key="task:research"] > div.sticky'));
    wearsTheCard(w.element.querySelector('[data-row-key="lane:design"] > div.sticky'));
    w.unmount();
  });

  it("renders the optional chart header above the column header", () => {
    const w = mountGantt({
      title: "Northwind Logistics GmbH",
      subtitle: "Vendor onboarding · REQ-4128",
      icon: h("span", { "data-gantt-chart-icon": "" }, "R"),
      actions: h("span", { "data-gantt-chart-actions": "" }, "LIVE"),
    });
    expect(w.text()).toContain("Northwind Logistics GmbH");
    expect(w.text()).toContain("Vendor onboarding · REQ-4128");
    expect(w.find("[data-gantt-chart-icon]").exists()).toBe(true);
    expect(w.find("[data-gantt-chart-actions]").exists()).toBe(true);
    // The strip sits directly above the (52px) column header strip.
    const scroller = w.find(".gantt-scroller").element as HTMLElement;
    // One up: the scroller lives in the body's relative box (loader anchor).
    const columnHeader = scroller.parentElement!.previousElementSibling as HTMLElement;
    const chartHeader = columnHeader.previousElementSibling as HTMLElement;
    expect(chartHeader.textContent).toContain("Northwind Logistics GmbH");
    expect(chartHeader.textContent).not.toContain("Owner");
    // The zoom selector moves into the header (after the actions) and the
    // floating overlay over the scale window is suppressed.
    expect(chartHeader.textContent).toContain("Quarter");
    expect(columnHeader.textContent).not.toContain("Quarter");
  });

  it("renders header actions between the live pill and the zoom selector", () => {
    const w = mountGantt({
      title: "Roadmap",
      actions: h("span", { "data-gantt-chart-actions": "" }, "LIVE"),
      headerActions: h("button", { "data-gantt-header-btn": "" }, "By epic"),
    });
    expect(w.text()).toContain("By epic");
    const pill = w.find("[data-gantt-chart-actions]").element;
    const group = w.find('[data-gantt-header-region="end"]').element;
    // Strip order: pill → buttons → span selector.
    expect(pill.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const hour = [...w.element.querySelectorAll("button")].find((b) => b.textContent === "Hour")!;
    const btn = w.find("[data-gantt-header-btn]").element;
    expect(btn.compareDocumentPosition(hour) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("aligns header actions to the left zone, flush left without a title", () => {
    const w = mountGantt({
      headerActions: h("button", { "data-gantt-header-btn": "" }, "By epic"),
      headerActionsAlign: "start",
    });
    expect(w.find('[data-gantt-header-region="end"]').exists()).toBe(false);
    const group = w.find('[data-gantt-header-region="start"]').element;
    // The group rides the flex-1 left zone and stays before the zoom selector.
    expect((group.parentElement as HTMLElement).className).toContain("flex-1");
    const hour = [...w.element.querySelectorAll("button")].find((b) => b.textContent === "Hour")!;
    expect(group.compareDocumentPosition(hour) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("always renders the header strip with the zoom selector, even without header props", () => {
    const w = mountGantt();
    const scroller = w.find(".gantt-scroller").element as HTMLElement;
    const columnHeader = scroller.parentElement!.previousElementSibling as HTMLElement;
    const chartHeader = columnHeader.previousElementSibling as HTMLElement;
    // The strip is always present and carries the zoom selector — it never
    // floats over the scale window.
    expect(chartHeader.textContent).toContain("Quarter");
    expect(chartHeader.textContent).not.toContain("Northwind");
    expect(columnHeader.textContent).not.toContain("Quarter");
  });

  it("shows the empty state when there are no tasks", () => {
    const w = mountGantt({ tasks: [] });
    expect(w.text()).toContain("No tasks to display");
    expect(w.find("[data-gantt-empty]").exists()).toBe(true);
  });

  it("lets the #empty slot replace the built-in message", () => {
    const w = mount(Gantt as any, {
      props: { tasks: [], links, lanes: sampleGanttLanes },
      slots: { empty: "<span>Nothing scheduled</span>" },
      attachTo: document.body,
    });
    expect(w.text()).toContain("Nothing scheduled");
    expect(w.text()).not.toContain("No tasks to display");
  });

  it("shows a loading skeleton when loading", () => {
    const w = mountGantt({ loading: true });
    expect(w.find("[data-gantt-skeleton]").exists()).toBe(true);
    expect(w.find('[data-gantt-bar="api"]').exists()).toBe(false);
    expect(w.find("[data-gantt]").attributes("aria-busy")).toBe("true");
  });

  it("lets the #loading slot replace the built-in skeleton", () => {
    const w = mount(Gantt as any, {
      props: { tasks, links, lanes: sampleGanttLanes, loading: true },
      slots: { loading: "<div data-testid='custom-loader'>Fetching…</div>" },
      attachTo: document.body,
    });
    expect(w.find("[data-testid='custom-loader']").exists()).toBe(true);
    expect(w.find("[data-gantt-skeleton]").exists()).toBe(false);
  });

  it("floats a loader over the rows for a non-skeleton loaderType", () => {
    const w = mountGantt({ loading: true, loaderType: "spinner" });
    const overlay = w.find("[data-gantt-loader]");
    expect(overlay.exists()).toBe(true);
    expect(overlay.attributes("aria-hidden")).toBe("true");
    expect(w.find("[data-gantt-skeleton]").exists()).toBe(false);
    // Existing rows stay visible under the loader — the point of the
    // spinner mode: refreshing a loaded chart never blanks it.
    expect(w.find('[data-gantt-bar="api"]').exists()).toBe(true);
  });

  it("prioritizes loading over the empty state", () => {
    const w = mountGantt({ tasks: [], loading: true });
    expect(w.text()).not.toContain("No tasks to display");
    expect(w.find("[data-gantt-empty]").exists()).toBe(false);
    expect(w.find("[data-gantt-skeleton]").exists()).toBe(true);
  });

  it("disables the span selector and hides actions while loading", () => {
    const w = mountGantt({
      loading: true,
      actions: h("button", "LIVE pill"),
      headerActions: h("button", "By epic"),
    });
    // Action regions are host chrome — they vanish against unfinished data.
    expect(w.text()).not.toContain("LIVE pill");
    expect(w.text()).not.toContain("By epic");
    // The span selector stays visible, but nothing in it is operable.
    const hour = w.findAll("button").find((b) => b.text() === "Hour");
    expect(hour).toBeTruthy();
    expect((hour!.element as HTMLButtonElement).disabled).toBe(true);
    expect((w.find('[aria-label="Zoom in"]').element as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("freezes every zoom path while loading", async () => {
    const w = mountGantt({ loading: true });
    const preset = (label: string) =>
      w.findAll("button").find((b) => b.text() === label)!;
    // Default zoom (16 px/day) is Week — that's the active preset.
    expect(preset("Week").classes()).toContain("bg-white");
    // Disabled buttons never receive a click, and the setter itself guards
    // the paths that bypass them (keyboard +/−, ctrl+wheel): the zoom must
    // not budge while loading.
    await preset("Hour").trigger("click");
    await w.find("[data-gantt]").trigger("keydown", { key: "+" });
    expect(preset("Hour").classes()).not.toContain("bg-white");
    expect(preset("Week").classes()).toContain("bg-white");
  });

  it("keeps the skeleton and empty as one fixed block outside the scroller", async () => {
    const w = mountGantt({ loading: true });
    // The skeleton is THE body — no scroller alongside it to reflow.
    expect(w.find(".gantt-scroller").exists()).toBe(false);
    expect(w.find("[data-gantt-skeleton]").exists()).toBe(true);
    // A tier change (host-driven while loading) must not reshape it.
    await w.setProps({ zoom: 288 });
    expect(w.findAll("[data-gantt-skeleton]")).toHaveLength(1);
    expect(w.find(".gantt-scroller").exists()).toBe(false);
    await w.setProps({ loading: false, tasks: [] });
    expect(w.find("[data-gantt-empty]").exists()).toBe(true);
    expect(w.find(".gantt-scroller").exists()).toBe(false);
  });

  it("runs the open scroll when loading flips off, not while loading", async () => {
    const calls: ScrollToOptions[] = [];
    const original = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (opts?: ScrollToOptions | number) {
      if (typeof opts === "object" && opts) calls.push(opts);
    } as typeof Element.prototype.scrollTo;
    try {
      const w = mountGantt({ loading: true, zoom: 288 });
      await nextTick();
      // Nothing to center on — the scroller is untouched while loading.
      expect(calls).toHaveLength(0);
      await w.setProps({ loading: false });
      await nextTick();
      await nextTick();
      // Data arrived: the open scroll runs then.
      expect(calls).toHaveLength(1);
      expect(calls[0].behavior).toBe("auto");
    } finally {
      if (original) Element.prototype.scrollTo = original;
      else delete (Element.prototype as unknown as { scrollTo?: unknown }).scrollTo;
    }
  });

  it("emits select when a bar is clicked", async () => {
    const w = mountGantt();
    await w.find('[data-gantt-bar="api"]').trigger("click");
    expect(w.emitted("select")).toBeTruthy();
    expect(w.emitted("select")![0]).toEqual(["api"]);
  });

  it("moves a task by dragging the bar (snapped, duration preserved)", async () => {
    // Pinned to the 1w rung so the mirror's 16px/day geometry holds.
    const w = mountGantt({ editable: true, zoom: 16 });
    const bar = w.find('[data-gantt-bar="api"]');
    expect(bar.exists()).toBe(true);
    await bar.trigger("pointerdown");
    await nextTick(); // let the drag watcher attach the window listeners
    pointer("pointermove", 160, 0);
    pointer("pointerup", 160, 0);
    await nextTick();

    expect(w.emitted("tasks-change")).toBeTruthy();
    const next = w.emitted("tasks-change")![0][0] as GanttTask[];
    const api = next.find((t) => t.id === "api")!;
    const apiOrig = tasks.find((t) => t.id === "api")!;
    expect(toMs(api.start)).toBe(toMs(apiOrig.start) + 10 * MS_PER_DAY);
    expect(toMs(api.end)).toBe(toMs(apiOrig.end) + 10 * MS_PER_DAY);
  });

  it("previews progress live while dragging the knob, committing only on drop", async () => {
    const w = mountGantt({ editable: true, zoom: 16 });
    // webapp-screens is a leaf (groups display their children's roll-up and
    // expose no knob).
    const bar = w.find('[data-gantt-bar="webapp-screens"]');
    const knob = bar.find('[title="Adjust progress"]');
    expect(knob.exists()).toBe(true);

    const range = computeViewRange(
      tasks.map((t) => toMs(t.start)),
      tasks.map((t) => toMs(t.end)),
    );
    const screens = tasks.find((t) => t.id === "webapp-screens")!;
    const left = dateToX(toMs(screens.start), range.start, 16);
    const width = Math.max(6, dateToX(toMs(screens.end), range.start, 16) - left);

    await knob.trigger("pointerdown");
    await nextTick();

    // Mid-drag: the pointer at 80% of the bar — the fill and the live %
    // chip follow in real time; nothing is committed yet.
    pointer("pointermove", left + width * 0.8, 100);
    await nextTick();
    const overlay = bar.find("[class*='rounded-l-md']");
    // The fill is px-true to the FULL task span, not a % of the visible box.
    expect(parseFloat(overlay.attributes("style")!.match(/width: ([\d.]+)px/)![1])).toBeCloseTo(
      width * 0.8,
      0,
    );
    expect(bar.find("[class*='bg-neutral-900']").text()).toBe("80%");
    expect(w.emitted("tasks-change")).toBeFalsy();

    pointer("pointerup", left + width * 0.8, 100);
    await nextTick();
    expect(w.emitted("tasks-change")).toBeTruthy();
    const next = w.emitted("tasks-change")![0][0] as GanttTask[];
    expect(next.find((t) => t.id === "webapp-screens")!.progress).toBe(0.8);
  });

  it("re-rolls the lane progress live while dragging a child's knob", async () => {
    const w = mountGantt({ editable: true, zoom: 16 });
    // webapp-screens is a leaf of the eng lane (a group's own progress is
    // ignored by the leaf-based roll-up).
    const bar = w.find('[data-gantt-bar="webapp-screens"]');
    const knob = bar.find('[title="Adjust progress"]');
    expect(knob.exists()).toBe(true);

    const screens = tasks.find((t) => t.id === "webapp-screens")!;
    const committed = laneRollupProgress(tasks, "webapp-screens")!;
    const live = laneRollupProgress(tasks, "webapp-screens", { ...screens, progress: 0.8 })!;
    // The previewed edit actually moves the lane's roll-up (test guard).
    expect(Math.round(live.progress * 100)).not.toBe(Math.round(committed.progress * 100));

    const range = computeViewRange(
      tasks.map((t) => toMs(t.start)),
      tasks.map((t) => toMs(t.end)),
    );
    const left = dateToX(toMs(screens.start), range.start, 16);
    const width = Math.max(6, dateToX(toMs(screens.end), range.start, 16) - left);

    await knob.trigger("pointerdown");
    await nextTick();
    pointer("pointermove", left + width * 0.8, 100);
    await nextTick();

    // Mid-drag: the lane header reads the re-rolled %.
    const laneRow = w.find('[data-row-key="lane:eng"]');
    expect(laneRow.text()).toContain(`${Math.round(live.progress * 100)}%`);
    expect(w.emitted("tasks-change")).toBeFalsy();

    pointer("pointerup", left + width * 0.8, 100);
    await nextTick();
    expect(w.emitted("tasks-change")).toBeTruthy();
  });

  it("shows the children's roll-up on group rows — read-only, no progress knob", () => {
    const w = mountGantt({ editable: true, zoom: 16 });
    const webapp = tasks.find((t) => t.id === "webapp")!;
    const rollup = taskRollupProgress(tasks, "webapp")!;
    expect(rollup).not.toBeCloseTo(webapp.progress ?? 0, 5);
    const row = w.find('[data-row-key="task:webapp"]');
    expect(row.text()).toContain(`${Math.round(rollup * 100)}%`);
    const bar = w.find('[data-gantt-bar="webapp"]');
    const overlay = bar
      .element.children ? [...bar.element.children].find((c) => (c as HTMLElement).style.width) : null;
    // px-true to the full span: rollup × the bar's own width.
    expect(parseFloat((overlay as HTMLElement).style.width)).toBeCloseTo(
      rollup * parseFloat((bar.element as HTMLElement).style.width),
      0,
    );
    expect(bar.find('[title="Adjust progress"]').exists()).toBe(false);
  });

  it("re-rolls the parent group's progress live while dragging a child's knob", async () => {
    const w = mountGantt({ editable: true, zoom: 16 });
    const bar = w.find('[data-gantt-bar="webapp-screens"]');
    const knob = bar.find('[title="Adjust progress"]');
    expect(knob.exists()).toBe(true);

    const screens = tasks.find((t) => t.id === "webapp-screens")!;
    const groupCommitted = taskRollupProgress(tasks, "webapp")!;
    const groupLive = taskRollupProgress(tasks, "webapp", { ...screens, progress: 0.8 })!;
    expect(Math.round(groupLive * 100)).not.toBe(Math.round(groupCommitted * 100));

    const range = computeViewRange(
      tasks.map((t) => toMs(t.start)),
      tasks.map((t) => toMs(t.end)),
    );
    const left = dateToX(toMs(screens.start), range.start, 16);
    const width = Math.max(6, dateToX(toMs(screens.end), range.start, 16) - left);

    await knob.trigger("pointerdown");
    await nextTick();
    pointer("pointermove", left + width * 0.8, 100);
    await nextTick();

    // Mid-drag: the parent group's Progress cell shows the re-rolled %.
    const groupRow = w.find('[data-row-key="task:webapp"]');
    expect(groupRow.text()).toContain(`${Math.round(groupLive * 100)}%`);
    expect(w.emitted("tasks-change")).toBeFalsy();

    pointer("pointerup", left + width * 0.8, 100);
    await nextTick();
    expect(w.emitted("tasks-change")).toBeTruthy();
  });

  it("reorders rows by dragging the row grip", async () => {
    const w = mountGantt({ editable: true });
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const apiRow = rows.find((r) => r.key === "task:api")!;
    const grip = w.find('[data-row-key="task:webapp"] [title="Drag to reorder"]');
    expect(grip.exists()).toBe(true);
    await grip.trigger("pointerdown");
    await nextTick();
    // Upper half of the "api" row (before its midpoint) → before api.
    pointer("pointermove", 0, apiRow.top + apiRow.height * 0.25);
    pointer("pointerup", 0, apiRow.top + apiRow.height * 0.25);
    await nextTick();

    expect(w.emitted("reorder")).toBeTruthy();
    const order = w.emitted("reorder")![0][0] as string[];
    expect(order.indexOf("webapp")).toBeLessThan(order.indexOf("api"));
    // A grip press starts a reorder — it must not leave the moved row
    // selected, or the selection tint lingers on it after the drop.
    const movedRow = w.element.querySelector('[data-row-key="task:webapp"]') as HTMLElement;
    expect(movedRow.className).not.toMatch(/bg-/);
    w.unmount();
  });

  it("lifts the dragged block into a floating clone with a full-height ghost slot", async () => {
    const w = mountGantt({ editable: true });
    const taskKeys = () =>
      // Exclude the floating clone (it duplicates the dragged block's keys).
      w.findAll('[data-row-key^="task:"]')
        .filter((el) => !el.element.closest('[data-gantt-drag-clone="true"]'))
        .map((el) => el.attributes("data-row-key"));
    const before = taskKeys();
    expect(before.indexOf("task:webapp")).toBeGreaterThan(before.indexOf("task:api"));

    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const apiRow = rows.find((r) => r.key === "task:api")!;
    const grip = w.find('[data-row-key="task:webapp"] [title="Drag to reorder"]');
    await grip.trigger("pointerdown");
    await nextTick();

    // Press alone: the block's relative order is untouched (no immediate
    // shift), the in-flow rows close up (webapp's children travel to the
    // clone), a dashed ghost slot spans the whole expanded block, and a
    // floating clone carries the block with the accent grip.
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
    const ghost = w.find('[data-row-key="task:webapp"][data-gantt-ghost="true"]');
    expect(ghost.exists()).toBe(true);
    expect(ghost.attributes("style")).toContain("height: 176px");
    // The clone is teleported to document.body — the variant surface's
    // backdrop-filter would otherwise make it the fixed clone's containing
    // block and the body scroller would clip it away.
    const clone = document.querySelector('[data-gantt-drag-clone="true"]');
    expect(clone).toBeTruthy();
    expect(clone!.querySelectorAll('[data-row-key^="task:"]').length).toBe(4);
    const cloneGrip = clone!.querySelector('[title="Drag to reorder"]') as HTMLElement;
    expect(cloneGrip).toBeTruthy();
    expect(cloneGrip.style.color).toContain("var(--color-");
    expect(cloneGrip.style.color).toContain("-500");
    expect(w.find("div.z-30.h-0\\.5").exists()).toBe(false);

    // Into api's upper half → the preview commits: webapp (and its children)
    // shifts above api and the line tracks api's new top edge.
    pointer("pointermove", 0, apiRow.top + apiRow.height * 0.25);
    await nextTick();
    const live = taskKeys();
    expect(live.indexOf("task:webapp")).toBeLessThan(live.indexOf("task:api"));
    expect(live.indexOf("task:webapp-shell")).toBeLessThan(live.indexOf("task:api"));
    const liveRows = buildRows(
      tasks,
      sampleGanttLanes,
      applyRowReorder(tasks, "webapp", "api", undefined).order,
      44,
    ).rows;
    const line = w.find("div.z-30.h-0\\.5");
    expect(line.exists()).toBe(true);
    expect(line.attributes("style")).toContain(`top: ${liveRows.find((r) => r.key === "task:api")!.top}px`);
    expect(w.emitted("reorder")).toBeFalsy();

    pointer("pointerup", 0, apiRow.top + apiRow.height * 0.25);
    await nextTick();
    expect(w.emitted("reorder")).toBeTruthy();
    const order = w.emitted("reorder")![0][0] as string[];
    expect(order.indexOf("webapp")).toBeLessThan(order.indexOf("api"));
    expect(document.querySelector('[data-gantt-drag-clone="true"]')).toBeNull();
    expect(w.find('[data-gantt-ghost="true"]').exists()).toBe(false);
  });

  it("caps the floating clone to the chart box width", async () => {
    // Long chart: the default rung (12h, ±1w window) makes the content
    // thousands of px wide, and an uncapped clone spans all of it — far
    // past what the user can see. The clone takes the chart box's width,
    // pinned over the chart and scrolled to the live window — never pushed
    // off-screen by a scrolled chart's grab offset.
    const w = mountGantt({ today: NOW, editable: true });
    const gripSel = '[data-row-key="task:webapp"] [title="Drag to reorder"]';
    // Uncapped (unmeasured host): the clone spans the whole scroll content
    // and still tracks the pointer at the grab offset.
    await w.find(gripSel).trigger("pointerdown");
    pointer("pointermove", 12, 8);
    await nextTick();
    const wide = document.querySelector('[data-gantt-drag-clone="true"]') as HTMLElement;
    expect(wide).toBeTruthy();
    expect(parseFloat(wide.style.width) > 600).toBe(true);
    expect(wide.style.left).toBe("12px");
    pointer("pointerup", 12, 8);
    await nextTick();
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
      await w.find(gripSel).trigger("pointerdown");
      pointer("pointermove", 12, 8);
      await nextTick();
      const capped = document.querySelector('[data-gantt-drag-clone="true"]') as HTMLElement;
      expect(capped).toBeTruthy();
      expect(capped.style.width).toBe("600px");
      // The disappearance: the old pointer-offset put the clone at the
      // row's (scrolled) origin, −1300 — fully off-screen once capped.
      expect(capped.style.left).toBe("0px"); // pinned to the chart box
      const viewport = document.querySelector("[data-gantt-clone-viewport]") as HTMLElement;
      expect(viewport).toBeTruthy();
      expect(viewport.scrollLeft).toBe(1300);
      // The rows must live on a full-content-width track (like the live
      // body): shrunk to the capped card, the sticky name block would sit
      // outside the row's own box and the clone would look empty.
      const track = viewport.firstElementChild as HTMLElement;
      expect(parseFloat(track.style.width) > 600).toBe(true);
      pointer("pointerup", 12, 8);
      await nextTick();
    } finally {
      for (const key of ["clientWidth", "scrollLeft", "getBoundingClientRect"] as const) {
        const d = saved[key];
        if (d) Object.defineProperty(proto, key, d);
        else delete (proto as unknown as Record<string, unknown>)[key];
      }
    }
  });

  it("reorders a child among its siblings and commits through the tasks channel", async () => {
    const w = mountGantt({ editable: true });
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const flowRow = rows.find((r) => r.key === "task:visual-flow")!;

    const grip = w.find('[data-row-key="task:visual-tokens"] [title="Drag to reorder"]');
    expect(grip.exists()).toBe(true);
    await grip.trigger("pointerdown");
    await nextTick();
    // Below the sibling's midpoint → after it (end of the sibling list).
    pointer("pointermove", 0, flowRow.top + flowRow.height * 0.75);
    pointer("pointerup", 0, flowRow.top + flowRow.height * 0.75);
    await nextTick();

    expect(w.emitted("reorder")).toBeFalsy();
    expect(w.emitted("tasks-change")).toBeTruthy();
    const next = w.emitted("tasks-change")![0][0] as GanttTask[];
    const kids = next.filter((t) => t.parent === "visual").map((t) => t.id);
    expect(kids).toEqual(["visual-flow", "visual-tokens"]);
  });

  it("resizes the task and owner columns by dragging their header edges", async () => {
    const w = mountGantt({ editable: true, resizableColumns: true });
    // Only the task and owner columns are resizable — the progress column
    // has a fixed layout and the grip column is structural.
    const handles = w.element.querySelectorAll('[data-gantt-col-resize="true"]');
    expect(handles.length).toBe(2);
    const nameHandle = w.find(
      '[data-gantt-col-resize="true"][data-col-key="name"]',
    );
    expect(nameHandle.exists()).toBe(true);
    // The handle reaches the cell's border box (-right-px) so its line
    // paints on the column border itself.
    expect((nameHandle.element as HTMLElement).className).toContain("-right-px");
    await nameHandle.trigger("pointerdown");
    // +30px (jsdom clientX is 0 on the triggered down).
    pointer("pointermove", 30, 0);
    pointer("pointerup", 30, 0);
    await nextTick();

    expect(w.emitted("column-width-change")).toBeTruthy();
    const widths = w.emitted("column-width-change")![0][0] as Record<string, number>;
    expect(widths).toEqual({ name: 250, owner: 120, progress: 110 });
    // The header cell follows the new width (string widths set cleanly in
    // jsdom; the sticky block's numeric width is a no-op there).
    const taskHeader = w
      .findAll("span")
      .map((s) => s.element)
      .find((el) => el.textContent === "Task");
    expect(taskHeader!.parentElement!.style.width).toBe("250px");
    w.unmount();
  });

  it("clamps a resized column at the minimum width", async () => {
    const w = mountGantt({ editable: true, resizableColumns: true });
    const nameHandle = w.find(
      '[data-gantt-col-resize="true"][data-col-key="name"]',
    );
    await nameHandle.trigger("pointerdown");
    // Far left — well past the 80px floor.
    pointer("pointermove", -400, 0);
    pointer("pointerup", -400, 0);
    await nextTick();
    const widths = w.emitted("column-width-change")![0][0] as Record<string, number>;
    expect(widths.name).toBe(80);
    w.unmount();
  });

  it("honours the initial columnWidths prop", async () => {
    const w = mountGantt({ columnWidths: { name: 300 } });
    // The header cell carries the string width (the sticky block's numeric
    // width renders empty in jsdom).
    const taskHeader = w
      .findAll("span")
      .map((s) => s.element)
      .find((el) => el.textContent === "Task");
    expect(taskHeader!.parentElement!.style.width).toBe("300px");
    // Without resizableColumns no resize handles render.
    expect(w.element.querySelectorAll('[data-gantt-col-resize="true"]').length).toBe(0);
    w.unmount();
  });

  it("passes the surface corner and padding down to the panel", async () => {
    const w = mountGantt();
    // The Gantt template is multi-root (Panel + the teleported drag clone),
    // so the wrapper element is a fragment anchor — find the Panel section.
    // Defaults: rounded-sm token (rounded-lg class), p-0.
    const root = () => (w.find("section[data-gantt]").element as HTMLElement).className;
    expect(root()).toContain("rounded-lg");
    expect(root()).toContain("p-0");
    await w.setProps({ corner: "rounded-xl", padding: "md" });
    // Semantic token steps: rounded-xl paints rounded-4xl, md is p-6 sm:p-8.
    expect(root()).toContain("rounded-4xl");
    expect(root()).toContain("p-6");
    w.unmount();
  });

  it("creates a dependency by dragging from a bar edge handle", async () => {
    const w = mountGantt({ links: [], editable: true, zoom: 16 });
    const range = computeViewRange(
      tasks.map((t) => toMs(t.start)),
      tasks.map((t) => toMs(t.end)),
    );
    const geom = (id: string) => {
      const t = tasks.find((x) => x.id === id)!;
      const left = dateToX(toMs(t.start), range.start, 16);
      return { left, width: Math.max(6, dateToX(toMs(t.end), range.start, 16) - left) };
    };
    const webapp = geom("webapp");
    const { rows } = buildRows(tasks, sampleGanttLanes, undefined, 44);
    const webappRow = rows.find((r) => r.key === "task:webapp")!;

    const handle = w.find('[aria-label="Create dependency from end of API contracts"]');
    expect(handle.exists()).toBe(true);
    await handle.trigger("pointerdown");
    await nextTick();
    pointer("pointermove", webapp.left + 10, webappRow.top + 10);
    pointer("pointerup", webapp.left + 10, webappRow.top + 10);
    await nextTick();

    expect(w.emitted("links-change")).toBeTruthy();
    const next = w.emitted("links-change")![0][0] as import("../../../../common/gantt").GanttLink[];
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ source: "api", target: "webapp", type: "fs" });
  });

  it("fans out the ports of links sharing a source (16px slots, no stacking)", () => {
    const fanTasks: GanttTask[] = [
      { id: "fa", name: "A", start: "2026-08-10", end: "2026-08-14", lane: "fl" },
      { id: "fb", name: "B", start: "2026-08-20", end: "2026-08-24", lane: "fl" },
      { id: "fc", name: "C", start: "2026-08-24", end: "2026-08-28", lane: "fl" },
    ];
    const w = mount(Gantt as any, {
      props: {
        tasks: fanTasks,
        links: [
          { id: "f1", source: "fa", target: "fb" },
          { id: "f2", source: "fa", target: "fc" },
        ],
        lanes: [{ id: "fl", label: "Lane" }],
      },
    });
    // Port dots: group by cx (each x position = one bar edge). The source's
    // right edge carries both links — its two distinct cy's differ by the
    // 16px fan spacing instead of stacking on one point.
    const circles = w.element.querySelectorAll("circle");
    const byX = new Map<number, Set<number>>();
    circles.forEach((c: Element) => {
      const x = Number(c.getAttribute("cx"));
      const y = Number(c.getAttribute("cy"));
      const set = byX.get(x) ?? new Set<number>();
      set.add(y);
      byX.set(x, set);
    });
    const fanned = [...byX.values()].find((ys) => ys.size === 2);
    expect(fanned).toBeTruthy();
    const [y1, y2] = [...fanned!];
    expect(Math.abs(y1 - y2)).toBeCloseTo(16, 5);
  });

  it("collapses a lane via its caret", async () => {
    const w = mountGantt();
    const before = w.findAll('[data-gantt-bar]').length;
    await w.find('[aria-label="Collapse Engineering"]').trigger("click");
    await nextTick();
    const after = w.findAll('[data-gantt-bar]').length;
    expect(after).toBeLessThan(before);
  });

  it("zooms to a preset through the toolbar (controlled)", async () => {
    const w = mountGantt({ zoom: 16, "onZoomChange": () => {} });
    const monthBtn = w.findAll("button").find((b) => b.text() === "Month");
    expect(monthBtn).toBeTruthy();
    await monthBtn!.trigger("click");
    expect(w.emitted("zoom-change")).toBeTruthy();
    expect(w.emitted("zoom-change")![0]).toEqual([96]);
  });

  it("zooms to the Hour preset through the toolbar (controlled)", async () => {
    const w = mountGantt({ zoom: 48, "onZoomChange": () => {} });
    const hourBtn = w.findAll("button").find((b) => b.text() === "Hour");
    expect(hourBtn).toBeTruthy();
    await hourBtn!.trigger("click");
    expect(w.emitted("zoom-change")).toBeTruthy();
    expect(w.emitted("zoom-change")![0]).toEqual([1152]);
  });

  it("labels every hour on the Hour preset", () => {
    // Straight on the 1h rung: 48px hour columns, one label each.
    const w = mountGantt({ zoom: 1152 });
    const spans = w.findAll("[data-gantt-label-span]");
    expect(spans.length).toBeGreaterThan(0);
    expect(spans.length % 24).toBe(0);
    for (const el of spans) expect(el.attributes("data-gantt-label-span")).toBe("1");
    // Labels escape their narrow column box: nowrap overlays, no truncation.
    const label = spans[0].find("span");
    expect(label.text()).toMatch(/^\d{1,2}$/);
    expect(label.classes()).toContain("whitespace-nowrap");
  });

  it("auto-scrolls to today on open and on tier jumps, never on fine zoom", async () => {
    // No other component in the chart calls `scrollTo` (the scroller sync
    // only reads/writes `scrollLeft`), so every recorded call is ours.
    const calls: ScrollToOptions[] = [];
    const original = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = function (opts?: ScrollToOptions | number) {
      if (typeof opts === "object" && opts) calls.push(opts);
    } as typeof HTMLElement.prototype.scrollTo;
    const ganttCalls = () => calls;
    try {
      const w = mountGantt({ zoom: 288 });
      // Opening jumps to "now" instantly — no animation from the initial edge.
      expect(ganttCalls()).toHaveLength(1);
      expect(ganttCalls()[0].behavior).toBe("auto");
      // Fine zoom within the hour tier keeps the user's manual scroll.
      await w.setProps({ zoom: 384 });
      expect(ganttCalls()).toHaveLength(1);
      // A tier jump (hour → day) re-centers, animated.
      await w.setProps({ zoom: 48 });
      expect(ganttCalls()).toHaveLength(2);
      expect(ganttCalls()[1].behavior).toBe("smooth");
    } finally {
      if (original) HTMLElement.prototype.scrollTo = original;
      else delete (HTMLElement.prototype as unknown as { scrollTo?: unknown }).scrollTo;
    }
  });

  it("lands on today when a span jump goes from the week rung to a finer rung", async () => {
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
    const originalScrollTo = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, opts?: ScrollToOptions | number) {
      const left =
        typeof opts === "object" && opts ? opts.left ?? 0 : typeof opts === "number" ? opts : 0;
      calls.push(typeof opts === "object" && opts ? opts : { left });
      (this as HTMLElement).scrollLeft = left;
    } as typeof HTMLElement.prototype.scrollTo;
    try {
      const w = mountGantt({ today: NOW, initialZoom: 16 });
      // The user pans all the way right — no zoom action, so the window
      // anchor must NOT follow (that invariant is what this jump tripped on).
      applied = 5000 - 600;
      const hour = w.findAll("button").find((b) => b.text() === "Hour");
      await hour!.trigger("click");
      const jump = calls[calls.length - 1];
      expect(jump.behavior).toBe("smooth");
      // Landed on the window the jump opens: re-anchored to today, and
      // scrolled so the today line sits centre-screen.
      const grid = w.element.querySelector("[data-gantt-grid]") as HTMLElement;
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
      HTMLElement.prototype.scrollTo = originalScrollTo;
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
    const originalScrollTo = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, opts?: ScrollToOptions | number) {
      const left =
        typeof opts === "object" && opts ? opts.left ?? 0 : typeof opts === "number" ? opts : 0;
      calls.push({ left });
      (this as HTMLElement).scrollLeft = left;
    } as typeof HTMLElement.prototype.scrollTo;
    try {
      mountGantt();
      // One commit — centered on a positive offset, not the unmeasured clamp
      // to the edge. The pin survives resizes, but the inert test RO never
      // reports and nobody touches the scroller, so nothing else scrolls.
      expect(calls).toHaveLength(1);
      expect((calls[0].left as number) > 0).toBe(true);
      expect(applied).toBe(calls[0].left);
    } finally {
      HTMLElement.prototype.scrollTo = originalScrollTo;
      for (const key of ["clientWidth", "scrollWidth", "scrollLeft"] as const) {
        const d = saved[key];
        if (d) Object.defineProperty(proto, key, d);
        else delete (proto as unknown as Record<string, unknown>)[key];
      }
    }
  });

  it("does not touch the scroller with autoScrollToToday disabled", () => {
    const calls: unknown[] = [];
    const original = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = function (opts?: ScrollToOptions | number) {
      calls.push(opts);
    } as typeof HTMLElement.prototype.scrollTo;
    try {
      mountGantt({ zoom: 288, autoScrollToToday: false });
      expect(calls).toHaveLength(0);
    } finally {
      if (original) HTMLElement.prototype.scrollTo = original;
      else delete (HTMLElement.prototype as unknown as { scrollTo?: unknown }).scrollTo;
    }
  });

  it("opens at the named initialSpan; numeric initialZoom wins when both are given", () => {
    // Uncontrolled open at the hour preset → merged hour-label markers.
    const w = mountGantt({ initialSpan: "hour" });
    expect(w.findAll("[data-gantt-label-span]").length).toBeGreaterThan(0);
    w.unmount();
    // Day tier (numeric default) renders no merged-label markers at all.
    const day = mountGantt({ initialSpan: "hour", initialZoom: 48 });
    expect(day.findAll("[data-gantt-label-span]").length).toBe(0);
  });

  it("emits nothing from a locked task drag", async () => {
    const locked = tasks.map((t) => (t.id === "api" ? { ...t, locked: true } : t));
    const w = mountGantt({ tasks: locked, editable: true });
    await w.find('[data-gantt-bar="api"]').trigger("pointerdown");
    await nextTick();
    pointer("pointermove", 160, 0);
    pointer("pointerup", 160, 0);
    await nextTick();
    expect(w.emitted("tasks-change")).toBeFalsy();
  });

  // ── Panel chrome + detached header ─────────────────────────────────────────

  it("renders as a Panel with the elevated surface by default", () => {
    const w = mountGantt();
    const root = w.find("[data-gantt]").element as HTMLElement;
    expect(root.tagName).toBe("SECTION");
    expect(root.getAttribute("data-variant")).toBe("elevated");
    expect(root.getAttribute("data-tone")).toBe("none");
  });

  it("keeps the toolbar and the today marker in the detached header, out of the body scroller", () => {
    // Pin `today` to the fixture date — the sample tasks are relative to
    // NOW, and a real clock far outside the padded range hides the marker.
    const w = mountGantt({ today: NOW });
    const scroller = w.find<HTMLElement>(".gantt-scroller").element;
    expect(scroller).toBeTruthy();

    // Zoom toolbar sits in the header strip, not the scrolling body.
    const weekBtn = w.findAll("button").find((b) => b.text() === "Week")!.element;
    expect(scroller.contains(weekBtn)).toBe(false);

    // The Today chip rides today's column in the header.
    const chip = w.findAll("span").find((s) => s.text() === "Today")!.element;
    expect(scroller.contains(chip)).toBe(false);

    // Two today lines: one in the header scale window, one in the body.
    const todayLines = w.findAll<HTMLElement>('[class*="border-l-2"]').map((el) => el.element);
    expect(todayLines.length).toBe(2);
    expect(todayLines.some((el) => !scroller.contains(el))).toBe(true);
  });

  it("does not duplicate the task column label in the header", () => {
    const w = mountGantt();
    const taskLabels = w.findAll("span").filter((s) => s.text() === "Task");
    expect(taskLabels.length).toBe(1);
  });

  it("propagates a non-default variant to the container, header hairline and toolbar", () => {
    const w = mountGantt({ variant: "glass" });
    const root = w.find("[data-gantt]").element as HTMLElement;
    expect(root.getAttribute("data-variant")).toBe("glass");

    // The header hairline follows the translucent surface divider. The
    // header is the strip directly above the body scroller (jsdom drops
    // unitless numeric styles, so don't rely on the height attribute).
    const header = w.find(".gantt-scroller").element.parentElement!
      .previousElementSibling as HTMLElement;
    expect(header.className).toContain(getSurfaceTextTokens("glass").divider.split(" ")[0]);

    // The toolbar pill follows the shared surface-variant chrome.
    const pill = w.find<HTMLElement>('[class*="pointer-events-auto"]').element;
    expect(pill.className).toContain(getSurfaceVariantClasses("glass", "none"));

    // Row hairlines follow the divider token — carried by the row's sticky
    // half, which owns the bottom border.
    const row = w.find<HTMLElement>("[data-row-key]").element;
    const rowSticky =
      row.querySelector<HTMLElement>(":scope > div.sticky") ?? (row.firstElementChild as HTMLElement);
    expect(rowSticky.className).toContain(getSurfaceTextTokens("glass").divider.split(" ")[0]);
  });

  // ── Fine-rung view horizon ───────────────────────────────────────────────
  it("clamps the window to the rung horizon at the minute rung", () => {
    // 40 days of data at 4px/minute would be ~57k columns; the horizon
    // holds the grid to 60 (240px), centred on today.
    const w = mountGantt({
      tasks: [
        {
          id: "wide",
          name: "Wide",
          start: new Date(NOW.getTime() - 20 * MS_PER_DAY),
          end: new Date(NOW.getTime() + 20 * MS_PER_DAY),
        },
      ] as GanttTask[],
      today: NOW,
      zoom: 5760,
    });
    const grid = w.find("[data-gantt-grid]");
    expect(grid.attributes("style")).toContain("width: 240px");
    expect(grid.element.querySelectorAll(":scope > div.border-r")).toHaveLength(60);
  });

  it("centres the clamped window on today", () => {
    const w = mountGantt({
      tasks: [
        { id: "noon", name: "Noon", start: NOW, end: new Date(NOW.getTime() + 3_600_000) },
      ] as GanttTask[],
      today: NOW,
      zoom: 1152,
    });
    expect(w.find("[data-gantt-grid]").attributes("style")).toContain("width: 1152px");
    // A bar starting exactly at today sits at the window's middle.
    expect(parseFloat(w.find('[data-gantt-bar="noon"]').attributes("style")!.match(/left:\s*([\d.]+)px/)![1])).toBe(576);
  });
});

describe("Gantt i18n & keyboard (Vue)", () => {
  const mountFr = () =>
    mount(() =>
      h(I18nProvider as any, { locale: "fr", locales: {} }, () =>
        h(Gantt as any, { tasks, links, lanes: sampleGanttLanes }),
      ),
    );

  it("renders translated chrome and aria strings under an FR provider", () => {
    const w = mountFr();
    expect(w.find("section[data-gantt]").attributes("aria-label")).toBe("Graphique de Gantt");
    expect(w.html()).toContain('aria-label="Zoom avant"');
    expect(w.text()).toContain("T\u00e2che");
    expect(w.html()).toContain('aria-label="R\u00e9duire Design"');
    const barAria = w.find('[data-gantt-bar="api"]').attributes("aria-label") ?? "";
    expect(barAria).toMatch(/du .* au .*(terminé|jalon)/);
  });

  it("walks the selection with arrow keys and jumps with Home/End", () => {
    const w = mountGantt();
    const root = w.find("section[data-gantt]");
    root.trigger("keydown", { key: "ArrowDown" });
    expect(w.emitted("select")?.[0]).toEqual(["lane:design"]);
    root.trigger("keydown", { key: "ArrowDown" });
    expect(w.emitted("select")?.[1]).toEqual(["research"]);
    root.trigger("keydown", { key: "End" });
    const sel = w.emitted("select")!;
    const last = sel[sel.length - 1][0];
    expect(last).toBeTruthy();
    // Stepping down from the last row is a no-op (clamped, not wrapped).
    root.trigger("keydown", { key: "ArrowDown" });
    expect(w.emitted("select")!.slice(-1)[0][0]).toBe(last);
    root.trigger("keydown", { key: "Home" });
    expect(w.emitted("select")!.slice(-1)[0][0]).toBe("lane:design");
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
  const mountCont = (props: Record<string, unknown> = {}) =>
    mount(Gantt as any, {
      props: { tasks: contTasks, today: NOW, zoom: 5760, editable: true, ...props },
      attachTo: document.body,
    });

  it("clips bars at the window edge and marks the cut ends", () => {
    const w = mountCont();
    const tail = w.find('[data-gantt-bar="tail"]');
    expect(tail.attributes("data-continuation")).toBe("right");
    expect(parseFloat(tail.attributes("style")!.match(/width: ([\d.]+)px/)![1])).toBeCloseTo(40, 5);
    expect(tail.classes()).toContain("rounded-l-md");
    expect(tail.classes()).not.toContain("rounded-r-md");
    const chevrons = tail.findAll('[data-continuation-marker="chevron"]');
    expect(chevrons.length).toBe(1);
    expect(chevrons[0].text()).toBe("»");
    // Off-window handles are hidden — they cannot be grabbed.
    expect(tail.find('[title="Resize end"]').exists()).toBe(false);
    expect(tail.find('[title="Resize start"]').exists()).toBe(true);
    const across = w.find('[data-gantt-bar="across"]');
    expect(across.attributes("data-continuation")).toBe("both");
    expect(across.findAll('[data-continuation-marker="chevron"]').length).toBe(2);
    const inside = w.find('[data-gantt-bar="inside"]');
    expect(inside.attributes("data-continuation")).toBeUndefined();
    expect(inside.classes()).toContain("rounded-md");
    expect(inside.find("[data-continuation-marker]").exists()).toBe(false);
    const head = w.find('[data-gantt-bar="head"]');
    expect(head.attributes("data-continuation")).toBe("left");
    expect(head.findAll('[data-continuation-marker="chevron"]')[0].text()).toBe("«");
  });

  it("renders fully off-window bars and milestones as edge chips", () => {
    const w = mountCont();
    expect(w.find('[data-gantt-bar="past"]').exists()).toBe(false);
    const chip = w.find('[data-gantt-edge-chip="left"]');
    expect(chip.attributes("data-gantt-edge-chip-kind")).toBe("bar");
    expect(chip.attributes("title")).toContain("Past");
    expect(w.find('[data-gantt-bar="miles"]').exists()).toBe(false);
    const mChip = w.find('[data-gantt-edge-chip="right"]');
    expect(mChip.attributes("data-gantt-edge-chip-kind")).toBe("milestone");
    expect(mChip.attributes("title")).toContain("Ship");
    expect(chip.attributes("aria-hidden")).toBe("true");
  });

  it("switches the whole vocabulary with the continuationStyle prop", async () => {
    const w = mountCont();
    expect(w.findAll('[data-continuation-marker="chevron"]').length).toBeGreaterThan(0);
    await w.setProps({ continuationStyle: "hatch" });
    expect(w.find('[data-continuation-marker="chevron"]').exists()).toBe(false);
    expect(w.findAll('[data-continuation-marker="hatch"]').length).toBe(4);
    await w.setProps({ continuationStyle: "fade" });
    // Fade dissolves the edge with the bar's own mask — no extra markers.
    expect(w.find("[data-continuation-marker]").exists()).toBe(false);
    expect(w.find('[data-gantt-bar="tail"]').attributes("data-continuation")).toBe("right");
  });

  it("keeps the progress fill true to the full task span under clipping", () => {
    const w = mountCont();
    // "across" spans NOW−2h..NOW+2h at 75 %: the fill reaches NOW+1h, which
    // is past the window edge, so the visible fill runs to the edge.
    const across = w.find('[data-gantt-bar="across"]');
    const barEl = across.element as HTMLElement;
    const overlay = [...barEl.children].find(
      (c) => (c as HTMLElement).style.width && !(c as HTMLElement).dataset.continuationMarker,
    ) as HTMLElement;
    expect(parseFloat(overlay.style.width)).toBeCloseTo(parseFloat(barEl.style.width), 5);
  });

  it("clips links that leave the window and marks the cut side with a stub", () => {
    const linkTasks: GanttTask[] = [
      { id: "a", name: "A", start: at(-20), end: at(-10) },
      { id: "b", name: "B", start: at(-5), end: at(5) },
      { id: "far", name: "Far off", start: at(75), end: at(180) },
    ];
    const w = mount(Gantt as any, {
      props: {
        tasks: linkTasks,
        links: [
          { id: "l1", source: "a", target: "b" },
          { id: "l2", source: "a", target: "far" },
        ],
        today: NOW,
        zoom: 5760,
      },
      attachTo: document.body,
    });
    // The in-window route is untouched (no clip wrapper); the off-window
    // route is clipped and gets a stub outside the clip, in the gutter.
    expect(w.findAll("clipPath").length).toBe(1);
    const stubs = w.findAll("[data-gantt-link-stub]");
    expect(stubs.length).toBe(1);
    expect(stubs[0].attributes("data-gantt-link-stub")).toBe("right");
  });
});
