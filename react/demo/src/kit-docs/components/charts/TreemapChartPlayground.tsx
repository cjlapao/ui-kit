import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  ARRIVAL_SCALE,
  areaOf,
  bandRectsOf,
  CARD_REPORT_ATTR,
  cardOf,
  carriesCorner,
  carriesLabel,
  CHART_ARIA,
  chipsOf,
  clampedRadiusOf,
  CORNER_MIN_HEIGHT,
  CORNER_MIN_WIDTH,
  ENTRANCE_REPORT_ATTR,
  expectedAreaOf,
  fillOf,
  GROUP_WORD,
  HEADER_REPORT_ATTR,
  HINT_CANVAS,
  HINT_CARD,
  HINT_COLOUR,
  HINT_CORNER,
  HINT_ENTRANCE,
  HINT_HEADER,
  HINT_LABELS,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_LOADING,
  HINT_ORDER,
  HINT_POINTER,
  HINT_TILES,
  HOVER_STROKE_LIGHT,
  LABEL_MIN_HEIGHT,
  LABEL_MIN_WIDTH,
  LABEL_REPORT_ATTR,
  layoutOrderOf,
  layoutTotalOf,
  LEGEND_REPORT_ATTR,
  LOADER_REPORT_ATTR,
  LOADER_SELECTOR,
  NOTHING_PAINTED,
  opacityOf,
  PAINTED_HEADER_HEIGHT,
  PANEL_HINT_ATTR,
  PILL_UP_FILL,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  POINTER_REPORT_ATTR,
  paintedLabelOf,
  rectOf,
  shareReadingOf,
  SKELETON_SELECTOR,
  STAGGER_MIN,
  STAGGER_RATE,
  STAGGER_SPAN,
  STAGGER_STEP,
  STAGE_ATTR,
  textOf,
  tileGroupsOf,
  TILE_REPORT_ATTR,
  TREEMAP_FILENAME,
  type TileRow,
} from "./treemapFixture";
import {
  animTypeOf,
  animateOf,
  colorOf,
  colourFnPropOf,
  coloursOf,
  colorsOf,
  cornerOnOf,
  deltaFieldNameOf,
  deltaFormatOnOf,
  dimOf,
  durationOf,
  easingOf,
  gapOf,
  groupedOf,
  groupFieldNameOf,
  headerOf,
  heightOf,
  hoverOnOf,
  labelsOnOf,
  labelFieldNameOf,
  labelFieldOf,
  labelUpperOf,
  legendOnOf,
  loaderTypeOf,
  loadingOf,
  nameOf,
  popupOnOf,
  paintedRowsOf,
  radiusOf,
  rendererOf,
  replayKeyOf,
  rowsOf,
  seriesAnimOf,
  shareRootOf,
  setIdOf,
  titleOnOf,
  treemapCode,
  TREEMAP_CONFIG,
  valueFieldNameOf,
  valueFieldOf,
  valueFormatOnOf,
} from "./treemapPlayground";

/**
 * The Treemap stage.
 *
 * A treemap is the one chart in the kit whose geometry has no scale behind it: the plot box is
 * divided among the readings directly, and every pixel the reader can check comes out of that
 * division. So every number below is read back out of the painted document after the kit has drawn
 * it — the tiles' own `rect`s, the header bands, the text inside the tiles, the chip the legend
 * writes and the card the pointer raises — and set against the arithmetic `treemapFixture.ts`
 * restates from `squarifyArea` and `computeTreemapLayout`. Where the two disagree, the page says so
 * in the sentence the reader is shown, which is how the fourteen-pixel header band and the inert
 * `animation` prop ended up written down instead of smoothed over.
 */

const px = (value: number): string => String(Math.round(value));

const pct = (value: number): string => `${Math.round(value * 100)}%`;

/** A list of names the way a reader wants it: quoted, comma'd, and short. */
const quoteAll = (words: string[], max = 4): string => {
  const shown = words.slice(0, max).map((word) => `“${word}”`);
  return words.length > max
    ? `${shown.join(", ")} and ${words.length - max} more`
    : shown.join(", ");
};

