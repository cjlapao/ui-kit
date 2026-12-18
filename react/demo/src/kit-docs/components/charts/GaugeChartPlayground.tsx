import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  ARC_REPORT_ATTR,
  bandOf,
  CENTER_REPORT_ATTR,
  centerReadout,
  CHART_TITLE,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CARD_SELECTOR,
  centreOf,
  FALLBACK_HEX,
  fillsOf,
  arcLayerOf,
  arcPaths,
  segmentPathsOf,
  trackPathOf,
  HINT_ARC,
  HINT_BROKEN_ZONES,
  HINT_CANVAS,
  HINT_CENTER,
  HINT_CENTER_HOVER,
  HINT_COLOUR,
  HINT_DIM,
  HINT_FLOOR,
  HINT_FLAT,
  HINT_FULL,
  HINT_GAP,
  HINT_GAP_POINTER,
  HINT_HIDDEN,
  HINT_HOLE,
  HINT_LEAD,
  HINT_LOADING,
  HINT_MOTION,
  HINT_NAN,
  HINT_NO_TARGET,
  HINT_NO_TICKS,
  HINT_OVERLAP,
  HINT_POINTER,
  HINT_SPAN,
  HINT_TARGET,
  HINT_TICKS,
  HINT_TRACK,
  HINT_ZONES,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  POINTER_REPORT_ATTR,
  radiiOf,
  SKELETON_SELECTOR,
  seriesGroupOf,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  swatchOf,
  TARGET_REPORT_ATTR,
  targetDotOf,
  targetTextOf,
  tickAngleOf,
  tickLinesOf,
  tickRadii,
  TICKS_REPORT_ATTR,
  tickShape,
  ZONES_REPORT_ATTR,
} from "./gaugeFixture";
import {
  animationOf,
  arcSpanValueOf,
  colorOf,
  gaugeCode,
  GAUGE_CONFIG,
  GAUGE_FILENAME,
  heightOf,
  holeOf,
  hoverDimOf,
  hoverOnOf,
  legendOnOf,
  loaderTypeOf,
  loadingOf,
  nameOf,
  popupOnOf,
  readingOf,
  rendererOf,
  replayKeyOf,
  startAngleValueOf,
  subtitleOf,
  targetLabelOf,
  targetOnOf,
  targetValueOf,
  tickSettingsOf,
  writtenOf,
  zoneSetIdOf,
  zonesOf,
} from "./gaugePlayground";

/**
 * The Gauge stage.
 *
 * It hands the chart the props the Code view prints and then refuses to describe them from
 * memory. Every sentence under the chart is scraped off the elements the kit painted: the
 * segments' own `d` attributes, the middle the group was moved to, the tick lines' endpoints,
 * the dot's centre, what the legend chip reports about itself, and whether a pointer ever came
 * calling.
 *
 * A dial is a handful of `<path>` elements, a set of `<line>`s and one `<circle>`, so the only
 * things telling one segment from the next are their fills and the angles their arcs sweep
 * between, and the only evidence of a rail is where a line's two ends sit from the middle. Both
 * are read by the scrapers the preview test uses too, rather than by a guess about what a gauge
 * looks like.
 */

/** Turn the kit's own angle space into something a reader can picture. */
const degrees = (angle: number): string =>
  String(Math.round(((angle * 180) / Math.PI + 3600) % 360));

