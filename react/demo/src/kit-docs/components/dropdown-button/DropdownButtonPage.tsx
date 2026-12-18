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
import { DropdownButtonPlayground } from "./DropdownButtonPlayground";
import EveryVariant from "./examples/EveryVariant";
import everyVariantCode from "./examples/EveryVariant.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import SplitVersusSingle from "./examples/SplitVersusSingle";
import splitVersusSingleCode from "./examples/SplitVersusSingle.tsx?raw";

/**
 * One row per prop of `DropdownButtonProps` (`DropdownButton.tsx:13-60`), in the
 * order the interface declares them, then the `ButtonProps` this control actually
 * forwards. Defaults are the destructured ones at `:62-82`, not prose.
 */
export const DROPDOWN_BUTTON_PROPS: PropDoc[] = [
  {
    name: "label",
    type: "ReactNode",
    description:
      "The primary button’s content, and its accessible name — keep it a verb (Deploy, Export). When the control is sized it is wrapped in a truncating span; otherwise it is the button’s own child (:190).",
  },
  {
    name: "options",
    type: "DropdownButtonOption[]",
    description:
      "Required. `{ value, label, description?, icon?, disabled?, danger? }` (DropdownMenu.tsx:19-25), rendered in the order given. An empty array means no caret at all — the control becomes a plain button — while `hideDropdownTriggerWhenEmpty` keeps its default (:115-117,:75).",
  },
  {
    name: "variant",
    type: 'Exclude<ButtonVariant, "clear">',
    default: '"solid"',
    description:
      "Button’s own vocabulary. `clear` is excluded by the type and coerced to `ghost` for JS callers, because a borderless split renders as text beside a mystery box (:20-27,:87-88). Both halves get the same variant (:151,:173).",
  },
  {
    name: "onPrimaryClick",
    type: "(event: MouseEvent<HTMLButtonElement>) => void",
    description:
      "The default action, on the wide button only. A caret click never reaches it — the caret stops propagation (:109-113) — and a primary click never opens the menu (:28,:104-107).",
  },
  {
    name: "onOptionSelect",
    type: "(option: DropdownButtonOption) => void",
    description:
      "Fires for an enabled row, then the menu closes (:97-100). Disabled rows are native `disabled` buttons, so they are inert rather than guarded (:497).",
  },
  {
    name: "dropdownIcon",
    type: 'ButtonProps["leadingIcon"]',
    default: '"ArrowDown"',
    description:
      "The caret glyph, as the caret button’s leading icon (:30,:67,:158). Its box is scaled by `size` (:139-145).",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "false",
    description:
      "The wrapper goes `w-full` and the main button takes `flex-1`, so the caret keeps its own width and the label absorbs the slack (:31,:73,:93,:178).",
  },
  {
    name: "split",
    type: "boolean",
    default: "true",
    description:
      "`true` gives the caret its own button with a visible seam — the main button loses its right radius, the caret its left one, and the caret takes a minimum width for the size (:32,:74,:161-162,:177). `false` collapses it to a joined icon-only trigger.",
  },
  {
    name: "hideDropdownTriggerWhenEmpty",
    type: "boolean",
    default: "true",
    description:
      "With `false`, an option-less control keeps a caret — visible but disabled, which is what `options.length === 0` does to it anyway (:33-37,:75,:117,:166).",
  },
  {
    name: "menuWidth",
    type: 'number | "trigger"',
    default: "220",
    description:
      "The popup’s width in px, or &quot;trigger&quot; to match the control. It is passed straight to `DropdownMenu` (:38,:76,:212). The menu’s own `maxHeight` is left at the component default of 288 (DropdownMenu.tsx:107).",
  },
  {
    name: "menuClassName",
    type: "string",
    description:
      "Added to the portalled menu element, not to this control (:39,:215).",
  },
  {
    name: "width",
    type: "number | string",
    description:
      "CSS width of the whole control — button and caret are one unit (:40-49). A number is px; a string rides through as a CSS length. Applied as an inline style on the wrapper only when something is actually set; unset, no style attribute appears and the label wraps naturally (:123,:198-202).",
  },
  {
    name: "maxWidth",
    type: "number | string",
    description:
      "Cap on a content-sized control (:50-54,:200). Either one set is enough to size the control, which then adds `min-w-0` to the main button and wraps the label in a truncating span (:179,:190).",
  },
  {
    name: "caretLabel",
    type: "string",
    default: 't("kit.dropdownbutton.toggle")',
    description:
      "The caret button’s accessible name (:55-59,:155). Override it per control — see Internationalization.",
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue"',
    description:
      "Destructured here so both halves are painted from the same value (:69,:152,:174). `color`, not `tone` — it is Button’s vocabulary.",
  },
  {
    name: "size",
    type: "ButtonSize",
    default: '"md"',
    description:
      "Button’s scale, and also the caret’s: the caret’s minimum width and glyph box come from per-size maps (:70,:131-145,:153).",
  },
  {
    name: "disabled",
    type: "boolean",
    description:
      "Takes out both halves: the main button directly (:72,:181), the caret through the same prop at :166 — which also disables it whenever the menu is empty.",
  },
  {
    name: "loading",
    type: "boolean",
    description:
      "A `ButtonProps` field, forwarded to the primary button with the rest (:183). Button treats it as disabled and sets `aria-busy` there (Button.tsx:166,:305,:310). Note the asymmetry the source actually has: the caret gets no `loading` of its own, so it stays clickable while the primary button is busy (:166).",
  },
  {
    name: "tooltip, tooltipPosition, tooltipDelay, tooltipDisabled",
    type: "ButtonProps",
    description:
      "Forwarded to the primary button (:183), with `tooltipDisabled` forced on while the menu is open — the popup owns the space under the trigger, and that rule wins over a caller’s `false` (:184-188).",
  },
  {
    name: "…rest",
    type: 'Omit<ButtonProps, "children" | "leadingIcon" | "trailingIcon" | "iconOnly" | "fullWidth">',
    description:
      "Spread onto the primary button and nothing else (:13-17,:183). Two exceptions: `onClick` is composed rather than replaced — yours runs, then `onPrimaryClick` (:102,:104-107) — and `className` goes to the wrapper, so it styles the control as a unit rather than the button (:71,:91-95,:197).",
  },
];

