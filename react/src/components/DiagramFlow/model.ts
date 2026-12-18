import type { ReactNode } from 'react';
import type { PanelProps } from '../Panel';
import type { DotStepperProps } from '../DotStepper';
import type { PillProps } from '../Pill';
import type { ConnectionFlowItemProgress, ConnectionFlowNodeItem, ConnectionFlowProgressType } from '../../connectionFlow';
import { TRUE_COLORS, type TrueColor } from '../../theme/Theme';
import { DIAGRAM_FLOW_STATES, type DiagramFlowState } from './states';

/** Positions are expressed in canvas pixels and owned by the application. */
export interface DiagramFlowPosition { x: number; y: number }
export type DiagramFlowConnectorStyle = 'bulb' | 'arrow' | 'arrowbulb';
/** Directions are relative to source and target, irrespective of their positions. */
export type DiagramFlowDirection = 'left' | 'right' | 'both';
export type DiagramFlowOutcome = 'unknown' | 'success' | 'failure' | 'loop';
export type DiagramFlowSide = 'top' | 'right' | 'bottom' | 'left';
export type DiagramFlowStatus = 'pending' | 'running' | 'succeeded' | 'failed' | 'skipped';
/** Outline drawn around a node's content. 'card' is today's Panel surface.
 * Every other outline passes through the bounding box at each side's
 * midpoint, so connection attachment keeps working unchanged. */
export const DIAGRAM_FLOW_SHAPES = ['card', 'hexagon', 'cylinder', 'queue', 'cloud', 'actor', 'pill', 'diamond', 'document', 'folder', 'package', 'component', 'deployment', 'circle', 'parallelogram', 'stack'] as const;
export type DiagramFlowShape = typeof DIAGRAM_FLOW_SHAPES[number];
/** How a shape's interior is painted. 'solid' is today's wash; 'outline'
 * draws the stroke only; 'hatched' paints diagonal lines (a non-colour cue). */
export const DIAGRAM_FLOW_FILLS = ['solid', 'outline', 'hatched'] as const;
export type DiagramFlowFill = typeof DIAGRAM_FLOW_FILLS[number];
/** End decoration for a connection. Cap geometry lives in caps.tsx; colour follows the connector. */
export const DIAGRAM_FLOW_CAPS = ['none', 'arrow', 'open-arrow', 'bulb', 'diamond'] as const;
export type DiagramFlowCap = typeof DIAGRAM_FLOW_CAPS[number];
/** A named attachment point drawn as a chip on the node's border. A
 * connection that names a port is routed from and to that port's point. */
