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
import { StatTilePlayground } from "./StatTilePlayground";
import Family from "./examples/Family";
import familyCode from "./examples/Family.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import Drilldown from "./examples/Drilldown";
import drilldownCode from "./examples/Drilldown.tsx?raw";
import Legacy from "./examples/Legacy";
import legacyCode from "./examples/Legacy.tsx?raw";
import {
  ENGLISH_ONLY,
  EXCERPT_GROUPS,
  MEMBERS,
  METER_FILES,
  NEVER_TRANSLATED,
  SHARED_TRANSLATED,
  TILE_KEYLESS,
  TILE_KEYS,
  TILE_TABLES,
  TILE_TABLE_TITLES,
} from "./statTileFixture";

const LOCALES = "English, German, Spanish, French and Portuguese";

/** The source blocks the topics quote, picked out of the fixture by title. */
function block(title: string): string {
  const found = EXCERPT_GROUPS.find(([groupTitle]) => groupTitle === title);
  if (!found) throw new Error(`no excerpt group titled ${title}`);
  const [groupTitle, lines, file] = found;
  return [`// ${groupTitle} — ${file}`, ...lines].join("\n");
}

export default function StatTilePage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Stat Tiles"
        description="The metric-tile family, all built on StatCard. Every tile inherits StatCardProps in full — variant, tone, size, padding, corner, decoration, `active`, `pulse` and the hover with the hues those three wear, label and value tone and scale, progress, loader, trend, meta, footer, plus `raisedSurface` — and adds one thing of its own: a breakdown, rings, a donut, a chart, an ECG trace. Pick the member in the playground; the controls under the picker are the base card's, the same list the Stat Card page prints."
      />

      <StatTilePlayground />

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Seven components, one card. Each member is <C>StatCard</C> with a body
          bolted on, so the surface, the icon, the trend, the meta strip, the pager,
          the loader and the drilldown behave identically across the family — the
          playground proves it by mounting the same knobs into whichever member is
          picked. What each one adds, and what its own type takes away:
        </p>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          {MEMBERS.map((member) => (
            <li key={member.value}>
              <C>{member.component}</C> — {member.note} Its type leaves out{" "}
              {member.removes}.
            </li>
          ))}
        </ul>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          That last part matters more than it sounds. A member declares what it omits
          with <C>Omit</C>, so a goal tile has no <C>value</C> to print — its rings
          own the slot the figure would take — and the playground drops those controls
          from the list rather than showing knobs that do nothing. The one knob worth
          watching is <C>size</C>: left at the base card&apos;s <C>&quot;md&quot;</C>{" "}
          it is not passed at all, so each member lands on the size it shipped with,
          which is how a count tile arrives at the larger figure it documents.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          <C>StatTile</C> is the member that exists for the older names. Six props are
          read as the modern one&apos;s fallback — <C>title</C>, <C>color</C>,{" "}
          <C>textColor</C>, <C>progressSpinner</C>, <C>withHoverEffect</C> and{" "}
          <C>spinnerColor</C> — and the modern prop wins wherever both arrive, which is
          what the resolution line below is. A <C>progress</C> given as an object is
          the same story: it implies <C>progressType=&quot;bar&quot;</C> and hands the
          bar its label and hue unless <C>progressLabel</C> or <C>progressTone</C>{" "}
          says otherwise. Two more are declared, documented and read by nobody: the{" "}
          <C>variant</C> and <C>color</C> on a meta item, left from the days the tile
          drew the strip itself.
        </p>
        <A11yCode code={block("The rename layer, line by line")} filename={METER_FILES.tile} />
        <A11yCode code={block("The names nobody reads")} filename={METER_FILES.tile} />
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          The graph tile has one overload worth naming on its own. <C>variant</C> means
          the Panel surface, as everywhere in the kit, but this component&apos;s type
          also accepts <C>&quot;bar&quot;</C> and <C>&quot;sparkline&quot;</C> in it,
          because that is what <C>variant</C> used to select before <C>chartType</C>{" "}
          existed — and while it did, this was the one Stat component that could not be
          given a surface at all. A chart kind arriving there is still read as{" "}
          <C>chartType</C>, with the surface falling back to its own default.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard title="The family" description="Six variants under one set of base props. They share StatCard's surface, header, trend and states, so a dashboard mixing them stays consistent." code={familyCode} filename="Family.tsx"><Family /></ExampleCard>
        <ExampleCard title="Loading, error and progress" description="All three come from the base card, so they behave identically on a tile whose body is a chart. The retry is a real Button and the bar a real Progress with an accessible name — previously a hardcoded-blue anchor-like button and two roleless divs." code={statesCode} filename="States.tsx"><States /></ExampleCard>
        <ExampleCard title="Drilldown — the number opens a list" description="Give a tile a `drilldown` and it becomes the trigger for an anchored dropdown over the app's own paged API: `fetchItems({page, pageSize, signal})` in, infinite scroll, skeletons, staggered rows and retries out. Nothing loads until first open. The alert tile uses the built-in row with `onItemClick` and a `footer`; the loops tile replaces the row entirely with `renderItem`. Try the outage button to see the retry path." code={drilldownCode} filename="Drilldown.tsx"><Drilldown /></ExampleCard>
        <ExampleCard
          title="The older names, still honoured"
          description="`StatTile` is the member that keeps the deprecated block: `title`, `color`, `textColor`, a `progress` object, `progressSpinner`, `spinnerColor` and `withHoverEffect`. Each is read as the fallback of its modern counterpart, and the modern one wins when both are given — the first tile below prints its `label`, the second has only a `title` to print."
          code={legacyCode}
          filename="Legacy.tsx"
        >
          <Legacy />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            None of the seven invents a structure. The card stays one <C>div</C>, given{" "}
            <C>role=&quot;button&quot;</C> and <C>tabIndex=&#123;0&#125;</C> only when the
            app gave it something to do, and there is no heading, region or list around
            the figure: a grid of tiles is a grid of two-line texts. What the members add
            is content a reader could otherwise miss, and each member names it. A goal
            ring is an SVG with <C>role=&quot;img&quot;</C> and a label of{" "}
            <C>&quot;Uptime target: 78%&quot;</C>; the donut&apos;s is{" "}
            <C>&quot;By region: us-east 48, eu-west 31 …&quot;</C>, the dataset and every
            slice in it; the trace is a <C>canvas</C> named for the state it is drawing.
            A donut with no role and no name is invisible to a screen reader, which is
            why those labels are not optional in the source.
          </p>
          <p>
            The count tile&apos;s breakdown rows are text, not a list: the label and the
            figure are two spans per row, and the hue on one of them carries no meaning a
            reader is told about. The donut&apos;s legend rows become real{" "}
            <C>role=&quot;button&quot;</C> elements with their own names —{" "}
            <C>&quot;us-east: 48&quot;</C> — but only because the app gave each slice an{" "}
            <C>onClick</C>; without it the same row is text, and there is nothing to
            press. Every decoration behind the surface, and the skeleton that replaces the
            copy while a tile loads, is <C>aria-hidden</C>.
          </p>
          <A11yCode code={block("The donut publishes its own name")} filename={METER_FILES.chart} />
          <A11yCode code={block("What a goal tile takes away")} filename={METER_FILES.goal} />
          <A11yCode code={block("The trace is a canvas with a name")} filename={METER_FILES.ecg} />
          <A11yCode
            code={block("The breakdown, and the size it changed")}
            filename={METER_FILES.count}
          />
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            Two key handlers in the whole family. The base card has one, attached only when
            the tile is activatable, and the donut has one for its legend rows, attached
            only to the rows that have an action. Everything else a reader reaches with{" "}
            <C>Tab</C> is a browser-native control the kit left in the document — the
            pager&apos;s arrows, a retry, the rows of an open list.
          </p>
          <KeyboardSupportTable bindings={[...TILE_KEYS]} />
          <p>
            What the family deliberately does not do is half of using it. No tile pages
            with the arrow keys; no tile closes on Escape, because the open drilldown
            belongs to the overlay the base card leans on; and the chart, the graph and
            the trace read no keys at all, because their axes, grid and legend are
            drawings. A tile nobody can act on has no role, no tab stop, and no handler
            to answer <C>Enter</C>.
          </p>
          <KeyboardSupportTable bindings={[...TILE_KEYLESS]} />
          <A11yCode
            code={block("The legend answers the keyboard, conditionally")}
            filename={METER_FILES.chart}
          />
        </A11yTopic>

        <A11yTopic title="Pointer and motion">
          <p>
            The pointer half is inherited whole: <C>hoverable</C>, <C>active</C>,{" "}
            <C>pulse</C> and the hues those three wear are the panel&apos;s, and{" "}
            <C>withHoverEffect</C> is only the old name of <C>hoverEffect</C>, which the
            card forwards. The members add pointer states of their own. A donut arc takes
            the pointer: entering one scales it to 110&nbsp;% with a drop shadow, and the
            scaled arc is drawn last so it sits above its neighbours instead of under them.
            The graph reads the pointer too — its tooltip follows the hover and is left by
            <C>onMouseLeave</C> — while the rings and the breakdown rows answer nothing.
          </p>
          <p>
            Each member animates differently, and only one of them asks. The donut&apos;s
            arcs ease over 300&nbsp;ms; a goal ring sweeps over a second; the graph hands
            its bars and line to the charting library, which is what{" "}
            <C>chartAnimation</C> switches off, at <C>chartAnimationDuration</C> ms —{" "}
            <C>250</C> by default, and the tooltip never animates whatever those two say.
            The ECG trace is the only member that reads <C>prefers-reduced-motion</C>: a
            page that has asked for less motion gets one static frame rather than a{" "}
            <C>requestAnimationFrame</C> loop. The loader is honest the same way, a pulse
            carrying <C>motion-reduce:animate-none</C>. Nothing else here asks, so holding
            still is the app&apos;s job — <C>chartAnimation=&#123;false&#125;</C>, and a
            tile that must not pulse is simply not given <C>pulse</C>.
          </p>
          <A11yCode
            code={block("Where `variant` used to mean the chart kind")}
            filename={METER_FILES.graph}
          />
          <A11yCode
            code={block("The strip that used to live on every card")}
            filename={METER_FILES.health}
          />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Not one of the seven asks the dictionary for anything. There is no{" "}
            {NEVER_TRANSLATED.map((namespace, index) => (
              <span key={namespace}>
                {index > 0 && ", "}
                <C>{namespace}</C>
              </span>
            ))}{" "}
            in any of the five built-in catalogs, and none of the family&apos;s files
            imports a translation module. The English a tile speaks is either the
            app&apos;s own string handed to a prop, or text the component was written with:
            {" "}
            {ENGLISH_ONLY.map((row, index) => (
              <span key={row.key}>
                {index > 0 && "; "}
                <C>{row.key}</C> is {row.text}
              </span>
            ))}
            .
          </p>
          <p>
            The words the kit does translate are reached through the base card&apos;s
            parts, not the members&apos;: {" "}
            {SHARED_TRANSLATED.map((row, index) => (
              <span key={row.text}>
                {index > 0 && "; "}
                <C>{`"${row.text}"`}</C> under <C>{row.owner}</C>
              </span>
            ))}
            , all five of {LOCALES}. A tile is precisely where each of those three goes
            quiet. The arrows the card&apos;s own pager draws are handed{" "}
            <C>srLabel=&quot;Previous page&quot;</C> as a literal, so the catalog entry
            only ever speaks through <C>PagedPanel</C>; the corner spinner is passed{" "}
            <C>ariaLabel=&quot;Progress&quot;</C>, which is the one value that stops a
            spinner asking for its own word; and the drilldown&apos;s failed fetch offers
            a literal <C>Try again</C>. A localised page therefore gets the translated
            versions of these from the panel it embeds, never from a tile.
          </p>
          <p>
            Direction is the half that works for free. Nothing in the family is written
            with a physical direction: the header sits in a flex row that flips with the
            page, the bar pins to the bottom edge, and the donut, the rings and the trace
            are drawings. Numbers are the app&apos;s business too — a tile never reformats
            one, which is why <C>value</C> is a <C>ReactNode</C>; only the rings&apos;
            percentages are the component&apos;s own, formatted with{" "}
            <C>Math.round</C> and a literal <C>%</C>.
          </p>
        </A11yTopic>
      </A11ySection>

      {TILE_TABLES.map((props, index) => (
        <PropsTable
          key={TILE_TABLE_TITLES[index] ?? index}
          title={TILE_TABLE_TITLES[index]}
          props={props}
        />
      ))}
    </div>
  );
}
