import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import type { TooltipMode } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  BAR_GROUP_SELECTOR,
  BAR_RECT_SELECTOR,
  BAR_SERIES,
  CHART_TITLE,
  GOAL_LABEL,
  GOAL_VALUE,
  HOVER_REPORT_ATTR,
  HINT_LEAD,
  HINT_LOADING,
  HINT_PERCENT,
  HINT_RED,
  HINT_STACK_SHARED,
  HINT_STACK_SPLIT,
  MARKS_REPORT_ATTR,
  PANEL_HINT_ATTR,
  RED_CATEGORY,
  RED_SERIES,
  RED_VALUE,
  ROWS_REPORT_ATTR,
  SERIES_REPORT_ATTR,
  STAGE_ATTR,
  TICKS_REPORT_ATTR,
  barRowsFor,
  barTotal,
} from "./barChartFixture";
import {
  BAR_CHART_CONFIG,
  animationOf,
  axesOf,
  badgesShownOf,
  barChartCode,
  cornerOf,
  goalOf,
  gridFadeOf,
  gridOf,
  heightOf,
  hoverDimOf,
  labelsOf,
  legendOf,
  loaderTypeOf,
  loadingOf,
  modeOf,
  redOf,
  replayKeyOf,
  rendererOf,
  segmentGapOf,
  splitStacksOf,
  stackIdOf,
  subtitleOf,
  tooltipModeOf,
  tooltipShownOf,
} from "./barChartPlayground";

/**
 * The Bar stage.
 *
 * It hands the chart the props the Code view prints, then refuses to describe them
 * from memory. Every readout under the chart is scraped off the elements the kit
 * drew: the plot element's tag and accessible name, how many series groups carry
 * `data-chart-series`, how many rects sit inside them, what the value axis's own
 * `<text>` nodes say, what each legend button reports about itself. The stage adds
 * one thing to those props — a listener, because `<Chart.Hover onHover>` is the
 * only way the pointer readout can learn anything, and the Code view leaves that
 * callback out because printing it would change nothing on screen.
 */

