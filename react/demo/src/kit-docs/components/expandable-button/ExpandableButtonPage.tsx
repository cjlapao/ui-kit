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
import { ExpandableButtonPlayground } from "./ExpandableButtonPlayground";
import Naming from "./examples/Naming";
import namingCode from "./examples/Naming.tsx?raw";
import Triggers from "./examples/Triggers";
import triggersCode from "./examples/Triggers.tsx?raw";
import HoverStability from "./examples/HoverStability";
import hoverStabilityCode from "./examples/HoverStability.tsx?raw";
import Physics from "./examples/Physics";
import physicsCode from "./examples/Physics.tsx?raw";
import EveryVariant from "./examples/EveryVariant";
import everyVariantCode from "./examples/EveryVariant.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import Glass from "./examples/Glass";
import glassCode from "./examples/Glass.tsx?raw";

/**
 * Every claim below is a claim about `react/src/components/ExpandableButton.tsx`
 * (580 lines, cited as `:NNN`) or about `react/src/styles.css`, which owns the
 * reveal itself (`.eb-*`, :1107-1347, cited as `styles.css:NNN`). Nothing here
 * describes a binding or an attribute that the two files do not contain.
 */

export const EXPANDABLE_BUTTON_PROPS: PropDoc[] = [
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "A registry icon name or your own element. A string is a lookup key handed to the icon renderer; an element is cloned with the control’s size classes merged into its className (:497-501 → utils/renderIcon.tsx:22-27). Either way it renders inside the `aria-hidden` glyph slot (:502-515), so it decorates and never names.",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "The text that slides out. Real text — and `aria-hidden` all the time, because it lives in a grid column that is collapsed to zero width while shut and a zero-width `overflow: hidden` box is unreliable across screen readers (:520-526, styles.css:1252-1276). `srLabel`, or a label that happens to be a string, is what gets announced (:546-547).",
  },
  {
    name: "variant",
    type: "ButtonVariant",
    default: '"icon"',
    description:
      "All eight Button variants (:198, common/theme/Theme.ts:12-20). The default is the tinted-circle recipe — `bg-{color}-50 text-{color}-700` with a focus ring (common/theme/Theme.ts:2756-2757) — which is its own recipe, not the `soft` variant. `variant=“glass”` is not decorative: it switches on the whole glass path (:272).",
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue"',
    description:
      "One of the 21 palette tones (:199). Fill, text, focus ring, glass chrome and the spinner all follow it (:264-269,:276-283) — one word decides most of what you see.",
  },
  {
    name: "size",
    type: "ButtonSize",
    default: '"md"',
    description:
      "The shared control scale (:200). One token object hands back the resting box, the glyph and the spinner together (`getControlSizeTokens`, common/theme/Theme.ts:487, read at :244,:267,:499,:664), so the three can never drift apart.",
  },
  {
    name: "rounded",
    type: '"md" | "lg" | "xl" | "full"',
    default: '"full"',
    description:
      "The corner is the identity (:46-53,:201), and the same radius rounds the pill the control becomes when it opens — the specular overlay picks it up too (:293,:431).",
  },
  {
    name: "customSizeClass",
    type: "string",
    description:
      "Escape hatch: it replaces the computed padding class that makes the resting box, outright (:426-437). Prefer `size` — this prop buys a box the size tokens cannot produce, and forfeits the glyph and spinner sizes that come with them.",
  },
  {
    name: "iconClassName",
    type: "string",
    description: "Added to the rendered glyph’s class list (:497-501).",
  },
  {
    name: "labelClassName",
    type: "string",
    description:
      "For the label’s inner span — the one that fades, slides and carries the gap (:520-526).",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Swaps the glyph for a spinner (:661-668), sets the real `disabled` attribute through `disabled={disabled || loading}` (:604) so neither pointer nor keyboard can open it, skips the usual `disabled:opacity-50` dim so the one signal that work is happening stays visible (:426-437), and forces `data-icon-motion=“none”` so a spinning glyph does not also lean (:601).",
  },
  {
    name: "spinnerVariant",
    type: '"solid" | "segments"',
    default: '"segments"',
    description: "The spinner drawn in place of the glyph (:206,:661-668).",
  },
  {
    name: "spinnerColor",
    type: "SpinnerColor",
    default: "the color tone",
    description:
      "Overrides the spinner’s tone only; omitted it follows `color` (:268-269).",
  },
  {
    name: "srLabel",
    type: "string",
    description:
      "The accessible name. `aria-label` outranks it and a string `label` is the last fallback (:546-547); whatever wins is repeated in an `sr-only` span that never disappears, so the control cannot render nameless (:552,:673). This is the prop that makes the control usable — never rely on the fallback.",
  },
  {
    name: "accent",
    type: "boolean",
    default: "false",
    description:
      "For when the parent owns the fill — a toolbar button on a coloured bar. The background goes transparent, the text inherits, and a tone focus ring plus a tone hover *text* tint keep it looking reachable (:246-255, common/theme/ButtonTypes.ts:30,:38). It replaces the variant’s colour classes rather than adding to them (:426-437), and there is no hover wash: the hover half is a text colour.",
  },
  {
    name: "accentColor",
    type: "TrueColor",
    default: "the color tone",
    description:
      "Picks the accent ring and hover tone (:246-248). With `accent` off it still tints the hover text of a non-solid variant — and nothing at all on `solid` (:259-262).",
  },
  {
    name: "iconColor",
    type: "string",
    description:
      "A raw CSS colour for the glyph only, painted as `style={{ color }}` on a wrapper span (:504-508). A tone name is not a CSS colour, so it paints nothing; use `#e11d48`, `currentColor` or a custom property. Omit it and the glyph inherits the button’s text colour, so hover states repaint it too.",
  },
  {
    name: "tooltip",
    type: "string",
    description:
      "A styled tooltip on hover. Setting it drops the native `title`, which would otherwise say the same thing twice — and which, with no tooltip, falls back to the accessible name (:548,:678-684).",
  },
  {
    name: "tooltipPosition",
    type: "TooltipPosition",
    default: '"top"',
    description:
      "Where the styled tooltip sits relative to the control (:208,:678-684) — a preference the tooltip overturns when the viewport is short.",
  },
  {
    name: "glass",
    type: "boolean",
    default: "false",
    description:
      "Translucent chrome. `variant=“glass”` turns the same path on by itself (:272); either way the variant’s opaque colour classes are dropped and the chrome — text colour, rim, focus ring, blur — comes from the glass tokens instead (:276-283).",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    default: '"medium"',
    description: "Backdrop-blur strength under the fill (:213,:276-283).",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    default: '"clear"',
    description:
      "Fill transparency — `clear` here, where the control is a small icon surface, rather than the Button’s frosted default (:214,:276-283).",
  },
  {
    name: "specularMode",
    type: "SpecularMode",
    default: '"none"',
    description:
      "The glass highlight overlay: none, classic or halo. It is painted only while the control is glass (:285-300) — on an opaque button it would be a highlight laid over a solid fill, which is why the same value paints nothing there.",
  },
  {
    name: "expandOn",
    type: "ExpandTrigger",
    default: '"hover"',
    description:
      "What reveals the label: `hover`, `hover+focus`, `focus`, `click`, `always` (:65,:216). The pointer modes keep the open state in React with a delayed collapse and a rectangular hit box (:318-319,:406-424) and also open on `:focus-visible` (styles.css:1320); `focus` is a CSS `:focus` rule gated by `data-expand-focus`, with the component keeping its own idea of focus in step (:320-321,:599,:631-644, styles.css:1321); `click` toggles state in the component (:476-483); `always` holds it open from the first paint (:305-317). All four routes into one selector list (styles.css:1317-1325), and on a touchscreen — where there is no hover to earn — a tap’s focus opens the pointer modes too (styles.css:1328-1334).",
  },
  {
    name: "collapseDelay",
    type: "number",
    default: "500",
    description:
      "Milliseconds the pointer may be outside the hit box before the label lets go; re-entry cancels the timer (:217,:413-424,:621-630, styles.css:1149-1153). Set `0` for an immediate collapse. Only the hover-driven modes start this timer at all (:318-319) — a controlled control, `click`, `always` and `focus` never do. One exception is deliberate: in a `ContentActions` row with `actionsWidth=\"stable\"`, a sibling taking the reveal slot pre-empts the grace and closes this label on the spot (:394-404), because one reveal at a time is what lets the row hold one label's worth of room instead of the sum.",
  },
  {
    name: "expanded",
    type: "boolean",
    description:
      "Controlled open state. Set, it owns the open state outright: the hover and focus triggers stop opening it, and the glyph animation goes with them, because both hang off the same switch (:304-321). One of the three modes that carry `aria-expanded`, with `click` and `always` (:606).",
  },
  {
    name: "defaultExpanded",
    type: "boolean",
    default: "false",
    description:
      "The uncontrolled starting state, read once at mount into the same state every uncontrolled trigger writes (:219,:305-306). It is most useful with `expandOn=“click”`, where it decides whether the label starts out; `always` is open by definition and ignores it.",
  },
  {
    name: "onExpandedChange",
    type: "(expanded: boolean) => void",
    description:
      "Fires when the *effective* open state changes: in the hover/focus modes once the hover grace period and focus have both let go, so a `hover+focus` control does not report `true` twice on arrival nor `false` while focus still holds the label (:348-359,:382-392); in `click` mode on every toggle (:560-567). Never from `always`, and never from a value you set yourself (:348-355,:561-565).",
  },
  {
    name: "spring",
    type: "ExpandableButtonSpring",
    default: '"bouncy"',
    description:
      "The easing, tuned by overshoot: `bouncy` is `cubic-bezier(0.34, 1.56, 0.64, 1)` at 600ms, `snappy` 380ms, `gentle` 900ms, `precise` 320ms with the overshoot dialled off (common/theme/springs.ts:23-36). The pair lands in `--eb-spring-easing` / `--eb-spring-duration` inline (:442-453).",
  },
  {
    name: "springDuration",
    type: "number",
    default: "the preset's duration",
    description:
      "Milliseconds, overriding the preset’s duration only — the curve still comes from `spring` (:445-453). Your own `style` is merged *over* the custom properties rather than replacing them, so an explicit `--eb-spring-duration` in it still wins (:545).",
  },
  {
    name: "fadeDuration",
    type: "number",
    default: "300",
    description:
      "Milliseconds for the label’s opacity ramp, which rides a plain `ease` instead of the spring — an opacity that overshoots 1 only clips, which is the whole reason it is settable separately (:448-450, styles.css:1110,:1287). The 300 is the stylesheet’s default, not a literal in the component.",
  },
  {
    name: "labelGap",
    type: "string",
    default: '"0.6em"',
    description:
      "The gap the label opens into, as a CSS length (:451, styles.css:1113). Relative units are the point: the gap stays in proportion across the size scale. It is padding *inside* the clipped label, which is why the closed control stays a circle (styles.css:1279-1280).",
  },
  {
    name: "labelSlide",
    type: "string",
    default: '"0.8em"',
    description:
      "How far back the label starts, so it runs out from behind the glyph instead of fading in on the spot (styles.css:1114,:1272,:1282). `0` is a label that simply arrives.",
  },
  {
    name: "elevate",
    type: "boolean",
    default: "false",
    description:
      "Opt-in resting shadow that deepens as the label springs out — both come off the same `--_eb-open` switch, so the raise rides the spring (styles.css:1301-1307, gated by `data-elevate` :501). Off by default, since a shadow a scrolling container can clip is a worse default than no shadow.",
  },
  {
    name: "iconMotion",
    type: "ExpandableButtonIconMotion",
    default: '"pop-tilt"',
    description:
      "What the glyph does while the label slides out, as three composable flags: `pop` +15% scale, `tilt` an 8° lean, `lift` a 2px rise, `pop-tilt` the first two together, `none` nothing (styles.css:1229-1247, set at :502). `loading` forces `none` (:502).",
  },
  {
    name: "squish",
    type: "boolean",
    default: "true",
    description:
      "Press feedback: `:active` scales the whole control to 94% (styles.css:1310-1312, gated by `data-squish` :503). Dropped under `prefers-reduced-motion`, which also flattens every duration to 1ms (styles.css:1338-1345).",
  },
  {
    name: "labelPlacement",
    type: '"after" | "before"',
    default: '"after"',
    description:
      "Label to the right of the glyph, or to its left. `before` reverses the row and moves both the gap and the run-up to the other side — the gap is logical, the run-up is a physical `translateX` whose sign is switched (:229,:603, styles.css:1290-1297).",
  },
  // The inherited attributes this component touches: all four arrive through
  // `...rest` (:195-240) and all four have a default or a rule of their own.
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "The real attribute, not a look (:231,:239,:604). It takes the control out of the tab order and every open rule in the stylesheet excludes it (styles.css:1317-1325), so no hover can reveal the label behind a disabled button (:611-656).",
  },
  {
    name: "type",
    type: '"button" | "submit" | "reset"',
    default: '"button"',
    description:
      "The native attribute, defaulted by the kit so a drop into a form cannot submit it (:541,:589). Override it when you genuinely want a submit button.",
  },
  {
    name: "aria-label",
    type: "string",
    description:
      "Outranks `srLabel` and the label text for the accessible name (:546-547), and becomes the native `title` when no styled tooltip is set (:548).",
  },
  {
    name: "title",
    type: "string",
    description:
      "The native tooltip. Dropped as soon as a styled `tooltip` is set, so the two never say the same thing twice; with no styled tooltip it falls back to the accessible name (:548,:678-684).",
  }
];

