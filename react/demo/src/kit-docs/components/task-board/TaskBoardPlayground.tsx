import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Badge,
  Button,
  IconButton,
  I18nProvider,
  Pill,
  TaskBoard,
  ViewGrid,
  createTaskBoardHistory,
  type TaskBoardCard,
  type TaskBoardCardAction,
  type TaskBoardColumn,
  type TaskBoardLane,
  type TaskBoardMove,
  type TaskBoardProps,
} from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  BOARD_ERROR,
  BUCKETS_REPORT,
  CAPTION_ATTR,
  CARDS_REPORT,
  COLUMNS_REPORT,
  CHROME_ATTR,
  EMPTY_FACTS,
  FRAME_ATTR,
  HEAD_REPORT,
  HEADER_COPY,
  LABEL_OVERRIDES,
  LANES_REPORT,
  LAST_REPORT,
  LOG_ATTR,
  NO_ADD_COLUMNS,
  PRESET_LABEL,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_CLASS,
  STATES_REPORT,
  captionOf,
  stageFactsOf,
  summaryLabelOf,
  type StageFacts,
} from "./taskBoardFixture";
import {
  HEADLINE,
  LOG_EMPTY_TEXT,
  STAGE_HINT,
  boardDataOf,
  presetOf,
  taskBoardCode,
  taskBoardConfig,
} from "./taskBoardPlayground";

/* ── the pieces the stage and the Code view print in lockstep ─────────────── */

const ICON_CLASS = "h-5 w-5 text-neutral-500 dark:text-neutral-400";

const HEADER_ICON = <ViewGrid className={ICON_CLASS} />;

const NO_ADD = new Set<string>(NO_ADD_COLUMNS);

// One popup's chrome, as the knobs set it: `follow` knobs contribute nothing
// — the board dresses that knob. Nothing set at all means no override prop,
// which is the board's own follow-the-board default at work.
const chromeOf = (
  state: PlaygroundState,
  knobs: Array<[id: string, key: "variant" | "tone" | "corner" | "itemTone"]>,
): Record<string, string> | undefined => {
  const out: Record<string, string> = {};
  for (const [id, key] of knobs) {
    const value = text(state, id, "follow");
    if (value !== "follow") out[key] = value;
  }
  return Object.keys(out).length ? out : undefined;
};

const isOn = (state: PlaygroundState, id: string): boolean => state[id] === true;

const text = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : fallback;
};

const laneViewOf = (state: PlaygroundState): boolean =>
  text(state, "layout", "columns") === "lanes";

/** The three strings the `customLabels` knob replaces. */
const labelsOverrideOf = (state: PlaygroundState) => {
  if (!isOn(state, "customLabels")) return undefined;
  const entries = LABEL_OVERRIDES.map((entry) => [entry.key, entry.value] as const);
  return Object.fromEntries(entries) as Partial<Record<string, string>>;
};

/* ── the hint, which speaks only what the knobs actually change ───────────── */

const hintFor = (state: PlaygroundState): string => {
  if (text(state, "format", "desktop") === "mobile") {
    return "The ladder's phone rung: the columns row becomes a strip of chips in the columns' own colours, one column's cards stack in a feed, and each card wears an … that fires onCardContextMenu where right-click would. Lanes, edit mode and the column knobs are desktop's, ignored here.";
  }
  if (isOn(state, "loading") && text(state, "loaderType", "skeleton") !== "skeleton") {
    return "Only the skeleton replaces the board. A spinner or a progress bar is an overlay: the real columns stay underneath it, empty state included.";
  }
  if (isOn(state, "loading")) {
    return "The skeleton is shaped like this board — one well per column, the loaded cards gone. The root takes aria-busy while it is up.";
  }
  if (isOn(state, "error")) {
    return "The error replaces the columns entirely, Retry below it. A falsy message would not: the branch tests the prop, not its type.";
  }
  if (isOn(state, "emptyBoard")) {
    return "An empty board keeps its columns, so Add card is still there — the message is the only thing that changed.";
  }
  if (isOn(state, "collapsible") && isOn(state, "editMode")) {
    return "Edit mode is the layout's: a grip per column for the drag or Space, arrows and Space, an edit button for its properties, and a slot after the last column. Cards still move as usual.";
  }
  if (text(state, "variant", "elevated") === "plain") {
    return "Plain draws a bare div — which retires tone, corner, padding, glassOpacity, vibrancy, specularMode and raisedSurface along with the card.";
  }
  if (isOn(state, "rules")) {
    return "Refusals are the engine's, not the app's: a bucket that will not take the card turns red and never previews it, because the move rules said so.";
  }
  if (!isOn(state, "cardActions")) {
    return "The actions row is the board's render, not the card's: you hand it the list, it owns the placement, the suppression and the tab rule — buttons sit beside the card button, never inside it.";
  }
  return STAGE_HINT;
};

