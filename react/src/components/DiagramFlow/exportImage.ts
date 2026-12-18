import type { TrueColor } from '../../theme/Theme';
import type { DiagramFlowState } from './states';

export type DiagramFlowExportFormat = 'png' | 'svg';

export interface DiagramFlowExportBadge { label: string; tone?: TrueColor }
export interface DiagramFlowExportNode {
  id: string;
  title: string;
  subtitle?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tone?: TrueColor;
  state?: DiagramFlowState;
  badges: DiagramFlowExportBadge[];
}
export interface DiagramFlowExportGroup { id: string; title: string; x: number; y: number; width: number; height: number; tone?: TrueColor; collapsed?: boolean }
export interface DiagramFlowExportEdge {
  id: string;
  d: string;
  stroke: string;
  width: number;
  dash?: string;
  label?: string;
  state?: DiagramFlowState;
  count?: number;
  midX?: number;
  midY?: number;
}
export interface DiagramFlowExportSnapshot { width: number; height: number; groups: DiagramFlowExportGroup[]; nodes: DiagramFlowExportNode[]; edges: DiagramFlowExportEdge[] }

/** Tailwind's 500 step per TrueColor, inlined because an exported file cannot read the page's custom properties. */
const TONE_HEX: Record<string, string> = {
  red: '#ef4444', orange: '#f97316', amber: '#f59e0b', yellow: '#eab308', lime: '#84cc16', green: '#22c55e',
  emerald: '#10b981', teal: '#14b8a6', cyan: '#06b6d4', sky: '#0ea5e9', blue: '#3b82f6', indigo: '#6366f1',
  violet: '#8b5cf6', purple: '#a855f7', fuchsia: '#d946ef', rose: '#f43f5e', slate: '#64748b', gray: '#6b7280',
  zinc: '#71717a', neutral: '#737373', stone: '#78716c',
};
const toneHex = (tone: TrueColor | undefined): string => TONE_HEX[tone ?? 'blue'] ?? TONE_HEX.blue!;
const escapeXml = (value: string): string => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const STATE_GLYPH: Record<string, string> = { warning: '⚠', error: '✕' };

