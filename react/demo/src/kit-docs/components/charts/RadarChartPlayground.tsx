import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  AXES_REPORT_ATTR,
  CARD_SELECTOR,
  CHART_TITLE,
  GRID_REPORT_ATTR,
  GOAL_LABEL,
  gridShapes,
  HINT_ACCESSORS,
  HINT_AXES,
  HINT_CANVAS,
  HINT_EXTRA,
  HINT_GAP,
  HINT_GRADIENT,
  HINT_GRID,
  HINT_LEAD,
  HINT_LOADING,
  HINT_LONE,
  HINT_MARKERS,
  HINT_NOFILL,
  HINT_OVER,
  HINT_POLY,
  HINT_TWO,
  LEGEND_REPORT_ATTR,
  MARKER_REPORT_ATTR,
  closedOf,
  edgesOf,
  polygonShapes,
  POLY_REPORT_ATTR,
  POINTER_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  SKELETON_SELECTOR,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  TARGET_NAME,
  axesReportLine,
  weakestLaunchAxis,
  widestGapAxis,
  HOVER_RECT_SELECTOR,
  SERIES_GROUP_SELECTOR,
} from "./radarFixture";
import {
  RADAR_CONFIG,
  RADAR_FILENAME,
  RADAR_SERIES_SCENARIO,
  animationOf,
  axisLabelsOf,
  colorModeOf,
  compactOf,
  dashedOf,
  domainMaxOf,
  fillOf,
  goalLabelShownOf,
  goalValueOf,
  gridColorOf,
  gridOpacityOf,
  gridStyleOf,
  gridWidthOf,
  heightOf,
  hoverDimOf,
  legendOf,
  lineWidthOf,
  loaderTypeOf,
  loadingOf,
  markerSizeOf,
  markersOf,
  popupOf,
  radarCode,
  rendererOf,
  replayKeyOf,
  ringsOf,
  rowLeverOf,
  rowsOf,
  tileOf,
  tickFormatOf,
  subtitleOf,
  washOpacityOf,
} from "./radarPlayground";

/**
 * The Radar stage.
 *
 * It hands the chart the props the Code view prints and then refuses to describe them
 * from memory. Every readout under the chart is scraped off the elements the kit drew: the
 * grid layer's ring paths and spokes, the two sets of labels by the size they are written
 * at, each polygon's filled path, its outlined path and its dots, what the legend chips
 * report about themselves, and whether a pointer ever came callling.
 *
 * The polygon is the shape this stage has to be careful with. Its fill and its outline are
 * two paths sharing one `d`, so the only thing telling them apart is the fill attribute,
 * and the goal dot hides in the same group as a circle of its own size. Both are counted by
 * one scraper shared with the preview test rather than by a guess about what a spider
 * chart looks like.
 */

