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
 * reveal itself (`.eb-*`, :1107-1266, cited as `styles.css:NNN`). Nothing here
 * describes a binding or an attribute that the two files do not contain.
 */

export const EXPANDABLE_BUTTON_PROPS: PropDoc[] = [
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "A registry icon name or your own element. A string is a lookup key handed to the icon renderer; an element is cloned with the control’s size classes merged into its className (:413-417 → utils/renderIcon.tsx:21-26). Either way it renders inside the `aria-hidden` glyph slot (:418-431), so it decorates and never names.",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "The text that slides out. Real text — and `aria-hidden` all the time, because it lives in a grid column that is collapsed to zero width while shut and a zero-width `overflow: hidden` box is unreliable across screen readers (:436-442, styles.css:1182-1195). `srLabel`, or a label that happens to be a string, is what gets announced (:462-463).",
  },
  {
    name: "variant",
    type: "ButtonVariant",
    default: '"icon"',
    description:
      "All eight Button variants (:193, common/theme/Theme.ts:12-20). The default is the tinted-circle recipe — `bg-{color}-50 text-{color}-700` with a focus ring (common/theme/Theme.ts:2756-2757) — which is its own recipe, not the `soft` variant. `variant=“glass”` is not decorative: it switches on the whole glass path (:267).",
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue"',
    description:
      "One of the 21 palette tones (:194). Fill, text, focus ring, glass chrome and the spinner all follow it (:259-264,:271-278) — one word decides most of what you see.",
  },
  {
    name: "size",
    type: "ButtonSize",
    default: '"md"',
    description:
      "The shared control scale (:195). One token object hands back the resting box, the glyph and the spinner together (`getControlSizeTokens`, common/theme/Theme.ts:487, read at :239,:262,:415,:553), so the three can never drift apart.",
  },
  {
    name: "rounded",
    type: '"md" | "lg" | "xl" | "full"',
    default: '"full"',
    description:
      "The corner is the identity (:41-48,:196), and the same radius rounds the pill the control becomes when it opens — the specular overlay picks it up too (:288,:386).",
  },
  {
    name: "customSizeClass",
    type: "string",
    description:
      "Escape hatch: it replaces the computed padding class that makes the resting box, outright (:381-392). Prefer `size` — this prop buys a box the size tokens cannot produce, and forfeits the glyph and spinner sizes that come with them.",
  },
  {
    name: "iconClassName",
    type: "string",
    description: "Added to the rendered glyph’s class list (:413-417).",
  },
  {
    name: "labelClassName",
    type: "string",
    description:
      "For the label’s inner span — the one that fades, slides and carries the gap (:436-442).",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Swaps the glyph for a spinner (:550-557), sets the real `disabled` attribute through `disabled={disabled || loading}` (:505) so neither pointer nor keyboard can open it, skips the usual `disabled:opacity-50` dim so the one signal that work is happening stays visible (:381-392), and forces `data-icon-motion=“none”` so a spinning glyph does not also lean (:502).",
  },
  {
    name: "spinnerVariant",
    type: '"solid" | "segments"',
    default: '"segments"',
    description: "The spinner drawn in place of the glyph (:201,:550-557).",
  },
  {
    name: "spinnerColor",
    type: "SpinnerColor",
    default: "the color tone",
    description:
      "Overrides the spinner’s tone only; omitted it follows `color` (:263-264).",
  },
  {
    name: "srLabel",
    type: "string",
    description:
      "The accessible name. `aria-label` outranks it and a string `label` is the last fallback (:462-463); whatever wins is repeated in an `sr-only` span that never disappears, so the control cannot render nameless (:468,:562). This is the prop that makes the control usable — never rely on the fallback.",
  },
  {
    name: "accent",
    type: "boolean",
    default: "false",
    description:
      "For when the parent owns the fill — a toolbar button on a coloured bar. The background goes transparent, the text inherits, and a tone focus ring plus a tone hover *text* tint keep it looking reachable (:241-250, common/theme/ButtonTypes.ts:30,:38). It replaces the variant’s colour classes rather than adding to them (:381-392), and there is no hover wash: the hover half is a text colour.",
  },
  {
    name: "accentColor",
    type: "TrueColor",
    default: "the color tone",
    description:
      "Picks the accent ring and hover tone (:241-243). With `accent` off it still tints the hover text of a non-solid variant — and nothing at all on `solid` (:254-257).",
  },
  {
    name: "iconColor",
    type: "string",
    description:
      "A raw CSS colour for the glyph only, painted as `style={{ color }}` on a wrapper span (:420-424). A tone name is not a CSS colour, so it paints nothing; use `#e11d48`, `currentColor` or a custom property. Omit it and the glyph inherits the button’s text colour, so hover states repaint it too.",
  },
  {
    name: "tooltip",
    type: "string",
    description:
      "A styled tooltip on hover. Setting it drops the native `title`, which would otherwise say the same thing twice — and which, with no tooltip, falls back to the accessible name (:464,:566-572).",
  },
  {
    name: "tooltipPosition",
    type: "TooltipPosition",
    default: '"top"',
    description:
      "Where the styled tooltip sits relative to the control (:203,:566-572) — a preference the tooltip overturns when the viewport is short.",
  },
  {
    name: "glass",
    type: "boolean",
    default: "false",
    description:
      "Translucent chrome. `variant=“glass”` turns the same path on by itself (:267); either way the variant’s opaque colour classes are dropped and the chrome — text colour, rim, focus ring, blur — comes from the glass tokens instead (:271-278).",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    default: '"medium"',
    description: "Backdrop-blur strength under the fill (:208,:271-278).",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    default: '"clear"',
    description:
      "Fill transparency — `clear` here, where the control is a small icon surface, rather than the Button’s frosted default (:209,:271-278).",
  },
  {
    name: "specularMode",
    type: "SpecularMode",
    default: '"none"',
    description:
      "The glass highlight overlay: none, classic or halo. It is painted only while the control is glass (:280-295) — on an opaque button it would be a highlight laid over a solid fill, which is why the same value paints nothing there.",
  },
  {
    name: "expandOn",
    type: "ExpandTrigger",
    default: '"hover"',
    description:
      "What reveals the label: `hover`, `hover+focus`, `focus`, `click`, `always` (:60,:211). The pointer modes keep the open state in React with a delayed collapse and a rectangular hit box (:313-314,:363-379) and also open on `:focus-visible` (styles.css:1239); `focus` is a CSS `:focus` rule gated by `data-expand-focus`, with the component keeping its own idea of focus in step (:315-316,:500,:526-536, styles.css:1240); `click` toggles state in the component (:476-483); `always` holds it open from the first paint (:300-312). All four routes into one selector list (styles.css:1236-1244), and on a touchscreen — where there is no hover to earn — a tap’s focus opens the pointer modes too (styles.css:1247-1253).",
  },
  {
    name: "collapseDelay",
    type: "number",
    default: "500",
    description:
      "Milliseconds the pointer may be outside the hit box before the label lets go; re-entry cancels the timer (:212,:369-379,:518-525, styles.css:1138-1142). Set `0` for an immediate collapse. Only the hover-driven modes start this timer at all (:313-314) — a controlled control, `click`, `always` and `focus` never do.",
  },
  {
    name: "expanded",
    type: "boolean",
    description:
      "Controlled open state. Set, it owns the open state outright: the hover and focus triggers stop opening it, and the glyph animation goes with them, because both hang off the same switch (:299-316). One of the three modes that carry `aria-expanded`, with `click` and `always` (:507).",
  },
  {
    name: "defaultExpanded",
    type: "boolean",
    default: "false",
    description:
      "The uncontrolled starting state, read once at mount into the same state every uncontrolled trigger writes (:214,:300-301). It is most useful with `expandOn=“click”`, where it decides whether the label starts out; `always` is open by definition and ignores it.",
  },
  {
    name: "onExpandedChange",
    type: "(expanded: boolean) => void",
    description:
      "Fires when the *effective* open state changes: in the hover/focus modes once the hover grace period and focus have both let go, so a `hover+focus` control does not report `true` twice on arrival nor `false` while focus still holds the label (:330-341,:351-361); in `click` mode on every toggle (:476-483). Never from `always`, and never from a value you set yourself (:330-337,:477-481).",
  },
  {
    name: "spring",
    type: "ExpandableButtonSpring",
    default: '"bouncy"',
    description:
      "The easing, tuned by overshoot: `bouncy` is `cubic-bezier(0.34, 1.56, 0.64, 1)` at 600ms, `snappy` 380ms, `gentle` 900ms, `precise` 320ms with the overshoot dialled off (common/theme/springs.ts:23-36). The pair lands in `--eb-spring-easing` / `--eb-spring-duration` inline (:397-408).",
  },
  {
    name: "springDuration",
    type: "number",
    default: "the preset's duration",
    description:
      "Milliseconds, overriding the preset’s duration only — the curve still comes from `spring` (:400-408). Your own `style` is merged *over* the custom properties rather than replacing them, so an explicit `--eb-spring-duration` in it still wins (:461).",
  },
  {
    name: "fadeDuration",
    type: "number",
    default: "300",
    description:
      "Milliseconds for the label’s opacity ramp, which rides a plain `ease` instead of the spring — an opacity that overshoots 1 only clips, which is the whole reason it is settable separately (:403-405, styles.css:1110,:1206). The 300 is the stylesheet’s default, not a literal in the component.",
  },
  {
    name: "labelGap",
    type: "string",
    default: '"0.6em"',
    description:
      "The gap the label opens into, as a CSS length (:406, styles.css:1113). Relative units are the point: the gap stays in proportion across the size scale. It is padding *inside* the clipped label, which is why the closed control stays a circle (styles.css:1198-1199).",
  },
  {
    name: "labelSlide",
    type: "string",
    default: '"0.8em"',
    description:
      "How far back the label starts, so it runs out from behind the glyph instead of fading in on the spot (styles.css:1114,:1191,:1201). `0` is a label that simply arrives.",
  },
  {
    name: "elevate",
    type: "boolean",
    default: "false",
    description:
      "Opt-in resting shadow that deepens as the label springs out — both come off the same `--_eb-open` switch, so the raise rides the spring (styles.css:1220-1226, gated by `data-elevate` :501). Off by default, since a shadow a scrolling container can clip is a worse default than no shadow.",
  },
  {
    name: "iconMotion",
    type: "ExpandableButtonIconMotion",
    default: '"pop-tilt"',
    description:
      "What the glyph does while the label slides out, as three composable flags: `pop` +15% scale, `tilt` an 8° lean, `lift` a 2px rise, `pop-tilt` the first two together, `none` nothing (styles.css:1159-1177, set at :502). `loading` forces `none` (:502).",
  },
  {
    name: "squish",
    type: "boolean",
    default: "true",
    description:
      "Press feedback: `:active` scales the whole control to 94% (styles.css:1229-1231, gated by `data-squish` :503). Dropped under `prefers-reduced-motion`, which also flattens every duration to 1ms (styles.css:1257-1264).",
  },
  {
    name: "labelPlacement",
    type: '"after" | "before"',
    default: '"after"',
    description:
      "Label to the right of the glyph, or to its left. `before` reverses the row and moves both the gap and the run-up to the other side — the gap is logical, the run-up is a physical `translateX` whose sign is switched (:224,:504, styles.css:1209-1216).",
  },
  // The inherited attributes this component touches: all four arrive through
  // `...rest` (:190-235) and all four have a default or a rule of their own.
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "The real attribute, not a look (:226,:234,:505). It takes the control out of the tab order and every open rule in the stylesheet excludes it (styles.css:1236-1244), so no hover can reveal the label behind a disabled button (:510-545).",
  },
  {
    name: "type",
    type: '"button" | "submit" | "reset"',
    default: '"button"',
    description:
      "The native attribute, defaulted by the kit so a drop into a form cannot submit it (:457,:490). Override it when you genuinely want a submit button.",
  },
  {
    name: "aria-label",
    type: "string",
    description:
      "Outranks `srLabel` and the label text for the accessible name (:462-463), and becomes the native `title` when no styled tooltip is set (:464).",
  },
  {
    name: "title",
    type: "string",
    description:
      "The native tooltip. Dropped as soon as a styled `tooltip` is set, so the two never say the same thing twice; with no styled tooltip it falls back to the accessible name (:464,:566-572).",
  }
];

