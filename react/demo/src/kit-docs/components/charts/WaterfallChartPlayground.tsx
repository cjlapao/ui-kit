import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  WATERFALL_CONFIG,
  WATERFALL_FILENAME,
  waterfallCode,
  ariaLabelOf,
  animateOf,
  animTypeOf,
  axesOnOf,
  bridgeOptionsOf,
  cardOnOf,
  cardRowsOf,
  colourModeOf,
  connectorsOnOf,
  cornerOf,
  durationOf,
  easingOf,
  guestBarOnOf,
  guestOnOf,
  heightOf,
  hoverDimOf,
  hoverOnOf,
  labelFormatOf,
  labelsOnOf,
  layersOnOf,
  legendOnOf,
  loadingOf,
  loaderTypeOf,
  nameOf,
  orientationOf,
  paintedRowsOf,
  replayKeyOf,
  rendererOf,
  seriesAnimationOf,
  titleOnOf,
  totalRuleOf,
  valueFieldOf,
} from "./waterfallPlayground";
import {
  ACCESSOR_COLOUR,
  BAR_NAME,
  BAR_REPORT_ATTR,
  BRIDGE_REPORT_ATTR,
  CALLER_DOWN,
  CALLER_TOTAL,
  CALLER_UP,
  CARD_REPORT_ATTR,
  CHART_SUBTITLE,
  CHART_TITLE,
  CONNECTOR_DASH,
  CONNECTOR_REPORT_ATTR,
  EMPTY_TEXT,
  ENTRANCE_REPORT_ATTR,
  HINT_ACCESSOR_COLOUR,
  HINT_ARIA,
  HINT_AXES_OFF,
  HINT_CONNECTORS,
  HINT_DEFAULT,
  HINT_EMPTY,
  HINT_GUEST,
  HINT_HORIZONTAL,
  HINT_LEAD,
  HINT_LAYERS,
  HINT_LOADER,
  HINT_MOTION,
  HINT_NO_LABELS,
  HINT_NO_TOTALS,
  HINT_REDUCED,
  HINT_SECOND,
  HINT_STATIC_COLOUR,
  HINT_TOTALS,
  HINT_TRIO,
  HINT_UNNAMED,
  HINT_ZERO,
  LABEL_REPORT_ATTR,
  LEGEND_REPORT_ATTR,
  LOADER_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  SERIES_GROUP_SELECTOR,
  STAGE_ATTR,
  STATIC_COLOUR,
  barColourOf,
  barsOf,
  cardReading,
  chipsOf,
  connectorsOf,
  defaultLabelOf,
  fitOf,
  groupOpacityOf,
  kindsOf,
  labelsOf,
  layerRectsOf,
  pixelOfValue,
  runningLevelOf,
  stepsOf,
  type PaintedBar,
  type WfRow,
} from "./waterfallFixture";

/** The two layers the stage builds when the reader asks for them. */
const bridgeLayers = (row: unknown): { name: string; value: number }[] => {
  const step = row as WfRow;
  return [
    { name: "Core", value: step.core ?? 0 },
    { name: "Incremental", value: step.incr ?? 0 },
  ];
};

const figureOf = (
  mode: "kit" | "currency" | "signed",
): ((delta: number) => string) | undefined => {
  if (mode === "currency") {
    return (delta: number) => `${delta > 0 ? "+" : ""}$${delta}M`;
  }
  if (mode === "signed") {
    return (delta: number) =>
      `${delta > 0 ? "+" : delta < 0 ? "-" : ""}$${Math.abs(delta)}M`;
  }
  return undefined;
};

const stepOf = (value: number): string => {
  const rounded = Math.round(value * 100) / 100;
  return `${rounded > 0 ? "+" : ""}${rounded}`;
};

const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
const OVERLAY_SELECTOR = "[role='status']";

interface Frame {
  opacity: string;
  height: string;
  level: string;
}

