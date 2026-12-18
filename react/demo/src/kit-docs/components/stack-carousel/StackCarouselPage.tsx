/**
 * The Stack Carousel page.
 *
 * Four claims this page insists on saying out loud, each of them readable off the
 * rendered stage rather than off a docstring: the deck answers arrow keys only
 * while the deck itself holds focus, because the one key handler in the file
 * returns as soon as `event.target !== event.currentTarget`; every card behind the
 * front one is mounted, measured, made `invisible` and then made `inert`, and the
 * only way to any of them is the full-face button the component puts over it; the
 * status line is a polite live region that `showStatus` hides with `sr-only`
 * rather than removes; and the eight sentences the component speaks are string
 * literals in a file that has never heard of the dictionary — no catalog holds any
 * of them, so no language but English ever reaches a reader.
 */
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import ControlledDeck from "./examples/ControlledDeck";
import controlledDeckCode from "./examples/ControlledDeck.tsx?raw";
import CustomDeck from "./examples/CustomDeck";
import customDeckCode from "./examples/CustomDeck.tsx?raw";
import ExpandableDeck from "./examples/ExpandableDeck";
import expandableDeckCode from "./examples/ExpandableDeck.tsx?raw";
import Finite from "./examples/Finite";
import finiteCode from "./examples/Finite.tsx?raw";
import HoverDeck from "./examples/HoverDeck";
import hoverDeckCode from "./examples/HoverDeck.tsx?raw";
import QuietDeck from "./examples/QuietDeck";
import quietDeckCode from "./examples/QuietDeck.tsx?raw";
import StackCarouselPlayground from "./StackCarouselPlayground";
import Tasks from "./examples/Tasks";
import tasksCode from "./examples/Tasks.tsx?raw";
import {
  COLLAPSE_LABEL_DEFAULT,
  EMPTY_STATE_DEFAULT,
  EXPAND_LABEL_DEFAULT,
  ITEM_LABEL_PREFIX,
  LITERALS_CODE,
  NEXT_LABEL_DEFAULT,
  PEEK_LABEL_PREFIX,
  PREV_LABEL_DEFAULT,
  REGION_LABEL_DEFAULT,
  STACK_COPY,
  STACK_DECK_PROPS,
  STACK_EXPANSION_PROPS,
  STACK_GEOMETRY_PROPS,
  STACK_KEYS,
  STACK_KEYLESS,
  STACK_NAVIGATION_PROPS,
  STACK_SURFACE_PROPS,
} from "./stackCarouselFixture";

