import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  ARRIVAL_FLOOR,
  MATRIX_SETS,
  ARRIVAL_SCALE,
  CARD_REPORT_ATTR,
  cellGroupsOf,
  cellProgressOf,
  CHART_ARIA,
  chipsOf,
  COL_LABEL_HEIGHT,
  contrastWord,
  ENTRANCE_REPORT_ATTR,
  GRID_REPORT_ATTR,
  EMPTY_SLOT_FILL,
  HOVER_STROKE,
  KIT_STOPS,
  fillForOf,
  formattedWordOf,
  gutterOf,
  hexOf,
  HEATMAP_FILENAME,
  HINT_CARD,
  HINT_ENTRANCE,
  HINT_GUTTER,
  HINT_LEAD,
  HINT_LOADING,
  HINT_NULLS,
  HINT_ORDER,
  HINT_PILL,
  HINT_POINTER,
  HINT_RAMP,
  HINT_RANGE,
  HINT_WORDS,
  LEGEND_HEIGHT,
  LEGEND_REPORT_ATTR,
  LOADER_REPORT_ATTR,
  LOADER_SELECTOR,
  NOTHING_PAINTED,
  opacityOf,
  PANEL_HINT_ATTR,
  PILL_AMBER,
  PILL_RED,
  PILL_REPORT_ATTR,
  pillGroupsOf,
  pillWidthOf,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  POINTER_REPORT_ATTR,
  RAMP_REPORT_ATTR,
  rampStopsOf,
  rectOfCell,
  ROW_WORD_SELECTOR,
  sampleStops,
  SKELETON_SELECTOR,
  STAGE_ATTR,
  TIER_WORD_SELECTOR,
  textOf,
  tickWordOf,
  tierWordOf,
  VALUE_WORD_SELECTOR,
  WORDS_REPORT_ATTR,
  WORD_MIN_HEIGHT,
  WORD_MIN_WIDTH,
  bareWordOf,
  cardFigureOf,
  cardOf,
  hoverRectOf,
  numberAttrOf,
  seriesGroupOf,
  attrOf,
  type CardReading,
} from "./heatmapFixture";
import {
  animateOf,
  animationOf,
  animTypeOf,
  ariaOf,
  axesListsOf,
  chipOnOf,
  colFieldNameOf,
  cardFormatOnOf,
  cardOnOf,
  cellKeyOf,
  colLabelsOnOf,
  dimValueOf,
  durationOf,
  emptyGridOf,
  guestOnOf,
  domainOf,
  gapOf,
  gridOf,
  gutterAskedOf,
  handedAxesOf,
  heightOf,
  hoverOnOf,
  loaderTypeOf,
  loadingOf,
  mountedCellsOf,
  nameOf,
  nullFillOf,
  rangeModeOf,
  pillListOf,
  rangeOf,
  replayKeyOf,
  rendererOf,
  legendOnOf,
  radiusOf,
  rowFieldNameOf,
  rowFnOf,
  rowLabelsOnOf,
  setOf,
  seriesAnimOf,
  stopsListOf,
  tierAskedOf,
  titleOnOf,
  ticksOf,
  valueFieldNameOf,
  valueFormatOnOf,
  valueLabelsOnOf,
  HEATMAP_CONFIG,
  heatmapCode,
} from "./heatmapPlayground";

/**
 * The Heatmap stage.
 *
 * A heatmap has no scale behind it: the grid, the ramp and the centre words all come out of the cells
 * themselves, so every figure below is read back out of the painted document after the kit has drawn
 * it — the cell rects, the words inside them, the eleven stops of the legend's gradient, the pill
 * groups, the chip and the card the pointer raises — and set against what `heatmapFixture.ts`
 * restates from `computeHeatmapCells`, `computeHeatmapLayout` and `sampleColorStops`.
 *
 * Two of those readings are the reason this page exists. The first is that a cell is coloured by its
 * own value against the *range the descriptor carries*, whose low end the engine pins to nought
 * whenever the matrix is entirely positive — so the palest colour in the ramp belongs to a reading no
 * cell in the grid has. The second is that the card names its row after the series, not after the
 * row, and colours its dot after the series too, so a cell described by the card matches none of the
 * colours the picture is wearing.
 */

const px = (value: number): string => String(Math.round(value));

const near = (a: number, b: number, tolerance = 0.51): boolean => Math.abs(a - b) <= tolerance;

const quote = (word: string): string => `“${word}”`;

const plural = (count: number, one: string, many = `${one}s`): string =>
  `${count} ${count === 1 ? one : many}`;