/**
 * Two things own the keyboard here: the `<button>` element itself (:485-563) and
 * the CSS open-state list (styles.css:1236-1244). There is no `onKeyDown` in this
 * component, no arrow key, no Escape and no type-ahead — which is honest, because
 * there is no popup to navigate. `aria-expanded` is only printed where a state
 * exists to expose (:507).
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the control and paints the tone-coloured ring. It is one <button> (:485-563), so it is one stop: the hit box, the glyph slot, the label track and the spinner are all aria-hidden spans and none of them takes focus (:548-561, styles.css:1138-1142). Focus alone reveals the label — :focus-visible in the pointer modes (styles.css:1239) and plain :focus in the focus modes (:1240) — so a keyboard user is never handed a circle they cannot read. loading and disabled both set the real attribute (:505), so the control leaves the tab order instead of pretending to be reachable, and every open rule in the stylesheet says :not(:disabled) (:1236-1244), so nothing opens behind it.",
  },
  {
    keys: ["Enter"],
    action:
      "Activates the control. This is the browser’s own behaviour on a <button> — there is no onKeyDown anywhere in ExpandableButton.tsx. Under expandOn=\"click\" activation arrives as a click and so also toggles the label (:476-483); under every other trigger handleClick bails before it touches the open state (:477), so Enter activates whatever you wired and leaves the label alone. type defaults to \"button\" (:457,:490), so a thoughtless drop into a form does not submit it.",
  },
  {
    keys: ["Space"],
    action:
      "Activates it too, on keyup, as on any button — and in click mode that activation is a click, so it toggles the label exactly as a mouse press does (:476-483), reports the change (:480) and then calls your own onClick (:482). One asymmetry worth knowing: in the pointer modes a focus only counts when the browser itself reports :focus-visible, or on a touchscreen where hover: none matches (:529-531) — the kit deliberately does not treat a programmatic .focus() as a keyboard arrival.",
  },
];

/** What the naming contract looks like when someone writes it properly. */
const RENDERED_CODE = `// The label is decoration and content at once — it is the text you
// see, and the last thing anyone reaches for when naming the control.
<ExpandableButton
  icon="Send"
  label="New message"            // also the last-resort name (:462-463)
  srLabel="Compose a new message" // wins over it, loses to aria-label
/>;

// The one trigger that exposes state: click owns the open state, so
// aria-expanded is on the button and follows it (:507). Everything a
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
          (styles.css:1182-1187), and a zero-width <C>overflow: hidden</C> box
          is unreliable across screen readers — so the whole track is{" "}
          <C>aria-hidden</C> (:436-442) and the name comes from elsewhere, in
          this order: <C>aria-label</C>, then <C>srLabel</C>, then a label that
          happens to be a string (:462-463). An <C>sr-only</C> span carries the
          result, so the control can never render nameless (:468,:562).
        </p>
        <p>
          The glyph sits in an <C>aria-hidden</C> slot too, and so does the
          loading spinner (:418-431,:550-557) — the announcement stays
          the action’s, never <C>“loading”</C>. <C>aria-expanded</C> is only set
          where the component genuinely owns the open state:{" "}
          <C>expandOn="click"</C>, <C>expandOn="always"</C>, or a controlled{" "}
          <C>expanded</C> (:306,:507). The pointer triggers do not advertise a
          state they do not hold. A styled tooltip replaces the native{" "}
          <C>title</C> rather than doubling it, and with no tooltip the native
          one falls back to the accessible name (:464,:566-572). Passing{" "}
          <C>aria-hidden</C> on the button itself trips the kit’s dev warning,
          because a focusable control hidden from assistive tech is a defect,
          not a style (:471-474 → common/a11y/warn.ts).
        </p>
        <A11yCode filename="labelling.tsx" code={RENDERED_CODE} />
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          A real <C>button</C> element, so nothing exotic is required — and{" "}
          <C>type</C> defaults to <C>"button"</C> (:457,:490), which keeps a
          thoughtless drop into a form from submitting it. There is no{" "}
          <C>onKeyDown</C> in this component, and that is the whole keyboard
          story: no arrow keys, no <C>Escape</C>, no type-ahead, because there
          is no popup to navigate — the label is text in the same button, not a
          listbox. What the keys below do is the browser’s work on a{" "}
          <C>&lt;button&gt;</C>, plus the one place the kit touches state itself:{" "}
          <C>expandOn="click"</C> (:476-483).
        </p>
        <KeyboardSupportTable bindings={KEYBOARD} />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Two strings, both the caller’s: the visible <C>label</C> and the
          announced <C>srLabel</C>. The component imports no translation hook —
          there is no <C>useKitT</C> in the file — and holds exactly one English
          literal of its own, the <C>"Expandable button"</C> that names a control
          nobody named (:468,:562). Translating only the visible label is the
          classic gap: the screen reader keeps speaking the source language,
          because that is the string you left alone.
        </p>
        <p>
          The one kit-catalogued string nearby — the spinner’s{" "}
          <C>kit.spinner.loading</C>, shipped in en/de/es/fr/pt — lives inside
          the <C>aria-hidden</C> glyph slot (:550-557), so it never
          announces either. The reveal is{" "}
          <C>grid-template-columns: 0fr → 1fr</C> (styles.css:1182-1187,:1243),
          so a longer translation runs out to its natural width instead of being
          cut off by a guessed <C>max-width</C> — but the label is{" "}
          <C>white-space: nowrap</C> (styles.css:1196), so keep translations
          short. For RTL the gap is logical,{" "}
          <C>padding-inline-start/end</C>, and <C>before</C> reverses the row
          with <C>flex-direction: row-reverse</C> (styles.css:1209-1216), so the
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
      <C>button</C> (:546) — except <C>type</C>, which the kit defaults to{" "}
      <C>"button"</C> and you can still override when you genuinely want a submit
      button (:457). Your handlers run <em>after</em> the component’s own
      bookkeeping, so wiring <C>onMouseEnter</C> or <C>onFocus</C> alongside a
      trigger does not swallow the reveal (:510-545).
    </p>
  </div>
);

export default ExpandableButtonPage;
