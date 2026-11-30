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
import { PieChartPlayground } from "./PieChartPlayground";
import PieDonut from "./examples/PieDonut";
import pieDonutCode from "./examples/PieDonut.tsx?raw";
import {
  CENTER_TITLE,
  CHART_TITLE,
  PIE_CENTER_TABLE,
  PIE_ENGLISH_ONLY,
  PIE_EXCERPTS,
  PIE_NEVER_IN_CATALOG,
  PIE_ROOT_EXCERPTS,
  PIE_ROOT_TABLE,
  PIE_SERIES_TABLE,
  PIE_TRANSLATED_BY_CALLER,
} from "./pieChartFixture";

export const PieChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Pie & Donut"
      description="Pie, donut and rose sweeps from one array of slices, with slice gaps, rounded corners, in-slice percent pills, hover pop-out and a centre readout that only exists while there is a hole to put it in."
    />

    <PieChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Pie & donut"
        description="A donut with percent data labels beside a flat pie with a vertical legend."
        code={pieDonutCode}
        filename="PieDonut.tsx"
      >
        <PieDonut />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A pie is one image to a screen reader, and the kit says so: the plot element
          carries <C>role=&quot;img&quot;</C> and a single accessible name, resolved as{" "}
          <C>summary.title ?? ariaLabel ?? &quot;Chart&quot;</C>. A{" "}
          <C>&lt;Chart.Title&gt;</C> wins that order, so <C>ariaLabel</C> is only
          consulted when the title is left out. The stage passes both, because a chart
          with no title should still have a name; the Code view prints the title only,
          because behind a <C>&lt;Chart.Title&gt;</C> the <C>ariaLabel</C> is doing
          nothing and an example should not print a prop that changes nothing.
        </p>
        <p>
          For a pie that is harsher than it sounds, because the slice labels are drawn
          inside that same SVG. The in-slice percent pills are{" "}
          <C>&lt;text&gt;</C> nodes with <C>fill=&quot;#fff&quot;</C>, the outside
          labels are <C>&lt;text&gt;</C> with a spoke, and the peak word is a{" "}
          <C>&lt;text&gt;</C> too — all of them children of a subtree whose root is a
          picture, so none of them are announced. A reader hears{" "}
          <C>{CHART_TITLE}</C> and nothing about the tiers. What the chart is{" "}
          <em>for</em> — that Hot holds 342 of 1000 — reaches a reader only if you
          write it somewhere else: a list beside the chart, or the summary the root
          already knows how to take.
        </p>
        <p>
          The overlays are no better, and they are overlays rather than picture parts.
          <C>&lt;Chart.DataLabels&gt;</C> positions absolutely styled <C>div</C>s with
          no role, and <C>&lt;Chart.PieCenter&gt;</C> is one absolutely positioned{" "}
          <C>div</C> with <C>pointerEvents: &quot;none&quot;</C> — the line{" "}
          <C>{CENTER_TITLE}</C>, the total and the subtitle read as loose text in DOM
          order, not as a caption for the ring. The hovered variant, which says that a
          tier is some percent of the total, is rewritten in place with no live region
          behind it, so a pointer moving across the ring is silent.
        </p>
        <p>
          The three states differ from one another. Boolean <C>loading</C> sets{" "}
          <C>aria-busy</C> on the wrapper; with the default <C>loaderType</C> the plot is
          not in the DOM at all — the skeleton is <C>aria-hidden=&quot;true&quot;</C>, so
          a reader hears a gap where the ring was. The spinner and progress kinds go
          through the kit <C>Loader</C>, which does carry <C>role=&quot;status&quot;</C>,
          with the ring still painted beneath it. <C>error</C> and the empty state are
          unstyled spans in an overlay: <C>No data</C> and <C>Chart failed to render</C>{" "}
          are there, and they are not announced. Say the chart&apos;s state yourself, or
          pass a node of your own that does.
        </p>
        <p>
          One more thing before you reach for a ref: <C>ChartHandle</C> has exactly one
          method, <C>redraw(): void</C>. There is no export, no snapshot, no
          programmatic focus. A pie cannot be operated by keyboard, so it cannot be a
          keyboard destination either.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Searching the whole chart tree for <C>onKeyDown</C>, <C>onKeyUp</C>,{" "}
          <C>onKeyPress</C>, <C>e.key</C>, <C>tabIndex</C> and <C>focus()</C> returns
          nothing. There is no key handling in this component and no element is made
          focusable — the plot is a picture, and a pie slice is not even a control that
          could be. The one exception is the legend, which is not the chart&apos;s
          invention: each entry is a native{" "}
          <C>&lt;button type=&quot;button&quot; aria-pressed=&quot;…&quot;&gt;</C>, so the
          browser gives it a tab stop and activates it on Enter and Space. That is the
          entire keyboard surface.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Moves through the legend entries. Nothing else in the chart is focusable, so the ring itself is passed over.",
            },
            {
              keys: ["Enter"],
              action:
                "On a legend entry: hides the pie — the browser&apos;s own button behaviour, not the chart&apos;s.",
            },
            {
              keys: ["Space"],
              action:
                "On a legend entry: the same activation as Enter. aria-pressed reports what is currently shown.",
            },
          ]}
        />
        <p>
          Consequences to design around. The pop-out, the tooltip, the centre&apos;s
          hovered line and the dimming are all pointer-only, so a keyboard user cannot
          reach the percent a slice exists to show. And the legend is a trap here rather
          than a lifeline: a pie&apos;s legend lists the slices, so five buttons appear
          for one series, and every one of them is registered under that series&apos; own
          id — pressing any of them hides the entire ring, not the tier it is labelled
          with. That is the only mutation a keyboard reader can make, and it is
          destructive. It is also reversible only by pressing the same chip again, since
          the entry stays in the legend at <C>aria-pressed=&quot;false&quot;</C>.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          Hover is not automatic. <C>&lt;Chart.Hover&gt;</C> renders <C>null</C>; its
          only job is to flip the root&apos;s <C>hoverEnabled</C>, which is what makes it
          attach <C>onPointerMove</C> and <C>onPointerLeave</C> at all. Take it out and
          the tooltip, the pop-out and the centre&apos;s hovered line all go quiet. The
          playground prints it for that reason, and prints it bare — as does the live
          stage, because <C>onHover</C> never fires. The root reads this child&apos;s
          props and then keeps the element out of every layer it renders, so the effect
          that would call the callback belongs to a component that never mounts. What
          the pointer is doing is only ever visible in what the kit paints, and that is
          what the readout under the chart reads: the card it puts up and the wedge it
          lifts.
        </p>
        <p>
          The hit test is polar, not rectangular, and it runs before anything else. The
          pointer is converted to a distance and an angle from the ring&apos;s centre:
          beyond the outer radius nothing is hovered, and an angle outside the swept arc
          is not hovered either — so with the arc at a half circle, the empty half of the
          box is genuinely dead, and the tooltip will not appear there. What the test does
          not consult is the hole: the distance check stops at the outer radius, so a
          pointer parked at the exact centre of a donut is still resolved by angle, and
          the angle the maths returns there is <C>&#960;</C> — a real angle inside the
          sweep, so the wedge owning it, the second tier in this data, takes the pointer.
          Inside, the first
          slice whose cumulative sweep contains the angle takes the pointer, and it is
          lifted out of the ring by four pixels along its own mid-angle with a 150 ms
          transition. Nothing else moves.
        </p>
        <p>
          Motion obeys the system. Every entrance and update animation is skipped when{" "}
          <C>animation === false</C> or when the platform reports{" "}
          <C>prefers-reduced-motion: reduce</C>, and the kit injects a matching CSS rule
          that cancels the loading animations too. When motion does run, <C>duration</C>{" "}
          defaults to 1000 ms, <C>easing</C> to <C>&quot;easeOutQuart&quot;</C> and{" "}
          <C>type</C> to <C>&quot;grow&quot;</C> — which is why the playground prints
          nothing at all for <C>animation</C> until you move one of those three. The pie
          series reads <C>radial</C> and <C>fade</C> by name; every other name in the
          union, including <C>sweep</C> and the default <C>grow</C>, takes the same
          geometry path and travels the circle in data order. The entrance runs on a
          mount, so the playground remounts the chart when you change the dials that
          would otherwise leave it mid-flight.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The chart reads no locale. There is no <C>Intl</C>, no <C>toLocaleString</C>, no
          catalog lookup anywhere under the chart tree — {PIE_NEVER_IN_CATALOG} What you
          see in a pie comes from one of two places. Either you supplied it, in which
          case it is your string and you can translate it:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {PIE_TRANSLATED_BY_CALLER.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Or the kit wrote it itself, in English, with no switch:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {PIE_ENGLISH_ONLY.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          All of it is replaceable, but only by you: the centre takes a{" "}
          <C>valueFormatter</C>, a <C>value</C>, a <C>subtitle</C>, a{" "}
          <C>hoverSubtitle</C> and a <C>render</C> that replaces the whole thing; the
          tooltip has <C>headerFormat</C> and <C>itemFormat</C>; the loader has{" "}
          <C>loaderTitle</C> and <C>loaderMessage</C>; and <C>error</C> is a node you
          pass. Note what the kit&apos;s own compact format does, because the centre
          falls back to it and so do the outside labels&apos; values: the <C>k</C>{" "}
          suffix only appears at 10 000 and above, which is why the total here reads{" "}
          <C>1000</C> rather than <C>1k</C> — a locale that writes <C>1 000</C> or{" "}
          <C>1.000</C> needs your formatter, not the kit&apos;s. The percent pills have
          no formatter at all: the series appends <C>%</C> itself, rounded whole above
          ten and to one decimal below.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no
          mirroring in this tree. The ring starts at twelve o&apos;clock and runs
          clockwise whatever the ancestor direction is, so a first slice that should sit
          on the right in an RTL product sits on the left unless you pass a{" "}
          <C>startAngle</C> that says otherwise; the centre overlay is positioned at{" "}
          <C>left: 50%</C> with a pixel transform, and a vertical legend is pinned to the
          physical right. Under an ancestor <C>dir=&quot;rtl&quot;</C> only the flex rows
          — legend chips, tooltip label-and-value rows — reverse on their own, which is
          the browser, not the chart.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={PIE_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both renderers take the same props — <C>Chart.Svg</C> and <C>Chart.Canvas</C> are
        thin wrappers that fix <C>renderer</C> and forward the ref. Height is the number
        you pass, or 400; width is measured from the container, so the chart needs a
        sized parent rather than a width prop — and the ring is sized off the{" "}
        <em>smaller</em> of the two, which is why a wide short box gives a small ring
        rather than an ellipse. Two root props are inert on a pie and worth knowing it
        before you debug: <C>hoverDim</C> has nothing to dim in a chart holding one
        series, and <C>axes</C> cannot turn off axes a chart of nothing but slices never
        drew.
      </p>
      <PropsTable title="Chart.Pie" props={PIE_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>PieSeriesProps</C> is one of the thirty-five names the chart barrel
        re-exports from its props module — <C>ChartRootProps</C> and <C>ChartHandle</C>{" "}
        among them — so a page can type its rows and its ref against the kit instead of
        against copies of its own. Three of its defaults read differently from the
        playground&apos;s opening position, and the tables say so on their own rows: the
        cutout is documented as 0 — a pie, not a donut — while this stage opens as a
        donut at 0.6; <C>showLabels</C> is false, and yet rose mode turns the outside
        labels on by itself, which is the one behaviour in this series that overrides
        another prop; and <C>peakLabel</C> has a documented default word in the comment
        above it and no default in the code, so the word only appears when you pass it.
        Values that are not finite count as 0, and a set of rows that sums to zero draws
        no ring at all rather than a NaN arc.
        Rose mode deserves the caveat in words. The geometry does work out a wedge per
        tier at its own radius — for this data the five paths the engine builds arc at
        139, 126.97, 115.102, 106.323 and 92.179 over equal seventy-two degree steps —
        and the spokes, the ticks and the outside labels each start at their own
        tier&apos;s radius. What the stage draws, though, is what the reveal builder
        returns, and that builder arcs every slice at the ring&apos;s one outer radius and
        leaves the ring even. The entrances that read each tier&apos;s own path are{" "}
        <C>radial</C> and <C>fade</C>, and they read them only once the entrance reaches
        its end; the default <C>grow</C> keeps the even ring, and so does an entrance
        switched off — which is that same default, since the type is read off the{" "}
        <C>animation</C> object and <C>false</C> is not one. Turn the entrance on and
        watch the spokes rather than the wedges: they are what steps inward as a tier
        gets smaller.
      </p>
      <PropsTable title="Centre readout, legend, tooltip, pills" props={PIE_CENTER_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Children of the root, not props on it. Each is a <C>null</C>-rendering registrar
        except the legend and the centre, and each is switched off by its own absence
        rather than by a shared knob. The two that surprise people on a pie are{" "}
        <C>Chart.AxisBadges</C>, which is in the tree above and draws nothing — it bails
        on <C>if (!xScale || !yScale) return null</C>, and a chart of nothing but slices
        has neither, then skips pie series by name if one is mixed in — and{" "}
        <C>Chart.DataLabels</C>, whose pie branch only runs in the <C>all</C> position
        and then keeps the slices at six percent of the total or better, which is why the
        5.4% tier here gets an in-slice pill and no overlay pill: the two label systems
        cut off at different numbers.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      {PIE_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.code}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the five that settle the hit test and the pointer questions above:
      </p>
      {PIE_ROOT_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.code}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
    </section>
  </div>
);

export default PieChartPage;
