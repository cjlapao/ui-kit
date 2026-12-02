/**
 * The coordinator behind `ContentActions actionsWidth="stable"`. The row's
 * stylesheet spends four custom properties; these tests are about who writes
 * them and when, because the invariant the row depends on — the row's box never
 * moves — holds only if `--ca-open` always names the action that is revealing and
 * `--ca-pool` always covers it.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { CONTROL_SPRING_TOKENS } from "../../../../common/theme/springs";
import {
  ActionsReserveProvider,
  useActionsReserve,
  useActionsReserveApi,
  type ActionsReserveApi,
} from "./ActionsReserve";

// What an action reports is its own Δ and how long its reveal takes. Not its
// curve: the row keeps that, because the width it gives back has to arrive on a
// curve that cannot overshoot (§RESERVE_EASING).
const BOUNCY = { duration: "600ms" };
const QUICK = { duration: "200ms" };

let api: ActionsReserveApi | null = null;
let renders = 0;

function Probe({ id }: { id: string }) {
  const lane = useActionsReserveApi();
  return <span data-testid={`probe-${id}`}>{lane?.holds(id) ? "open" : "closed"}</span>;
}

function Row({ enabled = true }: { enabled?: boolean }) {
  const reserve = useActionsReserve(enabled);
  api = reserve.api;
  renders += 1;
  return (
    <div data-testid="row" style={reserve.style}>
      <ActionsReserveProvider api={reserve.api}>
        <Probe id="a" />
        <Probe id="b" />
      </ActionsReserveProvider>
    </div>
  );
}

const rowStyle = (property: string) =>
  (screen.getByTestId("row") as HTMLElement).style.getPropertyValue(property);

describe("useActionsReserve", () => {
  beforeEach(() => {
    api = null;
    renders = 0;
  });

  it("is absent when the mode is off", () => {
    render(<Row enabled={false} />);

    expect(api).toBeNull();
    expect(screen.getByTestId("row").getAttribute("style")).toBeNull();
    expect(screen.getByTestId("probe-a").textContent).toBe("closed");
  });

  it("starts at zero rather than at a guess", () => {
    render(<Row />);

    expect(rowStyle("--ca-pool")).toBe("0px");
    expect(rowStyle("--ca-open")).toBe("0px");
  });

  it("holds the widest reveal, not the sum of them", () => {
    render(<Row />);

    // One label at a time, so the row holds the room one reveal costs. Summing
    // them would put the whole expanded row back at rest — the failure this
    // whole module exists to avoid.
    act(() => { api?.report("a", 92, BOUNCY); api?.report("b", 38, BOUNCY); });
    expect(rowStyle("--ca-pool")).toBe("92px");

    // And each action can ask what its own reveal costs, which is the number it
    // prices its own label track with. The pool is the widest of them; the price
    // is whichever one is this action's.
    expect(api?.deltaOf("a")).toBe(92);
    expect(api?.deltaOf("b")).toBe(38);
    expect(api?.deltaOf("c")).toBeNull();

    act(() => { api?.report("b", 140, BOUNCY); });
    expect(rowStyle("--ca-pool")).toBe("140px");

    act(() => { api?.forget("b"); });
    expect(rowStyle("--ca-pool")).toBe("92px");
  });

  it("spends the pool on whoever holds the slot, on that action's duration", () => {
    render(<Row />);
    act(() => { api?.report("a", 92, BOUNCY); api?.report("b", 38, QUICK); });

    act(() => { api?.claim("a"); });
    expect(rowStyle("--ca-open")).toBe("92px");
    expect(rowStyle("--ca-dur")).toBe("600ms");
    expect(screen.getByTestId("probe-a").textContent).toBe("open");
    expect(screen.getByTestId("probe-b").textContent).toBe("closed");

    // The hand-off: the new holder's own Δ and its own duration, so the padding
    // gives the width back over exactly as long as the new label takes to grow.
    act(() => { api?.claim("b"); });
    expect(rowStyle("--ca-open")).toBe("38px");
    expect(rowStyle("--ca-dur")).toBe("200ms");
    // The curve never moves, because the row owns it: the label track inherits
    // this value rather than the control's spring, so the side that gives and the
    // side that takes cannot disagree about how far along they are. An overshoot
    // on one side and not the other is 11px of reflow at the top of the arc.
    expect(rowStyle("--ca-ease")).toBe(CONTROL_SPRING_TOKENS.precise.easing);
    expect(CONTROL_SPRING_TOKENS.precise.easing).not.toMatch(/1\.[0-9]/);
    expect(screen.getByTestId("probe-a").textContent).toBe("closed");
    expect(screen.getByTestId("probe-b").textContent).toBe("open");

    act(() => { api?.release("b"); });
    expect(rowStyle("--ca-open")).toBe("0px");
    expect(screen.getByTestId("probe-b").textContent).toBe("closed");
  });

  it("spends nothing on an action it has not measured", () => {
    render(<Row />);
    act(() => { api?.report("a", 92, BOUNCY); });
    act(() => { api?.claim("b"); });

    // A control mid-measure is a control that cannot reveal yet: 0 keeps the
    // padding at the pool instead of overspending a number nobody read.
    expect(rowStyle("--ca-open")).toBe("0px");
    expect(rowStyle("--ca-pool")).toBe("92px");
  });

  it("releases the slot when the action forgets it", () => {
    render(<Row />);
    act(() => { api?.report("a", 92, BOUNCY); api?.claim("a"); });
    expect(rowStyle("--ca-open")).toBe("92px");

    // Unmounting mid-reveal must not strand the slot on an id that no longer
    // exists — every other action would sit at 0 padding forever.
    act(() => { api?.forget("a"); });
    expect(rowStyle("--ca-open")).toBe("0px");
    expect(screen.getByTestId("probe-a").textContent).toBe("closed");
  });

  it("settles when the same numbers arrive again", () => {
    render(<Row />);
    act(() => { api?.report("a", 92, BOUNCY); api?.claim("a"); });
    const settled = renders;

    // A ResizeObserver that keeps reporting what it already reported — the font
    // that finished loading, the layout that has already settled — must not keep
    // the row re-rendering, or the measurement would feed itself. React may still
    // render a batch once before bailing out of it, so the claim is "one render
    // per batch, not one per report", not "none".
    act(() => {
      for (let index = 0; index < 8; index += 1) api?.report("a", 92, BOUNCY);
    });
    expect(renders - settled).toBeLessThanOrEqual(1);

    const beforeClaims = renders;
    act(() => {
      for (let index = 0; index < 8; index += 1) api?.claim("a");
    });
    expect(renders - beforeClaims).toBeLessThanOrEqual(1);

    // And the numbers hold their ground while all that happens.
    expect(rowStyle("--ca-pool")).toBe("92px");
    expect(rowStyle("--ca-open")).toBe("92px");
    expect(screen.getByTestId("probe-a").textContent).toBe("open");
  });
});
