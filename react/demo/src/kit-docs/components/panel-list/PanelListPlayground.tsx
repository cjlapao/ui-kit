import React from "react";
import { PanelList } from "@cjlapao/ui-kit";
import type {
  PanelCorner,
  PanelListGap,
  PanelListItem,
  PanelPadding,
  PanelTone,
  PanelVariant,
  ScrollAreaVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import type { ListInfiniteScrollState } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type {
  PlaygroundCodeContext,
  PlaygroundPreviewProps,
  PlaygroundState,
} from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import { ITEMS_CONST, panelListConfig } from "./panelListPlayground";
import {
  GAP_DEFAULT,
  ITEM_TONE_DEFAULT,
  ITEM_VARIANT_DEFAULT,
  SCROLLBAR_DEFAULT,
  PAGING_LATENCY,
  PAGING_PAGES,
  PAGING_ROWS,
  cornerOf,
  gapOf,
  itemAccentBarOf,
  itemCornerOf,
  itemPaddingOf,
  itemToneOf,
  itemVariantOf,
  isMasked,
  isPaged,
  isPagedUncapped,
  isRaised,
  isSortable,
  maxHeightOf,
  minItemsOf,
  paddingOf,
  rootMarginOf,
  scrollbarOf,
  showsEndMarker,
  toneOf,
  viewportOf,
  variantOf,
} from "./panelListStage";
import { TASK_HELPER, TASK_PAGE_HELPER, reportReorder, taskPage } from "./panelListFixture";

/**
 * The Code view's claim, written once: the host owns the array. `items` is
 * printed from the page's own `useState` and `onReorder` straight back into
 * its setter, because that is the contract — the component builds the new
 * array only at a committed drop, hands it to `onReorder`, and says nothing
 * when the slot did not change (PanelList.tsx:631-656). A snippet that passed `items` and omitted
 * `onReorder` would render a list that cannot be reordered, so the pair is
 * printed whether or not the reader touched a knob.
 */
export const panelListCode = ({ h, state }: PlaygroundCodeContext): string => {
  const paged = isPaged(state);
  const attrs = ["items={items}", "onReorder={setItems}", ...h.props()];
  const tag = h.element("PanelList", attrs, 4);
  const body = [
    "export default function Demo() {",
    "  // The order is the host's; the list only reports it.",
    `  const [items, setItems] = useState<PanelListItem[]>(${ITEMS_CONST});`,
    ...(paged
      ? [
          "  // …and so is the paging. The rows above are page 1; two more",
          "  // pages arrive, appended inside the promise the list is waiting",
          "  // on, and then the host says it is out of rows.",
          "  const [pages, setPages] = useState(1);",
          `  const hasMore = pages < ${String(PAGING_PAGES)};`,
          "  const loadMore = () =>",
          "    new Promise<void>((resolve) => {",
          "      setTimeout(() => {",
          "        const next = pages + 1;",
          "        setPages(next);",
          `        setItems((current) => [...current, ...taskPage(${ITEMS_CONST}.slice(0, ${String(PAGING_ROWS)}), next)]);`,
          "        resolve();",
          `      }, ${String(PAGING_LATENCY)});`,
          "    });",
        ]
      : []),
    "  return (",
    h.indent(tag, 4),
    "  );",
    "}",
  ].join("\n");

  return [
    'import { useState } from "react";',
    'import { PanelList, Pill, type PanelListItem } from "@cjlapao/ui-kit";',
    "",
    h.const("taskRow", {
      source: TASK_HELPER,
      label: "the row body",
      note: "the preview mounts this same function, so the printed call and the pixels cannot drift",
    }),
    ...(paged
      ? [
          "",
          h.const("taskPage", {
            source: TASK_PAGE_HELPER,
            label: "one page of rows",
            note: "the preview appends this same function, so a page on screen and a page in the snippet are one mapping",
          }),
        ]
      : []),
    "",
    h.decl("items"),
    "",
    body,
  ].join("\n");
};

/**
 * The preview passes exactly the props the Code view prints — the same gate,
 * written twice, once as JSX and once as a string. A control the reader never
 * touched must not be shaping what they see: at its documented default every
 * one of these is `undefined` here and suppressed there.
 *
 * The surface readers already collapse the "unset (default)" sentinel to
 * `undefined`, which is the whole point: `undefined` and an explicit `"none"`
 * are different props, and the ladder answers them differently — an unset
 * list `variant` leaves the rows on their `"tonal"` default, an explicit
 * `"none"` still lets `itemVariant` steer them (PanelList.tsx:917-918, corner :919 — and the ghost rides the row, too: :767-773).
 */
const ControlledList: React.FC<{
  rows: PanelListItem[];
  state: PlaygroundState;
}> = ({ rows, state }) => {
  // The host's own array — the contract's other half. Reordering happens only
  // through `onReorder`; the component cannot rearrange this by itself. The
  // report beside the setter is this page listening to its own callback, the
  // way an app would persist the order; the printed snippet keeps the plain
  // setter.
  const [items, setItems] = React.useState<PanelListItem[]>(rows);
  const paged = isPaged(state);
  // Paging is the host's too (:209-223): the list only ever *asks*. The rows the
  // reader opened on are page 1, so two more pages of `PAGING_ROWS` rows arrive,
  // each appended *inside* the promise `onLoadMore` returns — the contract says
  // the data is there before the promise settles (:827-835) — and then the host
  // says it is out, which is the only thing that lets the tail reach its end
  // marker (:836-845). The count lives in a ref beside the state because the
  // append needs the page number the moment it lands while the render needs the
  // total to decide `hasMore`; the hook keeps one request in flight at a time,
  // so the two cannot disagree.
  const pagesRef = React.useRef(1);
  const [pages, setPages] = React.useState(1);
  const loadMore = (): Promise<void> =>
    new Promise<void>((resolve) => {
      window.setTimeout(() => {
        const next = pagesRef.current + 1;   // the seed rows were page 1
        pagesRef.current = next;
        setPages(next);
        // A page is `PAGING_ROWS` of the reader's rows, re-keyed — the leading
        // ids stay where they were, which is what keeps a live drag alive.
        setItems((current) => [
          ...current,
          ...taskPage(rows.slice(0, PAGING_ROWS), next),
        ]);
        resolve();
      }, PAGING_LATENCY);
    });
  const infiniteScroll: ListInfiniteScrollState | undefined = paged
    ? {
        hasMore: pages < PAGING_PAGES,
        onLoadMore: loadMore,
        rootMargin: rootMarginOf(state),
        minItems: minItemsOf(state),
        // Asked for, or left out entirely — the same conditional the knob's
        // emit uses, so the object on screen and the object in the snippet are
        // one object. The table's end line shows unless refused; this one is
        // off until the host says otherwise (:836-845).
        ...(showsEndMarker(state) ? { showEndMarker: true } : null),
      }
    : undefined;

  return (
    <PanelList
      items={items}
      onReorder={(next) => {
        reportReorder(next);
        setItems(next);
      }}
      variant={
        variantOf(state) as PanelVariant | undefined
      }
      tone={toneOf(state) as PanelTone | undefined}
      padding={paddingOf(state) as PanelPadding | undefined}
      corner={cornerOf(state) as PanelCorner | undefined}
      gap={
        gapOf(state) === GAP_DEFAULT
          ? undefined
          : (gapOf(state) as PanelListGap)
      }
      itemVariant={
        itemVariantOf(state) as PanelVariant | undefined
      }
      itemTone={itemToneOf(state) as PanelTone | undefined}
      itemPadding={
        itemPaddingOf(state) as PanelPadding | undefined
      }
      itemCorner={
        itemCornerOf(state) as PanelCorner | undefined
      }
      itemAccentBar={
        itemAccentBarOf(state) as TrueColor | undefined
      }
      raisedSurface={isRaised(state) ? undefined : false}
      maxHeight={viewportOf(state) ?? undefined}
      scrollbarVariant={
        scrollbarOf(state) === SCROLLBAR_DEFAULT
          ? undefined
          : (scrollbarOf(state) as ScrollAreaVariant)
      }
      mask={isMasked(state) ? undefined : false}
      sortable={isSortable(state) ? undefined : false}
      infiniteScroll={infiniteScroll}
    />
  );
};

const caption = (state: PlaygroundState): string => {
  if (isPagedUncapped(state)) {
    return `The page owns the pages as much as the order — and there is no cap, which is the one way to make this prop mean nothing. The list is its natural height, so the sentinel never leaves view, every page lands in one go, and dev says exactly that on the console (:207-208,:345-353). Choose "capped" for the demo that scrolls. Drag while a page is in the air: it waits for the drop, and an append never cancels one (:520-544).`;
  }
  if (isPaged(state)) {
    const cap = viewportOf(state);
    const floor = minItemsOf(state);
    return `The page owns the pages as much as the order: what you opened on is page 1, two more pages of ${String(
      PAGING_ROWS,
    )} rows arrive — appended *inside* the promise, then reported as finished, which is the only way the tail gets past its spinner (:827-835). ${
      showsEndMarker(state)
        ? "You have asked for the end-of-results line, so the list says so once it runs out — and only if the rows genuinely overflow, never as the thing that makes them overflow (:836-845). "
        : "The end-of-results line is off, as it is by default: the list simply stops, because a stack you are arranging does not need telling it has a bottom. Turn it on under Paging if you want the line (:836-845). "
    }${
      maxHeightOf(state) === null
        ? `Paging brings its own ${String(
            cap,
          )}px cap here — the Scrolling knob's own ladder has it, so set it there if you want to see the number (:207-208).`
        : `Capped at ${String(cap)}px, which is what makes the sentinel a question (:207-208).`
    } Pages come through the sentinel, starting ${String(
      rootMarginOf(state),
    )}px below the bottom — the kit's default is 320 (hook :17), too generous for a viewport this small since it would load every page before anything moved (:320-326).${
      floor > 0
        ? ` And the floor is raised: "Keep loading until ${String(
            floor,
          )}" pulls pages in to fill the cap without anyone scrolling (common/types/InfiniteScroll.ts:28-35).`
        : " The floor is at 0, so nothing arrives until you scroll toward the bottom."
    } Drag while a page is in the air: the fetch waits for the drop, and an append never cancels the gesture (:520-544).`;
  }
  if (!isSortable(state)) {
    return "sortable={false} is not a list in a disabled mood: the grips, the pointer drag and the keyboard path are all simply gone — what remains is Panels on the same surface (:774,:901,:916-938).";
  }
  if (state.locked === true) {
    return "The deploy row is a wall: a dragged row stops in front of it from either side, and the keyboard ghost clamps to the same boundary (:398-428,:737-755).";
  }
  const maxHeight = maxHeightOf(state);
  if (maxHeight !== null) {
    return `Capped at ${String(
      maxHeight,
    )}px, this is a real viewport — begin a drag on a grip and hold the pointer within 48px of the viewport's top or bottom edge and the list scrolls itself (:70-75,:457-505). The order lives in this page's own useState; the snippet only changes when you do.`;
  }
  const bar = itemAccentBarOf(state);
  if (bar !== undefined) {
    return `Every row wears the ${bar} accent bar — a decoration of the row's Panel (:922, Panel.tsx:1379-1387), while the container (:703-711) never wears one. The floor and the rows are steered by separate knobs; per-item values still win over both (:771-776).`;
  }
  return isRaised(state)
    ? `Nothing is set here and the rows still pop off the flat floor: untouched items resolve to their own "${ITEM_VARIANT_DEFAULT}"/"${ITEM_TONE_DEFAULT}" defaults (:917-918), which is a paintable surface the raised wash can sit on. Container knobs and item knobs are separate groups — the floor is whatever the Container knobs set, and the rows follow only down the ladder (:917-923). Flip Raised rows off and they sink flush. The order lives in this page's own useState; the component builds the next array at the drop and touches nothing else (:631-656).`
    : "Raised rows are off — every item Panel declines the wash and the rows sit flush with the floor, while the list itself stays the flat `none` it was (:848-856,:923). The order lives in this page's own useState; the snippet only changes when you do.";
};

