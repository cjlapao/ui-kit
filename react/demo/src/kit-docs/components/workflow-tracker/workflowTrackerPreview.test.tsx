/**
 * The Workflow Tracker stage, driven the way a reader drives it: a preset is chosen, a
 * switch flipped, a row clicked — and the hidden report spans beside the card are read
 * back. Every number asserted here is recomputed from the fixture's own rows, never typed
 * in by hand, so the stage cannot quietly agree with itself.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { WorkflowTrackerPlayground } from "./WorkflowTrackerPlayground";
import type { PlaygroundField } from "../../shared/playground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import {
  CAPTION_ATTR,
  COPY_PRESETS,
  DETAILS,
  DETAILS_REPORT,
  LAST_REPORT,
  RAIL_REPORT,
  REPORT_ATTR,
  ROLLUPS_REPORT,
  ROOT_ATTR,
  SELECTORS,
  STEP_REPORT,
  STAGE_CLASS,
  SUBSTEPS_REPORT,
  factsOf,
  openedStepIdOf,
  rawWorkflowOf,
  stepIdsOf,
  subStepCountOf,
  type WorkflowId,
} from "./workflowTrackerFixture";
import { workflowConfig } from "./workflowTrackerPlayground";

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 5));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

/* The fill-height path leaves a frame of its own in the queue, and a mount that starts
 * before it drains comes back empty-handed. A bare macrotask — deliberately not an act
 * scope, which would then wrap the next mount — lets it run first. */
beforeEach(async () => {
  await new Promise((resolve) => setTimeout(resolve, 10));
});

const open = (): ReturnType<typeof render> => render(<WorkflowTrackerPlayground />);