const frameOf = (bars: readonly PaintedBar[], levels: (readonly (number | null)[])): Frame => {
  const first = bars[0];
  return {
    opacity: first?.opacity ?? "—",
    height: first ? String(Math.round(first.height * 100) / 100) : "—",
    level: String(levels[0] ?? "—"),
  };
};

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;
  const rows = paintedRowsOf(state);
  const options = bridgeOptionsOf(state);
  const steps = stepsOf(rows, options);
  const kinds = kindsOf(steps);
  const colour = colourModeOf(state);
  const horizontal = orientationOf(state) === "horizontal";
  const layers = layersOnOf(state);
  const loaded = loadingOf(state);
  const figure = figureOf(labelFormatOf(state));
  const dim = hoverDimOf(state);
  const height = heightOf(state);

  const chartRef = useRef<HTMLDivElement | null>(null);
  const [tick, setTick] = useState(0);

  const plotRef = useRef<HTMLSpanElement | null>(null);
  const bridgeRef = useRef<HTMLSpanElement | null>(null);
  const barRef = useRef<HTMLSpanElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const connectorRef = useRef<HTMLSpanElement | null>(null);
  const cardRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const entranceRef = useRef<HTMLSpanElement | null>(null);
  const loaderRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides a series on its own and the pointer raises the card, so the stage watches
  // its own subtree and recomputes every sentence from what it finds. That is the only way a
  // caption can report something it did not invent.
  useEffect(() => {
    const node = chartRef.current;
    if (!node || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => setTick((count) => count + 1));
    observer.observe(node, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [renderer, state]);

  const entrance = useRef<{ key: string; first: Frame | null; settled: Frame | null }>({
    key: "",
    first: null,
    settled: null,
  });

  useEffect(() => {
    const root = chartRef.current;
    if (!root) return;
    const key = replayKeyOf(state);
    if (entrance.current.key !== key) entrance.current = { key, first: null, settled: null };

    const groups = Array.from(root.querySelectorAll(SERIES_GROUP_SELECTOR));
    const group = groups[0] ?? null;
    const bars = barsOf(group);
    const layersPainted = layerRectsOf(group);
    const connectors = connectorsOf(group);
    const painted = labelsOf(group);
    const chips = chipsOf(root);
    const card = cardReading(root);
    const image = root.querySelector(PLOT_SELECTOR);
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const overlay = root.querySelector(OVERLAY_SELECTOR);
    const empty = (root.textContent ?? "").includes(EMPTY_TEXT);

    const settledBars = bars.length > 0 && bars.every((bar) => bar.opacity === "1");
    const fit = settledBars ? fitOf(bars, steps, horizontal) : null;
    const levels = steps.map((_, index) =>
      fit === null ? null : pixelOfValue(fit, runningLevelOf(steps, index)),
    );

    if (entrance.current.first === null && bars.length > 0) {
      entrance.current.first = frameOf(bars, levels);
    }
    if (entrance.current.settled === null && settledBars) {
      entrance.current.settled = frameOf(bars, levels);
    }

    // ── The box ──────────────────────────────────────────────────────────────
    if (plotRef.current) {
      const box = image
        ? `${image.tagName.toLowerCase()} box, ${Math.round(
            Number(image.getAttribute("width") ?? "0"),
          )}×${Math.round(Number(image.getAttribute("height") ?? "0"))} px, announced as “${
            image.getAttribute("aria-label") ?? ""
          }”`
        : "no plot at all";
      const said = empty ? ", and the root has settled on the words “No data”" : "";
      plotRef.current.textContent = `${box}${
        skeleton ? ", with a skeleton standing in the plot's place" : ""
      }${overlay ? ", and a loader laid over it" : ""}${said}`;
    }

    // ── The bridge, from the rows ────────────────────────────────────────────
    if (bridgeRef.current) {
      if (steps.length === 0) {
        bridgeRef.current.textContent = "no steps were handed the kit, so there is no running total";
      } else {
        const carried = steps
          .map(
            (step) =>
              `${step.category} ${step.total ? "anchors at zero" : "floats"} ${stepOf(
                step.lo,
              )}→${stepOf(step.hi)}`,
          )
          .join(", ");
        const follows = steps.every(
          (step, index) =>
            index === 0 || step.total || step.lo === (steps[index - 1]?.hi ?? 0),
        );
        const widest = steps.reduce(
          (best, step) =>
            Math.abs(step.hi - step.lo) > Math.abs(best.hi - best.lo) ? step : best,
          steps[0] as (typeof steps)[number],
        );
        bridgeRef.current.textContent = `${steps.length} steps in the order they were handed: ${carried}; each step's base is the previous step's far edge — ${
          follows ? "true" : "false"
        }; the widest span belongs to ${widest.category}, and the domain is built from those spans rather than from the step values, so it is the tallest bar in the box`;
      }
    }

    // ── What got painted ─────────────────────────────────────────────────────
    if (barRef.current) {
      const zero = bars.filter((bar) => bar.height <= 0.5).length;
      const rounds = bars.filter((bar) => (bar.rx ?? 0) > 0).length;
      const fills = Array.from(new Set(bars.map((bar) => bar.fill)));
      const routed = steps.map((_, index) =>
        barColourOf(kinds[index] ?? "up", colour, rows[index] ?? { name: "" }),
      );
      const disagreement = routed.filter(
        (want, index) => differs(bars[index]?.fill ?? "", want),
      ).length;
      const notes: string[] = [
        `${bars.length} rects in ${groups.length} painted group${
          groups.length === 1 ? "" : "s"
        }`,
      ];
      if (layersPainted.length > 0) {
        notes.push(
          `${layersPainted.length} step${layersPainted.length === 1 ? "" : "s"} painted as ${layersPainted
            .map((segments) => segments.length)
            .join("/")} segments apiece, each of them square whatever the corner radius says`,
        );
      }
      if (zero > 0)
        notes.push(`${zero} bar${zero === 1 ? " has" : "s have"} no height at all`);
      if (rounds > 0) {
        notes.push(
          `${rounds} rect${rounds === 1 ? "" : "s"} carry a corner radius of ${bars
            .map((bar) => bar.rx ?? 0)
            .reduce((best, rx) => Math.max(best, rx), 0)}`,
        );
      }
      notes.push(
        bars.length === 0
          ? layersPainted.length > 0
            ? `no single rect stands where a bar would: the steps are the ${
                layersPainted.flat().length
              } segments, and those wear the layers' own colours`
            : "no bar was painted, so no colour was routed"
          : disagreement === 0
          ? `every bar wears the colour its kind routes it to (${fills.join(", ")})`
          : `${disagreement} bar${
              disagreement === 1 ? "" : "s"
            } wear a colour the routing does not account for`,
      );
      notes.push(
        fit !== null
          ? `each painted edge sits within ${fit.maxError.toFixed(
              2,
            )} px of where the span says it must, over ${fit.anchors} bars`
          : bars.length === 0
            ? "there is no single rect per step to line up with the spans"
            : bars.length < 2
              ? "one bar is not a line to fit, so the spans go unchecked"
              : "the edges cannot be checked against the spans while the bars are moving",
      );
      barRef.current.textContent = notes.join("; ");
    }

    // ── The figures ──────────────────────────────────────────────────────────
    if (labelRef.current) {
      if (!labelsOnOf(state)) {
        labelRef.current.textContent =
          "no figures were asked for, so the axis ticks are the only numbers in the box";
      } else if (painted.length === 0) {
        labelRef.current.textContent = bars.length === 0
          ? "nothing was painted, so there is no figure to write"
          : "the bars are painted and no figure arrived beside any of them";
      } else {
        const wanted = steps.map((step) =>
          figure === undefined ? defaultLabelOf(step.delta) : figure(step.delta),
        );
        const mismatch = painted.filter(
          (label, index) => label.text !== (wanted[index] ?? ""),
        ).length;
        const layerSum = steps.findIndex((step) => step.layers !== null);
        const layered = layerSum >= 0;
        const sample = painted[0];
        const step = steps[0];
        labelRef.current.textContent = `${painted.length} figure${
          painted.length === 1 ? "" : "s"
        } written in ${
          mismatch === 0 ? "the form the caller asked for" : `${mismatch} unexpected form`
        }; the first reads “${sample?.text ?? ""}” for a step of ${stepOf(
          step?.delta ?? 0,
        )} while the bar stands on ${stepOf(step?.lo ?? 0)}${
          layered
            ? ", and where there are layers the figure is the sum of them, not the field the box still names"
            : ""
        }`;
      }
    }

    // ── The connectors ───────────────────────────────────────────────────────
    if (connectorRef.current) {
      if (!connectorsOnOf(state)) {
        connectorRef.current.textContent =
          "no connectors were asked for, so the steps stand apart with nothing joining them";
      } else if (connectors.length === 0) {
        connectorRef.current.textContent =
          steps.length > 1
            ? "connectors were asked for and none arrived"
            : "a single step has no neighbour to join, so there is no connector to draw";
      } else {
        const wrong = connectors.filter((line, index) => {
          const predict = levels[index];
          if (predict === null) return false;
          const actual = horizontal ? line.x1 : line.y1;
          return Math.abs(actual - predict) > 0.75;
        }).length;
        const dashed = connectors.every((line) => line.dash === CONNECTOR_DASH);
        connectorRef.current.textContent = `${connectors.length} dashed line${
          connectors.length === 1 ? "" : "s"
        }${dashed ? ", struck 3 3" : ", unstruck"}; each sits at the level the step before it left the running total at, ${
          wrong === 0
            ? "not one of them out of place"
            : `${wrong} of them out of place`
        }${
          fit === null
            ? ", which is the settled level rather than the edge of a bar still arriving"
            : `, measured within ${Math.max(
                0,
                ...connectors.map((line, index) =>
                  Math.abs((horizontal ? line.x1 : line.y1) - (levels[index] ?? 0)),
                ),
              ).toFixed(2)} px`
        }; the card, by contrast, never mentions that level`;
      }
    }

    // ── The card ─────────────────────────────────────────────────────────────
    if (cardRef.current) {
      if (!cardOnOf(state) || !hoverOnOf(state)) {
        cardRef.current.textContent = !hoverOnOf(state)
          ? "nothing catches the pointer, so no bar is ever named"
          : "no card is mounted, so the pointer finds a bar and says nothing about it";
      } else if (card.rows.length === 0) {
        cardRef.current.textContent = "the pointer is not over the plot";
      } else {
        const row = card.rows[0];
        const index = steps.findIndex((each) => each.category === card.header);
        const step = steps[index >= 0 ? index : 0];
        const blank = (row?.name ?? "") === "";
        const base = `header “${card.header}” — the category the pointer snapped to, whatever the rows then go on to say — with ${
          card.rows.length
        } row${card.rows.length === 1 ? "" : "s"}, and the bar under the pointer stands on ${stepOf(
          step?.lo ?? 0,
        )}`;
        const others = groups.slice(1).map((node) => groupOpacityOf(node) || "1");
        const dimNote =
          groups.length < 2
            ? "; there is no second painted group for the pointer to leave behind"
            : `; the lever for a series the pointer is not on says ${dim}, and the other group stands at opacity ${others.join(
                ", ",
              )}${others.every((each) => each === String(dim)) ? "" : " anyway"}, because every group in this box answers to the id “${
                groups[0]?.getAttribute("data-chart-series") ?? ""
              }” and the box dims by id`;
        cardRef.current.textContent = `${
          cardRowsOf(state) === "kit"
            ? `${base}: the name slot reads “${
                row?.name ?? ""
              }”, ${
                blank
                  ? "which is blank because no series name was passed, so the chip carries the automatic id and the card carries nothing"
                  : "which is the series' own name rather than the category the bar belongs to"
              }, the figure reads “${
                row?.figure ?? ""
              }” — the same move the figure beside the bar counts, put through the kit's own shortening formatter rather than the one the caller handed the bar — and the dot is ${
                row?.dot ?? "uncoloured"
              }`
            : `${base}: the caller's own labels read ${card.rows
                .map((each) => `“${each.name}” → “${each.figure}”`)
                .join(", ")}, which is the row as the caller wrote it rather than as the bridge drew it`
        }${dimNote}`;
      }
    }

    // ── The chips ────────────────────────────────────────────────────────────
    if (legendRef.current) {
      if (!legendOnOf(state)) {
        legendRef.current.textContent = "no chips, so nothing on the page names the series";
      } else if (chips.length === 0) {
        legendRef.current.textContent = "the legend was asked for and no chip arrived";
      } else {
        const fills = Array.from(new Set(barsOf(group).map((bar) => bar.fill)));
        const chip = chips[0];
        const addressed = chips.map((entry) => entry.name).join(", ");
        const stranger =
          chip?.colour !== null && fills.length > 0 && !fills.includes(chip?.colour ?? "");
        legendRef.current.textContent = `${chips.length} chip${
          chips.length === 1 ? "" : "s"
        } — ${addressed} — pressed ${chips.map((entry) => entry.pressed).join(", ")}, swatch ${
          chip?.shapes.join("+") ?? "none"
        } in ${chip?.colour ?? "no colour"}${
          stranger
            ? `, a colour no bar in the box wears: the chip speaks for the series, and its ${fills.join(
                ", ",
              )} belong to the steps`
            : fills.length === 0
              ? layersPainted.flat().length > 0
                ? `: the chip speaks for the series, and the steps carry no colour of their own to name — what is painted is ${
                    layersPainted.flat().length
                  } layer segment${layersPainted.flat().length === 1 ? "" : "s"}`
                : ": the chip speaks for the series, and there is nothing painted for it to speak for"
              : ""
        }; pressing one takes the group's opacity to 0 and its pointer events with it`;
      }
    }

    // ── The entrance ─────────────────────────────────────────────────────────
    if (entranceRef.current) {
      const first = entrance.current.first;
      const done = entrance.current.settled;
      if (!animateOf(state)) {
        entranceRef.current.textContent =
          "with the clock switched off the first frame is already the finished one, which is how the kit treats a reduced-motion reader too";
      } else if (first === null) {
        entranceRef.current.textContent = "no bars have been painted yet";
      } else {
        entranceRef.current.textContent = `first frame: opacity ${first.opacity}, height ${
          first.height
        } px, connector level ${first.level}; ${
          done === null
            ? "the clock is still running in this reading, so nothing is claimed about the last frame"
            : `settled: opacity ${done.opacity}, height ${done.height} px`
        }${
          animTypeOf(state) === "fade"
            ? `; the whole group fades as well, to ${groupOpacityOf(group) || "1"}, because the entrance type is the only thing that dims the group`
            : `; the group itself stays at opacity ${groupOpacityOf(group) || "1"} while the bars grow, so the entrance type decides only whether the fade is counted once or twice`
        }`;
      }
    }

    // ── The loader ───────────────────────────────────────────────────────────
    if (loaderRef.current) {
      if (!loaded) {
        loaderRef.current.textContent = "no loader: the bridge is the whole of the box";
      } else if (skeleton) {
        loaderRef.current.textContent = `the loader is a skeleton, and it stands where the bridge would be: ${bars.length} rects and ${groups.length} painted group${
          groups.length === 1 ? "" : "s"
        } under it, the box announcing itself busy`;
      } else {
        loaderRef.current.textContent = `the loader is a ${loaderTypeOf(
          state,
        )} laid over the plot, and the bridge keeps its ${
          bars.length
        } bars underneath it, the box announcing itself busy`;
      }
    }
  }, [tick, state]);

  const totalField: string | ((item: unknown, index: number) => boolean) | undefined =
    totalRuleOf(state) === "none"
      ? undefined
      : totalRuleOf(state) === "predicate"
        ? (row: unknown) => Boolean((row as WfRow).isTotal)
        : "isTotal";

  const colourProps =
    colour === "trio"
      ? {
          colors: { up: CALLER_UP, down: CALLER_DOWN, total: CALLER_TOTAL },
        }
      : colour === "accessor"
        ? { color: (row: unknown) => (row as WfRow).color ?? ACCESSOR_COLOUR }
        : colour === "static"
          ? { color: STATIC_COLOUR }
          : {};

  const bridge = (key?: string) => (
    <Chart.Waterfall
      key={key}
      data={rows}
      categoryXField="name"
      valueYField={valueFieldOf(state)}
      totalField={totalField}
      layersField={layers ? bridgeLayers : undefined}
      orientation={orientationOf(state)}
      valueLabels={labelsOnOf(state)}
      valueLabelFormat={figure}
      connectors={connectorsOnOf(state)}
      cornerRadius={cornerOf(state)}
      name={nameOf(state)}
      animation={
        seriesAnimationOf(state) ? { duration: 2400, easing: "linear" } : undefined
      }
      {...colourProps}
    />
  );

  return (
    <div className="flex w-full flex-col gap-3" {...{ [STAGE_ATTR]: "true" }}>
      <div ref={chartRef} className="w-full max-w-4xl">
        <Root
          key={replayKeyOf(state)}
          height={height}
          axes={axesOnOf(state)}
          hoverDim={dim}
          loading={loaded}
          loaderType={loaded ? loaderTypeOf(state) : undefined}
          ariaLabel={ariaLabelOf(state)}
          animation={
            animateOf(state)
              ? {
                  type: animTypeOf(state) as "grow" | "fade",
                  easing: easingOf(state) as "easeOutQuart" | "linear" | "easeInOutCubic",
                  duration: durationOf(state),
                }
              : false
          }
        >
          {titleOnOf(state) ? (
            <Chart.Title title={CHART_TITLE} subtitle={CHART_SUBTITLE} />
          ) : null}
          {bridge()}
          {guestOnOf(state) ? bridge("guest") : null}
          {guestBarOnOf(state) ? (
            <Chart.Bar
              data={rows}
              categoryXField="name"
              valueYField="value"
              name={BAR_NAME}
            />
          ) : null}
          {legendOnOf(state) ? <Chart.Legend /> : null}
          <Chart.XAxis tickCount={7} />
          <Chart.YAxis tickCount={5} />
          {hoverOnOf(state) ? <Chart.Hover /> : null}
          {cardOnOf(state) ? (
            <Chart.Tooltip
              rows={
                cardRowsOf(state) === "caller"
                  ? (item) => {
              const step = (item.item ?? {}) as { name?: string };
              const delta = Number(item.value ?? 0);
              return [
                { label: "Step", value: String(step.name ?? "") },
                { label: "Move", value: stepOf(delta) },
              ];
                    }
                  : undefined
              }
            />
          ) : null}
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [PLOT_REPORT_ATTR]: "true" }} ref={plotRef}>
          what the box is
        </span>
        .{" "}
        <span {...{ [BRIDGE_REPORT_ATTR]: "true" }} ref={bridgeRef}>
          how the steps add up
        </span>
        .{" "}
        <span {...{ [BAR_REPORT_ATTR]: "true" }} ref={barRef}>
          what was painted
        </span>
        .{" "}
        <span {...{ [LABEL_REPORT_ATTR]: "true" }} ref={labelRef}>
          what the figures say
        </span>
        .{" "}
        <span {...{ [CONNECTOR_REPORT_ATTR]: "true" }} ref={connectorRef}>
          what joins the steps
        </span>
        .{" "}
        <span {...{ [CARD_REPORT_ATTR]: "true" }} ref={cardRef}>
          the pointer is not over the plot
        </span>
        .{" "}
        <span {...{ [LEGEND_REPORT_ATTR]: "true" }} ref={legendRef}>
          what the chips are
        </span>
        .{" "}
        <span {...{ [ENTRANCE_REPORT_ATTR]: "true" }} ref={entranceRef}>
          how the bridge arrived
        </span>
        .{" "}
        <span {...{ [LOADER_REPORT_ATTR]: "true" }} ref={loaderRef}>
          what the loader does
        </span>
        .
      </p>
    </div>
  );
};

