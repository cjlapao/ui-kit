import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import type { KeyboardBinding } from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { SmartInputPlayground } from "./SmartInputPlayground";
import EnvironmentConfig from "./examples/EnvironmentConfig";
import environmentConfigCode from "./examples/EnvironmentConfig.tsx?raw";
import MissingVariables from "./examples/MissingVariables";
import missingVariablesCode from "./examples/MissingVariables.tsx?raw";
import CustomResolver from "./examples/CustomResolver";
import customResolverCode from "./examples/CustomResolver.tsx?raw";
import Surfaces from "./examples/Surfaces";
import surfacesCode from "./examples/Surfaces.tsx?raw";
import ReadonlyTwin from "./examples/ReadonlyTwin";
import readonlyTwinCode from "./examples/ReadonlyTwin.tsx?raw";

/**
 * The value and the rules that turn its tokens into something. Everything here
 * is about the string itself; the next table is about the box it is typed into
 * and the third about the card the `+` button opens.
 */
export const VALUE_PROPS = [
  {
    name: "value / onChange",
    type: "string / (value: string) => void",
    description:
      "Always controlled — the plain string in, the whole plain string back out on every keystroke and every insertion. Tokens live inside it as `{{ var::group::NAME }}` text; the kit never stores a second copy, and there is no uncontrolled form of the component.",
  },
  {
    name: "groups",
    type: "SmartVariableGroup[]",
    default: "[]",
    description:
      "The taxonomy is entirely the caller&rsquo;s: a group&rsquo;s `id` becomes the token&rsquo;s middle segment, so a group `deploy` yields `{{ var::deploy::REGION }}`. Each group is one tab in the picker; with no groups the picker opens to its own empty line.",
  },
  {
    name: "resolve",
    type: "SmartVariableResolver",
    description:
      "Turns a token into `{ value, state }` where `state` is `resolved`, `runtime` or `missing`. Defaults to a lookup over `groups` — value, then defaultValue, then runtime, then missing. The type always answers: a resolver that returns `undefined` does not typecheck, so the missing case is a returned state, not an absence.",
  },
  {
    name: "defaultViewMode",
    type: '"token" | "value"',
    default: '"token"',
    description:
      "Which view the preview opens in. It seeds the component&rsquo;s own state and is then read no more — the eye button owns the view from the first render, so changing this prop on a mounted field does nothing; the playground remounts the field to show it. The button&rsquo;s icon names the way out, an open eye in token view and a closed one in value view. Values mode masks a `secret` variable as six bullets.",
  },
  {
    name: "autocomplete",
    type: "boolean",
    default: "true",
    description:
      "Typing the two opening braces in edit mode opens the picker filtered to what you type next, and inserting replaces that partial token instead of stacking a second pair of braces. Off, the braces are ordinary text and only the button opens the picker.",
  },
  {
    name: "flagMissing",
    type: "boolean",
    default: "true",
    description:
      "Tokens naming no declared variable get rose dashed badges and a counted rose badge. A variable that is declared but has no value yet is the softer, separate state — amber, and not counted. Off, nothing is marked and no badge is rendered, count or otherwise.",
  },
  {
    name: "placeholder",
    type: "string",
    default: "none — the playground opens with a line of its own",
    description:
      "Shown in the edit field, italic in the empty preview (which otherwise says the translated “Empty”), and third in the preview button&rsquo;s naming chain: `aria-label`, then the placeholder, then the translated “Edit value”.",
  },
  {
    name: "aria-label",
    type: "string",
    default: "none — the playground opens with a name of its own",
    description:
      "The first link in the preview button&rsquo;s accessible name — and the field&rsquo;s name verbatim, with no fallback: leave it out and the preview is named while the textbox you type into is unlabelled, since a placeholder is not an accessible name. It names those two only; the icon buttons beside them carry their own translated names and no prop overrides those.",
  },
] as const;