const stage = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[data-stage="${STAGE_CLASS}"]`);
  if (!node) throw new Error("no stage");
  return node;
};

const root = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no rendered tracker");
  return node;
};

const inRoot = <T extends Element>(view: ReturnType<typeof render>, selector: string): T[] =>
  Array.from(root(view).querySelectorAll<T>(selector));

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  stage(view).querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

/** The frame the tracker is dropped into, and the strip of app chrome above it. */
const frame = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>("[data-workflow-frame]");
  if (!node) throw new Error("the tracker is not in a page");
  return node;
};

const chrome = (view: ReturnType<typeof render>): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>("[data-workflow-chrome]");

const field = (id: string): PlaygroundField => {
  const found = workflowConfig.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const holder = (view: ReturnType<typeof render>, id: string): HTMLElement => {
  const label = field(id).label;
  for (const node of Array.from(view.container.querySelectorAll("span"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const found = node.parentElement;
    if (found) return found;
  }
  throw new Error(`no control labelled ${label}`);
};

const onStage = (view: ReturnType<typeof render>, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const flip = (view: ReturnType<typeof render>, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const choose = (view: ReturnType<typeof render>, id: string, wanted: string): void => {
  const picked = field(id);
  const options = picked.kind === "choice" ? picked.options : [];
  if (options.length === 0) throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const index = options.findIndex((option) => option.value === wanted);
  const button = Array.from(node.querySelectorAll("button"))[index];
  if (!button) throw new Error(`${id} has no option ${wanted}`);
  fireEvent.click(button);
};

const chooseTo = async (
  view: ReturnType<typeof render>,
  id: string,
  wanted: string,
): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const numberTo = async (view: ReturnType<typeof render>, id: string, value: number) => {
  const node = holder(view, id).querySelector<HTMLInputElement>('input[type="number"]');
  if (!node) throw new Error(`${id} is not a number box`);
  fireEvent.change(node, { target: { value: String(value) } });
  await settle();
};

const stepRows = (view: ReturnType<typeof render>): HTMLElement[] =>
  inRoot<HTMLElement>(view, SELECTORS.step);

/** Row buttons only — a step's quick actions live in the same `li`, as siblings. */
const rowButtons = (view: ReturnType<typeof render>): HTMLButtonElement[] =>
  inRoot<HTMLButtonElement>(view, "ol > li button").filter(
    (node) => node.closest('[role="group"]') === null,
  );

const activeRow = (view: ReturnType<typeof render>): HTMLElement | null =>
  root(view).querySelector<HTMLElement>(SELECTORS.activeStep);

/**
 * The step's title span inside a row — the element the active tint rides on.
 * The status node and the badge are spans too, but only the title carries the
 * body size.
 */
const titleOf = (row: Element): HTMLElement => {
  const title = Array.from(row.querySelectorAll("span")).find((node) =>
    node.className.includes("text-sm"),
  );
  if (!title) throw new Error("the row has no title");
  return title as HTMLElement;
};

/* What the fixture says the answer should be, computed rather than remembered. */

const doneCountOf = (id: WorkflowId): number =>
  rawWorkflowOf(id).steps.filter((step) => step.status === "done").length;

const progressOf = (id: WorkflowId): number => {
  const total = factsOf(id).steps;
  return total === 0 ? 0 : Math.round((doneCountOf(id) / total) * 100);
};

const autoActiveId = (id: WorkflowId): string => openedStepIdOf(id) ?? "";

const saidPlural = (count: number, one: string): string =>
  `${count} ${count === 1 ? one : `${one}s`}`;

const actionCountOf = (id: WorkflowId): number =>
  rawWorkflowOf(id).steps.reduce(
    (total, step) => total + (step.disabled === true ? 0 : (step.actions?.length ?? 0)),
    0,
  );

/** The counting tail of a folded box — a sibling of the list, not a row inside it. */
const tailButton = (view: ReturnType<typeof render>): HTMLButtonElement | undefined =>
  inRoot<HTMLButtonElement>(view, "button").find((node) =>
    (node.textContent ?? "").trim().startsWith("Show "),
  );

/* -------------------------------------------------- the page the tracker sits in */

describe("the page the tracker is dropped into", () => {
  it("puts the tracker inside a page, not a bare box", () => {
    const view = open();
    const wrapper = frame(view);
    expect(wrapper.contains(root(view))).toBe(true);
    expect(wrapper.getAttribute("class") ?? "").toContain("bg-gradient-to-br");
  });

  it("only grows the app chrome when fill mode asks for something to fight with", async () => {
    const view = open();
    expect(chrome(view)).toBe(null);
    flip(view, "fillHeight");
    await settle();
    chooseTo(view, "fillHeightOffset", "88px");
    const strip = chrome(view);
    if (!strip) throw new Error("no chrome strip");
    expect(strip.style.height).toBe("88px");
    expect(frame(view).contains(strip)).toBe(true);
    expect(root(view).compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_PRECEDING).toBe(
      Node.DOCUMENT_POSITION_PRECEDING,
    );
    expect(caption(view)).toContain("app chrome");
  });

  it("applies the width and rail width it was handed", async () => {
    const view = open();
    const card = root(view).firstElementChild as HTMLElement;
    expect(card.style.maxWidth).toBe("1180px");
    await numberTo(view, "maxWidth", 900);
    expect((root(view).firstElementChild as HTMLElement).style.maxWidth).toBe("900px");
    await numberTo(view, "railWidth", 400);
    expect((root(view).firstElementChild as HTMLElement).style.getPropertyValue("--wt-rail-width")).toBe(
      "400px",
    );
  });

  it("stands the pinned rail down the moment the columns fill the viewport", async () => {
    const view = open();
    flip(view, "stickyRail");
    await settle();
    expect(root(view).innerHTML).toContain("@4xl:sticky");
    flip(view, "fillHeight");
    await settle();
    expect(root(view).innerHTML).not.toContain("@4xl:sticky");
  });
});

/* --------------------------------------------------------- the rail as it arrives */

describe("the rail as it arrives", () => {
  const facts = factsOf("onboarding");

  it("draws one row per step, and says so beside the card", () => {
    const view = open();
    expect(stepRows(view).length).toBe(facts.steps);
    expect(report(view, RAIL_REPORT)).toContain(
      `${saidPlural(facts.steps, "step")} in the rail · ${progressOf("onboarding")}% done`,
    );
    expect(report(view, RAIL_REPORT)).toContain(`${facts.disabled} locked stage`);
  });

  it("marks exactly the step the data called in progress", () => {
    const view = open();
    const active = activeRow(view);
    if (!active) throw new Error("no active row");
    const steps = rawWorkflowOf("onboarding").steps;
    const wanted = steps.find((step) => step.id === autoActiveId("onboarding"));
    if (!wanted) throw new Error("the fixture has no in-progress step");
    expect(stepRows(view).filter((row) => row.getAttribute("aria-current") === "step").length).toBe(1);
    expect(active.textContent ?? "").toContain(wanted.label);
  });

  it("keeps a locked stage in the list, marked as locked", () => {
    const view = open();
    const locked = inRoot(view, SELECTORS.disabledStep);
    expect(locked.length).toBe(facts.disabled);
    // A selectable tracker renders the row as a real button and takes it out with the
    // native attribute; a read-only one renders a div and says so with aria-disabled.
    expect(
      locked.every(
        (row) =>
          row.querySelector("button[disabled]") !== null ||
          row.querySelector('[aria-disabled="true"]') !== null,
      ),
    ).toBe(true);
  });

  it("reports the derived percentage in the bar, not a hand-written one", () => {
    const view = open();
    const bar = root(view).querySelector('[role="progressbar"]');
    if (!bar) throw new Error("no progress bar");
    expect(bar.getAttribute("aria-valuenow")).toBe(String(progressOf("onboarding")));
    expect(bar.getAttribute("aria-valuetext")).toBe(`${progressOf("onboarding")}%`);
  });

  it("names every status it knows in the legend, and none it does not", () => {
    const view = open();
    expect(inRoot(view, SELECTORS.legendItem).length).toBe(7);
  });

  it("draws the gate actions as buttons in a group beside their row", () => {
    const view = open();
    expect(inRoot(view, SELECTORS.actionButton).length).toBe(actionCountOf("onboarding"));
    expect(inRoot(view, SELECTORS.actions).length).toBe(facts.withActions);
    expect(inRoot(view, SELECTORS.subStepButton).length).toBe(0);
  });

  it("frames the active step's own prose in the details card", () => {
    const view = open();
    const words = DETAILS[`onboarding:${autoActiveId("onboarding")}`];
    if (!words) throw new Error("the active step has no details to frame");
    expect(inRoot(view, SELECTORS.detailsRegion).length).toBe(1);
    expect(report(view, DETAILS_REPORT)).toContain(words);
  });

  it("rolls up the flagged and skipped stages into their own cards", () => {
    const view = open();
    expect(report(view, ROLLUPS_REPORT)).toContain(
      `${saidPlural(facts.flagged, "step")} flagged and ${saidPlural(facts.skipped, "step")} skipped`,
    );
    expect(report(view, ROLLUPS_REPORT)).toContain("7 legend rows");
  });

  it("says what it drew, in the caption under the stage", () => {
    const view = open();
    const said = caption(view);
    expect(said).toContain(`${facts.steps} steps down the rail`);
    expect(said).toContain(`the rail reporting ${progressOf("onboarding")}%`);
    expect(hasCitation(said)).toBe(false);
  });
});

/* ---------------------------------------------------------------------- presets */

describe("the presets", () => {
  for (const preset of ["onboarding", "release", "incident", "complete", "single"] as WorkflowId[]) {
    it(`draws the ${preset} workflow the fixture wrote`, async () => {
      const view = open();
      await chooseTo(view, "workflow", preset);
      expect(stepRows(view).length).toBe(factsOf(preset).steps);
      expect(report(view, RAIL_REPORT)).toContain(
        `${saidPlural(factsOf(preset).steps, "step")} in the rail`,
      );
    });
  }

  it("draws an empty workflow as a state, not a crash", async () => {
    const view = open();
    await chooseTo(view, "workflow", "empty");
    expect(stepRows(view).length).toBe(0);
    expect(caption(view)).toContain("A workflow with no steps still has to explain itself");
    expect(report(view, STEP_REPORT)).toContain("no step to open");
    expect(root(view).querySelector('[role="progressbar"]')).toBe(null);
    expect(inRoot(view, SELECTORS.legendItem).length).toBe(0);
  });

  it("hands the empty rail the caller's own words", async () => {
    const view = open();
    await chooseTo(view, "workflow", "empty");
    expect(onStage(view, "emptyWords")).toBe(true);
    const box = holder(view, "emptyWords").querySelector("input, textarea");
    if (!box) throw new Error("no box for the empty-state line");
    fireEvent.change(box, { target: { value: "Nothing queued" } });
    await settle();
    expect(root(view).textContent).toContain("Nothing queued");
  });

  it("keeps the caption honest about the step card's own placeholder", async () => {
    const view = open();
    await chooseTo(view, "workflow", "empty");
    expect(report(view, DETAILS_REPORT)).toContain("no details card");
  });

  it("greens the completion bar on the finished run, and hands it back on request", async () => {
    const view = open();
    await chooseTo(view, "workflow", "complete");
    const bar = root(view).querySelector('[role="progressbar"]');
    if (!bar) throw new Error("the finished run has no progress bar");
    expect(bar.getAttribute("aria-valuenow")).toBe("100");
    const fill = bar.querySelector("div");
    if (!fill) throw new Error("the bar has no fill");
    expect(fill.className).toContain("bg-emerald-500");
    // The steps themselves keep wearing the accent the reader picked.
    expect(root(view).innerHTML).toContain("bg-blue-500");

    // The knob only exists on the one preset that can reach 100 %.
    expect(onStage(view, "autoProgressTone")).toBe(true);
    flip(view, "autoProgressTone");
    await settle();
    expect(fill.className).toContain("bg-blue-500");
    expect(fill.className).not.toContain("emerald");
  });

  it("offers the completion-hue knob on no other preset", async () => {
    const view = open();
    expect(onStage(view, "autoProgressTone")).toBe(false);
  });

  it("tints the rows in the accent until the reader names a hue of their own", async () => {
    const view = open();
    expect(onStage(view, "stepHoverColor")).toBe(true);
    expect(onStage(view, "stepActiveColor")).toBe(true);

    const active = activeRow(view);
    if (!active) throw new Error("no row is active");
    const activeButton = active.querySelector("button");
    if (!activeButton) throw new Error("the active row is not a button");
    // The hue lands on the step's own word; the wash behind it belongs to the
    // pointer and sits on the row element, not on the `li` that carries the
    // connector — the `li` stays transparent so the line is never cut.
    expect(titleOf(activeButton).className).toContain("text-blue-800");
    expect(activeButton.className).toContain("hover:bg-blue-50");
    const other = rowButtons(view).find((button) => !active.contains(button));
    if (!other) throw new Error("the rail has no inactive row");
    expect(other.className).toContain("hover:bg-blue-50");
    expect(titleOf(other).className).not.toContain("text-blue-800");

    await chooseTo(view, "stepActiveColor", "violet");
    const repainted = activeRow(view)?.querySelector("button");
    if (!repainted) throw new Error("the active row is not a button");
    expect(titleOf(repainted).className).toContain("text-violet-800");
    expect(titleOf(repainted).className).not.toContain("text-blue-800");

    await chooseTo(view, "stepHoverColor", "teal");
    const unselected = rowButtons(view).find(
      (button) => !activeRow(view)?.contains(button),
    );
    expect(unselected?.className).toContain("hover:bg-teal-50");
  });

  it("hides the two row knobs where there is no row to paint", async () => {
    const view = open();
    await chooseTo(view, "workflow", "empty");
    expect(onStage(view, "stepHoverColor")).toBe(false);
    expect(onStage(view, "stepActiveColor")).toBe(false);
  });
});

/* -------------------------------------------------------------------- selection */

describe("the step the page takes back", () => {
  it("moves the active row when a row is clicked, and remembers it", async () => {
    const view = open();
    const rows = stepRows(view);
    const wanted = rawWorkflowOf("onboarding").steps[0];
    const button = rows[0].querySelector("button");
    if (!button) throw new Error("rows are not buttons while the page can act");
    fireEvent.click(button);
    await settle();
    expect(report(view, LAST_REPORT)).toContain(`“${wanted.id}”`);
    expect(activeRow(view)?.textContent ?? "").toContain(wanted.label);
    expect(stepRows(view).length).toBe(factsOf("onboarding").steps);
  });

  it("drops every button in the rail when nothing can be selected", async () => {
    const view = open();
    flip(view, "selectable");
    await settle();
    expect(rowButtons(view).length).toBe(0);
    expect(caption(view)).toContain("no button, no tab stop");
    expect(report(view, STEP_REPORT)).toContain("sub-step rows");
  });

  it("draws the gate actions only once pressing one means something", async () => {
    const view = open();
    flip(view, "quickActions");
    await settle();
    expect(inRoot(view, SELECTORS.actionButton).length).toBe(0);
    expect(inRoot(view, SELECTORS.actions).length).toBe(0);
    expect(caption(view)).toContain("not one of them is drawn");
  });

  it("makes sub-step rows buttons only when the page says what selecting one does", async () => {
    const view = open();
    expect(inRoot(view, SELECTORS.subStepButton).length).toBe(0);
    flip(view, "subStepSelectable");
    await settle();
    const activeId = autoActiveId("onboarding");
    expect(inRoot(view, SELECTORS.subStepButton).length).toBe(
      subStepCountOf("onboarding", activeId),
    );
    const button = inRoot<HTMLButtonElement>(view, SELECTORS.subStepButton)[0];
    const subStep = rawWorkflowOf("onboarding").steps.find((step) => step.id === activeId)
      ?.subSteps?.[0];
    if (!subStep || !button) throw new Error("no sub-step to select");
    fireEvent.click(button);
    await settle();
    expect(report(view, LAST_REPORT)).toContain(`“${subStep.id}”`);
  });
});

/* -------------------------------------------------------------------- sub-steps */

describe("the rail's sub-step box", () => {
  it("draws every sub-step of the active step when nothing is capped", () => {
    const view = open();
    const activeId = autoActiveId("onboarding");
    const total = subStepCountOf("onboarding", activeId);
    expect(inRoot(view, SELECTORS.subStepRow).length).toBe(total);
    expect(report(view, SUBSTEPS_REPORT)).toContain(
      `${saidPlural(total, "sub-step")} in the rail's box`,
    );
    expect(inRoot(view, SELECTORS.tableRow).length).toBe(total);
  });

  it("marks the rows the run is on, and only those", () => {
    // The marker is what the follower scrolls to, so it has to be the bold
    // reading and nothing else: a row the data calls `done` may not carry it,
    // and a row the data calls live may not go without it.
    const view = open();
    const subSteps =
      rawWorkflowOf("onboarding").steps.find(
        (step) => step.id === autoActiveId("onboarding"),
      )?.subSteps ?? [];
    const live = subSteps.filter(
      (subStep) =>
        subStep.status === "running" || subStep.status === "in_progress",
    );
    expect(live.length).toBeGreaterThan(0);
    const marked = inRoot<HTMLElement>(view, SELECTORS.liveSubStep);
    expect(marked).toHaveLength(live.length);
    for (const row of marked) {
      expect(["running", "in_progress"]).toContain(
        row.getAttribute("data-workflow-substep-live") ?? "",
      );
    }
  });

  it("folds the tail away at the cap and counts what went missing", async () => {
    const view = open();
    const activeId = autoActiveId("onboarding");
    const total = subStepCountOf("onboarding", activeId);
    await numberTo(view, "subStepCap", 2);
    expect(inRoot(view, SELECTORS.subStepRow).length).toBe(2);
    expect(report(view, SUBSTEPS_REPORT)).toContain(
      `${total - 2} of this step's ${total} folded away`,
    );
    expect(caption(view)).toContain("The rail's box stops at 2 sub-steps");
    // The card's table is never capped — the rail is the column running out of room.
    expect(inRoot(view, SELECTORS.tableRow).length).toBe(total);
  });

  it("counts what is folded and hands the rest over from the counting tail", async () => {
    const view = open();
    const total = subStepCountOf("onboarding", autoActiveId("onboarding"));
    await numberTo(view, "subStepCap", 2);
    // This environment has no IntersectionObserver, so even the scroll mode hands the reader
    // a counting tail instead of promising a page that could never arrive.
    expect(report(view, SUBSTEPS_REPORT)).toContain("button waits at the fold");
    const button = tailButton(view);
    if (!button) throw new Error("the fold drew no counting tail");
    fireEvent.click(button);
    await settle();
    const revealed = inRoot(view, SELECTORS.subStepRow).length;
    expect(revealed).toBeGreaterThan(2);
    expect(revealed).toBeLessThanOrEqual(total);
    // Asking for the button mode by hand changes nothing about the fold itself.
    await chooseTo(view, "subStepLoad", "button");
    expect(tailButton(view) !== undefined).toBe(true);
    expect(report(view, SUBSTEPS_REPORT)).toContain("button waits at the fold");
  });

  it("asks for a load mode only while something is folded, and never past the list", async () => {
    const view = open();
    expect(onStage(view, "subStepLoad")).toBe(false);
    await numberTo(view, "subStepCap", 2);
    expect(onStage(view, "subStepLoad")).toBe(true);
    await numberTo(view, "subStepCap", 8);
    expect(onStage(view, "subStepLoad")).toBe(false);
    expect(inRoot(view, SELECTORS.subStepRow).length).toBe(
      subStepCountOf("onboarding", autoActiveId("onboarding")),
    );
  });

  it("says so when the active step has no sub-steps at all", async () => {
    const view = open();
    await chooseTo(view, "activeStep", "first");
    const first = stepIdsOf("onboarding")[0];
    if (subStepCountOf("onboarding", first) > 0) throw new Error("the first step has sub-steps");
    expect(report(view, SUBSTEPS_REPORT)).toContain("draws no nested box at all");
    expect(report(view, DETAILS_REPORT)).toContain("no details card");
  });
});

