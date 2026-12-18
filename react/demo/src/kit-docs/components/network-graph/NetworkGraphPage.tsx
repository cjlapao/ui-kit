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
import { NetworkGraphPlayground } from "./NetworkGraphPlayground";
import Basics from "./examples/Basics";
import basicsCode from "./examples/Basics.tsx?raw";
import Communities from "./examples/Communities";
import communitiesCode from "./examples/Communities.tsx?raw";
import Paths from "./examples/Paths";
import pathsCode from "./examples/Paths.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import Inspector from "./examples/Inspector";
import inspectorCode from "./examples/Inspector.tsx?raw";
import LargeNetwork from "./examples/LargeNetwork";
import largeCode from "./examples/LargeNetwork.tsx?raw";
import Announce from "./examples/Announce";
import announceCode from "./examples/Announce.tsx?raw";
import dataCode from "./data.ts?raw";
import {
  ENGLISH_ONLY,
  EXCERPT_GROUPS,
  NETWORK_KEYLESS,
  NETWORK_KEYS,
  NETWORK_TABLES,
  NETWORK_TABLE_TITLES,
  NEVER_TRANSLATED,
  QUOTE_FILES,
  TRANSLATED,
} from "./networkGraphFixture";

/** The source blocks the topics quote, picked out of the fixture by title. */
function block(title: string): string {
  const found = EXCERPT_GROUPS.find(([groupTitle]) => groupTitle === title);
  if (!found) throw new Error(`no excerpt group titled ${title}`);
  const [groupTitle, lines, file] = found;
  return [`// ${groupTitle} — ${file}`, ...lines].join("\n");
}

