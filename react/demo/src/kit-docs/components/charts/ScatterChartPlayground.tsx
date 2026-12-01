import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  SCATTER_CONFIG,
  SCATTER_FILENAME,
  ariaLabelOf,
  animateOf,
  animTypeOf,
  axesOnOf,
  borderOf,
  cardOnOf,
  cardRowsOf,
  clusterColourOf,
  colourModeOf,
  fillOf,
  guestOf,
  heightOf,
  hoverDimOf,
  hoverFillOf,
  hoverOnOf,
  hoverSizeOf,
  legendOnOf,
  loadingOf,
  loaderTypeOf,
  markerOf,
  maxSizeOf,
  minSizeOf,
  nameOf,
  opacityOf,
  paintedClustersOf,
  replayKeyOf,
  rendererOf,
  rightAxisOnOf,
  ruleOf,
  sameOnOf,
  scatterCode,
  seriesClockOf,
  sizeFieldOf,
  tickWriterOf,
  titleOnOf,
  xFieldOf,
  xKindOf,
  xTicksOf,
  yFieldOf,
  yLogOnOf,
  yTicksOf,
  brightenOf,
  hitRadiusOf,
  hoverMultiplierOf,
} from "./scatterPlayground";
import {
  AXIS_REPORT_ATTR,
  BAND_FILL,
  BAND_FROM,
  BAND_LABEL,
  BAND_TO,
  CARD_REPORT_ATTR,
  CANVAS_SUBTITLE,
  CHART_TITLE,
  GUEST_BAR_COLOUR,
  SAME_CLUSTER_NAME,
  EMPTY_TEXT,
  ENTRANCE_REPORT_ATTR,
  GUEST_BAR_NAME,
  GUEST_BAR_ROWS,
  HINT_ARIA,
  HINT_AXES_OFF,
  HINT_BROKEN,
  HINT_CROSS,
  HINT_DIMMED,
  HINT_DOTS,
  HINT_EMPTY,
  HINT_FLAT,
  HINT_GUEST_NUMBERS,
  HINT_GUEST_OFF,
  HINT_GUEST_WORDS,
  HINT_LEAD,
  HINT_LOADER,
  HINT_LOG,
  HINT_MISSING_SIZE,
  HINT_MOTION,
  HINT_NO_CARD,
  HINT_NO_HOVER,
  HINT_NONE_SHAPE,
  HINT_REDUCED,
  HINT_POISON,
  HINT_SERIES_CLOCK,
  HINT_SINGLE,
  HINT_SINGLE_CLUSTER,
  HINT_SAME_SIZE,
  HINT_TIME,
  HINT_TOKEN_COLOUR,
  HINT_UNKNOWN_COLOUR,
  HINT_WORDS,
  HINT_WIDE,
  HINT_Y_LOG,
  LEVEL_LABEL,
  LEVEL_Y,
  LEGEND_REPORT_ATTR,
  LOADER_REPORT_ATTR,
  MARK_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  POINTER_REPORT_ATTR,
  PLOT_SELECTOR,
  RULE_COLOUR,
  RULE_REPORT_ATTR,
  SERIES_GROUP_SELECTOR,
  SIZE_REPORT_ATTR,
  SKELETON_SELECTOR,
  SLOPED_FROM,
  SLOPED_LABEL,
  SLOPED_TO,
  SVG_SUBTITLE,
  X_AXIS_LABEL,
  X_AXIS_LABEL_WORDS,
  Y_AXIS_LABEL,
  OVERLAY_SELECTOR,
  HOVER_RECT_SELECTOR,
  XAXIS_SELECTOR,
  YAXIS_SELECTOR,
  cardReading,
  chipsOf,
  groupOpacityOf,
  markersOf,
  normaliseColour,
  plottableRows,
  rulesOf,
  ruleLabelOf,
  bandPainted,
  bandFillOf,
  ticksOf,
  type PaintedMarker,
} from "./scatterFixture";

// ── The sentences the stage writes about what it found ───────────────────────

const shaped = (marker: PaintedMarker | undefined): string => {
  if (!marker) return "nothing at all";
  if (marker.strokes > 1) return "two strokes and no filled area";
  if (marker.d.includes("a")) return "a round outline";
  if (marker.d.includes("h")) return "a square outline";
  return "a closed outline";
};

