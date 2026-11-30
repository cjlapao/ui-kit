import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { CandlestickChartPlayground } from "./CandlestickChartPlayground";
import CandlestickDemo from "./examples/CandlestickDemo";
import candlestickCode from "./examples/CandlestickDemo.tsx?raw";
import {
  CANDLE_AXIS_TABLE,
  CANDLE_ENGLISH_ONLY,
  CANDLE_NEVER_IN_CATALOG,
  CANDLE_ROOT_EXCERPTS,
  CANDLE_ROOT_TABLE,
  CANDLE_SERIES_EXCERPTS,
  CANDLE_SERIES_TABLE,
  CANDLE_TRANSLATED_BY_CALLER,
} from "./candlestickFixture";

export const CandlestickChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Candlestick"
      description="OHLC candles, hollow candles and OHLC bars from one array of sessions. Which way the session closed decides the colour, the close decides what the pointer reports, and the body has a width rule with a cap in it that the doc comment does not mention."
    />

    <CandlestickChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Candlestick"
        description="Three months of OHLC with a candle / hollow / OHLC-bar toggle, a target rule and a callout."
        code={candlestickCode}
        filename="CandlestickDemo.tsx"
      >
        <CandlestickDemo />
      </ExampleCard>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Read it beside the stage and one difference stands out: this example plots
        against a <C>date</C> column of <C>Date</C> objects, so the root takes the{" "}
        <C>createTimeScale</C> branch, the x labels are the ticks that scale invents
        rather than the rows&apos; own names, and vertical gridlines appear. The stage
        labels its sessions with text, which sends the same rows down the band-scale
        branch instead — no vertical gridlines at all, and candles that do not sit under
        their labels. The next section is about why.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A chart is one image to a screen reader, and the kit says so: the plot element
          carries <C>role=&quot;img&quot;</C> with a single accessible name, resolved as{" "}
          <C>summary.title ?? ariaLabel ?? &quot;Chart&quot;</C>. A{" "}
          <C>&lt;Chart.Title&gt;</C> wins that order, so <C>ariaLabel</C> is only
          consulted when the title is left out. The stage passes both, because a chart
          with no title should still have a name; the Code view prints the title only,
          because behind a <C>&lt;Chart.Title&gt;</C> the <C>ariaLabel</C> is doing
          nothing and an example should not print a prop that changes nothing.
        </p>
        <p>
          Nothing else in the tree carries semantics. Searching the series for{" "}
          <C>aria-</C> and <C>role=</C> returns nothing at all: the twelve day labels, the
          tick numbers, the wicks, the bodies and the pill above the hovered session are
          text and shapes with no role, no title element and no description. The name
          <em>is</em> the announcement, so a chart whose title is &quot;Trading
          days&quot; tells a screen reader that a picture of trading days exists and
          nothing about Mar 11 closing at 151.4 — the number the whole component exists
          to draw.
        </p>
        <p>
          The one element with a name of its own is the legend chip, and it is named from{" "}
          <C>d.name ?? d.id</C>. That is why the stage always passes{" "}
          <C>name=&quot;Index&quot;</C>: leave <C>name</C> out and the button a screen
          reader announces is <C>series-0</C>, the id the kit synthesises from the
          series&apos; position, which is also what the kit logs when it warns about a
          series it cannot identify. The chip reports{" "}
          <C>aria-pressed</C>, so the shown-or-hidden state is legible; what is not
          legible is what it did to the axis.
        </p>
        <p>
          Two more things change what is in the tree, both of them quiet. Pressing the
          chip does not remove the series: the group stays, with its twelve candle
          groups, at <C>opacity: 0</C> and <C>pointer-events: none</C> behind a{" "}
          <C>250ms</C> transition — the stage&apos;s own readout keeps counting the same
          bodies and reports the group as painted at zero. And <C>loading</C> takes the
          chart out of the tree: the skeleton kind replaces the plot — and the title and
          the legend with it — with a block of bars carrying <C>aria-hidden</C>, so there
          is nothing left to announce and no chip left to press. The spinner and progress
          kinds are quieter in their own way: they leave the candles painted and put the
          kit&apos;s <C>Loader</C> over them, which does carry{" "}
          <C>role=&quot;status&quot;</C>, but writes no words of its own — the live region
          it hands a screen reader stays empty until somebody passes <C>loaderTitle</C>{" "}
          and <C>loaderMessage</C>.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Searching the whole chart tree for <C>onKeyDown</C>, <C>onKeyUp</C>,{" "}
          <C>onKeyPress</C>, <C>e.key</C>, <C>tabIndex</C> and <C>focus()</C> returns
          nothing. There is no key handling in this component and no element is made
          focusable — the plot is a picture, and a candle is not a control that could be
          activated. The single exception is the legend, which is not the chart&apos;s
          invention: each entry is a native{" "}
          <C>&lt;button type=&quot;button&quot; aria-pressed=&quot;…&quot;&gt;</C>, so the
          browser gives it a tab stop and activates it on Enter and Space. That is the
          entire keyboard surface, and for a chart of one series it is exactly one stop.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Moves through the legend entries. One series means one stop; the plot, the axes and the pill are all passed over.",
            },
            {
              keys: ["Enter"],
              action:
                "On a legend entry: hides the series — the browser&apos;s own button behaviour, not the chart&apos;s.",
            },
            {
              keys: ["Space"],
              action:
                "On a legend entry: the same activation as Enter. aria-pressed reports what is currently shown.",
            },
          ]}
        />
        <p>
          Consequences to design around. Everything that reports a price is pointer-only:
          the nearest-x hover, the lightened body, the pill above the wick, the tooltip
          card and the badge behind the axis. A keyboard reader cannot reach the close of
          any session, which is the figure this chart type is for — so if the number
          matters, put it in text outside the chart, as the stage&apos;s readouts do.
        </p>
        <p>
          And the one thing a keyboard reader can do is destructive in a way the legend of
          a bar chart is not. With one series, the chip is not a filter, it is an off
          switch: pressing it takes the series out of the value-axis domain, and the
          domain of a chart with nothing visible is the root&apos;s fallback of{" "}
          <C>[0, 1]</C>. The candles do not shrink, they vanish; the value axis relabels
          itself from the span of these twelve sessions&apos; lows and highs to{" "}
          <C>0</C> to <C>1</C>; and the only way back is the same chip, which is still in
          the legend at <C>aria-pressed=&quot;false&quot;</C> with the same label, so
          nothing on screen says what was switched off.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The pointer is read by the root itself, on its own plot layer, and the answer is
          always the same shape: nearest category first. Adding a <C>&lt;Chart.Hover&gt;</C>{" "}
          does not add that behaviour, and its <C>onHover</C> will not fire on a chart of
          this kind — the classifying pass in <C>ChartRoot</C> keeps it out of the plot
          layer because it renders nothing, so it is a marker in your JSX rather than a
          listener.
        </p>
        <p>
          Once the root has a hovered row, four things key off it, and they do not all
          read the same number. The tooltip card and the axis badge both show{" "}
          <C>closeAccessor</C> — the root asks the series for its value at the hovered
          index and for a candlestick that is the close, never the high or the low. The
          pill above the wick is the same figure, and the series rounds it to one decimal
          itself, so a close of <C>151.44</C> prints as <C>151.4</C> and one of{" "}
          <C>142.3</C> prints as <C>142.3</C> rather than <C>142.30</C>: there is no
          formatter to pass, only <C>highlightSelected</C> off to take it away.
        </p>
        <p>
          The highlight itself is worth reading in the source, because it has three quiet
          conditions. It needs the pointer <em>and</em> a finished entrance{" "}
          (<C>progress &gt;= 1</C>), so mid-animation the hovered candle is not
          emphasised; it finds the candle by comparing the hovered row to its own rows by{" "}
          <C>===</C>, so a copy of a row — the same session, a new object — highlights
          nothing; and it lightens the colour by blending toward white, which is only
          implemented for <C>#rrggbb</C> hex. Pass{" "}
          <C>{'color={{ up: "hsl(160 60% 45%)" }}'}</C> and the body still paints, but
          the hovered one is indistinguishable from the rest.
        </p>
        <p>
          The entrance raises every candle out of the bottom of the plot: on the first
          frame each price and the body top are pulled toward that baseline and the body
          height is scaled by the progress, so the series grows upward whatever the
          direction, at <C>1000ms</C> with <C>easeOutQuart</C> unless the <C>animation</C>{" "}
          object says otherwise. Two of the union&apos;s names are read by name and change
          the mechanism: <C>fade</C> skips that interpolation and lifts the group&apos;s
          opacity from nothing instead, <C>sweep</C> reveals it behind a clip rectangle
          whose width grows across the plot, and every other name — <C>grow</C>, but also{" "}
          <C>radial</C> — takes the baseline branch. Then{" "}
          <C>animation</C> set to false turns it off, and so does the operating system: the
          root computes <C>animation === false || prefersReducedMotion()</C>, so a reader
          who asked for less motion gets the finished chart on the first frame, with the
          highlight available immediately because nothing is waiting on{" "}
          <C>progress</C>.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The chart reads no locale. There is no <C>Intl</C>, no <C>toLocaleString</C>, no
          catalog lookup anywhere under the chart tree — {CANDLE_NEVER_IN_CATALOG} What you
          see comes from one of two places. Either you supplied it, in which case it is
          your string and you can translate it:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {CANDLE_TRANSLATED_BY_CALLER.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Or the kit wrote it itself, in English, with no switch:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {CANDLE_ENGLISH_ONLY.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Prices are the part to look at, because the kit formats them twice and neither
          place asks you. The value-axis text is <C>formatSI</C> unless you pass{" "}
          <C>format</C> to <C>&lt;Chart.YAxis&gt;</C> — compact, no thousands separator, so
          a share price reads <C>150</C> here and a market cap would read <C>1.5M</C>
          rather than your locale&apos;s <C>1,500,000</C>. The pill and the axis badge are
          worse in their own way: the series computes{" "}
          <C>String(Math.round(value * 10) / 10)</C> with no formatter prop behind it, so
          a product that writes <C>151,4</C> has to leave <C>highlightSelected</C> off and
          print the close itself. The tooltip number is the one you can fix in place — the
          example above passes <C>{'itemFormat={(v) => v.toFixed(2)}'}</C>.
        </p>
        <p>
          The loader has nothing to translate because it has nothing to say: the kit&apos;s{" "}
          <C>Loader</C> renders its title and its label only when they are given, and the
          chart forwards <C>loaderTitle</C> and <C>loaderMessage</C> straight through with
          no default of its own, so the spinner and the progress bar arrive silent. The
          two lines the kit really does write are the root&apos;s — the empty state and
          the error boundary — and neither one has a key to translate.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no
          mirroring in this tree. The session order is the order your rows arrive in: the
          axis builds its band domain by walking the values and keeping each one the first
          time it appears, so the oldest session stays at the physical left under an
          ancestor <C>dir=&quot;rtl&quot;</C> while the legend row and the tooltip&apos;s
          label-and-value rows — flex rows — reverse on their own, which is the browser,
          not the chart. The axis badge is pinned with a physical <C>left</C> and a{" "}
          <C>translate(-100%, -50%)</C>, so it hangs outside the plot on the left whatever
          the direction, and the pill above the wick is centred on a pixel offset. A
          right-to-left product gets a left-to-right chart with reversed chrome.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={CANDLE_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both renderers take the same props — <C>Chart.Svg</C> and <C>Chart.Canvas</C> are
        thin wrappers that fix <C>renderer</C> and forward the ref. Height is the number
        you pass, or 400; width is measured from the container, so a candlestick needs a
        sized parent rather than a width prop, and that measurement is what the body
        width rule divides. Two root props are inert on a chart of one series and worth
        knowing it before you debug: <C>hoverDim</C> can only dim a series the pointer is
        <em>not</em> over, and <C>axes</C> hides axis chrome a chart with no axes never
        drew. <C>loaderType</C> is consulted only once <C>loading</C> is set — which is
        why the panel keeps it beside the flag rather than hidden under it. And the Code
        view goes on printing <C>&lt;Chart.XAxis&gt;</C> and <C>&lt;Chart.YAxis&gt;</C>{" "}
        when you turn the chrome off, because both components bail out on the root&apos;s{" "}
        <C>axes</C> flag before they draw a line: the children style the ink, the root
        decides whether there is any.
      </p>
      <PropsTable title="Chart.Candlestick" props={CANDLE_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The five field props are the whole interface: one column names the period and four
        name the prices. Their fallbacks are what makes them invisible in most examples —{" "}
        <C>category</C>, then <C>date</C>, then <C>x</C> for the period, and{" "}
        <C>open</C> / <C>high</C> / <C>low</C> / <C>close</C> for the prices — so the four
        accessor props only ever need writing when your rows use shorter keys, which is
        what the stage&apos;s <em>Short field names</em> control demonstrates. Note what a
        mistyped column name costs: the row is read as <C>undefined</C>, the value scale
        answers <C>NaN</C>, and nothing throws — the session keeps its slot along the axis,
        its wick is still in the tree between two NaN coordinates, and no ink appears
        where the candle should be. <C>bodyWidth</C> is the one prop whose doc comment is
        behind the code: <C>60%</C> of the step is the rule the component applies when you
        leave it out, and that rule caps itself at <C>14</C> pixels — a cap that lives
        inside the fallback, so a number you pass is drawn as written and <C>0</C> is
        honoured exactly, which leaves twelve wicks and not one body.
      </p>
      <PropsTable title="Axes and chrome" props={CANDLE_AXIS_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The axis props are shared with every cartesian chart, which is why some of them go
        unanswered here. Text categories give the root a band scale, and a band scale has
        no vertical gridlines to draw and no ticks to count, so <C>tickCount</C> on{" "}
        <C>&lt;Chart.XAxis&gt;</C> is accepted and ignored while <C>grid</C>,{" "}
        <C>gridDash</C> and <C>gridOpacity</C> still style the horizontal lines the value
        axis owns. The unit belongs in <C>label</C>, which only the value axis reads; the
        kit never appends one to a tick, and the period labels are your strings verbatim.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      {CANDLE_SERIES_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.code}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the six that settle the pointer, the domain and the name questions above:
      </p>
      {CANDLE_ROOT_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.code}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
    </section>
  </div>
);

export default CandlestickChartPage;
