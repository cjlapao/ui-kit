import { PageHeader } from "../../shared/PageHeader";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardBinding,
  KeyboardSupportTable,
  PropsTable,
  PropDoc,
} from "../../shared/A11ySections";
import { ExampleCard } from "../../shared/ExampleCard";
import { SearchBarPlayground } from "./SearchBarPlayground";
import Toolbar from "./examples/Toolbar";
import toolbarCode from "./examples/Toolbar.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import GlowIntensities from "./examples/GlowIntensities";
import glowIntensitiesCode from "./examples/GlowIntensities.tsx?raw";
import CustomGlow from "./examples/CustomGlow";
import customGlowCode from "./examples/CustomGlow.tsx?raw";
import ManualSearch from "./examples/ManualSearch";
import manualSearchCode from "./examples/ManualSearch.tsx?raw";
import InGlassPanel from "./examples/InGlassPanel";
import inGlassPanelCode from "./examples/InGlassPanel.tsx?raw";
import Loading from "./examples/Loading";
import loadingCode from "./examples/Loading.tsx?raw";

/* -------------------------------------------------------------------------- *
 * Search Bar
 *
 * A debounced text field with one output. Everything the page claims comes from
 * react/src/components/SearchBar.tsx, including the parts that surprise people:
 * the empty query that goes out on mount, the duplicate that goes out when the
 * last character is deleted, and the loading state that mutes nothing.
 * -------------------------------------------------------------------------- */

