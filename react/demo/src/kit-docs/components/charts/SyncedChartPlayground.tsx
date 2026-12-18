/**
 * The synced-charts stage: the live preview `<Playground>` frames, the readouts
 * the tests measure, and the panel note.
 *
 * Everything the stage says about the two charts is read out of the document the
 * kit painted, not from the state that asked for it — which matters more here
 * than on a single-chart page, because the claim under test is what one chart
 * *did* after another one was pointed at. The readouts therefore sit outside the
 * observed cells and are recomputed by an observer on them: a card the kit put up
 * is a mutation, and a mutation is what makes the stage talk.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Chart } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import { C } from "../../shared/A11ySections";
import {
  A_NAME_DEFAULT,
  A_REPORT_ATTR,
  B_NAME_DEFAULT,
  B_REPORT_ATTR,
  C_NAME,
  C_REPORT_ATTR,
  CARD_SELECTOR,
  CELL_A_ATTR,
  CELL_B_ATTR,
  CELL_C_ATTR,
  GROUP_REPORT_ATTR,
  HINT_CLEAR,
  HINT_DOMAIN,
  HINT_CLOCKS,
  HINT_JOIN,
  HINT_LEAD,
  HINT_LEGENDS,
  HINT_MID_HEIGHT,
  HINT_STALE,
  HINT_TALK_AND_LISTEN,
  emptyCoverOf,
  PAIR_REPORT_ATTR,
  PANEL_HINT_ATTR,
  SCOPE_REPORT_ATTR,
  STAGE_ATTR,
  ariaLabelFor,
  AUTO_DOMAIN_A,
  AUTO_DOMAIN_B,
  SYNCED_FILENAME,
  cardHeaderOf,
  cardOf,
  cardRowsOf,
  crosshairShapeOf,
  legendChipsOf,
  markCountOf,
  plotOf,
  pointerLayerOf,
  type SeriesKind,
  type SolarCell,
  type SyncedRow,
} from "./syncedFixture";
import {
  SYNCED_CONFIG,
  cardOnOf,
  cellsOf,
  rowsAOf,
  rowsBOf,
  rowsCOf,
  groupOnOf,
  joinOf,
  loadingBOf,
  mismatchOn,
  pointerOnOf,
  replayKeyOf,
  seriesAOf,
  seriesBOf,
  seriesCOf,
  syncedCode,
  thirdOnOf,
  isCartesian,
} from "./syncedPlayground";

const word = (state: PlaygroundPreviewProps["state"], id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : fallback;
};

const num = (state: PlaygroundPreviewProps["state"], id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

const CARD_PHRASE: Record<string, string> = {
  line: "a line",
  bar: "columns",
  radar: "a radar",
  heatmap: "a heatmap",
  pie: "a pie",
};

/** What one member can do, in the two directions the join has. */
const scopeOf = (kind: SeriesKind, pointer: boolean): string => {
  const talk = pointer
    ? isCartesian(kind)
      ? "names the category under the pointer"
      : kind === "radar"
        ? "names the axis it stands on"
        : kind === "heatmap"
          ? "names the hour of the cell under the pointer"
          : "names the category of the wedge under the pointer"
    : "has no pointer layer, so it never asks";
  const listen = isCartesian(kind)
    ? "and answers one with its own scale"
    : "and has no x scale to answer one with";
  return `${CARD_PHRASE[kind]}: ${talk}, ${listen}`;
};

interface MemberReport {
  readonly kind: SeriesKind;
  readonly painter: string;
  readonly pointer: boolean;
  readonly card: string;
  readonly crosshair: string;
  readonly marks: string;
  readonly chips: string;
  readonly joined: boolean;
}

const memberReport = (
  cell: HTMLElement | null,
  kind: SeriesKind,
  painter: string,
  asked: boolean,
  joined: boolean,
): MemberReport => {
  if (!cell) {
    return {
      kind,
      painter,
      pointer: asked,
      card: "nothing is mounted yet",
      crosshair: "no crosshair",
      marks: "no marks",
      chips: "no chips",
      joined,
    };
  }
  const card = cardOf(cell);
  const shape = crosshairShapeOf(cell);
  const rows = card ? cardRowsOf(card) : [];
  return {
    kind,
    painter,
    pointer: asked && pointerLayerOf(cell) !== null,
    card: card
      ? `a card naming “${cardHeaderOf(card)}”${rows.length > 0 ? ` with ${rows.join(", ")}` : " listing nothing"}`
      : "no card",
    crosshair: shape
      ? `a crosshair on x=${Math.round(shape.x)}, spanning ${Math.round(shape.y1)} to ${Math.round(shape.y2)}`
      : "no crosshair",
    marks: `${markCountOf(cell)} marks drawn${plotOf(cell) ? "" : " and no plot"}${
      emptyCoverOf(cell) ? ", under the kit's own “No data” cover" : ""
    }`,
    chips: `${legendChipsOf(cell).length} chips`,
    joined,
  };
};

