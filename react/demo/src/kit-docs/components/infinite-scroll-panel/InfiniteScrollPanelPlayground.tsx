import { useCallback, useEffect, useRef, useState } from "react";
import {
  InfiniteScrollPanel,
  type ControlSize,
  type GlassOpacity,
  type GlassVibrancy,
  type InfiniteScrollLayout,
  type InfiniteScrollPanelVariant,
  type PanelCorner,
  type PanelPadding,
  type PanelSpecularMode,
  type SurfaceTone,
} from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps, PlaygroundState } from "../../shared/playground";
import {
  BUSY_REPORT,
  CAPTION_ATTR,
  CHROME_ATTR,
  COLLECTIONS,
  COLUMNS_REPORT,
  EMPTY_FACTS,
  EMPTY_MESSAGE,
  END_MESSAGE,
  ERROR_REPORT,
  FAILURE_MESSAGE,
  FRAME_ATTR,
  HEADLINE,
  LOAD_ATTR,
  LOAD_MORE_TEXT,
  LIVE_REPORT,
  LOADED_REPORT,
  MARKER_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SENTINEL_REPORT,
  SELECTORS,
  SLOT_EMPTY,
  SLOT_END,
  SLOT_LOADING,
  SPAN_REPORT,
  STAGE_CLASS,
  STAGE_HINT,
  STRIP_CAPTION,
  STOPS_REPORT,
  TILES_REPORT,
  TILE_ATTR,
  captionOf,
  hasMoreOf,
  stageFactsOf,
  type StageFacts,
  type Tile,
  tilesOf,
} from "./infiniteScrollPanelFixture";
import {
  ISP_CONFIG,
  collectionOf,
  columnTemplateOf,
  heightOf,
  hintFor,
  ispCode,
  layoutOf,
  maxColumnsOf,
  minHeightOf,
  pageSizeOf,
  toneOf,
} from "./infiniteScrollPanelPlayground";

export { SELECTORS };

/* ── the tile: the snippet's tile with two stage handles added ────────────── */

function TileCard({
  asset,
  index,
  layout,
}: {
  asset: Tile;
  index: number;
  layout: string;
}) {
  const measured = layout === "masonry" || layout === "columns";
  return (
    <div
      {...{ [TILE_ATTR]: "" }}
      className="rounded-lg border border-black/10 bg-white/70 p-4 shadow-sm dark:border-white/10 dark:bg-neutral-900/60"
      style={measured ? { height: asset.height } : undefined}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span data-tile-title className="truncate text-sm font-semibold">
          {asset.title}
        </span>
        <span className="shrink-0 text-[10px] uppercase tracking-wider text-neutral-400">
          {asset.kind}
        </span>
      </div>
      <p className="mt-1 text-xs text-neutral-500">
        {asset.author} · {asset.height}px
        {measured ? " tall" : ""} · #{index + 1}
      </p>
    </div>
  );
}

/* ── the cast helpers: the schema holds strings, the props want unions ────── */

const str = (state: PlaygroundState, id: string, fallback: string) =>
  String(state[id] ?? fallback);

const variantOf = (state: PlaygroundState) =>
  String(state.variant ?? "plain") as InfiniteScrollPanelVariant;

const gapOf = (state: PlaygroundState) => str(state, "gap", "md") as ControlSize;
const cornerOf = (state: PlaygroundState) =>
  str(state, "corner", "rounded-md") as PanelCorner;
const paddingOf = (state: PlaygroundState) =>
  str(state, "padding", "none") as PanelPadding;
const opacityOf = (state: PlaygroundState) =>
  str(state, "glassOpacity", "frosted") as GlassOpacity;
const vibrancyOf = (state: PlaygroundState) =>
  str(state, "vibrancy", "low") as GlassVibrancy;
const specularOf = (state: PlaygroundState) => {
  const value = str(state, "specularMode", "auto");
  return value === "auto" ? undefined : (value as PanelSpecularMode);
};
const toneAs = (state: PlaygroundState) => toneOf(state) as SurfaceTone;
const numberOf = (state: PlaygroundState, id: string, fallback: number) => {
  const value = Number(state[id] ?? fallback);
  return Number.isFinite(value) ? value : fallback;
};

/* ── the stage ────────────────────────────────────────────────────────────── */

