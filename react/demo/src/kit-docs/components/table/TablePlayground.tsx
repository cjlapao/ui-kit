import { useEffect, useRef, useState } from "react";
import { Button, Panel, Table } from "@cjlapao/ui-kit";
import type {
  TableInfiniteScrollState,
  TablePaginationState,
  TableProps,
} from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  CAPTION_ATTR,
  CORE_COLUMNS,
  WIDE_COLUMNS,
  widen,
  wideOf,
  COPY,
  EVENTS_REPORT,
  FOOTER_REPORT,
  HEADER_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  ROWS_REPORT,
  SELECTORS,
  STAGE_CLASS,
  fleetOf,
  laterOf,
  loadingMessageOf,
  loadingOf,
  loaderProgressOf,
  loaderTypeOf,
  maxHeightOf,
  paginationOnOf,
  pageSizeOf,
  panelMinItemWidthOf,
  headerTitleOf,
  rowClassNameOf,
  rowClickOf,
  selectionOnOf,
  infiniteScrollOf,
  sortColumnOf,
  sortDirectionOf,
} from "./tableFixture";
import type { ServiceRow, WideRow } from "./tableFixture";
import { plainProps, tableCode, tableConfig, wideTableOf } from "./tablePlayground";

const quote = (value: string): string => `“${value}”`;

const classListOf = (el: Element | null | undefined): string =>
  (el?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean).join(" ");

const text = (el: Element | null | undefined): string =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();

/* A row the table washed as chosen carries a tone-coloured border; a changed row
 * carries the deeper fill plus the hover-brightener. Both are read out of the
 * classes the component itself put on the <tr>. */
const SELECTED_EDGE = /^border-[a-z]+-200$/;
const HIGHLIGHT_FILL = /^bg-[a-z]+-100$/;

/** The card the card view draws — the same one the Code view prints. */
const renderCard = (row: ServiceRow) => (
  <Panel variant="outlined" padding="sm">
    <p className="text-sm font-medium">{row.service}</p>
    <p className="text-xs text-neutral-500">
      {row.owner} · {row.region} · {row.uptime}%
    </p>
  </Panel>
);

/**
 * The preview. The reader's clicks belong to this component, not to the controls:
 * clicking a header re-sorts the body, clicking a chevron folds a group, clicking
 * "Load more" appends — and the hidden spans beside the card say what the rendered
 * table ended up holding, which is what the preview test reads.
 */