/** The box the value is typed into. */
export const FIELD_PROPS = [
  {
    name: "multiline / rows",
    type: "boolean / number",
    default: "false / 4",
    description:
      "A textarea instead of a single-line field, with the platform scrollbar thinned and given a gutter so it does not touch the button column. `rows` only means something to the textarea. Tokens stay editable as plain text either way.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "The preview drops to `tabIndex={-1}` and answers no click, neither button opens, and the whole box goes to 60% opacity. It is not `aria-disabled`, and there is no field-level state on the wrapper to read.",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "The shared five-step scale, `xs` through `xl`, from the same padding table as the `Input`, `Textarea` and `SearchBar` beside it: the field&rsquo;s padding and text size come from it, and so does the size the two buttons ask for. The honest limit is that the icon step stops climbing at `md` — above it a bigger field keeps the same buttons. It was a local three-step scale whose padding matched none of them.",
  },
  {
    name: "className",
    type: "string",
    description:
      "Lands on the bordered box the kit draws itself, next to its own flex and transition classes. Under `variant=\"gradient\"` that box is still the inner one — the glow wrapper is a separate span the class never reaches.",
  },
] as const;

/** The surface the field wears and the card the picker is drawn in. */
export const SURFACE_PROPS = [
  {
    name: "variant / tone",
    type: "InputVariant / TrueColor",
    default: '"flat" / "blue"',
    description:
      "The shared input surfaces — `glass` really blurs, `gradient` really glows — and the accent for the focus border and ring (through the shared field tokens, so it survives on all 21 tones), the eye and `+` buttons, the tabs and the glow. Badges are the exception: a token wears its own group&rsquo;s `tone`, falling back to blue, so a rose field can still hold green tokens. `tone` has no parameter default — an explicit blue is told apart from silence, which is what lets `glass` tint only when asked.",
  },
  {
    name: "inputFillTone",
    type: "TrueColor",
    default: "unset — the variant paints its own fill",
    description:
      "The hue the field&rsquo;s fill wears when it should disagree with `tone` — focus border, ring, icons, the glow and `ghost`&rsquo;s hover rim keep following `tone`, so a rose-filled field still focuses blue. Pass `neutral` for the variant&rsquo;s own resting fill: `none` is not a member of `TrueColor`, whatever the comment above the prop says. Under `underline` it is an honest no-op, because that variant paints no box to fill. The field&rsquo;s fill only: the picker card is `panelTone`&rsquo;s and `panelVariant`&rsquo;s, and its rows keep `tone`.",
  },
  {
    name: "corner",
    type: "SurfaceCorner",
    default: '"auto"',
    description:
      "The field&rsquo;s radius on the shared corner scale. `auto` is the theme&rsquo;s control corner — one step looser than the container default, so the control sits proud of its card; an explicit token replaces it, glass fills and tone-tinted ghost surfaces included.",
  },
  {
    name: "glowIntensity / gradientFrom / gradientTo",
    type: "GlowIntensity / string",
    default: '"subtle" / the tone&rsquo;s 600 → 400 shades',
    description:
      "The two-lobe focus halo of the `gradient` variant, identical to `Input`, `Textarea` and `SearchBar`. The halo is a span with an inline `box-shadow` marked `aria-hidden`, and its opacity is driven by the wrapper&rsquo;s own focus state, not by the field&rsquo;s.",
  },
  {
    name: "panelVariant",
    type: '"auto" | SurfaceVariant',
    default: '"auto"',
    description:
      "The picker card&rsquo;s surface. `auto` follows the field through `SURFACE_VARIANT_FOR_FIELD` — a glass field gets a glass picker, a flat field an outlined card — and an explicit choice overrules. Inside a glass card the picker&rsquo;s own search box goes glass with it.",
  },
  {
    name: "panelTone",
    type: '"auto" | SurfaceTone',
    default: '"auto"',
    description:
      "The picker card&rsquo;s tint. `auto` resolves to `PANEL_TONE_FOR_FIELD`, which is `none` — a toneless card, not a neutral-tinted one — while the header text, the tabs and the rows keep `tone`.",
  },
  {
    name: "panelCorner",
    type: "SurfaceCorner",
    default: '"auto"',
    description:
      "The picker card&rsquo;s radius. `auto` resolves to the theme&rsquo;s container corner, so the ladder holds: the card stays one step tighter than the field poking out of it. An explicit token overrules.",
  },
] as const;

