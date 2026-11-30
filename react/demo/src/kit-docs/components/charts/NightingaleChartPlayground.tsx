import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  ANGLE_REPORT_ATTR,
  BAND_PATH_SELECTOR,
  bandRadiusOf,
  CARD_SELECTOR,
  centerBoxWidthOf,
  CENTER_REPORT_ATTR,
  centerReadoutOf,
  CHART_ARIA,
  CHART_TITLE,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CENTER_VALUE,
  chipNameOf,
  DECOR_REPORT_ATTR,
  endRadiusOf,
  ENTRANCE_REPORT_ATTR,
  equalAngleOf,
  HINT_ANGLES,
  HINT_CENTER,
  HINT_CENTER_HIDDEN,
  HINT_DECOR,
  HINT_ENTRANCE,
  HINT_LABELS,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_LOADING,
  HINT_MOTION,
  HINT_PETALS,
  HINT_POINTER,
  HINT_SOLID_ROSE,
  NIGHTINGALE_FILENAME,
  LABEL_REPORT_ATTR,
  labelGroupsOf,
  labelLinesOf,
  labelRadiusOf,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  maxOf,
  NOTHING_PAINTED,
  PANEL_HINT_ATTR,
  petalCentreOf,
  petalPathsOf,
  PETAL_REPORT_ATTR,
  PLOT_REPORT_ATTR,
  POINTER_REPORT_ATTR,
  radiusTOf,
  PERCENT_RECT_SELECTOR,
  plotAreaOf,
  plotRadiusOf,
  reachOf,
  ringRadiusOf,
  ROSE_SETS,
  seriesGroupOf,
  STAGE_ATTR,
  tickAngleOf,
  tickLinesOf,
  tickRimOf,
  percentOf,
  totalOf,
  valueShareOf,
  type RoseRow,
} from "./nightingaleFixture";
import {
  animationOf,
  animTypeOf,
  centerModeOf,
  dimOf,
  heightOf,
  holeOf,
  isRoseOf,
  labelsAskedOf,
  labelModeOf,
  legendOnOf,
  loadingOf,
  loaderTypeOf,
  nameOf,
  nightingaleCode,
  NIGHTINGALE_CONFIG,
  percentOnOf,
  peakOnOf,
  peakWordOf,
  popupOnOf,
  hoverOnOf,
  replayKeyOf,
  rendererOf,
  ringOf,
  rowsOf,
  startValueOf,
  sweepValueOf,
  ticksOnOf,
  colorOf,
  subtitleOf,
  setIdOf,
} from "./nightingalePlayground";

/**
 * The Nightingale stage. Every number under the chart is read out of the painted document after the
 * kit has drawn it, and compared against the arithmetic `nightingaleFixture.ts` restates from the
 * engine — so what the reader sees is what the browser was given, never what the config believes.
 */

const px = (value: number): string => String(Math.round(value));

/** An angle the way a reader reads one: degrees, one decimal. */
const deg = (angle: number): string => `${((angle * 180) / Math.PI).toFixed(1)}°`;

