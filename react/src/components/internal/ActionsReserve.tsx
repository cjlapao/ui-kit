/**
 * The arithmetic behind `ContentActions actionsWidth="stable"`.
 *
 * A row of `ExpandableButton`s grows every time one reveals its label, and the
 * width comes out of the content beside it: the title rewraps, the description
 * changes its line count, all because of where the cursor happens to be. The
 * fix is to hold the row at `Σ resting widths + the widest single reveal`, so
 * the reveal spends room that was already reserved instead of buying more.
 *
 * CSS cannot produce that number — `max(Δᵢ)` over N in-flow labels is not
 * expressible, and no formula derived in JS would know the label's font,
 * letter-spacing, gap, padding or the caller's own classes. So each revealing
 * action measures a pair of its own pinned renders — closed and open — and
 * reports the difference, and this module holds the largest of them (the pool)
 * plus the one fact CSS does need to be told: which action is currently allowed
 * to reveal.
 *
 * The pool is spent, not stacked. While an action reveals, `--ca-open` carries
 * its Δ and the row's `padding-inline-end` shrinks by exactly that much on the
 * same curve the label track grows on, so the two cancel and the row's box never
 * moves. Three things have to be true for that cancellation to be exact, and a
 * browser caught all three one at a time:
 *
 *  1. One action reveals at a time — what the slot below enforces. Two labels
 *     out at once costs two labels of room, not the one the pool holds.
 *  2. Both sides move by the same number, which is why Δ comes back out through
 *     `deltaOf` and sets the label track's opened width instead of leaving it to
 *     `1fr` — a width the row has never seen is a width it cannot match.
 *  3. Both sides ride a curve that cannot overshoot, which is why the row lends
 *     its easing to the label (`--ca-ease`, see `RESERVE_EASING`). On the bouncy
 *     curve the padding overshot while the track — capped by its content's
 *     natural width — could not, and the row opened 11px wide of the label at
 *     the peak: a line of the description, for a frame.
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

/** What one action costs to reveal, and the curve it reveals on. */
interface ActionMeasure {
  /** Open width − resting width, in CSS pixels, rounded up. */
  delta: number;
  duration: string;
}

/** Who may be revealing. The duration follows the holder and survives its collapse. */
interface Lane {
  holder: string | null;
  duration: string;
}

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
   * `--_eb-track-open` so its label grows by exactly the number the row gives
   * back — see the note above `useActionReserveMeasure`.
   */
  deltaOf(id: string): number | null;
  /**
   * Publish this action's cost of revealing, read from its own pinned renders,
   * and how long it takes: the row gives that width back over the same duration
   * the control spends taking it. Not the curve — see `RESERVE_EASING`.
   */
  report(id: string, delta: number, spring: { duration: string }): void;
  /** Drop this action from the pool — unmount, or it stopped being revealable. */
  forget(id: string): void;
}

const NO_MEASURES: ReadonlyMap<string, ActionMeasure> = new Map();
const BOUNCY = CONTROL_SPRING_TOKENS.bouncy;
const IDLE_LANE: Lane = { holder: null, duration: `${BOUNCY.duration}ms` };

/**
 * The curve the reservation moves on, which is not the curve the control does.
 *
 * Every other part of the reveal may overshoot — the icon pops past its resting
 * scale, the label runs up past its mark, the shadow deepens — because none of
 * them can move anything else: a transform belongs to its own element. The width
 * is different. It is shared with the content region, and a width that arrives
 * early is a description that has to decide, for a frame, whether a word still
 * fits. So both halves of this cancellation ride the kit's overshoot-free curve,
 * chosen once here rather than inherited from the control, and the control's own
 * `spring` keeps deciding how the parts that cannot reflow anything feel.
 *
 * This is not a taste call. On the bouncy curve the row's padding sailed past its
 * target while the label's track could not — a grid track stops dead at its
 * content's natural width, padding stops for nothing — and the two were 11px out
 * at the top of the arc, which is a line of the description. `precise` is the
 * kit's own no-overshoot curve, so the two curves are this one curve, on both
 * sides, and the row holds still all the way through.
 */
