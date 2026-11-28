import React from "react";
import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { VariablePickerPlayground } from "./VariablePickerPlayground";
import Basics from "./examples/Basics";
import basicsCode from "./examples/Basics.tsx?raw";
import SecretsAndMissing from "./examples/SecretsAndMissing";
import secretsCode from "./examples/SecretsAndMissing.tsx?raw";
import Docked from "./examples/Docked";
import dockedCode from "./examples/Docked.tsx?raw";

export const VariablePickerPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Variable Picker"
      description="A card the page renders — a header, a search box and one tab per group, whose rows are plain buttons that hand the whole variable back to onSelect. Nothing is portaled and nothing opens itself: the caller decides when the card exists, and the card owns its search term, its active tab and its counts."
    />

    <VariablePickerPlayground />

    <PropsTable
      props={[
        {
          name: "groups / onSelect",
          type: "SmartVariableGroup[] / (variable: SmartVariable) => void",
          description:
            "Both required, and they are the whole contract. One group is one tab (VariablePicker.tsx:198); `onSelect` receives the built `SmartVariable`, token included, so the caller decides where it lands (VariablePicker.tsx:114). The definitions are rebuilt every render by `groupToVariables`, which copies key, label, description, value, defaultValue and secret — and drops the definition’s `runtime` flag (smartVariables.ts:133), so a `resolve` can only ever answer `resolved` or `missing` unless the app re-derives that state from the name.",
        },
        {
          name: "groups[].variables[]",
          type: "SmartVariableDefinition[]",
          description:
            "`key` is the third segment of the token and `label` falls back to it, which is why a definition with no label still has a name — `label || name` (VariablePicker.tsx:134). `type: &quot;env&quot;` is what puts `ENV` on the badge instead of `VAR`. `value` is the concrete value when the caller already knows it, and a definition without one is what a resolver gets to call missing.",
        },
        {
          name: "groups[].tone / groups[].emptyMessage",
          type: "TrueColor / string",
          description:
            "A group’s hue is the row’s hue: it is passed down as the row’s tone (VariablePicker.tsx:238) and decides the focus ring a tabbed-to row wears. A group naming no tone falls back to the picker’s `tone`. `emptyMessage` overrides both of the kit’s own empty sentences for that one tab; the caller’s string wins over the search run dry sentence too.",
        },
        {
          name: "onClose",
          type: "() => void",
          description:
            "Optional, and the only prop that arms anything. With it the header gains its close button (VariablePicker.tsx:330) and the card answers `Escape`; without it the header is a title and nothing else and `Escape` is inert, because the handler asks for `onClose` before it asks for anything (VariablePicker.tsx:258). There is no `open` prop — the card exists while the page renders it.",
        },
        {
          name: "resolve",
          type: "SmartVariableResolver",
          description:
            "Absent, a row is its label, its description and its token badge. Present, every row gains a trailing value span (VariablePicker.tsx:136): a `secret` prints the literal `••••••` whatever the resolution said, an empty value prints an em dash, and `missing` is painted rose — the only alarm colour in the component (VariablePicker.tsx:140). A `runtime` resolution is accepted and renders like a resolved one here; nothing else in the kit treats the two apart.",
        },
        {
          name: "title",
          type: "string",
          description:
            "The header’s words, defaulting to `kit.variablepicker.title` — `Insert variable` (VariablePicker.tsx:281). It is an `h3` with no `aria-level` argument and no role, so it names the card visually only: the card itself carries no `aria-labelledby`.",
        },
        {
          name: "initialSearch",
          type: "string",
          description:
            "For a card opened by typing, and a mount-time seed on both sides: it opens the picker’s own search state (VariablePicker.tsx:179) and it is the text the box is created with (SearchBar.tsx:173). Changing it on a card that is already open is not a re-seed — the box keeps whatever the reader is holding, and the list is filtered by the search bar’s own debounced search callback rather than by this prop — so a page that opens the card on a different word mounts a fresh one. This stage does exactly that: the card is keyed on this control.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '"blue"',
          description:
            "The accent: the tabs’ active colour and hover, the search box’s focus border and ring, and the focus ring of a row whose group names no hue (VariablePicker.tsx:105). It is deliberately not the row wash — see `optionHoverTone` — and it is not the token badge either, which is the fallback blue pill on every card.",
        },
        {
          name: "optionHoverTone",
          type: "OptionRowTone",
          description:
            "`TrueColor`, or `&quot;selected&quot;` — which means “the hue this row already wears”, i.e. its group’s tone, or the picker’s (Theme.ts:1846). Unset keeps the neutral `POPUP_ROW_WASH` blend (Theme.ts:1773): the list doctrine that a per-group hue riding a row would read as selection across a menu. Setting it is the caller overruling that on purpose.",
        },
        {
          name: "inputFillTone",
          type: "TrueColor",
          description:
            "The hue of the *search box’s* fill, for when it should disagree with `tone`. It is not the card’s fill — that is `variant` and `panelTone` — and the component needs both words because it is a card holding a field (VariablePicker.tsx:289).",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '"md"',
          description:
            "The scale of the search field only — its text size, padding and leading icon, through the shared field scale (SearchBar.tsx:289, Theme.ts:975). Match it to the control that opened the picker so the two do not look like different widgets stacked on each other. The rows, tabs and header do not scale with it.",
        },
        {
          name: "variant",
          type: "SurfaceVariant",
          default: '"elevated"',
          description:
            "The card’s own surface. A glass variant is inherited by the search box, because an input inside glass is glass (VariablePicker.tsx:293). Standalone callers pick one; composites resolve their `&quot;auto&quot;` through the field mapping and hand over the winner.",
        },
        {
          name: "panelTone",
          type: '"auto" | SurfaceTone',
          default: '"auto"',
          description:
            "The tint of the card itself, which is a different decision from `inputFillTone`. `&quot;auto&quot;` is not a guess at the caller’s colour: it resolves to `PANEL_TONE_FOR_FIELD`, which is `none` (Theme.ts:1633), so the default card is untinted whatever `tone` says. Panel paints the truth of both into `data-variant` and `data-tone`.",
        },
        {
          name: "corner / raisedSurface",
          type: 'SurfaceCorner | "auto" / boolean',
          default: '"auto" / false',
          description:
            "The card’s radius on the shared scale, where the token is a step on a scale and not a Tailwind class: `rounded-md` is what a caller writes and `rounded-2xl` is what the card wears (Theme.ts:1515). `&quot;auto&quot;` asks the theme’s container corner, which under the default theme is that same step — so the card and a Panel beside it agree without either naming a radius. `raisedSurface` forces at least the first nested-panels depth step, so a tinted card survives a background of the same tone.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Merged onto the card and nowhere else (VariablePicker.tsx:277). The header, the search box, the tabs and the rows are built inside it and none of them take a class from the caller — which is also why there is no way to name the card or its search box for a screen reader from outside.",
        },
      ]}
    />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="The two props that are the whole contract"
        description="`groups` and `onSelect`, with the token appended to a value the page already holds. `onSelect` is handed the built variable rather than a key, so the caller never has to re-derive the token it is about to insert. No `onClose` here: the page owns the button that mounts the card, so the header has nothing to close and `Escape` stays inert."
        code={basicsCode}
        filename="Basics.tsx"
      >
        <Basics />
      </ExampleCard>
      <ExampleCard
        title="Values, secrets and the variable nobody can answer"
        description="One resolver, three outcomes. A name the page knows prints its value; a name only the runtime will answer prints the caller’s string in the same neutral ink; a name with nothing behind it prints an em dash in rose. The secret is masked by the component itself, so even the unresolved one shows dots rather than a dash — and the group hues show up on the row’s focus ring, not on its badge."
        code={secretsCode}
        filename="SecretsAndMissing.tsx"
      >
        <SecretsAndMissing />
      </ExampleCard>
      <ExampleCard
        title="Opened by typing"
        description="The flow the component was built for: a word is already in progress, so the card opens with it in the box. `initialSearch` seeds the filter on open and the reader keeps editing from there; `title` renames the header for this call site alone; `onClose` is what makes the header button and the `Escape` ladder work. `optionHoverTone=&quot;selected&quot;` lets each group’s hue wash its own rows — the overrule, made deliberately."
        code={dockedCode}
        filename="Docked.tsx"
      >
        <Docked />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The card is a <C>&lt;section&gt;</C> with no <C>role</C>, no{" "}
          <C>aria-modal</C> and no accessible name of its own — there is no{" "}
          <C>aria-label</C> prop to give it one, and <C>title</C> only writes the{" "}
          <C>h3</C> (VariablePicker.tsx:281). A page that mounts this as a real dialog has
          to supply the dialog semantics around it; the kit offers none. What the card does
          carry is Panel’s <C>aria-busy</C>.
        </p>
        <p>
          The search box is a bare <C>input[type=&quot;text&quot;]</C> whose only words are
          its placeholder (SearchBar.tsx:341). A placeholder is a hint, not a name, so the
          box is announced as an unnamed edit field with <C>Search variables...</C> read as
          a prompt — the one place on this page where a prop could not help: the
          placeholder is fixed to <C>kit.variablepicker.searchPlaceholder</C> and is not
          overridable (VariablePicker.tsx:297).
        </p>
        <p>
          A row is a plain <C>button</C> (VariablePicker.tsx:112), so it has no{" "}
          <C>role=&quot;option&quot;</C>, no <C>aria-selected</C> and nothing to leave a
          cursor stranded on — and its name is everything inside it read in one breath:
          label, resolved value, description and the token badge. The value span carries no
          label of its own either, so a secret is read as its mask’s bullet characters
          rather than as “hidden”. The tab badges are not <C>aria-hidden</C>, which is the
          good half of the same pattern: a tab announces its group and its count together.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Three parts answer the keyboard and only one of them belongs to this component.
          The card answers <C>Escape</C>, and only with <C>onClose</C> wired
          (VariablePicker.tsx:257). The search box answers it first: while the box holds
          text the key clears it and lets the event go on up (SearchBar.tsx:254), so the
          card closes on the <Em>second</Em> Escape, not the first. The tab strip is the
          kit’s <C>Tabs</C>: a roving tabindex with arrow selection, wrapping at the ends
          (Tabs.tsx:430). Rows are buttons, so activation is the browser’s.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Escape"],
              action: (
                <>
                  box empty, closes the card through <C>onClose</C>; box holding text,
                  empties the box instead — the card’s handler runs second
                </>
              ),
            },
            {
              keys: ["Enter"],
              action: (
                <>
                  in the search box, runs the search now instead of waiting out the debounce
                  (SearchBar.tsx:257)
                </>
              ),
            },
            {
              keys: ["ArrowRight"],
              action: <>selects the next tab, wrapping at the end</>,
            },
            {
              keys: ["ArrowDown"],
              action: <>the other key for the same move, so a vertical reader is not stranded</>,
            },
            {
              keys: ["ArrowLeft"],
              action: <>selects the previous tab, wrapping at the start</>,
            },
            {
              keys: ["ArrowUp"],
              action: <>the other key for that move</>,
            },
            {
              keys: ["Home"],
              action: <>jumps to the first tab</>,
            },
            {
              keys: ["End"],
              action: <>jumps to the last tab</>,
            },
          ]}
        />
        <p>
          Focus order is the document’s: the header’s close button when <C>onClose</C> is
          wired, the search box, the one tab that carries <C>tabIndex=&quot;0&quot;</C>{" "}
          (Tabs.tsx:618), then every row of the open panel. Nothing traps it, and inactive
          groups’ panels stay in the document hidden rather than unmounted, so a reader
          that ignores <C>hidden</C> can still walk a group it is not on.
        </p>
      </A11yTopic>

      <A11yTopic title="Contrast">
        <p>
          Two colours carry meaning here and both are chosen to be noticed. A{" "}
          <C>missing</C> resolution is <C>text-rose-500</C> on the card’s own background,
          and it is the only state the component paints in colour at all
          (VariablePicker.tsx:140); everything else in a row is surface ink from{" "}
          <C>useSurfaceText</C>, which is why the same card reads correctly on a{" "}
          <C>variant=&quot;glass&quot;</C> panel without a single literal colour in this
          file.
        </p>
        <p>
          Hover is a whisper by contract: <C>hover:bg-neutral-900/5</C> in light,{" "}
          <C>dark:hover:bg-neutral-100/10</C> in dark (Theme.ts:1771) — 5 % and 10 % alpha,
          deliberately not a step, and it lightens in dark rather than darkening further.{" "}
          <C>optionHoverTone</C> is the caller’s licence to raise that to a hue, and the
          toned blend keeps the same ladder at <C>-500/15</C> and <C>-500/20</C>
          (Theme.ts:1800) rather than inventing one.
        </p>
        <p>
          What colour does <Em>not</Em> do is carry the tab selection: the active tab is
          also the only one with <C>aria-selected=&quot;true&quot;</C> and a real tab stop,
          so the hue is a redundancy, not the cue. The token badge is the one element that
          ignores every hue prop — always the fallback blue soft pill from{" "}
          <C>getPillColorClasses</C> (SmartVariableParts.tsx:68), which is dark-mode safe
          but means a blue card and its badges are the same colour by construction. Badge
          digits are <C>text-[10px]</C> with <C>tabular-nums</C>: small, but never
          proportional and never the only copy of the count.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Six strings live in the kit catalogues (<C>en</C>, <C>de</C>, <C>fr</C>,{" "}
          <C>es</C>, <C>pt</C>) under <C>kit.variablepicker.*</C>: <C>title</C>,{" "}
          <C>searchPlaceholder</C>, <C>noMatches</C> (with a <C>{"{term}"}</C>),{" "}
          <C>noGroupVariables</C> (with <C>{"{label}"}</C>), <C>noVariables</C> and{" "}
          <C>close</C>. A German page gets <C>Variable einfügen</C>,{" "}
          <C>Variablen durchsuchen...</C>, <C>{"Nichts entspricht „region“."}</C>,{" "}
          <C>Keine Environment-Variablen.</C>, <C>Keine Variablen verfügbar.</C> and{" "}
          <C>Schließen</C> with nothing to translate by hand. The clear button is not
          this component’s string: it comes from <C>kit.searchbar.clearAria</C>, so it
          follows the search bar’s catalogue rather than the picker’s.
        </p>
        <p>
          Three visible things are deliberately not catalogued. The <C>VAR:</C> and{" "}
          <C>ENV:</C> badge prefixes stay as they are in every language because they echo
          the token’s own grammar, <C>{"{{ var::app::REGION }}"}</C> (SmartVariableParts.tsx:82);
          the em dash that stands for “declared, no value” is a literal character, not a
          word (VariablePicker.tsx:143); and the group’s label in{" "}
          <C>noGroupVariables</C> is lower-cased by the component before it is interpolated
          (VariablePicker.tsx:229). That last one is the caller’s word, so it is the
          caller’s problem — but it is worth knowing that <C>{"Keine drafts-Variablen."}</C>{" "}
          arrives with whatever case the app wrote into <C>label</C> taken off it.
        </p>
        <p>
          The card is positioned by its own container and inherits the document’s
          direction: nothing in it is <C>ltr</C>-pinned, so in{" "}
          <C>dir=&quot;rtl&quot;</C> the header flips its close button to the other edge,{" "}
          <C>ml-auto</C> moves the value span to the row’s trailing side, and the token
          keeps its own left-to-right order because a token is not prose.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

/** The page's own voice for a word no catalogue holds. */
const Em = ({ children }: { children: React.ReactNode }) => (
  <em className="italic">{children}</em>
);

export default VariablePickerPage;
