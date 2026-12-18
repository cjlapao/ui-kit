import { PageHeader } from "../../shared/PageHeader";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardBinding,
  KeyboardSupportTable,
  PropsTable,
  PropDoc,
} from "../../shared/A11ySections";
import { ExampleCard } from "../../shared/ExampleCard";
import { FilterBarPlayground } from "./FilterBarPlayground";
import Controlled from "./examples/Controlled";
import controlledCode from "./examples/Controlled.tsx?raw";
import Loading from "./examples/Loading";
import loadingCode from "./examples/Loading.tsx?raw";
import TextFilters from "./examples/TextFilters";
import textFiltersCode from "./examples/TextFilters.tsx?raw";
import SingleSelect from "./examples/SingleSelect";
import singleSelectCode from "./examples/SingleSelect.tsx?raw";
import CompactFootprint from "./examples/CompactFootprint";
import compactFootprintCode from "./examples/CompactFootprint.tsx?raw";

/* -------------------------------------------------------------------------- *
 * Filter Bar
 *
 * A caller-owned filter strip: the bar never filters anything, it only reports
 * what the reader chose, and this page says which of its forty-odd props do
 * what, which keys actually exist, and which words come out of the catalog.
 * -------------------------------------------------------------------------- */

export const FILTER_BAR_PROPS: PropDoc[] = [
  {
    name: "searchProps",
    type: "SearchBarProps",
    default: "debounceMs 400 · autoSearch true · variant elevated",
    description: (
      <>
        The existing search API, spread straight onto <C>SearchBar</C> (<C>FilterBar.tsx:392</C>):
        <C>onSearch(query, signal?)</C>, <C>debounceMs</C>, <C>autoSearch</C>, <C>initialValue</C>,{" "}
        <C>shouldClear</C>, <C>onClear</C>, <C>loading</C> and every search style. The field stays
        mounted while the bar is collapsed, so a query survives collapsing; a non-empty{" "}
        <C>initialValue</C> is what opens the region on mount (<C>FilterBar.tsx:236</C>).
      </>
    ),
  },
  {
    name: "filters",
    type: "FilterBarFilter[]",
    description: (
      <>
        The categories: unique <C>id</C>, <C>label</C>, optional <C>disabled</C>, and one of three
        arms. Option arms (<C>type: "options"</C>, the default) stage checkboxes until Done; single
        arms (<C>type: "single"</C>) hold exactly one value, are applied by the click that made
        them and have no Done footer, and re-clicking the checked row omits the key again — which
        is how the category returns to no filter (<C>FilterBar.tsx:268-275</C>). Text arms (
        <C>type: "text"</C>) take one trimmed term, <C>display: "inline"</C> puts the field in the
        bar and <C>"menu"</C> drills into the popup (<C>FilterBar.tsx:513-578</C>).{" "}
        <C>inputProps</C> forwards <C>placeholder</C>, <C>variant</C> and friends to the kit Input;
        the bar keeps the value, the commit keys and the disabled state for itself.
      </>
    ),
  },
  {
    name: "value / defaultValue / onChange",
    type: "FilterBarValue / (value) => void",
    description: (
      <>
        A record of category ids to selected values, normalised on the way in: unknown values are
        dropped, a text term is trimmed and an empty one deletes its key, and a single arm keeps
        only the first value it recognises (<C>FilterBar.tsx:189-215</C>). Done commits a draft;
        Back, Escape or clicking away discards it; removing a chip and Clear all commit at once.
        Uncontrolled, the bar holds that record itself, seeded from <C>defaultValue</C>.
      </>
    ),
  },
  {
    name: "filteredCount / totalCount / itemLabel",
    type: "number / number / string",
    default: 'itemLabel: the kit\'s own "items"',
    description: (
      <>
        The caller filters its own data and supplies the counts; the bar only speaks them, in{" "}
        <C>"{`{filtered} of {total} {items}`}"</C> (<C>FilterBar.tsx:424-426</C>). The examples use
        OR within a category and AND across categories.
      </>
    ),
  },
  {
    name: "leading / trailing",
    type: "ReactNode",
    description: (
      <>
        Consumer-owned content at the head (before search) and tail (after the actions) — a{" "}
        <C>DropdownButton</C> facet, an include-retracted <C>Toggle</C>. The bar lays them out and
        nothing else: its own <C>disabled</C> does not reach them, Clear all never clears them, and
        through the skeleton they stay mounted, hidden and inert (<C>FilterBar.tsx:375, 454</C>).
      </>
    ),
  },
  {
    name: "format",
    type: "ComponentFormat",
    default: '"desktop"',
    description: (
      <>
        The theme engine&rsquo;s shared ladder (<C>COMPONENT_FORMATS</C>), not a FilterBar-private
        list, and the bar reads it as one table — <C>FILTER_BAR_RUNGS</C> at{" "}
        <C>FilterBar.tsx:269-281</C> — rather than as scattered conditionals.{" "}
        <C>"desktop"</C> and{" "}
        <C>"tablet"</C> draw the identical strip: the <C>sm</C> control scale on the search
        control, the fields, the chips and the actions, the summary painted, nothing dropped.{" "}
        <C>"mobile"</C> wears <C>xs</C> and leaves the filtered/total summary out, spending the
        width that frees on the chips. The Add filter popup is the one part the rung does not
        reach: it keeps the <C>md</C> row scale under a thumb, because a popup is read and tapped
        rather than worn (<C>FilterBar.tsx:327-334</C>). A rung moves a default, never a part —{" "}
        <C>size</C>, <C>buttonSize</C> or <C>showResultCount</C> pinned by hand outrank it, and a
        pinned <C>size</C> moves the popup with it. The skeleton bars grow to the rung&rsquo;s
        height, and the summary&rsquo;s placeholder is drawn only on a rung that will draw the
        summary (<C>FilterBar.tsx:678-689</C>), so a loading strip is never taller than the
        finished one.
      </>
    ),
  },
  {
    name: "showSearch / showFilterLabel / showEmptyState",
    type: "boolean",
    default: "true / false / true",
    description: (
      <>
        The expandable search control, the caption block, and the message that stands where chips
        would. Hiding search keeps the query it already ran. The caption is off by default — a bar with
        nothing applied spends no width naming itself — so the divider and the glyph arrive with the
        first chip, and <C>showFilterLabel</C> is what buys the word and the painted line back, exactly
        as they looked before. The message stays in the DOM either way, spoken as a live region rather
        than painted, until <C>showEmptyState</C> drops it altogether.
      </>
    ),
  },
  {
    name: "showAddFilter",
    type: "boolean",
    default: "true",
    description: "Shows the Add filter action; hiding it also closes its menu.",
  },
  {
    name: "showClearAll / showResultCount / showMenuCounts",
    type: "boolean",
    default: "true / the rung's / true",
    description: (
      <>
        Clear all, the trailing summary with its divider, and the counts beside categories and
        options in the popup. A hidden part leaves no space behind, and none of the three touches
        state or callbacks (<C>FilterBar.tsx:319-328, 420-426</C>). The summary is the one whose
        default the view answers for: <C>undefined</C> means the rung decides
        (<C>FilterBar.tsx:334</C>), which is how <C>format="mobile"</C> drops it and{" "}
        <C>showResultCount</C> buys it back.
      </>
    ),
  },
  {
    name: "filtersOverflow",
    type: '"wrap" | "scroll"',
    default: '"wrap"',
    description: (
      <>
        What the filter area does when the chips run out of room. <C>"wrap"</C> is the bar as it has
        always been — the strip grows a row, and nothing about its DOM changes: there is no
        scroller to inherit a flex from. <C>"scroll"</C> holds the strip to one row: the search, the
        Filters heading, the actions and both slots keep their own width, the chip row takes the
        space that is left and scrolls sideways once that space is gone, and a filter added past the
        edge is brought into view (<C>FilterBar.tsx:469-481</C>, <C>FilterBar.tsx:727-758</C>). The
        heading and the divider stand outside the scroller, the row fades only at the edge with more
        content behind it, and its floor is roughly one chip — narrower than that it overflows
        rather than falling back to wrapping. The layout is <C>FilterBar.css:34-68</C>, since the
        component ships none of its own.
      </>
    ),
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "true",
    description: (
      <>
        How much of the container the bar claims before it has anything to say. <C>false</C> makes
        the bar as wide as what it holds, with the container still the ceiling
        (<C>FilterBar.tsx:468-473</C>, <C>FilterBar.css:16-25</C>): nothing applied, it is the search
        trigger and the funnel, and it grows when the search opens or a chip arrives — the growth is
        the content's own, so it is instant. Past the ceiling <C>filtersOverflow</C> decides, exactly
        as it does at any width. A compact bar paints the funnel even with nothing applied
        (<C>FilterBar.tsx:415-422</C>): at a footprint of two icons, the funnel is what says where the
        filters are, and it is worth the 18px — the full-width bar still spends nothing on naming
        itself until the row has content.
      </>
    ),
  },
  {
    name: "variant / tone / corner / padding",
    type: "SurfaceVariant / SurfaceTone / SurfaceCorner / SurfacePadding",
    default: "outlined / neutral / rounded-sm / xs",
    description: (
      <>
        The container, on the same tokens as Panel and Toolbar (<C>FilterBar.tsx:221-224</C>).{" "}
        <C>none</C> adds no surface of its own; <C>padding</C> rides the shared inset scale,
        <C>none</C> included.
      </>
    ),
  },
  {
    name: "transparency / glassOpacity / vibrancy",
    type: "SurfaceTransparency / GlassOpacity / GlassVibrancy",
    default: "the variant's own / frosted / medium",
    description: (
      <>
        Glass and liquid-glass surfaces only: <C>glassOpacity</C> and <C>vibrancy</C> are read on
        that branch (<C>FilterBar.tsx:222-223</C>) and are dead weight on a flat one.
      </>
    ),
  },
  {
    name: "size / color / spring",
    type: "ControlSize / TrueColor / ControlSpring",
    default: "the rung's (sm) / blue / snappy",
    description: (
      <>
        The shared control scale, the accent search, chips and action buttons share, and the spring
        that moves the search region, the chips and the popup (<C>FilterBar.tsx:242-243</C> turns
        it into <C>--fb-duration</C> and <C>--fb-easing</C>). Search keeps its own size and colour
        inside <C>searchProps</C>, which arrive after the bar's, so they win. Motion respects a
        reduced-motion preference (<C>FilterBar.css:104-107</C>).{" "}
        <C>size</C> is unset by default, which is what lets <C>format</C> answer for it (
        <C>FilterBar.tsx:328</C>); pin it and the bar&rsquo;s own controls follow, the Add filter
        popup along with them.
      </>
    ),
  },
  {
    name: "buttonVariant / secondaryButtonVariant / applyButtonVariant / searchButtonVariant",
    type: "ButtonVariant",
    default: "outline / ghost / solid / icon",
    description: (
      <>
        Add filter, the secondary actions (Clear all, Back, the popup's Clear), Done, and the
        magnifier. The magnifier keeps its compact icon-only footprint whatever it is given, so no
        treatment widens the collapsed control (<C>FilterBar.tsx:384-390</C>); chip-removal buttons
        keep theirs too.
      </>
    ),
  },
  {
    name: "buttonTone / buttonSize / buttonCorner / buttonWeight / buttonDashed",
    type: "TrueColor / ControlSize / SurfaceCorner / ButtonWeight / boolean",
    default: "color / the rung's / default shapes / normal / true",
    description: (
      <>
        Shared action-button treatment. Tone and corner also reach the magnifier and the chips'
        remove buttons; size deliberately does not, so those stay compact (<C>FilterBar.tsx:218-220</C>).{" "}
        <C>buttonSize</C> is the action half of the rung (<C>FilterBar.tsx:329</C>): unset, it wears
        the same scale the view hands the bar, and pinned, it moves Clear all and Add filter alone.{" "}
        <C>buttonCorner</C> is the one that sets a radius on the buttons outright; omitted, each
        keeps its own shape. <C>buttonDashed</C> affects only the outline Add filter ring.
      </>
    ),
  },
  {
    name: "menuVariant / menuTone / menuCorner / menuPadding",
    type: "SurfaceVariant / SurfaceTone / SurfaceCorner / SurfacePadding",
    default: "outlined / none — / each own shape / the Menu scale",
    description: (
      <>
        The filter popup, styled apart from the bar. It rides the popup's own compact inset scale
        unless <C>menuPadding</C> says otherwise (<C>FilterBar.tsx:427-431</C>).
      </>
    ),
  },
  {
    name: "chipVariant / chipTone",
    type: "BadgeVariant / TrueColor",
    default: "soft / color",
    description: (
      <>
        The applied-filter chips, treated independently of the surface and the buttons. A chip is
        one button that edits and one that removes, so its × keeps its icon treatment whatever
        these say (<C>FilterBar.tsx:653-658</C>).
      </>
    ),
  },
  {
    name: "loading / loaderType / loaderProgress / loadingMessage",
    type: "boolean / FilterBarLoaderType / number / string",
    default: 'false / skeleton / — (read as 0) / the kit\'s "Loading"',
    description: (
      <>
        The whole-control loading family, shared with Table and ActivityFeed.{" "}
        <C>skeleton</C> rewrites the bar's own pieces in pulsing placeholder ink;{" "}
        <C>spinner</C> and <C>progress</C> keep the live strip and pin a <C>Loader</C> overlay to
        the root (<C>FilterBar.tsx:456-471</C>). Either way the strip holds its shape, the search
        field and the slots stay mounted, and an open popup closes the moment the bar goes busy
        (<C>FilterBar.tsx:303-314</C>). Holding its shape is the rung&rsquo;s business too: the
        placeholder bars are drawn at the height that view gives its controls — 24px under{" "}
        <C>format="mobile"</C>, not the 28px the desktop strip measures — and the summary&rsquo;s
        bar is only painted where a summary is actually going to land (
        <C>FilterBar.tsx:678-689</C>).
      </>
    ),
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: (
      <>
        Turns the bar's own controls off and closes an open popup, and an open popup stays closed
        while it holds. Slot content is not reached, and the search field inherits it through{" "}
        <C>searchProps.disabled</C> as one disabled state (<C>FilterBar.tsx:237, 303-314</C>).
      </>
    ),
  },
  {
    name: "className",
    type: "string",
    description: <>Added to the root, after the surface's own classes (<C>FilterBar.tsx:358</C>).</>,
  },
  {
    name: "aria-label",
    type: "string",
    default: 'the kit\'s "Filters"',
    description: (
      <>
        Names the region. The root is a <C>group</C>, so this is the label a screen reader announces
        first (<C>FilterBar.tsx:356</C>).
      </>
    ),
  },
];

/**
 * Only what the source binds. The bar itself has three keyboard branches and the
 * popup it composes brings the rest; nothing below is a guess about what a
 * filter bar "should" do.
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Walks the strip — the magnifier, Add filter, Clear all, the chips' ×, and any slot content.
        Inside an open popup it moves to the next option; while a category is drilled into the bar
        stops Menu's own Tab handler so the footer's Clear and Done can be reached (
        <C>FilterBar.tsx:366</C>), and Menu closes itself on Tab otherwise (<C>Menu/Menu.tsx:106</C>).
      </>
    ),
  },
  {
    keys: ["Enter", "Space"],
    action: (
      <>
        Activates whatever is focused. Every control here is a real <C>button</C> — the popup rows
        included (<C>Menu/Menu.tsx:227</C>) — so activation is the browser's, not the kit's. Enter in
        the inline text field commits the trimmed term, and Enter in the drill-down's field commits
        exactly like Done (<C>FilterBar.tsx:536, 575</C>); Enter in search runs the query at once,
        skipping the debounce (<C>SearchBar.tsx:257-261</C>).
      </>
    ),
  },
  {
    keys: ["ArrowDown"],
    action: (
      <>
        On Add filter, opens the popup on the category list (<C>FilterBar.tsx:417</C>). Inside a
        popup it steps to the next option and wraps, with ArrowUp stepping back (
        <C>Menu/Menu.tsx:96-97</C>).
      </>
    ),
  },
  {
    keys: ["Home", "End"],
    action: <>First and last option of the popup (<C>Menu/Menu.tsx:98-99</C>).</>,
  },
  {
    keys: ["ArrowLeft"],
    action: (
      <>
        Back from a drill-down to the category list — unless the caret is in a text field, where it
        moves the caret instead (<C>FilterBar.tsx:368-370</C>).
      </>
    ),
  },
  {
    keys: ["Any letter or digit"],
    action: (
      <>
        Typeahead in the popup: buffers what you type and jumps to the option whose label starts
        with it (<C>Menu/Menu.tsx:107-108</C>). The drill-down's own text field sits outside the
        list, so typing there is typing, not typeahead (<C>FilterBar.tsx:553-557</C>).
      </>
    ),
  },
  {
    keys: ["Escape"],
    action: (
      <>
        Cancels the popup, throws the draft away and puts focus back on Add filter (
        <C>FilterBar.tsx:371-373</C>). Which draft it throws away depends on where the caret is: an
        inline field reverts its own text to the applied term and stays open (
        <C>FilterBar.tsx:537</C>), while a drill-down's field closes the whole popup and its term is
        never committed (<C>FilterBar.tsx:255-260</C>); in search it clears the field (
        <C>SearchBar.tsx:254-256</C>).
      </>
    ),
  },
];

const SCREEN_READER_SAMPLE = `role="group"  aria-label="Filters"  aria-busy   ← the strip
  button  aria-label="Search"  aria-expanded  aria-controls
  div     id=<search region>   aria-hidden + inert while collapsed
  span    data-fb-caption  glyph                 ← the word "Filters" is the opt-in (showFilterLabel)
  span    role="status"    "No filters applied"  ← spoken while the row is empty, not painted
  span    role="status"        "3 of 5 devices"  ← the summary, announced
  button  aria-haspopup="menu" aria-expanded      ← Add filter
  div     role="menu"           aria-label=<category label, or "Filter by">
    button role="menuitemcheckbox" aria-checked   ← the staged arm
    button role="menuitemradio"    aria-checked   ← the single arm
    input  aria-label=<filter label>               ← the text arm
  button  data-chip=<id>                           ← one per applied category
    button aria-label="Remove Status: Online filter"
  div     aria-hidden="true"                        ← the skeleton, ink only
  Loader  aria-label=<loadingMessage or "Loading">  ← spinner / progress`;

export default function FilterBarPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Filter Bar"
        description="Expandable search, staged filters, chips and result counts."
      />

      <FilterBarPlayground />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Reading the strip</h2>
        <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          Start collapsed: the magnifier is the control that opens search, and the field keeps what
          it typed when it collapses again. <C>Add filter</C> opens the category list; a category
          opens a drill-down. Checkboxes are staged until <C>Done</C>, so Back, Escape or clicking
          away leaves the applied value exactly as it was; a <C>single</C> arm has nothing to stage,
          applies on the click and closes. Every applied category is one chip — its label edits it,
          its × drops it, and <C>Clear all</C> empties the filters while leaving the query alone.
        </p>
      </section>

      <ExampleCard
        title="Controlled filtering"
        description="The consumer owns the dataset, the search and the filter state. Copy this complete example."
        code={controlledCode}
        filename="Controlled.tsx"
      >
        <Controlled />
      </ExampleCard>

      <ExampleCard
        title="Loading"
        description="The whole control speaks the Table and ActivityFeed loading family. skeleton — the default — rewrites the bar's own pieces in placeholder ink; spinner and progress dim the live bar beneath a labelled overlay. The strip keeps its shape in every state, and an open filter popup closes the moment the bar goes busy."
        code={loadingCode}
        filename="Loading.tsx"
      >
        <Loading />
      </ExampleCard>

      <ExampleCard
        title="Text filters and end slots"
        description="Filters can take their value by typing: a text field inline in the bar (Tag) or a drill-down draft with Done (Source loop). The leading DropdownButton and the trailing Toggle are slot content — consumer-owned controls the bar lays out, keeps mounted through the skeleton, and never clears with the filters."
        code={textFiltersCode}
        filename="TextFilters.tsx"
      >
        <TextFilters />
      </ExampleCard>

      <ExampleCard
        title="Single-select valueset"
        description="A category that can hold exactly one value: type “single” turns the drill-down into a checkmark menu — the Check marks the current value, activating a row applies it and closes the popup, and re-clicking the checked row (or Clear, or the chip's ×) takes the category back to none. The valueset reuses the option shape of the checkbox arm, so a filter is still one object literal."
        code={singleSelectCode}
        filename="SingleSelect.tsx"
      >
        <SingleSelect />
      </ExampleCard>

      <ExampleCard
        title="A bar as wide as what it holds"
        description="fullWidth={false} takes the width the bar needs rather than the width it is offered, and the container stays the ceiling — drawn here, because a promise about width cannot be read off a box you cannot see. Nothing applied, the bar is the search trigger and the funnel; press Search and the field's own 40px → 352px growth widens it, add a chip and the chips do. Past the container, filtersOverflow decides, as it does at any width. Below, the same bar where a page puts it: a bar that hugs its content can be placed; a bar that fills its container can only be stretched."
        code={compactFootprintCode}
        filename="CompactFootprint.tsx"
      >
        <CompactFootprint />
      </ExampleCard>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">API</h2>
        <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          Every prop the bar reads, with the default it ships rather than the one a page would
          like. The bar imports nothing from an app and calls nothing back but{" "}
          <C>onChange</C>, <C>searchProps.onSearch</C> and the callbacks inside the slot content you
          hand it.
        </p>
        <PropsTable props={FILTER_BAR_PROPS} />
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The root is a <C>group</C> named by <C>aria-label</C>, defaulting to the catalog's{" "}
            <C>Filters</C> (<C>FilterBar.tsx:356</C>). The result summary is a <C>status</C> region,
            so a new count is announced without stealing focus (<C>FilterBar.tsx:424</C>).{" "}
            <C>loading</C> puts <C>aria-busy</C> on the root and nothing else: under a{" "}
            <C>spinner</C> or <C>progress</C> overlay the controls stay live and reachable, which is
            the same contract Table and the activity feed keep (<C>FilterBar.tsx:456-471</C>). The
            skeleton is <C>aria-hidden</C> — it is ink, and the only thing the overlay mode drops:
            under <C>spinner</C> or <C>progress</C> the strip stays mounted, readable and reachable
            while the root alone carries the busy state (<C>FilterBar.tsx:482-493</C>).
          </p>
          <p>
            Hidden regions are <C>hidden</C> and <C>inert</C>, not unmounted: the collapsed search
            field, the slots under the skeleton and the exiting chips all leave the tab order that
            way rather than by vanishing (<C>FilterBar.tsx:375, 379, 391, 400, 653</C>). Inside the
            popup, the staged arm's rows are <C>menuitemcheckbox</C> with <C>aria-checked</C> and the
            single arm's are <C>menuitemradio</C> (<C>Menu/Menu.tsx:206-208</C>) — a reader hears
            which kind of category it is before it hears the labels. A drill-down's popup is labelled
            with the category's own label, falling back to <C>Filter by</C> (<C>FilterBar.tsx:431</C>).
            Each chip is a control whose × is named for the filter it drops, in the reader's language:{" "}
            <C>Remove Status: Online filter</C>.
          </p>
          <A11yCode code={SCREEN_READER_SAMPLE} filename="FilterBar.a11y.txt" />
        </A11yTopic>

        <A11yTopic title="Keyboard Support">
          <p>
            The bar binds three keyboard branches of its own and inherits the rest from the popup it
            composes. Everything else is a native button doing what buttons do — which is why this
            table has no bindings in it that the source does not have.
          </p>
          <KeyboardSupportTable bindings={KEYBOARD} />
          <p>
            Two things a key cannot do here: an inline text field also commits on blur (
            <C>FilterBar.tsx:532</C>), and a popup also closes when focus leaves it (
            <C>FilterBar.tsx:359-363</C>) — both so a click away never stages anything.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Twelve strings, all of them the kit's own: <C>kit.filterbar.filters</C>,{" "}
            <C>search</C>, <C>empty</C>, <C>add</C>, <C>filterBy</C>, <C>back</C>, <C>clear</C>,{" "}
            <C>done</C>, <C>clearAll</C>, <C>items</C>, <C>summary</C> and <C>remove</C> (
            <C>common/i18n/builtIn/en.ts:391-396</C>), plus <C>kit.spinner.loading</C> for an
            overlay nobody labelled (<C>FilterBar.tsx:469</C>, <C>en.ts:504-506</C>) and <C>kit.searchbar.clearAria</C> on the
            field's × (<C>en.ts:397-400</C>). Two of them interpolate:{" "}
            <C>"{'{filtered} of {total} {items}'}"</C> and <C>"Remove {`{label}`} filter"</C> — each
            locale puts the noun and the count where it wants them, so the same bar reads{" "}
            <C>3 sur 5 éléments</C> in French (<C>fr.ts:372</C>) and <C>3 von 5 Einträge</C> in
            German (<C>de.ts:370</C>).
          </p>
          <p>
            What is not translated is deliberately the reader's own: category labels, option labels
            and <C>itemLabel</C> are data the page supplies, so a French app keeps French categories
            without waiting on the kit. A missing key prints the key itself rather than an empty
            string (<C>common/i18n/createI18n.ts:63-79</C>) — a bar saying{" "}
            <C>kit.filterbar.add</C> is a catalog problem, visible on purpose. For RTL the strip is
            plain flex with gaps, so the row mirrors itself, and the popup's arrive animation is a
            transform with no direction in it (<C>FilterBar.css:100-102</C>). Three parts still speak
            left and right physically: the two dividers (<C>FilterBar.tsx:401</C>,{" "}
            <C>:424</C>), the margins an exiting chip hands back (<C>FilterBar.css:91-93</C>) and the
            search field's own glyph spacing (<C>SearchBar.tsx:277, 322</C>) — in a right-to-left
            layout those three stay put while everything around them flips.
          </p>
        </A11yTopic>
      </A11ySection>

      <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
        Filter Bar is made of SearchBar, Menu, Button, Badge, Input and Toggle, so the treatments
        that look duplicated here — <C>variant</C>, <C>tone</C>, <C>size</C>, the spring — are the
        bar handing one decision down to all six. Their own pages document what each of them does
        with it.
      </p>
    </div>
  );
}
