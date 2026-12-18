import type { DiagramFlowGroup } from './model';

export interface DiagramFlowGroupBoxEntry { group: DiagramFlowGroup; box: { x: number; y: number; width: number; height: number } }
export interface DiagramFlowGroupsLayerProps {
  entries: DiagramFlowGroupBoxEntry[];
  selectedGroupId: string | null;
  locked: boolean;
  handleEnabled: boolean;
  editDisabled: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
  /** Pointer/keyboard handlers for the title handle (including the select click), supplied by DiagramFlow so drag state stays with the component. */
  handleProps: (group: DiagramFlowGroup) => Record<string, unknown>;
}

/** Region/band chrome for groups: tint fills, badges and subtitles. Containers never capture pointer events; only the title handle is interactive. */
export function DiagramFlowGroupsLayer({ entries, selectedGroupId, locked, handleEnabled, editDisabled, t, handleProps }: DiagramFlowGroupsLayerProps) {
  if (!entries.length) return null;
  return <>
    {entries.map(({ group, box }) => {
      const tone = group.tone ?? 'violet';
      const selected = selectedGroupId === group.id;
      const background = group.fill === 'outline' ? 'transparent'
        : group.fill === 'solid' ? `color-mix(in srgb, var(--color-${tone}-500) ${selected ? 30 : 22}%, transparent)`
        : group.fill === 'hatched' ? `repeating-linear-gradient(135deg, color-mix(in srgb, var(--color-${tone}-500) ${selected ? 18 : 12}%, transparent) 0 6px, transparent 6px 12px)`
        : `color-mix(in srgb, var(--color-${tone}-500) ${selected ? 15 : 9}%, transparent)`;
      return <div key={group.id} data-diagram-group={group.id} data-diagram-group-kind={group.kind} data-diagram-group-fill={group.fill} data-selected={selected || undefined} style={{ position: 'absolute', left: box.x, top: box.y, width: box.width, height: box.height, borderRadius: 16, border: group.fill === 'outline' ? `2px solid color-mix(in srgb, var(--color-${tone}-500) 100%, transparent)` : `1px solid color-mix(in srgb, var(--color-${tone}-500) ${selected ? 100 : 45}%, transparent)`, boxShadow: selected ? `inset 0 0 0 1px var(--color-${tone}-500)` : undefined, background, pointerEvents: 'none' }}>
        <button type="button" data-diagram-group-handle={group.id} disabled={locked || !handleEnabled} aria-label={group.title || t('kit.diagramFlow.groupInspector')} aria-pressed={selected} style={{ position: 'absolute', left: 12, top: 8, maxWidth: 'calc(100% - 24px)', padding: '4px 8px', border: 0, borderRadius: 6, color: `var(--color-${tone}-500)`, background: 'transparent', fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', pointerEvents: locked || !handleEnabled ? 'none' : 'auto', cursor: editDisabled ? 'pointer' : 'grab', touchAction: 'none' }}
          {...handleProps(group)}>{group.title || t('kit.diagramFlow.groupInspector')}</button>
        {group.subtitle && <span data-diagram-group-subtitle={group.subtitle} style={{ position: 'absolute', left: 14, top: 32, maxWidth: 'calc(100% - 28px)', fontSize: 10, color: `var(--color-${tone}-500)`, opacity: .75, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{group.subtitle}</span>}
        {group.badge && <span data-diagram-group-badge={group.badge} style={{ position: 'absolute', right: 10, top: 8, maxWidth: '40%', padding: '1px 8px', borderRadius: 999, fontSize: 10, fontWeight: 600, color: `var(--color-${tone}-500)`, border: `1px solid color-mix(in srgb, var(--color-${tone}-500) 55%, transparent)`, background: `color-mix(in srgb, var(--color-${tone}-500) 12%, transparent)`, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{group.badge}</span>}
      </div>;
    })}
  </>;
}