/** Whether the group was left standing while the rest stepped back. */
const steppedBack = (group: Element | null): boolean =>
  /opacity:\s*(0\.\d+|0)\s*(?:;|$)/.test(group?.getAttribute("style") ?? "");

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;

  const [tick, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const plotRef = useRef<HTMLSpanElement | null>(null);
  const arcRef = useRef<HTMLSpanElement | null>(null);
  const zonesRef = useRef<HTMLSpanElement | null>(null);
  const ticksRef = useRef<HTMLSpanElement | null>(null);
  const targetRef = useRef<HTMLSpanElement | null>(null);
  const centerRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides and shows the dial on its own, and the pointer raises the card and turns
  // the middle's three lines over as it moves; this stage has no reason to know either, so it
  // watches. The readouts are recomputed whenever the chart's subtree changes, which is the only
  // way they can report something they did not invent.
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
    // `tick` is what a mutation in the chart's own subtree bumped; depending on it is the whole
    // trick.

    const group = seriesGroupOf(root);
    const layer = arcLayerOf(root);
    const paths = arcPaths(layer);
    const segments = segmentPathsOf(layer);
    const track = trackPathOf(layer);
    const middle = centreOf(layer);
    const cx = middle?.cx ?? 0;
    const cy = middle?.cy ?? 0;
    const lines = tickLinesOf(root);
    const dot = targetDotOf(root);
    const label = targetTextOf(root);
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const card = root.querySelector(CARD_SELECTOR);
    const readout = centerReadout(root);
    const chips = Array.from(root.querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));
    const askedTarget = targetOnOf(state);
    const colour = colorOf(state);

    if (plotRef.current) {
      const plot = root.querySelector("svg[role='img'], canvas[role='img']");
      plotRef.current.textContent = plot
        ? `the kit drew a <${plot.tagName.toLowerCase()}>${
            plot.getAttribute("aria-label")
              ? ` named “${plot.getAttribute("aria-label")}”`
              : " with no accessible name of its own, because the title above it is the name"
          }, holding ${writtenOf(state)}`
        : skeleton
          ? `no plot in the DOM — the loading skeleton replaced it, and the reading it stands for is ${writtenOf(
              state,
            )}`
          : "no plot element in the DOM";
    }

    if (arcRef.current) {
      const fills = fillsOf(segments);
      // The stand-in is a path too, and it is painted first — so the caption names the first and
      // last of what the zones produced, not of everything standing in the group.
      const first = segments[0] ?? paths[0] ?? null;
      const last = segments[segments.length - 1] ?? paths[paths.length - 1] ?? null;
      const firstRadii = radiiOf(first);
      // The arcs are cut around their own origin — the group's `translate` is what puts them at
      // the middle of the box — so their angles are measured about nought, nought.
      const band = bandOf(segments, 0, 0);
      const grey = fills.filter((fill) => fill === FALLBACK_HEX).length;
      const trackFill = track?.getAttribute("fill") ?? "";
      arcRef.current.textContent = skeleton
        ? "the loading skeleton stands in for the whole dial, band, colours, rail and dot alike"
        : renderer === "canvas"
          ? "the canvas painter keeps no band, segments, rail or dot in the document — the series registers a draw function and returns nothing to the tree"
          : segments.length === 0
            ? "no band in the tree, and no complaint either"
            : `${segments.length} coloured segments in a group the kit moved to ${Math.round(
                cx,
              )}, ${Math.round(cy)}: the first painted ${
                first?.getAttribute("fill") ?? "nothing"
              } and the last ${last?.getAttribute("fill") ?? "nothing"}, ${
                grey > 0 ? `${grey} of them the kit's own grey` : "none of them grey"
              }, each cut between a rim of ${
                firstRadii ? Math.round(firstRadii.outer) : "?"
              } px and a hole of ${
                firstRadii ? Math.round(firstRadii.inner) : "?"
              } px, round a band starting at ${
                band ? `${degrees(band.start)}°` : "?"
              } and covering ${
                band ? `${Math.round((band.sweep * 180) / Math.PI)}°` : "?"
              } of the dial${
                track !== null && trackFill !== ""
                  ? `, all of it laid over a stand-in filled ${trackFill}`
                  : ", with no stand-in in the document at all"
              }`;
    }

    if (zonesRef.current) {
      const fills = fillsOf(segments);
      const distinct = Array.from(new Set(fills));
      const grey = fills.filter((fill) => fill === FALLBACK_HEX).length;
      const askedZones = zonesOf(state);
      zonesRef.current.textContent = skeleton
        ? "the skeleton took the colours with it"
        : renderer === "canvas"
          ? "nothing painted to compare the bands against, the canvas having no paths in the tree"
          : fills.length === 0
            ? "no coloured segments to describe"
            : `${askedZones.length} band${
                askedZones.length === 1 ? "" : "s"
              } asked for, ${distinct.length} distinct fill${
                distinct.length === 1 ? "" : "s"
              } painted out of ${fills.length} segments, ${grey} of them the grey the engine keeps for stretches nobody covered, while the series colour says ${
                colour ?? "nothing at all"
              }`;
    }

    if (ticksRef.current) {
      const majors = lines.filter(
        (line) => (line.getAttribute("stroke-width") ?? "") === "1.5",
      ).length;
      const spans = lines
        .map((line) => tickRadii(line, cx, cy))
        .filter((span): span is { near: number; far: number } => span !== null);
      const nearest = spans.length > 0 ? Math.min(...spans.map((span) => span.near)) : 0;
      const furthest = spans.length > 0 ? Math.max(...spans.map((span) => span.far)) : 0;
      const firstRadii = radiiOf(paths[0] ?? null);
      const rail = tickSettingsOf(state);
      // The count is what the caller asked for; the spacing and the length are what the marks
      // standing here were painted with, which is the kit's own answer where the caller gave none.
      const shape = tickShape(rail);
      ticksRef.current.textContent = skeleton
        ? "the skeleton took the rail with it"
        : renderer === "canvas"
          ? "no marks in the document to count"
          : lines.length === 0
            ? `no marks at all, and the band was still cut to a rim of ${
                firstRadii ? Math.round(firstRadii.outer) : "?"
              } px, which is what a rail of the kit's own length would have left`
            : `${lines.length} marks standing ${Math.round(nearest)} to ${Math.round(
                furthest,
              )} px out from the middle, ${majors} of them stroked 1.5 px and the rest 1 px, from a rail asking for ${
                rail?.count ?? shape.count
              } intervals every ${shape.majorEvery} and ${shape.length} px long — which is what leaves the band a rim of ${
                firstRadii ? Math.round(firstRadii.outer) : "?"
              } px`;
    }

    if (targetRef.current) {
      if (!askedTarget) {
        targetRef.current.textContent = "no target was asked for, so there is no dot to place";
      } else if (!dot) {
        targetRef.current.textContent = `the target ${targetValueOf(
          state,
        )} was asked for and is not in the document: a span whose ends are the same number has no fraction to place it at, and the engine refuses it without saying so`;
      } else {
        const dx = Number(dot.getAttribute("cx") ?? 0) - cx;
        const dy = Number(dot.getAttribute("cy") ?? 0) - cy;
        const reach = Math.hypot(dx, dy);
        const angle = tickAngleOf(dot, cx, cy);
        targetRef.current.textContent = `a dot of radius ${
          dot.getAttribute("r") ?? "?"
        } painted ${dot.getAttribute("fill") ?? "nothing"} with a ${
          dot.getAttribute("stroke") ?? "no"
        } ring, standing ${Math.round(
          reach,
        )} px out from the middle at ${
          angle === null ? "?" : `${degrees(angle)}°`
        }, beside ${label ? `“${label.textContent?.trim() ?? ""}”` : "nothing"}`;
      }
    }

    if (centerRef.current) {
      centerRef.current.textContent = !readout.present
        ? "no readout in the tree, because the geometry handed the middle a hole of zero and the readout asks for one before deciding it has anywhere to stand"
        : `“${readout.title}” over “${readout.value}”${
            readout.subtitle === "" ? " with no line beneath it" : ` under “${readout.subtitle}”`
          }, a box ${readout.boxWidth || "of no width"} wide, ${
            readout.insideImage
              ? "inside the image the screen reader is told to trust"
              : "standing over the chart rather than inside the image"
          }`;
    }

    if (legendRef.current) {
      legendRef.current.textContent = !legendOnOf(state)
        ? "no legend was asked for"
        : chips.length === 0
          ? "no legend entries"
          : chips
              .map((button) => {
                const swatch = swatchOf(button);
                return `“${button.textContent?.trim() ?? "unnamed"}” ${
                  button.getAttribute("aria-pressed") === "true" ? "shown" : "hidden"
                }, its swatch ${swatch.shape === "nothing" ? "unpainted" : `a ${swatch.shape} in ${swatch.color || "nothing"}`}`;
              })
              .join(", ");
    }

    if (pointerRef.current) {
      const head = card?.querySelector("div")?.textContent?.trim() ?? "";
      const blocks = card ? card.querySelectorAll("div").length : 0;
      const dimmed = steppedBack(group) ? 1 : 0;
      const bits: string[] = [];
      bits.push(
        card
          ? `the card is up, ${blocks} block${
              blocks === 1 ? "" : "s"
            } deep, opening on ${head || "nothing"}`
          : popupOnOf(state) && hoverOnOf(state)
            ? "the pointer is not over the plot, so no card and no hovered readout"
            : popupOnOf(state)
              ? "a card was asked for but the pointer is never answered, because the element that switches the pointer on is missing from the chart"
              : "no card was asked for, and none is in the tree",
      );
      bits.push(
        dimmed > 0
          ? "the one series in the chart has been stepped back"
          : `the dimming the root was asked for — ${hoverDimOf(
              state,
            )} — reaches nothing, because this series never consults the context for it and there is no other series to step back`,
      );
      pointerRef.current.textContent = bits.join("; ");
    }
  }, [state, tick]);

  const animation = animationOf(state);
  const reading = readingOf(state);
  const zones = zonesOf(state);
  const ticks = tickSettingsOf(state);
  const hole = holeOf(state);
  const target = targetValueOf(state);
  const targetLabel = targetLabelOf(state);
  const colour = colorOf(state);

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
          <Chart.Gauge
            value={reading.value}
            min={reading.min}
            max={reading.max}
            name={nameOf(state)}
            zones={[...zones]}
            {...(ticks ? { ticks } : {})}
            arcSpan={arcSpanValueOf(state)}
            {...(startAngleValueOf(state) === undefined
              ? {}
              : { startAngle: startAngleValueOf(state) })}
            innerRadius={hole}
            {...(colour === undefined ? {} : { color: colour })}
            {...(target === undefined ? {} : { target })}
            {...(targetLabel === undefined ? {} : { targetLabel })}
          />
          <Chart.PieCenter title={CENTER_TITLE} subtitle={CENTER_SUBTITLE} />
          {legendOnOf(state) && <Chart.Legend />}
          {popupOnOf(state) && hoverOnOf(state) && <Chart.Tooltip />}
          {hoverOnOf(state) && <Chart.Hover />}
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [PLOT_REPORT_ATTR]: "true" }} ref={plotRef}>
          what the kit drew
        </span>
        .{" "}
        <span {...{ [ARC_REPORT_ATTR]: "true" }} ref={arcRef}>
          what the band is painted with
        </span>
        .{" "}
        <span {...{ [ZONES_REPORT_ATTR]: "true" }} ref={zonesRef}>
          what the bands came to
        </span>
        .{" "}
        <span {...{ [TICKS_REPORT_ATTR]: "true" }} ref={ticksRef}>
          what stands outside the band
        </span>
        .{" "}
        <span {...{ [TARGET_REPORT_ATTR]: "true" }} ref={targetRef}>
          where the target landed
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

