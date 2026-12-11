import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { A11yCode, A11ySection, A11yTopic, C, KeyboardSupportTable, PropsTable } from "../../shared/A11ySections";
import { MultiProgressBarPlayground } from "./MultiProgressBarPlayground";
import Tones from "./examples/Tones";
import tonesCode from "./examples/Tones.tsx?raw";
import Sizes from "./examples/Sizes";
import sizesCode from "./examples/Sizes.tsx?raw";
import Orientation from "./examples/Orientation";
import orientationCode from "./examples/Orientation.tsx?raw";
import Icons from "./examples/Icons";
import iconsCode from "./examples/Icons.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import SeriesExample from "./examples/Series";
import seriesCode from "./examples/Series.tsx?raw";
import Meter from "./examples/Meter";
import meterCode from "./examples/Meter.tsx?raw";
import LongLegend from "./examples/LongLegend";
import longLegendCode from "./examples/LongLegend.tsx?raw";
import {
  CATALOG_EXCERPTS,
  CAP_EXCERPTS,
  CYCLE_EXCERPTS,
  ENGLISH_ONLY,
  LEGEND_EXCERPTS,
  METER_EXCERPTS,
  METER_KEYLESS,
  METER_KEYS,
  METER_TABLES,
  METER_TABLE_TITLES,
  PALETTE_EXCERPTS,
  SKELETON_EXCERPTS,
  SIZE_EXCERPTS,
  SLICE_EXCERPTS,
  STATES_EXCERPTS,
  SUMMARY_EXCERPTS,
  TOOLTIP_EXCERPTS,
  UPPER_EXCERPTS,
  KIT_COPY,
} from "./multiProgressBarFixture";

