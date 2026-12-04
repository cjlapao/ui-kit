import type { PillProps } from '../Pill';
import type { DiagramFlowInputNode, DiagramFlowPanelProps } from './model';
import { diagramFlowNodeDecoration, diagramFlowShapeGeometry } from './shapes';

const heights = { xs: 16, sm: 20, md: 24, lg: 28, xl: 32 } as const;
const fontSizes = { xs: 11, sm: 12, md: 12, lg: 14, xl: 14 } as const;
const paddings = { xs: 16, sm: 20, md: 24, lg: 32, xl: 40 } as const;

/** Conservative wrapping estimate used by both automatic layout and nodes.
 * Unknown JSX content reserves a full row; explicit heights remain authoritative. */
export function diagramFlowPillsHeight(node: DiagramFlowInputNode, panel: DiagramFlowPanelProps, width: number, height: number): number {
  const pills: PillProps[] = [
    ...(node.state === 'warning' || node.state === 'error' ? [{ size: 'xs' as const, children: '!' }] : []),
    ...(node.badges ?? []).map(badge => ({ size: 'xs' as const, children: badge.label, ...(badge.icon ? { icon: badge.icon } : {}) })),
    ...(node.pills ?? []),
  ];
  if (!pills.length) return 0;
  const shape = diagramFlowNodeDecoration(node);
  const inset = shape ? diagramFlowShapeGeometry(shape, width, height).inset : { left: 0, right: 0 };
  const padding = { none: 0, xs: 12, sm: 40, md: 48, lg: 64, xl: 80 }[panel.padding ?? 'sm'];
  const available = Math.max(1, width - inset.left - inset.right - padding - (node.progressType === 'spinner' ? 32 : 0));
  let used = 0, lineHeight = 0, total = 0;
  for (const pill of pills) {
    const size = pill.size ?? 'xs';
    const content = pill.dot ? '' : typeof pill.children === 'string' || typeof pill.children === 'number' ? String(pill.children) : null;
    const extra = (pill.icon ? 20 : 0) + (pill.trailingIcon ? 20 : 0) + (pill.onRemove ? 20 : 0);
    const widthEstimate = content === null ? available : Math.min(available, paddings[size] + Array.from(content).length * fontSizes[size] + extra + 4);
    const line = pill.dot ? 8 : heights[size];
    if (used && used + 4 + widthEstimate > available) { total += lineHeight + 4; used = 0; lineHeight = 0; }
    used += (used ? 4 : 0) + widthEstimate;
    lineHeight = Math.max(lineHeight, line);
  }
  return total + lineHeight + 8;
}