export default function NetworkGraphPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Network Graph"
        description="Connected systems on one canvas: zoom, pan, community filters and a path the page asks for by name. The surface is a Panel, from a crisp outline to liquid glass, and the chrome around the picture — the legend, the zoom pill, the dock, one polite status line — is ordinary DOM. The graph itself is pixels, which is the single fact that decides what a reader can and cannot get out of it."
      />

      <NetworkGraphPlayground />

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          <C>nodes</C> and <C>edges</C> are required; everything else is a
          choice about chrome. The model that eats them is a pure function, so the
          same arrays always produce the same picture: a repeated node id is
          ignored rather than drawn twice, an edge touching an unknown id is
          dropped, and a node naming a community nobody declared still gets a
          group — labelled with its own id and carrying no tone.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Give a node both <C>x</C> and <C>y</C> and it sits exactly where you
          put it. Give it neither and it lands in its community&apos;s cluster,
          placed on a golden-angle spiral at <C>sqrt(index) * 16</C>, with the
          clusters pushed apart by <C>max(160, sqrt(count) * 12)</C> once there is
          more than one. That is a stable arrangement, not a force simulation:
          nothing settles, nothing jitters, and a graph does not move when an
          unrelated prop changes. A half-supplied position is treated as no
          position at all, and <C>radius</C> is clamped to 1–40 whatever the page
          asked for.
        </p>
        <A11yCode code={block("Where the nodes come from, and where they do not")} />
        <A11yCode code={block("What a caller may leave out of a node")} />
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          The maths the page cannot tune lives beside the maths it can. Zoom is
          clamped to 0.05–8 with no prop to move the bounds, a fit pads the graph
          by 64 pixels and refuses to zoom past 2, and a click finds a node within{" "}
          <C>max(40, 8 / zoom)</C> of where it landed, then within the node&apos;s
          own radius grown the same way — so at a zoomed-out scale a small node is
          easier to hit than it looks and the first node found wins the click.
        </p>
        <A11yCode code={block("The two bounds a page cannot set")} />
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          One function from that file reaches the kit&apos;s public API:{" "}
          <C>findNetworkPath(edges, source, target)</C>, the edge ids along the
          shortest unweighted, undirected route, or an empty array when the two
          ends do not meet. It hands them to{" "}
          <C>highlightedEdgeIds</C>, which is the whole of path highlighting — the
          component never chooses a path for you. The legend follows the data, not
          the knobs: it appears when there is at least one group and at least one
          visible node, and vanishes when the last community is switched off, which
          is why the empty state carries a Select all button of its own.
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Basics"
          description="Supply positions for a deliberate layout, or omit them for deterministic community clusters. Select a node to highlight its neighbours."
          code={basicsCode}
          filename="Basics.tsx"
        >
          <Basics />
        </ExampleCard>
        <ExampleCard
          title="Communities and selection"
          description="Controlled filters and selection let the graph drive the rest of your application. Hiding a community also hides its connections; ungrouped nodes remain visible."
          code={communitiesCode}
          filename="Communities.tsx"
        >
          <Communities />
        </ExampleCard>
        <ExampleCard
          title="Trace a path"
          description="Pass edge IDs to highlight any route. The optional findNetworkPath helper finds an unweighted, undirected shortest path; disconnected endpoints return an empty array."
          code={pathsCode}
          filename="Paths.tsx"
        >
          <Paths />
        </ExampleCard>
        <ExampleCard
          title="Surface variants"
          description="These are real Panel surfaces. Glass stays transparent so the playground background, tone, opacity and vibrancy work as elsewhere in the kit."
          code={variantsCode}
          filename="Variants.tsx"
        >
          <Variants />
        </ExampleCard>
        <ExampleCard
          title="Inspector panel"
          description="Opt in with inspector to slide in a details panel when a node is selected. The inspector opens beside the graph with Center and Close actions in its header. The clickable neighbour list gets its own scroll area when a node has many connections. renderInspectorBody replaces the body, and renderInspectorActions adds a footer. inspectorButtonVariant and inspectorButtonTone style the header actions."
          code={inspectorCode}
          filename="Inspector.tsx"
        >
          <Inspector />
        </ExampleCard>
        <ExampleCard
          title="2,000 nodes"
          description="One HiDPI Canvas, on-demand frames, batched connectors, and spatial node picking. Idle graphs do not run animation loops. Labels are drawn only at 0.8 zoom or more and only while 250 nodes or fewer are visible, so a large graph is legible as a shape rather than as text."
          code={largeCode}
          filename="LargeNetwork.tsx"
        >
          <LargeNetwork />
        </ExampleCard>
        <ExampleCard
          title="What a reader is given"
          description="The caller's own ariaLabel renames the group and the canvas together — the role description the canvas is given is the kit's, and no prop moves it — while the line under the graph is what the selection callback saw, and the polite status line inside the component is what a reader heard, from the same event."
          code={announceCode}
          filename="Announce.tsx"
        >
          <Announce />
        </ExampleCard>
        <ExampleCard
          title="Example data"
          description="The shared fixture used by the examples above. Stable IDs preserve selection; memoize generated data to avoid rebuilding the layout on parent renders."
          code={dataCode}
          filename="data.ts"
        >
          <p className="text-sm">
            Six communities with hubs, branches, and cross-community
            connections.
          </p>
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            There is one focusable node in the drawing, and it carries the
            information for the whole graph. The canvas is a{" "}
            <C>role=&quot;application&quot;</C> with a{" "}
            <C>tabIndex</C>, and it is named twice over: its{" "}
            <C>aria-roledescription</C> is the catalog string and nothing else,
            while its <C>aria-label</C> is the caller&apos;s <C>ariaLabel</C> or
            that same string — so left alone a reader hears{" "}
            <C>Network graph</C> twice, where the role should have said what
            kind of thing this is. <C>ariaLabel</C> moves the label only: there
            is no prop for the role description at all, and the one label prop
            names the group around the canvas as well, so you cannot name one
            without naming the other.
          </p>
          <A11yCode code={block("The canvas, and the four attributes that make it readable")} />
          <p>
            The keyboard model is not left to folklore: <C>aria-describedby</C>{" "}
            points at a paragraph the component renders itself, holding the{" "}
            <C>instructions</C> sentence — drag to pan, Ctrl and scroll to zoom,
            arrows to browse, Enter to select, Escape to clear, Home to fit. What
            a selection changes is a single <C>role=&quot;status&quot;</C> region,{" "}
            <C>aria-live=&quot;polite&quot;</C> and <C>aria-atomic</C>, and it is
            the only announcement there is: the node&apos;s label and its
            connection count while something is focused or selected, the node and
            edge totals otherwise. Nothing else in the component is live, so a
            legend row switched off or a dock opening says nothing at all.
          </p>
          <A11yCode code={block("The one announcement a selection gets")} />
          <p>
            The dock keeps itself out of the way three separate times while
            nothing is selected: <C>aria-hidden</C>, the <C>inert</C> attribute,
            and <C>pointer-events: none</C> in the stylesheet. That is the
            difference between a panel that is visually hidden and one whose
            Center on node and Close buttons are genuinely not in the tab order.
            The wrapper, by contrast, reports <C>aria-disabled</C> and{" "}
            <C>aria-busy</C> rather than going inert, so a locked or loading graph
            stays readable instead of disappearing.
          </p>
          <A11yCode code={block("The dock that hides its own controls")} />
          <p>
            The legend is a real <C>fieldset</C> with a real <C>legend</C>, and
            its rows are real checkboxes: a <C>type=&quot;checkbox&quot;</C> input,
            visually hidden at <C>opacity-0</C> inside a <C>label</C>, which keeps
            focus, the space bar and form participation. The select-all box carries{" "}
            <C>aria-checked=&quot;mixed&quot;</C> when some communities are on,
            which is what a reader hears as &quot;mixed&quot; rather than a guess
            between on and off. What a reader does <em>not</em> hear is the count
            beside each row: it is a plain span outside the label, so{" "}
            <C>Routing</C> is the accessible name and 30 is decoration.
          </p>
          <A11yCode code={block("A legend that is a real fieldset")} />
          <A11yCode code={block("The count beside a checkbox is not part of its name")} />
          <p>
            The zoom pill&apos;s buttons are icon buttons whose only text is an{" "}
            <C>sr-only</C> span — Fit, Zoom out, Zoom in, Reset — and the
            percentage between them is a span carrying its own <C>aria-label</C>.
            That last button is worth a sentence of its own: it is labelled Reset
            and it clears the selection as well as fitting the view, so the label
            under-promises what the click does. The find-a-node field is a
            combobox whose <C>aria-label</C> and <C>placeholder</C> are the same
            <C>findNode</C> string, which is thorough rather than redundant — a
            placeholder is not a label, and here one is not needed as one.
          </p>
          <A11yCode code={block("Reset is not only a viewport reset")} />
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            The canvas answers a documented set of keys and nothing else. The
            handler bails out before it looks at anything while the graph is
            disabled or loading, and it leaves any chord with <C>Alt</C>,{" "}
            <C>Ctrl</C> or <C>Meta</C> alone so the browser keeps its own
            shortcuts. Every branch that acts calls <C>preventDefault</C> before
            it acts — the arrows, <C>Enter</C>, <C>Space</C>, <C>Escape</C>,{" "}
            <C>Home</C> and both zoom keys — so a reader walking the graph does
            not scroll the page out from under themselves.
          </p>
          <KeyboardSupportTable bindings={NETWORK_KEYS} />
          <KeyboardSupportTable bindings={NETWORK_KEYLESS} />
          <A11yCode code={block("The keyboard model, in one handler")} />
          <p>
            Arrow focus walks the nodes in declaration order and wraps, skipping
            whatever a hidden community took out of the graph — so the nodes a
            reader can reach are exactly the nodes a pointer can click, and
            filtering never leaves a focus ring on something invisible.
          </p>
        </A11yTopic>

        <A11yTopic title="Pointer and motion">
          <p>
            Three gestures, and the component keeps them apart carefully. A drag
            pans only once the pointer has moved more than four pixels, and the
            click that ends it is then swallowed, so a pan never selects a node by
            accident. Wheel zoom needs <C>Ctrl</C> — without it the page scrolls
            as pages do — and it zooms around the pointer rather than the middle.
            A click selects, but only when the graph is not locked and the pointer
            did not move.
          </p>
          <p>
            Hover is a preview and nothing more. While <C>hoverHighlight</C> is on
            and the graph is neither disabled nor loading, the node under the
            pointer gets a ring, its label and full opacity, and the canvas
            carries <C>data-hovered</C>; no callback fires, no selection changes,
            no dock opens. That is the difference between a canvas that feels
            responsive and one that decides things for you.
          </p>
          <p>
            Motion is opt-out at two points, both reading the same media query:
            the reveal that follows a selection skips its wait, and the camera
            commits a pan or a zoom instantly instead of easing it for 300
            milliseconds. The canvas backing store is capped at twice the device
            pixel ratio, so a 3× phone does not buy a third of the pixels nobody
            asked for.
          </p>
          <A11yCode code={block("Nothing moves when the reader asked for less motion")} />
          <A11yCode code={block("A canvas that knows its own resolution")} />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Every word this component prints comes out of{" "}
            <C>kit.networkGraph.*</C>, and there is no English hiding behind it:
            the graph&apos;s name, the five control labels, the empty state&apos;s
            title and subtitle, the legend&apos;s heading, Select all, the
            instruction sentence, both status sentences, the dock&apos;s eyebrow,
            its two field names, Connected nodes, Center on node, Close and the
            loading line. The catalog has no dead keys and the component has no
            unlisted ones — the two lists are the same twenty-one.
          </p>
          <p>
            {TRANSLATED.map((entry, index) => (
              <span key={entry.owner}>
                {index > 0 && ", "}
                <C>{`\u201c${entry.text}\u201d`}</C>
              </span>
            ))}{" "}
            are the strings, and all five built-in catalogs — English, German,
            Spanish, French and Portuguese — carry every one of them. The German
            one is a useful check on the instruction sentence, because it localises
            the key names too: where English says <C>Home</C>, German says{" "}
            <C>Pos1</C>, which is what a German keyboard actually has printed on
            that key.
          </p>
          <A11yCode code={block("The instructions, as the catalog writes them")} />
          <p>
            What is not localised is arithmetic. {ENGLISH_ONLY.map((entry, index) => (
              <span key={entry.key}>
                {index > 0 && "; "}
                <C>{entry.key}</C> is {entry.text}
              </span>
            ))}
            . That is a defensible choice for ids and counts, and it is worth
            knowing before a graph goes into a locale where a number is written
            differently.
          </p>
          <p>
            There is no <C>kit.networkGraph.node</C>, <C>edge</C> or{" "}
            <C>community</C> to translate —{" "}
            {NEVER_TRANSLATED.map((key, index) => (
              <span key={key}>
                {index > 0 && ", "}
                <C>{key}</C>
              </span>
            ))}{" "}
            and their siblings are absent from all five catalogs, because the
            component has no such sentence to print: nodes, edges and groups are
            the caller&apos;s data and are drawn exactly as written. Two props let
            a page supply its own words where the kit has its own:{" "}
            <C>emptyMessage</C> replaces the built-in empty state entirely, Select
            all included, and <C>inspectorTitle</C> replaces the eyebrow above the
            node&apos;s name. Direction is half answered: the legend, the dock and
            the graph row are flex and grid boxes, so they follow the page, while
            the zoom pill and the floating legend are pinned to a physical right
            corner and stay there. The graph itself is a coordinate system with no
            left or right in it.
          </p>
        </A11yTopic>
      </A11ySection>

      {NETWORK_TABLES.map((props, index) => (
        <PropsTable
          key={NETWORK_TABLE_TITLES[index] ?? index}
          title={NETWORK_TABLE_TITLES[index]}
          props={props}
        />
      ))}

      <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
        The files behind this page: <C>{QUOTE_FILES.component}</C> for the
        component and every attribute it puts on the document,{" "}
        <C>{QUOTE_FILES.model}</C> for the model that dedupes, places and searches,{" "}
        <C>{QUOTE_FILES.canvas}</C> for the camera and the reduced-motion answer,{" "}
        <C>{QUOTE_FILES.types}</C> for the props a page may set, and{" "}
        <C>{QUOTE_FILES.catalog}</C> for the twenty-one strings the chrome is
        made of.
      </p>
    </div>
  );
}
