/**
 * The coordinator behind `ContentActions actionsWidth="stable"`. The row's
 * stylesheet spends three custom properties; these tests are about who writes
 * them and when, because the invariant the row depends on — the row's box never
 * moves — holds only if `--ca-pool` always covers the reveal in flight and
 * `--ca-base` always says what the row costs with nothing revealed. Both are
 * readings, and a reading taken while a label is halfway out is the failure this
 * module was rewritten to make impossible.
 *
 * The pool is the widest reading plus `reserveMargin` percent of headroom; the
 * price an action asks for its own label is the reading alone. Keeping those two
 * apart is the second thing these tests hold: a margin that reached the label
 * would stretch the reveal, which is not what was bought.
 */
import { describe, it, expect, beforeEach, beforeAll, afterAll, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import type { CSSProperties, ReactNode } from "react";
import { CONTROL_SPRING_TOKENS } from "../../../../common/theme/springs";
import {
  ActionsReserveProvider,
  useActionsReserve,
  useActionsReserveApi,
  type ActionsReserveApi,
} from "./ActionsReserve";

let api: ActionsReserveApi | null = null;
let renders = 0;
/** The observer the row wired up, so a test can make geometry "change". */
let fireResize: (() => void) | null = null;

function Probe({ id }: { id: string }) {
  const lane = useActionsReserveApi();
  return <span data-testid={`probe-${id}`}>{lane?.holds(id) ? "open" : "closed"}</span>;
}

function Row({
  enabled = true,
  margin,
  children,
  style,
}: {
  enabled?: boolean;
  margin?: number;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const reserve = useActionsReserve(enabled, margin);
  api = reserve.api;
  renders += 1;
  return (
    <div
      data-testid="row"
      ref={(node) => { reserve.rowRef.current = node; }}
      style={{ ...reserve.style, ...style }}
    >
      <ActionsReserveProvider api={reserve.api}>
        {children ?? (<><Probe id="a" /><Probe id="b" /></>)}
      </ActionsReserveProvider>
    </div>
  );
}

const rowStyle = (property: string) =>
  (screen.getByTestId("row") as HTMLElement).style.getPropertyValue(property);

/**
 * jsdom lays nothing out, so widths come from `data-w` — which is also how a test
 * hands the row a child whose box is mid-reveal while its pinned renders are not.
 */
const realRect = Element.prototype.getBoundingClientRect;
const rectWith = (width: number): DOMRect => ({
  width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0,
  toJSON: () => ({}),
} as DOMRect);

/** One action as the row sees it: a wrapper, a control, and the pinned pair. */
function Action({ id, closed, open, live }: { id: string; closed: number; open: number; live?: number }) {
  return (
    <div className="eb-action" data-testid={`action-${id}`} data-w={live ?? closed}>
      <button type="button" data-w={live ?? closed}>label</button>
      <span className="eb-measure" aria-hidden="true">
        <span className="eb-measure-inner" data-w={closed}>
          <button type="button">closed</button>
        </span>
        <span className="eb-measure-inner" data-w={open}>
          <button type="button">open</button>
        </span>
      </span>
    </div>
  );
}

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function patched(this: Element) {
    const width = this.getAttribute("data-w");
    return width == null ? realRect.call(this) : rectWith(Number(width));
  };
});

afterAll(() => {
  Element.prototype.getBoundingClientRect = realRect;
});

beforeEach(() => {
  api = null;
  renders = 0;
  fireResize = null;
  class Observing {
    private callback: () => void;
    constructor(callback: () => void) {
      this.callback = callback;
      fireResize = () => this.callback();
    }

    observe(): void {}

    unobserve(): void {}

    disconnect(): void {}
  }
  vi.stubGlobal("ResizeObserver", Observing);
});

