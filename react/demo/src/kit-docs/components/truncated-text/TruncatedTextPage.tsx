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
import { TruncatedTextPlayground } from "./TruncatedTextPlayground";
import Truncation from "./examples/Truncation";
import truncationCode from "./examples/Truncation.tsx?raw";
import Elements from "./examples/Elements";
import elementsCode from "./examples/Elements.tsx?raw";
import Wrapper from "./examples/Wrapper";
import wrapperCode from "./examples/Wrapper.tsx?raw";
import Sides from "./examples/Sides";
import sidesCode from "./examples/Sides.tsx?raw";
import {
  CLONE_EXCERPTS,
  DEFAULTS_EXCERPTS,
  DELEGATE_EXCERPTS,
  ENGLISH_ONLY,
  FOCUS_EXCERPTS,
  HIDE_EXCERPTS,
  MEASURE_EXCERPTS,
  POSITION_EXCERPTS,
  SHOW_EXCERPTS,
  TIPBOX_EXCERPTS,
  TEXT_KEYLESS,
  TEXT_KEYS,
  TEXT_TABLES,
  TEXT_TABLE_TITLES,
  VARIANT_EXCERPTS,
  WRAPPER_DEFAULTS_EXCERPTS,
  WRAPPER_EXCERPTS,
} from "./truncatedTextFixture";

