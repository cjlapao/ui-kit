import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardBinding,
  KeyboardSupportTable,
  PropDoc,
  PropsTable,
} from "../../shared/A11ySections";
import { IconButtonPlayground } from "./IconButtonPlayground";
import EveryVariant from "./examples/EveryVariant";
import everyVariantCode from "./examples/EveryVariant.tsx?raw";
import SizeAndCorner from "./examples/SizeAndCorner";
import sizeAndCornerCode from "./examples/SizeAndCorner.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import Glass from "./examples/Glass";
import glassCode from "./examples/Glass.tsx?raw";
import Naming from "./examples/Naming";
import namingCode from "./examples/Naming.tsx?raw";

/**
 * One row per member of `IconButtonProps` (`IconButton.tsx:47-94`), in the order
 * the interface declares them, then the native button attributes this control
 * handles specially. Every `default` is the value in the component's own
 * destructure at `:98-124` — where a prop has no default, the row says so rather
 * than inventing one.
 */
export const ICON_BUTTON_PROPS: PropDoc[] = [
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "Required, and the only prop without an alternative: a square with nothing in it is not a control. A string is a lookup key handed to the icon renderer (:218-222 → utils/renderIcon.tsx:12-19); a React element is cloned with the button’s size classes merged into its className (:21-26). A name the registry does not know warns once and paints a lettered tile (CustomIcon.tsx:136-144).",
  },
  {
    name: "variant",
    type: "ButtonVariant",
    default: '"icon"',
    description:
      "All eight button variants are accepted (:100, common/theme/Theme.ts:12-20); `icon` is the soft tinted square this control was built for. `glass` is not decorative here — it switches on the whole glass path (:156).",
  },
  {
    name: "color",
    type: "ButtonColor",
    default: '"blue"',
    description:
      "One of the 21 palette tones (:101). It drives the fill, the focus ring, the spinner (:152-153) and the glass chrome (:180-182) — one word decides most of what you see.",
  },
  {
    name: "size",
    type: "ButtonSize",
    default: '"md"',
    description:
      "The shared control scale (:102). It sets the box, the glyph and the spinner from one token (`getControlSizeTokens`, :129) — and it is handed to the icon as its own size (:220), so a big button never draws a small glyph.",
  },
  {
    name: "rounded",
    type: '"md" | "lg" | "xl" | "full"',
    default: '"full"',
    description:
      "The corner radius (:103, map at :33-38). The default is a circle, which is the icon button’s identity; anything outside the four keys lands on `full` (:207).",
  },
  {
    name: "customSizeClass",
    type: "string",
    description:
      "Replaces the computed box class outright (:151). It is the escape hatch for a size the scale does not offer — using it means `size` no longer sizes the box, only the glyph.",
  },
  {
    name: "iconClassName",
    type: "string",
    description:
      "Appended to the glyph’s own classes, after the computed size class (:221). For the rare case where the icon and its button need to disagree.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Swaps the glyph for a spinner (:265-271) and sets the real `disabled` attribute (:259) — so a loading button is out of the tab order, not merely polite about it. `disabled:opacity-50` is withheld while loading (:205, comment at :40-43): dimming the control would fade the one element that has to stay visible.",
  },
  {
    name: "active",
    type: "boolean",
    default: "false",
    description:
      "Button’s contract, not a second invention: a persistent “on” state that replaces the variant’s colour classes (:165-172,:208). Skipped on glass, which paints its own chrome (:166); the hover step is dropped while the button is disabled or loading (:169-170).",
  },
  {
    name: "spinnerVariant",
    type: '"solid" | "segments"',
    default: '"segments"',
    description:
      "Which spinner paints while `loading` (:108,:269). Only reachable while something is loading, which is why the playground opens its knobs with that switch.",
  },
  {
    name: "spinnerColor",
    type: "SpinnerColor",
    description:
      "Absent, the spinner takes the button’s own `color` (:152-153). Set it when the ring should outvote the fill.",
  },
  {
    name: "srLabel",
    type: "string",
    description:
      "The accessible name when no `aria-label` is given (:239), and the first fallback of the screen-only span that guarantees this button is never nameless (:275-277). It also becomes the native `title` when there is no styled tooltip (:240). There is no default prop value — the default that shows up on screen is the literal `\"Icon button\"` at :276.",
  },
  {
    name: "accent",
    type: "boolean",
    default: "false",
    description:
      "Takes the fill away, keeps a ring: `bg-transparent text-inherit` with a focus ring instead of a hover (:134-140). It is first in the class list, so it wins over `active` and over the variant (:208) — and on glass it is the only chrome there is (:177,:208).",
  },
  {
    name: "accentColor",
    type: "ButtonColor",
    description:
      "The accent tone, falling back to `color` (:131-133). Doubles as the active-colour override (:168,:170), and with `accent` off it tints the hover only — for non-solid variants only, and not while active (:146-149).",
  },
  {
    name: "iconColor",
    type: "string",
    description:
      "A raw CSS colour, applied to a wrapper span around the glyph (:223-232). Omit it and the icon paints with `currentColor`, which is why the glyph always matches the text; set it and only the icon moves.",
  },
  {
    name: "tooltip",
    type: "string",
    description:
      "Wraps the button in `TooltipWrapper` (:281-291) and drops the native `title` so the two never stack (:240). It is styled, delay-controlled, and it flips when there is no room.",
  },
  {
    name: "tooltipPosition",
    type: "TooltipPosition",
    description:
      "Passed straight through (:285); IconButton has no opinion. The tooltip’s own default is `\"top\"` (TooltipWrapper.tsx:85) and it is a preference, not a guarantee — the tip flips to the opposite side, then a perpendicular one, when the viewport is short.",
  },
  {
    name: "tooltipDelay",
    type: "number",
    description:
      "Milliseconds the pointer rests before the tip appears (:286); passed through, with the tooltip’s own default of 1000 (TooltipWrapper.tsx:84).",
  },
  {
    name: "tooltipDisabled",
    type: "boolean",
    description:
      "Hides a visible tip and blocks new ones (:287). For the moment a surface you own — an open popup, a drawer — needs the space the tip would float in.",
  },
  {
    name: "glass",
    type: "boolean",
    default: "false",
    description:
      "Translucent chrome: fill, vibrancy, rim, specular overlay (:177-201). `variant=\"glass\"` turns the same path on by itself (:156). Once glass is on, the variant’s opaque colour classes are dropped and the chrome has to come from here (:208).",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    default: '"medium"',
    description:
      "`\"low\" | \"medium\" | \"high\"`, or a number (:115,:181). How much the backdrop is disturbed under the button.",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    default: '"clear"',
    description:
      "`\"frosted\" | \"light\" | \"clear\"`, or a number (:116,:180). Note the asymmetry: a `Button` opens at `frosted` (Button.tsx:131) and an `IconButton` at `clear`, because a small square shows more of what is behind it.",
  },
  {
    name: "specularMode",
    type: "SpecularMode",
    default: '"none"',
    description:
      "`\"none\" | \"classic\" | \"halo\"` (:117). Forced to `none` whenever glass is off (:186) — the same value on an opaque button paints nothing at all. When it does paint, the overlay is `aria-hidden` and cannot receive pointers (:191-199).",
  },
  {
    name: "className",
    type: "string",
    description:
      "Appended last, so it can adjust the computed classes (:212) — but it is appended, not merged: a second `rounded-*` still fights the first.",
  },
  {
    name: "disabled",
    type: "boolean",
    description:
      "The real attribute (:259), also set by `loading`. It takes the button out of the tab order, which is what `warnIfAriaHiddenFocusable` uses as its definition of “not focusable” (:245).",
  },
  {
    name: "type",
    type: '"button" | "submit" | "reset"',
    default: '"button"',
    description:
      "Overridden on purpose (:238,:253). The native default is `submit`, which turned an unspecified icon button in a form into a form submitter; pass `\"submit\"` when you genuinely want one.",
  },
  {
    name: "aria-label",
    type: "string",
    description:
      "Lifted out of the forwarded props so it can be preferred over `srLabel` for the name (:238-239). It is what a screen reader says; the screen-only span is the backstop, not the mechanism.",
  },
  {
    name: "title",
    type: "string",
    description:
      "Used when there is no styled tooltip; otherwise the native `title` is dropped in favour of the accessible name or your `tooltip` (:240).",
  },
  {
    name: "aria-hidden",
    type: 'boolean | "true" | "false"',
    description:
      "Passes through with everything else (:262), and is inspected on the way (:243-246): an enabled, focusable button carrying it logs one development warning (common/a11y/warn.ts:92-103), because a node keyboard users can reach and assistive technology cannot see is a defect, not a style choice.",
  },
  {
    name: "…rest",
    type: "ButtonHTMLAttributes<HTMLButtonElement>",
    description:
      "Everything else — `onClick`, `onFocus`, `data-*`, `id` — lands on the `button` last (:262). `children` and `color` are the two attributes the interface takes away (:48): content arrives through `icon`, and the tone is the kit’s palette, not a CSS colour.",
  },
];

