import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import type { TooltipMode } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  AXIS_LABEL,
  AXES_REPORT_ATTR,
  CHART_TITLE,
  BAND_NAME,
  HOVER_REPORT_ATTR,
  HINT_ACCESSORS,
  HINT_AXES,
  HINT_BADGE,
  HINT_BAND,
  HINT_EDGES,
  HINT_FLAT,
  HINT_GAP,
  HINT_LEAD,
  HINT_LOADING,
  HINT_NAME,
  HINT_NOBAND,
  HINT_POINTS,
  HINT_RIGHT,
  HINT_VALUES,
  LAST_DAY,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  PAINT_REPORT_ATTR,
  DAYS_REPORT_ATTR,
  LEGEND_REPORT_ATTR,
  RIGHT_AXIS_SELECTOR,
  SKELETON_SELECTOR,
  STAGE_ATTR,
  WIDEST_DAY,
  bandShapes,
  daysReportLine,
  gridlines,
  segmentsOf,
  subpathsOf,
  tickTexts,
  X_AXIS_SELECTOR,
  Y_AXIS_SELECTOR,
} from "./rangeAreaFixture";
import {
  RANGE_AREA_CONFIG,
  RANGE_AREA_FILENAME,
  animationOf,
  axesOf,
  axisLabelOf,
  badgesShownOf,
  badgeModeOf,
  colorOf,
  compactOf,
  connectNullsOf,
  curveOf,
  edgeWidthOf,
  fillDirectionOf,
  fillOf,
  fillOpacityOf,
  gridFadeOf,
  gridOf,
  heightOf,
  holeOf,
  hoverDimOf,
  legendOf,
  loaderTypeOf,
  loadingOf,
  maxPointsOf,
  measureOf,
  rangeAreaCode,
  rendererOf,
  replayKeyOf,
  rowsOf,
  showEdgesOf,
  subtitleOf,
  ticksOf,
  tooltipModeOf,
  tooltipShownOf,
  valuesOf,
} from "./rangeAreaPlayground";

/**
 * The Range Area stage.
 *
 * It hands the chart the props the Code view prints and then refuses to describe them
 * from memory. Every readout under the chart is scraped off the elements the kit drew:
 * the plot element's tag and accessible name, the band path and what fills it, the two
 * edge strokes and their widths, the gradient's own stops, the axes' groups, what the
 * one legend button reports about itself.
 *
 * The band is the shape this stage has to be careful with. It is the only path in the
 * series group that is not drawn with `fill="none"`, and the two shapes that could be
 * mistaken for it — the rect the reveal clips with and the stops of the gradient it is
 * filled with — both live under `<defs>`. So the counting is done by one scraper shared
 * with the preview test rather than by a guess about what a corridor looks like.
 */

const BADGE_SELECTOR = "[data-chart-feature='axis-badges'] div";

const num = (node: Element, name: string): number =>
  Number(node.getAttribute(name) ?? Number.NaN);