const RESERVE_EASING = CONTROL_SPRING_TOKENS.precise.easing;

const ActionsReserveContext = createContext<ActionsReserveApi | null>(null);

/**
 * The row's side of the contract: collect the actions' measurements, keep one
 * reveal in flight, and hand back the inline custom properties the stylesheet
 * spends. Returns a null api when the mode is off, which is how every consumer
 * knows to render exactly what it rendered before.
 */
export function useActionsReserve(enabled: boolean): {
  api: ActionsReserveApi | null;
  style: CSSProperties | undefined;
} {
  const [measures, setMeasures] = useState<ReadonlyMap<string, ActionMeasure>>(NO_MEASURES);
  const [lane, setLane] = useState<Lane>(IDLE_LANE);

  // Both updaters bail out on equality, so a ResizeObserver that keeps firing
  // the same numbers costs nothing and cannot loop.
  const report = useCallback<ActionsReserveApi["report"]>((id, delta, spring) => {
    setMeasures((previous) => {
      const current = previous.get(id);
      if (
        current
        && current.delta === delta
        && current.duration === spring.duration
      ) {
        return previous;
      }
      const next = new Map(previous);
      next.set(id, { delta, duration: spring.duration });
      return next;
    });
    setLane((current) => (
      current.holder === id && current.duration !== spring.duration
        ? { ...current, duration: spring.duration }
        : current
    ));
  }, []);

  const forget = useCallback<ActionsReserveApi["forget"]>((id) => {
    setMeasures((previous) => {
      if (!previous.has(id)) return previous;
      const next = new Map(previous);
      next.delete(id);
      return next;
    });
    setLane((current) => (current.holder === id ? { ...current, holder: null } : current));
  }, []);

  const api = useMemo<ActionsReserveApi | null>(() => (enabled
    ? {
      claim: (id) => setLane((current) => {
        const duration = measures.get(id)?.duration ?? current.duration;
        if (current.holder === id && current.duration === duration) return current;
        return { holder: id, duration };
      }),
      release: (id) => setLane((current) => (current.holder === id ? { ...current, holder: null } : current)),
      // Read at the consumer's render, so a hand-off re-renders the loser closed.
      holds: (id) => lane.holder === id,
      deltaOf: (id) => measures.get(id)?.delta ?? null,
      report,
      forget,
    }
    : null), [enabled, measures, lane, report, forget]);

  if (!enabled) return { api: null, style: undefined };

  let pool = 0;
  measures.forEach((measure) => {
    if (measure.delta > pool) pool = measure.delta;
  });
  const opened = lane.holder ? measures.get(lane.holder)?.delta ?? 0 : 0;

  return {
    api,
    style: {
      "--ca-pool": `${pool}px`,
      "--ca-open": `${opened}px`,
      "--ca-dur": lane.duration,
      "--ca-ease": RESERVE_EASING,
    } as CSSProperties,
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
  /** How long this action's reveal takes, so the row gives the width back over
   *  exactly that long. The *curve* is the row's own (`RESERVE_EASING`), because
   *  a width cannot be allowed to overshoot. */
  duration: string;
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
 * 11px of a 71px reveal, settling to 0 once the label was fully out. The row
 * then grew by a whole label while its padding gave back nothing, which is
 * exactly the reflow this module exists to prevent. Two pinned boxes cannot be
 * caught mid-animation, so the reported Δ is the same number whether or not
 * anything is revealing, and the ResizeObserver only ever watches geometry that
 * is not moving.
 */
export function useActionReserveMeasure({
  api,
  id,
  closedRef,
  openRef,
  enabled,
  duration,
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
      // tight is the reflow this whole module exists to prevent.
      const delta = Math.max(
        0,
        Math.ceil(open.getBoundingClientRect().width - closed.getBoundingClientRect().width),
      );
      lane.report(id, delta, { duration });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    if (closedRef.current) observer.observe(closedRef.current);
    if (openRef.current) observer.observe(openRef.current);
    return () => observer.disconnect();
  }, [enabled, id, closedRef, openRef, duration]);

  useEffect(() => () => { apiRef.current?.forget(id); }, [id]);
}