export const SEARCH_BAR_PROPS: PropDoc[] = [
  {
    name: "onSearch",
    type: "(query, signal?) => void",
    description: (
      <>
        The bar&rsquo;s only output, and the only required prop
        (<C>SearchBar.tsx:70</C>, called at <C>:199</C> and <C>:203</C>). Debounced while{" "}
        <C>autoSearch</C> is on, immediate on <Kbd>Enter</Kbd>. The query is{" "}
        <em>trimmed</em> before it reaches you (<C>:197</C>), and an emptied field sends{" "}
        <C>&#123;&#34;&#34;&#125;</C> with no signal at all (<C>:198-201</C>). A non-empty
        query arrives with an <C>AbortSignal</C> that the bar aborts when a newer query
        replaces it — pass it to <C>fetch</C> and stale results cannot land on top of fresh
        ones. Two behaviours worth knowing before you wire a counter to it: with{" "}
        <C>autoSearch</C> on and the field empty the bar sends <C>onSearch(&#34;&#34;)</C>{" "}
        once when it mounts (<C>:212-214</C>), and deleting the final character sends it{" "}
        <em>twice</em> — once from the keystroke (<C>:231-234</C>) and once from the effect
        that sees the same empty value (<C>:212-214</C>).
      </>
    ),
  },
  {
    name: "onClear",
    type: "() => void",
    description: (
      <>
        Fires from the clear button, from <Kbd>Escape</Kbd>, and from <C>shouldClear</C>{" "}
        (<C>SearchBar.tsx:242</C>). Focus is returned to the field either way (<C>:243</C>),
        so a reader can type the next query without reaching for the mouse. Emptying the
        field by hand is the one path that fires <C>onSearch(&#34;&#34;)</C> and not{" "}
        <C>onClear</C>.
      </>
    ),
  },
  {
    name: "shouldClear",
    type: "boolean",
    default: "false",
    description: (
      <>
        Empties the field from outside. It is a flag the parent owns, not an event: the bar
        clears whenever it is truthy and its dependencies change (<C>:246-250</C>), so leaving
        it <C>true</C> keeps the field empty no matter what a reader types. Set it back to{" "}
        <C>false</C> when the reset is done.
      </>
    ),
  },
  {
    name: "debounceMs",
    type: "number",
    default: "400",
    description: (
      <>
        The gap between the last keystroke and the query (<C>:142</C>, <C>:218-223</C>). Only
        the most recent keystroke&rsquo;s value survives: each change clears the timer and
        aborts the in-flight signal (<C>:211</C>). It is a wait, not a rate limit — the clock
        restarts on every character, so continuous typing never fires until the reader stops.
      </>
    ),
  },
  {
    name: "autoSearch",
    type: "boolean",
    default: "true",
    description: (
      <>
        On, the field searches as it is typed; off, only <Kbd>Enter</Kbd> fires a non-empty
        query (<C>:206-209</C>). The gate is on the timer, not on the field: deleting to empty
        still reports the empty query even with <C>autoSearch={"&#123;false&#125;"}
        </C>, because that call sits in the keystroke handler (<C>:231-234</C>).
      </>
    ),
  },
  {
    name: "placeholder",
    type: "string",
    default: "translated (kit.searchbar.placeholder)",
    description: (
      <>
        The words inside the empty field, and — since the input has no{" "}
        <C>aria-label</C> of its own — the name a screen reader announces. The fallback is{" "}
        <C>??</C>, not <C>||</C> (<C>:349</C>): an explicit <C>&#34;&#34;</C> is honoured, which
        leaves the field with no accessible name at all. Writing it yourself opts out of the
        catalog.
      </>
    ),
  },
  {
    name: "initialValue",
    type: "string",
    default: '""',
    description: (
      <>
        Seeds the field once, when it is created (<C>:173</C>). There is no <C>value</C> prop
        and no sync effect, so later changes to this prop are ignored — the bar is
        uncontrolled, and the only way back to empty is <C>onClear</C> or{" "}
        <C>shouldClear</C>. A non-empty seed goes out to <C>onSearch</C> after one full{" "}
        <C>debounceMs</C>, like any other keystroke.
      </>
    ),
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description: (
      <>
        Swaps the leading glyph for a <C>Spinner</C> (<C>:327-336</C>) and puts{" "}
        <C>aria-busy=&#34;true&#34;</C> on the bar (<C>:318</C>). Nothing is disabled: the field
        stays typable, and the clear button stays clickable mid-flight, because a search you
        cannot refine while it runs fights the whole point of a debounce. Unlike a Picker,
        which disables its trigger while loading because there is nothing to pick.
      </>
    ),
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: (
      <>
        The native <C>disabled</C> attribute on the input plus <C>opacity-60</C> on the bar
        (<C>:313</C>, <C>:350</C>). The clear button is not rendered at all (<C>:270</C>), so a
        disabled bar has nothing to tab to but the field itself.
      </>
    ),
  },
  {
    name: "variant",
    type: "InputVariant",
    default: '"elevated"',
    description: (
      <>
        The surface, from the same six-value set as <C>Input</C> and <C>Textarea</C>:{" "}
        <C>flat</C>, <C>elevated</C>, <C>ghost</C>, <C>underline</C>, <C>glass</C>,{" "}
        <C>gradient</C> (<C>common/theme/Theme.ts:517-524</C>). <C>underline</C> drops the
        focus ring, since a ring around a borderless rule reads as a stray box
        (<C>SearchBar.tsx:312</C>); <C>gradient</C> adds the halo wrapper below the bar
        (<C>:362-386</C>).
      </>
    ),
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description: (
      <>
        The shared five-rung scale <C>xs · sm · md · lg · xl</C>. Padding, text size and the
        leading glyph&rsquo;s size all come from it (<C>:289</C>, <C>:307-309</C>). The clear
        button is the one exception: it is a fixed <C>h-5 w-5</C> at every rung
        (<C>:277</C>).
      </>
    ),
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue"',
    description: (
      <>
        The hue the field&rsquo;s state wears: focus border, focus ring, the leading
        glyph&rsquo;s colour on focus, the clear button&rsquo;s hover, the spinner and both
        edges of the gradient halo (<C>:169-170</C>, <C>:333</C>). Deliberately resolved as{" "}
        <C>colorProp ?? &#34;blue&#34;</C> rather than a parameter default (<C>:152-161</C>) so
        the glass variant can tell &#34;chose blue&#34; from &#34;said nothing&#34; and keep its
        own neutral tint in the second case.
      </>
    ),
  },
  {
    name: "fillTone",
    type: "TrueColor",
    default: "the variant&rsquo;s own fill",
    description: (
      <>
        The hue the field&rsquo;s <em>fill</em> wears when it should disagree with{" "}
        <C>color</C> — a rose-filled field that still focuses blue (<C>:296</C>). The fill keeps
        the variant&rsquo;s own recipe rather than one fixed tone step.{" "}
        <C>underline</C> paints no box, so there it is a no-op; <C>neutral</C> restores the
        variant&rsquo;s resting fill.
      </>
    ),
  },
  {
    name: "leadingIcon",
    type: "string | ReactElement",
    default: '"Search"',
    description: (
      <>
        The glyph at the head, drawn through the icon registry — which is why a name the
        registry does not know warns once and draws nothing rather than falling back
        (<C>:338</C>). A React element is cloned with the slot&rsquo;s classes instead. This is
        the element the spinner replaces while <C>loading</C>.
      </>
    ),
  },
  {
    name: "lines",
    type: "1 | 2",
    default: "the size&rsquo;s own height",
    description: (
      <>
        A min-height floor on the bar (<C>:293</C>), so a search field lined up with a
        two-line <C>FieldRow</C> control matches it. It cannot make the field taller than one
        line of text — this is a single-line <C>&lt;input&gt;</C> (<C>:341-356</C>) — and inside
        a <C>FieldRow</C> the row owns the height instead (<C>:292</C>, <C>:314</C>).
      </>
    ),
  },
  {
    name: "glowIntensity",
    type: "GlowIntensity",
    default: '"subtle"',
    description: (
      <>
        Geometry and opacity of the <C>gradient</C> halo: <C>subtle · soft · medium · strong</C>{" "}
        (<C>common/theme/Theme.ts:501-510</C>). The default is <C>subtle</C>, straight from{" "}
        <C>DEFAULT_GLOW_INTENSITY</C> — the JSDoc above the prop still says{" "}
        <C>soft</C> (<C>SearchBar.tsx:113-117</C>), and the source is what renders. Read only in
        the gradient branch (<C>:369</C>, <C>:376-380</C>); any other variant ignores it.
      </>
    ),
  },
  {
    name: "gradientFrom / gradientTo",
    type: "string",
    default: "tone 600 / tone 400",
    description: (
      <>
        The two edges of the halo, as any CSS colour (<C>:163-167</C>). Left alone they are
        derived from <C>color</C>&rsquo;s 600 and 400 shades. The halo is a two-lobe shadow that
        brightens while the field is focused (<C>:378-381</C>) and is sized into the
        component&rsquo;s own box, so an overflow-clipping <C>Panel</C> cannot shear it off
        (<C>:364-371</C>). Gradient-only, like <C>glowIntensity</C>.
      </>
    ),
  },
  {
    name: "className",
    type: "string",
    default: "—",
    description: (
      <>
        Lands on the bar (<C>:316</C>) — except in the <C>gradient</C> variant, where it lands on
        the padded wrapper around it instead (<C>:370</C>). A class targeting the field&rsquo;s
        box has to be written for both nodes to survive the variant switch.
      </>
    ),
  },
];

export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Enter"],
    action: (
      <>
        Sends what the field is holding this instant: the wait is skipped, any pending timer is
        cleared and the in-flight signal aborted (<C>SearchBar.tsx:257-261</C>). It reads the
        input&rsquo;s own value, so pasted text goes out too. Nothing is prevented, so inside a{" "}
        <C>&lt;form&gt;</C> this key still submits it.
      </>
    ),
  },
  {
    keys: ["Escape"],
    action: (
      <>
        Empties the field, fires <C>onClear</C> and puts the caret back in the input
        (<C>:254-256</C>, <C>:239-244</C>). A query still waiting is aborted on the way. With the
        field already empty you get <C>onClear</C> and no second empty query.
      </>
    ),
  },
  {
    keys: ["Enter", "Space"],
    action: (
      <>
        Activates the clear button — a real <C>&lt;button type=&#34;button&#34;&gt;</C>, so the
        activation behaviour is the browser&rsquo;s (<C>:272-287</C>). Its click runs the same
        handler as <Kbd>Escape</Kbd>, focus included.
      </>
    ),
  },
  {
    keys: ["Any character"],
    action: (
      <>
        Native typing in the <C>&lt;input&gt;</C>; each character restarts the wait
        (<C>:228-237</C>). The exception is the character that empties it: that keystroke reports
        the empty query immediately, whatever <C>debounceMs</C> says.
      </>
    ),
  },
  {
    keys: ["Tab"],
    action: (
      <>
        Reaches the clear button only while the field has text and the bar is enabled — with an
        empty or disabled bar the button is not rendered, so there is nothing to tab to
        (<C>:270-272</C>). Otherwise the tab order is the field and the button, in that order.
      </>
    ),
  },
];

