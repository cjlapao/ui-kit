import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import type { TooltipMode } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CENTER_REPORT_ATTR,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  HOVER_REPORT_ATTR,
  HINT_DONUT,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_LOADING,
  HINT_NIGHT,
  HINT_PERCENT,
  HINT_PIE,
  HINT_VALUES,
  LABELS_REPORT_ATTR,
  LEGEND_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PIE_NAME,
  PIE_TIERS,
  SERIES_REPORT_ATTR,
  SLICE_REPORT_ATTR,
  STAGE_ATTR,
  pieTotal,
} from "./pieChartFixture";
import {
  PIE_CHART_CONFIG,
  animationOf,
  badgesShownOf,
  centerOf,
  cornerOf,
  cutoutOf,
  gapOf,
  heightOf,
  hoverDimOf,
  legendOf,
  loaderTypeOf,
  loadingOf,
  minPercentOf,
  nightOf,
  nightTicksOf,
  outsideOf,
  percentOf,
  peakOf,
  pillsShownOf,
  replayKeyOf,
  rendererOf,
  ringOf,
  sweepOf,
  subtitleOf,
  tooltipModeOf,
  tooltipShownOf,
  valuesOf,
  pieChartCode,
} from "./pieChartPlayground";

/**
 * The Pie & Donut stage.
 *
 * It hands the chart the props the Code view prints and then refuses to describe
 * them from memory. Every readout under the chart is scraped off the elements the kit
 * drew: the plot element's tag and accessible name, how many slice paths sit inside
 * the group carrying `data-chart-series`, what the in-slice pills say, what the centre
 * overlay says, what each legend button reports about itself.
 *
 * The pointer readout is scraped the same way, and it has to be. `<Chart.Hover>` is
 * the child that arms the pointer layer, but the root only reads that child's props:
 * its own child classification keeps it out of every layer it renders, so the
 * component never mounts and the `onHover` it declares never runs. What the pointer is
 * doing is only ever visible in what the kit paints — the card it puts up and the one
 * wedge it lifts out of the ring — so that is what the stage reads.
 */

