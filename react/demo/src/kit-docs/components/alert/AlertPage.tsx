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
import { AlertPlayground } from "./AlertPlayground";
import Intents from "./examples/Intents";
import intentsCode from "./examples/Intents.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import IconAlignment from "./examples/IconAlignment";
import iconAlignmentCode from "./examples/IconAlignment.tsx?raw";
import BodyOnly from "./examples/BodyOnly";
import bodyOnlyCode from "./examples/BodyOnly.tsx?raw";
import WithActions from "./examples/WithActions";
import withActionsCode from "./examples/WithActions.tsx?raw";
import { SCENARIO_TITLE } from "./alertFixture";

/**
 * Every member of `AlertProps`, in the order the interface declares them, with
 * the default the component destructures. Four of them have none — `color`,
 * `live`, `iconSize` and `open` — and those four are the interesting ones,
 * because "unset" is a behaviour rather than a value: it is what makes the intent
 * choose the tone, what makes the intent choose the politeness, what makes the
 * size choose the glyph's box, and what lets a dismissible callout hide itself.
 */
export const ALERT_PROPS: PropDoc[] = [
  {
    name: "intent",
    type: "AlertIntent",
    default: `"neutral"`,
    description:
      "What the callout means. Resolves the tone, the default glyph and the live-region politeness in one step. An intent outside the five falls back to neutral rather than throwing.",
  },
  {
    name: "tone",
    type: "TrueColor",
    description:
      "Deprecated. Superseded by color, or by intent for a semantic callout. Still read — color wins over it, and it wins over the intent's tone — but new code should not pass it.",
  },
  {
    name: "color",
    type: "TrueColor",
    description:
      "Overrides only the tone the intent would have chosen. The icon and the politeness stay with the intent, so a red informational callout is still announced politely.",
  },
  {
    name: "variant",
    type: "AlertVariant",
    default: `"subtle"`,
    description:
      "The surface. subtle, solid, tonal and outline are opaque; glass and liquid-glass are the pair Panel and Pill offer, and they are the only variants that read the three glass props.",
  },
  {
    name: "size",
    type: "AlertSize",
    default: `"md"`,
    description:
      "One of the five shared control sizes. Picks the padding, the gap, the title and body sizes, the glyph's default size, the dismiss button's box and the actions' top offset.",
  },
  {
    name: "corner",
    type: "SurfaceCorner",
    default: `"rounded-md"`,
    description:
      "Radius on the shared container scale. The default is the container default, not the control default; auto resolves to the same value through the theme accessor.",
  },
  {
    name: "title",
    type: "ReactNode",
    description:
      "The heading. Present, it gets an id and the callout points at it with aria-labelledby; absent or empty, both the heading and the labelling go away.",
  },
  {
    name: "description",
    type: "ReactNode",
    description:
      "The body copy. children is used instead when this is omitted — the component once accepted children through HTMLAttributes and rendered none of it, so an alert written as text produced an empty callout.",
  },
  {
    name: "icon",
    type: "string | ReactElement | false",
    description:
      "A registry icon name, a node, or false for none. Unset, the intent's glyph is used. A name the registry does not know keeps the icon box and fills it with the name's initial.",
  },
  {
    name: "iconSize",
    type: "ControlSize",
    description:
      "The glyph's size on the shared control scale. Unset, it is a step derived from size, which also fixes the height of the icon's box when the glyph is top-aligned; setting it relaxes that box to a floor.",
  },
  {
    name: "iconAlign",
    type: "AlertIconAlign",
    default: `"top"`,
    description:
      "Where the glyph sits against the content: top centres it on the title's line box, center against the whole block, bottom against its last line.",
  },
  {
    name: "actions",
    type: "ReactNode",
    description:
      "Anything, in a row under the copy. The component only places it — nothing here is focus-trapped or ordered against the dismiss button.",
  },
  {
    name: "dismissible",
    type: "boolean",
    default: "false",
    description:
      "Renders the dismiss button. It is the only control the component itself creates, and therefore the only thing inside the callout a reader can tab to.",
  },
  {
    name: "onDismiss",
    type: "() => void",
    description:
      "Called when the button is pressed. Optional: with open unset the callout hides itself, so wiring this up is only for the caller's own bookkeeping.",
  },
  {
    name: "open",
    type: "boolean",
    description:
      "Controls visibility from outside. Unset, the component keeps its own hidden flag and dismisses itself; set, it is a controlled callout and the button calls onDismiss without hiding anything.",
  },
  {
    name: "dismissLabel",
    type: "string",
    default: `"Dismiss alert"`,
    description:
      "The accessible name of the dismiss button — the only sentence the component authors for the reader, and the one a translated page has to pass in itself.",
  },
  {
    name: "live",
    type: '"assertive" | "polite" | "off"',
    description:
      "Overrides the politeness the intent chose. assertive renders role alert, polite renders role status, off renders neither role nor aria-live: a callout that announces nothing.",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    default: `"frosted"`,
    description:
      "Fill transparency for the two glass variants. A named preset or a number; ignored by the four opaque variants.",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    default: `"medium"`,
    description:
      "Backdrop vibrancy for the two glass variants. A named preset or a number; ignored by the four opaque variants.",
  },
  {
    name: "specularMode",
    type: "SpecularMode",
    default: `"none"`,
    description:
      "The highlight over a glass fill, as a layer the reader cannot interact with: it is pointer-transparent and hidden from assistive technology.",
  },
  {
    name: "children",
    type: "ReactNode",
    description:
      "Used as the body when description is omitted. It is not appended to description — the one or the other is rendered.",
  },
];

