import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createRef, useState } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { WorkflowTrackerRail } from "./WorkflowTrackerRail";
import type { WorkflowActiveScrollHandle } from "./WorkflowTrackerRail";
import WorkflowTracker from "./WorkflowTracker";
import { WorkflowTrackerStepDetails } from "./WorkflowTrackerStepDetails";
import { WorkflowTrackerDetails } from "./WorkflowTrackerDetails";
import { WorkflowTrackerRollups } from "./WorkflowTrackerRollups";
import { sampleWorkflow } from "./sampleWorkflow";
import SidePanel from "../SidePanel";
import { COLLAPSED_RAIL_WIDTH, PANEL_SLIDE_DURATION_MS, PANEL_SLIDE_EASING } from "../../theme/Theme";
import WorkflowStatusNode from "./WorkflowStatusNode";
import { computeTallies, getAttentionSteps } from "./derive";
import type { WorkflowData } from "./types";

const gateData: WorkflowData = {
  title: "Gate",
  activeStepId: "gate",
  steps: [
    {
      id: "gate",
      label: "Approval gate",
      status: "attention",
      elapsed: "3h",
      actions: [
        { id: "accept", label: "Accept", tone: "emerald" },
        { id: "reject", label: "Reject", tone: "rose" },
      ],
    },
    { id: "publish", label: "Publish", status: "not_started" },
  ],
};

/**
 * jsdom has no IntersectionObserver. This stub records every instance so a
 * test can drive the sub-step sentinel directly (same shape the
 * ActivityFeed suite uses).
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

const manySubSteps = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `s${index + 1}`,
    label: `Sub-step ${index + 1}`,
    status: "done" as const,
  }));

const longRunData: WorkflowData = {
  title: "Long run",
  activeStepId: "build",
  steps: [
    { id: "build", label: "build", status: "running", subSteps: manySubSteps(7) },
  ],
};

/**
 * A step's expanded row element — the `<button>` when the list selects, the
 * plain `<div>` when it only describes. `items-start` is the row's own and the
 * wash's host; collapsed rows centre instead.
 */
const rowOf = (container: HTMLElement, label: string): HTMLElement => {
  const row = Array.from(container.querySelectorAll<HTMLElement>("li [class*='items-start']")).find(
    (node) => (node.textContent ?? "").includes(label),
  );
  if (!row) throw new Error(`no expanded row for ${label}`);
  return row;
};

/** The title element of a step's expanded row — what the active tint rides on. */
const titleOf = (container: HTMLElement, label: string): HTMLElement => {
  const title = Array.from(rowOf(container, label).querySelectorAll("span")).find(
    (node) => (node.textContent ?? "").trim() === label,
  );
  if (!title) throw new Error(`no title for ${label}`);
  return title;
};

