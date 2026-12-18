/**
 * The arithmetic behind `ContentActions actionsWidth="stable"`.
 *
 * A row of `ExpandableButton`s grows every time one reveals its label, and the
 * width comes out of the content beside it: the title rewraps, the description
 * changes its line count, all because of where the cursor happens to be. The fix
 * is to pin the row at `its resting width + the widest single reveal` and let a
 * reveal spend the room that is already parked there, so the row has one width
 * and the content beside it stops reacting to the cursor.
 *
 * CSS cannot produce that number — `max(Δᵢ)` over N in-flow labels is not
 * expressible, and no formula derived in JS would know the label's font,
 * letter-spacing, gap, padding or the caller's own classes. So each revealing
 * action measures a pair of its own pinned renders — closed and open — and
 * reports the difference, this module keeps the largest of them (the pool), and
 * the row's own resting width is read off the row: whatever is in it, priced from
 * the geometry a reveal does not move.
 *
 * The pool carries `reserveMargin` percent of headroom on that widest reading —
 * ten of them by default — because it is measured once and then trusted for the
 * life of the row, and a room a little too big is a far smaller mistake than one a
 * pixel too small. The headroom stops at the row: an action prices its own label
 * off the reading, never off the room, so a reveal is never stretched by a number
 * nobody measured.
 *
 * Two rules keep the pinned box honest, and a browser found both of them:
 *
 *  1. One action reveals at a time — what the slot below enforces. The room holds
 *     one label, so two out at once costs two and the row's children overflow the
 *     box the pool was sized for.
 *  2. Nothing that changes width may arrive past its mark — which is why the row
 *     lends its easing to the label (`--ca-ease`, see `RESERVE_EASING`). The room
 *     is the widest reveal plus its headroom, so an overshoot past it puts the
 *     overflow on the side nothing can scroll back to.
 *
 * The row held its width a different way until now: a `padding-inline-start` of
 * the pool gave `--ca-open` back as the label track took it, same duration, same
 * curve, and the two cancelled frame for frame. That held while both transitions
 * agreed, which they stopped doing the moment a second reveal started while the
 * first label was still closing — the claim restarts the padding's clock and not
 * the closing label's, and the browser measured four pixels of the description
 * moving at exactly the moment a reader is watching. A pinned box has no second
 * mover to fall out of step with: nothing the labels do can change the row's
 * width, so the arithmetic lives here and the cancellation is gone.
 *
 * Spec: docs/superpowers/specs/2026-12-02-content-actions-stable-actions-width-design.md
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { CONTROL_SPRING_TOKENS } from "../../../../common/theme/springs";
import {
  CONTENT_ACTIONS_RESERVE_MARGIN_DEFAULT,
  CONTENT_ACTIONS_RESERVE_MARGIN_MAX,
} from "../../../../common/components/contentActions";

/** What each revealable action costs to open, as a px amount, by lane id. */
type Deltas = ReadonlyMap<string, number>;

const NO_DELTAS: Deltas = new Map();

export interface ActionsReserveApi {
  /** Take the reveal slot; the previous holder closes when it notices. */
  claim(id: string): void;
  /** Give the slot up, if still held. Called when the action really closes. */
  release(id: string): void;
  /** Whether this action holds the slot. The reveal is gated on it. */
  holds(id: string): boolean;
  /**
   * What this action's reveal costs, as published by its own pinned renders, or
   * `null` before it has been measured. The action writes it back onto itself as
   * `--_eb-cols-open` so its label grows to exactly the width the row has room
   * for — see the note above `useActionReserveMeasure`.
   */
  deltaOf(id: string): number | null;
  /**
   * Publish this action's cost of revealing, read from its own pinned renders.
   * The row's room is the largest of these, so an unmeasured action is not a
   * row that has been handed a reveal it holds no room for.
   */
  report(id: string, delta: number): void;
  /** Drop this action from the pool — unmount, or it stopped being revealable. */
  forget(id: string): void;
}

/**
 * The curve the width-changing parts of a reveal move on, which is not the curve
 * the control does.
 *
 * Every other part of the reveal may overshoot — the icon pops past its resting
 * scale, the shadow deepens — because none of them can move anything else: a
 * transform belongs to its own element. A width is different. It is shared with
 * the room the row parked, and the room is exactly the widest reveal, so a width
 * that arrives early is a reveal that has left the box: the row packs its
 * children to the trailing edge, and content pushed past the leading one is out
 * of reach of its own `overflow-x-auto`. `precise` is the kit's own no-overshoot
 * curve, so the room is never asked to hold more than it holds, and the control's
 * own `spring` keeps deciding how the parts that cannot reflow anything feel.
 */
const RESERVE_EASING = CONTROL_SPRING_TOKENS.precise.easing;

