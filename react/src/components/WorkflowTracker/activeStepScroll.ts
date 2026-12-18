import { prefersReducedMotion } from "../../theme/Theme";

/**
 * Bringing the run's live position into view.
 *
 * A rail whose active step sits below the fold opens as a bare list: the reader
 * sees step 1 and has to hunt for the one that is actually running. Two of the
 * rail's regions can scroll — the steps `ScrollArea` and the nested sub-step
 * box — and neither one was ever brought to the active row. The only mount
 * scroll this file replaces a need for is the reverse-order tail pin in
 * `WorkflowTimeline`, which shows the newest sub-steps and knows nothing about
 * which step is running.
 *
 * This is `scrollIntoView({ block: "nearest" })` hand-written for one reason:
 * the native call scrolls *every* scrollable ancestor, so mounting a tracker
 * would yank the host's page around. Here only `scrollTop` on an element
 * inside the rail's own shell is ever assigned, and the walk that finds that
 * element cannot leave the shell it started in — containment is the mechanism,
 * not a comment.
 *
 * No React, no state, no measuring of anything the browser has not already
 * laid out: it is a pure DOM routine so it can be tested as one, and so the
 * rail's effect is a two-line trigger rather than an owner of scroll maths.
 */

export interface ScrollToActiveOptions {
  /**
   * `"auto"` (default) is instant — a mount that smooth-scrolls is a mount that
   * moves twice, once here and once when the sub-step box applies its cap.
   * `"smooth"` is a host's explicit request and is honoured unless
   * `prefers-reduced-motion` says otherwise.
   */
  behavior?: "auto" | "smooth";
}

/**
 * A row one pixel out of view is not worth a scroll, and a sub-pixel rect
 * rounding must not make the rail twitch on every mount. The same slop decides
 * whether a region scrolls at all: a lone pixel of overflow is rounding, not a
 * tail to reveal.
 */
const SLOP_PX = 1;

/** The `li` of the step the workflow is on — the same `aria-current` a screen
 *  reader is told, so the selector and the accessibility contract cannot drift
 *  apart without one of them being visibly wrong. */
const ACTIVE_STEP_ROW = 'li[aria-current="step"]';

/** The sub-step row that is live. `WorkflowTimeline` stamps the status on the
 *  row for the same two statuses that make its label bold, so the bold reading
 *  and the scroll target are one decision made once. A `data` attribute rather
 *  than a class: nothing to safelist, no rule for the CSS contract to demand. */
const LIVE_SUB_STEP = "[data-workflow-substep-live]";
const RUNNING_SUB_STEP = '[data-workflow-substep-live="running"]';

const isOverflowYScrollable = (el: HTMLElement): boolean => {
  const { overflowY } = getComputedStyle(el);
  return overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
};

/**
 * Can this element actually move? `ScrollArea`'s viewport is a scrollport by
 * contract — its overflow lives in a Tailwind class, which a headless
 * environment (and any host that strips it) never resolves — so the element the
 * kit stamped itself is trusted, and everything else has to prove it through
 * computed style. Either way the content still has to overflow: "there is
 * scroll on load" is the caller's condition, and a region whose content fits
 * has nothing to reveal.
 */
const isScrollableY = (el: HTMLElement): boolean => {
  const isKitScrollport = el.getAttribute("data-slot") === "scrollarea-viewport";
  if (!isKitScrollport && !isOverflowYScrollable(el)) return false;
  return el.scrollHeight - el.clientHeight > SLOP_PX;
};

/**
 * The nearest element between `el` and `root` that can move — and never
 * anything outside `root`. Walking parents without that bound is exactly how a
 * "scroll the list" routine ends up scrolling the page, so `root` is not a
 * nicety: the sub-step pass hands in the active step's own `li` and therefore
 * cannot escape it.
 */
const nearestScrollableAncestor = (
  el: HTMLElement,
  root: HTMLElement,
): HTMLElement | null => {
  for (
    let node = el.parentElement;
    node && root.contains(node);
    node = node.parentElement
  ) {
    if (isScrollableY(node)) return node;
    if (node === root) return null;
  }
  return null;
};

/**
 * Move `target` into `viewport` by the smallest distance that makes it wholly
 * visible — the `block: "nearest"` reading. Only the offending edge is paid
 * for; when both are out, which means the row is taller than the region,
 * aligning the head is what keeps the row's label and status node on screen.
 * Returns whether it moved, so callers (and tests) can tell a no-op from a
 * scroll.
 */