/**
 * Two things own the keyboard here: the `<button>` element itself (:585-674) and
 * the CSS open-state list (styles.css:1317-1325). There is no `onKeyDown` in this
 * component, no arrow key, no Escape and no type-ahead — which is honest, because
 * there is no popup to navigate. `aria-expanded` is only printed where a state
 * exists to expose (:606).
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the control and paints the tone-coloured ring. It is one <button> (:585-674), so it is one stop: the hit box, the glyph slot, the label track and the spinner are all aria-hidden spans and none of them takes focus (:659-672, styles.css:1149-1153). Focus alone reveals the label — :focus-visible in the pointer modes (styles.css:1320) and plain :focus in the focus modes (:1321) — so a keyboard user is never handed a circle they cannot read. loading and disabled both set the real attribute (:604), so the control leaves the tab order instead of pretending to be reachable, and every open rule in the stylesheet says :not(:disabled) (:1236-1244), so nothing opens behind it.",
  },
  {
    keys: ["Enter"],
    action:
      "Activates the control. This is the browser’s own behaviour on a <button> — there is no onKeyDown anywhere in ExpandableButton.tsx. Under expandOn=\"click\" activation arrives as a click and so also toggles the label (:560-567); under every other trigger handleClick bails before it touches the open state (:561), so Enter activates whatever you wired and leaves the label alone. type defaults to \"button\" (:541,:589), so a thoughtless drop into a form does not submit it.",
  },
  {
    keys: ["Space"],
    action:
      "Activates it too, on keyup, as on any button — and in click mode that activation is a click, so it toggles the label exactly as a mouse press does (:560-567), reports the change (:564) and then calls your own onClick (:566). One asymmetry worth knowing: in the pointer modes a focus only counts when the browser itself reports :focus-visible, or on a touchscreen where hover: none matches (:636-639) — the kit deliberately does not treat a programmatic .focus() as a keyboard arrival.",
  },
];

/** What the naming contract looks like when someone writes it properly. */
const RENDERED_CODE = `// The label is decoration and content at once — it is the text you
// see, and the last thing anyone reaches for when naming the control.
<ExpandableButton
  icon="Send"
  label="New message"            // also the last-resort name (:546-547)
  srLabel="Compose a new message" // wins over it, loses to aria-label
/>;

// The one trigger that exposes state: click owns the open state, so
// aria-expanded is on the button and follows it (:606). Everything a
// hover or focus reveals is invisible to the accessibility tree, so
// those modes advertise nothing.
<ExpandableButton
  icon="Filter"
  label="Filters"
  srLabel="Filters"
  expandOn="click"
  aria-expanded={open}           // only meaningful in this mode
  onExpandedChange={setOpen}     // never fires while \`expanded\` is set
/>;

// Element icon: the accessible name cannot come from the label's text
// any more, so one of the two name props is now load-bearing.
<ExpandableButton
  icon={<MyIcon />}
  label={<em>New message</em>}
  aria-label="Compose a new message"
/>;`;