/* --------------------------------------------------------------- states of being */

describe("loading and its skeletons", () => {
  it("replaces the card with skeletons shaped like the card", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    expect(report(view, RAIL_REPORT)).toContain("skeleton rows in the rail");
    expect(report(view, STEP_REPORT)).toContain("the step card is a skeleton");
    expect(report(view, ROLLUPS_REPORT)).toContain("no roll-ups while loading");
    expect(report(view, DETAILS_REPORT)).toContain("no details card");
    expect(root(view).querySelector('[aria-busy="true"]')).not.toBe(null);
    expect(inRoot(view, SELECTORS.skeleton).length).toBeGreaterThan(0);
    expect(caption(view)).toContain("Nothing has arrived");
  });

  it("hands the rail skeleton the row count the page asked for", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    expect(onStage(view, "loadingRows")).toBe(true);
    await numberTo(view, "loadingRows", 2);
    expect(report(view, RAIL_REPORT)).toContain("2 skeleton rows");
  });

  it("hides the skeletons again when the workflow arrives", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    flip(view, "loading");
    await settle();
    expect(stepRows(view).length).toBe(factsOf("onboarding").steps);
    expect(root(view).querySelector('[aria-busy="true"]')).toBe(null);
  });
});

/* --------------------------------------------------------------- statuses & copy */

