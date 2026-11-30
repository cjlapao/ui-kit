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
import { SyncedChartPlayground } from "./SyncedChartPlayground";
import SyncedClimate from "./examples/SyncedClimate";
import SyncedScales from "./examples/SyncedScales";
import climateCode from "./examples/SyncedClimate.tsx?raw";
import scalesCode from "./examples/SyncedScales.tsx?raw";
import {
  ARIA_PROP,
  CROSSHAIR_STROKE,
  KIT_ARIA_FALLBACK,
  KIT_EMPTY_WORDS,
  KIT_ENGLISH_MONTH,
  KIT_ENGLISH_WEEKDAY,
  SYNCED_GROUP_EXCERPTS,
  SYNCED_GROUP_TABLE,
  SYNCED_KEYBOARD,
  SYNCED_FEATURE_TABLE,
  SYNCED_POINTER_EXCERPTS,
  SYNCED_RECEIVE_EXCERPTS,
  SYNCED_ROOT_TABLE,
  SYNCED_SERIES_TABLE,
} from "./syncedFixture";

/**
 * Synced charts — `Chart.Group` + the `sync` prop.
 *
 * Hovering any member card broadcasts the hovered **category** (the shared x
 * value, e.g. a month) to every other `sync` member, which renders its own
 * crosshair + tooltip at its own pixel position for that category. Members can
 * have different sizes, y scales, and series types; the shared key is the
 * category, not the pixel.
 *
 * The stage below is what the claims turned into once they were measured rather
 * than described: the message is a category name and nothing else, so a member
 * answers with its own scale for the x and a hand-written y — the middle of its
 * own plot; a member that has never heard the name keeps the card it was
 * already showing; and a member with no x scale can talk but cannot listen,
 * which is the real shape of the kit&apos;s &quot;cartesian members only&quot;
 * scope.
 */

