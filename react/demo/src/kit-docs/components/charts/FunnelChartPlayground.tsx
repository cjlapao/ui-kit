import { useEffect, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  attributeOf,
  CARD_REPORT_ATTR,
  cardReading,
  clampedCountOf,
  CHART_TITLE,
  conversionTextsOf,
  EMPTY_TEXT,
  endToEndOf,
  ENTRANCE_REPORT_ATTR,
  GAP_REPORT_ATTR,
  GAP_TEXT_SELECTOR,
  groupOpacityOf,
  HINT_ARROW_TALLER,
  HINT_CARD,
  HINT_DIM,
  HINT_CARD_DOT,
  HINT_CARD_NAMED,
  HINT_CARD_NO_HOVER,
  HINT_CARD_SECOND,
  HINT_CARD_SILENT,
  HINT_DROPPED,
  HINT_EMPTY,
  HINT_ENTRANCE,
  HINT_ENTRANCE_OFF,
  HINT_CANVAS,
  HINT_FLOOR,
  HINT_GAP,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_HIDDEN,
  HINT_LINEAR,
  HINT_LOADING,
  HINT_LOG,
  HINT_NO_FLOOR,
  HINT_LABELS_WIDER,
  HINT_TAPER,
  HINT_WHITE_FIGURES,
  HINT_ZERO_NOT_EMPTY,
  LEGEND_REPORT_ATTR,
  chipsOf,
  LABEL_REPORT_ATTR,
  LEADER_DOT_SELECTOR,
  LEADER_LINE_SELECTOR,
  LEADER_TEXT_SELECTOR,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  RANK_REPORT_ATTR,
  SECOND_FUNNEL_NAME,
  SERIES_GROUP_SELECTOR,
  SKELETON_SELECTOR,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  STAGE_REPORT_ATTR,
  stageColoursOf,
  stageShapesOf,
  stagesOf,
  topWidthOf,
  transformOf,
  VALUE_TEXT_SELECTOR,
  visibleRowsOf,
  PALETTE_FIRST,
  PALE_COLOUR,
  ROW_SETS,
  callerSiOf,
} from "./funnelFixture";
import {
  animationOf,
  baseColourOf,
  callerFigureOf,
  cardFormatOnOf,
  cardOnOf,
  colourOf,
  coloursOf,
  floorOf,
  funnelCode,
  FUNNEL_CONFIG,
  FUNNEL_FILENAME,
  heightOf,
  hoverDimOf,
  hoverOnOf,
  legendOnOf,
  loaderTypeOf,
  loadingOf,
  nameOf,
  rendererOf,
  replayKeyOf,
  rowsOf,
  scaleOf,
  secondFunnelOf,
  subtitleOf,
  titleOnOf,
  withBarOf,
  animTypeOf,
  animateOf,
} from "./funnelPlayground";
/**
 * The Funnel stage.
 *
 * A funnel is twenty-odd polygons and a handful of `<text>`s with nothing on them but coordinates,
 * so this stage reads its own sentences off those coordinates and nowhere else: the four corners of
 * every trapezoid, the fills the kit chose, the strings inside the texts, what the legend chip says
 * about itself, and whether the pointer ever got an answer at all. The arithmetic it quotes is the
 * arithmetic the engine runs — restated in the fixture so a change there fails a test here rather
 * than making a caption quietly wrong.
 *
 * Three things are deliberately *not* smoothed over. A stage held up by the floor is named as such.
 * The percentage in a gap is called what it is, a step over its own predecessor, with the number
 * nobody prints named beside it. And when the pointer lands on a connector, on a gap or on the
 * arrow and nothing answers, the caption says which of those it was rather than letting the reader
 * conclude the funnel simply was not there.
 */

const ordinal = (n: number): string =>
  ["first", "second", "third", "fourth", "fifth", "sixth"][n - 1] ?? `${n}th`;

const pct = (share: number): string => `${Math.round(share * 100)}%`;

/** Whether this group was left standing where it lands, or is still on its way up. */
const rising = (group: Element | null): boolean => {
  const written = transformOf(group);
  const found = /translate\(0\s+([-\d.]+)\)/.exec(written);
  return found ? Number(found[1]) !== 0 : false;
};

/** Every polygon the first series wrote, connectors and the arrow included. */
const polygonCountOf = (group: Element): number =>
  group.querySelectorAll("polygon").length;

