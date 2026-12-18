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
import { BadgeIconPlayground } from "./BadgeIconPlayground";
import Notifications from "./examples/Notifications";
import notificationsCode from "./examples/Notifications.tsx?raw";
import Positions from "./examples/Positions";
import positionsCode from "./examples/Positions.tsx?raw";
import DotZeroOverflow from "./examples/DotZeroOverflow";
import dotZeroOverflowCode from "./examples/DotZeroOverflow.tsx?raw";
import CustomBadge from "./examples/CustomBadge";
import customBadgeCode from "./examples/CustomBadge.tsx?raw";
import Tones from "./examples/Tones";
import tonesCode from "./examples/Tones.tsx?raw";

/** The button is a native `<button>`; nothing in either file answers a key. */
export const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Moves to the button, which is the only focusable node the component owns. Focusing it is also what surfaces a tooltip, when one is set.",
  },
  {
    keys: ["Enter"],
    action:
      "Activates the button. Only while it is enabled: loading sets the disabled attribute too, and a disabled button answers no key.",
  },
  {
    keys: ["Space"],
    action:
      "Activates the button, on the same condition. Neither file declares a key handler, so there is no Escape to close anything and no arrow key to move anything.",
  },
];

/** The rows of `BadgeIconProps`, member for member. */
export const BADGE_ICON_PROPS: PropDoc[] = [
  {
    name: "badgeContent",
    type: "React.ReactNode",
    description:
      "Anything at all, pinned at the chosen corner instead of a badge. It wins outright when it is a truthy node: the count and the dot are not read, and the overlay holds the node exactly as passed, so its own semantics survive. A falsy value is not content — it does not count as a badge, and the dot and the number still get their turn.",
  },
  {
    name: "badgeCount",
    type: "number",
    description:
      "The number the badge shows. Only a value whose type is number can produce a badge at all, which is the difference between this and the badge&rsquo;s own count prop: the badge compares a count by coercing it, while this wrapper asks for the type first, so digits typed as text leave the button alone. It has no default, and zero produces no badge either.",
  },
  {
    name: "badgeDot",
    type: "boolean",
    default: "false",
    description:
      "A bare indicator dot for &ldquo;there is something&rdquo; without a number. A dot is decoration to a screen reader unless the badge is told otherwise through badgeProps, and the dot beats the count for that decision.",
  },
  {
    name: "badgePosition",
    type: '"top-start" | "top-end" | "bottom-start" | "bottom-end"',
    default: '"top-end"',
    description:
      "Which corner the overlay sits in. The four values are the whole map and the lookup has no fallback, so a fifth value would keep the overlay absolutely positioned with no offsets at all rather than snapping to the default corner.",
  },
  {
    name: "badgeProps",
    type: "Omit<BadgeProps, \"count\" | \"dot\">",
    description:
      "Everything the badge understands except the two things this wrapper owns: tone, style, size, the overflow cap, the ring, the pulse, and the two naming props. It is spread onto the badge after the count and the dot, so a label or a decorative decision made here is what the badge sees. The digits and the overflow sign are the only text the badge authors, so an English-only count is a count that reads differently in every locale.",
  },
  {
    name: "wrapperClassName",
    type: "string",
    description:
      "Extra classes on the outer span, which is what carries the positioning context the overlay measures itself against. Classes here never reach the button or the badge.",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "false",
    description:
      "Stretches both the wrapper and the button to the available width, so an icon button in a toolbar row can fill a column without the caller styling two elements.",
  },
];