export const TruncatedTextPage = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Truncated Text"
      description="A label that ellipsises when its container is too narrow for it, and hands the whole string to a tooltip when it has. The cut-off verdict is a measurement rather than a length: the component asks the browser whether the text overflowed, and everything else — the tab stop, the focus ring, the description reference, the tooltip itself — follows from that one answer."
    />

    <TruncatedTextPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Only when cut off"
        description="The tooltip and the tab stop both appear only while the text is actually truncated — so a page of short labels gains no dead tab stops, and a cut-off one is reachable from the keyboard."
        code={truncationCode}
        filename="Truncation.tsx"
      >
        <Truncation />
      </ExampleCard>
      <ExampleCard
        title="Which element, and what that costs"
        description="div, span or p. The component writes the same classes and attributes onto whichever one it is given; what differs is what the CSS box model then agrees to do with them."
        code={elementsCode}
        filename="Elements.tsx"
      >
        <Elements />
      </ExampleCard>
      <ExampleCard
        title="The wrapper, and life without it"
        description="The min-w-0 div is what lets a flex child give up room to its siblings. Three rows: with it, without it, and without it but sized by hand through className."
        code={wrapperCode}
        filename="Wrapper.tsx"
      >
        <Wrapper />
      </ExampleCard>
      <ExampleCard
        title="Four sides, no promises"
        description="The side you ask for is the side the placement model starts from. It measures the box, flips to the opposite side, then to a perpendicular one, then clamps it into the viewport."
        code={sidesCode}
        filename="Sides.tsx"
      >
        <Sides />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The label carries no role, because it is not a control: it is the text
          the page already had, clipped. What makes it reachable is one attribute
          the component writes itself,{" "}
          <C>tabIndex</C>, and it writes it only while the measurement says the
          text is cut off — a page of a hundred short labels gains a hundred
          useless stops otherwise, which is why this half lives here rather than
          with the caller.
        </p>
        <p>
          The relationship to the full string is the other half, and it belongs to{" "}
          <C>TooltipWrapper</C>: <C>aria-describedby</C> pointing at a{" "}
          <C>role="tooltip"</C> box that is portalled to <C>document.body</C>. The
          reference appears only while the tooltip exists, which is the WAI reading
          — a permanent <C>aria-describedby</C> aimed at an id that is not in the
          document is a dangling reference most readers skip silently. The box
          exists only while it is visible, so the two halves cannot drift apart.
        </p>
        <p>
          The tooltip is never mounted alongside a label that fits: the wrapper is
          always in the tree, but it is handed <C>undefined</C> for its text unless
          the element is cut, and a wrapper with no text shows nothing and adds
          nothing to the accessibility tree. Keeping it mounted anyway is
          deliberate — swapping a bare element for a wrapped one would unmount the
          node, detach the ref, and start the measurement over again.
        </p>
        <A11yCode code={MEASURE_EXCERPTS.join("\n")} filename="TruncatedText.tsx" />
        <A11yCode code={FOCUS_EXCERPTS.join("\n")} filename="TruncatedText.tsx" />
        <A11yCode code={DELEGATE_EXCERPTS.join("\n")} filename="TruncatedText.tsx" />
        <A11yCode code={WRAPPER_EXCERPTS.join("\n")} filename="TruncatedText.tsx" />
        <A11yCode code={CLONE_EXCERPTS.join("\n")} filename="TooltipWrapper.tsx" />
        <A11yCode code={TIPBOX_EXCERPTS.join("\n")} filename="TooltipWrapper.tsx" />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          There is one binding, and it is a focus stop rather than a command:{" "}
          <C>TruncatedText.tsx</C> and <C>TooltipWrapper.tsx</C> contain no key
          handler of any kind, so no key does anything here. What matters is what
          arriving does — the wrapper treats focus exactly as it treats a pointer
          entering, and treats blur as the pointer leaving — so the tab stop the
          component adds is what makes the full string readable without a mouse.
          While the text fits there is no stop at all.
        </p>
        <KeyboardSupportTable bindings={[...TEXT_KEYS]} />
        <p>
          The keys below do nothing, and one of them ought to: a tip that appeared
          under a focused label has no way to be dismissed but by moving on. That
          is the tooltip pattern rather than an oversight — a tooltip is not a
          dialog and owns no mode — but readers who came from a menu expect{" "}
          <C>Esc</C> to be available, so it is worth saying plainly.
        </p>
        <KeyboardSupportTable bindings={[...TEXT_KEYLESS]} />
      </A11yTopic>

      <A11yTopic title="Pointer and motion">
        <p>
          Hover and focus both run through the same <C>show</C>: the wrapper takes
          the rectangle of the anchor, schedules the reveal through a timer, and
          at the end of the wait asks a second time whether the tip is still
          allowed — whether the caller suppressed it, and whether the element now
          belongs to an open Menu, which stamps <C>data-menu-open</C> on its
          trigger. A tip scheduled a second before a menu opened would otherwise
          land on top of the rows.
        </p>
        <p>
          Leaving cancels the timer as well as the visible box, so a pointer that
          crossed the label on its way elsewhere never pops a tooltip after it. The
          box itself is <C>position: fixed</C>, portalled to <C>document.body</C>{" "}
          and <C>pointer-events-none</C>: a tooltip that could catch the pointer
          would cancel the hover that created it. It stays put only until the page
          moves — <C>resize</C> and any scroll, captured, re-measure it on the next
          frame.
        </p>
        <p>
          Nothing here animates. Neither file carries a transition or a keyframe:
          the tip is absent, then it is present, and it is hidden again before it
          is positioned so it never flashes at the wrong coordinates. A reader who
          asked for reduced motion has nothing to reduce, which is the only honest
          thing this section can say about it.
        </p>
        <A11yCode code={SHOW_EXCERPTS.join("\n")} filename="TooltipWrapper.tsx" />
        <A11yCode code={HIDE_EXCERPTS.join("\n")} filename="TooltipWrapper.tsx" />
        <A11yCode code={DEFAULTS_EXCERPTS.join("\n")} filename="TruncatedText.tsx" />
        <A11yCode code={WRAPPER_DEFAULTS_EXCERPTS.join("\n")} filename="TooltipWrapper.tsx" />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Nothing on this page asks the dictionary for anything. Neither file
          imports a translation module, and there is no <C>kit.truncatedText</C>{" "}
          namespace in any catalog — nor <C>kit.tooltip</C> or{" "}
          <C>kit.tooltipWrapper</C>, under any of the names the tooltip has had.
          The reason is that every legible character on the component is the string
          the application passed in: the label and the tooltip are the same{" "}
          <C>text</C>, and the kit never touches it.
        </p>
        <p>
          That makes this the one component on the menu whose localisation risk is
          invisible until the page is rendered in German. The cut-off verdict is{" "}
          <C>{"el.scrollWidth > el.clientWidth"}</C>, so a longer translation is what
          tips a label from fitting to ellipsised — and the observer is watching the
          box rather than the string, which is the only reason a locale swap, a
          font swap or a container resize re-measures without anyone re-running the
          effect. The <C>text</C> dependency covers the string, while the observer covers
          everything else.
        </p>
        <p>
          The ellipsis belongs to the browser rather than the kit: neither file
          contains an ellipsis character, and the clipping comes from the{" "}
          <C>truncate</C> utility, whose three declarations the component merely
          puts on the element. The same goes for geometry — the placement model
          reads rectangles and viewport numbers and never looks at <C>dir</C> or{" "}
          <C>direction</C>, so asking for the tip on the <C>left</C> means left in
          physical pixels even in a right-to-left page. Nothing legible here is the kit's own to keep in English, which is why
          the list under this paragraph is empty.
        </p>
        {ENGLISH_ONLY.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
            Nothing to translate, and nothing to keep English: the only words on
            the component are the page's.
          </p>
        ) : (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-neutral-600 dark:text-neutral-400">
            {ENGLISH_ONLY.map((entry) => (
              <li key={entry.text}>
                <C>{`"${entry.text}"`}</C> — {entry.usedFor}, owned by{" "}
                <C>{entry.owner}</C>.
              </li>
            ))}
          </ul>
        )}
        <A11yCode code={POSITION_EXCERPTS.join("\n")} filename="common/tooltip/placement.ts" />
        <A11yCode code={VARIANT_EXCERPTS.join("\n")} filename="common/tooltip/tokens.ts" />
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        What the knobs cannot tell you
      </h2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-neutral-600 dark:text-neutral-400">
        <li>
          The report reads a document, not a laid-out browser. Truncation is{" "}
          <C>{"scrollWidth > clientWidth"}</C>, and a headless one measures every
          element at zero, so the cut-off branch — the tab stop, the ring, the
          description reference — only appears in a real layout. A test has to lend
          the element a width for the measurement to notice anything.
        </li>
        <li>
          The measuring effect depends on <C>text</C> alone. A container that
          changes width under the label is caught by the observer, and a node that
          has left the document is skipped by the <C>isConnected</C> guard — a
          detached element reports zero and would quietly decide the text fits.
        </li>
        <li>
          The delay lives in two files, and they disagree. This component documents
          and defaults to <C>2000</C>; the wrapper would have defaulted to{" "}
          <C>1000</C> had it ever been asked. The component always hands its own
          number down, so the wrapper's default is unreachable from here, and
          two seconds is a long time to hold a pointer still for the end of a
          filename.
        </li>
        <li>
          Five props the tooltip has cannot be reached through this one:{" "}
          <C>variant</C>, <C>disabled</C>, <C>offset</C>, <C>margin</C> and{" "}
          <C>boundary</C>. A cut-off label inside a scroll container gets a tip
          clamped to the viewport, and there is no way to make it inverted to match
          a dark toolbar.
        </li>
        <li>
          There is no rest spread. <C>id</C>, <C>title</C>, <C>data-*</C> and every
          event handler handed to this component is dropped rather than forwarded to
          the element it renders — the element is the component's to write,
          which is how it can add a tab stop and take one away.
        </li>
        <li>
          The side you asked for is a preference. The box reports where it actually
          landed in <C>data-side</C>, and the report below the stage shows that
          value: it is the only place the flip becomes visible.
        </li>
      </ul>
    </section>

    <section className="flex flex-col gap-6">
      <h2 className="sr-only">API</h2>
      {TEXT_TABLES.map((props, index) => (
        <PropsTable key={TEXT_TABLE_TITLES[index]} title={TEXT_TABLE_TITLES[index]} props={props} />
      ))}
    </section>
  </div>
);

export default TruncatedTextPage;