/**
 * Only bindings that exist in the two source files. The menu’s are
 * `DropdownMenu.tsx:159-164` (Escape) and `:239-267` (the arrows, Home/End,
 * Tab); everything on the trigger comes from the halves being real
 * `<button>`s (DropdownButton.tsx:148-192).
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Closed: the usual path — primary button, then caret. Open: the menu’s own
        handler intercepts it, calls <C>preventDefault</C> and closes
        (DropdownMenu.tsx:258-263); focus is then handed back to the caret
        (:207-219). The menu does not trap.
      </>
    ),
  },
  {
    keys: ["Enter", "Space"],
    action: (
      <>
        Native activation of whichever button has focus: the caret toggles the
        menu (DropdownButton.tsx:109-113), the primary button fires{" "}
        <C>onPrimaryClick</C> (:104-107), a focused row fires{" "}
        <C>onOptionSelect</C> and closes the menu — the row’s{" "}
        <C>onClick</C> hands off to <C>handleSelect</C>, which calls{" "}
        <C>onSelect</C> then <C>onClose</C> (DropdownMenu.tsx:499-502,:138-139).
      </>
    ),
  },
  {
    keys: ["ArrowDown"],
    action: (
      <>
        Next enabled row, wrapping at the end; disabled rows are skipped because
        movement walks the enabled index list (DropdownMenu.tsx:226-243).
      </>
    ),
  },
  {
    keys: ["ArrowUp"],
    action: <>Previous enabled row, wrapping at the start (:245-247).</>,
  },
  {
    keys: ["Home"],
    action: <>First enabled row (:249-252).</>,
  },
  {
    keys: ["End"],
    action: <>Last enabled row (:253-257).</>,
  },
  {
    keys: ["Escape"],
    action: (
      <>
        Closes the menu — the handler is on <C>document</C>, so it works from
        anywhere in the popup (DropdownMenu.tsx:159-164) — and focus returns to
        the caret that opened it (:207-219).
      </>
    ),
  },
];

/** The labeling pattern that works, as runnable code. */
export const RENDERED_CODE = `// The caret is a second button: name it, or five side-by-side menus
// announce "Toggle dropdown menu" five times.
<DropdownButton
  label="Deploy"
  caretLabel="Deploy options"
  options={[
    { value: "staging", label: "Staging", description: "Test environment" },
    { value: "prod", label: "Production", danger: true },
  ]}
  onPrimaryClick={deployDefault}
  onOptionSelect={(option) => deploy(option.value)}
/>`;