/** The rows of `IconButtonProps`, the surface this control is built from. */
export const BUTTON_PROPS: PropDoc[] = [
  {
    name: "icon",
    type: "string | React.ReactElement",
    description:
      "A registry name, or a node of your own. The name resolves through the icon renderer the app is configured with, and an empty or missing value renders nothing inside the button rather than a placeholder: the box stays the same size and the glyph is simply absent.",
  },
  {
    name: "variant",
    type: "ButtonVariant",
    default: '"icon"',
    description:
      "One of the eight button variants. Glass paints its own chrome, which is why the active state is skipped there.",
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The button&rsquo;s colour token. An unlisted token falls back to the blue step rather than reporting the mistake, so a typo is a quiet visual change.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "The shared control size, which decides the box, the glyph size and the spinner size together.",
  },
  {
    name: "rounded",
    type: '"md" | "lg" | "xl" | "full"',
    default: '"full"',
    description:
      "How round the button is. These four names mean what they say here, unlike a badge&rsquo;s corner tokens, and an unlisted value falls back to the round shape.",
  },
  { name: "customSizeClass", type: "string", description: "Replaces the size token&rsquo;s box classes wholesale, for a size the ladder does not have." },
  { name: "iconClassName", type: "string", description: "Classes added to the glyph only, not to the button." },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Swaps the glyph for a spinner and sets the native disabled attribute, which takes the control out of the tab order and stops it answering keys. It is deliberately not dimmed, because dimming would fade the spinner along with the button.",
  },
  {
    name: "active",
    type: "boolean",
    default: "false",
    description:
      "A persistent lighter on state that replaces the variant&rsquo;s colour classes, with accentColor doubling as its colour. Ignored on glass.",
  },
  { name: "spinnerVariant", type: '"solid" | "segments"', default: '"segments"', description: "Which spinner draws while loading." },
  { name: "spinnerColor", type: "SpinnerColor", description: "Overrides the spinner colour, which otherwise follows the button colour." },
  {
    name: "srLabel",
    type: "string",
    description:
      "The spoken name when no aria-label is given. It is also written into an sr-only span inside the button, so with a name supplied the text is present twice and the attribute is what wins the name; with neither prop the fallback name is the English words Icon button, in every locale.",
  },
  {
    name: "accent",
    type: "boolean",
    default: "true",
    description:
      "The focus ring treatment. This wrapper writes it as on before spreading the caller&rsquo;s props, so unlike a bare icon button it defaults to on and a caller has to say otherwise to turn it off.",
  },
  { name: "accentColor", type: "TrueColor", description: "Tints the accent ring, and the active fill while active; it falls back to the button colour." },
  {
    name: "iconColor",
    type: "string",
    description:
      "A raw CSS colour for the glyph alone. Omitted, the glyph paints with the button&rsquo;s text colour, which is what keeps the two in step in dark mode.",
  },
  {
    name: "tooltip",
    type: "string",
    description:
      "A styled tip on hover, replacing the native title. Focus surfaces it too, because the control is already focusable; passing it removes the native title so the two do not stack.",
  },
  { name: "tooltipPosition", type: "TooltipPosition", description: "Where the tip floats, top by default." },
  { name: "tooltipDelay", type: "number", description: "Milliseconds the pointer rests before the tip appears; the tooltip default is a second." },
  { name: "tooltipDisabled", type: "boolean", description: "Hides a visible tip and blocks new ones, for when a surface you own occupies that space." },
  { name: "glass", type: "boolean", default: "false", description: "Glass styling: fill, vibrancy and an optional specular overlay. The glass variant implies it." },
  { name: "vibrancy", type: "GlassVibrancy", default: '"medium"', description: "How much the glass backdrop blurs." },
  { name: "glassOpacity", type: "GlassOpacity", default: '"clear"', description: "How transparent the glass fill is." },
  { name: "specularMode", type: "SpecularMode", default: '"none"', description: "The sheen across a glass surface, and an aria-hidden overlay that cannot receive a pointer." },
];

/** Sample values the code blocks print, exported so the test can read them. */
export const SAMPLE_UNNAMED_CODE = `<BadgeIcon icon="Notification" />`;
export const SAMPLE_COUNT_CODE = `<BadgeIcon\n  icon="Chat"\n  srLabel="Messages"\n  badgeCount={140}\n  badgeProps={{ tone: "rose", maxCount: 20, label: "Over 20 messages" }}\n/>`;

