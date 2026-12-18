/**
 * The Trace Graph page.
 *
 * Four claims this page insists on saying out loud, each of them readable off the
 * rendered stage rather than off a docstring: the graph is one `role="application"`
 * whose two canvases are `aria-hidden` and whose points are not in the document at
 * all, so the `role="status"` line is the only thing a screen reader hears; every
 * sentence the component speaks asks `kit.traceGraph` first — eleven keys, five
 * built-in locales — except the name the region is announced by, which only
 * `ariaLabel` can reach; the one key handler sits on the region and returns the
 * moment `event.target !== event.currentTarget`, so a key pressed inside the detail
 * panel is answered by the panel's own document listener or by nobody; and a plain
 * wheel is left to the page — zoom wants Ctrl, and the pill and the search chip
 * swallow gestures so that chrome never moves the graph underneath.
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
import AgentFlow from "./examples/AgentFlow";
import agentFlowCode from "./examples/AgentFlow.tsx?raw";
import BrokenRun from "./examples/BrokenRun";
import brokenRunCode from "./examples/BrokenRun.tsx?raw";
import EdgeStyles from "./examples/EdgeStyles";
import edgeStylesCode from "./examples/EdgeStyles.tsx?raw";
import FollowRun from "./examples/FollowRun";
import followRunCode from "./examples/FollowRun.tsx?raw";
import LockedViewer from "./examples/LockedViewer";
import lockedViewerCode from "./examples/LockedViewer.tsx?raw";
import NamedButtons from "./examples/NamedButtons";
import namedButtonsCode from "./examples/NamedButtons.tsx?raw";
import QuietTrace from "./examples/QuietTrace";
import quietTraceCode from "./examples/QuietTrace.tsx?raw";
import SinglePath from "./examples/SinglePath";
import singlePathCode from "./examples/SinglePath.tsx?raw";
import TraceGraphPlayground from "./TraceGraphPlayground";
import {
  KIT_COPY,
  LITERALS_CODE,
  CAMERA_EXCERPTS,
  MODEL_EXCERPTS,
  OVERRIDABLE_KEYS,
  TRACE_KEYS,
  TRACE_KEYLESS,
  TRACE_TABLES,
  UNOVERRIDABLE_KEY,
} from "./traceGraphFixture";

const LOCALES = "English, German, Spanish, French and Portuguese";
const KEY_LIST = OVERRIDABLE_KEYS.map((key) => `kit.traceGraph.${key}`).join(", ");

export default function TraceGraphPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Trace Graph"
        description="A canvas-rendered history of points, forks and merges. WebGL2 animates activity and camera motion; Canvas 2D provides labels and a fallback renderer. Timeline and dependency layouts share selection, consumer details and live follow mode."
      />

      <TraceGraphPlayground />

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          <C>nodes</C> and <C>edges</C> are the two required props, and they are the only
          truth the graph draws: points land on a lattice of <C>112</C> columns by{" "}
          <C>72</C> rows, a dependency layout putting a point one column right of its
          deepest parent and a timeline sorting by <C>time</C>, then <C>order</C>, then the
          order you passed. Data you handed in wrong is still drawn — a duplicated id, a
          connection whose target is not in the array and two points that only feed each
          other each earn an entry from <C>onDiagnostics</C> and otherwise change nothing
          about the render.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Everything else is a question about the camera. <C>minZoom</C> is{" "}
          <C>0.001</C> so a run of thousands of points can be pulled into one frame,{" "}
          <C>maxZoom</C> is <C>8</C>, and every path that changes the view — the pill, the
          wheel, a pinch, an arrow key, <C>focusNodes</C> — is clamped between them,{" "}
          <C>fit</C> being capped at <C>100%</C> so a small graph rests at natural size
          instead of being spread across the canvas. <C>disableZoomOutWhenFitted</C> raises
          the floor to the level where everything fits, and the pill's zoom-out button
          disables itself there.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          A connection's line is a channel of its own: each edge may carry a <C>style</C>{" "}
          of <C>"solid"</C>, <C>"dashed"</C>, <C>"dotted"</C> or <C>"dash-dot"</C>, and the
          app decides what each one means — a call, a retry, a side channel — because the
          graph only knows the pattern. A connection that runs backwards in time and names
          no style already draws dashed and dimmed, so a feedback loop reads as one; an
          explicit style outranks that default, and a selected or hovered connection keeps
          its pattern as it thickens. Both renderers paint the same pattern from the same
          table, so the WebGL canvas and the Canvas 2D fallback cannot drift apart.
          Return connections have a shallow, rounded route with a straight middle by
          default. Set <C>backEdgeRoute="arc"</C> to use the original arc; connections
          in the same column always use an arc to keep the loop visible.
          A node with <C>status: "skipped"</C> is hollow, and its unstyled incoming
          connections are dashed. Explicit line styles take precedence.
        </p>
        <A11yCode code={MODEL_EXCERPTS.join("\n")} filename="common/traceGraph/model.ts" />
        <A11yCode code={CAMERA_EXCERPTS.join("\n")} filename="common/traceGraph/camera.ts" />
      </section>

      <ExampleCard
        title="One path, no branches"
        description="A simple sequence is a complete use case. Timeline order is based on time, order, or input order, with compact even spacing rather than proportional wall-clock gaps."
        filename="SinglePath.tsx"
        code={singlePathCode}
      >
        <SinglePath />
      </ExampleCard>
      <ExampleCard
        title="Agent turns, tools and merges"
        description="Two concurrent agents branch from each turn, call tools and return to the same orchestrator. The app names the working points itself, because these points carry no status of their own — without that list nothing would animate at all. Node selection drives an external panel and a consumer-provided popup."
        filename="AgentFlow.tsx"
        code={agentFlowCode}
      >
        <AgentFlow />
      </ExampleCard>
      <ExampleCard
        title="Four line styles, four kinds of connection"
        description="The spine of the run is solid, the human detour is dashed, what telemetry overhears is dotted and a retry is dash-dot — four meanings on the line itself, beside the tone the lane already owns. The retry loops back in time on purpose, and its explicit style outranks the dashed back-edge default."
        filename="EdgeStyles.tsx"
        code={edgeStylesCode}
      >
        <EdgeStyles />
      </ExampleCard>
      <ExampleCard
        title="A run that is still arriving"
        description="One more point every nine hundred milliseconds, with the app holding followMode and the three camera commands going through the imperative handle. A drag pauses following by itself, and onFollowModeChange is how the app keeps up with a pause it did not ask for."
        filename="FollowRun.tsx"
        code={followRunCode}
      >
        <FollowRun />
      </ExampleCard>
      <ExampleCard
        title="A run with nothing moving"
        description="animation, glow, sparkles, labels and the lattice all off, Canvas 2D chosen outright, and a simple untinted card. The graph is still one focusable region that answers the arrow keys — quietness is not the same as inertness."
        filename="QuietTrace.tsx"
        code={quietTraceCode}
      >
        <QuietTrace />
      </ExampleCard>
      <ExampleCard
        title="Renaming everything the app is allowed to"
        description="The eleven catalog sentences replaced through labels, the empty run's sentence replaced outright, and the region named through ariaLabel — the one piece of copy that no labels key reaches."
        filename="NamedButtons.tsx"
        code={namedButtonsCode}
      >
        <NamedButtons />
      </ExampleCard>
      <ExampleCard
        title="A viewer that cannot fall off the page"
        description="minZoom and maxZoom pin the range and disableZoomOutWhenFitted pins the floor to the fitted level. Three buttons ask the handle for a fit, for the ceiling and for less than the floor; each answer is clamped before it is drawn."
        filename="LockedViewer.tsx"
        code={lockedViewerCode}
      >
        <LockedViewer />
      </ExampleCard>
      <ExampleCard
        title="Data that is wrong on purpose"
        description="A duplicated id, a connection to a point that was never in the array, and two points that only feed each other. The graph draws what it can and reports the rest, which is the only way an app finds out."
        filename="BrokenRun.tsx"
        code={brokenRunCode}
      >
        <BrokenRun />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The region is <C>role="application"</C> with <C>tabIndex=&#123;0&#125;</C> (
            <C>-1</C> once <C>disabled</C>) and <C>aria-describedby</C> pointing at its own
            help sentence — all three written into the file rather than handed in as props,
            and the only one an app can name is the label, through <C>ariaLabel</C>. Below
            it are two canvases, both <C>aria-hidden=&#123;"true"&#125;</C> and{" "}
            <C>tabIndex=&#123;-1&#125;</C>, and there is no DOM per point: the points and
            connections are geometry, and the labels are small theme-aware panels painted
            onto the second canvas, so a reader looking for the run in the document finds
            one element. What
            is announced instead is the <C>role="status"</C> line, whose text is the focused
            point's label, or the selected one's, or the two array lengths — which is why a
            run of a thousand points is still only ever one sentence.
          </p>
          <p>
            The lattice is decorative twice over: <C>GridBackground</C> renders{" "}
            <C>aria-hidden</C> divs with <C>pointerEvents: "none"</C>, and the hit index
            that decides what a click means knows only points and connections, never the
            background. An empty run replaces the count with a plain centred div —{" "}
            <C>emptyState</C> if the app gave one, otherwise the translated{" "}
            <C>{KIT_COPY.empty}</C> — which carries no role and no live region, so it is
            read by walking into it rather than announced.
          </p>
          <A11yCode code={LITERALS_CODE} filename="TraceGraph.tsx" />
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            There is one key handler, on the region, and it returns immediately unless{" "}
            <C>event.target === event.currentTarget</C>: the graph answers keys pressed on
            itself and nothing else. That is also why the detail panel, portalled to the
            body, listens on the document for Escape itself while it is open — and why{" "}
            <C>disabled</C> or <C>loading</C> silences the canvas entirely.
          </p>
          <KeyboardSupportTable bindings={TRACE_KEYS} />
          <p>
            The keys and gestures the component deliberately does not take matter as much.
            <C>Tab</C> is the way out of the canvas into the pill's five buttons and the
            search chip; a plain wheel is left to the page, because zoom wants Ctrl —
            exactly what the kit's own help sentence says — and a pinch is the two-finger
            gesture the pointer handlers recognise. A wheel over the pill or the search
            chip is ignored by the graph on purpose, so scrolling a list of matches never
            moves the camera underneath it.
          </p>
          <KeyboardSupportTable bindings={TRACE_KEYLESS} />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Every sentence the component speaks asks the dictionary first. The{" "}
            {OVERRIDABLE_KEYS.length} keys <C>{KEY_LIST}</C> carry the pill's buttons, the
            search chip's placeholder, the detail panel's two labels, the empty sentence and
            the help text the region is described by, and all {OVERRIDABLE_KEYS.length} are
            translated in {LOCALES}. The one sentence that is not in that map is{" "}
            <C>kit.traceGraph.{UNOVERRIDABLE_KEY}</C>, the name the region is announced by:
            the <C>labels</C> type is the same eleven keys and cannot reach it, so{" "}
            <C>ariaLabel</C> is the only route an app has.
          </p>
          <p>
            <C>labels</C> is the escape hatch for a product that wants different words than
            the kit's. It replaces one key at a time, and it never reaches the point labels
            — those are <C>node.label ?? node.id</C> painted as pixels, dropped below 60%
            zoom unless the point is selected, focused or hovered — nor the content of the
            tooltip and the detail panel, which are the app's own JSX. The help sentence,{" "}
            <C>{KIT_COPY.help}</C> in English, doubles as the component's keyboard
            documentation, and it is a shorter list than the handler: it names the arrows,
            Home, End, Enter and Escape, and leaves the three zoom keys — <C>+</C>, <C>=</C>{" "}
            and <C>-</C> — unmentioned, along with every gesture except the drag, the wheel
            and the pinch it does spell out.
          </p>
        </A11yTopic>
      </A11ySection>

      {TRACE_TABLES.map((table) => (
        <PropsTable key={table.title} title={table.title} props={table.props} />
      ))}
    </div>
  );
}
