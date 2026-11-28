import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { TablePlayground } from "./TablePlayground";
import { COLUMN_PROPS, COPY, COPY_DE, TABLE_PROPS } from "./tableFixture";
import Surfaces from "./examples/Surfaces";
import surfacesCode from "./examples/Surfaces.tsx?raw";
import Densities from "./examples/Densities";
import densitiesCode from "./examples/Densities.tsx?raw";
import Paging from "./examples/Paging";
import pagingCode from "./examples/Paging.tsx?raw";
import Grouping from "./examples/Grouping";
import groupingCode from "./examples/Grouping.tsx?raw";
import LoadingAndEmpty from "./examples/LoadingAndEmpty";
import loadingAndEmptyCode from "./examples/LoadingAndEmpty.tsx?raw";
import Persistence from "./examples/Persistence";
import persistenceCode from "./examples/Persistence.tsx?raw";

export default function TablePage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Table"
        description="Two arrays in — columns and rows — and a data grid out, sitting on the same panel surface as every other card. Sorting, grouping, paging or appending, the three settings menus, an optional card view, and opt-in persistence of whatever the reader configured. Density is a three-step scale orthogonal to the surface, loading has three treatments, and everything the table says out loud comes from the kit's own dictionary."
      />

      <TablePlayground />

      <PropsTable props={TABLE_PROPS} />
      <PropsTable title="What each column holds" props={COLUMN_PROPS} />

      <ExampleCard
        title="The card it sits in"
        description="The table's container is the shared panel surface, so the six treatments a Panel takes are the six a table takes. Tone washes the header band, the zebra, the hover and the chosen row together; color tints only the controls, which is why a tone-less table still highlights like the rest of the kit."
        code={surfacesCode}
        filename="Surfaces.tsx"
      >
        <Surfaces />
      </ExampleCard>

      <ExampleCard
        title="Three row scales, and the rules are separate"
        description="default, compact and minimal change the cell padding and nothing else — compact on outlined reads like compact on glass. The internal rules are their own dials: bordered draws the grid, noBorders takes it away, striped bands alternate rows in the table's own tone, and hoverable can be switched off entirely."
        code={densitiesCode}
        filename="Densities.tsx"
      >
        <Densities />
      </ExampleCard>

      <ExampleCard
        title="Too many rows: page them, or append them"
        description="Pagination is fully controlled, so the localized readout, the page-size select and Previous / Next can never disagree with the rows on screen. infiniteScroll is a request contract instead — hasMore and onLoadMore — and the region near the body bottom asks for the next page early; its end marker waits until the rows actually overflow, and a failed page gets its own retry."
        code={pagingCode}
        filename="Paging.tsx"
      >
        <Paging />
      </ExampleCard>

      <ExampleCard
        title="Grouping the page decides, and grouping the reader decides"
        description="groupBy fixes the column and keeps the picker out of the bar; groupable hands the choice over, with defaultGroupBy as the starting point and onGroupByChange as the place to persist it. showGroupHeader={false} keeps the ordering and drops the bands. The bar's other three menus — Columns, Sticky columns, resizable edges — are the other opt-ins, and the actions column sits out of all of them."
        code={groupingCode}
        filename="Grouping.tsx"
      >
        <Grouping />
      </ExampleCard>

      <ExampleCard
        title="Three loading treatments, two empty states"
        description="The spinner and the progress bar pin a Loader over the body while the rows stay put underneath; the skeleton replaces the rows with pulsing placeholders shaped like the table. All three mark the body region aria-busy, and loadingMessage is what names the overlay out loud. An empty table answers in the kit's own localized line until a page hands it something better."
        code={loadingAndEmptyCode}
        filename="LoadingAndEmpty.tsx"
      >
        <LoadingAndEmpty />
      </ExampleCard>

      <ExampleCard
        title="Remembering what the reader configured"
        description="A storageKey turns persistence on: hidden columns, widths, the active view, the grouping and the pins round-trip through the adapter under a composed {prefix}:{key}. An explicit tableSettings still wins on mount, and without a key nothing is stored at all. This page's adapter keeps its entries in memory so you can read exactly what would have been saved."
        code={persistenceCode}
        filename="Persistence.tsx"
      >
        <Persistence />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The body is a real <C>table</C>: <C>role="row"</C> and <C>role="cell"</C> on the body,
            <C>th scope="col"</C> on every header cell, and <C>aria-sort</C> on the sorted one — so
            a screen reader announces the column a value belongs to rather than a column count. The
            group fold is a <C>role="button"</C> carrying <C>aria-expanded</C> and a localized label
            (<C>{'expandGroup = "Expand group {name}"'}</C>), the bar&rsquo;s
            menu buttons and view switch carry <C>aria-pressed</C>, and the menus themselves are
            native checkboxes (Columns, Sticky columns) and radios (Group by) with localized labels
            — nothing depends on a visible caption. A loading body is <C>aria-busy</C>; the append
            region and the Loader are <C>role="status"</C>; a draggable column edge is{" "}
            <C>role="separator"</C>.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            The table adds exactly one keyboard affordance of its own, and every other path is a
            real control the browser already drives.
          </p>
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    walks onto the header&rsquo;s sort buttons, the bar&rsquo;s menu buttons and view
                    switch, the fold, the footer&rsquo;s page controls and the append region&rsquo;s
                    button — all of them real <C>button</C> elements in the page&rsquo;s own order.
                  </>
                ),
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    on a sort header cycles that column: ascending, then descending, then cleared —
                    the header cell is a <C>button</C>, so the browser supplies the key.
                  </>
                ),
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    on a group&rsquo;s fold opens or closes the group&rsquo;s rows. This is the one
                    handler the table attaches itself, and it calls <C>preventDefault()</C> so
                    Space does not also scroll the page.
                  </>
                ),
              },
              {
                keys: ["Escape"],
                action: (
                  <>
                    closes whichever settings menu is open — Columns, Group by or Sticky columns —
                    and stops the event, so the page behind does not close along with it. It does
                    nothing while no menu is open.
                  </>
                ),
              },
              {
                keys: ["Arrow keys"],
                action: (
                  <>
                    move the choice inside the Group by picker, which is a native radio group.
                    Outside it, nothing is trapped: the body is a plain scrolling region, so the
                    arrows scroll it and the rows are never moved by a key.
                  </>
                ),
              },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Contrast and motion">
          <p>
            Rows, headers, bar buttons and menu items all show a <C>focus-visible</C> ring in the
            table&rsquo;s accent, and the fill a row takes under the pointer is one shade per zebra
            parity — so a hovered striped row never reads as a group band. A chosen row and a
            changed row are told apart by more than hue: the first takes a tone-coloured border, the
            second a deeper fill plus a left border that pulses. Motion is otherwise minimal:{" "}
            <C>transition-colors duration-150</C> on the row fills, and the skeleton&rsquo;s{" "}
            <C>animate-pulse</C> is paired with <C>motion-reduce:animate-none</C>. The changed
            row&rsquo;s pulsing left border has no such guard, so a page that must hold still should
            say so with its own <C>rowClassName</C>.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Every word the table speaks itself comes from the kit dictionary under{" "}
            <C>kit.table.*</C> — the empty line (<C>{COPY.empty}</C>), the bar&rsquo;s{" "}
            <C>{COPY.columns}</C>, <C>{COPY.groupBy}</C> and <C>{COPY.stickyColumns}</C> with their
            longer <C>aria-label</C>s, the sort tooltips, the fold&rsquo;s expand/collapse labels,
            the footer&rsquo;s <C>{"Showing {from} to {to} of {total} results"}</C>,{" "}
            <C>{"{size} per page"}</C>, <C>{COPY.previous}</C> / <C>{COPY.next}</C> and{" "}
            <C>{"Page {page} of {pages}"}</C>, and the append region&rsquo;s{" "}
            <C>{COPY.loadMore}</C>, <C>{COPY.loadingMore}</C>, <C>{COPY.loadMoreError}</C> and{" "}
            <C>{COPY.retryLoadMore}</C>. Switching the kit locale switches all of them —{" "}
            <C>de</C> reads <C>{COPY_DE.empty}</C> — and the count formats arrive already localized
            with the rest. What stays the page&rsquo;s own words is the data: column headers,{" "}
            <C>headerTitle</C>, <C>emptyState</C> and every cell are yours to translate, and
            <C>align</C> is a physical edge, not a logical one — <C>"right"</C> is{" "}
            <C>text-align: right</C> — so a numeric column stays on the right even when the page runs
            right-to-left; following the reading order instead is the page&rsquo;s own class to give.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