const ActionsReserveContext = createContext<ActionsReserveApi | null>(null);

const px = (value: string): number => Number.parseFloat(value) || 0;

/**
 * What the row costs with nothing revealed: its children side by side — gaps
 * included, because the row lays its children out with `gap` — plus its own
 * padding and border, which `flex-basis` is measured inside of.
 *
 * A revealing action is priced from its pinned closed render, not from its own
 * box: the live box is the thing a reveal moves, and a span caught mid-spring
 * would freeze the row at a number a label was only halfway through taking.
 * Everything else in the row — a plain button, a divider, a control that only
 * reveals on press — does not move, so its box can be read directly. Rounded up:
 * a row a hair too generous is invisible, one a hair tight is the overflow this
 * module exists to prevent.
 */
function restingSpan(el: HTMLElement): number {
  const style = getComputedStyle(el);
  const children = Array.from(el.children) as HTMLElement[];
  let span = (children.length - 1) * (px(style.columnGap) || 0);
  children.forEach((child) => {
    // The closed half of the pinned pair, which is the first of the two and the
    // same box the action's own Δ is measured from: one authority for both
    // numbers, so the room and the price of the reveal cannot disagree.
    const pinned = child.classList.contains("eb-action")
      ? child.querySelector<HTMLElement>(".eb-measure-inner")
      : null;
    span += (pinned ?? child).getBoundingClientRect().width;
  });
  return Math.ceil(
    span
    + px(style.paddingInlineStart)
    + px(style.paddingInlineEnd)
    + px(style.borderInlineStartWidth)
    + px(style.borderInlineEndWidth),
  );
}

/**
 * The row's side of the contract: collect the actions' measurements, keep one
 * reveal in flight, freeze the row's box, and hand back the inline custom
 * properties the stylesheet spends. Returns a null api when the mode is off,
 * which is how every consumer knows to render exactly what it rendered before.
 *
 * `reserveMargin` is the percentage of headroom on the room: the widest reveal,
 * times `1 + reserveMargin / 100`, rounded up once. It belongs here rather than in
 * the stylesheet because it is arithmetic on a measurement — and because the
 * control's own price deliberately does *not* carry it: the label grows to what it
 * measured, and the margin only ever sits empty ahead of the cluster.
 *
 * Attach `rowRef` to the element the `style` goes on: the row's own resting width
 * can only be read from the row.
 */
export function useActionsReserve(
  enabled: boolean,
  reserveMargin: number = CONTENT_ACTIONS_RESERVE_MARGIN_DEFAULT,
): {
  api: ActionsReserveApi | null;
  style: CSSProperties | undefined;
  rowRef: RefObject<HTMLElement | null>;
  reservedWidth: number;
} {
  const [deltas, setDeltas] = useState<Deltas>(NO_DELTAS);
  const [holder, setHolder] = useState<string | null>(null);
  const [base, setBase] = useState(0);
  const rowRef = useRef<HTMLElement | null>(null);

  // Bail-out on equality, so a ResizeObserver that keeps reporting the same
  // numbers costs nothing and cannot loop.
  const report = useCallback<ActionsReserveApi["report"]>((id, delta) => {
    setDeltas((previous) => {
      if (previous.get(id) === delta) return previous;
      const next = new Map(previous);
      next.set(id, delta);
      return next;
    });
  }, []);

  const forget = useCallback<ActionsReserveApi["forget"]>((id) => {
    setDeltas((previous) => {
      if (!previous.has(id)) return previous;
      const next = new Map(previous);
      next.delete(id);
      return next;
    });
    setHolder((current) => (current === id ? null : current));
  }, []);

  const api = useMemo<ActionsReserveApi | null>(() => (enabled
    ? {
      claim: (id) => setHolder((current) => (current === id ? current : id)),
      release: (id) => setHolder((current) => (current === id ? null : current)),
      // Read at the consumer's render, so a hand-off re-renders the loser closed.
      holds: (id) => holder === id,
      deltaOf: (id) => deltas.get(id) ?? null,
      report,
      forget,
    }
    : null), [enabled, deltas, holder, report, forget]);

  // The frozen box. Every reading comes from geometry a reveal does not move, so
  // the number is the same whether or not anything is revealing, and the
  // observer's equality bail keeps it from ever being written twice. `deltas` is
  // a dependency because an action appearing is an action reporting: it is how a
  // newly mounted child gets observed.
  useLayoutEffect(() => {
    const el = rowRef.current;
    if (!enabled || !el) return undefined;
    const seen = new Set<Element>();
    let observer: ResizeObserver | null = null;
    // The observer is built from `read`, so `read` reaches it through this: a row
    // with no `ResizeObserver` in it still gets its one reading, it just never
    // gets another.
    const observe = (target: Element) => {
      if (seen.has(target)) return;
      seen.add(target);
      observer?.observe(target);
    };
    const read = () => {
      const next = restingSpan(el);
      setBase((previous) => (previous === next ? previous : next));
      for (const target of Array.from(el.children)) observe(target);
      for (const target of Array.from(el.querySelectorAll(".eb-measure-inner"))) observe(target);
    };
    if (typeof ResizeObserver !== "undefined") observer = new ResizeObserver(read);
    read();
    return () => observer?.disconnect();
  }, [enabled, deltas]);

  if (!enabled) return { api: null, style: undefined, rowRef, reservedWidth: 0 };

  // A percentage the caller cannot have meant — `NaN` from an unparsed field, an
  // Infinity from a division somewhere upstream — is no margin at all, not a room
  // of `NaNpx`. The ceiling is the documented clamp: past it, the row is empty on
  // purpose and asking.
  const percent = Number.isFinite(reserveMargin)
    ? Math.min(CONTENT_ACTIONS_RESERVE_MARGIN_MAX, Math.max(0, reserveMargin))
    : 0;
  let widest = 0;
  deltas.forEach((delta) => {
    if (delta > widest) widest = delta;
  });
  // One rounding, at the end: a room a hair too generous is invisible, one a hair
  // too tight is the overflow this module exists to prevent.
  const pool = Math.ceil(widest * (1 + percent / 100));

  return {
    api,
    reservedWidth: base + pool,
    style: {
      "--ca-base": `${base}px`,
      "--ca-pool": `${pool}px`,
      "--ca-ease": RESERVE_EASING,
    } as CSSProperties,
    rowRef,
  };
}

