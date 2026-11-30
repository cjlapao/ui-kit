import { useEffect, useRef, useState, type ReactNode } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CARD_REPORT_ATTR,
  CATEGORY_REPORT_ATTR,
  CHART_TITLE,
  chipsOf,
  COMBO_FILENAME,
  crosshairXOf,
  autoIdOf,
  DIM_REPORT_ATTR,
  ENTRANCE_REPORT_ATTR,
  groupOpacityOf,
  HINT_AXES,
  HINT_CANVAS,
  HINT_CARD,
  HINT_DIM,
  HINT_ENTRANCE,
  HINT_LEGEND,
  HINT_LEAD,
  HINT_MARKS,
  HINT_RECIPES,
  HINT_SCALE,
  HINT_SHAPE,
  HINT_TITLE,
  axisTextsOf,
  barRectsOf,
  cardOf,
  dataSigOf,
  LEFT_AXIS_SELECTOR,
  LEGEND_REPORT_ATTR,
  lineVerticesOf,
  MARK_REPORT_ATTR,
  PANEL_HINT_ATTR,
  pathsOf,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  plotBoxOf,
  RIGHT_AXIS_SELECTOR,
  SCALE_REPORT_ATTR,
  seriesGroupsOf,
  seriesIdsOf,
  STAGE_ATTR,
  strokePathOf,
  type ComboRecipe,
  type ComboRow,
  type ComboSeriesSpec,
  X_AXIS_SELECTOR,
} from "./comboFixture";
import {
  COMBO_CONFIG,
  comboCode,
  recipeOf,
  replayKeyOf,
  rowsFor,
  sideOf,
  sourceIdOf,
  stageRowsOf,
  targetIndexOf,
  targetSpecOf,
} from "./comboPlayground";

/**
 * The Combo stage: one root, several cartesian children, and the readouts that
 * quote what the document actually holds.
 *
 * Every prop the stage hands the kit is read from the same state the Code view
 * reads, through the same readers. Where the Code view leaves a prop out because
 * it matches the kit's own default, the stage writes that default explicitly: the
 * two agree because both are the kit's documented value, not because one copies
 * the other.
 */

type Values = Record<string, string | number | boolean>;

