import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { FileTreePlayground } from "./FileTreePlayground";
import { FILE_TREE_PROPS, FILE_TREE_QUICK_LINK_PROPS } from "./fileTreeFixture";
import Browsing from "./examples/Browsing";
import browsingCode from "./examples/Browsing.tsx?raw";
import QuickLinksAndBoundary from "./examples/QuickLinksAndBoundary";
import quickLinksCode from "./examples/QuickLinksAndBoundary.tsx?raw";
import TypingPath from "./examples/TypingPath";
import typingPathCode from "./examples/TypingPath.tsx?raw";
import Activations from "./examples/Activations";
import activationsCode from "./examples/Activations.tsx?raw";
import Locked from "./examples/Locked";
import lockedCode from "./examples/Locked.tsx?raw";
import GitStatus from "./examples/GitStatus";
import gitStatusCode from "./examples/GitStatus.tsx?raw";
import BelowTags from "./examples/BelowTags";
import belowTagsCode from "./examples/BelowTags.tsx?raw";
import FindInFolder from "./examples/FindInFolder";
import findInFolderCode from "./examples/FindInFolder.tsx?raw";

export default function FileTreePage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="FileTree"
        description="A file browser built on Tree: a header strip — an up button, the bold clickable name carrying the joined label path of the folder being browsed, quick-link chips — sits over the contents of one folder, and going up re-roots the tree instead of unfolding: the levels above the current folder are not hidden, they are never rendered. topId is the ceiling of that browsing: ↑ is disabled there, a currentId above it is reported but clamped down, and a quick link outside its subtree renders disabled rather than broken. Clicking the bold name opens an address bar: Enter visits when the typed path resolves to a browsable node at or below the ceiling, Escape or blur reverts, and a bad path keeps the field open with a red ring. showSearch puts a Search button at the end of that strip: it opens a field on a row of its own below the header — not inside the toolbar's role=&quot;toolbar&quot; element, because a text field wants its own tab stop rather than a toolbar's roving one — and the term is Enter-committed straight into Tree's filter, so a match inside a closed subfolder surfaces itself with its ancestors, while clearing the box releases the whole folder in one step. The field is a SearchBar and the page dresses it through searchProps, onSearch excepted: that wire is how the term reaches the tree, and a page holding it would fork who owns it. The rows are Tree's, unchanged — single click selects and opens a folder, double-click or Enter activates — except that activating a folder enters it when the page supplies no onActivate, and reports to the page when it does. A file's icon is decided by one hand: the page's fileIcons map first, then the icon the data carries, then the kit's starter map of extensions to glyphs, then fileIcon. The whole component is a fill-height frame — the header is a fixed bar and the folder is the scrollable viewport beneath it. The kit speaks three words by default, a name for the toolbar, one for the up button and one for the path field, and two more once the search is switched on: the trigger's name, which also names the field, and the line a folder says when the term matches nothing; everything else the browser says belongs to the page."
      />

      <FileTreePlayground />

      <PropsTable props={FILE_TREE_PROPS} />
      <PropsTable title="What one quick link holds" props={FILE_TREE_QUICK_LINK_PROPS} />

      <ExampleCard
        title="Browsing"
        description="The header basics: rootLabel names the implicit top, which is no node and so has no label of its own; double-click — or Enter on the focused row — enters a folder, and ↑ climbs one level back out. Entering is a re-root, not a fold: only the browsed folder's subtree is on screen, and the component reports each move through onCurrentChange while keeping the current folder itself."
        code={browsingCode}
        filename="Browsing.tsx"
      >
        <Browsing />
      </ExampleCard>

      <ExampleCard
        title="Quick links &amp; the boundary"
        description="The ceiling, demonstrated three ways at once: topId hides / and home entirely and starts ↑ disabled, the start deliberately sits above the ceiling so the clamped-down header proves the clamp, and the Downloads chip names an id the data does not have, so it renders disabled — a chip that cannot be clicked, not a chip that does nothing. The chip naming the folder already open re-roots nowhere and reports nothing."
        code={quickLinksCode}
        filename="QuickLinksAndBoundary.tsx"
      >
        <QuickLinksAndBoundary />
      </ExampleCard>

      <ExampleCard
        title="Typing a path"
        description="The bold header name is a button showing the joined label path; click it and it opens as an input named by pathLabel. Enter visits a chain that lands on a browsable node — the leading root word is optional, backslashes count as separators and case does not matter — while a chain that lands on a file or a missing segment keeps the field open with a red ring until it is fixed or Escape reverts it. A committed path is a visit: focus lands on the first row of the new contents. The box is a sized parent, so the fill-height frame shows too: the header pins and the folder scrolls beneath it."
        code={typingPathCode}
        filename="TypingPath.tsx"
      >
        <TypingPath />
      </ExampleCard>

      <ExampleCard
        title="Owning double-click"
        description="With onActivate the page owns the activation gesture: double-click and Enter report the node and nothing re-roots — the folder stays on screen, and the double-click&rsquo;s pairing has already undone the first click&rsquo;s fold flip, so the row is left exactly as it was. Files take the same call; this is where an opener goes. Browsing continues the pointer way: single click still selects and opens a folder in place."
        code={activationsCode}
        filename="Activations.tsx"
      >
        <Activations />
      </ExampleCard>

      <ExampleCard
        title="Locking the root"
        description="With locked the page pins the browser where it chose: double-click and Enter no longer enter a folder, ↑ renders disabled, the quick-link chips render disabled, and the bold name no longer opens the address bar — every move the component could make on its own is dark at once. Browsing stays alive inside the locked root: single click still selects and opens folders in place. The lock answers the pointer, not the page: onActivate still reports activations, and a controlled currentId change would still re-root."
        code={lockedCode}
        filename="Locked.tsx"
      >
        <Locked />
      </ExampleCard>

      <ExampleCard
        title="Git-style row tags"
        description="TreeItem.trailing carries the git panel&rsquo;s vocabulary: small pills right-aligned after the label — a modified badge, a +1 / −1 pair — each with a tone and an optional tooltip. The truncating label pushes them to the row&rsquo;s edge and they never truncate: when the row runs out of room the name loses letters, not the state. Decoration only — the filter reads labels alone and the row&rsquo;s accessible name stays the bare label. The field belongs to TreeItem, so plain Tree rows wear the same pills."
        code={gitStatusCode}
        filename="GitStatus.tsx"
      >
        <GitStatus />
      </ExampleCard>

      <ExampleCard
        title="Tags on a second row"
        description="Where the pills wear is tagPlacement&rsquo;s to say, and the list answers once. &quot;below&quot; hands the whole first line to the name and gives those same TreeItem.trailing tags a line of their own under it — the setting for a narrow browser whose rows carry a status and an owner, where two pills were costing every filename its readable half. The second line never wraps and a pill never truncates: an over-long set becomes a sideways scroll, and the fade at an edge is the cue that more waits there. A row with no tags stays one line high, so a list with nothing to report keeps its old pitch."
        code={belowTagsCode}
        filename="BelowTags.tsx"
      >
        <BelowTags />
      </ExampleCard>

      <ExampleCard
        title="Finding a file"
        description="showSearch is a Search button at the end of the header and a field on a row of its own below it. Typing is not a search: Enter commits the term, and the tree&rsquo;s own filter does the rest — recursive, ancestors kept, the branch holding a match forced open, so mascot.svg surfaces from an assets folder nobody unfolded. Clearing the field releases the whole folder at once, which is why the clear button and Escape belong to FileTree&rsquo;s wiring rather than the page&rsquo;s: with autoSearch off, they are the only other wire the term travels on. The trigger wears the committed term, never a draft. searchProps hands the field&rsquo;s own properties to the page — this one wears variant &quot;flat&quot; — and searchEmptyMessage tells a folder the term none of apart from a folder with no children at all."
        code={findInFolderCode}
        filename="FindInFolder.tsx"
      >
        <FindInFolder />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The header is a <C>role=&quot;toolbar&quot;</C> region named by{" "}
            <C>headerAriaLabel</C> — the kit says <C>&quot;File navigation&quot;</C>{" "}
            unless the page overwrites it. Inside it the up button is named by{" "}
            <C>upLabel</C> (the default <C>&quot;Go up one level&quot;</C>; the glyph
            is a rotated decoration the name overrides), the bold name is a plain
            button whose words are the joined label path, and each quick-link chip is
            named by its own <C>label</C> text — the icon carries no text. These are
            real <C>type=&quot;button&quot;</C> elements, tabbable while enabled — the
            opposite of Tree&rsquo;s chevron, which is <C>aria-hidden</C> and
            out of the tab order by construction. A chip whose id the tree cannot
            reach is a genuinely disabled button: unfocusable, refused by the
            pointer, and announced disabled when a screen reader browses to it.
            Clicking the name opens an <C>input</C> named by <C>pathLabel</C> (the
            default <C>&quot;Folder path&quot;</C>); a committed path that does not
            resolve marks it <C>aria-invalid</C> with a red ring and keeps it open
            for the fix, and typing clears both — the error speaks about the current
            text, not the last attempt.
          </p>
          <p>
            The search trigger, once <C>showSearch</C> is on, is a real button
            carrying <C>aria-expanded</C> and an <C>aria-controls</C> that names a
            field row which is <C>hidden</C> and <C>inert</C> while closed — mounted,
            so the reference always resolves and a typed draft outlives the field
            being hidden. The field itself is never inside the toolbar: an{" "}
            <C>input</C> wants its own tab stop, and a toolbar owns a roving keyboard
            contract the two would break. It is named by <C>searchLabel</C> through a
            visually hidden <C>label</C> rather than by its placeholder alone, so it
            keeps being named after the hint disappears under the reader&rsquo;s
            keystrokes; the ✕ inside it is <C>SearchBar</C>&rsquo;s own button, named
            through the kit catalogue.
          </p>
          <p>
            Re-rooting announces itself when the rows hold the focus: FileTree
            remembers that focus sat inside the tree wrapper, and when the browsed
            folder changes it moves focus to the first row that is not{" "}
            <C>aria-disabled=&quot;true&quot;</C> — the new contents arrive as a
            focus move, the same way arrow-key movement does in Tree. A re-root from
            ↑ or a chip does not move focus: the button keeps it, as any toolbar
            does. A committed path is the deliberate exception — the traveller typed
            a destination, so focus lands on the first row of the new contents.
            There is no live region anywhere in the component.
          </p>
          <p>
            At the ceiling the ↑ button is disabled for real, not styled to look it:
            Tab steps past it, so the ceiling is spoken only when a reader in browse
            mode reaches the button and hears its disabled state. The tree below is
            the ordinary Tree contract — <C>role=&quot;tree&quot;</C> named by{" "}
            <C>ariaLabel</C>, which Tree warns in dev about leaving unset.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    Reaches the header buttons before the tree: the ↑ button, the
                    bold-name button and the enabled quick-link chips are real
                    buttons, so they sit in the tab order ahead of the rows, and
                    disabled ones are skipped entirely. The rows keep Tree&rsquo;s
                    roving tabindex — exactly one row is a tab stop, and the arrow
                    keys do the walking. The search field, while open, is a tab stop
                    of its own outside the toolbar — closing the row with its trigger
                    hides it <C>inert</C>, so it leaves the tab order with it and the
                    committed term keeps filtering behind.
                  </>
                ),
              },
              {
                keys: ["ArrowDown", "ArrowUp"],
                action:
                  "Tree's bindings, unchanged: walk the rows drawn for the current folder, clamped at both ends, disabled rows stepped over.",
              },
              {
                keys: ["Home", "End"],
                action: "Tree's bindings: the first and the last drawn row.",
              },
              {
                keys: ["ArrowRight", "ArrowLeft"],
                action:
                  "Tree's bindings: open a branch or enter it; shut a branch or climb to its parent — inside the folder being browsed, and never past the ceiling.",
              },
              {
                keys: ["Enter"],
                action:
                  "Activates the focused row — the keyboard twin of double-click: with no onActivate a folder re-roots the browser and a file reports nothing; with one, both report to the page. It selects first, in whatever mode the rows are in. Inside the path field — opened by clicking or entering the bold header name — it is instead the commit: a path that resolves navigates, one that does not shows its error and stays open. Inside the search field it is the other commit, and the only one: typing alone changes nothing on screen, so the trigger stays plain through a draft and fills only while a term is committed.",
              },
              {
                keys: ["Escape"],
                action:
                  "Inside the path field: closes it and reverts the draft, nothing navigated. Clicking away reverts the same way — navigation only ever happens on a good Enter. Inside the search field it empties it, which releases the whole folder at once and leaves the caret in the box: a field the reader has cleared must not still be filtering.",
              },
              {
                keys: ["Space"],
                action:
                  "Pure selection, Tree's binding kept intact: never activates, so the keyboard always holds a gesture that cannot re-root anything.",
              },
              {
                keys: ["—"],
                action:
                  "No new shortcuts: FileTree adds no key handling of its own, and going up deliberately has none — Tab to the ↑ button is the keyboard path.",
              },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            The kit contributes five strings, and they are defaults rather
            than constants: <C>headerAriaLabel</C> opens as{" "}
            <C>&quot;File navigation&quot;</C>, <C>upLabel</C> as{" "}
            <C>&quot;Go up one level&quot;</C>, and <C>pathLabel</C> — the name of
            the input the header name opens into — as <C>&quot;Folder path&quot;</C>.
            The search adds two more, reachable only once <C>showSearch</C> is on:{" "}
            <C>searchLabel</C> <C>&quot;Search this folder&quot;</C>, which names the
            trigger and the field alike, and <C>searchEmptyMessage</C>{" "}
            <C>&quot;No matches in this folder&quot;</C>.
            Everything else the browser speaks belongs to the page —{" "}
            <C>rootLabel</C> has no default at all (clear it
            and the header has no bold name at the top), quick-link chips say the
            labels the page wrote, and <C>emptyMessage</C> must be supplied to say
            anything when a folder has nothing. The component consults no kit
            dictionary — nothing in FileTree.tsx looks a string up — so translated
            copy arrives only through props. The embedded <C>SearchBar</C> is a kit
            component with its own vocabulary, though: its ✕ is named through the
            catalogue, so that one word arrives translated while the field&rsquo;s
            own words stay the page&rsquo;s. The path field adds no vocabulary to
            translate either: it parses label chains, case-insensitively, so its
            grammar is whatever the data is named in. The search filter matches on
            the same terms the tree already speaks: a case-insensitive substring of
            each label, so a translated folder needs no translated search — the
            reader types what the data is named in.
          </p>
          <p>
            Nothing mirrors for RTL. The header is a plain flex row — up button,
            name, chips — with no <C>rtl:</C> variant anywhere, and the ↑ glyph is a
            physical -90&deg; turn of a right-pointing chevron, so it points up
            whichever way the page runs; the row itself orders with the
            page&rsquo;s <C>dir</C> like any flex row would. Tree&rsquo;s own rules
            carry over unchanged: the indent is a physical padding-left and its
            chevron a rotated glyph, neither of which flips.
          </p>
        </A11yTopic>

        <A11yTopic title="Contrast and motion">
          <p>
            The header&rsquo;s buttons fade rather than move: hover and focus change
            colour through <C>transition-colors</C> with no duration set, so
            Tailwind&rsquo;s default 150 ms applies, and there is no{" "}
            <C>motion-reduce</C> variant on the header or on Tree&rsquo;s chevron —
            the only motion the browser adds is the same colour fade the rows
            already carry, and it can be shortened only by the page.
          </p>
          <p>
            The chrome is neutral at every tone: the focus ring is a hard-coded
            neutral and the hover fill a translucent neutral, and the tone reaches
            only the inner Tree&rsquo;s selection tint — a violet browser still
            shows a grey focus ring on its chips, and the search trigger is the up
            button&rsquo;s twin in that respect: neutral at rest, and a neutral fill
            while a term is committed, so &quot;a filter is live&quot; never depends
            on a hue the page chose. The two colours the bar brings by itself are the
            rejected-path state — a red border and ring around the path input,
            dark-mode variants included, pairing colour with <C>aria-invalid</C> so
            it is not colour alone — and the search <C>field</C>, which is a{" "}
            <C>SearchBar</C> and so takes its focus accent, leading-icon highlight
            and clear-button hover from the tone unless <C>searchProps.color</C>{" "}
            disagrees.
            A disabled chip or a disabled ↑ is
            set apart by <C>opacity-50</C> and <C>cursor-not-allowed</C> and nothing
            else, so the one cue that a chip cannot be clicked is its dimming; at sm
            the bar is h-8 and a chip stands 24 px tall with <C>text-xs</C> labels,
            small chrome for the boundary where disabled chips live.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