const describe = (label: string, report: MemberReport, missing: boolean): string =>
  missing
    ? `${label}: nothing is mounted there.`
    : `${label}: ${CARD_PHRASE[report.kind]} drawn by ${report.painter}, ${report.joined ? "in the group" : "outside the group"}, ${report.pointer ? "with" : "without"} a pointer layer; ${report.marks}; ${report.chips}; ${report.crosshair}; ${report.card}.`;

export const Stage = ({ state, data }: PlaygroundPreviewProps) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cellARef = useRef<HTMLDivElement | null>(null);
  const cellBRef = useRef<HTMLDivElement | null>(null);
  const cellCRef = useRef<HTMLDivElement | null>(null);
  const [tick, setTick] = useState(0);

  const kindA = seriesAOf(state);
  const kindB = seriesBOf(state);
  const kindC = seriesCOf(state);
  const third = thirdOnOf(state);
  const grouped = groupOnOf(state);
  const joinA = joinOf(state, "A");
  const joinB = joinOf(state, "B");
  const joinC = joinOf(state, "C");
  const pointerA = pointerOnOf(state, "A");
  const pointerB = pointerOnOf(state, "B");
  const pointerC = pointerOnOf(state, "C");
  const painterA = word(state, "rendererA", "svg");
  const painterB = word(state, "rendererB", "svg");
  const cardMode = word(state, "cardMode", "shared");
  const motion = word(state, "motion", "kit");
  const nameA = word(state, "nameA", A_NAME_DEFAULT);
  const nameB = word(state, "nameB", B_NAME_DEFAULT);
  const key = replayKeyOf(state);

  const rowsA = (data.rows as SyncedRow[] | undefined) ?? rowsAOf(state);
  const rowsB = (data.secondRows as SyncedRow[] | undefined) ?? rowsBOf(state);
  const rowsC = (data.thirdRows as SyncedRow[] | undefined) ?? rowsCOf(state);
  const cells = (data.cells as SolarCell[] | undefined) ?? cellsOf(state);
  const thirdCells = (data.thirdCells as SolarCell[] | undefined) ?? cellsOf(state);

  // The kit's hover state lives inside each root, so the stage cannot see it in
  // props — it watches the document each member paints instead.
  useEffect(() => {
    const root = stageRef.current;
    if (!root) return;
    const read = () => setTick((value) => (value + 1) % 1000);
    read();
    const observer = new MutationObserver(read);
    for (const cell of [cellARef.current, cellBRef.current, cellCRef.current]) {
      if (cell) observer.observe(cell, { childList: true, subtree: true, attributes: true });
    }
    return () => observer.disconnect();
  }, [key]);

  const reportA = memberReport(cellARef.current, kindA, painterA, pointerA, joinA && grouped);
  const reportB = memberReport(cellBRef.current, kindB, painterB, pointerB, joinB && grouped);
  const reportC = memberReport(cellCRef.current, kindC, "svg", pointerC, joinC && grouped);

  const cardsUp = useMemo(() => {
    const members = [
      { cell: cellARef.current, label: "first" },
      { cell: cellBRef.current, label: "second" },
      { cell: cellCRef.current, label: "third" },
    ].filter((entry) => entry.cell !== null);
    const named: string[] = [];
    for (const entry of members) {
      const card = entry.cell?.querySelector<HTMLElement>(CARD_SELECTOR);
      if (card) named.push(`${cardHeaderOf(card)} on the ${entry.label} chart`);
    }
    return named;
    // The readouts are re-taken whenever the observer notices a mutation.
  }, [tick, key]);

  const marked = [joinA, joinB, third ? joinC : false].filter(Boolean).length;
  const mounted = third ? 3 : 2;
  const listening = grouped ? marked : 0;

  const Root = painterA === "canvas" ? Chart.Canvas : Chart.Svg;
  const RootB = painterB === "canvas" ? Chart.Canvas : Chart.Svg;

  const animation =
    motion === "none" ? false : motion === "quick" ? { duration: 250 } : motion === "slow" ? { duration: 2000 } : undefined;

  const seriesOf = (kind: SeriesKind, rows: SyncedRow[], column: "temp" | "rain" | "wind", name: string) => {
    if (kind === "bar") {
      return (
        <Chart.Bar
          data={rows}
          categoryXField="label"
          valueYField={column}
          name={name}
        />
      );
    }
    if (kind === "radar") {
      return (
        <Chart.Radar
          data={rows}
          axisField="label"
          valueYField={column}
          name={name}
        />
      );
    }
    if (kind === "pie") {
      return (
        <Chart.Pie
          data={rows}
          categoryField="label"
          valueField={column}
          name={name}
        />
      );
    }
    return (
      <Chart.Line
        data={rows}
        categoryXField="label"
        valueYField={column}
        name={name}
        curve="smooth"
      />
    );
  };

  const heatOf = (heatCells: SolarCell[], name: string) => (
    <Chart.Heatmap
      data={heatCells}
      categoryYField="month"
      categoryXField="hour"
      valueField="value"
      name={name}
    />
  );

  const cardOfKind = (on: boolean) =>
    on ? <Chart.Tooltip mode={cardMode as "shared" | "follow" | "crosshair"} /> : null;

  /*
    The kit's own y-axis takes one `domain` rather than a floor and a ceiling,
    and works it out from the data when nobody hands it one. So the pair only
    reaches the axis once a reader has moved one of the two levers away from
    what the kit arrives at by itself: a chart nobody has touched is drawn on
    the kit's own nice domain, and a pinned domain is something the reader did
    on purpose and can see.
  */
  const yAxisOf = (side: "A" | "B") => {
    const auto = side === "A" ? AUTO_DOMAIN_A : AUTO_DOMAIN_B;
    const floor = num(state, side === "A" ? "minA" : "minB", auto[0]);
    const ceiling = num(state, side === "A" ? "maxA" : "maxB", auto[1]);
    const pinned = floor !== auto[0] || ceiling !== auto[1];
    const figures = word(state, "formatA", "plain");
    return (
      <Chart.YAxis
        {...(pinned ? { domain: [floor, ceiling] } : {})}
        {...(side === "A" && figures === "degrees"
          ? { format: (value: number) => `${value}\u00b0` }
          : side === "A" && figures === "percent"
            ? { format: (value: number) => `${value}%` }
            : {})}
      />
    );
  };

  const axesA = isCartesian(kindA) ? (
    <>
      <Chart.XAxis />
      {yAxisOf("A")}
    </>
  ) : null;

  const axesB = isCartesian(kindB) ? (
    <>
      <Chart.XAxis />
      {yAxisOf("B")}
    </>
  ) : null;

  const memberA = (
    <div className="flex flex-col gap-2" {...{ [CELL_A_ATTR]: kindA }} ref={cellARef}>
      <Root sync={joinA} height={num(state, "heightA", 250)} ariaLabel={ariaLabelFor(nameA)} animation={animation}>
        {kindA === "heatmap" ? heatOf(cells, nameA) : seriesOf(kindA, rowsA, "temp", nameA)}
        {axesA}
        {cardOfKind(cardOnOf(state, "A"))}
        {pointerA ? <Chart.Hover /> : null}
        <Chart.Legend position="top" />
      </Root>
    </div>
  );

  const memberB = (
    <div className="flex flex-col gap-2" {...{ [CELL_B_ATTR]: kindB }} ref={cellBRef}>
      <RootB
        sync={joinB}
        height={num(state, "heightB", 250)}
        loading={loadingBOf(state)}
        ariaLabel={ariaLabelFor(nameB)}
        animation={animation}
      >
        {kindB === "heatmap" ? heatOf(cells, nameB) : seriesOf(kindB, rowsB, "rain", nameB)}
        {axesB}
        {cardOfKind(cardOnOf(state, "B"))}
        {pointerB ? <Chart.Hover /> : null}
        <Chart.Legend position="top" />
      </RootB>
    </div>
  );

  const memberC = third ? (
    <div className="flex flex-col gap-2" {...{ [CELL_C_ATTR]: kindC }} ref={cellCRef}>
      <Chart.Svg sync={joinC} height={250} ariaLabel={ariaLabelFor(C_NAME)} animation={animation}>
        {kindC === "heatmap" ? heatOf(thirdCells, C_NAME) : seriesOf(kindC, rowsC, "wind", C_NAME)}
        {isCartesian(kindC) ? (
          <>
            <Chart.XAxis />
            <Chart.YAxis />
          </>
        ) : null}
        <Chart.Tooltip mode={cardMode as "shared" | "follow" | "crosshair"} />
        {pointerC ? <Chart.Hover /> : null}
        <Chart.Legend position="top" />
      </Chart.Svg>
    </div>
  ) : null;

  const pair = (
    <div className="grid gap-6 md:grid-cols-2">
      {memberA}
      {memberB}
      {memberC}
    </div>
  );

  return (
    <div className="flex flex-col gap-4" {...{ [STAGE_ATTR]: "true" }} ref={stageRef}>
      {grouped ? <Chart.Group>{pair}</Chart.Group> : pair}

      <div className="flex flex-col gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-[11px] leading-relaxed text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
        <span {...{ [GROUP_REPORT_ATTR]: "true" }}>
          {marked} of {mounted} members ask to join
          {grouped ? ", and a Chart.Group wraps them" : ", and nothing wraps them"}: {listening}{" "}
          {listening === 1 ? "member is" : "members are"} registered to the group
          {grouped ? "" : ", because the wrapper is what makes the prop mean anything"}.
        </span>
        <span {...{ [A_REPORT_ATTR]: "true" }}>{describe("First chart", reportA, false)}</span>
        <span {...{ [B_REPORT_ATTR]: "true" }}>{describe("Second chart", reportB, false)}</span>
        <span {...{ [C_REPORT_ATTR]: "true" }}>
          {third ? describe("Third chart", reportC, false) : "Third chart: nothing is mounted there."}
        </span>
        <span {...{ [PAIR_REPORT_ATTR]: "true" }}>
          {cardsUp.length === 0
            ? "No card is up on any member."
            : `${cardsUp.length} ${cardsUp.length === 1 ? "card is" : "cards are"} up: ${cardsUp.join(", ")}.`}
        </span>
        <span {...{ [SCOPE_REPORT_ATTR]: "true" }}>
          {scopeOf(kindA, pointerA)} · {scopeOf(kindB, pointerB)}
          {third ? ` · ${scopeOf(kindC, pointerC)}` : ""}
        </span>
      </div>
    </div>
  );
};