const Stage = ({ state, data }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;
  const animate = animateOf(state);
  const animation = animate
    ? (() => {
        const asked: Record<string, string | number> = {};
        const type = animTypeOf(state);
        if (type !== "grow") asked.type = type;
        const easing = easingOf(state);
        if (easing !== "linear") asked.easing = easing;
        const duration = durationOf(state);
        if (duration !== 1000) asked.duration = duration;
        return Object.keys(asked).length > 0 ? asked : undefined;
      })()
    : false;

  const rows = (data.rows as TileRow[] | undefined) ?? paintedRowsOf(state);
  const colours = data.colours as string[] | undefined;
  const trend = data.guest as { x: number; y: number }[] | undefined;

  // The readings the layout is actually handed, after the reader's choice of field.
  const readings = rows.map((row) => {
    const mode = valueFieldOf(state);
    if (mode === "weight") return row.weight;
    if (mode === "missing") return 0;
    return row.value;
  });

  const [, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const plotRef = useRef<HTMLSpanElement | null>(null);
  const tileRef = useRef<HTMLSpanElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const headerRef = useRef<HTMLSpanElement | null>(null);
  const cardRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);
  const entranceRef = useRef<HTMLSpanElement | null>(null);
  const loaderRef = useRef<HTMLSpanElement | null>(null);
  const firstTilesRef = useRef<{ count: number; scales: number[] } | null>(null);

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
    firstTilesRef.current = null;
  }, [replayKeyOf(state)]);

  useEffect(() => {
    const root = chartRef.current;
    if (!root) return;
    const tiles = tileGroupsOf(root);
    const rects = tiles.map((tile) => rectOf(tile)).filter((r) => r !== null);
    const fills = tiles.map((tile) => fillOf(tile));
    const bands = bandRectsOf(root);
    const headerGroups = Array.from(
      root.querySelectorAll("g[data-chart-series] > g:not([opacity])"),
    );
    const plot = root.querySelector(PLOT_SELECTOR);
    const area = root.querySelector("rect[fill='transparent']");
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const overlay = root.querySelector(LOADER_SELECTOR);
    const card = cardOf(root);
    const chips = chipsOf(root);

    const gap = gapOf(state);
    const radius = radiusOf(state);
    const grouped = groupedOf(state);
    const askedHeader = headerOf(state);
    const total = layoutTotalOf(readings);
    const groupCount = new Set(rows.map((row) => row.group ?? "")).size;
    const biggestValue = readings.length > 0 ? Math.max(...readings) : 0;
    const box = area
      ? {
          x: Number(area.getAttribute("x") ?? 0),
          y: Number(area.getAttribute("y") ?? 0),
          width: Number(area.getAttribute("width") ?? 0),
          height: Number(area.getAttribute("height") ?? 0),
        }
      : null;

    // ── The first frame of this entrance, kept for the last paragraph ────────
    // The frame the chart mounts with holds nothing at all — the stagger has not
    // started — so the snapshot waits for the first frame that has tiles in it.
    if (firstTilesRef.current === null && renderer === "svg" && tiles.length > 0) {
      firstTilesRef.current = {
        count: tiles.length,
        scales: tiles.map((tile) => opacityOf(tile)),
      };
    }

    const paintedTotal = rects.reduce((sum, rect) => sum + areaOf(rect), 0);

    if (plotRef.current) {
      plotRef.current.textContent = skeleton
        ? `the loader stands where the plot was: the root renders a skeleton in place of the <svg> or <canvas> itself, so the box, the ${
            rects.length
          } tiles, the bands and the names are all absent together — not hidden, not painted over, simply never rendered while the flag is up`
        : !plot
            ? "no plot element in the document"
            : !box && renderer === "canvas"
              ? `the kit drew a <canvas> named “${
                  plot.getAttribute("aria-label") ?? "with no accessible name"
                }” and ${rows.length} rows were handed to it, and there is no box in the document at all: the canvas is one bitmap, the plot box exists only inside the draw function, and the rect that witnesses it in the svg path is not painted because there is no svg to paint it in`
              : !box
                ? `the kit drew a <${plot.tagName.toLowerCase()}> and ${rows.length} rows were handed to it, but nothing lies over the plot to witness the box the grid was cut inside — that rect belongs to the hover layer, so with the layer off there is nothing in the document to measure a tile against`
            : `the kit drew a <${plot.tagName.toLowerCase()}>${
                plot.getAttribute("aria-label")
                  ? ` named “${plot.getAttribute("aria-label")}”`
                  : " with no accessible name"
              } on a plot box the hover rect measures ${px(box.width)} × ${px(
                box.height,
              )}, which the engine divides among ${rows.length} readings summing to ${px(
                total,
              )}${
                grouped
                  ? `, after cutting the box among the regions by their own totals and taking a band off the top of each`
                  : ""
              } — the largest reading, ${px(
                biggestValue,
              )}, is owed ${px(
                expectedAreaOf(biggestValue, readings, box),
              )} px² of it before the gap touches it, and the ${
                rects.length
              } tiles lying in the document cover ${px(paintedTotal)} px² of the ${px(
                box.width * box.height,
              )} px² on offer, ${pct(
                paintedTotal / Math.max(1, box.width * box.height),
              )} of it${
                gap > 0
                  ? ` — what is missing is the gap, which the series shaves half a gap off every side of the painted rect rather than out of the layout the hit test is handed`
                  : " — with the gap at nought the painted tiles fill the box edge to edge"
              }${
                radius > 0
                  ? `, and the corners are struck at ${px(
                      Math.min(
                        ...rects.map((rect) => clampedRadiusOf(radius, rect)),
                      ),
                    )} px rather than the ${px(radius)} asked for, because the radius is clamped to half the smaller side of the tile it rounds`
                  : ""
              }`;
    }

    if (tileRef.current) {
      if (renderer === "canvas") {
        tileRef.current.textContent =
          "the canvas painter keeps no tile in the document: the series registers one draw function and returns nothing to the tree, so there is nothing here to measure a tile against";
      } else if (rects.length === 0) {
        tileRef.current.textContent =
          rows.length === 0
            ? NOTHING_PAINTED
            : `${NOTHING_PAINTED} although ${rows.length} rows were handed over: the box is divided by the sum of the readings, and a sum of ${px(
                total,
              )} leaves the engine nothing to divide, so every rect comes back at zero and the painter drops a tile with no area before it ever reaches the tree`;
      } else {
        const areas = rects.map((rect) => areaOf(rect));
        const biggest = areas.indexOf(Math.max(...areas));
        const ordered = layoutOrderOf(rows).map((i) => readings[i] ?? 0);
        // The layout sorts the readings descending before it cuts and hands the rects back in data
        // order, so the largest reading sits in the corner the algorithm starts at rather than
        // where its row happened to arrive.
        const firstCorner = rects.reduce(
          (best, rect, i) => (rect.x + rect.y < rects[best].x + rects[best].y ? i : best),
          0,
        );
        const missing = rows.length - rects.length;
        const share = shareReadingOf(rects, ordered);
        tileRef.current.textContent = `${rects.length} tiles in the document${
          missing > 0
            ? ` of ${rows.length} rows — ${missing} ${
                missing === 1 ? "row was" : "rows were"
              } laid out and then dropped, because a reading of nought is given a rect with no area and the painter skips it rather than painting a line`
            : ""
        }; the tile nearest the corner the layout starts at covers ${px(
          areas[firstCorner] ?? 0,
        )} px², ${
          firstCorner === biggest ? "which is" : "less than the " + px(areas[biggest] ?? 0) + " px² of"
        } the largest tile in the grid${
          ordered.length > 0
            ? `, and it is the region's largest reading, ${px(ordered[firstCorner] ?? 0)}, that the cut put there — the layout sorts the readings before it divides them and hands the rects back in the order the rows arrived`
            : ""
        }${
          share
            ? `; the widest gap between a reading's share of the sum and its tile's share of the painted grid is ${pct(
                share.worst,
              )}, at “${paintedLabelOf(tiles[share.index]) || "the unnamed tile"}”, which is what the gap and, here, the header bands take off the top of each region`
            : ""
        }`;
      }
    }

    if (labelRef.current) {
      const centre = Array.from(
        root.querySelectorAll("text[font-size='11'][font-weight='500']"),
      ).map((node) => textOf(node));
      const titles = Array.from(
        root.querySelectorAll("text[font-size='11'][font-weight='600']"),
      ).map((node) => textOf(node));
      const corners = Array.from(
        root.querySelectorAll("text[font-size='10'][font-weight='500']"),
      ).map((node) => textOf(node));
      const pills = Array.from(
        root.querySelectorAll("text[font-size='9'][font-weight='600']"),
      ).map((node) => textOf(node));
      const askedLabels = labelsOnOf(state);
      const corner = cornerOnOf(state);
      const tooSmall = rects.filter((rect) => !carriesLabel(rect)).length;
      const tooSmallCorner = rects.filter((rect) => !carriesCorner(rect)).length;
      labelRef.current.textContent = !askedLabels
        ? `no tile is named: the flag was pushed down, which a treemap does not do on its own — the kit's default is to name every tile that has room for a name`
        : corner
          ? `${corners.length} corner figures and ${titles.length} corner titles among ${rects.length} tiles${
              pills.length > 0
                ? `, ${pills.length} of them with a pill — “${pills[0]}”${
                    pills.length > 1 ? ` among them “${pills[pills.length - 1]}”` : ""
                  }, each a 14 px strip of ${PILL_UP_FILL} or its red twin with the arrow drawn by the painter and the number written by ${
                    deltaFormatOnOf(state)
                      ? "the caller's formatter, which is handed the signed reading — a formatter that keeps the sign prints a minus next to the arrow the painter already drew"
                      : "the default, which strips the sign and bolts a percent sign on, leaving the arrow to carry the direction alone"
                  }`
                : deltaFieldNameOf(state)
                  ? ", and no pill anywhere, because a pill is bought by a signed reading and every row in this set either has none or has exactly nought"
                  : ""
            }; the corner layout asks for more room than a plain name does — ${CORNER_MIN_WIDTH} px by ${CORNER_MIN_HEIGHT} px — and ${tooSmallCorner} ${
              tooSmallCorner === 1 ? "tile" : "tiles"
            } here fail it, which drops the title, the figure and the pill together rather than shrinking them`
          : `${centre.length} names painted inside ${rects.length} tiles, at ${LABEL_MIN_WIDTH} px by ${LABEL_MIN_HEIGHT} px the smallest tile the painter will name${
              tooSmall > 0
                ? `, and ${tooSmall} ${tooSmall === 1 ? "tile is" : "tiles are"} under that so they stand unnamed — the name is dropped rather than clipped or shrunk, which is why a long thin strip of a tile can be an anonymous one`
                : ""
            }${
              labelUpperOf(state)
                ? ", and the caller's formatter has them in capitals, which is the only place the caller can change the way a tile is spelled"
                : ""
            }`;
    }

    if (headerRef.current) {
      const names = headerGroups.map((g) => textOf(g));
      if (!grouped) {
        headerRef.current.textContent = `no bands at all: the rows carry no grouping field, so the whole plot is one region and the kit cuts a band only when there is more than one region to tell apart — the ${px(
          askedHeader,
        )} px on the series is read by nothing in that case`;
      } else if (bands.length === 0) {
        headerRef.current.textContent = `${groupCount} regions were handed over and no band was cut at all: the engine cuts one only when there is more than one region, and then clamps it to half the region's own height — so at ${px(
          askedHeader,
        )} px against regions this short there is nothing left to paint`;
      } else {
        // The body of a region begins where the engine's band ends, so the tiles' own top edges say
        // how much of the asked height survived the clamp to half the region.
        const kept = bands.map((band) => {
          const inside = rects.filter(
            (rect) =>
              rect.x + 0.5 >= band.x &&
              rect.x <= band.x + band.width &&
              rect.y >= band.y - 1,
          );
          const top = inside.length > 0 ? Math.min(...inside.map((rect) => rect.y)) : band.y;
          return top - band.y - gap / 2;
        });
        const keptWorst = Math.max(...kept);
        headerRef.current.textContent = `${bands.length} bands, ${quoteAll(
          names,
        )}, each struck at ${px(
          bands[0]?.height ?? 0,
        )} px — the painter's own ${PAINTED_HEADER_HEIGHT} px however many were asked for — while the tiles beneath the tallest of them start ${px(
          keptWorst,
        )} px below the top of its region against the ${px(
          askedHeader,
        )} px the series was handed, which is the engine's own figure after it clamps a band to half the region it is cut from${
          keptWorst < askedHeader - 1
            ? `; the ask was more than the region could give, and the clamp took it`
            : ""
        }, and the words in the strip are the caller's group values pushed through toUpperCase with no locale, so a group spelled with a sharp s comes back as SS`;
      }
    }

    if (cardRef.current) {
      if (!popupOnOf(state)) {
        cardRef.current.textContent =
          "no card was asked for, so the pointer answers with nothing at all: the tile still takes a stroke, and that is the whole reply";
      } else if (!card) {
        cardRef.current.textContent = hoverOnOf(state)
          ? `the card is waiting on the pointer — it prints the answered tile's own label as its heading and one row under it, named after the series rather than after the tile, so every tile in this chart would answer with “${nameOf(
              state,
            )}”`
          : "there is no rect over the plot to catch a pointer without the hover layer, so no card can ever stand, and the answered tile never takes its stroke either";
      } else {
        const dot = card.rows[0]?.colour ?? "";
        const tileFill = fills[0] ?? "";
        cardRef.current.textContent = `the card is standing: “${card.header}” over ${card.rows.length} ${
          card.rows.length === 1 ? "row" : "rows"
        } reading ${card.rows
          .map((row) => `“${row.name}” ${row.value}`)
          .join(", ")}, and the dot beside it is ${dot || "colourless"} while the tile under the pointer is ${
          tileFill || "colourless"
        } — the row's colour is the series' own resolved colour, not the tile's fill, so in palette mode the card matches none of the tiles it is describing`;
      }
    }

    if (legendRef.current) {
      if (!legendOnOf(state)) {
        legendRef.current.textContent = "no legend asked for, so nothing to press";
      } else if (chips.length === 0) {
        legendRef.current.textContent =
          "the legend has nothing to list: the chip is made from the series the root registered, one per series, and there is no series registered to make one from";
      } else {
        const pressed = chips.filter((chip) => chip.pressed === "true").length;
        legendRef.current.textContent = `${chips.length} chip${
          chips.length === 1 ? "" : "s"
        }, one for the series rather than one per tile — “${chips[0]?.name}” struck as ${
          chips[0]?.swatch === "rect"
            ? "a small filled bar"
            : chips[0]?.swatch === "circle"
              ? "a dot"
              : "a thin line"
        } in ${chips[0]?.colour || "no colour"}, ${pressed} of ${
          chips.length
        } still raised; a treemap is a single series, so pressing it takes every tile at once and the bands stay standing, and the colour of the chip is the series' resolved colour rather than any of the ${
          new Set(fills).size
        } fills the tiles are actually wearing`;
      }
    }

    if (pointerRef.current) {
      const unhit = rows.length - rects.length;
      if (!hoverOnOf(state)) {
        pointerRef.current.textContent =
          "the hover layer is off, so the root never mounts the rect that catches the pointer: no tile can be answered, and the hit test the engine cut is unreachable";
      } else if (renderer === "canvas") {
        pointerRef.current.textContent =
          "the pointer is caught by the canvas element itself rather than by a rect laid over the plot, so the same hit test runs against the same layout rects — and nothing about the answer can be read back, because the tiles exist only as strokes of a brush inside one draw function";
      } else if (rects.length === 0) {
        pointerRef.current.textContent =
          "there is nothing under the plot to answer: the hit test skips a rect with no area, and every rect here has none";
      } else {
        const stroke = tiles.some((tile) => {
          const rect = tile.querySelector("rect");
          return rect?.getAttribute("stroke") === HOVER_STROKE_LIGHT;
        });
        pointerRef.current.textContent = `${rects.length} rects the hit test can answer out of ${rows.length} rows, tested against the layout rather than the paint — which means the ${px(
          gap,
        )} px gutter between two tiles lies inside one of them and answers for it, whatever the eye says about a pointer sitting in the gap${
          unhit > 0
            ? `, and ${unhit} ${unhit === 1 ? "row has" : "rows have"} no area at all, where the engine steps over the tile and answers nothing`
            : ""
        }; the answered tile is ringed in ${HOVER_STROKE_LIGHT} at 1.5 px${
          stroke ? " — and one is ringed right now" : ""
        }`;
      }
    }

    if (entranceRef.current) {
      const first = firstTilesRef.current;
      const now = tiles.map((tile) => opacityOf(tile));
      const arrived = now.filter((value) => Math.abs(value - 1) < 0.001).length;
      const midScale =
        first !== null &&
        first.scales.some((value) => Math.abs(value - 1) > 0.001);
      const asked = animate;
      const seriesAsked = seriesAnimOf(state) !== "kit";
      entranceRef.current.textContent = !asked
        ? `the root was handed no entrance, so the tiles appear as they settle: ${
            rects.length
          } tiles at full opacity in the first frame, the same picture the last frame holds${
            seriesAsked
              ? " — and the series-level prop the reader also asked for changes nothing either way, because the series never reads it"
              : ""
          }`
        : renderer === "canvas"
          ? "canvas keeps nothing to measure an entrance against — the same stagger runs, on the same clock, in a draw function no test can see into"
          : first === null || first.count === 0
            ? "nothing was painted to grow"
            : `the first frame held ${first.count} of ${rows.length} tiles${
                midScale
                  ? `, each drawn at ${arrivalWord(first.scales)} of its own size, since the stagger spreads the root's one clock across the tiles by layout position — every tile is late by ${px(
                      STAGGER_STEP * 1000,
                    )} ms of a clock that runs ${px(
                      durationOf(state),
                    )} ms at ${STAGGER_RATE}× and takes ${px(
                      STAGGER_SPAN * 1000,
                    )} ms of its own, so a tile past index ${Math.floor(
                      (durationOf(state) / 1000) *
                        (STAGGER_RATE / STAGGER_STEP) -
                        STAGGER_SPAN / STAGGER_STEP,
                    )} is still arriving when the clock stops, and a tile below ${STAGGER_MIN} of its own progress is left out of the document rather than drawn invisible`
                  : ", and every one of them already at full size, which is what a settled picture looks like from the first frame"
              }; ${arrived} of ${rects.length} are settled now${
                seriesAsked
                  ? `, and the entrance the series itself was asked for is read by nobody — the descriptor carries it and the painter never asks, so only the root's clock decides any of this`
                  : ""
              }`;
    }

    if (loaderRef.current) {
      if (!loadingOf(state)) {
        loaderRef.current.textContent = "no loader asked for, so the chart answers for itself";
      } else if (skeleton) {
        loaderRef.current.textContent = `the skeleton is standing where the chart was: the root is replaced, so ${
          rects.length
        } tiles are gone from the document together with the box, the bands and the names, and the same flag takes the title above the plot and the chip over it as well — nothing of the picture, and nothing of its labelling, is left behind to be measured`;
      } else if (overlay) {
        loaderRef.current.textContent = `the ${loaderTypeOf(
          state,
        )} lies over the chart while the chart keeps painting underneath: ${
          rects.length
        } tiles are still in the document under it, because only the skeleton takes the root out of the tree`;
      } else {
        loaderRef.current.textContent = `the chart says it is loading and no loader is in the document — the root's own busy box is what is there, and the tiles are still standing under it`;
      }
    }
  });

  const colour = colorOf(state);
  // `data.colours` is what the Code view declares; the fills the tiles are
  // handed come from the state alone, so the two are checked against each other
  // rather than one standing in for the other.
  const colourList = colorsOf(state);
  if (colourList !== undefined && colours !== undefined && colourList.join("|") !== colours.join("|")) {
    throw new Error("the fills the stage paints and the snippet declares are two different lists");
  }
  const fnProp = colourFnPropOf(state);
  const guestRows = trend ?? [{ x: 0, y: 4 }, { x: 1, y: 9 }, { x: 2, y: 6 }];
  const seriesAnimation = seriesAnimOf(state);

  return (
    <div className="flex w-full flex-col gap-3" {...{ [STAGE_ATTR]: "true" }}>
      <div ref={chartRef} className="w-full max-w-4xl">
        <Root
          key={replayKeyOf(state)}
          height={heightOf(state)}
          ariaLabel={CHART_ARIA}
          animation={animation}
          loading={loadingOf(state) || undefined}
          loaderType={loaderTypeOf(state) as "skeleton" | "spinner" | "progress"}
          {...(dimOf(state) === "kit"
            ? {}
            : { hoverDim: dimOf(state) === "faint" ? 0.4 : 0.05 })}
        >
          {titleOnOf(state) ? (
            <Chart.Title
              title="Land held, by category"
              subtitle="the painted area is the reading"
            />
          ) : null}
          <Chart.Treemap
            data={rows}
            name={nameOf(state)}
            {...(labelFieldNameOf(state)
              ? { categoryField: labelFieldNameOf(state) as string }
              : labelFieldOf(state) === "fn"
                ? {
                    categoryField: (item: unknown) =>
                      (item as TileRow).name.toLowerCase(),
                  }
                : {})}
            {...(valueFieldNameOf(state)
              ? { valueField: valueFieldNameOf(state) as string }
              : {})}
            {...(groupFieldNameOf(state)
              ? { groupField: groupFieldNameOf(state) as string }
              : {})}
            {...(deltaFieldNameOf(state)
              ? { deltaField: deltaFieldNameOf(state) as string }
              : {})}
            {...(labelUpperOf(state)
              ? { labelFormat: (label: string) => label.toUpperCase() }
              : {})}
            {...(valueFormatOnOf(state)
              ? { valueLabelFormat: (value: number) => `${value.toFixed(2)} ha` }
              : {})}
            {...(deltaFormatOnOf(state)
              ? { deltaFormat: (value: number) => `${value.toFixed(1)} pts` }
              : {})}
            {...(colour === undefined ? {} : { color: colour })}
            {...(colourList === undefined ? {} : { colors: colourList })}
            {...(fnProp === null
              ? {}
              : fnProp === "color"
                ? {
                    color: ((item: unknown) =>
                      (item as TileRow).value >= 20
                        ? "#0f766e"
                        : "#b45309") as unknown as string,
                  }
                : {
                    colorAccessor: (item: unknown) =>
                      (item as TileRow).value >= 20 ? "#0f766e" : "#b45309",
                  })}
            {...(labelsOnOf(state) ? {} : { showLabels: false })}
            {...(cornerOnOf(state) ? { valueLabels: true } : {})}
            gap={gapOf(state)}
            cornerRadius={radiusOf(state)}
            {...(groupedOf(state) ? { groupHeaderHeight: headerOf(state) } : {})}
            {...(seriesAnimation === "kit"
              ? {}
              : seriesAnimation === "off"
                ? { animation: false as const }
                : { animation: seriesAnimation === "grow" ? ("grow" as const) : ("fade" as const) })}
          />
          {shareRootOf(state) ? (
            <Chart.Line data={guestRows} name="Trend" categoryXField="x" valueYField="y" />
          ) : null}
          {legendOnOf(state) ? <Chart.Legend /> : null}
          {popupOnOf(state) && hoverOnOf(state) ? <Chart.Tooltip /> : null}
          {hoverOnOf(state) ? <Chart.Hover /> : null}
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [PLOT_REPORT_ATTR]: "true" }} ref={plotRef}>
          what the kit drew
        </span>
        .{" "}
        <span {...{ [TILE_REPORT_ATTR]: "true" }} ref={tileRef}>
          how the box was divided
        </span>
        .{" "}
        <span {...{ [LABEL_REPORT_ATTR]: "true" }} ref={labelRef}>
          what the tiles are called
        </span>
        .{" "}
        <span {...{ [HEADER_REPORT_ATTR]: "true" }} ref={headerRef}>
          the bands between the regions
        </span>
        .{" "}
        <span {...{ [CARD_REPORT_ATTR]: "true" }} ref={cardRef}>
          what the card says
        </span>
        .{" "}
        <span {...{ [LEGEND_REPORT_ATTR]: "true" }} ref={legendRef}>
          the chip says
        </span>
        .{" "}
        <span {...{ [POINTER_REPORT_ATTR]: "true" }} ref={pointerRef}>
          what the pointer can reach
        </span>
        .{" "}
        <span {...{ [ENTRANCE_REPORT_ATTR]: "true" }} ref={entranceRef}>
          how the grid grew in
        </span>
        .{" "}
        <span {...{ [LOADER_REPORT_ATTR]: "true" }} ref={loaderRef}>
          what the loader covers
        </span>
        .
      </p>
    </div>
  );
};

