import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { OrgChartPlayground } from "./OrgChartPlayground";
import { ORG_CONTEXT_PROPS, ORG_NODE_PROPS, ORG_PROPS } from "./orgChartFixture";
import Shape from "./examples/Shape";
import shapeCode from "./examples/Shape.tsx?raw";
import Choosing from "./examples/Choosing";
import choosingCode from "./examples/Choosing.tsx?raw";
import Controlled from "./examples/Controlled";
import controlledCode from "./examples/Controlled.tsx?raw";
import Custom from "./examples/Custom";
import customCode from "./examples/Custom.tsx?raw";
import Keyboard from "./examples/Keyboard";
import keyboardCode from "./examples/Keyboard.tsx?raw";
import Naming from "./examples/Naming";
import namingCode from "./examples/Naming.tsx?raw";

export default function OrgChartPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Organization Chart"
        description="A hierarchy drawn the other way: not a list of rows but a diagram, roots centred along the top, each level under the last and elbow lines drawn between them. The nesting of the nodes is the whole shape — no prop declares a level or a width — and everything below a shut branch is not hidden, it is never rendered. Two pieces of state belong to the chart, which branches are open and which cards are chosen, and it keeps them itself until a page takes them over. The keyboard is thinner than the Tree&rsquo;s on purpose: every enabled card is its own tab stop and the component reads two keys, Enter and Space."
      />

      <OrgChartPlayground />

      <PropsTable props={ORG_PROPS} />
      <PropsTable title="What one node holds" props={ORG_NODE_PROPS} />
      <PropsTable title="What renderNode is handed" props={ORG_CONTEXT_PROPS} />

      <ExampleCard
        title="The nesting is the layout"
        description="No prop declares a level, a column or a width: roots sit side by side in one centred row, each level lands under the last, and the connectors exist only while the branch above them is open. A node without children is a plain card — no toggle, not even a disabled one — and the description is a second line of the same card, truncated rather than wrapped."
        code={shapeCode}
        filename="Shape.tsx"
      >
        <Shape />
      </ExampleCard>

      <ExampleCard
        title="Four ways to choose"
        description="None, single, multiple and checkbox differ more than their drawings. In none a card click is handled and does nothing. Single replaces, so a second click cannot clear a choice. Multiple adds and removes and publishes aria-selected. Checkbox publishes aria-checked instead, draws its box in the top-right corner and cascades over the whole branch in one selection change — and a branch whose reports are all in reads true without its descendants being clicked one by one."
        code={choosingCode}
        filename="Choosing.tsx"
      >
        <Choosing />
      </ExampleCard>

      <ExampleCard
        title="Taking the open list away"
        description="Pass expandedIds and the chart stops opening and shutting anything by itself: the toggle only reports, through onExpandedChange for the whole list and onToggle for the card that moved, and nothing moves until the page writes the list back. That is also the moment collapsible={false} becomes safe — with the page holding the list, its own buttons are the way in. The kit keeps its branch collector private, so a page wanting &quot;open everything&quot; writes its own walk."
        code={controlledCode}
        filename="Controlled.tsx"
      >
        <Controlled />
      </ExampleCard>

      <ExampleCard
        title="Drawing the card, not the chart"
        description="renderNode is handed the node, its 1-based level, whether it reads as chosen, whether it is open and whether it has children, and it replaces the icon, the label and the second line — nothing else. The card, its roles, its states, the corner checkbox and the round toggle stay the component&rsquo;s, which is the point: a page can draw a different card without drawing a less accessible one."
        code={customCode}
        filename="Custom.tsx"
      >
        <Custom />
      </ExampleCard>

      <ExampleCard
        title="Two keys, and a Tab that walks the whole chart"
        description="Tab offers every enabled card in turn, plus the toggle beside each open branch, because there is no roving tabindex concentrating the caret here. Enter and Space choose the card under focus; the component reads nothing else, so this example listens on the wrapper and reports what it hears — ArrowDown arrives at the page and moves nothing. A card marked disabled sits out of the tab order entirely."
        code={keyboardCode}
        filename="Keyboard.tsx"
      >
        <Keyboard />
      </ExampleCard>

      <ExampleCard
        title="One name, kept when the org goes"
        description="The container is named once, from ariaLabel, and keeps that name when the nodes go away: the empty state is the same role=&quot;tree&quot; box with a centred line inside it. With no emptyMessage the box renders holding nothing at all — no card, no placeholder, no word from the kit — and no live region announces the difference, so whatever emptied the chart has to say so itself."
        code={namingCode}
        filename="Naming.tsx"
      >
        <Naming />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The container is a <C>role="tree"</C> named by <C>ariaLabel</C>, and{" "}
            <C>aria-multiselectable</C> appears on it in the multiple and checkbox modes only. Each
            card is a <C>role="treeitem"</C> that names itself from its label and carries the
            position attributes a tree promises: <C>aria-level</C> counts from 1, and{" "}
            <C>aria-setsize</C> and <C>aria-posinset</C> are computed from where the card happens to
            land among its siblings. <C>aria-expanded</C> goes on branches only — a card whose{" "}
            <C>children</C> is missing or empty never gets the attribute, not even as <C>false</C> —
            and the cards under an open branch live in a <C>role="group"</C> labelled by that
            branch&rsquo;s own card id. Choosing is published in whichever dialect the mode speaks:{" "}
            <C>aria-selected</C> for single and multiple, <C>aria-checked</C> for checkbox, where a
            branch reads <C>true</C> once its whole subtree is in and <C>mixed</C> when only part of
            it is.
          </p>
          <p>
            Three pieces of furniture are deliberately silent and one is not. The checkbox box is{" "}
            <C>aria-hidden</C>, because the card already carries the state. The elbow lines are{" "}
            <C>aria-hidden</C> divs. The chevron <em>inside</em> the toggle is decorative. The
            toggle itself, though, is a real <C>button</C> with its own accessible name — so a
            reader lands on the branch twice, once as the card and once as &quot;Collapse
            Engineering&quot;, which is the honest price of giving a pointer user a target on the
            card&rsquo;s edge. An <C>emptyMessage</C> lands in a centred line of text with no live
            region, and unlike <C>Tree</C> this component runs no dev-time check for a missing{" "}
            <C>ariaLabel</C>: an unnamed chart is silent, not noisy.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    in and through the chart, one card at a time. Every enabled card carries{" "}
                    <C>tabIndex=0</C> of its own — there is no roving tabindex here, so a chart of
                    thirteen cards is thirteen stops — and the round toggle of each open branch is a
                    real button, so it is a stop too. A card marked <C>disabled</C> is given{" "}
                    <C>tabIndex=-1</C> and walked past.
                  </>
                ),
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    on a card, choose it, when the mode allows choosing. These are the only two keys
                    the component reads: in <C>&quot;none&quot;</C> they are still handled and the
                    default suppressed, then nothing happens, and a disabled card returns before any
                    of it.
                  </>
                ),
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    on the round toggle, open or shut the branch — the browser&rsquo;s own button
                    activation, with no key handling of its own. The click stops there, so toggling
                    a branch never selects the card it belongs to.
                  </>
                ),
              },
              {
                keys: ["—"],
                action: (
                  <>
                    nothing else. There are no arrow keys, no Home or End, no type-ahead to a card
                    whose label starts with a letter and no modifier chord — and a chart wider than
                    its box is left to the scrollbar, because the container only adds{" "}
                    <C>overflow-x-auto</C> and no key moves it.
                  </>
                ),
              },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Contrast and motion">
          <p>
            A chosen card is a <C>tone</C>-tinted border over a wash of the same hue, and the
            classes are assembled from the hue at render time — <C>border-&#123;tone&#125;-500</C>{" "}
            and its friends — so a hue outside the theme&rsquo;s 21 does not fail loudly, it simply
            renders no colour at all. The checkbox box goes further, to <C>bg-&#123;tone&#125;-700</C>{" "}
            with a white tick on it, and a partly chosen one draws a dash instead; both states keep
            a border as well as a fill, so the difference survives a grey-scale screen. A disabled
            card is half opacity with a not-allowed cursor, and it keeps its border and its toggle,
            which is what makes it read as unreachable rather than missing.
          </p>
          <p>
            Focus is drawn twice, on the card and on its toggle, both as a neutral{" "}
            <C>ring-2 ring-neutral-400</C> with an offset — never in the tone, so a chosen card and
            its focus ring cannot be mistaken for each other. The only motion is the
            chevron&rsquo;s quarter turn, <C>transition-transform duration-150</C>, and there is no{" "}
            <C>motion-reduce</C> variant anywhere in the file: the rotation is small, but it is not
            formally reduced for anyone who asks for less.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Nothing here is localised. The component imports no <C>useI18n</C>, asks the i18n engine
            for no <C>kit.</C> key, and the built-in dictionary carries no namespace for it — so
            every word a reader hears in this chart is a word the page supplied: the labels, the
            descriptions, the <C>emptyMessage</C>, the container&rsquo;s name.
          </p>
          <p>
            One string is the kit&rsquo;s own, and it is English: the toggle names itself{" "}
            <C>&quot;Collapse &#123;label&#125;&quot;</C> or <C>&quot;Expand &#123;label&#125;&quot;</C>{" "}
            around the node&rsquo;s label, so a page that localises everything else still leaves
            that verb in English — and it cannot substitute its own toggle, because the button is
            not exposed. Two more properties punish a translated UI in silence. The label and the
            description are <C>truncate</C>d against the card&rsquo;s own width, so a longer
            translation loses its tail rather than growing the card; and the layout is written in
            physical properties — <C>left-1/2</C>, <C>right-1.5</C>, <C>-bottom-2.5</C>,{" "}
            <C>px-4</C>, <C>gap-10</C> — with no <C>rtl:</C> variant and no logical property, so a
            mirrored page still gets its checkbox and its count badge on the physical right.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
