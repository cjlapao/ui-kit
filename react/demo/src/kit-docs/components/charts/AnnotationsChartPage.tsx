import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { C } from "../../shared/A11ySections";
import Annotations from "./examples/Annotations";
import annotationsCode from "./examples/Annotations.tsx?raw";

/**
 * Reference & Callouts — an exempt page. These are compositions of other
 * charts, so no playground and no props table is expected: the job here is
 * that every sentence is true of `ReferenceMarks.tsx`, `Annotation.tsx` and
 * the root that paints them. `annotationsPage.test.tsx` reads this file and
 * the shipped example back against those sources.
 */
export const AnnotationsChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Reference & Callouts"
      description="Chrome painted on the plot rather than beside it: a shaded band for a phase window, a dashed rule at a value or a category, and a callout card with a dot and a leader line. All three are positioned by the scales the root already built, and none of them answers the pointer."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Where these marks live</h2>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        <C>Chart.ReferenceBand</C>, <C>Chart.ReferenceLine</C> and{" "}
        <C>Chart.Annotation</C> are not series. Each one asks the root for its{" "}
        <C>xScale</C> and <C>yScale</C> and paints from the answer, which means
        they need the axes a cartesian series builds: in a root whose x scale is
        a band they read the category through the band&apos;s centre, in a
        continuous one they map the value, and where no scale exists for the
        coordinate they were given, they paint nothing at all. A band is the
        strictest of the three — it needs <C>x1</C> and <C>x2</C>, or{" "}
        <C>y1</C> and <C>y2</C>. A band with one edge and no other is not a
        thin band; it is absent.
      </p>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        The root also decides what is behind what. It pulls{" "}
        <C>Chart.ReferenceBand</C> out of the plot children along with{" "}
        <C>Chart.XAxis</C> and <C>Chart.YAxis</C> and paints it in the back
        layer, so a series line crosses over the band — and over the band&apos;s
        own label pill, which is painted with the band rather than above it. The
        rule and the callout stay in front of the series.
      </p>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        All three write <C>{'pointerEvents="none"'}</C> on their group, so none
        of them is ever what a pointer hits: a card that appears over an
        annotated chart comes from <C>Chart.Hover</C> and <C>Chart.Tooltip</C>{" "}
        and reports the series, never the mark underneath it. The modules that
        implement these marks contain no key handler and no <C>tabIndex</C>, so
        there is nothing here for a keyboard either: the focusable part of a
        chart is its legend button, and a reference mark never joins it.
      </p>
    </section>

    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">The colour, the dash and the label</h2>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        A rule is dashed by default, at <C>{'dash={[4, 4]}'}</C>, and its
        default colour is the theme&apos;s crosshair grey — <C>#9ca3af</C> in
        the light theme, <C>#6b7280</C> in the dark one. What the band and the
        callout do with a colour and what the rule does with one are{" "}
        <em>not</em> the same thing, and it is the difference a reader is most
        likely to be bitten by. The band resolves its <C>color</C> through the
        kit&apos;s tone table, so <C>color=&quot;teal&quot;</C> is the
        kit&apos;s teal; the callout does the same for its <C>tone</C>, falling
        back to the kit&apos;s purple when none is given. The rule hands its{" "}
        <C>color</C> straight to the browser unresolved. A tone name on a rule
        is therefore only as good as the browser&apos;s own colour keywords:{" "}
        <C>color=&quot;violet&quot;</C> paints CSS violet, which is a different
        colour from the <C>#8b5cf6</C> the same word produces everywhere else in
        the kit, and <C>color=&quot;emerald&quot;</C> — a kit tone, not a CSS
        colour — is not a colour at all, so that rule is stroked with nothing and
        never appears. The shipped example asks for both, so of its two rules
        the milestone one is the invisible one. Its label still appears, because
        a horizontal rule writes its label above the rule whether or not the
        rule can be seen.
      </p>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        Labels differ by direction too. A rule given <C>x</C> and no{" "}
        <C>label</C> still writes one: the value is put through the time
        formatter when the x scale is a time scale, which spells the weekday in
        full and the month short, and the words are set in a pill that sits{" "}
        <em>below</em> the plot, over the strip the x-axis labels live in. The
        rule in the shipped example that was given no label is the wide one for
        exactly that reason. A rule given <C>y</C> and no label writes nothing.
        Of the three values <C>labelPosition</C> accepts, only{" "}
        <C>&quot;start&quot;</C> is read; <C>&quot;center&quot;</C> paints at the
        end, like <C>&quot;end&quot;</C>. And a rule given both <C>x</C> and{" "}
        <C>y</C> is not a point: the two-point segment needs all four of{" "}
        <C>x</C>, <C>y</C>, <C>x2</C> and <C>y2</C>, so anything less paints a
        cross — one vertical rule and one horizontal one, each with its own
        label.
      </p>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        A band fills at <C>{'opacity={0.1}'}</C> when told nothing, and its
        colour falls back to the kit&apos;s first palette entry,{" "}
        <C>#8b5cf6</C>, when no <C>color</C> is given at all.
      </p>
    </section>

    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">The callout&apos;s card is the root&apos;s to place</h2>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        <C>placement</C> is a preference, not a promise. The root collects every{" "}
        <C>Chart.Annotation</C> in the chart and lays the cards out together, in
        the order they were written: each card takes the first of its candidate
        sides that no earlier card already occupies, and when all of them are
        taken it walks away from its marker into a free lane. So the first
        callout gets the side it asked for and the ones after it get wherever
        they fit. The leader line is redrawn against the side the card actually
        ended up on, which is why a callout that was asked to sit below its dot
        can still have a leader that leaves upward. Asking for no leader at all
        needs <C>{'leaderLine={false}'}</C> — the leader is on by default, so
        the callout in the shipped example that never mentions one has one.
      </p>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        The card is sized from its own words: twenty pixels of padding plus the
        longer of <C>title</C> and <C>value</C> at about seven pixels a
        character, so it is the value row that usually sets the width. The tone
        paints the dot and the value row; the title stays in the theme&apos;s
        subtle text colour whatever the tone is.
      </p>
      <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        The example below is accurate about what it mounts — one smooth series,
        a phase band, two rules and two callouts — and the part that does not do
        what its prop names suggest is the rules&apos; colours, which the
        paragraph above states plainly rather than repeating the comment.
      </p>
    </section>

    <ExampleCard
      title="Annotations"
      description="Reference bands, dashed rules and annotation callouts with leader lines."
      code={annotationsCode}
      filename="Annotations.tsx"
    >
      <Annotations />
    </ExampleCard>
  </div>
);

export default AnnotationsChartPage;