export function SyncedChartPlayground() {
  const playground = usePlayground(SYNCED_CONFIG);
  const state = playground.state;
  const grouped = groupOnOf(state);
  const mismatched = mismatchOn(state);

  return (
    <Playground
      playground={playground}
      code={syncedCode}
      preview={Stage}
      filename={SYNCED_FILENAME}
      hint={
        <span className="flex flex-col gap-1.5" {...{ [PANEL_HINT_ATTR]: "true" }}>
          <span>{HINT_LEAD}</span>
          <span>{HINT_JOIN}</span>
          <span>{HINT_TALK_AND_LISTEN}</span>
          <span>{HINT_MID_HEIGHT}</span>
          <span>{HINT_DOMAIN}</span>
          {!grouped && (
            <span>
              There is no group above these two, so <C>sync</C> is a prop nobody is listening for: each
              chart keeps its own hover and the pointer&apos;s question stops at the chart it landed on.
            </span>
          )}
          {mismatched && (
            <span>
              The second chart was given the months as counting numbers while the first still names them,
              so the name the first chart sends is a word the second has never heard, and it stays quiet
              rather than guessing which month was meant.
            </span>
          )}
          {(coverageIsGaps(state) || coverageIsShort(state)) && (
            <span>
              This member was given only part of the other chart&apos;s categories, so the category the
              pointer is on now may be one it was never handed at all — and the card it is already
              showing stays up, naming the month it was last told about.
            </span>
          )}
          <span>{HINT_STALE}</span>
          <span>{HINT_CLEAR}</span>
          <span>{HINT_LEGENDS}</span>
          <span>{HINT_CLOCKS}</span>
          {loadingBOf(state) && (
            <span>
              The covered chart is still a member: it is registered, it answers, and it puts a card over
              its own cover, because the loader covers the marks rather than the state they were built from.
            </span>
          )}
        </span>
      }
    />
  );
}

const coverageIsGaps = (state: PlaygroundPreviewProps["state"]): boolean =>
  word(state, "coverage", "same") === "gaps";

const coverageIsShort = (state: PlaygroundPreviewProps["state"]): boolean =>
  word(state, "coverage", "same") === "short";

export default SyncedChartPlayground;
