import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { TimelinePanelPlayground } from "./TimelinePanelPlayground";
import {
  TIMELINE_ACTION_PROPS,
  TIMELINE_ITEM_PROPS,
  TIMELINE_OVERFLOW_PROPS,
  TIMELINE_PROPS,
} from "./timelinePanelFixture";
import Anatomy from "./examples/Anatomy";
import anatomyCode from "./examples/Anatomy.tsx?raw";
import Depth from "./examples/Depth";
import depthCode from "./examples/Depth.tsx?raw";
import Loaders from "./examples/Loaders";
import loadersCode from "./examples/Loaders.tsx?raw";
import Surfaces from "./examples/Surfaces";
import surfacesCode from "./examples/Surfaces.tsx?raw";
import Rail from "./examples/Rail";
import railCode from "./examples/Rail.tsx?raw";
import Words from "./examples/Words";
import wordsCode from "./examples/Words.tsx?raw";

export default function TimelinePanelPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Timeline Panel"
        description="A Panel with a rail drawn beside its rows: an SVG trunk, an anchor for the root and another for wherever the timeline has got to, and an elbow connector to every indented row. The drawing is measured, not declared — the component asks each row for its rendered height and draws the rail from the answer, which is why a row that has not been laid out yet leaves no rail at all. Nothing here is a list: the rows are plain divs, the only focusable things are the buttons inside them, and the one English sentence the kit supplies is the empty message."
      />

      <TimelinePanelPlayground />

      <PropsTable props={TIMELINE_PROPS} />
      <PropsTable title="What one row holds" props={TIMELINE_ITEM_PROPS} />
      <PropsTable title="What a row's button holds" props={TIMELINE_ACTION_PROPS} />
      <PropsTable title="What the ⋮ menu holds" props={TIMELINE_OVERFLOW_PROPS} />

      <ExampleCard
        title="Every piece of the anatomy at once"
        description="One row is the root, so it gets a filled anchor on the trunk; one is current, so the trunk turns dashed below it and its own anchor breathes; two are indented, so they are reached by an elbow rather than by the trunk; one carries two buttons, a disabled one among them, and one carries a ⋮ menu. The header takes an object and gets a Button, or takes a node and gets exactly that node. None of the rows is clickable — the buttons are the whole of the interaction."
        code={anatomyCode}
        filename="Anatomy.tsx"
      >
        <Anatomy />
      </ExampleCard>

      <ExampleCard
        title="Five columns asked for, three given"
        description="Depth is a number on the row and it is paid for in 44px columns, added to the 28px the rail occupies — and then capped at three, so a fourth and a fifth row sit in the same column and their elbows overlap. It is inline padding on the row, not a margin, and the icon and the anchor never move with it: only the content shifts. The last row here has no icon, so its elbow ends in the empty 32px slot where an icon would have stood, because the connector is aimed at the middle of that slot whether or not anything is drawn in it."
        code={depthCode}
        filename="Depth.tsx"
      >
        <Depth />
      </ExampleCard>

      <ExampleCard
        title="Three ways to be loading"
        description="Loading with nothing loaded puts a loader alone in the body — the empty message is not drawn at all while it is up — and the header keeps its title without its button, because a withheld button is the kit&rsquo;s answer to a busy card. Loading over rows keeps the rows where they are and lays a glass overlay on top, with pointer-events off underneath. skeleton is the third: placeholders drawn in this timeline&rsquo;s own geometry — the rail gap, the icon circle, two bars in place of the two lines, and as many of them as the card would have drawn — so the layout does not jump when the rows arrive, and the header button steps out for a chip so the header keeps its height. Every one of those cards publishes aria-busy, and the skeleton is aria-hidden, so a reader is told the card is busy and nothing else."
        code={loadersCode}
        filename="Loaders.tsx"
      >
        <Loaders />
      </ExampleCard>

      <ExampleCard
        title="It is a Panel, down to its fill"
        description="variant, tone, padding, corner, fullWidth, hoverShadow and the three glass knobs are all forwarded to a Panel rather than re-implemented, which is why vibrancy and glassOpacity mean nothing on an opaque surface and why the copy colours come from the surface the Panel publishes — a subtitle on a glass card over a photo stays legible because the Panel says what is behind it. raisedSurface belongs to the same family: it forces the first nested-panels step, which is the difference between a tinted card and a tinted card on a background of its own colour."
        code={surfacesCode}
        filename="Surfaces.tsx"
      >
        <Surfaces />
      </ExampleCard>

      <ExampleCard
        title="What the rail is made of"
        description="lineColor overrides the trunk and the elbows together — one string, any CSS colour — while the anchors keep the tone's own fill. showTrunkDots puts a small circle on the trunk at every row that is neither root nor current, and only on the solid stretch above the current anchor: past it, nothing is dotted because nothing is solid. animate={false} takes the rail's fade-in, the rows' 45px stagger and the anchor's pulse in one go; with it on, the rows carry an inline animation delay of 45ms each, capped at twelve rows so a long list does not trickle in forever."
        code={railCode}
        filename="Rail.tsx"
      >
        <Rail />
      </ExampleCard>

      <ExampleCard
        title="Two sentences the kit says for itself"
        description="Empty with no emptyState is not an empty box: the kit draws its own centred line, “Nothing to show yet.”, in the surface's muted colour — the only string in this component that a page cannot replace through a prop, since the button that names the ⋮ menu, &quot;More actions&quot;, is not exposed at all. Neither sits in a live region, so a card that empties while a reader is on the page says nothing about having emptied. The menu, when it is open, is the kit's DropdownMenu: a real role=&quot;menu&quot; of role=&quot;menuitem&quot; buttons, portalled out of the card."
        code={wordsCode}
        filename="Words.tsx"
      >
        <Words />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            There is no list here to announce. The rows are plain <C>div</C>s —{" "}
            <C>flex items-center gap-2 py-2.5</C> with an inline padding — and none of them
            carries a role, a name or a state, so a reader walking the card with a screen
            reader hears text and buttons, not &quot;four items&quot;. The heading is an{" "}
            <C>h3</C> whatever the page's own outline is, and the whole card is{" "}
            <C>Panel</C>, which means the surface text tokens come from the Panel rather than
            from the component: on a glass card the copy steps up a shade so it does not fade
            into the photo behind it.
          </p>
          <p>
            Two things are deliberately silent. The rail is one <C>svg</C> with{" "}
            <C>aria-hidden=&quot;true&quot;</C> and <C>pointer-events: none</C> — trunk,
            anchors, elbows and dots are decoration, and the only place a reader learns that a
            row is current is the row's own text. The skeleton is <C>aria-hidden</C> too, so a
            loading card announces nothing but its <C>aria-busy=&quot;true&quot;</C>, which{" "}
            <C>Panel</C> puts on the card itself. Beyond that the card has exactly two named
            controls of its own: whatever <C>headerAction</C> renders, and the ⋮ button, whose
            accessible name is the kit&rsquo;s own <C>&quot;More actions&quot;</C>. While the card
            is loading it has one, not two — the header&rsquo;s button is withheld until the card
            is idle, and in skeleton mode it leaves a <C>aria-hidden</C> chip behind so the header
            does not change height. Row buttons are real buttons; the row around them is not a
            button, and clicking a row does nothing.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    into and out of the card, stopping at the header button, at every row
                    button and at every ⋮ button. The rows themselves are not focusable — there
                    is no roving tabindex and no caret to move, because there is no selection to
                    move it through.
                  </>
                ),
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    on a button — a row&rsquo;s action, the header&rsquo;s action or the ⋮ —
                    activate it. This is the browser&rsquo;s own button behaviour; the timeline
                    reads no keys of its own, and the row around those buttons has no handler at
                    all: <C>TimelinePanelItem</C> offers no <C>onClick</C>, so clicking a row
                    does nothing whatever.
                  </>
                ),
              },
              {
                keys: ["ArrowDown", "ArrowUp", "Home", "End"],
                action: (
                  <>
                    once the ⋮ menu is open, move the active item — wrapping at both ends —
                    because the menu is the kit&rsquo;s <C>DropdownMenu</C> and its items are{" "}
                    <C>role=&quot;menuitem&quot;</C> buttons with a roving tabindex: exactly one
                    of them is a tab stop at a time.
                  </>
                ),
              },
              {
                keys: ["Escape", "Tab"],
                action: (
                  <>
                    close an open menu. Escape is caught by the menu itself and stops there; Tab
                    closes it too and&#160;
                    <C>preventDefault</C>s, so focus cannot walk out through an open menu — the
                    item that had focus unmounts with it and focus goes back to the ⋮ button that
                    opened the menu. That is the ARIA menu-button pattern, not a dialog: the menu
                    never traps.
                  </>
                ),
              },
              {
                keys: ["—"],
                action: (
                  <>
                    nothing else, and in particular nothing on the rows: no arrow keys to walk
                    them, no Home or End, no type-ahead, no PageUp, and no key that scrolls —
                    this Panel is handed <C>scrollable=&#123;false&#125;</C>, so the card is as
                    tall as its rows and the page does the scrolling.
                  </>
                ),
              },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Contrast and motion">
          <p>
            The rail&rsquo;s colours are not Tailwind classes but hex pairs from the same token
            table the tree rail uses, resolved by whether the page sits in dark mode:{" "}
            <C>tone=&quot;none&quot;</C> — the default — draws neutral grey{" "}
            <C>#d4d4d4</C> in light and <C>#525252</C> in dark, and a hue brings its own two
            values with it. <C>lineColor</C> overrides trunk and elbows together and is taken
            verbatim, so a colour chosen for contrast in one mode is the same colour in the
            other. The anchors are distinguished by shape as well as colour: the root is a
            filled disc with a dot in it, the current one a ring over the surface, and the
            dashed trunk below it says as much in geometry as in hue.
          </p>
          <p>
            The skeleton is <C>bg-black/10 dark:bg-white/10</C> rather than a fixed grey, so the
            same bars read on a solid card and on glass. Its pulse carries{" "}
            <C>motion-reduce:animate-none</C> inline, and the three animations{" "}
            <C>animate</C> switches on — <C>timeline-row-enter</C>, <C>timeline-rail-draw</C> and{" "}
            <C>timeline-current-pulse</C> — are all killed by the kit&rsquo;s global{" "}
            <C>prefers-reduced-motion</C> block, so the docstring&rsquo;s promise that motion is
            suppressed on request is kept here, in both directions.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Nothing here is localised. The component imports no <C>useI18n</C>, asks for no{" "}
            <C>kit.</C> key, and the built-in dictionary carries no namespace for it. Every word
            a reader hears is a word the page supplied — titles, subtitles, button labels, menu
            labels — with two exceptions, both hard-coded English and neither of them a prop:
            the empty message <C>&quot;Nothing to show yet.&quot;</C>, which{" "}
            <C>emptyState</C> can replace but not translate, and{" "}
            <C>&quot;More actions&quot;</C>, the ⋮ button&rsquo;s accessible name, which a page
            cannot reach at all because the button is not exposed.
          </p>
          <p>
            Two more properties punish a translated UI quietly. Both lines of a row are{" "}
            <C>truncate</C>d, so a longer translation loses its tail rather than growing the
            card — and since the row is measured for the rail, a row that did grow would simply
            move the anchors down. And the whole left side is written in physical pixels:{" "}
            <C>paddingLeft</C> computed as 28 plus 44 per depth step, the SVG absolutely
            positioned at <C>left: 0</C>, the trunk drawn at 12px, the ⋮ and the action buttons
            pushed to the physical right. There is no <C>rtl:</C> variant and no logical
            property anywhere in the file, so a mirrored page still gets its rail on the left
            and its text running into it.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
