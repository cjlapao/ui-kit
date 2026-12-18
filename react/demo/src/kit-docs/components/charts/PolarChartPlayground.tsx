import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CENTER_REPORT_ATTR,
  CARD_SELECTOR,
  centerReadout,
  CHART_TITLE,
  CENTER_TITLE,
  CENTER_SUBTITLE,
  GRID_REPORT_ATTR,
  gridShapes,
  HOVER_RECT_SELECTOR,
  HINT_BLANK,
  HINT_CANVAS,
  HINT_CENTER,
  HINT_CENTER_HOVER,
  HINT_EXTRA,
  HINT_GROUP,
  HINT_GRID,
  HINT_LEAD,
  HINT_ZERO,
  HINT_LOADING,
  HINT_LONE,
  HINT_NEGATIVE,
  HINT_POINTER,
  HINT_SORT,
  HINT_STACK,
  HINT_TICKS,
  HINT_TWO,
  LABELS_REPORT_ATTR,
  LEGEND_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  POINTER_REPORT_ATTR,
  SEGMENTS_REPORT_ATTR,
  SKELETON_SELECTOR,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  SERIES_GROUP_SELECTOR,
  SHORT_SECTOR,
  autonomousRuns,
  autonomousShare,
  heaviestSector,
  lightestSector,
  sectorCount,
  wedgeShapes,
  centreOf,
  extentOf,
} from "./polarFixture";
import {
  borderWidthOf,
  centerOf,
  centerSubtitleOf,
  centerValueOf,
  colorModeOf,
  compactOf,
  dataOthersOf,
  dataOf,
  domainMaxOf,
  gridColorOf,
  gridOpacityOf,
  gridShapeOf,
  gridStyleOf,
  gridWidthOf,
  heightOf,
  holeOf,
  hoverBrightnessOf,
  hoverDimOf,
  hoverOffsetOf,
  legendOf,
  loaderTypeOf,
  loadingOf,
  modeOf,
  animationOf,
  polarCode,
  popupOf,
  rendererOf,
  replayKeyOf,
  ringsOf,
  rowLeverOf,
  rowsOf,
  segmentGapOf,
  segmentRadiusOf,
  showLabelsOf,
  sortOf,
  subtitleOf,
  tickFormatOf,
  tickLabelsOf,
  voiceRingOf,
  POLAR_CONFIG,
  POLAR_FILENAME,
  POLAR_SERIES_SCENARIO,
} from "./polarPlayground";

