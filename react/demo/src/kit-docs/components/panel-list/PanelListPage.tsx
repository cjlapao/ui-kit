import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
  type KeyboardBinding,
  type PropDoc,
} from "../../shared/A11ySections";
import { PanelListPlayground } from "./PanelListPlayground";
import SortableList from "./examples/SortableList";
import sortableListCode from "./examples/SortableList.tsx?raw";
import EdgeAutoScroll from "./examples/EdgeAutoScroll";
import edgeAutoScrollCode from "./examples/EdgeAutoScroll.tsx?raw";
import LockedRow from "./examples/LockedRow";
import lockedRowCode from "./examples/LockedRow.tsx?raw";
import ItemSurfaces from "./examples/ItemSurfaces";
import itemSurfacesCode from "./examples/ItemSurfaces.tsx?raw";
import ReadOnlyList from "./examples/ReadOnlyList";
import readOnlyListCode from "./examples/ReadOnlyList.tsx?raw";
import PagedReorder from "./examples/PagedReorder";
import pagedReorderCode from "./examples/PagedReorder.tsx?raw";

/**
 * Every row here was read out of `PanelList.tsx`. The container and the rows
 * carry the Panel surface half by themselves — the list ships no title,
 * media, badge or actions. `PanelList` resolves its surfaces on a two-floor
 * ladder: the LIST is a flat `none` floor (:151-157,:849), while an item
 * that nothing steers falls to its own defaults — variant
 * `tonal`, tone `neutral` (:917-918) — a paintable surface, so raised rows
 * pop off the floor with zero configuration. The list's `item*` props steer
 * every row at once without touching the floor, and the item's own value
 * wins over both (:112-115,:180-198,:916-923).
 */
