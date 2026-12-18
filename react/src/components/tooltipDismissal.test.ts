import { describe, it, expect, vi, afterEach } from "vitest";
import {
  createTooltipDismissal,
  type TooltipDismissal,
  type TooltipDismissReason,
} from "../../../common/tooltip/dismissal";

/*
 * The module binds to the PointerEvent stream when the host has it and to the
 * mouse fallback otherwise; the tests dispatch the stream the module actually
 * listens to, mirroring that branch instead of betting on which one jsdom is
 * in today.
 */
const SUPPORTS_POINTER = "PointerEvent" in window;
const DOWN = SUPPORTS_POINTER ? "pointerdown" : "mousedown";
const MOVE = SUPPORTS_POINTER ? "pointermove" : "mousemove";

const nets: TooltipDismissal[] = [];
afterEach(() => {
  nets.forEach((net) => net.detach());
  nets.length = 0;
  vi.restoreAllMocks();
  delete (document as unknown as Record<string, unknown>).hidden;
  document.body.innerHTML = "";
});

const rectOf = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
  width,
  height,
  x: left,
  y: top,
  toJSON: () => ({}),
});

const anchorIn = (tag = "button"): HTMLElement => {
  const el = document.createElement(tag);
  document.body.appendChild(el);
  return el;
};

/** A net attached and ready; returns the reasons it reported. */
const attachNet = (
  getAnchor: () => Element | null,
  pointerOwned = true,
  slop?: number,
): TooltipDismissReason[] => {
  const calls: TooltipDismissReason[] = [];
  const net = createTooltipDismissal({
    getAnchor,
    isPointerOwned: () => pointerOwned,
    onDismiss: (reason) => calls.push(reason),
    ...(slop !== undefined ? { slop } : {}),
  });
  nets.push(net);
  net.attach();
  return calls;
};

// Dispatched from a node inside the document so the window-level capture
// listeners are met on the way down, exactly as a real pointer event meets
// them.
const dispatchDown = () => {
  document.body.dispatchEvent(new Event(DOWN, { bubbles: true }));
};

const dispatchMove = (x: number, y: number, pointerType?: string) => {
  const ev = new Event(MOVE, { bubbles: true });
  Object.assign(ev, { clientX: x, clientY: y });
  if (pointerType !== undefined) Object.assign(ev, { pointerType });
  document.body.dispatchEvent(ev);
};

const stubRect = (rect: Partial<DOMRect>) =>
  vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue(rect as DOMRect);

describe("createTooltipDismissal", () => {
  it("dismisses on window blur — the alt-tab stuck-tooltip case", () => {
    const calls = attachNet(() => anchorIn());
    window.dispatchEvent(new Event("blur"));
    expect(calls).toEqual(["window-blur"]);
  });

  it("dismisses when the tab goes hidden, not when it merely changes without hiding", () => {
    const calls = attachNet(() => anchorIn());
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(calls).toEqual(["hidden"]);

    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(calls).toEqual(["hidden"]);
  });

  it("dismisses on Escape while the trigger itself holds focus", () => {
    // Capture-phase on document: the keydown reaches the net on its way *down*
    // to the focused trigger, whatever the trigger does with it.
    const calls = attachNet(() => anchorIn());
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(calls).toEqual(["escape"]);
  });

  it("dismisses on any pointerdown, wherever it lands", () => {
    const calls = attachNet(() => anchorIn());
    dispatchDown();
    expect(calls).toEqual(["pointerdown"]);
  });

  it("dismisses when the pointer leaves the anchor rect of a hover-opened tip", () => {
    const anchor = anchorIn();
    stubRect(rectOf(100, 100, 60, 30));
    const calls = attachNet(() => anchor);
    dispatchMove(130, 115); // inside — nothing
    expect(calls).toEqual([]);
    dispatchMove(165, 115); // beyond right + default slop (160 + 4)
    expect(calls).toEqual(["pointer-moved-away"]);
  });

  it("honours the slop at the boundary", () => {
    const anchor = anchorIn();
    stubRect(rectOf(0, 0, 100, 100));
    const calls = attachNet(() => anchor, true, 4);
    dispatchMove(103, 50); // 100 + 3 — inside the slack
    expect(calls).toEqual([]);
    dispatchMove(105, 50); // 100 + 5 — out
    expect(calls).toEqual(["pointer-moved-away"]);
  });

  it("leaves a focus-opened tip alone when the pointer is elsewhere", () => {
    const anchor = anchorIn();
    stubRect(rectOf(0, 0, 60, 30));
    const calls = attachNet(() => anchor, false);
    dispatchMove(500, 500);
    expect(calls).toEqual([]);
  });

  it("ignores touch moves — the pointerdown net owns touch", () => {
    if (!SUPPORTS_POINTER) return; // the fallback stream has no pointerType at all
    const anchor = anchorIn();
    stubRect(rectOf(0, 0, 60, 30));
    const calls = attachNet(() => anchor, true);
    dispatchMove(500, 500, "touch");
    expect(calls).toEqual([]);
  });

  it("dismisses a removed anchor even when the tip is focus-owned", () => {
    // A click that swaps the trigger out from under the tip: no mouse event
    // will ever name it again, so the geometry gate cannot own this check.
    const anchor = anchorIn();
    stubRect(rectOf(0, 0, 60, 30));
    const calls = attachNet(() => anchor, false);
    anchor.remove();
    dispatchMove(30, 15); // inside the old rect — still gone
    expect(calls).toEqual(["anchor-gone"]);
  });

  it("dismisses a disabled anchor, itself or the control inside it", () => {
    const self = anchorIn();
    self.setAttribute("disabled", "");
    const callsSelf = attachNet(() => self);
    dispatchMove(10, 10);
    expect(callsSelf).toEqual(["anchor-disabled"]);

    // The standalone `Tooltip` hangs the tip off a wrapper div while the real
    // control is the disabled button inside it.
    const wrapper = anchorIn("div");
    wrapper.appendChild(anchorIn());
    wrapper.querySelector("button")!.setAttribute("aria-disabled", "true");
    const callsInner = attachNet(() => wrapper);
    dispatchMove(10, 10);
    expect(callsInner).toEqual(["anchor-disabled"]);
  });

  it("detaches for real, and attaching twice does not double-fire", () => {
    const anchor = anchorIn();
    const calls: TooltipDismissReason[] = [];
    const net = createTooltipDismissal({
      getAnchor: () => anchor,
      isPointerOwned: () => true,
      onDismiss: (r) => calls.push(r),
    });
    net.attach();
    net.attach(); // idempotent
    window.dispatchEvent(new Event("blur"));
    expect(calls).toEqual(["window-blur"]);
    net.detach();
    net.detach();
    window.dispatchEvent(new Event("blur"));
    expect(calls).toEqual(["window-blur"]);
  });
});
