import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
  type PropDoc,
} from "../../shared/A11ySections";
import { InspectorPlayground } from "./InspectorPlayground";
import ResponsiveInspectorTabs from "./examples/ResponsiveInspectorTabs";
import responsiveInspectorTabsCode from "./examples/ResponsiveInspectorTabs.tsx?raw";
import OrderDetails from "./examples/OrderDetails";
import orderDetailsCode from "./examples/OrderDetails.tsx?raw";
import DockChrome from "./examples/DockChrome";
import dockChromeCode from "./examples/DockChrome.tsx?raw";
import ResizableStacking from "./examples/ResizableStacking";
import resizableStackingCode from "./examples/ResizableStacking.tsx?raw";

/**
 * Inspector's API table. Every row is a prop the component reads or forwards,
 * with the line it is read on. The interface has three families: the split
 * (`open` and the sizing modes), the body Panel (`body*`, forwarded to Panel
 * at `:191-203`) and the dock (`inspector*`, forwarded 1:1 to the internal
 * `InspectorDock` at `:221-241` — which is the same shell NetworkGraph,
 * DiagramFlow, AgentMap and KnowledgeExplorer render through).
 */

export const INSPECTOR_PROPS: PropDoc[] = [
  {
    name: "open",
    type: "boolean",
    default: "— required",
    description: (
      <>
        The host owns selection; the component never opens or closes itself.
        Closed, the dock stays mounted collapsed behind <C>inert</C> +{" "}
        <C>aria-hidden</C> (<C>:213-215</C>) so the reveal animates both ways.
      </>
    ),
  },
  {
    name: "onClose",
    type: "() => void",
    default: "— absent",
    description: (
      <>
        Given, the header&rsquo;s built-in close button renders (it renders on
        the callback, like the center button on <C>onInspectorCenter</C> —{" "}
        <C>InspectorDock.tsx:103,142-153</C>).
      </>
    ),
  },
  {
    name: "stackBelow",
    type: "number",
    default: "480",
    description: (
      <>
        Root width in px below which the dock stacks under the body. Measured
        with a <C>ResizeObserver</C> on the root (<C>:163-173</C>) — the same
        technique as NetworkGraph&rsquo;s <C>inspectorStackBelow</C>.
      </>
    ),
  },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description: (
      <>
        Fills a parent of defined height; body and dock stretch together (
        <C>--full-height</C> rules, <C>inspector.css</C>). Without it, height
        comes from the body content.
      </>
    ),
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "true",
    description: (
      <>
        <C>false</C> fits the content (<C>width: fit-content; max-width:
        100%</C>), matching the hosts&rsquo; intrinsic mode.
      </>
    ),
  },
  {
    name: "children",
    type: "ReactNode",
    default: "— absent",
    description: (
      <>
        The host&rsquo;s content, wrapped in a <C>Panel</C> with{" "}
        <C>role="group"</C> and no clickable/scroll behaviour of its own (
        <C>:190-205</C>). Any scrolling inside is the content&rsquo;s business
        — bring a <C>ScrollArea</C>.
      </>
    ),
  },
  {
    name: "bodyAriaLabel",
    type: "string",
    default: "— absent",
    description: "Accessible name for the body group.",
  },
  {
    name: "bodyVariant",
    type: "PanelVariant",
    default: '"none"',
    description: (
      <>
        The body Panel&rsquo;s surface variant (<C>:192</C>). Every other{" "}
        <C>Panel</C> surface prop follows as <C>bodyTone</C>,{" "}
        <C>bodyCorner</C>, <C>bodyGlassOpacity</C>, <C>bodyVibrancy</C>,{" "}
        <C>bodySpecularMode</C>, <C>bodyRaisedSurface</C>.
      </>
    ),
  },
  {
    name: "bodyPadding",
    type: "SurfacePadding",
    default: '"sm"',
    description: "Inset of the body Panel.",
  },
  {
    name: "bodyClassName / bodyStyle",
    type: "string / CSSProperties",
    default: "— absent",
    description: "Extras merged onto the body Panel.",
  },
  {
    name: "inspectorContent",
    type: "ReactNode",
    default: "— absent",
    description: (
      <>
        The dock&rsquo;s scrollable body — padded with the same inset as the
        chrome, inside one <C>ScrollArea</C> (<C>InspectorDock.tsx:157-166</C>).
      </>
    ),
  },
  {
    name: "inspectorTitle",
    type: "ReactNode",
    default: "— absent",
    description: (
      <>
        Eyebrow label pinned top-left of the header (the kit&rsquo;s one
        neutral-500/11px/uppercase style). The header row only renders when
        something is given (<C>InspectorDock.tsx:103,125-156</C>).
      </>
    ),
  },
  {
    name: "inspectorHeaderData",
    type: "Record<string, string>",
    default: "— absent",
    description: "Host data anchors for the header element, for tests and QA scripts.",
  },
  {
    name: "inspectorHeaderExtra",
    type: "ReactNode",
    default: "— absent",
    description: "Extra actions rendered before the center/close cluster.",
  },
  {
    name: "onInspectorCenter",
    type: "() => void",
    default: "— absent",
    description: (
      <>
        Given, the built-in center <C>IconButton</C> (icon <C>Target</C>)
        renders. It has no built-in behaviour — the host centres its own
        selection; the dock only calls back.
      </>
    ),
  },
  {
    name: "inspectorCenterLabel / inspectorCloseLabel",
    type: "string",
    default: "kit.inspector.*",
    description:
      "Accessible names (and tooltips) of the built-in header buttons; they fall back to the built-in catalog.",
  },
  {
    name: "inspectorButtonVariant / inspectorButtonTone / inspectorButtonWeight",
    type: 'ButtonVariant / ButtonColor / ButtonWeight',
    default: '"ghost" / "neutral" / — absent',
    description: "Appearance of the built-in header buttons.",
  },
  {
    name: "inspectorActions",
    type: "ReactNode",
    default: "— absent",
    description: (
      <>
        Pinned footer, below the scroll — it never scrolls away, and renders
        only when given (<C>InspectorDock.tsx:167-171</C>).
      </>
    ),
  },
  {
    name: "inspectorPadding",
    type: "SurfacePadding",
    default: '"sm"',
    description: (
      <>
        Inset of the pinned header, the footer and the scroll body&rsquo;s
        content — one inset, one shared edge at every breakpoint (the{" "}
        <C>--cj-inspector-dock-inset</C> pair, <C>InspectorDock.tsx:119-123</C>).
      </>
    ),
  },
  {
    name: "inspectorBodyAriaLabel",
    type: "string",
    default: "— absent",
    description: "Accessible name for the dock's scrollable region.",
  },
  {
    name: "inspectorVariant / inspectorTone / inspectorCorner / inspectorGlassOpacity / inspectorVibrancy / inspectorSpecularMode / inspectorRaisedSurface",
    type: "Panel equivalents",
    default: "— absent",
    description: (
      <>
        Forwarded to the dock&rsquo;s <C>Panel</C> (<C>:224-230</C>). The
        resize handle&rsquo;s tone follows <C>inspectorTone ?? bodyTone ??
        "none"</C> (<C>:176</C>).
      </>
    ),
  },
  {
    name: "inspectorWidth",
    type: "number",
    default: "280",
    description: "Dock width in px; the host may drive and persist it.",
  },
  {
    name: "inspectorResizable",
    type: "boolean",
    default: "false",
    description: (
      <>
        The edge handle, rendered only open, unstacked and enabled (
        <C>:217-219</C>) — the same default every built-in host pins.
      </>
    ),
  },
  {
    name: "inspectorMinWidth / inspectorMaxWidth",
    type: "number",
    default: "180 / 900",
    description:
      "Drag/keyboard clamp, further tightened to the root's own width (16 px reserved).",
  },
  {
    name: "onInspectorWidthChange",
    type: "(width: number) => void",
    default: "— absent",
    description: "Reports every pointer or keyboard width change.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: "Disables both panes and hides the resize handle.",
  },
  {
    name: "className / style",
    type: "string / CSSProperties",
    default: "— absent",
    description: (
      <>
        Land on the grid root, which also carries <C>--cj-inspector-width</C>{" "}
        (<C>:188</C>) and the <C>--open</C>/<C>--stacked</C>/
        <C>--full-height</C>/<C>--full-width</C> state classes.
      </>
    ),
  },
];