const SCREEN_READER_SAMPLE = `div   aria-busy={loading || undefined}            ← the bar
  span                                ← leading glyph, or the Spinner while loading
    span role="status"                 ← Spinner's own wrapper, sr-only "Loading"
      span aria-hidden="true"          ← the ring itself
  input type="text"                    ← no aria-label, no <label>: named by its placeholder
  button type="button" aria-label={t("kit.searchbar.clearAria")}   ← only when the field has text`;

export default function SearchBarPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Search Bar"
        description="Debounced search with clear, Enter and Escape — sharing Input's variants and sizes, plus a gradient glow."
      />

      <SearchBarPlayground />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">What a keystroke does</h2>
        <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          The bar has one output and one job: turn typing into a query, and hand it over late
          enough that a reader is not searched per character. The list under the playground answers
          the query the bar has <em>reported</em>, never the text the field is holding — that gap
          is the debounce, and it is the only way to see it. Three behaviours follow from the
          source rather than from the idea of a search field, and they are worth knowing before you
          wire anything to them. The empty query goes out on mount, so a page that fetches on
          <C>onSearch</C> loads its unfiltered list without being asked twice (<C>
          SearchBar.tsx:212-214</C>). Deleting the last character reports it twice, once from the
          keystroke and once from the effect that sees the same value (<C>:231-234</C>,{" "}
          <C>:212-214</C>). And <C>loading</C> mutes nothing on purpose: the field stays typable
          and the clear button stays clickable mid-flight, which means a reader can start the next
          query before the last one resolves (<C>:318</C>, <C>:341-356</C>).
        </p>
        <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          The query that reaches you is trimmed (<C>:197</C>), the one that reaches you from an
          emptied field carries no signal (<C>:198-201</C>), and the one still in flight is aborted
          the moment a newer one starts (<C>:211</C>). Nothing else in the component is stateful:
          there is no <C>value</C>, no <C>onChange</C>, no suggestions list, and no{" "}
          <C>aria-expanded</C> — a Search Bar is not an autocomplete, and the kit has a separate
          component for that.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="In a toolbar"
          description="The everyday case: a bar in a header, with a live readout of the last query so you can see the debounce working."
          code={toolbarCode}
          filename="Toolbar.tsx"
        >
          <Toolbar />
        </ExampleCard>
        <ExampleCard
          title="Manual search"
          description="autoSearch off: typing never searches, Enter submits, Escape or the clear button resets. Deleting to empty is the one keystroke that still reports itself."
          code={manualSearchCode}
          filename="ManualSearch.tsx"
        >
          <ManualSearch />
        </ExampleCard>
        <ExampleCard
          title="Loading"
          description="The leading glyph becomes a spinner and the bar reports aria-busy. The input stays enabled — a search you cannot keep typing in fights the debounce."
          code={loadingCode}
          filename="Loading.tsx"
        >
          <Loading />
        </ExampleCard>
        <ExampleCard
          title="All variants"
          description={`The shared input variant set — \`flat\`, \`elevated\`, \`ghost\`, \`underline\`, \`glass\`, \`gradient\` — so a SearchBar never looks out of place next to an Input.`}
          code={variantsCode}
          filename="Variants.tsx"
        >
          <Variants />
        </ExampleCard>
        <ExampleCard
          title="Glow intensities"
          description={`glowIntensity steers the gradient variant's halo from a barely-there hint of colour to a bold, wide glow, and brightens it while the field is focused.`}
          code={glowIntensitiesCode}
          filename="GlowIntensities.tsx"
        >
          <GlowIntensities />
        </ExampleCard>
        <ExampleCard
          title="Custom glow colors"
          description="Leave gradientFrom and gradientTo blank and both edges are derived from the accent's 600 and 400 shades; set either to take over the halo."
          code={customGlowCode}
          filename="CustomGlow.tsx"
        >
          <CustomGlow />
        </ExampleCard>
        <ExampleCard
          title="Inside a glass panel"
          description="The focus ring is inset, so a Panel with an overflow-clipped body cannot shear it off — the bar stays crisp inside glass. The Panel's own glass props are its business, not the bar's."
          code={inGlassPanelCode}
          filename="InGlassPanel.tsx"
        >
          <InGlassPanel />
        </ExampleCard>
      </section>

      <section className="space-y-3">
        <PropsTable props={SEARCH_BAR_PROPS} />
        <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
          That is every prop the interface has (<C>SearchBar.tsx:68-134</C>). Unlike <C>Input</C>,
          the bar spreads nothing onto its inner <C>&lt;input&gt;</C> and forwards no ref: the
          interface extends nothing and closes at <C>lines</C>, so an attribute that is not in the
          table above is a TypeScript error rather than a silently dropped attribute. There is no{" "}
          <C>tone</C>, no <C>glass</C>, no <C>glassOpacity</C>, no <C>vibrancy</C> and no{" "}
          <C>suggestions</C> — <C>glass</C> is a <C>variant</C>, and a glass tint is{" "}
          <C>color</C> doing its job on that branch.
        </p>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The bar is a <C>&lt;div&gt;</C> around a native <C>&lt;input&gt;</C>, and it adds no
            role of its own — no <C>role=&#34;search&#34;</C>, no landmark. Value and typing
            announcements are the browser&rsquo;s. The clear button is a real{" "}
            <C>&lt;button&gt;</C> with a translated name, and while a search is in flight the bar
            announces <C>aria-busy=&#34;true&#34;</C> (<C>SearchBar.tsx:318</C>). One honest gap:
            the input has no <C>aria-label</C> prop and accepts none, so the name a reader hears is
            the placeholder — a weak convention, and the reason the playground insists on real words
            rather than a prompt. Nothing announces the wait itself: <C>aria-busy</C> is announced by
            some screen readers on focus, not when it changes, and the spinner&rsquo;s own{" "}
            <C>role=&#34;status&#34;</C> wrapper survives the intended <C>aria-hidden</C>, which
            lands on the ring inside it (<C>:331-336</C>). If the wait matters to your readers,
            announce it yourself next to the bar.
          </p>
          <A11yCode code={SCREEN_READER_SAMPLE} filename="SearchBar.a11y.txt" />
        </A11yTopic>

        <A11yTopic title="Keyboard Support">
          <p>
            Two keys are bound, both on the input (<C>SearchBar.tsx:252-264</C>); everything else
            the keyboard does here is native <C>&lt;input&gt;</C> and native{" "}
            <C>&lt;button&gt;</C> behaviour. The bar has no suggestion list, so there is nothing for
            arrows to move through: <Kbd>ArrowUp</Kbd>, <Kbd>ArrowDown</Kbd>, <Kbd>Home</Kbd> and{" "}
            <Kbd>End</Kbd> move the caret and are not intercepted, and there is no typeahead. If you
            add arrows for your own dropdown, put them on your own element — a bar that swallows
            arrows is a bar whose caret stops working.
          </p>
          <KeyboardSupportTable bindings={KEYBOARD} />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            The catalog owns exactly three of the words on screen, and one of them only arrives
            while a search is running: <C>kit.searchbar.clearAria</C> (&#34;Clear search&#34;,{" "}
            <C>common/i18n/builtIn/en.ts:398</C>) names the clear button,{" "}
            <C>kit.searchbar.placeholder</C> (&#34;Search...&#34;, <C>en.ts:399</C>) fills the empty
            field, and <C>kit.spinner.loading</C> is what the spinner&rsquo;s own{" "}
            <C>role=&#34;status&#34;</C> text says. Both searchbar keys exist in all five built-in
            catalogs — <C>en.ts:397-400</C>, <C>es.ts:372-375</C> (&#34;Borrar búsqueda&#34; /{" "}
            &#34;Buscar...&#34;), <C>fr.ts:375-378</C>, <C>de.ts:373-376</C>,{" "}
            <C>pt.ts:372-375</C> — and a missing key renders the key itself, so a catalog with a
            hole in it shows <C>kit.searchbar.placeholder</C> inside the field.
          </p>
          <p>
            Two consequences worth designing around. The placeholder is doing double duty as the
            field&rsquo;s accessible name, so leaving it to the catalog default gives every search
            box on the page the same untranslated-nameless announcement — write it yourself in your
            own language and translate it in your own catalog, because{" "}
            <C>placeholder</C> passed by the caller wins over the translated default and is
            deliberately not translated by the kit. And the empty query the bar reports on mount is
            a <C>string</C>, not a message: whatever your page renders for &#34;showing everything
            &#34; is yours to translate too. Nothing in the bar is pluralised or
            direction-sensitive; the two spacing classes on the leading glyph and the clear button (
            <C>mr-2</C>, <C>ml-1</C>) are physical, so in a right-to-left page the glyph sits on the
            wrong edge while everything else about the field follows{" "}
            <C>dir</C>.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}

export { SearchBarPage };