function Stage({ state }: PlaygroundPreviewProps) {
  const collection = collectionOf(state);
  const meta = COLLECTIONS[collection];
  const pageSize = pageSizeOf(state, collection);
  const layout = layoutOf(state);
  const failing = state.failing === true;
  const firstLoad = state.isLoading === true;
  const slots = state.slots === true;

  const [loaded, setLoaded] = useState<number>(meta.start);
  const [inFlight, setInFlight] = useState(false);
  const [reason, setReason] = useState("");

  const latest = useRef({ loaded, ceiling: meta.ceiling, pageSize, failing });
  latest.current = { loaded, ceiling: meta.ceiling, pageSize, failing };

  /* A different collection is a different endpoint: the count starts over. */
  useEffect(() => {
    setLoaded(COLLECTIONS[collection].start);
    setReason("");
  }, [collection]);

  /** The one request path — the component's callback and the chrome's button share it. */
  const fetchPage = useCallback(async () => {
    const current = latest.current;
    if (current.loaded >= current.ceiling) return;
    setInFlight(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 240));
      if (latest.current.failing) throw new Error(FAILURE_MESSAGE);
      setLoaded((count) =>
        Math.min(latest.current.ceiling, count + latest.current.pageSize),
      );
    } finally {
      setInFlight(false);
    }
  }, []);

  const onLoadMore = useCallback(() => fetchPage(), [fetchPage]);

  const askForPage = useCallback(() => {
    void fetchPage().catch(() => undefined);
  }, [fetchPage]);

  const handleError = useCallback((error: unknown) => {
    setReason(error instanceof Error ? error.message : String(error));
  }, []);

  const items = tilesOf(loaded);
  const more = hasMoreOf(meta, loaded);

  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const watched = useRef<HTMLDivElement | null>(null);
  const frame = useRef(0);

  useEffect(() => {
    const node = watched.current;
    if (!node) return;
    const read = () => setFacts(stageFactsOf(node));
    read();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(read);
    });
    observer.observe(node, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["aria-busy", "class", "style", "tabindex"],
    });
    return () => {
      cancelAnimationFrame(frame.current);
      observer.disconnect();
    };
  }, []);

  const caption = captionOf(facts, meta, loaded, failing);

  const report = (id: string, text: string) => (
    <li className="flex items-baseline gap-1">
      <span className="text-neutral-400">{id.replace(/^data-/, "").replace(/-/g, " ")}</span>
      <span
        className="font-medium text-neutral-600 dark:text-neutral-300"
        {...{ [REPORT_ATTR]: id }}
      >
        {text}
      </span>
    </li>
  );

  return (
    <div className={`${STAGE_CLASS} flex h-full flex-col gap-3`}>
      <div
        {...{ [CHROME_ATTR]: "" }}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
            {STRIP_CAPTION}
          </span>
          <h3 className="truncate text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {HEADLINE} — {meta.label}
          </h3>
          <p className="max-w-prose text-xs text-neutral-500 dark:text-neutral-400">
            {meta.note}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            {...{ [LOAD_ATTR]: "" }}
            type="button"
            onClick={askForPage}
            disabled={inFlight || !more}
            className="rounded-md border border-neutral-300 px-3 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            {LOAD_MORE_TEXT}
          </button>
          <button
            type="button"
            onClick={() => {
              setLoaded(COLLECTIONS[collection].start);
              setReason("");
            }}
            className="rounded-md px-2 py-1 text-xs text-neutral-500 underline-offset-2 hover:underline dark:text-neutral-400"
          >
            Reset
          </button>
        </div>
      </div>

      <div
        {...{ [FRAME_ATTR]: "" }}
        dir={state.direction === "rtl" ? "rtl" : "ltr"}
        className="rounded-lg bg-gradient-to-br from-indigo-100 via-neutral-50 to-rose-100 p-3 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-950"
      >
        <div {...{ [ROOT_ATTR]: "", ref: watched }}>
          <InfiniteScrollPanel
            items={items}
            hasMore={more}
            isLoading={firstLoad}
            onLoadMore={onLoadMore}
            onError={handleError}
            layout={layout as InfiniteScrollLayout}
            minColumnWidth={numberOf(state, "minColumnWidth", 300)}
            maxColumns={maxColumnsOf(state)}
            columnTemplate={columnTemplateOf(state)}
            gap={gapOf(state)}
            rootMargin={numberOf(state, "rootMargin", 320)}
            minItems={numberOf(state, "minItems", 0)}
            showEndMarker={state.showEndMarker !== false}
            endMessage={str(state, "endMessage", END_MESSAGE)}
            emptyMessage={str(state, "emptyMessage", EMPTY_MESSAGE)}
            variant={variantOf(state)}
            tone={toneAs(state)}
            corner={cornerOf(state)}
            padding={paddingOf(state)}
            glassOpacity={opacityOf(state)}
            vibrancy={vibrancyOf(state)}
            specularMode={specularOf(state)}
            raisedSurface={state.raisedSurface === true}
            height={heightOf(state)}
            minHeight={minHeightOf(state)}
            getItemKey={state.stableKeys === true ? (asset) => asset.id : undefined}
            loadingComponent={slots ? SLOT_LOADING : undefined}
            emptyComponent={slots ? SLOT_EMPTY : undefined}
            endComponent={slots ? SLOT_END : undefined}
            renderItem={(asset, index) => (
              <TileCard asset={asset} index={index} layout={layout} />
            )}
          />
        </div>
      </div>

      <p
        {...{ [CAPTION_ATTR]: "" }}
        className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300"
      >
        {caption}
      </p>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
        {report(TILES_REPORT, `${facts.tiles} tiles`)}
        {report(LOADED_REPORT, `${loaded} of ${meta.ceiling} served`)}
        {report(
          COLUMNS_REPORT,
          facts.columns === -1 ? facts.template : `${facts.columns} computed`,
        )}
        {report(
          SPAN_REPORT,
          facts.span !== ""
            ? facts.span
            : facts.spanWritten === ""
              ? "no span written"
              : `wrote “${facts.spanWritten}”, which no browser honours`,
        )}
        {report(
          MARKER_REPORT,
          facts.marker === ""
            ? facts.spinning
              ? "footer spins: Loading more…"
              : "no end marker"
            : `“${facts.marker}”`,
        )}
        {report(
          ERROR_REPORT,
          facts.failed ? `failed with “${reason || FAILURE_MESSAGE}”` : "no failed page",
        )}
        {report(BUSY_REPORT, facts.busy === "true" ? "aria-busy=true" : "not busy")}
        {report(SENTINEL_REPORT, `${facts.sentinel} sentinel(s)`)}
        {report(STOPS_REPORT, `${facts.stops} tab stops`)}
        {report(LIVE_REPORT, `${facts.liveRegions} live region(s)`)}
      </ul>

      <p className="text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-500">
        {STAGE_HINT}
      </p>
    </div>
  );
}

/* ── the page's playground ────────────────────────────────────────────────── */

export default function InfiniteScrollPanelPlayground() {
  const playground = usePlayground(ISP_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={ispCode}
      filename="AssetLibrary.tsx"
      hint={hintFor}
    />
  );
}
