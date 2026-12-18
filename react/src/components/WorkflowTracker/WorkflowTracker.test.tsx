import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import WorkflowTracker from "./WorkflowTracker";
import { sampleWorkflow } from "./sampleWorkflow";
import {
  computeProgress,
  computeSubSummary,
  computeTallies,
  getAttentionSteps,
  getSkippedSteps,
  resolveActiveStep,
  getProgressTone,
  PROGRESS_COMPLETE_TONE,
} from "./derive";
import { normalizeStatus } from "./statusTokens";
import {
  getActiveTitleTint,
  getRowHover,
  isTranslucentVariant,
  resolveRowHue,
} from "./surfaces";
import {
  DEFAULT_SURFACE_CORNER,
  SURFACE_CORNERS,
  SURFACE_VARIANTS,
  getSurfaceCornerClass,
  getSurfaceTextTokens,
} from "../../theme/Theme";
import type { WorkflowData, WorkflowStep } from "./types";

const steps = sampleWorkflow.steps;

/** Every step `done` — the only state the completion readout turns green in. */
const finishedData: WorkflowData = {
  title: "Finished",
  steps: [
    { id: "a", label: "Alpha", status: "done" },
    { id: "b", label: "Beta", status: "done" },
  ],
};

/** The filled part of the rail's `Progress` — the track carries the hue. */
const barFill = (container: HTMLElement): HTMLElement =>
  container.querySelector<HTMLElement>('[role="progressbar"] > div')!;

/**
 * A step's expanded row element — the `<button>` when the list selects, the
 * plain `<div>` when it only describes. `items-start` is the row's own and the
 * wash's host; the collapsed rows centre instead.
 */
const rowOf = (container: HTMLElement, label: string): HTMLElement => {
  const row = Array.from(container.querySelectorAll<HTMLElement>("li [class*='items-start']")).find(
    (node) => (node.textContent ?? "").includes(label),
  );
  if (!row) throw new Error(`no expanded row for ${label}`);
  return row;
};

/**
 * The title element of a step's expanded row — the span the active tint rides
 * on. Matched on its own text, because the status node and the badge are spans
 * too.
 */
const titleOf = (container: HTMLElement, label: string): HTMLElement => {
  const title = Array.from(rowOf(container, label).querySelectorAll("span")).find(
    (node) => (node.textContent ?? "").trim() === label,
  );
  if (!title) throw new Error(`no title for ${label}`);
  return title;
};

/** Three steps, the middle one the data names active — every wash in one list. */
const washData: WorkflowData = {
  title: "Wash",
  activeStepId: "b",
  steps: [
    { id: "a", label: "Alpha", status: "done" },
    { id: "b", label: "Beta", status: "in_progress" },
    { id: "c", label: "Gamma", status: "not_started" },
  ],
};

