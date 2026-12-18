import type { CSSProperties } from 'react';
import type { TrueColor } from '../../theme/Theme';

export const DIAGRAM_FLOW_STATES = ['default', 'dimmed', 'highlighted', 'warning', 'error'] as const;
export type DiagramFlowState = typeof DIAGRAM_FLOW_STATES[number];

/** Content cues, not colour cues: warning and error carry a glyph so the state survives greyscale and forced-colors modes. */
export const DIAGRAM_FLOW_STATE_GLYPHS: Partial<Record<DiagramFlowState, string>> = { warning: '⚠', error: '✕' };

/** Inline style for a node's state. `dimmed` fades the surface but stays far above the WCAG AA large-text ratio (3:1) for the theme's body text; `highlighted` adds an outline so the cue is shape, not hue. */
export function diagramFlowStateStyle(state: DiagramFlowState | undefined, tone: TrueColor | undefined): CSSProperties | null {
  switch (state) {
    case 'dimmed': return { opacity: .65 };
    case 'highlighted': return { outline: `2px solid var(--color-${tone ?? 'blue'}-500)`, outlineOffset: 2 };
    default: return null;
  }
}

/** Stroke opacity for a dimmed connection. */
export function diagramFlowEdgeStateProps(state: DiagramFlowState | undefined): { strokeOpacity?: number } {
  return state === 'dimmed' ? { strokeOpacity: .35 } : {};
}