/** Whether the group was left standing while the rest stepped back. */
const steppedBack = (group: Element | undefined): boolean =>
  /opacity:\s*(0\.\d+|0)\s*(?:;|$)/.test(group?.getAttribute("style") ?? "");

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;

  const [tick, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const plotRef = useRef<HTMLSpanElement | null>(null);
  const axesRef = useRef<HTMLSpanElement | null>(null);
  const gridRef = useRef<HTMLSpanElement | null>(null);
  const polyRef = useRef<HTMLSpanElement | null>(null);
  const markerRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides and shows a polygon on its own, and the pointer raises the card and
  // the pop dots as it moves; this stage has no reason to know either, so it watches. The
  // readouts are recomputed whenever the chart's subtree changes, which is the only way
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
  }, [renderer, state]);

  useEffect(() => {
    const root = chartRef.current;
    if (!root) return;
    // `tick` is what a mutation in the chart's own subtree bumped; depending on it is the
    // whole trick.

    const groups = Array.from(root.querySelectorAll(SERIES_GROUP_SELECTOR));
    // One scrape each, shared with the preview test: the rings, the spokes and the two
    // sets of labels all live in one layer, and the polygon's two paths share a `d`.
    const grid = gridShapes(root);
    const shapes = groups.map((group) => polygonShapes(group));
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const card = root.querySelector(CARD_SELECTOR);
    const hoverRect = root.querySelector(HOVER_RECT_SELECTOR);
    const legend = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
    );

    const named = (group: Element, index: number): string =>
      group.getAttribute("data-chart-series") ||
      RADAR_SERIES_SCENARIO[index]?.name ||
      "unnamed";

    if (axesRef.current) {
      const rows = rowsOf(state);
      axesRef.current.textContent =
        grid.spokes.length === 0
          ? skeleton
            ? `${axesReportLine(rows)} — but the rows are all that is left: the loading skeleton has replaced the chart, spokes, rings and names included`
            : renderer === "canvas"
              ? `${axesReportLine(rows)}, and no spokes in the document: the canvas painter strokes the grid onto the canvas, so there is nothing here to count`
              : `${axesReportLine(rows)}, and no spokes: the root drew no grid layer at all, which is what it does when the axes do not reach three`
          : `${axesReportLine(rows)}, ${grid.spokes.length} spoke${
              grid.spokes.length === 1 ? "" : "s"
            }${
              grid.axisNames.length === 0
                ? " and no names round the rim, though each spoke still points at its axis"
                : ` and ${grid.axisNames.length} names round the rim, first “${grid.axisNames[0]}”`
            }`;
    }

    if (gridRef.current) {
      const outer = grid.rings[grid.rings.length - 1];
      const parts: string[] = [];
      parts.push(
        grid.rings.length === 0
          ? "no rings in the tree"
          : `${grid.rings.length} ring${
              grid.rings.length === 1 ? "" : "s"
            }, the outermost a closed path of ${edgesOf(outer)} straight edges rather than a circle`,
      );
      parts.push(
        grid.rings.length === 0
          ? "nothing stroked"
          : `every ring stroked ${outer?.getAttribute("stroke") ?? "nothing"} ${
              outer?.getAttribute("stroke-width") ?? "?"
            } px at opacity ${outer?.getAttribute("opacity") ?? "?"}` +
              (outer?.getAttribute("stroke-dasharray")
                ? ` with a dash of ${outer.getAttribute("stroke-dasharray")}`
                : " unbroken"),
      );
      parts.push(
        grid.spokes.length === 0
          ? "no spokes"
          : `the spokes at opacity ${
              grid.spokes[0]?.getAttribute("opacity") ?? "?"
            }, which is the rings' own less the fixed fraction the kit folds in`,
      );
      parts.push(
        grid.ringTicks.length === 0
          ? "no ring labels"
          : `${grid.ringTicks.length} ring labels from ${grid.ringTicks[0]} up to ${
              grid.ringTicks[grid.ringTicks.length - 1]
            }`,
      );
      gridRef.current.textContent = parts.join(", ");
    }

    if (polyRef.current) {
      const closed = shapes.filter((shape) => closedOf(shape.polygon)).length;
      polyRef.current.textContent =
        skeleton
          ? "the loading skeleton stands in for the whole chart, rings and polygons alike, and it is hidden from the screen reader"
          : groups.length === 0
            ? renderer === "canvas"
              ? "the canvas painter keeps no polygon in the document to count"
              : `no polygon group in the tree, and no complaint either — ${
                  rowLeverOf(state) === "two"
                    ? "two axes is not a polygon and the kit simply declines"
                    : "nothing registered as a polygon"
                }`
          : `${groups.length} polygon${
              groups.length === 1 ? "" : "s"
            }, ${closed} of them closed: ${shapes
              .map((shape, index) => {
                const name = named(groups[index], index);
                const state2 = shape.polygon
                  ? closedOf(shape.polygon)
                    ? "closed"
                    : "stopped short"
                  : "unfilled";
                return `“${name}” ${state2} with ${shape.markers.length} vertex dot${
                  shape.markers.length === 1 ? "" : "s"
                }`;
              })
              .join(", ")}`;
    }

    if (markerRef.current) {
      const parts: string[] = [];
      const dots = shapes.reduce((total, shape) => total + shape.markers.length, 0);
      const radius = shapes
        .flatMap((shape) => shape.markers)
        .map((dot) => dot.getAttribute("r") ?? "?")
        .filter((value, index, all) => all.indexOf(value) === index)
        .join(" and ");
      parts.push(
        dots === 0
          ? "no vertex dots at all"
          : `${dots} vertex dot${dots === 1 ? "" : "s"} at r=${radius}`,
      );
      const goalShape = shapes.find((shape) => shape.goal !== null);
      parts.push(
        goalShape?.goal
          ? `the goal sits on the twelve o'clock spoke at r=${goalShape.goal.getAttribute(
              "r",
            )} reading “${goalShape.goalText}”, wrapped in a group that ${
              goalShape.goalWrapped ? "ignores the pointer" : "catches the pointer"
            }`
          : "no goal dot in the tree",
      );
      const fill = shapes.find((shape) => shape.polygon !== null);
      parts.push(
        !fill
          ? "nothing is filled"
          : `the wash is ${(fill.polygon as Element).getAttribute("fill")} at opacity ${
              (fill.polygon as Element).getAttribute("opacity") ?? "1"
            }`,
      );
      markerRef.current.textContent = parts.join("; ");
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
                        circle.getAttribute("stroke") ??
                        circle.getAttribute("fill") ??
                        "nothing"
                      }`
                    : "unpainted";
                return `“${button.textContent?.trim() ?? "unnamed"}” ${
                  button.getAttribute("aria-pressed") === "true" ? "shown" : "hidden"
                }, swatch ${swatch}`;
              })
              .join(", ");
    }

    if (pointerRef.current) {
      const head = card?.querySelector("div")?.textContent?.trim() ?? "";
      const rows = card ? card.querySelectorAll("div").length : 0;
      const pops = shapes.reduce((total, shape) => total + shape.hoverDots.length, 0);
      const dimmed = groups.filter(steppedBack).length;
      const bits: string[] = [];
      bits.push(
        card
          ? `the card is up naming ${head || "nothing"} with ${rows} row${
              rows === 1 ? "" : "s"
            }`
          : popupOf(state)
            ? `the pointer is not over the plot, and the ${
                hoverRect ? "rect waiting for it is" : "rect that would catch the pointer is"
              } not touched`
            : "no card was asked for, and none is in the tree",
      );
      bits.push(
        pops > 0
          ? `${pops} pop dot${pops === 1 ? "" : "s"} sit on the snapped axis`
          : "no pop dots, because nothing is hovered",
      );
      bits.push(
        card
          ? `${dimmed} of ${groups.length} polygons stepped back while it is up`
          : `the dimming the root was asked for — ${hoverDimOf(
              state,
            )} — has nothing to act on without a pointer`,
      );
      pointerRef.current.textContent = bits.join("; ");
    }
  }, [state, tick]);

  // Reported rather than remembered: which painter turned up, what it is called, and
  // whether the polygon count the reports below are about is even a thing to count.
  useEffect(() => {
    const root = chartRef.current;
    if (!root || !plotRef.current) return;
    const plot = root.querySelector("svg[role='img'], canvas[role='img']");
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    plotRef.current.textContent = plot
      ? `the kit drew a <${plot.tagName.toLowerCase()}>${
          plot.getAttribute("aria-label")
            ? ` named “${plot.getAttribute("aria-label")}”`
            : " with no accessible name of its own, because the title above it is the name"
        }`
      : skeleton
        ? "no plot in the DOM — the loading skeleton replaced it"
        : "no plot element in the DOM";
  }, [state, tick]);

  const animation = animationOf(state);
  const rows = rowsOf(state);
  const compact = compactOf(state);
  const wash = fillOf(state);
  const tone = colorModeOf(state);
  const lineWidth = lineWidthOf(state);
  const vertexSize = markerSizeOf(state);
  const goal = goalValueOf(state);
  const rings = ringsOf(state);
  const domainMax = domainMaxOf(state);
  const format = tickFormatOf(state);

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
          axes={tileOf(state) ? false : undefined}
          ariaLabel={STAGE_ARIA_LABEL}
        >
          <Chart.Title title={CHART_TITLE} subtitle={subtitleOf(state)} />
          {RADAR_SERIES_SCENARIO.map((series) => (
            <Chart.Radar
              key={series.name}
              data={[...rows]}
              name={series.name}
              {...(compact
                ? { axisField: "a", valueYField: series.shortField }
                : { valueYField: series.field })}
              color={tone === "" ? series.color : tone}
              {...(wash === "off"
                ? { fillOpacity: 0 }
                : {
                    fillStyle: wash,
                    fillOpacity: washOpacityOf(state, series.fillOpacity),
                  })}
              {...(lineWidth === null ? {} : { lineStrokeWidth: lineWidth })}
              {...(markersOf(state) ? {} : { showMarkers: false })}
              {...(vertexSize === null ? {} : { markerSize: vertexSize })}
              {...(dashedOf(state, series.name) ? { lineDash: [6, 4] } : {})}
              {...(series.name === TARGET_NAME && goal !== null
                ? {
                    goal,
                    ...(goalLabelShownOf(state) ? { goalLabel: GOAL_LABEL } : {}),
                  }
                : {})}
            />
          ))}
          <Chart.RadarAxis
            {...(rings === 4 ? {} : { rings })}
            {...(domainMax === null ? {} : { domainMax })}
            {...(axisLabelsOf(state) ? {} : { showAxisLabels: false })}
            {...(gridStyleOf(state) === "solid" ? {} : { gridStyle: gridStyleOf(state) as "dashed" | "dotted" })}
            {...(gridWidthOf(state) === 1 ? {} : { gridWidth: gridWidthOf(state) })}
            {...(gridOpacityOf(state) === 1 ? {} : { gridOpacity: gridOpacityOf(state) })}
            {...(gridColorOf(state) === "" ? {} : { gridColor: gridColorOf(state) })}
            {...(format === ""
              ? {}
              : {
                  tickFormat:
                    format === "pts"
                      ? (tickValue: number) => `${tickValue} pts`
                      : (tickValue: number) => `${(tickValue / 1000).toFixed(1)}k`,
                })}
          />
          <Chart.Legend position={legendOf(state)} />
          {popupOf(state) && <Chart.Tooltip />}
          <Chart.Hover />
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [PLOT_REPORT_ATTR]: "true" }} ref={plotRef}>
          what the kit drew
        </span>
        .{" "}
        <span {...{ [AXES_REPORT_ATTR]: "true" }} ref={axesRef}>
          what the grid is drawn on
        </span>
        .{" "}
        <span {...{ [GRID_REPORT_ATTR]: "true" }} ref={gridRef}>
          what the grid is painted with
        </span>
        .{" "}
        <span {...{ [POLY_REPORT_ATTR]: "true" }} ref={polyRef}>
          what the kit drew for each polygon
        </span>
        .{" "}
        <span {...{ [MARKER_REPORT_ATTR]: "true" }} ref={markerRef}>
          what the vertices and the goal look like
        </span>
        .{" "}
        <span {...{ [LEGEND_REPORT_ATTR]: "true" }} ref={legendRef}>
          the legend says
        </span>
        .{" "}
        <span {...{ [POINTER_REPORT_ATTR]: "true" }} ref={pointerRef}>
          the pointer is not over the plot
        </span>
        .
      </p>
    </div>
  );
};

export function RadarChartPlayground() {
  const playground = usePlayground(RADAR_CONFIG);
  const state = playground.state;
  const wash = fillOf(state);
  const row = rowLeverOf(state);
  const loaded = loadingOf(state);

  return (
    <Playground
      playground={playground}
      code={radarCode}
      preview={Stage}
      filename={RADAR_FILENAME}
      hint={
        <span
          className="flex flex-col gap-1.5"
          {...{ [PANEL_HINT_ATTR]: "true" }}
        >
          <span>{HINT_LEAD}</span>
          <span>{HINT_GRID}</span>
          {row === "two" ? <span>{HINT_TWO}</span> : <span>{HINT_AXES}</span>}
          <span>{HINT_POLY}</span>
          {wash === "off" && <span>{HINT_NOFILL}</span>}
          {wash === "gradient" && <span>{HINT_GRADIENT}</span>}
          {markersOf(state) && <span>{HINT_MARKERS}</span>}
          {row === "hole" && <span>{HINT_GAP}</span>}
          {row === "lone" && <span>{HINT_LONE}</span>}
          {row === "over" && <span>{HINT_OVER}</span>}
          {row === "extra" && <span>{HINT_EXTRA}</span>}
          {loaded && <span>{HINT_LOADING}</span>}
          {compactOf(state) && <span>{HINT_ACCESSORS}</span>}
          {rendererOf(state) === "canvas" && <span>{HINT_CANVAS}</span>}
          <span>
            <C>Chart.Legend</C> lists the three polygons rather than the eight axes, and a
            chip&apos;s swatch is chosen by whether that polygon has a wash at all.
          </span>
          <span>
            The weakest launch answer in the set is {weakestLaunchAxis(
              rowsOf(state),
            )}&apos;s; the widest gap between what shipped and what was promised is{" "}
            {widestGapAxis(rowsOf(state))}&apos;s.
          </span>
        </span>
      }
    />
  );
}

export default RadarChartPlayground;
