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
import { ConnectionFlowEditGuide } from "./ConnectionFlowReference";
import {
  CARD_EXCERPTS,
  CAMERA_EXCERPTS,
  CATALOG_EXCERPTS,
  CAMERA_STATE_EXCERPTS,
  CONNECTION_EXCERPTS,
  CONNECTION_TABLE_TITLES,
  EDITOR_EXCERPTS,
  EMPTY_EXCERPTS,
  FLOW_COPY,
  FLOW_KEYS,
  FLOW_KEYLESS,
  FLOW_TABLES,
  HEADER_EXCERPTS,
  ITEMS_EXCERPTS,
  LOADER_EXCERPTS,
  NEVER_TRANSLATED,
  SPINNER_CATALOG_KEY,
  STATE_EXCERPTS,
  SURFACE_EXCERPTS,
  TRANSLATED_ELSEWHERE,
  TRANSLATED_KEYS,
} from "./connectionFlowFixture";
import { ConnectionFlowPlayground } from "./ConnectionFlowPlayground";
import ConnectionTones from "./examples/ConnectionTones";
import connectionTonesCode from "./examples/ConnectionTones.tsx?raw";
import EditMode from "./examples/EditMode";
import editModeCode from "./examples/EditMode.tsx?raw";
import EdgeStyles from "./examples/EdgeStyles";
import edgeStylesCode from "./examples/EdgeStyles.tsx?raw";
import Items from "./examples/Items";
import itemsCode from "./examples/Items.tsx?raw";
import Status from "./examples/Status";
import statusCode from "./examples/Status.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import Connectors from "./examples/Connectors";
import connectorsCode from "./examples/Connectors.tsx?raw";
import Structure from "./examples/Structure";
import structureCode from "./examples/Structure.tsx?raw";
import PathHighlight from "./examples/PathHighlight";
import pathHighlightCode from "./examples/PathHighlight.tsx?raw";
import ProgressExample from "./examples/Progress";
import progressCode from "./examples/Progress.tsx?raw";
import Skipped from "./examples/Skipped";
import skippedCode from "./examples/Skipped.tsx?raw";
import Captions from "./examples/Captions";
import captionsCode from "./examples/Captions.tsx?raw";
import RetryPaths from "./examples/RetryPaths";
import retryPathsCode from "./examples/RetryPaths.tsx?raw";
import Pipeline from "./examples/Pipeline";
import pipelineCode from "./examples/Pipeline.tsx?raw";
import FollowActive from "./examples/FollowActive";
import followActiveCode from "./examples/FollowActive.tsx?raw";
import LiveRelease from "./examples/LiveRelease";
import liveReleaseCode from "./examples/LiveRelease.tsx?raw";
import Loading from "./examples/Loading";
import loadingCode from "./examples/Loading.tsx?raw";
import Empty from "./examples/Empty";
import emptyCode from "./examples/Empty.tsx?raw";
import CustomBody from "./examples/CustomBody";
import customBodyCode from "./examples/CustomBody.tsx?raw";
import Handle from "./examples/Handle";
import handleCode from "./examples/Handle.tsx?raw";