const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab", "Shift+Tab"],
    action:
      "Reaches the preview, then the eye button (only while the value holds tokens) and the + trigger; editing swaps the preview for the field. With the card open, Tab walks on into it — the search box, the tablist, then the rows. Nothing is in the tab order while disabled.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "On the preview, opens the field and moves focus into it — the only two keys the preview answers. On a picker row, an ordinary <button>, inserts that token, closes the card and returns focus to the field with the caret after the token rather than at the end of the value.",
  },
  {
    keys: ["Enter", "in the picker&rsquo;s search box"],
    action:
      "Runs the search at once instead of waiting for its debounce. Enter in the value field itself does nothing: the field is not in a form and there is no commit key — blur is what ends the edit.",
  },
  {
    keys: ["{", "{", "typed in the field"],
    action:
      "With autocomplete on, opens the card filtered to what you type next, and inserting replaces that partial token instead of stacking a second pair of braces. A newline, another brace, or any character a name cannot hold ends the token and closes the card again.",
  },
  {
    keys: ["Escape", "in the field"],
    action:
      "The only key the field itself answers, and only while the card is open: it closes the card and leaves the edit going.",
  },
  {
    keys: ["Escape", "in the search box"],
    action:
      "Empties the query first — SearchBar&rsquo;s handler runs ahead of the card&rsquo;s ladder, which defers while the box holds text — and the next one closes the card.",
  },
  {
    keys: ["Arrow", "Home", "End", "on a tab"],
    action:
      "Next group, previous group, first, last, wrapping around: the tablist&rsquo;s own handler. That is the only arrow-key grid in the path — not in the value, and not in the list of rows.",
  },
];

const PICKER_DOM = [
  "// The trigger publishes the open state and the card it opens.",
  '<button aria-label="Insert variable" aria-expanded={open} aria-controls={pickerId} />',
  "",
  "// The card is a portal div holding that id, with a Panel inside it: a",
  "// section with a real h3, a search input named by nothing but its",
  "// placeholder, one tab per group and rows that are ordinary buttons. It",
  "// declares no role, so it is not a listbox and nothing points at it with",
  "// aria-activedescendant.",
  "<div id={pickerId}>",
  "  <Panel>",
  "    <h3>Insert variable</h3>",
  "    <button>Deploy</button>",
  '    <button>Region <code>REGION</code> <Badge>{"{{ var::deploy::REGION }}"}</Badge></button>',
  "  </Panel>",
  "</div>",
].join("\n");

