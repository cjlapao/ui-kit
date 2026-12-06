import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { TreePlayground } from "./TreePlayground";
import { TREE_ITEM_PROPS, TREE_PROPS, TREE_TAG_PROPS } from "./treeFixture";
import Shape from "./examples/Shape";
import shapeCode from "./examples/Shape.tsx?raw";
import Choosing from "./examples/Choosing";
import choosingCode from "./examples/Choosing.tsx?raw";
import Controlled from "./examples/Controlled";
import controlledCode from "./examples/Controlled.tsx?raw";
import Filtering from "./examples/Filtering";
import filteringCode from "./examples/Filtering.tsx?raw";
import Keyboard from "./examples/Keyboard";
import keyboardCode from "./examples/Keyboard.tsx?raw";
import Naming from "./examples/Naming";
import namingCode from "./examples/Naming.tsx?raw";

export default function TreePage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Tree"
        description="A hierarchy in, a list of rows out. The nesting of the items is the whole shape — nothing declares levels — and the tree keeps the two pieces of state that belong to it, which branches are open and which rows are chosen, unless a page takes them over. Rows are divs with role=&quot;treeitem&quot; carrying a roving tabindex, so the keyboard path is the arrow keys; the chevron that opens a branch is a pointer-only affordance, hidden from assistive tech and out of the tab order on purpose."
      />

      <TreePlayground />

      <PropsTable props={TREE_PROPS} />
      <PropsTable title="What one entry holds" props={TREE_ITEM_PROPS} />
      <PropsTable title="What one trailing tag holds" props={TREE_TAG_PROPS} />

      <ExampleCard
        title="The list is the shape"
        description="No prop declares a level, a row count or a column: the nesting of items decides it, a root without children is a plain row with no chevron, and aria-level, aria-setsize and aria-posinset are computed from the position each row happens to land in. Rows below a shut branch are not hidden — they are not rendered at all."
        code={shapeCode}
        filename="Shape.tsx"
      >
        <Shape />
      </ExampleCard>

      <ExampleCard
        title="Four ways to choose"
        description="None, single, multiple and checkbox differ more than their drawings: in none a row click does nothing at all, single replaces rather than toggles so a second click cannot clear a choice, and checkbox swaps aria-selected for aria-checked and derives a branch from its files — a branch whose files are all listed reads as checked, and its own id never enters the selection."
        code={choosingCode}
        filename="Choosing.tsx"
      >
        <Choosing />
      </ExampleCard>

      <ExampleCard
        title="Taking the open list away"
        description="Pass expandedIds and the tree stops opening and shutting anything by itself: the chevron and the arrows only report through onExpandedChange, so the page has to hold the list for the clicks to mean anything. onToggle is the single-row view of the same event, and collectExpandableIds is the kit&rsquo;s own helper for &quot;every branch, in tree order&quot;."
        code={controlledCode}
        filename="Controlled.tsx"
      >
        <Controlled />
      </ExampleCard>

      <ExampleCard
        title="A filter is not a fold"
        description="The filter is a case-insensitive substring of the label — not of the icon name, not of the id. A branch stays because something below it matches, and a kept row is open exactly when the filter kept a row under it: one that survived on its own name alone is drawn as a plain row, with no chevron and nothing beneath it. Clear the box and the folds the reader had made come back, because the filter never wrote to the open list."
        code={filteringCode}
        filename="Filtering.tsx"
      >
        <Filtering />
      </ExampleCard>

      <ExampleCard
        title="The arrow keys are the only way in"
        description="Exactly one row is a tab stop at a time, so Tab gets a reader into the tree and straight back out of it. Down and up walk the rows that are drawn, Home and End jump to the ends without wrapping, Right opens a branch and then enters it, Left shuts one and climbs to the parent, and Enter or Space chooses. The chevron is aria-hidden and carries tabIndex=-1, so a keyboard user never reaches it — and never needs to."
        code={keyboardCode}
        filename="Keyboard.tsx"
      >
        <Keyboard />
      </ExampleCard>

      <ExampleCard
        title="Two things the page owes"
        description="The container is a role=&quot;tree&quot; that a screen reader announces by name, and the name is ariaLabel: without it the kit&rsquo;s dev check logs a warning and the reader lands on an unnamed group. An empty tree has no word of its own either — with no emptyMessage the region renders with nothing inside it, which looks less like an empty folder than like a component that failed to draw."
        code={namingCode}
        filename="Naming.tsx"
      >
        <Naming />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The container is <C>role="tree"</C> named by <C>ariaLabel</C>; every row is{" "}
            <C>role="treeitem"</C> named by its own <C>aria-label</C>, which is the label text —
            so an icon that carries meaning has to be repeated in the label, because nothing
            announces it. Position is published three ways on each row: <C>aria-level</C>,{" "}
            <C>aria-setsize</C> and <C>aria-posinset</C>, all counted over the rows{" "}
            <em>currently drawn</em>, so a filter renumbers the siblings rather than hiding
            them. A branch adds <C>aria-expanded</C>; a row without children never gets the
            attribute, not even as <C>false</C>, and the children live in a{" "}
            <C>role="group"</C> labelled by their parent&rsquo;s row. Choosing is published in
            whichever dialect the mode speaks: <C>aria-selected</C> for single and multiple,{" "}
            <C>aria-checked</C> for checkbox — where a branch whose files are all chosen reads{" "}
            <C>true</C> and a partially chosen one <C>mixed</C>, without the branch&rsquo;s id
            ever entering the value. <C>aria-multiselectable</C> appears on the container in
            multiple and checkbox modes only. Two pieces of the row are deliberately silent: the
            chevron is <C>aria-hidden</C> with <C>tabIndex=-1</C>, and the checkbox box is{" "}
            <C>aria-hidden</C> because the row already carries the state — a screen reader reads
            a row, not a row plus its furniture. An <C>emptyMessage</C> lands in a plain line of
            text: no live region, so a filter that empties the tree is announced by nothing more
            polite than the next time the reader happens to look.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    in, and straight back out. The rows hold a roving tabindex, so exactly one
                    row is reachable at a time and the container itself is not a tab stop; focus
                    starts on the first enabled row, or on the first chosen one if something is
                    already chosen.
                  </>
                ),
              },
              {
                keys: ["ArrowDown", "ArrowUp"],
                action: (
                  <>
                    move through the rows that are drawn. Both ends clamp — there is no wrap —
                    and rows marked <C>disabled</C> are left out of the list entirely, so the
                    caret steps over them.
                  </>
                ),
              },
              {
                keys: ["Home", "End"],
                action: <>the first and the last drawn row, skipping anything disabled.</>,
              },
              {
                keys: ["ArrowRight"],
                action: (
                  <>
                    on a shut branch, opens it. On an open one it moves to the first child. With
                    a filter standing there is seldom anything left to open — a kept row is open
                    only where the filter kept a row under it, and a branch kept by its own name
                    is drawn as a plain row, so the key mostly walks into the child.
                  </>
                ),
              },
              {
                keys: ["ArrowLeft"],
                action: (
                  <>
                    on an open branch, shuts it. On any other row it climbs to the parent, and
                    on a top-level row it does nothing at all. A shut branch is not collapsed by
                    a filter: while one stands, this key only climbs.
                  </>
                ),
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    choose the row under focus, when the mode allows choosing. In{" "}
                    <C>&quot;none&quot;</C> the keys are handled and then do nothing: no
                    selection, no expansion, no callback.
                  </>
                ),
              },
              {
                keys: ["—"],
                action: (
                  <>
                    no other key does anything. There is no type-ahead, so typing{" "}
                    <C>c</C> does not jump to a row called Content; there is no{" "}
                    <C>*</C> to open every sibling, no <C>PageDown</C>, and no modifier — a
                    control-click is a plain click, because multiple mode adds and removes
                    without one.
                  </>
                ),
              },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Contrast and motion">
          <p>
            A chosen row is a tint plus a colour change — <C>{`bg-{tone}-50/80`}</C> with{" "}
            <C>{`text-{tone}-800`}</C> (and <C>{`dark:bg-{tone}-500/10`}</C> /{" "}
            <C>{`dark:text-{tone}-300`}</C>) — and it loses its hover fill at the same time,
            because the row&rsquo;s classes are an either/or: a chosen row stops answering the
            pointer. The focus ring is deliberately not the tone: two inset rings in neutral, so
            a saturated hue cannot swallow the one thing that says where the keyboard is. A
            checkbox distinguishes its states by shape before colour — a tick for checked, a
            horizontal dash for mixed — and the glyph flips between white and near-black with the
            theme rather than riding on the hue alone. A disabled row is the honest weak point:
            half opacity and a not-allowed cursor are the only differences, with the same text,
            the same chevron and the same row height, and the chevron still takes the click it
            will refuse. Motion is three 150 ms affairs — the chevron&rsquo;s quarter turn, the
            rows&rsquo; colour transition, and nothing else — and none of them carries a{" "}
            <C>motion-reduce</C> guard, so a page that must hold still supplies its own. Labels
            truncate with an ellipsis, which is a visual loss only: the row&rsquo;s accessible
            name is still the whole label.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            This component reads no dictionary, and has nothing to read: every word on screen is
            the page&rsquo;s — the labels, the <C>ariaLabel</C>, and the <C>emptyMessage</C>{" "}
            that has no default in the first place. There is no built-in &quot;No items&quot;
            line to translate, which is why an empty tree with no message says nothing at all in
            any language. What the component does with a reader&rsquo;s language is three things,
            all physical rather than linguistic. Indentation is inline{" "}
            <C>paddingLeft</C> in pixels — 20 px a level at the larger size, 16 px at the smaller
            — and the chevron is a right-pointing glyph turned a quarter turn when a branch
            opens, so neither mirrors for a right-to-left locale: the hierarchy reads the same
            direction in Hebrew as in Arabic, and a page that needs mirroring supplies the
            transform. The filter compares lower-cased strings without a locale argument, so a
            script whose case folding is locale-dependent can lose a match a reader can see; a
            page that cares normalises the query before handing it over. And the rows themselves
            are text, so translation is a matter of the data: a label that grows 30% when
            Germanified simply truncates earlier, since the row is a single non-wrapping line.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
