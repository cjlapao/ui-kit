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
import { FunnelChartPlayground } from "./FunnelChartPlayground";
import FunnelBasic from "./examples/FunnelBasic";
import FunnelMulti from "./examples/FunnelMulti";
import basicCode from "./examples/FunnelBasic.tsx?raw";
import multiCode from "./examples/FunnelMulti.tsx?raw";
import {
  CHART_TITLE,
  DARK_TARGET,
  FUNNEL_ENGINE_EXCERPTS,
  FUNNEL_FEATURES_TABLE,
  FUNNEL_ENGLISH_ONLY,
  FUNNEL_NEVER_IN_CATALOG,
  FUNNEL_ROOT_EXCERPTS,
  FUNNEL_ROOT_TABLE,
  FUNNEL_SERIES_EXCERPTS,
  FUNNEL_SERIES_TABLE,
  FUNNEL_TRANSLATED_BY_CALLER,
  HIT_GREY,
  PALE_COLOUR,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
} from "./funnelFixture";

/**
 * The Funnel page.
 *
 * The playground is the schema-driven one, so the controls, the stage and the Code view all come
 * out of the same field list, and every sentence below was written against something the stage can
 * be made to show. The two shipped examples stay exactly as they shipped: the six-step marketing
 * funnel in one colour per stage, and the five-step support pipeline in one colour throughout.
 */

/**
 * There is no key handler anywhere under `react/src/components/chart`: no `onKeyDown`, no
 * `tabIndex`, nothing drawn by the kit in response to a key. The only focusable thing a funnel puts
 * in the document is its legend chip, and a chip is a real <button>, so the keys that work on it are
 * the ones the browser gives a button for nothing.
 */
export const FUNNEL_KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the legend chip, and nothing else. The trapezoids, the connectors, the arrow and every one of the texts are painted rather than focusable, the card is a div the pointer opened, and no element in this chart carries a tabindex.",
  },
  {
    keys: ["Enter"],
    action:
      "On the chip, takes the whole funnel out and brings it back. The chip reports itself with aria-pressed; the group it belongs to goes to zero opacity with every polygon still standing in the document, and drops out of the list the pointer is answered from, so the stages stop replying.",
  },
  {
    keys: ["Space"],
    action:
      "The same as Enter, because a chip is a button: the browser hands this key to it and the kit wrote no handler of its own to thank.",
  },
];

