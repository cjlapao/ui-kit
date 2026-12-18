import { DEFAULT_LAYOUT_OPTIONS, NODE_METRICS, measureNode, type ConnectionFlowNode } from '../../connectionFlow';
import type { ControlSize } from '../../theme/Theme';
import { diagramFlowNodeDecoration, diagramFlowShapeGeometry } from './shapes';
import { diagramFlowPillsHeight } from './pillLayout';
import type { DiagramFlowGraph, DiagramFlowInputGraph, DiagramFlowInputNode, DiagramFlowPanelProps } from './model';

export interface DiagramFlowAutoLayoutOptions {
  /** Arrange only missing positions, or replace all positions. @default 'missing' */
  mode?: 'missing' | 'all';
  /** Direction of the main flow. @default 'horizontal' */
  direction?: 'horizontal' | 'vertical';
  /** Minimum distance between successive ranks. @default 100 */
  rankGap?: number;
  /** Minimum distance between nodes in a rank. @default 60 */
  nodeGap?: number;
  /** Reserve separate lanes for groups and their nested groups. @default true */
  groupAware?: boolean;
  /** Snap generated coordinates to this grid. @default 20 */
  gridSize?: number;
  /** Node content size used to estimate automatic heights. @default 'md' */
  size?: ControlSize;
  /** Shared panel options, used to estimate node dimensions. */
  nodePanelProps?: DiagramFlowPanelProps;
  itemProgress?: 'bar' | 'spinner' | 'none';
  maxVisibleItems?: number;
}

/** Approximate the same node dimensions used by DiagramFlow's initial render. */
function sizeOf(node: DiagramFlowInputNode, options: DiagramFlowAutoLayoutOptions) {
  const panel = { ...options.nodePanelProps, ...node.panelProps };
  const minHeight = typeof panel.minHeight === 'number' ? panel.minHeight : 0;
  const paddingHeight = panel.padding === 'xl' ? 116 : panel.padding === 'lg' ? 100 : panel.padding === 'md' ? 84 : 76;
  const layout = { ...DEFAULT_LAYOUT_OPTIONS, metrics: NODE_METRICS[options.size ?? 'md'], itemProgress: options.itemProgress ?? 'bar', maxVisibleItems: options.maxVisibleItems ?? 2 };
  const flowNode = { ...node, height: undefined } as ConnectionFlowNode;
  const stepperSize = node.dotStepper?.size ?? 'sm', stepperPadding = node.dotStepper?.padding ?? 'none';
  const stepperHeight = node.dotStepper ? ({ xs: 16, sm: 20, md: 24, lg: 32, xl: 40 }[stepperSize] + { none: 0, xs: 12, sm: 20, md: 32, lg: 40, xl: 48 }[stepperPadding] + 12) : 0;
  const content = measureNode(flowNode, layout) + (node.subtitle || node.description || node.items?.length || node.progress !== undefined ? 24 : 0) + stepperHeight;
  let width = node.width ?? 180, height = Math.max(node.height ?? Math.max(paddingHeight, content), minHeight);
  const shape = diagramFlowNodeDecoration(node);
  if (node.height === undefined) for (let i = 0; i < 10; i++) {
    const inset = shape ? diagramFlowShapeGeometry(shape, width, height).inset : { top: 0, bottom: 0 };
    height = Math.max(height, content + diagramFlowPillsHeight(node, panel, width, height) + inset.top + inset.bottom, paddingHeight, minHeight);
  }
  if (shape === 'circle') width = height = Math.max(width, height);
  return { width, height };
}

/**
 * Lay out nodes without positions, retaining explicitly positioned nodes.
 * Feedback edges are retained in the graph but omitted when they would make
 * the ranking cyclic, so they never prevent layout.
 * Returns a new graph and never mutates its input.
 */