/**
 * Every binding this control has, which is what its two `Button` siblings do not
 * have: one square, one tab stop. Nothing here is invented — the three rows are
 * the whole of it, and the paragraph under the table names what is deliberately
 * missing.
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Moves focus onto the button. It is one <button> (:249), so it is one stop — there is no second half to reach, and nothing inside it takes focus. disabled and loading both set the real attribute (:259), so the button leaves the tab order entirely rather than pretending to be reachable. With a styled tooltip, focus alone opens it after tooltipDelay: the wrapper shows on focus and hides on blur (TooltipWrapper.tsx:282-283).",
  },
  {
    keys: ["Enter"],
    action:
      "Activates the button. This is the browser’s own behaviour on a <button>, not a keydown handler the kit wrote — there is no onKeyDown anywhere in IconButton.tsx. The default type=\"button\" (:253) means activation does something you wired and never submits a form by accident.",
  },
  {
    keys: ["Space"],
    action:
      "Activates it too, on keyup, as it does on any button. The visual half of that press is the variant’s active classes; while loading it is the spinner, which is why the control is not dimmed to 50%.",
  },
];

/** What the naming contract looks like when someone writes it properly. */
const RENDERED_CODE = `// Every word this control can speak is yours to translate: it calls
// no translation hook of its own.
const COPY = { send: "Send", sendHint: "Send the message now" };

export default function Demo() {
  return (
    <IconButton
      icon="Send"
      srLabel={COPY.send}
      tooltip={COPY.sendHint}
      tooltipDelay={400}
    />
  );
}`;

