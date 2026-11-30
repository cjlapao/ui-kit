import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardSupportTable,
  PropsTable,
  type KeyboardBinding,
  type PropDoc,
} from "../../shared/A11ySections";
import { BadgePlayground } from "./BadgePlayground";
import Counts from "./examples/Counts";
import countsCode from "./examples/Counts.tsx?raw";
import Dots from "./examples/Dots";
import dotsCode from "./examples/Dots.tsx?raw";
import EveryVariant from "./examples/EveryVariant";
import everyVariantCode from "./examples/EveryVariant.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import Overflow from "./examples/Overflow";
import overflowCode from "./examples/Overflow.tsx?raw";
import OnIconButtons from "./examples/OnIconButtons";
import onIconButtonsCode from "./examples/OnIconButtons.tsx?raw";
import RingOverlap from "./examples/RingOverlap";
import ringOverlapCode from "./examples/RingOverlap.tsx?raw";
import {
  SAMPLE_COUNT,
  SAMPLE_OVERFLOW_COUNT,
  SAMPLE_OVERFLOW_MAX,
  SAMPLE_ZERO_TEXT,
} from "./badgeFixture";

/**
 * Every member of `BadgeProps`, in the order the interface declares them, with
 * the default the component destructures. Four of them have none — `count`,
 * `label`, `decorative` and `children` — and those four are the interesting ones,
 * because unset is a behaviour rather than a value: it is what leaves the badge an
 * empty pill rather than a number, what decides whether the digits are the
 * badge&apos;s name, and what makes the dot hide itself while a count stays
 * announced.
 */
export const BADGE_PROPS: PropDoc[] = [
  {
    name: "count",
    type: "number | string",
    description:
      "What the badge shows. A value that reads as a finite number and is greater than maxCount collapses to that maximum plus the overflow sign — the read is a coercion, so a numeric string collapses as readily as a number — while anything that does not read as a number is rendered exactly as it was passed. The zero check is a strict comparison against the number instead, so the string zero renders while the number unmounts the badge. Nothing is passed by default, which leaves an empty pill.",
  },
  {
    name: "dot",
    type: "boolean",
    default: "false",
    description:
      "The element itself becomes the dot, sized by the dot token rather than by the box tokens. The dot branch renders nothing inside the element, so a count and custom children are both ignored while it is on.",
  },
  {
    name: "maxCount",
    type: "number",
    default: "99",
    description:
      "The number a count collapses at. The comparison is greater-than, so a count equal to it is shown whole. It is also the number printed before the overflow sign, and the coercion means the only counts that survive it are the ones that do not read as a number.",
  },
  {
    name: "showZero",
    type: "boolean",
    default: "false",
    description:
      "Render a numeric zero instead of nothing. Without it the component returns no element at all, which is right for a notification and wrong for a tally.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: `"neutral"`,
    description:
      "One of the 21 theme colours. Each variant takes its paint from a different token table, so solid is the badge's own saturated fill, while soft and outline are the shared pill tokens.",
  },
  {
    name: "variant",
    type: "BadgeVariant",
    default: `"solid"`,
    description:
      "solid, soft or outline. outline carries no background at all: coloured text and a rim, which the ring then paints its own border colour over.",
  },
  {
    name: "size",
    type: "BadgeSize",
    default: `"sm"`,
    description:
      "The shared xs to xl ladder, driving the box, the text size, the padding and the dot's diameter together. sm is the footprint the component had before it took a size prop. A size outside the five falls back to sm.",
  },
  {
    name: "ring",
    type: "boolean",
    default: "true",
    description:
      "A border in the page's background colour, for where the badge overlaps an icon or an avatar. It is added alongside the rim the variant asked for, so an outline badge ends up carrying two border-colour classes at once.",
  },
  {
    name: "pulse",
    type: "boolean",
    default: "false",
    description:
      "An absolutely positioned copy of the badge's own fill that pings behind it. Hidden from assistive technology, and a reduced-motion preference stops it moving.",
  },
  {
    name: "label",
    type: "string",
    description:
      "What assistive technology announces instead of the digits. Setting it on a badge that is being announced adds role img and aria-label and hides the badge's own text, so the number is not read twice. It is read only after the decorative rule is settled, so a dot — decorative by default — ignores it until decorative is false. An aria-label passed through the ordinary attributes never does this at all.",
  },
  {
    name: "decorative",
    type: "boolean",
    description:
      "Hide the badge from assistive technology. Unset, it follows dot, which hides a dot and announces a count; false on a dot announces an element with no text to announce, and is the only way a dot can be given a name, because label is checked after this.",
  },
  {
    name: "children",
    type: "ReactNode",
    description:
      "Content in place of count. It wins whenever it is present, including when it is a zero or an empty fragment, and it is dropped entirely by the dot branch.",
  },
];

