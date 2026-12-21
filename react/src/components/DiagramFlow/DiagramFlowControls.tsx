import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { ComponentFormat } from '../../theme/Theme';
import IconButton from '../IconButton';
import { useKitT } from '../../i18n';
import type { DiagramFlowFollowMode } from './DiagramFlow';
import type { DiagramFlowConnectorStyle, DiagramFlowDirection, DiagramFlowOutcome } from './model';

interface Props {
  format: ComponentFormat;
  availableWidth: number;
  overview?: ReactNode;
  readOnly: boolean;
  locked?: boolean;
  canNode: boolean;
  canDelete: boolean;
  canUndo: boolean;
  canRedo: boolean;
  outcome?: DiagramFlowOutcome;
  direction?: DiagramFlowDirection;
  connectorStyle?: DiagramFlowConnectorStyle;
  zoom: number;
  follow: DiagramFlowFollowMode;
  onFollow: () => void;
  onAdd: () => void;
  onBranch: () => void;
  onChild: () => void;
  onConnect: () => void;
  onAlign: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
  onOutcome: (outcome: DiagramFlowOutcome) => void;
  onDirection: (direction: DiagramFlowDirection) => void;
  onConnectorStyle: (style: DiagramFlowConnectorStyle) => void;
  onFit: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}