/** Standalone SVG for documents and issues: groups, nodes with badges, styled edges. It is built from the model, never from the live DOM, so editing chrome and the inspector can never leak into an export. */
export function diagramFlowSvg(snapshot: DiagramFlowExportSnapshot): string {
  const parts: string[] = [];
  const { width, height } = snapshot;
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${Math.round(height)}" viewBox="0 0 ${Math.round(width)} ${Math.round(height)}">`);
  parts.push(`<rect width="${Math.round(width)}" height="${Math.round(height)}" fill="#ffffff"/>`);
  for (const group of snapshot.groups) {
    const hex = toneHex(group.tone);
    parts.push(`<g data-diagram-export-group="${escapeXml(group.id)}"><rect x="${Math.round(group.x)}" y="${Math.round(group.y)}" width="${Math.round(group.width)}" height="${Math.round(group.height)}" rx="14" fill="${hex}" fill-opacity=".08" stroke="${hex}" stroke-opacity=".45"/>`);
    parts.push(`<text x="${Math.round(group.x + 10)}" y="${Math.round(group.y + 18)}" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#404040">${escapeXml(group.title)}</text></g>`);
  }
  for (const edge of snapshot.edges) {
    if (edge.state === 'highlighted') parts.push(`<path d="${edge.d}" fill="none" stroke="${edge.stroke}" stroke-opacity=".3" stroke-width="${edge.width + 5}"/>`);
    parts.push(`<path d="${edge.d}" fill="none" stroke="${edge.stroke}"${edge.dash ? ` stroke-dasharray="${escapeXml(edge.dash)}"` : ''} stroke-width="${edge.width}"${edge.state === 'dimmed' ? ' stroke-opacity=".35"' : ''}/>`);
    if (edge.label && edge.midX !== undefined && edge.midY !== undefined) parts.push(`<text x="${Math.round(edge.midX)}" y="${Math.round(edge.midY - 8)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#525252">${escapeXml(edge.label)}</text>`);
    if (edge.count !== undefined && edge.midX !== undefined && edge.midY !== undefined) {
      parts.push(`<g transform="translate(${Math.round(edge.midX)} ${Math.round(edge.midY)})"><circle r="8" fill="${edge.stroke}"/><text text-anchor="middle" dominant-baseline="central" font-family="system-ui, sans-serif" font-size="9" font-weight="600" fill="#ffffff">${edge.count}</text></g>`);
    }
    const glyph = edge.state ? STATE_GLYPH[edge.state] : undefined;
    if (glyph && edge.midX !== undefined && edge.midY !== undefined) {
      const y = edge.midY - (edge.count !== undefined ? 22 : 0);
      parts.push(`<g data-diagram-edge-state="${edge.state}" transform="translate(${Math.round(edge.midX)} ${Math.round(y)})"><circle r="9" fill="#ffffff" stroke="${edge.state === 'warning' ? '#f59e0b' : '#f43f5e'}" stroke-width="1.5"/><text text-anchor="middle" dominant-baseline="central" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="${edge.state === 'warning' ? '#d97706' : '#e11d48'}">${glyph}</text></g>`);
    }
  }
  for (const node of snapshot.nodes) {
    const hex = toneHex(node.tone);
    parts.push(`<g data-diagram-export-node="${escapeXml(node.id)}"${node.state === 'dimmed' ? ' opacity=".65"' : ''}>`);
    parts.push(`<rect x="${Math.round(node.x)}" y="${Math.round(node.y)}" width="${Math.round(node.width)}" height="${Math.round(node.height)}" rx="8" fill="#ffffff" stroke="${hex}" stroke-width="1.5"/>`);
    parts.push(`<text x="${Math.round(node.x + 10)}" y="${Math.round(node.y + 20)}" font-family="system-ui, sans-serif" font-size="11" font-weight="600" fill="#171717">${escapeXml(node.title)}</text>`);
    if (node.subtitle) parts.push(`<text x="${Math.round(node.x + 10)}" y="${Math.round(node.y + 36)}" font-family="system-ui, sans-serif" font-size="9" fill="#737373">${escapeXml(node.subtitle)}</text>`);
    const glyph = node.state ? STATE_GLYPH[node.state] : undefined;
    if (glyph) parts.push(`<text x="${Math.round(node.x + node.width - 16)}" y="${Math.round(node.y + 16)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-weight="700" fill="${node.state === 'warning' ? '#d97706' : '#e11d48'}">${glyph}</text>`);
    let badgeX = node.x + 10, badgeY = node.y + (node.subtitle ? 44 : 28);
    node.badges.forEach(badge => {
      const hex = toneHex(badge.tone);
      const maxWidth = Math.max(1, node.width - 20), count = Math.max(0, Math.floor((maxWidth - 10) / 5));
      const label = badge.label.length > count ? `${badge.label.slice(0, Math.max(0, count - 1))}…` : badge.label;
      const w = Math.min(maxWidth, label.length * 5 + 10);
      if (badgeX > node.x + 10 && badgeX + w > node.x + node.width - 10) { badgeX = node.x + 10; badgeY += 16; }
      if (badgeY + 12 > node.y + node.height) return;
      parts.push(`<g data-diagram-badge="${escapeXml(badge.label)}"><title>${escapeXml(badge.label)}</title><rect x="${Math.round(badgeX)}" y="${Math.round(badgeY)}" width="${w}" height="12" rx="6" fill="${hex}" fill-opacity=".15" stroke="${hex}" stroke-opacity=".45"/><text x="${Math.round(badgeX + w / 2)}" y="${Math.round(badgeY + 8.5)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="8" font-weight="600" fill="${hex}">${escapeXml(label)}</text></g>`);
      badgeX += w + 4;
    });
    parts.push('</g>');
  }
  parts.push('</svg>');
  return parts.join('');
}

/** Serialise the snapshot; 'png' rasterises through an offscreen canvas (browser only). */
export async function diagramFlowExportImage(snapshot: DiagramFlowExportSnapshot, format: DiagramFlowExportFormat): Promise<Blob> {
  const svg = diagramFlowSvg(snapshot);
  if (format === 'svg') return new Blob([svg], { type: 'image/svg+xml' });
  if (typeof document === 'undefined' || typeof Image === 'undefined') throw new Error('DiagramFlow PNG export requires a browser environment');
  const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('DiagramFlow export failed to rasterise the diagram'));
    image.src = source;
  });
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(snapshot.width * scale));
  canvas.height = Math.max(1, Math.round(snapshot.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('DiagramFlow PNG export requires a canvas 2d context');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('DiagramFlow PNG export failed')), 'image/png'));
}
