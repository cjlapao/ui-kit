import type { DiagramFlowPort } from './model';
import type { DiagramPort } from './ports';

export interface DiagramFlowPortChip { nodeId: string; port: DiagramFlowPort; point: DiagramPort }

const CHIP = 14;

/** Border chips for a node's declared ports. They are focusable buttons with
 * an accessible name from the port label; clicking one reports it through
 * onPortClick without selecting the node. */
export function DiagramFlowPortsLayer({ chips, onPortClick }: { chips: DiagramFlowPortChip[]; onPortClick?: (nodeId: string, portId: string) => void }) {
  if (chips.length === 0) return null;
  return <div data-diagram-ports="true" className="pointer-events-none absolute inset-0" style={{ zIndex: 2 }}>
    {chips.map(({ nodeId, port, point }) => {
      const kind = port.kind ?? 'both';
      const stroke = `var(--color-${port.tone ?? 'neutral'}-500)`;
      const fill = kind === 'in' ? stroke : kind === 'both' ? `color-mix(in oklab, var(--color-${port.tone ?? 'neutral'}-500) 35%, transparent)` : 'transparent';
      return <button key={`${nodeId}:${port.id}`} type="button"
        data-diagram-port={`${nodeId}:${port.id}`} data-diagram-port-node={nodeId} data-diagram-port-side={port.side} data-diagram-port-kind={kind}
        aria-label={port.label ?? port.id} title={port.label ?? port.id}
        onClick={event => { event.stopPropagation(); onPortClick?.(nodeId, port.id); }}
        className="group/port pointer-events-auto absolute flex items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        style={{ left: point.x - CHIP / 2, top: point.y - CHIP / 2, width: CHIP, height: CHIP, borderColor: stroke, backgroundColor: fill }}>
        {port.label && <span data-diagram-port-label className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] leading-4 text-white opacity-0 transition-opacity group-hover/port:opacity-100 group-focus-visible/port:opacity-100 dark:bg-neutral-200 dark:text-neutral-900">{port.label}</span>}
      </button>;
    })}
  </div>;
}
