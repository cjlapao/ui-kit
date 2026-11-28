import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { TerminalPlayground } from "./TerminalPlayground";
import {
  TERMINAL_HANDLE_PROPS,
  TERMINAL_PROPS,
  TERMINAL_SESSION_PROPS,
  TERMINAL_SURFACE_PROPS,
  TERMINAL_TABS_PROPS,
} from "./terminalFixture";
import ReadOnlyOutput from "./examples/ReadOnlyOutput";
import readOnlyCode from "./examples/ReadOnlyOutput.tsx?raw";
import SessionDeck from "./examples/SessionDeck";
import sessionDeckCode from "./examples/SessionDeck.tsx?raw";
import StreamingHandle from "./examples/StreamingHandle";
import streamingCode from "./examples/StreamingHandle.tsx?raw";
import TwoSchemes from "./examples/TwoSchemes";
import twoSchemesCode from "./examples/TwoSchemes.tsx?raw";
import EmptyDeck from "./examples/EmptyDeck";
import emptyDeckCode from "./examples/EmptyDeck.tsx?raw";
import GridAndSize from "./examples/GridAndSize";
import gridAndSizeCode from "./examples/GridAndSize.tsx?raw";

export default function TerminalPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Terminal"
        description="A browser terminal. xterm is not imported with the kit — it arrives on demand, after React's first paint, which is why every part of this card that is not the grid renders before the engine exists and why onError is a prop at all. Two components wear the same card: Terminal, a viewport, and TerminalTabs, a deck of them where every session stays mounted so a background shell keeps its buffer, its cursor and its connection. The kit owns the chrome and nothing else: keystrokes belong to xterm from the moment it mounts, output belongs to whatever transport the caller opened, and the one thing the card does on its own is measure itself and tell the grid how many columns it just bought."
      />

      <TerminalPlayground />

      <PropsTable props={TERMINAL_PROPS} />
      <PropsTable title="The deck" props={TERMINAL_TABS_PROPS} />
      <PropsTable title="The card both of them wear" props={TERMINAL_SURFACE_PROPS} />
      <PropsTable title="What the handle can do" props={TERMINAL_HANDLE_PROPS} />
      <PropsTable title="What one session holds" props={TERMINAL_SESSION_PROPS} />

      <ExampleCard
        title="A log nobody can type into"
        description="`readOnly` is not a greyed-out box: it becomes xterm's own disableStdin, so the viewport still takes focus, still paints a blinking cursor, and simply never answers. The transcript is written once, at mount — initialData is captured in a ref the first time, which is what stops a banner replaying itself on every re-render. A log that keeps arriving is a different shape: that comes through the handle."
        code={readOnlyCode}
        filename="ReadOnlyOutput.tsx"
      >
        <ReadOnlyOutput />
      </ExampleCard>

      <ExampleCard
        title="A deck that echoes"
        description="Nothing here runs a shell, so onData writes the bytes straight back to the session that typed them — which is what makes the grid visible without a transport, and what makes the lack of local echo visible too: type a letter and it appears only because the page wrote it back. The handles are collected per session from onReady, because a deck has one engine per tab and the only way to address one of them is by its id. Both sessions stay mounted while one is on screen, so switching back shows what left rather than a fresh grid."
        code={sessionDeckCode}
        filename="SessionDeck.tsx"
      >
        <SessionDeck />
      </ExampleCard>

      <ExampleCard
        title="Everything after mount goes through the handle"
        description="The buttons are disabled until onReady has called back with the handle, because before that moment there is nothing to write to — the engine is still being imported. Bytes written before it finishes mounting are not lost: the viewport queues them and flushes them in order. clear wipes the visible grid and leaves the scrollback above it; reset returns the emulator to power-on state, colours and escape state included, which is the only cure for a transport that wrote half an escape sequence."
        code={streamingCode}
        filename="StreamingHandle.tsx"
      >
        <StreamingHandle />
      </ExampleCard>

      <ExampleCard
        title="Three benches, one page"
        description="scheme is the only knob that moves the terminal and its chrome together: it sets data-color-scheme, the CSS color-scheme of the card and the ANSI palette the grid paints with, and dark brings Tailwind's dark class with it — so a dark terminal can sit on a light page without the page going dark. The third card pins light and then names three colours: terminalTheme is merged over the scheme's palette, not put in place of it, so the other thirteen stay the kit's. Both kits ship a transparent background, so a fill here is a decision rather than an accident."
        code={twoSchemesCode}
        filename="TwoSchemes.tsx"
      >
        <TwoSchemes />
      </ExampleCard>

      <ExampleCard
        title="The empty deck, and the way out of it"
        description="An empty sessions array is not an error and not a blank card: the Panel, the header row and the add button all still render, and the body says one sentence — the kit's own English unless emptyState replaces it. onAdd matters most exactly here, because an empty deck with no way to make a session is a dead end; here the button adds one, and the deck becomes a deck."
        code={emptyDeckCode}
        filename="EmptyDeck.tsx"
      >
        <EmptyDeck />
      </ExampleCard>

      <ExampleCard
        title="The reader sizes the box, xterm counts the columns"
        description="height is a CSS height on the card and padding is its inset, so both take room away from the grid rather than adding to it. A resize observer on the card and the window's own resize listener both call the fit addon, which measures what is left, re-grids, and reports through onResize — the line under the card is that report. A transport has to be told the same numbers (stty rows C cols W on a real PTY) or the remote program wraps at a width this card is not drawing. The window never moved, so a fit the reader caused is the only thing that can change those numbers."
        code={gridAndSizeCode}
        filename="GridAndSize.tsx"
      >
        <GridAndSize />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The viewport is a <C>div</C> with <C>role=&quot;group&quot;</C> and{" "}
            <C>tabIndex</C>, named by <C>ariaLabel</C> — and in the deck, named by each
            session&rsquo;s <C>label</C>, never by the deck&rsquo;s <C>ariaLabel</C>, which
            belongs to the strip above. Two groups, two names, and a reader walking a deck
            hears &quot;shell — ~/code/ui-kit&quot; at the grid rather than a second{" "}
            <C>&quot;Terminal sessions&quot;</C>. Leave <C>ariaLabel</C> out of a standalone
            card and every terminal on the page is called Terminal.
          </p>
          <p>
            The strip is a real <C>role=&quot;tablist&quot;</C> with{" "}
            <C>role=&quot;tab&quot;</C> buttons carrying <C>aria-selected</C>, and each panel
            is a <C>role=&quot;tabpanel&quot;</C> labelled by its own tab. Inactive panels are{" "}
            <C>hidden</C> rather than unmounted, so they leave the accessibility tree while
            their engine keeps running — which is the whole trick of this component: what a
            screen reader drops and what the terminal keeps are different things. Close
            buttons are named by the component, not by the caller:{" "}
            <C>closeLabel</C> is a prefix, so a row of buttons says &quot;Close terminal:
            shell — ~/code/ui-kit&quot; and not five identical buttons. The add button takes{" "}
            <C>srLabel</C> from <C>addLabel</C>, the metadata node sits in the header where
            it can be read without opening the tab, and xterm runs with{" "}
            <C>screenReaderMode: true</C> set by the kit and not overridable through{" "}
            <C>options</C>.
          </p>
          <p>
            One thing is deliberately silent: the scrollbars the viewport is wrapped in are
            kit <C>ScrollArea</C> bars with <C>role=&quot;scrollbar&quot;</C> and{" "}
            <C>aria-hidden=&quot;true&quot;</C>. They carry a name from{" "}
            <C>ScrollArea</C>, but a reader never hears it — the content scrolls, the grid is
            in the tab order, and a bar that announces itself is a stop nobody asked for.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            The kit reads no keys inside the grid. The viewport attaches no key handler of
            its own — its only listener is the window&rsquo;s <C>resize</C> — so a keystroke
            landing in the terminal becomes bytes on <C>onData</C>, arrows included, and a
            shell&rsquo;s history is xterm&rsquo;s business. That is also why the arrows below
            only work when focus is on the strip: with focus in the grid,{" "}
            <C>ArrowUp</C> is an escape sequence on the wire, not a tab change.
          </p>
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    into the strip and out of it. Only the selected tab is a tab stop — the
                    others carry <C>tabIndex=&quot;-1&quot;</C> and are reached by arrow, which
                    is what a roving tabindex is for. The add button and every close button are
                    stops too; the two scroll lanes around the tabs are <C>tabIndex=&quot;-1&quot;</C>{" "}
                    on purpose, so the strip does not gain a stop per lane.
                  </>
                ),
              },
              {
                keys: ["ArrowRight", "ArrowDown"],
                action: (
                  <>
                    move to the next tab while focus is on the strip, wrapping from the last
                    back to the first and skipping any tab the caller disabled.
                  </>
                ),
              },
              {
                keys: ["ArrowLeft", "ArrowUp"],
                action: (
                  <>
                    the same backwards, wrapping from the first to the last. Selection follows
                    focus, so an arrow both moves and opens — there is no second key to commit
                    it.
                  </>
                ),
              },
              {
                keys: ["Home", "End"],
                action: <>jump to the first or the last tab in the list.</>,
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    activate whatever has focus — a tab, the add button, a close button. These
                    are real buttons, so the browser does this part; the kit adds no{" "}
                    <C>onKeyDown</C> of its own to any of them.
                  </>
                ),
              },
              {
                keys: ["—"],
                action: (
                  <>
                    nothing else is reserved. There is no Escape binding, no shortcut to focus a
                    session (that is <C>handle.focus()</C>, a call, not a key), and no key that
                    reaches the deck from inside the terminal.
                  </>
                ),
              },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Four English strings ship in this component, and every one of them can be
            replaced by a prop: <C>ariaLabel</C> defaults to <C>&quot;Terminal&quot;</C>{" "}
            (the viewport&rsquo;s only name), <C>ariaLabel</C> on the deck defaults to{" "}
            <C>&quot;Terminal sessions&quot;</C>, <C>addLabel</C> to{" "}
            <C>&quot;New terminal&quot;</C> and <C>closeLabel</C> to{" "}
            <C>&quot;Close terminal&quot;</C> — the last one is a prefix, so the name a reader
            hears is that string with the session&rsquo;s label appended, and translating the
            prefix translates the whole name. <C>emptyState</C> defaults to{" "}
            <C>&quot;No terminal sessions&quot;</C>. None of them comes from the kit&rsquo;s
            dictionary: there is no <C>terminal</C> key in it, so a localized application
            passes these five props and nothing else needs doing.
          </p>
          <p>
            Everything else is the caller&rsquo;s content — session labels, metadata nodes and
            the bytes on the wire — and the kit does not touch it. The transcripts on this
            page are typed by hand, which is why they survive a screenshot run. Two things
            worth knowing before translating: the close button&rsquo;s name is built by the
            component with <C>&quot;: &quot;</C> between the prefix and the label, so a language
            that wants a different joiner needs a different <C>closeLabel</C> rather than a
            patch; and this component applies no <C>rtl:</C> variant anywhere. A terminal grid
            is monospaced cells with a caret that advances left to right — that is xterm&rsquo;s
            geometry, not a stylesheet decision the kit could reverse, and bidi text inside a
            line is xterm&rsquo;s own problem to lay out. <C>scheme</C> is a palette knob
            despite its name: <C>data-color-scheme</C> and the CSS <C>color-scheme</C> are
            about light and dark, not about locale.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
