import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { MetricBarPlayground } from "./MetricBarPlayground";
import {
  ARIA_EXCERPTS,
  BAR_COPY,
  BAR_KEYLESS,
  BAR_KEYS,
  BAR_TABLES,
  BAR_TABLE_TITLES,
  CATALOG_EXCERPTS,
  COLOUR_EXCERPTS,
  ENGLISH_ONLY,
  HEADLESS_EXCERPTS,
  MOTION_EXCERPTS,
  NAME_EXCERPTS,
  READING_EXCERPTS,
  SIZE_EXCERPTS,
} from "./metricBarFixture";
import Sizes from "./examples/Sizes";
import sizesCode from "./examples/Sizes.tsx?raw";
import Tones from "./examples/Tones";
import tonesCode from "./examples/Tones.tsx?raw";
import Reading from "./examples/Reading";
import readingCode from "./examples/Reading.tsx?raw";
import Colour from "./examples/Colour";
import colourCode from "./examples/Colour.tsx?raw";
import Motion from "./examples/Motion";
import motionCode from "./examples/Motion.tsx?raw";
import Unknown from "./examples/Unknown";
import unknownCode from "./examples/Unknown.tsx?raw";
import PassThrough from "./examples/PassThrough";
import passThroughCode from "./examples/PassThrough.tsx?raw";
import NoCaption from "./examples/NoCaption";
import noCaptionCode from "./examples/NoCaption.tsx?raw";