/** Wraps the actions so they can reach the pool. Adds no element of its own. */
export function ActionsReserveProvider({
  api,
  children,
}: {
  api: ActionsReserveApi | null;
  children?: ReactNode;
}) {
  return <ActionsReserveContext.Provider value={api}>{children}</ActionsReserveContext.Provider>;
}

/** The action's side of the contract. `null` means there is no row to reserve. */
export function useActionsReserveApi(): ActionsReserveApi | null {
  return useContext(ActionsReserveContext);
}

export interface ActionReserveMeasureOptions {
  api: ActionsReserveApi | null;
  /** Stable identity for this action within its row (`useId()`). */
  id: string;
  /** The pinned-closed render: what this action's box costs with nothing revealed. */
  closedRef: RefObject<HTMLElement | null>;
  /** The pinned-open render: the same box with its label out. */
  openRef: RefObject<HTMLElement | null>;
  /** False when this action cannot reveal on the pointer at all. */
  enabled: boolean;
}

/**
 * Measure this action's cost of revealing and publish it: once synchronously, so
 * the pool is right before first paint, and from then on whenever either pinned
 * render changes size — a font swap, a renamed label, a different `size`.
 *
 * Both boxes are pinned renders rather than the live control, and that is the
 * whole care of this hook. The control's own box is the thing a reveal moves:
 * read during the spring, it reports whatever fraction of the label has painted
 * so far, which prices the pool at a mid-flight number — measured in a browser,
 * 11px of a 71px reveal, settling to 0 once the label was fully out. The row then
 * holds a room sized for a reveal nobody asked for while another one overflows
 * it, which is exactly the reflow this module exists to prevent. Two pinned boxes
 * cannot be caught mid-animation, so the reported Δ is the same number whether or
 * not anything is revealing, and the ResizeObserver only ever watches geometry
 * that is not moving.
 */
export function useActionReserveMeasure({
  api,
  id,
  closedRef,
  openRef,
  enabled,
}: ActionReserveMeasureOptions): void {
  // The api identity changes with every lane change; the measurement must not
  // reconnect on each hover, so the effect reads it through a live reference.
  const apiRef = useRef(api);
  apiRef.current = api;

  useLayoutEffect(() => {
    const lane = apiRef.current;
    if (!enabled || !lane) {
      lane?.forget(id);
      return;
    }
    const measure = () => {
      const closed = closedRef.current;
      const open = openRef.current;
      if (!closed || !open) return;
      // Rounded up: a pool a hair too generous is invisible, one a hair too
      // tight is the overflow this whole module exists to prevent.
      const delta = Math.max(
        0,
        Math.ceil(open.getBoundingClientRect().width - closed.getBoundingClientRect().width),
      );
      lane.report(id, delta);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    if (closedRef.current) observer.observe(closedRef.current);
    if (openRef.current) observer.observe(openRef.current);
    return () => observer.disconnect();
  }, [enabled, id, closedRef, openRef]);

  useEffect(() => () => { apiRef.current?.forget(id); }, [id]);
}