const I18N_CODE = `// No useKitT, no catalogued strings: the component never calls a
// translation hook (no i18n import in ExpandableButton.tsx). Every word
// it can speak is yours.
const COPY = {
  compose: "Compose a new message",
  composeHint: "Opens the composer",
};

<ExpandableButton
  icon="Send"
  label={COPY.compose}
  srLabel={COPY.compose}   // translate both, or the reader hears the source language
  tooltip={COPY.composeHint}
  dir="rtl"                // logical padding follows; the run-up follows labelPlacement
/>;`;

export const ExpandableButtonPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Expandable Button"
      description="A circle at rest that springs its label out on hover, focus or click — Button’s whole vocabulary (variant, size, tone, corner, loading, accent, icon tint, glass, tooltip) plus the elastic reveal itself: five triggers, four spring curves, glyph motion and press squish."
    />

    <ExpandableButtonPlayground />

    <section className="relative flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>

      <ExampleCard
        title="Naming"
        description="A string label, no label at all, and a label that is markup — three ways the accessible name gets decided, and the one case where the fallback is load-bearing."
        code={namingCode}
      >
        <Naming />
      </ExampleCard>

      <ExampleCard
        title="Triggers"
        description="The five expandOn modes side by side — hover, focus, both, click and always. Hover, Tab and press each one."
        code={triggersCode}
      >
        <Triggers />
      </ExampleCard>

      <ExampleCard
        title="Hover stability"
        description="A constrained toolbar makes the label wrap the button. The rectangular hit area and the collapse delay give the pointer time to follow."
        code={hoverStabilityCode}
      >
        <HoverStability />
      </ExampleCard>

      <ExampleCard
        title="Physics"
        description="The four spring presets and the five glyph motions, each captioned with what it actually does — hover to feel the difference."
        code={physicsCode}
      >
        <Physics />
      </ExampleCard>

      <ExampleCard
        title="Every variant"
        description="All eight Button variants at one tone and size, each labelled with its own name."
        code={everyVariantCode}
      >
        <EveryVariant />
      </ExampleCard>

      <ExampleCard
        title="Every tone"
        description="All 21 true colours, solid at one size — hover any circle to spring its label out."
        code={everyToneCode}
      >
        <EveryTone />
      </ExampleCard>

      <ExampleCard
        title="States"
        description="Default, loading, disabled, accent, a tinted icon, a tooltip and the label on the left — hover and press these."
        code={statesCode}
      >
        <States />
      </ExampleCard>

      <ExampleCard
        title="Glass"
        description="The glass variant with the three specular highlight modes, on a backdrop for them to blur."
        code={glassCode}
      >
        <Glass />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The label you see is not the label that is announced. It sits in a{" "}
          <C>0fr</C> grid column that collapses to nothing while closed
          (styles.css:1252-1268), and a zero-width <C>overflow: hidden</C> box
          is unreliable across screen readers — so the whole track is{" "}
          <C>aria-hidden</C> (:520-526) and the name comes from elsewhere, in
          this order: <C>aria-label</C>, then <C>srLabel</C>, then a label that
          happens to be a string (:546-547). An <C>sr-only</C> span carries the
          result, so the control can never render nameless (:552,:673).
        </p>
        <p>
          In a <C>ContentActions</C> row asking for <C>actionsWidth=&quot;stable&quot;</C>{" "}
          the control renders two further copies of itself: the same button pinned closed and
          the same button pinned open, stacked inside a <C>0×0</C>, clipped,{" "}
          <C>visibility: hidden</C> span that is <C>aria-hidden</C> (<C>:699-709</C>,
          styles.css:1190-1216). The pair exists to be measured, and the difference between
          them is what one reveal costs. The control&rsquo;s own box could not be asked: it is
          the thing a reveal moves, so read mid-spring it reported 11px of a 71px reveal and
          0 once the label was out — a row holding almost nothing while a whole label grew.
          Two pinned boxes cannot be caught mid-animation, so the number the row prices is the
          same number whether or not anything is revealing, and the pair is measured once at
          mount and whenever either box changes, which is the only way the row learns the cost
          when the font, the label gap and the caller&rsquo;s own <C>className</C> are all in
          play (:476-492). Neither copy carries the caller&rsquo;s <C>id</C>, <C>data-*</C>,{" "}
          <C>title</C> or handlers, and <C>visibility: hidden</C> takes both out of the paint,
          the tab order and the accessibility tree at once, so the control is still the one
          button in the tree and the one thing the cursor can hit. Outside such a row neither
          is rendered at all (:686).
        </p>
        <p>
          The glyph sits in an <C>aria-hidden</C> slot too, and so does the
          loading spinner (:502-515,:661-668) — the announcement stays
          the action’s, never <C>“loading”</C>. <C>aria-expanded</C> is only set
          where the component genuinely owns the open state:{" "}
          <C>expandOn="click"</C>, <C>expandOn="always"</C>, or a controlled{" "}
          <C>expanded</C> (:311,:606). The pointer triggers do not advertise a
          state they do not hold. A styled tooltip replaces the native{" "}
          <C>title</C> rather than doubling it, and with no tooltip the native
          one falls back to the accessible name (:548,:678-684). Passing{" "}
          <C>aria-hidden</C> on the button itself trips the kit’s dev warning,
          because a focusable control hidden from assistive tech is a defect,
          not a style (:555-558 → common/a11y/warn.ts).
        </p>
        <A11yCode filename="labelling.tsx" code={RENDERED_CODE} />
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          A real <C>button</C> element, so nothing exotic is required — and{" "}
          <C>type</C> defaults to <C>"button"</C> (:541,:589), which keeps a
          thoughtless drop into a form from submitting it. There is no{" "}
          <C>onKeyDown</C> in this component, and that is the whole keyboard
          story: no arrow keys, no <C>Escape</C>, no type-ahead, because there
          is no popup to navigate — the label is text in the same button, not a
          listbox. What the keys below do is the browser’s work on a{" "}
          <C>&lt;button&gt;</C>, plus the one place the kit touches state itself:{" "}
          <C>expandOn="click"</C> (:560-567).
        </p>
        <KeyboardSupportTable bindings={KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Two strings, both the caller’s: the visible <C>label</C> and the
          announced <C>srLabel</C>. The component imports no translation hook —
          there is no <C>useKitT</C> in the file — and holds exactly one English
          literal of its own, the <C>"Expandable button"</C> that names a control
          nobody named (:552,:673). Translating only the visible label is the
          classic gap: the screen reader keeps speaking the source language,
          because that is the string you left alone.
        </p>
        <p>
          The one kit-catalogued string nearby — the spinner’s{" "}
          <C>kit.spinner.loading</C>, shipped in en/de/es/fr/pt — lives inside
          the <C>aria-hidden</C> glyph slot (:661-668), so it never
          announces either. The reveal is{" "}
          <C>grid-template-columns: 0fr → 1fr</C> (styles.css:1252-1268,:1324),
          so a longer translation runs out to its natural width instead of being
          cut off by a guessed <C>max-width</C> — but the label is{" "}
          <C>white-space: nowrap</C> (styles.css:1277), so keep translations
          short. In a <C>stable</C> row that same freedom is what makes the row honest:
          a longer translation re-measures to a wider reveal and the row holds more room
          at rest, which is precisely what keeps the content from reflowing in that
          language. For RTL the gap is logical,{" "}
          <C>padding-inline-start/end</C>, and <C>before</C> reverses the row
          with <C>flex-direction: row-reverse</C> (styles.css:1290-1297), so the
          layout follows the writing direction; the run-up is a physical{" "}
          <C>translateX</C> whose sign is switched with the placement, which is
          the one measurement that does not follow <C>dir</C>.
        </p>
        <A11yCode filename="i18n.tsx" code={I18N_CODE} />
      </A11yTopic>
    </A11ySection>

    <PropsTable title="ExpandableButton props" props={EXPANDABLE_BUTTON_PROPS} />

    <p className="text-sm opacity-70">
      Remaining native button attributes (<C>onClick</C>, <C>onMouseEnter</C>,{" "}
      <C>data-*</C>, form overrides…) pass straight through to the{" "}
      <C>button</C> (:657) — except <C>type</C>, which the kit defaults to{" "}
      <C>"button"</C> and you can still override when you genuinely want a submit
      button (:541). Your handlers run <em>after</em> the component’s own
      bookkeeping, so wiring <C>onMouseEnter</C> or <C>onFocus</C> alongside a
      trigger does not swallow the reveal (:611-656).
    </p>
  </div>
);

export default ExpandableButtonPage;