const opacityOf = (group: Element | null): number => {
  const raw = Number(groupOpacityOf(group));
  return Number.isFinite(raw) ? raw : 1;
};

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const renderer = rendererOf(state);
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;

  const [tick, setTick] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const plotRef = useRef<HTMLSpanElement | null>(null);
  const stageRef = useRef<HTMLSpanElement | null>(null);
  const rankRef = useRef<HTMLSpanElement | null>(null);
  const gapRef = useRef<HTMLSpanElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const cardRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const entranceRef = useRef<HTMLSpanElement | null>(null);

  // The legend hides and shows the series on its own and the pointer raises the card; this stage
  // has no reason to know either, so it watches the subtree and recomputes its sentences from what
  // it finds. This is the only way they can report something they did not invent.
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

    const rows = rowsOf(state, ROW_SETS);
    const scale = scaleOf(state);
    const floor = floorOf(state);
    const shapes = stageShapesOf(rows, scale, floor);
    const visible = visibleRowsOf(rows);
    const asked = titleOnOf(state);
    const colour = colourOf(state);
    const colours = coloursOf(state);
    const painted = stageColoursOf(shapes.length, colour, colours, 0);

    const group = root.querySelector(SERIES_GROUP_SELECTOR);
    const polyCount = group === null ? 0 : polygonCountOf(group);
    const stagePolys = stagesOf(group, shapes.length);
    const valueTexts = Array.from(
      group?.querySelectorAll(VALUE_TEXT_SELECTOR) ?? [],
    ).map((node) => node.textContent ?? "");
    const gapTexts = Array.from(
      group?.querySelectorAll(GAP_TEXT_SELECTOR) ?? [],
    ).map((node) => node.textContent ?? "");
    const leaders = Array.from(group?.querySelectorAll(LEADER_TEXT_SELECTOR) ?? []);
    const leaderLines = Array.from(group?.querySelectorAll(LEADER_LINE_SELECTOR) ?? []);
    const dots = Array.from(group?.querySelectorAll(LEADER_DOT_SELECTOR) ?? []);
    const skeleton = root.querySelector(SKELETON_SELECTOR);
    const card = cardReading(root);
    const chips = chipsOf(root);
    const empty = Array.from(root.querySelectorAll("p, div, span")).some(
      (node) =>
        (node.textContent ?? "").trim() === EMPTY_TEXT &&
        node.children.length === 0,
    );
    const dropped = rows.length - visible.length;

    if (plotRef.current) {
      const plot = root.querySelector("svg[role='img'], canvas[role='img']");
      plotRef.current.textContent = skeleton
        ? `no plot in the DOM — the ${loaderTypeOf(
            state,
          )} loader is what the box is showing, and the ${
            shapes.length
          } stages it is standing in for would have been cut from ${
            rows.length
          } rows`
        : empty
          ? `the box holds the words “${EMPTY_TEXT}” and nothing else, which is the kit's own English rather than anything the caller was asked to supply`
          : plot
            ? `the kit drew a <${plot.tagName.toLowerCase()}>${
                plot.getAttribute("aria-label")
                  ? ` named “${plot.getAttribute("aria-label")}”`
                  : asked
                    ? " named by the title above it"
                    : " with no accessible name of its own"
              }, holding ${shapes.length} stage${
                shapes.length === 1 ? "" : "s"
              } and ${polyCount} polygon${polyCount === 1 ? "" : "s"} in all`
            : "no plot element in the DOM";
    }

    if (stageRef.current) {
      if (skeleton || renderer === "canvas") {
        stageRef.current.textContent = skeleton
          ? "the loader took the trapezoids with it"
          : "the canvas painter keeps no polygon in the document — the series registers a draw function and returns nothing to the tree";
      } else if (stagePolys.length === 0) {
        stageRef.current.textContent =
          dropped > 0
            ? `nothing was painted at all: ${rows.length} rows came in, ${dropped} of them were thrown away before the geometry ran, and the series returns nothing to the tree when no row is left`
            : "nothing was painted, and no complaint came with it";
      } else {
        const tops = stagePolys.map(topWidthOf);
        const widestPainted = Math.max(...tops, 1);
        const floors = clampedCountOf(rows, scale, floor);
        stageRef.current.textContent = `${stagePolys.length} trapezoids, their top edges from ${pct(
          Math.min(...tops) / widestPainted,
        )} to ${pct(Math.max(...tops) / widestPainted)} of the widest one, which on the ${
          scale === "linear" ? "linear" : "logarithmic"
        } scale is what ${visible
          .map((entry) => entry.value)
          .join(", ")} come to; ${
          floors > 0
            ? `${floors} of them are sitting on the floor, not on their own value`
            : "none of them is sitting on the floor"
        }, and each narrows to ${pct(0.8)} of its own top edge — ${pct(
          0.6,
        )} for the last, which is the block the arrow is cut from`;
      }
    }

    if (rankRef.current) {
      if (shapes.length < 2 || stagePolys.length < 2) {
        rankRef.current.textContent =
          shapes.length === 1
            ? "one stage, so nothing to rank: it takes the whole column either way, less what the floor leaves it"
            : "nothing to rank, because nothing was painted";
      } else {
        const tops = stagePolys.map(topWidthOf);
        const order = tops
          .map((width, index) => ({ width, index }))
          .sort((a, b) => b.width - a.width)
          .map((entry) => entry.index);
        const widestIndex = order[0] ?? 0;
        const follows = shapes.every(
          (shape, index) =>
            index === 0 || shape.share <= shapes[index - 1].share + 1e-9,
        );
        rankRef.current.textContent = `the widest stage is the ${ordinal(
          widestIndex + 1,
        )}, “${shapes[widestIndex]?.name ?? "?"}” at ${
          shapes[widestIndex]?.value ?? "?"
        }, because widths are cut against the largest value in the set and not against the first; the values ${
          follows ? "fall the whole way down" : "do not fall the whole way down"
        }, so the picture ${
          follows
            ? "narrows as a funnel is drawn to"
            : "widens again on its way down, and nothing in the kit objects"
        }`;
      }
    }

    if (gapRef.current) {
      const expected = conversionTextsOf(rows);
      const end = endToEndOf(rows);
      gapRef.current.textContent = skeleton
        ? "the loader took the gaps with it"
        : gapTexts.length === 0
          ? expected.length === 0
            ? "there are no gaps without a stage above and a stage below, so there is nothing to compare"
            : `${expected.length} gaps would have stood here and the conversion was switched off, so no percentage is printed at all — while the gaps themselves stay, because their height is taken from the box whether or not anything is written in them`
          : `${gapTexts.length} percentages in the gaps, reading ${gapTexts
              .map((text) => `“${text}”`)
              .join(", ")} — each one a stage over the stage directly above it${
              end === null
                ? ""
                : `, while the first stage over the last, which would be ${end}, is printed nowhere in this chart`
            }`;
    }

    if (labelRef.current) {
      const white = valueTexts.length;
      labelRef.current.textContent = skeleton
        ? "the loader took the words with it"
        : leaders.length === 0
          ? valueTexts.length === 0
            ? "no words of any kind: neither the stage names on their leaders nor the figures inside the stages are in the tree"
            : `no leaders and no stage names, only the ${valueTexts.length} figures inside the stages, every one of them painted white — ${white} of them over a stage the caller did not choose to make pale`
          : `${leaders.length} stage names on ${leaderLines.length} dotted leaders, each leader the colour of the stage it comes out of, ${dots.length} dots beside them, and ${valueTexts.length} figures inside the stages painted ${
              attributeOf(
                group?.querySelector(VALUE_TEXT_SELECTOR),
                "fill",
              ) || "nothing"
            } whatever the stage under them is painted with`;
    }

    if (cardRef.current) {
      const named = nameOf(state) !== "";
      const swatch = card.swatches[0] ?? "";
      if (card.present) {
        cardRef.current.textContent = `the card is up over “${
          card.header || "nothing"
        }” with ${card.names.length} row${
          card.names.length === 1 ? "" : "s"
        }, named ${card.names.map((each) => `“${each}”`).join(", ") || "nothing"}, figures ${
          card.figures.join(", ") || "nothing"
        }, its dot ${swatch || "unpainted"}${
          colours === undefined
            ? painted.includes(swatch)
              ? ` — the colour the root resolved for the series as a whole, which matches the ${
                  painted[0] ?? "unpainted"
                } stages only because they are all painted with it`
              : ` — a colour no stage of this funnel was painted with, which is the tell that the card belongs to another series in the same root`
            : " — taken from the caller's colours array by stage index, which the hit test happens to index the same way"
        }${named ? ", and the row is named after the series rather than after the stage" : ""}`;
      } else if (!hoverOnOf(state)) {
        cardRef.current.textContent = cardOnOf(state)
          ? "a card was asked for and none can appear: the element that catches the pointer is not in this chart, so the hit test is never run"
          : "nothing was asked of the pointer, so no card and no hovered stage";
      } else if (withBarOf(state)) {
        cardRef.current.textContent =
          "nothing answers the pointer, and it is not the funnel's fault: the root only asks a funnel when there is nothing cartesian to ask, and there is one here";
      } else if (secondFunnelOf(state)) {
        cardRef.current.textContent =
          "the second funnel is the first one again — the same id on its group, the same colours, the same rows — because the series asks the registry for the first funnel it can find, and both the geometry and the pointer are answered from that one descriptor";
      } else {
        cardRef.current.textContent =
          "the pointer is not over the plot; when it is, only the bright trapezoids answer — a gap, a connector or the arrow at the bottom is a polygon the hit test was never given";
      }
    }

    if (legendRef.current) {
      legendRef.current.textContent = !legendOnOf(state)
        ? "no legend was asked for"
        : chips.length === 0
          ? "no legend entries"
          : chips
              .map((chip) =>
                `“${chip.label || "unnamed"}” ${
                  chip.pressed ? "shown" : "hidden"
                }, its glyph ${chip.glyph || "unpainted"} in ${
                  chip.colour || "nothing"
                }, against stages painted ${
                  colours === undefined
                    ? `all ${painted[0] ?? "nothing"}`
                    : painted.slice(0, 2).join(" and ")
                }`,
              )
              .join("; ");
    }

    if (entranceRef.current) {
      const opacity = opacityOf(group);
      const moved = rising(group);
      const topEdge = stagePolys[0] ? topWidthOf(stagePolys[0]) : 0;
      entranceRef.current.textContent =
        renderer === "canvas"
          ? "the canvas keeps no group to read an opacity or a shift off, so the entrance cannot be reported here"
          : group === null
            ? "there is no series group in the document to have an entrance at all"
            : moved || opacity < 1
              ? `the group is at opacity ${opacity.toFixed(
                  2,
                )}${moved ? " and standing under where it lands" : ""}, while its widest stage is already cut to ${Math.round(
                  topEdge,
                )} px — the geometry was settled before the fade started${
                  animateOf(state)
                    ? `, and the entrance named “${animTypeOf(
                        state,
                      )}” is not something a funnel reads`
                    : ""
                }`
              : `the group sits where it lands at opacity ${opacity.toFixed(
                  2,
                )}, its widest stage ${Math.round(
                  topEdge,
                )} px across — the widths are final, whichever entrance was named`;
    }
  }, [state, tick]);

  const animation = animationOf(state);
  const rows = rowsOf(state, ROW_SETS);
  const scale = scaleOf(state);
  const floor = floorOf(state);
  const colour = colourOf(state);
  const colours = coloursOf(state);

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
          {titleOnOf(state) ? (
            <Chart.Title title={CHART_TITLE} subtitle={subtitleOf(state)} />
          ) : null}
          <Chart.Funnel
            data={rows.map((entry) => ({ ...entry }))}
            name={nameOf(state)}
            scale={scale}
            minWidthRatio={floor}
            {...(colour === undefined ? {} : { color: colour })}
            {...(colours === undefined ? {} : { colors: [...colours] })}
            {...(callerFigureOf(state) ? { valueFormat: callerSiOf } : {})}
            showLabels={state.showLabels === true}
            showValues={state.showValues === true}
            showConversion={state.showConversion === true}
            arrow={state.arrow === true}
          />
          {secondFunnelOf(state) ? (
            <Chart.Funnel
              data={rows.map((entry) => ({ ...entry }))}
              name={SECOND_FUNNEL_NAME}
            />
          ) : null}
          {withBarOf(state) ? (
            <Chart.Bar
              data={rows.map((entry) => ({ ...entry }))}
              name="Sessions behind the funnel"
            />
          ) : null}
          {legendOnOf(state) ? <Chart.Legend /> : null}
          {cardOnOf(state) && hoverOnOf(state) ? (
            <Chart.Tooltip
              {...(cardFormatOnOf(state)
                ? {
                    itemFormat: (value: number, name: string) =>
                      `${name} · ${value}`,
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
        <span {...{ [STAGE_REPORT_ATTR]: "true" }} ref={stageRef}>
          what the stages are cut from
        </span>
        .{" "}
        <span {...{ [RANK_REPORT_ATTR]: "true" }} ref={rankRef}>
          which stage is widest
        </span>
        .{" "}
        <span {...{ [GAP_REPORT_ATTR]: "true" }} ref={gapRef}>
          what the gaps say
        </span>
        .{" "}
        <span {...{ [LABEL_REPORT_ATTR]: "true" }} ref={labelRef}>
          what the words are
        </span>
        .{" "}
        <span {...{ [CARD_REPORT_ATTR]: "true" }} ref={cardRef}>
          the pointer is not over the plot
        </span>
        .{" "}
        <span {...{ [LEGEND_REPORT_ATTR]: "true" }} ref={legendRef}>
          the legend says
        </span>
        .{" "}
        <span {...{ [ENTRANCE_REPORT_ATTR]: "true" }} ref={entranceRef}>
          the entrance says
        </span>
        .
      </p>
    </div>
  );
};

export function FunnelChartPlayground() {
  const playground = usePlayground(FUNNEL_CONFIG);
  const state = playground.state;
  const renderer = rendererOf(state);
  const rows = rowsOf(state, ROW_SETS);
  const visible = visibleRowsOf(rows);
  const scale = scaleOf(state);
  const floor = floorOf(state);
  const shapes = stageShapesOf(rows, scale, floor);
  const painted = stageColoursOf(shapes.length, colourOf(state), coloursOf(state), 0);
  const clamped = clampedCountOf(rows, scale, floor);
  const loaded = loadingOf(state);
  const dropped = rows.length - visible.length;

  return (
    <Playground
      playground={playground}
      code={funnelCode}
      preview={Stage}
      filename={FUNNEL_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          <span>{HINT_LEAD}</span>
          <span>{scale === "linear" ? HINT_LINEAR : HINT_LOG}</span>
          <span>
            {clamped > 0
              ? HINT_FLOOR(`${clamped} of the ${shapes.length} stages`)
              : HINT_NO_FLOOR}
          </span>
          {dropped > 0 && <span>{HINT_DROPPED(String(dropped))}</span>}
          {visible.length === 0 && rows.length > 0 && (
            <span>{HINT_ZERO_NOT_EMPTY}</span>
          )}
          {rows.length === 0 && <span>{HINT_EMPTY}</span>}
          <span>{HINT_TAPER}</span>
          <span>{HINT_GAP(String(Math.max(0, visible.length - 1)))}</span>
          {state.arrow === true && <span>{HINT_ARROW_TALLER}</span>}
          {state.showLabels === true && <span>{HINT_LABELS_WIDER}</span>}
          {state.showValues === true && <span>{HINT_WHITE_FIGURES}</span>}
          {legendOnOf(state) && <span>{HINT_LEGEND}</span>}
          {legendOnOf(state) && <span>{HINT_HIDDEN}</span>}
          {hoverOnOf(state) && <span>{HINT_CARD}</span>}
          {!hoverOnOf(state) && cardOnOf(state) && (
            <span>{HINT_CARD_NO_HOVER}</span>
          )}
          {hoverOnOf(state) && nameOf(state) !== "" && (
            <span>{HINT_CARD_NAMED}</span>
          )}
          {hoverOnOf(state) && <span>{HINT_CARD_DOT}</span>}
          {secondFunnelOf(state) && <span>{HINT_CARD_SECOND}</span>}
          {withBarOf(state) && <span>{HINT_CARD_SILENT}</span>}
          {loaded && <span>{HINT_LOADING}</span>}
          <span>{HINT_ENTRANCE}</span>
          {!animateOf(state) && <span>{HINT_ENTRANCE_OFF}</span>}
          <span>{HINT_DIM}</span>
          {renderer === "canvas" && <span>{HINT_CANVAS}</span>}
          <span>
            <C>Chart.Legend</C> lists the funnel once rather than once per stage, and the chip's
            colour is the series colour —{" "}
            {coloursOf(state) === undefined
              ? `the stages are all painted ${painted[0] ?? PALETTE_FIRST}`
              : `the stages are painted one colour each while the chip carries ${baseColourOf(
                  state,
                )}`}.
          </span>
          <span>
            The figures inside the stages are written by{" "}
            {callerFigureOf(state)
              ? "the caller's own formatter, which capitalises its thousands where the kit's own writes them with a lower-case k"
              : "the kit, which writes 10 000 and up with a lower-case k"}
            ; the pale stage colour this panel can ask for is {PALE_COLOUR}, chosen because the
            figures are painted white whatever stands under them.
          </span>
        </span>
      }
    />
  );
}

export default FunnelChartPlayground;