/** How far the tiles had grown in the frame the stage caught, in the reader's words. */
const arrivalWord = (scales: number[]): string => {
  const lowest = Math.min(...scales);
  const shown = ARRIVAL_SCALE + (1 - ARRIVAL_SCALE) * lowest;
  return `${Math.round(shown * 100)}%`;
};

export function TreemapChartPlayground() {
  const playground = usePlayground(TREEMAP_CONFIG);
  const state = playground.state;
  const renderer = rendererOf(state);
  const loaded = loadingOf(state);
  const grouped = groupedOf(state);
  const corner = cornerOnOf(state);
  const set = setIdOf(state);

  return (
    <Playground
      playground={playground}
      code={treemapCode}
      preview={Stage}
      filename={TREEMAP_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          <span>{HINT_LEAD}</span>
          <span>{HINT_TILES}</span>
          <span>{HINT_ORDER}</span>
          <span>{HINT_LABELS}</span>
          {corner && <span>{HINT_CORNER}</span>}
          {grouped && <span>{HINT_HEADER}</span>}
          {grouped && (
            <span>
              The {GROUP_WORD.toLowerCase()} values are the caller's own, and the kit only ever
              shouts them: the band is the value at <C>toUpperCase()</C>, drawn at a fixed ten
              pixels so a long group name runs out of the strip rather than out of the region.
            </span>
          )}
          <span>{HINT_COLOUR}</span>
          {coloursOf(state) === "accessor" && (
            <span>
              The prop named for a per-tile fill is declared on the interface and read by nothing:
              the descriptor's callback is filled from <C>color</C>, so handing the callback to{" "}
              <C>colorAccessor</C> leaves the tiles exactly as the palette had them.
            </span>
          )}
          {coloursOf(state) === "tone" && (
            <span>
              A tone name is not resolved for a tile: the fill is the caller's string handed
              straight to the canvas, so the chip beside the chart shows the theme's rose while the
              tiles take whatever the browser makes of the word.
            </span>
          )}
          <span>{HINT_CARD}</span>
          <span>{HINT_LEGEND}</span>
          <span>{HINT_POINTER}</span>
          <span>{HINT_ENTRANCE}</span>
          {loaded && <span>{HINT_LOADING}</span>}
          {renderer === "canvas" && <span>{HINT_CANVAS}</span>}
          {shareRootOf(state) && (
            <span>
              A line series in the same root takes the pointer away from the tiles entirely: the
              root only asks the treemap's hit test when nothing cartesian is mounted beside it.
            </span>
          )}
          <span>
            {rowsOf(state).length === 0
              ? "No rows were handed over, and the root says so."
              : `The ${set} set is the one the chart is painted with and the one the Code view declares, so the picture and the snippet cannot drift apart.`}
          </span>
        </span>
      }
    />
  );
}

export default TreemapChartPlayground;
