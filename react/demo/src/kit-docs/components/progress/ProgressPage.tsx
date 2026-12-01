import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
  type KeyboardBinding,
  type PropDoc,
} from "../../shared/A11ySections";
import { ProgressPlayground } from "./ProgressPlayground";
import EveryMotion from "./examples/EveryMotion";
import everyMotionCode from "./examples/EveryMotion.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import Indeterminate from "./examples/Indeterminate";
import indeterminateCode from "./examples/Indeterminate.tsx?raw";
import CustomRange from "./examples/CustomRange";
import customRangeCode from "./examples/CustomRange.tsx?raw";

/**
 * The component's own members, one row each, in the order the interface declares
 * them, plus the attribute spread the interface inherits. `progressSnippet.test.ts`
 * fails if this list and `ProgressProps` ever hold different names.
 *
 * Defaults are the values the destructure at `<C>Progress.tsx:117-138</C>` actually
 * applies. Five declared props have no initializer at all — `color`, `tone`,
 * `motion`, `label`, `formatValue` — and two more, `className` and its three
 * siblings, have none either; those rows carry no `default` rather than the value
 * a chain happens to fall back to.
 */
export const PROGRESS_PROPS: PropDoc[] = [
  {
    name: "value",
    type: "number",
    default: "0",
    description: (
      <>
        Fills a proportion of the <C>min</C>–<C>max</C> span. Clamped inline at{" "}
        <C>Progress.tsx:150</C> and turned into a percent at <C>:151-152</C>,
        where a span of zero or less is not a division but a flat <C>0</C> — so{" "}
        <C>{"min={80} max={20}"}</C> leaves the bar empty while{" "}
        <C>aria-valuenow</C> still publishes the clamped raw value. A{" "}
        <C>NaN</C> passes both comparisons and survives to{" "}
        <C>:198</C>, which publishes it as the announced position.
      </>
    ),
  },
  {
    name: "min",
    type: "number",
    default: "0",
    description: (
      <>
        Lower bound, published as <C>aria-valuemin</C> verbatim at <C>:199</C>{" "}
        — no swap, no comparison with <C>max</C>. A reversed pair is announced
        as a range the ARIA specification does not permit.
      </>
    ),
  },
  {
    name: "max",
    type: "number",
    default: "100",
    description: (
      <>
        Upper bound, published as <C>aria-valuemax</C> at <C>:200</C>. It is also
        the divisor partner at <C>:152</C>, so the two bounds decide the fill and
        the announcement independently: only <C>value</C> is clamped.
      </>
    ),
  },
  {
    name: "indeterminate",
    type: "boolean",
    default: "false",
    description: (
      <>
        Destructured to <C>false</C> at <C>:121</C> although the docstring above it
        carries no <C>@default</C>. On, the fill takes{" "}
        <C>progress-indeterminate absolute inset-y-0</C> and{" "}
        <em>no width style at all</em> (<C>:210-216</C>), while <C>aria-valuenow</C>{" "}
        and <C>aria-valuetext</C> are omitted (<C>:198</C>, <C>:201</C>) — that
        absence is what tells a reader the extent is unknown. <C>value</C> is
        ignored, and <C>aria-valuemin</C>/<C>aria-valuemax</C> are still published,
        so the announcement is a range with no position in it.
      </>
    ),
  },
  {
    name: "size",
    type: "ProgressSize (ControlSize)",
    default: `"md"`,
    description: (
      <>
        The shared control scale: <C>HEIGHTS</C> at <C>:88-94</C> maps{" "}
        <C>xs</C>…<C>xl</C> to <C>h-1</C> through <C>h-4</C> for the track, and the
        fill is <C>h-full</C>. The <C>HEIGHTS[size] ?? HEIGHTS.md</C> at{" "}
        <C>:145</C> reads like a fallback but is unreachable for a typed caller —
        the record already covers every member.
      </>
    ),
  },
  {
    name: "color",
    type: "TrueColor",
    description: (
      <>
        No initializer: <C>:143</C> resolves <C>color ?? tone ?? &quot;blue&quot;</C>.
        The palette comes from <C>getLoaderProgressColors</C>{" "}
        (<C>common/theme/Theme.ts:3560-3563</C>), which itself falls back to the
        blue loader entry for a name the theme does not carry — a second fallback
        no typed caller can reach. Set this one and <C>tone</C> below never applies.
      </>
    ),
  },
  {
    name: "tone",
    type: "TrueColor",
    description: (
      <>
        Documented as an alias for <C>color</C>, matching the input family. Read
        second at <C>:143</C>, so it applies only when <C>color</C> is absent —
        the reverse of what an alias usually implies about precedence, and the
        reason a component that passes both can never be tinted by the second.
      </>
    ),
  },
  {
    name: "corner",
    type: "ProgressCorner",
    default: `"full"`,
    description: (
      <>
        <C>CORNERS</C> at <C>:96-100</C> is <C>rounded-full</C>, <C>rounded-sm</C>,{" "}
        <C>rounded-none</C> — <C>&quot;rounded&quot;</C> is the small token, not a
        middle radius. Applied to track and fill alike (<C>:191</C>, <C>:208</C>);
        the <C>?? CORNERS.full</C> at <C>:146</C> is unreachable for a typed
        caller, like the height lookup above.
      </>
    ),
  },
  {
    name: "motion",
    type: "ProgressMotion",
    description: (
      <>
        Six members (<C>:11-18</C>). The prop has no <C>@default</C> because it has
        no initializer: <C>:154-155</C> resolves{" "}
        <C>motion ?? (showShimmer ? &quot;shimmer&quot; : &quot;none&quot;)</C>, and{" "}
        <C>showShimmer</C> destructures to <C>true</C> at <C>:136</C> — so a bar
        that names no motion still shimmers, through the deprecated prop.{" "}
        <C>indeterminate</C> suppresses the shimmer overlay and the pulse
        (<C>:156-165</C>) but not the stripes (<C>:161-162</C>), which is why{" "}
        <C>stripes-shimmer</C> while indeterminate draws one overlay, not two.
      </>
    ),
  },
  {
    name: "motionSpeed",
    type: "ProgressMotionSpeed",
    default: `"normal"`,
    description: (
      <>
        Writes <C>--progress-duration</C> on the track at <C>:170-173</C>. Two
        tables feed it: <C>SPEEDS</C> at <C>:102-106</C> is 2.4 / 1.8 / 1.2
        seconds, and <C>INDETERMINATE_SPEEDS</C> at <C>:109-113</C> is 2.6 / 1.9 /
        1.3 — the sweep runs a table of its own. The stylesheet consumes the
        property with a <C>1.8s</C> default (<C>styles.css:654-660</C>), which is
        exactly <C>normal</C>.
      </>
    ),
  },
  {
    name: "motionDirection",
    type: "ProgressMotionDirection",
    default: `"forward"`,
    description: (
      <>
        Only <C>&quot;reverse&quot;</C> is distinguished, at <C>:174-175</C>: the
        value written is <C>animation-direction</C>&rsquo;s <C>normal</C> or{" "}
        <C>reverse</C>, so the string <C>&quot;forward&quot;</C> never reaches a
        stylesheet. Reverse plays the indeterminate sweep backwards too, since the
        same property drives it.
      </>
    ),
  },
  {
    name: "label",
    type: "React.ReactNode",
    description: (
      <>
        Caption above the bar, and the bar&rsquo;s accessible name. The gate is{" "}
        <C>label !== undefined</C> (<C>:183</C>, <C>:252</C>), so an empty string
        is not the same as leaving it out: an empty <C>&lt;span&gt;</C> is
        rendered, <C>aria-labelledby</C> points at it, and the bar ends up with an
        explicitly empty name while the caller believes they supplied one. Any{" "}
        <C>ReactNode</C> works, which is how a caption carries its own markup.
      </>
    ),
  },
  {
    name: "showValue",
    type: "boolean",
    default: "false",
    description: (
      <>
        Adds the readout beside the caption. While indeterminate it prints the one
        character <C>…</C> (<C>:274</C>) — a glyph{" "}
        <C>aria-valuetext</C> does not carry, because that attribute is omitted in
        the same mode (<C>:201</C>). The eye sees a moving bar and a dot-dot-dot;
        the reader hears a bar with no value at all.
      </>
    ),
  },
  {
    name: "formatValue",
    type: "(value: number, percent: number) => string",
    description: (
      <>
        Called with the <em>clamped</em> value and the percent at{" "}
        <C>:178-180</C>; the default is <C>{"`${Math.round(percent)}%`"}</C>. Its
        return feeds the visible readout <em>and</em> <C>aria-valuetext</C> (
        <C>:201</C>), so a wordy formatter is wordy to a screen reader as well. Not
        called while indeterminate.
      </>
    ),
  },
  {
    name: "className",
    type: "string",
    description: (
      <>
        Which element it lands on depends on props you did not set. With no caption
        and no readout the component returns the bare track and{" "}
        <C>className</C> goes there (<C>:193</C>); with either, it goes to the
        wrapper (<C>:242</C>) and the track keeps only the kit&rsquo;s own classes. A
        width or height written here therefore affects the row sometimes and the
        rail other times.
      </>
    ),
  },
  {
    name: "barClassName",
    type: "string",
    description: (
      <>
        Appended last inside the fill at <C>:214</C>, after the palette&rsquo;s bar
        classes and the sweep-or-transition class, so it can restyle the radius or
        the colour — but not the width, which is set inline at <C>:216</C> and
        outranks any class.
      </>
    ),
  },
  {
    name: "labelClassName",
    type: "string",
    description: (
      <>
        <C>text-xs font-medium</C> are the kit&rsquo;s; the neutral pair{" "}
        <C>text-neutral-700 dark:text-neutral-200</C> is added only when{" "}
        <C>hasTextColor</C> reports no colour in what you passed (<C>:255-260</C>).
        That guard is what lets a caption survive on a saturated panel.
      </>
    ),
  },
  {
    name: "valueClassName",
    type: "string",
    description: (
      <>
        The readout&rsquo;s counterpart, same guard at <C>:267-272</C>:{" "}
        <C>text-xs tabular-nums</C> always, the neutral pair only while your
        classes carry no text colour.
      </>
    ),
  },
  {
    name: "showShimmer",
    type: "boolean",
    default: "true",
    description: (
      <>
        Marked <C>@deprecated</C> at <C>:82-85</C> in favour of <C>motion</C> — and
        still the reason an untouched bar animates, because its <C>= true</C> at{" "}
        <C>:136</C> is what <C>:154-155</C> consults when <C>motion</C> is unset.
        Pass <C>{"showShimmer={false}"}</C> and a bar with no <C>motion</C> is
        still.
      </>
    ),
  },
  {
    name: "…rest",
    type: "React.HTMLAttributes<HTMLDivElement>, less color",
    description: (
      <>
        The interface extends <C>Omit&lt;React.HTMLAttributes&lt;HTMLDivElement&gt;,
        &quot;color&quot;&gt;</C> (<C>:31-32</C>), so <C>id</C>, <C>style</C>,{" "}
        <C>data-*</C>, <C>aria-*</C> and the event handlers ride along — onto the
        track when there is no header (<C>:203</C>) and onto the wrapper when there
        is (<C>:242</C>), with <C>ref</C> following the same split{" "}
        (<C>:187</C>, <C>:242</C>). The spread comes <em>last</em>, after{" "}
        <C>role</C>, the aria attributes and <C>style</C>, so a caller&rsquo;s{" "}
        <C>style</C> replaces <C>--progress-duration</C> and stops the motion, and
        a caller&rsquo;s <C>role</C> outranks <C>progressbar</C>. An{" "}
        <C>aria-label</C> passed next to a <C>label</C> prop lands on a plain{" "}
        <C>&lt;div&gt;</C> and names nothing.
      </>
    ),
  },
];