const scrollNearest = (
  viewport: HTMLElement,
  target: HTMLElement,
  behavior: "auto" | "smooth",
): boolean => {
  const rect = target.getBoundingClientRect();
  // An element with no layout has no position to bring into view: 0×0 is the
  // browser saying "not rendered" (a collapsed rail's hidden branch, a
  // skeleton that has not been swapped out), not "parked at the top".
  if (rect.width === 0 && rect.height === 0) return false;

  const vpRect = viewport.getBoundingClientRect();
  const above = vpRect.top - rect.top;
  const below = rect.bottom - vpRect.bottom;
  const delta = above > SLOP_PX ? -above : below > SLOP_PX ? below : 0;
  if (!delta) return false;

  const top = viewport.scrollTop + delta;
  // `scrollTo` is the only way to ask for a smooth glide, and a headless
  // environment may not have it — an instant move is the right answer there,
  // and always the right answer under `prefers-reduced-motion`.
  if (
    behavior === "smooth" &&
    typeof viewport.scrollTo === "function" &&
    !prefersReducedMotion()
  ) {
    viewport.scrollTo({ top, behavior: "smooth" });
  } else {
    viewport.scrollTop = top;
  }
  return true;
};

/** The one move this routine ever makes: `target` into its nearest scrollable
 *  ancestor that is still inside `root`. */
const scrollWithin = (
  root: HTMLElement,
  target: HTMLElement,
  behavior: "auto" | "smooth",
): boolean => {
  const viewport = nearestScrollableAncestor(target, root);
  return viewport ? scrollNearest(viewport, target, behavior) : false;
};

export const findActiveStepRow = (
  root: HTMLElement,
): HTMLElement | null =>
  root.querySelector<HTMLElement>(ACTIVE_STEP_ROW);

/** The live sub-step of a step row, preferring the one that is `running`: a
 *  run that reports two in-flight rows should still land on the one that is
 *  actually progressing. */
export const findLiveSubStepRow = (
  stepRow: HTMLElement,
): HTMLElement | null =>
  stepRow.querySelector<HTMLElement>(RUNNING_SUB_STEP) ??
  stepRow.querySelector<HTMLElement>(LIVE_SUB_STEP);

/**
 * The nested pass on its own, contained by the step row that owns the box.
 * `WorkflowTimeline` calls this once the box's capped height has actually
 * landed: the cap is measured on one commit and applied on the next, so a
 * scroll asked on the first one is told "this region cannot move" and does
 * nothing — the silent failure the mount scroll exists to avoid. Asking again
 * is cheap because the pass is idempotent.
 */
export const scrollLiveSubStepIntoView = (
  stepRow: HTMLElement | null | undefined,
  options: ScrollToActiveOptions = {},
): boolean => {
  if (!stepRow) return false;
  const liveRow = findLiveSubStepRow(stepRow);
  if (!liveRow) return false;
  // Contained by the step row, not the rail: a nested box that cannot scroll
  // must not send the walk upward into the steps viewport — that one has
  // already had its turn — or out of the card and into the page.
  return scrollWithin(stepRow, liveRow, options.behavior ?? "auto");
};

/**
 * Brings the active step into its own viewport — the steps `ScrollArea`, and
 * nothing deeper. The nested box is deliberately NOT touched here: it belongs
 * to `WorkflowTimeline`, which owns when it may move (only until the reader
 * scrolls it, and only once its cap has landed). The rail scrolls the rail; the
 * box scrolls itself, and neither reaches into the other's region.
 *
 * Idempotent — a second call once the layout settles is a no-op when the first
 * one worked — which is what lets the rail fire on commit and again on the next
 * frame without the two passes fighting.
 */
export const scrollActiveStepIntoView = (
  root: HTMLElement | null | undefined,
  options: ScrollToActiveOptions = {},
): boolean => {
  if (!root) return false;
  const stepRow = findActiveStepRow(root);
  if (!stepRow) return false;
  return scrollWithin(root, stepRow, options.behavior ?? "auto");
};

/**
 * Both regions in one call: the step into the rail's viewport, then the row the
 * run is on into the box inside it. This is what the imperative
 * `scrollToActive()` does — an explicit ask from a host outranks the box's
 * reader preference, whereas the rail's own follower does not get to move it.
 *
 * The nested pass goes last and cannot undo the first: a step row the rail just
 * aligned is not moved by what happens inside it. Both passes are idempotent.
 */
export const revealActiveStep = (
  root: HTMLElement | null | undefined,
  options: ScrollToActiveOptions = {},
): boolean => {
  if (!root) return false;
  const stepRow = findActiveStepRow(root);
  if (!stepRow) return false;
  const behavior = options.behavior ?? "auto";
  const moved = scrollWithin(root, stepRow, behavior);
  return scrollLiveSubStepIntoView(stepRow, { behavior }) || moved;
};