export const MetricBarPage = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Metric Bar"
      description="A labelled progress row: caption on the left, free-form reading on the right, bar underneath. It is twenty lines over Progress rather than a bar with its own header — which is what gives the bar an accessible name, the whole size ladder, every tone and the motion props."
    />

    <MetricBarPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Sizes"
        description="The full shared control scale, which sets the track’s thickness. The component used to pin the bar underneath it to sm."
        code={sizesCode}
        filename="Sizes.tsx"
      >
        <Sizes />
      </ExampleCard>
      <ExampleCard
        title="Tones"
        description="Any tone from the shared scale — it previously accepted only a SpinnerColor."
        code={tonesCode}
        filename="Tones.tsx"
      >
        <Tones />
      </ExampleCard>
      <ExampleCard
        title="The reading is display text"
        description="Three rows, three readings. The fill always comes from the percentage, and the cell on the right exists only when a reading was asked for — so the last row shows no percentage at all."
        code={readingCode}
        filename="Reading.tsx"
      >
        <Reading />
      </ExampleCard>
      <ExampleCard
        title="Colour, and which prop gets there first"
        description="tone and color are one lever: the wrapper resolves tone ?? color ?? blue. Ask for both and only one arrives; ask for neither and the bar is the fallback blue."
        code={colourCode}
        filename="Colour.tsx"
      >
        <Colour />
      </ExampleCard>
      <ExampleCard
        title="Motion"
        description="Every motion the bar under it understands. An untouched bar is not still: an unsupplied motion resolves from the deprecated showShimmer, which defaults to true."
        code={motionCode}
        filename="Motion.tsx"
      >
        <Motion />
      </ExampleCard>
      <ExampleCard
        title="Work with no end in sight"
        description="indeterminate rides through the spread: the percentage stops mattering, no figure is published at all, and a reading that was asked for is replaced by the ellipsis Progress owns."
        code={unknownCode}
        filename="Unknown.tsx"
      >
        <Unknown />
      </ExampleCard>
      <ExampleCard
        title="Straight through to Progress"
        description="The props MetricBar does not name still arrive. A range of 40 to 80 makes a percentage of 60 fill half the track, and the three class hooks are what keep a bar legible on a saturated surface."
        code={passThroughCode}
        filename="PassThrough.tsx"
      >
        <PassThrough />
      </ExampleCard>
      <ExampleCard
        title="No caption at all"
        description="The caption is required by the type and ReactNode allows undefined, so this is reachable without a cast. It changes what the component is: no header row, no accessible name, and className lands on the track."
        code={noCaptionCode}
        filename="NoCaption.tsx"
      >
        <NoCaption />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The row is a <C>role="progressbar"</C> with a name, and getting that name
          is the entire reason this component delegates its header.{" "}
          <C>Progress</C> renders the caption in a <C>span</C> with an id and points{" "}
          <C>aria-labelledby</C> at it, so the bar is announced as{" "}
          <em>Disk usage, 62 percent</em> rather than as just <em>progress bar</em>{" "}
          — which is exactly what the hand-rolled header this replaced produced.
        </p>
        <p>
          What is announced is not always what is painted, and that is the trap in{" "}
          <C>value</C>. Supply a reading and it becomes the{" "}
          <C>aria-valuetext</C> verbatim, because the wrapper hands{" "}
          <C>Progress</C> a <C>formatValue</C> that says{" "}
          <C>{`() => String(value)`}</C>. A row filled to 40 and reading{" "}
          <C>{`"4 runs"`}</C> is announced as <em>4 runs</em>. Leave the reading out
          and there is no value cell on screen at all, while the bar still announces a
          percentage nobody can see.
        </p>
        <p>
          While <C>indeterminate</C> is on, the figure disappears rather than lying:
          both <C>aria-valuenow</C> and <C>aria-valuetext</C> are omitted, and that
          omission is the announcement. The shimmer and stripe overlays are{" "}
          <C>aria-hidden</C>, so motion never reaches a reader. And because{" "}
          <C>aria-labelledby</C> is set whenever there is a caption, an{" "}
          <C>aria-label</C> slipped through the spread does not win — the caption does.
        </p>
        <A11yCode code={NAME_EXCERPTS.join("\n")} filename="MetricBar.tsx and Progress.tsx" />
        <A11yCode code={ARIA_EXCERPTS.join("\n")} filename="Progress.tsx" />
        <A11yCode code={READING_EXCERPTS.join("\n")} filename="Progress.tsx" />
        <A11yCode code={HEADLESS_EXCERPTS.join("\n")} filename="Progress.tsx" />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          There is no keyboard support here, and saying so is the honest version of
          this table: neither <C>MetricBar.tsx</C> nor <C>Progress.tsx</C> contains a
          key handler, a <C>tabIndex</C> or a focusable element. The row is a reading,
          not a control — progress is set by the application, never by the reader.
        </p>
        <KeyboardSupportTable bindings={[...BAR_KEYS]} />
        <p>
          The keys that do nothing are the ones a reader might expect to work, because
          a <C>range</C> input would answer them.
        </p>
        <KeyboardSupportTable bindings={[...BAR_KEYLESS]} />
      </A11yTopic>

      <A11yTopic title="Motion">
        <p>
          An untouched bar animates. <C>Progress</C> resolves{" "}
          <C>motion</C> against the deprecated <C>showShimmer</C>, which defaults to{" "}
          <C>true</C>, so the default is a shimmer and only <C>motion="none"</C>{" "}
          truly stops it. Shimmer, stripes and the indeterminate sweep put their
          duration and direction on two custom properties rather than on an inline{" "}
          <C>animation</C> — which is the only reason the global reduced-motion block
          can switch them off at all; an inline style would have overruled the
          reader’s setting.
        </p>
        <p>
          One motion slips through that net: <C>motion="pulse"</C> and{" "}
          <C>"shimmer-pulse"</C> reach for Tailwind’s <C>animate-pulse</C> on the fill,
          and <C>animate-pulse</C> is not in the reduced-motion list. A reader who has
          asked for stillness still gets a pulsing bar from those two — pass{" "}
          <C>motion="none"</C>, or the non-pulsing pair, when it matters.
        </p>
        <A11yCode code={MOTION_EXCERPTS.join("\n")} filename="Progress.tsx and react/src/styles.css" />
        <A11yCode code={SIZE_EXCERPTS.join("\n")} filename="Progress.tsx" />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          This component never asks the dictionary for anything, and neither does the
          bar under it: no <C>useKitT</C>, no catalog import in either file. There is
          no <C>kit.metricBar</C> namespace to translate and none was ever added.
          Everything legible on the row is the application’s own copy — the caption and
          the reading — and travels with the page.
        </p>
        <p>
          Two strings are the kit’s, both from <C>Progress</C>, and both stay English in
          every locale:{" "}
          <C>{`"${BAR_COPY.indeterminate}"`}</C>, which replaces the reading while{" "}
          <C>indeterminate</C> is on, and <C>{`"${BAR_COPY.percentSuffix}"`}</C>, which
          is appended to the rounded figure that <C>aria-valuetext</C> carries when no
          reading was supplied.
        </p>
        <p>
          Neither is reachable from the outside, so a locale with different typography
          for percentages has exactly one route: pass a reading, which also replaces{" "}
          <C>aria-valuetext</C>.{" "}
          <C>formatValue</C> — the prop that would have fixed it properly — is one of
          the six names <C>MetricBar</C> omits from <C>ProgressProps</C>, and it is
          already spoken for anyway.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-neutral-600 dark:text-neutral-400">
          {ENGLISH_ONLY.map((entry) => (
            <li key={entry.text}>
              <C>{`"${entry.text}"`}</C> — {entry.usedFor}, owned by{" "}
              <C>{entry.owner}</C>.
            </li>
          ))}
        </ul>
        <A11yCode code={CATALOG_EXCERPTS.join("\n")} filename="MetricBar.tsx and Progress.tsx" />
        <A11yCode code={COLOUR_EXCERPTS.join("\n")} filename="MetricBar.tsx" />
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        What the knobs cannot tell you
      </h2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-neutral-600 dark:text-neutral-400">
        <li>
          The report under the stage says what the document published. It cannot say
          what a screen reader would say: the accessible name is a pointer at a
          caption, and the pointer is the fact, not the pixels it points at.
        </li>
        <li>
          The shimmer, the stripes and the sweep are animation in a stylesheet. In a
          test browser they are present and motionless — the report counts the elements
          the motion props drew, which is the only part a test can hold on to.
        </li>
        <li>
          The <C>ref</C> is out of reach. <C>MetricBar</C> is a plain function
          component and <C>MetricBarProps</C> has no <C>ref</C>, so{" "}
          <C>Progress</C>’s own handle — the track, in the headerless shape — cannot be
          taken from a typed caller.
        </li>
        <li>
          The escape hatch is real. <C>Progress</C> is exported by the kit along with{" "}
          <C>ProgressProps</C> and <C>PROGRESS_MOTIONS</C>, so anything this wrapper
          omits is available one level down — a row that prints the computed percentage
          is <C>Progress</C> with <C>showValue</C> and no <C>formatValue</C>, at the
          price of wiring the caption yourself.
        </li>
        <li>
          The kit’s own test suite agrees with this page on one point and not on
          another: it asserts the percentage is never painted when no reading was
          asked for, under a title that says it falls back to one.{" "}
          <C>showValue</C> is derived from <C>value !== undefined</C>, so there is no
          fallback to see.
        </li>
      </ul>
    </section>

    <section className="flex flex-col gap-6">
      <h2 className="sr-only">API</h2>
      {BAR_TABLES.map((props, index) => (
        <PropsTable
          key={BAR_TABLE_TITLES[index]}
          title={BAR_TABLE_TITLES[index]}
          props={props}
        />
      ))}
    </section>
  </div>
);

export default MetricBarPage;