export const SmartInputPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Smart Input"
      description={`A value that can embed variable tokens — picker insertion, token/value preview and a read-only SmartValue twin.`}
    />
    <SmartInputPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Environment config"
        description="The canonical case: caller-owned variable groups, a URL built from tokens, and the read-only twin below it. Press + to insert, or type the two opening braces to autocomplete."
        code={environmentConfigCode}
        filename="EnvironmentConfig.tsx"
      >
        <EnvironmentConfig />
      </ExampleCard>
      <ExampleCard
        title="Missing variables"
        description="A runtime variable that only resolves when the thing runs, and an unknown name that is flagged and counted in the missing badge."
        code={missingVariablesCode}
        filename="MissingVariables.tsx"
      >
        <MissingVariables />
      </ExampleCard>
      <ExampleCard
        title="Custom resolver"
        description="Product rules — a build id, the flags enabled for this run — live in a caller-supplied resolver rather than in the groups. A resolver always answers, so the unknown name is answered as missing."
        code={customResolverCode}
        filename="CustomResolver.tsx"
      >
        <CustomResolver />
      </ExampleCard>
      <ExampleCard
        title="The six field surfaces"
        description="One value across every InputVariant, so the shared recipe can be read side by side: glass really blurs, gradient really glows, and underline has no box to paint a fill into."
        code={surfacesCode}
        filename="Surfaces.tsx"
      >
        <Surfaces />
      </ExampleCard>
      <ExampleCard
        title="The read-only twin"
        description="SmartValue draws the same string as badges without ever owning it: the toggle appears only when asked for, a secret stays masked in values mode, and nothing here can be typed into."
        code={readonlyTwinCode}
        filename="ReadonlyTwin.tsx"
      >
        <ReadonlyTwin />
      </ExampleCard>
    </section>

    <PropsTable title="The value and its resolver" props={[...VALUE_PROPS]} />
    <PropsTable title="The field you type into" props={[...FIELD_PROPS]} />
    <PropsTable title="The surface and the picker card" props={[...SURFACE_PROPS]} />

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          At rest the control is one <C>role="button"</C> preview — named by{" "}
          <C>aria-label</C>, falling back to the placeholder, then to the
          translated <em>Edit value</em> — so a screen reader meets a named
          control rather than an unlabelled blob of badges. Inside it the badges
          are plain spans: <C>VAR:REGION</C> is read as literal text, the{" "}
          <C>!</C> flag is <C>aria-hidden</C>, and what distinguishes a typo from
          an unset value lives only in a <C>title</C> —{" "}
          <C>{`{token} — no such variable`}</C> against{" "}
          <C>{`{token} — no value`}</C>. That is the honest gap: neither state is
          announced, and the counted rose badge is a styled <C>span</C> with a{" "}
          <C>title</C>, not a live region. There is no <C>role="status"</C>, no{" "}
          <C>aria-live</C> and no <C>aria-invalid</C> anywhere in the component,
          and the field is <C>disabled</C> by attribute, never by{" "}
          <C>aria-disabled</C>.
        </p>
        <p>
          The second gap is the edit field: it takes <C>aria-label</C>{" "}
          <em>verbatim, with no fallback</em>. Leave the prop out and the preview
          is named while the textbox you are actually typing into is unlabelled,
          because a placeholder is not an accessible name. The eye and <em>+</em>{" "}
          buttons are named from the catalogue, and <em>+</em> publishes{" "}
          <C>aria-expanded</C> and <C>aria-controls</C> while the card is open.
          The card itself is not a listbox: it declares no <C>role</C>, is not{" "}
          <C>aria-modal</C>, traps nothing, and no <C>aria-activedescendant</C>{" "}
          points into it — its rows are buttons and Tab is the only way in. The
          card&rsquo;s own search box is named by nothing but its{" "}
          <C>placeholder</C>: the picker hands the shared <C>SearchBar</C> a{" "}
          <C>placeholder</C> and no <C>aria-label</C>, so the field that filters
          the list is announced as an unlabelled text box.
        </p>
        <A11yCode code={PICKER_DOM} filename="rendered-dom.tsx" />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          Two things own the pointer instead of the keyboard: a{" "}
          <C>mousedown</C> outside both the field and the card dismisses them,
          and a keyboard move to some other focusable element does the same —
          clicking the card&rsquo;s own chrome never closes it, because a null{" "}
          <C>relatedTarget</C> is not read as focus leaving. The card is placed
          by measurement and repositioned on any capture-phase scroll or a resize
          while it is open, flipping above the field when there is not{" "}
          <C>420px</C> of room under it.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD} />
        <p>
          What is deliberately absent: the field answers no arrow key, no{" "}
          <C>Home</C> or <C>End</C> and no delete shortcut, and there is no
          roving focus to walk — the rows are reached with <C>Tab</C> and chosen
          with <C>Enter</C>. Nothing commits on <C>Enter</C> either: the edit ends
          when focus leaves.
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Twelve strings ride <C>kit.smartinput.*</C> — <C>showValues</C> “Show
          values” and <C>showTokens</C> “Show tokens” on the eye button,{" "}
          <C>insertVariable</C> “Insert variable” on the trigger,{" "}
          <C>editValue</C> “Edit value” on the unnamed preview, <C>empty</C>{" "}
          “Empty” in the blank preview, and the two real ICU plurals{" "}
          <C>missing</C> (“1 missing” / “2 missing”) and <C>couldNotResolve</C>{" "}
          that make the counted badge — German gives them the dual plural{" "}
          <C>1 fehlt</C> / <C>2 fehlen</C>. The badge&rsquo;s own five are{" "}
          <C>notFound</C>, <C>emptyValue</C>, <C>noSuchVariable</C>,{" "}
          <C>noValue</C> and <C>resolvesTo</C>. The picker&rsquo;s six ride{" "}
          <C>kit.variablepicker.*</C>: its title, its search placeholder, the two
          empty lines and the close button&rsquo;s name. Five locales — English,
          German, Spanish, French, Portuguese — byte-parity tested, and no prop
          overrides any of them: <C>placeholder</C> can replace the empty preview
          and <C>aria-label</C> the preview&rsquo;s name, but neither reaches the
          toggle, the trigger, the badge or the picker chrome.
        </p>
        <p>
          What deliberately stays put: the <C>VAR:</C> and <C>ENV:</C> prefixes on
          each badge, which echo the token grammar (<C>var::…</C>) rather than
          prose, the <C>!</C> flag glyph, and the six-bullet secret mask — a
          masked value is the same six characters in every locale.
        </p>
        <p>
          One gap worth knowing before a locale test points at the read-only twin:{" "}
          <C>SmartValue</C>&rsquo;s toggle passes the two English literals{" "}
          <em>Show values</em> and <em>Show tokens</em> straight to its icon
          button instead of reading <C>showValues</C> and <C>showTokens</C>, so
          the field&rsquo;s eye follows the locale and the twin&rsquo;s does not.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default SmartInputPage;