export interface DiagramFlowPort {
  id: string;
  side: DiagramFlowSide;
  /** 0–1 along the side. Ports without an offset auto-spread evenly and never overlap. */
  offset?: number;
  /** Accessible name; shown on hover and focus. */
  label?: string;
  /** Visual hint: 'in' filled, 'out' ring only, 'both' washed. @default 'both' */
  kind?: 'in' | 'out' | 'both';
  tone?: TrueColor;
  data?: unknown;
}
/** A small pill on a node's corner: provenance (computed, agent, person), 'legacy', counts. */
export interface DiagramFlowBadge {
  label: string;
  tone?: TrueColor;
  /** Optional glyph before the label; purely decorative, the accessible name comes from title/label. */
  icon?: string;
  /** Accessible name; falls back to the label. */
  title?: string;
}
export interface DiagramFlowNode {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  /** Optional custom content below the standard node content. Set height to reserve space. */
  body?: ReactNode;
  icon?: string;
  /** Base64 image reference (data URI) drawn in the node's glyph slot. It wins
   * over emoji and icon — all three share the one slot, sized to the metrics. */
  imgIcon?: string;
  /** Emoji drawn in the node's glyph slot when imgIcon is unset. It wins over
   * icon — all three share the one slot, sized to the metrics. */
  emoji?: string;
  tone?: TrueColor;
  /** Draw the node as one of DIAGRAM_FLOW_SHAPES instead of the card. @default 'card' */
  shape?: DiagramFlowShape;
  /** Paint a shape's interior. 'outline' draws the stroke only; 'hatched' paints diagonal lines. @default 'solid' */
  fill?: DiagramFlowFill;
  /** Visual overlay that composes with tone, shape and status. 'dimmed' fades without dropping large text below AA; 'highlighted' adds an outline; 'warning'/'error' add an icon. */
  state?: DiagramFlowState;
  /** Provenance badges displayed inside the node. */
  badges?: DiagramFlowBadge[];
  /** UI-kit Pill properties; text children can be supplied in JSON. */
  pills?: PillProps[];
  /** Mark work in progress independently from the selected node. */
  active?: boolean;
  /** Node progress, from 0 to 1. */
  progress?: number;
  progressType?: ConnectionFlowProgressType;
  items?: ConnectionFlowNodeItem[];
  itemProgress?: ConnectionFlowItemProgress;
  maxItems?: number;
  /** Optional DotStepper displayed inside this node. Its progress remains application-owned. */
  dotStepper?: DotStepperProps;
  position: DiagramFlowPosition;
  /** Optional canvas dimensions in pixels. Routing and collision checks use these values. */
  width?: number;
  height?: number;
  parentId?: string;
  status?: DiagramFlowStatus;
  join?: 'all';
  /** Whether the application considers this join ready. Never inferred by the editor. */
  joinReady?: boolean;
  /** Overrides the editor-wide node Panel settings for this node. */
  panelProps?: DiagramFlowPanelProps;
  /** Named attachment points on the border. Connections attach via `fromPort`/`toPort`. */
  ports?: DiagramFlowPort[];
  data?: unknown;
}
export interface DiagramFlowConnection {
  id: string;
  sourceId: string;
  targetId: string;
  outcome: DiagramFlowOutcome;
  /** Override the outcome's connector, terminal and animation color. */
  color?: TrueColor;
  /** Solid label background; text automatically uses contrasting ink. */
  labelBackgroundColor?: TrueColor;
  /** Override the diagram-wide terminal style for this connection. */
  connectorStyle?: DiagramFlowConnectorStyle;
  /** 'right' goes from source to target, 'left' from target to source. @default 'right' */
  direction?: DiagramFlowDirection;
  /** Optional sides chosen by the user when drawing a connection. */
  fromSide?: DiagramFlowSide;
  toSide?: DiagramFlowSide;
  /** Attach at a named port on the source/target node. An unknown id draws to the node and is reported by validateDiagramFlow. */
  fromPort?: string;
  toPort?: string;
  /** Dash pattern. 'solid' keeps today's look; failure and loop connections keep their dashed default when unset. */
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  /** Line width: thin 1.25px, normal 2px, thick 3.5px. The hit area is always ≥12px. @default 'normal' */
  weight?: 'thin' | 'normal' | 'thick';
  /** Router idiom: orthogonal lanes (today), a single smooth curve, or a straight segment. @default 'orthogonal' */
  route?: 'orthogonal' | 'curved' | 'straight';
  /** End caps. When set they win over connectorStyle/direction; 'none' draws no cap on that end. */
  sourceCap?: DiagramFlowCap;
  targetCap?: DiagramFlowCap;
  /** Bundle count; drawn as a small badge on the line when greater than 1. */
  count?: number;
  /** Visual overlay that composes with outcome and style. 'dimmed' fades the line; 'highlighted' adds a halo; 'warning'/'error' add an icon at the midpoint. */
  state?: DiagramFlowState;
  label?: string;
  condition?: unknown;
  conditionLabel?: string;
  /** The application reports whether this incoming path satisfies a join. */
  satisfied?: boolean;
  /** Animate travelling dots when the application reports this path active. */
  animated?: boolean;
  data?: unknown;
}
/** A visual region around existing nodes. It does not affect execution or connections. */
export interface DiagramFlowGroup {
  id: string;
  title: string;
  nodeIds: string[];
  /** Region tint. Defaults to violet. */
  tone?: TrueColor;
  /** Nest this group inside another. A missing parent or a cycle is reported by validateDiagramFlow and drawn as a root. */
  parentId?: string;
  /** Draw the group as a single node with its member count; edges to members re-attach to it and bundle with `count`. */
  collapsed?: boolean;
  /** 'band' spans the canvas width behind its members, titled at the left edge. @default 'region' */
  kind?: 'region' | 'band';
  /** Small pill at the box's top-right, e.g. a layer count. */
  badge?: string;
  /** Muted line under the title. */
  subtitle?: string;
  /** Box paint. Defaults to today's translucent tint. */
  fill?: 'solid' | 'outline' | 'hatched';
  data?: unknown;
}
export interface DiagramFlowGraph {
  nodes: DiagramFlowNode[];
  connections: DiagramFlowConnection[];
  groups?: DiagramFlowGroup[];
}
/** Input graph accepted by the editor and auto-layout helper. Missing positions
 * are generated; supplied positions remain fixed. */
