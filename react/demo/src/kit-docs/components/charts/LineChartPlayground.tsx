import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  HOVER_REPORT_ATTR,
  HINT_LEAD,
  HINT_LOADING,
  HINT_STREAM_OFF,
  HINT_STREAM_ON,
  LINE_SERIES,
  MARKS_REPORT_ATTR,
  PANEL_HINT_ATTR,
  POINTS_REPORT_ATTR,
  SERIES_REPORT_ATTR,
  STAGE_ATTR,
  lineChartMetrics,
  streamOnce,
  type LineChartPoint,
} from "./lineChartFixture";
import {
  LINE_CHART_CONFIG,
  animationOf,
  areaFillOf,
  axesOf,
  badgesShownOf,
  fillOpacityOf,
  gridFadeOf,
  gridOf,
  heightOf,
  legendOf,
  lineChartCode,
  loadingOf,
  loaderTypeOf,
  markersOf,
  replayKeyOf,
  rendererOf,
  streamingOf,
  subtitleOf,
  tooltipShownOf,
  curveOf,
  hoverDimOf,
} from "./lineChartPlayground";

/**
 * The Line stage.
 *
 * It hands the chart the props the Code view prints and then declines to
 * describe them from memory: what the readouts say is scraped off the elements
 * the kit drew — the plot element's tag and its accessible name, how many marks
 * carry `data-chart-series`, whether a tooltip card and a crosshair line exist,
 * what each legend button says it is and whether it is pressed. The one thing
 * the stage adds to the props is a listener: `<Chart.Hover onHover>` is how the
 * pointer readout learns anything, and the Code view leaves that callback out
 * because it changes nothing on screen — the page says so where it matters.
 */