export const ConnectionFlowPage = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Connection Flow"
      description="A pipeline graph: steps along a track, parallel lanes that fan out and back in, children hanging below their parent, and arcs over the steps that were skipped. Every edge comes from one port-and-route engine — each connection has its own anchors and corridor, and the edge style changes only how the corners are drawn. Drag to move through it (bars appear on hover); plain scrolling continues through the page, Ctrl/⌘-scroll or pinch to zoom, and hover any node to light the path that reached it."
    />
    <ConnectionFlowPlayground />
    <ConnectionFlowEditGuide />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard title="Play a complex release" description="A 17-stage simulation with a nested build ladder, parallel checks and artifact builds, an integration failure and retry, approval gates and production rollout. Play, pause, step or restart; tune playback speed. The camera follows active work without overriding manual navigation."
        code={liveReleaseCode} filename="LiveRelease.tsx"><LiveRelease /></ExampleCard>
      <ExampleCard title="Follow active cards" description="Advance activity to animate between a single active card and multiple active cards. The camera frames their combined bounds. Manual pan, scrollbar drag, fit or zoom pauses following; resume from the toolbar."
        code={followActiveCode} filename="FollowActive.tsx"><FollowActive /></ExampleCard>
      <ExampleCard title="Edit mode" description="Drag from a card’s edge into empty space to add a node, or onto another card to connect it. Click the middle to edit a card. Select a line to edit its label, type, description or tone, or delete it. This example supplies its own SidePanel, fields and save/cancel handlers; the component supplies the ghost previews and requests. See Building an editor above for the data model and creation lifecycle." code={editModeCode} filename="EditMode.tsx"><EditMode /></ExampleCard>
      <ExampleCard title="Connection tones and metadata" description="Connections inherit the source node’s tone. Override tone for independent success and failure paths without changing the cards. type is free text, description supplies supporting accessible text, and data carries application-owned rules. These fields do not change execution or create a condition engine. Select, edit and delete lines in the Edit mode example above." code={connectionTonesCode} filename="ConnectionTones.tsx"><ConnectionTones /></ExampleCard>
      <ExampleCard title="Wrapped captions" description="Connector captions wrap inside their route with margins on both sides. Each card gap and row boundary grows independently when needed; shorter captions reserve less space than longer captions. Measured caption bounds reserve corridor space; other paths avoid the caption, and fit includes its full bounds. Caption backgrounds, rims and shadows follow the panel variant, with matching text contrast." code={captionsCode} filename="Captions.tsx"><Captions /></ExampleCard>
      <ExampleCard title="Separate retry anchors" description="Failure paths and normal handoffs use separate anchors. Full sides spill onto the nearest available adjacent side; independent return paths use separate lanes. Direct handoffs stay in the gap between their cards. Drag to pan; plain wheel scrolling stays with the page." code={retryPathsCode} filename="RetryPaths.tsx"><RetryPaths /></ExampleCard>
      <ExampleCard
        title="Edge styles"
        description="All three styles route the same way — out along each port's normal, then an axis-aligned turn, with separate anchors and corridors for each edge. They differ only at the corners: `straight` mitres them, `orthogonal` rounds them by a fixed radius, `curved` rounds them as far as the segments allow. Routing and corner treatment are separate concerns, so a bypass arcs over the skipped step in every style."
        code={edgeStylesCode}
        filename="EdgeStyles.tsx"
      >
        <EdgeStyles />
      </ExampleCard>
      <ExampleCard
        title="Items"
        description="A card's body can be a list of `items` — a fixed shape rather than free content, because the layout is pure and a card's height has to be arithmetic. Progress has two homes: a `bar` under the row's text, or a `spinner` in place of its glyph, given back at 100%. Past `maxVisibleItems` the rest fold behind “show more”; expanding re-measures the card and re-routes its edges. `maxHeight` caps a card instead and scrolls its body."
        code={itemsCode}
        filename="Items.tsx"
      >
        <Items />
      </ExampleCard>
      <ExampleCard
        title="Status"
        description="`status` says what happened to a step — succeeded, running, failed, pending, skipped — and the tone and the glyph follow from it. An explicit `tone` still wins, so a status is a default rather than a constraint; `running` implies `active` and `skipped` implies bypassing, so the semantics are stated once instead of three times."
        code={statusCode}
        filename="Status.tsx"
      >
        <Status />
      </ExampleCard>
      <ExampleCard
        title="Variants"
        description="`variant` is one decision, not two: the panel and the cards inside it take the same surface, painted from the same shade table `Panel` uses. A card sitting in a panel is part of that panel, not a second surface language layered on top of it. The card is drawn as an SVG path (a terminal is the card bulging), so the glass variants keep their translucent fill and light rim but cannot carry a backdrop blur."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Connectors"
        description="Where an edge meets a node, the card bulges. The silhouette is one path — a rounded rectangle detouring around each of its ports — so the bulge carries the same fill as the rest of the card and no border crosses it; a solid dot at its centre is what the edge attaches to. `ringSize` sizes the bulge on the shared control scale; `fit` leaves the outline straight."
        code={connectorsCode}
        filename="Connectors.tsx"
      >
        <Connectors />
      </ExampleCard>
      <ExampleCard
        title="Structure"
        description="`kind` borrows TreeView's connection types — step, parallel and child — so a flow can express shape as well as sequence."
        code={structureCode}
        filename="Structure.tsx"
      >
        <Structure />
      </ExampleCard>
      <ExampleCard
        title="Chains & branches"
        description="`childLayout: chain` turns a card's `rows` into a grid the flow walks rightward and downward — in from the parent's bottom, along each row with the track's own connectors, and onward from the grid's last card, so the parent reads as one container of sub-steps. Cards keep the standard size; a longer row only means longer connectors. Any card can carry `success` and `failure`, each with its own tone (emerald/rose by default) and label; both edges are always drawn, and which one flows follows the card's status — a failed step lights its rose edge into the card it retries and dims the way forward, the closed loop that runs the chain down again. The long way round is the engine's job: an edge that would cross a card is re-routed around the cards, on lanes that clear every face — and where two edges must cross, the horizontal one hops over the other, dots mid-travel included."
        code={pipelineCode}
        filename="Pipeline.tsx"
      >
        <Pipeline />
      </ExampleCard>
      <ExampleCard
        title="Path highlight"
        description="Hover or focus a node and everything that had to happen for it to be reached stays lit; the rest dims."
        code={pathHighlightCode}
        filename="PathHighlight.tsx"
      >
        <PathHighlight />
      </ExampleCard>
      <ExampleCard
        title="Progress"
        description="A bar across the foot of each card, or a spinner at its end. They are alternatives — only one is ever shown."
        code={progressCode}
        filename="Progress.tsx"
      >
        <ProgressExample />
      </ExampleCard>
      <ExampleCard
        title="Skipped steps"
        description="A bypassed step is arched over rather than connected through. `autoState` infers it from tone."
        code={skippedCode}
        filename="Skipped.tsx"
      >
        <Skipped />
      </ExampleCard>
      <ExampleCard
        title="Loading"
        description="Three loaders behind one switch: placeholder cards in the graph's own shape, one named spinner where the canvas was, or the completion figure on its own. Whichever is picked the canvas is replaced rather than dimmed — no cards, no routes, no zoom buttons, so nothing is left on it to reach. The header is not covered by `loading`: its title, tag and bar keep drawing."
        code={loadingCode}
        filename="Loading.tsx"
      >
        <Loading />
      </ExampleCard>
      <ExampleCard
        title="Empty"
        description="An array with nothing in it — or one whose every card was dropped for a missing id — draws the kit's own empty state. `emptyMessage` names the title; the line under it is the kit's sentence and no prop reaches it, which is the one thing to know before localising this screen."
        code={emptyCode}
        filename="Empty.tsx"
      >
        <Empty />
      </ExampleCard>
      <ExampleCard
        title="Custom card body"
        description="`renderNode` replaces a body, not a card: the surface, its connectors and its routes are still drawn by the flow. It is one decision for the whole graph — the kit calls it for every card and uses whatever comes back, so the cards you do not customise have to be handed back to `ConnectionFlowNodeBody`. A custom body declares the `height` it needs, because the routing is arithmetic and measures nothing, and stops its own clicks."
        code={customBodyCode}
        filename="CustomBody.tsx"
      >
        <CustomBody />
      </ExampleCard>
      <ExampleCard
        title="The handle on the ref"
        description="Six commands for the cases the canvas buttons do not cover: a toolbar elsewhere on the page, a shortcut, a viewer that has to frame one step after a build finishes. `fit` includes the ghosts a draft leaves behind, `setZoom` is bounded by `minZoom` and `maxZoom`, and pausing following is a method rather than something the application wraps around the camera."
        code={handleCode}
        filename="Handle.tsx"
      >
        <Handle />
      </ExampleCard>
    </section>
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          A card is a <C>div</C> the painter gives <C>role=&#123;&quot;button&quot;&#125;</C>, named
          by its own rendered content, with a focus ring and a click handler that a
          keyboard can reach. Focusing one highlights the path that reaches it
          because focus and hover are the same call in the source —{" "}
          <C>onFocus=&#123;() =&gt; onHover(laid)&#125;</C> — so the spoken route and the
          coloured one agree. A card marked <C>disabled</C> is out of the tab order
          by <C>tabIndex=&#123;-1&#125;</C> and nothing else.
        </p>
        <p>
          The graph around those cards has no accessible structure at all. The
          container carries no <C>role</C>, no <C>aria-label</C>, no list and no
          group; the routes are decorative <C>svg</C> layers with{" "}
          <C>pointer-events: none</C>. Nothing relates a card to the edges that
          touch it, and selecting a card announces nothing — there is no live region
          outside edit mode. In edit mode, explicit connections become focusable
          <C>g</C> elements named <C>Connection from &#123;source&#125; to &#123;target&#125;</C>{" "}
          joined to the caption and the <C>type</C> with a <C>·</C>, carrying{" "}
          <C>aria-pressed</C> and, when a <C>description</C> exists, an{" "}
          <C>aria-describedby</C> pointing at an <C>svg &lt;desc&gt;</C>. The side
          actions are named buttons — <C>Add a node above Build</C> — and a polite
          live region under the layer says what was drafted, canceled or requested.
        </p>
        <p>
          So the routes a sighted reader follows are not available by ear: a reader
          hears eight buttons in a row. When the relationships matter to the task,
          say them in text alongside the flow and name the region they share.
        </p>
        <A11yCode
          filename="LabelledFlow.tsx"
          code={`<section aria-labelledby="workflow-title" aria-describedby="workflow-summary">
  <h2 id="workflow-title">Release workflow</h2>
  <p id="workflow-summary">Start connects to Review and Build. Review has no outgoing link.</p>
  <ConnectionFlow nodes={nodes} connections={connections} />
</section>`}
        />
        <A11yCode code={CARD_EXCERPTS.join("\n")} filename="ConnectionFlowSvg.tsx" />
        <A11yCode code={HEADER_EXCERPTS[1]} filename="ConnectionFlowHeader.tsx and header.ts" />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          Five keys are compared anywhere in this component, and two of those
          comparisons are the same line written twice — once for a card, once for a
          connection line. Everything else a keyboard does here is the browser
          behaving normally on elements the kit left as buttons.
        </p>
        <KeyboardSupportTable bindings={[...FLOW_KEYS]} />
        <p>
          What the keyboard is left out of matters as much. There is no graph
          traversal, so Tab is the only way in and the eight cards are a single line
          of tab stops; the canvas buttons at the bottom right are the only way to
          move the view without a pointer, which is why{" "}
          <C>showControls=&#123;false&#125;</C> is an accessibility decision as much as a
          visual one. Creating a node and drawing a link are pointer gestures with no
          keyboard equivalent — an application that needs one supplies its own
          control, as the Edit mode example&apos;s “Add connection to” select does.
        </p>
        <KeyboardSupportTable bindings={[...FLOW_KEYLESS]} />
        <p>
          Drag the background to pan. A plain wheel stays with the page; Ctrl or ⌘
          with the wheel, or a pinch, zooms around the cursor while{" "}
          <C>interactive</C> is on. A key event from inside a card&apos;s own body is
          ignored by the line handler — <C>event.target !== event.currentTarget</C>{" "}
          is the first thing it does — so typing in a control inside a custom card
          cannot select or delete a connection.
        </p>
        <A11yCode code={CONNECTION_EXCERPTS.join("\n")} filename="ConnectionFlowSvg.tsx" />
        <A11yCode code={EDITOR_EXCERPTS.join("\n")} filename="ConnectionFlowEditor.tsx" />
      </A11yTopic>

      <A11yTopic title="Motion, and what reduced motion does not stop">
        <p>
          Four places ask the question, and they are the three that move the most
          material: the camera tween snaps to its target instead of easing when{" "}
          <C>prefers-reduced-motion: reduce</C> is set or <C>animated</C> is false,{" "}
          <C>followDuration</C> is ignored under either, and the two skeleton pulses
          carry <C>motion-reduce:animate-none</C>. The travelling dots are not among
          them: they are SMIL <C>animateMotion</C> elements, and nothing reads the
          media query before drawing them. A reader who asks the page to stop moving
          still gets dots on every flowing edge — <C>animated=&#123;false&#125;</C> is the
          application&apos;s lever, not the operating system&apos;s. The header&apos;s
          shimmer bar is the same story.
        </p>
        <A11yCode code={CAMERA_STATE_EXCERPTS.join("\n")} filename="ConnectionFlow.tsx" />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Two files in the folder ask the dictionary for anything,{" "}
          <C>ConnectionFlowEditor.tsx</C> and <C>ConnectionFlowSvg.tsx</C>, and between
          them they use nine keys:
        </p>
        <ul className="space-y-1 text-sm">
          {TRANSLATED_KEYS.map((entry) => (
            <li key={entry.key}>
              <C>{entry.key}</C> — {entry.usedFor}
            </li>
          ))}
        </ul>
        <p>
          Everything else the flow says is a string written into the source, so it
          arrives in English whatever language the page around it speaks:{" "}
          <C>{`"${FLOW_COPY.emptyTitle}"`}</C> and its subtitle for an empty graph,{" "}
          <C>{`"${FLOW_COPY.loading}"`}</C> for both spinner and bar,{" "}
          <C>“Fit to view”</C>, <C>“Zoom in”</C>, <C>“Zoom out”</C> and{" "}
          <C>“Reset zoom to 100%”</C> for the canvas buttons — including their{" "}
          <C>tooltip</C>, not just their <C>srLabel</C> — plus{" "}
          <C>“Follow active”</C>, <C>“Pause following”</C> and{" "}
          <C>“Resume following”</C>, and the <C>Zoom level</C> title on a percentage
          that is a rounded number with a literal percent sign.{" "}
          <C>emptyMessage</C> is the one door: it names the empty state&apos;s title, and
          leaves its subtitle alone.
        </p>
        <p>
          None of those words is untranslateable. The kit already ships them for
          someone else —{" "}
          {TRANSLATED_ELSEWHERE.map((row, index) => (
            <span key={row.text}>
              {index > 0 && ", "}
              <C>{`"${row.text}"`}</C> under <C>{row.owner}</C>
            </span>
          ))}
          , across all five built-in catalogs. And the same component proves the
          point twice over: the header&apos;s completion spinner is a{" "}
          <C>ProgressSpinner</C> with no <C>ariaLabel</C>, so it answers to{" "}
          <C>{SPINNER_CATALOG_KEY}</C> in the page&apos;s language, while the loader&apos;s
          spinner is the same component handed <C>ariaLabel=&quot;Loading flow&quot;</C>{" "}
          — a literal — and stops answering to anyone.
        </p>
        <p>
          The item row&apos;s <C>“Show &#123;count&#125; more”</C> and <C>“Show less”</C> are
          overridable on <C>ConnectionFlowNodeBody</C> — <C>moreLabel</C> and{" "}
          <C>lessLabel</C>, both optional, the English above being what the body falls back
          to when neither is supplied — and unreachable from{" "}
          <C>ConnectionFlow</C>, which never passes them. Words no catalog has, in any
          of the five languages: {NEVER_TRANSLATED.map((text, index) => (
            <span key={text}>
              {index > 0 && ", "}
              <C>{`"${text}"`}</C>
            </span>
          ))}
          .
        </p>
        <p>
          Direction is the other half, and it is not mirrored. <C>fromSide</C>,{" "}
          <C>toSide</C> and the four <C>kit.connectionFlowEdit</C> side words name
          physical directions: a right-to-left page gets the same geometry, with the
          words around it translated and the graph not. A flow reads left to right
          because its author laid it out that way, not because the kit decided the
          reading order.
        </p>
        <A11yCode code={CATALOG_EXCERPTS.join("\n")} filename="ConnectionFlowEditor.tsx and ConnectionFlowSvg.tsx" />
        <A11yCode
          filename="LocalizedFlow.tsx"
          code={`<I18nProvider locale="fr" locales={{
  fr: { kit: { connectionFlowEdit: {
    created: "Brouillon ajouté. Configurez-le ou annulez-le.",
  } } },
}}>
  <ConnectionFlow nodes={translatedNodes} connections={translatedConnections}
    title="Flux de publication" emptyMessage="Aucune étape" editMode />
</I18nProvider>`}
        />
      </A11yTopic>
    </A11ySection>

    <A11yTopic title="What the knobs cannot tell you">
      <p>
        Four props do less than their names suggest, and all four are honest
        readings of the source rather than bugs to route around. <C>animated</C>{" "}
        reaches the header only as the shimmer on its bar, so with{" "}
        <C>progressType=&quot;none&quot;</C> it changes nothing you can see; the header
        bar appears whenever <C>progressType</C> is <C>bar</C> and a completion figure
        exists, and its spinner only below 100%, at which point the icon comes back.{" "}
        <C>showControls</C> is a real switch — it is <C>variant=&quot;plain&quot;</C>{" "}
        that already leaves the buttons in place, so the two are not alternatives.{" "}
        <C>followMode</C> changes nothing at rest: the camera moves when something is
        active, so with no active card a mode of <C>following</C> and a mode of{" "}
        <C>off</C> look identical until work starts. And <C>interactive=&#123;false&#125;</C>{" "}
        removes the wheel and the drag but not the layout effect that re-fits and
        reports a scale, so a listener can still watch <C>onZoomChange</C> fire under
        a flow that is not supposed to move. And there is no{" "}
        <C>spinnerVariant</C> to reach for: the header&apos;s completion spinner and
        the loader&apos;s are the same <C>ProgressSpinner</C> with their size and
        colour already chosen for them — the only difference is that one is handed an{" "}
        <C>ariaLabel</C> and the other is not.
      </p>
      <A11yCode code={SURFACE_EXCERPTS.join("\n")} filename="ConnectionFlow.tsx" />
      <A11yCode code={STATE_EXCERPTS.join("\n")} filename="common/connectionFlow/layout.ts" />
      <A11yCode code={LOADER_EXCERPTS.join("\n")} filename="ConnectionFlow.tsx and ConnectionFlowSkeleton.tsx" />
      <A11yCode code={EMPTY_EXCERPTS.join("\n")} filename="ConnectionFlow.tsx" />
      <A11yCode code={CAMERA_EXCERPTS.join("\n")} filename="ConnectionFlow.tsx" />
      <A11yCode code={ITEMS_EXCERPTS.join("\n")} filename="ConnectionFlowNodeBody.tsx" />
    </A11yTopic>

    {FLOW_TABLES.map((props, index) => (
      <PropsTable key={props[0]?.name ?? index} title={CONNECTION_TABLE_TITLES[index]} props={props} />
    ))}
  </div>
);

export default ConnectionFlowPage;