export const MultiProgressBarPage = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Multi Progress Bar"
      description="A stacked breakdown bar: one quantity split into labelled shares. Hovering a slice dims the others and follows the cursor with its value, and the meter around it publishes the range and names every slice, so the numbers are reachable without a pointer. This absorbed MeterGroup, which drew the same picture without the hover behaviour."
    />

    <MultiProgressBarPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Tones"
        description="A series takes a tone from the shared palette, or is auto-assigned from it by position. It used to take a raw Tailwind class, which could not be dimmed or safelisted with the rest."
        code={tonesCode}
        filename="Tones.tsx"
      >
        <Tones />
      </ExampleCard>
      <ExampleCard
        title="Sizes"
        description="The full shared control scale. Each size brings a track thickness in pixels, two type sizes and the diameter of the dot in front of each legend row."
        code={sizesCode}
        filename="Sizes.tsx"
      >
        <Sizes />
      </ExampleCard>
      <ExampleCard
        title="Orientation and legend placement"
        description="Horizontal or vertical, legend before or after the bar and laid out as a row or a column. The track length and the thickness are separate numbers, and the legend's direction is independent of the bar's."
        code={orientationCode}
        filename="Orientation.tsx"
      >
        <Orientation />
      </ExampleCard>
      <ExampleCard
        title="Icons in the legend"
        description="A series can carry an icon shown where the colour dot would stand, tinted with its accent, for when the colour alone does not say what the slice means."
        code={iconsCode}
        filename="Icons.tsx"
      >
        <Icons />
      </ExampleCard>
      <ExampleCard
        title="Loading, error and empty"
        description="The skeleton is shaped like the bar and its legend, so the block does not change height when the data lands. All three states came from MeterGroup."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="A series the bar cannot draw"
        description="Zero and overflow are the two shapes worth reading off the DOM. A value at or below the floor keeps its legend row and gets no slice; shares past the ceiling are scaled down together."
        code={seriesCode}
        filename="Series.tsx"
      >
        <SeriesExample />
      </ExampleCard>
      <ExampleCard
        title="The meter around the bar"
        description="The floor, the ceiling and the figure are published as written, the name comes from the heading unless the page overrides it, and a bar with no heading at all is still named."
        code={meterCode}
        filename="Meter.tsx"
      >
        <Meter />
      </ExampleCard>
      <ExampleCard
        title="A legend that reads on"
        description="More shares than anybody can read at once. maxVisibleLabels opens the window at that many rows and caps it at the height those rows measured, so the control under it costs the legend none of its space; each press brings another page and leaves the reading position alone."
        code={longLegendCode}
        filename="LongLegend.tsx"
      >
        <LongLegend />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The whole component is one <C>role="meter"</C> element, and that role is
          the deliberate choice: a stacked bar is one quantity divided into shares,
          so the range belongs to it, and a meter that publishes nothing but a
          percentage would leave the shares unannounced.{" "}
          <C>aria-valuemin</C> and <C>aria-valuemax</C> carry the floor and the
          ceiling — the ceiling being <C>max</C>, or the deprecated <C>total</C>, or
          a hundred — while <C>aria-valuenow</C> carries the sum of the values,{" "}
          <em>all</em> of them, including any the bar cannot draw.
        </p>
        <p>
          The reason a name is not enough is the tooltip. Every figure this component
          shows on its own is a width, and the number lives in a hover that a
          keyboard never triggers, so the bar builds a sentence out of the slices and
          puts it in <C>aria-valuetext</C>: each label, its raw value, and its share
          to one decimal. That sentence is also the reason the raw{" "}
          <C>value</C> is what gets announced rather than <C>displayValue</C> — the
          meter is claiming a figure, not a form of words.
        </p>
        <p>
          The name is resolved in three steps: <C>ariaLabel</C>, then the heading,{" "}
          then the word <em>{KIT_COPY.fallbackName}</em>, so a bar with no heading is
          still not an anonymous region. The legend is a real ordered list named the
          same way, its rows are list items, and every slice and every dot is{" "}
          <C>aria-hidden</C> — the geometry is decoration, and the sentence is the
          content. While <C>loading</C> is on, <C>aria-busy</C> is set and the range
          stays published, because the skeleton is inside the meter rather than a
          replacement for it.
        </p>
        <A11yCode code={METER_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={SUMMARY_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={UPPER_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={LEGEND_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={CAP_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={STATES_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          There is no keyboard support in this component, and the honest table says
          so: <C>MultiProgressBar.tsx</C> contains no key handler, no{" "}
          <C>tabIndex</C> and no focusable element, so nothing inside the meter can
          take focus. The bar reports a range rather than accepting an input, which
          is the right reason for that — but it also means the slices and the legend
          rows, both styled with <C>cursor-pointer</C>, are not controls, and a
          reader cannot walk the stack to read one slice at a time.
        </p>
        <p>
          One prop changes that sentence, and it changes it in the reader's favour. With{" "}
          <C>maxVisibleLabels</C> the folded rows sit behind a scroll window whose
          viewport joins the tab order while they overflow — a window that fits is
          never one tab deep — and under it stands the component's only button, which
          opens the next page of rows and takes them back. Those two are the whole
          focus ring this component has ever had.
        </p>
        <KeyboardSupportTable bindings={[...METER_KEYS]} />
        <p>
          The keys that do nothing are the ones a reader might reach for because a
          slider would answer them. What covers for their absence is the published
          value text, which names every slice at once — the reason the component
          bothers to build that sentence in the first place.
        </p>
        <KeyboardSupportTable bindings={[...METER_KEYLESS]} />
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          Hover is the component's one real interaction, and it does three things at
          once: the hovered slice brightens, the others drop to a quarter opacity,
          and the legend row of the same key goes from muted to heading colour while
          its dot grows and brightens — the legend and the bar are two views of one
          hover key, so entering either one from either side lights the pair. The
          figure itself travels to the cursor in a portal attached to{" "}
          <C>document.body</C>, which is why an ancestor with{" "}
          <C>overflow-hidden</C> cannot clip it, and why it carries{" "}
          <C>pointer-events-none</C>: a tooltip that captured the pointer would
          cancel the hover that made it.
        </p>
        <p>
          The transitions on the slices and rows are two-hundred-millisecond fades in a
          stylesheet, and the skeleton pulses from the same place — its placeholder
          carries <C>motion-reduce:animate-none</C>, so a reader who asked for
          stillness gets a static skeleton. The fills and dots need no reduced-motion
          rule of their own, because nothing about them loops.
        </p>
        <A11yCode code={TOOLTIP_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={SLICE_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={SKELETON_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={SIZE_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Nothing here asks the dictionary for anything: the file imports React,{" "}
          <C>react-dom</C>, the theme, the surface and icon contexts and{" "}
          <C>EmptyState</C>, and no translation module. There is no{" "}
          <C>kit.multiProgressBar</C> namespace in any catalog and none was ever
          added, because almost everything legible on this component is copy the
          application supplied — the heading, the two sub-headings, the total, and
          every series label and value.
        </p>
        <p>
          Six strings are the component's own and stay English in every locale. One is
          the fallback name, <em>{KIT_COPY.fallbackName}</em>, printed in two places —
          the meter's name when the page passed neither a name nor a heading, and the
          legend's list label; one is the empty block's title,{" "}
          <em>{KIT_COPY.empty}</em>, which the page may replace wholesale through{" "}
          <C>emptyMessage</C> or <C>emptyState</C>; and the error block always
          announces itself as <em>{KIT_COPY.errorTitle}</em>, with{" "}
          <em>{KIT_COPY.errorBody}</em> as its subtitle unless the page handed{" "}
          <C>error</C> a string to print.
        </p>
        <p>
          The last two belong to the control a capped legend grows:{" "}
          <em>{KIT_COPY.loadMore}</em> while rows are still folded away,{" "}
          <em>{KIT_COPY.showLess}</em> once the last of them is on screen. They are the
          only two of the six a locale need not live with, because the page can simply
          reword them through <C>loadMoreLabel</C> and <C>showLessLabel</C> — and the
          rows they open are named by the meter's own sentence either way, folded or
          not, so nothing is announced differently at one page than at another.
        </p>
        <p>
          The punctuation of the announced sentence is the kit's too: labels and
          figures are joined with <C>, </C>, each pair with <C>: </C>, and each share
          carries a percent sign to one decimal, while the legend's own share rounds
          it. A locale that writes numbers the other way round has one clean route:
          pass <C>displayValue</C>, which changes what the eye and the tooltip read —
          the published sentence keeps the raw figure, because that is the number the
          meter is standing behind.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-neutral-600 dark:text-neutral-400">
          {ENGLISH_ONLY.map((entry) => (
            <li key={entry.text}>
              <C>{`"${entry.text}"`}</C> — {entry.usedFor}, owned by{" "}
              <C>{entry.owner}</C>.
            </li>
          ))}
        </ul>
        <A11yCode code={CATALOG_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={PALETTE_EXCERPTS.join("\n")} filename="MultiProgressBar.tsx" />
        <A11yCode code={CYCLE_EXCERPTS.join("\n")} filename="common/theme/randomThemeColor.ts" />
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        What the knobs cannot tell you
      </h2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-neutral-600 dark:text-neutral-400">
        <li>
          The report under the stage reads a document, not a screen reader. It can
          say the meter published <C>60</C> between <C>0</C> and <C>20</C> and named
          four slices; what a reader hears is a composition of the name and the value
          text, and no test can quote that back.
        </li>
        <li>
          Hover is not in the report, because nothing hovered. The brightened slice,
          the dimmed neighbours and the grown dot exist only while a pointer is on the
          bar — in a test browser the whole stack sits at rest, and a real pointer is
          the only thing that can raise one.
        </li>
        <li>
          A slice's width is geometry, not text. The legend prints its share rounded
          and the published sentence prints it to one decimal, so a row can read{" "}
          <C>(8%)</C> while the announcement says <C>7.5%</C>. Neither is wrong, and
          no knob brings the two numbers together.
        </li>
        <li>
          One prop on a series goes nowhere: <C>labelClassName</C> is declared and
          never read. The control column has no opinion about it because the component
          has none either — the heading's own <C>labelClassName</C>, a different prop
          on a different object, does work.
        </li>
        <li>
          The figure outlives the block that replaces the bar. While{" "}
          <C>loading</C> or <C>error</C> stands in, the meter still publishes the range
          and the sum of whatever series it was handed, so stale values keep being
          announced behind the skeleton. Pass an empty series when nothing is known;{" "}
          <C>loading</C> is for numbers that are on their way.
        </li>
        <li>
          The colours are built by string interpolation from the palette, which is
          why the kit keeps a safelist and why the raw <C>color</C> prop is leaving: a
          class the page invents cannot be dimmed, safelisted or themed with the rest,
          and it still wins over <C>tone</C> today.
        </li>
      </ul>
    </section>

    <section className="flex flex-col gap-6">
      <h2 className="sr-only">API</h2>
      {METER_TABLES.map((props, index) => (
        <PropsTable
          key={METER_TABLE_TITLES[index]}
          title={METER_TABLE_TITLES[index]}
          props={props}
        />
      ))}
    </section>
  </div>
);

export default MultiProgressBarPage;
