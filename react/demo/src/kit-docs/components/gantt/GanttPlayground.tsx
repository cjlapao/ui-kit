import { useCallback, useEffect, useRef, useState } from "react";
import {
  Button,
  Gantt,
  I18nProvider,
  Pill,
  Rocket,
  type GanttProps,
} from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  BARS_REPORT,
  CAPTION_ATTR,
  CATALOG_COPY,
  DEMO_TODAY,
  CHROME_ATTR,
  FRAME_ATTR,
  HEAD_REPORT,
  LAST_REPORT,
  LINKS_REPORT,
  LOG_ATTR,
  PRESET_LABEL,
  REPORT_ATTR,
  ROOT_ATTR,
  ROWS_REPORT,
  SELECTORS,
  STAGE_CLASS,
  STATES_REPORT,
  TODAY_REPORT,
  captionOf,
  stageFactsOf,
  type GanttScene,
  type StageFacts,
} from "./ganttFixture";
import {
  GROUPINGS,
  HEADLINE,
  ICON_CLASS,
  PILL_COPY,
  ganttCode,
  ganttConfig,
  previewPropsOf,
} from "./ganttPlayground";

/**
 * The live chart. It is the same thing the Code view prints — a plan, a header
 * and a set of handlers — plus two pieces of honest bookkeeping the page leans
 * on: a log of what the chart told the page it did, and a read-out of what the
 * chart actually painted, measured from the DOM rather than asserted from the
 * props. Neither is inside the subtree the read-out measures.
 */

/** One line of the event log, newest first. */
interface Entry {
  id: number;
  text: string;
}

const quote = (value: string): string => `“${value}”`;

const plural = (count: number, one: string, many?: string): string =>
  `${count} ${count === 1 ? one : (many ?? `${one}s`)}`;

/** The nodes the header switches hand over — the literals the Code view prints. */
const HEADER_BUTTONS = (groupBy: string, onGroupBy: (key: string) => void) => (
  <div className="flex items-center gap-1.5">
    {GROUPINGS.map((key) => (
      <Button
        key={key}
        type="button"
        size="sm"
        variant={groupBy === key ? "solid" : "outline"}
        onClick={() => onGroupBy(key)}
        data-gantt-header-btn=""
      >
        By {key}
      </Button>
    ))}
  </div>
);

const LIVE_PILL = (
  <Pill tone="emerald" size="sm" data-gantt-chart-actions="">
    {PILL_COPY}
  </Pill>
);

const HEADER_ICON = <Rocket data-gantt-chart-icon="" className={ICON_CLASS} />;

const sceneOf = (state: PlaygroundState): GanttScene => {
  const view = previewPropsOf(state);
  return {
    preset: view.preset,
    span: view.span,
    loading: view.loading,
    editable: view.editable,
    lanes: view.lanes.length > 0,
    links: view.links.length > 0,
    locale: view.locale,
  };
};

const EMPTY_FACTS: StageFacts = {
  taskRows: 0,
  laneRows: 0,
  bars: 0,
  milestones: 0,
  arrows: 0,
  skeleton: false,
  skeletonRows: 0,
  emptyText: null,
  loader: null,
  zoomButtons: 0,
  zoomFrozen: false,
  headerPill: null,
  headerButtons: 0,
  headerIcon: false,
  columnTitles: [],
  laneLabels: [],
  todayChip: null,
  selectedBar: null,
  resizeHandles: 0,
  mobile: false,
  listRows: 0,
  sections: 0,
  pills: 0,
  timeBars: 0,
  listTabs: 0,
  selectedRow: null,
};

