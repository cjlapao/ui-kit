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
import { API_ERROR_KIND_CONFIG, type ApiErrorKind } from "@cjlapao/ui-kit";
import { ApiErrorStatePlayground } from "./ApiErrorStatePlayground";
import Kinds from "./examples/Kinds";
import kindsCode from "./examples/Kinds.tsx?raw";
import Overrides from "./examples/Overrides";
import overridesCode from "./examples/Overrides.tsx?raw";
import Retry from "./examples/Retry";
import retryCode from "./examples/Retry.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import { SCENARIO_BODY, SCENARIO_TITLE } from "./apiErrorStateFixture";

/**
 * Every member `ApiErrorStateProps` declares: the five the wrapper owns, then the
 * thirty it inherits from `EmptyStateProps` minus the three it takes away
 * (`onAction`, and the two deprecated escape hatches). A default is printed only
 * where a render destructures one — the four inherited props with no default are
 * the ones that change what the component resolves for itself.
 */
export const API_ERROR_STATE_PROPS: PropDoc[] = [
  {
    name: "kind",
    type: "ApiErrorKind",
    default: `"unknown"`,
    description:
      "What went wrong. Resolves the tone, the glyph, the title and the subtitle from one table, and anything outside the six falls back to the unknown row rather than throwing. It does not decide whether a retry is offered — that depends only on the action having a name.",
  },
  {
    name: "onRetry",
    type: "() => void",
    description:
      "The handler the action calls. Its presence is what gives the button a name, so omitting it removes the button entirely; a kind whose config calls itself un-retryable still gets one when this is passed.",
  },
  {
    name: "retrying",
    type: "boolean",
    default: "false",
    description:
      "The request is in flight. The action swaps its leading glyph for a spinner, refuses a second press and is written with the native disabled attribute, which takes it out of the tab order, while the card reports itself busy.",
  },
  {
    name: "buttonText",
    type: "string",
    default: `"Try Again"`,
    description:
      "The label the action carries when the caller gives no actionLabel. It is the component&rsquo;s own English, not a catalogue entry, and it is only read when a handler is present — a buttonText on its own draws nothing.",
  },
  {
    name: "isError",
    type: "boolean",
    default: "true",
    description:
      "Render nothing at all, so a call site can pass isError={!!error} instead of writing the ternary around the component. The check runs before anything is resolved.",
  },
  {
    name: "title",
    type: "React.ReactNode",
    description:
      "Overrides the kind&rsquo;s heading, and is the only thing that names the card: with one, the heading gets an id and the container points at it. An empty string counts as absent and drops the heading and the name together.",
  },
  {
    name: "subtitle",
    type: "React.ReactNode",
    description:
      "Overrides the kind&rsquo;s body copy. An empty string renders no node rather than an empty paragraph.",
  },
  {
    name: "variant",
    type: "EmptyStateVariant",
    default: `"outlined"`,
    description:
      "The container the card inherits from Empty State: the nine surfaces plus plain, which renders a bare section with no card at all, suppresses the dashed rule, and never reports the busy state either — that attribute belongs to the container plain declines to use.",
  },
  {
    name: "tone",
    type: "EmptyStateTone",
    description:
      "Overrides the kind&rsquo;s colour. No default of its own: when unset the kind&rsquo;s tone is passed down, which is why this prop always reaches the card and why color never wins on this component.",
  },
  {
    name: "color",
    type: "TrueColor",
    description:
      "The alias Panel and the other surfaces accept. Inherited, and inert here: the wrapper always hands the card a tone, its own or the kind&rsquo;s, and the card reads tone before color.",
  },
  {
    name: "corner",
    type: "SurfaceCorner",
    default: `"rounded-md"`,
    description:
      "The shared container corner scale, resolved through the theme accessor rather than emitted as the class it is named after.",
  },
  {
    name: "padding",
    type: "SurfacePadding",
    default: `"lg"`,
    description:
      "The card&rsquo;s inner padding on the shared scale, none through xl. The plain variant takes no card, and so no padding of its own.",
  },
  {
    name: "size",
    type: "EmptyStateSize",
    default: `"md"`,
    description:
      "One step on the shared control scale: each of the five gives the glyph its own box and padding, and moves the heading, the body, both gaps and the action&rsquo;s own size with it. The code keeps a fallback to md for a value the token table has no row for, which the type keeps unreachable.",
  },
  {
    name: "textSize",
    type: "ControlSize",
    description:
      "Deprecated in favour of size, and read only when size is unset.",
  },
  {
    name: "dashed",
    type: "boolean",
    default: "true",
    description:
      "The dashed rule that marks a slot waiting to be filled, drawn as an outline so it sits on top of whatever the variant paints without fighting the card&rsquo;s border. Ignored by plain.",
  },
  {
    name: "icon",
    type: "string | React.ReactElement",
    description:
      "Overrides the glyph. A registry name, or a node you bring. A name the registry does not know is not a missing picture: the box stays, its first letter is painted as a placeholder, and the console says which name failed.",
  },
  {
    name: "showIcon",
    type: "boolean",
    default: "true",
    description:
      "Whether the glyph area exists at all. With it off there is no box, so the card is heading, body and action.",
  },
  {
    name: "iconSize",
    type: "string",
    description:
      "A class overriding the box the size would have chosen. With nothing to compare against, a value like a bare number is a class Tailwind does not know and the glyph loses its dimensions.",
  },
  {
    name: "iconColor",
    type: "TrueColor",
    description:
      "The glyph&rsquo;s colour, otherwise the tone the card resolved.",
  },
  {
    name: "iconBackground",
    type: "boolean",
    default: "true",
    description:
      "The tinted disc behind the glyph, in both modes.",
  },
  {
    name: "actionLabel",
    type: "string",
    description:
      "The name the action wears. Supplying it is enough to draw the button, handler or not, so a label with nothing behind it is a real control a keyboard can reach and that answers no press.",
  },
  {
    name: "actionVariant",
    type: "ButtonVariant",
    description:
      "The action&rsquo;s button variant; soft when unset.",
  },
  {
    name: "actionColor",
    type: "ButtonColor",
    description:
      "The action&rsquo;s colour; the resolved tone when unset, which is why a rose failure card carries a rose action.",
  },
  {
    name: "actionSize",
    type: "ButtonSize",
    description:
      "The action&rsquo;s size; the one the card&rsquo;s size chose.",
  },
  {
    name: "actionLeadingIcon",
    type: "string | React.ReactElement",
    default: `"Restart"`,
    description:
      "The glyph in front of the action&rsquo;s label. Destructured here rather than inherited, which is why the retry carries a restart arrow while a plain Empty State action carries none. A name the registry does not know writes its first letter into the button — visible, and hidden from a reader.",
  },
  {
    name: "actionLoading",
    type: "boolean",
    description:
      "The same state retrying reaches the button as, for a caller driving the action area itself. Not dimmed: a loading control at half opacity fades its own spinner.",
  },
  {
    name: "actionDisabled",
    type: "boolean",
    description:
      "Disables the action. The native attribute removes it from the tab order, and it does nothing a reader is told about.",
  },
  {
    name: "actions",
    type: "React.ReactNode",
    description:
      "Your own action area, in place of the generated button. Because it replaces rather than adds, the retry handler and the button props are still passed and simply never reach the screen.",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "false",
    description: "The card fills the width its parent offers.",
  },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description:
      "The card fills the height too, which is what makes a failure state sit in the middle of a pane rather than shrink to its copy.",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    description:
      "Fill transparency, read only by the two see-through variants.",
  },
  {
    name: "transparency",
    type: "SurfaceTransparency",
    description:
      "The shared transparency step, read only by the see-through variants.",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    description: "Backdrop vibrancy, read only by the see-through variants.",
  },
  {
    name: "specularMode",
    type: "SpecularMode",
    description:
      "The specular highlight over a glass fill, a decoration layer hidden from assistive technology and from the pointer.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Forces at least the first nested-panel depth step, so a tinted card stays visible on a background of its own colour.",
  },
];

