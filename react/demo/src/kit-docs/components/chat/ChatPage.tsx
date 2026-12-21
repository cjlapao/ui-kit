/**
 * The Chat page.
 *
 * One component that owns an enormous amount of behaviour, and four things this
 * page insists on saying out loud: the transcript has no live region anywhere in
 * the file, so an answer arrives in silence; the model picker has no accessible
 * name and paints a model the component is not even holding; who spoke is carried
 * by alignment and colour rather than by any word; and every sentence the card
 * says in its own voice — the empty state, the paging button, the apology about
 * the endpoint — is English baked into the component, while the one translatable
 * phrase inside its boundary belongs to the Spinner. Each claim is a table here
 * and an assertion beside it: the Code view prints the source of what is on
 * screen, the API tables list props that exist, and the keyboard table names the
 * four bindings `Chat.tsx` really installs and the gestures it never gave a key.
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
import ChatPlayground from "./ChatPlayground";
import CustomBubble from "./examples/CustomBubble";
import customBubbleCode from "./examples/CustomBubble.tsx?raw";
import LocalChat from "./examples/LocalChat";
import localChatCode from "./examples/LocalChat.tsx?raw";
import PagedArchive from "./examples/PagedArchive";
import pagedArchiveCode from "./examples/PagedArchive.tsx?raw";
import RestRecipe from "./examples/RestRecipe";
import restRecipeCode from "./examples/RestRecipe.tsx?raw";
import Streaming from "./examples/Streaming";
import streamingCode from "./examples/Streaming.tsx?raw";
import {
  CHAT_EVENT_COUNT,
  CHAT_KEYLESS,
  CHAT_KEYS,
  CHAT_LABELS,
  CHAT_MESSAGE_PROPS,
  CHAT_PROPS,
  CHAT_STORAGE_PROPS,
  CHAT_VARIANTS,
  DEFAULT_FOLDER_TONE,
  DEFAULT_KEEP_IN_MEMORY,
  DEFAULT_PAGE_SIZE,
  HARD_CODED_COPY,
  LITERALS_CODE,
  MAX_STORED_MESSAGES,
  PREVIEW_CHARS,
  STORAGE_KEY_PREFIX,
  TITLE_FROM_FIRST_USER_CHARS,
} from "./chatFixture";

export default function ChatPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Chat"
        description="Chat, self-sustained — like the Smart Grid Layout of the kit, it owns its rail, its folders, its storage and its streaming. Given nothing it runs on localStorage; given an endpoint it streams real completions; given a REST store it pages transcripts OData-style and keeps only a window in memory. Folders are first-class citizens, and every seam — storage, slots, events — is left open on purpose."
      />

      <ChatPlayground />

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          API
        </h2>
        <div className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
          <p>
            <C>storage</C> is the whole integration surface and the only prop the
            playground never omits: pass a <C>ChatStorage</C> and the card stops caring
            whether the conversation lives in localStorage or behind <C>$top</C>/
            <C>$skip</C>. Leave it out and <C>createLocalChatStorage()</C> answers under
            the <C>{STORAGE_KEY_PREFIX}</C> prefix, dropping the oldest turns past{" "}
            <C>{MAX_STORED_MESSAGES}</C> stored per chat, naming a fresh thread from the
            first <C>{TITLE_FROM_FIRST_USER_CHARS}</C> characters of your first message
            and its rail preview from <C>{PREVIEW_CHARS}</C>. The pair that decides how
            much is in the DOM is <C>keepInMemory</C> (<C>{DEFAULT_KEEP_IN_MEMORY}</C>)
            and <C>pageSize</C> (<C>{DEFAULT_PAGE_SIZE}</C>): the window the card holds,
            and the slice it pulls from storage when you ask for what came before it.
            Folders are rows too — save one without a tone and the local adapter hands it
            back <C>{DEFAULT_FOLDER_TONE}</C>; delete one and its chats survive, unfiled.
          </p>
          <p className="mt-3">
            Answers come from <C>baseUrl</C> / <C>apiKey</C>, and the card is honest about
            their absence — with no endpoint a send writes the turn to storage, then says
            so in a red bubble. <C>models</C> is the picker&rsquo;s three states in one
            prop: a list you own, <C>false</C> to hide the row, or nothing at all to go
            and ask <C>baseUrl/models</C>. Five <C>variant</C>s (
            <C>{CHAT_VARIANTS.join(", ")}</C>) is deliberately narrower than the surface
            vocabulary elsewhere in the kit, because this card is a Panel wearing a fixed
            shape, and <C>onEvent</C> reports <C>{CHAT_EVENT_COUNT}</C> kinds of thing,
            which is where a parent stops guessing.
          </p>
        </div>
        <PropsTable title="Chat props" props={CHAT_PROPS} />
        <PropsTable title="The storage contract" props={CHAT_STORAGE_PROPS} />
        <PropsTable title="A turn in the transcript" props={CHAT_MESSAGE_PROPS} />
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Local Chat"
          description="Zero config: localStorage, folders, searching memory — it just remembers."
          code={localChatCode}
          filename="LocalChat.tsx"
        >
          <LocalChat />
        </ExampleCard>
        <ExampleCard
          title="Streaming"
          description="OpenAI-compatible SSE behind a scripted endpoint — tokens land one by one, usage lands at the end."
          code={streamingCode}
          filename="Streaming.tsx"
        >
          <Streaming />
        </ExampleCard>
        <ExampleCard
          title="Paged Archive"
          description="Two hundred sixty stored messages, forty in memory, and a Load earlier that pages like a REST archive would."
          code={pagedArchiveCode}
          filename="PagedArchive.tsx"
        >
          <PagedArchive />
        </ExampleCard>
        <ExampleCard
          title="REST Recipe"
          description="createRestChatStorage against an API that speaks $top/$skip — same component, server-side everything."
          code={restRecipeCode}
          filename="RestRecipe.tsx"
        >
          <RestRecipe />
        </ExampleCard>
        <ExampleCard
          title="Custom Bubble"
          description="The seam taken over: a hand-drawn bubble for both roles, and the event log under it so you can see what the card did around your markup."
          code={customBubbleCode}
          filename="CustomBubble.tsx"
        >
          <CustomBubble />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The card is a <C>{"<section>"}</C> — a Panel with no accessible name of its
            own — and the transcript inside it is a plain <C>{"<div>"}</C>. That is the
            finding this page exists to make: the file contains no <C>aria-live</C>, no{" "}
            <C>role=&quot;log&quot;</C>, no <C>role=&quot;status&quot;</C> and no{" "}
            <C>aria-relevant</C> anywhere. A new turn — yours or the model&rsquo;s — is
            therefore never announced. A reader learns that an answer landed by navigating
            to it, which is fine for a history you are reading and wrong for a
            conversation you are waiting on. If you need the second one, put the last
            message inside your own <C>aria-live</C> region; the card will not do it for
            you, and the streaming path has no intent to.
          </p>
          <p>
            There is exactly one status region in the whole card, and it is not the
            card&rsquo;s. While an answer is in the air the component renders a{" "}
            <C>{"<span>"}</C> with <C>aria-label=&quot;Thinking&quot;</C> around a{" "}
            <C>Spinner</C> — but a label on a span with no role is inert, so what a reader
            actually hears is the <C>role=&quot;status&quot;</C> the <C>Spinner</C> brings
            with it, and the words in that region are the Spinner&rsquo;s own phrase for
            loading. The card&rsquo;s word for the same moment, <C>Thinking</C>, is never
            said aloud. It is readable text in a different place — the summary of a
            reasoning fold — where it works fine, because a <C>{"<summary>"}</C> is a name
            by birthright.
          </p>
          <p>
            Who said what is the other thing the markup does not say. Each row is a{" "}
            <C>{"<div>"}</C> holding a <C>UserAvatar</C> and the bubble, and the avatar is
            decoration: its artwork is <C>aria-hidden</C> and its image carries{" "}
            <C>alt=&quot;&quot;</C>, so the name it was given — &ldquo;You&rdquo; for one
            side, &ldquo;Assistant&rdquo; for the other — never reaches a reader. The
            difference between the two roles is <C>flex-row-reverse</C> and a{" "}
            <C>bg-blue-600</C>: geometry and colour, both of which a screen reader walks
            straight past. Order still disambiguates the common case, and{" "}
            <C>renderMessage</C> is the fix if it does not — draw your own row and put the
            speaker in it as text.
          </p>
          <p>
            Where the card does speak, it speaks properly. Every control in the rail and
            the header carries a name of its own, and the kebabs are named for the row
            they belong to rather than for themselves:
          </p>
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {CHAT_LABELS.map((row) => (
              <li key={`${row.node}:${row.said}`}>
                <C>{row.node}</C> says <strong>{row.said}</strong> — {row.when}.
              </li>
            ))}
          </ul>
          <p>
            One of those rows deserves a complaint of its own: the kebab is written{" "}
            <C>opacity-0 group-hover:opacity-100 focus:opacity-100</C>. It is still in the
            tab order and still named, so a keyboard finds it — but nothing tells a sighted
            keyboard user that the row they just focused has an affordance on it until they
            arrive.
          </p>
          <p>
            The model picker is the worst-dressed element on the page. It is a native{" "}
            <C>{"<select>"}</C> in the header with no <C>{"<label>"}</C>, no{" "}
            <C>aria-label</C> and no visible caption, so a reader hears a bare combobox
            value. Worse: <C>Select</C>, given a controlled value of{" "}
            <C>&quot;&quot;</C> and no option matching it, paints its <em>first</em>{" "}
            option — so before any model has been chosen the header announces a model the
            component is not holding and will not ask for. Pin <C>models</C> together with{" "}
            <C>defaultModel</C> and the disagreement goes away; the playground&rsquo;s{" "}
            <C>Pinned</C> picker with no default is the demonstration of the failure, and
            the stage says so in its own caption.
          </p>
          <p>
            Failure states are at least made of text: a failed turn is a red bubble holding
            the error and a <C>{"<button>"}</C> labelled <C>Retry</C>, a storage failure is
            a banner with <C>Dismiss</C>, and the <C>truncate</C> on both clips overflow
            visually only — the whole sentence is still in the accessible tree. The one
            exception is the copy-to-clipboard pill: it appears for <C>1200ms</C> as a
            green <C>Pill</C> saying <C>Copied</C> inside a subtree that has no live region,
            so its arrival is silent for everyone who is not looking at the screen.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            Four bindings, and they are the only ones: the composer is a kit{" "}
            <C>Textarea</C> wearing <C>onSend</C> (:814) — Enter sends, Shift+Enter
            drafts, and the guard is the kit's, not this file's — while the two inline
            fields, renaming a chat and naming a folder, listen for <C>Enter</C> and{" "}
            <C>Escape</C> themselves (:894-895, :944-945). There is no arrow-key
            handling of any kind in the file: a
            comparison against an arrow key does not appear, not even as a dead branch.
            Everything else a keyboard does here is either a browser default on a real
            element or belongs to a component the card borrows.
          </p>
          <KeyboardSupportTable bindings={CHAT_KEYS} />
          <p>What no key does, said in the same table so nobody has to discover it:</p>
          <KeyboardSupportTable bindings={CHAT_KEYLESS} />
          <p>
            Two behaviours are worth knowing before you automate this card. A send from an
            all-whitespace draft is not rejected, it is <em>ignored</em> — a plain Enter on
            a blank composer is swallowed by the kit&rsquo;s field before any callback
            fires, the button is disabled on a blank draft, and <C>send</C> itself returns
            before touching storage when the trimmed content is empty or a stream is
            running, so nothing announces why. And
            while a stream runs the send button becomes <C>Stop</C>: with no{" "}
            <C>baseUrl</C> wired the request settles in the same tick, so on a local store
            that label is a state you will rarely see — the playground&rsquo;s endpoint
            fields are how you make it appear. The stage caption counts the focusable stops
            in the card at every change, which is the cheapest way to notice that a knob
            has added or removed a tab stop.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            There is no dictionary in this file: no <C>useI18n</C>, no <C>t()</C>, not one
            message key. Every word the card says in its own voice is an English literal,
            and the playground&rsquo;s language control proves it — wrap the card in an{" "}
            <C>I18nProvider</C> set to German or French and the empty state, the paging
            button and the endpoint apology do not move, because nothing in the component
            consults a locale. The single translatable phrase inside the card&rsquo;s
            boundary is the Spinner&rsquo;s loading label, which is the Spinner&rsquo;s own
            business, and it is the reason the one status region on this page can answer in
            your language while the rest of the card cannot. Two words here do appear in the
            kit&rsquo;s dictionaries — <C>Retry</C> and <C>Copied</C> — and both belong to
            other components; the match is a coincidence of vocabulary, not a translation,
            and renaming those entries elsewhere will not move this card by one character.
          </p>
          <A11yCode code={LITERALS_CODE} filename="Chat.tsx" />
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {HARD_CODED_COPY.map((row) => (
              <li key={row.text}>
                <C>{row.text}</C> — {row.where}; {row.note}.
              </li>
            ))}
          </ul>
          <p>
            The numbers are a better story than the words, but only partly. Stamps go
            through <C>toLocaleTimeString([], &#123; hour: &quot;2-digit&quot;, minute:
            &quot;2-digit&quot; &#125;)</C>, so a reader in Hamburg gets a 24-hour clock and
            a reader in Atlanta does not. The rest is hand-rolled: token counts become{" "}
            <C>1.2k</C> by dividing and calling <C>toFixed(1)</C> rather than going through{" "}
            <C>Intl.NumberFormat</C>, so the decimal separator is always a dot and large
            totals never follow your locale&rsquo;s grouping; the cost readout is{" "}
            <C>cost.toFixed(3)</C>, which pins three digits and a dot regardless of who is
            reading; and the request count is <C>&#123;totals.requests&#125; req</C> — an
            English abbreviation glued to a number. A stopped stream appends the literal{" "}
            <C>(stopped)</C>.
          </p>
          <p>
            Direction is mostly fine and specifically wrong in three places. The rail&rsquo;s
            rows are <C>text-left</C>, the copy pill is <C>right-3 top-3</C>, and the jump
            button is <C>left-1/2</C> with a translate: the first pins chat titles to the
            western edge in a layout that reads east to west, and the other two stay on the
            physical right and left where <C>end-</C> and <C>start-</C> would follow the
            direction. None of them break the card; all three look wrong to someone whose
            interface runs the other way. Meanwhile the alignment that encodes who spoke,{" "}
            <C>flex-row-reverse</C>, is at least direction-aware by construction — which
            means in an RTL interface your own messages sit on the side an assistant&rsquo;s
            would occupy in an LTR one, and the only cue left for the difference is a colour
            a screen reader already cannot see.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
