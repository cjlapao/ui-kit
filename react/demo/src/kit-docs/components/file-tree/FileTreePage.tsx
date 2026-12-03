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
import Activations from "./examples/Activations";
import activationsCode from "./examples/Activations.tsx?raw";

export default function FileTreePage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="FileTree"
        description="A file browser built on Tree: a header strip — an up button, the bold name of the folder being browsed, quick-link chips — sits over the contents of one folder, and going up re-roots the tree instead of unfolding: the levels above the current folder are not hidden, they are never rendered. topId is the ceiling of that browsing: ↑ is disabled there, a currentId above it is reported but clamped down, and a quick link outside its subtree renders disabled rather than broken. The rows are Tree's, unchanged — single click selects and opens a folder, double-click or Enter activates — except that activating a folder enters it when the page supplies no onActivate, and reports to the page when it does. The kit speaks two words by default, a name for the toolbar and one for the up button; everything else the browser says belongs to the page."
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
        title="Owning double-click"
        description="With onActivate the page owns the activation gesture: double-click and Enter report the node and nothing re-roots — the folder stays on screen, and the double-click&rsquo;s pairing has already undone the first click&rsquo;s fold flip, so the row is left exactly as it was. Files take the same call; this is where an opener goes. Browsing continues the pointer way: single click still selects and opens a folder in place."
        code={activationsCode}
        filename="Activations.tsx"
      >
        <Activations />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The header is a <C>role=&quot;toolbar&quot;</C> region named by{" "}
            <C>headerAriaLabel</C> — the kit says <C>&quot;File navigation&quot;</C>{" "}
            unless the page overwrites it. Inside it the up button is named by{" "}
            <C>upLabel</C> (the default <C>&quot;Go up one level&quot;</C>; the glyph
            is a rotated decoration the name overrides) and each quick-link chip is
            named by its own <C>label</C> text — the icon carries no text. These are
            real <C>type=&quot;button&quot;</C> elements, tabbable while enabled — the
            opposite of Tree&rsquo;s chevron, which is <C>aria-hidden</C> and
            out of the tab order by construction. A chip whose id the tree cannot
            reach is a genuinely disabled button: unfocusable, refused by the
            pointer, and announced disabled when a screen reader browses to it.
          </p>
          <p>
            Re-rooting announces itself when the rows hold the focus: FileTree
            remembers that focus sat inside the tree wrapper, and when the browsed
            folder changes it moves focus to the first row that is not{" "}
            <C>aria-disabled=&quot;true&quot;</C> — the new contents arrive as a
            focus move, the same way arrow-key movement does in Tree. A re-root from
            the header does not move focus: the button keeps it, as any toolbar
            does, and there is no live region anywhere in the component — the new
            folder&rsquo;s contents wait for the reader to Tab back into the tree.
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
                    Reaches the header buttons before the tree: the ↑ button and the
                    enabled quick-link chips are real buttons, so they sit in the tab
                    order ahead of the rows, and disabled ones are skipped entirely.
                    The rows keep Tree&rsquo;s roving tabindex — exactly one row is a
                    tab stop, and the arrow keys do the walking.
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
                  "Activates the focused row — the keyboard twin of double-click: with no onActivate a folder re-roots the browser and a file reports nothing; with one, both report to the page. It selects first, in whatever mode the rows are in.",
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
            The kit contributes exactly two strings, and they are defaults rather
            than constants: <C>headerAriaLabel</C> opens as{" "}
            <C>&quot;File navigation&quot;</C> and <C>upLabel</C> as{" "}
            <C>&quot;Go up one level&quot;</C>. Everything else the browser speaks
            belongs to the page — <C>rootLabel</C> has no default at all (clear it
            and the header has no bold name at the top), quick-link chips say the
            labels the page wrote, and <C>emptyMessage</C> must be supplied to say
            anything when a folder has nothing. The component consults no kit
            dictionary — nothing in FileTree.tsx looks a string up — so translated
            copy arrives only through props.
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
            shows a grey focus ring on its chips. A disabled chip or a disabled ↑ is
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