/**
 * Nothing here is interactive, and the table says so. `Progress.tsx` registers no
 * key handler of any kind and never sets `tabIndex` — greps for `onKeyDown`,
 * `onKeyUp`, `onKeyPress`, `tabIndex` and `.focus(` return nothing — so the only
 * honest rows are the native ones about a non-focusable `div`.
 */
export const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Moves straight past the bar. The track is a <C>div</C> and the component
        never sets <C>tabIndex</C>, so a progress bar is not in the tab order
        unless a caller puts it there through the attribute spread (
        <C>Progress.tsx:203</C>).
      </>
    ),
  },
  {
    keys: ["Any"],
    action: (
      <>
        Nothing to lose. <C>Progress.tsx</C> compares no key and registers no
        listener, so a key pressed while a bar is on screen belongs to the page
        around it. The component reports state; it is not a control, and it does
        not pretend to be one by making itself focusable.
      </>
    ),
  },
];

const LABELLED_SNIPPET = `// Named, and the announced value is the one worth hearing
<Progress
  value={640}
  min={0}
  max={1024}
  label="Disk image"
  showValue
  formatValue={(v, p) => \`\${v} MB of 1024 MB (\${Math.round(p)}%)\`}
/>

// Extent unknown: no position, so nothing can be announced wrongly
<Progress indeterminate label="Restoring image" />`;