/** Where the kit puts its own text, as attributes on the `<text>` it draws. */
const PERCENT_TEXT_SELECTOR = "g[data-chart-series] text[fill='#fff'][font-weight='600']";
const OUTSIDE_TEXT_SELECTOR = "g[data-chart-series] text[font-size='11']:not([fill='#fff'])";
const SPOKE_SELECTOR = "g[data-chart-series] line:not([opacity])";
const TICK_SELECTOR = "g[data-chart-series] line[opacity='0.45']";
const LABEL_TEXT_SELECTOR = "g[data-chart-series] text";
const CENTRE_SELECTOR = "div[style*='translate(-50%, -50%)']";

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;

  const [tick, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const rowsRef = useRef<HTMLSpanElement | null>(null);
  const slicesRef = useRef<HTMLSpanElement | null>(null);
  const labelsRef = useRef<HTMLSpanElement | null>(null);
  const centreRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const hoverRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides and shows the pie on its own, and the centre rewrites itself
  // when the pointer moves; this stage has no reason to know either, so it watches.
  // The readouts are recomputed whenever the chart's subtree changes, which is the
  // only way they can report something they did not invent.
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
    const slices = root.querySelectorAll("g[data-chart-series] > g > path");
    const percentTexts = Array.from(root.querySelectorAll(PERCENT_TEXT_SELECTOR)).map(
      (node) => node.textContent?.trim() ?? "",
    );
    const outsideTexts = Array.from(root.querySelectorAll(OUTSIDE_TEXT_SELECTOR)).map(
      (node) => node.textContent?.trim() ?? "",
    );
    const spokes = root.querySelectorAll(SPOKE_SELECTOR).length;
    const ticks = root.querySelectorAll(TICK_SELECTOR).length;
    const labelTexts = root.querySelectorAll(LABEL_TEXT_SELECTOR).length;
    const legend = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"),
    );
    const centre = root.querySelector(CENTRE_SELECTOR);
    const card = root.querySelector("[data-chart-feature='tooltip']");
    const skeleton = root.querySelector("[data-chart-loading='skeleton']");
    const lifted = Array.from(slices).filter(
      (node) => (node.getAttribute("transform") ?? "") !== "",
    ).length;
    const hub = groups[0]?.querySelector("g")?.getAttribute("transform") ?? "";

    if (rowsRef.current) {
      const smallest = PIE_TIERS.reduce(
        (least, tier) => (tier.value < least.value ? tier : least),
        PIE_TIERS[0],
      );
      rowsRef.current.textContent = `${PIE_TIERS.length} tiers, ${
        PIE_TIERS[0].name
      } to ${PIE_TIERS[PIE_TIERS.length - 1].name}: the values add to ${pieTotal()}, the smallest at ${(
        (smallest.value / pieTotal()) *
        100
      ).toFixed(1)}%`;
    }

    if (slicesRef.current) {
      slicesRef.current.textContent = plot
        ? `the kit drew a <${plot.tagName.toLowerCase()}> named “${
            plot.getAttribute("aria-label") ?? "nothing"
          }”, ${groups.length} group${
            groups.length === 1 ? "" : "s"
          } carrying data-chart-series with ${
            slices.length
          } slice path${slices.length === 1 ? "" : "s"} in ${
            hub === "" ? "no hub" : hub
          }, ${labelTexts} label text${labelTexts === 1 ? "" : "s"}, ${ticks} radial tick${
            ticks === 1 ? "" : "s"
          }, a tooltip card ${card ? "present" : "absent"}`
        : skeleton
          ? "no plot in the DOM — the loading skeleton replaced it, and the skeleton is aria-hidden"
          : "no plot element in the DOM";
    }

    if (labelsRef.current) {
      const parts: string[] = [];
      parts.push(
        percentTexts.length > 0
          ? `the in-slice pills read ${percentTexts.join(" · ")}`
          : percentOf(state)
            ? "the pills are asked for and nothing clears the floor"
            : "no in-slice pills — the control is off",
      );
      parts.push(
        outsideTexts.length > 0
          ? `${outsideTexts.length} outside label${
              outsideTexts.length === 1 ? "" : "s"
            } on ${spokes} spoke${spokes === 1 ? "" : "s"}`
          : "no outside labels",
      );
      const peak = peakOf(state);
      parts.push(peak ? `the peak word ${peak}` : "no peak word");
      labelsRef.current.textContent = parts.join(", ");
    }

    if (centreRef.current) {
      const lines = centre
        ? Array.from(centre.querySelectorAll("div"))
            .map((node) => node.textContent?.trim() ?? "")
            .filter((line) => line !== "")
        : [];
      centreRef.current.textContent =
        centre !== null && lines.length > 0
          ? `the centre says ${lines.join(" · ")}`
          : cutoutOf(state) === 0
            ? "no centre readout in the DOM — a full pie has no hole for one"
            : centerOf(state)
              ? "no centre readout in the DOM"
              : "the centre control is off";
    }

    if (legendRef.current) {
      legendRef.current.textContent =
        legend.length === 0
          ? "no legend entries"
          : `${legend.length} button${legend.length === 1 ? "" : "s"}: ` +
            legend
              .map(
                (button) =>
                  `“${button.textContent?.trim() ?? "unnamed"}” ${
                    button.getAttribute("aria-pressed") === "true" ? "shown" : "hidden"
                  }`,
              )
              .join(", ");
    }

    if (hoverRef.current) {
      const name = card?.children[0]?.textContent?.trim() ?? "";
      const wedges = `${lifted} wedge${lifted === 1 ? "" : "s"}`;
      hoverRef.current.textContent =
        card !== null && name !== ""
          ? `the card is up naming ${name}; ${wedges} lifted out of the ring`
          : lifted > 0
            ? `no card asked for; ${wedges} lifted out of the ring`
            : "the pointer is not over the ring — no card is up and nothing is lifted out of it";
    }
  }, [state, tick]);

  const animation = animationOf(state);
  const cutout = cutoutOf(state);
  const night = nightOf(state);
  const peak = peakOf(state);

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
          ariaLabel="Playground chart"
        >
          <Chart.Title title={CHART_TITLE} subtitle={subtitleOf(state)} />
          <Chart.Pie
            data={[...PIE_TIERS]}
            name={PIE_NAME}
            innerRadius={cutout}
            outerRadius={ringOf(state)}
            padAngle={gapOf(state)}
            cornerRadius={cornerOf(state)}
            {...arcProps(sweepOf(state))}
            showPercentLabels={percentOf(state) || undefined}
            {...(percentOf(state) ? { minPercentLabel: minPercentOf(state) } : {})}
            nightingale={night || undefined}
            {...(nightTicksOf(state) ? { nightingaleTicks: true } : {})}
            {...(peak === null ? {} : { peakLabel: peak })}
            showLabels={outsideOf(state) || undefined}
          />
          <Chart.Legend position={legendOf(state)} />
          {tooltipShownOf(state) && (
            <Chart.Tooltip mode={tooltipModeOf(state) as TooltipMode} />
          )}
          {badgesShownOf(state) && <Chart.AxisBadges />}
          {pillsShownOf(state) && <Chart.DataLabels position="all" />}
          {centerOf(state) && cutout > 0 && (
            <Chart.PieCenter title={CENTER_TITLE} subtitle={CENTER_SUBTITLE} />
          )}
          <Chart.Hover />
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [SERIES_REPORT_ATTR]: "true" }} ref={rowsRef}>
          the rows the ring is drawn from
        </span>
        .{" "}
        <span {...{ [SLICE_REPORT_ATTR]: "true" }} ref={slicesRef}>
          what the kit drew
        </span>
        .{" "}
        <span {...{ [LABELS_REPORT_ATTR]: "true" }} ref={labelsRef}>
          what the labels say
        </span>
        .{" "}
        <span {...{ [CENTER_REPORT_ATTR]: "true" }} ref={centreRef}>
          what the centre says
        </span>
        .{" "}
        <span {...{ [LEGEND_REPORT_ATTR]: "true" }} ref={legendRef}>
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

