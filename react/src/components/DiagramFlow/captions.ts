import { captionTextWidth, wrapCaption } from '../../../../common/connectionFlow/captions';
import { segmentsCrossBoxes, type Box } from './router';

type Point = { x: number; y: number };
export interface DiagramCaption extends Box { lines: string[]; lineHeight: number; anchor: Point; attachment: Point; truncated: boolean }
type CaptionInput = { id: string; text: string; points: Point[] };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const inflate = (box: Box, n: number): Box => ({ x: box.x - n, y: box.y - n, width: box.width + n * 2, height: box.height + n * 2 });

/** A leader must not look like it belongs to another connector. */
function crossesPath(a: Point, b: Point, path: readonly Point[]): boolean {
  if (a.x === b.x && a.y === b.y) return false;
  for (let i = 1; i < path.length; i++) {
    const c = path[i - 1], d = path[i];
    if (a.x === b.x && c.y === d.y && a.x >= Math.min(c.x, d.x) && a.x <= Math.max(c.x, d.x) && c.y >= Math.min(a.y, b.y) && c.y <= Math.max(a.y, b.y)) return true;
    if (a.y === b.y && c.x === d.x && a.y >= Math.min(c.y, d.y) && a.y <= Math.max(c.y, d.y) && c.x >= Math.min(a.x, b.x) && c.x <= Math.max(a.x, b.x)) return true;
    if (a.x === b.x && c.x === d.x && a.x === c.x && Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) > Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y))) return true;
    if (a.y === b.y && c.y === d.y && a.y === c.y && Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) > Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x))) return true;
  }
  return false;
}

/** Wrap at most twice, preserving the full source text for accessible labels. */
function captionLines(text: string, width: number): { lines: string[]; truncated: boolean } {
  const wrapped = wrapCaption(text, width);
  if (wrapped.length <= 2) return { lines: wrapped, truncated: false };
  const characters = Array.from(wrapped[1].trimEnd());
  while (characters.length && captionTextWidth(`${characters.join('').trimEnd()}…`) > width) characters.pop();
  return { lines: [wrapped[0], `${characters.join('').trimEnd()}…`], truncated: true };
}

/** Reserve room for captions near their own paths, with a visible attachment. */
export function placeDiagramCaptions(edges: readonly CaptionInput[], nodes: readonly Box[], maxWidth = 200): Map<string, DiagramCaption> {
  const result = new Map<string, DiagramCaption>();
  const reserved: Box[] = [];
  const leaders: Point[][] = [];
  for (const edge of edges) {
    const text = edge.text.trim();
    if (!text || edge.points.length < 2) continue;
    const width = Math.max(36, Math.min(Math.max(36, maxWidth), 200, captionTextWidth(text) + 20));
    const { lines, truncated } = captionLines(text, width - 16);
    const height = lines.length * 14 + 8;
    const segments = edge.points.slice(1).map((b, i) => {
      const a = edge.points[i];
      return { a, b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, horizontal: Math.abs(b.x - a.x) >= Math.abs(b.y - a.y), length: Math.hypot(b.x - a.x, b.y - a.y) };
    }).filter(segment => segment.length > 0).sort((a, b) => b.length - a.length);
    const anchors = segments.flatMap(segment => [0.5, 0.25, 0.75].map(t => ({ ...segment, x: segment.a.x + (segment.b.x - segment.a.x) * t, y: segment.a.y + (segment.b.y - segment.a.y) * t })));
    let chosen: DiagramCaption | undefined;
    // Search all segments at each distance: a shorter nearby run is better
    // than placing a label far from a long run. The gap is a leader if needed.
    const distances = [8, 16, 28, 48, 72, 104, 144, 200, 280, 400, 600, 900, 1200];
    const reach = Math.max(1200, ...nodes.map(node => Math.max(node.width, node.height))) + 200;
    for (let distance = 1600; distance < reach * 2; distance *= 2) distances.push(distance);
    // Prefer a leader that crosses no other path. If a route is enclosed by
    // other connections, keep the caption visible and allow a crossing.
    for (const allowCrossing of [false, true]) {
      for (const distance of distances) {
        if (chosen) break;
        for (const segment of anchors) {
          for (const sign of [-1, 1]) {
            const x = segment.horizontal ? segment.x - width / 2 : segment.x + (sign < 0 ? -distance - width : distance);
            const y = segment.horizontal ? segment.y + (sign < 0 ? -distance - height : distance) : segment.y - height / 2;
            const anchor = { x: segment.x, y: segment.y };
            const attachment = segment.horizontal ? { x: segment.x, y: sign < 0 ? y + height : y } : { x: sign < 0 ? x + width : x, y: segment.y };
            const box = { x, y, width, height, lines, lineHeight: 14, anchor, attachment, truncated };
            // Include room for connector strokes and the arcs at crossings.
            const clear = inflate(box, 8);
            if (x < 0 || y < 0 || nodes.some(node => overlaps(clear, node)) || reserved.some(other => overlaps(clear, other))) continue;
            if (segmentsCrossBoxes([anchor, attachment], [...nodes, ...reserved])) continue;
            if (edges.some(other => segmentsCrossBoxes(other.points, [clear]) || (other.id !== edge.id && !allowCrossing && crossesPath(anchor, attachment, other.points)))) continue;
            if (leaders.some(leader => segmentsCrossBoxes(leader, [clear]) || (!allowCrossing && crossesPath(anchor, attachment, leader)))) continue;
            chosen = box; break;
          }
          if (chosen) break;
        }
        if (chosen) break;
      }
      if (chosen) break;
    }
    if (chosen) { result.set(edge.id, chosen); reserved.push(chosen); leaders.push([chosen.anchor, chosen.attachment]); }
  }
  return result;
}