/* ── the stage ─────────────────────────────────────────────────────────────── */

function Stage({ state }: PlaygroundPreviewProps) {
  const preset = presetOf(state);
  const copy = HEADER_COPY[preset];
  const laneView = laneViewOf(state);
  const data = useMemo(() => boardDataOf(state), [state]);

  /* The board is controlled, so the plan lives here. Drags write to it; a
   * re-seed hands the sample back and empties the undo stack with it. */
  const [cards, setCards] = useState<TaskBoardCard[]>(data.cards);
  const [columns, setColumns] = useState<TaskBoardColumn[]>(data.columns);
  const [lanes, setLanes] = useState<TaskBoardLane[]>(data.lanes ?? []);
  const [failed, setFailed] = useState(isOn(state, "error"));
  const [events, setEvents] = useState<string[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const history = useRef(createTaskBoardHistory()).current;

  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const push = useCallback((line: string) => {
    setEvents((prev) => [...prev.slice(-5), line]);
  }, []);
  const write = useRef(push);
  write.current = push;

  const reseed = useCallback(() => {
    setCards(data.cards);
    setColumns(data.columns);
    setLanes(data.lanes ?? []);
    history.clear();
    setUndoCount(0);
    write.current("re-seeded from the sample");
  }, [data, history]);

  const undo = useCallback(() => {
    const previous = history.undo(cards, columns, laneView ? lanes : undefined);
    if (!previous) return;
    setCards(previous);
    setUndoCount(history.size);
    write.current("undo");
  }, [cards, columns, lanes, laneView, history]);

  /* Ctrl/⌘+Z: the history is the page's, so the shortcut is too. */
  const undoRef = useRef(undo);
  undoRef.current = undo;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        event.key.toLowerCase() === "z"
      ) {
        const target = event.target as HTMLElement | null;
        if (target?.closest("input, textarea, [contenteditable]")) return;
        event.preventDefault();
        undoRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* A new sample is a new plan, not an edit of the old one. */
  useEffect(() => {
    setCards(data.cards);
    setColumns(data.columns);
    setLanes(data.lanes ?? []);
    setEvents([]);
    setFailed(isOn(state, "error"));
    history.clear();
    setUndoCount(0);
  }, [data, state, history]);

  /* What the board painted, read back out of it. The measured subtree holds no
   * report span, so a write can never feed another measurement. */
  useEffect(() => {
    const measure = () => setFacts(stageFactsOf(rootRef.current));
    measure();
    const root = rootRef.current;
    if (!root || typeof MutationObserver === "undefined") return;
    let frame = 0;
    const observer = new MutationObserver(() => {
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class",
        "data-wip",
        "data-collapsed",
        "data-selected",
        "data-held-by",
      ],
    });
    return () => {
      observer.disconnect();
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [state, events.length]);

  const columnWidth = text(state, "columnWidth", "auto");
  const maxItems = text(state, "maxItems", "none");

  const boardProps = {
    cards,
    columns,
    lanes: laneView ? lanes : undefined,
    priorities: data.sample.priorities,
    layout: text(state, "layout", "columns"),
    format: text(state, "format", "desktop"),
    cardLayout: text(state, "cardLayout", "detailed"),
    subtaskMaxVisible: Number(text(state, "subtaskMaxVisible", "3")),
    size: text(state, "size", "md"),
    columnWidth: columnWidth === "auto" ? "auto" : Number(columnWidth),
    color: text(state, "color", "blue"),
    variant: text(state, "variant", "elevated"),
    tone: text(state, "tone", "none"),
    cardTone:
      text(state, "cardTone", "inherited") === "inherited"
        ? undefined
        : (text(state, "cardTone", "inherited") as TaskBoardProps["cardTone"]),
    corner: text(state, "corner", "rounded-md"),
    columnCorner: text(state, "columnCorner", "rounded-md"),
    padding: text(state, "padding", "none"),
    raisedSurface: isOn(state, "raisedSurface"),
    editable: isOn(state, "editable"),
    editMode: isOn(state, "collapsible") && isOn(state, "editMode"),
    autoCollapseEmpty: isOn(state, "autoCollapseEmpty"),
    maxItems: maxItems === "none" ? undefined : Number(maxItems),
    canAddCard: isOn(state, "noAdd")
      ? ({ column }: { column: string }) => !NO_ADD.has(column)
      : undefined,
    loading: isOn(state, "loading"),
    loaderType: text(state, "loaderType", "skeleton"),
    error: failed ? BOARD_ERROR : undefined,
    labels: labelsOverrideOf(state),
    icon: isOn(state, "showHeader") ? HEADER_ICON : undefined,
    title: isOn(state, "showHeader") ? copy.title : undefined,
    subtitle: isOn(state, "showHeader") ? copy.subtitle : undefined,
    summary: isOn(state, "showHeader") ? (
      <Pill size="sm" variant="soft" tone="slate">
        {summaryLabelOf(cards.length)}
      </Pill>
    ) : undefined,
    actions: isOn(state, "showHeader") ? (
      <span className="relative inline-flex">
        <IconButton
          icon="Revert"
          size="sm"
          variant="ghost"
          srLabel="Undo last move"
          onClick={undo}
          disabled={undoCount === 0}
        />
        {undoCount > 0 && (
          <Badge
            count={undoCount}
            size="xs"
            tone="slate"
            className="pointer-events-none absolute -top-1 -right-1"
          />
        )}
      </span>
    ) : undefined,
    onCardsChange: isOn(state, "collapsible")
      ? (next: TaskBoardCard[], move: TaskBoardMove) => {
          setCards(next);
          history.push(move);
          setUndoCount(history.size);
          write.current(
            `onCardsChange → ${move.cardId}: ${move.from.column} → ${move.to.column}[${move.to.index}]`,
          );
        }
      : undefined,
    onColumnsChange: isOn(state, "collapsible")
      ? (next: TaskBoardColumn[]) => {
          setColumns(next);
          write.current(`onColumnsChange → [${next.map((column) => column.id).join(", ")}]`);
        }
      : undefined,
    onLanesChange: isOn(state, "collapsible") && laneView ? setLanes : undefined,
    onCardOpen: isOn(state, "openable")
      ? (card: TaskBoardCard) => write.current(`onCardOpen → ${card.id}`)
      : undefined,
    onCardContextMenu: isOn(state, "contextMenu")
      ? ({ card, x, y }: { card: TaskBoardCard; x: number; y: number }) =>
          write.current(`onCardContextMenu → ${card.id} @ ${Math.round(x)},${Math.round(y)}`)
      : undefined,
    // The board itself keeps this inert without a click opportunity.
    cardHoverable: isOn(state, "cardHoverable"),
    cardActions: isOn(state, "cardActions")
      ? (card: TaskBoardCard): TaskBoardCardAction[] => [
          {
            id: "duplicate",
            label: "Duplicate",
            icon: "Clone",
            onSelect: () => write.current(`cardAction → ${card.id} / duplicate`),
          },
          {
            id: "archive",
            label: "Archive",
            icon: "Archive",
            danger: true,
            onSelect: () => write.current(`cardAction → ${card.id} / archive`),
          },
        ]
      : undefined,
    cardActionsAlign:
      isOn(state, "cardActions") && text(state, "actionsAlign", "start") === "end"
        ? "end"
        : undefined,
    renderCardLinks: isOn(state, "cardLinks")
      ? (card: TaskBoardCard) => (
          <div className="flex w-56 flex-col gap-1 p-1">
            <a
              href="#spec"
              className="text-blue-600 underline"
              onClick={(e) => {
                e.preventDefault();
                write.current(`cardLink → ${card.id} / spec`);
              }}
            >
              Spec — {card.title}
            </a>
            <a
              href="#design"
              className="text-blue-600 underline"
              onClick={(e) => {
                e.preventDefault();
                write.current(`cardLink → ${card.id} / design`);
              }}
            >
              Design file
            </a>
          </div>
        )
      : undefined,
    priorityMenuProps: chromeOf(state, [
      ["menuVariant", "variant"],
      ["menuTone", "tone"],
      ["menuCorner", "corner"],
      ["menuItemTone", "itemTone"],
    ]),
    linksPopoverProps: chromeOf(state, [
      ["popoverVariant", "variant"],
      ["popoverTone", "tone"],
      ["popoverCorner", "corner"],
    ]),
    onAddCard: isOn(state, "addCard")
      ? ({ column, lane }: { column: string; lane: string | null }) =>
          write.current(`onAddCard → ${column}${lane ? ` / ${lane}` : ""}`)
      : undefined,
    onBeforeMove: isOn(state, "beforeMove")
      ? async (move: TaskBoardMove) => {
          if (move.to.column === "blocked") return false;
          await new Promise((resolve) => setTimeout(resolve, 300));
          return true;
        }
      : undefined,
    onRetry: failed
      ? () => {
          setFailed(false);
          write.current("onRetry");
        }
      : undefined,
    height: 540,
  } as unknown as TaskBoardProps;

  const board = <TaskBoard {...boardProps} />;
  const language = text(state, "language", "en");

  return (
    <div className={`w-full space-y-3 ${STAGE_CLASS}`}>
      {/* The page the board is dropped into: a strip of app above a card, so the
          surfaces have something to sit against. Demo chrome, not the component. */}
      <div
        {...{ [CHROME_ATTR]: "" }}
        className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-2.5 dark:border-neutral-700 dark:bg-neutral-900"
      >
        <div className="flex items-center gap-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
          <span>Dispatch</span>
          <span aria-hidden="true">·</span>
          <span>Northwind Logistics GmbH</span>
        </div>
        <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
          {PRESET_LABEL[preset]}
        </span>
      </div>

      <div
        {...{ [FRAME_ATTR]: "" }}
        className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
            {HEADLINE} — {copy.subtitle}.
          </p>
          <Button size="xs" variant="outline" color="neutral" onClick={reseed}>
            Re-seed the plan
          </Button>
        </div>
        <div {...{ [ROOT_ATTR]: "" }} ref={rootRef}>
          {language === "en" ? (
            board
          ) : (
            <I18nProvider locales={{}} locale={language} detect={false} updateDocument={false}>
              {board}
            </I18nProvider>
          )}
        </div>
      </div>

      {/* The log the board's own callbacks write. */}
      <div
        {...{ [LOG_ATTR]: "" }}
        className="flex h-[104px] w-full flex-col gap-1 overflow-y-auto rounded-lg border border-dashed border-neutral-300 p-2 text-[11px] dark:border-neutral-700"
      >
        {events.length === 0 ? (
          <span className="text-neutral-400 dark:text-neutral-500">{LOG_EMPTY_TEXT}</span>
        ) : (
          events.map((line, index) => (
            <span
              className="font-mono text-neutral-500 dark:text-neutral-400"
              key={`${index}:${line}`}
            >
              {line}
            </span>
          ))
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
        <span {...{ [REPORT_ATTR]: COLUMNS_REPORT }}>{facts.columns} columns</span>
        <span {...{ [REPORT_ATTR]: CARDS_REPORT }}>{facts.cards} cards</span>
        <span {...{ [REPORT_ATTR]: BUCKETS_REPORT }}>{facts.buckets} buckets</span>
        <span {...{ [REPORT_ATTR]: LANES_REPORT }}>{facts.laneRows} lanes</span>
        <span {...{ [REPORT_ATTR]: HEAD_REPORT }}>
          {facts.grips} grips · {facts.addCards} add buttons
        </span>
        <span {...{ [REPORT_ATTR]: STATES_REPORT }}>{facts.state}</span>
        <span {...{ [REPORT_ATTR]: LAST_REPORT }}>{facts.announcement}</span>
      </div>

      <p
        {...{ [CAPTION_ATTR]: "" }}
        className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {captionOf(facts, preset)}
      </p>
    </div>
  );
}

/** Mount-only knobs (the sample swap, the language, the states) need a real remount. */
function Keyed(props: PlaygroundPreviewProps) {
  const key = [
    text(props.state, "layout", "columns"),
    text(props.state, "format", "desktop"),
    text(props.state, "language", "en"),
    props.state.loading === true ? "loading" : "ready",
    props.state.error === true ? "error" : "ok",
    props.state.emptyBoard === true ? "empty" : "full",
  ].join(":");
  return <Stage key={key} {...props} />;
}

export default function TaskBoardPlayground() {
  const playground = usePlayground(taskBoardConfig);
  return (
    <Playground
      playground={playground}
      code={taskBoardCode}
      preview={Keyed}
      filename="TaskBoardDemo.tsx"
      hint={hintFor}
    />
  );
}

export { SELECTORS };
