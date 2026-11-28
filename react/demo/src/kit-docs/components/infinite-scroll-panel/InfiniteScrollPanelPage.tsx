/**
 * The Infinite Scroll Panel page.
 *
 * Four things this page insists on saying out loud, each of them a claim the
 * preview test can see through: the footer's spinner is a picture of `hasMore`,
 * not of a request, so a panel can be spinning with nothing in the air; the end
 * marker answers a measurement that a zero-height box cannot take and therefore
 * guesses "overflowing", which is also why it is the only thing that ever says
 * there is no more; the sentence a failed page leaves on screen — with its one
 * button — is the only state in the file with no prop to reword or replace it,
 * while the two strings a reader might want translated are prop defaults; and
 * `columns` fills its buckets top to bottom, so the order on the page is not the
 * order in the array, which the component's own doc comment admits.
 */
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import InfiniteScrollPanelPlayground from "./InfiniteScrollPanelPlayground";
import Layouts from "./examples/Layouts";
import layoutsCode from "./examples/Layouts.tsx?raw";
import MasonryFeed from "./examples/MasonryFeed";
import masonryFeedCode from "./examples/MasonryFeed.tsx?raw";
import ReadingOrder from "./examples/ReadingOrder";
import readingOrderCode from "./examples/ReadingOrder.tsx?raw";
import Retry from "./examples/Retry";
import retryCode from "./examples/Retry.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import {
  DEFAULT_MIN_COLUMN_WIDTH,
  DEFAULT_ROOT_MARGIN,
  GAP_PX,
  HARD_CODED_COPY,
  ISP_FEED_PROPS,
  ISP_KEYS,
  ISP_KEYLESS,
  ISP_LABELS,
  ISP_LAYOUT_PROPS,
  ISP_SURFACE_PROPS,
  ISP_VARIANTS,
  LITERALS_CODE,
  MASONRY_ROW_PX,
  RETRY_LABEL,
} from "./infiniteScrollPanelFixture";