describe("WorkflowTracker — derivations", () => {
  it("computes progress from the done count", () => {
    // 4 of 12 steps are done in the fixture.
    expect(computeProgress(steps)).toBe(33);
    expect(computeProgress([])).toBe(0);
  });

  it("greens the completion readout only once every step is done", () => {
    expect(getProgressTone(100, "blue")).toBe(PROGRESS_COMPLETE_TONE); // on by default
    expect(getProgressTone(100, "blue", true)).toBe("emerald");
    expect(getProgressTone(99, "blue", true)).toBe("blue");
    expect(getProgressTone(0, "blue", true)).toBe("blue");
    expect(getProgressTone(100, "blue", false)).toBe("blue");
  });

  it("resolves the row's hover rung and the active title's tint", () => {
    expect(resolveRowHue("auto", "teal")).toBe("teal");
    expect(resolveRowHue("violet", "teal")).toBe("violet");

    expect(getRowHover("blue", false)).toBe(
      "hover:bg-blue-50 dark:hover:bg-blue-500/15",
    );
    // Glass carries alpha, so the backdrop still reads through the wash.
    expect(getRowHover("blue", true)).toBe(
      "hover:bg-blue-100/70 dark:hover:bg-blue-500/15",
    );
    // A neutral hue is not a tint — it is the tile the kit has always used.
    expect(getRowHover("neutral", false)).toBe(
      "hover:bg-neutral-100 dark:hover:bg-white/5",
    );
    // Tree's selected copy: hue-bearing words that stay legible on the pale wash.
    expect(getActiveTitleTint("blue")).toBe("text-blue-800 dark:text-blue-300");
    expect(getActiveTitleTint("neutral")).toBe("text-neutral-900 dark:text-white");
  });

  it("folds attention and blocked into a single flagged tally", () => {
    expect(computeTallies(steps)).toEqual({
      done: 4,
      skipped: 2,
      flagged: 2,
      remaining: 4,
    });
  });

  it("summarises sub-steps as accepted / skipped / open", () => {
    const active = steps.find((step) => step.id === "security_questionnaire");
    expect(computeSubSummary(active?.subSteps)).toEqual({
      accepted: 3,
      skipped: 1,
      open: 2,
    });
    expect(computeSubSummary()).toEqual({ accepted: 0, skipped: 0, open: 0 });
  });

  it("collects the attention and skipped roll-ups", () => {
    expect(getAttentionSteps(steps).map((step) => step.id)).toEqual([
      "insurance_certificates",
      "legal_review",
    ]);
    expect(getSkippedSteps(steps).map((step) => step.id)).toEqual([
      "duplicate_check",
      "tax_documents",
    ]);
  });

  it("falls back from an unknown id to the first in-progress step", () => {
    expect(resolveActiveStep(steps, "nope")?.step.id).toBe(
      "security_questionnaire",
    );
    expect(resolveActiveStep(steps, "go_live")?.index).toBe(12);
    expect(resolveActiveStep([], "anything")).toBeUndefined();
  });

  it("falls back to the first step when nothing is in progress", () => {
    const noneRunning: WorkflowStep[] = [
      { id: "a", label: "A", status: "not_started" },
      { id: "b", label: "B", status: "done" },
    ];
    expect(resolveActiveStep(noneRunning)?.step.id).toBe("a");
  });

  it("degrades unknown statuses to not_started", () => {
    expect(normalizeStatus("exploded")).toBe("not_started");
    expect(normalizeStatus(undefined)).toBe("not_started");
    expect(normalizeStatus("blocked")).toBe("blocked");
  });
});