/** The three answers the playground's curve control offers, which the kit types. */
type Curve = "linear" | "smooth" | "step";

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;

  const [tick, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const daysRef = useRef<HTMLSpanElement | null>(null);
  const plotRef = useRef<HTMLSpanElement | null>(null);
  const paintRef = useRef<HTMLSpanElement | null>(null);
  const axesRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides and shows the corridor on its own, and the pointer rewrites the
  // card and the dots as it moves; this stage has no reason to know either, so it
  // watches. The readouts are recomputed whenever the chart's subtree changes, which
  // is the only way they can report something they did not invent.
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
  }, [renderer, state]);

  useEffect(() => {
    const root = chartRef.current;
    if (!root) return;
    // `tick` is what a mutation in the chart's own subtree bumped; depending on it is
    // the whole trick.

    const plot = root.querySelector("svg[role='img'], canvas[role='img']");
    const groups = root.querySelectorAll("g[data-chart-series]");
    // One scrape, shared with the preview test: the clipping rect and the gradient's
    // stops are shapes too, and neither is part of the corridor.
    const shapes = bandShapes(root);
    const { band, edges, dots, gradient, clip } = shapes;
    const lowerEdge = edges[edges.length - 1];
    const yAxis = root.querySelector(Y_AXIS_SELECTOR);
    const xAxis = root.querySelector(X_AXIS_SELECTOR);
    const rightAxis = root.querySelector(RIGHT_AXIS_SELECTOR);
    const yGrid = gridlines(yAxis).length;
    const yTexts = tickTexts(yAxis);
    const xLines = xAxis?.querySelectorAll("line").length ?? 0;
    const xTexts = Array.from(xAxis?.querySelectorAll("text") ?? []).map(
      (node) => node.textContent?.trim() ?? "",
    );
    const badges = Array.from(root.querySelectorAll(BADGE_SELECTOR)).map(
      (node) => node.textContent?.trim() ?? "",
    );
    const card = root.querySelector("[data-chart-feature='tooltip']");
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const legend = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
    );

    if (daysRef.current) {
      daysRef.current.textContent = daysReportLine(holeOf(state), compactOf(state));
    }

    // Hiding the series through the legend is a style, not a removal: the group and the
    // three shapes inside it stay in the tree.
    const painted = /opacity:\s*0(?:\.0+)?\s*(?:;|$)/.test(
      groups[0]?.getAttribute("style") ?? "",
    );

    if (plotRef.current) {
      plotRef.current.textContent = plot
        ? `the kit drew a <${plot.tagName.toLowerCase()}> named “${
            plot.getAttribute("aria-label") ?? "nothing"
          }”, ${groups.length} group${
            groups.length === 1 ? "" : "s"
          } carrying data-chart-series ${painted ? "painted at opacity 0" : "painted"} with ${
            band ? "a band" : "no band"
          }, ${edges.length} edge path${edges.length === 1 ? "" : "s"} and ${
            dots.length
          } edge dot${dots.length === 1 ? "" : "s"}, a tooltip card ${
            card ? "present" : "absent"
          }`
        : skeleton
          ? "no plot in the DOM — the loading skeleton replaced it, and the skeleton is aria-hidden"
          : "no plot element in the DOM";
    }

    if (paintRef.current) {
      const parts: string[] = [];
      const fill = band?.getAttribute("fill") ?? "";
      parts.push(
        !band
          ? "no band in the tree"
          : fill.startsWith("url(")
            ? `a band filled with ${fill}`
            : `a band filled with ${fill || "nothing"}`,
      );
      parts.push(
        edges.length === 0
          ? "no edges stroked"
          : `${edges.length} edges stroked ${edges
              .map((edge) => `${edge.getAttribute("stroke")} at ${
                edge.getAttribute("stroke-width") ?? "?"
              } px`)
              .join(", ")}`,
      );
      if (gradient) {
        const stops = Array.from(gradient.querySelectorAll("stop")).map(
          (stop) => stop.getAttribute("stop-opacity") ?? "?",
        );
        parts.push(
          `a gradient running from opacity ${stops.join(" down to ")}` +
            (num(gradient, "x2") === num(gradient, "x1")
              ? " straight down the plot"
              : " along the plot"),
        );
      } else if (band) {
        parts.push(
          `flat, the path itself carrying opacity ${
            band.getAttribute("opacity") ?? "1"
          }`,
        );
      }
      parts.push(
        band
          ? subpathsOf(band) > 1
            ? `the band comes back as ${subpathsOf(band)} runs, broken where a day has no ${
                holeOf(state) ? "low" : "edge"
              }`
            : "the band is one run, unbroken"
          : "nothing to break",
      );
      parts.push(
        curveOf(state) === "linear"
          ? lowerEdge
            ? `the lower edge joins ${segmentsOf(lowerEdge) + 1} points in ${
                segmentsOf(lowerEdge)
              } straight segments`
          : "no lower edge to count points on"
          : `the edges are joined by the ${curveOf(state)} curve, whose segments no longer count the days`,
      );
      const clipWidth = clip ? num(clip, "width") : Number.NaN;
      parts.push(
        clip && Number.isFinite(clipWidth)
          ? `the reveal clips at ${clipWidth.toFixed(1)} px wide`
          : "no clipping rect with a width in the tree",
      );
      paintRef.current.textContent = parts.join(", ");
    }

    if (axesRef.current) {
      const parts: string[] = [];
      parts.push(
        yGrid === 0
          ? "no gridlines under the y axis"
          : `${yGrid} gridline${yGrid === 1 ? "" : "s"} under the y axis`,
      );
      parts.push(
        xLines === 0
          ? "no line at all in the x axis group"
          : `${xLines} line${xLines === 1 ? "" : "s"} in the x axis group`,
      );
      parts.push(
        yTexts.length === 0
          ? "no tick text"
          : `${yTexts.length} value tick${
              yTexts.length === 1 ? "" : "s"
            } from ${yTexts[0]} down to ${yTexts[yTexts.length - 1]}`,
      );
      parts.push(
        xTexts.length === 0
          ? "no day labels"
          : `${xTexts.length} day label${xTexts.length === 1 ? "" : "s"}, first “${
              xTexts[0]
            }”`,
      );
      parts.push(
        rightAxis
          ? "a second value axis on the right"
          : measureOf(state) === "left"
            ? "no right-hand value axis, and none asked for"
            : "no right-hand value axis, though the corridor asks to be measured on one",
      );
      axesRef.current.textContent = parts.join(", ");
    }

    if (legendRef.current) {
      legendRef.current.textContent =
        legend.length === 0
          ? "no legend entries"
          : legend
              .map((button) => {
                const svg = button.querySelector("svg");
                const rect = svg?.querySelector("rect");
                const circle = svg?.querySelector("circle");
                const swatch = rect
                  ? `a patch of fill ${rect.getAttribute("fill") ?? "nothing"} at opacity ${
                      rect.getAttribute("opacity") ?? "?"
                    }`
                  : circle
                    ? `a line and a dot in ${
                        circle.getAttribute("stroke") ?? circle.getAttribute("fill") ?? "nothing"
                      }`
                    : "unpainted";
                return `“${button.textContent?.trim() ?? "unnamed"}” ${
                  button.getAttribute("aria-pressed") === "true" ? "shown" : "hidden"
                }, swatch ${swatch}`;
              })
              .join(", ");
    }

    if (pointerRef.current) {
      const name = card?.children[0]?.textContent?.trim() ?? "";
      const bits: string[] = [];
      bits.push(
        card !== null
          ? `the card is up naming ${name}`
          : badges.length > 0
            ? `no card asked for; the axis badges read ${badges.join(" · ")}`
            : "the pointer is not over the plot",
      );
      bits.push(
        dots.length > 0
          ? `the hovered day carries ${dots.length} dots on its edges`
          : badges.length > 0
            ? "the badges are the only readout"
            : "no edge dots and no badges: the corridor has no marker of its own",
      );
      bits.push(
        badges.length > 0 && card !== null
          ? `the axis badge reads ${badges.join(" · ")}, the high of ${LAST_DAY}`
          : badges.length > 0
            ? `the badge prints ${badges.join(" · ")}, the high of ${LAST_DAY}`
            : badgesShownOf(state)
              ? `badges were asked for in ${badgeModeOf(
                  state,
                )} mode and none is in the tree, because that mode has nothing to show without a pointer`
              : "no axis badges asked for",
      );
      pointerRef.current.textContent = bits.join("; ");
    }
  }, [state, tick]);

  const animation = animationOf(state);
  const rows = rowsOf(state);
  const compact = compactOf(state);
  const fill = fillOf(state);
  const color = colorOf(state);
  const edgeWidth = edgeWidthOf(state);
  const budget = maxPointsOf(state);

  const axisProps = {
    grid: gridOf(state) === "off" ? false : undefined,
    gridDash: gridOf(state) === "dashed" ? ("dashed" as const) : undefined,
    gridOpacity: gridFadeOf(state),
    axisLine: axesOf(state) === "labels" ? false : undefined,
    tickCount: ticksOf(state),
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
          hoverDim={hoverDimOf(state)}
          axes={axesOf(state) === "none" ? false : undefined}
          ariaLabel="Playground chart"
        >
          <Chart.Title title={CHART_TITLE} subtitle={subtitleOf(state)} />
          <Chart.RangeArea
            data={[...rows]}
            name={BAND_NAME}
            curve={curveOf(state) as Curve}
            {...(color === "" ? {} : { color })}
            {...(fill === "gradient"
              ? { fillStyle: "gradient" as const, fillDirection: fillDirectionOf(state) }
              : fill === "flat"
                ? { fillStyle: "flat" as const }
                : { fillOpacity: 0 })}
            {...(fill === "off" || fillOpacityOf(state) === null
              ? {}
              : { fillOpacity: fillOpacityOf(state) ?? undefined })}
            {...(showEdgesOf(state) ? {} : { showEdges: false })}
            {...(!showEdgesOf(state) || edgeWidth === null
              ? {}
              : { edgeStrokeWidth: edgeWidth })}
            {...(holeOf(state)
              ? { connectNulls: connectNullsOf(state) }
              : {})}
            {...(budget === null ? {} : { maxDataPoints: budget })}
            {...(measureOf(state) === "left" ? {} : { yFieldAxis: "right" as const })}
            // The same two names the Code view prints: without them the rows under
            // shorter keys would read as no edges at all, and the stage would be
            // showing something the snippet does not describe.
            {...(compact
              ? {
                  minYField: "lo",
                  maxYField: "hi",
                }
              : {})}
          />
          <Chart.XAxis {...axisProps} />
          <Chart.YAxis
            {...axisProps}
            {...(axisLabelOf(state) ? { label: AXIS_LABEL } : {})}
          />
          {measureOf(state) === "right" && <Chart.YAxis {...axisProps} axis="right" />}
          <Chart.Legend position={legendOf(state)} />
          {tooltipShownOf(state) && (
            <Chart.Tooltip mode={tooltipModeOf(state) as TooltipMode} />
          )}
          {badgesShownOf(state) && (
            <Chart.AxisBadges mode={badgeModeOf(state)} />
          )}
          <Chart.Hover />
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [DAYS_REPORT_ATTR]: "true" }} ref={daysRef}>
          the days the corridor is drawn from
        </span>
        .{" "}
        <span {...{ [PLOT_REPORT_ATTR]: "true" }} ref={plotRef}>
          what the kit drew
        </span>
        .{" "}
        <span {...{ [PAINT_REPORT_ATTR]: "true" }} ref={paintRef}>
          what the corridor is painted with
        </span>
        .{" "}
        <span {...{ [AXES_REPORT_ATTR]: "true" }} ref={axesRef}>
          what the axes hold
        </span>
        .{" "}
        <span {...{ [LEGEND_REPORT_ATTR]: "true" }} ref={legendRef}>
          the legend says
        </span>
        .{" "}
        <span {...{ [HOVER_REPORT_ATTR]: "true" }} ref={pointerRef}>
          the pointer is not over the plot
        </span>
        .
      </p>
    </div>
  );
};