/** Compare a painted fill with the colour the routing says it should be. */
const differs = (painted: string, want: string): boolean => {
  const clean = (value: string): string => value.trim().toLowerCase();
  return clean(painted) !== clean(want);
};
export function WaterfallChartPlayground() {
  const playground = usePlayground(WATERFALL_CONFIG);
  const state = playground.state;
  const rows = paintedRowsOf(state);
  const steps = stepsOf(rows, bridgeOptionsOf(state));
  const kinds = kindsOf(steps);
  const colour = colourModeOf(state);
  const horizontal = orientationOf(state) === "horizontal";
  const layers = layersOnOf(state);
  const loaded = loadingOf(state);
  const zero = steps.filter((step) => Math.abs(step.hi - step.lo) <= 0).length;

  const hints: string[] = [HINT_LEAD];
  if (steps.length === 0) hints.push(HINT_EMPTY);
  else if (zero === steps.length) hints.push(HINT_ZERO);
  else if (totalRuleOf(state) === "none") hints.push(HINT_NO_TOTALS);
  else hints.push(HINT_TOTALS);
  if (layers) hints.push(HINT_LAYERS);
  if (horizontal) hints.push(HINT_HORIZONTAL);
  if (colour === "static") hints.push(HINT_STATIC_COLOUR);
  else if (colour === "accessor") hints.push(HINT_ACCESSOR_COLOUR);
  else if (colour === "trio") hints.push(HINT_TRIO);
  if (connectorsOnOf(state)) hints.push(HINT_CONNECTORS);
  if (!labelsOnOf(state)) hints.push(HINT_NO_LABELS);
  if (nameOf(state) === undefined) hints.push(HINT_UNNAMED);
  if (guestOnOf(state)) hints.push(HINT_SECOND);
  if (guestBarOnOf(state)) hints.push(HINT_GUEST);
  if (!axesOnOf(state)) hints.push(HINT_AXES_OFF);
  if (titleOnOf(state)) hints.push(HINT_ARIA);
  if (loaded) hints.push(HINT_LOADER);
  if (animateOf(state)) hints.push(HINT_MOTION);
  else hints.push(HINT_REDUCED);
  if (steps.length > 0 && !layers && kinds.every((kind) => kind === "up")) {
    hints.push(HINT_DEFAULT);
  }

  return (
    <Playground
      playground={playground}
      code={waterfallCode}
      preview={Stage}
      filename={WATERFALL_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          {hints.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      }
    />
  );
}