export const BadgeIconPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Badge Icon"
      description="An icon button with a badge indicator pinned to one of its four corners. Pass a count, a dot, or any custom badge node — the count, overflow cap and tone come from the Badge vocabulary via badgeProps, and the button itself is a full IconButton, so every of its props (variant, size, loading, onClick) works as usual."
    />
    <BadgeIconPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Notifications"
        description="The usual suspects in a toolbar: count badges in different tones, a dot for a bare 'there is something' signal, and a plain button with nothing to show."
        code={notificationsCode}
        filename="Notifications.tsx"
      >
        <Notifications />
      </ExampleCard>
      <ExampleCard
        title="Positions"
        description="badgePosition pins the badge to a corner — top-start, top-end (default), bottom-start or bottom-end."
        code={positionsCode}
        filename="Positions.tsx"
      >
        <Positions />
      </ExampleCard>
      <ExampleCard
        title="Dot, zero and overflow"
        description="A dot for a non-numeric signal, count 0 hiding the badge entirely, and a count above maxCount collapsing to the {maxCount}+ form."
        code={dotZeroOverflowCode}
        filename="DotZeroOverflow.tsx"
      >
        <DotZeroOverflow />
      </ExampleCard>
      <ExampleCard
        title="Custom badge"
        description="badgeContent replaces count and dot with any node — a glyph, a short label, a full mini-panel."
        code={customBadgeCode}
        filename="CustomBadge.tsx"
      >
        <CustomBadge />
      </ExampleCard>
      <ExampleCard
        title="Tones"
        description="The badge takes the full 21-tone palette through badgeProps — a representative spread here."
        code={tonesCode}
        filename="Tones.tsx"
      >
        <Tones />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="API">
        <p>
          <C>BadgeIconProps</C> extends <C>IconButtonProps</C>, which extends the
          button attributes minus <C>children</C> and <C>color</C>. So the six
          badge props below are the whole of what the wrapper adds; everything else
          the component accepts belongs to the button, and{" "}
          <C>onClick</C> with them.
        </p>
        <PropsTable props={BADGE_ICON_PROPS} title="BadgeIcon" />
        <p>
          The wrapper itself renders two nodes and nothing else: a span that is{" "}
          <C>relative inline-flex</C>, holding the button and, when there is
          something to show, a second absolutely positioned span for the badge. That
          second span is <C>pointer-events-none</C>, so the badge can never steal a
          click from the control it is reporting on.
        </p>
        <p>
          What decides whether a badge appears at all is a three-branch test, and the
          middle branch is a type test: content that is truthy, or a dot, or{" "}
          <C>typeof badgeCount === &quot;number&quot; &amp;&amp; badgeCount !== 0</C>.
          A count of <C>0</C> and a count of <C>&quot;5&quot;</C> both produce no
          badge at all, which is not what the digits suggest.
        </p>
        <A11yCode filename="BadgeIconNoBadge.tsx" code={`<BadgeIcon icon="Notification" badgeCount={0} />\n<BadgeIcon icon="Notification" badgeCount={"5" as unknown as number} />`} />
      </A11yTopic>

      <A11yTopic title="The button underneath">
        <p>
          The control is a real <C>&lt;button&gt;</C> with <C>type=&quot;button&quot;</C>{" "}
          written explicitly, so it will not submit a form it happens to sit in — the
          native default is <C>submit</C>, and the component overrides it. The ref the
          caller passes goes to that button, not to the wrapper, which is the node a
          menu or a tour would anchor to.
        </p>
        <PropsTable props={BUTTON_PROPS} title="The IconButton surface this page drives" />
      </A11yTopic>

      <A11yTopic title="Screen reader">
        <p>
          The button is always named, and what names it depends on which props you
          left out. <C>aria-label</C> wins if you pass one; otherwise{" "}
          <C>srLabel</C> becomes the <C>aria-label</C>; and with neither, an{" "}
          <C>sr-only</C> span inside the button is the name, reading{" "}
          <C>Icon button</C>.
        </p>
        <p>
          The same text is written twice when you do supply a name — once as the
          attribute and once in that span — and a screen reader takes the attribute
          and ignores the subtree, so the duplication is invisible rather than a
          double announcement. It is still worth knowing, because the two writers use
          different tests: the attribute is set with a nullish coalescing, so
          <C>aria-label=&quot;&quot;</C> is accepted as a name and written as empty,
          while the span behind it is chosen with <C>||</C> and treats the same empty
          string as absent — so it quietly says the fallback instead, and the control
          carries a blank name.
        </p>
        <A11yCode filename="BadgeIconUnnamed.tsx" code={SAMPLE_UNNAMED_CODE} />
        <p>
          The badge is a second element in the same accessible subtree. A dot is
          decoration, and the component decides that before it looks for a label, so
          a dot with a label still announces nothing until <C>badgeProps</C> also says
          it is not decoration. A number badge is not hidden: its digits are the only
          copy of the count, so hiding it silently loses information — which is also
          why a long count earns a <C>label</C> of its own.
        </p>
        <A11yCode filename="BadgeIconCount.tsx" code={SAMPLE_COUNT_CODE} />
        <p>
          Nothing here is a live region. A count that changes from 3 to 4 changes the
          picture, and no assistive technology is told about it; a control whose count
          is genuinely live needs a region of your own around it.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Neither file declares a key handler. What works is what a native button
          does, and it stops working the moment the button is disabled — which{" "}
          <C>loading</C> does on your behalf.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
        <p>
          The tooltip is the one pointer affordance a keyboard user is not cut out of:
          it appears on focus as well as on hover, because the trigger is already
          focusable. There is no key that dismisses it — focus leaving the button does
          — and the badge overlay cannot be reached at all, being{" "}
          <C>pointer-events-none</C> and not focusable.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          This component translates nothing, and it authors one word of English that a
          reader can hear: the fallback name <C>Icon button</C>, which appears in no
          catalogue in any locale. It is only reached when you pass neither{" "}
          <C>srLabel</C> nor <C>aria-label</C>, so the fix is to pass one — a name in
          your own catalogue — rather than to expect the kit to translate it.
        </p>
        <p>
          The second author is the badge behind <C>badgeProps</C>, and its contribution
          is a single character: the sign it appends when a count exceeds the overflow
          cap. It is typographically universal and it is in no catalogue either, so the
          collapsed form reads the same in every locale while the digits around it may
          not.
        </p>
        <p>
          Everything else is yours. The tooltip text, the tip&rsquo;s own strings, the
          label you give a badge and the number formatting of the count all come from
          the caller, and the kit does not touch any of them — including the digits,
          which are rendered as the number wrote them.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default BadgeIconPage;
