import { useState } from 'react';
import { COMPONENT_FORMATS, type ComponentFormat, DIAGRAM_FLOW_FILLS, DIAGRAM_FLOW_SHAPES, DiagramFlow, type DiagramFlowFill, type DiagramFlowGraph, type DiagramFlowPanelProps, type DiagramFlowProps, type DiagramFlowGridProps, type DiagramFlowFollowMode, type DiagramFlowConnectorStyle, type DiagramFlowDirection, type DiagramFlowShape, type SurfaceTone, type SurfaceVariant, type SurfaceCorner, type GlassOpacity, type GlassVibrancy } from '@cjlapao/ui-kit';
import { PageHeader } from '../../shared/PageHeader';
import { PlaygroundPanel, SelectControl, ToggleRow } from '../../shared/PlaygroundPanel';
import { SurfaceToneControl } from '../../shared/SurfaceToneControl';
import { ControlAccordion } from '../../shared/ControlAccordion';
import { surfaceVariantOptions, panelCornerOptions } from '../../shared/options';
import { PropsTable, A11ySection, A11yTopic, KeyboardSupportTable, C } from '../../shared/A11ySections';
import { ExampleCard } from '../../shared/ExampleCard';
import { CodeBlock } from '../../shared/CodeBlock';
import TouchPlacement from './examples/TouchPlacement';
import touchPlacementCode from './examples/TouchPlacement.tsx?raw';
import Basics from './examples/Basics';
import basicsCode from './examples/Basics.tsx?raw';
import AutoLayout from './examples/AutoLayout';
import autoLayoutCode from './examples/AutoLayout.tsx?raw';
import CustomBody from './examples/CustomBody';
import customBodyCode from './examples/CustomBody.tsx?raw';
import Shapes from './examples/Shapes';
import shapesCode from './examples/Shapes.tsx?raw';
import Ports from './examples/Ports';
import portsCode from './examples/Ports.tsx?raw';
import Lines from './examples/Lines';
import linesCode from './examples/Lines.tsx?raw';
import NestedGroups from './examples/NestedGroups';
import nestedGroupsCode from './examples/NestedGroups.tsx?raw';
import States from './examples/States';
import statesCode from './examples/States.tsx?raw';
import Viewport from './examples/Viewport';
import viewportCode from './examples/Viewport.tsx?raw';