export default function InfiniteScrollPanelPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Infinite Scroll Panel"
        description="A scrolling list that fetches the next page as the end comes into view, with masonry, grid, balanced-column and list layouts — plus first-load, empty, end and retry states. The card is a Panel, so `raisedSurface` can force the first nested-panels depth step — the tinted-card-on-matching-background fix."
      />

      <InfiniteScrollPanelPlayground />

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6">
          The component owns no data and asks for none. Four props are required —{" "}
          <C>items</C>, <C>hasMore</C>, <C>onLoadMore</C> and <C>renderItem</C> — and the
          first three are the whole contract: you hold the array, you say whether there is
          more of it, and you hand back a promise when the panel needs another slice. The{" "}
          <C>onLoadMore</C> result is awaited and never inspected; a rejection is what turns
          the footer into the retry state, and the same value is handed to <C>onError</C>{" "}
          untouched — which matters, because a rejection of a falsy value still produces a
          synthetic <C>Error("Failed to load more items")</C> for the UI while{" "}
          <C>onError</C> is called with the falsy original.
        </p>
        <p className="text-sm leading-6">
          Paging is an <C>IntersectionObserver</C> watching a one-pixel <C>div</C> that is
          only rendered while more may arrive or a page has failed. <C>rootMargin</C> becomes
          its <C>0px 0px Npx 0px</C> margin, so the request goes out{" "}
          {DEFAULT_ROOT_MARGIN}px before the sentinel is visible by default. The request
          itself is guarded four ways — mounted, not already in flight, not loading the first
          page, and <C>hasMore</C> — and one more way that is easy to miss: the observer will
          not ask twice for the same <C>itemCount</C>, so an endpoint that returns an empty
          page with <C>hasMore</C> still true cannot spin the loop. The other loop is{" "}
          <C>minItems</C>, which keeps fetching until the panel holds at least that many, and
          it stops on a failure as readily as on a success. Hold an error and the observer is
          not attached at all: scrolling is not a way out, and the only exit is the button in
          the footer.
        </p>
        <p className="text-sm leading-6">
          Everything else about this component is a measurement. The column count comes from
          a <C>ResizeObserver</C> on the panel dividing its <C>clientWidth</C> by{" "}
          <C>minColumnWidth</C> plus a hardcoded {GAP_PX}px gutter — {DEFAULT_MIN_COLUMN_WIDTH}
          px by default — and the masonry spans come from a second <C>ResizeObserver</C>{" "}
          measuring each tile against a {MASONRY_ROW_PX}px auto-row. Both are constructed
          without a platform guard, so a server or a test environment without a stub needs one
          provided. Those spans are written straight onto the cell wrappers as an imperative
          style, and nothing removes them — switch masonry to grid and the cells keep whatever
          masonry measured, which a browser drops when the number came out{" "}
          <C>span NaN</C> and obeys when it did not. The end marker answers{" "}
          <C>useScrollOverflow</C>, which excludes the marker's own box from the measurement so
          that showing it cannot be what made it worth showing; when the box measures zero —
          hidden tab, <C>display:none</C> parent, an unmounted frame — that hook guesses{" "}
          <C>true</C>, and a list nobody can see is declared to be overflowing.
        </p>
        <PropsTable title="Driving the feed" props={ISP_FEED_PROPS} />
        <PropsTable title="Layout" props={ISP_LAYOUT_PROPS} />
        <PropsTable title="Surface" props={ISP_SURFACE_PROPS} />
        <p className="text-sm leading-6">
          {ISP_VARIANTS.length} variants, and the default is <C>plain</C> for a reason: this is
          a component you drop inside a card your app already owns. Pick any other and the panel
          becomes a <C>Panel</C>, which is where <C>tone</C>, <C>corner</C>, the glass trio and{" "}
          <C>raisedSurface</C> stop being decoration and start being the reason the frame is
          visible at all.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Masonry feed"
          description="The canonical case: pages of uneven-height cards load as you scroll, and a custom end marker appears once the feed is exhausted."
          code={masonryFeedCode}
          filename="MasonryFeed.tsx"
        >
          <MasonryFeed />
        </ExampleCard>
        <ExampleCard
          title="The four layouts"
          description="The same twelve items in masonry, grid, columns and list. Grid reads left to right; columns fills each column top-to-bottom, so reading order runs down."
          code={layoutsCode}
          filename="Layouts.tsx"
        >
          <Layouts />
        </ExampleCard>
        <ExampleCard
          title="States"
          description="The empty state with a custom message, the first-page spinner, and the end-of-list marker."
          code={statesCode}
          filename="States.tsx"
        >
          <States />
        </ExampleCard>
        <ExampleCard
          title="A page that fails"
          description="The retry state, and the fact that the reason never reaches the screen: the footer's sentence is fixed, and the error only arrives through onError."
          code={retryCode}
          filename="Retry.tsx"
        >
          <Retry />
        </ExampleCard>
        <ExampleCard
          title="Reading order"
          description="The same nine tiles in grid and in columns, plus columns under dir=rtl, so the order the array is in and the order you read are visibly different things."
          code={readingOrderCode}
          filename="ReadingOrder.tsx"
        >
          <ReadingOrder />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The component's only announcement is <C>aria-busy</C> on the scroll area. The
            region that scrolls has no role and no name, the scrollbar is hidden from assistive
            technology, and every sentence the footer can produce lives in a plain div.
          </p>
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {ISP_LABELS.map((row) => (
              <li key={`${row.node}:${row.said}`}>
                <C>{row.node}</C> says <strong>{row.said}</strong> — {row.when}.
              </li>
            ))}
          </ul>
          <p>
            Two things on that list the component does well: <C>aria-busy</C> lands exactly
            where a reader would look, and the sentinel is <C>aria-hidden</C>, so the mechanism
            that triggers a fetch never becomes content. Everything else is left to the app. A
            scroll region with no <C>role</C> and no name is legal, but it is also a region a
            reader cannot jump to, and <C>ScrollArea</C> accepts a <C>viewportRole</C> that this
            component never passes. The grid is not a <C>list</C> either — its cells are divs —
            so the count of tiles is never spoken, and the marker that says the feed is
            finished appears in a div with no role, which means it announces nothing when it
            arrives.
          </p>
          <p>
            The footer deserves one more paragraph, because it is the one place where the
            picture and the fact can disagree. The block with <C>Spinner</C> and{" "}
            <C>"Loading more..."</C> is rendered whenever <C>hasMore</C> is true and no page has
            failed — not when a request is in flight. An app that leaves <C>hasMore</C> on a
            little too long gets a panel that appears to be fetching forever while{" "}
            <C>aria-busy</C> says it is idle, and the only difference a reader can perceive
            between those two states is the one the component does broadcast.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            No key handler is installed anywhere in this file or its two hooks, so everything a
            keyboard can do here is the browser's own doing — the right answer for a scroll
            surface, and also the reason there is no key for the one control the component
            renders.
          </p>
          <KeyboardSupportTable bindings={ISP_KEYS} />
          <p className="pt-2 text-sm leading-6">And the rest, said plainly: {ISP_KEYLESS[0]?.action}</p>
          <p>
            The scroll region being a tab stop only when it overflows is a deliberate kindness —
            a list that fits on one page should not put a focusable box in the way — but it has
            a consequence: the keyboard path to a long feed runs through a region with no name,
            and the only named control in the component appears after something has already gone
            wrong. A feed you can only reach by scrolling is a feed whose pagination is invisible
            to anyone navigating by structure. The fix lives in the app, not in this file: an
            explicit "load the next page" button, which the component is happy to have you render
            yourself.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Two of the five sentences are prop defaults and can be reworded; three are welded
            in, including the only sentence the component says when something has gone wrong.
          </p>
          <A11yCode code={LITERALS_CODE} filename="InfiniteScrollPanel.tsx" />
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {HARD_CODED_COPY.map((row) => (
              <li key={row.text}>
                <C>{row.text}</C> — {row.where}; {row.note}.
              </li>
            ))}
          </ul>
          <p>
            The asymmetry is the finding. <C>emptyMessage</C> and <C>endMessage</C> are props, so
            an app can put them in a dictionary — and <C>loadingComponent</C> covers the spinner
            in both of its two homes, so "Loading more..." can be replaced whole. The failure
            cannot: there is no <C>errorComponent</C>, no <C>errorMessage</C>, and the sentence is
            not passed through <C>t()</C>, so a translated app shows its own language everywhere
            except on the one state where a user most needs to know what happened. {RETRY_LABEL}{" "}
            fares slightly better, being a <C>Button</C> child rather than a component's own text,
            but it is still a literal here.
          </p>
          <p>
            What raises this above an oversight is that the translation work is already done. All
            four of those sentences — the failure, its button, the loading line and the end marker
            — sit in every built-in catalog under <C>kit.table.loadMoreError</C>,{" "}
            <C>kit.table.retryLoadMore</C>, <C>kit.table.loadingMore</C> and{" "}
            <C>kit.table.endOfResults</C>, and the Table's own infinite-scroll footer asks for
            exactly those keys. So a German app gets a German table footer and an English
            infinite-scroll footer saying the same thing in two languages, and the file that never
            asks the dictionary for anything is the one that loses. The fifth line, the empty
            state's, is in no catalog at all: that sentence has never been translated for anybody.
          </p>
          <p>
            Nothing else in the file is locale-aware, and one thing in it is awkward for some
            locales. The <C>columns</C> layout fills each bucket top to bottom, so where a reader
            starts depends on the script they read in — the example above shows the numbers
            running down the first column, and again mirrored under <C>dir="rtl"</C>. Numbers are
            plain interpolations with no <C>Intl.NumberFormat</C> in sight, so there is no locale
            to blame for separators and none to thank either: the only styling any string gets is
            Tailwind's <C>tracking-wider</C> on words the component cannot translate.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