const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const rows = (data.items ?? []) as PanelListItem[];
  // The host state must reset when the *data* changes — a new row count or a
  // new lock — and must survive every surface knob, so the reader's drags
  // are not erased by changing the corner radius.
  const key = `${String(state.locked === true)}|${rows
    .map((row) => row.id)
    .join("|")}`;
  return (
    <div className="flex w-full flex-col gap-2">
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        {caption(state)}
      </p>
      <ControlledList key={key} rows={rows} state={state} />
    </div>
  );
};

const HINT = (
  <>
    <p>
      <strong>The list is fully controlled.</strong> <C>items</C> in,{" "}
      <C>onReorder</C> out (both required) — the component never mutates the
      array it is handed and only calls back when the position really changed
      (:642,:646). A noop handler is a read-only list that still renders,
      which is why the snippet prints the pair even at rest.
    </p>
    <p>
      <strong>The grip is also the keyboard.</strong> The grip lives inside
      the row, at the head of its body; the item Panel is the draggable
      surface, but only a press begun on the grip arms a drag — the floating
      drag image is a full clone of the item, not of the little handle
      (:45-49,:293-298,:660-679). Tab reaches one stop per draggable row;{" "}
      <C>Enter</C> or <C>Space</C> picks the row up, arrows move the
      tone-tinted ghost (locked rows clamp it), the same two keys drop it, and{" "}
      <C>Esc</C> puts everything back in silence — the order never left the
      host, so there is nothing to report (:717-758,:939-965). The ghost is{" "}
      <C>aria-hidden</C> — the live region is its spoken twin (:884,:985-987).
    </p>
    <p>
      <strong>Two surfaces, two knob groups.</strong> The container resolves
      its own floor — <C>variant ?? &quot;none&quot;</C>, <C>padding ?? &quot;none&quot;</C>,{" "}
      <C>corner ?? &quot;none&quot;</C> (:151-157,:849-852): flat, with no
      inset and square. Every row is steered separately by{" "}
      <C>itemVariant</C>&hellip;<C>itemAccentBar</C> (:180-198). Per field the
      ladder reads: the item&rsquo;s own value, then the list&rsquo;s{" "}
      <C>item*</C> value, then the list&rsquo;s value where the caller set
      one, then the item default — <C>tonal</C>/<C>neutral</C> (:917-918).
      Padding and corner are the honest exceptions: an unset row reaches{" "}
      <C>Panel</C>&rsquo;s own <C>&quot;sm&quot;</C>/<C>&quot;rounded-md&quot;</C>,
      not the container&rsquo;s <C>&quot;none&quot;</C>
      (:919-920, Panel.tsx:676, Theme.ts:1540,:1910). The drop ghost rides
      the <em>dragged row&rsquo;s</em> resolved tone and corner, not the
      list&rsquo;s — the row&rsquo;s exact ladder, the <C>neutral</C>{" "}
      terminal included (:767-768,:918), so an unset row drags a neutral
      ghost, steering rows steers the ghost, and a square floor never
      forces a square ghost (:772-773). The rows&rsquo; resolved{" "}
      <C>tonal</C> is a paintable surface the nested-surface wash sits on, so
      rows pop off the floor with zero configuration
      (:199-204,:264,:923). The wash does need a fill to sit on: an item that
      explicitly resolves to a tone-less <C>none</C> is the documented no-op
      (nestedPanel.ts:40,:43). The accent bar goes the other way — a row
      decoration the container never wears (:922, Panel.tsx:1379-1387). And
      the container itself never takes the wash: it is the floor
      (:848-856, Panel.tsx:725).
    </p>
    <p>
      <strong>Paging is a contract, not a mode.</strong> <C>infiniteScroll</C>{" "}
      is the list&rsquo;s one request prop, and the host keeps every half of it:{" "}
      <C>hasMore</C> in, <C>onLoadMore</C> out, the promise resolving only once
      the page is actually appended (:209-223). Unset &mdash; the common case
      &mdash; the list is a plain stack: no sentinel, no observer, no tail. The
      knob then offers the two things worth seeing. <em>Capped</em> gives the
      list a 240px viewport and hands the asking to the sentinel, so the pages
      arrive as you scroll toward the bottom and the spinner, the retry and the
      end marker are states the list reaches rather than states drawn for it.
      <em>Uncapped</em> is the mistake kept on purpose: with nothing to scroll
      the sentinel never leaves view, every page lands at once, and the
      component warns about exactly that once in dev (:345-353). Under the knob
      sit its two numbers — <em>fetch this early</em> is how far below the
      bottom the sentinel may start asking, and <em>keep loading until</em> is
      the floor that pulls pages in to fill the cap without anyone scrolling
      (:320-326). Both are left where a demo has to be left: a small margin and
      a floor of zero, so scrolling is what earns a page.

      The end-of-results line is the one part of the tail the host has to
      <em>ask</em> for — <C>showEndMarker: true</C> — because a list the reader
      is arranging does not need telling it has a bottom. The table shows its
      line unless it is refused; the list withholds it unless it is wanted,
      which is the difference between a window onto a collection and a stack you
      made yourself (:836-845).
    </p>
    <p>
      <strong>Touch is a stated non-goal</strong>, the same HTML5 drag
      limitation SmartGridLayout carries (PanelList.tsx:55-57). Auto-scroll
      only exists where there is a viewport to scroll: cap the list with{" "}
      <C>maxHeight</C> and the edge zone wakes up (:70-75,:457-505).
    </p>
  </>
);

export const PanelListPlayground: React.FC = () => {
  const playground = usePlayground(panelListConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={panelListCode}
      filename="PanelList.tsx"
      hint={HINT}
    />
  );
};

export default PanelListPlayground;
