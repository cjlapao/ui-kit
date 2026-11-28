/**
 * The Carousel page.
 *
 * Four claims this page insists on saying out loud, each of them readable off the
 * rendered stage rather than off a docstring: `autoplayInterval` turns `circular`
 * on by itself; the first manual navigation pauses autoplay and nothing in the
 * file ever lifts that pause; the track is a live region only while autoplay runs,
 * so pages changed by hand are announced to nobody; and the four sentences the
 * component speaks are string literals, two of which the built-in catalogs already
 * carry — translated — for other components. The indicator list adds a fifth:
 * `Tab` is prevented there, so focus that reaches a dot does not leave by `Tab`.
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
import CarouselPlayground from "./CarouselPlayground";
import Autoplay from "./examples/Autoplay";
import autoplayCode from "./examples/Autoplay.tsx?raw";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import Circular from "./examples/Circular";
import circularCode from "./examples/Circular.tsx?raw";
import Controlled from "./examples/Controlled";
import controlledCode from "./examples/Controlled.tsx?raw";
import Custom from "./examples/Custom";
import customCode from "./examples/Custom.tsx?raw";
import MultipleVisible from "./examples/MultipleVisible";
import multipleVisibleCode from "./examples/MultipleVisible.tsx?raw";
import Responsive from "./examples/Responsive";
import responsiveCode from "./examples/Responsive.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import Vertical from "./examples/Vertical";
import verticalCode from "./examples/Vertical.tsx?raw";
import {
  CAROUSEL_CHROME_PROPS,
  CAROUSEL_CONTENT_PROPS,
  CAROUSEL_COPY,
  CAROUSEL_KEYS,
  CAROUSEL_KEYLESS,
  CAROUSEL_PAGING_PROPS,
  CAROUSEL_STATE_PROPS,
  ERROR_SUBTITLE_LITERAL,
  ERROR_TITLE_LITERAL,
  LITERALS_CODE,
  NEXT_LABEL_DEFAULT,
  PREV_LABEL_DEFAULT,
  REGION_LABEL_DEFAULT,
  SLIDES_LIST_LABEL,
} from "./carouselFixture";

export default function CarouselPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Carousel"
        description="A sliding track of items with a page count derived from their length, circular wrap through invisible clones, autoplay, a vertical orientation, touch swipes and three replacement branches for loading, error and empty."
      />

      <CarouselPlayground />

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          <C>items</C> is the only required prop and it is also the arithmetic: the page
          count is <C>ceil((len − numVisible) / numScroll) + 1</C> once{" "}
          <C>len &gt;= numVisible</C>, and <C>0</C> before that. Zero pages is a real state,
          not an empty one — pass two items with <C>numVisible=&#123;4&#125;</C> and both
          navigators render <C>disabled</C> while the indicator list stays in the document
          holding nothing. Slides are not measured either: each one is given{" "}
          <C>flex: 0 0 &#123;100 / numVisible&#125;%</C> and half of <C>gap</C> as padding on
          each side, so the first and last slide carry half a gutter against the viewport edge
          and a slide taller than its siblings simply makes the track taller.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Who owns the page is decided by one comparison,{" "}
          <C>const isControlled = page !== undefined</C> — so <C>page=&#123;0&#125;</C> is
          controlled, and the value that matters is presence rather than truthiness. An
          uncontrolled carousel keeps its own <C>innerPage</C>, seeds it once from{" "}
          <C>defaultPage</C>, and reports every change through <C>onPageChange</C> anyway.
          Control it and two things change: your state is now the only thing that moves the
          track, and the wrap animation stops happening, because both clone re-anchors sit
          behind <C>if (!isControlled)</C>. A carousel that is controlled and circular gets
          the clones in the DOM but never the invisible snap through them.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Wrap and autoplay are tied together whether you want them to be or not:{" "}
          <C>const isCircular = (circular || autoplayInterval &gt; 0) &amp;&amp; len &gt; nv</C>.
          Set <C>autoplayInterval</C> and you have bought <C>circular</C> too, with{" "}
          <C>numVisible</C> clone divs at each end of the track and <C>data-circular</C> on the
          root — a prop you never passed, reported as if you had. The other half of that
          bargain is one-directional: <C>commit</C> opens with{" "}
          <C>if (source === "manual") setPaused(true)</C>, that is the only place{" "}
          <C>paused</C> is ever written, and nothing in the file sets it back to false. A
          carousel whose autoplay was interrupted by a click, a swipe or a dot stays stopped
          until the component is remounted or the interval changes.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Three props replace the whole carousel, and they are consulted in order —{" "}
          <C>loading</C> beats <C>error</C> beats an empty <C>items</C> — so a carousel that is
          both loading and failing shows the skeleton. Only the header and footer survive all
          four branches. <C>error</C> is the sharp one: any truthy value selects the branch,
          but only a string is displayed, because the subtitle is a ternary on{" "}
          <C>typeof error === "string"</C>. Pass a node and your content is dropped while the
          component prints its own sentence in its place; the way to put your own words there
          is <C>errorState</C>, which replaces the state wholesale.
        </p>

        <PropsTable title="Content" props={CAROUSEL_CONTENT_PROPS} />
        <PropsTable title="Paging" props={CAROUSEL_PAGING_PROPS} />
        <PropsTable title="Chrome" props={CAROUSEL_CHROME_PROPS} />
        <PropsTable title="States" props={CAROUSEL_STATE_PROPS} />

        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          <C>className</C> and the rest of the div's own attributes fall through to the{" "}
          <C>role="region"</C> that wraps everything, which is also where <C>data-orientation</C>,{" "}
          <C>data-color</C> and <C>data-circular</C> land. Those three are worth knowing about
          because they are the honest version of the API: <C>data-orientation</C> is written from
          <C>orientation</C>, <C>data-color</C> keeps the exact word you passed even when the
          tint table fell back to blue, and <C>data-circular</C> reports the circularity you
          actually got — including the autoplay you never asked for.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Basic"
          description="Uncontrolled, one item visible at a time. Navigate with the arrows or the indicator dots."
          code={basicCode}
          filename="Basic.tsx"
        >
          <Basic />
        </ExampleCard>
        <ExampleCard
          title="Multiple visible"
          description="numVisible shows more than one item at a time, and numScroll controls how many items one navigation advances."
          code={multipleVisibleCode}
          filename="MultipleVisible.tsx"
        >
          <MultipleVisible />
        </ExampleCard>
        <ExampleCard
          title="Circular"
          description="circular lets navigation past either end flow through clones and wrap. The content in the clones is identical, so the snap back after the animation is not perceived."
          code={circularCode}
          filename="Circular.tsx"
        >
          <Circular />
        </ExampleCard>
        <ExampleCard
          title="Controlled"
          description="page makes the app the owner of the position, and onPageChange is how the app keeps up with what the carousel did to itself."
          code={controlledCode}
          filename="Controlled.tsx"
        >
          <Controlled />
        </ExampleCard>
        <ExampleCard
          title="Vertical"
          description="orientation vertical turns the track into a column, moves the navigators out of the absolute corners into the flow, and hands the other pair of arrow keys to the indicators."
          code={verticalCode}
          filename="Vertical.tsx"
        >
          <Vertical />
        </ExampleCard>
        <ExampleCard
          title="Autoplay"
          description="autoplayInterval advances the carousel on a timer. Any manual navigation pauses it for the component's lifetime, and turning it on also turns circular on."
          code={autoplayCode}
          filename="Autoplay.tsx"
        >
          <Autoplay />
        </ExampleCard>
        <ExampleCard
          title="Responsive"
          description="responsiveOptions overrides the two geometry props per breakpoint, matched against the window width the component listens to."
          code={responsiveCode}
          filename="Responsive.tsx"
        >
          <Responsive />
        </ExampleCard>
        <ExampleCard
          title="Custom"
          description="header, footer and renderItem let you shape the whole layout, and items can be any data shape — here, products with images and prices."
          code={customCode}
          filename="Custom.tsx"
        >
          <Custom />
        </ExampleCard>
        <ExampleCard
          title="States"
          description="loading shows a skeleton, error shows an error state, and an empty items array shows the empty state. All three can be replaced outright with loadingState, errorState and emptyState."
          code={statesCode}
          filename="States.tsx"
        >
          <States />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The whole carousel is one <C>role="region"</C> whose name is <C>ariaLabel</C>,
            which defaults to <C>{REGION_LABEL_DEFAULT}</C>. Inside it, every slide is a real{" "}
            <C>role="group"</C> named <C>Slide n of m</C>, built inside the component from the
            index and <C>items.length</C> — and the slides outside the window are not removed,
            they are <C>aria-hidden</C>, with <C>data-carousel-active</C> marking the ones in
            view. A reader that respects <C>aria-hidden</C> walks the visible ones; one that
            does not walks all of <C>items</C>.
          </p>
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {CAROUSEL_COPY.map((row) => (
              <li key={row.text}>
                <C>{row.text}</C> — {row.where}; {row.note}.
              </li>
            ))}
          </ul>
          <p>
            Circular mode is where a screen reader and a sighted user diverge. The wrap needs{" "}
            <C>numVisible</C> duplicate items at each end of the track, so the DOM holds{" "}
            <C>len + 2 × numVisible</C> children for <C>len</C> slides; the clones are given{" "}
            <C>aria-hidden="true"</C> and no <C>role</C>, which is the right idea, but they are
            not <C>inert</C> and not unmounted, so anything that ignores{" "}
            <C>aria-hidden</C> reads the entire tour twice. They are also drawn through your own{" "}
            <C>renderItem</C> with the index of their place in the clone slice, so a slide that
            prints its index says one thing on screen and a different number to an AT.
          </p>
          <p>
            The track's <C>aria-live</C> is the second sharpest edge: it is{" "}
            <C>polite</C> only while <C>autoplayInterval</C> is above zero, so a carousel that
            moves on its own is announced and a carousel you drive by hand — click, dot or
            swipe — is <C>off</C> and announces nothing at all. The dots are the remedy, each a
            real <C>button</C> named <C>Page n</C> carrying <C>aria-current="page"</C> on the
            one shown, which is why turning <C>showIndicators</C> off costs more than dots. The
            third edge is the replacement branches: <C>loading</C> at least sets{" "}
            <C>aria-busy</C> on the region and marks every skeleton block{" "}
            <C>aria-hidden</C>, but the error and empty branches render an{" "}
            <C>EmptyState</C>, whose root is a plain <C>div</C> with two paragraphs — no{" "}
            <C>role</C>, no <C>aria-live</C> — so a failed load is discovered by walking into
            it, not announced.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            There is exactly one key handler in this file, and it is on the indicator list.
            Everything else is native: the navigators and the dots are real{" "}
            <C>button</C> elements, so Enter and Space come from the browser and there is no
            handler here to add a key to.
          </p>
          <KeyboardSupportTable bindings={CAROUSEL_KEYS} />
          <p>
            The list itself is not focusable — the component says so in a comment above the
            element — and the dot buttons carry a roving <C>tabIndex</C>, so exactly one dot is
            in the tab order at a time and the arrows move it, resetting to the page shown
            whenever the page changes. <C>Tab</C> is where the design and the result part
            company: the handler prevents it and puts focus back on the dot of the page
            currently shown, which is meant to make returning to the carousel pleasant and in
            practice means a reader who has reached a dot cannot leave the list by{" "}
            <C>Tab</C>. The arrow keys move the roving stop but never hand focus out, so the
            way out is to turn <C>showIndicators</C> off and use the navigators.
          </p>
          <KeyboardSupportTable bindings={CAROUSEL_KEYLESS} />
          <p>
            The unhandled half is worth stating plainly. In horizontal layouts{" "}
            <C>ArrowUp</C>, <C>ArrowDown</C>, <C>PageUp</C> and <C>PageDown</C> are swallowed
            while a dot has focus, so the page behind cannot be scrolled from there; in
            vertical layouts the first two are taken as the forward and back keys and only the
            page keys are swallowed, while <C>ArrowLeft</C> and <C>ArrowRight</C> scroll the
            page. Nothing navigates the track with the keyboard except a click on a dot or a
            navigator: the viewport's swipe handlers return unless{" "}
            <C>event.pointerType</C> is <C>touch</C>, and a swipe shorter than the component's
            20 pixels is not a swipe. A keyboard-only reader on a touch device with{" "}
            <C>showIndicators</C> off has no route to page two at all.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Five sentences on this component, none of them askable of the dictionary. Four are
            attributes a reader hears and one is the fallback subtitle; the only translated
            words a carousel can produce are the ones an app passes in.
          </p>
          <A11yCode code={LITERALS_CODE} filename="Carousel.tsx" />
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {CAROUSEL_COPY.map((row) => (
              <li key={row.text}>
                <C>{row.text}</C> — {row.where}; {row.note}.
              </li>
            ))}
          </ul>
          <p>
            The catalog collision is not hypothetical. <C>kit.pagedpanel.previousPage</C> and{" "}
            <C>kit.pagedpanel.nextPage</C> already hold <C>{PREV_LABEL_DEFAULT}</C> and{" "}
            <C>{NEXT_LABEL_DEFAULT}</C> for <C>PagedPanel</C>, and{" "}
            <C>kit.pagedpanel.error</C> plus <C>kit.splitview.errorSubtitle</C> already hold
            the exact two strings this component prints on its error branch —{" "}
            <C>{ERROR_TITLE_LITERAL}</C> and <C>{ERROR_SUBTITLE_LITERAL}</C> — in all five
            built-in catalogs. So a German app gets a German paged panel and an English
            carousel saying the same thing in two languages, and it is not a file that has
            never heard of the dictionary: it imports the theme and the icon renderer and no{" "}
            <C>useI18n</C>, and calls no <C>t()</C>.
          </p>
          <p>
            What an app can do is narrow but real. <C>ariaLabel</C>, <C>prevLabel</C> and{" "}
            <C>nextLabel</C> are props, so those three names can be handed over in the app's
            language, and <C>emptyMessage</C> is a prop default rather than a literal, which
            makes it translatable too. What cannot be handed over is <C>{SLIDES_LIST_LABEL}</C>,
            the <C>Page n</C> dots and the <C>Slide n of m</C> groups — the three labels a
            reader spends the most time on. Replacing them means replacing the indicators, and
            the component offers no prop, slot or render function for them; the only escape is{" "}
            <C>showIndicators=&#123;false&#125;</C> plus your own controls outside the
            carousel, which costs you the only key handler the component has.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
