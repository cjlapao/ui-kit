/**
 * The Network Graph page's playground, driven by the schema in
 * `networkGraphPlayground.ts`.
 *
 * A graph drawn on a `<canvas>` is one blank box to a test and one blank box to a
 * screen reader, so the stage reads back the chrome instead: whether the canvas is
 * a tab stop and what it is called, what the one polite line currently says, how
 * many legend rows are on, what the zoom pill's buttons are named, whether the
 * dock is open or sitting `inert`. Every line is read out of the document rather
 * than derived from the knobs — a control that claimed the legend was hidden would
 * be a claim, and the legend either is or it is not.
 *
 * The frame, the community data, the custom dock body, the lit path and the event
 * log are the ones this page has always had; only the controls came from the
 * schema.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NetworkGraph } from "@cjlapao/ui-kit";
import type {
  NetworkGraphNode,
  NetworkGraphSelectionInfo,
} from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import { EventLogControl, useEventLog } from "../../shared/EventLog";
import {
  CAPTION_ATTR,
  EMPTY_NETWORK_FACTS,
  FACT_ATTR,
  HINT_ATTR,
  PANEL_HINT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CLASS,
  STAGE_HINT,
  captionOf,
  factRowsOf,
  factsOf,
  sameFacts,
  type NetworkFacts,
} from "./networkGraphFixture";
import {
  NETWORK_GRAPH_CONFIG,
  customBodyOf,
  networkGraphCode,
  networkGraphHintFor,
  networkGraphPropsOf,
  on,
  stageKeyOf,
} from "./networkGraphPlayground";

/** The body the reader can hand the dock, kept from the page's first version. */
function inspectorBody(
  node: NetworkGraphNode,
  info: NetworkGraphSelectionInfo,
) {
  return (
    <div className="space-y-2 text-sm">
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Custom body · {node.id}
      </p>
      <p>
        {info.connectionCount} connection{info.connectionCount === 1 ? "" : "s"}
        {info.community ? ` in ${info.community.label}` : ""}
      </p>
      <div className="flex flex-wrap gap-1">
        {info.neighbors.map((neighbor) => (
          <span
            key={neighbor.id}
            className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs dark:bg-neutral-800"
          >
            {neighbor.label ?? neighbor.id}
          </span>
        ))}
      </div>
    </div>
  );
}

function Stage({ state }: PlaygroundPreviewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<NetworkFacts>(() => EMPTY_NETWORK_FACTS);
  const [log, push] = useEventLog();
  const lastZoom = useRef("");

  const props = useMemo(() => networkGraphPropsOf(state), [state]);
  const wantsBody = customBodyOf(state);

  const read = useCallback(() => {
    const node = rootRef.current;
    if (!node) return;
    const next = factsOf(node);
    setFacts((previous) => (sameFacts(previous, next) ? previous : next));
  }, []);

  // The knobs change the graph; a click, a key or a legend row changes it from
  // inside. Both end here, in the same read.
  useEffect(() => {
    read();
  }, [read, state]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new MutationObserver(read);
    observer.observe(node, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
    return () => observer.disconnect();
  }, [read]);

  return (
    <div {...{ [ROOT_ATTR]: "true" }} ref={rootRef} className="flex w-full flex-col gap-4">
      <div
        {...{ [STAGE_ATTR]: "true" }}
        className={`${STAGE_CLASS} min-h-[36rem] w-full`}
        style={on(state, "fullHeight") ? { height: 640 } : undefined}
      >
        <NetworkGraph
          key={stageKeyOf(state)}
          {...props}
          renderInspectorBody={wantsBody ? inspectorBody : undefined}
          onNodeSelect={(node) => push(`Selected: ${node?.label ?? node?.id ?? "none"}`)}
          onVisibleCommunitiesChange={(ids) => push(`Communities: ${ids.length}`)}
          onViewportChange={(viewport: { zoom: number }) => {
            // The callback fires on every frame of a pan or a zoom; one line per
            // visible percentage is what a reader of this log can actually use.
            const zoom = `${Math.round(viewport.zoom * 100)}%`;
            if (lastZoom.current === zoom) return;
            lastZoom.current = zoom;
            push(`Viewport: ${zoom}`);
          }}
        />
      </div>

      <p
        {...{ [CAPTION_ATTR]: "true" }}
        className="text-sm leading-6 text-neutral-700 dark:text-neutral-300"
      >
        {captionOf(facts)}
      </p>

      <dl
        className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2"
        aria-label="What the graph rendered"
      >
        {factRowsOf(facts).map((row) => (
          <div
            key={row.label}
            {...{ [FACT_ATTR]: row.label }}
            className="flex items-baseline justify-between gap-3 border-b border-dashed border-neutral-200 py-1 last:border-0 dark:border-neutral-800"
          >
            <dt className="text-neutral-500 dark:text-neutral-400">{row.label}</dt>
            <dd className="text-right font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>

      <EventLogControl log={log} emptyText="No callbacks yet — select a node or filter a community." />

      <p
        {...{ [HINT_ATTR]: "true" }}
        className="text-xs leading-5 text-neutral-500 dark:text-neutral-400"
      >
        {STAGE_HINT}
      </p>
    </div>
  );
}

export const NetworkGraphPlayground = () => {
  const playground = usePlayground(NETWORK_GRAPH_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={networkGraphCode}
      filename="ServiceGraph.tsx"
      hint={(current) => (
        <p
          {...{ [PANEL_HINT_ATTR]: "true" }}
          className="text-xs leading-5 text-neutral-500 dark:text-neutral-400"
        >
          {networkGraphHintFor(current)}
        </p>
      )}
    />
  );
};

export default NetworkGraphPlayground;