export const PANEL_LIST_PROPS: PropDoc[] = [
  {
    name: "items",
    type: "PanelListItem[]",
    description: (
      <>
        The rows, in order — required. Each item is <C>id</C> + <C>body</C>{" "}
        plus an accessible <C>label</C> and the surface half of the Panel API
        (<C>variant</C>, <C>tone</C>, <C>padding</C>, <C>corner</C>,{" "}
        <C>transparency</C>, <C>accentBar</C>, <C>raisedSurface</C>,{" "}
        <C>className</C> — the last lands as the row&rsquo;s{" "}
        <C>bodyClassName</C>), every one falling back along the ladder: the
        item&rsquo;s own value, then the list&rsquo;s <C>item*</C> steer, then
        the list&rsquo;s where the caller set one, then the item defaults{" "}
        <C>tonal</C> / <C>neutral</C> (:104-142,:916-923). A row&rsquo;s{" "}
        <C>raisedSurface: false</C> is how one item declines the wash while
        its neighbours keep it (:136-141,:923), and its <C>accentBar</C>{" "}
        overrides the list&rsquo;s <C>itemAccentBar</C> (:131-135,:922).
        Duplicate ids warn once in development and leave the reorder
        ambiguous (:360-373). The body is the caller&rsquo;s content, first
        after the grip inside the row&rsquo;s own Panel: an item has no
        title, media, badge or actions of its own (:41,:108-109,:939-965).
      </>
    ),
  },
  {
    name: "onReorder",
    type: "(items: PanelListItem[]) => void",
    description: (
      <>
        Required, and the whole of the component&rsquo;s state model: the
        order lives in the host, <C>items</C> in and <C>onReorder</C> out. It
        fires at a committed drop, with a fresh array in the new order — and
        not at all when the slot did not actually change
        (:147-148,:631-656). A noop handler is how you make the list
        read-only without reaching for <C>sortable</C>: it renders, reports
        nothing, and no drop ever lands.
      </>
    ),
  },
  {
    name: "variant",
    type: "PanelVariant",
    default: '"none" (list) · "tonal" (items)',
    description: (
      <>
        A dual default. The list resolves to a flat <C>none</C> floor — the
        rows&rsquo; base, not a card (:151-157,:849) — while an item that
        nothing steers falls to <C>tonal</C>: item value, then the
        list&rsquo;s <C>itemVariant</C>, then the list&rsquo;s own when the
        caller set it, then the default (:117-118,:184-185,:917).{" "}
        <C>Panel</C>&rsquo;s own <C>elevated</C> default
        (Panel.tsx:673) never fires: both surfaces are handed a resolved
        value.
      </>
    ),
  },
  {
    name: "tone",
    type: "PanelTone",
    default: '"neutral" (items); unset on the list',
    description: (
      <>
        The list carries no tone default: unset, the <C>none</C> floor stays
        transparent while untouched rows resolve to <C>neutral</C>; the
        list&rsquo;s <C>itemTone</C> steers every row between the two
        (:119-120,:186-187,:918); a set list tone propagates to the rows the way{" "}
        <C>variant</C> does. Two colourings come out of that: the grip
        handles always wear the list&rsquo;s own <C>tone</C>
        (<C>text-&tldquo;tone&rdquo;-600</C>, :955-960), while the drop ghost
        wears the <em>dragged row&rsquo;s resolved</em> tone — the
        row&rsquo;s own <C>tone</C>, else <C>itemTone</C>, else the
        list&rsquo;s <C>tone</C>, else <C>neutral</C>: the exact ladder the
        rows use, the terminal included (:767-768,:918), so an unset row
        drags a neutral ghost, its own colour. The ghost matches the rows
        because the rows follow the tone, not because the ghost reads the
        list. Nothing drags untinted: <C>blue</C> is reserved for the row
        that explicitly resolves its tone to <C>none</C> — an invisible
        ghost is a broken affordance (:762-771) — and for grips on a
        tone-less list (:955-960).
      </>
    ),
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "true",
    description: (
      <>
        Renders every item <C>Panel</C> with the nested-surface wash, so rows
        pop off the flat floor with zero configuration — the default{" "}
        <C>tonal</C>/<C>neutral</C> resolution is exactly the paintable
        surface the wash sits on (:199-204,:264,:923). Items inherit the
        list&rsquo;s value and may decline one row at a time with{" "}
        <C>raisedSurface: false</C> (:136-141,:923). The no-op is left for
        deliberate cases: the wash paints only where a surface paints a fill,
        so an item that explicitly resolves to a tone-less <C>none</C> paints
        nothing (common/theme/nestedPanel.ts:12,:40,:43, wash div
        Panel.tsx:1391). The container itself never takes the wash: it
        is the floor (:848-856 never passes it; <C>Panel</C> defaults it{" "}
        <C>false</C> — Panel.tsx:725).
      </>
    ),
  },
  {
    name: "padding",
    type: "PanelPadding",
    default: '"none" (container) · Panel&rsquo;s "sm" (rows, unset)',
    description: (
      <>
        The shared inset scale — and the field where the two floors genuinely
        part ways. The container binds <C>padding ?? &quot;none&quot;</C>{" "}
        (:170,:850): the flat floor has no inset of its own. A row reads{" "}
        <C>item.padding ?? itemPadding ?? padding</C> (:121,:188-189,:919) —
        the container&rsquo;s resolved <C>&quot;none&quot;</C> is NOT in that
        chain: unset everywhere, rows reach <C>Panel</C>&rsquo;s own{" "}
        <C>&quot;sm&quot;</C> (Panel.tsx:676, Theme.ts:1910), while an
        explicit <C>padding=&quot;none&quot;</C> on the list hands{" "}
        <C>none</C> down to every row. Unset and explicit <C>none</C> are
        different props; the ladder makes the difference visible.
      </>
    ),
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: '"none" (container) · Panel&rsquo;s own (rows, unset)',
    description: (
      <>
        The shared radius scale — and the corner is the padding story again.
        The container binds <C>corner ?? &quot;none&quot;</C> (:171-177,:852):
        the flat floor is square. A row reads{" "}
        <C>item.corner ?? itemCorner ?? corner</C> (:122,:194,:920) — the
        container&rsquo;s resolved <C>&quot;none&quot;</C> is NOT in that
        chain: unset everywhere, rows reach <C>Panel</C>&rsquo;s own token{" "}
        <C>&quot;rounded-md&quot;</C> → <C>rounded-2xl</C> (Theme.ts:1540,
        :1556-1557), while an explicit <C>corner=&quot;none&quot;</C> on the
        list hands <C>none</C> down to every row. The drop ghost rides the{" "}
        <em>dragged row&rsquo;s resolved</em> corner (:772-773), so the
        insertion point takes the shape of the row being moved, not the
        square floor it left behind.
      </>
    ),
  },
  {
    name: "transparency",
    type: 'SurfaceTransparency ("none" | "low" | "medium" | "high")',
    default: "undefined — each surface resolves it from its variant",
    description: (
      <>
        Background alpha only, never content, borders or shadows. Unset is
        not <C>"none"</C>: an absent value lets a <C>glass</C> row keep the
        alpha its variant ships (Panel.tsx:116-118,:500). It resolves per
        surface — the container and every row independently (:178,:853 and{" "}
        <C>itemTransparency</C> :195-196,:921).
      </>
    ),
  },
  {
    name: "itemVariant · itemTone · itemPadding · itemCorner · itemTransparency",
    type: "PanelVariant · PanelTone · PanelPadding · PanelCorner · SurfaceTransparency",
    default: "undefined — each field falls through to the item default",
    description: (
      <>
        Steer every row at once without touching the container&rsquo;s floor
        (:184-196,:917-921). Per field the ladder reads: the item&rsquo;s own
        value first, then the list&rsquo;s <C>item*</C> value, then the
        list&rsquo;s plain value where the caller set one, then the item
        default — <C>tonal</C>/<C>neutral</C> for variant/tone;{" "}
        <C>Panel</C>&rsquo;s own <C>&quot;sm&quot;</C> for padding, which is
        why the container&rsquo;s <C>&quot;none&quot;</C> floor does not
        reach the rows (:917-921). A list with a <C>subtle</C> floor and{" "}
        <C>itemVariant=&quot;tonal&quot;</C> rows is the shape these props
        exist for: two surfaces, defined independently.
      </>
    ),
  },
  {
    name: "itemAccentBar",
    type: "TrueColor",
    default: "undefined — no bar; per item accentBar overrides",
    description: (
      <>
        A colour edge bar on every row&rsquo;s <C>Panel</C> (:197-198,:922) —
        the row&rsquo;s decoration, rendered by <C>Panel</C> itself
        (<C>data-accent-bar</C>, Panel.tsx:1379-1387). The container never
        wears one (:848-856 passes no accent bar); a single item&rsquo;s{" "}
        <C>accentBar</C> overrides the list-wide value (:131-135,:922).
      </>
    ),
  },
  {
    name: "maxHeight",
    type: "number | string",
    description: (
      <>
        No default — unset, the list is its natural height, never scrolls,
        and <C>scrollbarVariant</C>, <C>mask</C> and the edge auto-scroll all
        go quiet (:207-208,:863-870,:466). Pixels or any CSS length; it lands
        as the scroll viewport&rsquo;s style (:863-870).
      </>
    ),
  },
  {
    name: "infiniteScroll",
    type: "ListInfiniteScrollState",
    description: (
      <>
        Append pages as the bottom of the list nears. Unset — the common case
        — the list is a plain stack: no sentinel, no observer, no tail
        (:209-223). The object is the table&rsquo;s contract, shared in{" "}
        <C>common/types/InfiniteScroll.ts</C>: <C>hasMore</C> in,{" "}
        <C>onLoadMore</C> out — the page appended before that promise settles —
        with <C>rootMargin</C>, <C>resetKey</C> and <C>onError</C> along. The
        list&rsquo;s own two fields are <C>minItems</C>, the under-fill floor
        (:320-326, common/types/InfiniteScroll.ts:28-35), and{" "}
        <C>showEndMarker</C>, which the list <em>reverses</em>: a table prints
        its end-of-results line unless someone refuses it, a list withholds it
        until someone asks (common/types/InfiniteScroll.ts:36-48). A zero-height
        sentinel sits{" "}
        <em>after</em> the rows, inside the list&rsquo;s own viewport — a
        sibling of the stack, never a child, because a <C>role=&quot;list&quot;</C>{" "}
        may own only <C>listitem</C>s and a spinner in there would be announced
        as a row (:803-805,:973-983) — and the observer&rsquo;s root is the very
        element the drag auto-scroll reads, so &ldquo;the bottom&rdquo; means
        one thing to the ghost and the sentinel alike (:307-328,:857-862). The
        tail beneath it answers four states and nothing else: a rose line with
        a retry button while a page has failed, the spinner and its loading line
        while one is in the air, the end-of-results line once <C>hasMore</C> is
        false, the rows are loaded and the content genuinely overflows{" "}
        <em>and</em> the caller asked for that line by name —{" "}
        <C>showEndMarker: true</C>, the one tail state a host opts into, because
        a stack you are arranging does not need telling it has a bottom
        (:836-844) — and otherwise nothing at all, which is how an ordinary
        finished list ends and how an empty one ends too, there being no
        built-in empty state either way (:330-343,:812-845).
        All four sentences are the <C>kit.table.*</C> keys —{" "}
        <C>loadMoreError</C>, <C>loadingMore</C>, <C>retryLoadMore</C>,{" "}
        <C>endOfResults</C> — borrowed rather than minted a second time
        (:803-810). <em><C>maxHeight</C> is what makes any of it mean
        something.</em> With no cap the viewport is the list&rsquo;s natural
        height, the sentinel never leaves view and every page loads in one go —
        legal, almost certainly unintended, and warned about once in dev
        (:345-353). <C>minItems</C> pairs with that cap rather than replacing
        it: it is how a short first page still fills the viewport (:323). And
        the two drag rules hold the gesture and the data apart: nothing is
        fetched while a drag is live — the sentinel unmounts with it, and the
        observer&rsquo;s own first callback after the drop <em>is</em> the
        deferred request (:307-312,:327,:975-980) — while an append counts as
        the <em>same order</em>, so a page landing below the fold never cancels
        a drag, and a reorder, reload or shrink mid-drag still cancels exactly
        as it did before (:520-544).
      </>
    ),
  },
  {
    name: "scrollbarVariant",
    type: "ScrollAreaVariant",
    default: '"auto"',
    description: (
      <>
        The <C>ScrollArea</C> bar-visibility mode, forwarded whole
        (:224-225,:267,:858): <C>auto</C>, <C>hover</C>, <C>scroll</C>,{" "}
        <C>always</C>, <C>hidden</C>.
      </>
    ),
  },
  {
    name: "mask",
    type: "boolean",
    default: "true",
    description: (
      <>
        The edge fade that promises rows above and below — a clipped row
        should read as clipped, not finished (:226-227,:268,:859).
      </>
    ),
  },
  {
    name: "gap",
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: (
      <>
        The space between rows — <C>space-y-2/3/4</C> on the stack, not a CSS
        gap — while the ghost sizes itself from the dragged row&rsquo;s
        measured height, floored at 48px (:90,:776-779)
        (:100-105,:228-229,:269,:874).
      </>
    ),
  },
  {
    name: "sortable",
    type: "boolean",
    default: "true",
    description: (
      <>
        The whole reorder affordance behind one switch: with <C>false</C> no
        grip renders at all — and the grip is where the pointer drag, the
        keyboard control and the focus stops live, so the gesture and its
        chrome leave together (:232-233,:774,:901,:939-965). The item Panel
        stays <C>draggable</C> only while the grip exists to arm it (:924).
        What remains is the list itself: <C>role="list"</C>, labelled rows,
        the live region (:873-878,:911,:985-987).
      </>
    ),
  },
  {
    name: "onDragStateChange",
    type: "(draggingId: string | null) => void",
    description: (
      <>
        Not a callback about a drop but about the drag itself: the id of the
        row being dragged while one is in the air (pointer or keyboard),{" "}
        <C>null</C> once the list is at rest — for hiding your own edit
        chrome mid-drag (:234-235). It fires from an effect on the live
        drag&rsquo;s id, not on render churn (:551-553).
      </>
    ),
  },
  {
    name: "…rest",
    type: "React.HTMLAttributes&lt;HTMLDivElement&gt;",
    description: (
      <>
        Everything else — <C>className</C>, <C>id</C>, <C>data-*</C> — spreads
        onto the container <C>Panel</C>, which renders the div
        (:144-145,:855).
      </>
    ),
  },
];

