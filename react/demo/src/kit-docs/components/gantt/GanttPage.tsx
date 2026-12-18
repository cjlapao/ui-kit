import {
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { GanttPlayground } from "./GanttPlayground";
import {
  GANTT_BAR_KEYS,
  GANTT_COLUMN_PROPS,
  GANTT_LABEL_PROPS,
  GANTT_LANE_PROPS,
  GANTT_LINK_PROPS,
  GANTT_NO_MORE_KEYS,
  GANTT_PROPS,
  GANTT_ROOT_KEYS,
  GANTT_TASK_PROPS,
} from "./ganttFixture";
import DefaultExample from "./examples/Default";
import defaultCode from "./examples/Default.tsx?raw";
import DependenciesExample from "./examples/Dependencies";
import dependenciesCode from "./examples/Dependencies.tsx?raw";
import GroupsExample from "./examples/Groups";
import groupsCode from "./examples/Groups.tsx?raw";
import MilestonesExample from "./examples/Milestones";
import milestonesCode from "./examples/Milestones.tsx?raw";
import LanesExample from "./examples/Lanes";
import lanesCode from "./examples/Lanes.tsx?raw";
import DenseRoutingExample from "./examples/DenseRouting";
import denseRoutingCode from "./examples/DenseRouting.tsx?raw";
import MobileExample from "./examples/Mobile";
import mobileCode from "./examples/Mobile.tsx?raw";

export default function GanttPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Gantt Chart"
        description="A schedule you can push about. Drag a bar to move it, an edge to resize it, the knob to set progress, the grip to reorder a row inside its lane, and a bar's right port to draw a dependency; collapse a lane or a parent group and watch the parent's bar span and progress roll up from its children. The plan itself is computed by the framework-agnostic engine in common/gantt — the same code the Vue kit drives — which is why the header stays anchored while the scale runs from hour to quarter, why the today line lands where it does, and why a bar that has been given no width is given six pixels rather than nothing. What the component adds is the surface: the fixed left table, the toolbar, the loading body, and a keyboard layer of exactly two handlers."
      />

      <GanttPlayground />

      <PropsTable props={GANTT_PROPS} />
      <PropsTable title="What one row holds" props={GANTT_TASK_PROPS} />
      <PropsTable title="What one dependency holds" props={GANTT_LINK_PROPS} />
      <PropsTable title="What one lane holds" props={GANTT_LANE_PROPS} />
      <PropsTable title="What one column holds" props={GANTT_COLUMN_PROPS} />
      <PropsTable title="What labels can replace" props={GANTT_LABEL_PROPS} />

      <ExampleCard
        title="Full sample"
        description="Three swimlanes, two parent groups with roll-up progress, a milestone, and eight dependencies. Everything is editable out of the box: drag a bar, resize an edge, reorder a row, or draw a dependency from a bar's right handle."
        code={defaultCode}
        filename="Default.tsx"
      >
        <DefaultExample />
      </ExampleCard>

      <ExampleCard
        title="Dependency types"
        description="Every connector reads *source's right → target's left* — a task's **left** port is where its **parents** (predecessors) plug in and its **right** port is where its **children** (successors) plug out. The four constraint types (`fs`, `ff`, `ss`, `sf`) still show: `ff`/`sf` render dashed and hovering a connector names the exact type, while an optional `color` tints one edge. Overlapping tasks route through the clear space between their rows instead of folding back over the bars. Click an arrow to select it, then press Delete to remove it."
        code={dependenciesCode}
        filename="Dependencies.tsx"
      >
        <DependenciesExample />
      </ExampleCard>

      <ExampleCard
        title="Dense dependency routing"
        description="Independent dependencies reserve adjacent lanes instead of disappearing into one shared stroke. Unavoidable perpendicular crossings use a small bridge on the horizontal route, and outside detours extend the scrollable drawing area automatically. Drag or resize a connected task to watch the routes update live."
        code={denseRoutingCode}
        filename="DenseRouting.tsx"
      >
        <DenseRoutingExample />
      </ExampleCard>

      <ExampleCard
        title="Groups & roll-up"
        description="Children reference a `parent`, indent under it, and drive its roll-up: the parent bar spans the children's span and its progress is the duration-weighted average. Click the caret to collapse a group — the children hide but the roll-up bar and its progress stay put."
        code={groupsCode}
        filename="Groups.tsx"
      >
        <GroupsExample />
      </ExampleCard>

      <ExampleCard
        title="Milestones & per-task colour"
        description="`type: 'milestone'` collapses a bar to a single diamond at its date for deadlines that carry no duration. Per-task `color` is honoured independently of the chart's accent, so a mix of colours reads as a status map without extra props."
        code={milestonesCode}
        filename="Milestones.tsx"
      >
        <MilestonesExample />
      </ExampleCard>

      <ExampleCard
        title="Swimlanes & reorder"
        description="`lanes` group rows into bands with a title header each, and are the unit for drag-to-reorder: the grip on the left of a row reorders within its lane only, so a swimlane stays a coherent block. Lanes can be collapsed from their header too."
        code={lanesCode}
        filename="Lanes.tsx"
      >
        <LanesExample />
      </ExampleCard>

      <ExampleCard
        title="Mobile rung — the expandable list"
        description="`format: 'mobile'` hands over the whole chart — scale, grid, bars, link layer, toolbar — and puts a thumb-sized card feed in its place: one tonal lane card per swimlane on an infinite scroll that pages as you go, each with its count and time-weighted roll-up, a status pill and a spoken date on every row, an elapsed bar under the running ones, and segmented switches for grouping and date scope. The rows keep their `data-row-key`, their selection and the shared collapse semantics; the ladder is the theme's `COMPONENT_FORMATS`, and `tablet` in between is the same chart at 36px rows."
        code={mobileCode}
        filename="Mobile.tsx"
      >
        <MobileExample />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The whole chart is one named region: a <C>section</C> with{" "}
            <C>data-gantt</C>, <C>tabIndex=&quot;0&quot;</C> and an accessible name taken from{" "}
            <C>kit.gantt.root</C> — &quot;Gantt chart&quot; in English, &quot;Gantt-Diagramm&quot;
            in German, &quot;Graphique de Gantt&quot; in French. It is focusable because the arrow
            keys need somewhere to land, and it carries <C>aria-busy</C> while{" "}
            <C>loading</C>, which is the only loading signal the component gives: there is no{" "}
            <C>aria-live</C> anywhere in the family, so a chart that finishes loading does not
            announce that it finished.
          </p>
          <p>
            A bar is a <C>role=&quot;button&quot;</C> with <C>tabIndex=&quot;0&quot;</C> and one
            aria sentence, built from <C>kit.gantt.barAria</C> out of the task&rsquo;s name, its
            start, its duration and its rounded percent-complete, with both dates run through{" "}
            <C>Intl.DateTimeFormat</C> in the resolved date locale. A milestone&rsquo;s sentence
            ends with the catalog&rsquo;s own word for the shape — &quot;jalon&quot; in French —
            and the same sentence is the bar&rsquo;s <C>title</C>, so a hovering pointer and a
            screen reader are told the same thing. Milestones are the exception: their{" "}
            <C>title</C> is the aria sentence, but the separators in a bar&rsquo;s tooltip are
            built here, not translated.
          </p>
          <p>
            What is deliberately kept out of the way, and what never gets in. The dependency
            arrows are an <C>svg</C> whose every path carries a <C>&lt;title&gt;</C> of{" "}
            <C>source → target (FS)</C>, so an edge has a name but no role; the chip that appears
            under a selected edge is a real button labelled with the catalog&rsquo;s &quot;Remove
            this dependency (or press Delete)&quot; — and <C>tabIndex=&quot;-1&quot;</C>, so it
            never joins the tab order and the key is the accessible route. The two resize handles
            are <C>aria-hidden</C> pointer-only strips, because Shift plus an arrow on a focused
            bar does their job. The two link ports are real <C>button</C>s with catalog names
            (&quot;Create dependency from …&quot;) that fade in on hover and on{" "}
            <C>focus-visible</C> — they are reachable by <Kbd>Tab</Kbd>, and pressing them does
            nothing, because drawing an edge is a pointer drag. A row&rsquo;s collapse caret and a
            lane&rsquo;s are named from the catalog with the row&rsquo;s own name inside the
            sentence.
          </p>
          <p>
            One thing is painted and not said. Selection — a row, a bar, an edge — is a Tailwind{" "}
            <C>ring</C> and a tint, nothing more: no <C>aria-selected</C>, no{" "}
            <C>aria-current</C>, no description of what selected means. A reader who cannot see
            the ring can still move the selection with the arrow keys and still read the focused
            bar&rsquo;s sentence, but cannot hear which row the chart thinks is chosen. The{" "}
            <C>loading</C> body is twelve pulsing empty cells under their own{" "}
            <C>aria-busy=&quot;true&quot;</C>; the empty body is a single line of catalog text.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            There are two key handlers in the family, no more: one on the chart&rsquo;s root and
            one on a bar, and no <C>onKeyUp</C> at all. Everything a keyboard user can do is in
            these two tables. Both are gated: the bar&rsquo;s handler returns without even
            calling <C>preventDefault</C> unless the chart is editable and the task is unlocked,{" "}
            <C>interactive &amp;&amp; !task.locked &amp;&amp; onTasksChange</C>, which is why a
            read-only chart answers no arrow at all. Editability is derived — leaving{" "}
            <C>editable</C> unset and wiring any of <C>onTasksChange</C>, <C>onLinksChange</C>{" "}
            or <C>onReorder</C> is what turns the keys on.
          </p>
          <p>
            While the chart itself holds focus, the arrow keys walk a <em>selection</em> rather
            than a focus ring, and the chart calls <C>preventDefault</C> on all of them:{" "}
            <C>Home</C> and <C>End</C> select the first and last row instead of scrolling the
            page, so a keyboard reader inside a long document should know that the chart keeps
            those two keys while it has focus.
          </p>
          <KeyboardSupportTable bindings={GANTT_ROOT_KEYS} />
          <p>
            While a bar holds focus — every bar is its own <Kbd>Tab</Kbd> stop, so a 14-row plan is
            fourteen stops before the toolbar — the horizontal arrows become an editor. The step
            they move by is the same <C>snap</C> the drags obey: seven days on the week snap, an
            hour once the scale is fine enough to be hourly, a day otherwise. The vertical arrows
            are the interesting pair: the bar handler marks them unhandled and lets them bubble,
            so a reader who has tabbed onto a bar can still walk the rows.
          </p>
          <KeyboardSupportTable bindings={GANTT_BAR_KEYS} />
          <p>
            Two more routes are worth knowing even though they are not keys. Zoom is also{" "}
            <C>Ctrl</C>/<Kbd>⌘</Kbd> plus the wheel — plain wheel is left alone so the page still
            scrolls under the chart — and the toolbar&rsquo;s two buttons carry the catalog names
            <C>kit.gantt.zoomIn</C> and <C>kit.gantt.zoomOut</C> next to their six presets. What
            has no key at all: resizing the fixed table&rsquo;s columns, whose handles are{" "}
            <C>role=&quot;separator&quot;</C> but <C>aria-hidden</C> and pointer-only; drawing a
            dependency, whose ports focus but do not respond to activation; and reordering a row
            between lanes, which is the grip&rsquo;s and the pointer&rsquo;s alone.
          </p>
          <KeyboardSupportTable bindings={[GANTT_NO_MORE_KEYS]} />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Copy is resolved in three steps, and only the middle one is translated: the{" "}
            <C>labels</C> prop wins, then the kit&rsquo;s own <C>kit.gantt.*</C> catalog through{" "}
            <C>useKitT()</C>, then the engine&rsquo;s English fallback — which always resolves, so
            there is no untranslated key on this page. The built-in dictionary carries 31 keys for
            the chart, and three languages ship with them, so the header of the fixed table reads{" "}
            <C>Task / Owner / Progress</C> in English, <C>Aufgabe / Verantwortlich /
            Fortschritt</C> in German and <C>Tâche / Propriétaire / Avancement</C> in French
            without a page saying a word.
          </p>
          <p>
            Two things about that resolution deserve the truth. First,{" "}
            <C>labels</C> can only replace five of the ten keys it exposes: <C>empty</C>,{" "}
            <C>today</C>, <C>task</C>, <C>progress</C> and <C>link</C> are read by a renderer,{" "}
            <C>loading</C>, <C>select</C>, <C>move</C>, <C>resize</C> and <C>duration</C> are
            built from the catalog and then never looked at — the loading body is class-driven and
            the resize handles are named by <C>resizeStart</C> and <C>resizeEnd</C> instead.
            Second, the <C>locale</C> prop is not a translation switch. It is read as the{" "}
            <C>dateLocale</C> and handed to <C>Intl.DateTimeFormat</C>, so{" "}
            <C>locale=&quot;fr&quot;</C> alone gets French dates inside the bar&rsquo;s sentence
            and English everywhere else; the words follow the <em>provider</em>&rsquo;s active
            locale, which is what the playground wraps the stage in for exactly that reason.
            <C>DEFAULT_GANTT_LABELS</C> and <C>mergeGanttLabels</C> exist in the engine and
            nothing in the component ever calls them.
          </p>
          <p>
            Then there is what no prop can reach, because it is typed into the render and not into
            a catalog: the <C>·</C> and <C>→</C> that separate the pieces of a bar&rsquo;s tooltip,
            the <C>—</C> that stands in for a missing owner, the <C>%</C> after the percent, the{" "}
            <C>src → target (FS)</C> written into every arrow&rsquo;s <C>&lt;title&gt;</C>, the{" "}
            <C>✕</C> on the remove chip, the <C>−</C> and <C>+</C> glyphs on the zoom buttons, and
            the engine&rsquo;s own scale units — <C>Q1</C>, <C>W3</C>, <C>d</C>, <C>h</C> — which
            are generated in <C>common/gantt</C> and are the same in every language the catalog
            ships. A task whose lane has no lane spec is filed under the literal{" "}
            <C>&quot;General&quot;</C>, likewise generated rather than translated.
          </p>
          <p>
            Direction is not handled. There is no <C>dir</C> attribute, no <C>rtl:</C> variant and
            no logical property anywhere in the family: the fixed table is a physical left column,
            the bars are positioned by <C>left</C> and <C>width</C> in pixels from the left edge of
            the timeline, the today line is drawn at a measured <C>left</C>, and the dependency
            arrows are routed by the same geometry. A mirrored page therefore keeps its table on
            the left and its plan running the other way from its text.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