interface HoverState {
  readonly count: number;
  readonly label: string | null;
}

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const streaming = streamingOf(state);
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;

  const [metrics, setMetrics] = useState<LineChartPoint[]>(lineChartMetrics);
  const [hover, setHover] = useState<HoverState>({ count: 0, label: null });
  const [tick, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const seriesRef = useRef<HTMLSpanElement | null>(null);
  const marksRef = useRef<HTMLSpanElement | null>(null);
  const pointsRef = useRef<HTMLSpanElement | null>(null);
  const hoverRef = useRef<HTMLSpanElement | null>(null);

  // The legend rewrites its own buttons when a series is hidden, and this stage
  // has no reason to know about it — so it watches. The readouts below are
  // recomputed whenever the chart's own subtree changes, which is the only way
  // they can report something they did not invent.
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
  }, [renderer, state, metrics]);

  useEffect(() => {
    if (!streaming) return;
    const id = setInterval(() => setMetrics((current) => streamOnce(current)), 5000);
    return () => clearInterval(id);
  }, [streaming]);

  // The pointer is the only thing that moves a line chart, so that is the moment
  // everything under it is recomputed — from the DOM, not from what the stage
  // believes it asked for.
  useEffect(() => {
    const root = chartRef.current;
    if (!root) return;
    // `tick` is what a mutation in the chart's own subtree bumped; depending on it
    // is the whole trick.

    const plot = root.querySelector("svg[role='img'], canvas[role='img']");
    const marks = root.querySelectorAll("[data-chart-series]");
    const legend = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
    );
    const crosshair = root.querySelector("line[stroke-dasharray='3 3']");
    const card = root.querySelector("[data-chart-feature='tooltip']");
    const skeleton = root.querySelector("[data-chart-loading='skeleton']");

    if (marksRef.current) {
      marksRef.current.textContent = plot
        ? `the kit drew a <${plot.tagName.toLowerCase()}> named “${
            plot.getAttribute("aria-label") ?? "nothing"
          }”, ${marks.length} mark group${
            marks.length === 1 ? "" : "s"
          } carrying data-chart-series, a crosshair line ${
            crosshair ? "present" : "absent"
          }, a tooltip card ${card ? "present" : "absent"}`
        : skeleton
          ? "no plot in the DOM — the loading skeleton replaced it, and the skeleton is aria-hidden"
          : "no plot element in the DOM";
    }

    if (seriesRef.current) {
      seriesRef.current.textContent =
        legend.length === 0
          ? "no legend entries"
          : legend
              .map(
                (button) =>
                  `“${button.textContent?.trim() ?? "unnamed"}” ${
                    button.getAttribute("aria-pressed") === "true"
                      ? "shown"
                      : "hidden"
                  }`,
              )
              .join(", ");
    }

    if (pointsRef.current) {
      const first = metrics[0];
      const last = metrics[metrics.length - 1];
      pointsRef.current.textContent = first && last
        ? `${metrics.length} points, ${first.date.toISOString().slice(0, 10)} to ${last.date
            .toISOString()
            .slice(0, 10)} — ${streaming ? "streaming" : "still"}`
        : "empty array";
    }

    if (hoverRef.current) {
      hoverRef.current.textContent =
        hover.count > 0
          ? `the pointer is over ${hover.count} item${
              hover.count === 1 ? "" : "s"
            }${hover.label ? ` at ${hover.label}` : ""}`
          : "the pointer is not over the plot — nothing here is reachable by key";
    }
  }, [state, metrics, hover, streaming, tick]);

  const animation = animationOf(state);
  const curve = curveOf(state) as "linear" | "smooth" | "step";
  const fill = fillOpacityOf(state);
  const gradient = areaFillOf(state) === "gradient";
  const showMarkers = markersOf(state);
  const axesMode = axesOf(state);
  const grid = gridOf(state);
  const fade = gridFadeOf(state);

  // The same three dials reach both axes; the gridlines themselves only ever
  // paint from the left one, which is the kit's own rule, not this stage's.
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
          <Chart.Title title="Growth metrics" subtitle={subtitleOf(state)} />
          {LINE_SERIES.map((spec) => (
            <Chart.Line
              key={spec.name}
              data={metrics}
              name={spec.name}
              color={spec.color}
              valueYField={spec.valueYField}
              curve={curve}
              showMarkers={showMarkers}
              {...(spec.fills && fill !== undefined ? { fillOpacity: fill } : {})}
              {...(spec.fills && gradient ? { fillStyle: "gradient" as const } : {})}
              {...(spec.lineStrokeWidth === undefined
                ? {}
                : { lineStrokeWidth: spec.lineStrokeWidth })}
              {...(spec.lineStyle === undefined
                ? {}
                : { lineStyle: spec.lineStyle })}
            />
          ))}
          <Chart.XAxis {...axisExtras} />
          <Chart.YAxis
            domain={[50, 350]}
            tickCount={6}
            {...axisExtras}
          />
          <Chart.Legend position={legendOf(state)} />
          {tooltipShownOf(state) && <Chart.Tooltip />}
          {badgesShownOf(state) && <Chart.AxisBadges />}
          <Chart.Hover
            onHover={(value: unknown) => {
              const items = (value as { items?: unknown[] } | null)?.items;
              const first = (value as { rawXLabel?: string } | null)?.rawXLabel;
              setHover({
                count: Array.isArray(items) ? items.length : 0,
                label: typeof first === "string" ? first : null,
              });
              setTick((n) => n + 1);
            }}
          />
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [POINTS_REPORT_ATTR]: "true" }} ref={pointsRef}>
          the array the chart is drawing
        </span>
        .{" "}
        <span {...{ [MARKS_REPORT_ATTR]: "true" }} ref={marksRef}>
          what the kit drew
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

export function LineChartPlayground() {
  const playground = usePlayground(LINE_CHART_CONFIG);
  const state = playground.state;
  return (
    <Playground
      playground={playground}
      code={lineChartCode}
      preview={Stage}
      filename="GrowthChart.tsx"
      hint={
        <span
          className="flex flex-col gap-1.5"
          {...{ [PANEL_HINT_ATTR]: "true" }}
        >
          <span>{HINT_LEAD}</span>
          <span>{streamingOf(state) ? HINT_STREAM_ON : HINT_STREAM_OFF}</span>
          {loadingOf(state) && <span>{HINT_LOADING}</span>}
          <span>
            The lines under the chart are read off what the kit painted — the plot
            element and its name, the marks carrying <C>data-chart-series</C>, what
            each legend button reports, and where the pointer is.
          </span>
        </span>
      }
    />
  );
}

export default LineChartPlayground;