export const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Reaches the dismiss button, and nothing else. The component adds no focusable
        element of its own beyond that button, so with <C>dismissible</C> off the
        callout is a region you can only read, and any buttons in <C>actions</C> are
        the caller&apos;s.
      </>
    ),
  },
  {
    keys: ["Enter"],
    action: (
      <>
        Activates the dismiss button. There is no key handler anywhere in the
        component — this works because the control is a native{" "}
        <C>button type="button"</C> with a click handler, and the browser activates
        those on Enter.
      </>
    ),
  },
  {
    keys: ["Space"],
    action: (
      <>
        Activates the dismiss button, for the same reason. The button carries{" "}
        <C>focus-visible</C> ring classes, so it is the one element in here with a
        visible focus state.
      </>
    ),
  },
];

export const TRANSLATED_PROPS = [
  "title",
  "description",
  "children",
  "actions",
  "dismissLabel",
] as const;

export const AlertPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Alert"
      description="Semantic callouts for things that need attention. The intent decides tone, icon and screen-reader politeness; the variant decides surface; the icon can sit at the top, the middle or the bottom; actions put the fix next to the problem."
    />
    <AlertPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Intents"
        description="info, success, warning, danger and neutral — each with its own tone and default icon."
        code={intentsCode}
        filename="Intents.tsx"
      >
        <Intents />
      </ExampleCard>
      <ExampleCard
        title="Variants"
        description="subtle, solid, outline, glass and liquid-glass, from a quiet note to a floating overlay."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Icon alignment"
        description="The glyph sits at the top of the copy, dead-centre, or on the baseline — it only reads on a long body."
        code={iconAlignmentCode}
        filename="IconAlignment.tsx"
      >
        <IconAlignment />
      </ExampleCard>
      <ExampleCard
        title="Body only"
        description="No title — the content comes through children."
        code={bodyOnlyCode}
        filename="BodyOnly.tsx"
      >
        <BodyOnly />
      </ExampleCard>
      <ExampleCard
        title="With actions"
        description="A dismissible alert that also offers the next step. Dismiss it, then bring it back."
        code={withActionsCode}
        filename="WithActions.tsx"
      >
        <WithActions />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="API">
        <p>
          <C>AlertProps</C> extends the div attributes minus <C>title</C> and{" "}
          <C>color</C>, which the component takes over as its own props. Everything
          else below is declared by the interface; the three that change how the
          callout is announced are <C>intent</C>, <C>live</C> and <C>title</C>.
        </p>
        <PropsTable props={ALERT_PROPS} title="Alert" />
        <p>
          The intent is not a colour. <C>ALERT_INTENT_CONFIG</C> resolves each of the
          five to a tone, a registry glyph and a politeness, and the component reads
          all three from that one record: info is blue with a polite announcement,
          success is emerald and polite, neutral is neutral and polite, and warning
          and danger are amber and red and <em>assertive</em>.{" "}
          <C>color</C> replaces only the tone, so an informational callout painted red
          is still announced politely — which is usually the wrong thing, and is why{" "}
          <C>live</C> exists.
        </p>
        <A11yCode
          filename="AlertTone.tsx"
          code={`<Alert\n  intent="danger"\n  live="polite"\n  color="red"\n  title="${SCENARIO_TITLE}"\n  description="Nothing is being served from the new build."\n/>`}
        />
      </A11yTopic>

      <A11yTopic title="Screen reader">
        <p>
          The region is announced by the politeness, and the politeness comes from the
          intent unless <C>live</C> overrides it. What a reader hears is therefore
          decided by <C>ALERT_INTENT_CONFIG</C>: <C>assertive</C> renders{" "}
          <C>role="alert"</C>, which interrupts whatever is being read, and{" "}
          <C>polite</C> renders <C>role="status"</C>. The default{" "}
          <C>intent="neutral"</C> is polite, so a callout that is merely on the page
          at load does not interrupt. <C>live="off"</C> renders neither a role nor an{" "}
          <C>aria-live</C> attribute — a callout that is invisible to a screen reader
          while remaining visible on screen.
        </p>
        <p>
          The name of the region comes from the title, and only from the title: with
          one, the heading gets an id and the container points at it with{" "}
          <C>aria-labelledby</C>; without one, the container has no name and the
          reader reads the content instead. A title of an empty string counts as
          absent, and so does an empty body — neither renders a node at all.
        </p>
        <p>
          The glyph is decoration. It is rendered by the icon registry as{" "}
          <C>aria-hidden="true"</C> and <C>focusable="false"</C>, and the specular
          highlight over a glass fill is a plain layer with{" "}
          <C>aria-hidden="true"</C> and <C>pointer-events: none</C>, so neither is
          announced or hit.
        </p>
        <p>
          Dismissing is unannounced. The callout is unmounted, which removes the live
          region along with its content, so nothing is spoken when it goes; if the
          reader needs to know the state changed, say so outside the callout. The
          button&apos;s own name is <C>dismissLabel</C>, whose default is{" "}
          <C>&quot;Dismiss alert&quot;</C>.
        </p>
        <p>
          Nothing here manages focus. Opening a callout does not move the caret, no
          region traps it, and dismissing does not put it back anywhere — so when the
          callout being dismissed contained the reader&apos;s focus, focus goes where
          the browser decides. That is also true of <C>actions</C>: the component only
          renders them into a row.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard">
        <p>
          The component has no key handler. <C>Alert.tsx</C> declares no{" "}
          <C>onKeyDown</C>, no <C>onKeyUp</C> and no key listener, and the only thing
          inside it that can take focus is the dismiss button — a native{" "}
          <C>button</C>, so Enter and Space reach it through the browser, and{" "}
          <Kbd>Escape</Kbd> does nothing at all. A callout you expect to be dismissed
          with Escape needs the caller to add that listener itself.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          <C>Alert</C> imports nothing from the i18n layer: no{" "}
          <C>useTranslation</C>, no message formatter, no catalogue. Every word a
          reader hears in a callout is copy the caller passed in — <C>title</C>,{" "}
          <C>description</C>, <C>children</C> and whatever is in <C>actions</C> — and
          the component renders them exactly as given.
        </p>
        <p>
          There is one exception, and it is easy to miss because it is not in the
          markup: the dismiss button&apos;s accessible name defaults to{" "}
          <C>&quot;Dismiss alert&quot;</C>, written into the component. It appears in no
          built-in catalogue in any locale, so a German page whose every other word is
          translated still announces that English sentence on the button. Pass{" "}
          <C>dismissLabel</C> with a translated string whenever{" "}
          <C>dismissible</C> is on.
        </p>
        <A11yCode
          filename="AlertTranslated.tsx"
          code={`<Alert\n  intent="warning"\n  dismissible\n  dismissLabel={t("kit.alert.dismiss")}\n  title={t("kit.alert.title")}\n  description={t("kit.alert.body")}\n/>`}
        />
        <p>
          The five props that carry reader-facing text are{" "}
          {TRANSLATED_PROPS.join(", ")} — every one of them a{" "}
          <C>ReactNode</C> the component never inspects. What the component does
          decide is whether anything is said at all: with <C>live="off"</C> none of
          that copy is announced, translated or not.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default AlertPage;