export default function StackCarouselPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Stack Carousel"
        description="One active card over a circular deck. Wheel, swipe, use the arrow keys, or click a peeking card to bring it forward. Up to three layers are visible; the stack follows the active card's height."
      />

      <StackCarouselPlayground />

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          <C>items</C> is the only required prop, and it is also the gate on everything
          else: <C>navigate</C> returns before it normalises anything while the array
          holds fewer than two entries, so a deck of one card answers no key, no wheel,
          no swipe and no click — and its two navigators are not rendered at all, because
          the footer asks for <C>items.length &gt; 1</C> too. Two is the smallest deck
          that behaves like a deck.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          The layers are not a window over your items, they are a second arithmetic.{" "}
          <C>visibleCount</C> is truncated, floored at one, capped at three, and then cut
          again by <C>loop</C>: with wrapping off the deck can only peek at what is left
          ahead of the front card, so the last card of a finite deck stands alone with
          nothing behind it. What is mounted is what is in the document — the front card,
          one layer per rank, and the card that has just left, which stays for <C>300</C>{" "}
          milliseconds at rank <C>-1</C> so it can animate out with <C>opacity 0</C> and{" "}
          <C>pointer-events: none</C>. The track's height is the measured height of the
          active card plus <C>(layers − 1) × stackOffset</C>, taken from a{" "}
          <C>ResizeObserver</C> on that one card, which is why a card that grows grows
          the whole deck.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          There are five ways into the next card and they are not equally obvious. The two
          navigators are real buttons, drawn as <C>↑</C> and <C>↓</C> and named by{" "}
          <C>previousLabel</C> and <C>nextLabel</C>; the wheel accumulates <C>deltaY</C>{" "}
          until it passes twenty-four pixels and then swallows the rest of that gesture by
          setting its accumulator to <C>Infinity</C>; a swipe needs a single touch, at
          least <C>35</C> pixels of vertical travel and more vertical than horizontal; the
          arrow keys need the deck itself focused; and each peeking card carries an
          invisible full-face <C>button</C> named <C>{PEEK_LABEL_PREFIX} …</C> that is the
          only way to reach a card that is not in front. All five run through the same{" "}
          <C>navigate</C>, so all five are normalised by <C>loop</C>, all five are refused
          below two items, and none of them fires <C>onActiveIndexChange</C> when the
          target is the card already in front.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Expansion is gated twice over. <C>isExpanded</C> is{" "}
          <C>expandable &amp;&amp; (expanded ?? internalExpanded)</C>, so an{" "}
          <C>expanded</C> prop without <C>expandable</C> is read and then discarded, and{" "}
          <C>defaultExpanded</C> is a one-shot seed into that internal state. A deck opened
          by hovering is a different animal from a deck opened by the button:{" "}
          <C>armHover</C> refuses touch pointers, and only the hover-opened one ever closes
          itself on pointer leave, because the button's own click clears the flag the
          collapse reads. While the deck is a list, the key handler, the wheel listener and
          the swipe handler all return before they read a thing, which is the point — an
          open list scrolls with the page.
        </p>
      </section>

      <PropsTable title="The deck and its cards" props={STACK_DECK_PROPS} />
      <PropsTable title="Layers and wrapping" props={STACK_GEOMETRY_PROPS} />
      <PropsTable title="Getting to the next card" props={STACK_NAVIGATION_PROPS} />
      <PropsTable title="Expansion" props={STACK_EXPANSION_PROPS} />
      <PropsTable title="Surface, picked from Panel" props={STACK_SURFACE_PROPS} />

      <ExampleCard
        title="Circular task deck"
        description="Five items, three visible layers, and cards with different heights. Click either exposed strip, or scroll over the deck. The action inside the front card remains a normal button."
        filename="Tasks.tsx"
        code={tasksCode}
      >
        <Tasks />
      </ExampleCard>
      <ExampleCard
        title="A deck that ends"
        description="With loop off the index is clamped instead of wrapped, the navigator at that end disables itself, and the layers thin to whatever is left ahead of the front card."
        filename="Finite.tsx"
        code={finiteCode}
      >
        <Finite />
      </ExampleCard>
      <ExampleCard
        title="An app that owns the front card"
        description="activeIndex and onActiveIndexChange together, with the app's own buttons beside the deck. The deck still moves itself on a wheel or a swipe — it simply asks, and the app decides."
        filename="ControlledDeck.tsx"
        code={controlledDeckCode}
      >
        <ControlledDeck />
      </ExampleCard>
      <ExampleCard
        title="Open it into a list"
        description="expandable with the footer's own toggle and a consumer button outside the deck. The button's click clears the hover flag, so a list opened this way stays open until it is closed."
        filename="ExpandableDeck.tsx"
        code={expandableDeckCode}
      >
        <ExpandableDeck />
      </ExampleCard>
      <ExampleCard
        title="Open it on a still pointer"
        description="expandOnHover with both delays named. Any wheel event restarts the timer, including one a card's own scroll area consumes, and only a list opened this way collapses when the pointer leaves."
        filename="HoverDeck.tsx"
        code={hoverDeckCode}
      >
        <HoverDeck />
      </ExampleCard>
      <ExampleCard
        title="A quiet deck"
        description="No navigators and no visible status line. The status element stays in the document with the sr-only class, so a screen reader still hears every move that a pointer user can no longer see."
        filename="QuietDeck.tsx"
        code={quietDeckCode}
      >
        <QuietDeck />
      </ExampleCard>
      <ExampleCard
        title="Empty, renamed, and surfaced"
        description="An empty items array with emptyState in its place, the region and the two navigators named in the app's own words, and the six Panel props set on every card at once."
        filename="CustomDeck.tsx"
        code={customDeckCode}
      >
        <CustomDeck />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The root is a <C>region</C> with{" "}
            <C>aria-roledescription=&#123;"carousel"&#125;</C> and{" "}
            <C>tabIndex=&#123;0&#125;</C> written into the file, not handed in as props:
            the only one of the three an app can name is the label. Below it, every card
            but the one in front is mounted for the height measurement and then wrapped in
            a div carrying both <C>inert</C> and{" "}
            <C>aria-hidden=&#123;"true"&#125;</C>, with its content wrapped in{" "}
            <C>invisible</C> as well — so the deck is one announced card plus a row of
            buttons, and the text behind them is in the document without being reachable.
            The card that has just left is announced the same way while it fades. Opening
            the deck is the exception: <C>active</C> is <C>isExpanded || rank === 0</C>, so
            in the list every card is un-inert at once, and that is the only moment a
            reader can hear a card that was never announced before.
          </p>
          <p>
            The announcement lives in one span the whole deck shares: <C>role="status"</C>,{" "}
            <C>aria-live="polite"</C>, <C>aria-atomic="true"</C>, holding the active item's
            name, the position and the total — and that span is what <C>showStatus</C>{" "}
            hides rather than removes, which is the behaviour its own docstring promises
            when it says screen readers still receive the navigation.{" "}
            <C>showNavigators=&#123;false&#125;</C> is the sharper of the two switches: the
            navigators are the only controls in the deck that a pointer user can see, and
            the status line cannot be clicked.
          </p>
          <p>
            What is not announced is the empty deck. With no items the whole deck — track,
            status line, navigators — is replaced by a plain <C>div</C> of muted text
            holding <C>emptyState</C>, with no <C>role</C> and no <C>aria-live</C>, so an
            empty queue is discovered by walking into it rather than announced. Neither is
            a list opening: expansion is a layout change with no live region on either
            side of it, so a reader learns the deck became a list by finding the new
            buttons.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            There is exactly one key handler in this file, and it sits on the region root.
            It opens with three refusals worth naming: it returns if the app's own{" "}
            <C>onKeyDown</C> already prevented the event, if{" "}
            <C>event.target !== event.currentTarget</C> — so the keys answer the deck and
            nobody else, and a key pressed inside the front card's own button or text field
            never moves it — and if the deck is expanded. Then it maps six keys and refuses
            everything else, and it only prevents the event when the target is a real move
            and there is more than one item.
          </p>
          <KeyboardSupportTable bindings={STACK_KEYS} />
          <p>
            Note what the handler does <C>not</C> name. There is no PageUp, PageDown or
            Escape, and the deck is not a tab stop pattern: <C>Tab</C> is left alone, which
            is how you get out of a deck at all. Because every card behind the front one is{" "}
            <C>inert</C>, the tab order is the region, then the front card's own controls,
            then the footer's buttons — and the full-face <C>button</C> on each peeking
            layer is the single route to a card that is not in front. With{" "}
            <C>showExpandButton=&#123;false&#125;</C> and{" "}
            <C>expandOnHover=&#123;false&#125;</C> there is no keyboard route into the
            expanded list at all: hover is the only thing that opens it, and a keyboard
            pointer does not hover.
          </p>
          <KeyboardSupportTable bindings={STACK_KEYLESS} />
          <p>
            Focus is moved by the component rather than by the app, in two places.{" "}
            <C>navigate</C> takes a second argument and each peeking card's button passes
            it, so promoting a card always moves focus to the region instead of leaving it
            on a button that has just become <C>inert</C>; a click inside the front card's
            own controls does the same, because <C>navigate</C> also checks whether the
            active element sits inside the measured wrapper. The layout effect covers the
            other direction: on collapse it focuses the region when focus is still inside
            anything <C>inert</C>, which is exactly what a collapsing list does to a deep
            card's button.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Eight sentences on this component, none of them askable of the dictionary. Six
            are prop defaults and two are templates built at render time; the only
            translated words a deck can produce are the ones an app passes in.
          </p>
          <A11yCode code={LITERALS_CODE} filename="StackCarousel.tsx" />
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {STACK_COPY.map((row) => (
              <li key={row.text}>
                <C>{row.text}</C> — {row.where}; {row.note}.
              </li>
            ))}
          </ul>
          <p>
            The absence is the finding here. <C>{REGION_LABEL_DEFAULT}</C>,{" "}
            <C>{PREV_LABEL_DEFAULT}</C>, <C>{NEXT_LABEL_DEFAULT}</C>,{" "}
            <C>{EXPAND_LABEL_DEFAULT}</C>, <C>{COLLAPSE_LABEL_DEFAULT}</C> and{" "}
            <C>{EMPTY_STATE_DEFAULT}</C> appear in none of the five built-in catalogs, and
            there is no <C>stackcarousel</C> namespace in any of them; the file imports{" "}
            <C>Panel</C> and the theme's corner accessor and no <C>useI18n</C>, and calls
            no <C>t()</C>. A German app gets a German panel around an English deck, and the
            English is the file's, not the dictionary's. The one word this deck shares
            with the kit's own words belongs to somebody else: <C>kit.smartgrid.item</C>{" "}
            is <C>Item</C> in the English and Portuguese catalogs, translated for SmartGrid's
            chrome. <C>{ITEM_LABEL_PREFIX} 3</C> is built from this file's template whatever
            language the app speaks.
          </p>
          <p>
            What an app can hand over is wider than most: <C>ariaLabel</C>,{" "}
            <C>previousLabel</C>, <C>nextLabel</C>, <C>expandLabel</C> and{" "}
            <C>collapseLabel</C> are all props, <C>getItemLabel</C> lets the app name every
            card in its own language, and <C>emptyState</C> is a prop default rather than a
            literal in the tree, which makes it replaceable too. What cannot be handed over
            is the word before the name on each peeking button — <C>{PEEK_LABEL_PREFIX} …</C>{" "}
            is written here — the <C>{ITEM_LABEL_PREFIX} n</C> fallback that speaks for
            every card when <C>getItemLabel</C> is absent, the <C>·</C> and <C>/</C> that
            hold the status line together, and the <C>carousel</C> in{" "}
            <C>aria-roledescription</C>, which a reader of a vertical card stack is told
            about in whatever language the kit ships.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
