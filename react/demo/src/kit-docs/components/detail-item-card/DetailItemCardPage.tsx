/**
 * The Detail Item Card page.
 *
 * Four things this page insists on saying out loud, each of them a claim the
 * preview test can see through: the row only becomes a control while `onClick` is
 * set and `disabled` is not, and a disabled row loses its role, its tab stop and
 * its key handler together, leaving `aria-disabled` on an element nothing can
 * focus; the collapsed detail is never unmounted — a grid row animating from `0fr`
 * is what hides it, with `inert` and `aria-hidden` doing the making-it-invisible
 * part; `variant="plain"`, the default, returns before `Panel` is rendered, so
 * seven surface props are accepted and then dropped; and the only two sentences the
 * component owns are string literals, while every built-in catalog already holds
 * both of them for `SplitView`.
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
import DetailItemCardPlayground from "./DetailItemCardPlayground";
import BadgeAlignments from "./examples/BadgeAlignments";
import badgeAlignmentsCode from "./examples/BadgeAlignments.tsx?raw";
import CardStates from "./examples/CardStates";
import cardStatesCode from "./examples/CardStates.tsx?raw";
import Controlled from "./examples/Controlled";
import controlledCode from "./examples/Controlled.tsx?raw";
import PlainVersusCard from "./examples/PlainVersusCard";
import plainVersusCardCode from "./examples/PlainVersusCard.tsx?raw";
import ServiceList from "./examples/ServiceList";
import serviceListCode from "./examples/ServiceList.tsx?raw";
import {
  COLLAPSE_LABEL,
  DIC_BEHAVIOUR_PROPS,
  DIC_CONTENT_PROPS,
  DIC_KEYS,
  DIC_KEYLESS,
  DIC_LABELS,
  DIC_SURFACE_PROPS,
  DROPPED_WHEN_PLAIN,
  EXPAND_LABEL,
  HARD_CODED_COPY,
  LITERALS_CODE,
} from "./detailItemCardFixture";
import { DIC_VARIANTS } from "./detailItemCardPlayground";

export default function DetailItemCardPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Detail Item Card"
        description="A list row with an optional expandable detail. Plain by default; give it a variant and it becomes a real card — with `raisedSurface` forcing the first nested-panels depth step when card and background share a tint. Clickable rows are keyboard-reachable buttons."
      />

      <DetailItemCardPlayground />

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6">
          One prop is required and it is the one that names everything else:{" "}
          <C>title</C>. The subtitle and the description are gated on truthiness, so an
          empty string is an absent line rather than an empty one, and <C>children</C>{" "}
          is the only thing that decides whether a disclosure button exists —{" "}
          <C>hasDetails = Boolean(children)</C>. Pass nothing and the row shows no chevron
          at all, which is the honest way to say a row has nothing to open. The{" "}
          <C>icon</C> is drawn through the icon registry at <C>sm</C>, so a string there is
          a registry name — and an unknown one does not quietly disappear: the registry
          hands back a grey tile holding the name&apos;s initial, once per name, with a{" "}
          <C>console.warn</C> beside it.
        </p>
        <p className="text-sm leading-6">
          Expansion has two modes and the component picks between them with{" "}
          <C>typeof expanded === "boolean"</C> — so <C>expanded={false}</C> is controlled,
          and only leaving the prop out makes the card its own owner via{" "}
          <C>useState(defaultExpanded)</C>. <C>defaultExpanded</C> is read once, which is why
          it does nothing at all under a controlled card. <C>onToggle</C> is called with the
          next value in both modes, so an uncontrolled card still reports what it just did to
          itself, and that is the seam a confirmation prompt or a lazy load belongs in.
        </p>
        <p className="text-sm leading-6">
          The row is a <C>div</C>, and it becomes a control in a single expression:{" "}
          <C>interactive = Boolean(onClick) && !disabled</C>. That one boolean installs{" "}
          <C>role="button"</C>, <C>tabIndex={"{0}"}</C>, <C>aria-labelledby</C> pointing at the
          title, and the key handler — or installs none of them. <C>onClick</C> takes no event,
          and its handler opens with <C>event.target !== event.currentTarget</C> and returns,
          which is what keeps the disclosure chevron or a link in the badges from activating the
          row behind them; the chevron covers the same fact from its side with{" "}
          <C>stopPropagation</C>. The detail is never unmounted: it animates on{" "}
          <C>grid-template-rows</C> from <C>0fr</C> to <C>1fr</C> and is made unreachable while
          collapsed by <C>inert</C> plus <C>aria-hidden</C>, not by <C>hidden</C>.{" "}
          <C>disabled</C> greys the row and sets <C>aria-disabled</C>, but it also removes the
          role, the tab stop and the handler — a disabled row is not announced as unavailable,
          it simply is not there.
        </p>
        <PropsTable title="Content" props={DIC_CONTENT_PROPS} />
        <PropsTable title="Behaviour" props={DIC_BEHAVIOUR_PROPS} />
        <PropsTable title="Surface" props={DIC_SURFACE_PROPS} />
        <p className="text-sm leading-6">
          {DIC_VARIANTS.length} variants, and the default is <C>plain</C> for a reason: this is
          a component you drop inside a card your app already owns. The component&apos;s own
          doc comment for <C>raisedSurface</C> calls it &ldquo;forwarded to the body
          Panel&rdquo;, and that phrase is the seam: <C>variant</C>, <C>tone</C>, <C>corner</C>,{" "}
          <C>padding</C>, the glass trio, <C>transparency</C> and <C>raisedSurface</C> mean
          something to <C>Panel</C> and to nothing else, while at <C>plain</C> the component
          returns a bare <C>div</C> before <C>Panel</C> is ever constructed. So{" "}
          {DROPPED_WHEN_PLAIN.map((name) => (
            <C key={name}>{name}</C>
          ))}{" "}
          are accepted by a plain row and never read by anything. <C>badgesAlignment</C> is the
          exception worth naming: it is read where the row&apos;s own markup is built, on both
          sides of that return, which is why wrapping the badges under the text still works at{" "}
          <C>plain</C>.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Service list"
          description="The canonical case: plain rows with icon, badges and an expandable detail inside one card — the first row open by default."
          code={serviceListCode}
          filename="ServiceList.tsx"
        >
          <ServiceList />
        </ExampleCard>
        <ExampleCard
          title="Badge alignments"
          description="The badges can sit to the right of the row, or wrap below it — left-aligned or pushed to the end."
          code={badgeAlignmentsCode}
          filename="BadgeAlignments.tsx"
        >
          <BadgeAlignments />
        </ExampleCard>
        <ExampleCard
          title="Card states"
          description="A clickable card that records the selection, a disabled card, and a row with no detail — so no toggle is shown."
          code={cardStatesCode}
          filename="CardStates.tsx"
        >
          <CardStates />
        </ExampleCard>
        <ExampleCard
          title="Controlled by the app"
          description="expanded plus onToggle, with the app's own buttons moving the detail and a log that shows the card reporting a request it did not carry out."
          code={controlledCode}
          filename="Controlled.tsx"
        >
          <Controlled />
        </ExampleCard>
        <ExampleCard
          title="Plain versus card"
          description="Four rows given the identical corner, padding and tone. Only the three that render a Panel can honour any of it."
          code={plainVersusCardCode}
          filename="PlainVersusCard.tsx"
        >
          <PlainVersusCard />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            There is one of these cards and there is a list of them, and only the first is a
            component. Nothing here is a <C>list</C>, no row is a <C>listitem</C>, and nothing
            counts the items or says a row can be opened — which is fine for one card, and is
            the whole problem for the stack of them.
          </p>
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {DIC_LABELS.map((row) => (
              <li key={`${row.node}:${row.said}`}>
                <C>{row.node}</C> says <strong>{row.said}</strong> — {row.when}.
              </li>
            ))}
          </ul>
          <p>
            What the component does well, it does completely: an interactive row is named by its
            title, the disclosure carries <C>aria-expanded</C> and{" "}
            <C>aria-controls</C>, and an open detail is a <C>role="region"</C> with its own{" "}
            <C>aria-labelledby</C>, so a reader can navigate to it rather than shovel through it.{" "}
            <C>aria-labelledby</C> is also where the sharpest edge is: the row has no accessible
            name of its own, so an empty <C>title</C> produces a button announced as nothing but
            its role. The two lines under it are unlabelled prose, and the badges are a{" "}
            <C>div</C> of <C>span</C>s with nothing grouping them, so a count that matters —{" "}
            <C>2 warnings</C> — is spoken only because the caller put it in as text.
          </p>
          <p>
            The collapsed detail is the part worth knowing before you rely on it. It is in the
            document, its text is readable by anything that ignores <C>aria-hidden</C>, and its
            only defence is <C>inert</C> — a genuine attribute, not a class. On a browser or a
            reader that does not honour it, a collapsed row still holds focusable things, and
            they are the reader's problem rather than the component's. The disabled row is the
            inverse failure: <C>aria-disabled</C> survives while <C>role</C>, the tab stop and
            the handler are all conditional on the same <C>interactive</C> boolean, so the
            attribute that would announce the state is attached to an element that can no longer
            be reached to hear it.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            One handler, two keys, and both of them only while the row itself has focus — which
            is to say, only while <C>onClick</C> is set and <C>disabled</C> is not.
          </p>
          <KeyboardSupportTable bindings={DIC_KEYS} />
          <p className="pt-2 text-sm leading-6">And the rest, said plainly: {DIC_KEYLESS[0]?.action}</p>
          <p>
            Two mechanisms protect the same boundary from opposite sides: the row's handler
            returns unless <C>event.target</C> is the row itself, and the disclosure button calls{" "}
            <C>stopPropagation</C> on its click. Between them, opening a detail cannot select a
            row and selecting a row cannot open a detail — but that is also why the detail has no
            key of its own. The chevron is a real <C>button</C>, so Enter and Space reach it
            through the browser; there is no handler here to add a key to, and no{" "}
            <C>Escape</C> to close what was opened. A stack of these rows is therefore not a
            listbox, not a menu, and not a disclosure tree: it is a pile of independent tab stops
            whose order is the caller's <C>map</C>.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Two sentences, both of them the disclosure button's, and neither of them
            translatable. Everything else a reader hears on this card arrived through props.
          </p>
          <A11yCode code={LITERALS_CODE} filename="DetailItemCard.tsx" />
          <ul className="flex flex-col gap-2 text-sm leading-6">
            {HARD_CODED_COPY.map((row) => (
              <li key={row.text}>
                <C>{row.text}</C> — {row.where}; {row.note}.
              </li>
            ))}
          </ul>
          <p>
            This is not a file that has never heard of the dictionary; it is a file that never
            asks it. It imports no <C>useI18n</C> and calls no <C>t()</C>, while{" "}
            <C>kit.splitview.expandDetails</C> and <C>kit.splitview.collapseDetails</C> already
            hold the identical two phrases in all five built-in catalogs — English{" "}
            <C>{EXPAND_LABEL}</C> and <C>{COLLAPSE_LABEL}</C> — and <C>SplitView</C> is the only component in the kit to read them. So a
            German app gets a German split view and an English detail row saying the same thing
            in two languages, and nothing in the API lets an app fix it: there is no{" "}
            <C>expandLabel</C> prop, and the button's <C>aria-label</C> is built inside the
            component from a literal.
          </p>
          <p>
            Everything else is the caller's responsibility, and the shape of this component makes
            that responsibility concrete. The title is the row's only accessible name and it is
            rendered with <C>truncate</C>, so a German or Portuguese title that runs longer than
            the English one loses its tail rather than wrapping — and losing it costs the
            keyboard user the button's name, not just an adjective. The subtitle, the description
            and the badges are plain nodes with no formatting applied, so plural and number
            agreement are entirely in the strings you pass, and no <C>Intl</C> call is anywhere
            in this file to fall back on.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