export default function InspectorPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Inspector"
        description="The detail-pane split the kit's own components use: your content on the left, a docked inspector on the right — the pinned eyebrow header, the inset-padded scroll body, the pinned footer, the 16 px gap, the reveal animation and the resizable handle. You bring both contents and the selection state; the chrome, the layout and the resize logic live here once."
      />

      <InspectorPlayground />

      <ExampleCard title="Responsive inspector tabs" description="Resize the inspector, change badges and labels, select an overflow view, or collapse and reopen the panel." code={responsiveInspectorTabsCode}>
        <ResponsiveInspectorTabs />
      </ExampleCard>

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>

        <ExampleCard
          title="A list that triggers its inspector"
          description="Rows own their clicks; the host keeps the selection. open is your state — the component never opens or closes itself."
          code={orderDetailsCode}
        >
          <OrderDetails />
        </ExampleCard>

        <ExampleCard
          title="Dock chrome"
          description="Header extras before the center/close cluster, one md inset shared by header, body and footer, and the footer pinned below the scroll."
          code={dockChromeCode}
        >
          <DockChrome />
        </ExampleCard>

        <ExampleCard
          title="Resizable, full height, stacking"
          description="A dock clamped between 220 and 420 px that reports every change; below 520 px of root width it stacks under the body and the handle steps aside."
          code={resizableStackingCode}
        >
          <ResizableStacking />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The split is announced as two named regions, and a closed dock is
            not merely invisible. The body is a <C>role="group"</C> region named by{" "}
            <C>bodyAriaLabel</C> (<C>Inspector.tsx:203</C>). The dock&rsquo;s
            scroll region takes <C>inspectorBodyAriaLabel</C>. While{" "}
            <C>open</C> is <C>false</C>, the whole aside wears{" "}
            <C>aria-hidden</C> and <C>inert</C> (<C>:213-215</C>) — focusable
            descendants stop being focusable, so a closed dock cannot be walked
            into. The resize handle is a <C>role="separator"</C> with{" "}
            <C>aria-orientation="vertical"</C> and{" "}
            <C>aria-valuenow/min/max</C> (<C>InspectorResize.tsx:87</C>), and
            the built-in header buttons carry their accessible names (
            <C>tooltip</C>+<C>aria-label</C>).
          </p>
          <A11yCode
            filename="naming the regions"
            code={`<Inspector
  open={selected !== null}
  onClose={() => setSelected(null)}
  bodyAriaLabel="Orders"
  inspectorTitle={selected && \`Order \${selected.id}\`}
  inspectorBodyAriaLabel="Order details"
  inspectorContent={<OrderDetails order={selected} />}
>
  <OrderTable onSelect={setSelected} />
</Inspector>`}
          />
        </A11yTopic>

        <A11yTopic title="Keyboard Support">
          <KeyboardSupportTable
            bindings={[
              { keys: ["Tab"], action: "Focuses the resize handle — only rendered open, unstacked and with inspectorResizable given." },
              { keys: ["←"], action: "Widens the dock 20 px (the handle sits on the dock's left edge)." },
              { keys: ["→"], action: "Narrows the dock 20 px." },
              { keys: ["Home"], action: "Jumps to inspectorMinWidth." },
              { keys: ["End"], action: "Jumps to inspectorMaxWidth (or the root-width clamp, whichever bites first)." },
              { keys: ["Enter", "Space"], action: "Nothing of its own — everything actionable is an ordinary button in your content, header or footer." },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Who owns the strings the component speaks. Everything you put in{" "}
            <C>inspectorTitle</C>,{" "}
            <C>inspectorContent</C>, <C>inspectorActions</C> or{" "}
            <C>inspectorHeaderExtra</C> is yours. The only built-in strings are
            three fallbacks: the center and close accessible names fall back to
            the <C>kit.inspector.center</C>/<C>kit.inspector.close</C> catalog
            entries, and the resize handle to <C>kit.sidepanel.resize</C> —
            each overridable per instance via <C>inspectorCenterLabel</C>,{" "}
            <C>inspectorCloseLabel</C>. All are translated in the built-in
            catalog (en/de/es/fr/pt); the layout mirrors under RTL like any
            flex/grid split, with the resize handle sitting on the dock&rsquo;s
            leading edge.
          </p>
        </A11yTopic>
      </A11ySection>

      <PropsTable props={INSPECTOR_PROPS} title="InspectorProps" />
    </div>
  );
}