const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        One stop per draggable row, on the grip only — the grip sits inside
        the row&rsquo;s body and is the only focusable thing the list adds;
        the row itself is never focusable (:774,:940). A one-item list
        has nothing to swap and grows no grips at all (:774).
      </>
    ),
  },
  {
    keys: ["Enter", "Space"],
    action: (
      <>
        On a focused grip: pick the row up — the live region names it and its
        slot — or, while it is up, drop it where the ghost stands
        (:720-726,:566-592).
      </>
    ),
  },
  {
    keys: ["↑", "↓"],
    action: (
      <>
        While a row is picked up: move the ghost one slot and announce the
        position. A locked neighbour clamps the movement — the keyboard obeys
        the same wall as the pointer — and the boundary announces{" "}
        &ldquo;Edge of the list&rdquo; (:737-755,:398-428).
      </>
    ),
  },
  {
    keys: ["Esc"],
    action: (
      <>
        Cancel the reorder: the ghost leaves, the row returns, the region
        says &ldquo;Reorder cancelled&rdquo; — and <C>onReorder</C> stays
        quiet, because the array never left the host&rsquo;s hands
        (:730-736).
      </>
    ),
  },
];

export const PanelListPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Panel List"
      description="A list of Panel-backed rows the user reorders by dragging: a press that begins on the grip makes the whole row follow, the floating drag image is a full clone of the item, the original row leaves the flow the frame after dragstart, a tone-tinted dashed ghost marks the live insertion point, and dragging near a capped list's edge scrolls it. The order is fully controlled — items in, onReorder out — and the grip doubles as a keyboard reorder control, because HTML5 drag has no keyboard equivalent and no touch. A capped list can also grow instead of starting complete: infiniteScroll watches a zero-height sentinel after the rows inside the list's own viewport, and the kit's tail — spinner, retry, and an end-of-results line the caller has to ask for — reports what the caller is loading."
    />

    <PanelListPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Sortable by default"
        description="Items and onReorder, and nothing else. The page owns the order in useState; every draggable row grows a grip, and Enter on a focused grip lifts the row for the keyboard. Nothing is styled and the rows still pop off the flat floor: untouched items resolve to tonal/neutral, so the raised wash has a fill to sit on."
        code={sortableListCode}
        filename="SortableList.tsx"
      >
        <SortableList />
      </ExampleCard>
      <ExampleCard
        title="A capped list scrolls itself while you drag"
        description="maxHeight turns the list into a viewport: arm a drag on the grip, then hold the pointer within 48px of the viewport's top or bottom edge and the list scrolls up to 18px per frame. The mask fades the ends and scrollbarVariant keeps the bar legible mid-drag."
        code={edgeAutoScrollCode}
        filename="EdgeAutoScroll.tsx"
      >
        <EdgeAutoScroll />
      </ExampleCard>
      <ExampleCard
        title="A locked row is a wall"
        description="draggable: false renders no grip and stops every drag in front of it, from either side — the keyboard ghost clamps to the same boundary. The wall travels with the item, not the position."
        code={lockedRowCode}
        filename="LockedRow.tsx"
      >
        <LockedRow />
      </ExampleCard>
      <ExampleCard
        title="Rows wear their own surface — the list defines both floors"
        description="The container and the items are two surface languages. The list's floor is subtle and slate; the rows follow the tone down the ladder and take their own itemVariant/tonal treatment plus an itemAccentBar edge, so the container's treatment never has to double as the rows'. The drop ghost matches the ROWS because rows follow the tone, not because the ghost reads the list — which is why the triage row, the one row that overrides the tone, drags a rose ghost. Per-item variant, tone, padding, corner, accentBar and raisedSurface stay the escape hatch; the changelog row declines the wash while its neighbours keep it."
        code={itemSurfacesCode}
        filename="ItemSurfaces.tsx"
      >
        <ItemSurfaces />
      </ExampleCard>
      <ExampleCard
        title="Read-only is a different gesture, not a greyed-out one"
        description="sortable={false} does not disable the drag — it removes it: no grips, no drag attributes, no focus stops. The list semantics stay; what is left is Panels on the same surface language."
        code={readOnlyListCode}
        filename="ReadOnlyList.tsx"
      >
        <ReadOnlyList />
      </ExampleCard>
      <ExampleCard
        title="A list that grows, and still reorders"
        description="infiniteScroll is one object and the caller keeps every half of it: hasMore in, onLoadMore out, the page appended before the promise settles. Three pages of three rows arrive here with a 220ms pretend network, the ids page-suffixed because the eight fixture specs cycle into nine rows, and then the caller says it is done — which is the only way the tail gets past its spinner. The end-of-results line is asked for by name, showEndMarker: true, because that is the one sentence the list withholds by default. The tail itself is the component's: nothing below the rows is drawn by this file. maxHeight is load-bearing, not decoration: it is what makes the list a viewport and the sentinel a question worth asking, and minItems is its partner, asking for a full result set up front so a capped list is never half empty."
        code={pagedReorderCode}
        filename="PagedReorder.tsx"
      >
        <PagedReorder />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The container is <C>role="list"</C> and every row{" "}
          <C>role="listitem"</C> — so the reader hears <em>list, 8 items</em>{" "}
          before it hears a single row, <C>sortable</C> or not (:873-878,:911).
          The grip is a <C>role="button"</C> with{" "}
          <C>aria-roledescription="sortable"</C>, <C>aria-pressed</C> while a
          drag is live, and an <C>aria-label</C> of{" "}
          <C>Reorder &tldquo;label&rdquo;</C>; an item with no <C>label</C>{" "}
          is named by position, <C>item 3</C> (:110-111,:380-384,:939-960). The
          drop ghost is <C>aria-hidden</C> — it is a pixel promise, and the
          live region below the list is its spoken twin (:884,:985-987).
        </p>
        <A11yCode
          code={`// The label is what the announcements speak — give every row one.
const items: PanelListItem[] = [
  {
    id: "deploy",
    label: "Deploy the API",            // → grip: "Reorder Deploy the API"
    body: <TaskRow … />,                 // your content, verbatim
  },
  // No label? The grip and the live region fall back to "item 1" —
  // understood, but nobody can tell which row was moved (:380-384).
];`}
          filename="labelled-items.tsx"
        />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <KeyboardSupportTable bindings={KEYBOARD} />
        <p>
          The keyboard path exists because a pointer drag has no keyboard
          equivalent, and it moves the <em>same</em> ghost the pointer moves:
          candidate slots, the 16px switch margin&rsquo;s hysteresis and the
          locked-row clamp are shared code, not a second implementation the
          two can disagree with (:87,:398-428,:737-755). A committed drop
          calls <C>onReorder</C> with the new array; the host re-renders from
          it, and focus finds the moved row&rsquo;s grip by id, not by
          position (:557-564).
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Every sentence the list speaks is the kit&rsquo;s, not the
          caller&rsquo;s: seven <C>kit.panellist.*</C> keys — grip label,
          pick-up, position, dropped, cancelled, edge-of-list and the
          unlabelled-row fallback — read through <C>useKitT</C> (:19,:275)
          and shipped in all five built-in catalogues (en/es/fr/de/pt,{" "}
          <C>common/i18n/builtIn/en.ts:432-440</C>). The paging tail is the one
          place the list borrows a wardrobe: its four sentences are{" "}
          <C>kit.table.loadMoreError</C>, <C>kit.table.loadingMore</C>,{" "}
          <C>kit.table.retryLoadMore</C> and <C>kit.table.endOfResults</C>{" "}
          (:812-845, the last of them read only once it has been asked for),
          the same keys in the same five catalogues — one string,
          one key, the shared-source rule applied to vocabularies rather than a
          second set of <C>kit.panellist.*</C> duplicates. That is Table&rsquo;s
          choice followed, not <C>InfiniteScrollPanel</C>&rsquo;s: the panel
          hardcodes those same four lines in English
          (InfiniteScrollPanel.tsx:382,:406) while{" "}
          <C>TableInfiniteScroll</C> reads the keys
          (TableInfiniteScroll.tsx:32-53). Item titles, bodies and labels are
          caller content and stay untranslated, like every <C>children</C> in
          the kit — including the rows a page appends, which are the
          caller&rsquo;s rows by another id. The list is vertical and every
          binding is physical — <C>↑</C>/<C>↓</C>, top and bottom edges — so{" "}
          <C>dir="rtl"</C> changes nothing it says or does, and the container
          inherits the document&rsquo;s direction as plain CSS.
        </p>
      </A11yTopic>
    </A11ySection>

    <PropsTable props={PANEL_LIST_PROPS} />
  </div>
);

export default PanelListPage;