/**
 * What each kind resolves to, read off `API_ERROR_KIND_CONFIG` rather than
 * retyped: the table a reader needs when deciding what to pass, and the table that
 * makes it visible which members of the config the component never looks at.
 */
export const KIND_ROWS: PropDoc[] = (
  Object.keys(API_ERROR_KIND_CONFIG) as ApiErrorKind[]
).map((kind) => {
  const config = API_ERROR_KIND_CONFIG[kind];
  return {
    name: kind,
    type: `${config.tone} · ${config.icon}`,
    description: `${config.title} — ${config.subtitle}`,
  };
});

export const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the retry, and only the retry. Nothing else in the card is focusable, and the component moves focus nowhere.",
  },
  {
    keys: ["Enter"],
    action:
      "Presses the retry, through the browser's own button behaviour — neither file has a key handler of its own.",
  },
  {
    keys: ["Space"],
    action:
      "The same press. While retrying or actionDisabled the button carries the native disabled attribute, so it is out of the tab order and answers nothing.",
  },
];

export const ApiErrorStatePage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="API Error State"
      description="The failure twin of Empty State: the same surfaces, sizes and tones, with the copy and the glyph chosen from what actually went wrong. A `kind` resolves the tone, the icon, the wording and whether retrying is even worth offering — and anything you state explicitly still wins."
    />
    <ApiErrorStatePlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Kinds"
        description="`kind` is what went wrong, and it picks the tone, the glyph and the copy from one table — the same reasoning as `Alert`'s `intent`. It also decides whether a retry is offered: a refusal does not clear by pressing a button, so `forbidden` and `notFound` get none."
        code={kindsCode}
        filename="Kinds.tsx"
      >
        <Kinds />
      </ExampleCard>
      <ExampleCard
        title="Overrides"
        description="Everything the kind decides is a default. `tone`, `icon`, `title` and `subtitle` are ordinary props — they used to be hardcoded and hidden behind the wrapper, so a permission error had to be painted rose and drawn as a disconnected cloud."
        code={overridesCode}
        filename="Overrides.tsx"
      >
        <Overrides />
      </ExampleCard>
      <ExampleCard
        title="Retrying"
        description="`retrying` puts the action in its loading state and blocks it, so a slow request cannot be fired twice by an impatient second press."
        code={retryCode}
        filename="Retry.tsx"
      >
        <Retry />
      </ExampleCard>
      <ExampleCard
        title="Variants"
        description="It renders `EmptyState`, so it inherits every container surface plus `plain` — for an error dropped inside a card the app already owns, which used to need `disableBorder` and `transparentBackground` set together."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="API">
        <p>
          <C>ApiErrorStateProps</C> is <C>EmptyStateProps</C> minus{" "}
          <C>onAction</C>, <C>disableBorder</C> and <C>transparentBackground</C>,
          plus the five members the wrapper owns. What it does with its own five is
          small and worth stating exactly: it resolves the tone, the glyph and the
          two strings from <C>API_ERROR_KIND_CONFIG</C> for whatever the caller left
          unset, and everything else is handed to the card untouched.
        </p>
        <PropsTable props={API_ERROR_STATE_PROPS} title="ApiErrorState" />
        <p>
          The sentence that matters most on this page is about{" "}
          <C>kind</C>. Every row of the config carries a{" "}
          <C>retryable</C> flag, and the comment above it says a refusal does not
          clear by pressing a button. The component never reads that flag: the
          button appears when <C>actionLabel</C> is set, or when{" "}
          <C>onRetry</C> is, and for no other reason. The Kinds example above shows{" "}
          <C>forbidden</C> and <C>notFound</C> without a retry because it passes{" "}
          <C>onRetry={undefined}</C> for those two rows by hand — and the Overrides
          example beside it shows a <C>forbidden</C> card with a{" "}
          <C>Request access</C> button, because it passes a handler. The flag is
          documentation the type system carries and the render ignores.
        </p>
        <p>
          The same asymmetry runs through the four escape hatches.{" "}
          <C>title</C>, <C>subtitle</C>, <C>icon</C> and <C>tone</C> do win over the
          kind, but <C>color</C> does not win over anything: the wrapper always
          hands the card a tone, so the card never gets as far as its own{" "}
          <C>color</C> fallback. An unset value is a behaviour here rather than a
          blank, and it is the reason <C>tone</C> has no default to document while{" "}
          <C>kind</C> has one.
        </p>
        <A11yCode
          filename="ApiErrorStateTone.tsx"
          code={`<ApiErrorState\n  kind="server"\n  tone="amber"\n  title="${SCENARIO_TITLE}"\n  subtitle="${SCENARIO_BODY}"\n  onRetry={() => undefined}\n  retrying={false}\n/>`}
        />
      </A11yTopic>

      <A11yTopic title="Screen reader">
        <p>
          A failure that appears on screen is silent. The card is a{" "}
          <C>section</C> with no <C>role</C> and no <C>aria-live</C>: neither this
          component nor the card beneath it writes either attribute, so a request
          that fails while a reader is already on the page announces nothing at all.
          The container is not a live region and not an alert, and the component
          gives you no prop to make it one — but it does not stop you: every
          unrecognised prop is spread onto the root, so{" "}
          <C>role=&quot;alert&quot;</C> passed from the call site arrives, and that
          is currently the only way to have this component announce itself.
        </p>
        <p>
          The name comes from the heading, and only from the heading. With a title
          the paragraph gets an id and the container points at it with{" "}
          <C>aria-labelledby</C>; with no title — including a title of an empty
          string — there is no heading and no name, and a reader hears the card as an
          unnamed region containing text. Because the spread comes last,{" "}
          <C>aria-labelledby</C> from the caller replaces the generated one rather
          than merging with it.
        </p>
        <p>
          The card carries <C>aria-busy</C> at all times, written on every render by
          the container underneath, so a failure screen that is not loading still
          reports <C>aria-busy=&quot;false&quot;</C>. The action carries it only while
          retrying, where it says true; at the same moment the button gains the
          native <C>disabled</C> attribute, which removes it from the tab order
          without saying why to anyone who cannot see it.
        </p>
        <p>
          That report is a service the card provides rather than one this component
          guarantees: it comes from the container the variant selects, so{" "}
          <C>variant=&quot;plain&quot;</C>, which renders its own bare{" "}
          <C>section</C> instead, writes no <C>aria-busy</C> at all — the same
          failure, retrying, reports itself busy on a card and says nothing inside a
          card the app already owns. The readout under the plate shows which of the
          two the current settings produce.
        </p>
        <p>
          The glyph is decoration either way it is drawn. A registry name renders an
          icon marked <C>aria-hidden</C> and unfocusable; a name the registry does
          not know keeps the box, paints its first letter as a placeholder and warns
          in the console, and that placeholder is hidden too — so an unregistered
          name is a visual bug only, never a spurious announcement. The tinted disc
          behind it is a plain box with no semantics.
        </p>
        <p>
          Nothing here manages focus, in either direction. The card does not take
          focus when it appears, the retry does not return it when the request
          finishes, and the loading state can pull the control out from under a
          reader who was standing on it. If the difference between failed and
          retrying needs to be heard, say it outside this component.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          There is one control, and its keyboard behaviour is the browser&apos;s. The
          retry is a <C>button</C> element with a native type, and a scan of both this
          component and the card beneath it finds no key handler, no{" "}
          <C>tabIndex</C> and no call to focus. That is the whole keyboard story:{" "}
          <Kbd>Tab</Kbd> reaches the action if there is one,{" "}
          <Kbd>Enter</Kbd> and <Kbd>Space</Kbd> press it, and the rest of the card is
          reading matter.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
        <p>
          Two settings change the count of things a tab stop can land on.{" "}
          <C>actionLabel</C> without a handler still renders a real button, so a
          keyboard user can reach a control that answers nothing; and{" "}
          <C>retrying</C> or <C>actionDisabled</C> removes the only tab stop in the
          card while it is set, which means focus that was on the action is left
          pointing at nothing when the element is disabled under it.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Nothing on this component comes from a catalogue, and the strings are not
          few. Every <C>kind</C> brings two sentences authored in the theme — the
          heading and the body — and the action brings <C>Try Again</C> as the
          component&apos;s own default. Twelve sentences, and eleven of them are not
          keys in any of the five catalogues. The twelfth is somebody else&apos;s:
          the server kind&apos;s heading is already catalogued twice, under two other
          components&apos; keys, and in English only. So a German reader sees English
          copy chosen by a lookup table either way, and a French reader sees the same.
          The component has no translation hook, no provider read and no key naming;
          it is the one part of this page that is purely a call-site problem.
        </p>
        <p>
          The closest evidence that this is an oversight rather than a decision is that
          the idea already has a key. <C>retry</C> is in the catalogue, translated into
          all five locales, and in English it reads <C>Try again</C> — the same two
          words this component&apos;s default carries, with a small letter and no
          lookup performed. The shipped Retrying example passes that catalogued
          spelling itself rather than trusting the default. So the fix is the props
          rather than the component — pass your own translated <C>title</C>,{" "}
          <C>subtitle</C> and <C>buttonText</C>, which is what the Kinds and Overrides
          examples above do, and the kind table stops being the source of the words.
        </p>
        <p>
          One consequence of that design is worth planning for: the defaults are
          English sentences of a length no translator can predict, and they are long
          enough to fill a card. A layout tested against the English copy will not be
          tested against anything else, because for now the English copy is all there
          is.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default ApiErrorStatePage;
