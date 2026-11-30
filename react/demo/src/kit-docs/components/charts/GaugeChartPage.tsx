import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import type { KeyboardBinding } from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { GaugeChartPlayground } from "./GaugeChartPlayground";
import GaugeSloBurn from "./examples/GaugeSloBurn";
import GaugeCo2 from "./examples/GaugeCo2";
import GaugeTemperature from "./examples/GaugeTemperature";
import gaugeSloBurnCode from "./examples/GaugeSloBurn.tsx?raw";
import gaugeCo2Code from "./examples/GaugeCo2.tsx?raw";
import gaugeTempCode from "./examples/GaugeTemperature.tsx?raw";
import {
  CHART_TITLE,
  FALLBACK_HEX,
  GAUGE_CENTER_TABLE,
  GAUGE_ENGLISH_ONLY,
  GAUGE_ENGINE_EXCERPTS,
  GAUGE_FEATURES_TABLE,
  GAUGE_NEVER_IN_CATALOG,
  GAUGE_ROOT_EXCERPTS,
  GAUGE_ROOT_TABLE,
  GAUGE_SERIES_EXCERPTS,
  GAUGE_SERIES_TABLE,
  GAUGE_TRANSLATED_BY_CALLER,
  PALETTE_FIRST,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  TARGET_HEX,
  TONE_HEX,
  TONE_NAME,
} from "./gaugeFixture";

/**
 * The Gauge page.
 *
 * The playground is the schema-driven one, so the controls, the stage and the Code view all come
 * out of the same field list, and every sentence below was written against something the stage can
 * be made to show. The three shipped examples stay exactly as they shipped: the burn-rate guardrail
 * on a quarter-turn-short sweep, the Mauna Loa donut on the carbon scale, and the temperature
 * semicircle with its Paris threshold.
 */

/**
 * There is no key handler anywhere under `react/src/components/chart`: the only focusable thing a
 * dial puts in the document is its legend chip, and a chip is a real <button>, so the keys that work
 * on it are the ones the browser gives a button for nothing.
 */
export const GAUGE_KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the legend chip, and nothing else. The band, its coloured segments, the rail and the target dot are painted rather than focusable, the centre readout is a plain div, and no element in this chart carries a tabindex.",
  },
  {
    keys: ["Enter"],
    action:
      "On the chip, takes the dial out and brings it back. The chip reports itself with aria-pressed; the group it belongs to goes to zero opacity with every path still standing in the document, and drops out of the hit test, so the pointer stops answering.",
  },
  {
    keys: ["Space"],
    action:
      "The same as Enter, because a chip is a button: the browser hands this key to it and the kit wrote no handler of its own to thank.",
  },
];