export type DiagramFlowInputNode = Omit<DiagramFlowNode, 'position'> & { position?: DiagramFlowPosition };
export interface DiagramFlowInputGraph extends Omit<DiagramFlowGraph, 'nodes'> { nodes: DiagramFlowInputNode[] }
export type DiagramFlowOperation =
  | { type: 'create'; node: DiagramFlowNode; connection?: DiagramFlowConnection }
  | { type: 'connect'; connection: DiagramFlowConnection }
  | { type: 'move'; id: string; position: DiagramFlowPosition }
  | { type: 'move-group'; id: string; delta: DiagramFlowPosition }
  | { type: 'update-group'; group: DiagramFlowGroup }
  | { type: 'remove-group'; id: string }
  | { type: 'toggle-group'; id: string; collapsed: boolean }
  | { type: 'remove-node'; id: string }
  | { type: 'remove-connection'; id: string }
  | { type: 'update-node'; node: DiagramFlowNode }
  | { type: 'update-connection'; connection: DiagramFlowConnection }
  | { type: 'replace'; graph: DiagramFlowGraph };

export function validateDiagramFlow(graph: DiagramFlowGraph): string[] {
  const errors: string[] = [];
  const nodes = new Map<string, DiagramFlowNode>();
  for (const node of graph.nodes) {
    if (!node.id || nodes.has(node.id)) errors.push(`Duplicate or empty node ID: ${node.id}`);
    nodes.set(node.id, node);
    if (!Number.isFinite(node.position.x) || !Number.isFinite(node.position.y)) errors.push(`Invalid position: ${node.id}`);
    if ((node.width !== undefined && (!Number.isFinite(node.width) || node.width <= 0)) || (node.height !== undefined && (!Number.isFinite(node.height) || node.height <= 0))) errors.push(`Invalid size: ${node.id}`);
    if (node.shape !== undefined && !(DIAGRAM_FLOW_SHAPES as readonly string[]).includes(node.shape)) errors.push(`Invalid shape: ${node.id}`);
    if (node.fill !== undefined && !(DIAGRAM_FLOW_FILLS as readonly string[]).includes(node.fill)) errors.push(`Invalid fill: ${node.id}`);
    if (node.state !== undefined && !(DIAGRAM_FLOW_STATES as readonly string[]).includes(node.state)) errors.push(`Invalid node state: ${node.id}`);
    for (const badge of node.badges ?? []) {
      if (!badge.label) errors.push(`Invalid badge: ${node.id}`);
      if (badge.tone !== undefined && !TRUE_COLORS.includes(badge.tone)) errors.push(`Invalid badge tone: ${node.id}`);
    }
    if (node.ports) {
      const portIds = new Set<string>();
      for (const nodePort of node.ports) {
        if (!nodePort.id || portIds.has(nodePort.id)) errors.push(`Duplicate port: ${node.id}/${nodePort.id}`);
        portIds.add(nodePort.id);
        if (!['top', 'right', 'bottom', 'left'].includes(nodePort.side)) errors.push(`Invalid port side: ${node.id}/${nodePort.id}`);
        if (nodePort.offset !== undefined && !(nodePort.offset >= 0 && nodePort.offset <= 1)) errors.push(`Invalid port offset: ${node.id}/${nodePort.id}`);
        if (nodePort.tone !== undefined && !TRUE_COLORS.includes(nodePort.tone)) errors.push(`Invalid port tone: ${node.id}/${nodePort.id}`);
      }
    }
  }
  const groups = new Set<string>();
  for (const group of graph.groups ?? []) {
    if (!group.id || groups.has(group.id)) errors.push(`Duplicate or empty group ID: ${group.id}`);
    groups.add(group.id);
    if (group.tone !== undefined && !TRUE_COLORS.includes(group.tone)) errors.push(`Invalid group tone: ${group.id}`);
    if (new Set(group.nodeIds).size !== group.nodeIds.length || group.nodeIds.some(id => !nodes.has(id))) errors.push(`Invalid group members: ${group.id}`);
    if (group.kind !== undefined && !['region', 'band'].includes(group.kind)) errors.push(`Invalid group kind: ${group.id}`);
    if (group.fill !== undefined && !['solid', 'outline', 'hatched'].includes(group.fill)) errors.push(`Invalid group fill: ${group.id}`);
  }
  const groupIds = new Set((graph.groups ?? []).map(group => group.id));
  for (const group of graph.groups ?? []) {
    if (group.parentId !== undefined) {
      if (!groupIds.has(group.parentId)) errors.push(`Unknown group parent: ${group.id} -> ${group.parentId}`);
      else {
        const seen = new Set([group.id]);
        let parent: string | undefined = group.parentId;
        while (parent) {
          if (seen.has(parent)) { errors.push(`Group parent cycle: ${group.id}`); break; }
          seen.add(parent);
          parent = (graph.groups ?? []).find(item => item.id === parent)?.parentId;
        }
      }
    }
  }
  for (const node of graph.nodes) {
    const seen = new Set([node.id]);
    let parent = node.parentId;
    while (parent) {
      if (seen.has(parent)) { errors.push(`Parent cycle: ${node.id}`); break; }
      seen.add(parent);
      const next = nodes.get(parent);
      if (!next) { errors.push(`Missing parent: ${parent}`); break; }
      parent = next.parentId;
    }
  }
  const edges = new Set<string>();
  for (const edge of graph.connections) {
    if (!edge.id || edges.has(edge.id)) errors.push(`Duplicate or empty connection ID: ${edge.id}`);
    edges.add(edge.id);
    if (!nodes.has(edge.sourceId) || !nodes.has(edge.targetId)) errors.push(`Missing endpoint: ${edge.id}`);
    if (edge.sourceId === edge.targetId) errors.push(`Self connection: ${edge.id}`);
    if (edge.color !== undefined && !TRUE_COLORS.includes(edge.color)) errors.push(`Invalid connector color: ${edge.id}`);
    if (edge.labelBackgroundColor !== undefined && !TRUE_COLORS.includes(edge.labelBackgroundColor)) errors.push(`Invalid label background color: ${edge.id}`);
    if (edge.direction !== undefined && !['left', 'right', 'both'].includes(edge.direction)) errors.push(`Invalid direction: ${edge.id}`);
    if (edge.connectorStyle !== undefined && !['bulb', 'arrow', 'arrowbulb'].includes(edge.connectorStyle)) errors.push(`Invalid connector style: ${edge.id}`);
    if (edge.lineStyle !== undefined && !['solid', 'dashed', 'dotted'].includes(edge.lineStyle)) errors.push(`Invalid line style: ${edge.id}`);
    if (edge.weight !== undefined && !['thin', 'normal', 'thick'].includes(edge.weight)) errors.push(`Invalid line weight: ${edge.id}`);
    if (edge.route !== undefined && !['orthogonal', 'curved', 'straight'].includes(edge.route)) errors.push(`Invalid route style: ${edge.id}`);
    if (edge.sourceCap !== undefined && !(DIAGRAM_FLOW_CAPS as readonly string[]).includes(edge.sourceCap)) errors.push(`Invalid source cap: ${edge.id}`);
    if (edge.targetCap !== undefined && !(DIAGRAM_FLOW_CAPS as readonly string[]).includes(edge.targetCap)) errors.push(`Invalid target cap: ${edge.id}`);
    if (edge.count !== undefined && (!Number.isFinite(edge.count) || edge.count < 0)) errors.push(`Invalid count: ${edge.id}`);
    if (edge.state !== undefined && !(DIAGRAM_FLOW_STATES as readonly string[]).includes(edge.state)) errors.push(`Invalid connection state: ${edge.id}`);
    if (edge.outcome !== 'unknown' && edge.outcome !== 'success' && edge.outcome !== 'failure' && edge.outcome !== 'loop') errors.push(`Invalid outcome: ${edge.id}`);
    const source = nodes.get(edge.sourceId), target = nodes.get(edge.targetId);
    if (edge.fromPort !== undefined && source && !source.ports?.some(nodePort => nodePort.id === edge.fromPort)) errors.push(`Unknown port: ${edge.id} source ${edge.fromPort}`);
    if (edge.toPort !== undefined && target && !target.ports?.some(nodePort => nodePort.id === edge.toPort)) errors.push(`Unknown port: ${edge.id} target ${edge.toPort}`);
  }
  return errors;
}

