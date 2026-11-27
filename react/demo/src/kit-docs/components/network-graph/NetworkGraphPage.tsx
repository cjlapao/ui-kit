import {
  A11ySection,
  A11yTopic,
  C,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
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
import dataCode from "./data.ts?raw";

export default function NetworkGraphPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Network Graph"
        description="Explore connected systems: a fast Canvas network with zoom, pan, community filters and path highlighting. Panel provides the surface, from a crisp outline to liquid glass; nodes and connectors use the same Tailwind tones as the rest of the kit. React only."
      />
      <NetworkGraphPlayground />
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
          description="Opt in with inspector to slide in a details panel when a node is selected — the same animated side-column pattern as AgentMap: the inspector rides a grid-column transition beside the graph card and grows with the same 0fr→1fr reveal. The details scroll above a pinned footer, and the clickable neighbour list gets its own scroll area when a node has many connections. renderInspectorBody and renderInspectorActions replace the body and the Center/Close buttons, which are styled by inspectorButtonVariant and inspectorButtonTone."
          code={inspectorCode}
          filename="Inspector.tsx"
        >
          <Inspector />
        </ExampleCard>
        <ExampleCard
          title="2,000 nodes"
          description="One HiDPI Canvas, on-demand frames, batched connectors, and spatial node picking. Idle graphs do not run animation loops. Labels are suppressed above 250 visible nodes except for the active node."
          code={largeCode}
          filename="LargeNetwork.tsx"
        >
          <LargeNetwork />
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
      <PropsTable
        props={[
          {
            name: "legendPanel / legendVariant / legendTone",
            type: 'boolean / "auto" | SurfaceVariant / "auto" | TrueColor',
            default: 'false / "auto" / "auto"',
            description:
              "Optionally wrap the legend in a Panel. Auto inherits the graph variant and tone; explicit values style the legend independently. Community colors remain tied to their data. Glass settings and corners follow the graph.",
          },
          {
            name: "legendPosition",
            type: '"auto" | "right" | "bottom"',
            default: '"auto"',
            description:
              "Auto places the legend right when the component has at least 600px available width, then moves it below on narrower containers. Right and bottom force that placement. When docked right, the zoom controls pin to the layout's bottom-right corner past the legend; the legend column stops above that reserved zone and scrolls in a ScrollArea when its content would reach it.",
          },
          {
            name: "inspector",
            type: "boolean",
            default: "false",
            description:
              "Reveal an animated details column when a node is selected, mirroring the AgentMap inspector: it lives outside the graph card and rides the same grid-column + 0fr→1fr animation. Details scroll above a pinned footer and the neighbour list gets its own scroll area when long. It docks beside the graph while the graph keeps its floor width, stacks underneath below that (see inspectorMinMainWidth / inspectorStackBelow), and closes on Escape, Close, or clicking empty canvas.",
          },
          {
            name: "inspectorVariant / inspectorTone",
            type: '"auto" | SurfaceVariant / "auto" | SurfaceTone',
            default: '"auto" / "auto"',
            description:
              "Inspector Panel surface; auto inherits the graph variant and tone. Glass settings and corners follow the graph, like the legend Panel.",
          },
          {
            name: "inspectorWidth / inspectorTitle",
            type: "number / ReactNode",
            default: "280 / kit \"Inspector\"",
            description:
              "Column width in pixels (clamped 180–480) when the inspector sits beside the graph, and the eyebrow label above the node name.",
          },
          {
            name: "inspectorMinMainWidth / inspectorStackBelow",
            type: "number / number",
            default: "320 / main-floor",
            description:
              "Where the inspector moves to the bottom, measured on the component itself (the width the graph gets when stacked) rather than the window. It docks while the component is at least inspectorMinMainWidth wide and stacks below that — the inspector's own width and the gap never move the breakpoint. inspectorStackBelow overrides the comparison outright: 0 always docks, a large value always stacks.",
          },
          {
            name: "inspectorButtonVariant / inspectorButtonTone / inspectorButtonWeight",
            type: "ButtonVariant / TrueColor / ButtonWeight",
            default: '"solid" / "slate" / —',
            description:
              "Style the built-in \"Center on node\" and \"Close\" footer buttons. Ignored when renderInspectorActions supplies custom actions.",
          },
          {
            name: "renderInspectorBody / renderInspectorActions",
            type: "(node, info) => ReactNode / (node, info, helpers) => ReactNode",
            description:
              "Replace the standard details body (community chip, id, connections, clickable neighbours) or the footer buttons. info adds label, community, connectionCount and neighbors; helpers expose centerOnNode() and close().",
          },
          {
            name: "nodes / edges",
            type: "readonly NetworkGraphNode[] / readonly NetworkGraphEdge[]",
            description:
              "Nodes: id, label, community, tone, x/y, radius. Edges: id, source, target, tone. IDs must be unique; first duplicate wins and edges with missing endpoints are ignored. Inputs are never mutated.",
          },
          {
            name: "communities",
            type: "readonly NetworkGraphCommunity[]",
            description:
              "id, label and optional TrueColor tone. Unknown node communities are inferred. Node tone overrides community tone, which overrides the component tone.",
          },
          {
            name: "variant / tone / corner",
            type: "SurfaceVariant / TrueColor / SurfaceCorner",
            default: '"elevated" / "blue" / "rounded-md"',
            description:
              "Shared Panel surface tokens, including glass, liquid-glass, outlined, tonal, subtle, simple and default. `raisedSurface` forces the graph card’s first nested-panels depth step — the tinted-card-on-matching-background fix.",
          },
          {
            name: "glassOpacity / vibrancy / specularMode",
            type: "GlassOpacity / GlassVibrancy / PanelSpecularMode",
            description:
              "Passed directly to Panel; the graph canvas remains transparent.",
          },
          {
            name: "selectedNodeId / defaultSelectedNodeId / onNodeSelect",
            type: "string | null / string | null / (node | null) => void",
            description:
              "Controlled or internal selection. Selected nodes and their neighbours stand out. Filtering hides a selection without discarding it.",
          },
          {
            name: "visibleCommunityIds / onVisibleCommunitiesChange",
            type: "readonly string[] / (ids: string[]) => void",
            description:
              "Omit visibleCommunityIds for internal filtering. An empty array hides all grouped nodes.",
          },
          {
            name: "highlightedEdgeIds",
            type: "readonly string[]",
            description:
              "Explicit path highlight. Unrelated connectors and nodes dim; matching visible edges and endpoints stand out.",
          },
          {
            name: "height / showCommunities / showLabels / showControls",
            type: "number / boolean / boolean / boolean",
            default: "480 / true / false / true",
            description:
              "Viewport height in pixels (minimum 160). Labels appear for small graphs at useful zoom levels. Controls include zoom, fit, reset and node search.",
          },
          {
            name: "grid / gridTone",
            type: 'boolean | GridBackground settings / "auto" | TrueColor',
            default: 'true ("dots") / "auto"',
            description:
              "The decorative lattice behind the canvas, like AgentMap's. A dot pattern on the 32px lattice, faded at the edges; gridTone defaults to \"auto\" and follows the graph tone, an untinted graph keeps the kit blue. Set false to hide it, or pass an object to configure pattern, size, dotSize, lineColor, shimmer, opacity and fade; grid.lineColor overrides gridTone. It is aria-hidden and never intercepts canvas input.",
          },
          {
            name: "hoverHighlight",
            type: "boolean",
            default: "true",
            description:
              "Previews the node under the pointer with a thin tone ring, its label and full opacity — even while a selection dims the rest. Purely visual: it never selects, fires no callbacks and does not touch the inspector. Off during disabled/loading; set false for a static canvas.",
          },
          {
            name: "fullHeight / fullWidth",
            type: "boolean",
            default: "false / true",
            description:
              "Fill the parent height (which must be defined — the height prop is then ignored) or available width; false fits the content width. Same contract as AgentMap's. The inspector column and neighbour scroll area absorb the height with it.",
          },
          {
            name: "autoRevealSelected / autoCenterSelected / autoFitOnInspector",
            type: "boolean / boolean / boolean",
            default: "true / true / false",
            description:
              "Once the dock animation settles, ease the canvas to bring a just-selected node into view (autoRevealSelected): centered by default (autoCenterSelected) or by the shortest pan when autoCenterSelected is false. autoFitOnInspector first animates a fit of the whole graph into the shrunken canvas box when the inspector opens, then chains the reveal — it changes the zoom level, so it is opt-in. All honor prefers-reduced-motion (instant jump) and are cancelled by any drag or zoom.",
          },
          {
            name: "onViewportChange",
            type: "(viewport: NetworkGraphViewport) => void",
            description:
              "Receives { x, y, zoom } after navigation or fitting. Zoom is bounded to 0.05–8.",
          },
          {
            name: "loading / disabled / emptyMessage / ariaLabel",
            type: "boolean / boolean / ReactNode / string",
            description:
              "Panel loading and disabled treatments; localized empty state and accessible graph name. No graph interaction while loading or disabled.",
          },
        ]}
      />
      <A11ySection>
        <A11yTopic title="Keyboard and screen readers">
          <p>
            The focusable graph uses arrow keys to browse visible nodes,{" "}
            <C>Enter</C> or <C>Space</C> to select, <C>Escape</C> to clear,{" "}
            <C>Home</C> to fit, and <C>+</C>/<C>−</C> to zoom. A live status
            names the active node and connection count. The searchable combobox
            offers up to 50 matches; refine the query for larger graphs.
            Community filters use native checkboxes.
          </p>
        </A11yTopic>
        <A11yTopic title="Pointer and motion">
          <p>
            Drag to pan, hold Ctrl and scroll to zoom around the pointer, and
            click to select. Touch supports dragging and tapping; use the
            buttons to zoom. No animated physics or transitions are required;
            the optional inspector uses a short slide that honours{" "}
            <C>prefers-reduced-motion</C>. Canvas rendering does not expose
            each connector as a DOM element.
          </p>
        </A11yTopic>
        <A11yTopic title="Internationalization and layout">
          <p>
            Controls, instructions and status messages use{" "}
            <C>kit.networkGraph.*</C> in all five built-in catalogs. Supply
            localized node and community labels. Automatic layout creates stable
            clusters, not a force simulation; provide <C>x</C>/<C>y</C> from
            your own layout engine when graph topology needs a specialized
            arrangement.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