export const GaugeChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Gauge"
      description="A single reading on an arc track: value-space color zones (discrete bands or blended ramps), optional outside ticks, a target marker, and a 270°/180°/full sweep. The engine clamps the reading into the span before anything is drawn, paints the stretches nobody covered in its own grey, and refuses to do arithmetic at all on a span whose two ends are the same number."
    />

    <GaugeChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Edge SLO burn guardrail"
        description="A 270° gauge with a green→amber→red ramp, 40 threshold ticks and a target dot at the 90% freeze line. The value ticks up every 1.5 s and the arc morphs smoothly between readings."
        code={gaugeSloBurnCode}
        filename="GaugeSloBurn.tsx"
      >
        <GaugeSloBurn />
      </ExampleCard>
      <ExampleCard
        title="Atmospheric CO₂ — Mauna Loa"
        description="A ~300° donut on the 280–450 ppm scale: the gray track is the headroom above the current reading, and the center stacks value, unit, year-over-year delta and the pre-industrial baseline."
        code={gaugeCo2Code}
        filename="GaugeCo2.tsx"
      >
        <GaugeCo2 />
      </ExampleCard>
      <ExampleCard
        title="Global temperature anomaly"
        description="A 180° semicircle with four discrete zones — safe, warming, critical, and beyond-Paris — plus a target marker labeled at the 1.5°C Paris Agreement line."
        code={gaugeTempCode}
        filename="GaugeTemperature.tsx"
      >
        <GaugeTemperature />
      </ExampleCard>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The three shipped dials are the three shapes a guardrail is drawn in — a quarter turn short of a
        whole, a near-whole donut, and a semicircle — and they are not written the same way, which is
        worth knowing before copying one. The burn guardrail asks for its rail and its freeze line,{" "}
        <C>ticks</C> and <C>target</C>, and leaves the sweep and the hole to the engine: it is a 270°
        dial on the kit&apos;s own <C>1.5 * Math.PI</C> and a dial with a hole of <C>0.78</C> because
        nobody said otherwise. The carbon donut and the temperature semicircle go the other way: both
        write out <C>arcSpan</C> and <C>innerRadius</C> — an arc of 290 degrees out of a full turn round
        a hole of 0.8, and half a turn round a hole of 0.62 — and neither asks for a rail at all, so
        neither has marks to read the reading against. Only the temperature dial puts words beside its
        target. The carbon dial goes one step further and takes the middle over with <C>render</C>,
        because the figure it wants to stack there — the reading, the unit, the year over year delta, the
        pre-industrial baseline — is four lines where the kit offers three. One thing all three
        descriptions promise that the kit does not do: <C>value</C> changing does not re-run the
        entrance. The root decides whether to animate from a signature built out of each series&apos;{" "}
        <em>rows</em>, and a dial is registered with none at all, so a live feed writing a new number gets
        an arc that snaps to the new reading rather than sweeping to it. The stage replays the entrance
        when you move a lever because it remounts the chart, which is the difference.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          What the screen reader is told to trust is one element per painter: an{" "}
          <C>&lt;svg role=&quot;img&quot;&gt;</C> or a <C>&lt;canvas role=&quot;img&quot;&gt;</C>{" "}
          whose accessible name is <C>{CHART_TITLE}</C> — the title, failing that the{" "}
          <C>ariaLabel</C>, failing that the word <C>Chart</C>. A dial with a title therefore ignores
          its <C>ariaLabel</C> completely, and everything painted inside the image is decoration: the
          band, the sixteen segments per colour, the rail and the dot are paths, lines and a circle
          with fills and nothing else — no title, no description, no text a reader can walk. A gauge
          is announced as one image called “chart title” whatever number it is holding.
        </p>
        <p>
          The centre readout is the exception, and an exception worth understanding before you rely on
          it. <C>Chart.PieCenter</C> is HTML absolutely positioned over the middle of the chart,{" "}
          <em>outside</em> the image element, so a reader meets its three lines after the chart rather
          than inside it, and hears whatever words the caller wrote — nothing that says what the
          figure is a share of. Unasked, it writes the total it was handed, and the dial registers its
          total as the <em>ceiling</em> of the span: the stage opens on{" "}
          <C>{CHART_TITLE}</C> holding sixty-two and the middle printing <C>100</C>. Under the pointer
          the top line becomes the series name and the figure becomes the reading as the caller wrote
          it, which is the only moment the dial tells a reader the number it really holds.
        </p>
        <p>
          The legend chip is a real <C>&lt;button&gt;</C> reporting <C>aria-pressed</C>, which makes it
          the only thing in this chart a keyboard can reach; its label is the series name, so{" "}
          <C>name</C> is doing double duty as the accessible name of the only control a dial has. The
          loading skeleton is <C>aria-hidden</C> and replaces the whole subtree, image included, while
          the container announces <C>aria-busy</C>; the spinner and progress kinds arrive as the
          kit&apos;s shared loader, which is a <C>role=&quot;status&quot;</C> region whose spinner
          carries the one translated string anywhere near this chart, and whose progress bar publishes
          a number the chart takes from <C>loaderProgress</C> — the dial&apos;s own fraction is never
          consulted, so a progress loader over a gauge sits at zero until the caller says otherwise.
        </p>
        <p>
          A dial is the one series kind excused from the emptiness test, by name: the root calls a chart
          empty only when every series has no rows, and asks nothing of a gauge, so the kit&apos;s own{" "}
          <C>&quot;No data&quot;</C> can never be heard from this chart. Nor can its error line: a span
          whose ends are the same number, a reading that is not a number, and a set of zones that are
          all refused still paint a dial, so the two sentences the kit wrote for a chart in trouble are
          both unreachable here unless the caller raises them.
        </p>
        <KeyboardSupportTable bindings={GAUGE_KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          There is no key handler in the chart directory at all: no <C>onKeyDown</C>, no{" "}
          <C>tabIndex</C>, no focus ring drawn by the kit. The three rows above are the whole of it, and
          they are the browser&apos;s doing rather than the kit&apos;s — a chip is a button, so it is in
          the tab order and answers Enter and Space because that is what buttons do.
        </p>
        <p>
          Nothing about a dial can be steered from the keyboard: there is no way to move the reading, to
          step along the rail, to reach the target or to ask the centre to speak the number it holds
          while the pointer is elsewhere. The rail is not a slider and the dot is not a handle, and since
          the whole image is announced as one picture, a keyboard-only reader gets the title, the series
          name, and the three lines of the centre — which, as above, means the ceiling of the span. A
          dial that carries information somebody must be able to reach without a mouse needs that
          information in the page, in the caller&apos;s own words, beside the chart.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The pointer is answered only if the chart contains <C>Chart.Hover</C>. That element is what
          raises the flag the root reads before it does any hit testing at all; without it the{" "}
          <C>rect</C> that would catch the pointer is never mounted, no card is raised, and the centre
          keeps its unhovered three lines however the mouse moves over the plot. The playground ships
          with it and has a switch for it, because “the tooltip does not work” is a{" "}
          <C>Chart.Hover</C> bug nine times out of ten.
        </p>
        <p>
          The hit test then measures a band the painted arc was never given. The root takes{" "}
          <C>outer</C> as half the shorter side of the plot less a margin of <C>8</C>, refuses the
          pointer below <C>inner * 0.9</C> and above <C>outer * 1.1</C>, and checks the angle against
          the sweep — while the series, painting the same dial, subtracts a whole rail&apos;s worth of
          room first: <C>- 8 - (tickLength + 10)</C>. The stage puts both numbers in the same sentence so
          the disagreement can be seen rather than argued, and the preview test drives a pointer into the
          ring of air outside the painted rim to prove the dial answers where nothing is painted, and into
          the gap below the sweep to prove it refuses there, inside the box, where a reader would swear the
          dial continues.
        </p>
        <p>
          What the pointer gets is one line, because the dial is hit as one thing: the reading at index
          nought, in the series colour, with no <C>rawX</C> of its own — so the card opens on the chart
          title, which is what its header falls back to, and puts one line under it naming the series and
          quoting the reading. A reading outside the span is quoted in the card as the number the caller
          typed, while the arc was drawn from the clamped one, and a reading that is not a number is
          quoted as <C>NaN</C> over an arc sitting on the floor.
        </p>
        <p>
          The entrance squeezes every coloured segment along its own sweep — <C>endAngle = startAngle +
          max(0.0001, full * p)</C> — so a dial mid-growth is the whole band drawn thin rather than a band
          drawn partway round, and the last frame&apos;s zero-width sliver is what keeps a zero-span sweep
          from becoming a broken path. <C>animation=&quot;false&quot;</C> skips the clock outright, which is
          the honest way to measure anything here. The kind of entrance is settled once, by the root, and a
          dial never asks what it was: naming <C>sweep</C> for the shape changes what the snippet says and
          not what grows. And <C>hoverDim</C> — which the root clamps into place and hands to every series —
          is read by the series kinds that consult the context for it, and this one reads the context for the
          painter, the box, the clock, the theme and whether motion is allowed, never for the dimming. With
          one series in the chart there would be nothing to step back even if it did.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          {GAUGE_TRANSLATED_BY_CALLER[0]} {GAUGE_TRANSLATED_BY_CALLER[1]}
        </p>
        <ul className="ml-4 flex list-disc flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-400">
          {GAUGE_ENGLISH_ONLY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          {GAUGE_NEVER_IN_CATALOG[0]} {GAUGE_NEVER_IN_CATALOG[1]}
        </p>
        <p>
          The one string that does come from the catalog is the spinner&apos;s own label, key{" "}
          <C>{SPINNER_LOADING_KEY}</C>; the English catalogue reads <C>{SPINNER_LOADING_EN}</C> and the
          German build reads it as <C>{SPINNER_LOADING_DE}</C>, and it belongs to the shared loader
          rather than to the dial. The skeleton kind never reaches it, and neither kind is what a dial
          with a <C>loading</C> flag gets by default.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no mirroring
          anywhere in this tree. The band runs clockwise from wherever it was put, mapped through{" "}
          <C>x = cx + r * sin(a)</C> and <C>y = cy - r * cos(a)</C> with the gap centred at six
          o&apos;clock by <C>Math.PI + (Math.PI * 2 - arcSpan) / 2</C>, and the rail, the dot and the
          target&apos;s words are placed by the same two lines: geometry, not typography, none of which
          turns around. What does turn around is whatever is HTML rather than SVG — the legend row, the
          card&apos;s row and the centre readout are flex and text, so they reverse on their own under an
          ancestor <C>dir=&quot;rtl&quot;</C>, which is the browser and not the chart. A right-to-left
          product therefore gets a clockwise dial with a right-to-left middle, and the two never meet.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={GAUGE_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both painters take the same props and the same children, and which one you pick changes what is in
        the document rather than what is on screen: the canvas branch keeps no band, segments, rail or dot
        in the tree to inspect or count — the series registers a draw function and returns nothing — while
        the chip and the centre readout are HTML either way, which the stage demonstrates by going quiet
        about shapes and staying talkative about the rest. <C>height</C> is the side that sizes a dial,
        because the rim is half the shorter side less a margin: once the width is not the short side, more
        of it buys nothing. <C>hoverDim</C> is the prop this page has a control for and no use for, and the
        stage says so in the reader&apos;s own terms rather than hiding it. <C>loading</C> is the only way
        to see this chart without its dial, since a gauge is excused from the emptiness test by name.
      </p>
      <PropsTable title="Chart.Gauge" props={GAUGE_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The stage proves the three things here that are easiest to get wrong, and it proves them by
        measuring. The fills: with a set that covers <C>0</C> to <C>70</C>, <C>70</C> to <C>88</C> and{" "}
        <C>88</C> to <C>100</C>, the segments run from green through amber into red and each stretch is
        blended across its own whole width towards the follower, so the widest band in the chart is the
        one that never holds still — and where the zones leave a stretch, or refuse one, the fill is{" "}
        <C>{FALLBACK_HEX}</C>, the grey the engine keeps for itself. The colour: switch the tone to{" "}
        <C>{TONE_NAME}</C> and the chip&apos;s swatch and the centre&apos;s hovered figure go to{" "}
        <C>{TONE_HEX}</C> while every fill stays put; name a tone nobody has heard of and they go to{" "}
        <C>{PALETTE_FIRST}</C>, the palette entry for the series&apos; place, because an unknown tone is
        not an error, it is a fall-through. The rail: one mark more than the count, the first and the last
        standing on the ends of the sweep, majors stroked at <C>1.5</C> and minors at <C>1</C>, and a{" "}
        <C>length</C> that grows the rail shrinks the rim the band is cut to — visible by watching the
        segment radii move. <C>target</C> is painted <C>{TARGET_HEX}</C> whatever <C>color</C> says, at the
        middle of the band&apos;s thickness, and on a span whose ends agree the dot is simply not made.
      </p>
      <PropsTable title="Chart.PieCenter" props={GAUGE_CENTER_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Three lines, one figure, and no opinion about what any of them mean. The stage proves the two
        quirks that matter here: the readout unmounts itself when the geometry hands it a hole of zero —
        it asks for one before deciding whether it has anywhere to stand — so <C>innerRadius=&quot;0&quot;</C>{" "}
        loses the readout whatever these four props say, while <C>render</C> loses only the four props and
        not that condition. And the figure it writes unasked is the span&apos;s ceiling, not the reading:
        the dial opens on sixty-two and the middle says <C>100</C>, because the total a gauge registers is
        <C>max &gt; min ? max : 0</C>. The hovered percent line divides by that same total, so a dial on the
        carbon scale reports a share of 450 rather than of anything anybody chose; the shipped carbon dial
        writes its own middle for that reason. The box is sized off the hole — one and seven tenths its
        radius, with a floor of eighty pixels — which is what lets a dial with a thin band round a small
        hole get a readout wider than the hole it is meant to sit inside.
      </p>
      <PropsTable title="Chart.Legend / Chart.Tooltip / Chart.Hover" props={GAUGE_FEATURES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The three elements that draw no geometry of their own decide what the chart can be asked about. The
        stage proves the chip is one per series rather than one per colour — a dial is not treated as a pie,
        so it gets a single entry and the line-and-dot swatch a line chart&apos;s chip carries, in the
        resolved colour rather than any of the zone colours — and that pressing it takes the group to zero
        opacity without removing a single path from the tree. The card is proved by driving a pointer onto
        the band and reading its one row back, and <C>Chart.Hover</C> is proved by its absence: switch it
        off and the rect disappears, the card never comes up, and the middle stops answering.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The lines that decide how big the band is cut, what it is painted with, and what the middle is
        handed to say:
      </p>
      {GAUGE_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The engine&apos;s own answers — what a bad span becomes, which zones survive, how a blend runs, and
        when a mark is a mark:
      </p>
      {GAUGE_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And what the root settles for the pointer, on a rim the series never painted:
      </p>
      {GAUGE_ROOT_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
    </section>
  </div>
);

export default GaugeChartPage;