/**
 * The swept arc, written the way a caller would write it: radians, as expressions of
 * π rather than the decimal one of them reaches.
 */
const arcProps = (sweep: string): { startAngle?: number; sweepAngle?: number } => {
  if (sweep === "270") return { startAngle: Math.PI / 4, sweepAngle: Math.PI * 1.5 };
  if (sweep === "180") return { startAngle: (Math.PI * 3) / 2, sweepAngle: Math.PI };
  return {};
};

export function PieChartPlayground() {
  const playground = usePlayground(PIE_CHART_CONFIG);
  const state = playground.state;
  const cutout = cutoutOf(state);
  const night = nightOf(state);
  const values = valuesOf(state);
  return (
    <Playground
      playground={playground}
      code={pieChartCode}
      preview={Stage}
      filename="StorageByTier.tsx"
      hint={
        <span
          className="flex flex-col gap-1.5"
          {...{ [PANEL_HINT_ATTR]: "true" }}
        >
          <span>{HINT_LEAD}</span>
          <span>{cutout === 0 ? HINT_PIE : HINT_DONUT}</span>
          {night && <span>{HINT_NIGHT}</span>}
          {percentOf(state) && <span>{HINT_PERCENT}</span>}
          {(values === "y-axis" || values === "both") && <span>{HINT_VALUES}</span>}
          {loadingOf(state) && <span>{HINT_LOADING}</span>}
          <span>
            <C>Chart.Legend</C> lists the slices rather than the series. {HINT_LEGEND}
          </span>
        </span>
      }
    />
  );
}

export default PieChartPlayground;
