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
import { RangeAreaChartPlayground } from "./RangeAreaChartPlayground";
import RangeArea from "./examples/RangeArea";
import rangeAreaExampleCode from "./examples/RangeArea.tsx?raw";
import {
  RANGE_AXIS_TABLE,
  RANGE_ENGLISH_ONLY,
  RANGE_NEVER_IN_CATALOG,
  RANGE_ROOT_EXCERPTS,
  RANGE_ROOT_TABLE,
  RANGE_SERIES_EXCERPTS,
  RANGE_SERIES_TABLE,
  RANGE_TRANSLATED_BY_CALLER,
  SPINNER_LOADING_KEY,
} from "./rangeAreaFixture";

export const RangeAreaChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Range Area"
      description="One closed path between a lower and an upper edge, with the two edges stroked over it. A day counts as a point only when both of its edges are numbers, the band is the only shape the fill opacity gates, and the legend chip is drawn from the fill rather than from the series."
    />

    <RangeAreaChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Checkout response corridor"
        description="A min–max latency envelope tracks launch traffic, forecast drift, and the p95 guardrail in one continuous view — bands, guardrail rule, risk zones, callouts and a derived volatility row in the tooltip."
        code={rangeAreaExampleCode}
        filename="RangeArea.tsx"
      >
        <RangeArea />
      </ExampleCard>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Read it beside the stage and three differences stand out. This example plots
        against a <C>time</C> column of <C>Date</C> objects, so the root takes the{" "}
        <C>createTimeScale</C> branch and the x labels are the ticks that scale invents
        rather than the rows&apos; own names. It names every field its rows use —{" "}
        <C>categoryXField=&quot;time&quot;</C>, <C>minYField=&quot;envMin&quot;</C>,{" "}
        <C>maxYField=&quot;envMax&quot;</C> — because the rows carry neither of the two
        names the registry falls back to. And it paints two corridors over the same rows,
        which is the case the stage cannot show: with two series the root has something to
        dim when the pointer is over one of them, and its own card prints a row per series
        — each of them in the <C>low–high</C> form, which this example overrides with a
        hand-built body that rounds both numbers and adds <C>ms</C>.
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
          Nothing else in the corridor carries semantics. Searching the series for{" "}
          <C>aria-</C> and <C>role=</C> returns nothing at all: the band and the two edge
          strokes are <C>&lt;path&gt;</C> elements with no title element and no
          description, the day labels and the tick numbers are text with no role, the two
          dots over the hovered day&apos;s edges sit in a group whose only interesting
          attribute is <C>pointer-events: none</C>, and the tooltip card and the axis badge
          are <C>&lt;div&gt;</C>s. The name <em>is</em> the announcement, so a chart whose
          title is &quot;Cold snap&quot; tells a screen reader that a picture of a cold
          snap exists and nothing about Mar 13 running from 5.1 to 15.4 — the pair of
          numbers the whole component exists to draw.
        </p>
        <p>
          The one element with a name of its own is the legend chip, and it is named from{" "}
          <C>d.name ?? d.id</C>. That is why the stage always passes{" "}
          <C>name=&quot;Night to day&quot;</C>: leave <C>name</C> out and the button a
          screen reader announces is <C>series-0</C>, the id the kit synthesises from the
          series&apos; position, which is also what the kit logs when it warns about a
          series it cannot identify. The chip reports <C>aria-pressed</C>, so the
          shown-or-hidden state is legible; what is not legible is what it did to the axis.
        </p>
        <p>
          Two more things change what is in the tree, both of them quiet. Pressing the chip
          does not remove the corridor: the group stays, with its band and its two edges,
          at <C>opacity: 0</C> and <C>pointer-events: none</C> behind a <C>250ms</C>{" "}
           transition — the stage&apos;s own readout keeps finding the same three shapes and
           reports the group as painted at zero. And <C>loading</C> takes the chart out of
           the tree: the skeleton kind replaces the plot — and the title and the legend with
           it — with a block of bars carrying <C>aria-hidden</C>, so there is nothing left to
           announce and no chip left to press. The spinner and progress kinds are quieter in
           their own way: they leave the corridor painted and put the kit&apos;s{" "}
           <C>Loader</C> over them, which does carry <C>role=&quot;status&quot;</C>. The
           progress kind writes nothing of its own — that live region stays empty until
           somebody passes <C>loaderTitle</C> and <C>loaderMessage</C>. The spinner is not
           silent: its ring arrives with one word already attached, the kit&apos;s own{" "}
           <C>{SPINNER_LOADING_KEY}</C>, and that is the only sentence under this chart a
           locale can change.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Searching the whole chart tree for <C>onKeyDown</C>, <C>onKeyUp</C>,{" "}
          <C>onKeyPress</C>, <C>e.key</C>, <C>tabIndex</C> and <C>focus()</C> returns
          nothing. There is no key handling in this component and no element is made
          focusable — the plot is a picture, and a corridor is not a control that could be
          activated. The single exception is the legend, which is not the chart&apos;s
          invention: each entry is a native{" "}
          <C>&lt;button type=&quot;button&quot; aria-pressed=&quot;…&quot;&gt;</C>, so the
          browser gives it a tab stop and activates it on Enter and Space. That is the
          entire keyboard surface, and for a chart of one corridor it is exactly one stop.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Moves through the legend entries. One series means one stop; the plot, the axes, the band and the edges are all passed over.",
            },
            {
              keys: ["Enter"],
              action:
                "On a legend entry: hides the corridor — the browser&apos;s own button behaviour, not the chart&apos;s.",
            },
            {
              keys: ["Space"],
              action:
                "On a legend entry: the same activation as Enter. aria-pressed reports what is currently shown.",
            },
          ]}
        />
        <p>
          Consequences to design around. Everything that reports the two edges is
          pointer-only: the nearest-x hover, the pair of dots on the hovered day, the
          card&apos;s <C>low–high</C> row and the badge beside the value axis. A keyboard
          reader cannot reach either edge of any day, which is the figure this chart type
          exists to show — so if the numbers matter, put them in text outside the chart, as
          the stage&apos;s readouts do.
        </p>
        <p>
          And the one thing a keyboard reader can do is destructive in a way the legend of
          a multi-series chart is not. With one series, the chip is not a filter, it is an
          off switch: pressing it takes the corridor out of the value-axis domain, and the
          domain of a chart with nothing visible is the root&apos;s fallback of{" "}
          <C>[0, 1]</C>. The band does not shrink, it vanishes; the value axis relabels
          itself from the span of these fourteen nights and afternoons to <C>0</C> to{" "}
          <C>1</C>; and the only way back is the same chip, which is still in the legend at{" "}
          <C>aria-pressed=&quot;false&quot;</C> with the same label, so nothing on screen
          says what was switched off.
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
          What makes a range area different is that a day has to qualify before it can be
          snapped to. The root walks the rows and skips any whose low or high is missing,
          not finite, or absent — a corridor with one side missing has nothing to report,
          so the day is not in the hover items at all, gets no dots, and is named by
          neither the card nor the badge. That is the same rule that makes it a gap in the
          drawing, arriving twice: once in the geometry and once in the pointer.
        </p>
        <p>
          Once the root has a hovered day, four things key off it and they do not read the
          same number. Each hover item carries the low as its <C>value</C> and the high as
          its <C>valueMax</C>. The card prints them together —{" "}
          <C>{'`${formatSI(it.value)}–${formatSI(it.valueMax)}`'}</C> — which is why an{" "}
          <C>itemFormat</C> has to replace both at once: it is handed the low and the name,
          and cannot recover the high from the argument list. The badge beside the value
          axis prints one number, the upper edge of the last row the series has, walked
          backwards until one is finite, rounded to a decimal by the component with no
          formatter behind it. The two dots over the hovered day are painted at{" "}
          <C>vs.map(value)</C> and <C>vs.map(valueMax)</C>, so the upper one is missing by
          itself whenever a hover item has no <C>valueMax</C> to map.
        </p>
        <p>
          The entrance has one flag covering three mechanisms, and the SVG does not read
          them the way the canvas does. <C>fade</C> and <C>sweep</C> both hand the series
          the settled geometry on the first frame; the group&apos;s opacity is scaled only
          for <C>fade</C>, and the clip rectangle that would reveal the picture from the
          left is opened to its full width for both of them. So in SVG a corridor whose{" "}
          <C>animation.type</C> is <C>&quot;sweep&quot;</C> arrives complete and motionless,
          while the canvas branch clips its bitmap to a rect of{" "}
          <C>area.width * progress</C> for the same name. Every other type — <C>grow</C>,
          and <C>radial</C> too — takes the third path: the clip widens, the band&apos;s own
          opacity rides the progress, and both edges are interpolated toward the bottom of
          the plot at <C>1000ms</C> with <C>easeOutQuart</C> unless the <C>animation</C>{" "}
          object says otherwise. Setting <C>animation</C> to false turns all of it off, and
          so does the operating system: the root computes{" "}
          <C>animation === false || prefersReducedMotion()</C>, so a reader who asked for
          less motion gets the finished chart on the first frame.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The chart reads no locale. There is no <C>Intl</C>, no <C>toLocaleString</C>, no
          catalog lookup anywhere under the chart tree — {RANGE_NEVER_IN_CATALOG} What you
          see comes from one of two places. Either you supplied it, in which case it is your
          string and you can translate it:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {RANGE_TRANSLATED_BY_CALLER.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Or the kit wrote it itself, in English, with no switch:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {RANGE_ENGLISH_ONLY.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Numbers are the part to look at, because the corridor writes one of its own. The
          value-axis text is <C>formatSI</C> unless you pass <C>format</C> to{" "}
          <C>&lt;Chart.YAxis&gt;</C> — compact, no thousands separator, no unit, so{" "}
          <C>10.6</C> stays <C>10.6</C> and a latency chart would read <C>1.5k</C> rather
          than your locale&apos;s <C>1.500</C>. The card&apos;s row is the two edges joined
          by an en dash the kit types into the string itself, which is the one number pair
          you can rewrite in place: <C>itemFormat</C> receives the value and the series name
          and its return value replaces the whole text. The badge is the stubborn one —{" "}
          <C>String(Math.round(v * 10) / 10)</C>, no prop to hand it — so a product that
          writes <C>10,6</C> has to leave <C>&lt;Chart.AxisBadges&gt;</C> out and print the
          upper edge itself, as the example above does in its own tooltip body.
        </p>
        <p>
          The one word the chart can be made to say by itself is the spinner&apos;s: under{" "}
          <C>loaderType=&quot;spinner&quot;</C> the ring is labelled{" "}
          <C>{SPINNER_LOADING_KEY}</C>, a key of the built-in catalog, and it is the only
          string here that a locale changes — the German build reads <C>Wird geladen</C>.
          Everything else the loader could say is the caller&apos;s: <C>Loader</C> renders a
          title and a label only when they are given, and the chart forwards{" "}
          <C>loaderTitle</C> and <C>loaderMessage</C> through with no default, so the
          progress kind announces an empty region. The two lines the root really does write
          — the empty state and the error boundary — are hard-coded English with no key to
          translate.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no
          mirroring in this tree. The day order is the order your rows arrive in: the axis
          builds its band domain by walking the values and keeping each one the first time it
          appears, so the coldest week stays at the physical left under an ancestor{" "}
          <C>dir=&quot;rtl&quot;</C> while the legend row and the tooltip&apos;s
          label-and-value rows — flex rows — reverse on their own, which is the browser, not
          the chart. The badge is pinned with a physical <C>left</C>: six pixels off the
          plot&apos;s left edge with a <C>translate(-100%, -50%)</C>, or six pixels off its
          right edge with a plain <C>translateY(-50%)</C> when the series is measured on the
          right, so it hangs outside the plot on whichever side the scale is on whatever the
          direction. A right-to-left product gets a left-to-right chart with reversed chrome.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={RANGE_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both renderers take the same props — <C>Chart.Svg</C> and <C>Chart.Canvas</C> are
        thin wrappers that fix <C>renderer</C> and forward the ref. Height is the number you
        pass, or 400; width is measured from the container, so a corridor needs a sized
        parent rather than a width prop, and that measurement is what the plot area, the
        gradient&apos;s span and the clip rectangle are all computed from. Two root props
        are inert on a chart of one series and worth knowing before you debug: <C>hoverDim</C>{" "}
        can only dim a series the pointer is <em>not</em> over, and <C>axes</C> hides axis
        chrome a chart with no axes never drew. <C>loaderType</C> is consulted only once{" "}
        <C>loading</C> is set — which is why the panel keeps it beside the flag rather than
        hidden under it. And the Code view goes on printing <C>&lt;Chart.XAxis&gt;</C> and{" "}
        <C>&lt;Chart.YAxis&gt;</C> when you turn the chrome off, because both components bail
        out on the root&apos;s <C>axes</C> flag before they draw a line: the children style
        the ink, the root decides whether there is any.
      </p>
      <PropsTable title="Chart.RangeArea" props={RANGE_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The three field props are the whole interface: one column names the day and two name
        its edges. Their fallbacks are what makes them invisible in most examples —{" "}
        <C>category</C> for the day and <C>min</C> / <C>max</C> for the edges, the names the
        registry writes into the accessors when the props are absent — so they only need
        writing when your rows use other keys, which is what the stage&apos;s{" "}
        <em>Short field names</em> control demonstrates. Note what a mistyped column costs:
        every point fails the both-edges test, the geometry comes back with no solid points
        at all, and the three shapes are guarded on having a path to draw — so the series
        leaves an empty group in the tree and no ink anywhere, with no warning and no
        exception. <C>fillOpacity</C> is the prop to understand rather than to tune: the
        component asks <C>fillSpec &amp;&amp; fillSpec.opacity &gt; 0</C> before it renders the
        band, so zero removes the shape entirely, while the two edges are still drawn — and
        the legend notices, because its swatch is chosen from <C>d.fillOpacity</C>.
      </p>
      <PropsTable title="Axes and chrome" props={RANGE_AXIS_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The axis props are shared with every cartesian chart, which is why some of them go
        unanswered here. Text day names give the root a band scale, and a band scale has no
        vertical gridlines to draw and no ticks to count, so <C>tickCount</C> on{" "}
        <C>&lt;Chart.XAxis&gt;</C> is accepted and ignored while <C>grid</C>,{" "}
        <C>gridDash</C> and <C>gridOpacity</C> still style the horizontal lines the value axis
        owns. The unit belongs in <C>label</C>, which only the value axis reads; the kit never
        appends one to a tick, and the day labels are your strings verbatim. And{" "}
        <C>yFieldAxis</C> is not a request you can make politely: the root builds the
        right-hand scale as soon as any series says it is measured there, whether or not a{" "}
        <C>&lt;Chart.YAxis axis=&quot;right&quot;&gt;</C> ever appears to print it, while the
        left axis goes on labelling the domain that is left to it — <C>[0, 1]</C> when every
        series has moved.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      {RANGE_SERIES_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.code}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the seven that settle the domain, the pointer and the name questions above:
      </p>
      {RANGE_ROOT_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.code}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
    </section>
  </div>
);

export default RangeAreaChartPage;