export const FunnelChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Funnel"
      description="A self-contained conversion funnel — up to six stages, widths cut from the values on a logarithmic scale unless a caller asks for a linear one. Bright trapezoids that taper as they fall, darker auto-derived connectors and a bottom arrow, the figure inside each stage in white, one conversion percentage in each gap, and the stage names on dotted leaders to the right. The first six rows are what you get, rows nobody converted from are dropped after that cap, and the pointer is answered by polygon containment over the bright blocks alone."
    />

    <FunnelChartPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Performance funnel"
        description="Per-stage colors with conversion rates between stages; the small tail stages hit the min-width clamp so labels stay legible."
        code={multiCode}
        filename="FunnelMulti.tsx"
      >
        <FunnelMulti />
      </ExampleCard>
      <ExampleCard
        title="Single color"
        description="One `color` prop paints every stage — the connectors and arrow are derived darker versions of it."
        code={basicCode}
        filename="FunnelBasic.tsx"
      >
        <FunnelBasic />
      </ExampleCard>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The two shipped funnels are the same six rows cut two ways, and the difference between them is
        exactly one prop: <C>colors</C> with six entries, or <C>color</C> with one. Both leave{" "}
        <C>scale</C> alone, so both are drawn on the kit&apos;s own logarithmic widths; both leave{" "}
        <C>minWidthRatio</C> alone too, which is the part worth stopping on. The multi-colour
        example&apos;s own comment says the small tail stages &ldquo;hit the min-width clamp so their
        labels stay legible&rdquo;, and its subtitle repeats the claim as{" "}
        <C>min-width clamp on the tail</C>. They do not. On these rows the narrowest stage is the
        renewals step at seventy-one against impressions at three and a half million, which the
        logarithmic ratio puts at just under a third of the column — comfortably above the{" "}
        <C>0.22</C> floor, so no stage is being held up by it and the clamp is doing nothing. Ask for{" "}
        <C>scale=&quot;linear&quot;</C> on the same data in the playground above and the claim becomes
        true for the wrong reason: every stage but the top one falls under the floor, the tail stops
        being a tail and becomes a stack of identical slabs, and the widths stop meaning the ratio
        between two numbers at all. The same formatter appears in both files, written out a second time
        each — <C>si</C>, which capitalises its thousands where the kit&apos;s own <C>formatSI</C>{" "}
        writes them with a lower-case <C>k</C>, so <C>83 100</C> clicks reads <C>83.1K</C> here and{" "}
        <C>83.1k</C> the moment a caller stops passing one. One more thing both examples do that is easy
        to miss when copying one: they mount <C>Chart.Tooltip</C> and <C>Chart.Hover</C> together, and it
        is the second of those two that makes the first reachable.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          What the screen reader is told to trust is one element per painter: an{" "}
          <C>&lt;svg role=&quot;img&quot;&gt;</C> or a <C>&lt;canvas role=&quot;img&quot;&gt;</C> whose
          accessible name is <C>{CHART_TITLE}</C> — the title, failing that the <C>ariaLabel</C>, failing
          that the word <C>Chart</C>. A funnel with a title therefore ignores its <C>ariaLabel</C>{" "}
          completely, and everything painted inside the image is decoration: the stages, the connectors
          and the arrow are polygons with fills and nothing else. The figures and the percentages are real{" "}
          <C>&lt;text&gt;</C> elements with real strings in them, but they sit inside an element the
          browser has been told to announce as a single picture, so a reader hears one image called after
          the title and none of the numbers. A funnel with six stages and a conversion rate printed in
          every gap is announced exactly as a funnel with one stage and no gaps, provided both carry the
          same title.
        </p>
        <p>
          The two pieces of this chart that live outside the image are both the caller&apos;s doing rather
          than the kit&apos;s. The legend&apos;s chip is HTML below the plot, and it says the series name,{" "}
          <C>name</C>, which for a funnel is the one prop the caller usually fills — so what a reader
          learns from the chart&apos;s own accessible surface is that there is a series called{" "}
          <C>Support pipeline</C>, not that it converted two point three percent of its clicks. The card is
          HTML too, but it is raised by a pointer, so without one it never enters the document at all. The
          honest arrangement for a funnel somebody must be able to read without a mouse is the table the
          caller writes beside it, in the caller&apos;s own words.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <KeyboardSupportTable bindings={FUNNEL_KEYBOARD} />
        <p>
          There is no key handler in the chart directory at all, and a funnel adds none of its own: the
          rows above are the whole of it, and they are the browser&apos;s doing rather than the
          kit&apos;s — the chip is a button, so it is in the tab order and answers Enter and Space because
          that is what buttons do.
        </p>
        <p>
          Nothing about a funnel can be steered from the keyboard. The <C>Chart.Hover</C> rectangle that
          the whole pointer story depends on is a <C>&lt;rect&gt;</C> with no tabindex, so the card cannot
          be raised without a mouse; the arrow at the bottom of the column looks like the one thing in this
          chart that invites a click, and it has no handler of any kind, for a pointer or for a key. A
          keyboard-only reader gets the image&apos;s name, the chip&apos;s words, and whatever the caller
          wrote in the page around them.
        </p>
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          The pointer is answered by containment, and by containment alone: the root walks the bright stage
          trapezoids of the first funnel in the root and asks which one the pointer is inside, using the
          same geometry the painter used, so a stage answers exactly where it is drawn and not a pixel
          beyond. Everything else about the picture is inert. The dark connector between two stages answers
          nothing, although it is the shape that carries the eye down the funnel. The gaps answer nothing.
          The arrow answers nothing, and it is painted under the last stage where a reader will aim. Move a
          stage&apos;s value until it is the narrowest thing on the column and its answer shrinks with it,
          because the answer is the polygon, not the row.
        </p>
        <p>
          Two conditions turn the funnel mute without anything on screen changing. A second funnel in the
          same root is not really a second funnel: the series component asks the registry for the first
          funnel it can find and draws from that one descriptor, so the extra element
          paints the same trapezoids in the same colours, carries the first series&apos; id on its group,
          and is never consulted for the pointer either. Its legend chip is a descriptor the painter never
          reads, which is why pressing it changes nothing on screen. Giving each series an <C>id</C> is the
          only thing that makes a second <C>Chart.Funnel</C> look up its own props; the playground mounts
          one without it so the reader can watch the card keep answering the top funnel while the second
          sits there wearing its colours. And a cartesian series in the same root silences both, because
          the root only asks a funnel when there is nothing cartesian to ask; the stage says so in words
          rather than leaving the reader to conclude the chart was simply empty.
        </p>
        <p>
          There is one entrance, and one only: the series group fades in while standing ten pixels under
          where it lands. The geometry is cut at full size before the fade begins, so mid-entrance the
          trapezoids are already at their final widths — the stage reports the group&apos;s opacity and
          shift and, beside them, the width of the widest stage, which never moves. <C>animation.type</C>{" "}
          is not read by this series at all: grow, sweep, radial and fade paint the same funnel, which is
          why the playground prints the prop the reader asked for and then says plainly that it changed
          nothing. <C>duration</C> and <C>easing</C> do reach that one fade, and <C>animation=&quot;false&quot;</C>{" "}
          removes it — as does the operating system&apos;s own reduced-motion setting, which the root reads
          before the first frame is painted and which leaves the group standing where it lands at full
          opacity, with <C>animation: none</C> on the loading overlay.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Nothing in this chart is translated, because nothing in it has words of its own to translate:
          there is no <C>useTranslation</C>, no catalogue and no message id anywhere under the chart
          directory. What the funnel says out loud comes from four places, all of them the caller&apos;s:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-500 dark:text-neutral-400">
          {FUNNEL_TRANSLATED_BY_CALLER.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          Three things are English in the kit and stay that way whatever the caller does:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-500 dark:text-neutral-400">
          {FUNNEL_ENGLISH_ONLY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>
          The empty-state words are the sharpest of the three. They are the literal <C>No data</C>, written
          into the root as JSX text — not a catalogue entry with a key, not a default a caller can pass, and
          not a string any product can supply a translation for. A product with a localised empty state
          elsewhere in it will find that this chart does not join in:{" "}
          <C>{FUNNEL_NEVER_IN_CATALOG.join(", ")}</C> are all absent from the English catalogue, and the
          one loading word the kit does own — <C>{SPINNER_LOADING_KEY}</C>, <C>{SPINNER_LOADING_EN}</C> in
          English and <C>{SPINNER_LOADING_DE}</C> in German — belongs to the spinner, not to the funnel, and
          appears only on the two overlay loaders. The percent sign beside every conversion is likewise
          hard-coded, along with the one decimal place it is given, so a locale that writes{" "}
          <C>2,3 %</C> with a space before the sign gets <C>2.3%</C> from this chart regardless.
        </p>
        <p>
          Direction is the other half of the question, and here the answer is that a funnel does not respond
          to it at all. Stages fall from the top of the column downward and their names hang off the right
          edge on dotted leaders, in both directions; the conversion percentages stand to the right of the
          connectors, in both directions; the arrow points down, in both directions. None of it is written
          in a logical property, none of it reads a direction, and an ancestor <C>dir=&quot;rtl&quot;</C>{" "}
          therefore leaves the painted funnel exactly as it is. What does turn around is the HTML — the
          legend row and the card&apos;s rows are flex and text, so the browser reverses those, which means
          a right-to-left product gets a left-to-right funnel with a right-to-left legend underneath it. The
          only lever a caller has on any of it is <C>showLabels</C>: switching it off removes the leaders and
          the names, and widens the column from 62 to 86 percent of the plot, which is the one place in this
          chart where the amount of room the words get is a prop.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Svg / Chart.Canvas" props={FUNNEL_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both painters take the same props and the same children, and which one you pick changes what is in
        the document rather than what is on screen: the canvas branch keeps no polygon and no text in the
        tree to count or to read a colour off — the series registers a draw function and returns nothing to
        the document — while the legend row and the card are HTML either way, which the stage demonstrates
        by going quiet about shapes and staying talkative about the rest. <C>height</C> is the prop that
        decides how a funnel reads, more than any of the series&apos; own: stage height is the box height
        less a tenth for the arrow and nine hundredths per gap, divided by the number of stages, so a short
        box does not squeeze a funnel, it makes short stages with the same taper cut into them.{" "}
        <C>loading</C> with the default <C>loaderType</C> replaces the plot entirely, and the other two
        loaders lay themselves over a funnel that is already finished — the stage distinguishes them by
        whether there is anything in the document to describe at all. <C>hoverDim</C> is the prop this page
        has a control for and no use for: the dimming asks whether the hovered card mentions a series, and
        a funnel&apos;s own hit test always mentions its own, so alone it cannot be stepped back. Put a bar
        in the same root and the funnel starts dimming — and stops answering the pointer, which is the
        harsher half of the same rule.
      </p>
      <PropsTable title="Chart.Funnel" props={FUNNEL_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The stage proves the four things here that are easiest to get wrong, and proves them by measuring
        rather than by repeating. The widths: on <C>marketing</C> rows the narrowest painted stage is a
        quarter to a third of the widest one where the values are fifty thousand times apart, which is the
        logarithmic ratio and not the values, and switching <C>scale</C> to <C>linear</C> puts every stage
        but the top under the floor. The floor: <C>minWidthRatio</C> is a share of the funnel column, not of
        the widest stage, so <C>minWidthRatio=&quot;1&quot;</C> makes every stage the same width rather than
        every stage as wide as the first, and <C>0</C> lets a stage be painted thin enough that its own
        figure overflows it — while still being hit-testable, because the answer is the polygon. The
        ranking: widths are cut against the largest value in the set, so the <C>rising</C> rows paint a
        funnel whose second stage is the widest thing on the column and nothing in the kit objects; the
        stage names which one it is. The words: <C>showValues</C> paints each figure centred on the column
        in white with no test of whether it fits, so the
        pale stage colour in this playground, <C>{PALE_COLOUR}</C>, is chosen precisely to make the number
        disappear; and <C>showConversion</C> prints one percentage per gap, each of them a stage over its
        own neighbour, never the first stage over the last, which is the number everybody wants from a
        funnel and the one this chart will not say.
      </p>
      <PropsTable title="Chart.Legend / Chart.Tooltip / Chart.Hover" props={FUNNEL_FEATURES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The three elements that draw no geometry of their own decide what a funnel can be asked about. The
        stage proves the chip is one per series rather than one per stage — a funnel is not in the list of
        kinds with their own glyph, so it gets the line-and-dot one a line chart gets — and that its colour
        is the series colour the root resolved, which a <C>colors</C> array leaves unpainted anywhere in the
        plot. Pressing it takes the group to zero opacity without removing a single polygon from the tree,
        and takes the series out of the list the pointer is answered from. The card is proved by driving a
        pointer onto a stage and reading its one row back: the header is the stage&apos;s own label, the
        figure is the stage&apos;s value through the card&apos;s formatter, and the name is the{" "}
        <C>name</C> prop rather than the label, which is the only way the difference between those two is
        visible from outside. <C>itemFormat</C> is handed the value and the series name and nothing else,{" "}
        <C>headerFormat</C> is handed the stage label, and the dot is taken from the caller&apos;s{" "}
        <C>colors</C> by stage index or from <C>{HIT_GREY}</C>, the fallback written into the hit test for a
        colour the root could not use. <C>Chart.Hover</C> is proved by its absence: switch it off and the
        transparent rectangle disappears, the card never comes up, and the funnel — painted identically —
        has stopped answering anything.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        From the source
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        What the kit keeps of the caller&apos;s array before the geometry runs, how the group is moved and
        faded, and what the two kinds of text inside the column are painted with:
      </p>
      {FUNNEL_SERIES_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The engine&apos;s own answers — which rows become stages, how wide each one is cut, where the floor
        is measured from, and how far a bright block tapers before the dark connector takes over:
      </p>
      {FUNNEL_ENGINE_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        And what the root settles for the pointer, on polygons the series never painted itself — plus the
        shape the legend is handed for a kind it has no case for:
      </p>
      {FUNNEL_ROOT_EXCERPTS.map((excerpt) => (
        <div key={excerpt.filename + excerpt.code} className="flex flex-col gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {excerpt.from}:
          </p>
          <A11yCode code={excerpt.code} filename={excerpt.filename} />
        </div>
      ))}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Two of those lines are worth naming outright. The connector and arrow colours are{" "}
        whichever colour the stage above was painted with, mixed forty-two percent toward{" "}
        <C>{DARK_TARGET}</C>,
        which is why a pale funnel gets near-black between its bright stages; and the emptiness test that
        decides whether the box says <C>No data</C> asks only whether the arrays are empty, never whether
        anything in them is a number anybody converted from.
      </p>
    </section>
  </div>
);

export default FunnelChartPage;