const paths: Record<string, string> = {
  more: 'M5 12h.1M12 12h.1M19 12h.1',
  branch: 'M5 4v16M5 8h5a5 5 0 0 1 5 5v2M12 12l3 3 3-3',
  child: 'M5 4v10a4 4 0 0 0 4 4h7M13 15l3 3-3 3',
  align: 'M4 5h16M7 9h10v4H7zM9 16h6v4H9z', undo: 'M9 7 4 12l5 5M4 12h9a6 6 0 0 1 6 6', redo: 'm15 7 5 5-5 5M20 12h-9a6 6 0 0 0-6 6',
  fit: 'M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4', minus: 'M6 12h12',
};
function Glyph({ name, className }: { name: string; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
function Action({ name, label, disabled, onClick }: { name: string; label: string; disabled?: boolean; onClick: () => void }) {
  const icon = name === 'add' ? 'Add' : name === 'connect' ? 'Link' : name === 'delete' ? 'Trash' : <Glyph name={name} />;
  return <IconButton icon={icon} size="xs" variant="ghost" color="slate" disabled={disabled} srLabel={label} tooltip={label} onClick={onClick} />;
}
export default function DiagramFlowControls(p: Props) {
  const t = useKitT();
  const mobile = p.format === 'mobile';
  const add = <Action name="add" label={t('kit.diagramFlow.addStep')} onClick={p.onAdd} />;
  const connect = <Action name="connect" label={t('kit.diagramFlow.connect')} disabled={!p.canNode} onClick={p.onConnect} />;
  const branches = <>
      <Action name="branch" label={t('kit.diagramFlow.addBranch')} disabled={!p.canNode} onClick={p.onBranch} />
      <Action name="child" label={t('kit.diagramFlow.addChild')} disabled={!p.canNode} onClick={p.onChild} />
  </>;
  const edits = <>
      <Action name="align" label={t('kit.diagramFlow.align')} onClick={p.onAlign} />
      <Action name="undo" label={t('kit.diagramFlow.undo')} disabled={!p.canUndo} onClick={p.onUndo} />
      <Action name="redo" label={t('kit.diagramFlow.redo')} disabled={!p.canRedo} onClick={p.onRedo} />
      <Action name="delete" label={t('kit.diagramFlow.delete')} disabled={!p.canDelete} onClick={p.onDelete} />
  </>;
  const selectors = <>
      {!p.readOnly && p.outcome && <label className="flex items-center gap-1 px-1 text-xs text-neutral-600 dark:text-neutral-300">{t('kit.diagramFlow.outcome')} <select aria-label={t('kit.diagramFlow.connectionOutcome')} value={p.outcome} onChange={event => p.onOutcome(event.target.value as DiagramFlowOutcome)} className="max-w-24 rounded border border-neutral-300 bg-white px-1 py-0.5 text-xs dark:border-neutral-600 dark:bg-neutral-900"><option value="unknown">{t('kit.diagramFlow.unknown')}</option><option value="success">{t('kit.diagramFlow.success')}</option><option value="failure">{t('kit.diagramFlow.failure')}</option><option value="loop">{t('kit.diagramFlow.loop')}</option></select></label>}
      {!p.readOnly && p.direction && <select aria-label={t('kit.diagramFlow.connectionDirection')} value={p.direction} onChange={event => p.onDirection(event.target.value as DiagramFlowDirection)} className="max-w-24 rounded border border-neutral-300 bg-white px-1 py-0.5 text-xs text-neutral-700 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200"><option value="right">{t('kit.diagramFlow.directionRight')}</option><option value="left">{t('kit.diagramFlow.directionLeft')}</option><option value="both">{t('kit.diagramFlow.directionBoth')}</option></select>}
      {!p.readOnly && p.connectorStyle && <select aria-label={t('kit.diagramFlow.connectionStyle')} value={p.connectorStyle} onChange={event => p.onConnectorStyle(event.target.value as DiagramFlowConnectorStyle)} className="max-w-24 rounded border border-neutral-300 bg-white px-1 py-0.5 text-xs text-neutral-700 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200"><option value="bulb">{t('kit.diagramFlow.styleBulb')}</option><option value="arrow">{t('kit.diagramFlow.styleArrow')}</option><option value="arrowbulb">{t('kit.diagramFlow.styleArrowBulb')}</option></select>}
  </>;
  const fit = <Action name="fit" label={t('kit.diagramFlow.fit')} disabled={p.locked} onClick={p.onFit} />;
  const minus = <Action name="minus" label={t('kit.diagramFlow.zoomOut')} disabled={p.locked || p.zoom <= .1} onClick={p.onZoomOut} />;
  const percent = <span className="min-w-[3.5ch] px-1 text-center text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400" aria-label={t('kit.diagramFlow.zoom')}>{Math.round(p.zoom * 100)}%</span>;
  const plus = <IconButton icon="Add" size="xs" variant="ghost" color="slate" disabled={p.locked || p.zoom >= 2} srLabel={t('kit.diagramFlow.zoomIn')} tooltip={t('kit.diagramFlow.zoomIn')} onClick={p.onZoomIn} />;
  const followAndReset = <>
      <IconButton icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" />{p.follow === 'following' ? <circle cx="12" cy="12" r="2" fill="currentColor" /> : <path d="M4 20 20 4" />}</svg>} size="xs" variant="ghost" color="slate" active={p.follow === 'following'} disabled={p.locked} aria-pressed={p.follow === 'following'} srLabel={t(p.follow === 'following' ? 'kit.traceGraph.pause' : p.follow === 'paused' ? 'kit.traceGraph.resume' : 'kit.traceGraph.follow')} tooltip={t(p.follow === 'following' ? 'kit.traceGraph.pause' : p.follow === 'paused' ? 'kit.traceGraph.resume' : 'kit.traceGraph.follow')} onClick={p.onFollow} />
      <IconButton icon="Reset" size="xs" variant="ghost" color="slate" disabled={p.locked} srLabel={t('kit.diagramFlow.reset')} tooltip={t('kit.diagramFlow.reset')} onClick={p.onReset} />
  </>;
  const row = 'absolute bottom-3 right-3 z-30 flex max-w-[calc(100%-1.5rem)] items-center gap-0.5 overflow-x-auto rounded-lg border border-neutral-200 bg-white/90 p-1 shadow-sm backdrop-blur dark:border-neutral-700 dark:bg-neutral-900/90';
  if (!mobile) return <div data-diagram-controls data-mode={p.readOnly ? 'read-only' : 'edit'} className={row}>
    {!p.readOnly && <>{add}{branches}{connect}{edits}
      <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-neutral-200 dark:bg-neutral-700" />
    </>}
    {selectors}{fit}{minus}{percent}{plus}{followAndReset}
  </div>;

  // Six 44px buttons (four in read-only), padding, border and side insets.
  const moveZoom = p.availableWidth > 0 && p.availableWidth < (p.readOnly ? 4 : 6) * 44 + 34;
  return <MobileControls className={row} readOnly={p.readOnly} locked={!!p.locked}
    primary={<>{!p.readOnly && <>{add}{connect}</>}{fit}{!moveZoom && <>{minus}{plus}</>}</>}>
    {!p.readOnly && <>{branches}{edits}{selectors}</>}
    {moveZoom && minus}{percent}{moveZoom && plus}{followAndReset}{p.overview}
  </MobileControls>;
}

function MobileControls({ className, readOnly, locked, primary, children }: {
  className: string; readOnly: boolean; locked: boolean; primary: ReactNode; children: ReactNode;
}) {
  const t = useKitT();
  const label = t('kit.diagramFlow.moreActions');
  const id = useId();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    if (locked) { setOpen(false); return; }
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss, true);
    return () => document.removeEventListener('pointerdown', dismiss, true);
  }, [open, locked]);
  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  return <div role="presentation" className="contents" onClick={event => {
    if (event.target instanceof Element && panel.current?.contains(event.target) && event.target.closest('button, [data-diagram-minimap]')) close();
  }} onKeyDown={event => {
    if (open && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
  }}>
    <div data-diagram-controls data-mode={readOnly ? 'read-only' : 'edit'} className={className}>
      {primary}
      <IconButton ref={trigger} icon={<Glyph name="more" />} size="xs" variant="ghost" color="slate" srLabel={label}
        disabled={locked} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} />
    </div>
    {open && !locked && <div ref={panel} id={id} role="group" aria-label={label} data-diagram-more=""
      className="absolute right-3 z-40 flex w-64 max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-1 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-2 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
      onChange={close}>
      {children}
    </div>}
  </div>;
}