export function autoLayoutDiagramFlow(input: DiagramFlowInputGraph, options: DiagramFlowAutoLayoutOptions = {}): DiagramFlowGraph {
  const nodes = input.nodes;
  const replace = options.mode === 'all';
  if (!replace && nodes.every(node => node.position !== undefined)) return input as DiagramFlowGraph;
  const grid = Number.isFinite(options.gridSize) ? Math.max(1, options.gridSize!) : 20;
  const gap = (n: number | undefined, fallback: number) => Number.isFinite(n) ? Math.max(0, n!) : fallback;
  const rankGap = gap(options.rankGap, 100), nodeGap = gap(options.nodeGap, 60);
  const ceil = (n: number) => Math.ceil(n / grid) * grid;
  const vertical = options.direction === 'vertical';
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const adjacency = nodes.map(() => [] as number[]);
  // Prefer forward/success paths over feedback paths. Ignore edges that would
  // close a cycle for ranking; they remain in the graph and are still drawn.
  const edges = [...input.connections].sort((a, b) => Number(a.outcome === 'failure' || a.outcome === 'loop') - Number(b.outcome === 'failure' || b.outcome === 'loop'));
  for (const edge of edges) {
    const a = index.get(edge.sourceId), b = index.get(edge.targetId);
    if (a === undefined || b === undefined || a === b) continue;
    const seen = new Set<number>(), pending = [b];
    while (pending.length) { const current = pending.pop()!; if (seen.has(current)) continue; seen.add(current); pending.push(...adjacency[current]); }
    if (!seen.has(a)) adjacency[a].push(b);
  }
  // Condense the dependency graph before assigning ranks.
  const order = nodes.map(() => -1), low = nodes.map(() => 0), stack: number[] = [], onStack = nodes.map(() => false), component = nodes.map(() => -1);
  let visitIndex = 0, count = 0;
  const visit = (v: number) => {
    order[v] = low[v] = visitIndex++; stack.push(v); onStack[v] = true;
    for (const next of adjacency[v]) {
      if (order[next] < 0) { visit(next); low[v] = Math.min(low[v], low[next]); }
      else if (onStack[next]) low[v] = Math.min(low[v], order[next]);
    }
    if (low[v] === order[v]) { let next: number; do { next = stack.pop()!; onStack[next] = false; component[next] = count; } while (next !== v); count++; }
  };
  for (let i = 0; i < nodes.length; i++) if (order[i] < 0) visit(i);
  const outgoing = Array.from({ length: count }, () => new Set<number>()), indegree = Array(count).fill(0), ranks = Array(count).fill(0);
  for (let i = 0; i < nodes.length; i++) for (const j of adjacency[i]) if (component[i] !== component[j] && !outgoing[component[i]].has(component[j])) { outgoing[component[i]].add(component[j]); indegree[component[j]]++; }
  const queue = Array.from({ length: count }, (_, i) => i).filter(i => indegree[i] === 0);
  for (let head = 0; head < queue.length; head++) for (const next of outgoing[queue[head]]) { ranks[next] = Math.max(ranks[next], ranks[queue[head]] + 1); if (--indegree[next] === 0) queue.push(next); }
  const sizes = nodes.map(node => sizeOf(node, options));
  const rows = new Map<number, number[]>();
  for (let i = 0; i < nodes.length; i++) { const rank = ranks[component[i]]; rows.set(rank, [...(rows.get(rank) ?? []), i]); }
  // Allocate a separate cross-axis lane for each group (including nested
  // groups), keeping each ancestor's child lanes contiguous. Group rendering
  // adds 48px above and 28px below members, or 28px on either horizontal side.
  const groups = options.groupAware === false ? [] : input.groups ?? [];
  const groupById = new Map(groups.map((group, i) => [group.id, { group, i }]));
  // A generated graph may describe a surrounding region by listing all its
  // nodes without specifying parentId on each smaller region. Treat strict
  // containment as a layout hierarchy, without changing the graph's metadata.
  const memberSets = new Map(groups.map(group => [group.id, new Set(group.nodeIds.filter(id => index.has(id)))]));
  const parentOf = new Map(groups.flatMap(group => group.parentId && groupById.has(group.parentId) ? [[group.id, group.parentId] as const] : []));
  for (const group of groups) {
    if (group.parentId !== undefined) continue;
    const members = memberSets.get(group.id)!;
    if (!members.size) continue;
    const candidates = groups.filter(candidate => {
      const other = memberSets.get(candidate.id)!;
      if (other.size <= members.size || ![...members].every(id => other.has(id))) return false;
      const seen = new Set<string>();
      let current: string | undefined = candidate.id;
      while (current && !seen.has(current)) {
        if (current === group.id) return false;
        seen.add(current); current = parentOf.get(current);
      }
      return true;
    }).sort((a, b) => memberSets.get(a.id)!.size - memberSets.get(b.id)!.size);
    if (candidates[0]) parentOf.set(group.id, candidates[0].id);
  }
  const pathOf = (id: string) => {
    const path: number[] = [], seen = new Set<string>();
    let current: string | undefined = id;
    while (current && !seen.has(current)) { seen.add(current); const entry = groupById.get(current); if (!entry) break; path.unshift(entry.i); current = parentOf.get(current); }
    return path;
  };
  const memberships = nodes.map(node => groups.filter(group => group.nodeIds.includes(node.id)).sort((a, b) => pathOf(b.id).length - pathOf(a.id).length)[0]);
  type Lane = { key: string; path: number[]; members: number[]; start: number; span: number; fixed: boolean };
  const lanes = new Map<string, Lane>();
  if (groups.length) for (let i = 0; i < nodes.length; i++) {
    const group = memberships[i], key = group ? `group:${group.id}` : 'ungrouped:';
    const lane = lanes.get(key) ?? { key, path: group ? pathOf(group.id) : [groups.length], members: [], start: 0, span: 0, fixed: false };
    lane.members.push(i); lanes.set(key, lane);
  }
  const orderedLanes = [...lanes.values()].sort((a, b) => {
    for (let i = 0; i < Math.min(a.path.length, b.path.length); i++) if (a.path[i] !== b.path[i]) return a.path[i] - b.path[i];
    return a.path.length - b.path.length;
  });
  const crossSize = (i: number) => vertical ? sizes[i].width : sizes[i].height;
  const crossPosition = (i: number) => vertical ? nodes[i].position!.x : nodes[i].position!.y;
  const margin = vertical ? 28 : 48;
  const laneMargin = (lane: Lane) => margin * Math.max(1, lane.path.length);
  for (const lane of orderedLanes) {
    const counts = new Map<number, number[]>();
    for (const i of lane.members) { const rank = ranks[component[i]]; counts.set(rank, [...(counts.get(rank) ?? []), i]); }
    const required = Math.max(0, ...[...counts.values()].map(row => row.reduce((sum, i) => sum + crossSize(i), 0) + Math.max(0, row.length - 1) * nodeGap));
    const pinned = lane.members.filter(i => !replace && nodes[i].position);
    lane.fixed = pinned.length > 0;
    if (lane.fixed) {
      const first = Math.min(...pinned.map(crossPosition)), last = Math.max(...pinned.map(i => crossPosition(i) + crossSize(i)));
      lane.start = first - laneMargin(lane);
      lane.span = ceil(last - first + required + laneMargin(lane) * 2 + nodeGap);
    } else lane.span = ceil(required + laneMargin(lane) * 2 + nodeGap);
  }
  const reserved = orderedLanes.filter(lane => lane.fixed).map(lane => ({ start: lane.start, end: lane.start + lane.span }));
  let laneCursor = 0;
  for (const lane of orderedLanes) {
    if (lane.fixed) continue;
    let start = ceil(laneCursor);
    for (;;) { const conflict = reserved.find(range => start < range.end && start + lane.span > range.start); if (!conflict) break; start = ceil(conflict.end); }
    lane.start = start; laneCursor = start + lane.span;
    reserved.push({ start, end: laneCursor });
  }
  const laneOf = nodes.map((_, i) => lanes.get(memberships[i] ? `group:${memberships[i].id}` : 'ungrouped:'));
  // Bands span the full canvas width. In a vertical diagram, separating them
  // only on the horizontal axis would still make their regions overlap.
  // Give movable lanes their own vertical ranges, after fixed lanes when any
  // are present. Fixed positions remain authoritative.
  const bandOffsets = new Map<string, number>();
  if (vertical && groups.some(group => group.kind === 'band')) {
    const range = ceil([...rows.values()].reduce((sum, members) => sum + Math.max(...members.map(i => sizes[i].height)) + rankGap, 0) + 160);
    const fixedEnds = nodes.flatMap((node, i) => !replace && node.position ? [node.position.y + sizes[i].height] : []);
    const base = fixedEnds.length ? ceil(Math.max(...fixedEnds) + range + 100) : 0;
    let index = 0;
    for (const lane of orderedLanes) if (!lane.fixed) bandOffsets.set(lane.key, base + index++ * range);
  }
  const occupied = nodes.flatMap((node, i) => !replace && node.position ? [{ ...node.position, ...sizes[i] }] : []);
  const positions = nodes.map(node => replace ? undefined : node.position);
  let main = 0;
  for (const [, members] of [...rows].sort((a, b) => a[0] - b[0])) {
    const rankSize = Math.max(...members.map(i => vertical ? sizes[i].height : sizes[i].width));
    let cross = 0;
    const laneCursors = new Map<string, number>();
    for (const i of members) {
      if (positions[i]) continue;
      const dim = sizes[i];
      const lane = laneOf[i];
      if (lane) cross = laneCursors.get(lane.key) ?? ceil(lane.start + laneMargin(lane));
      const laneMain = main + (lane ? bandOffsets.get(lane.key) ?? 0 : 0);
      let x = vertical ? cross : main, y = vertical ? laneMain : cross;
      for (;;) {
        const collision = occupied.find(box => x < box.x + box.width + nodeGap && x + dim.width + nodeGap > box.x && y < box.y + box.height + nodeGap && y + dim.height + nodeGap > box.y);
        if (!collision) break;
        cross = ceil(vertical ? collision.x + collision.width + nodeGap : collision.y + collision.height + nodeGap);
        x = vertical ? cross : main; y = vertical ? laneMain : cross;
      }
      positions[i] = { x, y }; occupied.push({ x, y, ...dim });
      cross = ceil(cross + (vertical ? dim.width : dim.height) + nodeGap);
      if (lane) laneCursors.set(lane.key, cross);
    }
    // A fixed node can sit beyond the generated rank. Keep later ranks past
    // its far edge so its outgoing flow still runs in the requested direction.
    const fixedEnd = Math.max(main + rankSize, ...members.flatMap(i => !replace && nodes[i].position ? [(vertical ? nodes[i].position!.y : nodes[i].position!.x) + (vertical ? sizes[i].height : sizes[i].width)] : []));
    main = ceil(fixedEnd + rankGap);
  }
  return { ...input, nodes: nodes.map((node, i) => ({ ...node, position: positions[i]! })) };
}