/**
 * The Polar stage.
 *
 * It hands the chart the props the Code view prints and then refuses to describe them from
 * memory. Every readout under the chart is scraped off the elements the kit drew: the grid
 * layer's ring paths and spokes, the two sets of labels by the size they are written at,
 * each ring's wedges by their fill and their outline, the centre readout by the box it is
 * allowed to fill, what the legend chips report about themselves, and whether a pointer
 * ever came calling.
 *
 * A rose chart is a pile of `<path>` elements and nothing else, so the only things telling
 * two wedges apart are their fill and the reach of their `d`, and the only thing telling a
 * circular ring from a straight-sided one is whether its path contains an arc at all. Both
 * are read by one scraper shared with the preview test rather than by a guess about what a
 * rose chart looks like.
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
  const gridRef = useRef<HTMLSpanElement | null>(null);
  const wedgesRef = useRef<HTMLSpanElement | null>(null);
  const labelsRef = useRef<HTMLSpanElement | null>(null);
  const centerRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides and shows a ring on its own, and the pointer raises the card, the
  // pop and the dimming as it moves; this stage has no reason to know either, so it
  // watches. The readouts are recomputed whenever the chart's subtree changes, which is
  // the only way they can report something they did not invent.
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
    // One scrape each, shared with the preview test: the rings, the spokes and both sets
    // of labels live in one layer, and a wedge is a path with nothing on it but a fill.
    const grid = gridShapes(root);
    const middle = centreOf(grid.spokes);
    const cx = middle?.cx ?? 0;
    const cy = middle?.cy ?? 0;
    const shapes = groups.map((group) => wedgeShapes(group, cx, cy));
    const outer = grid.rings[grid.rings.length - 1];
    const outerReach = outer ? extentOf(outer, cx, cy) : null;
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const card = root.querySelector(CARD_SELECTOR);
    const hoverRect = root.querySelector(HOVER_RECT_SELECTOR);
    const readout = centerReadout(root);
    const legend = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
    );

    const named = (group: Element, index: number): string =>
      group.getAttribute("data-chart-series") ||
      POLAR_SERIES_SCENARIO[index]?.name ||
      "unnamed";

    if (gridRef.current) {
      const parts: string[] = [];
      parts.push(
        grid.rings.length === 0
          ? "no rings in the tree"
          : `${grid.rings.length} ring${
              grid.rings.length === 1 ? "" : "s"
            }, the outermost reaching ${
              outerReach === null ? "nowhere" : Math.round(outerReach)
            } px from the middle and drawn ${grid.circular ? "as an arc" : "with straight sides"}`,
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
          : `${grid.spokes.length} spokes starting ${Math.round(
              Math.min(
                ...grid.spokes.map((spoke) =>
                  Math.hypot(
                    Number(spoke.getAttribute("x1") ?? 0) - cx,
                    Number(spoke.getAttribute("y1") ?? 0) - cy,
                  ),
                ),
              ),
            )} px out from the middle, at opacity ${
              grid.spokes[0]?.getAttribute("opacity") ?? "?"
            }`,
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

    if (wedgesRef.current) {
      wedgesRef.current.textContent = skeleton
        ? "the loading skeleton stands in for the whole chart, rings, wedges and names alike, and it is hidden from the screen reader"
        : groups.length === 0
          ? renderer === "canvas"
            ? "the canvas painter keeps no wedge in the document to count"
            : `no wedge group in the tree, and no complaint either — ${
                rowLeverOf(state) === "lone"
                  ? "one sector is not a chart and the root stops before any of it"
                  : rowLeverOf(state) === "zero"
                    ? "the rows are there but nothing registered as a rose ring"
                    : "nothing registered as a rose ring"
              }`
          : `${groups.length} rings of wedges: ${shapes
              .map((shape, index) => {
                const reaches = shape.reaches.filter(
                  (reach): reach is number => reach !== null,
                );
                const furthest =
                  reaches.length > 0 ? Math.round(Math.max(...reaches)) : 0;
                return `“${named(groups[index], index)}” ${shape.paths.length} wedge${
                  shape.paths.length === 1 ? "" : "s"
                }${shape.undrawn > 0 ? `, ${shape.undrawn} of them an empty path` : ""}${
                  shape.rounded > 0 ? `, ${shape.rounded} with rounded corners` : ""
                } in ${shape.fills[0] ?? "nothing"} reaching ${furthest} px${
                  outerReach === null
                    ? ""
                    : furthest > outerReach + 1
                      ? " past the outer ring"
                      : " inside the outer ring"
                }`;
              })
              .join("; ")}`;
    }

    if (labelsRef.current) {
      const asked = showLabelsOf(state);
      labelsRef.current.textContent =
        grid.sectorNames.length === 0
          ? skeleton
            ? "the skeleton took the names with it"
            : `${asked ? "no names round the rim, though they were asked for" : "no names round the rim, and the first ring asked for none"} — every spoke is still drawn`
          : `${grid.sectorNames.length} names round the rim, beginning with “${
              grid.sectorNames[0]
            }” and ending with “${grid.sectorNames[grid.sectorNames.length - 1]}”, ${
              asked ? "which the first ring asked for" : "left in by the kit's own default"
            }`;
    }

    if (centerRef.current) {
      centerRef.current.textContent = !readout.present
        ? centerOf(state)
          ? "no readout in the tree, because the chart never got as far as a polar space to put one in"
          : "no readout was asked for"
        : `“${readout.title}” over “${readout.value}”${
            readout.subtitle === "" ? " with no footnote" : ` under “${readout.subtitle}”`
          }, a box ${readout.boxWidth || "of no width"} wide, ${
            readout.insideImage
              ? "inside the image the screen reader is told to trust"
              : "standing over the chart rather than inside the image"
          }`;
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
                  ? `a patch of fill ${rect.getAttribute("fill") ?? "nothing"}`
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
      // The card's own first `div` is its heading; every `div` under it is one figure per
      // ring that answered, which is what the count below reports.
      const rows2 = Math.max(0, (card ? card.querySelectorAll("div").length : 0) - 1);
      const lit = shapes
        .flatMap((shape) => shape.filters)
        .filter((filter): filter is string => typeof filter === "string" && filter !== "");
      const dimmed = groups.filter(steppedBack).length;
      // A wedge's length is its own figure, so comparing one wedge against the others in
      // its ring says nothing about the pointer; whether the hovered wedge slid outward is
      // measured by the preview test against the very same path before and after.
      const standing = groups
        .map((group, index) => (steppedBack(group) ? null : `\u201c${named(group, index)}\u201d`))
        .filter((name): name is string => name !== null);
      const bits: string[] = [];
      bits.push(
        card
          ? `the card is up naming ${head || "nothing"} with ${rows2} figure${
              rows2 === 1 ? "" : "s"
            }`
          : popupOf(state)
            ? `the pointer is not over the plot, and the ${
                hoverRect ? "rect waiting for it is" : "rect that would catch the pointer is"
              } not touched`
            : "no card was asked for, and none is in the tree",
      );
      bits.push(
        lit.length > 0
          ? `${lit.length} wedge${lit.length === 1 ? "" : "s"} carrying ${lit[0]}`
          : "nothing is brightened",
      );
      bits.push(
        card
          ? `${dimmed} of ${groups.length} rings stepped back while it is up${
              standing.length > 0
                ? `, leaving ${standing.join(" and ")} at full opacity`
                : ""
            }`
          : `the dimming the root was asked for \u2014 ${hoverDimOf(
              state,
            )} \u2014 has nothing to act on without a pointer`,
      );
      pointerRef.current.textContent = bits.join("; ");
    }
  }, [state, tick]);

  // Reported rather than remembered: which painter turned up, what it is called, and
  // whether the wedge count the reports below are about is even a thing to count.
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
  const data = dataOf(state);
  // The two rings behind the first are handed their own row set: the same rows, except in the
  // one variant that renames a sector the first ring knows by another name.
  const others = dataOthersOf(state);
  const compact = compactOf(state);
  const tone = colorModeOf(state);
  const hole = holeOf(state);
  const voice = voiceRingOf(state);
  const mode = modeOf(state);
  const rings = ringsOf(state);
  const domainMax = domainMaxOf(state);
  const format = tickFormatOf(state);
  const which = centerValueOf(state);
  const rows = rowsOf(state);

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
          ariaLabel={STAGE_ARIA_LABEL}
        >
          <Chart.Title title={CHART_TITLE} subtitle={subtitleOf(state)} />
          {POLAR_SERIES_SCENARIO.map((series, index) => (
            <Chart.Polar
              key={series.name}
              data={[...(index === 0 ? data : others)]}
              name={series.name}
              {...(compact
                ? {
                    categoryField: SHORT_SECTOR,
                    valueYField: series.shortField,
                  }
                : { categoryField: "sector", valueYField: series.field })}
              color={tone === "" ? series.color : tone}
              {...(index === voice
                ? {
                    ...(mode === "group" ? {} : { mode }),
                    ...(hole === null ? {} : { innerRadius: hole }),
                    ...(segmentGapOf(state) === 3 ? {} : { segmentGap: segmentGapOf(state) }),
                    ...(segmentRadiusOf(state) === 0
                      ? {}
                      : { segmentRadius: segmentRadiusOf(state) }),
                  }
                : {})}
              {...(borderWidthOf(state) === 0 ? {} : { borderWidth: borderWidthOf(state) })}
              {...(showLabelsOf(state) ? {} : { showLabels: false })}
              {...(hoverBrightnessOf(state) === 1.1
                ? {}
                : { hoverBrightness: hoverBrightnessOf(state) })}
              {...(hoverOffsetOf(state) === 4 ? {} : { hoverOffset: hoverOffsetOf(state) })}
            />
          ))}
          <Chart.PolarAxis
            {...(gridShapeOf(state) === "circle"
              ? {}
              : { gridShape: gridShapeOf(state) as "polygon" })}
            {...(rings === 4 ? {} : { gridLines: rings })}
            {...(domainMax === null ? {} : { domainMax })}
            {...(tickLabelsOf(state) ? { showTickLabels: true } : {})}
            {...(gridStyleOf(state) === "solid"
              ? {}
              : { gridStyle: gridStyleOf(state) as "dashed" | "dotted" })}
            {...(gridWidthOf(state) === 1 ? {} : { gridWidth: gridWidthOf(state) })}
            {...(gridOpacityOf(state) === 1 ? {} : { gridOpacity: gridOpacityOf(state) })}
            {...(gridColorOf(state) === "" ? {} : { gridColor: gridColorOf(state) })}
            {...(sortOf(state) === "none" ? {} : { sort: sortOf(state) })}
            {...(format === ""
              ? {}
              : {
                  tickFormat:
                    format === "runs"
                      ? (tickValue: number) => `${tickValue} runs`
                      : (tickValue: number) => `${(tickValue / 1000).toFixed(1)}k`,
                })}
          />
          {centerOf(state) && (
            <Chart.PolarCenter
              title={CENTER_TITLE}
              {...(which === "share"
                ? { value: autonomousShare(rows) }
                : {
                    value: autonomousRuns(rows),
                    ...(which === "formatted"
                      ? { valueFormatter: (runs: number) => `${runs} runs` }
                      : {}),
                  })}
              {...(centerSubtitleOf(state) ? { subtitle: CENTER_SUBTITLE } : {})}
            />
          )}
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
        <span {...{ [GRID_REPORT_ATTR]: "true" }} ref={gridRef}>
          what the grid is painted with
        </span>
        .{" "}
        <span {...{ [SEGMENTS_REPORT_ATTR]: "true" }} ref={wedgesRef}>
          what the kit drew for each ring
        </span>
        .{" "}
        <span {...{ [LABELS_REPORT_ATTR]: "true" }} ref={labelsRef}>
          what is written round the rim
        </span>
        .{" "}
        <span {...{ [CENTER_REPORT_ATTR]: "true" }} ref={centerRef}>
          what the middle says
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

export function PolarChartPlayground() {
  const playground = usePlayground(POLAR_CONFIG);
  const state = playground.state;
  const row = rowLeverOf(state);
  const loaded = loadingOf(state);
  const rows = rowsOf(state);

  return (
    <Playground
      playground={playground}
      code={polarCode}
      preview={Stage}
      filename={POLAR_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          <span>{HINT_LEAD}</span>
          <span>{HINT_GRID}</span>
          <span>{modeOf(state) === "stack" ? HINT_STACK : HINT_GROUP}</span>
          {row === "two" && <span>{HINT_TWO}</span>}
          {row === "lone" && <span>{HINT_LONE}</span>}
          {row === "blank" && <span>{HINT_BLANK}</span>}
          {row === "negative" && <span>{HINT_NEGATIVE}</span>}
          {row === "extra" && <span>{HINT_EXTRA}</span>}
          {row === "zero" && <span>{HINT_ZERO}</span>}
          {tickLabelsOf(state) && <span>{HINT_TICKS}</span>}
          {sortOf(state) !== "none" && <span>{HINT_SORT}</span>}
          {centerOf(state) && <span>{HINT_CENTER}</span>}
          {centerOf(state) && popupOf(state) && <span>{HINT_CENTER_HOVER}</span>}
          {loaded && <span>{HINT_LOADING}</span>}
          {popupOf(state) && <span>{HINT_POINTER}</span>}
          {rendererOf(state) === "canvas" && <span>{HINT_CANVAS}</span>}
          <span>
            <C>Chart.Legend</C> lists the three rings rather than the sectors, and a
            rose chart&apos;s chip carries the same patch of colour a bar chart&apos;s
            does, because the swatch is chosen by chart kind.
          </span>
          <span>
            The set is {sectorCount(rows)} sectors wide: the busiest is{" "}
            {heaviestSector(rows)}&apos;s, the quietest is {lightestSector(rows)}&apos;s, and
            the middle of the chart quotes {autonomousShare(rows)} for the autonomous ring.
          </span>
        </span>
      }
    />
  );
}

export default PolarChartPlayground;