export function GaugeChartPlayground() {
  const playground = usePlayground(GAUGE_CONFIG);
  const state = playground.state;
  const reading = readingOf(state);
  const zoneSet = zoneSetIdOf(state);
  const renderer = rendererOf(state);
  const loaded = loadingOf(state);
  const ticks = tickSettingsOf(state);
  const askedTarget = targetOnOf(state);

  return (
    <Playground
      playground={playground}
      code={gaugeCode}
      preview={Stage}
      filename={GAUGE_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          <span>{HINT_LEAD}</span>
          <span>{HINT_ARC}</span>
          <span>{HINT_TRACK}</span>
          <span>{HINT_ZONES}</span>
          {(zoneSet === "gap" || zoneSet === "single") && <span>{HINT_GAP}</span>}
          {zoneSet === "broken" && <span>{HINT_BROKEN_ZONES}</span>}
          {zoneSet === "overlap" && <span>{HINT_OVERLAP}</span>}
          <span>{HINT_COLOUR}</span>
          <span>{ticks ? HINT_TICKS : HINT_NO_TICKS}</span>
          {askedTarget ? HINT_TARGET : HINT_NO_TARGET}
          <span>{HINT_HOLE}</span>
          <span>{HINT_SPAN}</span>
          <span>{HINT_CENTER}</span>
          {popupOnOf(state) && hoverOnOf(state) && <span>{HINT_CENTER_HOVER}</span>}
          {legendOnOf(state) && <span>{HINT_HIDDEN}</span>}
          {reading.value < reading.min && <span>{HINT_FLOOR}</span>}
          {!Number.isFinite(reading.value) && <span>{HINT_NAN}</span>}
          {reading.min === reading.max && <span>{HINT_FLAT}</span>}
          {reading.value >= reading.max && <span>{HINT_FULL}</span>}
          {loaded && <span>{HINT_LOADING}</span>}
          {popupOnOf(state) && hoverOnOf(state) && <span>{HINT_POINTER}</span>}
          {popupOnOf(state) && hoverOnOf(state) && <span>{HINT_GAP_POINTER}</span>}
          <span>{HINT_MOTION}</span>
          <span>{HINT_DIM}</span>
          {renderer === "canvas" && <span>{HINT_CANVAS}</span>}
          <span>
            <C>Chart.Legend</C> lists the dial once rather than once per colour band, and its
            chip carries the line-and-dot swatch a line chart&apos;s chip carries, because the
            shape is chosen by chart kind and a gauge is not treated as a pie.
          </span>
          <span>
            The dial is holding {writtenOf(state)}, on a sweep the engine settles itself, and the
            middle quotes{" "}
            {reading.max > reading.min ? reading.max : 0} because it was never given a figure of its
            own to quote — the total a dial registers is the ceiling of its span, or nothing at all
            when the span has no size.
          </span>
        </span>
      }
    />
  );
}

export default GaugeChartPlayground;