const UNNAMED_SNIPPET = `// No label: the bar is announced as just "progress bar"
<Progress value={45} />

// An empty label is worse than none — an empty span is rendered and
// aria-labelledby is aimed at it, so the bar has an explicit non-name
<Progress value={45} label="" />`;

export const ProgressPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Progress"
      description="A determinate or indeterminate progress bar. Size and tone come from the shared scales; the motion overlays are classes, so a reduced-motion preference can switch the kit's own three off."
    />
    <ProgressPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Every motion"
        description="All six overlays — none, shimmer, pulse, shimmer-pulse, stripes and stripes-shimmer — at the same value."
        code={everyMotionCode}
        filename="EveryMotion.tsx"
      >
        <EveryMotion />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="The shared control scale — the track runs from a hairline to a chunky bar."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Indeterminate"
        description="Extent unknown, so the bar sweeps and no percentage is shown — and no aria-valuenow is published."
        code={indeterminateCode}
        filename="Indeterminate.tsx"
      >
        <Indeterminate />
      </ExampleCard>
      <ExampleCard
        title="Custom range"
        description="An arbitrary min–max with its own units, formatted for the label and for aria-valuetext."
        code={customRangeCode}
        filename="CustomRange.tsx"
      >
        <CustomRange />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          One element carries the whole announcement. The track is written with{" "}
          <C>role=&quot;progressbar&quot;</C> and both bounds at{" "}
          <C>Progress.tsx:196-200</C>; <C>aria-valuenow</C> joins them only while
          determinate, and it publishes the <em>raw clamped value</em>, not the
          percent — with <C>{"min={0} max={1024}"}</C> a reader is told 640 of
          1024, which is why <C>aria-valuetext</C> exists at <C>:201</C>: it is
          the same string as the readout beside the caption, and it replaces the
          number entirely. Turning on <C>indeterminate</C> removes both, which is
          the documented way to say the extent is unknown (<C>:39-43</C>) —
          though <C>aria-valuemin</C> and <C>aria-valuemax</C> stay, leaving a
          range with no position in it.
        </p>
        <p>
          The name comes from <C>label</C> and nowhere else: a <C>useId()</C>{" "}
          id is put on the caption at <C>:254</C> and referenced by{" "}
          <C>aria-labelledby</C> at <C>:202</C>. There is no <C>aria-label</C> in
          the file. Leave <C>label</C> out and the bar is announced as{" "}
          <em>progress bar</em> with nothing after it, which is the case the
          component&rsquo;s own docstring warns about (<C>:58-61</C>).{" "}
          <C>{"label=\"\""}</C> is a different failure: the gate is{" "}
          <C>label !== undefined</C>, so an empty span is rendered and pointed at.
          Both motion overlays are <C>aria-hidden=&quot;true&quot;</C> (
          <C>:220</C>, <C>:226</C>), so the shimmer and the stripes are pixels a
          reader never hears about — and the <C>…</C> the readout paints while
          indeterminate (<C>:274</C>) is not announced either, because the
          attribute that would carry it is the one just removed.
        </p>
        <p>
          The trap worth knowing is that the props do not always land where they
          look like they do. With a caption or a readout the component wraps the
          track in a <C>div</C> and moves <C>className</C>, the attribute spread
          and the <C>ref</C> onto that wrapper (<C>:242</C>), so an{" "}
          <C>aria-label</C> added alongside a <C>label</C> prop ends up on a
          plain <C>div</C> that is not a region and names nothing. The readout
          under the plate shows the row by row result of all of this, read off the
          mounted node.
        </p>
        <A11yCode code={LABELLED_SNIPPET} />
        <A11yCode code={UNNAMED_SNIPPET} />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          A progress bar reports state; it takes no input. There is nothing to
          press and nothing to focus, and the component does not add a{" "}
          <C>tabIndex</C> to suggest otherwise.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          <C>Progress</C> imports nothing from the i18n layer: no{" "}
          <C>useTranslation</C>, no message formatter, no catalogue — it imports{" "}
          <C>classNames</C>, <C>useId</C> and two theme helpers and that is the
          list. It authors exactly two strings itself, at <C>:180</C> and{" "}
          <C>:274</C>: the percent readout <C>{"`${Math.round(percent)}%`"}</C>{" "}
          and the single character <C>…</C>. Both are symbols rather than words,
          and both are safe in any locale — with one caveat for writers who set{" "}
          <C>formatValue</C> aside: the percent sign is glued to the digits with
          no space, and the number is rounded rather than formatted, so no locale
          ever gets a thousands separator or a comma decimal from this component.
          Anything that needs the local shape, the local word for{" "}
          <em>Loading</em>, or a unit, comes from <C>formatValue</C> — which is
          the only door, and it is a function the caller owns.
        </p>
        <p>
          Everything else is caller copy. <C>label</C> is a <C>ReactNode</C>, so
          it can be a translated element rather than a string; the caption and the
          readout are the only two places the component paints words it did not
          author. The built-in catalogues do contain a <C>progress</C> string and
          a <C>{"{pct}% complete"}</C> pattern, but both belong to Gantt (
          <C>kit.gantt.progress</C>, <C>kit.gantt.barAria</C>) and this component
          never reads them — so there is no key to translate that changes what a
          bar says.
        </p>
        <p>
          In a RTL document the three animations do not agree with each other. The
          indeterminate sweep is written with <C>inset-inline-start</C> (
          <C>styles.css:640-652</C>) and so runs the other way, as it should; the
          shimmer is a <C>transform: translateX(-120% → 120%)</C> (
          <C>styles.css:618-625</C>) and the stripes scroll by{" "}
          <C>background-position</C> (<C>styles.css:629-636</C>), both physical, so
          they keep travelling left-to-right regardless of direction. The caption
           row is a flex row that mirrors with the document — <C>justify-between</C>{" "}
           under a caption, <C>justify-end</C> when only the readout is there (
           <C>:249</C>) — and <C>tabular-nums</C> on the readout keeps the digits
           aligned either way.
        </p>
        <p>
          The reduced-motion story is honest but incomplete, and it is worth
          knowing which half works. The stylesheet zeroes <C>animation</C> for{" "}
          <C>.progress-shimmer</C>, <C>.progress-stripes</C> and{" "}
          <C>.progress-indeterminate</C> under <C>prefers-reduced-motion</C> (
          <C>styles.css:805-809</C>) — the reason the component sets{" "}
          <C>--progress-duration</C> rather than an inline <C>animation</C>{" "}
          (<C>:167-169</C>). The pulse is Tailwind&rsquo;s <C>animate-pulse</C> (
          <C>:213</C>), which that block does not name:{" "}
          <C>motion=&quot;pulse&quot;</C> and <C>motion=&quot;shimmer-pulse&quot;</C>{" "}
          keep beating for a user who asked for no motion, and only{" "}
          <C>motion=&quot;none&quot;</C> is a promise kept.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      {/* `PropsTable` brings its own heading, which names the interface. */}
      <PropsTable title="ProgressProps" props={PROGRESS_PROPS} />
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        The component is a <C>forwardRef</C> whose <C>ref</C> follows{" "}
        <C>className</C> — the track without a caption, the wrapper with one. The
        exported vocabulary is <C>PROGRESS_MOTIONS</C>, <C>PROGRESS_MOTION_SPEEDS</C>
        , <C>PROGRESS_MOTION_DIRECTIONS</C> and <C>PROGRESS_CORNERS</C> (
        <C>Progress.tsx:11-29</C>), which is what the examples map over;{" "}
        <C>HEIGHTS</C>, <C>CORNERS</C> and the two speed tables are private, so a
        caller can read a motion but cannot read the duration it produces.
      </p>
    </section>
  </div>
);

export default ProgressPage;