const Stage = ({ state, data }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;
  const animation = animationOf(state);
  const rows = (data.rows as RoseRow[] | undefined) ?? rowsOf(state);
  const colors = data.colors as string[] | undefined;
  const bands = data.bands as { from: number; to: number; color: string }[] | undefined;

  const [, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const plotRef = useRef<HTMLSpanElement | null>(null);
  const petalRef = useRef<HTMLSpanElement | null>(null);
  const angleRef = useRef<HTMLSpanElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const decorRef = useRef<HTMLSpanElement | null>(null);
  const centerRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);
  const entranceRef = useRef<HTMLSpanElement | null>(null);
  const firstReachesRef = useRef<number[] | null>(null);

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

  // A remount is a new entrance, so the first frame of each one gets its own snapshot.
  useEffect(() => {
    firstReachesRef.current = null;
  }, [replayKeyOf(state)]);

  useEffect(() => {
    const root = chartRef.current;
    if (!root) return;
    const group = seriesGroupOf(root);
    const petals = petalPathsOf(group);
    const skeleton = root.querySelector(`[data-chart-loading='skeleton']`);
    const card = root.querySelector(CARD_SELECTOR);
    const rect = root.querySelector(`rect[fill='transparent']`);
    const readout = centerReadoutOf(root);
    const chips = Array.from(
      root.querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR),
    );
    const ticks = tickLinesOf(root);
    const labels = labelGroupsOf(root);
    const arcs = Array.from(root.querySelectorAll(BAND_PATH_SELECTOR));

    const area = plotAreaOf(root);
    const middle = petalCentreOf(group);
    const cx = middle?.cx ?? 0;
    const cy = middle?.cy ?? 0;
    const askedRose = isRoseOf(state);
    const count = rows.length;
    const max = maxOf(rows);
    const total = totalOf(rows);
    const ratio = ringOf(state);
    const hole = holeOf(state);
    const sweep = sweepValueOf(state);
    const ring = area ? ringRadiusOf(area, ratio) : 0;
    const hub = Math.max(0, ring * Math.min(1, hole));
    const answers = area ? plotRadiusOf(area) : 0;

    if (plotRef.current) {
      const plot = root.querySelector("svg[role='img'], canvas[role='img']");
      plotRef.current.textContent = skeleton
        ? `the loader stands where the plot was — a <${loaderTypeOf(
            state,
          )}> replaced the rose, its labels, its ticks and its arcs together, because all of them are painted by the series and the series paints nothing while the loader is up`
        : !plot
          ? "no plot element in the document"
          : !area
            ? `the kit drew a <${plot.tagName.toLowerCase()}> and ${count} rows were handed to it, but no rect lies over the plot to witness the box the wedges live in: the hover layer carries that rect, so with the layer off there is nothing in the document to measure the ring against`
            : `the kit drew a <${plot.tagName.toLowerCase()}>${
                plot.getAttribute("aria-label")
                  ? ` named “${plot.getAttribute("aria-label")}”`
                  : " with no accessible name"
              }, ${count} rows handed to it, on a plot box the hover rect measures ${px(
                area.width,
              )} × ${px(
                area.height,
              )}, whose ring the series settles at ${px(
                ring,
              )} px — ${px(
                answers,
              )} px of that box answers to the pointer, whatever the ring is set to`;
    }

    if (petalRef.current) {
      if (firstReachesRef.current === null) {
        firstReachesRef.current = petals.map((petal) => reachOf(petal));
      }
      if (renderer === "canvas") {
        petalRef.current.textContent =
          "the canvas painter keeps no petal in the document — the series registers a draw function and returns nothing to the tree, so there is nothing here to measure";
      } else if (petals.length === 0) {
        petalRef.current.textContent = NOTHING_PAINTED;
      } else {
        const reaches = petals.map((petal) => reachOf(petal));
        const expected = rows.map((row) =>
          hub + (ring - hub) * (askedRose ? radiusTOf(row.value, max) : 1),
        );
        const tallest = Math.max(...reaches);
        const shortest = Math.min(...reaches);
        const tallestExpected = Math.max(...expected);
        const shortestExpected = Math.min(...expected);
        // The SVG painter takes its paths from the entrance generator whenever the chart is
        // settled, and that generator strikes every wedge at `geometry.outerRadius` — so a rose
        // that the engine cut to twelve different radii is painted as a ring of equal petals.
        const atRim = petals.length > 1 && shortest > ring - 1;
        petalRef.current.textContent = skeleton
          ? "the loader is standing in for the petals too"
          : `${petals.length} petals cut around a middle the group moved to, the longest reaching ${px(
              tallest,
            )} px where the engine asked for ${px(tallestExpected)} px and the shortest ${px(
              shortest,
            )} px against ${px(shortestExpected)} px, on a hub of ${px(hub)} px and a ring of ${px(
              ring,
            )} px${
              atRim && shortestExpected < ring - 1
                ? " — every petal is painted to the rim: the settled SVG paths come from the entrance generator, which strikes each wedge at the ring's full radius, so the reading a petal carries never reaches its own path"
                : askedRose
                  ? " — the radius is the whole story of a rose"
                  : " — every petal at the rim, because the wedges are earning their angles by value again"
            }`;
      }
    }

    if (angleRef.current) {
      if (renderer === "canvas") {
        angleRef.current.textContent =
          "canvas keeps no tick lines to read angles from";
      } else if (ticks.length === 0) {
        angleRef.current.textContent =
          "no ticks to read the wedge angles off — turn the ticks on and each petal's own marker gives its angle";
      } else {
        const raw = ticks.map((line) => tickAngleOf(line));
        const base = raw[0] ?? 0;
        const unwrapped = raw.map((angle) => {
          const delta = (angle - base) % (Math.PI * 2);
          return delta < 0 ? delta + Math.PI * 2 : delta;
        });
        const gaps: number[] = [];
        for (let i = 1; i < unwrapped.length; i += 1) {
          gaps.push(unwrapped[i] - unwrapped[i - 1]);
        }
        if (unwrapped.length > 1 && Math.abs(sweep - Math.PI * 2) < 1e-6) {
          gaps.push(unwrapped[0] + Math.PI * 2 - unwrapped[unwrapped.length - 1]);
        }
        const widest = gaps.length > 0 ? Math.max(...gaps) : 0;
        const narrowest = gaps.length > 0 ? Math.min(...gaps) : 0;
        const equal = equalAngleOf(count, sweep);
        const shares = rows.map((row) => valueShareOf(row.value, total) * sweep);
        const widestShare = shares.length > 0 ? Math.max(...shares) : 0;
        const narrowestShare = shares.length > 0 ? Math.min(...shares) : 0;
        angleRef.current.textContent = [
          `${ticks.length} tick${ticks.length === 1 ? "" : "s"} standing `,
          widest - narrowest < 0.02
            ? "at equal distances apart"
            : "at unequal distances apart",
          `: the gap between neighbours runs from ${deg(narrowest)} to ${deg(widest)}, against the ${deg(
            equal,
          )} an equal share of the ${deg(sweep)} sweep would hand every row, the first tick standing ${deg(
            base,
          )} round from twelve${
            askedRose
              ? `, while the readings themselves would have given the widest row ${deg(
                  widestShare,
                )} and the narrowest ${deg(
                  narrowestShare,
                )} — the angles were paid for with the value and the change spent on the radius`
              : ", which is what a pie looks like when the values are left to set the angles"
          }`,
        ].join("");
      }
    }

    if (labelRef.current) {
      const names = labels.map((label) => labelLinesOf(label)[0] ?? "");
      const firstSpoke = labels[0]?.querySelector("line") ?? null;
      const spokeStart = firstSpoke ? endRadiusOf(firstSpoke, cx, cy, "start") : 0;
      const spokeEnd = firstSpoke ? endRadiusOf(firstSpoke, cx, cy, "end") : 0;
      const askedLabels = labelsAskedOf(state);
      const wanted = askedLabels === null ? askedRose : askedLabels;
      const pills = Array.from(root.querySelectorAll(PERCENT_RECT_SELECTOR));
      const askedPills = percentOnOf(state);
      const share = total > 0 ? 100 / rows.length : 0;
      const minPct = Number(state.minPercent);
      const deserving = rows.filter(
        (row) => percentOf(row.value, total) >= minPct,
      ).length;
      labelRef.current.textContent =
        renderer === "canvas"
          ? "canvas paints the names with the petals, so none of them is in the document"
          : `${
              askedPills
                ? `${pills.length} percent pill${
                    pills.length === 1 ? "" : "s"
                  } out of ${deserving} rows worth one at the ${minPct}% floor, each reading the share the value carries rather than the ${share.toFixed(
                    1,
                  )}% of the circle its wedge actually occupies, and `
                : "no percent pills asked for, and "
            }${names.length} name${names.length === 1 ? "" : "s"} outside the ring${
              names.length > 0
                ? ` — the first reads “${names[0]}” and the last “${names[names.length - 1]}”, the first of them tied to its petal by a spoke measured ${px(
                    spokeStart,
                  )} px out to ${px(spokeEnd)} px, where the engine puts the names at ${px(
                    labelRadiusOf(ring),
                  )} px`
                : ""
            }${
              wanted && names.length === 0 && petals.length > 0
                ? ", and the names were asked for: the series only paints them for a rose or when showLabels says so, and here neither did"
                : ""
            }${
              !wanted && names.length > 0
                ? ", printed anyway, because the flag the control sets is answered by the React layer rather than by the descriptor the painter reads"
                : ""
            }`;
    }

    if (decorRef.current) {
      const askedTicks = ticksOnOf(state);
      const rim = tickRimOf(ring);
      const bandR = bandRadiusOf(ring);
      const peak = peakOnOf(state) ? peakWordOf(state) : null;
      const painted = labels.length > 0 || ticks.length > 0 || arcs.length > 0;
      const peakNode = Array.from(root.querySelectorAll("text")).find(
        (text) => (text.textContent ?? "").trim() === (peak ?? "\u0000"),
      );
      const tickStarts = ticks.map((line) => endRadiusOf(line, cx, cy, "start"));
      const minStart = tickStarts.length > 0 ? Math.min(...tickStarts) : 0;
      decorRef.current.textContent =
        renderer === "canvas"
          ? `the canvas painter strokes ${askedTicks ? `${count} ticks` : "no ticks"} and ${
              (bands ?? []).length
            } group arcs directly onto the bitmap — none of it is in the document, and the bounds it refuses are not the bounds the SVG painter refuses`
          : skeleton || !painted
            ? "no ticks, arcs or peak word in the document"
            : `${ticks.length} ticks from each petal's own tip — the nearest starting ${px(
                minStart,
              )} px out — to ${px(rim)} px, ${arcs.length} group arc${
                arcs.length === 1 ? "" : "s"
              } struck on ${px(bandR)} px${
                (bands ?? []).length !== arcs.length
                  ? `, out of ${
                      (bands ?? []).length
                    } asked for: the kit drops an arc whose range leaves the slice list rather than drawing it short`
                  : ""
              }${
                peak !== null
                  ? peakNode
                    ? `, and “${peak}” sitting in the widest petal in white at nine pixels`
                    : `, and no peak word at all although “${peak}” was asked for`
                  : ", and no peak word, which is what leaving it out gets you — the comment promises PEAK and the kit hands over undefined"
              }`;
    }

    if (centerRef.current) {
      const mode = centerModeOf(state);
      if (!readout) {
        centerRef.current.textContent =
          mode === "none"
            ? "nothing was asked for in the middle, and nothing is there"
            : `the middle is empty although a readout was asked for: the component gives up when the rose has no hub, so a solid rose gets no centre at all${
                hub > 0 ? " — and yet the hub here is measured at " + px(hub) + " px" : ""
              }`;
      } else if (mode === "render") {
        centerRef.current.textContent = `the middle prints “${
          readout.text
        }” and nothing else, in a box ${readout.width || "?"} px wide — the render function replaces all three lines, so whatever is not in its own markup is simply not in the middle${
          readout.width
            ? `, while the box itself is sized by the hub: ${px(
                centerBoxWidthOf(hub),
              )} px for a hub of ${px(hub)} px`
            : ""
        }`;
      } else {
        const hovered = mode !== "render" && readout.title !== CENTER_TITLE;
        centerRef.current.textContent = `the middle reads “${readout.title}” / “${readout.value}” / “${readout.subtitle}” in a box ${
          readout.width || "?"
        } px wide${
          readout.width
            ? `, which is the ${px(
                centerBoxWidthOf(hub),
              )} px the engine's hub gives it${
                hub <= 0 ? " — the floor of 80 px, because a rose with no hub has nothing to size against" : ""
              }`
            : ""
        }${
          hovered
            ? " — the pointer has taken it over: the name, the reading and the share the kit worked out for itself"
            : mode === "value"
              ? ` — ${CENTER_VALUE} rather than the sum the readout would have printed, which is ${px(
                  total,
                )}`
              : `, and it would have printed the sum it was handed: ${total.toFixed(2)}`
        }`;
      }
    }

    if (legendRef.current) {
      if (!legendOnOf(state)) {
        legendRef.current.textContent = "no legend asked for, so no chips either";
      } else if (chips.length === 0) {
        legendRef.current.textContent =
          "the legend has nothing to list: it expands a pie into one entry per painted wedge, and the engine painted no wedges";
      } else {
        const pressed = chips.filter((chip) => chip.getAttribute("aria-pressed") === "true").length;
        legendRef.current.textContent = `${chips.length} chips, one per wedge rather than one for the series — “${chipNameOf(
          rows,
          0,
        )}” through “${chipNameOf(rows, chips.length - 1)}”, every one of them a real button with ${pressed} still raised, and all ${chips.length} carry the same series id, so the first click takes the whole rose away`;
      }
    }

    if (pointerRef.current) {
      if (!rect) {
        pointerRef.current.textContent =
          "there is no rect over the plot to catch a pointer — the chart cannot be hovered at all, so the middle never changes and no card can appear";
      } else if (!card) {
        pointerRef.current.textContent =
          "the rect is over the plot and nothing is under it";
      } else {
        const lines = Array.from(card.querySelectorAll("div, span, li"))
          .map((node) => (node.textContent ?? "").trim())
          .filter(Boolean);
        pointerRef.current.textContent = `the pointer is answered: the card reads ${lines
          .slice(0, 3)
          .map((line) => `“${line}”`)
          .join(" / ")}, one line for the wedge it resolved and nothing for the eleven it did not have to choose between`;
      }
    }

    if (entranceRef.current) {
      const first = firstReachesRef.current ?? [];
      const now = petals.map((petal) => reachOf(petal));
      const moved =
        first.length === now.length &&
        first.some((value, i) => Math.abs(value - (now[i] ?? 0)) > 1);
      const allAtRim =
        first.length > 1 &&
        Math.max(...first) - Math.min(...first) < 1 &&
        Math.abs(Math.max(...first) - ring) < 1;
      const asked = animation !== false;
      entranceRef.current.textContent = !asked
        ? "no entrance was asked for — the wedges appear at their final radius, so the first frame and the last are the same picture"
        : renderer === "canvas"
          ? "canvas keeps nothing to measure an entrance against"
          : first.length === 0
            ? "nothing was painted to grow"
            : `the first frame had ${first.length} petals${
                allAtRim
                  ? " all at the rim"
                  : ` between ${px(Math.min(...first))} px and ${px(Math.max(...first))} px`
              }${
                moved
                  ? animTypeOf(state) === "radial"
                    ? ", and they are not where they ended up: the radial entrance grows every wedge from the hub outward at one shared radius, so mid-arrival no petal is deeper than another and the readings only appear in the last frame, when the generator hands back the paths the engine cut"
                    : ", and they are not where they ended up either: grow and wipe round are the same generator in the SVG painter, and it strikes every wedge at the ring's full radius, so the reveal decides how much of the sweep is on the page and never how far out a petal reaches — the rose it settles on is twelve wedges cut to the rim, and the reading a petal carries never reaches its own path"
                  : allAtRim
                    ? ", and that is where they stay: this entrance reveals a wedge already cut to the rim, so the differences between the petals appear the instant it starts rather than as it grows"
                    : ", and they are already at their final radius, which is what the fade entrance does — it fades the finished paths in"
            }`;
    }
  });

  const color = colorOf(state);
  const askedLabels = labelsAskedOf(state);

  return (
    <div className="flex w-full flex-col gap-3" {...{ [STAGE_ATTR]: "true" }}>
      <div ref={chartRef} className="w-full max-w-4xl">
        <Root
          key={replayKeyOf(state)}
          height={heightOf(state)}
          animation={animation === undefined ? undefined : animation}
          loading={loadingOf(state) || undefined}
          loaderType={loaderTypeOf(state) as "skeleton" | "spinner" | "progress"}
          {...(dimOf(state) === "kit" ? {} : { hoverDim: dimOf(state) === "faint" ? 0.4 : 0.05 })}
          ariaLabel={CHART_ARIA}
        >
          <Chart.Title title={CHART_TITLE} subtitle={subtitleOf(state)} />
          <Chart.Pie
            data={rows}
            name={nameOf(state)}
            nightingale={isRoseOf(state)}
            {...(askedLabels === null ? {} : { showLabels: askedLabels })}
            {...(ticksOnOf(state) ? { nightingaleTicks: true } : {})}
            {...(bands && bands.length > 0 ? { nightingaleBands: bands } : {})}
            {...(peakOnOf(state) ? { peakLabel: peakWordOf(state) } : {})}
            {...(color === undefined ? {} : { color })}
            {...(colors === undefined ? {} : { colors })}
            innerRadius={holeOf(state)}
            outerRadius={ringOf(state)}
            startAngle={startValueOf(state)}
            sweepAngle={sweepValueOf(state)}
            padAngle={Number(state.gap)}
            cornerRadius={Number(state.corner)}
            {...(percentOnOf(state)
              ? {
                  showPercentLabels: true,
                  minPercentLabel: Number(state.minPercent),
                }
              : {})}
          />
          {centerModeOf(state) === "none" ? null : centerModeOf(state) === "value" ? (
            <Chart.PieCenter
              title={CENTER_TITLE}
              value={CENTER_VALUE}
              subtitle={CENTER_SUBTITLE}
            />
          ) : centerModeOf(state) === "render" ? (
            <Chart.PieCenter
              render={({ total }: { total: number }) => (
                <strong>{total.toFixed(1)}</strong>
              )}
            />
          ) : (
            <Chart.PieCenter title={CENTER_TITLE} subtitle={CENTER_SUBTITLE} />
          )}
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
        <span {...{ [PETAL_REPORT_ATTR]: "true" }} ref={petalRef}>
          how far each petal reaches
        </span>
        .{" "}
        <span {...{ [ANGLE_REPORT_ATTR]: "true" }} ref={angleRef}>
          the angles the wedges came out with
        </span>
        .{" "}
        <span {...{ [LABEL_REPORT_ATTR]: "true" }} ref={labelRef}>
          what stands outside the ring
        </span>
        .{" "}
        <span {...{ [DECOR_REPORT_ATTR]: "true" }} ref={decorRef}>
          what decor the rose carries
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
        .{" "}
        <span {...{ [ENTRANCE_REPORT_ATTR]: "true" }} ref={entranceRef}>
          how the rose grew in
        </span>
        .
      </p>
    </div>
  );
};