const Stage = ({ state, data }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;
  const animation = animationOf(state);

  // `data.cells` is what the Code view declares; the cells painted come from the state. Both are
  // handed to the kit, and the two are checked against each other below rather than one standing in
  // for the other.
  const declared = data.cells as Record<string, unknown>[] | undefined;
  const handed = declared ?? mountedCellsOf(state);

  const grid = gridOf(state);
  const [rampLow, rampHigh] = rangeOf(state);
  const stops = stopsListOf(state);
  const span = rampHigh - rampLow || 1;
  const gap = gapOf(state);
  const radius = radiusOf(state);
  const lists = axesListsOf(state);
  const isKitStops =
    stops.length === KIT_STOPS.length && stops.every((stop, i) => stop === KIT_STOPS[i]);
  const nullFill = nullFillOf(state);
  const askedTier = tierAskedOf(state);
  const legendAsked = legendOnOf(state);
  const wantValueWords = valueLabelsOnOf(state);
  const ticks = ticksOf(state);
  const pillsAsked = pillListOf(state);
  const seriesName = nameOf(state);
  const dim = dimValueOf(state);

  const gutterAsked = gutterAskedOf(state);
  const gutter = gutterOf(grid.rows, rowLabelsOnOf(state), gutterAsked);

  const [, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const plotRef = useRef<HTMLSpanElement | null>(null);
  const gridRef = useRef<HTMLSpanElement | null>(null);
  const rampRef = useRef<HTMLSpanElement | null>(null);
  const wordsRef = useRef<HTMLSpanElement | null>(null);
  const cardRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const entranceRef = useRef<HTMLSpanElement | null>(null);
  const loaderRef = useRef<HTMLSpanElement | null>(null);
  const firstCellsRef = useRef<{ count: number; faint: number; scaling: number } | null>(null);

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
    firstCellsRef.current = null;
  }, [replayKeyOf(state)]);

  useEffect(() => {
    const root = chartRef.current;
    if (!root) return;
    const cells = cellGroupsOf(root);
    const rects = cells.map((cell) => rectOfCell(cell));
    const group = seriesGroupOf(root);
    const plot = root.querySelector(PLOT_SELECTOR);
    const witness = hoverRectOf(root);
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const overlay = root.querySelector(LOADER_SELECTOR);
    const card: CardReading | null = cardOf(root);
    const chips = chipsOf(root);
    const pillGroups = pillGroupsOf(root);
    const rampStops = rampStopsOf(root);
    const valueWords = Array.from(root.querySelectorAll(VALUE_WORD_SELECTOR)).map(textOf);
    const tierWords = Array.from(root.querySelectorAll(TIER_WORD_SELECTOR)).map(textOf);
    const rowWords = Array.from(root.querySelectorAll(ROW_WORD_SELECTOR)).map(textOf);
    const colWords = Array.from(
      root.querySelectorAll("text[dominant-baseline='hanging'][font-size='11']"),
    ).map(textOf);
    const tickWords = Array.from(
      root.querySelectorAll("text[dominant-baseline='hanging'][font-size='10']"),
    ).map(textOf);
    const stroke = rects.some(
      (rect) => attrOf(rect, "stroke") === HOVER_STROKE && attrOf(rect, "stroke-width") === "1.5",
    );

    const box = witness
      ? {
          x: Number(witness.getAttribute("x") ?? 0),
          y: Number(witness.getAttribute("y") ?? 0),
          width: Number(witness.getAttribute("width") ?? 0),
          height: Number(witness.getAttribute("height") ?? 0),
        }
      : null;

    // The grid the painter walks, cell by cell, in the row-major order the kit uses.
    const expectedCells = grid.cells.map((cell, idx) => {
      const r = Math.floor(idx / Math.max(grid.cols.length, 1));
      const c = idx % Math.max(grid.cols.length, 1);
      const cellW = box ? Math.max(box.width - gutter, 1) / Math.max(grid.cols.length, 1) : 0;
      const bottom =
        (colLabelsOnOf(state) ? COL_LABEL_HEIGHT : 0) + (legendAsked ? LEGEND_HEIGHT : 0);
      const cellH = box
        ? Math.max(box.height - bottom, 1) / Math.max(grid.rows.length, 1)
        : 0;
      const x = box ? box.x + gutter + c * cellW + gap / 2 : 0;
      const y = box ? box.y + r * cellH + gap / 2 : 0;
      const w = cellW - gap;
      const h = cellH - gap;
      const fill =
        cell.value === null ? nullFill ?? EMPTY_SLOT_FILL : fillForOf(cell.value, rampLow, rampHigh, stops);
      const room = w > WORD_MIN_WIDTH && h > WORD_MIN_HEIGHT;
      return {
        r,
        c,
        x,
        y,
        w,
        h,
        value: cell.value,
        fill,
        room,
        word:
          wantValueWords && cell.value !== null && room
            ? valueFormatOnOf(state)
              ? formattedWordOf(cell.value)
              : bareWordOf(cell.value)
            : null,
        tier:
          askedTier && wantValueWords && cell.value !== null && room
            ? tierWordOf(cell.value)
            : null,
        rx: Math.min(radius, Math.max(w, 0) / 2, Math.max(h, 0) / 2),
      };
    });

    const misaligned = expectedCells.filter((want, i) => {
      const rect = rects[i];
      if (!rect) return true;
      const x = numberAttrOf(rect, "x") ?? -1;
      const y = numberAttrOf(rect, "y") ?? -1;
      const w = numberAttrOf(rect, "width") ?? -1;
      const fill = (attrOf(rect, "fill") ?? "").toLowerCase();
      return (
        !near(x, want.x) ||
        !near(y, want.y) ||
        !near(w, want.w) ||
        fill !== want.fill.toLowerCase()
      );
    });
    const wrongFill = expectedCells.filter((want, i) => {
      const fill = (attrOf(rects[i], "fill") ?? "").toLowerCase();
      return fill !== want.fill.toLowerCase();
    });
    const paintedFills = rects
      .map((rect) => (attrOf(rect, "fill") ?? "").toLowerCase())
      .filter((fill) => fill !== EMPTY_SLOT_FILL);
    const palest = sampleStops(stops, 0);
    const palestWorn = paintedFills.filter((fill) => fill === palest.toLowerCase()).length;
    const expectedWords = expectedCells.filter((cell) => cell.word !== null).length;
    const expectedTiers = expectedCells.filter((cell) => cell.tier !== null).length;
    const crowded = expectedCells.filter(
      (cell) => cell.value !== null && !cell.room,
    ).length;

    // ── The first frame of this entrance, kept for the last paragraph ────────
    if (
      firstCellsRef.current === null &&
      renderer === "svg" &&
      cells.length > 0 &&
      !loadingOf(state)
    ) {
      firstCellsRef.current = {
        count: cells.length,
        faint: cells.filter((cell) => {
          const value = Number(opacityOf(cell) ?? "1");
          return Number.isFinite(value) && value < 0.999;
        }).length,
        scaling: cells.filter((cell) => attrOf(cell, "transform") !== null).length,
      };
    }

    if (plotRef.current) {
      plotRef.current.textContent = skeleton
        ? `the loader stands where the plot was: with the skeleton variant the root is replaced outright, so the <svg>, the row words, the column words, the ramp and every cell are all absent together — not hidden, not painted over, simply never rendered while the flag is up`
        : !plot
          ? "no plot element in the document"
          : renderer === "canvas"
            ? `the kit drew a <canvas> named ${quote(
                plot.getAttribute("aria-label") ?? "with no accessible name",
              )} and ${plural(handed.length, "cell")} were handed to it, and there is no box, no cell and no word in the document at all: the canvas branch registers one draw function and returns nothing to the tree, so every figure below has nothing to be read from`
            : !box
              ? `the kit drew a <${plot.tagName.toLowerCase()}> named ${quote(
                  plot.getAttribute("aria-label") ?? "with no accessible name",
                )}, but nothing lies over the plot to witness the box the grid was cut inside — that rect belongs to the hover layer, so with the layer off there is nothing in the document to measure a cell against`
              : `the kit drew a <${plot.tagName.toLowerCase()}> named ${quote(
                  plot.getAttribute("aria-label") ?? "with no accessible name",
                )} over a plot the hover rect measures ${px(box.width)} × ${px(
                  box.height,
                )}, out of which the layout takes ${px(gutter)} for the row words on the left${
                  colLabelsOnOf(state) ? `, ${COL_LABEL_HEIGHT} for the column words under the grid` : ""
                }${
                  legendAsked ? ` and ${LEGEND_HEIGHT} for the ramp` : ""
                }, leaving ${px(Math.max(box.width - gutter, 1))} × ${px(
                  Math.max(
                    box.height -
                      (colLabelsOnOf(state) ? COL_LABEL_HEIGHT : 0) -
                      (legendAsked ? LEGEND_HEIGHT : 0),
                    1,
                  ),
                )} for ${plural(grid.rows.length, "row")} and ${plural(
                  grid.cols.length,
                  "column",
                  "columns",
                )} at ${px(expectedCells[0]?.w ?? 0) + px(gap)} × ${
                  px(expectedCells[0]?.h ?? 0) + px(gap)
                } each${
                  handedAxesOf(state)
                    ? ", and the categories were handed rather than derived, so this is the grid the reader asked for, not the one the data implies"
                    : ""
                }`;
    }

    if (gridRef.current) {
      if (renderer === "canvas") {
        gridRef.current.textContent =
          "the canvas painter keeps no cell in the document: the same arithmetic runs inside a draw function, the same null slots are skipped, and there is no rect to compare a colour against";
      } else if (emptyGridOf(state)) {
        gridRef.current.textContent = `${NOTHING_PAINTED}: the series builds no model when the grid has no rows or no columns, and returns null for the whole series, so not even the ramp or the row words are painted`;
      } else if (cells.length === 0) {
        gridRef.current.textContent = `${NOTHING_PAINTED} although ${plural(
          handed.length,
          "datum",
          "data",
        )} were handed over and ${plural(grid.cells.length, "cell")} were indexed`;
      } else if (!box) {
        gridRef.current.textContent = `${plural(
          cells.length,
          "cell",
        )} in the document where the grid indexes ${plural(
          grid.cells.length,
          "cell",
        )}, and their colours are readable — but the hover layer is off, so nothing in the document witnesses the box the grid was cut inside and the positions cannot be checked against anything`;
      } else {
        const first = expectedCells[0];
        gridRef.current.textContent = `${plural(
          cells.length,
          "cell",
        )} in the document where the grid indexes ${plural(grid.cells.length, "cell")}${
          cells.length !== grid.cells.length
            ? `, and the difference is the entrance: a cell whose own progress is under ${ARRIVAL_FLOOR} is not written at all rather than written invisible`
            : ""
        }; the first of them sits at x ${px(numberAttrOf(rects[0], "x") ?? 0)} y ${px(
          numberAttrOf(rects[0], "y") ?? 0,
        )} measuring ${px(numberAttrOf(rects[0], "width") ?? 0)} × ${px(
          numberAttrOf(rects[0], "height") ?? 0,
        )} with corners struck at ${px(numberAttrOf(rects[0], "rx") ?? 0)} against the ${px(
          first.w,
        )} × ${px(first.h)} the cell grid implies once the ${px(
          gap,
        )} gap is shaved off — the hit test is handed the undimmed cell, so the gap is painted-out space that still belongs to a cell${
          misaligned.length > 0
            ? `, and ${plural(misaligned.length, "cell")} does not agree with the arithmetic above`
            : ", which every one of them agrees with"
        }${
          wrongFill.length > 0
            ? `; ${plural(wrongFill.length, "cell")} is wearing a colour the ramp says it should not`
            : ""
        }${
          crowded > 0
            ? `, of which ${plural(crowded, "cell")} is too small for a centre word`
            : ""
        }`;
      }
    }

    if (rampRef.current) {
      // The kit's own gradient is named `hm-…`; a type selector cannot reach a camelCase element.
      const gradientWritten = root.querySelector("[id^='hm-']") !== null;
      if (!legendAsked) {
        rampRef.current.textContent = `no ramp was asked for, so nothing samples the scale: the ${px(
          LEGEND_HEIGHT,
        )} it would have taken goes back to the rows, ${
          gradientWritten
            ? "the gradient the strip would have been filled from is still written into the document, unused, and"
            : "no gradient is written either, because with nothing to fill the painter never reaches its defs, and"
        } the only place the ramp shows at all is the cells themselves`;
      } else if (renderer === "canvas") {
        rampRef.current.textContent = legendAsked
          ? `the ramp the canvas branch paints is a gradient built inside the draw function at ${px(
              rampLow,
            )} to ${px(rampHigh)}, and it lives on the bitmap: there is no <linearGradient> in the document to sample, so the eleven stops the svg branch writes are simply not there to read`
          : "no ramp was asked for, and the canvas branch paints no strip and no words for it";
      } else if (rampStops.length === 0) {
        rampRef.current.textContent = gradientWritten
          ? "the gradient is in the document with no stops written into it, which is what a ramp handed nothing looks like"
          : "there is no gradient in the document at all: with nothing to fill, the painter never writes the defs the strip would have been filled from, and no cell is coloured either";
      } else {
        const asked = Array.from({ length: 11 }, (_, i) =>
          sampleStops(stops, i / 10).toLowerCase(),
        );
        const off = rampStops.filter((stop, i) => stop !== asked[i]).length;
        const expectedTicks = Array.from({ length: Math.max(ticks, 0) }, (_, i) =>
          tickWordOf(rampLow + span * (ticks === 1 ? 0.5 : i / Math.max(ticks - 1, 1))),
        );
        const ticksOff = tickWords.filter((word, i) => word !== expectedTicks[i]).length;
        rampRef.current.textContent = `${plural(
          rampStops.length,
          "stop",
        )} in the gradient, ${off === 0 ? "each one" : `${rampStops.length - off} of them`} exactly where the same function that fills the cells puts the scale at ${
          off === 0 ? "a tenth, two tenths and so on" : "the tenths it was sampled at, and the rest do not match"
        }; the ${plural(
          tickWords.length,
          "word",
        )} under it read ${tickWords.map(quote).join(", ") || "nothing at all"}${
          ticksOff > 0 ? ", and they do not agree with the range the cells are stretched over" : ""
        } — the words name the two ends of the range the cells are coloured against, not the ends of the matrix${
          stops.length === 1
            ? ", and with a single stop the whole strip is one flat colour, so the ramp says nothing about any reading at all"
            : ""
        }${
          palestWorn === 0
            ? `; the palest colour on the strip, ${palest}, is worn by no cell in this grid`
            : `; the palest colour on the strip, ${palest}, is worn by ${plural(palestWorn, "cell")}`
        }`;
      }
    }

    if (wordsRef.current) {
      if (renderer === "canvas") {
        wordsRef.current.textContent =
          "the canvas branch writes no words at all: it fills the cells and stops, so the gutter, the column band and the centres are blank on the bitmap whatever the two switches above were asked for";
      } else {
      const gutterWord = rowWords.join(", ");
      wordsRef.current.textContent = `${plural(
        valueWords.length,
        "centre reading",
        "centre readings",
      )} over ${plural(cells.length, "cell")}, where the arithmetic allows ${plural(
        expectedWords,
        "cell",
      )} to carry one${
        valueWords.length !== expectedWords
          ? `, so the words and the room do not agree`
          : ""
      }${
        valueWords.length > 0
          ? ` — the first reads ${quote(valueWords[0])}, which is the cell's own ${
              valueFormatOnOf(state)
                ? "reading through the caller's formatter"
                : "reading at two decimals, the kit's own default"
            } in ${contrastWord(expectedCells.find((cell) => cell.word !== null)?.fill ?? "#000000")}`
          : ""
      }${
        askedTier
          ? `; ${plural(tierWords.length, "tier")} stand under them where ${plural(
              expectedTiers,
              "tier",
            )} were allowed, which is the point about the second line: the kit paints a tier only under a reading it already painted, so ${
              askedTier && !wantValueWords
                ? "asking for tiers with the readings switched off buys nothing at all"
                : "with the readings on, the tier follows them cell for cell"
            }`
          : "; no tier was asked for, so each cell says one thing at most"
      }; the gutter holds ${plural(rowWords.length, "word")} (${
        gutterWord ? quote(gutterWord.split(", ")[0] ?? "") : "none"
      }) right-aligned at eleven pixels and the row under the grid ${plural(
        colWords.length,
        "word",
      )} hanging at the same size${
        crowded > 0
          ? `; ${plural(crowded, "cell")} in the grid is under ${WORD_MIN_WIDTH} × ${WORD_MIN_HEIGHT} and would be left silent rather than shrunk`
          : ""
      }`;
      }
    }

    if (cardRef.current) {
      if (!cardOnOf(state)) {
        cardRef.current.textContent =
          "no card was asked for, so the pointer answers with a stroke and nothing else: the cell still takes its ring, and there is no text anywhere saying which cell it was";
      } else if (!card) {
        cardRef.current.textContent = hoverOnOf(state)
          ? guestOnOf(state)
            ? "the card cannot stand while a cartesian series shares the root: the root only consults the grid's own hit test when nothing else in the box is cartesian, so the pointer is taken by the line and the cells answer nothing"
            : `the card is waiting on the pointer — under the arithmetic the grid is hit with, a point inside the grid answers with a single item named ${quote(
                seriesName ?? "after the row the cell sits in",
              )} and headed by the column it sits in`
          : "there is no rect over the plot to catch a pointer without the hover layer, so no card can ever stand and no cell ever takes its ring";
      } else {
        if (guestOnOf(state)) {
          cardRef.current.textContent = `the card that stands belongs to the line rather than to the grid: it reads ${quote(
            card.header,
          )} over ${plural(card.rows.length, "row")} from the second series, so the grid's own cells still answer nothing${
            cardFormatOnOf(state)
              ? ", and the figure is the caller's formatter speaking, which the line reads through just the same"
              : ""
          }`;
        } else {
        const dot = hexOf(card.rows[0]?.colour ?? "");
        const ringed = rects.find((rect) => attrOf(rect, "stroke") === HOVER_STROKE);
        const cellFill = hexOf(ringed ? attrOf(ringed, "fill") ?? "" : "");
        cardRef.current.textContent = `the card is standing: ${quote(
          card.header,
        )} over ${plural(card.rows.length, "row")} reading ${card.rows
          .map((row) => `${quote(row.name)} ${row.value}`)
          .join(", ")}, and the dot beside it is ${dot || "colourless"} while the cell under the pointer is ${
          cellFill || "colourless"
        }${
          ringed ? "" : " — although no cell in the document carries the hover stroke, so that is the first cell's colour, not the answered one"
        } — ${
          seriesName
            ? `the series was given a name, and that name stands where the row label would: the row the cell sits in never reaches the card at all`
            : `with no name on the series the card falls back to the row word, which is the only place the row's own name is ever handed to the card`
        }; the dot is the series' colour, the same one the chip beside the chart is struck in, and never the colour of the cell being described${
          cardFormatOnOf(state)
            ? ", and the figure is the caller's formatter speaking, handed the reading and the word the card calls the row by"
            : ""
        }`;
        }
      }
    }

    if (legendRef.current) {
      if (!chips.length) {
        legendRef.current.textContent = cardOnOf(state)
          ? "no legend was asked for, so there is nothing to press: the grid is in the document whether anyone can reach it or not"
          : "no legend and no card, so nothing in the chart answers a keyboard or a pointer";
      } else {
        const pressed = chips.filter((chip) => chip.pressed === "true").length;
        const groupOpacity = opacityOf(group);
        legendRef.current.textContent = `${plural(
          chips.length,
          "chip",
        )}, one for the series rather than one per row or column — ${quote(
          chips[0]?.name ?? "",
        )} struck as ${
          chips[0]?.swatch === "rect"
            ? "a small filled bar"
            : chips[0]?.swatch === "circle"
              ? "a dot"
              : "a thin rule"
        } in ${chips[0]?.colour || "no colour"}, ${pressed} of ${
          chips.length
        } still raised; the grid is one series, so pressing the chip takes the whole of it at once — the group's own opacity is ${
          groupOpacity ?? "unset"
        } and it stops taking the pointer, while all ${plural(
          cells.length,
          "cell",
        )} stay in the document to be measured — the kit writes aria-pressed from the series still being visible, so a raised chip is a showing one and a flat chip is the hidden one`;
      }
    }

    if (pointerRef.current) {
      if (!hoverOnOf(state)) {
        pointerRef.current.textContent =
          "the hover layer is off, so the root never mounts the rect that catches the pointer: the grid's arithmetic is there and unreachable, and no cell can be answered";
      } else if (renderer === "canvas") {
        pointerRef.current.textContent =
          "the pointer is caught by the canvas element rather than by a rect laid over the plot, so the same arithmetic runs — and nothing about the answer can be read back, because the cells exist only as strokes of a brush";
      } else if (guestOnOf(state)) {
        pointerRef.current.textContent =
          "a cartesian series is in the root, and that is the end of it: the grid's hit test is consulted only while nothing cartesian is visible, so the cells cannot be reached at all until the line is taken out";
      } else if (!box) {
        pointerRef.current.textContent =
          "there is no rect over the plot to answer with, so the pointer has nothing to move over";
      } else {
        const slots = rects.filter(
          (rect) => (attrOf(rect, "fill") ?? "") === EMPTY_SLOT_FILL,
        ).length;
        pointerRef.current.textContent = `the grid is hit by arithmetic on the cell layout rather than by the rects themselves, so the ${px(
          gap,
        )} gap between two cells lies inside one of them and answers for it, while a point outside the box the grid was cut in — a pixel past the last column, or a pixel under the last row — is answered with nothing at all, because the arithmetic asks whether the point lies inside the box before it rounds it into a row and a column, and the only point the rounding has to catch is one landing exactly on the far edge, which counts as the last cell${
          slots > 0
            ? `; the ${plural(slots, "slot")} that hold no reading are still rects, but a cell with no reading is dropped by the hit test, so those ${plural(
                slots,
                "cell",
              )} answer nothing whatever the pointer does over them`
            : ""
        }; the answered cell is ringed in the theme’s own hover stroke, 1.5 px wide${
          stroke ? " — and one is ringed right now" : ""
        }`;
      }
    }

    if (pillRef.current) {
      const landed = pillsAsked.filter(
        (pill) => grid.rows.includes(pill.row) && grid.cols.includes(pill.col),
      ).length;
      if (pillsAsked.length === 0) {
        pillRef.current.textContent =
          "no pill was asked for, so the grid carries nothing but its own cells; a pill is anchored by a row word and a column word, not by a coordinate";
      } else {
        const widths = pillGroups
          .map((groupEl) => numberAttrOf(groupEl.querySelector("rect"), "width"))
          .filter((w): w is number => w !== null);
        const pillY = numberAttrOf(pillGroups[0]?.querySelector("rect"), "y");
        const gridBottom = box
          ? box.y +
            Math.max(
              box.height -
                ((colLabelsOnOf(state) ? COL_LABEL_HEIGHT : 0) +
                  (legendAsked ? LEGEND_HEIGHT : 0)),
              1,
            )
          : null;
        const pushedUnder =
          pillY !== null && gridBottom !== null && pillY >= gridBottom;
        pillRef.current.textContent = `${plural(
          pillGroups.length,
          "pill",
        )} painted of ${plural(pillsAsked.length, "pill", undefined)} asked, each a rounded rect of ${px(
          numberAttrOf(pillGroups[0]?.querySelector("rect"), "height") ?? 0,
        )} at ${quote(attrOf(pillGroups[0]?.querySelector("text"), "x") ?? "")} — the width comes from the label's own length at ${px(
          widths[0] ?? 0,
        )} for a ${plural(pillsAsked[0].label.length, "character", "characters")} word — the arithmetic says ${px(pillWidthOf(pillsAsked[0].label))} — and the fill is the tone's, ${
          pillsAsked[0].tone === "amber" ? PILL_AMBER : PILL_RED
        }, never the ramp's${
          landed < pillsAsked.length
            ? `; ${plural(
                pillsAsked.length - landed,
                "pill",
              )} was anchored on a row or column this grid does not hold and was dropped by the painter without a word about it, which is the whole of the error handling for an annotation the data cannot place`
            : box === null
              ? "; every anchor was found"
              : `; it stands at y ${px(pillY ?? 0)}, ${
                  pushedUnder
                    ? "below the last row of the grid — an annotation on the final row is pushed past the grid's own bottom edge into the band under it, clear of the column words rather than left where its cell would have been"
                    : "over the row it was anchored to, and clamped inside the grid's own width"
                }`
        }`;
      }
    }

    if (entranceRef.current) {
      const first = firstCellsRef.current;
      const now = cells.map((cell) => Number(opacityOf(cell) ?? "1"));
      const arrived = now.filter((value) => value > 0.999).length;
      const seriesAsked = seriesAnimOf(state) !== "kit";
      const colsCount = Math.max(grid.cols.length, 1);
      const mid = cellProgressOf(0.5, grid.rows.length - 1, colsCount - 1, colsCount);
      entranceRef.current.textContent = !loadingOf(state) && !animateOf(state)
        ? `the entrance was switched off at the root, so there is no clock: ${plural(
            cells.length,
            "cell",
          )} written at full opacity in the first frame, the same picture the last frame holds${
            seriesAsked
              ? " — and the prop the reader also asked the series for changes nothing either way, because the series never reads it"
              : ""
          }`
        : renderer === "canvas"
          ? "the canvas branch staggers the same way inside its draw function, on the same clock, with nothing in the document to measure an arrival against"
          : first === null || first.count === 0
            ? "nothing was painted to grow"
            : `the first frame held ${plural(first.count, "cell")} of ${plural(
                grid.cells.length,
                "cell",
              )}, ${
                first.scaling > 0
                  ? `${plural(first.scaling, "cell")} of them scaled from ${Math.round(
                      ARRIVAL_SCALE * 100,
                    )}% about their own centre and ${plural(
                      first.faint,
                      "cell",
                    )} faded with them — this series has one entrance, and it does both at once whatever the root was asked for`
                  : "and every one of them already finished, which is what a settled picture looks like from the first frame"
              }; ${plural(arrived, "cell")} are settled now, and the stagger walks rows first with columns trailing at a third the pace, so the last cell of a ${plural(
                grid.rows.length,
                "row",
              )} × ${plural(grid.cols.length, "column", "columns")} grid is at ${mid.toFixed(
                2,
              )} when the clock is half through its ${px(durationOf(state))} ms${
                seriesAsked
                  ? `, and the entrance asked of the series itself is read by nobody: the descriptor carries it and the painter never asks`
                  : ""
              }`;
    }

    if (loaderRef.current) {
      if (!loadingOf(state)) {
        loaderRef.current.textContent = "no loader asked for, so the grid answers for itself";
      } else if (skeleton) {
        loaderRef.current.textContent = `the skeleton is standing where the chart was: the root is replaced, so the ${plural(
          cells.length,
          "cell",
        )} that would be there are gone from the document together with the ramp, the gutter words and the column words — and so is the announced name, because the box carrying it is the one that was replaced`;
      } else if (overlay) {
        loaderRef.current.textContent = `the ${loaderTypeOf(
          state,
        )} lies over the chart while the chart keeps painting underneath: ${plural(
          cells.length,
          "cell",
        )} are still in the document under it, the ramp is still drawn, and the only thing the flag adds outside the overlay is the busy state on the box around the whole thing — only the skeleton variant takes the grid out of the tree`;
      } else {
        loaderRef.current.textContent = `the chart says it is loading and no loader is in the document — the root's own busy box is what stands there, and the ${plural(
          cells.length,
          "cell",
        )} are still painted under it`;
      }
    }
  });

  const cellsForKit = handed;
  return (
    <div className="flex w-full flex-col gap-3" {...{ [STAGE_ATTR]: "true" }}>
      <div ref={chartRef} className="w-full max-w-4xl">
        <Root
          key={replayKeyOf(state)}
          height={heightOf(state)}
          ariaLabel={ariaOf(state) ?? CHART_ARIA}
          animation={animation}
          loading={loadingOf(state) || undefined}
          loaderType={loaderTypeOf(state) as "skeleton" | "spinner" | "progress"}
          {...(dim === null ? {} : { hoverDim: dim })}
        >
          {titleOnOf(state) ? (
            <Chart.Title
              title="Sensor drift by hall"
              subtitle="one cell per hall and hour"
            />
          ) : null}
          <Chart.Heatmap
            data={cellsForKit}
            {...(rowFnOf(state)
              ? {
                  categoryYField: ((cell: unknown) =>
                    cellKeyOf(cell as Record<string, unknown>, state, "row")) as (
                      item: unknown,
                      index: number,
                    ) => string,
                }
              : rowFieldNameOf(state)
                ? { categoryYField: rowFieldNameOf(state) as string }
                : {})}
            {...(colFieldNameOf(state)
              ? { categoryXField: colFieldNameOf(state) as string }
              : {})}
            {...(valueFieldNameOf(state)
              ? { valueField: valueFieldNameOf(state) as string }
              : {})}
            {...(lists ? { rows: lists.rows } : {})}
            {...(lists ? { cols: lists.cols } : {})}
            {...(isKitStops ? {} : { colorStops: stops })}
            {...(domainOf(state) === "kit" ? {} : { domain: [rampLow, rampHigh] as [number, number] })}
            {...(nullFill === undefined ? {} : { nullColor: nullFill })}
            {...(valueFormatOnOf(state)
              ? {
                  valueLabelFormat: (value: number) => formattedWordOf(value),
                }
              : {})}
            {...(tierAskedOf(state)
              ? { tierLabel: (value: number) => tierWordOf(value) }
              : {})}
            {...(gutterAsked === null ? {} : { rowLabelWidth: gutterAsked })}
            {...(pillsAsked.length === 0 ? {} : { annotations: pillsAsked })}
            {...(seriesName === undefined ? {} : { name: seriesName })}
            {...(seriesAnimOf(state) === "kit"
              ? {}
              : seriesAnimOf(state) === "off"
                ? { animation: false as const }
                : { animation: seriesAnimOf(state) as "grow" | "fade" })}
            {...(wantValueWords ? { valueLabels: true } : {})}
            cellGap={gap}
            cornerRadius={radius}
            {...(legendAsked ? {} : { showLegend: false })}
            {...(ticks === 3 ? {} : { legendTicks: ticks })}
            {...(rowLabelsOnOf(state) ? {} : { rowLabels: false })}
            {...(colLabelsOnOf(state) ? {} : { colLabels: false })}
          />
          {guestOnOf(state) ? (
            <Chart.Line
              data={(data.guest as { x: number; y: number }[] | undefined) ?? [
                { x: 0, y: 4 },
                { x: 1, y: 9 },
                { x: 2, y: 6 },
              ]}
              name="Ambient"
              categoryXField="x"
              valueYField="y"
            />
          ) : null}
          {chipOnOf(state) ? <Chart.Legend /> : null}
          {cardOnOf(state) && hoverOnOf(state) ? (
            <Chart.Tooltip
              {...(cardFormatOnOf(state)
                ? {
                    itemFormat: (value: number) => cardFigureOf(value, true),
                  }
                : {})}
            />
          ) : null}
          {hoverOnOf(state) ? <Chart.Hover /> : null}
        </Root>
      </div>
      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        <span {...{ [PLOT_REPORT_ATTR]: "true" }} ref={plotRef}>
          what the kit drew
        </span>
        .{" "}
        <span {...{ [GRID_REPORT_ATTR]: "true" }} ref={gridRef}>
          how the grid was cut
        </span>
        .{" "}
        <span {...{ [RAMP_REPORT_ATTR]: "true" }} ref={rampRef}>
          what the ramp is stretched over
        </span>
        .{" "}
        <span {...{ [WORDS_REPORT_ATTR]: "true" }} ref={wordsRef}>
          what the cells are allowed to say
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
        <span {...{ [PILL_REPORT_ATTR]: "true" }} ref={pillRef}>
          the pills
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

export function HeatmapChartPlayground() {
  const playground = usePlayground(HEATMAP_CONFIG);
  const state = playground.state;
  const grid = gridOf(state);
  const [rampLow, rampHigh] = rangeOf(state);
  const pillsAsked = pillListOf(state);
  const pillsLanded = pillsAsked.filter(
    (pill) => grid.rows.includes(pill.row) && grid.cols.includes(pill.col),
  ).length;
  return (
    <Playground
      playground={playground}
      code={heatmapCode}
      preview={Stage}
      filename={HEATMAP_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          <span>{HINT_LEAD}</span>
          <span>
            {HINT_ORDER(grid.rows.length, grid.cols.length, handedAxesOf(state))}
          </span>
          <span>
            {HINT_GUTTER(
              gutterAskedOf(state),
              grid.rows.reduce((best, row) => Math.max(best, row.length), 0),
              gutterOf(grid.rows, rowLabelsOnOf(state), gutterAskedOf(state)),
            )}
          </span>
          <span>{HINT_RANGE(rampLow, rampHigh, rangeModeOf(state))}</span>
          <span>{HINT_NULLS(nullFillOf(state) !== undefined)}</span>
          <span>{HINT_WORDS(valueLabelsOnOf(state), tierAskedOf(state))}</span>
          <span>{HINT_RAMP(rampLow, rampHigh, ticksOf(state))}</span>
          <span>{HINT_CARD(nameOf(state) !== undefined)}</span>
          <span>{HINT_POINTER(!guestOnOf(state) && hoverOnOf(state))}</span>
          <span>{HINT_PILL(pillsLanded, pillsAsked.length)}</span>
          <span>
            {HINT_ENTRANCE(animateOf(state) ? animTypeOf(state) : "off", grid.cells.length)}
          </span>
          {loadingOf(state) && <span>{HINT_LOADING(loaderTypeOf(state), true)}</span>}
          {guestOnOf(state) && (
            <span>
              A line series in the same root takes the pointer away from the cells entirely: the
              root consults the grid's own hit test only while nothing cartesian is visible, and the
              legend chip keeps working all the same.
            </span>
          )}
          {rendererOf(state) === "canvas" && (
            <span>
              The canvas branch registers one draw function and returns nothing to the tree: the
              same arithmetic runs, the same slots are skipped, and every reading above is
              unreachable because there is no element to read it from.
            </span>
          )}
          <span>
            {grid.cells.length === 0
              ? "Nothing was indexed, and the series answers the whole grid with null."
              : `The chart is painted with the ${MATRIX_SETS[setOf(state)].label.toLowerCase()} set, which is the one the Code view declares, so the picture and the snippet cannot drift apart.`}
          </span>
          <span>
            <C>aria-label</C> is never a chart prop: the box is announced through <C>ariaLabel</C>,
            and once a title is mounted the title wins.
          </span>
        </span>
      }
    />
  );
}

export default HeatmapChartPlayground;