describe("useActionsReserve", () => {
  it("is absent when the mode is off", () => {
    render(<Row enabled={false} />);

    expect(api).toBeNull();
    expect(screen.getByTestId("row").getAttribute("style")).toBeNull();
    expect(screen.getByTestId("probe-a").textContent).toBe("closed");
  });

  it("starts at zero rather than at a guess", () => {
    render(<Row />);

    expect(rowStyle("--ca-pool")).toBe("0px");
    expect(rowStyle("--ca-base")).toBe("0px");
  });

  it("holds the widest reveal, not the sum of them", () => {
    render(<Row />);

    // One label at a time, so the row holds the room one reveal costs. Summing
    // them would put the whole expanded row back at rest — the failure this
    // whole module exists to avoid.
    act(() => { api?.report("a", 92); api?.report("b", 38); });
    // 92 is the widest reading; the row parks 10% more than that, its default.
    expect(rowStyle("--ca-pool")).toBe("102px");

    // And each action can ask what its own reveal costs, which is the number it
    // prices its own label track with — the reading, no margin on it. The pool is
    // the widest of them plus the headroom; the price is whichever one is this
    // action's, exactly.
    expect(api?.deltaOf("a")).toBe(92);
    expect(api?.deltaOf("b")).toBe(38);
    expect(api?.deltaOf("c")).toBeNull();

    act(() => { api?.report("b", 140); });
    expect(rowStyle("--ca-pool")).toBe("154px");

    act(() => { api?.forget("b"); });
    expect(rowStyle("--ca-pool")).toBe("102px");
  });

  it("buys headroom on the room, and on nothing else", () => {
    // The room is measured once and then trusted, so it is allowed to be a little
    // generous: a label that turns out wider than it measured — a font swapping in
    // late, a zoom — still opens inside the pinned box. What the margin must not
    // do is reach the label itself, or it stretches the reveal it was meant to
    // protect, and `deltaOf` is the number the control writes back onto its own
    // track.
    const roomAt = (reserveMargin: number) => {
      // One row at a time: `screen` would otherwise find every row this test has
      // mounted and refuse to answer.
      const { unmount } = render(<Row margin={reserveMargin} />);
      act(() => { api?.report("a", 92); });
      const result = { pool: rowStyle("--ca-pool"), price: api?.deltaOf("a") };
      unmount();
      return result;
    };

    expect(roomAt(0)).toEqual({ pool: "92px", price: 92 });      // exactly the widest
    expect(roomAt(10)).toEqual({ pool: "102px", price: 92 });    // the documented default
    expect(roomAt(25)).toEqual({ pool: "115px", price: 92 });
    expect(roomAt(100)).toEqual({ pool: "184px", price: 92 });   // the documented ceiling
    // A percentage nobody meant is no headroom, not a room of `NaNpx` or one
    // wide enough to be a second column.
    expect(roomAt(-20)).toEqual({ pool: "92px", price: 92 });
    expect(roomAt(5000)).toEqual({ pool: "184px", price: 92 });
    expect(roomAt(Number.NaN)).toEqual({ pool: "92px", price: 92 });
  });

  it("widens the room without moving the pin's other half", () => {
    render(
      <Row margin={50}>
        <Action id="a" closed={44} open={120} />
      </Row>,
    );
    // 76 is what this action's own pair measured; the row parks half again on top.
    act(() => { api?.report("a", 76); });

    // The resting span is what the row costs with nothing revealed: measured
    // geometry, so a wish of a percentage cannot inflate it. Only the room grows.
    expect(rowStyle("--ca-base")).toBe("44px");
    expect(rowStyle("--ca-pool")).toBe("114px");
  });

  it("gives the slot to one action at a time", () => {
    render(<Row />);
    act(() => { api?.report("a", 92); api?.report("b", 38); });

    act(() => { api?.claim("a"); });
    expect(screen.getByTestId("probe-a").textContent).toBe("open");
    expect(screen.getByTestId("probe-b").textContent).toBe("closed");

    // The hand-off. The room is one label wide, so a second label out at once is
    // two labels of content in a box built for one — which is why the slot is
    // exclusive rather than counted, and why the row's `safe` packing never has
    // to give up and move the cluster to the other edge.
    act(() => { api?.claim("b"); });
    expect(screen.getByTestId("probe-a").textContent).toBe("closed");
    expect(screen.getByTestId("probe-b").textContent).toBe("open");

    // The curve the width-changing parts ride, held by the row rather than by the
    // control: the room is exactly the widest reveal, so a part that overshoots
    // past its mark has left the room.
    expect(rowStyle("--ca-ease")).toBe(CONTROL_SPRING_TOKENS.precise.easing);
    expect(CONTROL_SPRING_TOKENS.precise.easing).not.toMatch(/1\.[0-9]/);

    act(() => { api?.release("b"); });
    expect(screen.getByTestId("probe-b").textContent).toBe("closed");
  });

  it("releases the slot when the action forgets it", () => {
    render(<Row />);
    act(() => { api?.report("a", 92); api?.claim("a"); });
    expect(screen.getByTestId("probe-a").textContent).toBe("open");

    // Unmounting mid-reveal must not strand the slot on an id that no longer
    // exists — every other action would find the row already spoken for.
    act(() => { api?.forget("a"); });
    expect(screen.getByTestId("probe-a").textContent).toBe("closed");
  });

  it("prices the row from the pinned renders, not from the boxes a reveal moves", () => {
    render(
      <Row>
        <Action id="a" closed={44} open={120} />
        {/* Mid-reveal: this action's own box is 100 wide, its pinned renders are
            still 44 and 120. A row that priced itself off live boxes would
            freeze at 100 and hand the next reveal a room it does not have. */}
        <Action id="b" closed={44} open={157} live={100} />
      </Row>,
    );

    expect(rowStyle("--ca-base")).toBe("88px");
  });

  it("counts what is not a revealing action", () => {
    render(
      <Row>
        <Action id="a" closed={44} open={120} />
        <button type="button" data-w="60">a plain button the caller put here</button>
      </Row>,
    );

    // Room is measured for the row that exists, not for the row of revealable
    // actions the module would prefer: a pin short of the children is content
    // pushed off the row's leading edge, out of reach of its own scroll.
    expect(rowStyle("--ca-base")).toBe("104px");
  });

  it("re-reads the row when its geometry changes", () => {
    render(
      <Row>
        <Action id="a" closed={44} open={120} />
      </Row>,
    );
    expect(rowStyle("--ca-base")).toBe("44px");

    // The label's text changed, so the closed box is wider now. Nothing about the
    // hover has to happen for the row to notice.
    // The row prices a revealing action from its pinned closed render, so that is
    // the box whose geometry changing has to move the pin.
    screen.getByTestId("action-a").querySelector(".eb-measure-inner")
      ?.setAttribute("data-w", "58");
    act(() => { fireResize?.(); });
    expect(rowStyle("--ca-base")).toBe("58px");
  });

  it("settles when the same numbers arrive again", () => {
    render(<Row />);
    act(() => { api?.report("a", 92); api?.claim("a"); });
    const settled = renders;

    // A ResizeObserver that keeps reporting what it already reported — the font
    // that finished loading, the layout that has already settled — must not keep
    // the row re-rendering, or the measurement would feed itself. React may still
    // render a batch once before bailing out of it, so the claim is "one render
    // per batch, not one per report", not "none".
    act(() => {
      for (let index = 0; index < 8; index += 1) api?.report("a", 92);
    });
    expect(renders - settled).toBeLessThanOrEqual(1);

    const beforeClaims = renders;
    act(() => {
      for (let index = 0; index < 8; index += 1) api?.claim("a");
    });
    expect(renders - beforeClaims).toBeLessThanOrEqual(1);

    const beforeReads = renders;
    act(() => {
      for (let index = 0; index < 8; index += 1) fireResize?.();
    });
    expect(renders - beforeReads).toBeLessThanOrEqual(1);

    // And the numbers hold their ground while all that happens.
    expect(rowStyle("--ca-pool")).toBe("102px");
    expect(screen.getByTestId("probe-a").textContent).toBe("open");
  });
});