describe("WorkflowTracker — rendering", () => {
  it("renders the fixture with no props", () => {
    render(<WorkflowTracker />);

    expect(
      screen.getByRole("heading", { name: "Northwind Logistics GmbH" }),
    ).toBeInTheDocument();
    expect(screen.getByText("33%")).toBeInTheDocument();
    expect(screen.getByText("Step 8 of 12")).toBeInTheDocument();
    expect(
      screen.getByText("3 accepted · 1 skipped · 2 open"),
    ).toBeInTheDocument();
  });

  it("greens the completion bar once every step is done", () => {
    const { container } = render(<WorkflowTracker data={finishedData} />);

    expect(barFill(container)).toHaveClass("bg-emerald-500");
    expect(barFill(container).className).not.toContain("bg-blue-500");
  });

  it("keeps the bar on the accent while any step is outstanding", () => {
    const { container } = render(<WorkflowTracker />);

    expect(barFill(container)).toHaveClass("bg-blue-500");
    expect(barFill(container).className).not.toContain("emerald");
  });

  it("keeps the bar on the accent at 100% with autoProgressTone off", () => {
    const { container } = render(
      <WorkflowTracker data={finishedData} autoProgressTone={false} />,
    );

    expect(barFill(container)).toHaveClass("bg-blue-500");
    expect(barFill(container).className).not.toContain("emerald");
  });

  it("greens only the readout — the finished nodes keep wearing the accent", () => {
    const { container } = render(<WorkflowTracker data={finishedData} />);

    expect(barFill(container)).toHaveClass("bg-emerald-500");
    // `done` nodes are a solid accent disc; the green must not reach them.
    expect(container.querySelector(".bg-blue-500")).toBeInTheDocument();
  });

  /* ------------------------------------ the row's wash and the title's tint */

  it("washes the row under the pointer in the accent", () => {
    const { container } = render(
      <WorkflowTracker data={washData} onStepSelect={vi.fn()} />,
    );

    const row = rowOf(container, "Gamma");
    expect(row.className).toContain("hover:bg-blue-50");
    expect(row.className).toContain("dark:hover:bg-blue-500/15");
  });

  it("lets stepHoverColor name the hue under the pointer", () => {
    const { container } = render(
      <WorkflowTracker
        data={washData}
        onStepSelect={vi.fn()}
        stepHoverColor="violet"
      />,
    );

    const row = rowOf(container, "Gamma");
    expect(row.className).toContain("hover:bg-violet-50");
    expect(row.className).not.toContain("blue");
  });

  it("tints the active step's title and leaves the row to the pointer", () => {
    const { container } = render(
      <WorkflowTracker data={washData} onStepSelect={vi.fn()} />,
    );

    const title = titleOf(container, "Beta");
    expect(title.className).toContain("font-semibold");
    expect(title.className).toContain("text-blue-800");
    expect(title.className).toContain("dark:text-blue-300");
    // Selection rides the word that names the step, so the row answers the
    // pointer exactly as an unselected one does — and carries no fill of its own.
    const row = rowOf(container, "Beta");
    expect(row.className).toContain("hover:bg-blue-50");
    expect(row.className).not.toContain("bg-blue-100");
  });

  it("lets stepActiveColor name the hue of the title", () => {
    const { container } = render(
      <WorkflowTracker
        data={washData}
        onStepSelect={vi.fn()}
        stepActiveColor="violet"
      />,
    );

    const title = titleOf(container, "Beta");
    expect(title.className).toContain("text-violet-800");
    expect(title.className).not.toContain("blue");
  });

  it("keeps an unselected title out of the tint", () => {
    const { container } = render(
      <WorkflowTracker data={washData} onStepSelect={vi.fn()} />,
    );

    const title = titleOf(container, "Alpha");
    expect(title.className).toContain("text-neutral-700");
    expect(title.className).not.toContain("text-blue-800");
  });

  it("does not invite the pointer on a row that selects nothing", () => {
    const { container } = render(<WorkflowTracker data={washData} />);

    // No `onStepSelect`: the row describes the pipeline, it does not answer clicks.
    expect(rowOf(container, "Gamma").className).not.toContain("hover:");
    // The title's hue is a state of the data, not an affordance, so it stays.
    expect(titleOf(container, "Beta").className).toContain("text-blue-800");
  });

  it("leaves a locked row out of the hover rung", () => {
    const data: WorkflowData = {
      title: "Locked",
      activeStepId: "b",
      steps: [
        { id: "a", label: "Alpha", status: "not_started" },
        { id: "b", label: "Beta", status: "in_progress" },
      ],
    };
    const { container } = render(
      <WorkflowTracker data={data} onStepSelect={vi.fn()} disableFutureSteps />,
    );

    expect(rowOf(container, "Alpha").className).not.toContain("hover:");
    // Locked or not, the step the data names is the one the page is on.
    expect(titleOf(container, "Beta").className).toContain("text-blue-800");
  });

  it("marks the active step with bold alone when the accent is neutral", () => {
    const { container } = render(
      <WorkflowTracker data={washData} onStepSelect={vi.fn()} accentColor="neutral" />,
    );

    expect(rowOf(container, "Gamma").className).toContain("hover:bg-neutral-100");
    // A neutral hue is not a tint, so the title keeps its resting copy and only
    // the weight says which step the page is on.
    const title = titleOf(container, "Beta");
    expect(title.className).toContain("font-semibold");
    expect(title.className).toContain("text-neutral-900");
    expect(title.className).not.toContain("text-neutral-800");
  });

  it("paints the hover wash with alpha over a glass card", () => {
    const { container } = render(
      <WorkflowTracker data={washData} onStepSelect={vi.fn()} variant="glass" />,
    );

    expect(rowOf(container, "Gamma").className).toContain("hover:bg-blue-100/70");
    // The title does not change with the card: it is ink, not fill.
    expect(titleOf(container, "Beta").className).toContain("text-blue-800");
  });

  it("renders an em dash for sub-steps with no duration", () => {
    render(<WorkflowTracker />);
    // Only the running and skipped sub-steps plus the not-started one lack one.
    expect(screen.getAllByText("—")).toHaveLength(3);
  });

  it("hides a roll-up card when its list is empty", () => {
    const data: WorkflowData = {
      title: "All clear",
      activeStepId: "a",
      steps: [{ id: "a", label: "A", status: "done" }],
    };
    render(<WorkflowTracker data={data} />);

    expect(screen.queryByText("Needs attention")).not.toBeInTheDocument();
    expect(screen.queryByText("Skipped steps")).not.toBeInTheDocument();
  });

  it("shows a placeholder and no roll-ups when there are no steps", () => {
    render(<WorkflowTracker data={{ title: "Nothing", steps: [] }} />);

    expect(screen.getByText("No steps yet")).toBeInTheDocument();
    expect(screen.getByText("No step selected")).toBeInTheDocument();
    expect(screen.queryByText("Needs attention")).not.toBeInTheDocument();
  });

  it("omits optional fields instead of printing undefined", () => {
    const { container } = render(
      <WorkflowTracker
        data={{
          title: "Bare",
          activeStepId: "a",
          steps: [{ id: "a", label: "A", status: "in_progress" }],
        }}
      />,
    );

    expect(container.textContent).not.toContain("undefined");
    expect(screen.queryByText(/Elapsed/)).not.toBeInTheDocument();
    expect(screen.queryByText("Owner")).not.toBeInTheDocument();
    expect(screen.queryByText("Sub-steps")).not.toBeInTheDocument();
  });

  it("renders static rows until a select callback is supplied", () => {
    const { rerender } = render(<WorkflowTracker />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);

    const onStepSelect = vi.fn();
    rerender(<WorkflowTracker onStepSelect={onStepSelect} />);

    fireEvent.click(screen.getByRole("button", { name: /Legal review/ }));
    expect(onStepSelect).toHaveBeenCalledWith("legal_review");
  });

  it("forwards sub-step clicks with both ids", () => {
    const onSubStepSelect = vi.fn();
    render(<WorkflowTracker onSubStepSelect={onSubStepSelect} />);

    // The rail's nested list and the detail table both expose the sub-step.
    fireEvent.click(
      screen.getAllByRole("button", { name: /Subprocessor list/ })[0],
    );
    expect(onSubStepSelect).toHaveBeenCalledWith(
      "security_questionnaire",
      "subprocessor_list",
    );
  });

  it("stays controlled — clicking a row does not move the detail panel", () => {
    const onStepSelect = vi.fn();
    render(<WorkflowTracker onStepSelect={onStepSelect} />);

    fireEvent.click(screen.getByRole("button", { name: /Go-live/ }));
    expect(screen.getByText("Step 8 of 12")).toBeInTheDocument();
  });
});