/**
 * The only keys worth listing. The component renders a span, declares no
 * `tabIndex`, and has no key or click handler anywhere in its file — so nothing is
 * in the tab order and nothing answers a key. A caller can still spread a
 * `tabIndex` or an `onKeyDown` onto the span, and then it is the browser's own
 * behaviour, not the component's.
 */
export const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Moves straight past the badge. It is a span and never sets tabIndex, so it is not in the tab order unless the caller puts one on it through the attribute spread.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Nothing at all. A badge is not a control: the component attaches no click or key handler, so a key pressed on it — or on the control it is anchored to — is the caller's business.",
  },
];

/** The props whose copy reaches a reader's ears. All of them caller-supplied. */
export const TRANSLATED_PROPS = ["count", "label", "children"] as const;

export const BadgePage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Badge"
      description="Counts and status indicators. Three variants, the full tone set, five sizes, a ring that keeps it legible where it overlaps something, and a pulse for attention."
    />
    <BadgePlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Counts"
        description="Plain counts with maxCount overflow and an opt-in zero state."
        code={countsCode}
        filename="Counts.tsx"
      >
        <Counts />
      </ExampleCard>
      <ExampleCard
        title="Dots"
        description="State without a number — the dot is decorative unless given a label."
        code={dotsCode}
        filename="Dots.tsx"
      >
        <Dots />
      </ExampleCard>
      <ExampleCard
        title="Every variant"
        description="Solid, soft and outline at one tone and size."
        code={everyVariantCode}
        filename="EveryVariant.tsx"
      >
        <EveryVariant />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="All 21 true colours, solid at sm."
        code={everyToneCode}
        filename="EveryTone.tsx"
      >
        <EveryTone />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="The shared xs–xl scale, count and dot at each step."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Overflow"
        description="maxCount collapses to “99+”, and a non-numeric value passes straight through."
        code={overflowCode}
        filename="Overflow.tsx"
      >
        <Overflow />
      </ExampleCard>
      <ExampleCard
        title="On icon buttons"
        description="The notification pattern: a corner count, and a status dot, anchored to the control."
        code={onIconButtonsCode}
        filename="OnIconButtons.tsx"
      >
        <OnIconButtons />
      </ExampleCard>
      <ExampleCard
        title="Ring overlap"
        description="The ring is painted in the page background colour, so the badge stays legible where it overlaps something."
        code={ringOverlapCode}
        filename="RingOverlap.tsx"
      >
        <RingOverlap />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="API">
        <p>
          <C>BadgeProps</C> extends the span attributes minus <C>children</C> and{" "}
          <C>color</C>, which the component takes back as its own. Everything the
          interface spreads — <C>className</C>, <C>style</C>, an{" "}
          <C>aria-label</C>, a <C>data-</C> attribute — lands on the one element the
          badge renders, which is why <C>label</C> exists as its own prop: the
          component has to know that a name was chosen, because it hides the digits
          when it hears one.
        </p>
        <PropsTable props={BADGE_PROPS} title="Badge" />
        <p>
          One expression decides most of what a reader hears: the badge is
          decorative when <C>decorative</C> is on, or when it is unset and{" "}
          <C>dot</C> is on. That is why a count is announced and a bare dot is not,{" "}
          and why forcing <C>decorative=&quot;false&quot;</C> on a dot produces an
          element with no text to announce.
        </p>
        <A11yCode
          filename="BadgeOverflow.tsx"
          code={`<Badge\n  count={${SAMPLE_OVERFLOW_COUNT}}\n  maxCount={${SAMPLE_OVERFLOW_MAX}}\n  tone="rose"\n  label="Over ${SAMPLE_OVERFLOW_MAX} unread"\n/>`}
        />
        <p>
          The count is not always a number. <C>count=&quot;new&quot;</C> is rendered
          verbatim, because it does not read as a number, while <C>&quot;150&quot;</C>{" "}
          collapses exactly like the number 150 does: the overflow rule coerces. The
          two comparisons are not the same comparison — collapsing a count coerces,
          hiding one is a strict test against the number <C>0</C>, which is why the
          string <C>&quot;0&quot;</C> shows a zero and the number <C>0</C> removes the
          element.
        </p>
        <A11yCode
          filename="BadgeZero.tsx"
          code={`<Badge count={"${SAMPLE_ZERO_TEXT}"} />\n<Badge count={0} showZero />\n<Badge count={${SAMPLE_COUNT}} tone="emerald" />`}
        />
      </A11yTopic>

      <A11yTopic title="Screen reader">
        <p>
          A count badge is not hidden. When it is not decorative the component writes
          no <C>aria-hidden</C> attribute at all rather than writing{" "}
          <C>false</C>, and the digits inside it are the only copy of how many — the
          component deliberately keeps no second copy of the text in the tree.
        </p>
        <p>
          A label replaces the digits. With one, the element gets{" "}
          <C>role=&quot;img&quot;</C> and <C>aria-label</C>, and the span holding the
          count is hidden so a reader hears the sentence once instead of the sentence
          and the number. Without one there is no role and no name, and the digits are
          the name.
        </p>
        <p>
          An <C>aria-label</C> passed as an ordinary attribute does not do that. On a
          dot the element is hidden by the decorative rule before your label is read,{" "}
          so <C>&lt;Badge dot aria-label=&quot;Online&quot; /&gt;</C> announces
          nothing at all — the dots in the example above are decorated with a name no
          reader will hear. <C>label</C> does not rescue it either, for the same
          reason: the component decides whether the badge is decorative before it looks
          at the label, and a dot is. Naming a dot takes both,{" "}
          <C>decorative=&quot;false&quot;</C> and <C>label</C>, and then the element
          loses <C>aria-hidden</C> and gains <C>role=&quot;img&quot;</C> with the name
          you wrote.
        </p>
        <p>
          A count of the number <C>0</C> leaves nothing behind. The component returns
          no element, so the badge disappears from the accessibility tree as silently
          as it disappears from the page. There is no live region anywhere in the
          component either, so a badge going from 3 to 4 is not announced: if the
          change matters, say so somewhere that is.
        </p>
        <p>
          The halo is decoration, <C>aria-hidden</C> and never focused, and the span
          around the digits exists so the line box can be trimmed for optical
          centring — it carries semantics only when a label has made it redundant.
          Nothing in the badge takes focus, traps it or restores it.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard">
        <p>
          The component has no key handling and is not focusable. Its file declares no{" "}
          <C>onKeyDown</C>, no <C>onKeyUp</C>, no click handler and no{" "}
          <C>tabIndex</C>, so the badge is skipped by <Kbd>Tab</Kbd> and answers
          nothing. A badge you want reachable is the caller&apos;s job: a{" "}
          <C>tabIndex</C> and an <C>onKeyDown</C> both arrive through the attribute
          spread and land on the span, and from there it is the browser&apos;s own
          behaviour, not the kit&apos;s.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          <C>Badge</C> imports nothing from the i18n layer: no{" "}
          <C>useTranslation</C>, no message formatter, no catalogue. Every word a
          reader hears is copy the caller passed — <C>label</C>, <C>children</C>, or a{" "}
          <C>count</C> that is a string — and the component renders them exactly as
          given. It also does no number formatting: a count is printed as it was
          handed, so grouping separators and local digits are the caller&apos;s.
        </p>
        <p>
          There is one thing the component authors itself, and it is a single
          character: the overflow sign in <C>&quot;99+&quot;</C>. It is written into
          the render and appears in no built-in catalogue in any locale, so a page
          whose every other word is translated still gets a trailing plus in the
          Latin position. A locale that puts the mark elsewhere — or uses a different
          word for &quot;over&quot; — has to say so itself, which it can do by passing
          the collapsed value as a string, provided that string does not read as a
          plain number — the overflow rule coerces whatever it is handed.
        </p>
        <A11yCode
          filename="BadgeTranslated.tsx"
          code={`<Badge\n  count={${SAMPLE_OVERFLOW_COUNT}}\n  label={t("kit.badge.unread", { count: ${SAMPLE_OVERFLOW_COUNT} })}\n/>\n\n{/* The locale decides how overflow reads, because the kit does not. */}\n<Badge count={t("kit.badge.over", { max: ${SAMPLE_OVERFLOW_MAX} })} />`}
        />
        <p>
          The props carrying reader-facing text are {TRANSLATED_PROPS.join(", ")} — and
          note what is not among them. <C>tone</C>, <C>variant</C> and <C>size</C> are
          class-name lookups, not sentences: an unrecognised tone or size falls back to
          a token rather than printing a message, so nothing in here can surface an
          untranslated error to a reader.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default BadgePage;