interface HoverState {
  readonly count: number;
  readonly label: string | null;
}

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;

  const rows = barRowsFor(redOf(state));
  const [hover, setHover] = useState<HoverState>({ count: 0, label: null });
  const [tick, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const rowsRef = useRef<HTMLSpanElement | null>(null);
  const seriesRef = useRef<HTMLSpanElement | null>(null);
  const marksRef = useRef<HTMLSpanElement | null>(null);
  const ticksRef = useRef<HTMLSpanElement | null>(null);
  const hoverRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides and shows its own entries, and the value axis repaints its
  // labels when the domain changes; this stage has no reason to know either, so it
  // watches. The readouts are recomputed whenever the chart's subtree changes,
  // which is the only way they can report something they did not invent.
  useEffect(() => {
    const node = chartRef.current;
    if (!node || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => setTick((n) => n + 1));
    observer.observe(node, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [renderer, state, rows]);

  useEffect(() => {
    const root = chartRef.current;
    if (!root) return;
    // `tick` is what a mutation in the chart's own subtree bumped; depending on it
    // is the whole trick.

    const plot = root.querySelector("svg[role='img'], canvas[role='img']");
    const groups = root.querySelectorAll(BAR_GROUP_SELECTOR);
    const rects = root.querySelectorAll(BAR_RECT_SELECTOR);
    const legend = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
    );
    const axis = root.querySelector("g[data-chart-feature='yaxis-left']");
    const tickTexts = Array.from(axis?.querySelectorAll("text") ?? []).map((node) =>
      node.textContent?.trim() ?? "",
    );
    const gridlines = axis?.querySelectorAll("line").length ?? 0;
    const pills = root.querySelectorAll("div[style*='999px']").length;
    const card = root.querySelector("[data-chart-feature='tooltip']");
    const skeleton = root.querySelector("[data-chart-loading='skeleton']");

    if (rowsRef.current) {
      const first = rows[0];
      const last = rows[rows.length - 1];
      rowsRef.current.textContent =
        first && last
          ? `${rows.length} rows, ${first.category} to ${last.category}: the three lines add to ${barTotal(
              rows,
            )} across them${
              redOf(state)
                ? `, and ${RED_CATEGORY}'s ${RED_SERIES.toLowerCase()} sits at ${RED_VALUE}`
                : ""
            }`
          : "empty array";
    }

    if (marksRef.current) {
      marksRef.current.textContent = plot
        ? `the kit drew a <${plot.tagName.toLowerCase()}> named “${
            plot.getAttribute("aria-label") ?? "nothing"
          }”, ${groups.length} series group${
            groups.length === 1 ? "" : "s"
          } carrying data-chart-series with ${
            rects.length
          } rect${rects.length === 1 ? "" : "s"} in them, ${
            pills
          } value pill${pills === 1 ? "" : "s"}, a tooltip card ${
            card ? "present" : "absent"
          }`
        : skeleton
          ? "no plot in the DOM — the loading skeleton replaced it, and the skeleton is aria-hidden"
          : "no plot element in the DOM";
    }

    if (ticksRef.current) {
      ticksRef.current.textContent = axis
        ? tickTexts.length > 0
          ? `the value axis draws ${tickTexts.join(" · ")} with ${gridlines} line element${
              gridlines === 1 ? "" : "s"
            } in its group`
          : "the value axis group is there and draws no labels"
        : renderer === "canvas"
          ? "no value-axis group in the DOM — the canvas renderer paints the axis itself"
          : "no value-axis group in the DOM — the root is in tile mode, so no axis child renders";
    }

    if (seriesRef.current) {
      seriesRef.current.textContent =
        legend.length === 0
          ? "no legend entries"
          : legend
              .map(
                (button) =>
                  `“${button.textContent?.trim() ?? "unnamed"}” ${
                    button.getAttribute("aria-pressed") === "true" ? "shown" : "hidden"
                  }`,
              )
              .join(", ");
    }

    if (hoverRef.current) {
      hoverRef.current.textContent =
        hover.count > 0
          ? `the pointer is over ${hover.count} item${
              hover.count === 1 ? "" : "s"
            }${hover.label ? ` at ${hover.label}` : ""}`
          : "the pointer is not over the plot — nothing here is reachable by key";
    }
  }, [state, rows, hover, tick]);

  const animation = animationOf(state);
  const axesMode = axesOf(state);
  const grid = gridOf(state);
  const fade = gridFadeOf(state);
  const mode = modeOf(state);
  const stacked = mode !== "group";

  // The same three dials reach both axes. Which axis draws rules at all is the
  // kit's own business: a band scale has no x gridlines to paint.
  const axisExtras = {
    ...(axesMode === "labels" ? { axisLine: false } : {}),
    ...(grid === "off" ? { grid: false } : {}),
    ...(grid === "dashed" ? { gridDash: "dashed" as const } : {}),
    ...(fade === 1 ? {} : { gridOpacity: fade }),
  };

  return (
    <div className="flex w-full flex-col gap-3" {...{ [STAGE_ATTR]: "true" }}>
      <div ref={chartRef} className="w-full max-w-4xl">
        <Root
          key={replayKeyOf(state)}
          height={heightOf(state)}
          animation={animation}
          loading={loadingOf(state) || undefined}
          loaderType={loaderTypeOf(state)}
          axes={axesMode === "none" ? false : undefined}
          hoverDim={hoverDimOf(state)}
          ariaLabel="Playground chart"
        >
          <Chart.Title title={CHART_TITLE} subtitle={subtitleOf(state)} />
          {BAR_SERIES.map((spec) => {
            const stackId = stackIdOf(state, spec);
            return (
              <Chart.Bar
                key={spec.name}
                data={rows}
                name={spec.name}
                color={spec.color}
                valueYField={spec.valueYField}
                mode={mode}
                {...(stackId === undefined ? {} : { stackId })}
                cornerRadius={cornerOf(state)}
                {...(stacked ? { segmentGap: segmentGapOf(state) } : {})}
              />
            );
          })}
          <Chart.XAxis {...axisExtras} />
          <Chart.YAxis {...axisExtras} />
          <Chart.Legend position={legendOf(state)} />
          {tooltipShownOf(state) && (
            <Chart.Tooltip mode={tooltipModeOf(state) as TooltipMode} />
          )}
          {badgesShownOf(state) && <Chart.AxisBadges />}
          {labelsOf(state) !== "none" && <Chart.DataLabels position={labelsOf(state)} />}
          {goalOf(state) && <Chart.ReferenceLine y={GOAL_VALUE} label={GOAL_LABEL} />}
          <Chart.Hover
            onHover={(value: unknown) => {
              const items = (value as { items?: unknown[] } | null)?.items;
              const label = (value as { rawXLabel?: string } | null)?.rawXLabel;
              setHover({
                count: Array.isArray(items) ? items.length : 0,
                label: typeof label === "string" ? label : null,
              });
              setTick((n) => n + 1);
            }}
          />
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [ROWS_REPORT_ATTR]: "true" }} ref={rowsRef}>
          the rows the chart is drawing
        </span>
        .{" "}
        <span {...{ [MARKS_REPORT_ATTR]: "true" }} ref={marksRef}>
          what the kit drew
        </span>
        .{" "}
        <span {...{ [TICKS_REPORT_ATTR]: "true" }} ref={ticksRef}>
          what the value axis says
        </span>
        .{" "}
        <span {...{ [SERIES_REPORT_ATTR]: "true" }} ref={seriesRef}>
          the legend says
        </span>
        .{" "}
        <span {...{ [HOVER_REPORT_ATTR]: "true" }} ref={hoverRef}>
          the pointer is not over the plot
        </span>
        .
      </p>
    </div>
  );
};

export function BarChartPlayground() {
  const playground = usePlayground(BAR_CHART_CONFIG);
  const state = playground.state;
  const stacked = modeOf(state) !== "group";
  return (
    <Playground
      playground={playground}
      code={barChartCode}
      preview={Stage}
      filename="RevenueByLine.tsx"
      hint={
        <span
          className="flex flex-col gap-1.5"
          {...{ [PANEL_HINT_ATTR]: "true" }}
        >
          <span>{HINT_LEAD}</span>
          {stacked && <span>{splitStacksOf(state) ? HINT_STACK_SPLIT : HINT_STACK_SHARED}</span>}
          {stacked && modeOf(state) === "percent" && <span>{HINT_PERCENT}</span>}
          {redOf(state) && <span>{HINT_RED}</span>}
          {loadingOf(state) && <span>{HINT_LOADING}</span>}
          <span>
            The lines under the chart are read off what the kit painted — the plot
            element and its name, the groups carrying <C>data-chart-series</C>, the
            value axis&apos;s own tick labels, and what each legend button reports.
          </span>
        </span>
      }
    />
  );
}

export default BarChartPlayground;