const initial: DiagramFlowGraph = {
  nodes: [
    { id: 'a', title: 'A · Start', subtitle: 'Ready to build', position: { x: 0, y: 0 }, status: 'succeeded', tone: 'emerald', progress: 1, imgIcon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiMxMGI5ODEiLz48cGF0aCBkPSJNNyAxMi41bDMuMiAzLjJMMTcgOSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIyLjQiIGZpbGw9Im5vbmUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIvPjwvc3ZnPg==' },
    { id: 'b', title: 'B · Route', emoji: '🧭', position: { x: 260, y: 0 }, status: 'running', dotStepper: { currentIndex: 2, tone: 'blue', steps: [
      { id: 'prepare', title: 'Prepare' }, { id: 'build', title: 'Build' }, { id: 'verify', title: 'Verify' }, { id: 'publish', title: 'Publish' },
    ] } },
    { id: 'e', title: 'E · Optional', subtitle: 'Parallel checks', position: { x: 520, y: 160 }, status: 'running', tone: 'amber', itemProgress: 'bar', maxItems: 2, items: [
      { id: 'lint', title: 'Lint', status: 'succeeded', progress: 1 },
      { id: 'test', title: 'Tests', status: 'running', progress: .65 },
      { id: 'audit', title: 'Audit', status: 'pending' },
    ] },
    { id: 'c', title: 'C · Join', position: { x: 800, y: 0 }, join: 'all', joinReady: false },
    { id: 'c1', title: 'C1 · Prepare', parentId: 'c', position: { x: 800, y: 160 } },
    { id: 'c2', title: 'C2 · Verify', parentId: 'c', position: { x: 800, y: 300 }, tone: 'violet', status: 'running', progress: .6, progressType: 'spinner' },
    { id: 'c3', title: 'C3 · Finish', parentId: 'c', position: { x: 800, y: 440 } },
    { id: 'd', title: 'D · Publish', position: { x: 1100, y: 0 } },
  ],
  connections: [
    { id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success', animated: true },
    { id: 'bc', sourceId: 'b', targetId: 'c', outcome: 'success', conditionLabel: 'direct' },
    { id: 'be', sourceId: 'b', targetId: 'e', outcome: 'success', conditionLabel: 'optional', animated: true },
    { id: 'ec', sourceId: 'e', targetId: 'c', outcome: 'success' },
    { id: 'cc1', sourceId: 'c', targetId: 'c1', outcome: 'success' },
    { id: 'c1c2', sourceId: 'c1', targetId: 'c2', outcome: 'success' },
    { id: 'c2c3', sourceId: 'c2', targetId: 'c3', outcome: 'success' },
    { id: 'retry', sourceId: 'c2', targetId: 'c1', outcome: 'loop', label: 'Retry verification up to two times before escalating to the workflow owner' },
    { id: 'c3d', sourceId: 'c3', targetId: 'd', outcome: 'success' },
  ],
  groups: [{ id: 'verification', title: 'Verification loop', nodeIds: ['c1', 'c2', 'c3'], tone: 'violet' }],
};
export default function DiagramFlowPage() {
  const [format, setFormat] = useState<ComponentFormat>('desktop');
  const [minimap, setMinimap] = useState(false);
  const [graph, setGraph] = useState(initial);
  const [lastAction, setLastAction] = useState('');
  const [readOnly, setReadOnly] = useState(true);
  const [autoCreate, setAutoCreate] = useState(true);
  const [activeId, setActiveId] = useState('b');
  const [follow, setFollow] = useState<DiagramFlowFollowMode>('off');
  const [fitOnLoad, setFitOnLoad] = useState(false);
  const [inspector, setInspector] = useState(true);
  const [inspectorTitle, setInspectorTitle] = useState('');
  const [inspectorWidth, setInspectorWidth] = useState(280);
  const [inspectorResizable, setInspectorResizable] = useState(false);
  const [autoCenterSelected, setAutoCenterSelected] = useState(false);
  const [autoFitOnInspector, setAutoFitOnInspector] = useState(false);
  const [fullHeight, setFullHeight] = useState(false);
  const [animated, setAnimated] = useState(true);
  const [connectorStyle, setConnectorStyle] = useState<DiagramFlowConnectorStyle>('bulb');
  const [connectorDirection, setConnectorDirection] = useState<DiagramFlowDirection>('right');
  const [variant, setVariant] = useState<SurfaceVariant>('outlined');
  const [tone, setTone] = useState<SurfaceTone>('none');
  const [corner, setCorner] = useState<SurfaceCorner>('rounded-md');
  const [opacity, setOpacity] = useState<GlassOpacity>('frosted');
  const [vibrancy, setVibrancy] = useState<GlassVibrancy>('medium');
  const [raisedSurface, setRaisedSurface] = useState(false);
  const [padding, setPadding] = useState<DiagramFlowProps['padding']>('none');
  const [disabled, setDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [gridSize, setGridSize] = useState(20);
  const [grid, setGrid] = useState<DiagramFlowGridProps>({ pattern: 'dots', dotSize: .7, opacity: .7, fade: 'none', fadeStart: 15 });
  const [panel, setPanel] = useState<DiagramFlowPanelProps>({ variant: 'outlined', tone: 'none', padding: 'sm' });
  return <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader name="Diagram Flow" description="Edit workflow diagrams with branches, joins, nested steps, failure loops and application-owned conditions. Real Panel surfaces surround a scrollable canvas." />
    <PlaygroundPanel previewClassName="min-w-0" controls={<ControlAccordion groups={[
      { id: 'view', title: 'View', defaultOpen: true, controls: <>
        <SelectControl label="Format" value={format} options={COMPONENT_FORMATS.map(value => ({ label: value, value }))} onChange={value => setFormat(value as ComponentFormat)} />
        <ToggleRow label="Read only" checked={readOnly} onChange={setReadOnly} />
        <ToggleRow label="Auto-create nodes" checked={autoCreate} onChange={setAutoCreate} />
        <ToggleRow label="Minimap" checked={minimap} onChange={setMinimap} />
      </> },
      { id: 'surface', title: 'Diagram surface', controls: <>
        <SelectControl label="Variant" value={variant} options={surfaceVariantOptions} onChange={value => setVariant(value as SurfaceVariant)} />
        <SurfaceToneControl value={tone} onChange={setTone} />
        <SelectControl label="Corner" value={corner} options={panelCornerOptions} onChange={value => setCorner(value as SurfaceCorner)} />
        <SelectControl label="Glass opacity" value={String(opacity)} options={['clear', 'frosted', 'light'].map(value => ({ label: value, value }))} onChange={value => setOpacity(value as GlassOpacity)} />
        <SelectControl label="Vibrancy" value={String(vibrancy)} options={['low', 'medium', 'high'].map(value => ({ label: value, value }))} onChange={value => setVibrancy(value as GlassVibrancy)} />
        <SelectControl label="Padding" value={padding ?? 'none'} options={['none', 'xs', 'sm', 'md', 'lg', 'xl'].map(value => ({ label: value, value }))} onChange={value => setPadding(value as DiagramFlowProps['padding'])} />
        <ToggleRow label="Raised surface" checked={raisedSurface} onChange={setRaisedSurface} />
        <ToggleRow label="Disabled" checked={disabled} onChange={setDisabled} />
        <ToggleRow label="Loading" checked={loading} onChange={setLoading} />
      </> },
      { id: 'grid', title: 'Grid background', controls: <>
        <ToggleRow label="Show grid" checked={showGrid} onChange={setShowGrid} />
        <SelectControl label="Snap spacing" value={String(gridSize)} options={[10, 20, 30, 40].map(value => ({ label: `${value}px`, value: String(value) }))} onChange={value => setGridSize(Number(value))} />
        <SelectControl label="Pattern" value={grid.pattern ?? 'dots'} options={['dots', 'grid'].map(value => ({ label: value, value }))} onChange={value => setGrid(current => ({ ...current, pattern: value as DiagramFlowGridProps['pattern'] }))} />
        <SelectControl label="Color" value={grid.lineColor ?? 'tone'} options={[['Follow tone (auto)', 'tone'], ['Neutral', '#a3a3a3'], ['Blue', '#3b82f6'], ['Emerald', '#10b981'], ['Violet', '#8b5cf6']].map(([label, value]) => ({ label, value }))} onChange={value => setGrid(current => ({ ...current, lineColor: value === 'tone' ? undefined : value }))} />
        <SelectControl label="Dot radius" value={String(grid.dotSize ?? .7)} options={[.5, .7, 1, 1.5, 2].map(value => ({ label: String(value), value: String(value) }))} onChange={value => setGrid(current => ({ ...current, dotSize: Number(value) }))} />
        <SelectControl label="Opacity" value={String(grid.opacity ?? .7)} options={[.2, .4, .7, 1].map(value => ({ label: String(value), value: String(value) }))} onChange={value => setGrid(current => ({ ...current, opacity: Number(value) }))} />
        <SelectControl label="Fade" value={grid.fade ?? 'none'} options={['none', 'radial', 'vertical'].map(value => ({ label: value, value }))} onChange={value => setGrid(current => ({ ...current, fade: value as DiagramFlowGridProps['fade'] }))} />
        <SelectControl label="Fade start" value={String(grid.fadeStart ?? 15)} options={[0, 15, 30, 50, 75].map(value => ({ label: `${value}%`, value: String(value) }))} onChange={value => setGrid(current => ({ ...current, fadeStart: Number(value) }))} />
        {(grid.pattern ?? 'dots') === 'dots' && <ToggleRow label="Grid shimmer" checked={grid.shimmer ?? false} onChange={shimmer => setGrid(current => ({ ...current, shimmer }))} />}
      </> },
      { id: 'nodes', title: 'Nodes and editing', controls: <>
        <SelectControl label="Node variant" value={panel.variant ?? 'outlined'} options={surfaceVariantOptions} onChange={value => setPanel(current => ({ ...current, variant: value as DiagramFlowPanelProps['variant'] }))} />
        <SurfaceToneControl label="Node tone" value={panel.tone ?? 'none'} onChange={value => { setPanel(current => ({ ...current, tone: value })); setGraph(current => ({ ...current, nodes: current.nodes.map(node => { const next = { ...node }; delete next.tone; if (next.panelProps?.tone !== undefined) { next.panelProps = { ...next.panelProps }; delete next.panelProps.tone; } return next; }) })); }} />
        <SelectControl label="Node padding" value={panel.padding ?? 'sm'} options={['none', 'xs', 'sm', 'md', 'lg', 'xl'].map(value => ({ label: value, value }))} onChange={value => setPanel(current => ({ ...current, padding: value as DiagramFlowPanelProps['padding'] }))} />
        <SelectControl label="Connector style" value={connectorStyle} options={[{ label: 'Bulb', value: 'bulb' }, { label: 'Arrow', value: 'arrow' }, { label: 'Arrow and bulb', value: 'arrowbulb' }]} onChange={value => setConnectorStyle(value as DiagramFlowConnectorStyle)} />
        <SelectControl label="Connector direction" value={connectorDirection} options={[{ label: 'Source to target', value: 'right' }, { label: 'Target to source', value: 'left' }, { label: 'Both', value: 'both' }]} onChange={value => setConnectorDirection(value as DiagramFlowDirection)} />
        <ToggleRow label="Inspector" checked={inspector} onChange={setInspector} />
        <label className="grid gap-1 text-xs text-neutral-500">Inspector title<input aria-label="Inspector title" value={inspectorTitle} onChange={event => setInspectorTitle(event.target.value)} placeholder="Inspector" className="rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-700" /></label>
        <label className="grid gap-1 text-xs text-neutral-500">Inspector width<input aria-label="Inspector width" type="number" min={180} max={900} step={20} value={inspectorWidth} onChange={event => setInspectorWidth(Number(event.target.value))} className="rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-700" /></label>
        <ToggleRow label="Resize inspector" checked={inspectorResizable} onChange={setInspectorResizable} />
        <ToggleRow label="Center inspector selection" checked={autoCenterSelected} onChange={setAutoCenterSelected} />
        <ToggleRow label="Fit when inspector opens" checked={autoFitOnInspector} onChange={setAutoFitOnInspector} />
        <ToggleRow label="Fill parent height" checked={fullHeight} onChange={setFullHeight} />
        <SelectControl label="Active node" value={activeId} options={[{ label: 'None', value: '' }, ...graph.nodes.map(node => ({ label: node.title, value: node.id }))]} onChange={setActiveId} />
        <SelectControl label="Follow active work" value={follow} options={['off', 'following', 'paused'].map(value => ({ label: value, value }))} onChange={value => setFollow(value as DiagramFlowFollowMode)} />
        <ToggleRow label="Fit on load" checked={fitOnLoad} onChange={setFitOnLoad} />
        <ToggleRow label="Animate connections" checked={animated} onChange={setAnimated} />
      </> },
      { id: 'shapes', title: 'Shapes and fills', controls: <>
        <SelectControl label="Node shape" value={graph.nodes[0]?.shape ?? 'card'} options={DIAGRAM_FLOW_SHAPES.map(value => ({ label: value, value }))} onChange={value => setGraph(current => ({ ...current, nodes: current.nodes.map(node => { const next = { ...node }; if (value === 'card') delete next.shape; else next.shape = value as DiagramFlowShape; return next; }) }))} />
        <SelectControl label="Node fill" value={graph.nodes[0]?.fill ?? 'solid'} options={DIAGRAM_FLOW_FILLS.map(value => ({ label: value, value }))} onChange={value => setGraph(current => ({ ...current, nodes: current.nodes.map(node => { const next = { ...node }; if (value === 'solid') delete next.fill; else next.fill = value as DiagramFlowFill; return next; }) }))} />
        <p className="text-xs text-neutral-500">Shape and fill are per-node data; the playground applies them to every node so you can see any outline at any size. A card with a solid fill renders exactly as before.</p>
      </> },
      { id: 'groups', title: 'Groups', controls: <>
        <p className="text-xs text-neutral-500">Turn off Read only and select the Verification loop title. Drag the title to move the group. On mobile, tap the selected title again to open the inspector.</p>
      </> },
    ]} />} preview={<div className="w-full min-w-0 space-y-3">
      <div style={fullHeight ? { height: 620 } : undefined}><DiagramFlow format={format} minimap={minimap} graph={graph} onChange={setGraph} fullHeight={fullHeight} autoCenterSelected={autoCenterSelected} autoFitOnInspector={autoFitOnInspector} activeNodeIds={activeId ? [activeId] : []} followMode={follow} onFollowModeChange={setFollow} fitOnLoad={fitOnLoad} inspector={inspector} inspectorTitle={inspectorTitle || undefined} inspectorWidth={inspectorWidth} inspectorResizable={inspectorResizable} onInspectorWidthChange={setInspectorWidth} renderConnectionInspectorBody={(connection, helpers) => <label className="block border-t border-neutral-300 pt-3 text-xs dark:border-neutral-700">Condition label<input className="mt-2 w-full rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-700" value={connection.conditionLabel ?? ''} disabled={helpers.readOnly} onChange={event => helpers.updateConnection({ conditionLabel: event.target.value })} /></label>} renderInspectorBody={(node, helpers) => <label className="block border-t border-neutral-300 pt-3 text-xs dark:border-neutral-700">Step title<input className="mt-2 w-full rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-700" value={node.title} disabled={helpers.readOnly} onChange={event => helpers.updateNode({ title: event.target.value })} /><span className="mt-2 block text-neutral-500">{helpers.readOnly ? 'Enable editing to change properties.' : 'Changes are saved to the controlled graph.'}</span></label>} height={620} connectorStyle={connectorStyle} connectorDirection={connectorDirection} gridSize={gridSize} grid={showGrid ? grid : false} nodePanelProps={panel} readOnly={readOnly} autoCreate={autoCreate} animated={animated} variant={variant} tone={tone} corner={corner} glassOpacity={opacity} vibrancy={vibrancy} raisedSurface={raisedSurface} padding={padding} disabled={disabled} loading={loading}
        onNodeClick={node => setLastAction(`Selected ${node.title}`)}
        onNodeReselect={node => setLastAction(`Reselected ${node.title}`)}
        onGroupClick={group => setLastAction(`Selected group ${group.title || group.id}`)}
        onGroupReselect={group => setLastAction(`Reselected group ${group.title || group.id}`)}
        onConnectionClick={edge => setLastAction(`Selected ${edge.outcome} connection`)}
        onConnectionReselect={edge => setLastAction(`Reselected ${edge.outcome} connection`)}
        onConnect={edge => setLastAction(`Connected ${edge.sourceId} to ${edge.targetId}`)}
        onReconnect={(previous, next) => setLastAction(`Changed ${previous.id}: ${next.sourceId} to ${next.targetId}`)}
        onNodeEdit={node => { const title = window.prompt('Step title', node.title); if (title?.trim()) setGraph(current => ({ ...current, nodes: current.nodes.map(n => n.id === node.id ? { ...n, title: title.trim() } : n) })); }}
        onConnectionEdit={edge => { const conditionLabel = window.prompt('Condition label', edge.conditionLabel ?? ''); if (conditionLabel !== null) setGraph(current => ({ ...current, connections: current.connections.map(e => e.id === edge.id ? { ...e, conditionLabel } : e) })); }} /></div>
      <p className="text-xs text-neutral-500">
        {format === 'desktop' ? 'Desktop shows the full toolbar. Hover or tap a step to reveal connectors while editing.'
          : format === 'tablet' ? 'Tablet keeps the full toolbar in a scrollable row and stacks the inspector when space is tight.'
          : 'Mobile puts secondary actions and the optional minimap in More actions. Tap a step to select it. Tap it again at any time to open its inspector below the diagram.'}
        {format === 'mobile' && !readOnly && ' Tap a line or its label to show endpoint handles. Tap it again to inspect the connection.'}
        {format !== 'desktop' && ' Pinch to zoom or slide two fingers to pan.'}
        {' '}{readOnly ? 'Turn off Read only to edit.' : autoCreate
          ? 'Select a step. Drag a handle into clear space, or tap the handle and then tap where you want a new step.'
          : 'Select a step and connect to an existing step. Turn on Auto-create nodes to place a new one in clear space.'}
      </p>
      <p className="text-xs text-neutral-500" aria-live="polite">{lastAction || (format === 'mobile' ? 'Tap a step to select it.' : 'Select a node or connection to inspect it.')}</p>
      <button type="button" className="rounded border px-3 py-1 text-sm" onClick={() => setGraph(initial)}>Reset diagram</button>
    </div>} />
    <section className="flex flex-col gap-5"><h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">Examples</h2>
      <ExampleCard title="Touch placement" description="Tap Start and drag the bottom handle into clear space. Or tap the handle, pan if needed and tap to place. Pinch to zoom between edits. Open More actions to undo." code={touchPlacementCode} filename="TouchPlacement.tsx"><TouchPlacement /></ExampleCard>
      <ExampleCard title="Controlled editing" description="The application owns the graph. Enable editing to add a connected node by dropping a connector in empty space." code={basicsCode} filename="Basics.tsx"><Basics /></ExampleCard>
      <ExampleCard title="Automatic arrangement" description="Omit node positions to arrange generated graphs. Supplied positions stay fixed; use autoLayoutDiagramFlow with mode all to arrange an existing graph horizontally or vertically." code={autoLayoutCode} filename="AutoLayout.tsx"><AutoLayout /></ExampleCard>
      <ExampleCard title="Custom node content" description="Append application content and interactive controls inside a node. Give the node enough height for its custom body." code={customBodyCode} filename="CustomBody.tsx"><CustomBody /></ExampleCard>
      <ExampleCard title="Node shapes and fills" description="Draw workflow and architecture shapes with solid, outline or hatched fills. Connectors attach to the shape's outline." code={shapesCode} filename="Shapes.tsx"><Shapes /></ExampleCard>
      <ExampleCard title="Ports on the border" description="Nodes declare named ports on their sides; connections attach to a port by id. Ports without an offset auto-spread along their side, chips are focusable with an accessible name, and onPortClick reports activations. A connection naming an unknown port still draws to the node and validateDiagramFlow reports it." code={portsCode} filename="Ports.tsx"><Ports /></ExampleCard>
      <ExampleCard title="Connector styles" description="Solid, dashed or dotted lines at three weights; orthogonal, curved or straight routes; independent end caps (none, arrow, open-arrow, bulb, diamond); and a count badge for bundled dependencies. Dashed means inferred, red dotted with diamonds means deprecated — the styles stay distinguishable in greyscale, and the hit area never shrinks below 12px." code={linesCode} filename="Lines.tsx"><Lines /></ExampleCard>
      <ExampleCard title="Nested, collapsible and banded groups" description="Groups nest to any depth — a parent's region contains its children and moving a parent moves its descendants. Collapse a group to one card showing its member count: edges onto its members re-attach to the card and bundle with a count badge. A band group spans the canvas width behind its members with the title at the left edge, and never captures their pointer events. A cyclic or missing parentId is reported by validateDiagramFlow and drawn as a root." code={nestedGroupsCode} filename="NestedGroups.tsx"><NestedGroups /></ExampleCard>
      <ExampleCard title="States, badges and pills" description="Nodes and connections can show state. Provenance badges and UI-kit pills wrap inside the node beneath its content." code={statesCode} filename="States.tsx"><States /></ExampleCard>
      <ExampleCard title="Viewport, minimap and export" description="The application reads the viewport (onViewportChange reports pan and zoom) and drives it through the ref: fitTo frames a set of nodes, focus centres one, setViewport jumps, and both animate unless reduced motion is requested. The minimap shows group regions, node dots (a dimmed node stays faded) and the viewport rectangle; click it to jump. exportImage serialises groups, badges and styled edges to SVG or PNG — never the inspector or editing chrome." code={viewportCode} filename="Viewport.tsx"><Viewport /></ExampleCard>
    </section>
    <PropsTable props={[
      { name: 'format', type: 'ComponentFormat', default: '"desktop"', description: 'Desktop shows the full toolbar and configured inspector and minimap. Tablet keeps all actions in a scrollable row with larger targets and stacks the inspector when the dock would crowd the canvas. Mobile shows Add, Connect, Fit, zoom when it fits, and More actions for everything else including the optional minimap. The inspector always stacks below and ignores dock sizing, resize and stacking thresholds. Mobile opens the inspector on a second press of the selected step, editable connection or group title. Desktop and tablet open it on selection. Tablet and mobile also support pinch zoom and two-finger panning in both editing and read-only modes.' },
      { name: 'graph / onChange', type: 'DiagramFlowInputGraph / (graph, operation) => void', description: 'Nodes may omit positions. The component arranges those nodes and keeps explicit positions fixed. Each edit emits a fully positioned graph and an atomic operation; the application persists the result.' },
      { name: 'autoLayout', type: '{ direction?: "horizontal" | "vertical"; rankGap?: number; nodeGap?: number; groupAware?: boolean }', description: 'Controls placement of nodes without positions. Groups and nested groups get separate lanes by default; a group containing all members of a smaller group is treated as a surrounding region for layout. This does not change parentId or group editing behavior. Set groupAware to false to disable group-aware placement. Existing positions remain fixed, so conflicting fixed regions or partially shared members can still overlap. Direction defaults to horizontal. Gaps default to 100 and 60 pixels; positions snap to gridSize.' },
      { name: 'autoLayoutDiagramFlow', type: '(graph, options?) => DiagramFlowGraph', description: 'Returns a positioned graph without mutating the input. Set mode: "all" to arrange every node, including previously positioned nodes. Set height for custom content so the layout can reserve space.' },
      { name: 'graph.groups', type: 'DiagramFlowGroup[]', description: 'Optional visual regions derived from member node bounds. Drag a group title or use the arrow keys to move members together. Select the title to inspect the group in edit mode. On mobile, press the selected title again to open the inspector. Changes emit atomic operations and support undo. Groups do not affect workflow execution.' },
      { name: 'variant / tone / corner / padding', type: 'PanelProps', default: 'outlined / none / Panel default / none', description: 'The outer canvas is a Panel. Surface options, including glass opacity, vibrancy, raisedSurface and disabled, are forwarded to it. DiagramFlow owns the content, click behavior and scrolling; height and size configure the diagram.' },
      { name: 'loading', type: 'boolean', default: 'false', description: 'Show a diagram-shaped skeleton that fills the viewport; when inspector is enabled, show a matching inspector skeleton. The canvas is not interactive while loading.' },
      { name: 'connectorStyle / connection.connectorStyle', type: '"bulb" | "arrow" | "arrowbulb"', default: 'bulb', description: 'Bulbs at both ends, arrows in the flow direction, or a bulb at the origin and arrow at the destination. For both directions, arrowbulb displays arrows at both ends. Connections can override the default.' },
      { name: 'connectorDirection / connection.direction', type: '"right" | "left" | "both"', default: 'right', description: 'Right flows from source to target, left from target to source, both in both directions. Direction follows the route even for vertical or reversed layouts; it controls arrowheads and animated dots.' },
      { name: 'grid / gridTone', type: 'boolean | DiagramFlowGridProps / "auto" | TrueColor', default: 'true / "auto"', description: 'Show or customize the GridBackground pattern, color, dot radius, shimmer, opacity and fade. gridTone defaults to "auto" — the dots follow the diagram tone, an untinted diagram keeps its neutral gray; grid.lineColor overrides it. Lattice spacing always follows gridSize and scales with the diagram.' },
      { name: 'inspector / inspectorTitle / inspectorWidth / inspectorMinMainWidth / inspectorStackBelow', type: 'boolean / ReactNode / number / number / number', default: 'false / Inspector / 280 / 320 / undefined', description: 'Show an animated inspector for selected nodes and, in edit mode, connections. inspectorTitle sets its header; center and close actions appear at the right. It stacks below inspectorStackBelow, or inspectorMinMainWidth when unset. The default width range is 180–900 pixels.' },
      { name: 'inspectorResizable / inspectorMinWidth / inspectorMaxWidth / onInspectorWidthChange', type: 'boolean / number / number / (width: number) => void', default: 'false / 180 / 900 / —', description: 'Enable the docked inspector resize handle, set its bounds and observe user changes. Available parent width may impose a smaller maximum. The handle supports pointer dragging, arrow keys, Home and End.' },
      { name: 'autoRevealSelected', type: 'boolean', default: 'true', description: 'Reveal a selected node after the inspector settles and when selection changes. When following, selecting another node also reveals it; later active-work changes resume follow.' },
      { name: 'autoCenterSelected / autoFitOnInspector', type: 'boolean / boolean', default: 'false / false', description: 'Center the selected node, or pan only enough to reveal it; optionally fit the diagram when the inspector opens.' },
      { name: 'inspectorVariant / inspectorTone', type: 'Panel variant / surface tone / auto', default: 'auto / auto', description: 'Inspector surface styling; auto inherits the diagram surface.' },
      { name: 'inspectorButtonVariant / inspectorButtonTone / inspectorButtonWeight', type: 'ButtonVariant / TrueColor / ButtonWeight', default: 'solid / slate / Button default', description: 'Style the built-in group and connection footer actions. Header icons use the SidePanel close button style.' },
      { name: 'renderInspectorBody / renderInspectorActions', type: '(node, helpers) => ReactNode', description: 'Replace the inspector body or footer. Helpers expose readOnly, updateNode(patch), close() and centerOnNode(). Updates use onChange and undo history; enable editing to apply them.' },
      { name: 'renderConnectionInspectorBody / renderConnectionInspectorActions', type: '(connection, helpers) => ReactNode', description: 'Customize the connection inspector body and footer. Helpers expose readOnly, updateConnection(patch), deleteConnection() and close(). Changes flow through onChange and support undo.' },
      { name: 'activeNodeIds / node.active / node.status', type: 'readonly string[] / boolean / DiagramFlowStatus', description: 'Mark active work independently of selection. activeNodeIds overrides node.active and status=running; an empty array clears all activity.' },
      { name: 'followMode / defaultFollowMode / onFollowModeChange', type: '"off" | "following" | "paused" / callback', default: 'off', description: 'Follow centers active nodes without selecting them. Manual pan, keyboard navigation, fit and zoom pause following; use the toolbar to resume. Multiple active nodes are centered as a group.' },
      { name: 'fitOnLoad', type: 'boolean', default: 'false', description: 'Fit the diagram once after nodes and viewport dimensions are available. When following is enabled, the fitted view centers on active work.' },
      { name: 'onViewportChange', type: '(viewport: { x: number; y: number; zoom: number }) => void', description: 'Called whenever the canvas is panned or the zoom changes, with the viewport in world pixels. Without it (and without minimap) no scroll listener attaches at all.' },
      { name: 'minimap', type: 'boolean', default: 'false', description: 'A corner overview: group regions wash behind node dots, dimmed nodes stay faded, and the viewport rectangle shows where the picture is. Clicking it centres the canvas there.' },
      { name: 'renderNodeBody', type: '(node: DiagramFlowNode) => ReactNode', description: 'Append custom content to a node. Return undefined to use node.body; return null to suppress it. Interactive descendants receive their own events. Reserve space with node.height.' },
      { name: 'nodePanelProps / node.panelProps / node.tone', type: 'DiagramFlowPanelProps / DiagramFlowPanelProps / TrueColor', description: 'Set shared node Panel options and override them per node. DiagramFlow owns interaction and positioning handlers.' },
      { name: 'readOnly / autoCreate', type: 'boolean / boolean', default: 'true / true', description: 'Read-only disables editing. With editing enabled, auto-create adds one node and connection when a connector is dropped in clear space.' },
      { name: 'onGroupClick / onGroupReselect', type: '(group: DiagramFlowGroup) => void', description: 'Each group title press fires onGroupClick. Pressing the selected title again also fires onGroupReselect, with no time limit. Dragging the title fires neither callback.' },
      { name: 'onConnectionReselect', type: '(connection: DiagramFlowConnection) => void', description: 'Fires after onConnectionClick when you press the selected connection again in any format. The line and label share selection with no timeout. Use this callback for an app-owned mobile inspector.' },
      { name: 'onNodeReselect', type: '(node: DiagramFlowNode) => void', description: 'Fires after onNodeClick whenever you press the already selected step in any format. There is no time limit. Choosing a connection target does not count. For an app-owned mobile inspector, open it here and use onNodeClick for selection feedback.' },
      { name: 'onNodeClick / onConnectionClick / onNodeCreate / onConnect / onReconnect', type: 'callbacks', description: 'Report node and connection selection, node creation, new connections and endpoint changes. Changes also flow through onChange.' },
      { name: 'onPortClick', type: '(nodeId: string, portId: string) => void', description: 'Reports activation of a declared port chip (click or keyboard) without selecting the node.' },
      { name: 'onNodeEdit / onConnectionEdit', type: 'callbacks', description: 'Request an application-owned editor on double-click. Mobile skips double-click editing when the built-in inspector or the matching reselection callback handles the second press.' },
      { name: 'height / fullHeight / fullWidth / gridSize', type: 'number / boolean / boolean / number', default: '560 / false / Panel default / 20', description: 'Viewport height and snap spacing. fullHeight overrides height and fills a parent with a defined height. fullWidth is inherited from Panel.' },
      { name: 'size / progressType / itemProgress / maxVisibleItems', type: 'ControlSize / ConnectionFlowProgressType / ConnectionFlowItemProgress / number', default: 'md / bar / bar / 2', description: 'Configure node content, progress and item rows. Nodes can override their own progress settings.' },
      { name: 'node.dotStepper', type: 'DotStepperProps', description: 'Optional per-node DotStepper. Steps and current state are application-owned; onStepSelect enables interactive dots.' },
      { name: 'animated / dotSpeed / dotInterval / connection.animated', type: 'boolean / number / number / boolean', default: 'true / 120 / 700 / false', description: 'Animate application-marked active connections. Horizontal lines hop over vertical lines at crossings; dots follow the same paths.' },
    ]} />
    <PropsTable title="Group API" props={[
      { name: 'id / title / nodeIds', type: 'string / string / string[]', description: 'Unique group ID, visible title and existing member node IDs. Empty groups are retained but not displayed. Nodes can belong to multiple groups.' },
      { name: 'tone / data', type: 'TrueColor / unknown', default: 'violet / —', description: 'Optional region tint and application-owned data. Bounds follow member positions and sizes automatically.' },
      { name: 'parentId', type: 'string', description: 'Nest the group inside another. A missing parent or a cycle is reported by validateDiagramFlow and drawn as a root; moving a parent moves every descendant group’s members.' },
      { name: 'collapsed', type: 'boolean', description: 'Draw the group as one card with its member count; edges onto hidden members re-attach to the card and bundle with count. Click the card, or apply the toggle-group operation, to expand again.' },
      { name: 'kind', type: '"region" | "band"', default: 'region', description: 'A band spans the canvas width behind its members with the title at the left edge; the region stays pointer-transparent so members stay clickable.' },
      { name: 'badge / subtitle', type: 'string', description: 'A small pill at the box’s top-right and a muted line under the title.' },
      { name: 'fill', type: '"solid" | "outline" | "hatched"', description: 'Box paint beyond the default translucent tint: solid tint, border-only outline, or diagonal hatch stripes.' },
    ]} />
    <section className="flex flex-col gap-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
      <h3 className="text-base font-semibold text-neutral-800 dark:text-neutral-200">Using groups</h3>
      <p>Add groups to the controlled graph with a unique ID and the IDs of existing nodes. DiagramFlow draws a tinted region behind the members and derives its bounds from their positions and sizes. A group is visual: it does not create connections or change workflow execution.</p>
      <CodeBlock filename="GroupedDiagram.tsx" code={`const [graph, setGraph] = useState<DiagramFlowGraph>({
  nodes: [
    { id: 'prepare', title: 'Prepare', position: { x: 0, y: 0 } },
    { id: 'verify', title: 'Verify', position: { x: 260, y: 0 } },
  ],
  connections: [
    { id: 'next', sourceId: 'prepare', targetId: 'verify', outcome: 'success' },
    { id: 'retry', sourceId: 'verify', targetId: 'prepare', outcome: 'loop' },
  ],
  groups: [{ id: 'review', title: 'Review loop', nodeIds: ['prepare', 'verify'], tone: 'violet' }],
});

<DiagramFlow graph={graph} onChange={setGraph} readOnly={false} />`} />
      <p>Set <C>readOnly={'{false}'}</C> to edit. Drag the group title or use arrow keys to move all members together. Select the title to inspect the group. On mobile, tap the selected title again to open the inspector. Removing a group leaves its nodes and connections in place. The inspector keeps at least one member so the group remains visible; an application can still supply an empty group.</p>
      <p>Each change calls <C>onChange</C> with the updated graph and an operation such as <C>update-group</C>, <C>move-group</C>, <C>toggle-group</C> or <C>remove-group</C>. Persist the graph in your application. Undo and redo restore group changes along with other diagram edits.</p>
    </section>
    <PropsTable title="Node API" props={[
      { name: 'id / title', type: 'string', description: 'Stable unique node ID and visible title. Titles also label the node for assistive technology.' },
      { name: 'position / width / height', type: '{ x: number; y: number } / number / number', description: 'Optional canvas coordinates and dimensions. Missing positions are arranged automatically; supplied positions stay fixed. Width defaults to 180 and height is estimated from built-in content. Set height for custom content.' },
      { name: 'subtitle / description / icon', type: 'string', description: 'Optional text and icon rendered with the standard node content.' },
      { name: 'imgIcon / emoji', type: 'string', description: 'Base64 image reference (data URI) or emoji drawn in the node glyph slot. One glyph always wins: imgIcon first, then emoji, then icon; each is constrained to the same glyph-sized box.' },
      { name: 'body', type: 'ReactNode', description: 'Optional application content appended below standard content. It can contain interactive controls. JSX is not JSON-serializable; use renderNodeBody with node.data for persisted graphs.' },
      { name: 'tone / panelProps / active', type: 'TrueColor / DiagramFlowPanelProps / boolean', description: 'Individual node tone and Panel options override shared nodePanelProps. active describes application state.' },
      { name: 'shape', type: '"card" | "hexagon" | "cylinder" | "queue" | "cloud" | "actor" | "pill" | "diamond" | "document" | "folder" | "package" | "component" | "deployment" | "circle" | "parallelogram" | "stack"', default: 'card', description: 'Draw a workflow or architecture shape. Selection and connectors follow its outline. Automatic sizing includes content insets; circles use the larger dimension for both axes.' },
      { name: 'fill', type: '"solid" | "outline" | "hatched"', default: 'solid', description: 'Paint the shape with an opaque, tone-tinted surface, an outline only, or diagonal hatching. Solid surfaces follow the node tone and variant; borderColor can override the outline.' },
      { name: 'ports', type: 'DiagramFlowPort[]', description: 'Named attachment points drawn as focusable chips on the border: { id, side, offset?, label?, kind?, tone?, data? }. Ports without an offset auto-spread evenly along their side and never overlap; the chip’s accessible name comes from label. Connections attach with fromPort/toPort.' },
      { name: 'state', type: '"default" | "dimmed" | "highlighted" | "warning" | "error"', default: 'default', description: 'Overlay that composes with tone, shape and status. dimmed fades the node but keeps large text above WCAG AA; highlighted adds an outline, not only a hue; warning/error add an icon. The cues are DOM (attributes and glyphs), so they survive forced-colours mode.' },
      { name: 'badges', type: '{ label: string; tone?: TrueColor; icon?: string; title?: string }[]', description: 'Provenance badges wrap below node content. Each badge’s accessible name is title, falling back to label; empty labels are rejected.' },
      { name: 'pills', type: 'PillProps[]', description: 'UI-kit pills wrap beneath the node content within the shape. Use children for the label and set tone, variant, size, icon or other Pill props. Interactive callbacks remain application-owned; set height explicitly to limit the node and scroll its content.' },
      { name: 'status / progress / progressType', type: 'DiagramFlowStatus / number / ConnectionFlowProgressType', description: 'Application-provided state and progress from 0 to 1, displayed as a bar or spinner.' },
      { name: 'items / itemProgress / maxItems', type: 'ConnectionFlowNodeItem[] / ConnectionFlowItemProgress / number', description: 'Optional substeps and their progress display. maxItems controls how many rows appear before expansion.' },
      { name: 'dotStepper', type: 'DotStepperProps', description: 'Optional per-node stepper. It fills the node width by default; set fullWidth to false for compact layout. The application owns its steps, active index and selection callback.' },
      { name: 'parentId / join / joinReady', type: 'string / "all" / boolean', description: 'Parent relationship and application-reported join state. DiagramFlow does not execute conditions or infer readiness.' },
      { name: 'data', type: 'unknown', description: 'Application-owned data passed to callbacks and renderNodeBody.' },
    ]} />
    <PropsTable title="Connection API" props={[
      { name: 'id / sourceId / targetId', type: 'string', description: 'Unique connection ID and IDs of its source and target nodes.' },
      { name: 'color / labelBackgroundColor', type: 'TrueColor / TrueColor', description: 'Override a connection color independently of its outcome and set a solid label background. The label text uses contrasting black or white for readability in both themes.' },
      { name: 'outcome / connectorStyle / direction', type: 'DiagramFlowOutcome / DiagramFlowConnectorStyle / DiagramFlowDirection', description: 'Path outcome (unknown, success, failure or loop), optional terminal style and flow direction. Loops default to violet. Selected connections expose direction and style controls in edit mode.' },
      { name: 'fromSide / toSide', type: 'DiagramFlowSide', description: 'Optional attachment sides. The router allocates available ports and routes around nodes.' },
      { name: 'fromPort / toPort', type: 'string', description: 'Attach the connection to a named port on the source/target node; the route starts and ends at that port’s point. An unknown id falls back to the node and is reported by validateDiagramFlow.' },
      { name: 'lineStyle / weight', type: '"solid" | "dashed" | "dotted" / "thin" | "normal" | "thick"', default: 'solid (dashed for failure/loop) / normal', description: 'Dash pattern and width (1.25 / 2 / 3.5 px). Dotted lines use round dots sized and spaced for the chosen weight. An explicit lineStyle wins over the outcome default; edit it in the connection inspector. The hit area stays ≥12px at any weight.' },
      { name: 'route', type: '"orthogonal" | "curved" | "straight"', default: 'orthogonal', description: 'Lane-aware orthogonal routing (today), a single smooth cubic that leaves and arrives along each side’s normal, or a straight segment. Curved and straight edges do not charge lanes to other routes.' },
      { name: 'sourceCap / targetCap', type: '"none" | "arrow" | "open-arrow" | "bulb" | "diamond"', description: 'Independent end caps. When set they win over connectorStyle/direction for that end; geometry is shape (greyscale-distinguishable), colour follows the connector. "arrow" reuses the shared marker; "bulb" keeps the border notch.' },
      { name: 'count', type: 'number', description: 'Bundle count; when greater than 1 a small badge at the line’s midpoint shows it.' },
      { name: 'state', type: '"default" | "dimmed" | "highlighted" | "warning" | "error"', default: 'default', description: 'Overlay that composes with outcome and line style. dimmed lowers the stroke opacity; highlighted adds a soft halo under the line; warning/error place an icon at the line’s midpoint, offset from the count badge.' },
      { name: 'label / conditionLabel / condition / satisfied', type: 'string / string / unknown / boolean', description: 'Labels use up to two lines with ellipsis, stay connected to their path and retain the full text for assistive technology. Conditions and join state remain application-owned.' },
      { name: 'animated / data', type: 'boolean / unknown', description: 'Opt into travelling dots and attach application-owned data.' },
    ]} />
    <A11ySection>
      <A11yTopic title="Keyboard and screen readers"><KeyboardSupportTable bindings={[
        { keys: ['Tab'], action: 'Move through node, connection and control actions.' },
        { keys: ['Enter'], action: 'Select the focused node or connection; Space also selects.' },
        { keys: ['Arrow keys'], action: 'Move a focused group title and its members by one grid step in edit mode.' },
        { keys: ['Arrow keys'], action: 'Pan the focused viewport, move the focused node, or resize it when its resize handle is focused.' },
        { keys: ['Page Up / Page Down / Home / End'], action: 'Scroll the focused viewport vertically.' },
        { keys: ['Delete'], action: 'Remove the selected connection in edit mode when focus is in the diagram or inspector; Backspace also works. Text fields retain normal editing keys.' },
        { keys: ['Escape'], action: 'Cancel a gesture and clear selection.' },
      ]} /></A11yTopic>
      <A11yTopic title="Touch and keyboard editing"><p>Turn off Read only. Tap a step to reveal its handles. On mobile, tap the selected step again to inspect it. Tap a connection to reveal its endpoints and tap it again to inspect it. Enter and Space follow the same sequence. Drag a handle or tap it and then tap a destination. Connect starts without choosing a side. Pan between taps or use Cancel to stop. With auto-create off, only existing steps are targets. On desktop with a mouse, drag to create and click the background to cancel. Keyboard users can choose Add branch or Connect, then activate a target. Escape dismisses More actions first, then cancels the selection.</p></A11yTopic>
      <A11yTopic title="Pointer and motion"><p>Drag empty space or use the scrollbars to pan. On mobile and tablet, pinch to zoom from 10% to 200% or slide two fingers together to pan. A second finger cancels an unfinished edit. Lift both fingers before editing again. You can also use the zoom buttons. An unmodified mouse wheel scrolls the page; Ctrl + mouse wheel zooms around the pointer. Drag a node or its resize handle; drag a connector to an existing node or, when enabled, to empty space. The follow control centers active nodes; manual camera navigation pauses follow. Animated dots honor reduced motion.</p></A11yTopic>
      <A11yTopic title="Internationalization and layout"><p>Controls, status, actions and accessible labels use <C>kit.diagramFlow.*</C> and <C>kit.networkGraph.*</C> / <C>kit.traceGraph.*</C> in the five built-in catalogs. Node titles, conditions, custom body content and DotStepper step names come from the application. Canvas coordinates remain left-to-right; provide positions appropriate for the locale.</p></A11yTopic>
    </A11ySection>
  </div>;
}
