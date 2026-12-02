import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { routeBetween, routePolyline, routeCrossings, type Box, type PortSide } from './router';
import Panel, { SkeletonBar, type PanelProps } from '../Panel';
import Button, { type ButtonVariant, type ButtonWeight } from '../Button';
import { InspectorResizeHandle, useInspectorResize, type InspectorSizingProps } from '../internal/InspectorResize';
import { InspectorDock } from '../internal/InspectorDock';
import '../NetworkGraph/network-graph.css';
import './diagram-flow.css';
import ScrollArea from '../ScrollArea';
import GridBackground, { type GridBackgroundProps } from '../GridBackground';
import ProgressSpinner from '../ProgressSpinner';
import DotStepper from '../DotStepper';
import DiagramFlowControls from './DiagramFlowControls';
import { placeDiagramCaptions } from './captions';
import ConnectionFlowNodeBody from '../ConnectionFlow/ConnectionFlowNodeBody';
import { DEFAULT_LAYOUT_OPTIONS, NODE_METRICS, dotTiming, measureNode, nodeTone, routeLength, type ConnectionFlowItemProgress, type ConnectionFlowNode, type ConnectionFlowProgressType, type LaidOutNode } from '../../connectionFlow';
import { DEFAULT_SURFACE_PADDING, TRUE_COLORS, getSurfaceHoverTokens, type ControlSize, type SurfacePadding, type SurfaceTone, type SurfaceVariant, type TrueColor } from '../../theme/Theme';
import { useKitT } from '../../i18n';
import { getTrueColorHex } from '../../theme/themeColors';
import { contrastRatio } from '../../utils/colorMath';
import { DIAGRAM_SIDES, alignedDiagramPorts, freeDiagramPort, nearestDiagramSide, type DiagramPort } from './ports';
import { applyDiagramFlowOperation, validateDiagramFlow, type DiagramFlowConnection, type DiagramFlowConnectorStyle, type DiagramFlowDirection, type DiagramFlowGraph, type DiagramFlowNode, type DiagramFlowOperation, type DiagramFlowOutcome, type DiagramFlowPanelProps } from './model';

export type DiagramFlowFollowMode = 'off' | 'following' | 'paused';

export type DiagramFlowGridProps = Pick<GridBackgroundProps, 'pattern' | 'lineColor' | 'dotSize' | 'shimmer' | 'opacity' | 'fade' | 'fadeStart'>;

export interface DiagramFlowInspectorHelpers {
  /** True when changes are disabled, including on individually disabled nodes. */
  readOnly: boolean;
  /** Apply a validated node update through onChange and the undo history. */
  updateNode: (patch: Partial<Omit<DiagramFlowNode, 'id'>>) => boolean;
  close: () => void;
  centerOnNode: () => void;
}

export interface DiagramFlowConnectionInspectorHelpers {
  readOnly: boolean;
  /** Apply a validated connection update through onChange and undo history. */
  updateConnection: (patch: Partial<Omit<DiagramFlowConnection, 'id'>>) => boolean;
  /** Delete the selected connection through onChange and undo history. */
  deleteConnection: () => boolean;
  close: () => void;
}

export interface DiagramFlowProps extends InspectorSizingProps, Omit<PanelProps, 'children' | 'onChange' | 'onClick' | 'height' | 'size' | 'clickable' | 'scrollable'> {
  graph: DiagramFlowGraph;
  onChange: (graph: DiagramFlowGraph, operation: DiagramFlowOperation) => void;
  onConnectionEdit?: (connection: DiagramFlowConnection) => void;
  onNodeEdit?: (node: DiagramFlowNode) => void;
  /** Render custom content below the standard body. Return undefined to use node.body. */
  renderNodeBody?: (node: DiagramFlowNode) => ReactNode;
  /** Called when a node is clicked, including when it is a connection target. */
  onNodeClick?: (node: DiagramFlowNode) => void;
  /** Called when a connection is selected by click or keyboard. */
  onConnectionClick?: (connection: DiagramFlowConnection) => void;
  /** Reports a successful connection request after onChange. */
  onConnect?: (connection: DiagramFlowConnection) => void;
  /** Reports a successful endpoint change after onChange. */
  onReconnect?: (previous: DiagramFlowConnection, next: DiagramFlowConnection) => void;
  /** Called after an atomic node creation request, including its optional connection. */
  onNodeCreate?: (node: DiagramFlowNode, connection?: DiagramFlowConnection) => void;
  /** Show an inspector for selected nodes and, in edit mode, connections. @default false */
  inspector?: boolean;
  /** Inspector header title. Defaults to the localized “Inspector” label. */
  inspectorTitle?: ReactNode;
  /** Reveal the selected node when its inspector opens or selection changes. @default true */
  autoRevealSelected?: boolean;
  /** Center the selection, or pan only enough to make it visible. @default false */
  autoCenterSelected?: boolean;
  /** Fit the diagram when the inspector opens. @default false */
  autoFitOnInspector?: boolean;
  /** Default inspector stacking breakpoint. @default 320 */
  inspectorMinMainWidth?: number;
  /** Stack the inspector below the diagram under this width. @default 320 */
  inspectorStackBelow?: number;
  inspectorVariant?: 'auto' | NonNullable<PanelProps['variant']>;
  inspectorTone?: 'auto' | SurfaceTone;
  /**
   * Inset of the inspector's pinned header and footer, and its body's
   * vertical padding — the body content itself stays flush with the panel's
   * left and right edges. `"auto"` uses the surface padding default ("sm").
   * @default "auto"
   */
  inspectorPadding?: SurfacePadding | 'auto';
  inspectorButtonVariant?: ButtonVariant;
  inspectorButtonTone?: TrueColor;
  inspectorButtonWeight?: ButtonWeight;
  /** Replace the inspector's connection list with application-owned content. */
  renderInspectorBody?: (node: DiagramFlowNode, helpers: DiagramFlowInspectorHelpers) => ReactNode;
  /** Replace the inspector's footer actions. */
  renderInspectorActions?: (node: DiagramFlowNode, helpers: DiagramFlowInspectorHelpers) => ReactNode;
  /** Extra actions rendered in the inspector header, before the center/close cluster. */
  renderInspectorHeaderExtra?: (selection: DiagramFlowNode | DiagramFlowConnection) => ReactNode;
  /** Explicit active nodes override node.active and status=running. */
  activeNodeIds?: readonly string[];
  /** Fit the diagram once when it first has a measurable viewport. @default false */
  fitOnLoad?: boolean;
  /** Control or initialize following of active nodes. @default 'off' */
  followMode?: DiagramFlowFollowMode;
  defaultFollowMode?: DiagramFlowFollowMode;
  onFollowModeChange?: (mode: DiagramFlowFollowMode) => void;
  /** Replace the selected connection's inspector body or footer. */
  renderConnectionInspectorBody?: (connection: DiagramFlowConnection, helpers: DiagramFlowConnectionInspectorHelpers) => ReactNode;
  renderConnectionInspectorActions?: (connection: DiagramFlowConnection, helpers: DiagramFlowConnectionInspectorHelpers) => ReactNode;
  height?: number;
  /** Fill a parent with a defined height, overriding height. @default false */
  fullHeight?: boolean;
  /** Spacing for both snapping and the background lattice. @default 20 */
  gridSize?: number;
  /** Terminal appearance for connections. Individual connections can override it. @default 'bulb' */
  connectorStyle?: DiagramFlowConnectorStyle;
  /** Default flow direction; individual connections can override it. @default 'right' */
  connectorDirection?: DiagramFlowDirection;
  /** Show the background lattice or customize its appearance. `grid.shimmer` animates the dots (dots only). @default true */
  grid?: boolean | DiagramFlowGridProps;
  /** Theme color for the lattice dots. @default "auto" — follows the `tone` prop; an untinted diagram keeps its neutral gray. */
  gridTone?: TrueColor | 'auto';
  /** Disable editing while allowing navigation and selection. @default true */
  readOnly?: boolean;
  /** Create a connected node when a connector is dropped in empty space. @default true */
  autoCreate?: boolean;
  /** Default Panel options for every node; individual nodes can override them. */
  nodePanelProps?: DiagramFlowPanelProps;
  /** Enable application-marked travelling dots. @default true */
  animated?: boolean;
  /** Speed in canvas pixels per second. @default 120 */
  dotSpeed?: number;
  /** Time between dot departures in milliseconds. @default 700 */
  dotInterval?: number;
  /** Default content scale and progress styles, overridable on each node. */
  size?: ControlSize;
  progressType?: ConnectionFlowProgressType;
  itemProgress?: ConnectionFlowItemProgress;
  maxVisibleItems?: number;
}
const WIDTH = 180, HEIGHT = 76;
// Panel selection and active-work rims extend 2px inward. Clear one extra
// pixel for antialiasing so the rim joins the terminal instead of crossing it.
const TERMINAL_NOTCH_DEPTH = 3;
// Leave the ends of the 14px bulb underneath the node rim. Their small
// overlap joins the two outlines even at fractional zoom and device scales.
const TERMINAL_NOTCH_HALF_LENGTH = 5;
/** An outward arc with short straight ends that overlap the node's rim. */
function terminalArc(port: DiagramPort, inset: number): string {
  const { x, y, side } = port;
  if (side === 'right' || side === 'left') {
    const edge = x + (side === 'right' ? -inset : inset);
    return `M ${edge} ${y - 6} L ${edge} ${y - 5} A 6 5 0 0 ${side === 'right' ? 1 : 0} ${edge} ${y + 5} L ${edge} ${y + 6}`;
  }
  const edge = y + (side === 'bottom' ? -inset : inset);
  return `M ${x - 6} ${edge} L ${x - 5} ${edge} A 5 6 0 0 ${side === 'bottom' ? 0 : 1} ${x + 5} ${edge} L ${x + 6} ${edge}`;
}
function DiagramSkeleton({ height, fullHeight }: { height: number; fullHeight: boolean }) {
  return <div data-diagram-skeleton aria-hidden="true" className={`relative w-full overflow-hidden ${fullHeight ? 'flex-1 min-h-0' : ''}`} style={fullHeight ? undefined : { height }}>
    <svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" className="h-full w-full text-neutral-400 motion-safe:animate-pulse dark:text-neutral-500" fill="none">
      <g stroke="currentColor" strokeOpacity=".25" strokeWidth="3"><path d="M230 124 H350" /><path d="M530 124 H600 Q615 124 615 140 V250 H690" /><path d="M440 185 V250" /></g>
      <g fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeOpacity=".25" strokeWidth="2">
        <rect x="50" y="65" width="180" height="120" rx="15" /><rect x="350" y="65" width="180" height="120" rx="15" /><rect x="350" y="250" width="180" height="120" rx="15" /><rect x="690" y="190" width="180" height="120" rx="15" />
      </g>
      <g fill="currentColor" fillOpacity=".25"><rect x="70" y="90" width="105" height="10" rx="5" /><rect x="70" y="113" width="135" height="8" rx="4" /><rect x="70" y="145" width="128" height="7" rx="3.5" /><rect x="370" y="90" width="112" height="10" rx="5" /><rect x="370" y="113" width="135" height="8" rx="4" /><rect x="370" y="145" width="100" height="7" rx="3.5" /><rect x="370" y="275" width="98" height="10" rx="5" /><rect x="370" y="298" width="135" height="8" rx="4" /><rect x="370" y="330" width="112" height="7" rx="3.5" /><circle cx="230" cy="124" r="4" /><circle cx="350" cy="124" r="4" /><circle cx="440" cy="185" r="4" /><circle cx="440" cy="250" r="4" /></g>
    </svg>
    <div className="absolute bottom-3 right-3 flex gap-2 rounded-lg border border-neutral-200 bg-white/90 p-3 dark:border-neutral-700 dark:bg-neutral-900/90"><SkeletonBar width="12px" /><SkeletonBar width="12px" /><SkeletonBar width="28px" /><SkeletonBar width="12px" /></div>
  </div>;
}