export const SyncedChartPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Synced charts"
      description="Join several charts into one hover: wrap them in Chart.Group and mark each with the sync prop. Hovering any card drives crosshair + tooltip on the others at the same category — no shared pixels or scales required. What travels between the members is the name of a category and nothing else, which is why the card a member is told to show lands at the middle of that member's own plot rather than on the reading it lists."
    />

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Playground
      </h2>
      <SyncedChartPlayground />
    </section>

    <section className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-700 dark:bg-neutral-900">
      <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
        How the join works
      </h2>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-neutral-600 dark:text-neutral-300">
        <li>
          <C>Chart.Group</C> holds a map of the members that asked to join and hands a broadcast to
          every one of them <strong>except the one that sent it</strong>, so the chart under the
          pointer is never the chart being told what to show. It renders its children inside one
          plain div of its own and takes no props but <C>children</C>, so the grid the members sit
          in is markup written below the group, not an attribute on it.
        </li>
        <li>
          A chart is in the group when both halves are there: the <C>sync</C> prop on the chart and a{" "}
          <C>Chart.Group</C> above it. Either one alone leaves the chart with its own perfectly good
          hover and no neighbours.
        </li>
        <li>
          What travels is the raw category — the month name, the number, or, for a date, the
          milliseconds since the epoch. Nothing about the pointer that produced it travels: no pixel,
          no height, no series.
        </li>
        <li>
          A member answers with its own x scale and a y of its own making. A band scale looks the
          name up and takes its own centre; a continuous one takes the number. Either way the height
          it paints at is <strong>the middle of its own plot</strong>, so the figures on a synced
          card are real and the place the card is anchored is not.
        </li>
        <li>
          A name the member has never seen is not a clear. It returns without touching its own hover,
          which is how two charts end up naming two different months at once and nobody in the kit
          notices.
        </li>
        <li>
          Leaving the plot is the only thing that sends no category, and it is the chart under the
          pointer that sends it: every other card goes down with it.
        </li>
        <li>
          Scope, as the kit puts it, is cartesian members. What the code actually says is that
          listening needs an x scale, so a radar, a heatmap and a pie register and answer nothing —
          while still talking, since each of them has a category of its own to send: the axis it
          stands on, the hour of a cell, the wedge under the pointer. And any member whose hit test
          comes back empty sends no category at all, which every sibling reads the way it reads a
          pointer leaving: as a clear.
        </li>
      </ul>
    </section>

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Climate overview"
        description="One grid, four charts: smooth temperature lines (°C), rainfall bars (mm), a UV radar, and a solar heatmap — all sharing the month categories. Hover any card and the others follow at the same month. (Heatmap hover stays local in v1.)"
        code={climateCode}
        filename="SyncedClimate.tsx"
      >
        <SyncedClimate />
      </ExampleCard>
      <ExampleCard
        title="Two scales, one axis"
        description="A °C line and a 0–10 UV bar sync perfectly because the shared key is the month category — the y scales stay independent."
        code={scalesCode}
        filename="SyncedScales.tsx"
      >
        <SyncedScales />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Three images, and the names they are announced under">
        <p>
          A group is not one chart and not one image. Each member is its own root, paints its own plot,
          and is announced on its own <C>aria-label</C>, so a synced pair is read out twice and a trio
          three times, with nothing said about the fact that they are answering one another. The
          members in the stage above are named after the series each of them draws — the group never
          borrows a name from a neighbour, and a member with no label of its own falls back to the
          title of the chart it is in, which is a different chart&apos;s words.
        </p>
        <p>
          Each member is announced out of one precedence, and the chart&apos;s own title wins it: the
          root takes the title of the chart first, then the <C>{ARIA_PROP}</C> the caller passed, and
          only then falls back to a single English word, <C>{KIT_ARIA_FALLBACK}</C>. A member with a{" "}
          <C>Chart.Title</C> is therefore announced under its title and its label is never read, and
          the spelled-out form a caller might reach for by habit — the hyphenated one — is not read
          either, because the root pulls the camel-cased name out of its props and lets the rest go.
        </p>
        <p>
          The marks are not individually reachable and are not meant to be: the crosshair is a line
          with <C>pointer-events</C> off and a stroke of{" "}
          <C>{CROSSHAIR_STROKE}</C>, the card is a plain absolutely-positioned div, and the series are
          drawings rather than nodes a reader can stop on. What a screen reader gets from a synced
          pair is therefore the same as from two unrelated charts — plus, at best, whatever the caller
          wrote in the labels.
        </p>
        <A11yCode
          code={SYNCED_GROUP_EXCERPTS[1].code}
          filename={SYNCED_GROUP_EXCERPTS[1].filename}
        />
      </A11yTopic>

      <A11yTopic title="There is no keyboard path into the join">
        <p>
          The only focusable thing in this whole tree is the kit&apos;s own legend chip, and it is a
          plain <C>button</C> with no key handler written for it: <C>Tab</C> reaches it and{" "}
          <C>Enter</C> or <C>Space</C> are what a button does with those keys. Nothing else in the
          chart directory takes a key, and there is no key that moves a shared cursor, opens a synced
          card, or walks a category. The pointer is the only way in, which means the one behaviour
          this page is about — a card appearing on a chart nobody touched — cannot be produced without
          one.
        </p>
        <p>
          Hiding a series is the one thing that does have a control, and it is per member: the chips
          belong to the chart they are written under, so hiding a series on the left leaves it drawn
          on the right, and the card on the right keeps listing it.
        </p>
        <KeyboardSupportTable bindings={SYNCED_KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="What a member does with a category it did not choose">
        <p>
          The card a broadcast brings up is indistinguishable from the one the pointer brings up, and
          the reason is worth being precise about. The inbound category is looked up in the
          receiver&apos;s own domain, and the receiver&apos;s own scale turns it into a pixel; the
          other coordinate is written by hand as the vertical middle of the receiver&apos;s plot. So
          the card&apos;s figures — each drawn from that member&apos;s own row — are honest, while the
          anchor the card is positioned from is a mid-line that has nothing to do with any of them.
        </p>
        <p>
          The crosshair goes along with it and then some: it is painted by the root whenever it holds
          hover state, with no reference to the hover flag at all. A member with no{" "}
          <C>Chart.Hover</C> child therefore cannot ask a question and still cannot stop answering one
          — it gets a crosshair and, if a card is mounted, a card. The flag gates the pointer layer
          only.
        </p>
        <p>
          Two failures are worth knowing by name. A category the receiver has never been given is
          dropped silently, so the card it was already showing stays up naming a month nobody is
          pointing at any more; and a receiver with no x scale at all returns before it even looks at
          the value, which is what makes the radar and the heatmap in the climate example above
          listeners in name only.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Nothing about the join is translated, and there is nothing to translate: the message that
          travels is the caller&apos;s own category value, and every word on the two charts is one the
          caller wrote — the categories, the series names on the chips and the card&apos;s rows, the
          titles, and whatever formatter the caller handed the axis. No component in this tree asks a
          translation function for anything, and no such call exists anywhere under the chart
          directory.
        </p>
        <p>
          The exception is the kit&apos;s own English, and a synced pair gets more of it than a single
          chart does. The empty state is the fixed string <C>{KIT_EMPTY_WORDS}</C>, painted over a
          plot whose rows ran out with no key and no prop to replace it, so a member the caller left
          without rows reads English to everybody. And when the categories are dates the kit writes
          the card&apos;s header itself, out of two arrays of English names that live in the engine —
          the weekdays spelled out, the months abbreviated — so <C>{KIT_ENGLISH_WEEKDAY}</C> and{" "}
          <C>{KIT_ENGLISH_MONTH}</C> are what a German product is shown unless the caller passes{" "}
          <C>headerFormat</C>. Two charts make that worse than one,
          because the header a member is told to show is built the same way from a value it did not
          pick — and the two members are free to hold different formatters, which is how one synced
          moment ends up named two different ways.
        </p>
        <p>
          Nothing is written for RTL. There is no <C>dir</C>, no logical property and no mirroring
          anywhere in this tree: the band scale lays the categories out left to right, the crosshair
          stands where that scale put the name, and the card is offset to the right of its anchor
          because that is where the arithmetic adds fourteen pixels. What does turn around is whatever
          is HTML rather than SVG — the chips and the card are flex and text, so they reverse under an
          ancestor <C>dir=&quot;rtl&quot;</C> on their own, which is the browser and not the chart.
        </p>
      </A11yTopic>

      <A11yCode code={SYNCED_GROUP_EXCERPTS[0].code} filename={SYNCED_GROUP_EXCERPTS[0].from} />
      <A11yCode
        code={SYNCED_RECEIVE_EXCERPTS[0].code}
        filename={SYNCED_RECEIVE_EXCERPTS[0].from}
      />
      <A11yCode
        code={SYNCED_POINTER_EXCERPTS[0].code}
        filename={SYNCED_POINTER_EXCERPTS[0].from}
      />
    </A11ySection>

    <section className="flex flex-col gap-4">
      <PropsTable title="Chart.Group" props={SYNCED_GROUP_TABLE} />
      <PropsTable title="Chart.Svg / Chart.Canvas" props={SYNCED_ROOT_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Both painters join the same way, because the join is state rather than pixels: the pointer
        layer the kit mounts sits on a canvas as plainly as it sits on a rectangle, and a card a
        member is told to show is painted in HTML over either. The one prop worth distrusting is{" "}
        <C>loading</C>: it covers a member with a loader and leaves it registered to the group, so a
        chart nobody can see goes on answering the pointer&apos;s question and puts its card over its
        own cover.
      </p>
      <PropsTable title="The series children" props={SYNCED_SERIES_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        Only the category field is part of the conversation. Two members agree when they spell a
        category the same way, which is why the stage keeps a lever for a second chart that counts
        its months instead of naming them: nothing crashes, nothing warns, and the second chart simply
        never follows, because the word it was handed is a word it has never heard.
      </p>
      <PropsTable title="The feature children" props={SYNCED_FEATURE_TABLE} />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        The four children decide what a member can say, what it can show, and what it can be told.{" "}
        <C>Chart.Hover</C> is the loudest of them, because it is the only one a member can live
        without and still take part: without it there is no pointer layer and no question asked, yet
        the crosshair and the card ignore the flag completely and answer a broadcast just the same.
      </p>
    </section>
  </div>
);

export default SyncedChartPage;