describe("WorkflowTrackerRail — standalone", () => {
  it.each([false, true])("locks future and individually disabled stages when collapsed=%s", (collapsed) => {
    const onStepSelect = vi.fn();
    const renderStepPopover = vi.fn(() => "Preview");
    const data: WorkflowData = { title: "Selection rules", steps: [
      { id: "done", label: "Completed stage", status: "done" },
      { id: "running", label: "Running stage", status: "running" },
      { id: "future", label: "Future stage", status: "not_started" },
      { id: "locked", label: "Disabled stage", status: "done", disabled: true },
    ] };
    const { container } = render(<WorkflowTrackerRail data={data} collapsible collapsed={collapsed}
      disableFutureSteps onStepSelect={onStepSelect} renderStepPopover={renderStepPopover} />);
    const future = screen.getByRole("button", { name: /Future stage/ });
    const disabled = screen.getByRole("button", { name: /Disabled stage/ });
    expect(future).toBeDisabled();
    expect(disabled).toBeDisabled();
    expect(future.className).not.toContain("hover:");
    fireEvent.click(future);
    fireEvent.click(disabled);
    expect(onStepSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Running stage/ }));
    expect(onStepSelect).toHaveBeenCalledWith("running");
    fireEvent.click(screen.getByRole("button", { name: /Completed stage/ }));
    expect(onStepSelect).toHaveBeenCalledWith("done");
    expect(container.querySelectorAll("li[data-disabled]")).toHaveLength(2);
    if (collapsed) expect(renderStepPopover.mock.calls).toHaveLength(2);
  });

  it("keeps future-stage selection enabled by default", () => {
    const onStepSelect = vi.fn();
    render(<WorkflowTrackerRail data={gateData} onStepSelect={onStepSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(onStepSelect).toHaveBeenCalledWith("publish");
  });
  it("lets controls adapt to collapse without losing their own state", () => {
    function Controls({ collapsed }: { collapsed: boolean }) {
      const [count, setCount] = useState(0);
      return (
        <button onClick={() => setCount(count + 1)}>
          {collapsed ? "Compact" : "Expanded"} controls: {count}
        </button>
      );
    }
    const { container } = render(
      <WorkflowTrackerRail
        collapsible
        fillHeight
        renderControls={({ collapsed }) => <Controls collapsed={collapsed} />}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Expanded controls: 0" }),
    );
    const control = screen.getByRole("button", {
      name: "Expanded controls: 1",
    });
    expect(container.querySelector("ol")!.parentElement).not.toContainElement(control);
    expect(screen.getByRole("region", { name: "Workflow footer" })).toContainElement(control);
    fireEvent.click(
      screen.getByRole("button", { name: "Collapse workflow rail" }),
    );
    expect(screen.getByRole("button", { name: "Compact controls: 1" })).toBe(
      control,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Expand workflow rail" }),
    );
    expect(screen.getByRole("button", { name: "Expanded controls: 1" })).toBe(
      control,
    );
  });

  it("passes the effective collapse state to controls and keeps them available while loading", () => {
    const renderControls = vi.fn(({ collapsed }) => (
      <button>{collapsed ? "Compact agents" : "Agents"}</button>
    ));
    const { rerender } = render(
      <WorkflowTrackerRail collapsed loading renderControls={renderControls} />,
    );
    expect(renderControls).toHaveBeenLastCalledWith({ collapsed: false });
    expect(screen.getByRole("button", { name: "Agents" })).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    rerender(
      <WorkflowTrackerRail
        collapsible
        collapsed
        data={{ title: "Empty", steps: [] }}
        renderControls={renderControls}
      />,
    );
    expect(renderControls).toHaveBeenLastCalledWith({ collapsed: true });
    expect(
      screen.getByRole("button", { name: "Compact agents" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("shows derived progress in the compact header, including zero and complete", () => {
    const { rerender } = render(<WorkflowTrackerRail collapsible collapsed />);
    expect(
      screen.getByRole("progressbar", { name: "Progress" }),
    ).toHaveAttribute("aria-valuenow", "33");
    expect(screen.getByText("33%")).toBeInTheDocument();
    rerender(<WorkflowTrackerRail collapsible collapsed data={gateData} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    rerender(
      <WorkflowTrackerRail
        collapsible
        collapsed
        data={{
          title: "Done",
          steps: [{ id: "done", label: "Done", status: "done" }],
        }}
        labels={{ progress: "Completion" }}
      />,
    );
    expect(
      screen.getByRole("progressbar", { name: "Completion" }),
    ).toHaveAttribute("aria-valuenow", "100");
  });

  const allDone: WorkflowData = {
    title: "Done",
    steps: [
      { id: "a", label: "Alpha", status: "done" },
      { id: "b", label: "Beta", status: "done" },
    ],
  };

  it("greens the collapsed % pill on a finished run, whatever the accent is", () => {
    render(
      <WorkflowTrackerRail collapsible collapsed data={allDone} accentColor="violet" />,
    );

    expect(screen.getByRole("progressbar", { name: "Progress" })).toHaveClass(
      "bg-emerald-100",
      "text-emerald-700",
      "dark:bg-emerald-900",
      "dark:text-emerald-200",
    );
  });

  it("keeps the collapsed pill on the accent at 100% with autoProgressTone off", () => {
    render(
      <WorkflowTrackerRail
        collapsible
        collapsed
        data={allDone}
        accentColor="violet"
        autoProgressTone={false}
      />,
    );

    const pill = screen.getByRole("progressbar", { name: "Progress" });
    expect(pill).toHaveClass("bg-violet-100");
    expect(pill.className).not.toContain("emerald");
  });

  it("washes a standalone row and tints its active title in the accent", () => {
    const { container } = render(
      <WorkflowTrackerRail data={gateData} onStepSelect={vi.fn()} />,
    );

    expect(rowOf(container, "Publish").className).toContain("hover:bg-blue-50");
    expect(titleOf(container, "Approval gate").className).toContain("text-blue-800");
  });

  it("paints the standalone rail's rows exactly as the composite does", () => {
    const rail = render(
      <WorkflowTrackerRail
        data={gateData}
        onStepSelect={vi.fn()}
        stepHoverColor="teal"
        stepActiveColor="violet"
      />,
    );
    const composite = render(
      <WorkflowTracker
        data={gateData}
        onStepSelect={vi.fn()}
        stepHoverColor="teal"
        stepActiveColor="violet"
      />,
    );

    // Same part, same props: the two must not drift apart in a card the page
    // assembles itself — neither the row's wash nor the title's tint.
    expect(rowOf(rail.container, "Publish").className).toBe(
      rowOf(composite.container, "Publish").className,
    );
    expect(titleOf(rail.container, "Approval gate").className).toBe(
      titleOf(composite.container, "Approval gate").className,
    );
    expect(rowOf(rail.container, "Publish").className).toContain("hover:bg-teal-50");
    expect(titleOf(rail.container, "Approval gate").className).toContain("text-violet-800");
  });

  it("stays on the accent when a finished run waived a step — 50% is not 100%", () => {
    render(
      <WorkflowTrackerRail
        collapsible
        collapsed
        data={{
          title: "One waived",
          steps: [
            { id: "a", label: "Alpha", status: "done" },
            { id: "b", label: "Beta", status: "skipped" },
          ],
        }}
      />,
    );

    const pill = screen.getByRole("progressbar", { name: "Progress" });
    expect(pill).toHaveAttribute("aria-valuenow", "50");
    expect(pill.className).not.toContain("emerald");
  });

  it("offers consumer popover content only on collapsed steps", () => {
    const renderStepPopover = vi.fn((step) => <div>Preview: {step.id}</div>);
    const select = vi.fn();
    render(
      <WorkflowTrackerRail
        data={gateData}
        collapsible
        defaultCollapsed
        renderStepPopover={renderStepPopover}
        onStepSelect={select}
      />,
    );
    const step = screen.getByRole("button", {
      name: "Approval gate — Attention",
    });
    fireEvent.mouseEnter(step);
    expect(screen.getByRole("dialog", { hidden: true })).toHaveTextContent(
      "Preview: gate",
    );
    fireEvent.click(step);
    expect(select).toHaveBeenCalledWith("gate");
    expect(step).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("dialog", { hidden: true })).toHaveClass(
      "popover-overlay--leave",
    );
    renderStepPopover.mockClear();
    fireEvent.click(
      screen.getByRole("button", { name: "Expand workflow rail" }),
    );
    expect(
      screen.queryByRole("dialog", { hidden: true }),
    ).not.toBeInTheDocument();
    expect(renderStepPopover).not.toHaveBeenCalled();
    fireEvent.mouseEnter(screen.getByRole("button", { name: "Approval gate" }));
    expect(
      screen.queryByRole("dialog", { hidden: true }),
    ).not.toBeInTheDocument();
  });

  it("uses a light hover-only tile around the compact status circle", () => {
    render(
      <WorkflowTrackerRail
        data={gateData}
        collapsible
        defaultCollapsed
        onStepSelect={vi.fn()}
      />,
    );
    const step = screen.getByRole("button", {
      name: "Approval gate — Attention",
    });
    expect(step).toHaveClass(
      "hover:bg-neutral-100",
      "dark:hover:bg-white/5",
      "rounded-xl",
    );
    expect(step).not.toHaveClass("bg-neutral-200", "dark:bg-neutral-700");
    expect(step.querySelector(".rounded-full.border-2")).not.toBeNull();
    expect(step.querySelector(".ring-offset-2")).toBeNull();
  });

  it.each(["left", "right"] as const)("rounds only the content-facing corners on the %s edge, expanded and collapsed", (side) => {
    const docked = side === "left" ? "borderTopLeftRadius" : "borderTopRightRadius";
    const facing = side === "left" ? "borderTopRightRadius" : "borderTopLeftRadius";
    const { container, rerender } = render(
      <WorkflowTrackerRail collapsible collapsed side={side} corner="rounded-lg" />,
    );
    const panel = container.querySelector("section")!;
    expect(panel.style[docked]).toBe("0px");
    expect(panel.style[facing]).toBe("");
    expect(panel).toHaveClass("rounded-3xl");
    // Like an overlay SidePanel: the docked edge stays square when expanded too.
    rerender(<WorkflowTrackerRail collapsible collapsed={false} side={side} corner="rounded-lg" />);
    expect(panel.style[docked]).toBe("0px");
    expect(panel.style[facing]).toBe("");
  });

  it("keeps every corner when not collapsible — it is not docked to an edge", () => {
    const { container } = render(<WorkflowTrackerRail side="left" corner="rounded-lg" />);
    expect(container.querySelector("section")!.style.borderTopLeftRadius).toBe("");
  });

  it("derives progress, tallies and the legend from data", () => {
    render(<WorkflowTrackerRail />);

    expect(screen.getByText("Progress")).toBeInTheDocument();
    expect(screen.getByText("33%")).toBeInTheDocument();
    expect(screen.getByText("Insurance certificates")).toBeInTheDocument();
    // Legend
    expect(screen.getByText("Not started")).toBeInTheDocument();
  });

  it("becomes interactive only through its own callbacks", () => {
    const onStepSelect = vi.fn();
    render(<WorkflowTrackerRail onStepSelect={onStepSelect} />);

    fireEvent.click(screen.getByRole("button", { name: /Legal review/ }));
    expect(onStepSelect).toHaveBeenCalledWith("legal_review");
    // No onStepAction supplied — the fixture's quick actions stay hidden.
    expect(screen.queryByText("Remind vendor")).not.toBeInTheDocument();
  });

  it("renders rail quick actions and forwards both ids", () => {
    const onStepAction = vi.fn();
    render(<WorkflowTrackerRail onStepAction={onStepAction} />);

    fireEvent.click(screen.getByRole("button", { name: "Nudge Legal" }));
    expect(onStepAction).toHaveBeenCalledWith("legal_review", "nudge");
  });

  it("swaps for the rail skeleton while loading", () => {
    const { container } = render(<WorkflowTrackerRail loading />);

    expect(container.textContent).not.toContain("Insurance certificates");
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
  });

  it("hides the legend on request", () => {
    render(<WorkflowTrackerRail showLegend={false} />);
    expect(screen.queryByText("Not started")).not.toBeInTheDocument();
  });

  it("opts in to collapse and toggles internal state without losing focus", () => {
    const onCollapsedChange = vi.fn();
    const { container } = render(
      <WorkflowTrackerRail collapsible onCollapsedChange={onCollapsedChange} />,
    );
    const toggle = screen.getByRole("button", {
      name: "Collapse workflow rail",
    });
    toggle.focus();
    fireEvent.click(toggle);
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(container.firstElementChild).toHaveStyle({ width: "56px" });
    expect(
      document.getElementById(toggle.getAttribute("aria-controls")!),
    ).toBeInTheDocument();
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByText("Progress")).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByText("Progress")).toBeInTheDocument();
  });

  it("leaves controlled state with the parent and restores the expanded width", () => {
    const onCollapsedChange = vi.fn();
    const props = {
      collapsible: true,
      onCollapsedChange,
      style: { width: 280 },
    };
    const { container, rerender } = render(
      <WorkflowTrackerRail {...props} collapsed />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Expand workflow rail" }),
    );
    expect(onCollapsedChange).toHaveBeenCalledWith(false);
    expect(
      screen.getByRole("button", { name: "Expand workflow rail" }),
    ).toHaveAttribute("aria-expanded", "false");
    rerender(<WorkflowTrackerRail {...props} collapsed={false} />);
    expect(container.firstElementChild).toHaveStyle({ width: "280px" });
  });

  it("ignores collapse state when collapsing is disabled", () => {
    render(<WorkflowTrackerRail collapsed defaultCollapsed />);
    expect(
      screen.queryByRole("button", { name: /workflow rail/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Progress")).toBeInTheDocument();
  });

  it("keeps compact steps accessible and selectable while hiding expanded actions", () => {
    const onStepSelect = vi.fn();
    render(
      <WorkflowTrackerRail
        data={gateData}
        collapsible
        defaultCollapsed
        onStepSelect={onStepSelect}
        onStepAction={vi.fn()}
      />,
    );
    const step = screen.getByRole("button", {
      name: "Approval gate — Attention",
    });
    expect(step.closest("li")).toHaveAttribute("aria-current", "step");
    fireEvent.click(step);
    expect(onStepSelect).toHaveBeenCalledWith("gate");
    expect(
      screen.queryByRole("button", { name: "Accept" }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Expand workflow rail" }),
    );
    expect(screen.getByRole("button", { name: "Accept" })).toBeInTheDocument();
  });

  it("handles loading and empty compact rails with custom toggle labels", () => {
    const { container, rerender } = render(
      <WorkflowTrackerRail
        collapsible
        defaultCollapsed
        loading
        loadingRows={3}
        expandLabel="Open pipeline"
      />,
    );
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByRole("button", { name: "Open pipeline" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Progress")).not.toBeInTheDocument();
    rerender(
      <WorkflowTrackerRail
        collapsible
        defaultCollapsed
        data={{ title: "Empty", steps: [] }}
      />,
    );
    expect(screen.getByText("No steps yet")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Expand workflow rail" }),
    );
    expect(
      screen.getByText("Steps appear here as soon as the workflow starts."),
    ).toBeInTheDocument();
  });

  it("fills the parent and confines scrolling to the timeline in both modes", () => {
    const { container } = render(
      <WorkflowTrackerRail collapsible fillHeight />,
    );
    expect(container.firstElementChild).toHaveClass("h-full", "min-h-0");
    const list = container.querySelector("ol")!;
    const area = list.closest('[data-slot="scrollarea"]')!;
    const viewport = area.querySelector('[data-slot="scrollarea-viewport"]')!;
    expect(area).toHaveClass("min-h-0", "flex-1");
    expect(viewport).toHaveClass("overflow-auto");
    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 300 },
    });
    fireEvent.scroll(viewport);
    const scrollbar = area.querySelector('[data-orientation="vertical"]')!;
    expect(scrollbar).toHaveAttribute("data-state", "hidden");
    fireEvent.pointerEnter(area);
    expect(scrollbar).toHaveAttribute("data-state", "visible");
    fireEvent.pointerLeave(area);
    expect(scrollbar).toHaveAttribute("data-state", "hidden");
    fireEvent.click(
      screen.getByRole("button", { name: "Collapse workflow rail" }),
    );
    expect(container.firstElementChild).toHaveClass("h-full");
    expect(screen.getByRole("list").closest('[data-slot="scrollarea"]')).toBe(
      area,
    );
  });
});

describe("WorkflowTrackerStepDetails — standalone", () => {
  it("resolves the active step with the composite's fallback rule", () => {
    render(
      <WorkflowTrackerStepDetails
        data={{ ...sampleWorkflow, activeStepId: "nope" }}
      />,
    );

    // Unknown id falls back to the first in-progress step.
    expect(screen.getByText("Step 8 of 12")).toBeInTheDocument();
    expect(
      screen.getByText("3 accepted · 1 skipped · 2 open"),
    ).toBeInTheDocument();
  });

  it("renders the sub-steps table statically until callbacks arrive", () => {
    render(<WorkflowTrackerStepDetails />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);

    const onSubStepSelect = vi.fn();
    render(<WorkflowTrackerStepDetails onSubStepSelect={onSubStepSelect} />);
    fireEvent.click(
      screen.getAllByRole("button", { name: /Subprocessor list/ })[0],
    );
    expect(onSubStepSelect).toHaveBeenCalledWith(
      "security_questionnaire",
      "subprocessor_list",
    );
  });

  it("renders quick actions and forwards both ids", () => {
    const onStepAction = vi.fn();
    render(
      <WorkflowTrackerStepDetails
        data={gateData}
        onStepAction={onStepAction}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onStepAction).toHaveBeenCalledWith("gate", "accept");
  });

  it("skeletons while loading", () => {
    const { container } = render(<WorkflowTrackerStepDetails loading />);
    expect(container.textContent).not.toContain("Security questionnaire");
  });
});

describe("WorkflowTrackerDetails — standalone", () => {
  it("renders the scrollable region for the active step's details", () => {
    render(<WorkflowTrackerDetails />);

    const region = screen.getByRole("region", { name: "Step details" });
    expect(region).toBeInTheDocument();
    expect(region).toHaveTextContent("Review activity");
  });

  it("renders nothing — not even the card — without details", () => {
    const { container } = render(
      <WorkflowTrackerDetails
        data={{
          title: "Quiet",
          activeStepId: "a",
          steps: [{ id: "a", label: "A", status: "done" }],
        }}
      />,
    );

    expect(container.querySelector('[data-slot="scrollarea"]')).toBeNull();
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("renders nothing while loading", () => {
    render(<WorkflowTrackerDetails loading />);
    expect(screen.queryByRole("region", { name: "Step details" })).toBeNull();
  });

  it("routes the copy override to the region label", () => {
    render(<WorkflowTrackerDetails labels={{ details: "Execution log" }} />);
    expect(
      screen.getByRole("region", { name: "Execution log" }),
    ).toBeInTheDocument();
  });
});

describe("WorkflowTrackerRollups — standalone", () => {
  it("renders both derived roll-up cards in the composite's grid", () => {
    const { container } = render(<WorkflowTrackerRollups />);
    expect(container.firstElementChild).toHaveClass("@xl:grid-cols-2");
    expect(screen.getByText("Needs attention")).toBeInTheDocument();
    expect(screen.getByText("Skipped steps")).toBeInTheDocument();
    // Derived lists: attention = insurance_certificates/legal_review,
    // skipped = duplicate_check/tax_documents — one row each.
    expect(screen.getByText("Insurance certificates")).toBeInTheDocument();
    expect(screen.getByText("Tax documents")).toBeInTheDocument();
  });

  it("renders nothing while loading or when no step qualifies", () => {
    const loading = render(<WorkflowTrackerRollups loading />);
    expect(loading.container.firstChild).toBeNull();

    const clean = render(
      <WorkflowTrackerRollups
        data={{
          title: "All clear",
          steps: [{ id: "a", label: "A", status: "done" }],
        }}
      />,
    );
    expect(clean.container.firstChild).toBeNull();
  });

  it("routes the copy overrides to the card titles", () => {
    render(
      <WorkflowTrackerRollups labels={{ needsAttention: "Blocked on you" }} />,
    );
    expect(screen.getByText("Blocked on you")).toBeInTheDocument();
    expect(screen.queryByText("Needs attention")).not.toBeInTheDocument();
  });
});

describe("WorkflowTrackerRail — collapse toggle matches SidePanel's", () => {
  it("uses the same ghost, neutral button and the same chevron as SidePanel", () => {
    const { container: rail } = render(<WorkflowTrackerRail collapsible variant="glass" cardTone="violet" />);
    const railBtn = screen.getByRole("button", { name: "Collapse workflow rail" });
    const { container: panel } = render(<SidePanel isOpen collapsible title="Inspector" />);
    const panelBtn = panel.querySelector('button[aria-label="Collapse panel"]') as HTMLElement;
    // Same button: identical classes whatever the rail's surface or tone.
    expect(railBtn.className).toBe(panelBtn.className);
    expect(railBtn.className).not.toContain("violet");
    // Same caret: the close-matched chevron glyph.
    const chevron = rail.querySelector("[data-collapse-chevron]") as SVGElement;
    expect(chevron).toBeTruthy();
    expect(chevron.querySelector("path")!.getAttribute("d")).toBe("M9.5 6.97 14.53 12 9.5 17.03");
  });

  it("points left to collapse (the rail folds toward its left edge) and right to expand", () => {
    const { container } = render(<WorkflowTrackerRail collapsible />);
    const chevron = () => container.querySelector("[data-collapse-chevron]") as SVGElement;
    expect(chevron().getAttribute("class")).toContain("rotate-180");
    fireEvent.click(screen.getByRole("button", { name: "Collapse workflow rail" }));
    expect(chevron().getAttribute("class")).not.toContain("rotate-180");
  });
});


describe("Workflow status pulse", () => {
  const palette = { accent: "blue", attention: "rose", blocked: "amber", failed: "red", muted: "neutral", translucent: false } as const;
  const RESTING = ["done", "in_progress", "blocked", "attention", "failed", "skipped", "not_started"] as const;
  const disc = (container: HTMLElement) =>
    container.querySelector("[data-workflow-status-node] > span") as HTMLElement;

  /**
   * The swell is inward — `.status-node-pulse` in styles.css, the dot-scale
   * twin of the pill's and the panel's attention pulse — because the surface
   * it lives on clips: a running SUB-STEPS row sits flush against a ScrollArea
   * viewport with `overflow-x: hidden`, and the halo this replaced was a
   * sibling disc scaled to 2× *behind* the node, so every live row arrived as
   * a half-moon. Nothing here may leave the node's box, which is why these
   * assert the absence of a ripple as hard as the presence of the glow.
   */
  it.each([true, false])("swells inward only for running steps with compact=%s", (compact) => {
    const { container, rerender } = render(<WorkflowStatusNode status="running" palette={palette} size={compact ? "sm" : "md"} />);
    expect(disc(container)).toHaveClass("status-node-pulse");
    expect(container.querySelector(".animate-ping")).toBeNull();
    for (const status of RESTING) {
      rerender(<WorkflowStatusNode status={status} palette={palette} size={compact ? "sm" : "md"} />);
      expect(disc(container)).not.toHaveClass("status-node-pulse");
      // No glow custom properties either: a resting node carries nothing for
      // the stylesheet to animate.
      expect(disc(container).getAttribute("style") ?? "").not.toContain("--status-node-glow");
      expect(container.querySelector(".animate-ping")).toBeNull();
    }
  });

  it("hands the stylesheet the status hue and the swell its own size needs", () => {
    const styleOf = (size: "sm" | "md" | "lg") => {
      const { container } = render(<WorkflowStatusNode status="running" palette={palette} size={size} />);
      return disc(container).getAttribute("style") ?? "";
    };
    const sm = styleOf("sm");
    // The hue travels as custom properties — the pill/panel contract — so the
    // rule stays colour-agnostic and no per-tone class shape needs safelisting.
    // One hue, two rungs, chosen against the border the disc actually wears
    // (`border-{c}-500` in both themes): one step *darker* than the rim for the
    // light theme, where a lighter band vanishes into the white core, and one
    // step *lighter* for the dark theme, where a 500 band flattens into the
    // near-black fill. That offset off the rim is what reads as movement; the
    // stylesheet picks the rung per theme, so this only names the pair.
    expect(sm).toContain("--status-node-glow: var(--color-blue-600)");
    expect(sm).toContain("--status-node-glow-dark: var(--color-blue-400)");
    // Geometry per size, with `spread + blur` short of the disc's radius: the
    // band has to die out before the centre, because a swell that reaches it
    // turns the hollow running node into a filled disc at the peak of every
    // cycle — and blur is what does the reaching, so shrinking it instead trades
    // the flood for a hard-rimmed border.
    expect(sm).toContain("--status-node-blur: 4px");
    expect(sm).toContain("--status-node-spread: 1px");
    expect(styleOf("md")).toContain("--status-node-blur: 6px");
    expect(styleOf("md")).toContain("--status-node-spread: 1.5px");
    // A swell sized for the rail would swamp a 16px sub-step dot, and one
    // sized for the dot would be lost on the rail.
    expect(sm).not.toEqual(styleOf("lg"));
    expect(styleOf("lg")).toContain("--status-node-blur: 11px");
  });
});

describe("customStatuses — extending the eight built-ins", () => {
  const palette = { accent: "blue", attention: "rose", blocked: "amber", failed: "red", muted: "neutral", translucent: false } as const;
  const customStatuses = {
    security: { label: "Security", icon: <svg data-testid="security-icon" />, color: "violet" as const },
  };

  it("draws the registered icon and color instead of falling back to not_started", () => {
    const { container } = render(
      <WorkflowStatusNode status="security" palette={palette} customStatuses={customStatuses} />,
    );
    expect(screen.getByTestId("security-icon")).toBeTruthy();
    expect(container.querySelector("[data-workflow-status-node] > span")).toHaveClass("bg-white", "border-violet-500");
  });

  it("degrades an unregistered status to not_started, same as before customStatuses existed", () => {
    const { container } = render(
      <WorkflowStatusNode status="security" palette={palette} />,
    );
    expect(screen.queryByTestId("security-icon")).toBeNull();
    expect(container.querySelector("[data-workflow-status-node] > span")).toHaveClass("border-neutral-300");
  });

  it("shows a custom status in the rail, its legend, and its own accessible label", () => {
    const data: WorkflowData = {
      title: "Release",
      activeStepId: "scan",
      steps: [{ id: "scan", label: "Security scan", status: "security" }],
    };
    render(<WorkflowTrackerRail data={data} customStatuses={customStatuses} />);
    // The step row itself, and again in the legend appended after the built-in eight.
    expect(screen.getByText("Security scan")).toBeTruthy();
    expect(screen.getAllByTestId("security-icon")).toHaveLength(2);
    expect(screen.getByText("Security")).toBeTruthy();
  });

  it("counts a custom status toward the flagged tally and the needs-attention roll-up", () => {
    const data: WorkflowData = {
      title: "Release",
      steps: [
        { id: "done", label: "Done", status: "done" },
        { id: "scan", label: "Security scan", status: "security" },
      ],
    };
    expect(computeTallies(data.steps, customStatuses)).toEqual({ done: 1, skipped: 0, flagged: 1, remaining: 0 });
    expect(getAttentionSteps(data.steps, customStatuses).map((s) => s.id)).toEqual(["scan"]);
  });
});

describe("WorkflowTrackerRail — flush", () => {
  it("squares the docked-edge corners unless flush is off", () => {
    const { container, rerender } = render(<WorkflowTrackerRail collapsible />);
    const card = () => container.querySelector("[data-collapsed]") as HTMLElement;
    expect(card().style.borderTopLeftRadius).toBe("0px");
    rerender(<WorkflowTrackerRail collapsible defaultCollapsed flush={false} />);
    expect(card().style.borderTopLeftRadius).toBe("");
  });
});

describe("WorkflowTrackerRail — motion", () => {
  it("collapses on SidePanel's curve, one swept property, inset riding inside", () => {
    const { container } = render(<WorkflowTrackerRail collapsible />);
    const rail = container.querySelector("[data-collapsed]") as HTMLElement;
    const panel = render(<SidePanel isOpen title="P" />).container.querySelector("[data-sp-shell]") as HTMLElement;
    // One property sweeps the animating shell: `padding` used to ride the
    // same transition on the shell — two layout properties where one carries
    // the motion. The inset still rides the same curve, on its own element
    // inside the shell's layout containment.
    expect(rail.style.transition).toContain(PANEL_SLIDE_EASING);
    expect(rail.style.transition).toContain(`width ${PANEL_SLIDE_DURATION_MS}ms`);
    expect(rail.style.transition).not.toContain("padding");
    const inset = rail.querySelector("[data-rail-inset]") as HTMLElement;
    expect(inset).not.toBeNull();
    expect(inset.style.transition).toBe(
      `padding ${PANEL_SLIDE_DURATION_MS}ms ${PANEL_SLIDE_EASING}`,
    );
    expect(panel.style.transition).toBe(`width ${PANEL_SLIDE_DURATION_MS}ms ${PANEL_SLIDE_EASING}`);
    expect(rail.className).not.toContain("duration-200");
  });

  it("bounds the sweep: containment on the shell, no paint", () => {
    const { container } = render(<WorkflowTrackerRail collapsible />);
    const rail = container.querySelector("[data-collapsed]") as HTMLElement;
    expect(rail.style.contain).toContain("layout");
    expect(rail.style.contain).toContain("style");
    expect(rail.style.contain).not.toContain("paint");
  });

  it("motion=\"slide\" snaps the flow size and sweeps the timeline with composited properties", () => {
    const { container } = render(<WorkflowTrackerRail collapsible motion="slide" />);
    const rail = container.querySelector("[data-collapsed]") as HTMLElement;
    expect(rail.style.transition).not.toContain("width");
    const inset = rail.querySelector("[data-rail-inset]") as HTMLElement;
    expect(inset.style.transition).not.toContain("padding");
    // Collapse: the width changes once; the content counter-animates
    // transform + opacity — never width, never scaleX (glyph distortion).
    fireEvent.click(screen.getByRole("button", { name: "Collapse workflow rail" }));
    expect(rail.style.width).toBe(`${COLLAPSED_RAIL_WIDTH}px`);
    expect(inset.style.animation).toContain("kit-sp-sweep-x-out");
    expect(inset.style.animation).not.toContain("scaleX");
    expect(inset.style.getPropertyValue("--sp-sweep-x")).toBe("-304px");
    fireEvent.click(screen.getByRole("button", { name: "Expand workflow rail" }));
    expect(rail.style.width).toBe("360px");
    expect(inset.style.animation).toContain("kit-sp-sweep-x-in");
  });

  it("prefers-reduced-motion: no duration anywhere, instant collapse", () => {
    const matchMedia = vi
      .spyOn(window, "matchMedia")
      .mockImplementation((query: string) =>
        ({
          matches: query.includes("reduce"),
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
      );
    try {
      const { container } = render(<WorkflowTrackerRail collapsible />);
      const rail = container.querySelector("[data-collapsed]") as HTMLElement;
      expect(rail.style.transition).not.toContain(`${PANEL_SLIDE_DURATION_MS}ms`);
      expect(rail.style.transition).toBe("");
      const inset = rail.querySelector("[data-rail-inset]") as HTMLElement;
      expect(inset.style.transition).not.toContain(`${PANEL_SLIDE_DURATION_MS}ms`);
      fireEvent.click(screen.getByRole("button", { name: "Collapse workflow rail" }));
      expect(rail.style.width).toBe(`${COLLAPSED_RAIL_WIDTH}px`);
    } finally {
      matchMedia.mockRestore();
    }
  });
});

describe("WorkflowTrackerRail — capped sub-steps", () => {
  it("shows every sub-step and no tail when uncapped", () => {
    render(<WorkflowTrackerRail data={longRunData} />);
    expect(screen.getByText("Sub-step 1")).toBeInTheDocument();
    expect(screen.getByText("Sub-step 7")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Show \d+ more/ }),
    ).toBeNull();
  });

  it("reverse (default) opens on the newest tail and Show more pages the past", () => {
    render(
      <WorkflowTrackerRail
        data={longRunData}
        maxVisibleSubSteps={3}
        subStepLoadMode="button"
      />,
    );
    // The last page is the newest tail: rows 5–7, not 1–3.
    expect(screen.getByText("Sub-step 7")).toBeInTheDocument();
    expect(screen.queryByText("Sub-step 4")).toBeNull();
    // Each click reveals one more page — the label counts it.
    fireEvent.click(screen.getByRole("button", { name: "Show 3 more" }));
    expect(screen.getByText("Sub-step 2")).toBeInTheDocument();
    expect(screen.queryByText("Sub-step 1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show 1 more" }));
    expect(screen.getByText("Sub-step 1")).toBeInTheDocument();
    // Fully expanded: fold back to the newest tail.
    fireEvent.click(screen.getByRole("button", { name: "Show less" }));
    expect(screen.queryByText("Sub-step 4")).toBeNull();
    expect(screen.getByText("Sub-step 7")).toBeInTheDocument();
  });

  it("forward order opens on the oldest head and the tail reveals the future", () => {
    render(
      <WorkflowTrackerRail
        data={longRunData}
        maxVisibleSubSteps={3}
        subStepLoadMode="button"
        subStepOrder="forward"
      />,
    );
    expect(screen.getByText("Sub-step 3")).toBeInTheDocument();
    expect(screen.queryByText("Sub-step 4")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show 3 more" }));
    expect(screen.getByText("Sub-step 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show 1 more" }));
    expect(screen.getByText("Sub-step 7")).toBeInTheDocument();
  });

  it("scroll mode reveals an older page when the top sentinel intersects", async () => {
    render(<WorkflowTrackerRail data={longRunData} maxVisibleSubSteps={3} />);
    expect(screen.getByText("Sub-step 7")).toBeInTheDocument();
    expect(screen.queryByText("Sub-step 4")).toBeNull();
    const observer = observers[observers.length - 1];
    expect(observer).toBeDefined();
    act(() => observer.trigger(true));
    await waitFor(() =>
      expect(screen.getByText("Sub-step 2")).toBeInTheDocument(),
    );
    // One page per intersection — the rest waits for the next trigger.
    expect(screen.queryByText("Sub-step 1")).toBeNull();
  });

  it("scroll mode never offers Show less — the scroll does the folding", async () => {
    render(<WorkflowTrackerRail data={longRunData} maxVisibleSubSteps={5} />);
    act(() => observers[observers.length - 1].trigger(true));
    await waitFor(() =>
      expect(screen.getByText("Sub-step 2")).toBeInTheDocument(),
    );
    // Fully revealed, still no fold button: reading back happens by scrolling.
    expect(screen.queryByRole("button", { name: "Show less" })).toBeNull();
  });

  it("scroll mode falls back to the paged button when no IntersectionObserver exists", () => {
    // The honest degrade: with no scroller to watch, the explicit tail shows.
    vi.unstubAllGlobals();
    render(<WorkflowTrackerRail data={longRunData} maxVisibleSubSteps={3} />);
    fireEvent.click(screen.getByRole("button", { name: "Show 3 more" }));
    expect(screen.getByText("Sub-step 4")).toBeInTheDocument();
    expect(screen.queryByText("Sub-step 1")).toBeNull();
  });

  it("keeps sub-step rows clickable through the slice", () => {
    const onSubStepSelect = vi.fn();
    render(
      <WorkflowTrackerRail
        data={longRunData}
        maxVisibleSubSteps={3}
        subStepLoadMode="button"
        onSubStepSelect={onSubStepSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sub-step 6" }));
    expect(onSubStepSelect).toHaveBeenCalledWith("build", "s6");
  });

  it("the cap applies to the rail only — the detail panel keeps the full table", () => {
    render(
      <WorkflowTracker
        data={longRunData}
        maxVisibleSubSteps={3}
        subStepLoadMode="button"
      />,
    );
    // The rail's nested box is capped and offers the paged tail…
    expect(screen.getByRole("button", { name: "Show 3 more" })).toBeInTheDocument();
    // …while the step card's sub-step table renders every row regardless:
    // rows 1–4 exist exactly once each (in the detail panel, not the rail).
    for (let i = 1; i <= 4; i += 1) {
      expect(screen.getAllByText(`Sub-step ${i}`)).toHaveLength(1);
    }
  });
});

describe("WorkflowTrackerRail — sub-step cap changes live", () => {
  it("re-caps when maxVisibleSubSteps changes on the same step", () => {
    const { rerender } = render(<WorkflowTrackerRail data={longRunData} />);
    expect(screen.getByText("Sub-step 1")).toBeInTheDocument();
    rerender(
      <WorkflowTrackerRail
        data={longRunData}
        maxVisibleSubSteps={2}
        subStepLoadMode="button"
      />,
    );
    expect(screen.getByText("Sub-step 7")).toBeInTheDocument();
    expect(screen.queryByText("Sub-step 5")).toBeNull();
    rerender(
      <WorkflowTrackerRail
        data={longRunData}
        maxVisibleSubSteps={5}
        subStepLoadMode="button"
      />,
    );
    expect(screen.getByText("Sub-step 3")).toBeInTheDocument();
    expect(screen.queryByText("Sub-step 2")).toBeNull();
    // Dropping the cap shows everything again.
    rerender(<WorkflowTrackerRail data={longRunData} subStepLoadMode="button" />);
    expect(screen.getByText("Sub-step 1")).toBeInTheDocument();
  });
});

/** A run six steps deep with the live one fifth of the way down: the rail's
 *  own viewport is the scroller, and at rest the running row starts under its
 *  fold — the situation the follower exists for. */
const deepRunData: WorkflowData = {
  title: "Deep run",
  activeStepId: "attest",
  steps: [
    { id: "intake", label: "Intake", status: "done" },
    { id: "scan", label: "Scan", status: "done" },
    { id: "review", label: "Review", status: "done" },
    { id: "sign", label: "Sign", status: "done" },
    {
      id: "attest",
      label: "Attest",
      status: "running",
      subSteps: [
        { id: "a1", label: "Draft attestation", status: "done" },
        { id: "a2", label: "Legal countersign", status: "in_progress" },
        { id: "a3", label: "Publish receipt", status: "running" },
        { id: "a4", label: "Notify the requester", status: "done" },
        { id: "a5", label: "Close the hold", status: "done" },
      ],
    },
    { id: "archive", label: "Archive", status: "not_started" },
  ],
};

// The same run one row on: the row the run is on changes identity, which is one
// of the two things the box's follower keys on.
const movedRunData: WorkflowData = {
  ...deepRunData,
  steps: deepRunData.steps.map((step) =>
    step.id === "attest"
      ? {
          ...step,
          subSteps: step.subSteps!.map((sub) =>
            sub.id === "a3"
              ? { ...sub, status: "done" as const }
              : sub.id === "a4"
                ? { ...sub, status: "running" as const }
                : sub,
          ),
        }
      : step,
  ),
};

interface RailLayout {
  viewportTop: number;
  viewportBottom: number;
  clientHeight: number;
  scrollHeight: number;
  rowTop: number;
  rowBottom: number;
  liveTop: number;
  liveBottom: number;
  /** What the nested box measures for itself before its cap is applied. */
  offsetHeight: number;
}

const RAIL_VIEWPORT = "[data-slot='scrollarea-viewport']";

const DEFAULT_RAIL_LAYOUT: RailLayout = {
  viewportTop: 0,
  viewportBottom: 200,
  clientHeight: 200,
  scrollHeight: 900,
  // Below the fold by exactly 100px: enough to be a scroll, small enough that
  // any other arithmetic the routine did would land on a different number.
  rowTop: 260,
  rowBottom: 300,
  liveTop: 260,
  liveBottom: 300,
  offsetHeight: 120,
};

let restoreRailLayout: (() => void) | null = null;

/**
 * jsdom lays nothing out: every rect is 0×0 and no region reports any overflow,
 * so the routine is right to refuse to move. What a browser reports is a 200px
 * rail viewport with the running row hanging 100px below its fold — that is the
 * geometry handed over here, on the prototypes, and read back off `scrollTop`:
 * the one consequence that matters. `set` retunes mid-test, which is how the
 * "the run moved on" case is written without mounting twice.
 */
const stubRailLayout = (overrides: Partial<RailLayout> = {}) => {
  let layout: RailLayout = { ...DEFAULT_RAIL_LAYOUT, ...overrides };
  const readRect = Element.prototype.getBoundingClientRect;
  const clientHeight = Object.getOwnPropertyDescriptor(
    Element.prototype,
    "clientHeight",
  )!;
  const scrollHeight = Object.getOwnPropertyDescriptor(
    Element.prototype,
    "scrollHeight",
  )!;
  // Patched on whichever prototype owns it, or an `Element.prototype` stub
  // would simply be shadowed by the one HTMLElement carries.
  const offsetHeightOn = Object.prototype.hasOwnProperty.call(
    HTMLElement.prototype,
    "offsetHeight",
  )
    ? HTMLElement.prototype
    : Element.prototype;
  const offsetHeight = Object.getOwnPropertyDescriptor(
    offsetHeightOn,
    "offsetHeight",
  )!;
  const isViewport = (el: Element) => el.getAttribute("data-slot") === "scrollarea-viewport";

  Element.prototype.getBoundingClientRect = function () {
    const box = { left: 0, right: 320, width: 320, x: 0, y: 0, toJSON: () => ({}) };
    if (isViewport(this)) {
      return {
        ...box,
        top: layout.viewportTop,
        bottom: layout.viewportBottom,
        height: layout.viewportBottom - layout.viewportTop,
      } as DOMRect;
    }
    if (this.matches('li[aria-current="step"]')) {
      // Scrolling a region moves its content up, and a hand-written rect has to
      // say so: without this the row would sit 100px out of view forever and no
      // second pass could ever be the no-op it must be.
      const shift =
        (this.closest(RAIL_VIEWPORT) as HTMLElement | null)?.scrollTop ?? 0;
      return {
        ...box,
        top: layout.rowTop - shift,
        bottom: layout.rowBottom - shift,
        height: layout.rowBottom - layout.rowTop,
      } as DOMRect;
    }
    if (this.matches("[data-workflow-substep-live]")) {
      const shift =
        (this.closest(RAIL_VIEWPORT) as HTMLElement | null)?.scrollTop ?? 0;
      return {
        ...box,
        top: layout.liveTop - shift,
        bottom: layout.liveBottom - shift,
        height: layout.liveBottom - layout.liveTop,
      } as DOMRect;
    }
    return readRect.call(this);
  };
  Object.defineProperty(Element.prototype, "clientHeight", {
    configurable: true,
    get(this: Element) {
      return isViewport(this)
        ? layout.clientHeight
        : (clientHeight.get as (this: Element) => number).call(this);
    },
  });
  Object.defineProperty(Element.prototype, "scrollHeight", {
    configurable: true,
    get(this: Element) {
      return isViewport(this)
        ? layout.scrollHeight
        : (scrollHeight.get as (this: Element) => number).call(this);
    },
  });
  Object.defineProperty(offsetHeightOn, "offsetHeight", {
    configurable: true,
    get(this: Element) {
      return layout.offsetHeight;
    },
  });

  restoreRailLayout = () => {
    Element.prototype.getBoundingClientRect = readRect;
    Object.defineProperty(Element.prototype, "clientHeight", clientHeight);
    Object.defineProperty(Element.prototype, "scrollHeight", scrollHeight);
    Object.defineProperty(offsetHeightOn, "offsetHeight", offsetHeight);
    restoreRailLayout = null;
  };
  return {
    set: (next: Partial<RailLayout>) => {
      layout = { ...layout, ...next };
    },
  };
};

/** The viewport that scrolls the steps: the one the active row lives in. */
const stepsViewport = (scope: ParentNode) =>
  Array.from(scope.querySelectorAll<HTMLElement>(RAIL_VIEWPORT)).find((vp) =>
    vp.querySelector('li[aria-current="step"]'),
  )!;

/** The nested sub-step box: the viewport the active row itself contains. The
 *  steps viewport holds the same rows by containment, so "the viewport with a
 *  live row somewhere under it" answers with the wrong one. */
const nestedBox = (scope: ParentNode) =>
  scope.querySelector<HTMLElement>(`li[aria-current="step"] ${RAIL_VIEWPORT}`)!;

describe("WorkflowTrackerRail — following the run", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    restoreRailLayout?.();
    restoreRailLayout = null;
  });

  it("opens on the active step instead of under the fold", () => {
    stubRailLayout();
    const { container } = render(<WorkflowTrackerRail data={deepRunData} />);
    // The tail's 100px past the bottom edge, and nothing more.
    expect(stepsViewport(container).scrollTop).toBe(100);
  });

  it("leaves the rail where it is when the active step is already visible", () => {
    stubRailLayout({ rowTop: 20, rowBottom: 60 });
    const { container } = render(<WorkflowTrackerRail data={deepRunData} />);
    expect(stepsViewport(container).scrollTop).toBe(0);
  });

  it("follows the run when the active step moves on", () => {
    const layout = stubRailLayout({ rowTop: 20, rowBottom: 60 });
    const { container, rerender } = render(<WorkflowTrackerRail data={deepRunData} />);
    expect(stepsViewport(container).scrollTop).toBe(0);

    // The run advances and the row the reader needs is now below the fold.
    layout.set({ rowTop: 300, rowBottom: 340 });
    rerender(
      <WorkflowTrackerRail data={{ ...deepRunData, activeStepId: "archive" }} />,
    );
    expect(stepsViewport(container).scrollTop).toBe(140);
  });

  it("never reaches for the native escape hatch", () => {
    // `scrollIntoView` and `window.scrollTo` would move the host's page, which
    // is the one thing this feature may not do.
    // jsdom does not define `scrollIntoView` at all, so it is installed rather
    // than spied on — and taken back down either way.
    const had = "scrollIntoView" in Element.prototype;
    const intoView = vi.fn();
    (Element.prototype as unknown as { scrollIntoView: unknown }).scrollIntoView =
      intoView;
    const windowScroll = vi
      .spyOn(window, "scrollTo")
      .mockImplementation(() => {});
    stubRailLayout();
    try {
      const { container } = render(<WorkflowTrackerRail data={deepRunData} />);
      expect(stepsViewport(container).scrollTop).toBe(100);
      expect(intoView).not.toHaveBeenCalled();
      expect(windowScroll).not.toHaveBeenCalled();
    } finally {
      if (!had) {
        delete (Element.prototype as unknown as { scrollIntoView?: unknown })
          .scrollIntoView;
      }
    }
  });

  it("opens on the running sub-step too, once the capped box can scroll", () => {
    // Four of five rows show, so the box is a capped scroll region — and one
    // that only learns its own height a commit after it mounts. The step row is
    // already visible, so anything that moves here is the nested pass.
    stubRailLayout({ rowTop: 20, rowBottom: 60 });
    const { container } = render(
      <WorkflowTrackerRail
        data={deepRunData}
        maxVisibleSubSteps={4}
        subStepOrder="forward"
      />,
    );
    // The step row was already visible: nothing above the box moved.
    expect(stepsViewport(container).scrollTop).toBe(0);
    // The running row is the target, not the merely in-progress one nearer the
    // top: 300 (its stubbed bottom) − 200 (the box's bottom edge).
    const box = nestedBox(container);
    expect(
      box.querySelector('[data-workflow-substep-live="running"]'),
    ).toBeTruthy();
    expect(box.scrollTop).toBe(100);
  });

  it.each(["forward", "reverse"] as const)("reveals a running sub-step outside the first %s page", (order) => {
    stubRailLayout({ rowTop: 20, rowBottom: 60 });
    const { container } = render(
      <WorkflowTrackerRail data={deepRunData} maxVisibleSubSteps={1} subStepOrder={order} />,
    );
    const box = nestedBox(container);
    expect(box.querySelector('[data-workflow-substep-live="running"]')).toBeTruthy();
    expect(box.scrollTop).not.toBe(0);
  });

  it("keeps the initial page when following is disabled", () => {
    stubRailLayout({ rowTop: 20, rowBottom: 60 });
    const { container } = render(
      <WorkflowTrackerRail data={deepRunData} maxVisibleSubSteps={1} followActiveStep={false} />,
    );
    expect(nestedBox(container).querySelector('[data-workflow-substep-live="running"]')).toBeNull();
  });

  it("stands down when the host asks it not to follow", () => {
    stubRailLayout();
    const { container } = render(
      <WorkflowTrackerRail data={deepRunData} followActiveStep={false} />,
    );
    expect(stepsViewport(container).scrollTop).toBe(0);
  });

  it("hands the box over as soon as the reader reaches for it", () => {
    stubRailLayout({ rowTop: 20, rowBottom: 60 });
    const { container, rerender } = render(
      <WorkflowTrackerRail
        data={deepRunData}
        maxVisibleSubSteps={4}
        subStepOrder="forward"
      />,
    );
    const box = nestedBox(container);
    expect(box.scrollTop).toBe(100);

    // The reader takes the wheel: a wheel, a drag, a touch or an arrow key —
    // intent, not the `scroll` event, because the cap, the tail pin and the
    // follower move the box themselves and would each read as a handoff.
    fireEvent(box, new Event("wheel"));
    box.scrollTop = 20;

    // The run moves to the next row, which is precisely when the follower would
    // have dragged them back down. It leaves them where they are.
    rerender(
      <WorkflowTrackerRail
        data={movedRunData}
        maxVisibleSubSteps={4}
        subStepOrder="forward"
      />,
    );
    expect(box.scrollTop).toBe(20);
  });

  it("answers scrollToActive() on the rail ref whatever the follower says", () => {
    stubRailLayout();
    const handle = createRef<WorkflowActiveScrollHandle>();
    const { container } = render(
      <WorkflowTrackerRail
        ref={handle}
        data={deepRunData}
        followActiveStep={false}
      />,
    );
    expect(stepsViewport(container).scrollTop).toBe(0);

    act(() => handle.current!.scrollToActive());
    expect(stepsViewport(container).scrollTop).toBe(100);
    // Idempotent: the same call again has nothing left to do.
    act(() => handle.current!.scrollToActive());
    expect(stepsViewport(container).scrollTop).toBe(100);
  });

  it("marks the live sub-step rows so the scroller can find them", () => {
    render(<WorkflowTrackerRail data={deepRunData} />);
    expect(
      document.querySelectorAll("[data-workflow-substep-live]"),
    ).toHaveLength(2);
    expect(
      screen.getByText("Legal countersign").closest("li"),
    ).toHaveAttribute("data-workflow-substep-live", "in_progress");
    expect(
      screen.getByText("Publish receipt").closest("li"),
    ).toHaveAttribute("data-workflow-substep-live", "running");
    expect(
      screen.getByText("Draft attestation").closest("li"),
    ).not.toHaveAttribute("data-workflow-substep-live");
  });

  it("the composite follows the run as well", () => {
    stubRailLayout();
    const { container } = render(<WorkflowTracker data={deepRunData} />);
    expect(stepsViewport(container).scrollTop).toBe(100);
  });

  it("the composite carries the same call, and survives a smooth ask without a scrollTo", () => {
    // jsdom's elements have no `scrollTo`; the routine must fall back to the
    // instant path rather than throw in a host whose environment is thin.
    stubRailLayout();
    const handle = createRef<WorkflowActiveScrollHandle>();
    const { container } = render(
      <WorkflowTracker ref={handle} data={deepRunData} followActiveStep={false} />,
    );
    expect(stepsViewport(container).scrollTop).toBe(0);

    act(() => handle.current!.scrollToActive({ behavior: "smooth" }));
    expect(stepsViewport(container).scrollTop).toBe(100);
  });
});

/* ------------------------------------------------------------------ *
 * Row text — where the badge sits, and how much room the words get
 * ------------------------------------------------------------------ */

const ROW_LABEL = "Provision the ephemeral environment";
const ROW_META = "Ephemeral runner · eu-west-1";
const ROW_BADGE = "2 retries";
const SUB_LABEL = "Attach the volume";
const SUB_NOTE = "nvme0n1 mounted at /var/lib/postgres";
const SUB_BADGE = "cached";

const rowTextData: WorkflowData = {
  title: "Row text",
  eyebrow: "CI",
  live: true,
  activeStepId: "provision",
  steps: [
    {
      id: "provision",
      label: ROW_LABEL,
      status: "running",
      badge: ROW_BADGE,
      meta: ROW_META,
      subSteps: [
        {
          id: "attach",
          label: SUB_LABEL,
          status: "done",
          note: SUB_NOTE,
          badge: SUB_BADGE,
          duration: "3s",
        },
      ],
    },
    { id: "suite", label: "Run the suite", status: "not_started" },
  ],
};

/** A pill root — `max-w-full` is `Pill`'s own and nothing else in a row wears it. */
const pillIn = (scope: HTMLElement, text: string): HTMLElement => {
  const pill = Array.from(
    scope.querySelectorAll<HTMLElement>('[class*="max-w-full"]'),
  ).find((node) => (node.textContent ?? "").trim() === text);
  if (!pill) throw new Error(`no pill for ${text}`);
  return pill;
};

/** The text block of a sub-step row — the flex child between the node and the duration. */
const subRowOf = (container: HTMLElement, label: string): HTMLElement => {
  const row = Array.from(
    container.querySelectorAll<HTMLElement>("li [class*='items-center']"),
  ).find((node) => (node.textContent ?? "").includes(label));
  if (!row) throw new Error(`no sub-step row for ${label}`);
  return row;
};

describe("Workflow row text — statusPillPlacement", () => {
  it("gives the badge its own line, between the title and the meta", () => {
    const { container } = render(<WorkflowTrackerRail data={rowTextData} />);
    const title = titleOf(container, ROW_LABEL);
    const block = title.parentElement as HTMLElement;
    const badge = pillIn(block, ROW_BADGE);

    expect(block.className).toContain("flex-col");
    expect(block.className).toContain("gap-1");
    // One fact per line, in reading order: words, then what the run says about
    // them, then the note. The badge no longer shares the title's line.
    expect(Array.from(block.children)).toEqual([title, badge, block.lastElementChild]);
    expect(block.lastElementChild?.tagName).toBe("P");
    expect(block.lastElementChild?.textContent).toBe(ROW_META);
  });

  it("returns the badge to the title's line under side", () => {
    const { container } = render(
      <WorkflowTrackerRail data={rowTextData} statusPillPlacement="side" />,
    );
    const title = titleOf(container, ROW_LABEL);
    const row = rowOf(container, ROW_LABEL);
    const badge = pillIn(row, ROW_BADGE);
    const line = title.parentElement as HTMLElement;

    expect(line).toBe(badge.parentElement);
    expect(line.className).toContain("flex-wrap");
    expect(line.className).toContain("gap-2");
    // Meta stays under the line, not inside it — the pair's rhythm is the
    // part's, so both row surfaces keep the spacing they had.
    const meta = row.querySelector("p") as HTMLElement;
    expect(meta.textContent).toBe(ROW_META);
    expect(meta.parentElement?.className).toContain("mt-1");
  });
});

describe("Workflow row text — rowTextFitting", () => {
  it("holds one line per fact under clamp", () => {
    const { container } = render(
      <WorkflowTrackerRail data={rowTextData} rowTextFitting="clamp" />,
    );
    const title = titleOf(container, ROW_LABEL);
    const row = rowOf(container, ROW_LABEL);
    const badge = pillIn(row, ROW_BADGE);
    const meta = row.querySelector("p") as HTMLElement;

    expect(title.className).toContain("truncate");
    expect(meta.className).toContain("truncate");
    // The badge is subordinate to the words it labels: capped, ellipsizing
    // inside, and never the reason the line grew.
    expect(badge.style.maxWidth).toBe("10rem");
    expect(badge.querySelector("span")?.className).toContain("truncate");
  });

  it("clamps the badge on the title's line too", () => {
    const { container } = render(
      <WorkflowTrackerRail
        data={rowTextData}
        statusPillPlacement="side"
        rowTextFitting="clamp"
      />,
    );
    const title = titleOf(container, ROW_LABEL);
    const line = title.parentElement as HTMLElement;

    // Two axes, four answers: `side` kept the badge's place, `clamp` took the
    // wrap out of the line it shares with the title.
    expect(line.className).toContain("flex");
    expect(line.className).not.toContain("flex-wrap");
    expect(title.className).toContain("truncate");
    expect(pillIn(line, ROW_BADGE).style.maxWidth).toBe("10rem");
  });

  it("leaves the words free to grow the row under wrap", () => {
    const { container } = render(
      <WorkflowTrackerRail data={rowTextData} rowTextFitting="wrap" />,
    );
    const title = titleOf(container, ROW_LABEL);
    const row = rowOf(container, ROW_LABEL);

    expect(title.className).not.toContain("truncate");
    expect((row.querySelector("p") as HTMLElement).className).not.toContain("truncate");
    expect(pillIn(row, ROW_BADGE).style.maxWidth).toBe("");
  });

  it("reserves no line the data has no answer for", () => {
    const data: WorkflowData = {
      title: "Sparse",
      activeStepId: "only",
      steps: [{ id: "only", label: "Only a title", status: "running" }],
    };
    const { container } = render(<WorkflowTrackerRail data={data} />);
    const title = titleOf(container, "Only a title");

    expect(title.parentElement?.children).toHaveLength(1);
  });

  it("trains a 120-character word on the card's width, not its own", () => {
    const word = "unbreakable".repeat(12);
    const data: WorkflowData = {
      title: "Long word",
      activeStepId: "long",
      steps: [{ id: "long", label: word, status: "running", badge: ROW_BADGE }],
    };
    const { container } = render(
      <WorkflowTrackerRail data={data} rowTextFitting="clamp" />,
    );
    const title = titleOf(container, word);

    // truncate alone cannot win: a flex item's min-width is `auto`, so the word
    // would push the row out of the card. `table-fixed w-full` is the other
    // half — the content table sizes to the viewport, never the widest row.
    expect(title.className).toContain("min-w-0");
    expect(title.className).toContain("truncate");
    const list = container.querySelector('[class*="table-fixed"]') as HTMLElement;
    expect(list.className).toContain("table-fixed");
    expect(list.className).toContain("w-full");
  });
});

describe("Workflow sub-step rows — the same two axes", () => {
  it("keeps the badge at the end of the row under side", () => {
    const { container } = render(
      <WorkflowTrackerStepDetails data={rowTextData} statusPillPlacement="side" />,
    );
    const row = subRowOf(container, SUB_LABEL);
    const badge = pillIn(row, SUB_BADGE);
    const block = row.querySelector("[class*='flex-1']") as HTMLElement;

    // The panel's badge has always trailed the words rather than sat beside the
    // label; `side` is that row, and `below` is what moves it.
    expect(badge.parentElement).toBe(row);
    expect(block.contains(badge)).toBe(false);
    expect(row.lastElementChild?.textContent).toBe("3s");
  });

  it("lifts the badge under its own label by default", () => {
    const { container } = render(<WorkflowTrackerStepDetails data={rowTextData} />);
    const row = subRowOf(container, SUB_LABEL);
    const title = Array.from(row.querySelectorAll("span")).find(
      (node) => (node.textContent ?? "").trim() === SUB_LABEL,
    ) as HTMLElement;
    const block = title.parentElement as HTMLElement;
    const badge = pillIn(row, SUB_BADGE);

    expect(block.className).toContain("flex-col");
    expect(badge.parentElement).toBe(block);
    expect(Array.from(block.children)).toEqual([
      title,
      badge,
      block.lastElementChild,
    ]);
    expect(block.lastElementChild?.textContent).toBe(SUB_NOTE);
    // The duration is the row's, not the part's: it keeps its column.
    expect(row.lastElementChild?.textContent).toBe("3s");
  });
});

describe("Workflow header — the live pill follows the same axes", () => {
  it("joins the text column under the title by default", () => {
    const { container } = render(<WorkflowTracker data={rowTextData} />);
    const header = container.querySelector("header") as HTMLElement;
    const title = header.querySelector("h2") as HTMLElement;

    const pill = pillIn(header, "LIVE · read-only view");

    // Same column as the title, on a line of its own beneath it — not the
    // header's far edge, which is what `side` keeps.
    expect(pill.parentElement?.parentElement).toBe(title.parentElement);
  });

  it("holds the far edge of the header under side", () => {
    const { container } = render(
      <WorkflowTracker data={rowTextData} statusPillPlacement="side" />,
    );
    const header = container.querySelector("header") as HTMLElement;
    const badge = pillIn(header, "LIVE · read-only view");

    expect(badge.parentElement).toBe(header);
  });

  it("keeps a long title to one line under clamp", () => {
    const long = { ...rowTextData, title: "Deployment".repeat(12) };
    const { container } = render(
      <WorkflowTracker data={long} rowTextFitting="clamp" />,
    );
    const header = container.querySelector("header") as HTMLElement;
    const title = header.querySelector("h2") as HTMLElement;

    expect(title.className).toContain("truncate");
    expect(pillIn(header, "LIVE · read-only view").style.maxWidth).toBe("10rem");
  });
});

describe("Workflow rail — the lane the overlay bar already reserves", () => {
  afterEach(() => {
    restoreRailLayout?.();
    restoreRailLayout = null;
  });

  /** `px-5` trails the expanded list, `px-2` the collapsed one — and the
   *  overlay bar reserves its own 10px lane on top of whichever it is. Paying
   *  both is what ate a twentieth of every row once the footer grew tall enough
   *  to scroll. The lane is a padding class on the content, next to the caller's. */
  it("refunds the trailing padding the expanded list already pays, and not the collapsed one", async () => {
    stubRailLayout();
    const expanded = render(<WorkflowTrackerRail data={rowTextData} />);
    await waitFor(() => expect(stepsViewport(expanded.container)).toBeTruthy());
    const wide = stepsViewport(expanded.container).querySelector(
      '[class*="table-fixed"]',
    ) as HTMLElement;
    expect(wide.className).toContain("px-5");
    expect(wide.className).not.toContain("pr-2.5");

    const collapsed = render(<WorkflowTrackerRail data={rowTextData} collapsible collapsed />);
    await waitFor(() => expect(stepsViewport(collapsed.container)).toBeTruthy());
    const narrow = stepsViewport(collapsed.container).querySelector(
      '[class*="table-fixed"]',
    ) as HTMLElement;
    // 8px is no lane: the collapsed rail keeps paying for the bar itself.
    expect(narrow.className).toContain("px-2");
    expect(narrow.className).toContain("pr-2.5");
  });
});