function DiagramInspectorSkeleton() {
  return <div data-diagram-inspector-skeleton aria-hidden="true" className="flex h-full min-h-0 flex-1 flex-col gap-4 motion-safe:animate-pulse">
    <SkeletonBar width="35%" /><SkeletonBar height="h-5" width="70%" />
    <div className="grid gap-3 border-t border-neutral-300 pt-4 dark:border-neutral-700"><SkeletonBar width="80%" /><SkeletonBar width="65%" /><SkeletonBar width="75%" /></div>
    <div className="mt-auto grid gap-2 border-t border-neutral-300 pt-4 dark:border-neutral-700"><SkeletonBar height="h-9" width="100%" /><SkeletonBar height="h-9" width="100%" /></div>
  </div>;
}
const STATUS_KEYS = { pending: 'kit.diagramFlow.statusPending', running: 'kit.diagramFlow.statusRunning', succeeded: 'kit.diagramFlow.statusSucceeded', failed: 'kit.diagramFlow.statusFailed', skipped: 'kit.diagramFlow.statusSkipped' } as const;
const SIDE_KEYS = { top: 'kit.diagramFlow.top', right: 'kit.diagramFlow.right', bottom: 'kit.diagramFlow.bottom', left: 'kit.diagramFlow.left' } as const;
/** Convert the Panel's hover token into a CSS color for a terminal surface. */
function terminalHoverColors(variant: SurfaceVariant, tone: SurfaceTone, kind: 'wash' | 'rim' = 'wash') {
  const prefix = kind === 'wash' ? 'bg' : 'border';
  const colors = getSurfaceHoverTokens(variant, tone)[kind].match(new RegExp(`${prefix}-([a-z]+)-(\\d+)(?:\\/(\\d+))?`, 'g')) ?? [];
  return colors.map(value => {
    const match = new RegExp(`^${prefix}-([a-z]+)-(\\d+)(?:\\/(\\d+))?$`).exec(value);
    return match ? { color: `var(--color-${match[1]}-${match[2]})`, alpha: `${match[3] ?? 100}%`, paint: `color-mix(in srgb, var(--color-${match[1]}-${match[2]}) ${match[3] ?? 100}%, transparent)` } : undefined;
  });
}
/** Terminal shapes depend on the connection's logical direction, not its screen orientation. */
function terminalShapes(style: DiagramFlowConnectorStyle, direction: DiagramFlowDirection) {
  if (style === 'bulb') return { sourceBulb: true, targetBulb: true, sourceArrow: false, targetArrow: false };
  const sourceArrow = direction !== 'right', targetArrow = direction !== 'left';
  return { sourceArrow, targetArrow, sourceBulb: style === 'arrowbulb' && !sourceArrow, targetBulb: style === 'arrowbulb' && !targetArrow };
}
const OUTCOME_COLOR: Record<DiagramFlowOutcome, TrueColor> = { unknown: 'slate', success: 'emerald', failure: 'rose', loop: 'violet' };
function connectionColor(edge: DiagramFlowConnection, step: 400 | 500 | 600): string {
  if (edge.color) return getTrueColorHex(edge.color, step) ?? '#64748b';
  const defaults: Record<DiagramFlowOutcome, Record<400 | 500 | 600, string>> = {
    unknown: { 400: '#cbd5e1', 500: '#94a3b8', 600: '#94a3b8' },
    success: { 400: '#34d399', 500: '#10b981', 600: '#059669' },
    failure: { 400: '#fb7185', 500: '#fb7185', 600: '#e11d48' },
    loop: { 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed' },
  };
  return defaults[edge.outcome][step];
}
function captionColors(tone: TrueColor | undefined) {
  if (!tone) return undefined;
  const background = getTrueColorHex(tone, 500) ?? '#64748b';
  const text = contrastRatio('#000000', background) >= contrastRatio('#ffffff', background) ? '#000000' : '#ffffff';
  return { background, text };
}
const ENDPOINT_KEYS = { source: 'kit.diagramFlow.source', target: 'kit.diagramFlow.target' } as const;


function FlowDot({ edge, route, group, speed, interval, direction }: { edge: DiagramFlowConnection; route: { d: string; points: { x: number; y: number }[] }; group: { edge: DiagramFlowConnection; route: { points: { x: number; y: number }[] } }[]; speed: number; interval: number; direction: 'left' | 'right' }) {
  const index = group.findIndex(item => item.edge.id === edge.id);
  const span = Math.max(1, ...group.map(item => routeLength(item.route.points)));
  const timing = dotTiming(routeLength(route.points), Math.max(0, index), group.length, span, speed, Math.max(1, interval) / 1000);
  return <circle data-diagram-flow-dot={edge.id} data-direction={direction} r={3} fill={connectionColor(edge, 400)} opacity={0} className="motion-reduce:hidden" pointerEvents="none"><animateMotion path={route.d} dur={`${timing.cycle.toFixed(3)}s`} begin={`${timing.begin.toFixed(3)}s`} repeatCount="indefinite" calcMode="linear" keyPoints={direction === 'left' ? '1;0;0' : '0;1;1'} keyTimes={`0;${timing.arrival.toFixed(4)};1`} /><animate attributeName="opacity" dur={`${timing.cycle.toFixed(3)}s`} begin={`${timing.begin.toFixed(3)}s`} repeatCount="indefinite" calcMode="discrete" values="1;0" keyTimes={`0;${timing.arrival.toFixed(4)}`} /></circle>;
}

/** Controlled diagram editor; the application owns execution and persistence. */
type ConnectionGesture = { kind: 'create'; sourceId: string; outcome: DiagramFlowOutcome; side?: PortSide } | { kind: 'reconnect'; edgeId: string; endpoint: 'source' | 'target' };
type PointerConnection = { gesture: ConnectionGesture; pointerId: number; x: number; y: number; startX: number; startY: number };

export default function DiagramFlow({ graph, onChange, onConnectionEdit, onNodeEdit, renderNodeBody, onNodeClick, onConnectionClick, onConnect, onReconnect, onNodeCreate, activeNodeIds, fitOnLoad = false, followMode, defaultFollowMode = 'off', onFollowModeChange, inspector = false, inspectorTitle, autoRevealSelected = true, autoCenterSelected = false, autoFitOnInspector = false, inspectorWidth = 280, inspectorResizable = false, inspectorMinWidth, inspectorMaxWidth, onInspectorWidthChange, inspectorMinMainWidth = 320, inspectorStackBelow, inspectorVariant = 'auto', inspectorTone = 'auto', inspectorPadding = 'auto', inspectorButtonVariant = 'solid', inspectorButtonTone = 'slate', inspectorButtonWeight, renderInspectorBody, renderInspectorActions, renderInspectorHeaderExtra, renderConnectionInspectorBody, renderConnectionInspectorActions, height = 560, fullHeight = false, loading = false, gridSize = 20, grid = true, gridTone = 'auto', connectorStyle = 'bulb', connectorDirection = 'right', readOnly = true, autoCreate = true, nodePanelProps, animated = true, dotSpeed = 120, dotInterval = 700, size = 'md', progressType = 'bar', itemProgress = 'bar', maxVisibleItems = 2, className, style, variant = 'outlined', tone = 'none', padding = 'none', ...surfaceProps }: DiagramFlowProps) {
  const t = useKitT();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const inspectorLayout = useRef<HTMLDivElement>(null);
  const [inspectorStacked, setInspectorStacked] = useState(false);
  const inspectorResize = useInspectorResize({ inspectorWidth, inspectorMinWidth, inspectorMaxWidth, onInspectorWidthChange }, 280, inspectorLayout);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const showInspector = inspector || (!!selectedGroupId && !readOnly && !surfaceProps.disabled && !loading);
  useEffect(() => {
    const element = inspectorLayout.current;
    if (!element || !showInspector) return;
    const measure = () => setInspectorStacked(element.getBoundingClientRect().width < (inspectorStackBelow ?? inspectorMinMainWidth));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [showInspector, inspectorStackBelow, inspectorMinMainWidth]);
  const viewport = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const view = viewport.current;
    if (!view) return;
    const measure = () => {
      const width = view.clientWidth, height = view.clientHeight;
      setViewportSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    return () => observer.disconnect();
  }, [loading]);
  const sequence = useRef(0);
  const [internalFollow, setInternalFollow] = useState<DiagramFlowFollowMode>(defaultFollowMode);
  const follow = followMode ?? internalFollow;
  const followRef = useRef(follow);
  followRef.current = follow;
  const requestFollow = (mode: DiagramFlowFollowMode) => {
    if (followMode === undefined) setInternalFollow(mode);
    onFollowModeChange?.(mode);
  };
  const manuallyNavigated = useRef(false);
  const navigationVersion = useRef(0);
  const [revealRequest, setRevealRequest] = useState(0);
  const initialFitDone = useRef(false);
  const pauseFollowing = () => {
    manuallyNavigated.current = true;
    navigationVersion.current += 1;
    if (follow === 'following') requestFollow('paused');
  };
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const hoveredNode = useRef<string | null>(null);
  const syncTerminalRims = useRef<(ids?: ReadonlySet<string>) => void>(() => {});
  const rimAnimation = useRef<number | null>(null);
  const [connecting, setConnecting] = useState<ConnectionGesture | null>(null);
  const [connectionDrag, setConnectionDrag] = useState<PointerConnection | null>(null);
  const connectionDragRef = useRef<PointerConnection | null>(null);
  const suppressClick = useRef(false);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const pendingZoomScroll = useRef<{ left: number; top: number } | null>(null);
  const pan = useRef<{ pointerId: number; x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const suppressPanClick = useRef(false);
  const [panning, setPanning] = useState(false);
  const [history, setHistory] = useState<{ past: DiagramFlowGraph[]; future: DiagramFlowGraph[] }>({ past: [], future: [] });
  const lastGraph = useRef(graph);
  const expectedGraph = useRef<DiagramFlowGraph | null>(null);
  const drag = useRef<{ id: string; x: number; y: number; original: { x: number; y: number }; moved: boolean } | null>(null);
  const [preview, setPreview] = useState<{ id: string; x: number; y: number } | null>(null);
  const groupDrag = useRef<{ id: string; pointerId: number; x: number; y: number; moved: boolean } | null>(null);
  const [groupPreview, setGroupPreview] = useState<{ id: string; x: number; y: number } | null>(null);
  const [sizePreview, setSizePreview] = useState<{ id: string; width: number; height: number } | null>(null);
  const resize = useRef<{ id: string; pointerId: number; startX: number; startY: number; width: number; height: number } | null>(null);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [notice, setNotice] = useState('');
  // A drag-created node lands wherever the pointer was released; the id in
  // this ref marks the next reveal as a create that should center instead of
  // edge-pan, when centering is actually needed.
  const centerReveal = useRef<string | null>(null);
  const locked = !!surfaceProps.disabled || !!loading;
  const editDisabled = readOnly || locked;
  // Hover changes only decoration. Updating it directly avoids reconciling
  // every node and connector on pointer movement through a large diagram.
  const setHoveredNode = (id: string | null, force = false) => {
    if (!force && hoveredNode.current === id) return;
    const affected = new Set([hoveredNode.current, id].filter((value): value is string => value !== null));
    hoveredNode.current = id;
    const activeDrag = connectionDragRef.current;
    canvas.current?.querySelectorAll<HTMLElement | SVGElement>('[data-diagram-terminal-node], [data-diagram-terminal-dot-node], [data-diagram-port-node]').forEach(element => {
      const terminalNode = element.getAttribute('data-diagram-terminal-node');
      const dotNode = element.getAttribute('data-diagram-terminal-dot-node');
      const portNode = element.getAttribute('data-diagram-port-node');
      if (terminalNode !== null) { if (terminalNode === id && element.hasAttribute('data-hover-enabled')) element.setAttribute('data-hovered', 'true'); else element.removeAttribute('data-hovered'); }
      if (dotNode !== null) { if (dotNode === id && element.hasAttribute('data-contrast-enabled')) element.setAttribute('data-contrast', 'true'); else element.removeAttribute('data-contrast'); }
      if (portNode !== null) {
        const isHovered = portNode === id;
        const isDragSource = activeDrag?.gesture.kind === 'create' && activeDrag.gesture.sourceId === portNode;
        element.style.opacity = isHovered || isDragSource ? '1' : '0';
        element.style.pointerEvents = isHovered ? 'auto' : 'none';
      }
    });
    syncTerminalRims.current(affected);
    if (rimAnimation.current !== null) cancelAnimationFrame(rimAnimation.current);
    const start = performance.now();
    const followTransition = () => {
      syncTerminalRims.current(affected);
      rimAnimation.current = performance.now() - start < 240 ? requestAnimationFrame(followTransition) : null;
    };
    rimAnimation.current = requestAnimationFrame(followTransition);
  };
  syncTerminalRims.current = ids => {
    const root = canvas.current;
    if (!root) return;
    const nodeElements = new Map(Array.from(root.querySelectorAll<HTMLElement>('[data-diagram-node]'), node => [node.dataset.diagramNode, node]));
    const paints = new Map<HTMLElement, { color: string; width: number }>();
    root.querySelectorAll<SVGPathElement>('[data-diagram-terminal-rim-node]').forEach(rim => {
      if (ids && !ids.has(rim.dataset.diagramTerminalRimNode ?? '')) return;
      const node = nodeElements.get(rim.dataset.diagramTerminalRimNode);
      if (!node) return;
      let paint = paints.get(node);
      if (!paint) {
        const styles = getComputedStyle(node);
        const outlined = styles.outlineStyle !== 'none' && parseFloat(styles.outlineWidth) > 0;
        const working = node.hasAttribute('data-diagram-active');
        paint = { width: outlined ? parseFloat(styles.outlineWidth) : working ? 2 : parseFloat(styles.borderTopWidth) || 1, color: outlined ? styles.outlineColor : working ? (styles.getPropertyValue('--color-blue-500').trim() || '#3b82f6') : styles.borderTopColor };
        paints.set(node, paint);
      }
      if (rim.style.stroke !== paint.color) rim.style.stroke = paint.color;
      if (rim.style.strokeWidth !== String(paint.width)) rim.style.strokeWidth = String(paint.width);
      const port = rim.dataset;
      if (port.side && port.x && port.y) {
        const d = terminalArc({ side: port.side as DiagramPort['side'], x: Number(port.x), y: Number(port.y) } as DiagramPort, paint.width / 2);
        if (rim.getAttribute('d') !== d) rim.setAttribute('d', d);
      }
    });
  };
  useLayoutEffect(() => {
    if (hoveredNode.current !== null) setHoveredNode(hoveredNode.current, true);
    syncTerminalRims.current();
  });
  useEffect(() => () => { if (rimAnimation.current !== null) cancelAnimationFrame(rimAnimation.current); }, []);
  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || !root.current) return;
    const observer = new MutationObserver(() => {
      syncTerminalRims.current();
      if (rimAnimation.current !== null) cancelAnimationFrame(rimAnimation.current);
      const start = performance.now();
      const followTransition = () => {
        syncTerminalRims.current();
        rimAnimation.current = performance.now() - start < 240 ? requestAnimationFrame(followTransition) : null;
      };
      rimAnimation.current = requestAnimationFrame(followTransition);
    });
    for (let element: HTMLElement | null = root.current; element; element = element.parentElement) observer.observe(element, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (lastGraph.current !== graph) {
      if (expectedGraph.current !== graph) setHistory({ past: [], future: [] });
      lastGraph.current = graph;
      expectedGraph.current = null;
      drag.current = null;
      groupDrag.current = null; setGroupPreview(null);
      resize.current = null; setSizePreview(null);
      connectionDragRef.current = null;
      setConnectionDrag(null);
      setConnecting(null);
      setPreview(null);
    }
  }, [graph]);
  useEffect(() => {
    if (editDisabled) { setConnecting(null); connectionDragRef.current = null; setConnectionDrag(null); drag.current = null; setPreview(null); groupDrag.current = null; setGroupPreview(null); resize.current = null; setSizePreview(null); }
  }, [editDisabled]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && event.target instanceof Node && root.current?.contains(event.target)) {
        setConnecting(null); connectionDragRef.current = null; setConnectionDrag(null); resize.current = null; setSizePreview(null); groupDrag.current = null; setGroupPreview(null); setSelected(null); setSelectedEdge(null); setSelectedGroupId(null);
      }
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, []);
  useLayoutEffect(() => {
    const view = viewport.current;
    const target = pendingZoomScroll.current;
    if (view && target) {
      view.scrollLeft = target.left;
      view.scrollTop = target.top;
      pendingZoomScroll.current = null;
    }
  }, [zoom]);
  useEffect(() => {
    const view = viewport.current;
    if (!view || locked) return;
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      pauseFollowing();
      const previous = zoomRef.current;
      const next = Math.max(.1, Math.min(2, previous * Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * .008)));
      if (next === previous) return;
      const rect = view.getBoundingClientRect();
      const x = event.clientX - rect.left, y = event.clientY - rect.top;
      const scroll = pendingZoomScroll.current ?? { left: view.scrollLeft, top: view.scrollTop };
      pendingZoomScroll.current = { left: (scroll.left + x) * next / previous - x, top: (scroll.top + y) * next / previous - y };
      zoomRef.current = next;
      setZoom(next);
    };
    view.addEventListener('wheel', wheel, { passive: false });
    return () => view.removeEventListener('wheel', wheel);
  }, [locked, follow, followMode, onFollowModeChange]);
  useEffect(() => {
    const view = viewport.current;
    if (!view || locked) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target !== view || event.altKey || event.ctrlKey || event.metaKey) return;
      const moves: Record<string, [number, number]> = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40], PageUp: [0, -view.clientHeight], PageDown: [0, view.clientHeight] };
      const delta = moves[event.key];
      if (delta) { event.preventDefault(); pauseFollowing(); view.scrollLeft += delta[0]; view.scrollTop += delta[1]; }
      else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); pauseFollowing(); view.scrollTop = event.key === 'Home' ? 0 : view.scrollHeight; }
    };
    view.addEventListener('keydown', onKeyDown);
    return () => view.removeEventListener('keydown', onKeyDown);
  }, [locked, follow, followMode, onFollowModeChange]);
  useEffect(() => {
    if (locked) { pan.current = null; setPanning(false); setHoveredNode(null); }
  }, [locked]);
  const errors = useMemo(() => validateDiagramFlow(graph), [graph]);
  const layoutOptions = useMemo(() => ({ ...DEFAULT_LAYOUT_OPTIONS, metrics: NODE_METRICS[size], itemProgress, maxVisibleItems }), [size, itemProgress, maxVisibleItems]);
  const nodes = useMemo(() => {
    const members = new Set(graph.groups?.find(group => group.id === groupPreview?.id)?.nodeIds ?? []);
    return graph.nodes.map(n => preview?.id === n.id ? { ...n, position: { x: preview.x, y: preview.y } } : groupPreview && members.has(n.id) ? { ...n, position: { x: n.position.x + groupPreview.x, y: n.position.y + groupPreview.y } } : n);
  }, [graph.nodes, graph.groups, preview, groupPreview]);
  const byId = useMemo(() => new Map(nodes.map(n => [n.id, n])), [nodes]);
  const nodeSize = (node: DiagramFlowNode) => {
    const panel = { ...nodePanelProps, ...node.panelProps };
    const minimum = typeof panel.minHeight === 'number' ? panel.minHeight : 0;
    const paddingHeight = panel.padding === 'xl' ? 116 : panel.padding === 'lg' ? 100 : panel.padding === 'md' ? 84 : HEIGHT;
    const flowNode: ConnectionFlowNode = { ...node, height: undefined };
    // Panel's body wrapper and padding add space beyond the SVG card metrics.
    const stepperSize = node.dotStepper?.size ?? 'sm';
    const stepperPadding = node.dotStepper?.padding ?? 'none';
    const stepperHeight = node.dotStepper ? ({ xs: 16, sm: 20, md: 24, lg: 32, xl: 40 }[stepperSize] + { none: 0, xs: 12, sm: 20, md: 32, lg: 40, xl: 48 }[stepperPadding] + 12) : 0;
    const contentHeight = measureNode(flowNode, layoutOptions, expanded) + (node.subtitle || node.description || node.items?.length || node.progress !== undefined ? 24 : 0) + stepperHeight;
    return { width: sizePreview?.id === node.id ? sizePreview.width : node.width ?? WIDTH, height: sizePreview?.id === node.id ? sizePreview.height : Math.max(node.height ?? Math.max(paddingHeight, contentHeight), minimum) };
  };
  // The half-viewport inset only widens the scroll range so a centering
  // camera can pin a node to the middle even next to the graph's origin.
  // It must stay at zero for plain reveal-on-selection: toggling it when a
  // node is selected slides every node under the user's view — a jump that
  // centers nothing.
  const centeringCamera = follow !== 'off' || (!!inspector && selected !== null && autoRevealSelected && autoCenterSelected);
  const followInsetX = centeringCamera ? viewportSize.width / (2 * zoom) : 0;
  const followInsetY = centeringCamera ? viewportSize.height / (2 * zoom) : 0;
  // Editing reserves a node-sized runway left of the leftmost node. A
  // drag-create aimed at empty canvas on the left must fit a whole node plus
  // the 16px separation inside the canvas, which the slim 80px origin margin
  // never allowed — every left drop either overlapped or missed. Read-only
  // keeps the original margin since it never drags nodes into existence.
  const originRoomX = editDisabled ? 80 : WIDTH + 60;
  const offsetX = followInsetX + 60 - Math.min(0, ...nodes.map(n => n.position.x - originRoomX));
  const offsetY = followInsetY + 60 - Math.min(0, ...nodes.map(n => n.position.y - 80));
  const width = Math.max(900, ...nodes.map(n => n.position.x + offsetX + nodeSize(n).width + 140 + followInsetX));
  const canvasHeight = Math.max(500, ...nodes.map(n => n.position.y + offsetY + nodeSize(n).height + 140 + followInsetY));
  const groupBoxes = (graph.groups ?? []).flatMap(group => {
    const members = group.nodeIds.flatMap(id => { const node = byId.get(id); return node ? [node] : []; });
    if (!members.length) return [];
    const left = Math.min(...members.map(node => node.position.x + offsetX)) - 28;
    const top = Math.min(...members.map(node => node.position.y + offsetY)) - 48;
    const right = Math.max(...members.map(node => node.position.x + offsetX + nodeSize(node).width)) + 28;
    const bottom = Math.max(...members.map(node => node.position.y + offsetY + nodeSize(node).height)) + 28;
    return [{ group, box: { x: left, y: top, width: right - left, height: bottom - top } }];
  });
  const spacing = Number.isFinite(gridSize) ? Math.max(1, gridSize) : 20;
  // The lattice follows the diagram tone unless the caller pins one; an
  // untinted diagram keeps the neutral gray it has always worn.
  const gridLineColor = gridTone === 'auto' ? (tone === 'none' ? '#a3a3a3' : `var(--color-${tone}-500)`) : `var(--color-${gridTone}-500)`;
  const snap = (value: number) => Math.round(value / spacing) * spacing;
  const nextId = (prefix: string) => { let id: string; do { id = `${prefix}-${uid}-${++sequence.current}`; } while (graph.nodes.some(n => n.id === id) || graph.connections.some(e => e.id === id)); return id; };
  const commit = (operation: DiagramFlowOperation) => {
    const next = applyDiagramFlowOperation(graph, operation);
    if (!next) return false;
    setHistory(h => ({ past: [...h.past.slice(-49), graph], future: [] }));
    expectedGraph.current = next;
    onChange(next, operation);
    if (operation.type === 'connect') onConnect?.(operation.connection);
    if (operation.type === 'create' && operation.connection) onConnect?.(operation.connection);
    if (operation.type === 'create') onNodeCreate?.(operation.node, operation.connection);
    if (operation.type === 'update-connection') {
      const previous = graph.connections.find(edge => edge.id === operation.connection.id);
      if (previous && (previous.sourceId !== operation.connection.sourceId || previous.targetId !== operation.connection.targetId || previous.fromSide !== operation.connection.fromSide || previous.toSide !== operation.connection.toSide)) onReconnect?.(previous, operation.connection);
    }
    return true;
  };
  const travel = (direction: 'undo' | 'redo') => {
    const source = direction === 'undo' ? history.past : history.future;
    const target = source[source.length - 1];
    if (!target) return;
    setHistory(direction === 'undo' ? { past: history.past.slice(0, -1), future: [...history.future, graph] } : { past: [...history.past, graph], future: history.future.slice(0, -1) });
    expectedGraph.current = target;
    onChange(target, { type: 'replace', graph: target });
  };
  const move = (id: string, position: { x: number; y: number }) => {
    const moving = graph.nodes.find(n => n.id === id);
    if (!moving) return;
    const size = nodeSize(moving);
    if (graph.nodes.some(n => { const other = nodeSize(n); return n.id !== id && position.x < n.position.x + other.width + 16 && position.x + size.width + 16 > n.position.x && position.y < n.position.y + other.height + 16 && position.y + size.height + 16 > n.position.y; })) {
      setNotice(t('kit.diagramFlow.overlapPosition'));
      return;
    }
    setNotice('');
    commit({ type: 'move', id, position });
  };
  const moveGroup = (id: string, delta: { x: number; y: number }) => {
    const members = new Set(graph.groups?.find(group => group.id === id)?.nodeIds ?? []);
    if (!members.size || (!delta.x && !delta.y)) return;
    const moving = graph.nodes.filter(node => members.has(node.id));
    const others = graph.nodes.filter(node => !members.has(node.id));
    if (moving.some(node => { const size = nodeSize(node); const x = node.position.x + delta.x, y = node.position.y + delta.y; return others.some(other => { const otherSize = nodeSize(other); return x < other.position.x + otherSize.width + 16 && x + size.width + 16 > other.position.x && y < other.position.y + otherSize.height + 16 && y + size.height + 16 > other.position.y; }); })) { setNotice(t('kit.diagramFlow.overlapPosition')); return; }
    setNotice('');
    commit({ type: 'move-group', id, delta });
  };
  const resizeNode = (id: string, width: number, height: number) => {
    const node = graph.nodes.find(n => n.id === id);
    if (!node) return;
    const panel = { ...nodePanelProps, ...node.panelProps };
    const minHeight = typeof panel.minHeight === 'number' ? panel.minHeight : 0;
    const nextWidth = Math.max(120, snap(width));
    const nextHeight = Math.max(60, minHeight, snap(height));
    if (graph.nodes.some(n => { const other = nodeSize(n); return n.id !== id && node.position.x < n.position.x + other.width + 16 && node.position.x + nextWidth + 16 > n.position.x && node.position.y < n.position.y + other.height + 16 && node.position.y + nextHeight + 16 > n.position.y; })) {
      setNotice(t('kit.diagramFlow.overlapSize')); return;
    }
    setNotice('');
    commit({ type: 'update-node', node: { ...node, width: nextWidth, height: nextHeight } });
  };
  const add = (source: DiagramFlowNode | undefined, child: boolean) => {
    const id = nextId('node');
    // An unanchored add lands in the middle of the area the user is looking
    // at instead of the graph's origin, so the toolbar never drags the
    // camera across the canvas to reveal the new node. The auto origin
    // margin (offsetX/offsetY) grows when a node crosses it; clamping there
    // keeps the committed node from sliding the whole diagram the moment it
    // appears — in edit mode that floor is the drag-create runway edge.
    const view = viewport.current;
    const centered = !source && !!view && view.clientWidth > 0 && view.clientHeight > 0;
    let x = source ? source.position.x + (child ? 40 : 260) : centered ? (view!.scrollLeft + view!.clientWidth / 2) / zoom - offsetX - WIDTH / 2 : 0;
    let y = source ? source.position.y + (child ? 140 : 120) : centered ? (view!.scrollTop + view!.clientHeight / 2) / zoom - offsetY - HEIGHT / 2 : 0;
    if (centered) {
      x = Math.max(x, originRoomX + Math.min(0, ...graph.nodes.map(n => n.position.x - originRoomX)));
      y = Math.max(y, 80 + Math.min(0, ...graph.nodes.map(n => n.position.y - 80)));
    }
    while (graph.nodes.some(n => { const size = nodeSize(n); return x < n.position.x + size.width + 20 && x + WIDTH + 20 > n.position.x && y < n.position.y + size.height + 20 && y + HEIGHT + 20 > n.position.y; })) y += 120;
    const node: DiagramFlowNode = { id, title: t('kit.diagramFlow.newStep'), position: { x: snap(x), y: snap(y) }, ...(child && source ? { parentId: source.id } : source?.parentId ? { parentId: source.parentId } : {}) };
    const connection: DiagramFlowConnection | undefined = source && !child ? { id: nextId('edge'), sourceId: source.id, targetId: id, outcome: 'unknown' } : undefined;
    commit({ type: 'create', node, connection }); setSelected(id); setSelectedEdge(null); setSelectedGroupId(null);
  };
  const finishConnection = (gesture: ConnectionGesture, nodeId: string, side?: PortSide) => {
    if (gesture.kind === 'create') {
      if (gesture.sourceId === nodeId) { setNotice(t('kit.diagramFlow.selfConnect')); return; }
      if (commit({ type: 'connect', connection: { id: nextId('edge'), sourceId: gesture.sourceId, targetId: nodeId, outcome: gesture.outcome, ...(gesture.side ? { fromSide: gesture.side } : {}), ...(side ? { toSide: side } : {}) } })) setNotice('');
    } else {
      const edge = graph.connections.find(e => e.id === gesture.edgeId);
      if (!edge) return;
      const updated = { ...edge, [gesture.endpoint === 'source' ? 'sourceId' : 'targetId']: nodeId, ...(side ? { [gesture.endpoint === 'source' ? 'fromSide' : 'toSide']: side } : {}) };
      if (updated.sourceId === updated.targetId) { setNotice(t('kit.diagramFlow.selfConnect')); return; }
      if (updated.sourceId !== edge.sourceId || updated.targetId !== edge.targetId || updated.fromSide !== edge.fromSide || updated.toSide !== edge.toSide) commit({ type: 'update-connection', connection: updated });
      setNotice('');
    }
    setConnecting(null);
  };
  const routes = useMemo(() => {
    const box = (n: DiagramFlowNode): Box => ({ x: n.position.x + offsetX, y: n.position.y + offsetY, ...nodeSize(n) });
    const obstacles = nodes.map(box);
    const occupied: { x: number; y: number }[][] = [];
    const allocations = new Map<string, DiagramPort[]>();
    const laidOut = graph.connections.flatMap(edge => {
      const from = byId.get(edge.sourceId), to = byId.get(edge.targetId);
      if (!from || !to || from.id === to.id) return [];
      const a = box(from), b = box(to), dx = b.x - a.x, dy = b.y - a.y;
      const sides: [PortSide, PortSide] = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? ['right', 'left'] : ['left', 'right']) : (dy >= 0 ? ['bottom', 'top'] : ['top', 'bottom']);
      const findPort = (box: Box, side: PortSide, used: DiagramPort[]) =>
        [side, ...DIAGRAM_SIDES.filter(s => s !== side)].map(s => freeDiagramPort(box, s, used)).find(p => p !== null);
      const fromUsed = allocations.get(from.id) ?? [], toUsed = allocations.get(to.id) ?? [];
      const initialFrom = findPort(a, edge.fromSide ?? sides[0], fromUsed);
      const initialTo = findPort(b, edge.toSide ?? sides[1], toUsed);
      if (!initialFrom || !initialTo) return [];
      const [fromPort, toPort] = alignedDiagramPorts(a, initialFrom.side, fromUsed, b, initialTo.side, toUsed) ?? [initialFrom, initialTo];
      const route = routeBetween({ box: a, t: fromPort.t, sides: [fromPort.side] }, { box: b, t: toPort.t, sides: [toPort.side] }, obstacles, { style: 'orthogonal', clearance: 12, stub: 22, radius: 8, strictObstacles: true, occupied });
      if (!route) return [];
      occupied.push(route.points);
      allocations.set(from.id, [...(allocations.get(from.id) ?? []), fromPort]);
      allocations.set(to.id, [...(allocations.get(to.id) ?? []), toPort]);
      return [{ edge, route, fromPort, toPort }];
    });
    const hops = routeCrossings(laidOut.map(({ edge, route }) => ({ id: edge.id, points: route.points, style: 'orthogonal' as const })), { cornerRadius: 8 });
    return laidOut.map(item => ({ ...item, route: { ...item.route, d: hops.get(item.edge.id) ?? item.route.d } }));
  }, [nodes, byId, graph.connections, offsetX, offsetY, nodePanelProps, sizePreview, expanded, layoutOptions]);
  const bulbPorts = useMemo(() => {
    const map = new Map<string, DiagramPort[]>();
    for (const { edge, fromPort, toPort } of routes) {
      const shapes = terminalShapes(edge.connectorStyle ?? connectorStyle, edge.direction ?? connectorDirection);
      if (shapes.sourceBulb) map.set(edge.sourceId, [...(map.get(edge.sourceId) ?? []), fromPort]);
      if (shapes.targetBulb) map.set(edge.targetId, [...(map.get(edge.targetId) ?? []), toPort]);
    }
    return map;
  }, [routes, connectorStyle, connectorDirection]);
  const maskId = (index: number) => `${uid}-terminal-mask-${index}`;
  const dotGroups = useMemo(() => {
    const groups = new Map<string, typeof routes>();
    for (const route of routes) if (animated && route.edge.animated) {
      const direction = route.edge.direction ?? connectorDirection;
      const starts = direction === 'both' ? [route.edge.sourceId, route.edge.targetId] : [direction === 'left' ? route.edge.targetId : route.edge.sourceId];
      for (const id of starts) groups.set(id, [...(groups.get(id) ?? []), route]);
    }
    return groups;
  }, [routes, animated, connectorDirection]);
  const captions = useMemo(() => placeDiagramCaptions(routes.map(r => ({ id: r.edge.id, text: r.edge.label || r.edge.conditionLabel || '', points: r.route.points })), nodes.map(n => ({ x: n.position.x + offsetX, y: n.position.y + offsetY, ...nodeSize(n) })), viewportSize.width ? Math.max(36, viewportSize.width / zoom - 16) : 200), [routes, nodes, offsetX, offsetY, nodePanelProps, sizePreview, expanded, layoutOptions, viewportSize.width, zoom]);
  const canvasWidth = Math.max(width, ...Array.from(captions.values(), caption => caption.x + caption.width + 40));
  const canvasHeightWithCaptions = Math.max(canvasHeight, ...Array.from(captions.values(), caption => caption.y + caption.height + 40));
  // Keep the scaled canvas at least as large as its viewport so the lattice
  // and empty-space pan target continue across the entire visible area.
  const visibleCanvasWidth = Math.max(canvasWidth, viewportSize.width / zoom);
  const visibleCanvasHeight = Math.max(canvasHeightWithCaptions, viewportSize.height / zoom);
  const nodeBox = (node: DiagramFlowNode): Box => ({ x: node.position.x + offsetX, y: node.position.y + offsetY, ...nodeSize(node) });
  const nodeDisabled = (node: DiagramFlowNode) => locked || (node.panelProps?.disabled ?? nodePanelProps?.disabled ?? false);
  const portsFor = (node: DiagramFlowNode, excludedEdge?: string) => {
    const used = routes.filter(r => r.edge.id !== excludedEdge).flatMap(r => [
      ...(r.edge.sourceId === node.id ? [r.fromPort] : []),
      ...(r.edge.targetId === node.id ? [r.toPort] : []),
    ]);
    return DIAGRAM_SIDES.flatMap(side => { const port = freeDiagramPort(nodeBox(node), side, used); return port ? [port] : []; });
  };
  const pointAt = (clientX: number, clientY: number) => {
    const bounds = canvas.current?.getBoundingClientRect();
    return bounds ? { x: (clientX - bounds.left) / zoom, y: (clientY - bounds.top) / zoom } : null;
  };
  // Drag autoscroll: holding the pointer inside a 48px band at the viewport
  // edge pans the canvas under the pointer, so a connector drag can place a
  // node far past what is currently visible. The pointer's client position is
  // re-mapped into canvas space every frame because scrolling moves the
  // canvas beneath a stationary pointer, keeping the candidate glued to it.
  const EDGE_SCROLL_ZONE = 48;
  const edgeScroll = useRef<{ raf: number; vx: number; vy: number; clientX: number; clientY: number } | null>(null);
  const edgeStep = () => {
    const state = edgeScroll.current;
    const view = viewport.current;
    if (!state || !view) return;
    if (state.vx) view.scrollLeft += state.vx;
    if (state.vy) view.scrollTop += state.vy;
    const point = pointAt(state.clientX, state.clientY);
    const drag = connectionDragRef.current;
    if (point && drag) { const next = { ...drag, ...point }; connectionDragRef.current = next; setConnectionDrag(next); }
    state.raf = requestAnimationFrame(edgeStep);
  };
  const stopEdgeScroll = () => { if (edgeScroll.current) { cancelAnimationFrame(edgeScroll.current.raf); edgeScroll.current = null; } };
  const trackEdgeScroll = (clientX: number, clientY: number) => {
    const view = viewport.current;
    if (!view) return;
    const rect = view.getBoundingClientRect();
    const speed = (deficit: number) => Math.min(16, Math.max(2, Math.ceil(deficit / 3)));
    const leftDepth = clientX - rect.left, rightDepth = rect.right - clientX, topDepth = clientY - rect.top, bottomDepth = rect.bottom - clientY;
    const vx = leftDepth < EDGE_SCROLL_ZONE ? -speed(EDGE_SCROLL_ZONE - leftDepth) : rightDepth < EDGE_SCROLL_ZONE ? speed(EDGE_SCROLL_ZONE - rightDepth) : 0;
    const vy = topDepth < EDGE_SCROLL_ZONE ? -speed(EDGE_SCROLL_ZONE - topDepth) : bottomDepth < EDGE_SCROLL_ZONE ? speed(EDGE_SCROLL_ZONE - bottomDepth) : 0;
    if (!vx && !vy) { stopEdgeScroll(); return; }
    pauseFollowing();
    const running = edgeScroll.current;
    if (running) { edgeScroll.current = { ...running, vx, vy, clientX, clientY }; return; }
    const state = { raf: 0, vx, vy, clientX, clientY };
    edgeScroll.current = state;
    state.raf = requestAnimationFrame(edgeStep);
  };
  useEffect(() => () => stopEdgeScroll(), []);
  const dropAt = (point: { x: number; y: number }, gesture: ConnectionGesture) => {
    const edge = gesture.kind === 'reconnect' ? graph.connections.find(e => e.id === gesture.edgeId) : undefined;
    const fixed = gesture.kind === 'create' ? gesture.sourceId : gesture.endpoint === 'source' ? edge?.targetId : edge?.sourceId;
    const target = nodes.find(n => { const b = nodeBox(n); return !nodeDisabled(n) && n.id !== fixed && point.x >= b.x - 20 && point.x <= b.x + b.width + 20 && point.y >= b.y - 20 && point.y <= b.y + b.height + 20; });
    if (!target) return null;
    const choices = portsFor(target, edge?.id);
    const preferred = nearestDiagramSide(nodeBox(target), point.x, point.y);
    const port = choices.find(p => p.side === preferred) ?? choices.sort((a, b) => Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y))[0];
    return port ? { node: target, port, choices } : null;
  };
  const createCandidate = (point: { x: number; y: number }, gesture: ConnectionGesture) => {
    if (!autoCreate || editDisabled || gesture.kind !== 'create') return null;
    const source = graph.nodes.find(node => node.id === gesture.sourceId);
    if (!source || nodeDisabled(source)) return null;
    const node: DiagramFlowNode = { id: '', title: t('kit.diagramFlow.newStep'), position: { x: snap(point.x - offsetX - WIDTH / 2), y: snap(point.y - offsetY - HEIGHT / 2) }, ...(source.parentId ? { parentId: source.parentId } : {}) };
    const size = nodeSize(node);
    const blocked = graph.nodes.some(existing => { const other = nodeSize(existing); return node.position.x < existing.position.x + other.width + 16 && node.position.x + size.width + 16 > existing.position.x && node.position.y < existing.position.y + other.height + 16 && node.position.y + size.height + 16 > existing.position.y; });
    return { node, source, size, blocked };
  };
  const createAt = (point: { x: number; y: number }, gesture: ConnectionGesture) => {
    const candidate = createCandidate(point, gesture);
    if (!candidate || gesture.kind !== 'create') return false;
    if (candidate.blocked) {
      setNotice(t('kit.diagramFlow.noSpace')); return true;
    }
    const id = nextId('node');
    const node = { ...candidate.node, id };
    const connection: DiagramFlowConnection = { id: nextId('edge'), sourceId: candidate.source.id, targetId: id, outcome: gesture.outcome, ...(gesture.side ? { fromSide: gesture.side } : {}) };
    if (commit({ type: 'create', node, connection })) { centerReveal.current = id; setSelected(id); setSelectedEdge(null); setSelectedGroupId(null); setNotice(''); }
    return true;
  };
  const handleGesture = (gesture: ConnectionGesture) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (editDisabled || event.button !== 0) return;
      event.stopPropagation();
      const point = pointAt(event.clientX, event.clientY);
      if (!point) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const next = { gesture, pointerId: event.pointerId, ...point, startX: event.clientX, startY: event.clientY };
      connectionDragRef.current = next; setConnectionDrag(next); setConnecting(null);
    },
    onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => {
      const active = connectionDragRef.current;
      if (!active || active.pointerId !== event.pointerId) return;
      const point = pointAt(event.clientX, event.clientY);
      if (point) { const next = { ...active, ...point }; connectionDragRef.current = next; setConnectionDrag(next); }
      trackEdgeScroll(event.clientX, event.clientY);
    },
    onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => {
      stopEdgeScroll();
      const active = connectionDragRef.current;
      if (!active || active.pointerId !== event.pointerId) return;
      connectionDragRef.current = null; setConnectionDrag(null);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      if (Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 4) return;
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 0);
      const point = pointAt(event.clientX, event.clientY);
      const target = point && dropAt(point, active.gesture);
      if (target) finishConnection(active.gesture, target.node.id, target.port.side);
      else if (!point || !createAt(point, active.gesture)) setNotice(t('kit.diagramFlow.canceled'));
    },
    onPointerCancel: () => { stopEdgeScroll(); connectionDragRef.current = null; setConnectionDrag(null); },
    onLostPointerCapture: () => { stopEdgeScroll(); connectionDragRef.current = null; setConnectionDrag(null); },
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      if (suppressClick.current) { suppressClick.current = false; return; }
      setConnecting(gesture); setNotice('');
    },
  });
  const activeGesture = connectionDrag?.gesture;
  const dropTarget = connectionDrag && dropAt(connectionDrag, connectionDrag.gesture);
  const createPreview = connectionDrag && !dropTarget ? createCandidate(connectionDrag, connectionDrag.gesture) : null;
  const dragEdge = activeGesture?.kind === 'reconnect' ? graph.connections.find(e => e.id === activeGesture.edgeId) : undefined;
  const fixedId = activeGesture?.kind === 'create' ? activeGesture.sourceId : activeGesture?.endpoint === 'source' ? dragEdge?.targetId : dragEdge?.sourceId;
  const fixedNode = fixedId ? byId.get(fixedId) : undefined;
  const previewPath = (() => {
    if (!connectionDrag || !activeGesture || !fixedNode) return null;
    const existing = activeGesture.kind === 'reconnect' ? routes.find(r => r.edge.id === activeGesture.edgeId) : undefined;
    const fixedPort = activeGesture.kind === 'create'
      ? portsFor(fixedNode).find(p => p.side === activeGesture.side)
      : activeGesture.endpoint === 'source' ? existing?.toPort : existing?.fromPort;
    if (!fixedPort) return null;
    const endBox: Box = dropTarget ? nodeBox(dropTarget.node) : { x: connectionDrag.x - 1, y: connectionDrag.y - 1, width: 2, height: 2 };
    const endSide = dropTarget?.port.side ?? nearestDiagramSide(endBox, fixedPort.x, fixedPort.y);
    const endT = dropTarget?.port.t ?? .5;
    const routed = routeBetween({ box: nodeBox(fixedNode), t: fixedPort.t, sides: [fixedPort.side] }, { box: endBox, t: endT, sides: [endSide] }, nodes.map(nodeBox), {
      style: 'orthogonal', clearance: 12, stub: 22, radius: 8, strictObstacles: true,
      occupied: routes.filter(r => r.edge.id !== dragEdge?.id).map(r => r.route.points),
    });
    if (routed) return routed.d;
    const end = dropTarget?.port ?? connectionDrag;
    const mid = (fixedPort.x + end.x) / 2;
    return routePolyline([fixedPort, { x: mid, y: fixedPort.y }, { x: mid, y: end.y }, end], 'orthogonal', 8).d;
  })();
  const activeIds = new Set(activeNodeIds ?? nodes.filter(node => node.active || node.status === 'running').map(node => node.id));
  const followTargets = JSON.stringify(nodes.filter(node => activeIds.has(node.id)).map(node => ({ ...nodeBox(node) })));
  const selectedNode = byId.get(selected ?? '');
  const inspectorHelpers: DiagramFlowInspectorHelpers | undefined = selectedNode ? {
    readOnly: editDisabled || nodeDisabled(selectedNode),
    updateNode: patch => !editDisabled && !nodeDisabled(selectedNode) && commit({ type: 'update-node', node: { ...selectedNode, ...patch, id: selectedNode.id } }),
    close: () => setSelected(null),
    centerOnNode: () => {
      pauseFollowing();
      const view = viewport.current;
      if (!view) return;
      const dimensions = nodeSize(selectedNode);
      view.scrollLeft = (selectedNode.position.x + offsetX + dimensions.width / 2) * zoom - view.clientWidth / 2;
      view.scrollTop = (selectedNode.position.y + offsetY + dimensions.height / 2) * zoom - view.clientHeight / 2;
    },
  } : undefined;
  const selectedConnection = graph.connections.find(edge => edge.id === selectedEdge);
  const selectedGroup = graph.groups?.find(group => group.id === selectedGroupId);
  const inspectorConnection = editDisabled ? undefined : selectedConnection;
  const deleteSelectedConnection = () => {
    if (editDisabled || !selectedConnection) return false;
    const removed = commit({ type: 'remove-connection', id: selectedConnection.id });
    if (removed) setSelectedEdge(null);
    return removed;
  };
  const connectionInspectorHelpers: DiagramFlowConnectionInspectorHelpers | undefined = inspectorConnection ? {
    readOnly: editDisabled,
    updateConnection: patch => !editDisabled && commit({ type: 'update-connection', connection: { ...inspectorConnection, ...patch, id: inspectorConnection.id } }),
    deleteConnection: deleteSelectedConnection,
    close: () => setSelectedEdge(null),
  } : undefined;
  const activateNode = (node: DiagramFlowNode) => {
    if (locked) return;
    if (suppressClick.current) { suppressClick.current = false; return; }
    onNodeClick?.(node);
    if (connecting) finishConnection(connecting, node.id);
    else { setSelected(node.id); setSelectedEdge(null); setSelectedGroupId(null); setRevealRequest(value => value + 1); }
  };
  const fitDiagram = () => {
    const view = viewport.current;
    if (!view || !nodes.length || !view.clientWidth || !view.clientHeight) return;
    const boxes = [...nodes.map(nodeBox), ...captions.values(), ...groupBoxes.map(group => group.box)];
    const minX = Math.min(...boxes.map(box => box.x)), minY = Math.min(...boxes.map(box => box.y));
    const maxX = Math.max(...boxes.map(box => box.x + box.width)), maxY = Math.max(...boxes.map(box => box.y + box.height));
    const next = Math.max(.1, Math.min(2, (view.clientWidth - 64) / (maxX - minX), (view.clientHeight - 64) / (maxY - minY)));
    const target = { left: Math.max(0, (minX + maxX) * next / 2 - view.clientWidth / 2), top: Math.max(0, (minY + maxY) * next / 2 - view.clientHeight / 2) };
    if (next === zoomRef.current) { view.scrollLeft = target.left; view.scrollTop = target.top; }
    else { pendingZoomScroll.current = target; zoomRef.current = next; setZoom(next); }
  };
  const fitRef = useRef(fitDiagram);
  fitRef.current = fitDiagram;
  useLayoutEffect(() => {
    if (!fitOnLoad || initialFitDone.current || manuallyNavigated.current || !nodes.length || !viewportSize.width || !viewportSize.height || locked) return;
    initialFitDone.current = true;
    fitRef.current();
  }, [fitOnLoad, nodes.length, viewportSize.width, viewportSize.height, locked]);
  useLayoutEffect(() => {
    const view = viewport.current;
    const boxes = JSON.parse(followTargets) as Box[];
    if (follow !== 'following' || locked || !view || !boxes.length || !viewportSize.width || !viewportSize.height) return;
    const left = Math.min(...boxes.map(box => box.x)), right = Math.max(...boxes.map(box => box.x + box.width));
    const top = Math.min(...boxes.map(box => box.y)), bottom = Math.max(...boxes.map(box => box.y + box.height));
    view.scrollLeft = Math.max(0, (left + right) * zoom / 2 - view.clientWidth / 2);
    view.scrollTop = Math.max(0, (top + bottom) * zoom / 2 - view.clientHeight / 2);
  }, [follow, followTargets, viewportSize.width, viewportSize.height, zoom, locked]);
  // The inspector animates its column for 240ms. Reveal the selection after
  // the viewport has finished resizing, and use the latest measured geometry.
  const revealSelection = useRef<(() => void) | undefined>(undefined);
  revealSelection.current = selectedNode ? () => {
    const view = viewport.current;
    if (!view || !view.clientWidth || !view.clientHeight) return;
    const box = nodeBox(selectedNode);
    const margin = 16;
    const left = box.x * zoom, right = (box.x + box.width) * zoom;
    const top = box.y * zoom, bottom = (box.y + box.height) * zoom;
    const outside = left < view.scrollLeft + margin || right > view.scrollLeft + view.clientWidth - margin || top < view.scrollTop + margin || bottom > view.scrollTop + view.clientHeight - margin;
    const center = () => {
      view.scrollLeft = Math.max(0, (box.x + box.width / 2) * zoom - view.clientWidth / 2);
      view.scrollTop = Math.max(0, (box.y + box.height / 2) * zoom - view.clientHeight / 2);
    };
    if (autoCenterSelected) { center(); return; }
    if (centerReveal.current === selectedNode.id) {
      // The drop spot was chosen by hand, so a node that is fully visible
      // with room to chain another node on its right stays exactly there.
      // Otherwise center it — centering guarantees the room around it.
      centerReveal.current = null;
      if (outside || view.scrollLeft + view.clientWidth - right < (WIDTH + 48) * zoom) center();
      return;
    }
    if (!outside) return;
    if (left < view.scrollLeft + margin) view.scrollLeft = Math.max(0, left - margin);
    else if (right > view.scrollLeft + view.clientWidth - margin) {
      // Reveal-on-selection usually fires when the inspector column opens and
      // slides over the node. Do not stop at merely visible: keep panning
      // until a whole node plus margin fits on its right, the same promise
      // the drag-created centering makes.
      view.scrollLeft = Math.max(0, right - view.clientWidth + margin + (WIDTH + 48) * zoom);
    }
    if (top < view.scrollTop + margin) view.scrollTop = Math.max(0, top - margin);
    else if (bottom > view.scrollTop + view.clientHeight - margin) view.scrollTop = Math.max(0, bottom - view.clientHeight + margin);
  } : undefined;
  const inspectorOpen = !!showInspector && !!(loading || selectedNode || inspectorConnection || selectedGroup);
  const closeDiagramInspector = () => { setSelected(null); setSelectedEdge(null); setSelectedGroupId(null); };
  useEffect(() => {
    if (!inspectorOpen || !autoFitOnInspector || locked) return;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const navigation = navigationVersion.current;
    const timer = setTimeout(() => { if (navigation === navigationVersion.current) fitRef.current(); }, reduced ? 0 : 260);
    return () => clearTimeout(timer);
  }, [inspectorOpen, autoFitOnInspector, locked]);
  useEffect(() => {
    const shouldReveal = !!selectedNode && autoRevealSelected && (inspector || followRef.current === 'following');
    if (locked || !shouldReveal) return;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const navigation = navigationVersion.current;
    const timer = setTimeout(() => { if (navigation === navigationVersion.current) revealSelection.current?.(); }, (inspector && !reduced ? 260 : 0) + (inspectorOpen && autoFitOnInspector ? 30 : 0));
    return () => clearTimeout(timer);
  }, [selectedNode?.id, revealRequest, inspector, inspectorOpen, autoRevealSelected, autoCenterSelected, autoFitOnInspector, locked, viewportSize.width, viewportSize.height]);
  return <div ref={inspectorLayout} role="presentation" onKeyDown={event => {
    if (event.defaultPrevented || event.repeat || editDisabled || !selectedConnection || (event.key !== 'Delete' && event.key !== 'Backspace') || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof Element && (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))) return;
    event.preventDefault();
    deleteSelectedConnection();
  }} className={['cj-diagram-flow', showInspector && 'cj-network-graph', loading && 'w-full', fullHeight && 'cj-network-graph--full-height', inspectorResize.dragging && 'cj-inspector-resizing', inspectorOpen && 'cj-network-graph--inspector-open', showInspector && inspectorStacked && 'cj-network-graph--stacked'].filter(Boolean).join(' ')} style={showInspector ? { '--cj-network-graph-inspector-width': `${inspectorResize.width}px` } as React.CSSProperties : undefined}>
    <div className="cj-network-graph__main">
    <Panel {...surfaceProps} ref={root} aria-label={surfaceProps['aria-label'] ?? t('kit.diagramFlow.name')} data-diagram-flow aria-busy={loading || undefined} variant={variant} tone={tone} padding={padding} clickable={false} scrollable={false} flexBody={fullHeight || undefined} className={`overflow-hidden ${loading ? 'w-full' : ''} ${fullHeight ? 'h-full min-h-0' : ''} ${className ?? ''}`} style={style}>
    <style>{`[data-diagram-terminal]{border-color:transparent!important;outline:none!important;box-shadow:none!important}[data-diagram-flow]{--diagram-caption-fill:var(--color-neutral-100,#f5f5f5);--diagram-caption-text:var(--color-neutral-700,#404040)} .dark [data-diagram-flow]{--diagram-caption-fill:var(--color-neutral-800,#262626);--diagram-caption-text:var(--color-neutral-100,#f5f5f5)} [data-diagram-terminal][data-hovered][data-tinted]{--ui-surface-color:var(--terminal-light-color);--ui-surface-alpha:var(--terminal-light-alpha)} [data-diagram-terminal][data-hovered][data-tinted]:not(.ui-surface-fill){background-color:var(--terminal-hover-light)} [data-diagram-terminal][data-hovered][data-hover-rim]{border-color:var(--terminal-rim-light)} .dark [data-diagram-terminal][data-hovered][data-hover-rim]{border-color:var(--terminal-rim-dark)} .dark [data-diagram-terminal][data-hovered][data-tinted]{--ui-surface-color:var(--terminal-dark-color);--ui-surface-alpha:var(--terminal-dark-alpha)} .dark [data-diagram-terminal][data-hovered][data-tinted]:not(.ui-surface-fill){background-color:var(--terminal-hover-dark)} [data-diagram-terminal][data-hovered]:not([data-tinted]) [data-terminal-hover-overlay]{background-color:rgb(0 0 0 / .045)} .dark [data-diagram-terminal][data-hovered]:not([data-tinted]) [data-terminal-hover-overlay]{background-color:rgb(255 255 255 / .1)} [data-diagram-terminal-dot][data-contrast]{fill:var(--diagram-contrast-light)} .dark [data-diagram-terminal-dot][data-contrast]{fill:var(--diagram-contrast-dark)}`}</style>
    {loading ? <><span role="status" className="sr-only">{t('kit.networkGraph.loading')}</span><DiagramSkeleton height={height} fullHeight={fullHeight} /></> : <div className={`relative ${fullHeight ? 'flex-1 min-h-0' : ''}`}><div role="status" className={errors.length || notice || routes.length < graph.connections.length ? 'absolute left-3 top-3 z-30 max-w-[calc(100%-1.5rem)] rounded-md border border-neutral-300 bg-white/95 px-3 py-2 text-xs text-neutral-700 shadow-sm dark:border-neutral-600 dark:bg-neutral-900/95 dark:text-neutral-200' : 'sr-only'}>{errors.length ? t('kit.diagramFlow.invalid', { errors: errors.join('; ') }) : notice || (routes.length < graph.connections.length ? t('kit.diagramFlow.unroutable') : connecting ? t('kit.diagramFlow.chooseTarget') : t('kit.diagramFlow.instructions'))}</div><ScrollArea onPointerDownCapture={event => { if (event.target instanceof Element && event.target.closest('[data-slot="scrollarea-scrollbar"]')) pauseFollowing(); }} viewportRef={viewport} viewportClassName="!overflow-hidden" gutter={false} contentClassName="block" style={{ height: fullHeight ? '100%' : height }}><div style={{ width: visibleCanvasWidth * zoom, height: visibleCanvasHeight * zoom, position: 'relative' }}>
      <div ref={canvas} style={{ position: 'absolute', width: visibleCanvasWidth, height: visibleCanvasHeight, transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
        {grid !== false && <GridBackground data-diagram-grid aria-hidden="true" pattern="dots" lineColor={gridLineColor} dotSize={.7} opacity={.7} {...(typeof grid === 'object' ? grid : {})} size={spacing} style={{ inset: 'auto', left: (offsetX % spacing) - spacing, top: (offsetY % spacing) - spacing, right: 0, bottom: 0 }} />}
        <button type="button" tabIndex={-1} aria-label={t('kit.diagramFlow.clear')} disabled={locked}
          onPointerDown={event => { const view = viewport.current; if (locked || event.button !== 0 || !view || pan.current) return; event.currentTarget.setPointerCapture(event.pointerId); pan.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: view.scrollLeft, top: view.scrollTop, moved: false }; }}
          onPointerMove={event => { const current = pan.current, view = viewport.current; if (!current || current.pointerId !== event.pointerId || !view || locked) return; const dx = event.clientX - current.x, dy = event.clientY - current.y; if (!current.moved && Math.hypot(dx, dy) <= 4) return; current.moved = true; pauseFollowing(); setPanning(true); view.scrollLeft = current.left - dx; view.scrollTop = current.top - dy; }}
          onPointerUp={event => { const current = pan.current; if (!current || current.pointerId !== event.pointerId) return; pan.current = null; setPanning(false); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); if (current.moved) { suppressPanClick.current = true; setTimeout(() => { suppressPanClick.current = false; }, 0); } }}
          onPointerCancel={() => { pan.current = null; setPanning(false); }} onLostPointerCapture={() => { pan.current = null; setPanning(false); }}
          onClick={() => { if (suppressPanClick.current) { suppressPanClick.current = false; return; } setSelected(null); setSelectedEdge(null); setSelectedGroupId(null); setConnecting(null); setNotice(''); }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, padding: 0, background: 'transparent', cursor: panning ? 'grabbing' : 'default', touchAction: locked ? 'auto' : 'none' }} />
        {groupBoxes.map(({ group, box }) => <div key={group.id} data-diagram-group={group.id} data-selected={selectedGroupId === group.id || undefined} style={{ position: 'absolute', left: box.x, top: box.y, width: box.width, height: box.height, borderRadius: 16, border: `1px solid color-mix(in srgb, var(--color-${group.tone ?? 'violet'}-500) ${selectedGroupId === group.id ? 100 : 45}%, transparent)`, boxShadow: selectedGroupId === group.id ? `inset 0 0 0 1px var(--color-${group.tone ?? 'violet'}-500)` : undefined, background: `color-mix(in srgb, var(--color-${group.tone ?? 'violet'}-500) ${selectedGroupId === group.id ? 15 : 9}%, transparent)`, pointerEvents: 'none' }}>
          <button type="button" data-diagram-group-handle={group.id} disabled={locked || (readOnly && !inspector)} aria-label={group.title || t('kit.diagramFlow.groupInspector')} aria-pressed={selectedGroupId === group.id} style={{ position: 'absolute', left: 12, top: 8, maxWidth: 'calc(100% - 24px)', padding: '4px 8px', border: 0, borderRadius: 6, color: `var(--color-${group.tone ?? 'violet'}-500)`, background: 'transparent', fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', pointerEvents: locked || (readOnly && !inspector) ? 'none' : 'auto', cursor: editDisabled ? 'pointer' : 'grab', touchAction: 'none' }}
            onClick={() => { if (suppressClick.current) { suppressClick.current = false; return; } if (locked) return; setSelectedGroupId(group.id); setSelected(null); setSelectedEdge(null); }}
            onPointerDown={event => { if (editDisabled || event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId); groupDrag.current = { id: group.id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false }; }}
            onPointerMove={event => { const current = groupDrag.current; if (!current || current.id !== group.id || current.pointerId !== event.pointerId) return; const x = (event.clientX - current.x) / zoom, y = (event.clientY - current.y) / zoom; if (!current.moved && Math.hypot(x, y) < 4) return; current.moved = true; setGroupPreview({ id: group.id, x: snap(x), y: snap(y) }); }}
            onPointerUp={event => { const current = groupDrag.current; if (!current || current.id !== group.id || current.pointerId !== event.pointerId) return; groupDrag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); if (current.moved) { suppressClick.current = true; setTimeout(() => { suppressClick.current = false; }, 0); moveGroup(group.id, { x: snap((event.clientX - current.x) / zoom), y: snap((event.clientY - current.y) / zoom) }); } setGroupPreview(null); }}
            onPointerCancel={() => { groupDrag.current = null; setGroupPreview(null); }}
            onLostPointerCapture={() => { groupDrag.current = null; setGroupPreview(null); }}
            onKeyDown={event => { const delta: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; const direction = delta[event.key]; if (!editDisabled && direction) { event.preventDefault(); moveGroup(group.id, { x: direction[0] * spacing, y: direction[1] * spacing }); } }}>{group.title || t('kit.diagramFlow.groupInspector')}</button>
        </div>)}
        <svg aria-label={t('kit.diagramFlow.connections')} style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
          <defs><marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" /></marker></defs>
          {routes.map(({ edge, route }) => <g key={edge.id}>
            {selectedEdge === edge.id && <path d={route.d} fill="none" stroke="#60a5fa" strokeWidth="8" opacity=".35" pointerEvents="none" />}
            <path d={route.d} fill="none" stroke="transparent" strokeWidth="12" pointerEvents="stroke" style={{ outline: 'none', cursor: 'pointer' }} tabIndex={locked ? -1 : 0} role="button" aria-label={t('kit.diagramFlow.edgeLabel', { outcome: t(`kit.diagramFlow.${edge.outcome}`).toLocaleLowerCase(), source: byId.get((edge.direction ?? connectorDirection) === 'left' ? edge.targetId : edge.sourceId)?.title ?? ((edge.direction ?? connectorDirection) === 'left' ? edge.targetId : edge.sourceId), target: byId.get((edge.direction ?? connectorDirection) === 'left' ? edge.sourceId : edge.targetId)?.title ?? ((edge.direction ?? connectorDirection) === 'left' ? edge.sourceId : edge.targetId), label: `${edge.label || edge.conditionLabel ? `, ${edge.label || edge.conditionLabel}` : ''}${(edge.direction ?? connectorDirection) === 'both' ? `, ${t('kit.diagramFlow.directionBoth')}` : ''}` })} onClick={event => { if (locked) return; event.currentTarget.focus(); setSelectedEdge(edge.id); setSelected(null); setSelectedGroupId(null); onConnectionClick?.(edge); }} onKeyDown={e => { if (locked) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedEdge(edge.id); setSelected(null); setSelectedGroupId(null); onConnectionClick?.(edge); } else if (!editDisabled && selectedEdge === edge.id && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); commit({ type: 'remove-connection', id: edge.id }); setSelectedEdge(null); } }} onDoubleClick={() => { if (!locked) onConnectionEdit?.(edge); }} />
            <path d={route.d} fill="none" stroke={connectionColor(edge, 600)} strokeWidth={selectedEdge === edge.id ? 3 : 2} strokeDasharray={edge.outcome === 'failure' || edge.outcome === 'loop' ? '6 4' : undefined} markerStart={terminalShapes(edge.connectorStyle ?? connectorStyle, edge.direction ?? connectorDirection).sourceArrow ? `url(#${uid}-arrow)` : undefined} markerEnd={terminalShapes(edge.connectorStyle ?? connectorStyle, edge.direction ?? connectorDirection).targetArrow ? `url(#${uid}-arrow)` : undefined} pointerEvents="none" />
            {edge.animated && animated && (edge.direction ?? connectorDirection) !== 'left' && <FlowDot edge={edge} route={route} group={dotGroups.get(edge.sourceId) ?? []} speed={dotSpeed} interval={dotInterval} direction="right" />}
            {edge.animated && animated && (edge.direction ?? connectorDirection) !== 'right' && <FlowDot edge={edge} route={route} group={dotGroups.get(edge.targetId) ?? []} speed={dotSpeed} interval={dotInterval} direction="left" />}
          </g>)}
          {routes.map(({ edge }) => { const caption = captions.get(edge.id); if (!caption) return null; const colors = captionColors(edge.labelBackgroundColor); return <g key={`caption-${edge.id}`} data-diagram-caption={edge.id}>
            <title>{edge.label || edge.conditionLabel}</title>
            {(caption.anchor.x !== caption.attachment.x || caption.anchor.y !== caption.attachment.y) && <line data-diagram-caption-leader x1={caption.anchor.x} y1={caption.anchor.y} x2={caption.attachment.x} y2={caption.attachment.y} stroke={connectionColor(edge, 600)} strokeWidth={1.5} pointerEvents="none" />}
            <rect x={caption.x} y={caption.y} width={caption.width} height={caption.height} rx={5} className="stroke-neutral-300 dark:stroke-neutral-600" strokeWidth={1} pointerEvents="all" tabIndex={-1} style={{ cursor: 'pointer', fill: colors?.background ?? 'var(--diagram-caption-fill, #f5f5f5)', ...(colors ? { stroke: colors.text, strokeOpacity: .45 } : {}) }} onClick={event => { if (locked) return; event.currentTarget.focus(); setSelectedEdge(edge.id); setSelected(null); setSelectedGroupId(null); onConnectionClick?.(edge); }} onDoubleClick={() => { if (!locked) onConnectionEdit?.(edge); }} />
            <text x={caption.x + caption.width / 2} y={caption.y + 4 + caption.lineHeight / 2} textAnchor="middle" dominantBaseline="central" className="text-[10px]" style={{ fill: colors?.text ?? 'var(--diagram-caption-text, #404040)' }} pointerEvents="none">{caption.lines.map((line, i) => <tspan key={i} x={caption.x + caption.width / 2} dy={i === 0 ? 0 : caption.lineHeight}>{line}</tspan>)}</text>
          </g>; })}
          {previewPath && <path data-diagram-connection-preview d={previewPath} stroke="#3b82f6" strokeWidth="2" strokeDasharray="5 4" fill="none" pointerEvents="none" />}
          {createPreview && <rect data-diagram-create-preview x={createPreview.node.position.x + offsetX} y={createPreview.node.position.y + offsetY} width={createPreview.size.width} height={createPreview.size.height} rx={12} fill={createPreview.blocked ? '#f43f5e' : '#3b82f6'} fillOpacity="0.1" stroke={createPreview.blocked ? '#f43f5e' : '#3b82f6'} strokeWidth={2} strokeDasharray="6 5" pointerEvents="none" />}
        </svg>
        <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}><defs>
          {nodes.map((node, index) => { const ports = bulbPorts.get(node.id); if (!ports?.length) return null; const box = nodeBox(node); return <mask key={node.id} id={maskId(index)} maskUnits="userSpaceOnUse" x={0} y={0} width={box.width} height={box.height}>
            <rect width={box.width} height={box.height} fill="white" />
            {ports.map((port, i) => { const x = port.x - box.x, y = port.y - box.y; return <rect key={i} fill="black" x={port.side === 'right' ? box.width - TERMINAL_NOTCH_DEPTH : port.side === 'left' ? 0 : x - TERMINAL_NOTCH_HALF_LENGTH} y={port.side === 'bottom' ? box.height - TERMINAL_NOTCH_DEPTH : port.side === 'top' ? 0 : y - TERMINAL_NOTCH_HALF_LENGTH} width={port.side === 'left' || port.side === 'right' ? TERMINAL_NOTCH_DEPTH : TERMINAL_NOTCH_HALF_LENGTH * 2} height={port.side === 'top' || port.side === 'bottom' ? TERMINAL_NOTCH_DEPTH : TERMINAL_NOTCH_HALF_LENGTH * 2} />; })}
          </mask>; })}
        </defs></svg>
        {routes.flatMap(({ edge, fromPort, toPort }) => ([{ port: fromPort, node: byId.get(edge.sourceId), endpoint: 'source' }, { port: toPort, node: byId.get(edge.targetId), endpoint: 'target' }] as const).filter(({ endpoint }) => { const shapes = terminalShapes(edge.connectorStyle ?? connectorStyle, edge.direction ?? connectorDirection); return endpoint === 'source' ? shapes.sourceBulb : shapes.targetBulb; }).map(({ port, node, endpoint }) => {
          if (!node) return null;
          const panel = { variant: 'outlined' as const, ...nodePanelProps, ...(node.tone ? { tone: node.tone } : {}), ...node.panelProps };
          const hoverEnabled = panel.hoverable !== false && !nodeDisabled(node);
          const hovered = hoveredNode.current === node.id && hoverEnabled;
          const hue = panel.hoverColor ?? (selected === node.id ? panel.activeTone : undefined) ?? (panel.tone === 'none' ? undefined : panel.tone);
          const [light, dark] = terminalHoverColors(panel.variant, hue ?? 'none');
          const [rimLight, rimDark] = terminalHoverColors(panel.variant, hue ?? 'none', 'rim');
          return <Panel key={`${edge.id}-${endpoint}`} data-diagram-terminal={endpoint} data-diagram-terminal-node={node.id} data-hover-enabled={hoverEnabled || undefined} data-hovered={hovered || undefined} data-tinted={hue ? true : undefined} data-hover-rim={rimLight && rimDark ? true : undefined} aria-hidden="true" variant={panel.variant} tone={panel.tone} active={!!panel.active || selected === node.id || dropTarget?.node.id === node.id} activeTone={panel.activeTone} borderColor={panel.borderColor} backgroundColor={panel.backgroundColor} transparency={panel.transparency} glassOpacity={panel.glassOpacity} vibrancy={panel.vibrancy} specularMode={panel.specularMode} raisedSurface={panel.raisedSurface} padding="none" clickable={false} hoverable={false} className="!rounded-full transition-colors duration-200" style={{ position: 'absolute', left: port.x - 7, top: port.y - 7, width: 14, height: 14, pointerEvents: 'none', zIndex: 0, borderRadius: '50%', '--terminal-hover-light': light?.paint, '--terminal-hover-dark': dark?.paint, '--terminal-light-color': light?.color, '--terminal-light-alpha': light?.alpha, '--terminal-dark-color': dark?.color, '--terminal-dark-alpha': dark?.alpha, '--terminal-rim-light': rimLight?.paint, '--terminal-rim-dark': rimDark?.paint } as React.CSSProperties}><span data-terminal-hover-overlay aria-hidden="true" className="transition-colors duration-200" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none' }} /></Panel>;
        }))}
        {nodes.map((node, index) => { const panel = { variant: 'outlined' as const, padding: 'sm' as const, ...nodePanelProps, ...(node.tone ? { tone: node.tone } : {}), ...node.panelProps }; const dimensions = nodeSize(node); const renderedBody = renderNodeBody?.(node); const customBody = renderedBody === undefined ? node.body : renderedBody; const hasCustomBody = customBody !== null && customBody !== undefined && customBody !== false; const isActive = activeIds.has(node.id); const flowNode: ConnectionFlowNode = { ...node, active: isActive }; const stepperReadOnly = node.dotStepper?.readOnly ?? !(node.dotStepper?.onStepSelect || node.dotStepper?.renderActiveContent); const hasControls = hasCustomBody || (!!node.dotStepper && !stepperReadOnly) || (node.items?.length ?? 0) > (node.maxItems ?? maxVisibleItems) || expanded.has(node.id); const laid: LaidOutNode = { id: node.id, node: flowNode, outline: '', x: node.position.x, y: node.position.y, ...dimensions, anchorY: dimensions.height / 2, column: 0, depth: 0, tone: nodeTone(flowNode), scrollable: true }; return <Panel key={node.id} {...panel} disabled={nodeDisabled(node)} clickable={hasControls ? false : panel.clickable} role={hasControls ? 'group' : undefined} tabIndex={hasControls ? (nodeDisabled(node) ? -1 : 0) : undefined} data-diagram-node={node.id} data-diagram-active={isActive || undefined} aria-current={isActive ? 'step' : undefined} aria-label={t('kit.diagramFlow.nodeLabel', { title: node.title, status: t(STATUS_KEYS[node.status ?? 'pending']), join: node.join === 'all' ? `, ${t(node.joinReady ? 'kit.diagramFlow.joinReady' : 'kit.diagramFlow.joinWaiting').toLocaleLowerCase()}` : '' })} aria-pressed={hasControls ? undefined : selected === node.id} active={!!panel.active || selected === node.id || dropTarget?.node.id === node.id} onPointerEnter={() => setHoveredNode(node.id)} onPointerLeave={event => { if (!(event.relatedTarget instanceof Element) || event.relatedTarget.getAttribute('data-diagram-port-node') !== node.id) setHoveredNode(null); }} onFocus={() => setHoveredNode(node.id)} onBlur={event => { if (!(event.relatedTarget instanceof Element) || event.relatedTarget.getAttribute('data-diagram-port-node') !== node.id) setHoveredNode(null); }} onClick={() => activateNode(node)} onDoubleClick={() => { if (!locked) onNodeEdit?.(node); }}
          onPointerDown={event => { if (editDisabled || connecting || event.button !== 0 || (event.target instanceof Element && event.target.closest('button, a, input, select, textarea, [data-no-drag]'))) return; event.currentTarget.setPointerCapture(event.pointerId); drag.current = { id: node.id, x: event.clientX, y: event.clientY, original: node.position, moved: false }; }}
          onPointerMove={event => { const d = drag.current; if (!d || d.id !== node.id) return; const dx = (event.clientX - d.x) / zoom, dy = (event.clientY - d.y) / zoom; if (Math.hypot(dx, dy) < 4 && !d.moved) return; d.moved = true; setPreview({ id: node.id, x: snap(d.original.x + dx), y: snap(d.original.y + dy) }); }}
          onPointerUp={event => { const d = drag.current; drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); if (d?.moved) { suppressClick.current = true; setTimeout(() => { suppressClick.current = false; }, 0); move(node.id, { x: snap(d.original.x + (event.clientX - d.x) / zoom), y: snap(d.original.y + (event.clientY - d.y) / zoom) }); } setPreview(null); }}
          onKeyDown={event => { if (event.target !== event.currentTarget) return; if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.currentTarget.click(); return; } if (editDisabled || connecting) return; const delta: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; const direction = delta[event.key]; if (direction) { event.preventDefault(); move(node.id, { x: snap(node.position.x + direction[0] * spacing), y: snap(node.position.y + direction[1] * spacing) }); } }}
          onPointerCancel={() => { drag.current = null; setPreview(null); }}
          className={`text-left ${dropTarget?.node.id === node.id ? 'ring-4 ring-blue-400/60 ring-offset-2' : ''} ${panel.className ?? ''}`}
          style={{ ...panel.style, ...(isActive && selected !== node.id ? { boxShadow: 'inset 0 0 0 2px var(--color-blue-500, #3b82f6)' } : {}), position: 'absolute', left: node.position.x + offsetX, top: node.position.y + offsetY, ...nodeSize(node), ...(bulbPorts.has(node.id) ? { maskImage: `url(#${maskId(index)})`, WebkitMaskImage: `url(#${maskId(index)})` } : {}), touchAction: 'none' }}>
          {hasControls && <button type="button" disabled={nodeDisabled(node)} className="sr-only focus:not-sr-only" onClick={event => { event.stopPropagation(); activateNode(node); }}>{t('kit.diagramFlow.selectNode', { title: node.title })}</button>}
          <div className="flex h-full min-h-0 gap-2 overflow-y-auto">
            <div className="min-w-0 flex-1"><ConnectionFlowNodeBody node={laid} metrics={NODE_METRICS[size]} options={layoutOptions} scrollable expanded={expanded} moreLabel={count => t('kit.diagramFlow.more', { count })} lessLabel={t('kit.diagramFlow.less')} onToggleExpanded={id => setExpanded(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; })} showProgress={(node.progressType ?? progressType) === 'bar'} headerGlyph={node.imgIcon ? <img data-diagram-node-icon={node.id} src={node.imgIcon} alt="" aria-hidden="true" className="shrink-0 object-contain" style={{ width: NODE_METRICS[size].glyph, height: NODE_METRICS[size].glyph }} /> : node.emoji ? <span data-diagram-node-icon={node.id} aria-hidden="true" className="flex shrink-0 items-center justify-center" style={{ width: NODE_METRICS[size].glyph, height: NODE_METRICS[size].glyph, fontSize: NODE_METRICS[size].glyph, lineHeight: 1 }}>{node.emoji}</span> : undefined} />{node.dotStepper && <div data-no-drag data-diagram-stepper={node.id} className="mt-2 w-full max-w-full overflow-x-auto"><DotStepper variant="none" {...node.dotStepper} fullWidth={node.dotStepper.fullWidth ?? true} readOnly={stepperReadOnly} aria-label={node.dotStepper['aria-label'] ?? t('kit.diagramFlow.nodeSteps', { title: node.title })} /></div>}{node.join === 'all' && <span className="text-xs text-neutral-500">{t(node.joinReady ? 'kit.diagramFlow.joinReady' : 'kit.diagramFlow.joinWaiting')}</span>}{hasCustomBody && <div data-no-drag data-diagram-node-body={node.id} className="mt-2 min-w-0">{customBody}</div>}</div>
            {(node.progressType ?? progressType) === 'spinner' && node.progress !== undefined && <ProgressSpinner size="xs" color={nodeTone(flowNode)} value={node.progress * 100} showValue={false} />}
          </div>
        </Panel>; })}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full" style={{ overflow: 'visible' }}>
          {routes.flatMap(({ edge, fromPort, toPort }) => [fromPort, toPort].flatMap((port, i) => {
            const shapes = terminalShapes(edge.connectorStyle ?? connectorStyle, edge.direction ?? connectorDirection);
            if (!(i ? shapes.targetBulb : shapes.sourceBulb)) return [];
            const node = byId.get(i ? edge.targetId : edge.sourceId);
            const panel = node ? { ...nodePanelProps, ...(node.tone ? { tone: node.tone } : {}), ...node.panelProps } : undefined;
            const hue = panel?.hoverColor ?? (node && selected === node.id ? panel?.activeTone : undefined) ?? panel?.tone;
            const edgeTone = edge.color ?? OUTCOME_COLOR[edge.outcome];
            const contrastEnabled = !!node && panel?.hoverable !== false && !nodeDisabled(node) && (hue === edgeTone || (!edge.color && ((edge.outcome === 'success' && hue === 'green') || (edge.outcome === 'failure' && hue === 'red') || (edge.outcome === 'unknown' && hue === 'gray'))));
            const matching = contrastEnabled && hoveredNode.current === node?.id;
            return [<path key={`${edge.id}-${i}-rim`} data-diagram-terminal-rim-node={node?.id} data-side={port.side} data-x={port.x} data-y={port.y} d={terminalArc(port, 1)} fill="none" stroke="currentColor" strokeWidth={1} strokeLinejoin="round" />, <circle key={`${edge.id}-${i}`} data-diagram-terminal-dot={i ? 'target' : 'source'} data-diagram-terminal-dot-node={node?.id} data-contrast-enabled={contrastEnabled || undefined} data-contrast={matching || undefined} data-outcome={edge.outcome} cx={port.x} cy={port.y} r={3} fill={connectionColor(edge, 500)} style={{ '--diagram-contrast-light': getTrueColorHex(edgeTone, 900), '--diagram-contrast-dark': getTrueColorHex(edgeTone, 100) } as React.CSSProperties} />];
          }))}
        </svg>
        {!editDisabled && selectedNode && !nodeDisabled(selectedNode) && (() => { const size = nodeSize(selectedNode); return <button type="button" data-diagram-resize={selectedNode.id} aria-label={t('kit.diagramFlow.resize', { title: selectedNode.title })} title={t('kit.diagramFlow.resizeHint')} className="absolute z-20 flex items-end justify-end rounded-sm border border-blue-500 bg-white text-blue-600 shadow focus-visible:outline focus-visible:outline-2 dark:bg-neutral-900" style={{ left: selectedNode.position.x + offsetX + size.width - 10, top: selectedNode.position.y + offsetY + size.height - 10, width: 20, height: 20, cursor: 'nwse-resize', touchAction: 'none' }}
          onPointerDown={event => { if (event.button !== 0) return; event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); resize.current = { id: selectedNode.id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, ...size }; }}
          onPointerMove={event => { const r = resize.current; if (!r || r.pointerId !== event.pointerId) return; setSizePreview({ id: r.id, width: Math.max(120, snap(r.width + (event.clientX - r.startX) / zoom)), height: Math.max(60, snap(r.height + (event.clientY - r.startY) / zoom)) }); }}
          onPointerUp={event => { const r = resize.current; if (!r || r.pointerId !== event.pointerId) return; resize.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); setSizePreview(null); if (Math.hypot(event.clientX - r.startX, event.clientY - r.startY) >= 4) resizeNode(r.id, r.width + (event.clientX - r.startX) / zoom, r.height + (event.clientY - r.startY) / zoom); }}
          onPointerCancel={() => { resize.current = null; setSizePreview(null); }} onLostPointerCapture={() => { resize.current = null; setSizePreview(null); }}
          onKeyDown={event => { const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; const delta = directions[event.key]; if (delta) { event.preventDefault(); resizeNode(selectedNode.id, size.width + delta[0] * spacing, size.height + delta[1] * spacing); } }}>
          <span aria-hidden="true" className="text-xs leading-none">◢</span></button>; })()}
        {dropTarget && <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full" style={{ overflow: 'visible' }}>{dropTarget.choices.map(port => <circle key={port.side} data-diagram-drop-side={port.side} cx={port.x} cy={port.y} r={port.side === dropTarget.port.side ? 8 : 5} fill={port.side === dropTarget.port.side ? '#3b82f6' : '#fff'} stroke="#3b82f6" strokeWidth="2" />)}</svg>}
        {!editDisabled && nodes.filter(node => !nodeDisabled(node)).flatMap(node => portsFor(node).map(port => <button key={`${node.id}-${port.side}`} type="button" data-diagram-port={port.side} data-diagram-port-node={node.id} aria-label={t('kit.diagramFlow.portLabel', { title: node.title, side: t(SIDE_KEYS[port.side]) })} title={t('kit.diagramFlow.portLabel', { title: node.title, side: t(SIDE_KEYS[port.side]) })} {...handleGesture({ kind: 'create', sourceId: node.id, outcome: 'unknown', side: port.side })} onPointerEnter={() => setHoveredNode(node.id)} onPointerLeave={event => { if (!(event.relatedTarget instanceof Element) || (event.relatedTarget.getAttribute('data-diagram-node') !== node.id && event.relatedTarget.getAttribute('data-diagram-port-node') !== node.id)) setHoveredNode(null); }} onFocus={() => setHoveredNode(node.id)} onBlur={event => { if (!(event.relatedTarget instanceof Element) || (event.relatedTarget.getAttribute('data-diagram-node') !== node.id && event.relatedTarget.getAttribute('data-diagram-port-node') !== node.id)) setHoveredNode(null); }} className="absolute rounded-full border-2 border-white bg-slate-500 shadow-md hover:bg-blue-500 focus-visible:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400" style={{ left: port.x - 8, top: port.y - 8, width: 16, height: 16, touchAction: 'none', opacity: hoveredNode.current === node.id || connectionDrag?.gesture.kind === 'create' && connectionDrag.gesture.sourceId === node.id ? 1 : 0, pointerEvents: hoveredNode.current === node.id ? 'auto' : 'none' }} />))}
        {!editDisabled && routes.filter(({ edge }) => edge.id === selectedEdge).flatMap(({ edge, route }) => (['source', 'target'] as const).map((endpoint, i) => { const point = i ? route.points[route.points.length - 1] : route.points[0]; return <button key={`${edge.id}-${endpoint}`} type="button" data-diagram-endpoint={endpoint} aria-label={t('kit.diagramFlow.endpointLabel', { endpoint: t(ENDPOINT_KEYS[endpoint]), outcome: t(`kit.diagramFlow.${edge.outcome}`).toLocaleLowerCase(), source: byId.get(edge.sourceId)?.title ?? edge.sourceId, target: byId.get(edge.targetId)?.title ?? edge.targetId })} title={t('kit.diagramFlow.endpointTitle', { endpoint: t(ENDPOINT_KEYS[endpoint]) })} {...handleGesture({ kind: 'reconnect', edgeId: edge.id, endpoint })} className="absolute rounded-full border-2 border-blue-600 bg-white shadow focus-visible:outline focus-visible:outline-2" style={{ left: point.x - 9, top: point.y - 9, width: 18, height: 18, touchAction: 'none' }} />; }))}
      </div>
    </div></ScrollArea>
    <DiagramFlowControls readOnly={editDisabled} locked={locked} canNode={!!selectedNode} canDelete={!!selected || !!selectedEdge} canUndo={!!history.past.length} canRedo={!!history.future.length} outcome={selectedConnection?.outcome} direction={selectedConnection ? selectedConnection.direction ?? connectorDirection : undefined} connectorStyle={selectedConnection ? selectedConnection.connectorStyle ?? connectorStyle : undefined} zoom={zoom} follow={follow} onFollow={() => { navigationVersion.current += 1; requestFollow(follow === 'following' ? 'paused' : 'following'); }}
      onAdd={() => add(undefined, false)} onBranch={() => selectedNode && add(selectedNode, false)} onChild={() => selectedNode && add(selectedNode, true)}
      onConnect={() => selectedNode && setConnecting({ kind: 'create', sourceId: selectedNode.id, outcome: 'unknown' })}
      onAlign={() => {
        const aligned = graph.nodes.map(n => ({ ...n, position: { x: snap(n.position.x), y: snap(n.position.y) } }));
        if (aligned.some((a, i) => aligned.some((b, j) => { const x = nodeSize(a), y = nodeSize(b); return i !== j && a.position.x < b.position.x + y.width + 16 && a.position.x + x.width + 16 > b.position.x && a.position.y < b.position.y + y.height + 16 && a.position.y + x.height + 16 > b.position.y; }))) { setNotice(t('kit.diagramFlow.overlapPosition')); return; }
        setNotice(''); commit({ type: 'replace', graph: { ...graph, nodes: aligned } });
      }}
      onUndo={() => travel('undo')} onRedo={() => travel('redo')}
      onDelete={() => { if (selectedEdge) commit({ type: 'remove-connection', id: selectedEdge }); else if (selected) commit({ type: 'remove-node', id: selected }); setSelected(null); setSelectedEdge(null); }}
      onOutcome={outcome => { if (selectedConnection) commit({ type: 'update-connection', connection: { ...selectedConnection, outcome } }); }}
      onDirection={direction => { if (selectedConnection) commit({ type: 'update-connection', connection: { ...selectedConnection, direction } }); }}
      onConnectorStyle={connectorStyle => { if (selectedConnection) commit({ type: 'update-connection', connection: { ...selectedConnection, connectorStyle } }); }}
      onFit={() => { pauseFollowing(); fitDiagram(); }} onReset={() => { pauseFollowing(); setSelected(null); setSelectedEdge(null); setSelectedGroupId(null); setConnecting(null); fitDiagram(); }} onZoomIn={() => { pauseFollowing(); setZoom(z => Math.min(2, z * 1.25)); }} onZoomOut={() => { pauseFollowing(); setZoom(z => Math.max(.1, z * .8)); }} />
    </div>}
    </Panel>
    </div>
    {showInspector && <aside className="cj-network-graph__inspector relative" aria-hidden={!inspectorOpen || undefined} inert={!inspectorOpen || undefined}>
      {inspectorResizable && inspectorOpen && !inspectorStacked && !locked && <InspectorResizeHandle resize={inspectorResize} tone={inspectorTone === 'auto' ? tone : inspectorTone} />}
      <div className="cj-network-graph__inspector-inner">
        <InspectorDock className="cj-network-graph__details" style={{ minHeight: inspectorStacked ? 240 : fullHeight ? 0 : height }}
          variant={inspectorVariant === 'auto' ? variant : inspectorVariant} tone={inspectorTone === 'auto' ? tone : inspectorTone} corner={surfaceProps.corner} glassOpacity={surfaceProps.glassOpacity} vibrancy={surfaceProps.vibrancy} specularMode={surfaceProps.specularMode}
          title={loading ? undefined : inspectorTitle ?? t('kit.networkGraph.inspector')}
          headerData={{ 'data-diagram-inspector-header': '' }}
          headerExtra={loading ? undefined : selectedNode && inspectorHelpers ? renderInspectorHeaderExtra?.(selectedNode) : inspectorConnection ? renderInspectorHeaderExtra?.(inspectorConnection) : undefined}
          onCenter={!loading && selectedNode && inspectorHelpers ? inspectorHelpers.centerOnNode : undefined}
          onClose={loading ? undefined : closeDiagramInspector}
          centerLabel={t('kit.networkGraph.centerOnNode')}
          closeLabel={t('kit.networkGraph.close')}
          padding={inspectorPadding === 'auto' ? DEFAULT_SURFACE_PADDING : inspectorPadding}
          actions={loading ? undefined : selectedGroup ? (!editDisabled ? <Button size="sm" fullWidth variant={inspectorButtonVariant} color={inspectorButtonTone} weight={inspectorButtonWeight} onClick={() => { if (commit({ type: 'remove-group', id: selectedGroup.id })) setSelectedGroupId(null); }}>{t('kit.diagramFlow.removeGroup')}</Button> : undefined) : selectedNode && inspectorHelpers ? (renderInspectorActions ? renderInspectorActions(selectedNode, inspectorHelpers) : undefined) : inspectorConnection && connectionInspectorHelpers ? (renderConnectionInspectorActions ? renderConnectionInspectorActions(inspectorConnection, connectionInspectorHelpers) : <Button size="sm" fullWidth variant={inspectorButtonVariant} color={inspectorButtonTone} weight={inspectorButtonWeight} onClick={connectionInspectorHelpers.deleteConnection}>{t('kit.diagramFlow.deleteConnection')}</Button>) : undefined}>
          {loading ? <DiagramInspectorSkeleton /> : <>{selectedGroup && (() => {
            const members = graph.nodes.filter(node => selectedGroup.nodeIds.includes(node.id));
            const x = members.length ? Math.min(...members.map(node => node.position.x)) : 0;
            const y = members.length ? Math.min(...members.map(node => node.position.y)) : 0;
            const update = (patch: Partial<typeof selectedGroup>) => !editDisabled && commit({ type: 'update-group', group: { ...selectedGroup, ...patch, id: selectedGroup.id } });
            return <>
                <h3>{t('kit.diagramFlow.groupInspector')}</h3>
                {readOnly && <p className="mb-3 text-xs text-neutral-500" role="status">{t('kit.diagramFlow.groupReadOnly')}</p>}
                <div className="grid gap-3 text-xs">
                  <label className="grid gap-1">{t('kit.diagramFlow.groupTitle')}<input aria-label={t('kit.diagramFlow.groupTitle')} value={selectedGroup.title} disabled={editDisabled} onChange={event => update({ title: event.target.value })} className="rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700" /></label>
                  <label className="grid gap-1">{t('kit.diagramFlow.groupColor')}<select aria-label={t('kit.diagramFlow.groupColor')} value={selectedGroup.tone ?? 'violet'} disabled={editDisabled} onChange={event => update({ tone: event.target.value as TrueColor })} className="rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700">{TRUE_COLORS.map(color => <option key={color} value={color}>{color}</option>)}</select></label>
                  <div className="grid grid-cols-2 gap-2">{([['x', x, 'groupX'], ['y', y, 'groupY']] as const).map(([axis, value, key]) => <label key={axis} className="grid gap-1">{t(`kit.diagramFlow.${key}`)}<input key={`${axis}-${value}`} aria-label={t(`kit.diagramFlow.${key}`)} type="number" step={spacing} defaultValue={value} disabled={editDisabled || !members.length} onBlur={event => { const target = event.currentTarget.valueAsNumber; if (Number.isFinite(target)) moveGroup(selectedGroup.id, { x: axis === 'x' ? snap(target - x) : 0, y: axis === 'y' ? snap(target - y) : 0 }); event.currentTarget.value = String(value); }} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} className="min-w-0 rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700" /></label>)}</div>
                  <p className="text-neutral-500">{t('kit.diagramFlow.groupMoveHint')}</p>
                  <fieldset className="grid gap-2 border-t border-neutral-300 pt-3 dark:border-neutral-700"><legend>{t('kit.diagramFlow.groupMembers')}</legend>{graph.nodes.map(node => { const checked = selectedGroup.nodeIds.includes(node.id); return <label key={node.id} className="flex items-center gap-2"><input type="checkbox" checked={checked} disabled={editDisabled || (checked && selectedGroup.nodeIds.length === 1)} title={checked && selectedGroup.nodeIds.length === 1 ? t('kit.diagramFlow.groupMinMember') : undefined} onChange={() => update({ nodeIds: checked ? selectedGroup.nodeIds.filter(id => id !== node.id) : [...selectedGroup.nodeIds, node.id] })} /><span>{node.title}</span></label>; })}</fieldset>
                </div>
            </>;
          })()}
          {selectedNode && inspectorHelpers && <>
              <h3>{selectedNode.title}</h3>
              <dl className="cj-network-graph__meta">
                <dt>{t('kit.networkGraph.nodeId')}</dt><dd><code>{selectedNode.id}</code></dd>
                <dt>{t('kit.networkGraph.connections')}</dt><dd>{graph.connections.filter(edge => edge.sourceId === selectedNode.id || edge.targetId === selectedNode.id).length}</dd>
              </dl>
              {renderInspectorBody ? renderInspectorBody(selectedNode, inspectorHelpers) : <div className="cj-network-graph__neighbors"><small>{t('kit.networkGraph.neighbors')}</small><div className="cj-network-graph__neighbor-rows">{graph.connections.filter(edge => edge.sourceId === selectedNode.id || edge.targetId === selectedNode.id).map(edge => { const neighbor = byId.get(edge.sourceId === selectedNode.id ? edge.targetId : edge.sourceId); return neighbor && <button key={edge.id} type="button" className="cj-network-graph__neighbor" onClick={() => setSelected(neighbor.id)}><i /><span>{neighbor.title}</span></button>; })}</div></div>}
          </>}
          {inspectorConnection && connectionInspectorHelpers && <>
              <h3>{t('kit.diagramFlow.connectionInspector')}</h3>
              <dl className="cj-network-graph__meta">
                <dt>{t('kit.networkGraph.nodeId')}</dt><dd><code>{inspectorConnection.id}</code></dd>
                <dt>{t('kit.diagramFlow.source')}</dt><dd>{byId.get(inspectorConnection.sourceId)?.title ?? inspectorConnection.sourceId}</dd>
                <dt>{t('kit.diagramFlow.target')}</dt><dd>{byId.get(inspectorConnection.targetId)?.title ?? inspectorConnection.targetId}</dd>
                <dt>{t('kit.diagramFlow.outcome')}</dt><dd>{t(`kit.diagramFlow.${inspectorConnection.outcome}`)}</dd>
              </dl>
              <div className="grid gap-3 border-t border-neutral-300 pt-3 text-xs dark:border-neutral-700">
                <label className="grid gap-1">{t('kit.diagramFlow.connectorColor')}<select aria-label={t('kit.diagramFlow.connectorColor')} value={inspectorConnection.color ?? ''} onChange={event => connectionInspectorHelpers.updateConnection({ color: (event.target.value || undefined) as TrueColor | undefined })} className="rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700"><option value="">{t('kit.diagramFlow.automaticColor')}</option>{TRUE_COLORS.map(color => <option key={color} value={color}>{color}</option>)}</select></label>
                <label className="grid gap-1">{t('kit.diagramFlow.labelBackgroundColor')}<select aria-label={t('kit.diagramFlow.labelBackgroundColor')} value={inspectorConnection.labelBackgroundColor ?? ''} onChange={event => connectionInspectorHelpers.updateConnection({ labelBackgroundColor: (event.target.value || undefined) as TrueColor | undefined })} className="rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700"><option value="">{t('kit.diagramFlow.automaticColor')}</option>{TRUE_COLORS.map(color => <option key={color} value={color}>{color}</option>)}</select></label>
              </div>
              {renderConnectionInspectorBody?.(inspectorConnection, connectionInspectorHelpers)}
          </>}</>}
        </InspectorDock>
      </div>
    </aside>}
  </div>;
}