export function RangeAreaChartPlayground() {
  const playground = usePlayground(RANGE_AREA_CONFIG);
  const values = valuesOf(playground.state);
  const fill = fillOf(playground.state);
  const hole = holeOf(playground.state);

  return (
    <Playground
      playground={playground}
      code={rangeAreaCode}
      preview={Stage}
      filename={RANGE_AREA_FILENAME}
      hint={
        <span
          className="flex flex-col gap-1.5"
          {...{ [PANEL_HINT_ATTR]: "true" }}
        >
          <span>{HINT_LEAD}</span>
          <span>{fill === "off" ? HINT_NOBAND : fill === "flat" ? HINT_FLAT : HINT_BAND}</span>
          {showEdgesOf(playground.state) && <span>{HINT_EDGES}</span>}
          {hole && <span>{HINT_GAP}</span>}
          {maxPointsOf(playground.state) !== null && <span>{HINT_POINTS}</span>}
          {(values === "y-axis" || values === "both") && (
            <>
              <span>{HINT_VALUES}</span>
              <span>{HINT_BADGE}</span>
            </>
          )}
          {loadingOf(playground.state) && <span>{HINT_LOADING}</span>}
          {compactOf(playground.state) && <span>{HINT_ACCESSORS}</span>}
          {measureOf(playground.state) !== "left" && <span>{HINT_RIGHT}</span>}
          {axesOf(playground.state) !== "none" && <span>{HINT_AXES}</span>}
          <span>
            <C>Chart.Legend</C> lists the series rather than the days. {HINT_NAME}
          </span>
          <span>
            The widest corridor in the set is {WIDEST_DAY}&apos;s — the one the hole
            takes a low out of.
          </span>
        </span>
      }
    />
  );
}

export default RangeAreaChartPlayground;