function Stage({ state }: PlaygroundPreviewProps) {
  const view = previewPropsOf(state);
  const copy = CATALOG_COPY[view.locale];

  /* The plan is the page's, not the chart's: drags write here, and a reset
   * hands the fixture's copy back. */
  const [tasks, setTasks] = useState(view.tasks);
  const [links, setLinks] = useState(view.links);
  const [rowOrder, setRowOrder] = useState<string[]>([]);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [groupBy, setGroupBy] = useState("epic");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);

  const rootRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const write = useRef<(text: string) => void>(() => {});
  write.current = (text: string) => {
    nextId.current += 1;
    setEntries((current) => [{ id: nextId.current, text }, ...current].slice(0, 8));
  };

  const seed = useCallback(() => {
    setTasks(view.tasks);
    setLinks(view.links);
    setRowOrder([]);
    setWidths({});
    setEntries([]);
  }, [view.tasks, view.links, view]);

  /* The plan belongs to the controls. A new preset, or dependencies and lanes
   * switched away, re-seeds the working copies the reader has been dragging —
   * a chart with its links switched off must not keep drawing last minute's. */
  const planKey = `${view.preset}:${view.tasks.length}:${view.links.length}:${view.lanes.length}`;
  const seeded = useRef(planKey);
  useEffect(() => {
    if (seeded.current === planKey) return;
    seeded.current = planKey;
    setTasks(view.tasks);
    setLinks(view.links);
    setRowOrder([]);
    setWidths({});
  }, [planKey, view.tasks, view.links]);

  /* Read the chart back. Every number the stage prints comes from this walk:
   * it runs on the committed DOM, then again whenever the chart rearranges
   * itself — a drag, a re-route, a loader arriving — without touching props. */
  const chipWord = view.labels?.today ?? copy.today;
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const measure = () => setFacts(stageFactsOf(node, chipWord));
    measure();
    let frame = 0;
    const observer = new MutationObserver(() => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    });
    observer.observe(node, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "aria-label", "data-row-key", "data-gantt-bar"],
    });
    return () => {
      observer.disconnect();
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [state, entries.length, chipWord]);

  const chartProps = {
    ...view.props,
    tasks: view.tasks.length === 0 ? [] : tasks,
    links: view.links.length === 0 ? [] : links,
    lanes: view.lanes,
    /* The plan is anchored to a fixed day, so the today line has to be told
     * which day that is — left to itself the chart would draw it a thousand
     * miles to the right of the bars. */
    today: DEMO_TODAY,
    rowOrder,
    columnWidths: Object.keys(widths).length > 0 ? widths : undefined,
    icon: view.header.icon ? HEADER_ICON : undefined,
    title: view.header.title ? HEADLINE.title : undefined,
    subtitle: view.header.title ? HEADLINE.subtitle : undefined,
    actions: view.header.pill && !view.loading ? LIVE_PILL : undefined,
    headerActions:
      view.header.actions && !view.loading
        ? HEADER_BUTTONS(groupBy, (key) => {
            setGroupBy(key);
            write.current(`grouped by ${quote(key)}`);
          })
        : undefined,
    labels: view.labels,
    onTasksChange: (next: typeof tasks) => {
      setTasks(next);
      write.current("dates or progress edited");
    },
    onLinksChange: (next: typeof links) => {
      setLinks(next);
      write.current(`dependencies → ${next.length}`);
    },
    onReorder: (next: string[]) => {
      setRowOrder(next);
      write.current(`top-level order rewritten across ${next.length} rows`);
    },
    onSelect: (id: string | null) =>
      write.current(id === null ? "selection cleared" : `selected ${quote(id)}`),
    onColumnWidthChange: (next: Record<string, number>) => {
      setWidths(next);
      write.current("columns resized");
    },
  } as unknown as GanttProps;

  const chart = <Gantt {...chartProps} />;
  const scene = sceneOf(state);
  const bounded = state.fullHeight === true;

  return (
    <div className="w-full space-y-3">
      {/* The page the chart is dropped into. It is demo chrome, not part of the
          component: a strip of app above a card, so the surfaces have something
          to sit against. */}
      <div
        {...{ [CHROME_ATTR]: "" }}
        className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-2.5 dark:border-neutral-700 dark:bg-neutral-900"
      >
        <div className="flex items-center gap-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
          <span>Deliveries</span>
          <span aria-hidden="true">/</span>
          <span>Northwind Logistics GmbH</span>
        </div>
        <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
          {PRESET_LABEL[view.preset]}
        </span>
      </div>

      <div
        {...{ [FRAME_ATTR]: "" }}
        className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-950"
      >
        <div
          {...{ [ROOT_ATTR]: "" }}
          ref={rootRef}
          className={STAGE_CLASS}
        >
          <div className={bounded ? "h-[560px]" : undefined}>
            {view.locale === "en" ? (
              chart
            ) : (
              <I18nProvider
                locales={{}}
                locale={view.locale}
                detect={false}
                updateDocument={false}
              >
                {chart}
              </I18nProvider>
            )}
          </div>
        </div>
      </div>

      <p
        {...{ [CAPTION_ATTR]: "" }}
        className="px-1 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {captionOf(facts, scene)}
      </p>

      {/* One line per fact the walk found, in its own attribute so a test can
          read the claim it wants without parsing the sentence. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-neutral-500 dark:text-neutral-400">
        <li>
          <span {...{ [REPORT_ATTR]: ROWS_REPORT }}>
            {facts.skeleton
              ? `no rows yet — ${plural(facts.skeletonRows, "skeleton row")} in their place`
              : facts.mobile
                ? `${plural(facts.listRows, "row")}${facts.listRows === 0 ? " — the scope caught nothing" : facts.sections > 0 ? ` in ${plural(facts.sections, "lane card")}` : " in one flat list"}`
                : `${plural(facts.taskRows, "row")}${facts.laneRows > 0 ? ` in ${plural(facts.laneRows, "lane band")}` : " in one unband column"}`}
          </span>
        </li>
        <li>
          <span {...{ [REPORT_ATTR]: BARS_REPORT }}>
            {facts.skeleton || facts.emptyText !== null
              ? "no bars drawn"
              : facts.mobile
                ? `${plural(facts.pills, "status pill")}${facts.timeBars > 0 ? `, ${plural(facts.timeBars, "elapsed bar")} under the running ones` : ""} — no bars, this rung is a list`
                : `${plural(facts.bars, "bar")}${facts.milestones > 0 ? `, ${plural(facts.milestones, "of them a milestone")}` : ""}`}
          </span>
        </li>
        <li>
          <span {...{ [REPORT_ATTR]: LINKS_REPORT }}>
            {facts.arrows > 0
              ? `${plural(facts.arrows, "dependency arrow")} routed between the bars`
              : "no dependency arrows — the plan carries no links"}
          </span>
        </li>
        <li>
          <span {...{ [REPORT_ATTR]: HEAD_REPORT }}>
            {view.loading
              ? "the header kept its title and put the pill and the buttons away"
              : [
                  facts.headerIcon ? "the icon tile" : null,
                  facts.headerPill ? `the ${quote(facts.headerPill)} pill` : null,
                  facts.headerButtons > 0
                    ? `${plural(facts.headerButtons, "button")} beside the ${facts.mobile ? "title" : "zoom pill"}`
                    : null,
                  facts.mobile
                    ? `${plural(facts.listSwitches, "switch")} in place of the zoom pill`
                    : `${plural(facts.zoomButtons, "zoom control")}${facts.zoomFrozen ? ", frozen" : ""}`,
                ]
                  .filter((piece): piece is string => piece !== null)
                  .join(", ") || "the header is empty apart from the zoom pill"}
          </span>
        </li>
        <li>
          <span {...{ [REPORT_ATTR]: STATES_REPORT }}>
            {view.loading
              ? facts.loader === null
                ? "the skeleton owns the body, and the zoom pill is frozen with it"
                : "a loader floats over the rows instead of a skeleton"
              : facts.emptyText !== null
                ? `the empty block reads ${quote(facts.emptyText)}`
                : facts.mobile
                  ? "no fixed table on this rung — every row carries its own dates"
                : `${plural(facts.columnTitles.length, "column")} fixed on the left${facts.resizeHandles > 0 ? `, ${plural(facts.resizeHandles, "resize handle")} on its edges` : ""}`}
          </span>
        </li>
        <li>
          <span {...{ [REPORT_ATTR]: TODAY_REPORT }}>
            {facts.todayChip !== null
              ? `the today line stands under ${quote(facts.todayChip)}`
              : facts.mobile
                ? "no today line — the rows speak their own dates"
              : "no today line — switched off, or nothing to cut"}
          </span>
        </li>
        <li>
          <span {...{ [REPORT_ATTR]: LAST_REPORT }}>
            {entries.length > 0 ? entries[0].text : "the chart has told the page nothing yet"}
          </span>
        </li>
      </ul>

      <div className="flex items-start justify-between gap-3 px-1">
        {/* Fixed height: a new line must never reflow the chart mid-drag. */}
        <ul
          {...{ [LOG_ATTR]: "" }}
          className="flex h-[104px] min-w-0 flex-1 flex-col gap-1 overflow-y-auto"
        >
          {entries.length === 0 && (
            <li className="text-[11px] text-neutral-400 dark:text-neutral-500">
              Drag a bar, draw an arrow or click a row — the chart reports through its own callbacks.
            </li>
          )}
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="truncate rounded-md bg-neutral-50 px-2 py-1 font-mono text-[11px] text-neutral-600 dark:bg-neutral-800/60 dark:text-neutral-300"
            >
              {entry.text}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={seed}
          className="shrink-0 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          Re-seed the plan
        </button>
      </div>
    </div>
  );
}