/** Apply a complete operation or return null when it cannot be applied safely. */
/** Every node id inside a group, including the members of nested child groups. Cycles are tolerated; a missing parent just stops the walk. */
export function diagramFlowGroupMemberIds(groups: DiagramFlowGroup[] | undefined, rootId: string): Set<string> {
  const members = new Set<string>();
  const stack = [rootId];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const group = (groups ?? []).find(item => item.id === id);
    if (!group) continue;
    for (const memberId of group.nodeIds) members.add(memberId);
    for (const child of groups ?? []) if (child.parentId === id) stack.push(child.id);
  }
  return members;
}

export function applyDiagramFlowOperation(graph: DiagramFlowGraph, operation: DiagramFlowOperation): DiagramFlowGraph | null {
  let next: DiagramFlowGraph;
  switch (operation.type) {
    case 'create':
      if (graph.nodes.some(n => n.id === operation.node.id)) return null;
      if (operation.connection && operation.connection.targetId !== operation.node.id) return null;
      next = { ...graph, nodes: [...graph.nodes, operation.node], connections: operation.connection ? [...graph.connections, operation.connection] : graph.connections };
      break;
    case 'connect': next = { ...graph, connections: [...graph.connections, operation.connection] }; break;
    case 'move':
      if (!graph.nodes.some(n => n.id === operation.id)) return null;
      next = { ...graph, nodes: graph.nodes.map(n => n.id === operation.id ? { ...n, position: operation.position } : n) };
      break;
    case 'move-group': {
      const group = graph.groups?.find(item => item.id === operation.id);
      if (!group || !Number.isFinite(operation.delta.x) || !Number.isFinite(operation.delta.y)) return null;
      const members = diagramFlowGroupMemberIds(graph.groups, operation.id);
      next = { ...graph, nodes: graph.nodes.map(node => members.has(node.id) ? { ...node, position: { x: node.position.x + operation.delta.x, y: node.position.y + operation.delta.y } } : node) };
      break;
    }
    case 'update-group':
      if (!graph.groups?.some(group => group.id === operation.group.id)) return null;
      next = { ...graph, groups: graph.groups.map(group => group.id === operation.group.id ? operation.group : group) };
      break;
    case 'remove-group':
      if (!graph.groups?.some(group => group.id === operation.id)) return null;
      next = { ...graph, groups: graph.groups.filter(group => group.id !== operation.id).map(group => group.parentId === operation.id ? { ...group, parentId: undefined } : group) };
      break;
    case 'toggle-group':
      if (!graph.groups?.some(group => group.id === operation.id)) return null;
      next = { ...graph, groups: graph.groups.map(group => group.id !== operation.id ? group : operation.collapsed ? { ...group, collapsed: true } : (({ collapsed: _omitted, ...rest }) => rest)(group)) };
      break;
    case 'remove-node': {
      if (!graph.nodes.some(n => n.id === operation.id)) return null;
      const removed = new Set([operation.id]);
      let size = 0;
      while (size !== removed.size) { size = removed.size; for (const n of graph.nodes) if (n.parentId && removed.has(n.parentId)) removed.add(n.id); }
      next = { ...graph, nodes: graph.nodes.filter(n => !removed.has(n.id)), connections: graph.connections.filter(e => !removed.has(e.sourceId) && !removed.has(e.targetId)), ...(graph.groups ? { groups: graph.groups.map(group => ({ ...group, nodeIds: group.nodeIds.filter(id => !removed.has(id)) })) } : {}) };
      break;
    }
    case 'remove-connection':
      if (!graph.connections.some(e => e.id === operation.id)) return null;
      next = { ...graph, connections: graph.connections.filter(e => e.id !== operation.id) }; break;
    case 'update-node':
      if (!graph.nodes.some(n => n.id === operation.node.id)) return null;
      next = { ...graph, nodes: graph.nodes.map(n => n.id === operation.node.id ? operation.node : n) }; break;
    case 'update-connection':
      if (!graph.connections.some(e => e.id === operation.connection.id)) return null;
      next = { ...graph, connections: graph.connections.map(e => e.id === operation.connection.id ? operation.connection : e) }; break;
    case 'replace': next = operation.graph; break;
  }
  return validateDiagramFlow(next).length ? null : next;
}
/** Panel appearance and content options; diagram interactions are controlled by DiagramFlow. */
export type DiagramFlowPanelProps = Omit<PanelProps, 'children' | 'onClick' | 'onKeyDown' | 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onPointerEnter' | 'onPointerLeave' | 'onFocus' | 'onBlur' | 'role' | 'tabIndex'>;