const text = (state: Values, id: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : "";

const word = (state: Values, id: string, fallback: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : fallback;

const flag = (state: Values, id: string): boolean => state[id] === true;

const num = (state: Values, id: string): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};

const join = (values: readonly string[]): string =>
  values.length === 0 ? "nothing" : values.join(", ");

const round = (value: number): string => (Math.round(value * 10) / 10).toString();

const listed = (values: readonly string[], limit = 4): string => {
  const shown = values.slice(0, limit).map((value) => `"${value}"`);
  const rest = values.length - shown.length;
  return shown.join(", ") + (rest > 0 ? ` and ${rest} more` : "");
};

const barCountOf = (recipe: ComboRecipe): number =>
  recipe.series.filter((spec) => spec.kind === "bar").length;

/** A month name starts with letters; a compact figure does not. */
const readsAsName = (label: string): boolean => /^[A-Za-z]{3}/.test(label);

/**
 * Where a marker's path begins. A circle's path starts one radius left of the
 * centre it stands on, so the readout quotes the start and says so rather than
 * inventing a centre the path does not carry.
 */
const firstMarkerStartOf = (group: Element | null): string => {
  const stroke = strokePathOf(group);
  for (const path of pathsOf(group)) {
    if (path === stroke) continue;
    const d = path.getAttribute("d") ?? "";
    const numbers = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
    if (numbers.length > 0) return round(Number(numbers[0]));
  }
  return "no path";
};

export const Stage = ({ state, data }: PlaygroundPreviewProps) => {
  const recipe = recipeOf(state);
  const renderer = word(state, "renderer", "svg");
  const Root = renderer === "canvas" ? Chart.Canvas : Chart.Svg;
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [tick, setTick] = useState(0);

  const plotRef = useRef<HTMLSpanElement | null>(null);
  const categoryRef = useRef<HTMLSpanElement | null>(null);
  const scaleRef = useRef<HTMLSpanElement | null>(null);
  const markRef = useRef<HTMLSpanElement | null>(null);
  const cardRef = useRef<HTMLSpanElement | null>(null);
  const legendRef = useRef<HTMLSpanElement | null>(null);
  const dimRef = useRef<HTMLSpanElement | null>(null);
  const entranceRef = useRef<HTMLSpanElement | null>(null);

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
    const groups = seriesGroupsOf(root);
    // Only the series that reached the document are in that list, so a group is found by the id the kit
    // gave it rather than by its place: a series the scales could not place is simply not there.
    const groupNamed = (position: number): Element | null =>
      groups.find((group) => group.getAttribute("data-chart-series") === autoIdOf(position)) ?? null;
    const ids = seriesIdsOf(root);
    const image = root.querySelector(PLOT_SELECTOR);
    const area = plotBoxOf(root);
    const xAxis = root.querySelector(X_AXIS_SELECTOR);
    const leftAxis = root.querySelector(LEFT_AXIS_SELECTOR);
    const rightAxis = root.querySelector(RIGHT_AXIS_SELECTOR);
    const leftTicks = axisTextsOf(leftAxis);
    const rightTicks = axisTextsOf(rightAxis);
    const chips = chipsOf(root);
    const card = cardOf(root);
    const crosshair = crosshairXOf(root);
    const loading = flag(state, "loading");
    const loaderType = word(state, "loaderType", "skeleton");
    const skeleton = loading && loaderType === "skeleton";
    const bars = recipe.series.filter((spec) => spec.kind === "bar");
    const lines = recipe.series.filter((spec) => spec.kind === "line");
    const dots = recipe.series.filter((spec) => spec.kind === "scatter");
    const cats = axisTextsOf(xAxis);
    const bandAxis = cats.length > 0 && readsAsName(cats[0]);
    // What the chips leave in the chart is what the scales were built from, so the domain line
    // below is read off the pressed state rather than off the recipe.
    const shownBars = bars.filter((spec) => {
      const position = recipe.series.indexOf(spec);
      return chips.length === 0 || (chips[position]?.pressed ?? true);
    });
    const namedByMonth = recipe.series.some((spec) => !spec.xField || spec.xField === "category");
    const plottedByNumber = recipe.series.some(
      (spec) => spec.xField !== undefined && spec.xField !== "category",
    );
    const neitherScale = namedByMonth && plottedByNumber;
    const hiddenIds = chips
      .filter((chip) => !chip.pressed)
      .map((chip, index) => ids[chips.indexOf(chip)] ?? `series-${index}`);
    // How many places a month's columns actually stand in is read off the document: written columns
    // piled by the mode share one x, and the count is not the number of series that asked to be bars.
    const columnXs = bars
      .map((spec) => barRectsOf(groupNamed(recipe.series.indexOf(spec)))[0]?.x)
      .filter((x): x is number => x !== undefined)
      .map((x) => round(x));
    const slots = Math.max(1, new Set(columnXs).size);
    const piled = word(state, "barMode", "group") !== "group" && columnXs.length > 1;
    const bandWidth = bandAxis && area ? area.width / cats.length : 0;

    // — The image, its name and what is inside it —
    if (plotRef.current) {
      plotRef.current.textContent = skeleton
        ? "the skeleton stands in the root's place: the image, the axes, the chips and the title are all replaced together, because the loader is not laid over them but put where they would be — and the box around the whole thing says aria-busy"
        : flag(state, "loading")
          ? "the chart is still in the document and a loader is laid over it: the image, the groups and the chips all survive, and the box around the whole thing says aria-busy — the only words any of this puts in front of a reader are the shared spinner's own, which are the one translated string on this page"
        : !image
          ? "no image element in the document"
          : `<${image.tagName.toLowerCase()}> is the whole chart to a screen reader: it carries role="img" and the name "${
              image.getAttribute("aria-label") ?? ""
            }", which is the title written on the chart first, the label written on the root second and one fixed word third; ${
              groups.length
            } ${
              groups.length === 1 ? "series group is" : "series groups are"
            } inside it, named ${listed(ids)} in the order the series are written${
              renderer === "canvas"
                ? " — on canvas there is no group to name, because the painter strokes one context and hands nothing back to the tree"
                : area
                  ? `; the plot box is x ${round(area.x)}, y ${round(area.y)}, ${round(
                      area.width,
                    )} by ${round(area.height)} pixels, measured off the rect the hover layer brings`
                  : "; no rect lies over the plot to witness the box the marks live in, because that rect is brought by the hover element"
            }`;
    }

    // — The positions every series shares —
    if (categoryRef.current) {
      const lists = recipe.series.map((spec) => stageRowsOf(state, spec));
      const longest = Math.max(0, ...lists.map((rows) => rows.length));
      categoryRef.current.textContent = skeleton
        ? "the category strip is under the skeleton with everything else"
        : cats.length === 0
          ? renderer === "canvas"
            ? "the strip writes no labels on canvas: the axis element asks which painter it is standing in before it strikes one"
            : !flag(state, "axesEnabled")
              ? "the strip writes no labels, because the root has the axis chrome switched off and the element renders nothing at all — the margins it would have been drawn in stay reserved"
              : neitherScale
                ? "the strip kept its line and lost every label: some of the series were plotted by a number and some by a name, so the scale they all share was built out of both kinds at once, which is a range nothing can be placed on — and every mark in the chart is painted or not by the same answer"
                : "the strip holds no labels, which means it was given no categories to name"
          : !bandAxis
            ? `the strip holds ${cats.length} numeric ${
                cats.length === 1 ? "label" : "labels"
              } — ${listed(cats.slice(0, 3))} … — because at least one series was plotted by a number, and the kit builds bands only when every x every cartesian series handed it is a string${
                bars.length > 0
                  ? "; the columns are still mounted and painted nothing, since a column is laid out inside a band and there is no band to lay one out in"
                  : ""
              }`
            : `the strip holds ${cats.length} positions — ${listed(
                cats,
                4,
              )}${cats.length > 4 ? " …" : ""} — built once from every cartesian series in the order they are written, in first-seen order, so the longest list rules the axis: the longest series was handed ${longest} ${
                longest === 1 ? "row" : "rows"
              } and a series with fewer simply has no mark at the positions it never named`;
    }

    // — The two scales —
    if (scaleRef.current) {
      const target = targetSpecOf(state);
      const onRight = target !== null && sideOf(state) === "right";
      scaleRef.current.textContent =
        renderer === "canvas"
          ? `on canvas no value axis writes anything into the document: the axis element asks which painter it is standing in before it strikes a single tick, so ${
              leftTicks.length + rightTicks.length
            } ticks are in the tree${
              onRight ? ", and the series moved across is measured against a second scale nobody drew" : ""
            }`
          : !flag(state, "axesEnabled")
        ? `both value axes are switched off at the root, so no tick, no gridline and none of the room a second scale would have been given is in the document${
            onRight
              ? " — and the series moved across is still measured against a second scale, painted against nothing"
              : ""
          }`
        : `the left scale struck ${leftTicks.length} ${
            leftTicks.length === 1 ? "tick" : "ticks"
          } — ${join(leftTicks)}; ${
            rightAxis
              ? `the second scale struck ${rightTicks.length} ${
                  rightTicks.length === 1 ? "tick" : "ticks"
                } — ${join(rightTicks)}, and never a gridline, because the gridlines are asked for on the left alone`
              : onRight
                ? "no second axis element was written, yet the series moved across is measured against a second scale: the element reserves the room, the series is what creates the scale"
                : "no second scale exists, because no series asked to be measured against one"
          }; ${
            shownBars.length > 0
              ? "a column is on the chart, so the left domain is pulled down to include nought and every column stands on one line"
              : "no column is on the chart, so the left domain is the values with room above and below rather than a floor at nought"
          }`;
    }

    // — What each series struck —
    if (markRef.current) {
      const parts: string[] = [];
      for (const spec of bars) {
        const group = groupNamed(recipe.series.indexOf(spec));
        if (!group) {
          parts.push(
            `the columns named "${spec.name}" never reached the document at all: no group was written for them, because a column is laid out inside a band and the scale this chart shares has no bands in it`,
          );
          continue;
        }
        const rects = barRectsOf(group);
        parts.push(
          `the columns named "${spec.name}" are ${rects.length} ${
            rects.length === 1 ? "rect" : "rects"
          }${
            rects.length > 0
              ? `, the first standing at x ${round(rects[0].x)} ${round(
                  rects[0].width,
                )}px wide and ${round(rects[0].height)}px tall in a band of ${round(
                  bandWidth,
                )}px divided ${
                  slots === 1
                    ? piled
                      ? `whole, with ${columnXs.length} columns for the same month standing on that one x, one above the next`
                      : "whole"
                    : `into ${slots} slots`
                }`
              : ", painted nothing at all"
          }`,
        );
      }
      for (const spec of lines) {
        const group = groupNamed(recipe.series.indexOf(spec));
        if (!group) {
          parts.push(
            `the stroke named "${spec.name}" never reached the document at all: no group was written for it`,
          );
          continue;
        }
        const vertices = lineVerticesOf(group);
        parts.push(
          `the stroke named "${spec.name}" carries ${vertices.length} ${
            vertices.length === 1 ? "vertex" : "vertices"
          }${
            vertices.length > 0 ? `, its first at x ${round(vertices[0].x)}` : ", struck as nothing"
          }`,
        );
      }
      for (const spec of dots) {
        const group = groupNamed(recipe.series.indexOf(spec));
        if (!group) {
          parts.push(
            `the markers named "${spec.name}" never reached the document at all: no group was written for them`,
          );
          continue;
        }
        const marks = pathsOf(group).filter((path) => path !== strokePathOf(group));
        parts.push(
          `the markers named "${spec.name}" are ${marks.length} ${
            marks.length === 1 ? "path" : "paths"
          }${
            marks.length > 0
              ? `, the first struck from x ${firstMarkerStartOf(group)}${
                  flag(state, "bubble")
                    ? ", its radius taken from its own value"
                    : ", all of them at the kit's smallest radius"
                }`
              : ", struck as nothing"
          }`,
        );
      }
      const firstBarSpec = bars[0];
      const firstBars = firstBarSpec ? barRectsOf(groupNamed(recipe.series.indexOf(firstBarSpec))) : [];
      const lineSpec = recipe.series.find((spec) => spec.kind === "line");
      const lineXs = lineVerticesOf(
        lineSpec ? groupNamed(recipe.series.indexOf(lineSpec)) : null,
      ).map((point) => point.x);
      const barCentres = firstBars.map((rect) => rect.x + rect.width / 2);
      const shared =
        barCentres.length > 0 &&
        lineXs.length > 0 &&
        barCentres.length === lineXs.length &&
        barCentres.every((centre, index) => Math.abs(centre - (lineXs[index] ?? NaN)) < 1.5);
      markRef.current.textContent =
        parts.length === 0
          ? "no series is mounted"
          : `${parts.join("; ")}. ${
              renderer === "canvas"
                ? "On canvas there is nothing in the document to measure: the readouts are empty while the painter strokes the same geometry into one context"
                : bars.length > 0 && lines.length > 0
                  ? shared
                    ? `the centre of each column and the vertex over it are the same x to within a pixel and a half — a band of ${round(
                        bandWidth,
                      )}px is divided into ${slots} ${
                        slots === 1 ? "slot" : "slots"
                      } for the ${bars.length} ${
                        bars.length === 1 ? "column that is" : "columns that are"
                      } written, and the stroke puts its vertex at the middle of the whole band, which is why a marker can be read straight off the line it belongs to`
                    : `the column centres and the stroke's vertices do not agree: ${barCentres.length} ${
                        barCentres.length === 1 ? "centre" : "centres"
                      } against ${lineXs.length} ${
                        lineXs.length === 1 ? "vertex" : "vertices"
                      }`
                  : "there are two kinds of mark here for nothing to be lined up against"
            }`;
    }

    // — The card —
    if (cardRef.current) {
      cardRef.current.textContent = !flag(state, "cardOn")
        ? "no card element is mounted, and the pointer still gets an answer: the dashed vertical is struck and the dots still appear, because neither is asked for by the card"
        : !flag(state, "hoverOn")
          ? "nothing can summon the card: with no element letting the pointer in, the root never reads the pointer, so there is no hover to answer for"
          : word(state, "cardMode", "shared") === "follow"
            ? 'the card is not in the document, because this mode cannot be mounted at all: told to keep only the row nearest the pointer, the element picks the nearest of the hovered rows before it asks whether anything is hovered, that list is empty while the pointer is elsewhere, and the render throws — so the preview leaves the element out to keep the rest of the chart standing, while the Code view goes on printing what the lever asks for'
          : !card
            ? "no card is up: the pointer has not been set on a position any series answers for"
            : `the card is headed "${card.header}", which is the hovered position itself, and holds ${
                card.rows.length
              } ${card.rows.length === 1 ? "row" : "rows"} in the order the series are written — ${join(
                card.rows.map((row) => `"${row.name}" at ${row.value}`),
              )}${
                crosshair.length > 0
                  ? `; a dashed vertical stands at x ${crosshair}, struck for any hover in any mode rather than asked for by this element`
                  : ""
              }${
                card.colourHidden
                  ? "; each row's own swatch takes its colour from an inline background shorthand, which this browser keeps out of the style attribute altogether, so colours are read from the chips, where they are real attributes"
                  : ""
              }`;
    }

    // — The chips —
    if (legendRef.current) {
      legendRef.current.textContent = !flag(state, "legendOn")
        ? `no chips at all, with ${recipe.series.length} ${
            recipe.series.length === 1 ? "series on" : "series on"
          } the chart and nothing in the document to address one of them by`
        : `${chips.length} ${chips.length === 1 ? "chip" : "chips"}, one per series, each a button carrying its series' name and saying whether that series is showing — ${join(
            chips.map(
              (chip) =>
                `"${chip.name}" (${chip.shape}${chip.color ? ` in ${chip.color}` : ""}${
                  chip.dash.length > 0 ? `, dashed ${chip.dash}` : ""
                }${chip.pressed ? ", showing" : ", hidden"})`,
            ),
          )}`;
    }

    // — What the pointer leaves in the dark —
    if (dimRef.current) {
      const dim = word(state, "hoverDim", "1");
      const lit = card ? new Set(card.rows.map((row) => row.name)) : null;
      const states = recipe.series.map((spec, position) => {
        const group = groupNamed(position);
        const name = spec.name;
        if (!group) return `"${name}" is not in the document at all`;
        const opacity = groupOpacityOf(group);
        return `"${name}" at ${opacity.length === 0 ? "full" : opacity}${
          lit ? (lit.has(name) ? " (in the card)" : " (out of the card)") : ""
        }`;
      });
      dimRef.current.textContent =
        recipe.series.length === 0
          ? "no series group in the document to dim"
          : `dimming is set to ${dim} and the opacity each series group carries now is ${join(
              states,
            )}${
              card
                ? "; the card is up, and every series in it is lit by definition — dimming reaches only a series with no answer at the hovered position, which in a combo whose series share their positions is usually none of them"
                : "; with no card up, every series the chart registered is a candidate for the dark"
            }`;
    }

    // — The clock the entrance is keyed on —
    if (entranceRef.current) {
      const lists = recipe.series.map((spec) => rowsFor(state, sourceIdOf(spec)));
      const sig = dataSigOf(
        recipe.series.map((_, position) => autoIdOf(position)),
        lists,
        hiddenIds,
      );
      const rows = lists.reduce((total, list) => total + list.length, 0);
      entranceRef.current.textContent = `${recipe.series.length} ${
        recipe.series.length === 1 ? "series" : "series"
      }, ${rows} ${rows === 1 ? "row" : "rows"} between them, ${
        hiddenIds.length
      } hidden — the signature the kit's own clock is keyed on, restated from these rows, is ${sig.slice(
        0,
        88,
      )}${sig.length > 88 ? " …" : ""}: a series' name, how many rows it has, its first row, its last row, and which chips are pressed. Nothing a middle row holds is in it. ${
        flag(state, "animate")
          ? `The entrance this chart was mounted with runs on the caller's own ${num(
              state,
              "animDuration",
            )} ms — the kit's trigger is the signature above and never the clock, so a chart had to be mounted again for a longer one to be seen`
          : "The caller handed false for the entrance, so there is no clock and the chart arrived finished"
      }`;
    }
  }, [state, data, tick]);

  const rowsOf = (spec: ComboSeriesSpec): ComboRow[] =>
    (data[sourceIdOf(spec)] as ComboRow[] | undefined) ?? [];

  const colourFor = (index: number): string | undefined => {
    if (targetIndexOf(state) !== index) return undefined;
    const mode = word(state, "seriesColour", "palette");
    if (mode === "known") return "sky";
    if (mode === "unknown") return "seagreen";
    return undefined;
  };

  const stacked = word(state, "barMode", "group") !== "group";
  const rightSeries = targetSpecOf(state) !== null && sideOf(state) === "right";

  const children: ReactNode[] = [];
  if (flag(state, "titleOn")) {
    children.push(<Chart.Title key="title" title={CHART_TITLE} subtitle={recipe.subtitle} />);
  }
  recipe.series.forEach((spec, index) => {
    const key = `${spec.kind}-${spec.name}`;
    const colour = colourFor(index);
    const side = rightSeries && targetIndexOf(state) === index ? "right" : "left";
    if (spec.kind === "bar") {
      children.push(
        <Chart.Bar
          key={key}
          data={rowsOf(spec)}
          categoryXField="category"
          valueYField={spec.valueField}
          name={spec.name}
          color={colour}
          mode={word(state, "barMode", "group") as "group" | "stack" | "percent"}
          orientation={word(state, "barOrientation", "vertical") as
            | "vertical"
            | "horizontal"}
          cornerRadius={num(state, "cornerRadius")}
          segmentGap={num(state, "segmentGap")}
          stackId={
            barCountOf(recipe) > 1 && stacked
              ? word(state, "stackSharing", "shared") === "each"
                ? spec.name.toLowerCase().replace(/[^a-z0-9]/g, "")
                : "all"
              : undefined
          }
        />,
      );
    } else if (spec.kind === "line") {
      children.push(
        <Chart.Line
          key={key}
          data={rowsOf(spec)}
          categoryXField="category"
          valueYField={spec.valueField}
          name={spec.name}
          color={colour}
          yFieldAxis={side}
          lineStyle={word(state, "lineStyle", "solid") as "solid" | "dashed" | "dotted"}
          lineStrokeWidth={num(state, "lineStrokeWidth")}
          curve={word(state, "curve", "linear") as "linear" | "smooth" | "step"}
          showMarkers={flag(state, "showMarkers")}
          fillOpacity={num(state, "fillOpacity")}
          connectNulls={word(state, "connectNulls", "gap") as "gap" | "connect" | "zero"}
        />,
      );
    } else {
      children.push(
        <Chart.Scatter
          key={key}
          data={rowsOf(spec)}
          xField={spec.xField && spec.xField !== "category" ? spec.xField : "category"}
          yField={spec.valueField}
          name={spec.name}
          color={colour}
          yFieldAxis={side}
          markerShape={word(state, "scatterShape", "circle") as
            | "circle"
            | "square"
            | "triangle"
            | "diamond"
            | "cross"
            | "star"}
          borderWidth={num(state, "scatterBorder")}
          opacity={num(state, "scatterOpacity")}
          sizeField={flag(state, "bubble") ? spec.valueField : undefined}
        />,
      );
    }
  });

  // The strip and the ticks come from these two elements and from nowhere else, so the stage mounts
  // both whatever the levers say — the same list the Code view prints.
  children.push(<Chart.XAxis key="xaxis" label={text(state, "xLabel") || undefined} />);
  {
    const format = word(state, "leftFormat", "kit");
    children.push(
      <Chart.YAxis
        key="leftaxis"
        label={text(state, "leftLabel") || undefined}
        tickCount={num(state, "leftTickCount")}
        format={
          format === "thousands"
            ? (t: number) => `${(t / 1000).toFixed(0)}K`
            : format === "oneDecimal"
              ? (t: number) => t.toFixed(1)
              : undefined
        }
      />,
    );
  }
  if (rightSeries && flag(state, "rightAxisEl")) {
    children.push(
      <Chart.YAxis
        key="rightaxis"
        axis="right"
        label={text(state, "rightLabel") || undefined}
      />,
    );
  }
  if (flag(state, "legendOn")) {
    children.push(
      <Chart.Legend
        key="legend"
        orientation={word(state, "legendOrientation", "horizontal") as
          | "horizontal"
          | "vertical"}
      />,
    );
  }
  // `mode="follow"` is the one documented card setting that cannot be mounted at all: the element
  // reduces the list of hovered rows before it checks whether anything is hovered, and with the
  // pointer elsewhere that list is empty. The Code view still prints what the lever asks for.
  if (flag(state, "cardOn") && word(state, "cardMode", "shared") !== "follow") {
    const format = word(state, "cardFormat", "kit");
    children.push(
      <Chart.Tooltip
        key="card"
        mode={word(state, "cardMode", "shared") as "shared" | "follow" | "crosshair"}
        itemFormat={
          format === "named"
            ? (value: number, name: string) => `${name}: ${value}`
            : format === "rounded"
              ? (value: number) => Math.round(value).toString()
              : undefined
        }
      />,
    );
  }
  if (flag(state, "hoverOn")) {
    children.push(<Chart.Hover key="hover" />);
  }

  const aria = text(state, "ariaLabel");

  return (
    <div className="flex w-full flex-col gap-3" {...{ [STAGE_ATTR]: "true" }}>
      <div ref={chartRef} className="w-full max-w-4xl">
        <Root
          key={replayKeyOf(state)}
          height={num(state, "height")}
          axes={flag(state, "axesEnabled")}
          ariaLabel={aria.length > 0 ? aria : undefined}
          hoverDim={Number(word(state, "hoverDim", "1"))}
          loading={flag(state, "loading")}
          loaderType={word(state, "loaderType", "skeleton") as
            | "skeleton"
            | "spinner"
            | "progress"}
          animation={
            flag(state, "animate")
              ? { duration: num(state, "animDuration"), easing: "easeOutQuart" }
              : false
          }
        >
          {children}
        </Root>
      </div>
      <div className="flex flex-col gap-1 text-xs text-neutral-600 dark:text-neutral-400">
        <span {...{ [PLOT_REPORT_ATTR]: "true" }} ref={plotRef} />
        <span {...{ [CATEGORY_REPORT_ATTR]: "true" }} ref={categoryRef} />
        <span {...{ [SCALE_REPORT_ATTR]: "true" }} ref={scaleRef} />
        <span {...{ [MARK_REPORT_ATTR]: "true" }} ref={markRef} />
        <span {...{ [CARD_REPORT_ATTR]: "true" }} ref={cardRef} />
        <span {...{ [LEGEND_REPORT_ATTR]: "true" }} ref={legendRef} />
        <span {...{ [DIM_REPORT_ATTR]: "true" }} ref={dimRef} />
        <span {...{ [ENTRANCE_REPORT_ATTR]: "true" }} ref={entranceRef} />
      </div>
    </div>
  );
};

export function ComboChartPlayground() {
  const playground = usePlayground(COMBO_CONFIG);
  const state = playground.state;
  const recipe = recipeOf(state);
  const renderer = word(state, "renderer", "svg");
  const loading = flag(state, "loading");
  const loaderType = word(state, "loaderType", "skeleton");
  const target = targetSpecOf(state);
  const axesOff = !flag(state, "axesEnabled");

  return (
    <Playground
      playground={playground}
      code={comboCode}
      preview={Stage}
      filename={COMBO_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          <span>{HINT_LEAD}</span>
          <span>{HINT_RECIPES}</span>
          <span>
            {recipe.note.charAt(0).toUpperCase() + recipe.note.slice(1)}; the rows the chart is
            painted with are the rows the Code view declares, so the picture and the snippet cannot
            drift apart.
          </span>
          {recipe.series.length > 1 && <span>{HINT_SHAPE}</span>}
          <span>{HINT_AXES}</span>
          <span>{HINT_SCALE}</span>
          <span>{HINT_MARKS}</span>
          {flag(state, "cardOn") && <span>{HINT_CARD}</span>}
          {flag(state, "legendOn") && <span>{HINT_LEGEND}</span>}
          {flag(state, "hoverOn") && <span>{HINT_DIM}</span>}
          <span>{HINT_ENTRANCE}</span>
          {loading && (
            <span>
              {loaderType === "skeleton"
                ? "The skeleton is put where the plot, the axes, the chips and the title would be, rather than laid over them, so the readouts can only report what is left in the document."
                : "This loader is laid over the plot rather than put in its place, so the marks stay in the document behind the cover."}
            </span>
          )}
          {axesOff && target !== null && sideOf(state) === "right" && (
            <span>
              With <C>axes</C> off at the root, the room a second scale would have been given is not
              reserved either: the series moved across keeps its scale and loses the margin that was
              meant to hold its numbers.
            </span>
          )}
          <span>{HINT_TITLE}</span>
          {target === null && (
            <span>
              One series only, so there is no second series to move onto a scale of its own and no
              second scale to write.
            </span>
          )}
          {renderer === "canvas" && <span>{HINT_CANVAS}</span>}
        </span>
      }
    />
  );
}

export default ComboChartPlayground;