const Ledger = ({ state, set }: PlaygroundPreviewProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rowsRef = useRef<HTMLSpanElement | null>(null);
  const headerRef = useRef<HTMLSpanElement | null>(null);
  const footerRef = useRef<HTMLSpanElement | null>(null);
  const eventsRef = useRef<HTMLSpanElement | null>(null);

  const fleet = fleetOf(state);
  const later = laterOf(state);

  const selectionOn = selectionOnOf(state);
  const clickable = rowClickOf(state);
  const paged = paginationOnOf(state);
  const appending = infiniteScrollOf(state) && !paginationOnOf(state);
  const loading = loadingOf(state);

  /* The reader's own state, seeded from the controls. A new control value re-keys
   * this component, so the seeds re-apply instead of haunting the last table. */
  const [page, setPage] = useState(1);
  const [appended, setAppended] = useState<ServiceRow[]>([]);
  const [selected, setSelected] = useState<WideRow[]>(
    () => (selectionOn && fleet.length > 0 && !loading ? [widen(fleet[0])] : []),
  );
  const [told, setTold] = useState("Nothing clicked yet");

  /* The footer reads the whole ledger; the body shows the page the caller hands
   * over. The component counts, the caller slices — so the slicing happens here. */
  const fetched = appending ? fleet.concat(appended) : fleet;
  const size = pageSizeOf(state);
  // Widened last, after the paging and the appended pages, so the six extra fields
  // are a property of the row rather than of the dataset: `LEDGER` stays eight
  // fields wide and every fixture — paging, infinite scroll, the empty state — gets
  // the wide columns for free. The narrow set simply never reads them.
  const wide = wideTableOf(state);
  const rows = wideOf(paged
    ? fetched.slice((page - 1) * size, (page - 1) * size + size)
    : fetched);

  const toggleSelected = (row: WideRow): void => {
    const picked = selected.some((each) => each.id === row.id);
    setSelected(picked ? selected.filter((each) => each.id !== row.id) : selected.concat(row));
    setTold(`${picked ? "Unpicked" : "Picked"} ${row.service}`);
  };

  const chooseRow = (row: WideRow): void => {
    setTold(`Clicked ${row.service}, owned by ${row.owner}`);
  };

  const pagination: TablePaginationState | undefined = paged
    ? {
        page,
        pageSize: size,
        total: fleet.length,
        onPageChange: (next) => {
          setPage(next);
          setTold(`Page ${next}`);
        },
        onPageSizeChange: (next) => {
          set("pageSize", next);
          setPage(1);
          setTold(`${next} per page`);
        },
      }
    : undefined;

  const infiniteScroll: TableInfiniteScrollState | undefined = appending
    ? {
        hasMore: appended.length < later.length,
        onLoadMore: async () => {
          const next = later.slice(0, appended.length + 6);
          setAppended(next);
          setTold(`Appended ${next.length - appended.length} more rows`);
        },
      }
    : undefined;

  /* Reports on the paint that just happened, read out of the rendered table. */
  const writeReports = (): void => {
    const root = rootRef.current;
    if (!root) return;

    const bodyRows = Array.from(root.querySelectorAll<HTMLElement>(SELECTORS.row));
    const headerCells = Array.from(root.querySelectorAll<HTMLElement>(SELECTORS.headerCell));
    /* A header cell holds the sort button, and the button brings its own word
     * ("Toggle sort") along into the textContent — the title is what is left once
     * the button is taken out. */
    const cellLabel = (cell: Element): string => {
      const clone = cell.cloneNode(true) as HTMLElement;
      clone.querySelectorAll("button").forEach((button) => button.remove());
      return text(clone);
    };
    const labels = headerCells.map(cellLabel);
    const named = labels.filter((label) => label.length > 0);
    const pulses = root.querySelectorAll(SELECTORS.pulse).length;
    const busy = root.querySelector(SELECTORS.skeleton);
    /* A group band is a row of the body too, and it is the only thing in the body
     * carrying the fold, so the bands are split out before the rows are counted.
     * So is the one cell the empty state spans across the body. */
    const bands = bodyRows.filter(
      (rowEl) => rowEl.querySelector(SELECTORS.groupToggle) !== null,
    );
    const dataRows = bodyRows.filter(
      (rowEl) => !bands.includes(rowEl) && rowEl.querySelector("td[colspan]") === null,
    );
    const gridEl = root.querySelector<HTMLElement>("div.grid");
    const cards = gridEl ? Array.from(gridEl.children) : [];

    if (rowsRef.current) {
      const parts: string[] = [];
      if (cards.length > 0) {
        const template = (gridEl?.getAttribute("style") ?? "").match(/grid-template-columns:[^;]+/);
        parts.push(
          `${cards.length} ${cards.length === 1 ? "card stands" : "cards stand"} where the rows were, drawn by the caller's own renderer${
            template ? `, laid out at ${quote(template[0].replace(/\s+/g, " "))}` : ", laid out by the kit's own three-step grid"
          }`,
        );
      } else if (dataRows.length === 0 && loading && loaderTypeOf(state) === "skeleton") {
        parts.push(
          `the rows stand down for ${pulses} ${
            pulses === 1 ? "pulsing placeholder block" : "pulsing placeholder blocks"
          } and the region is marked aria-busy`,
        );
      } else if (dataRows.length === 0 && bands.length > 0) {
        parts.push(
          `${bands.length} ${bands.length === 1 ? "fold is" : "folds are"} shut, nothing open under ${bands.length === 1 ? "it" : "them"}`,
        );
      } else if (dataRows.length === 0) {
        const empty = text(root.querySelector("tbody td"));
        parts.push(`no row is drawn and the body reads ${quote(empty || "nothing")}`);
      } else {
        parts.push(
          bands.length > 0
            ? `${dataRows.length} ${
                dataRows.length === 1 ? "row sits" : "rows sit"
              } under ${bands.length} ${bands.length === 1 ? "fold" : "folds"}, across ${
                labels.length
              } ${labels.length === 1 ? "column" : "columns"}`
            : `${dataRows.length} ${dataRows.length === 1 ? "row" : "rows"} across ${
                labels.length
              } ${labels.length === 1 ? "column" : "columns"}`,
        );
        const washed = dataRows.filter((rowEl) =>
          classListOf(rowEl)
            .split(" ")
            .some((token) => SELECTED_EDGE.test(token)),
        ).length;
        if (washed > 0)
          parts.push(
            `${washed} ${washed === 1 ? "row carries" : "rows carry"} the chosen wash`,
          );
        const flagged = dataRows.filter((rowEl) => {
          const tokens = classListOf(rowEl).split(" ");
          return (
            tokens.some((token) => HIGHLIGHT_FILL.test(token)) &&
            tokens.includes("hover:brightness-95")
          );
        }).length;
        if (flagged > 0)
          parts.push(
            `${flagged} ${flagged === 1 ? "row is" : "rows are"} washed as the ones that changed`,
          );
        if (classListOf(dataRows[0]).includes("cursor-pointer"))
          parts.push("every row takes the pointer as a target");
        if (rowClassNameOf(state))
          parts.push("the paused rows are dimmed by classes the caller supplies");
      }
      if (loading && loaderTypeOf(state) !== "skeleton")
        parts.push(
          busy
            ? `the body is marked aria-busy while ${quote(
                loaderMessageOf(root, loadingMessageOf(state)),
              )} turns over the rows`
            : "the body is marked aria-busy",
        );
      rowsRef.current.textContent = parts.join("; ");
    }

    if (headerRef.current) {
      const parts: string[] = [];
      parts.push(
        labels.length > 0
          ? `the header reads ${named.map((label) => quote(label)).join(", ")}`
          : "no header cells are drawn",
      );
      /* A sortable-but-unordered header sits at aria-sort="other", which is not a
       * direction — only ascending or descending means the body is really ordered. */
      const sorted = headerCells.find((cell) => {
        const value = cell.getAttribute("aria-sort");
        return value === "ascending" || value === "descending";
      });
      parts.push(
        sorted
          ? `${quote(cellLabel(sorted))} carries aria-sort="${sorted.getAttribute("aria-sort")}"`
          : "no column carries a sort direction",
      );
      const handles = root.querySelectorAll(SELECTORS.separator).length;
      if (handles > 0)
        parts.push(
          `${handles} ${handles === 1 ? "edge carries" : "edges carry"} a role="separator" drag handle`,
        );
      const bar = Array.from(root.querySelectorAll<HTMLElement>("button[aria-label]"))
        .filter((button) => button.closest("thead") === null)
        .map((button) => button.getAttribute("aria-label") ?? "")
        .filter((label) => label.length > 0);
      if (bar.length > 0)
        parts.push(`the bar offers ${bar.map((label) => quote(label)).join(", ")}`);
      const caption = root.querySelector<HTMLElement>("div.font-semibold");
      if (caption) parts.push(`the bar is captioned ${quote(text(caption))}`);
      else {
        const asked = headerTitleOf(state);
        if (asked)
          parts.push(
            `${quote(asked)} waits outside the card: the bar only appears once it has a button to hold`,
          );
      }
      /* The three menus portal out of the card, so they are read from the document. */
      const menus = document.querySelectorAll(SELECTORS.menu).length;
      if (menus > 0)
        parts.push(`${menus} ${menus === 1 ? "menu is" : "menus are"} open above the card`);
      headerRef.current.textContent = parts.join("; ");
    }

    if (footerRef.current) {
      const foot = root.querySelector<HTMLElement>("div.shrink-0.border-t");
      const scroller = root.querySelector<HTMLElement>('[data-slot="table-infinite-scroll"]');
      const viewport = root.querySelector<HTMLElement>(SELECTORS.viewport);
      const parts: string[] = [];
      const cap = viewport?.style.maxHeight ?? "";
      if (cap) parts.push(`the body scrolls at ${cap}`);
      else if (viewport?.style.height === "100%") parts.push("the body fills its host");
      parts.push(foot ? `the footer reads ${quote(text(foot))}` : "no footer is drawn");
      if (scroller) {
        const announced = text(scroller.querySelector('[role="status"]'));
        const offered = Array.from(scroller.querySelectorAll("button")).map((button) =>
          text(button),
        );
        parts.push(
          announced
            ? `the append region announces ${quote(announced)}${
                offered.length ? `, with ${offered.map((label) => quote(label)).join(", ")} beside it` : ""
              }`
            : `the append region is quiet${
                offered.length ? `, offering ${offered.map((label) => quote(label)).join(", ")}` : ""
              }`,
        );
      }
      footerRef.current.textContent = parts.join("; ");
    }

    if (eventsRef.current) {
      const pressed = Array.from(root.querySelectorAll<HTMLElement>("button[aria-pressed]"))
        .filter((button) => button.getAttribute("aria-pressed") === "true")
        .map((button) => button.getAttribute("aria-label") ?? text(button));
      eventsRef.current.textContent = [
        told,
        pressed.length
          ? `${pressed.map((label) => quote(label)).join(", ")} is pressed`
          : null,
        selected.length
          ? `${selected.length} ${selected.length === 1 ? "row is" : "rows are"} picked`
          : null,
      ]
        .filter(Boolean)
        .join("; ");
    }
  };

  /* The reports describe the paint that just happened, so they are written after
   * it — on every render, and again whenever the table changes underneath React: a
   * sort landing, a group folding, an append arriving, a menu opening. The spans
   * they write into sit outside the watched subtree, so a report never re-triggers
   * a read. */
  const write = useRef(writeReports);
  write.current = writeReports;
  useEffect(() => {
    writeReports();
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new MutationObserver(() => write.current());
    observer.observe(root, {
      attributes: true,
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, []);

  const sorted = sortColumnOf(state);
  const extra = plainProps(state) as Partial<TableProps<WideRow>>;

  /* Three knobs print themselves rather than riding the plain list, so the card has
   * to pick them up by hand — under the same conditions the controls show them. */
  const progress =
    loading && loaderTypeOf(state) === "progress" ? loaderProgressOf(state) : undefined;
  const cap = maxHeightOf(state);
  const cardWidth = state.panelItem === true ? panelMinItemWidthOf(state) : undefined;

  const props: TableProps<WideRow> = {
    columns: wide ? WIDE_COLUMNS : CORE_COLUMNS,
    data: rows,
    ...extra,
    ...(selectionOn ? { selectedItems: selected, rowKey: (row) => row.id } : {}),
    ...(selectionOn
      ? { onRowClick: toggleSelected }
      : clickable
        ? { onRowClick: chooseRow }
        : {}),
    ...(state.rowHighlight === true
      ? { rowHighlight: (row) => row.status === "degraded" }
      : {}),
    ...(state.rowClassName === true
      ? { rowClassName: (row) => (row.status === "paused" ? "opacity-60" : "") }
      : {}),
    ...(state.hideChannel === true
      ? {
          columnVisibility: {
            service: true,
            owner: true,
            region: true,
            channel: false,
            uptime: true,
            status: true,
          },
        }
      : {}),
    ...(state.columnWidths === true ? { columnWidths: { service: 260 } } : {}),
    ...(sorted ? { defaultSort: { columnId: sorted, direction: sortDirectionOf(state) } } : {}),
    ...(pagination ? { pagination } : {}),
    ...(infiniteScroll ? { infiniteScroll } : {}),
    ...(progress !== undefined && progress > 0 ? { loaderProgress: progress } : {}),
    ...(cap !== undefined && cap > 0 ? { maxHeight: cap } : {}),
    ...(cardWidth !== undefined && cardWidth > 0 ? { panelMinItemWidth: cardWidth } : {}),
    ...(state.panelItem === true ? { panelItem: renderCard } : {}),
    ...(state.footer === true
      ? {
          footer: (
            <p className="text-xs text-neutral-500">Uptime is measured over the last 30 days.</p>
          ),
        }
      : {}),
    ...(state.headerActions === true ? { headerActions: <Button size="xs">Deploy</Button> } : {}),
    onSortChange: (next) =>
      setTold(
        next
          ? `Sorted by ${next.columnId} ${
              next.direction === "asc" ? "lowest first" : "highest first"
            }`
          : "Sort cleared",
      ),
    onViewChange: (next) => setTold(next === "panel" ? "Card view opened" : "Table view opened"),
    onGroupByChange: (columnId) =>
      setTold(columnId ? `Grouped by ${columnId}` : "Grouping cleared"),
  };

  const onPage = Math.max(1, Math.ceil(fleet.length / size));
  const onThisPage = Math.max(0, Math.min(size, fleet.length - (page - 1) * size));

  return (
    <div className="flex flex-col gap-3" data-stage={STAGE_CLASS}>
      <p className="text-xs text-neutral-500 dark:text-neutral-400" {...{ [CAPTION_ATTR]: "" }}>
        {loading
          ? loaderTypeOf(state) === "skeleton"
            ? `The same ${fleet.length} ${
                fleet.length === 1 ? "service" : "services"
              }, standing down behind pulsing placeholders.`
            : `The same ${fleet.length} ${
                fleet.length === 1 ? "service" : "services"
              }, with the ${loaderTypeOf(state)} treatment laid over them.`
          : fleet.length === 0
            ? "Nothing has arrived, and the body says so in the kit's own words."
            : paged
              ? `Page ${page} of ${onPage} of ${fleet.length} services — ${onThisPage} ${
                  onThisPage === 1 ? "row" : "rows"
                } on this one.`
              : `The ledger of ${rows.length} ${
                  rows.length === 1 ? "service" : "services"
                }, drawn straight from the columns the page declares.`}
      </p>
      <div ref={rootRef} {...{ [ROOT_ATTR]: "" }}>
        <Table {...props} />
      </div>
      <span hidden ref={rowsRef} {...{ [REPORT_ATTR]: ROWS_REPORT }} />
      <span hidden ref={headerRef} {...{ [REPORT_ATTR]: HEADER_REPORT }} />
      <span hidden ref={footerRef} {...{ [REPORT_ATTR]: FOOTER_REPORT }} />
      <span hidden ref={eventsRef} {...{ [REPORT_ATTR]: EVENTS_REPORT }} />
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Card, header bar and body are one component. The menus portal out of the card and above it,
        the sort lives on real buttons inside the header cells, and the folds are the only keyboard
        affordance the table adds itself — everything else is a button, a checkbox or a radio the
        browser already knows how to drive.
      </p>
    </div>
  );
};

/** What the controls column says about the state the reader is looking at. */
const hintFor = (state: PlaygroundState): string => {
  const paged = paginationOnOf(state);
  const appending = infiniteScrollOf(state) && !paged;
  if (loadingOf(state))
    return "Loading is on: the body region carries aria-busy and the treatment named above is drawn over the rows — the skeleton replaces them outright.";
  if (String(state.dataset ?? "ledger") === "none")
    return "Nothing has arrived: read the empty state in the body's own words.";
  if (paged && infiniteScrollOf(state))
    return "Both paging modes asked for the same job: the footer pager wins and the append region sits out.";
  if (appending)
    return "The append region sits under the body — press Load more and the rows grow by the second page.";
  if (paged)
    return "The footer is the kit's own: a localized readout, a page-size select and Previous / Next, driven by the state above.";
  if (String(state.groupBy ?? "none") !== "none" || String(state.defaultGroupBy ?? "none") !== "none")
    return "Tab to a fold and press Enter or Space — the group closes without a pointer.";
  if (state.panelItem === true)
    return "The bar gained a second button: the same rows as cards, one grid away.";
  return "Click a sortable header and read the aria-sort it leaves behind.";
};

/* A new dataset, sort, grouping or paging mode is a new table rather than a live edit:
 * the seeds — starting page, picked rows, appended rows, starting view — belong to the
 * table the reader had, not to the one they are now asking for. */
const Stage = (props: PlaygroundPreviewProps) => (
  <Ledger
    key={[
      props.state.dataset,
      props.state.defaultSort,
      props.state.sortDirection,
      props.state.groupBy,
      props.state.defaultGroupBy,
      props.state.defaultGroupExpanded,
      props.state.pagination,
      props.state.infiniteScroll,
      props.state.pageSize,
    props.state.panelItem,
    props.state.defaultView,
    props.state.selection,
    // A different column set is a different table: resized widths, pinned columns and
    // hidden columns from the narrow one would otherwise be inherited by the wide one.
    props.state.wideTable,
  ].join(":")}
    {...props}
  />
);

/* The Loader is a role="status" region: the spinner's own word sits in it beside
 * the caller's label, and the append region is a second status node of its own.
 * The message the caller asked for is the last thing said inside the overlay. */
const loaderMessageOf = (root: HTMLElement, asked?: string): string => {
  const said = Array.from(root.querySelectorAll<HTMLElement>(SELECTORS.status))
    .filter((node) => !node.closest(`[data-slot="table-infinite-scroll"]`))
    .flatMap((node) => [node.getAttribute("aria-label") ?? "", ...Array.from(node.querySelectorAll("div")).map((each) => each.textContent ?? "")])
    .map((value) => value.trim())
    .filter((value) => value.length > 0 && value !== COPY.loading && !value.startsWith(COPY.loading));
  return said.length > 0 ? (said[said.length - 1] as string) : asked && asked !== COPY.loading ? asked : COPY.loading;
};

export function TablePlayground() {
  const playground = usePlayground(tableConfig);
  return (
    <Playground
      playground={playground}
      code={tableCode}
      preview={Stage}
      filename="LedgerDemo.tsx"
      hint={hintFor}
    />
  );
}

export default TablePlayground;
