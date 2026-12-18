/**
 * The Stat Tiles page's playground, driven by the schema in
 * `statTilePlayground.ts`.
 *
 * The frame is the one this page has always had: a `max-w-xs` slot for the
 * text-shaped members and a `max-w-md` one for the donut and the chart, opened
 * to the full panel when the drilldown is asked to fill the test area. On top of
 * it the stage prints a reading of the document the chosen member rendered —
 * whether it became a button, whether it has a figure to print at all, whether
 * the donut's legend rows are buttons or only text, and what the title currently
 * says, which is how the deprecated names can be watched losing to the modern
 * ones. Every line is read out of the DOM rather than derived from the knobs.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  StatCard,
  StatChartTile,
  StatCountTile,
  StatGoalTile,
  StatGraphTile,
  StatHealthCard,
  StatTile,
} from "@cjlapao/ui-kit";
import type { ComponentType } from "react";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import { setOutageArmed } from "../stat-card/statCardFixture";
import { TILE_CONFIG, tileCode, tileHintFor, tilePropsOf } from "./statTilePlayground";
import {
  CAPTION_ATTR,
  FACT_ATTR,
  HINT_ATTR,
  MEMBER_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CLASS,
  STAGE_HINT,
  isWide,
  memberDoc,
  sameTileFacts,
  tileCaptionOf,
  tileFactRowsOf,
  tileFactsOf,
  type TileFacts,
  TILE_WATCHED,
  EMPTY_TILE_FACTS,
} from "./statTileFixture";

/** The seven, by picker value. The frame is identical for all of them. */
const COMPONENTS: Record<string, ComponentType<Record<string, unknown>>> = {
  card: StatCard as unknown as ComponentType<Record<string, unknown>>,
  tile: StatTile as unknown as ComponentType<Record<string, unknown>>,
  count: StatCountTile as unknown as ComponentType<Record<string, unknown>>,
  goal: StatGoalTile as unknown as ComponentType<Record<string, unknown>>,
  chart: StatChartTile as unknown as ComponentType<Record<string, unknown>>,
  graph: StatGraphTile as unknown as ComponentType<Record<string, unknown>>,
  health: StatHealthCard as unknown as ComponentType<Record<string, unknown>>,
};

function Stage({ state, data }: PlaygroundPreviewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const member = typeof state.member === "string" && state.member ? state.member : "card";
  const fill = state.ddFill === true;
  const [width, setWidth] = useState<number | undefined>(undefined);
  const [facts, setFacts] = useState<TileFacts>(() => EMPTY_TILE_FACTS);
  const [pressed, setPressed] = useState("nothing yet");
  const activate = useCallback(() => setPressed("the tile itself"), []);
  const pick = useCallback(
    (title: unknown) => setPressed(`the row ${String(title ?? "")}`),
    [],
  );

  const props = useMemo(
    () => tilePropsOf(state, data, { stageWidth: width, onActivate: activate, onPick: pick }),
    [state, data, width, activate, pick],
  );

  // The drilldown's one failing request is armed by the control and consumed by
  // the request, exactly as on the Stat Card page.
  useEffect(() => {
    setOutageArmed(state.ddFlaky === true);
  }, [state.ddFlaky]);

  // A menu asked to fill the test area opens at the width the stage measures.
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const read = () => {
      const next = node.clientWidth || undefined;
      setWidth((current) => (current === next ? current : next));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [fill, member]);

  // Read the document the member rendered. The list a card opens is portalled to
  // the body, outside this stage's own subtree, so the observer watches the
  // document; `sameTileFacts` keeps that breadth cheap.
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const sync = () => {
      const next = tileFactsOf(node);
      setFacts((current) => (sameTileFacts(current, next) ? current : next));
    };
    sync();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: TILE_WATCHED,
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [state]);

  const doc = memberDoc(member);
  // A member's hooks must run as a component, so it is rendered, not called.
  const Chosen = COMPONENTS[member] ?? COMPONENTS.card;
  const rows = [...tileFactRowsOf(facts), { label: "Last activation", value: pressed }];

  return (
    <div
      ref={rootRef}
      {...{ [ROOT_ATTR]: "true" }}
      className={`${STAGE_CLASS} flex w-full flex-col gap-3`}
    >
      <div className="flex w-full flex-col gap-3 rounded-lg border border-dashed border-neutral-300 p-4 dark:border-neutral-700">
        <p
          {...{ [CAPTION_ATTR]: "true" }}
          className="text-xs leading-5 text-neutral-500 dark:text-neutral-400"
        >
          <strong className="font-semibold text-neutral-700 dark:text-neutral-200">
            {doc.component}
          </strong>{" "}
          — {tileCaptionOf(facts, doc.component)}
        </p>
        <div
          ref={stageRef}
          {...{ [STAGE_ATTR]: "true" }}
          className={fill ? "w-full" : isWide(member) ? "w-full max-w-md" : "w-full max-w-xs"}
        >
          <div
            {...{ [MEMBER_ATTR]: "true" }}
            className={fill ? "mr-auto w-full max-w-xs" : undefined}
          >
            {/* The seven share one props object; each member's own type decides
                which of its keys it can hold, and the builder leaves out the ones
                that type omits. */}
            <Chosen {...(props as Record<string, unknown>)} />
          </div>
        </div>
      </div>
      <dl
        {...{ [REPORT_ATTR]: "true" }}
        className="grid gap-x-4 gap-y-1 text-xs text-neutral-600 dark:text-neutral-300 sm:grid-cols-2"
      >
        {rows.map((row) => (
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
      <p
        {...{ [HINT_ATTR]: "true" }}
        className="text-xs leading-5 text-neutral-500 dark:text-neutral-400"
      >
        {STAGE_HINT}
      </p>
    </div>
  );
}

export const StatTilePlayground = () => {
  const playground = usePlayground(TILE_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={tileCode}
      filename="ActiveCapsules.tsx"
      hint={tileHintFor}
    />
  );
};

export default StatTilePlayground;