const radius = (value: number): string => String(Math.round(value * 100) / 100);

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;
  const clusters = paintedClustersOf(state);
  const sizeField = sizeFieldOf(state);
  const minSize = minSizeOf(state);
  const maxSize = maxSizeOf(state);
  const marker = markerOf(state);
  const colour = colourModeOf(state);
  const guest = guestOf(state);
  const dim = hoverDimOf(state);
  const height = heightOf(state);
  const loaded = loadingOf(state);
  const rule = ruleOf(state);
  const xKind = xKindOf(state);
  const multiplier = hoverMultiplierOf(state);
  const fixedSize = hoverSizeOf(state);

  const chartRef = useRef<HTMLDivElement | null>(null);
  const [tick, setTick] = useState(0);

  const plotRef = useRef<HTMLSpanElement | null>(null);
  const markRef = useRef<HTMLSpanElement | null>(null);
  const sizeRef = useRef<HTMLSpanElement | null>(null);
  const axisRef = useRef<HTMLSpanElement | null>(null);
  const cardRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);
  const ruleRef = useRef<HTMLSpanElement | null>(null);
  const entranceRef = useRef<HTMLSpanElement | null>(null);
  const loaderRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides a cluster on its own and the pointer raises the card, so the stage watches its
  // own subtree and recomputes every sentence from what it finds. That is the only way a caption can
  // report something it did not invent.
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

  const entrance = useRef<{ key: string; first: string | null; settled: string | null }>({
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
    const painted = groups.map((group) => markersOf(group));
    const first = painted[0] ?? [];
    const image = root.querySelector(PLOT_SELECTOR);
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const overlay = root.querySelector(OVERLAY_SELECTOR);
    const empty = (root.textContent ?? "").includes(EMPTY_TEXT);
    const chips = chipsOf(root);
    const card = cardReading(root);
    const xTicks = ticksOf(root, XAXIS_SELECTOR);
    const yTicks = ticksOf(root, YAXIS_SELECTOR);
    const rules = rulesOf(root);
    const hoverRect = root.querySelector(HOVER_RECT_SELECTOR);

    // Nothing here is settled while the kit is still growing the radii: with the entrance on, the
    // only figure this stage may honestly call settled is one it measured after the clock went off.
    const settledMarkers =
      first.length > 0 &&
      (renderer === "canvas" ||
        !animateOf(state) ||
        first.every((mark) => Number.isFinite(mark.r) && Number.isFinite(mark.x) && mark.r > 0));

    if (entrance.current.first === null && first.length > 0) {
      entrance.current.first = `${radius(first[0]!.r)}px at ${radius(first[0]!.x)},${radius(
        first[0]!.y,
      )} with the group at ${groupOpacityOf(groups[0] ?? null) || "1"}`;
    }
    if (entrance.current.settled === null && settledMarkers) {
      entrance.current.settled = `${radius(first[0]!.r)}px at ${radius(first[0]!.x)},${radius(
        first[0]!.y,
      )}`;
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

    // ── The markers ──────────────────────────────────────────────────────────
    if (markRef.current) {
      if (clusters.length === 0) {
        markRef.current.textContent = "no clusters were handed the kit";
      } else {
        const want = clusterColourOf(state, 0) ?? "";
        const paintedFill = first[0]?.fill ?? "";
        const counted = clusters.map((cluster, index) => {
          const kept = plottableRows(cluster.rows).length;
          const shown = painted[index]?.length ?? 0;
          const dropped = cluster.rows.length - kept;
          return `${cluster.name}: ${cluster.rows.length} rows, ${kept} with both coordinates, ${shown} painted${
            dropped > 0 ? `, ${dropped} with nothing to place` : ""
          }${
            shown < kept
              ? ", and the rows that could have been placed are missing too, because one value the " +
                "horizontal scale cannot read takes the whole group's axis with it"
              : ""
          }`;
        });
        markRef.current.textContent = `${counted.join("; ")}. The first marker paints ${shaped(
          first[0],
        )} filled ${paintedFill || "with nothing"}${
          want && normaliseColour(paintedFill) !== normaliseColour(want)
            ? `, which is not the ${want} that was asked for`
            : ""
        }; its own fill opacity is ${first[0]?.fillOpacity ?? "unset"} and the group holds ${
          groupOpacityOf(groups[0] ?? null) || "1"
        }`;
      }
    }

    // ── The size channel ─────────────────────────────────────────────────────
    if (sizeRef.current) {
      const rows = clusters[0]?.rows ?? [];
      // Read the column the lever actually names, not the one the rows happen to have: a sentence
      // about `size` while the picture is being driven by another column is a second story, not a caption.
      const sizes =
        sizeField === undefined
          ? []
          : rows
              .map((row) => (row as unknown as Record<string, unknown>)[sizeField])
              .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
      const paintedRadii = (painted[0] ?? []).map((mark) => mark.r);
      const low = paintedRadii.length > 0 ? Math.min(...paintedRadii) : 0;
      const high = paintedRadii.length > 0 ? Math.max(...paintedRadii) : 0;
      const spread = sizes.length > 1 ? Math.max(...sizes) - Math.min(...sizes) : 0;
      sizeRef.current.textContent =
        clusters.length === 0 || rows.length === 0
          ? "there is nothing for a ramp to work over"
          : `the radius is read from ${
              sizeField === undefined
                ? "no column, so every marker sits at the floor"
                : `“${sizeField}”, which ${
                    sizes.length === 0 ? "these rows do not hold" : `holds ${sizes.length} values`
                  }`
            }; the painted radii run ${radius(low)}–${radius(high)} px between the bounds ${radius(
              Math.min(minSize, maxSize),
            )} and ${radius(Math.max(minSize, maxSize))}, the values themselves span ${
              spread === 0 ? "nothing, every one of them the same number" : `${radius(Math.min(...sizes))} to ${radius(Math.max(...sizes))}`
            }; the areas of the smallest and largest painted marker are to each other as ${
              high > 0 ? radius((low / high) ** 2) : "—"
            } to 1, which is the square of the two bounds and not of the values`;
    }

    // ── The axes ─────────────────────────────────────────────────────────────
    if (axisRef.current) {
      const band = xTicks.length > 0 && xTicks.every((tickLabel) => Number.isNaN(Number(tickLabel.label)));
      const asked = xTicksOf(state);
      axisRef.current.textContent = `the horizontal axis was asked for ${asked} ticks and shows ${
        xTicks.length
      }${
        band
          ? `, one per distinct word, which is what a band scale does with a number it is handed`
          : ""
      }; the vertical axis was asked for ${yTicksOf(state)} and shows ${yTicks.length}${
        yLogOnOf(state) ? " on a log scale, where equal ratios stand the same distance apart" : ""
      }; the labels read ${xTicks
        .slice(0, 3)
        .map((tickLabel) => `“${tickLabel.label}”`)
        .join(", ") || "nothing"}${
        tickWriterOf(state) === "caller" ? ", written by the caller's own function" : ""
      }`;
    }

    // ── The card ─────────────────────────────────────────────────────────────
    if (cardRef.current) {
      const rows = card.rows;
      const sizeInCard = sizeField !== undefined && clusters[0] !== undefined
        ? String(clusters[0].rows[0]?.size ?? "")
        : "";
      cardRef.current.textContent = rows.length === 0
        ? "no card is on the screen, so whatever the pointer decided is not said out loud"
        : `the card is headed “${card.header}” and holds ${rows.length} row${
            rows.length === 1 ? "" : "s"
          }: ${rows
            .map(
              (row) =>
                `“${row.name}” ${row.figure}${row.dot === null ? "" : ` in ${row.dot}`}`,
            )
            .join(", ")}${
            sizeInCard !== "" && !card.rows.some((row) => row.figure.includes(sizeInCard))
              ? `, and the size the bubble was drawn from is nowhere in it`
              : ""
          }`;
    }

    // ── The chips ────────────────────────────────────────────────────────────
    if (legendRef.current) {
      legendRef.current.textContent =
        chips.length === 0
          ? "no chips are mounted, so nothing can be hidden and nothing says what is in the plot"
          : `${chips.length} chip${chips.length === 1 ? "" : "s"} — ${chips
              .map(
                (chip) =>
                  `“${chip.name}”${chip.colour ? ` in ${chip.colour}` : ""}${
                    chip.pressed === "false" ? ", hidden" : ""
                  }`,
              )
              .join(", ")}; a cluster drawn at four different sizes is announced with ${
              chips.length > 0 ? "one swatch" : "no swatch"
            } and the same single name`;
    }

    // ── The pointer ──────────────────────────────────────────────────────────
    if (pointerRef.current) {
      const rect = hoverRect
        ? `${Math.round(Number(hoverRect.getAttribute("x") ?? "0"))},${Math.round(
            Number(hoverRect.getAttribute("y") ?? "0"),
          )} ${Math.round(Number(hoverRect.getAttribute("width") ?? "0"))}×${Math.round(
            Number(hoverRect.getAttribute("height") ?? "0"),
          )} px`
        : null;
      const groupOpacities = groups.map((group) => groupOpacityOf(group) || "1").join(", ");
      const barMarks = root.querySelectorAll("g[data-chart-series] rect").length;
      pointerRef.current.textContent = `${
        rect === null
          ? "there is no transparent layer to catch the pointer, so nothing downstream can be raised by moving it"
          : `the layer that catches the pointer covers ${rect}`
      }; the groups hold ${groupOpacities || "nothing"} and the card says ${
        card.rows.length === 0 ? "nothing" : `“${card.rows.map((row) => row.name).join(", ")}”`
      }${
        guest === "off"
          ? ""
          : barMarks === 0
            ? `, and the bar the caller handed the root paints no marks of its own — the clusters are still the only thing the pointer can find`
            : `, and the bar the caller handed the root paints ${barMarks} of its own`
      }`;
    }

    // ── The rule ─────────────────────────────────────────────────────────────
    if (ruleRef.current) {
      if (rule === "off") {
        ruleRef.current.textContent = "nothing is drawn across the plot";
      } else if (rule === "band") {
        ruleRef.current.textContent = bandPainted(root)
          ? `the band is painted from ${BAND_FROM} to ${BAND_TO} filled ${
              bandFillOf(root) || "with nothing"
            }, which is the caller's colour, not the kit's`
          : `the band named “${BAND_LABEL}” paints no rectangle`;
      } else {
        const line = rules[0];
        ruleRef.current.textContent =
          line === undefined
            ? `the rule labelled “${
                rule === "level" ? LEVEL_LABEL : SLOPED_LABEL
              }” paints no line at all`
            : `one line from ${radius(line.x1)},${radius(line.y1)} to ${radius(line.x2)},${radius(
                line.y2,
              )} dashed ${line.dash ?? "solid"} in ${line.stroke ?? "the theme's own"}${
                rule === "level" ? " across the whole plot at one level" : " between two data points"
              }, labelled “${ruleLabelOf(root)}”`;
      }
    }

    // ── The entrance ─────────────────────────────────────────────────────────
    if (entranceRef.current) {
      entranceRef.current.textContent = animateOf(state)
        ? `the first frame measured ${entrance.current.first ?? "nothing yet"}; settled it is ${
            entrance.current.settled ?? "not settled yet"
          }${animTypeOf(state) === "fade" ? ", and the group, not the marker, carries the fade" : ""}`
        : `no entrance was asked for, so every radius measured here is the settled one: ${
            entrance.current.settled ?? "nothing painted"
          }`;
    }

    // ── The loader ───────────────────────────────────────────────────────────
    if (loaderRef.current) {
      loaderRef.current.textContent = loaded
        ? `${loaderTypeOf(state)} asked for: ${
            skeleton ? "a skeleton replaced the plot" : "the plot kept painting"
          }${overlay ? ", with a loader over it announcing itself as a status" : ""}${
            image?.getAttribute("aria-busy") === "true" ? ", and the box says it is busy" : ""
          }`
        : "nothing was asked to load, so the box is not marked busy";
    }
  }, [
    tick,
    state,
    renderer,
    clusters,
    sizeField,
    minSize,
    maxSize,
    marker,
    colour,
    guest,
    dim,
    height,
    loaded,
    rule,
    xKind,
    multiplier,
    fixedSize,
  ]);

  const subtitle = renderer === "canvas" ? CANVAS_SUBTITLE : SVG_SUBTITLE;
  const name = nameOf(state);
  const showSame = sameOnOf(state) && clusters.length > 0;
  const last = Math.max(clusters.length - 1, 0);

  const seriesFor = (index: number) => {
    const cluster = clusters[index];
    return (
      <Chart.Scatter
        key={`${cluster.name}-${index}`}
        data={cluster.rows}
        name={index === 0 ? name : cluster.name}
        xField={xFieldOf(state)}
        yField={yFieldOf(state)}
        sizeField={sizeField}
        minSize={minSize}
        maxSize={maxSize}
        color={clusterColourOf(state, index)}
        markerShape={marker as "circle"}
        opacity={opacityOf(state)}
        fillOpacity={fillOf(state)}
        borderWidth={borderOf(state)}
        pointHitRadius={hitRadiusOf(state)}
        hoverRadiusMultiplier={multiplier}
        hoverSize={fixedSize}
        hoverBrightness={brightenOf(state)}
        hoverBackgroundColor={hoverFillOf(state)}
        yFieldAxis={rightAxisOnOf(state) && index === last ? "right" : undefined}
        animation={seriesClockOf(state) ? { duration: 2400, easing: "linear" } : undefined}
      />
    );
  };

  return (
    <div className="flex w-full flex-col gap-3" data-scatter-stage="true">
      {/* The observer watches this box and nothing else: the sentences below are written by the stage,
          and watching them would have the stage react to its own writing. */}
      <div ref={chartRef} data-scatter-plot-host="true">
      <Root
        key={replayKeyOf(state)}
        height={height}
        animation={
          animateOf(state)
            ? { duration: 900, easing: "easeOutQuart", type: animTypeOf(state) as "grow" }
            : false
        }
        loading={loaded || undefined}
        loaderType={loaderTypeOf(state)}
        axes={axesOnOf(state) ? undefined : false}
        hoverDim={dim}
        ariaLabel={ariaLabelOf(state)}
      >
        {titleOnOf(state) ? (
          <Chart.Title title={CHART_TITLE} subtitle={subtitle} />
        ) : null}
        {clusters.map((_, index) => seriesFor(index))}
        {showSame ? (
          <Chart.Scatter
            data={clusters[0]!.rows}
            name={SAME_CLUSTER_NAME}
            xField={xFieldOf(state)}
            yField={yFieldOf(state)}
            sizeField={sizeField}
            minSize={minSize}
            maxSize={maxSize}
            color="#f87171"
            markerShape={marker as "circle"}
          />
        ) : null}
        {guest === "off" ? null : (
          <Chart.Bar
            key="guest-bar"
            data={GUEST_BAR_ROWS}
            categoryXField={guest === "words" ? "label" : "x"}
            valueYField="value"
            name={GUEST_BAR_NAME}
            color={GUEST_BAR_COLOUR}
          />
        )}
        {legendOnOf(state) ? <Chart.Legend position="top" /> : null}
        <Chart.XAxis
          label={xKind === "words" ? X_AXIS_LABEL_WORDS : X_AXIS_LABEL}
          tickCount={xTicksOf(state)}
          log={xKind === "log" ? true : undefined}
          format={tickWriterOf(state) === "caller" ? (tickValue) => `${Number(tickValue)} units` : undefined}
        />
        <Chart.YAxis
          label={Y_AXIS_LABEL}
          tickCount={yTicksOf(state)}
          log={yLogOnOf(state) ? true : undefined}
        />
        {rightAxisOnOf(state) ? (
          <Chart.YAxis axis="right" tickCount={yTicksOf(state)} />
        ) : null}
        {rule === "level" ? (
          <Chart.ReferenceLine y={LEVEL_Y} color={RULE_COLOUR} dash={[4, 4]} label={LEVEL_LABEL} />
        ) : null}
        {rule === "sloped" ? (
          <Chart.ReferenceLine
            x={SLOPED_FROM.x}
            y={SLOPED_FROM.y}
            x2={SLOPED_TO.x}
            y2={SLOPED_TO.y}
            color={RULE_COLOUR}
            dash={[4, 4]}
            label={SLOPED_LABEL}
          />
        ) : null}
        {rule === "band" ? (
          <Chart.ReferenceBand
            y1={BAND_FROM}
            y2={BAND_TO}
            color={BAND_FILL}
            label={BAND_LABEL}
          />
        ) : null}
        {hoverOnOf(state) ? <Chart.Hover /> : null}
        {cardOnOf(state) ? (
          <Chart.Tooltip
            mode="shared"
          rows={
            cardRowsOf(state) === "caller"
              ? (item) => {
                  const row = (item.item ?? {}) as { x?: number | string; size?: number };
                  return [
                    { label: "Across", value: String(row.x ?? "") },
                    { label: "Up", value: String(item.value ?? "") },
                    { label: "Size", value: String(row.size ?? "") },
                  ];
                }
              : undefined
          }
          />
        ) : null}
      </Root>
      </div>

      <dl className="flex w-full flex-col gap-1 text-[11px] leading-snug text-zinc-500">
        <span data-scatter-caption="plot">
          <dt className="sr-only">The box</dt>
          <dd>
            <span ref={plotRef} {...{ [PLOT_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="marks">
          <dt className="sr-only">The markers</dt>
          <dd>
            <span ref={markRef} {...{ [MARK_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="size">
          <dt className="sr-only">The size channel</dt>
          <dd>
            <span ref={sizeRef} {...{ [SIZE_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="axes">
          <dt className="sr-only">The axes</dt>
          <dd>
            <span ref={axisRef} {...{ [AXIS_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="rule">
          <dt className="sr-only">The rule across the plot</dt>
          <dd>
            <span ref={ruleRef} {...{ [RULE_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="card">
          <dt className="sr-only">The card</dt>
          <dd>
            <span ref={cardRef} {...{ [CARD_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="chips">
          <dt className="sr-only">The chips</dt>
          <dd>
            <span ref={legendRef} {...{ [LEGEND_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="pointer">
          <dt className="sr-only">The pointer</dt>
          <dd>
            <span ref={pointerRef} {...{ [POINTER_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="entrance">
          <dt className="sr-only">The entrance</dt>
          <dd>
            <span ref={entranceRef} {...{ [ENTRANCE_REPORT_ATTR]: "" }} />
          </dd>
        </span>
        <span data-scatter-caption="loader">
          <dt className="sr-only">The loader</dt>
          <dd>
            <span ref={loaderRef} {...{ [LOADER_REPORT_ATTR]: "" }} />
          </dd>
        </span>
      </dl>
    </div>
  );
};

export function ScatterChartPlayground() {
  const playground = usePlayground(SCATTER_CONFIG);
  const state = playground.state;
  const clusters = paintedClustersOf(state);
  const rowsId = String(state.rows ?? "three");
  const sizeField = sizeFieldOf(state);
  const guest = guestOf(state);
  const hints: string[] = [HINT_LEAD];

  if (clusters.length === 0) hints.push(HINT_EMPTY);
  else if (rowsId === "single") hints.push(HINT_SINGLE);
  else if (rowsId === "broken") hints.push(HINT_BROKEN);
  else if (rowsId === "poison") hints.push(HINT_POISON);
  else if (rowsId === "flat") hints.push(HINT_FLAT);
  else if (rowsId === "wide") hints.push(HINT_WIDE);
  if (sizeField === undefined) hints.push(HINT_DOTS);
  else if (sizeField === "throughput") hints.push(HINT_MISSING_SIZE);
  else if (sizeField === "y") hints.push(HINT_SAME_SIZE);
  if (xKindOf(state) === "words") hints.push(HINT_WORDS);
  else if (xKindOf(state) === "time") hints.push(HINT_TIME);
  else if (xKindOf(state) === "log") hints.push(HINT_LOG);
  if (yLogOnOf(state)) hints.push(HINT_Y_LOG);
  if (markerOf(state) === "cross") hints.push(HINT_CROSS);
  else if (markerOf(state) === "none") hints.push(HINT_NONE_SHAPE);
  if (colourModeOf(state) === "unknown") hints.push(HINT_UNKNOWN_COLOUR);
  else if (colourModeOf(state) === "token") hints.push(HINT_TOKEN_COLOUR);
  if (guest === "words") hints.push(HINT_GUEST_WORDS);
  else if (guest === "numbers") hints.push(HINT_GUEST_NUMBERS);
  else hints.push(HINT_GUEST_OFF);
  if (!hoverOnOf(state)) hints.push(HINT_NO_HOVER);
  else if (!cardOnOf(state)) hints.push(HINT_NO_CARD);
  if (clusters.length < 2 && !sameOnOf(state)) hints.push(HINT_SINGLE_CLUSTER);
  else if (hoverDimOf(state) < 1) hints.push(HINT_DIMMED);
  if (!axesOnOf(state)) hints.push(HINT_AXES_OFF);
  if (titleOnOf(state)) hints.push(HINT_ARIA);
  if (loadingOf(state)) hints.push(HINT_LOADER);
  if (animateOf(state)) hints.push(HINT_MOTION);
  else hints.push(HINT_REDUCED);
  if (seriesClockOf(state)) hints.push(HINT_SERIES_CLOCK);

  return (
    <Playground
      playground={playground}
      code={scatterCode}
      preview={Stage}
      filename={SCATTER_FILENAME}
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