export function NightingaleChartPlayground() {
  const playground = usePlayground(NIGHTINGALE_CONFIG);
  const state = playground.state;
  const renderer = rendererOf(state);
  const loaded = loadingOf(state);
  const hole = holeOf(state);
  const rose = isRoseOf(state);
  const centre = centerModeOf(state);
  const labels = labelModeOf(state);
  const set = setIdOf(state);

  return (
    <Playground
      playground={playground}
      code={nightingaleCode}
      preview={Stage}
      filename={NIGHTINGALE_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          <span>{HINT_LEAD}</span>
          <span>{HINT_PETALS}</span>
          <span>{HINT_ANGLES}</span>
          <span>{HINT_LABELS}</span>
          {labels === "off" && rose && (
            <span>
              The names have been switched off, which a rose does not do on its own: the kit's
              default for <C>showLabels</C> is the mode itself, so the flag has to be pushed down
              by hand.
            </span>
          )}
          <span>{HINT_DECOR}</span>
          <span>{HINT_CENTER}</span>
          {centre === "none" && <span>{HINT_CENTER_HIDDEN}</span>}
          {hole === 0 && <span>{HINT_SOLID_ROSE}</span>}
          {legendOnOf(state) && <span>{HINT_LEGEND}</span>}
          <span>{HINT_ENTRANCE}</span>
          {loaded && <span>{HINT_LOADING}</span>}
          {renderer === "canvas" && (
            <span>
              On canvas none of this is in the document: the series registers one draw function and
              returns nothing to the tree, so the readouts can only say what the painter was told to
              stroke — including that its bounds for a group arc are not the bounds the SVG painter
              checks.
            </span>
          )}
          <span>
            {ROSE_SETS[set].note.charAt(0).toUpperCase() + ROSE_SETS[set].note.slice(1)}; the same
            rows the chart is painted with are the rows the Code view declares, so the picture and
            the snippet cannot drift apart.
          </span>
          <span>{HINT_POINTER}</span>
          <span>{HINT_MOTION}</span>
        </span>
      }
    />
  );
}

export default NightingaleChartPlayground;
