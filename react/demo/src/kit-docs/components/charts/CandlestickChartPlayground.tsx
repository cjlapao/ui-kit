import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import type { CandlestickVariant, TooltipMode } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  AXIS_LABEL,
  AXES_REPORT_ATTR,
  CHART_TITLE,
  CANDLE_NAME,
  GEOMETRY_REPORT_ATTR,
  HINT_ACCESSORS,
  HINT_AXES,
  HINT_CANDLE,
  HINT_BODY,
  HINT_DOJI,
  HINT_HOLLOW,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_LOADING,
  HINT_OHLC,
  HINT_PILL,
  HINT_VALUES,
  HOVER_REPORT_ATTR,
  LEGEND_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  ROWS_REPORT_ATTR,
  SESSIONS,
  STAGE_ATTR,
  gridlines,
  highestHigh,
  lowestLow,
  seriesShapes,
  tickTexts,
  X_AXIS_SELECTOR,
  Y_AXIS_SELECTOR,
} from "./candlestickFixture";
import {
  CANDLESTICK_CHART_CONFIG,
  animationOf,
  axesOf,
  axisLabelOf,
  badgesShownOf,
  bodyOf,
  colorPairOf,
  compactOf,
  gridFadeOf,
  gridOf,
  heightOf,
  highlightOf,
  hoverDimOf,
  legendOf,
  loaderTypeOf,
  loadingOf,
  rendererOf,
  replayKeyOf,
  rowsOf,
  subtitleOf,
  ticksOf,
  tooltipModeOf,
  tooltipShownOf,
  valuesOf,
  variantOf,
  candlestickCode,
} from "./candlestickChartPlayground";

/**
 * The Candlestick stage.
 *
 * It hands the chart the props the Code view prints and then refuses to describe them
 * from memory. Every readout under the chart is scraped off the elements the kit drew:
 * the plot element's tag and accessible name, how many bodies and wicks sit inside the
 * group carrying `data-chart-series`, what their fills and widths are, what the axes
 * groups hold, what the pill above the hovered wick says, what the one legend button
 * reports about itself.
 *
 * The pointer readout is scraped the same way and has to be. The series decides which
 * session is the highlighted one by comparing the root's hover item to its own rows by
 * identity, and the only evidence of that decision is what got painted — the lightened
 * fill, the widened body, the pill. So that is what the stage reads, and the offsets
 * the geometry readout prints come out of the same attributes rather than out of a
 * model of how the scales work.
 */

/** The pill, which is the only thing in the series group that must not be counted. */
const PILL_TEXT_SELECTOR = "g[data-chart-series] g[pointer-events='none'] text";
const BADGE_SELECTOR = "[data-chart-feature='axis-badges'] div";