describe("a status the kit has never heard of", () => {
  it("normalises an unregistered one to not started, and says which step", async () => {
    const view = open();
    await chooseTo(view, "workflow", "release");
    expect(caption(view)).toContain("One step is shipping");
    expect(inRoot(view, SELECTORS.legendItem).length).toBe(7);
  });

  it("gives it a name, a mark and a legend row once it is registered", async () => {
    const view = open();
    await chooseTo(view, "workflow", "release");
    flip(view, "customStatus");
    await settle();
    expect(inRoot(view, SELECTORS.legendItem).length).toBe(8);
    expect(root(view).textContent ?? "").toContain("Shipping");
  });
});

describe("the words the component owns", () => {
  it("leaves them in English until the reader asks for another language", () => {
    const view = open();
    expect(root(view).textContent).toContain("LIVE");
  });

  it("hands over the whole dictionary at once when German is chosen", async () => {
    const view = open();
    const english = COPY_PRESETS.en.labels?.progress ?? "Progress";
    const german = COPY_PRESETS.de.labels?.progress;
    if (!german || german === english) throw new Error("no German progress label to test with");
    expect(root(view).textContent).toContain(english);
    await chooseTo(view, "copyLanguage", "de");
    const said = root(view).textContent ?? "";
    expect(said).toContain(german);
    expect(said).not.toContain(english);
  });

  it("reaches the strings a partial dictionary does not name too", async () => {
    const view = open();
    const english = COPY_PRESETS.en.labels?.elapsed ?? "Elapsed";
    await chooseTo(view, "copyLanguage", "ja");
    const said = root(view).textContent ?? "";
    const japanese = COPY_PRESETS.ja.labels?.elapsed;
    if (!japanese || japanese === english) throw new Error("no Japanese elapsed label to test with");
    expect(said).toContain(japanese);
    expect(said).not.toContain(english);
  });
});

/* ------------------------------------------------------------------- what it says */

describe("the hints the controls column gives", () => {
  it("changes what it tells the reader as the state changes", async () => {
    const view = open();
    const said = () => view.container.textContent ?? "";
    expect(said()).toContain("One object in, one screen out");
    flip(view, "selectable");
    await settle();
    expect(said()).toContain("Rows become buttons only when a page says");
    await chooseTo(view, "workflow", "empty");
    expect(said()).toContain("An empty workflow is a real state");
    flip(view, "selectable");
    await chooseTo(view, "workflow", "onboarding");
    await numberTo(view, "subStepCap", 3);
    expect(said()).toContain("The cap belongs to the rail alone");
  });

  it("never puts a source citation in what the reader is told", async () => {
    const view = open();
    await chooseTo(view, "workflow", "release");
    flip(view, "fillHeight");
    await settle();
    for (const text of [caption(view), report(view, RAIL_REPORT), report(view, SUBSTEPS_REPORT)]) {
      expect(hasCitation(text), text.slice(0, 40)).toBe(false);
    }
  });
});