describe("WorkflowTracker — title icon", () => {
  const withIcon = {
    ...sampleWorkflow,
    icon: <img src="/logo.png" alt="Acme" />,
  };

  it("renders nothing extra when no icon is supplied", () => {
    render(<WorkflowTracker />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("renders the icon beside the title", () => {
    render(<WorkflowTracker data={withIcon} />);
    expect(screen.getByAltText("Acme")).toBeTruthy();
  });

  it("clips the icon to the shared corner scale", () => {
    const { container } = render(<WorkflowTracker data={withIcon} />);
    const box = container.querySelector("header span.overflow-hidden");
    // Same scale as the cards, so a rounded-full mark and a rounded-full card
    // agree. `rounded-md` is the default and maps to Tailwind's rounded-2xl.
    expect(box?.className).toContain(
      getSurfaceCornerClass(DEFAULT_SURFACE_CORNER),
    );
  });

  it.each(SURFACE_CORNERS)("accepts the %s corner", (corner) => {
    const { container } = render(
      <WorkflowTracker data={withIcon} iconCorner={corner} />,
    );
    const box = container.querySelector("header span.overflow-hidden");
    expect(box?.className).toContain(getSurfaceCornerClass(corner));
  });

  it("reserves the icon in the header skeleton so nothing shifts", () => {
    const bars = (container: HTMLElement) =>
      container.querySelectorAll("div.mb-5.animate-pulse span").length;

    const { container: withIt } = render(
      <WorkflowTracker data={withIcon} loading />,
    );
    const { container: without } = render(<WorkflowTracker loading />);
    expect(bars(withIt)).toBe(bars(without) + 1);
  });
});

describe("WorkflowTracker — loading state", () => {
  it("swaps content for skeletons and marks the region busy", () => {
    const { container } = render(<WorkflowTracker loading />);

    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
  });

  it("never leaks the default fixture while loading", () => {
    const { container } = render(<WorkflowTracker loading />);

    expect(container.textContent).not.toContain("Northwind Logistics GmbH");
    expect(container.textContent).not.toContain("Security questionnaire");
    expect(screen.queryByText("Needs attention")).not.toBeInTheDocument();
  });

  it("hides the legend while loading", () => {
    render(<WorkflowTracker loading />);
    expect(screen.queryByText("Not started")).not.toBeInTheDocument();
  });
});

describe("WorkflowTracker — empty state", () => {
  const emptyData: WorkflowData = { title: "Nothing running", steps: [] };

  it("shows the built-in placeholder with a subtitle", () => {
    render(<WorkflowTracker data={emptyData} />);

    expect(screen.getByText("No steps yet")).toBeInTheDocument();
    expect(
      screen.getByText("Steps appear here as soon as the workflow starts."),
    ).toBeInTheDocument();
  });

  it("accepts a custom placeholder", () => {
    render(
      <WorkflowTracker
        data={emptyData}
        emptyState={<p>Nothing queued for this vendor</p>}
      />,
    );

    expect(
      screen.getByText("Nothing queued for this vendor"),
    ).toBeInTheDocument();
    expect(screen.queryByText("No steps yet")).not.toBeInTheDocument();
  });

  it("still renders the header and keeps roll-ups hidden", () => {
    render(<WorkflowTracker data={emptyData} />);

    expect(
      screen.getByRole("heading", { name: "Nothing running" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Skipped steps")).not.toBeInTheDocument();
  });
});

describe("WorkflowTracker — step details card", () => {
  const region = (name = "Step details") =>
    screen.queryByRole("region", { name });

  it("mounts under the step card when the active step has details", () => {
    render(<WorkflowTracker />);

    const card = region();
    expect(card).toBeInTheDocument();
    // Only the active step's details render, never another step's.
    expect(card).toHaveTextContent("Review activity");
    expect(screen.queryByText(/liability certificate expired on 12 Aug/i)).toBeNull();
  });

  it("does not mount when the active step has no details", () => {
    render(
      <WorkflowTracker
        data={{
          title: "No extras",
          activeStepId: "a",
          steps: [{ id: "a", label: "A", status: "in_progress" }],
        }}
      />,
    );

    expect(region()).toBeNull();
  });

  it("stays hidden while loading", () => {
    render(<WorkflowTracker loading />);

    expect(region()).toBeNull();
  });

  it("routes the copy override to the region label", () => {
    render(<WorkflowTracker labels={{ details: "Execution log" }} />);

    expect(region("Execution log")).toBeInTheDocument();
    expect(region()).toBeNull();
  });

  it("fills the viewport height on request, with the chrome offset", () => {
    const { container } = render(
      <WorkflowTracker fillHeight fillHeightOffset={88} />,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue("--wt-fill-offset")).toBe("88px");

    const grid = container.querySelector("div.grid") as HTMLElement;
    expect(grid.className).toContain(
      "@4xl:h-[calc(100dvh-var(--wt-fill-offset))]",
    );
    // Both columns stretch so the details card can absorb the leftover.
    expect(
      container.querySelectorAll("[class*='@4xl:self-stretch']").length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("keeps plain flow — no fill classes — by default", () => {
    const { container } = render(<WorkflowTracker />);

    expect(container.innerHTML).not.toContain("100dvh");
    expect(container.innerHTML).not.toContain("self-stretch");
  });
});

describe("WorkflowTracker — quick actions", () => {
  const groups = () => screen.queryAllByRole("group", { name: "Quick actions" });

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

  it("stays invisible while the tracker is read-only", () => {
    render(
      <WorkflowTracker onStepSelect={vi.fn()} onSubStepSelect={vi.fn()} />,
    );

    expect(groups()).toHaveLength(0);
    expect(screen.queryByText("Remind vendor")).not.toBeInTheDocument();
  });

  it("renders rail buttons and forwards both ids", () => {
    const onStepAction = vi.fn();
    render(<WorkflowTracker onStepAction={onStepAction} />);

    // insurance_certificates is not the active step — its buttons can only
    // be the rail's.
    fireEvent.click(screen.getByRole("button", { name: "Remind vendor" }));
    expect(onStepAction).toHaveBeenCalledWith("insurance_certificates", "remind");
    // Rail groups: insurance (2 actions) + legal (1 action).
    expect(groups()).toHaveLength(2);
  });

  it("renders the active step's buttons in the step detail card too", () => {
    const onStepAction = vi.fn();
    render(<WorkflowTracker data={gateData} onStepAction={onStepAction} />);

    // One group in the rail row, one in the card header.
    expect(groups()).toHaveLength(2);
    const accepts = screen.getAllByRole("button", { name: "Accept" });
    expect(accepts).toHaveLength(2);
    fireEvent.click(accepts[1]); // the card's
    expect(onStepAction).toHaveBeenCalledWith("gate", "accept");
  });

  it("never nests action buttons inside the step row button", () => {
    const { container } = render(
      <WorkflowTracker onStepSelect={vi.fn()} onStepAction={vi.fn()} />,
    );

    const action = screen.getByRole("button", { name: "Remind vendor" });
    // `closest` on the action itself would match it; check its ancestors.
    expect(action.parentElement?.closest("button")).toBeNull();
    // Same row: the step's own button is a sibling in the same <li>.
    const li = action.closest("li") as HTMLElement;
    const rowButton = li.querySelector("button");
    expect(rowButton).toBeTruthy();
    expect(rowButton?.textContent).toContain("Insurance certificates");
    expect(container.textContent).toContain("Remind vendor");
  });

  it("tints per action and falls back to the accent", () => {
    const { container } = render(
      <WorkflowTracker accentColor="teal" onStepAction={vi.fn()} />,
    );

    expect(container.innerHTML).toContain("bg-teal-50"); // "Review", default
    expect(container.innerHTML).toContain("bg-amber-50"); // "Remind vendor"
  });

  it("renders no wrapper for an empty action list", () => {
    render(
      <WorkflowTracker
        onStepAction={vi.fn()}
        data={{
          title: "Quiet",
          activeStepId: "a",
          steps: [{ id: "a", label: "A", status: "done", actions: [] }],
        }}
      />,
    );

    expect(groups()).toHaveLength(0);
  });
});

describe("WorkflowTracker — translucent surfaces", () => {
  const railBox = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[style*="margin-left"]');

  it("keeps inner surfaces opaque on a solid variant", () => {
    const { container } = render(<WorkflowTracker variant="outlined" />);

    expect(railBox(container)!.className).toContain("bg-neutral-50");
    expect(container.querySelector(".divide-neutral-200")).not.toBeNull();
  });

  it("switches inner surfaces to translucent on every see-through variant", () => {
    // `simple` included: this list used to be a local copy that never picked
    // the variant up when the theme reclassified it as see-through.
    for (const variant of [
      "glass",
      "liquid-glass",
      "default",
      "simple",
    ] as const) {
      const { container, unmount } = render(
        <WorkflowTracker variant={variant} />,
      );

      expect(railBox(container)!.className).toContain("bg-white/20");
      expect(container.querySelector(".divide-white\\/25")).not.toBeNull();
      // Nodes stop masking the backdrop with a solid disc.
      expect(container.innerHTML).toContain("bg-white/60");
      unmount();
    }
  });

  it("lets translucentSurfaces override the variant default", () => {
    const { container: forcedOn } = render(
      <WorkflowTracker variant="outlined" translucentSurfaces />,
    );
    expect(railBox(forcedOn)!.className).toContain("bg-white/20");

    const { container: forcedOff } = render(
      <WorkflowTracker variant="liquid-glass" translucentSurfaces={false} />,
    );
    expect(railBox(forcedOff)!.className).toContain("bg-neutral-50");
  });

  it("tracks the theme's own translucent-surface list", () => {
    for (const variant of SURFACE_VARIANTS) {
      expect(isTranslucentVariant(variant)).toBe(
        getSurfaceTextTokens(variant).translucent,
      );
    }
  });

  it("darkens muted text on glass so small labels stay legible", () => {
    const { container: solid } = render(<WorkflowTracker variant="outlined" />);
    expect(solid.innerHTML).toContain("text-neutral-400");

    const { container: glass } = render(<WorkflowTracker variant="glass" />);
    expect(glass.innerHTML).toContain("text-neutral-600");
    expect(glass.innerHTML).toContain("text-neutral-700");
  });
});