const num = (node: Element, name: string): number =>
  Number(node.getAttribute(name) ?? Number.NaN);

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;

  const [tick, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const rowsRef = useRef<HTMLSpanElement | null>(null);
  const plotRef = useRef<HTMLSpanElement | null>(null);
  const geomRef = useRef<HTMLSpanElement | null>(null);
  const axesRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides and shows the series on its own, and the pointer rewrites the
  // pill and the card as it moves; this stage has no reason to know either, so it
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
    // One scrape, shared with the preview test: the pill and the wipe's clipping rect
    // are shapes too, and neither is a session.
    const shapes = seriesShapes(root);
    const candles = shapes.candles;
    const bodies = shapes.bodies;
    const wicks = shapes.wicks;
    const pillTexts = Array.from(root.querySelectorAll(PILL_TEXT_SELECTOR)).map(
      (node) => node.textContent?.trim() ?? "",
    );
    const yAxis = root.querySelector(Y_AXIS_SELECTOR);
    const xAxis = root.querySelector(X_AXIS_SELECTOR);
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
    const skeleton = root.querySelector("[data-chart-loading='skeleton']");
    const legend = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
    );

    const fills = new Set<string>();
    const widths = new Set<string>();
    let hairlines = 0;
    let outlines = 0;
    let lightened = 0;
    bodies.forEach((node) => {
      const fill = node.getAttribute("fill") ?? "";
      const width = node.getAttribute("width") ?? "";
      if (fill !== "") fills.add(fill);
      if (width !== "") widths.add(width);
      if (fill === "none") outlines += 1;
      if (fill.startsWith("rgb(")) lightened += 1;
      if (Number(width) <= 1) hairlines += 1;
    });

    // The distance between a wick and the label that names its session, both in data
    // order: the axis prints its labels at the centre of each band and the series maps
    // its candles to the band's left edge.
    const firstWick = wicks[0];
    const firstLabel = xAxis?.querySelector("text");
    const offset =
      firstWick && firstLabel
        ? num(firstLabel, "x") - num(firstWick, "x1")
        : Number.NaN;

    if (rowsRef.current) {
      const first = SESSIONS[0];
      const last = SESSIONS[SESSIONS.length - 1];
      rowsRef.current.textContent = `${
        SESSIONS.length
      } sessions, ${first.category} to ${last.category}: the lows bottom at ${lowestLow()} and the highs peak at ${highestHigh()}${
        compactOf(state) ? ", under single-letter field names" : ""
      }`;
    }

    // Hiding the series through the legend is a style, not a removal: the group and
    // its twelve candle groups stay in the tree.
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
            candles
          } candle group${candles === 1 ? "" : "s"}, ${
            bodies.length
          } bod${bodies.length === 1 ? "y" : "ies"} and ${
            wicks.length
          } wick${wicks.length === 1 ? "" : "s"}, a tooltip card ${
            card ? "present" : "absent"
          }`
        : skeleton
          ? "no plot in the DOM — the loading skeleton replaced it, and the skeleton is aria-hidden"
          : "no plot element in the DOM";
    }

    if (geomRef.current) {
      const parts: string[] = [];
      parts.push(
        bodies.length === 0
          ? "no bodies at all in the tree"
          : `${widths.size} body width${widths.size === 1 ? "" : "s"} (${[
              ...widths,
            ].join(", ")} px), ${fills.size} fill${
              fills.size === 1 ? "" : "s"
            } (${[...fills].join(", ")})`,
      );
      if (outlines > 0) {
        parts.push(`${outlines} drawn as an outline only`);
      }
      if (hairlines > 0) {
        parts.push(`${hairlines} raised to ${widths.has("1") ? "one pixel" : "a hairline"}`);
      }
      if (lightened > 0) {
        parts.push(`${lightened} blended toward white`);
      }
      parts.push(
        Number.isFinite(offset)
          ? `the wicks sit ${offset.toFixed(1)} px left of the label that names them`
          : "no label-and-wick pair to measure",
      );
      geomRef.current.textContent = parts.join(", ");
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
      axesRef.current.textContent = parts.join(", ");
    }

    if (legendRef.current) {
      legendRef.current.textContent =
        legend.length === 0
          ? "no legend entries"
          : legend
              .map((button) => {
                const swatch = button.querySelector("svg rect");
                return `“${button.textContent?.trim() ?? "unnamed"}” ${
                  button.getAttribute("aria-pressed") === "true" ? "shown" : "hidden"
                }, swatch ${swatch?.getAttribute("fill") ?? "unpainted"}`;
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
        pillTexts.length > 0
          ? `the pill above the wick says ${pillTexts.join(" · ")}`
          : highlightOf(state)
            ? "no pill — nothing is hovered"
            : "the highlight control is off, so no pill is drawn whatever the pointer does",
      );
      bits.push(
        badges.length > 0 && card !== null
          ? `the axis badge reads ${badges.join(" · ")}`
          : badges.length > 0
            ? "the badges are the only readout"
            : "no axis badges asked for",
      );
      pointerRef.current.textContent = bits.join("; ");
    }
  }, [state, tick]);

  const animation = animationOf(state);
  const variant: CandlestickVariant = variantOf(state);
  const body = bodyOf(state);
  const pair = colorPairOf(state);
  const rows = rowsOf(state);
  const compact = compactOf(state);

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
          <Chart.Candlestick
            data={[...rows]}
            name={CANDLE_NAME}
            variant={variant}
            {...(body === null ? {} : { bodyWidth: body })}
            {...(pair === null ? {} : { color: pair })}
            // The same four names the Code view prints: without them the rows under
            // single-letter keys would read as no prices at all, and the stage would
            // be showing something the snippet does not describe.
            {...(compact
              ? {
                  openField: "o",
                  highField: "h",
                  lowField: "l",
                  closeField: "c",
                }
              : {})}
            {...(highlightOf(state) ? {} : { highlightSelected: false })}
          />
          <Chart.XAxis
            grid={gridOf(state) === "off" ? false : undefined}
            gridDash={gridOf(state) === "dashed" ? "dashed" : undefined}
            gridOpacity={gridFadeOf(state)}
            axisLine={axesOf(state) === "labels" ? false : undefined}
            tickCount={ticksOf(state)}
          />
          <Chart.YAxis
            grid={gridOf(state) === "off" ? false : undefined}
            gridDash={gridOf(state) === "dashed" ? "dashed" : undefined}
            gridOpacity={gridFadeOf(state)}
            axisLine={axesOf(state) === "labels" ? false : undefined}
            tickCount={ticksOf(state)}
            {...(axisLabelOf(state) ? { label: AXIS_LABEL } : {})}
          />
          <Chart.Legend position={legendOf(state)} />
          {tooltipShownOf(state) && (
            <Chart.Tooltip mode={tooltipModeOf(state) as TooltipMode} />
          )}
          {badgesShownOf(state) && <Chart.AxisBadges />}
          <Chart.Hover />
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [ROWS_REPORT_ATTR]: "true" }} ref={rowsRef}>
          the sessions the chart is drawn from
        </span>
        .{" "}
        <span {...{ [PLOT_REPORT_ATTR]: "true" }} ref={plotRef}>
          what the kit drew
        </span>
        .{" "}
        <span {...{ [GEOMETRY_REPORT_ATTR]: "true" }} ref={geomRef}>
          what the bodies measure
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

export function CandlestickChartPlayground() {
  const playground = usePlayground(CANDLESTICK_CHART_CONFIG);
  const values = valuesOf(playground.state);

  return (
    <Playground
      playground={playground}
      code={candlestickCode}
      preview={Stage}
      filename="TradingDays.tsx"
      hint={
        <span
          className="flex flex-col gap-1.5"
          {...{ [PANEL_HINT_ATTR]: "true" }}
        >
          <span>{HINT_LEAD}</span>
          <span>
            {variantOf(playground.state) === "candle"
              ? HINT_CANDLE
              : variantOf(playground.state) === "hollow"
                ? HINT_HOLLOW
                : HINT_OHLC}
          </span>
          {bodyOf(playground.state) === null && <span>{HINT_BODY}</span>}
          <span>{HINT_DOJI}</span>
          {highlightOf(playground.state) && <span>{HINT_PILL}</span>}
          {(values === "y-axis" || values === "both") && <span>{HINT_VALUES}</span>}
          {loadingOf(playground.state) && <span>{HINT_LOADING}</span>}
          {compactOf(playground.state) && <span>{HINT_ACCESSORS}</span>}
          {axesOf(playground.state) !== "none" && <span>{HINT_AXES}</span>}
          <span>
            <C>Chart.Legend</C> lists the series rather than the sessions. {HINT_LEGEND}
          </span>
        </span>
      }
    />
  );
}

export default CandlestickChartPlayground;
