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
import { BarChartPlayground } from "./BarChartPlayground";
import BarModes from "./examples/BarModes";
import barModesCode from "./examples/BarModes.tsx?raw";
import {
  BAR_CHROME_TABLE,
  BAR_ENGLISH_ONLY,
  BAR_EXCERPTS,
  BAR_NEVER_IN_CATALOG,
  BAR_RENDERER_EXCERPTS,
  BAR_ROOT_TABLE,
  BAR_SERIES_TABLE,
  BAR_TRANSLATED_BY_CALLER,
} from "./barChartFixture";

export const BarChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Bar"
      description="Bar and column series in grouped, stacked and percent modes over one data set, drawn by either renderer, with the axes, legend, tooltip, value pills and reference line attached as children."
    />

    <BarChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Bar modes"
        description="Grouped, stacked and percent bars over one quarterly load — the mode is a single prop, and the corner radii follow the shared surface scale."
        code={barModesCode}
        filename="BarModes.tsx"
      >
        <BarModes />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A bar chart is one image to a screen reader, and the kit says so: the plot
          element carries <C>role=&quot;img&quot;</C> and a single accessible name,
          resolved as <C>summary.title ?? ariaLabel ?? &quot;Chart&quot;</C>. A{" "}
          <C>&lt;Chart.Title&gt;</C> wins that order, so <C>ariaLabel</C> is only
          consulted when the title is left out. The stage passes both, so that a chart
          printed without a title still has a name; the Code view prints the title only,
          because behind a <C>&lt;Chart.Title&gt;</C> the <C>ariaLabel</C> is doing
          nothing and an example should not print a prop that changes nothing. Nothing
          else in the chart is announced: the subtitle, the
          legend text, the tooltip, the axis labels and the value pills are plain
          elements, with no <C>aria-labelledby</C>, no <C>&lt;title&gt;</C> or{" "}
          <C>&lt;desc&gt;</C> inside the SVG and no live region.
        </p>
        <p>
          Which means a stacked column is announced as a picture, not as a sum. The
          numbers a bar chart exists to carry reach a reader only if you put them
          there yourself: value pills are absolutely positioned <C>div</C>s with no
          role, so they read as loose text in DOM order rather than as labels for the
          bars they sit next to. A table beside the chart is the honest answer.
        </p>
        <p>
          The three states behave differently from one another. Boolean{" "}
          <C>loading</C> sets <C>aria-busy</C> on the wrapper; with the default{" "}
          <C>loaderType</C> the plot is not in the DOM at all — the skeleton is{" "}
          <C>aria-hidden=&quot;true&quot;</C>, so a reader hears a gap. The spinner
          and progress kinds go through the kit <C>Loader</C>, which does carry{" "}
          <C>role=&quot;status&quot;</C>, with the bars still painted beneath it.{" "}
          <C>error</C> and the empty state are unstyled spans in an overlay:{" "}
          <C>No data</C> and <C>Chart failed to render</C> are there, and they are not
          announced. Say the chart&apos;s state yourself, or pass a node of your own
          that does.
        </p>
        <p>
          One more thing to know before you reach for a ref: <C>ChartHandle</C> has
          exactly one method, <C>redraw(): void</C>. There is no export, no snapshot,
          no programmatic focus. A bar chart cannot be operated by keyboard, so it
          cannot be a keyboard destination either.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Searching the whole chart tree for <C>onKeyDown</C>, <C>onKeyUp</C>,{" "}
          <C>onKeyPress</C>, <C>e.key</C>, <C>tabIndex</C> and <C>focus()</C> returns
          nothing. There is no key handling in this component and no element is made
          focusable — the plot is a picture. The one exception is the legend, which is
          not the chart&apos;s invention: each entry is a native{" "}
          <C>&lt;button type=&quot;button&quot; aria-pressed=&quot;…&quot;&gt;</C>, so
          the browser gives it a tab stop and activates it on Enter and Space. That is
          the entire keyboard surface, and it is worth having, because hiding a series
          is the only mutation a reader can otherwise make.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Moves through the legend entries. Nothing else in the chart is focusable, so the plot itself is passed over.",
            },
            {
              keys: ["Enter"],
              action:
                "On a legend entry: hides that series — the browser&apos;s own button behaviour, not the chart&apos;s.",
            },
            {
              keys: ["Space"],
              action:
                "On a legend entry: the same activation as Enter. aria-pressed reports which series are currently shown.",
            },
          ]}
        />
        <p>
          Consequences to design around: the tooltip, the crosshair, the value pills
          and hover dimming are all pointer-only, so a keyboard user cannot reach the
          values a bar chart exists to show. And hiding a stacked series is not
          neutral: the hidden group stays in the DOM at <C>opacity: 0</C> and keeps
          being counted by the stack — the offsets are coordinated across every
          registered series, shown or not — while the value axis rescales to the ones
          still visible. The surviving segments keep their offsets against a scale that
          no longer leaves room for them, so a full-height column ends up drawn above
          the top of the plot. Hiding a bar series is a presentation toggle with
          geometry attached.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          Hover is not automatic. <C>&lt;Chart.Hover&gt;</C> renders <C>null</C>; its
          only job is to flip the root&apos;s <C>hoverEnabled</C>, which is what makes
          it attach <C>onPointerMove</C> and <C>onPointerLeave</C> at all. Take it out
          and the tooltip, the badges and the dimming all go quiet. The
          playground&apos;s Code view always prints it for that reason — and it prints{" "}
          <C>&lt;Chart.Hover /&gt;</C> with no <C>onHover</C>, while the live stage
          passes one: the callback only copies what the kit already computed into the
          readout under the chart, and it would change no pixel.
        </p>
        <p>
          Unlike a line, a bar series adds no marker of its own under the pointer:{" "}
          <C>BarSeries</C> paints rects and nothing else. What you get on hover is what
          the root paints — the tooltip card, the dimmed siblings when <C>hoverDim</C>{" "}
          is below 1, and the dashed crosshair line, which the SVG branch draws and the
          canvas branch does not. Switch renderers and the crosshair vanishes while the
          card stays. The tooltip carries <C>pointerEvents: &quot;none&quot;</C>, so it
          can never be clicked into: hover is a transient state, not an interface.
        </p>
        <p>
          Motion obeys the system. Every entrance and update animation is skipped when{" "}
          <C>animation === false</C> or when the platform reports{" "}
          <C>prefers-reduced-motion: reduce</C>, and the kit injects a matching CSS rule
          that cancels the loading animations too. When motion does run,{" "}
          <C>duration</C> defaults to 1000 ms, <C>easing</C> to <C>&quot;easeOutQuart&quot;</C>{" "}
          and <C>type</C> to <C>&quot;grow&quot;</C> — which is why the playground prints
          nothing at all for <C>animation</C> until you move one of those three. The bar
          series only special-cases <C>fade</C> and <C>sweep</C>; the other two names in
          the union, <C>grow</C> and <C>radial</C>, both take the geometry path, which
          scales each rect from the baseline up. The entrance runs on a mount, so the
          playground remounts the chart when you change the dials that would otherwise
          leave it mid-flight.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The chart reads no locale. There is no <C>Intl</C>, no <C>toLocaleString</C>,
          no catalog lookup anywhere under the chart tree — {BAR_NEVER_IN_CATALOG} What
          you see in a bar chart comes from one of two places. Either you supplied it,
          in which case it is your string and you can translate it:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {BAR_TRANSLATED_BY_CALLER.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Or the kit wrote it itself, in English, with no switch:
        </p>
        <ul className="ml-5 list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
          {BAR_ENGLISH_ONLY.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          All of it is replaceable, but only by you: <C>format</C> on each axis, the
          tooltip&apos;s <C>headerFormat</C> and <C>itemFormat</C>, the data
          label&apos;s <C>formatter</C> and <C>render</C>, the loader&apos;s{" "}
          <C>loaderTitle</C> and <C>loaderMessage</C>, an <C>error</C> node. Note what
          the compact format does at scale: the <C>k</C> suffix only appears at 10 000
          and above, so a chart of thousands reads <C>840</C> and <C>9500</C> in the
          same column as <C>12k</C> — a locale that writes <C>12 000</C> or{" "}
          <C>12.000</C> needs your <C>format</C>, not the kit&apos;s.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no
          mirroring in this tree: the category scale always runs left to right, the y
          axis always reserves the physical left, a vertical legend is pinned to the
          physical right, and the tooltip only flips when it would overflow the right
          edge. Stacking does not mirror either — the stack order is the child order, so
          the first series sits at the bottom of every column in every locale. Under an
          ancestor <C>dir=&quot;rtl&quot;</C> the flex rows — legend chips, tooltip
          label-and-value rows — reverse on their own, which is the browser, not the
          chart. A bar chart in an RTL product reads backwards through its axis unless
          you reverse the categories yourself.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={BAR_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both renderers take the same props — <C>Chart.Svg</C> and <C>Chart.Canvas</C>{" "}
        are thin wrappers that fix <C>renderer</C> and forward the ref. Height is the
        number you pass, or 400; width is measured from the container, so the chart
        needs a sized parent rather than a width prop. One root prop matters more here
        than elsewhere: <C>sync</C> makes a group of bar charts share one hover, keyed
        on the shared category value rather than on pixels, which is what a column of
        small multiples over the same quarters wants.
      </p>
      <PropsTable title="Chart.Bar" props={BAR_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        <C>BarSeriesProps</C> is one of the thirty-five names the chart barrel
        re-exports from its props module — <C>ChartRootProps</C> and <C>ChartHandle</C>{" "}
        among them — so a page can type its rows and its ref against the kit instead of
        against copies of its own. Two of its defaults are worth repeating: a series
        with no <C>color</C> takes <C>palette[index % length]</C>, and the palette
        starts at violet, which is why an unstyled first series is <C>#8b5cf6</C> in
        both renderers. And read <C>orientation</C> carefully: the root transposes the
        waterfall and nothing else, so <C>horizontal</C> rotates the geometry while the
        axes, the band scale and the value scale all stay where a column left them.
      </p>
      <PropsTable title="Axes, legend, tooltip, pills, reference line" props={BAR_CHROME_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Children of the root, not props on it. Each is a <C>null</C>-rendering registrar
        except the legend, and each is switched off by its own <C>false</C> rather than
        by a shared knob — gridlines, the axis line and the tick labels are three
        separate opt-outs. Horizontal gridlines come from the left y axis alone, and the
        x axis draws no rules at all over a band scale: the categories here are Q1 to
        Q4, which is a band scale, so the only gridlines on this chart are the value
        axis&apos;s.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      {BAR_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.title}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And the three that settle the entrance and canvas questions above:
      </p>
      {BAR_RENDERER_EXCERPTS.map((excerpt) => (
        <A11yCode
          key={excerpt.filename + excerpt.title}
          code={excerpt.code}
          filename={excerpt.filename}
        />
      ))}
    </section>
  </div>
);

export default BarChartPage;