export const IconButtonPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Icon Button"
      description="A square control with a glyph in it and a name attached. The full button palette — variant, tone, size — plus corner radius, loading, accent, icon tint, glass fill with specular highlights, and a styled tooltip that replaces the native title instead of doubling it."
    />
    <IconButtonPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Every variant"
        description="All eight button variants at one tone and size. The same classes the fill variants use, on a square with no text to align."
        code={everyVariantCode}
        filename="EveryVariant.tsx"
      >
        <EveryVariant />
      </ExampleCard>
      <ExampleCard
        title="Size and corner"
        description="The shared control scale — box, glyph and spinner come from the same token — then the four corner radii at lg."
        code={sizeAndCornerCode}
        filename="SizeAndCorner.tsx"
      >
        <SizeAndCorner />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="All 21 true colours, solid at one size. The tone is also what the focus ring and the spinner inherit."
        code={everyToneCode}
        filename="EveryTone.tsx"
      >
        <EveryTone />
      </ExampleCard>
      <ExampleCard
        title="Naming"
        description="srLabel, aria-label beating it, and neither set — the last column is the one that matters, because it is the button a screen reader still cannot mistake for decoration."
        code={namingCode}
        filename="Naming.tsx"
      >
        <Naming />
      </ExampleCard>
      <ExampleCard
        title="States"
        description="Default, loading, disabled, accent, a tinted icon and a tooltip — hover and press these. Loading and disabled both set the real attribute, so tab past them and watch the focus skip both."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="Glass"
        description="The glass variant with the three specular modes on a coloured backdrop. Set the same specularMode on an opaque button and nothing paints — glass is what makes it exist."
        code={glassCode}
        filename="Glass.tsx"
      >
        <Glass />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The name is decided in three steps and printed on the button itself:{" "}
          <C>aria-label</C> wins, then <C>srLabel</C> (:239), and if neither is
          given a screen-only span falls back to <C>&quot;Icon button&quot;</C>{" "}
          (:275-277). That last one is why this control can never render
          nameless — the failure mode of an icon button is a bare{" "}
          <Kbd>button</Kbd> announced with nothing to say, and the component
          refuses to let that ship.
        </p>
        <p>
          The glyph is decoration and stays that way. A string icon becomes{" "}
          <C>CustomIcon</C> with no <C>alt</C>, which is the kit’s definition of
          decorative: the wrapper and the SVG both get{" "}
          <C>aria-hidden</C> and the SVG gets <C>focusable=&quot;false&quot;</C>{" "}
          (CustomIcon.tsx:125-131). So the icon’s own title never double-speaks
          the name — and if you give the glyph an <C>alt</C> of your own, you have
          made it content, and it will be announced twice.
        </p>
        <p>
          The native <C>title</C> is set to the accessible name, not to the
          tooltip text, so a pointer user hovering a named button sees the same
          words a screen reader hears — and a button with no name gets no
          <C>title</C> at all, because there was nothing to mirror (:240). When
          you pass a styled <C>tooltip</C> the native one is dropped rather than
          stacked on top.
        </p>
        <p>
          While <C>loading</C>, the glyph is replaced by a spinner. The kit puts{" "}
          <C>aria-hidden</C> on it (:270), and that lands on the ring inside the
          spinner’s <C>role=&quot;status&quot;</C> region rather than on the
          region itself (Spinner.tsx:129-130) — so the decorative ring is silent
          and the status is still announced, with the button’s own name unchanged.
          The specular overlay is likewise <C>aria-hidden</C> and{" "}
          <C>pointer-events-none</C> (:191-199).
        </p>
        <p>
          One warning to expect in development: pass <C>aria-hidden</C> on a
          button that is not disabled or loading and the component logs it
          (:243-246, common/a11y/warn.ts:92-103) — once per condition, never in
          production. It is checking a real defect: a node keyboard users can
          reach that assistive technology cannot see.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <KeyboardSupportTable bindings={KEYBOARD} />
        <p>
          What is missing is the honest half of that table. There is no{" "}
          <Kbd>ArrowUp</Kbd>, <Kbd>ArrowDown</Kbd>, <Kbd>Home</Kbd> or{" "}
          <Kbd>End</Kbd>, no type-ahead and no <Kbd>Escape</Kbd>, because this
          control owns no popup to move through: it is one button, and{" "}
          <C>onKeyDown</C> appears nowhere in the source. A menu, a picker or a
          tooltip’s internal focus belongs to whatever you hang off{" "}
          <C>onClick</C>; that component owes its own keyboard table.
        </p>
        <p>
          Focus is visible by contract, not by accident: <C>baseClasses</C>{" "}
          (:45) removes the UA outline and the variant’s classes put a
          colour-matched <C>focus-visible:ring</C> back (common/theme/Theme.ts:952
          and the variant templates), while <C>accent</C> supplies its own{" "}
          <C>focus-visible:ring-2 … ring-offset-2</C> instead (:136). If you
          override <C>className</C> with your own <C>outline-none</C>, you are
          removing the only focus indicator this control has.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          This component speaks no strings of its own: <C>useKitT</C> is not
          called anywhere in <C>IconButton.tsx</C>, there is no locale or catalog
          prop, and everything it can say — <C>srLabel</C>, <C>aria-label</C>,{" "}
          <C>title</C>, <C>tooltip</C> — is text you supply. That is the correct
          design for a control with no visible label, and it makes the naming props
          a translation obligation rather than an optional nicety: a{" "}
          <C>srLabel</C> typed as a literal in JSX is an untranslated string in
          your product.
        </p>
        <p>
          There is exactly one English literal in the file, and it is the part
          users never see unless you forget: the screen-only fallback{" "}
          <C>&quot;Icon button&quot;</C> at :276. It is not in any catalog, so a
          French app that omits <C>srLabel</C> gets a French interface with one
          English button name in it. Treat the fallback as a lint failure in your
          own tests, not as a name.
        </p>
        <p>
          The one localized string reachable from this control arrives with the
          spinner: while <C>loading</C>, the status region announces{" "}
          <C>kit.spinner.loading</C> (Spinner.tsx:136), shipped in five catalogs —{" "}
          <C>&quot;Loading&quot;</C> (en.ts:504-505),{" "}
          <C>&quot;Wird geladen&quot;</C> (de.ts:486-487),{" "}
          <C>&quot;Cargando&quot;</C> (es.ts:484-485),{" "}
          <C>&quot;Chargement&quot;</C> (fr.ts:488-489),{" "}
          <C>&quot;Carregando&quot;</C> (pt.ts:483-484). It travels through the{" "}
          <C>I18nProvider</C> your app already mounted, and <C>useKitT</C>{" "}
          falls back to English silently when a key is missing
          (I18nContext.tsx:119-133) — a status that announces nothing at all is
          indistinguishable from a status announced in English, so test the
          loading state in a language.
        </p>
        <p>
          Direction is not modelled: <C>dir</C>, <C>rtl</C>, <C>lang</C> and
          logical positioning appear nowhere in <C>IconButton.tsx</C>,{" "}
          <C>TooltipWrapper.tsx</C> or the placement module they share. The tooltip
          flips by measured space, not by writing direction, which is the right
          answer for a square — and the reason an RTL deployment gets identical
          geometry without any special-casing to maintain.
        </p>
        <A11yCode code={RENDERED_CODE} />
      </A11yTopic>
    </A11ySection>

    <PropsTable props={ICON_BUTTON_PROPS} title="IconButtonProps" />

    <p className="text-xs opacity-70">
      Everything else a native <code>button</code> accepts — <code>onClick</code>,{" "}
      <code>onFocus</code>, <code>data-*</code>, <code>id</code>, <code>form</code>{" "}
      overrides — is spread onto the element unchanged (:262). Two of them are
      excluded by the interface itself: <code>children</code>, because the content
      is <C>icon</C>, and <code>color</code>, because the tone is the kit’s palette
      rather than a CSS colour (:48).
    </p>
  </div>
);

export default IconButtonPage;