/** A new plan is a new stage: the seeded arrays are taken at mount. */
const Keyed = (props: PlaygroundPreviewProps) => {
  const view = previewPropsOf(props.state);
  return (
    <Stage
      key={`${view.preset}:${view.props.variant ?? ""}:${view.props.format ?? ""}:${view.locale}`}
      {...props}
    />
  );
};

const hintFor = (state: PlaygroundState): string => {
  const view = previewPropsOf(state);
  if (view.props.format === "mobile") {
    return "On this rung the scale, grid, bars, links and toolbar are not hidden — they are never built. The plan is a list: tap a lane to open it, tap a row to select it, and the switches trade sections for a flat list or the whole plan for today alone.";
  }
  if (view.props.format === "tablet") {
    return "Same chart, same parts, smaller rows: the tablet rung drops the default row height to 36px — pin rowHeight yourself and your number wins, rung or no rung.";
  }
  if (view.loading) {
    return "Loading is not a filter: the rows are still there underneath a skeleton, the zoom pill cannot be used, and the header has hidden everything but its title.";
  }
  if (view.props.variant === "none") {
    return "With no card to round, the corner step moves to the table — the column header and the body scroller take the radius instead, which is what boxes the chart.";
  }
  if (!view.editable) {
    return "A chart with no change handler is not merely read-only in spirit: the handles are never built, the keys do nothing, and nothing is prevented.";
  }
  if (view.links.length === 0) {
    return "Dependencies are data, not decoration — with no links in the plan there is no arrow to click, and the layer that would draw them stays empty.";
  }
  return "Drag a bar, its edges, the row grip or the progress knob; the chart snaps what you release and hands the whole array back to the page.";
};

export function GanttPlayground() {
  const playground = usePlayground(ganttConfig);
  return (
    <Playground
      playground={playground}
      code={ganttCode}
      preview={Keyed}
      filename="GanttDemo.tsx"
      hint={hintFor}
    />
  );
}

export default GanttPlayground;

/** The selectors the preview tests read the chart through. */
export { SELECTORS };
