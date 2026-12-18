import React, { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { SCROLLAREA_LANE_PX, ScrollArea } from "./ScrollArea";

interface TableViewportProps {
  children: React.ReactElement<React.TableHTMLAttributes<HTMLTableElement>>;
  fullHeight?: boolean;
  maxHeight?: string | number;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  guide?: React.ReactNode;
  afterBody?: React.ReactNode;
}

/** Breathing room left at the clip edge when a keyboard reader tabs to a header
 * control that is scrolled out of sight. */
const FOCUS_MARGIN_PX = 8;

/** Separate vertical scrolling from the column header, sharing native column measurements. */
export function TableViewport({ children, fullHeight, maxHeight, viewportRef, onScroll, guide, afterBody }: TableViewportProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const headerTableRef = useRef<HTMLTableElement>(null);
  const bodyTableRef = useRef<HTMLTableElement>(null);

  /**
   * The header and the body are separate scrollers that must share one
   * maximum. The body's is 10px further, because its content pays the overlay
   * bar's lane at the trailing edge and the header's table never sees it; left
   * unequal, the header runs out of road 10px before the body does and its
   * columns sit that far left of the body's at the end of every trip across a
   * wide table. So the header pays it too, under the condition the ScrollArea
   * applies it: while the body scrolls vertically.
   *
   * The writer below only re-reads this on a scroll, where the value comes from
   * the live box — the bar arrives with the rows, and a frame whose height is
   * capped reports no resize for the observer to answer.
   */
  const alignHeaderLane = useCallback(() => {
    const header = headerRef.current;
    const body = viewportRef.current;
    if (!header || !body) return;
    const lane = body.scrollHeight > body.clientHeight + 1 ? `${SCROLLAREA_LANE_PX}px` : "0px";
    // Only when it differs: this runs on every scroll event, and writing a
    // style is what makes the box dirty for the reads that follow it.
    if (header.style.paddingRight !== lane) header.style.paddingRight = lane;
  }, [viewportRef]);

  /**
   * The body is the only thing in here that decides where the pair sits
   * sideways; the header is put where it says.
   *
   * The header used to have a vote. Its own scroll event wrote the body's
   * offset, on the theory that the two are always at the same place — and they
   * are not, they only agree while everything is quiet:
   *
   *  - The header's sideways maximum is the body's minus the overlay bar's lane
   *    until `alignHeaderLane` has been told the body grew a vertical bar. That
   *    call answers to a `ResizeObserver`, and a table whose rows arrive after
   *    the first paint grows its content without growing the frame, so nothing
   *    is observed and the header stays 10px short.
   *  - An engine that lets the wheel move a clipped box — WebKit, which is what
   *    Tauri renders with — moves the header by its own idea of a notch, not
   *    ours.
   *
   * Either way the header then reports a position a little short of the one the
   * wheel had just put the body at, the mirror obeys it, and the reader sees the
   * view step right and back left again: the wheel is smooth, the columns swim,
   * and the last ten pixels flicker. Dragging the bar looked fine because the
   * hand is on the bar and the eye is not on the seam. So the header's scroll
   * event is an answer now, never an input: it is put back where the body is.
   */
  const followBody = useCallback(() => {
    const header = headerRef.current;
    const body = viewportRef.current;
    if (!header || !body) return;
    // As in the wheel below: no range reported is no layout yet, not a header
    // that cannot travel, so the value stands and the browser is left to clamp.
    const max = header.scrollWidth - header.clientWidth;
    const next = max > 0 ? Math.min(body.scrollLeft, max) : body.scrollLeft;
    if (Math.abs(header.scrollLeft - next) >= 0.5) header.scrollLeft = next;
    // The header never scrolls vertically; the body owns that axis outright.
    if (header.scrollTop !== 0) header.scrollTop = 0;
  }, [viewportRef]);

  /**
   * The header is clipped rather than scrollable, so the wheel finds nothing to
   * scroll over it — and it is half the height of a short table, and exactly
   * where the eye is when a reader is working out which column is which. The
   * deltas go to the body instead, axis by axis, and only for as far as the
   * body can actually travel: a table that fits keeps handing the wheel to the
   * page, which is what a reader scrolling past it expects.
   *
   * A React `onWheel` cannot do this — React registers wheel as a passive
   * listener at the root, so `preventDefault` is ignored and the page would
   * scroll as well as the table.
   */
  useEffect(() => {
    const header = headerRef.current;
    const body = viewportRef.current;
    if (!header || !body) return;
    const onWheel = (event: WheelEvent) => {
      // A pinch is the browser's zoom gesture, and a trackpad's is the page's.
      if (event.ctrlKey) return;
      // Some platforms report wheel deltas in lines or pages rather than px.
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? body.clientHeight : 1;
      const dx = (event.shiftKey ? event.deltaY : event.deltaX) * unit;
      const dy = (event.shiftKey ? 0 : event.deltaY) * unit;
      const rangeX = body.scrollWidth - body.clientWidth;
      const rangeY = body.scrollHeight - body.clientHeight;
      // A gesture that is purely sideways, over a table with somewhere sideways
      // to go, is ours whatever the outcome — including at the ends, where the
      // body can take none of it. Passed on there, it went to whatever was
      // clipped under the pointer, and a clipped box the wheel can move is a
      // second opinion on the position. A gesture with a vertical part in it
      // keeps that part: the page scrolls, and the snap-back in the header's
      // scroll handler cleans up anything the engine did to the clipped box.
      const ours = dy === 0 && dx !== 0 && rangeX > 0;
      // As in `followBody`: no range reported is no layout yet, not a table that
      // fits, so the value stands and the browser is left to clamp it.
      const take = (delta: number, position: number, range: number) => {
        const next = Math.max(0, position + delta);
        return range > 0 ? Math.min(next, range) : next;
      };
      const nextX = take(dx, body.scrollLeft, rangeX);
      const nextY = take(dy, body.scrollTop, rangeY);
      const consumedX = nextX - body.scrollLeft;
      const consumedY = nextY - body.scrollTop;
      if (!consumedX && !consumedY && !ours) return;
      if (event.cancelable) event.preventDefault();
      if (consumedX) body.scrollLeft = nextX;
      if (consumedY) body.scrollTop = nextY;
      // The header is moved with the body, not a frame after it: waiting for the
      // scroll event to be dispatched leaves the two tables visibly apart while
      // the wheel is running.
      if (consumedX || consumedY) followBody();
    };
    header.addEventListener("wheel", onWheel, { passive: false });
    return () => header.removeEventListener("wheel", onWheel);
  }, [viewportRef, followBody]);

  /**
   * A header control tabbed to from the keyboard is brought back by moving the
   * body, because that is the scroller allowed to decide the position. Left to
   * itself the browser scrolls the clipped box instead — which is the header
   * taking a vote, and the reason the scroll event above used to obey it.
   */
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const onFocusIn = (event: FocusEvent) => {
      const body = viewportRef.current;
      const table = headerTableRef.current;
      const target = event.target as HTMLElement | null;
      if (!body || !table || !target || !header.contains(target)) return;
      // Both boxes carry whatever offset the header is at, so the difference is
      // the control's place in the table and says nothing about the scroll.
      const box = target.getBoundingClientRect();
      const origin = table.getBoundingClientRect();
      const at = body.scrollLeft;
      const left = box.left - origin.left;
      const right = box.right - origin.left;
      const next = left < at
        ? Math.max(0, left - FOCUS_MARGIN_PX)
        : right > at + body.clientWidth
          ? right - body.clientWidth + FOCUS_MARGIN_PX
          : at;
      if (next !== at) body.scrollLeft = next;
      followBody();
    };
    header.addEventListener("focusin", onFocusIn);
    return () => header.removeEventListener("focusin", onFocusIn);
  }, [viewportRef, followBody]);

  const parts = React.Children.toArray(children.props.children);
  const header = parts.filter((part) => React.isValidElement(part) && part.type === "thead");
  const body = parts.filter((part) => React.isValidElement(part) && part.type === "tbody");
  const columns = parts.filter((part) => React.isValidElement(part) && part.type === "colgroup");
  const hints = columns.flatMap((group) => React.isValidElement<{ children?: React.ReactNode }>(group)
    ? React.Children.toArray(group.props.children).filter(React.isValidElement<{ style?: React.CSSProperties }>) : []);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const head = headerTableRef.current;
    const rows = bodyTableRef.current;
    if (!frame || !head || !rows) return;
    // What the last pass let the frame be. The observer below compares the room
    // against it, so it needs to survive from one callback to the next.
    let lastContainer = 0;
    const room = () => {
      let narrowest = 0;
      for (let el = frame.parentElement; el; el = el.parentElement) {
        const box = el.getBoundingClientRect();
        // A box with no width of its own has no opinion: a hidden example, or one
        // still being laid out. Skipping it leaves `room()` at zero when nothing
        // else decides, and the pass is abandoned rather than measured at nothing.
        if (box.width < 40) continue;
        // Nothing above the frame can be taken on its own word. A chain of boxes
        // that shrink to fit — a card, a `flex-wrap` row, a `fit-content` column —
        // agrees with its content all the way up, and a `min-width: auto` flex item
        // hands the table's own width upward without ever being asked, so any one
        // of them may be carrying the width this effect wrote last time round.
        // Measuring against it is measuring against our own answer, and every pass
        // comes back wider: which is how the docs preview row walked its examples
        // to Chrome's 33,554,432px layout cap. The narrowest box is not the table's
        // word but the page's, and it bounds everything below it.
        if (narrowest > 0 && box.width >= narrowest) continue;
        const style = getComputedStyle(el);
        const inner = box.width
          - (parseFloat(style.paddingLeft) || 0)
          - (parseFloat(style.paddingRight) || 0)
          - (parseFloat(style.borderLeftWidth) || 0)
          - (parseFloat(style.borderRightWidth) || 0);
        if (inner > 0) narrowest = inner;
      }
      return narrowest;
    };
    const measure = () => {
      // The pass below squeezes both tables down to the container and reads them
      // back. A reader who has wheeled to the far end cannot survive that: while
      // the table is the container's width there is nothing left to scroll, so the
      // browser clamps the offset, and when the measured widths go back the offset
      // does not follow them. That is "it moves a bit and then it goes back a bit"
      // in its purest form — the wheel lands, the host re-renders, this effect
      // re-runs with no dependencies, and the view snaps back to wherever the
      // squeeze left it. It hides itself well: it needs a table wide enough that
      // the squeezed width differs from the settled one, a column set that carries
      // real `minWidth`s, and a re-render landing between wheel notches. The docs
      // playground with its twelve-column ledger supplies all three.
      //
      // So the position is carried across the pass the way a caret is carried
      // across a re-render, and put back once the tables have their widths again.
      // Writing it unclamped is fine: the browser answers for whatever the new
      // content cannot hold, which is the honest clamp rather than the accident.
      const scroller = viewportRef.current;
      const heldX = scroller?.scrollLeft ?? 0;
      const heldY = scroller?.scrollTop ?? 0;
      const putBack = () => {
        if (scroller) {
          if (Math.abs(scroller.scrollLeft - heldX) >= 0.5) scroller.scrollLeft = heldX;
          if (Math.abs(scroller.scrollTop - heldY) >= 0.5) scroller.scrollTop = heldY;
        }
        // The header keeps no position of its own to restore: once the body has
        // its offset back, the header goes where the body says it is.
        followBody();
      };
      try {
        // A definite number, never a percentage: `min-w-full` and `width: 100%` both
        // resolve against a box the table is itself sizing, so a percentage read
        // returns whatever the previous pass said the width was.
        // The cap comes off first, because the room has to be read while the frame is
        // free to grow: a frame pinned at yesterday's width cannot report the page
        // giving more of itself away, and a table left narrow in room that has since
        // widened is a ratchet no reader can undo. The fill matrix caught one — a
        // flex column whose host was widened back to 1376 kept its 834px.
        const was = frame.style.maxWidth;
        frame.style.maxWidth = "none";
        const container = room();
        if (!container) {
          frame.style.maxWidth = was;
          putBack();
          return;
        }
        // And the bound has to be *applied*, not merely measured. A chain of boxes
        // that shrink to fit agrees to be as wide as the table asks, so the scroller
        // ends up as wide as its own content and has nothing left to scroll: the
        // reader gets a grid that will not move sideways and paints over whatever the
        // page put beside it. Capping the frame is what turns that overflow back into
        // a scroll — and once the frame is capped the chain above it falls back to
        // the same number, so the next pass measures what this one did.
        frame.style.maxWidth = `${container}px`;
        lastContainer = container;
        // Restore natural layout before measuring, so a narrower parent can shrink columns again.
        for (const table of [head, rows]) {
          table.querySelectorAll("col").forEach((col, index) => {
            col.removeAttribute("style");
            Object.assign((col as HTMLElement).style, hints[index]?.props.style);
          });
        }
        const headerCells = Array.from(head.querySelectorAll("th"));
        const bodyRow = Array.from(rows.rows).find((row) => row.cells.length === headerCells.length);
        const read = () => headerCells.map((cell, index) => Math.max(
          cell.getBoundingClientRect().width,
          bodyRow?.cells[index]?.getBoundingClientRect().width ?? 0,
        ));
        // Read under `table-layout: auto` whatever the caller asked for: under fixed
        // layout a column's width comes from the table's own width, which is exactly
        // what a measurement has to be free of. The caller's layout comes back below
        // with the widths. `min-width: 0` because the table's own `min-w-full` is a
        // percentage, and a percentage floor measured against a box the table is
        // itself sizing has no fixed point: the width is the floor and the floor is
        // the width, so every pass lifts both. It is how a docs example reached
        // Chrome's 33,554,432px layout cap.
        //
        // Stretched to the container, because a table that fits should fill it and
        // wrap its cells rather than scroll. Auto layout decides from here: it gives
        // the columns their content widths when the content is wider than the box —
        // the table then overflows and scrolls — and shares the box out when it is
        // not, which is the one thing a ceiling read could not tell us.
        for (const table of [head, rows]) {
          table.style.tableLayout = "auto";
          table.style.width = `${container}px`;
          table.style.minWidth = "0px";
        }
        const widths = read();
        const width = widths.reduce((sum, value) => sum + value, 0);
        if (!width) {
          putBack();
          return;
        }
        // The floor stays neutralised in what gets written too, for the same reason:
        // filling the container is the measured width's job, the read having been
        // stretched to it. A minimum the caller asked for in real units is a promise
        // about the content rather than the container, so it survives.
        const requested = children.props.style?.minWidth;
        const floor = requested == null
          || (typeof requested === "string" && requested.trim().endsWith("%"))
          ? "0px"
          : typeof requested === "number" ? `${requested}px` : requested;
        for (const table of [head, rows]) {
          table.querySelectorAll("col").forEach((col, index) => {
            (col as HTMLElement).style.width = `${widths[index]}px`;
          });
          table.style.tableLayout = "fixed";
          table.style.width = `${width}px`;
          table.style.minWidth = floor;
        }
      } finally {
        // Restoring is the last thing the pass does, after the widths have gone
        // back on the columns — the clamp has nothing to bite on once the tables
        // are their measured width again.
        putBack();
      }
    };
    const updateHeaderHeight = () => frame.style.setProperty("--table-header-height", `${head.getBoundingClientRect().height}px`);
    const count = head.querySelectorAll("th").length;
    for (const table of [head, rows]) {
      const group = table.querySelector("colgroup")!;
      while (group.children.length > count) group.lastElementChild?.remove();
      while (group.children.length < count) group.append(document.createElement("col"));
    }
    alignHeaderLane();
    measure();
    updateHeaderHeight();
    let previousWidth = frame.clientWidth;
    let previousHeight = frame.clientHeight;
    // Everything above the frame, gathered once. It is what has to be watched: the
    // frame answers to its own cap now, so it stops changing exactly when the page
    // starts giving more room, and the boxes above it — block boxes above all, which
    // take the width available to them whatever their child allows — are the ones
    // that move when a container is widened.
    const above: Element[] = [];
    for (let el = frame.parentElement; el && above.length < 12; el = el.parentElement) above.push(el);
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => {
      const width = frame.clientWidth;
      const height = frame.clientHeight;
      // Asked from the uncapped chain, since the capped frame cannot answer it: is
      // there more room than the current cap permits? Only a `measure()` can find
      // out, and it is the pass that rewrites the cap.
      const roomier = room() > lastContainer + 1;
      const resized = width !== previousWidth;
      const heightChanged = height !== previousHeight;
      previousWidth = width;
      previousHeight = height;
      // A height change can bring the vertical bar and its lane in or out as
      // surely as a width one, and `updateHeaderHeight` writes the height back
      // into the frame's own `maxHeight`, so this callback has to answer a
      // change and not merely notice one — otherwise it re-arms itself.
      alignHeaderLane();
      if (resized || heightChanged || roomier) measure();
      updateHeaderHeight();
    });
    observer?.observe(frame);
    above.forEach((el) => observer?.observe(el));
    return () => observer?.disconnect();
  });

  return (
    <div ref={frameRef} role="table" data-slot="table-viewport" className="flex min-h-0 min-w-0 flex-col" style={{ height: fullHeight ? "100%" : undefined, maxHeight }}>
      <div
        ref={headerRef}
        data-slot="table-header"
        className="relative shrink-0 overflow-hidden"
        onScroll={() => {
          // Anything that moved this box by itself — the wheel in an engine that
          // scrolls a clipped div, a browser scrolling a clipped control into
          // view — is undone here rather than obeyed. The control a keyboard
          // reader landed on is brought back by the `focusin` below, which
          // moves the body and lets the header follow it.
          followBody();
        }}
      >
        <table {...children.props} role="presentation" ref={headerTableRef}><colgroup />{header}</table>
      </div>
      <ScrollArea
        className="min-h-0 min-w-0 flex-1"
        // The body scroller groups exactly the table's rows, so it is their
        // rowgroup — a focusable, role-less div would be a child the
        // `role="table"` above is not allowed to own (axe
        // aria-required-children), and the region is keyboard-tabbable
        // whenever the rows overflow.
        viewportRole="rowgroup"
        style={{
          flexBasis: fullHeight ? 0 : "auto",
          maxHeight: maxHeight != null
            ? `max(0px, calc(${typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight} - var(--table-header-height, 0px)))`
            : undefined,
        }}
        viewportRef={viewportRef}
        contentClassName="relative"
        onScrollCapture={() => {
          // The lane first: it is what makes the header's maximum the body's,
          // and the follow below is clamped against it. The condition is re-read
          // here rather than trusted from the observer, because the bar can
          // arrive with the rows and no box above the frame ever changed size.
          alignHeaderLane();
          followBody();
          onScroll();
        }}
      >
        <table {...children.props} role="presentation" ref={bodyTableRef}><colgroup />{body}</table>
        {afterBody}
        {guide}
      </ScrollArea>
    </div>
  );
}