export const DropdownButtonPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Dropdown Button"
      description="A Button with an optional caret trigger that opens a menu. The trigger keeps the full Button language — variant, size and tone — while the menu takes its positioning from DropdownMenu, and an empty menu hides the caret entirely."
    />
    <DropdownButtonPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Every variant"
        description="All button variants at one tone and size, each with a working menu."
        code={everyVariantCode}
        filename="EveryVariant.tsx"
      >
        <EveryVariant />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="The shared control scale, solid blue."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="All 21 true colours, solid at one size."
        code={everyToneCode}
        filename="EveryTone.tsx"
      >
        <EveryTone />
      </ExampleCard>
      <ExampleCard
        title="Split versus single"
        description="Split, the default; the same control with split={false}, which still renders two buttons and only stops drawing them as two; and an empty menu, where the caret is gone."
        code={splitVersusSingleCode}
        filename="SplitVersusSingle.tsx"
      >
        <SplitVersusSingle />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The two halves announce differently on purpose. The primary button is
          just its <C>label</C>. The caret is a second, icon-only button
          (DropdownButton.tsx:148-167) named <C>caretLabel</C> or the localized{" "}
          &ldquo;Toggle dropdown menu&rdquo; (:155), carrying{" "}
          <C>aria-haspopup=&quot;menu&quot;</C> and an <C>aria-expanded</C> that
          is present in both states (:156-157) — a screen reader says
          &ldquo;collapsed&rdquo; before it ever says &ldquo;expanded&rdquo;.
          It also carries <C>data-dropdown-caret</C> (:159), the hook for an
          end-to-end test that does not want to match on a label a translator
          may rewrite.
        </p>
        <p>
          The open menu is a <C>role=&quot;menu&quot;</C> with{" "}
          <C>aria-orientation=&quot;vertical&quot;</C>, portalled to{" "}
          <C>document.body</C> (DropdownMenu.tsx:49,:464-469), of{" "}
          <C>role=&quot;menuitem&quot;</C>s that are real{" "}
          <C>
            &lt;button type=&quot;button&quot;&gt;
          </C>{" "}
          elements (:491-498). Two consequences worth knowing:{" "}
          <C>item.description</C> is a nested span inside that button
          (:524-528), so it joins the row’s <em>accessible name</em> rather than
          becoming a separate description — keep it short; and{" "}
          <C>item.disabled</C> is the native attribute (:497), so a locked row
          cannot be focused or activated instead of merely looking locked. The
          list itself has no accessible name; the relationship lives entirely on
          the caret.
        </p>
        <p>
          Only one row sits in the tab order at a time (roving{" "}
          <C>tabIndex</C>, :498), and opening moves focus to the first enabled
          row programmatically (:185-201) — a screen reader announces the row it
          lands on, so the menu does not need to be announced as a whole.
        </p>
        <A11yCode code={RENDERED_CODE} />
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          The trigger needs no wiring: both halves are buttons, so{" "}
          <Kbd>Enter</Kbd> and <Kbd>Space</Kbd> activate whatever has focus.
          Everything inside the menu is the small set below, and nothing else —
          there is no type-ahead, no <Kbd>ArrowLeft</Kbd>/<Kbd>ArrowRight</Kbd>,
          and no focus trap.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD} />
        <p>
          Pointer behaviour has its own rule worth stating: a press outside the
          menu closes it but never restores focus (DropdownMenu.tsx:148-157,
          :203-219) — if the reader clicked another control, focus stays where
          they put it. Closing by <Kbd>Escape</Kbd>, <Kbd>Tab</Kbd> or an item
          activation <em>does</em> return focus to the caret.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          This control speaks exactly one string of its own: the caret’s
          accessible name, <C>t(&quot;kit.dropdownbutton.toggle&quot;)</C>{" "}
          (DropdownButton.tsx:155), cataloged in all five built-in languages —{" "}
          <C>en.ts:379-381</C> (&ldquo;Toggle dropdown menu&rdquo;),{" "}
          <C>de.ts:347-349</C>, <C>es.ts:346-348</C>, <C>fr.ts:349-351</C>{" "}
          (&ldquo;Basculer le menu déroulant&rdquo;) and <C>pt.ts:346-348</C>.
          Everything else is caller data: <C>label</C>, every option’s{" "}
          <C>label</C> and <C>description</C>, <C>icon</C>, and an explicit{" "}
          <C>caretLabel</C> — all localize with the page.
        </p>
        <p>
          The lookup is <C>useKitT()</C> (:83), which resolves to the provider’s
          engine or the built-in English and <em>never warns</em>{" "}
          (I18nContext.tsx:119-133). A page with no <C>{"<I18nProvider>"}</C>,
          or one whose catalog lacks the key, silently ships an English caret
          in a French app — the only way to notice is to read the caret’s name.
          So pass <C>caretLabel</C> when the menu does something specific:
          &ldquo;Deploy options&rdquo; beats &ldquo;Toggle dropdown menu&rdquo;,
          and beats it five times over in a toolbar of five of these.
        </p>
        <p>
          Nothing here is direction-aware. Neither component reads{" "}
          <C>dir</C> (no <C>dir</C>, <C>rtl</C> or <C>lang</C> anywhere in the
          two files); the popup is pinned to <C>align=&quot;end&quot;</C>{" "}
          <C>side=&quot;auto&quot;</C> by this control (:206-216), which is
          geometry rather than writing direction, so in an RTL page the menu
          still opens flush to the trailing edge as it does here. Option text
          itself flows as the browser is told by the surrounding <C>dir</C>.
        </p>
      </A11yTopic>

      <A11yTopic title="Two buttons, one seam">
        <p>
          A split control is two buttons inside an <C>inline-flex items-stretch</C>{" "}
          wrapper (:91-95,:194-205), and the seam is deliberate in both
          directions: the caret’s handler calls <C>preventDefault()</C> and{" "}
          <C>stopPropagation()</C> before toggling (:109-113), so opening the
          menu never fires <C>onPrimaryClick</C> or a caller’s{" "}
          <C>onClick</C>, and the primary button’s handler never touches{" "}
          <C>setOpen</C> (:104-107). Keyboard users get two distinct stops with
          two distinct names — which is the point: they are two distinct
          actions. <C>split={false}</C> does not merge them: the caret is still
          a second button that opens the menu, still with its own left border
          (:161). What the flag drops is the main button’s right seam (:177)
          and the caret’s fixed width (:162), so the pair stops being drawn as
          two pieces — which is also why a single action with a shortcut wants
          one <C>Button</C> with a <C>leadingIcon</C>, not this.
        </p>
      </A11yTopic>
    </A11ySection>

    <PropsTable props={DROPDOWN_BUTTON_PROPS} title="DropdownButtonProps" />

    <p className="text-xs opacity-70">
      Remaining <code>ButtonProps</code> (icons, loading, corner, html type…)
      spread onto the <em>primary button only</em> (:183). The menu itself is{" "}
      <code>DropdownMenu</code> — a separate component with its own page —
      teleported to <code>document.body</code> and anchored to the control.
    </p>
  </div>
);

export default DropdownButtonPage;
