import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  findLiveSubStepRow,
  revealActiveStep,
  scrollLiveSubStepIntoView,
  scrollActiveStepIntoView,
} from "./activeStepScroll";

/**
 * The routine is DOM, so it is tested as DOM: a rail-shaped tree with the two
 * regions the real `ScrollArea` renders (`data-slot="scrollarea-viewport"`),
 * rects pinned by hand — jsdom lays nothing out — and `scrollTop` read back as
 * the only visible consequence.
 *
 * The numbers are chosen so a wrong edge, a wrong region or an escaped walk
 * lands on a different value than the right one: every region starts at
 * `scrollTop` 0 and every expected offset is distinct.
 */

interface Rect {
  top: number;
  bottom: number;
}

const rectOf = (el: HTMLElement, { top, bottom }: Rect) => {
  el.getBoundingClientRect = () =>
    ({
      top,
      bottom,
      left: 0,
      right: 240,
      width: 240,
      height: bottom - top,
      x: 0,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
};

/** The two numbers that decide whether an element can move at all. */
const metrics = (el: HTMLElement, clientHeight: number, scrollHeight: number) => {
  Object.defineProperties(el, {
    clientHeight: { configurable: true, value: clientHeight },
    scrollHeight: { configurable: true, value: scrollHeight },
  });
};

const q = (root: ParentNode, selector: string) =>
  root.querySelector<HTMLElement>(selector)!;

/**
 * A rail: the steps viewport holds two rows, the active one carries a nested
 * box of its own. Both regions are the kit's scrollport contract; the numbers
 * each test cares about are set per case.
 */
const build = ({
  subSteps = true,
  liveStatus = "running",
  scrollableBox = true,
}: {
  subSteps?: boolean;
  liveStatus?: string;
  scrollableBox?: boolean;
} = {}) => {
  document.body.innerHTML = `
    <div data-rail>
      <div data-slot="scrollarea-viewport" id="steps">
        <ol>
          <li id="done"><span>Data handling policy</span></li>
          <li id="active" aria-current="step">
            <span>Subprocessor list</span>
            ${
              subSteps
                ? `<div data-slot="scrollarea-viewport" id="box"${scrollableBox ? "" : ' data-unscrollable="1"'}>
                     <ul>
                       <li id="past"><span>Vendor questionnaire</span></li>
                       <li data-workflow-substep-live="in_progress" id="pending"><span>Signature check</span></li>
                       <li data-workflow-substep-live="${liveStatus}" id="live"><span>DPA countersign</span></li>
                     </ul>
                   </div>`
                : ""
            }
          </li>
        </ol>
      </div>
    </div>`;

  const root = q(document, "[data-rail]");
  const steps = q(document, "#steps");
  const active = q(document, "#active");
  const box = q(document, "#box");
  const live = q(document, "#live");
  const pending = q(document, "#pending");

  // Both regions scroll by default; a test that wants a region to sit still
  // makes its content fit instead of lying about its rects.
  metrics(steps, 200, 900);
  rectOf(steps, { top: 0, bottom: 200 });
  rectOf(active, { top: 20, bottom: 120 });
  if (box) {
    metrics(box, scrollableBox ? 60 : 400, 300);
    rectOf(box, { top: 40, bottom: 100 });
    rectOf(live, { top: 120, bottom: 140 });
    rectOf(pending, { top: 110, bottom: 130 });
  }
  return { root, steps, active, box, live, pending };
};

beforeEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("scrollActiveStepIntoView — the steps viewport", () => {
  it("pulls the active step up when its tail hangs below the fold", () => {
    const { root, steps, active } = build({ subSteps: false });
    rectOf(active, { top: 260, bottom: 300 });

    expect(scrollActiveStepIntoView(root)).toBe(true);
    // Only the offending edge is paid for: 300 - 200.
    expect(steps.scrollTop).toBe(100);
  });

  it("pulls the active step down when its head is above the top edge", () => {
    const { root, steps, active } = build({ subSteps: false });
    rectOf(active, { top: -40, bottom: 20 });
    steps.scrollTop = 60;

    expect(scrollActiveStepIntoView(root)).toBe(true);
    // The delta is relative to where the region already sits: 60 - 40.
    expect(steps.scrollTop).toBe(20);
  });

  it("leaves a step that is already wholly visible exactly where it is", () => {
    const { root, steps, active } = build({ subSteps: false });
    rectOf(active, { top: 20, bottom: 60 });

    expect(scrollActiveStepIntoView(root)).toBe(false);
    expect(steps.scrollTop).toBe(0);
  });

  it("does nothing when the rail has no scroll to take", () => {
    const { root, steps, active } = build({ subSteps: false });
    // The whole list fits: "there is scroll on load" is the caller's condition.
    metrics(steps, 900, 900);
    rectOf(active, { top: 260, bottom: 300 });

    expect(scrollActiveStepIntoView(root)).toBe(false);
    expect(steps.scrollTop).toBe(0);
  });

  it("aligns the head of a row taller than the region", () => {
    const { root, steps, active } = build({ subSteps: false });
    rectOf(active, { top: -50, bottom: 400 });
    steps.scrollTop = 120;

    expect(scrollActiveStepIntoView(root)).toBe(true);
    // Both edges are out; the head is what carries the label and the node, so
    // the region pays the head's 50 and not the tail's 200.
    expect(steps.scrollTop).toBe(70);
  });

  it("is a no-op with no active step, and with no rail at all", () => {
    const { root } = build({ subSteps: false });
    q(document, "#active").removeAttribute("aria-current");
    expect(scrollActiveStepIntoView(root)).toBe(false);
    expect(scrollActiveStepIntoView(null)).toBe(false);
    expect(scrollActiveStepIntoView(undefined)).toBe(false);
  });

  it("ignores a row the browser has not laid out", () => {
    const { root, steps, active } = build({ subSteps: false });
    // 0×0 is `display: none`, not a position — scrolling to it is a guess.
    rectOf(active, { top: 0, bottom: 0 });
    active.getBoundingClientRect = () =>
      ({ top: 0, bottom: 0, width: 0, height: 0, left: 0, right: 0, x: 0, y: 0 }) as DOMRect;

    expect(scrollActiveStepIntoView(root)).toBe(false);
    expect(steps.scrollTop).toBe(0);
  });

  it("never reaches past the step row into the box beneath it", () => {
    // The box is the Timeline's to move — it knows when the cap has landed and
    // whether the reader has taken the wheel. The rail's own pass asks for the
    // steps viewport and nothing else, even with a live row begging below it.
    const { root, steps, box } = build();
    rectOf(q(document, "#active"), { top: 260, bottom: 300 });

    expect(scrollActiveStepIntoView(root)).toBe(true);
    expect(steps.scrollTop).toBe(100);
    expect(box.scrollTop).toBe(0);
  });
});

describe("revealActiveStep — both regions in one call", () => {
  it("brings the running sub-step into the nested box as well", () => {
    const { root, steps, box } = build();
    rectOf(q(document, "#live"), { top: 120, bottom: 140 });

    expect(revealActiveStep(root)).toBe(true);
    // The nested box moves by its own tail's overflow: 140 - 100.
    expect(box.scrollTop).toBe(40);
    // …and the steps viewport, which already showed the whole row, did not.
    expect(steps.scrollTop).toBe(0);
  });

  it("prefers the running row when an in-progress one sits nearer", () => {
    const { root, box, live, pending } = build();
    // The in-progress row is the closer offender (20 past the bottom edge);
    // if the routine settled for it, the box would stop at 20.
    rectOf(pending, { top: 100, bottom: 120 });
    rectOf(live, { top: 130, bottom: 150 });

    expect(revealActiveStep(root)).toBe(true);
    expect(findLiveSubStepRow(q(document, "#active"))?.id).toBe("live");
    expect(box.scrollTop).toBe(50);
  });

  it("leaves a visible live sub-step alone", () => {
    const { root, box } = build();
    rectOf(q(document, "#live"), { top: 50, bottom: 70 });

    expect(revealActiveStep(root)).toBe(false);
    expect(box.scrollTop).toBe(0);
  });

  it("will not escape its step row to scroll something outside it", () => {
    // The live row hangs below BOTH the nested box and the steps viewport, so
    // a sub-step pass that escaped its `li` would scroll the steps viewport by
    // 120. It is contained by the row, so only the box moves.
    const { root, steps, box, active } = build();
    rectOf(active, { top: 100, bottom: 190 });
    rectOf(box, { top: 120, bottom: 180 });
    rectOf(q(document, "#live"), { top: 300, bottom: 320 });

    expect(revealActiveStep(root)).toBe(true);
    expect(box.scrollTop).toBe(140);
    expect(steps.scrollTop).toBe(0);
  });

  it("leaves the page alone", () => {
    const { root, steps, active } = build({ subSteps: false });
    rectOf(active, { top: 260, bottom: 300 });
    metrics(document.documentElement, 400, 5000);
    const scrollTo = vi.fn();
    window.scrollTo = scrollTo;

    expect(scrollActiveStepIntoView(root)).toBe(true);
    expect(steps.scrollTop).toBe(100);
    expect(document.documentElement.scrollTop).toBe(0);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("scrollLiveSubStepIntoView — the nested pass on its own", () => {
  it("moves only the box, never the steps viewport above it", () => {
    const { steps, box, active } = build();
    // The step row is itself below the fold. Only the nested pass is being
    // asked for — the Timeline calls it this way after the box's cap lands —
    // so the steps viewport has to stay exactly where the rail left it.
    rectOf(active, { top: 300, bottom: 340 });
    rectOf(q(document, "#live"), { top: 130, bottom: 150 });

    expect(scrollLiveSubStepIntoView(active)).toBe(true);
    expect(box.scrollTop).toBe(50);
    expect(steps.scrollTop).toBe(0);
  });

  it("is a no-op without a step row, and without a live row in it", () => {
    const { active } = build();
    expect(scrollLiveSubStepIntoView(null)).toBe(false);
    expect(scrollLiveSubStepIntoView(undefined)).toBe(false);
    q(document, "#live").removeAttribute("data-workflow-substep-live");
    q(document, "#pending").removeAttribute("data-workflow-substep-live");
    expect(scrollLiveSubStepIntoView(active)).toBe(false);
  });
});

describe("scrollActiveStepIntoView — motion", () => {
  it("glides only when asked, and only when the browser will do it", () => {
    const { root, steps, active } = build({ subSteps: false });
    rectOf(active, { top: 260, bottom: 300 });
    const scrollTo = vi.fn();
    steps.scrollTo = scrollTo;

    scrollActiveStepIntoView(root);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(steps.scrollTop).toBe(100);

    steps.scrollTop = 0;
    scrollActiveStepIntoView(root, { behavior: "smooth" });
    expect(scrollTo).toHaveBeenCalledWith({ top: 100, behavior: "smooth" });
    expect(steps.scrollTop).toBe(0);
  });

  it("takes the instant path under prefers-reduced-motion", () => {
    const { root, steps, active } = build({ subSteps: false });
    rectOf(active, { top: 260, bottom: 300 });
    vi.spyOn(window, "matchMedia").mockImplementation(
      () => ({ matches: true, media: "" }) as MediaQueryList,
    );
    const scrollTo = vi.fn();
    steps.scrollTo = scrollTo;

    scrollActiveStepIntoView(root, { behavior: "smooth" });
    expect(scrollTo).not.toHaveBeenCalled();
    expect(steps.scrollTop).toBe(100);
  });
});
